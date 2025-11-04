-- Migration: create_auth_and_rls
-- Created at: 1762200045

-- Tabela de usuários da plataforma
CREATE TABLE restaurant_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID REFERENCES auth.users(id),
  brand_id INTEGER NOT NULL REFERENCES brands(id),
  email VARCHAR(255) NOT NULL UNIQUE,
  name VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL CHECK (role IN ('OWNER', 'MANAGER', 'OPERATOR')),
  store_ids INTEGER[] DEFAULT '{}',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_restaurant_users_auth ON restaurant_users (auth_user_id);
CREATE INDEX idx_restaurant_users_brand ON restaurant_users (brand_id);

-- Enable RLS em tabelas principais
ALTER TABLE sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para sales (isolamento por brand através de store)
CREATE POLICY sales_tenant_isolation ON sales
  USING (
    EXISTS (
      SELECT 1 FROM restaurant_users ru
      JOIN stores st ON st.brand_id = ru.brand_id
      WHERE ru.auth_user_id = auth.uid()
        AND sales.store_id = st.id
    )
  );

-- Políticas RLS para product_sales
CREATE POLICY product_sales_tenant_isolation ON product_sales
  USING (
    EXISTS (
      SELECT 1 FROM sales s
      JOIN stores st ON st.id = s.store_id
      JOIN restaurant_users ru ON ru.brand_id = st.brand_id
      WHERE ru.auth_user_id = auth.uid()
        AND product_sales.sale_id = s.id
    )
  );

-- Políticas RLS para customers
CREATE POLICY customers_tenant_isolation ON customers
  USING (
    EXISTS (
      SELECT 1 FROM restaurant_users ru
      WHERE ru.auth_user_id = auth.uid()
        AND customers.brand_id = ru.brand_id
    )
  );

-- Políticas RLS para stores
CREATE POLICY stores_tenant_isolation ON stores
  USING (
    EXISTS (
      SELECT 1 FROM restaurant_users ru
      WHERE ru.auth_user_id = auth.uid()
        AND stores.brand_id = ru.brand_id
    )
  );

-- Políticas RLS para products
CREATE POLICY products_tenant_isolation ON products
  USING (
    EXISTS (
      SELECT 1 FROM restaurant_users ru
      WHERE ru.auth_user_id = auth.uid()
        AND products.brand_id = ru.brand_id
    )
  );;