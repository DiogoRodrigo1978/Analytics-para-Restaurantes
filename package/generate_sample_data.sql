-- Inserir Brand e Sub-brands
INSERT INTO brands (name) VALUES
('Restaurante Maria') RETURNING id \gset brand_
INSERT INTO sub_brands (brand_id, name) VALUES
(1, 'Maria Centro'),
(1, 'Maria Norte'),
(1, 'Maria Sul');

-- Inserir Lojas
INSERT INTO stores (brand_id, sub_brand_id, name, city, state) VALUES
(1, 1, 'Maria Centro - Loja 1', 'São Paulo', 'SP'),
(1, 1, 'Maria Centro - Loja 2', 'São Paulo', 'SP'),
(1, 2, 'Maria Norte - Loja 1', 'São Paulo', 'SP'),
(1, 2, 'Maria Norte - Loja 2', 'São Paulo', 'SP'),
(1, 3, 'Maria Sul - Loja 1', 'São Paulo', 'SP');

-- Inserir Canais
INSERT INTO channels (brand_id, name, channel_type) VALUES
(1, 'Presencial', 'PRESENCIAL'),
(1, 'iFood', 'IFOOD'),
(1, 'Rappi', 'RAPPI'),
(1, 'Delivery Próprio', 'OUTROS');

-- Inserir Categorias
INSERT INTO categories (brand_id, name, description) VALUES
(1, 'Pratos Principais', 'Pratos principais do cardápio'),
(1, 'Bebidas', 'Bebidas variadas'),
(1, 'Sobremesas', 'Doces e sobremesas'),
(1, 'Acompanhamentos', 'Guarnições e acompanhamentos');

-- Inserir Produtos
INSERT INTO products (brand_id, category_id, name, base_price) VALUES
(1, 1, 'Feijoada Completa', 45.90),
(1, 1, 'Picanha Grelhada', 68.50),
(1, 1, 'Frango à Parmegiana', 38.90),
(1, 1, 'Lasanha Bolonhesa', 35.50),
(1, 1, 'Salmão Grelhado', 72.00),
(1, 2, 'Refrigerante', 6.50),
(1, 2, 'Suco Natural', 12.00),
(1, 2, 'Cerveja', 9.90),
(1, 2, 'Água', 4.50),
(1, 3, 'Pudim', 15.00),
(1, 3, 'Petit Gateau', 22.00),
(1, 3, 'Sorvete', 18.00),
(1, 4, 'Arroz', 8.00),
(1, 4, 'Batata Frita', 12.00),
(1, 4, 'Salada', 10.00);

-- Inserir Option Groups
INSERT INTO option_groups (brand_id, name, min_options, max_options) VALUES
(1, 'Ponto da Carne', 1, 1),
(1, 'Adicionais', 0, 5),
(1, 'Bebida', 0, 3);

-- Inserir Items
INSERT INTO items (brand_id, name, additional_price) VALUES
(1, 'Mal Passado', 0),
(1, 'Ao Ponto', 0),
(1, 'Bem Passado', 0),
(1, 'Queijo Extra', 5.00),
(1, 'Bacon Extra', 6.00),
(1, 'Molho Extra', 3.00);

-- Inserir Tipos de Pagamento
INSERT INTO payment_types (brand_id, name, is_online) VALUES
(1, 'Dinheiro', FALSE),
(1, 'Cartão Débito', FALSE),
(1, 'Cartão Crédito', FALSE),
(1, 'PIX', TRUE),
(1, 'Carteira Digital', TRUE);

-- Inserir Clientes (amostra)
INSERT INTO customers (brand_id, name, email, phone)
SELECT
  1,
  'Cliente ' || i,
  'cliente' || i || '@email.com',
  '11 9' || LPAD(i::text, 8, '0')
FROM generate_series(1, 1000) i;

-- Inserir Cupons
INSERT INTO coupons (brand_id, code, discount_type, discount_value, valid_from, valid_until) VALUES
(1, 'BEMVINDO10', 'PERCENTAGE', 10.00, '2024-01-01', '2025-12-31'),
(1, 'PRIMEIRACOMPRA', 'FIXED', 15.00, '2024-01-01', '2025-12-31'),
(1, 'FIDELIDADE20', 'PERCENTAGE', 20.00, '2024-01-01', '2025-12-31');
