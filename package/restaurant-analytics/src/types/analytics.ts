export interface KPIs {
  total_vendas: number;
  vendas_canceladas: number;
  faturamento_total: number;
  ticket_medio: number;
  tempo_medio_preparo: number;
  tempo_medio_entrega: number;
  taxa_cancelamento: number;
  periodo?: string;
  dias?: number;
}

export interface ProductRanking {
  product_id: number;
  product_name: string;
  category_id: number;
  times_sold: number;
  total_quantity: number;
  total_revenue: number;
  ranking: number;
  avg_price: number;
}

export interface DeliveryPerformance {
  city: string;
  neighborhood: string;
  total_deliveries: number;
  avg_delivery_time: number;
  p90_delivery_time: number;
  on_time_deliveries: number;
  on_time_rate: number;
}

export interface PaymentMixItem {
  payment_type_id: number;
  payment_type_name: string;
  is_online: boolean;
  count: number;
  total_value: number;
  percent_by_count: number;
  percent_by_value: number;
  avg_ticket: number;
}

export interface PaymentMix {
  mix: PaymentMixItem[];
  summary: {
    total_transactions: number;
    total_value: number;
    avg_ticket: number;
  };
}
