Deno.serve(async (req) => {
    const corsHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
        'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
        'Access-Control-Allow-Age': '86400',
    };

    if (req.method === 'OPTIONS') {
        return new Response(null, { status: 200, headers: corsHeaders });
    }

    try {
        const url = new URL(req.url);
        const limit = parseInt(url.searchParams.get('limit') || '20');
        const period = url.searchParams.get('period') || 'D-30';
        
        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

        if (!supabaseUrl || !serviceRoleKey) {
            throw new Error('Configuração Supabase ausente');
        }

        // Determinar período
        let intervalDays = 30;
        if (period === 'D-7') intervalDays = 7;
        else if (period === 'D-1') intervalDays = 1;

        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - intervalDays);

        // Buscar product_sales com joins
        const productSalesUrl = `${supabaseUrl}/rest/v1/product_sales?select=*,sale:sales!inner(*),product:products!inner(*)&sale.created_at=gte.${cutoffDate.toISOString()}&sale.sale_status_desc=eq.COMPLETED`;

        const response = await fetch(productSalesUrl, {
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
            }
        });

        if (!response.ok) {
            throw new Error('Falha ao buscar produtos');
        }

        const productSales = await response.json();

        // Agrupar por produto
        const productMap = new Map();
        
        for (const ps of productSales) {
            if (!ps.product || !ps.product.id) continue;
            
            const productId = ps.product.id;
            if (!productMap.has(productId)) {
                productMap.set(productId, {
                    product_id: productId,
                    product_name: ps.product.name,
                    category_id: ps.product.category_id,
                    times_sold: 0,
                    total_quantity: 0,
                    total_revenue: 0,
                });
            }
            
            const product = productMap.get(productId);
            product.times_sold += 1;
            product.total_quantity += ps.quantity;
            product.total_revenue += parseFloat(ps.total_price);
        }

        // Converter para array e ordenar
        const ranking = Array.from(productMap.values())
            .sort((a, b) => b.total_revenue - a.total_revenue)
            .slice(0, limit)
            .map((p, index) => ({
                ...p,
                ranking: index + 1,
                avg_price: p.total_quantity > 0 ? p.total_revenue / p.total_quantity : 0
            }));

        return new Response(JSON.stringify({ data: ranking }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Erro ao buscar ranking:', error);
        return new Response(JSON.stringify({
            error: {
                code: 'RANKING_FETCH_ERROR',
                message: error.message
            }
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
