-- Migration: create_dashboard_builder_tables
-- Created at: 1762201770

-- Tabela para armazenar dashboards personalizados
CREATE TABLE custom_dashboards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES restaurant_users(id) ON DELETE CASCADE,
  brand_id INTEGER NOT NULL REFERENCES brands(id),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  layout JSONB NOT NULL DEFAULT '[]',
  is_public BOOLEAN DEFAULT FALSE,
  is_default BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_custom_dashboards_user ON custom_dashboards(user_id);
CREATE INDEX idx_custom_dashboards_brand ON custom_dashboards(brand_id);

-- Tabela para compartilhamentos de dashboards
CREATE TABLE dashboard_shares (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dashboard_id UUID NOT NULL REFERENCES custom_dashboards(id) ON DELETE CASCADE,
  shared_with_user_id UUID REFERENCES restaurant_users(id) ON DELETE CASCADE,
  shared_by_user_id UUID NOT NULL REFERENCES restaurant_users(id),
  can_edit BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_dashboard_shares_dashboard ON dashboard_shares(dashboard_id);
CREATE INDEX idx_dashboard_shares_shared_with ON dashboard_shares(shared_with_user_id);

-- Tabela para widgets disponíveis
CREATE TABLE dashboard_widgets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  widget_type VARCHAR(100) NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  default_config JSONB DEFAULT '{}',
  icon VARCHAR(50),
  category VARCHAR(100),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Inserir widgets padrão
INSERT INTO dashboard_widgets (widget_type, name, description, default_config, icon, category) VALUES
('kpi_card', 'KPI Card', 'Cartão de métrica única com valor e tendência', '{"metric": "faturamento_total", "format": "currency"}', 'trending-up', 'KPIs'),
('bar_chart', 'Gráfico de Barras', 'Gráfico de barras para comparações', '{"dataSource": "products", "metric": "revenue"}', 'bar-chart', 'Gráficos'),
('line_chart', 'Gráfico de Linha', 'Gráfico de linha temporal', '{"dataSource": "sales", "metric": "revenue"}', 'line-chart', 'Gráficos'),
('pie_chart', 'Gráfico de Pizza', 'Gráfico de pizza para distribuição', '{"dataSource": "payments", "metric": "distribution"}', 'pie-chart', 'Gráficos'),
('data_table', 'Tabela de Dados', 'Tabela com múltiplas colunas', '{"dataSource": "products", "columns": ["name", "revenue"]}', 'table', 'Tabelas'),
('customer_rfm', 'Segmentação RFM', 'Análise de clientes por Recência, Frequência e Valor', '{"segments": 5}', 'users', 'Customer Analytics'),
('customer_ltv', 'Lifetime Value', 'Valor vitalício de clientes', '{"period": "all"}', 'dollar-sign', 'Customer Analytics');

-- RLS para custom_dashboards
ALTER TABLE custom_dashboards ENABLE ROW LEVEL SECURITY;

CREATE POLICY custom_dashboards_tenant_isolation ON custom_dashboards
  USING (
    EXISTS (
      SELECT 1 FROM restaurant_users ru
      WHERE ru.id = custom_dashboards.user_id
        AND ru.brand_id = custom_dashboards.brand_id
        AND ru.auth_user_id = auth.uid()
    )
  );

-- RLS para dashboard_shares
ALTER TABLE dashboard_shares ENABLE ROW LEVEL SECURITY;

CREATE POLICY dashboard_shares_access ON dashboard_shares
  USING (
    shared_with_user_id IN (
      SELECT id FROM restaurant_users WHERE auth_user_id = auth.uid()
    )
    OR shared_by_user_id IN (
      SELECT id FROM restaurant_users WHERE auth_user_id = auth.uid()
    )
  );;