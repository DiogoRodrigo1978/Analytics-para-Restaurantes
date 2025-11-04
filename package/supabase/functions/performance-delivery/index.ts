Deno.serve(async (req) => {
    const corsHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
        'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
        'Access-Control-Max-Age': '86400',
    };

    if (req.method === 'OPTIONS') {
        return new Response(null, { status: 200, headers: corsHeaders });
    }

    try {
        const url = new URL(req.url);
        const period = url.searchParams.get('period') || 'D-30';
        
        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

        if (!supabaseUrl || !serviceRoleKey) {
            throw new Error('Configuração Supabase ausente');
        }

        let intervalDays = 30;
        if (period === 'D-7') intervalDays = 7;
        else if (period === 'D-1') intervalDays = 1;

        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - intervalDays);

        // Buscar delivery_addresses com sales
        const deliveryUrl = `${supabaseUrl}/rest/v1/delivery_addresses?select=*,sale:sales!inner(*)&sale.created_at=gte.${cutoffDate.toISOString()}&sale.sale_status_desc=eq.COMPLETED`;

        const response = await fetch(deliveryUrl, {
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
            }
        });

        if (!response.ok) {
            throw new Error('Falha ao buscar entregas');
        }

        const deliveries = await response.json();

        // Agrupar por cidade e bairro
        const regionMap = new Map();

        for (const delivery of deliveries) {
            const key = `${delivery.city}|${delivery.neighborhood}`;
            if (!regionMap.has(key)) {
                regionMap.set(key, {
                    city: delivery.city,
                    neighborhood: delivery.neighborhood,
                    deliveries: [],
                });
            }
            
            const region = regionMap.get(key);
            if (delivery.sale.delivery_seconds) {
                region.deliveries.push(delivery.sale.delivery_seconds);
            }
        }

        // Calcular métricas por região
        const performance = Array.from(regionMap.values())
            .map(region => {
                const sorted = region.deliveries.sort((a, b) => a - b);
                const p90Index = Math.floor(sorted.length * 0.9);
                
                return {
                    city: region.city,
                    neighborhood: region.neighborhood,
                    total_deliveries: region.deliveries.length,
                    avg_delivery_time: region.deliveries.reduce((sum, t) => sum + t, 0) / region.deliveries.length,
                    p90_delivery_time: sorted[p90Index] || 0,
                    on_time_deliveries: region.deliveries.filter(t => t <= 2400).length,
                    on_time_rate: (region.deliveries.filter(t => t <= 2400).length / region.deliveries.length * 100),
                };
            })
            .sort((a, b) => b.total_deliveries - a.total_deliveries);

        return new Response(JSON.stringify({ data: performance }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Erro ao buscar performance:', error);
        return new Response(JSON.stringify({
            error: {
                code: 'DELIVERY_PERFORMANCE_ERROR',
                message: error.message
            }
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
