-- Migration: create_core_schema
-- Created at: 1762199969

-- Brands e Sub-brands
CREATE TABLE brands (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE sub_brands (
  id SERIAL PRIMARY KEY,
  brand_id INTEGER NOT NULL REFERENCES brands(id),
  name VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Lojas
CREATE TABLE stores (
  id SERIAL PRIMARY KEY,
  brand_id INTEGER NOT NULL REFERENCES brands(id),
  sub_brand_id INTEGER REFERENCES sub_brands(id),
  name VARCHAR(255) NOT NULL,
  address TEXT,
  city VARCHAR(100),
  state VARCHAR(50),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Canais de venda
CREATE TABLE channels (
  id SERIAL PRIMARY KEY,
  brand_id INTEGER NOT NULL REFERENCES brands(id),
  name VARCHAR(100) NOT NULL,
  channel_type VARCHAR(50) NOT NULL CHECK (channel_type IN ('PRESENCIAL', 'IFOOD', 'RAPPI', 'OUTROS')),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Catálogo de produtos
CREATE TABLE categories (
  id SERIAL PRIMARY KEY,
  brand_id INTEGER NOT NULL REFERENCES brands(id),
  sub_brand_id INTEGER REFERENCES sub_brands(id),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE products (
  id SERIAL PRIMARY KEY,
  brand_id INTEGER NOT NULL REFERENCES brands(id),
  sub_brand_id INTEGER REFERENCES sub_brands(id),
  category_id INTEGER REFERENCES categories(id),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  base_price DECIMAL(10,2) NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE option_groups (
  id SERIAL PRIMARY KEY,
  brand_id INTEGER NOT NULL REFERENCES brands(id),
  name VARCHAR(255) NOT NULL,
  min_options INTEGER DEFAULT 0,
  max_options INTEGER,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE items (
  id SERIAL PRIMARY KEY,
  brand_id INTEGER NOT NULL REFERENCES brands(id),
  name VARCHAR(255) NOT NULL,
  additional_price DECIMAL(10,2) DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE items_option_groups (
  id SERIAL PRIMARY KEY,
  item_id INTEGER NOT NULL REFERENCES items(id),
  option_group_id INTEGER NOT NULL REFERENCES option_groups(id),
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(item_id, option_group_id)
);

-- Clientes
CREATE TABLE customers (
  id SERIAL PRIMARY KEY,
  brand_id INTEGER NOT NULL REFERENCES brands(id),
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255),
  phone VARCHAR(50),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Status de vendas
CREATE TABLE sale_statuses (
  id SERIAL PRIMARY KEY,
  status_code VARCHAR(50) NOT NULL UNIQUE,
  description VARCHAR(255) NOT NULL
);

-- Tipos de pagamento
CREATE TABLE payment_types (
  id SERIAL PRIMARY KEY,
  brand_id INTEGER NOT NULL REFERENCES brands(id),
  name VARCHAR(100) NOT NULL,
  is_online BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Cupons
CREATE TABLE coupons (
  id SERIAL PRIMARY KEY,
  brand_id INTEGER NOT NULL REFERENCES brands(id),
  code VARCHAR(50) NOT NULL UNIQUE,
  discount_type VARCHAR(20) NOT NULL CHECK (discount_type IN ('PERCENTAGE', 'FIXED')),
  discount_value DECIMAL(10,2) NOT NULL,
  valid_from DATE,
  valid_until DATE,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Inserir status de venda padrão
INSERT INTO sale_statuses (status_code, description) VALUES
('COMPLETED', 'Venda concluída'),
('CANCELLED', 'Venda cancelada'),
('PENDING', 'Venda pendente'),
('REFUNDED', 'Venda reembolsada');;