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
        const period = url.searchParams.get('period') || 'D-7';
        const storeIds = url.searchParams.get('store_ids')?.split(',').filter(Boolean) || [];
        const channelIds = url.searchParams.get('channel_ids')?.split(',').filter(Boolean) || [];
        
        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

        if (!supabaseUrl || !serviceRoleKey) {
            throw new Error('Configuração Supabase ausente');
        }

        // Determinar período em dias
        let intervalDays = 7;
        if (period === 'D-1') intervalDays = 1;
        else if (period === 'D-30') intervalDays = 30;

        // Buscar vendas do período
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - intervalDays);
        
        let salesUrl = `${supabaseUrl}/rest/v1/sales?created_at=gte.${cutoffDate.toISOString()}&select=*`;
        
        if (storeIds.length > 0) {
            salesUrl += `&store_id=in.(${storeIds.join(',')})`;
        }
        if (channelIds.length > 0) {
            salesUrl += `&channel_id=in.(${channelIds.join(',')})`;
        }

        const salesResponse = await fetch(salesUrl, {
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
            }
        });

        if (!salesResponse.ok) {
            throw new Error('Falha ao buscar vendas');
        }

        const sales = await salesResponse.json();

        // Calcular KPIs
        const completed = sales.filter(s => s.sale_status_desc === 'COMPLETED');
        const cancelled = sales.filter(s => s.sale_status_desc === 'CANCELLED');

        const kpis = {
            total_vendas: completed.length,
            vendas_canceladas: cancelled.length,
            faturamento_total: completed.reduce((sum, s) => sum + parseFloat(s.total_amount), 0),
            ticket_medio: completed.length > 0 
                ? completed.reduce((sum, s) => sum + parseFloat(s.total_amount), 0) / completed.length 
                : 0,
            tempo_medio_preparo: completed.filter(s => s.production_seconds).length > 0
                ? completed.filter(s => s.production_seconds).reduce((sum, s) => sum + s.production_seconds, 0) / completed.filter(s => s.production_seconds).length
                : 0,
            tempo_medio_entrega: completed.filter(s => s.delivery_seconds).length > 0
                ? completed.filter(s => s.delivery_seconds).reduce((sum, s) => sum + s.delivery_seconds, 0) / completed.filter(s => s.delivery_seconds).length
                : 0,
            taxa_cancelamento: sales.length > 0 
                ? (cancelled.length / sales.length * 100) 
                : 0,
            periodo: period,
            dias: intervalDays
        };

        return new Response(JSON.stringify({ data: kpis }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Erro ao buscar KPIs:', error);
        return new Response(JSON.stringify({
            error: {
                code: 'KPI_FETCH_ERROR',
                message: error.message
            }
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
