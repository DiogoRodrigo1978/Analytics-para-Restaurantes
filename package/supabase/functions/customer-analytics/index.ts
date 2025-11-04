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
        const analysisType = url.searchParams.get('type') || 'rfm';
        
        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

        if (!supabaseUrl || !serviceRoleKey) {
            throw new Error('Configuração Supabase ausente');
        }

        let data;

        if (analysisType === 'rfm') {
            // Buscar dados RFM
            const rfmUrl = `${supabaseUrl}/rest/v1/mv_customer_rfm?select=*&order=rfm_score.desc&limit=100`;
            
            const response = await fetch(rfmUrl, {
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey,
                }
            });

            if (!response.ok) {
                throw new Error('Falha ao buscar dados RFM');
            }

            const rfmData = await response.json();
            
            // Agrupar por segmento
            const segments = {};
            for (const customer of rfmData) {
                if (!segments[customer.segment]) {
                    segments[customer.segment] = {
                        segment: customer.segment,
                        count: 0,
                        total_revenue: 0,
                        avg_frequency: 0,
                        customers: []
                    };
                }
                segments[customer.segment].count += 1;
                segments[customer.segment].total_revenue += parseFloat(customer.monetary || 0);
                segments[customer.segment].avg_frequency += customer.frequency;
                segments[customer.segment].customers.push({
                    id: customer.customer_id,
                    name: customer.customer_name,
                    email: customer.email,
                    frequency: customer.frequency,
                    monetary: customer.monetary,
                    recency_days: customer.recency_days,
                    rfm_score: customer.rfm_score
                });
            }

            // Calcular médias
            for (const segment in segments) {
                segments[segment].avg_frequency = segments[segment].avg_frequency / segments[segment].count;
            }

            data = {
                segments: Object.values(segments),
                total_customers: rfmData.length
            };

        } else if (analysisType === 'ltv') {
            // Buscar dados LTV
            const ltvUrl = `${supabaseUrl}/rest/v1/mv_customer_ltv?select=*&order=total_revenue.desc&limit=100`;
            
            const response = await fetch(ltvUrl, {
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey,
                }
            });

            if (!response.ok) {
                throw new Error('Falha ao buscar dados LTV');
            }

            data = await response.json();

        } else if (analysisType === 'at-risk') {
            // Clientes em risco (não compraram há mais de 30 dias e tinham comprado 3+ vezes)
            const rfmUrl = `${supabaseUrl}/rest/v1/mv_customer_rfm?select=*&segment=eq.At Risk&order=monetary.desc`;
            
            const response = await fetch(rfmUrl, {
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey,
                }
            });

            if (!response.ok) {
                throw new Error('Falha ao buscar clientes em risco');
            }

            data = await response.json();
        }

        return new Response(JSON.stringify({ data }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Erro em customer analytics:', error);
        return new Response(JSON.stringify({
            error: {
                code: 'CUSTOMER_ANALYTICS_ERROR',
                message: error.message
            }
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
