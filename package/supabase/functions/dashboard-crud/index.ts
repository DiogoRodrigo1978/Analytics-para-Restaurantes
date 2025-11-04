Deno.serve(async (req) => {
    const corsHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
        'Access-Control-Allow-Methods': 'POST, GET, PUT, DELETE, OPTIONS',
        'Access-Control-Max-Age': '86400',
    };

    if (req.method === 'OPTIONS') {
        return new Response(null, { status: 200, headers: corsHeaders });
    }

    try {
        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

        if (!supabaseUrl || !serviceRoleKey) {
            throw new Error('Configuração Supabase ausente');
        }

        const authHeader = req.headers.get('authorization');
        if (!authHeader) {
            throw new Error('Autenticação necessária');
        }

        const token = authHeader.replace('Bearer ', '');

        // Verificar usuário
        const userResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'apikey': serviceRoleKey
            }
        });

        if (!userResponse.ok) {
            throw new Error('Token inválido');
        }

        const userData = await userResponse.json();
        const authUserId = userData.id;

        // Buscar restaurant_user
        const restaurantUserUrl = `${supabaseUrl}/rest/v1/restaurant_users?auth_user_id=eq.${authUserId}&select=*`;
        const ruResponse = await fetch(restaurantUserUrl, {
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
            }
        });

        const restaurantUsers = await ruResponse.json();
        if (!restaurantUsers || restaurantUsers.length === 0) {
            throw new Error('Usuário não encontrado');
        }

        const restaurantUser = restaurantUsers[0];

        if (req.method === 'GET') {
            // Listar dashboards do usuário
            const dashboardsUrl = `${supabaseUrl}/rest/v1/custom_dashboards?user_id=eq.${restaurantUser.id}&select=*&order=created_at.desc`;
            
            const response = await fetch(dashboardsUrl, {
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey,
                }
            });

            const dashboards = await response.json();

            // Buscar dashboards compartilhados com o usuário
            const sharedUrl = `${supabaseUrl}/rest/v1/dashboard_shares?shared_with_user_id=eq.${restaurantUser.id}&select=*,dashboard:custom_dashboards(*)`;
            const sharedResponse = await fetch(sharedUrl, {
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey,
                }
            });

            const sharedDashboards = await sharedResponse.json();

            return new Response(JSON.stringify({ 
                data: {
                    own: dashboards,
                    shared: sharedDashboards
                }
            }), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });

        } else if (req.method === 'POST') {
            // Criar novo dashboard
            const body = await req.json();
            const { name, description, layout, is_default } = body;

            const newDashboard = {
                user_id: restaurantUser.id,
                brand_id: restaurantUser.brand_id,
                name,
                description: description || '',
                layout: layout || [],
                is_default: is_default || false
            };

            const response = await fetch(`${supabaseUrl}/rest/v1/custom_dashboards`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey,
                    'Content-Type': 'application/json',
                    'Prefer': 'return=representation'
                },
                body: JSON.stringify(newDashboard)
            });

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Falha ao criar dashboard: ${error}`);
            }

            const data = await response.json();

            return new Response(JSON.stringify({ data: data[0] }), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });

        } else if (req.method === 'PUT') {
            // Atualizar dashboard
            const url = new URL(req.url);
            const dashboardId = url.searchParams.get('id');

            if (!dashboardId) {
                throw new Error('ID do dashboard é necessário');
            }

            const body = await req.json();
            const { name, description, layout, is_default } = body;

            const updates = {};
            if (name !== undefined) updates.name = name;
            if (description !== undefined) updates.description = description;
            if (layout !== undefined) updates.layout = layout;
            if (is_default !== undefined) updates.is_default = is_default;
            updates.updated_at = new Date().toISOString();

            const response = await fetch(`${supabaseUrl}/rest/v1/custom_dashboards?id=eq.${dashboardId}&user_id=eq.${restaurantUser.id}`, {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey,
                    'Content-Type': 'application/json',
                    'Prefer': 'return=representation'
                },
                body: JSON.stringify(updates)
            });

            if (!response.ok) {
                throw new Error('Falha ao atualizar dashboard');
            }

            const data = await response.json();

            return new Response(JSON.stringify({ data: data[0] }), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });

        } else if (req.method === 'DELETE') {
            // Deletar dashboard
            const url = new URL(req.url);
            const dashboardId = url.searchParams.get('id');

            if (!dashboardId) {
                throw new Error('ID do dashboard é necessário');
            }

            const response = await fetch(`${supabaseUrl}/rest/v1/custom_dashboards?id=eq.${dashboardId}&user_id=eq.${restaurantUser.id}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey,
                }
            });

            if (!response.ok) {
                throw new Error('Falha ao deletar dashboard');
            }

            return new Response(JSON.stringify({ success: true }), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

    } catch (error) {
        console.error('Erro em dashboard CRUD:', error);
        return new Response(JSON.stringify({
            error: {
                code: 'DASHBOARD_CRUD_ERROR',
                message: error.message
            }
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
