-- Migration: create_materialized_views
-- Created at: 1762200028

-- Materialized View: KPIs de Vendas D-1 (último dia)
CREATE MATERIALIZED VIEW mv_sales_kpi_d1 AS
SELECT
  store_id,
  channel_id,
  DATE(created_at) AS sale_date,
  COUNT(*) AS total_sales,
  COUNT(*) FILTER (WHERE sale_status_desc = 'COMPLETED') AS completed_sales,
  COUNT(*) FILTER (WHERE sale_status_desc = 'CANCELLED') AS cancelled_sales,
  SUM(total_amount) FILTER (WHERE sale_status_desc = 'COMPLETED') AS total_revenue,
  AVG(total_amount) FILTER (WHERE sale_status_desc = 'COMPLETED') AS avg_ticket,
  SUM(value_paid) FILTER (WHERE sale_status_desc = 'COMPLETED') AS revenue_paid,
  AVG(production_seconds) FILTER (WHERE sale_status_desc = 'COMPLETED') AS avg_production_time,
  AVG(delivery_seconds) FILTER (WHERE sale_status_desc = 'COMPLETED') AS avg_delivery_time
FROM sales
WHERE created_at >= CURRENT_DATE - INTERVAL '1 day'
GROUP BY store_id, channel_id, DATE(created_at);

CREATE INDEX idx_mv_sales_kpi_d1 ON mv_sales_kpi_d1 (sale_date, store_id, channel_id);

-- Materialized View: KPIs de Vendas D-7 (últimos 7 dias)
CREATE MATERIALIZED VIEW mv_sales_kpi_d7 AS
SELECT
  store_id,
  channel_id,
  DATE(created_at) AS sale_date,
  COUNT(*) AS total_sales,
  COUNT(*) FILTER (WHERE sale_status_desc = 'COMPLETED') AS completed_sales,
  COUNT(*) FILTER (WHERE sale_status_desc = 'CANCELLED') AS cancelled_sales,
  SUM(total_amount) FILTER (WHERE sale_status_desc = 'COMPLETED') AS total_revenue,
  AVG(total_amount) FILTER (WHERE sale_status_desc = 'COMPLETED') AS avg_ticket,
  SUM(value_paid) FILTER (WHERE sale_status_desc = 'COMPLETED') AS revenue_paid,
  AVG(production_seconds) FILTER (WHERE sale_status_desc = 'COMPLETED') AS avg_production_time,
  AVG(delivery_seconds) FILTER (WHERE sale_status_desc = 'COMPLETED') AS avg_delivery_time
FROM sales
WHERE created_at >= CURRENT_DATE - INTERVAL '7 days'
GROUP BY store_id, channel_id, DATE(created_at);

CREATE INDEX idx_mv_sales_kpi_d7 ON mv_sales_kpi_d7 (sale_date, store_id, channel_id);

-- Materialized View: KPIs de Vendas D-30 (últimos 30 dias)
CREATE MATERIALIZED VIEW mv_sales_kpi_d30 AS
SELECT
  store_id,
  channel_id,
  DATE(created_at) AS sale_date,
  COUNT(*) AS total_sales,
  COUNT(*) FILTER (WHERE sale_status_desc = 'COMPLETED') AS completed_sales,
  COUNT(*) FILTER (WHERE sale_status_desc = 'CANCELLED') AS cancelled_sales,
  SUM(total_amount) FILTER (WHERE sale_status_desc = 'COMPLETED') AS total_revenue,
  AVG(total_amount) FILTER (WHERE sale_status_desc = 'COMPLETED') AS avg_ticket,
  SUM(value_paid) FILTER (WHERE sale_status_desc = 'COMPLETED') AS revenue_paid,
  AVG(production_seconds) FILTER (WHERE sale_status_desc = 'COMPLETED') AS avg_production_time,
  AVG(delivery_seconds) FILTER (WHERE sale_status_desc = 'COMPLETED') AS avg_delivery_time
FROM sales
WHERE created_at >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY store_id, channel_id, DATE(created_at);

CREATE INDEX idx_mv_sales_kpi_d30 ON mv_sales_kpi_d30 (sale_date, store_id, channel_id);

-- Materialized View: Performance de Delivery por Região
CREATE MATERIALIZED VIEW mv_delivery_performance AS
SELECT
  da.city,
  da.neighborhood,
  c.name AS channel_name,
  COUNT(*) AS total_deliveries,
  AVG(s.delivery_seconds) AS avg_delivery_time,
  PERCENTILE_CONT(0.9) WITHIN GROUP (ORDER BY s.delivery_seconds) AS p90_delivery_time,
  AVG(ds.delivery_fee) AS avg_delivery_fee,
  COUNT(*) FILTER (WHERE s.delivery_seconds <= 2400) AS on_time_deliveries
FROM sales s
JOIN delivery_addresses da ON da.sale_id = s.id
JOIN delivery_sales ds ON ds.sale_id = s.id
JOIN channels c ON c.id = s.channel_id
WHERE s.sale_status_desc = 'COMPLETED'
  AND s.created_at >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY da.city, da.neighborhood, c.name;

CREATE INDEX idx_mv_delivery_performance ON mv_delivery_performance (city, neighborhood);

-- Materialized View: Top Produtos
CREATE MATERIALIZED VIEW mv_top_products AS
SELECT
  p.id AS product_id,
  p.name AS product_name,
  c.name AS category_name,
  COUNT(ps.id) AS times_sold,
  SUM(ps.quantity) AS total_quantity,
  SUM(ps.total_price) AS total_revenue,
  AVG(ps.total_price / ps.quantity) AS avg_price
FROM product_sales ps
JOIN products p ON p.id = ps.product_id
JOIN categories c ON c.id = p.category_id
JOIN sales s ON s.id = ps.sale_id
WHERE s.sale_status_desc = 'COMPLETED'
  AND s.created_at >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY p.id, p.name, c.name;

CREATE INDEX idx_mv_top_products ON mv_top_products (total_revenue DESC);;