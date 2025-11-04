-- Migration: create_transactional_tables
-- Created at: 1762199987

-- Vendas
CREATE TABLE sales (
  id SERIAL PRIMARY KEY,
  store_id INTEGER NOT NULL REFERENCES stores(id),
  sub_brand_id INTEGER REFERENCES sub_brands(id),
  customer_id INTEGER REFERENCES customers(id),
  channel_id INTEGER NOT NULL REFERENCES channels(id),
  sale_status_desc VARCHAR(50) NOT NULL,
  total_amount DECIMAL(10,2) NOT NULL,
  value_paid DECIMAL(10,2) NOT NULL,
  production_seconds INTEGER,
  delivery_seconds INTEGER,
  created_at TIMESTAMP DEFAULT NOW(),
  FOREIGN KEY (sale_status_desc) REFERENCES sale_statuses(status_code)
);

-- Produtos vendidos
CREATE TABLE product_sales (
  id SERIAL PRIMARY KEY,
  sale_id INTEGER NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id),
  quantity INTEGER NOT NULL DEFAULT 1,
  base_price DECIMAL(10,2) NOT NULL,
  total_price DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Itens/customizações de produtos
CREATE TABLE item_product_sales (
  id SERIAL PRIMARY KEY,
  product_sale_id INTEGER NOT NULL REFERENCES product_sales(id) ON DELETE CASCADE,
  item_id INTEGER NOT NULL REFERENCES items(id),
  option_group_id INTEGER REFERENCES option_groups(id),
  quantity INTEGER NOT NULL DEFAULT 1,
  additional_price DECIMAL(10,2) DEFAULT 0,
  price DECIMAL(10,2) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Customizações aninhadas
CREATE TABLE item_item_product_sales (
  id SERIAL PRIMARY KEY,
  item_product_sale_id INTEGER NOT NULL REFERENCES item_product_sales(id) ON DELETE CASCADE,
  item_id INTEGER NOT NULL REFERENCES items(id),
  option_group_id INTEGER REFERENCES option_groups(id),
  quantity INTEGER NOT NULL DEFAULT 1,
  additional_price DECIMAL(10,2) DEFAULT 0,
  price DECIMAL(10,2) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Entregas
CREATE TABLE delivery_sales (
  id SERIAL PRIMARY KEY,
  sale_id INTEGER NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  status VARCHAR(50) NOT NULL,
  delivery_fee DECIMAL(10,2) DEFAULT 0,
  courier_fee DECIMAL(10,2) DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE delivery_addresses (
  id SERIAL PRIMARY KEY,
  sale_id INTEGER NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  delivery_sale_id INTEGER REFERENCES delivery_sales(id) ON DELETE CASCADE,
  street VARCHAR(255),
  number VARCHAR(20),
  complement VARCHAR(255),
  neighborhood VARCHAR(100),
  city VARCHAR(100),
  state VARCHAR(50),
  postal_code VARCHAR(20),
  latitude DECIMAL(10,8),
  longitude DECIMAL(11,8),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Pagamentos
CREATE TABLE payments (
  id SERIAL PRIMARY KEY,
  sale_id INTEGER NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  payment_type_id INTEGER NOT NULL REFERENCES payment_types(id),
  value DECIMAL(10,2) NOT NULL,
  is_online BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Cupons utilizados em vendas
CREATE TABLE coupon_sales (
  id SERIAL PRIMARY KEY,
  sale_id INTEGER NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  coupon_id INTEGER NOT NULL REFERENCES coupons(id),
  value DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);;