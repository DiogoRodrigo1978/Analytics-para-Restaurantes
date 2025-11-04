-- Migration: create_performance_indexes
-- Created at: 1762200002

-- Índices para sales (tabela mais consultada)
CREATE INDEX idx_sales_date_status ON sales (DATE(created_at), sale_status_desc);
CREATE INDEX idx_sales_store_channel_date ON sales (store_id, channel_id, created_at) INCLUDE (total_amount, value_paid);
CREATE INDEX idx_sales_status_date ON sales (sale_status_desc, created_at);
CREATE INDEX idx_sales_created_at ON sales (created_at DESC);
CREATE INDEX idx_sales_customer ON sales (customer_id);

-- Índices para product_sales
CREATE INDEX idx_product_sales_product_sale ON product_sales (product_id, sale_id);
CREATE INDEX idx_product_sales_sale ON product_sales (sale_id);

-- Índices para item_product_sales
CREATE INDEX idx_item_product_sales_item ON item_product_sales (item_id) INCLUDE (additional_price);
CREATE INDEX idx_item_product_sales_product_sale ON item_product_sales (product_sale_id, item_id);

-- Índices para delivery
CREATE INDEX idx_delivery_addresses_neighborhood_city ON delivery_addresses (neighborhood, city);
CREATE INDEX idx_delivery_addresses_sale ON delivery_addresses (sale_id);
CREATE INDEX idx_delivery_addresses_location ON delivery_addresses (latitude, longitude);
CREATE INDEX idx_delivery_sales_sale ON delivery_sales (sale_id);

-- Índices para payments
CREATE INDEX idx_payments_type ON payments (payment_type_id);
CREATE INDEX idx_payments_sale ON payments (sale_id);

-- Índices para coupon_sales
CREATE INDEX idx_coupon_sales_coupon ON coupon_sales (coupon_id);
CREATE INDEX idx_coupon_sales_sale ON coupon_sales (sale_id);

-- Índices para catálogo
CREATE INDEX idx_products_category ON products (category_id);
CREATE INDEX idx_products_brand ON products (brand_id);
CREATE INDEX idx_categories_brand ON categories (brand_id);;