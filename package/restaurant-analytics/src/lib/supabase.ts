import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://jtggrlzbnthtjohqkjfc.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp0Z2dybHpibnRodGpvaHFramZjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIxOTMyNjksImV4cCI6MjA3Nzc2OTI2OX0.Dzf56tqH_Mb73t8MTA9iGR5iHxgkHC-w3ibSK__ox2g';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Base URL for Edge Functions
const functionsUrl = `${supabaseUrl}/functions/v1`;

// Funções auxiliares para chamar as Edge Functions usando fetch direto
export const fetchKPIs = async (period: string = 'D-7', storeIds?: number[], channelIds?: number[]) => {
  const params = new URLSearchParams({ period });
  if (storeIds && storeIds.length > 0) params.append('store_ids', storeIds.join(','));
  if (channelIds && channelIds.length > 0) params.append('channel_ids', channelIds.join(','));

  const response = await fetch(`${functionsUrl}/kpis-vendas?${params.toString()}`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${supabaseAnonKey}`,
      'apikey': supabaseAnonKey,
    },
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  const data = await response.json();
  return data?.data || data;
};

export const fetchProductRanking = async (limit: number = 20, period: string = 'D-30') => {
  const params = new URLSearchParams({ 
    limit: limit.toString(),
    period 
  });

  const response = await fetch(`${functionsUrl}/ranking-produtos?${params.toString()}`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${supabaseAnonKey}`,
      'apikey': supabaseAnonKey,
    },
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  const data = await response.json();
  return data?.data || data;
};

export const fetchDeliveryPerformance = async (period: string = 'D-30') => {
  const params = new URLSearchParams({ period });

  const response = await fetch(`${functionsUrl}/performance-delivery?${params.toString()}`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${supabaseAnonKey}`,
      'apikey': supabaseAnonKey,
    },
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  const data = await response.json();
  return data?.data || data;
};

export const fetchPaymentMix = async (period: string = 'D-30') => {
  const params = new URLSearchParams({ period });

  const response = await fetch(`${functionsUrl}/mix-pagamentos?${params.toString()}`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${supabaseAnonKey}`,
      'apikey': supabaseAnonKey,
    },
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  const data = await response.json();
  return data?.data || data;
};


// Customer Analytics Edge Function
export const fetchCustomerAnalytics = async (type?: string) => {
  const { data: { session } } = await supabase.auth.getSession();
  
  const params = type ? `?type=${type}` : '';
  const response = await fetch(`${functionsUrl}/customer-analytics${params}`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${session?.access_token || supabaseAnonKey}`,
      'apikey': supabaseAnonKey,
    },
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  const data = await response.json();
  return data?.data || data;
};

// Dashboard CRUD Edge Functions
export const getDashboards = async () => {
  const { data: { session } } = await supabase.auth.getSession();
  
  const response = await fetch(`${functionsUrl}/dashboard-crud`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${session?.access_token || supabaseAnonKey}`,
      'apikey': supabaseAnonKey,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  const data = await response.json();
  return data?.data || data;
};

export const getDashboardById = async (dashboardId: number) => {
  const { data: { session } } = await supabase.auth.getSession();
  
  const response = await fetch(`${functionsUrl}/dashboard-crud?id=${dashboardId}`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${session?.access_token || supabaseAnonKey}`,
      'apikey': supabaseAnonKey,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  const data = await response.json();
  return data?.data || data;
};

export const createDashboard = async (dashboardData: any) => {
  const { data: { session } } = await supabase.auth.getSession();
  
  const response = await fetch(`${functionsUrl}/dashboard-crud`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${session?.access_token || supabaseAnonKey}`,
      'apikey': supabaseAnonKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(dashboardData),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error?.message || `HTTP error! status: ${response.status}`);
  }

  const data = await response.json();
  return data?.data || data;
};

export const updateDashboard = async (dashboardId: number, dashboardData: any) => {
  const { data: { session } } = await supabase.auth.getSession();
  
  const response = await fetch(`${functionsUrl}/dashboard-crud`, {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${session?.access_token || supabaseAnonKey}`,
      'apikey': supabaseAnonKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ id: dashboardId, ...dashboardData }),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error?.message || `HTTP error! status: ${response.status}`);
  }

  const data = await response.json();
  return data?.data || data;
};

export const deleteDashboard = async (dashboardId: number) => {
  const { data: { session } } = await supabase.auth.getSession();
  
  const response = await fetch(`${functionsUrl}/dashboard-crud?id=${dashboardId}`, {
    method: 'DELETE',
    headers: {
      'Authorization': `Bearer ${session?.access_token || supabaseAnonKey}`,
      'apikey': supabaseAnonKey,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error?.message || `HTTP error! status: ${response.status}`);
  }

  const data = await response.json();
  return data?.data || data;
};


// Init User Edge Function - Cria restaurant_user se não existir
export const initializeUser = async () => {
  const { data: { session } } = await supabase.auth.getSession();
  
  if (!session) {
    throw new Error('Usuário não autenticado');
  }

  const response = await fetch(`${functionsUrl}/init-user`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${session.access_token}`,
      'apikey': supabaseAnonKey,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error?.message || `HTTP error! status: ${response.status}`);
  }

  const data = await response.json();
  return data?.data || data;
};
