Deno.serve(async (req) => {
    const corsHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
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
        const email = userData.email;
        const name = userData.user_metadata?.name || email.split('@')[0];

        // Verificar se restaurant_user já existe
        const checkUrl = `${supabaseUrl}/rest/v1/restaurant_users?auth_user_id=eq.${authUserId}&select=*`;
        const checkResponse = await fetch(checkUrl, {
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
            }
        });

        const existing = await checkResponse.json();
        if (existing && existing.length > 0) {
            return new Response(JSON.stringify({ 
                data: existing[0],
                message: 'Usuário já existe'
            }), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        // Criar restaurant_user
        const newUser = {
            auth_user_id: authUserId,
            brand_id: 1, // Brand padrão para demo
            email,
            name,
            role: 'OWNER',
            is_active: true
        };

        const createResponse = await fetch(`${supabaseUrl}/rest/v1/restaurant_users`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
                'Content-Type': 'application/json',
                'Prefer': 'return=representation'
            },
            body: JSON.stringify(newUser)
        });

        if (!createResponse.ok) {
            const error = await createResponse.text();
            throw new Error(`Falha ao criar usuário: ${error}`);
        }

        const createdUser = await createResponse.json();

        return new Response(JSON.stringify({ 
            data: createdUser[0],
            message: 'Usuário criado com sucesso'
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Erro em init-user:', error);
        return new Response(JSON.stringify({
            error: {
                code: 'INIT_USER_ERROR',
                message: error.message
            }
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
