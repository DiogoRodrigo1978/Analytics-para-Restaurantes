-- Migration: create_customer_analytics_views
-- Created at: 1762201802

-- View para calcular RFM dos clientes
CREATE MATERIALIZED VIEW mv_customer_rfm AS
WITH customer_metrics AS (
  SELECT 
    c.id as customer_id,
    c.name as customer_name,
    c.email,
    COUNT(s.id) as frequency,
    SUM(s.total_amount) FILTER (WHERE s.sale_status_desc = 'COMPLETED') as monetary,
    MAX(s.created_at) as last_purchase_date,
    EXTRACT(DAY FROM NOW() - MAX(s.created_at)) as recency_days
  FROM customers c
  LEFT JOIN sales s ON s.customer_id = c.id
  WHERE s.created_at >= NOW() - INTERVAL '180 days'
  GROUP BY c.id, c.name, c.email
),
rfm_scores AS (
  SELECT
    customer_id,
    customer_name,
    email,
    frequency,
    monetary,
    last_purchase_date,
    recency_days,
    NTILE(5) OVER (ORDER BY recency_days ASC) as r_score,
    NTILE(5) OVER (ORDER BY frequency DESC) as f_score,
    NTILE(5) OVER (ORDER BY monetary DESC) as m_score
  FROM customer_metrics
  WHERE frequency > 0
)
SELECT
  customer_id,
  customer_name,
  email,
  frequency,
  monetary,
  last_purchase_date,
  recency_days,
  r_score,
  f_score,
  m_score,
  (r_score + f_score + m_score) / 3.0 as rfm_score,
  CASE 
    WHEN r_score >= 4 AND f_score >= 4 AND m_score >= 4 THEN 'Champions'
    WHEN r_score >= 3 AND f_score >= 3 AND m_score >= 3 THEN 'Loyal Customers'
    WHEN r_score >= 4 AND f_score <= 2 THEN 'New Customers'
    WHEN r_score <= 2 AND f_score >= 3 THEN 'At Risk'
    WHEN r_score <= 2 AND f_score <= 2 THEN 'Lost Customers'
    WHEN m_score >= 4 THEN 'Big Spenders'
    ELSE 'Regular'
  END as segment
FROM rfm_scores;

CREATE INDEX idx_mv_customer_rfm_segment ON mv_customer_rfm(segment);
CREATE INDEX idx_mv_customer_rfm_customer ON mv_customer_rfm(customer_id);

-- View para Customer Lifetime Value
CREATE MATERIALIZED VIEW mv_customer_ltv AS
SELECT
  c.id as customer_id,
  c.name as customer_name,
  c.email,
  COUNT(s.id) as total_orders,
  SUM(s.total_amount) FILTER (WHERE s.sale_status_desc = 'COMPLETED') as total_revenue,
  AVG(s.total_amount) FILTER (WHERE s.sale_status_desc = 'COMPLETED') as avg_order_value,
  MIN(s.created_at) as first_purchase_date,
  MAX(s.created_at) as last_purchase_date,
  EXTRACT(DAY FROM MAX(s.created_at) - MIN(s.created_at)) as customer_lifespan_days,
  SUM(s.total_amount) FILTER (WHERE s.sale_status_desc = 'COMPLETED') / 
    NULLIF(EXTRACT(DAY FROM MAX(s.created_at) - MIN(s.created_at)), 0) * 365 as estimated_annual_value
FROM customers c
LEFT JOIN sales s ON s.customer_id = c.id
WHERE s.created_at >= NOW() - INTERVAL '180 days'
GROUP BY c.id, c.name, c.email
HAVING COUNT(s.id) > 0;

CREATE INDEX idx_mv_customer_ltv_customer ON mv_customer_ltv(customer_id);

-- Refresh inicial
REFRESH MATERIALIZED VIEW mv_customer_rfm;
REFRESH MATERIALIZED VIEW mv_customer_ltv;;