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

        // Buscar payments com payment_types e sales
        const paymentsUrl = `${supabaseUrl}/rest/v1/payments?select=*,payment_type:payment_types!inner(*),sale:sales!inner(*)&sale.created_at=gte.${cutoffDate.toISOString()}&sale.sale_status_desc=eq.COMPLETED`;

        const response = await fetch(paymentsUrl, {
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
            }
        });

        if (!response.ok) {
            throw new Error('Falha ao buscar pagamentos');
        }

        const payments = await response.json();

        // Agrupar por tipo de pagamento
        const paymentMap = new Map();

        for (const payment of payments) {
            const typeId = payment.payment_type.id;
            const typeName = payment.payment_type.name;
            
            if (!paymentMap.has(typeId)) {
                paymentMap.set(typeId, {
                    payment_type_id: typeId,
                    payment_type_name: typeName,
                    is_online: payment.payment_type.is_online,
                    count: 0,
                    total_value: 0,
                });
            }
            
            const type = paymentMap.get(typeId);
            type.count += 1;
            type.total_value += parseFloat(payment.value);
        }

        // Calcular percentuais
        const totalCount = payments.length;
        const totalValue = payments.reduce((sum, p) => sum + parseFloat(p.value), 0);

        const mix = Array.from(paymentMap.values())
            .map(type => ({
                ...type,
                percent_by_count: (type.count / totalCount * 100),
                percent_by_value: (type.total_value / totalValue * 100),
                avg_ticket: type.count > 0 ? type.total_value / type.count : 0,
            }))
            .sort((a, b) => b.total_value - a.total_value);

        return new Response(JSON.stringify({ 
            data: {
                mix,
                summary: {
                    total_transactions: totalCount,
                    total_value: totalValue,
                    avg_ticket: totalValue / totalCount,
                }
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Erro ao buscar mix de pagamentos:', error);
        return new Response(JSON.stringify({
            error: {
                code: 'PAYMENT_MIX_ERROR',
                message: error.message
            }
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
