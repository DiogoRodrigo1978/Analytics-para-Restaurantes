# Blueprint da Análise Completa do Repositório Nola God Level

Este relatório consolida, em um único documento técnico-analítico, a estrutura do repositório do desafio God Level Coder Challenge, o modelo de dados, a lógica de geração de 500 mil vendas e as implicações para a construção de um analytics orientado ao domínio de restaurantes. O objetivo é transformar a documentação e o código fornecidos em um roteiro claro de compreensão do schema, dos dados e dos padrões operacionais injetados, identificando métricas acionáveis e entregáveis viáveis para a solução do problema de Maria, a dona de restaurantes descrita no PROBLEMA.md[^1][^3].

A narrativa progride do contexto e objetivo do repositório à análise técnica profunda, sempre ancorada nos arquivos oficiais e em exemplos de consultas fornecidos. Ao final, delineamos recomendações práticas para exploração e visualização dos dados, respeitando as lacunas informacionais explicitadas.

---

## 1. Contexto e Objetivo do Repositório

O repositório foi concebido para um desafio que busca capacitar donos de restaurantes a realizar análises personalizadas sobre suas operações, de forma tão intuitiva quanto um “Power BI específico para food service” ou um “Metabase orientado a restaurantes”[^1][^2]. O projeto provê um conjunto realista de dados operacionais por seis meses, incluindo um schema PostgreSQL estruturado e um gerador de dados em Python que produz 500 mil vendas distribuídas por 50 lojas e múltiplos canais, com anomalias e sazonalidades simuladas para testes de analytics[^1].

Os critérios de avaliação valorizam o pensamento arquitetural, a adequação à dor do usuário, a performance, a usabilidade e a metodologia de entrega[^5]. Esses critérios orientam não apenas a construção de dashboards, mas também decisões de modelagem e performance (por exemplo, estratégias de índice e de extração/transformação para visão por período, canal e loja).

### 1.1 Documentação essencial e como usá-la

O repositório oferece documentação clara, com papéis complementares[^1]:

- README.md: visão geral do desafio, entrega esperada e links para documentos técnicos.
- PROBLEMA.md: persona (Maria), dores operacionais, objetivos e critérios de sucesso, com foco em métricas-chave e exploratory analytics para usuários não técnicos[^3].
- DADOS.md: descrição do schema, hierarquia de vendas, volume de dados, padrões temporais (intra-dia, semanal, mensal), anomalias injetadas e queries exemplificativas[^4].
- AVALIACAO.md: critérios e dicas para arquitetura, UX e performance[^5].
- FAQ.md: esclarecimentos práticos sobre tecnologias, performance, geração de dados e entrega[^6].
- QUICKSTART.md: instrução de setup com Docker e docker-compose, verificação da geração de dados e orientação de exploração inicial[^7].

Cada documento responde a uma camada diferente do problema: dados e schema (DADOS.md), problema e sucesso do usuário (PROBLEMA.md), avaliação e trade-offs (AVALIACAO.md), operação e execução (FAQ.md e QUICKSTART.md). Em conjunto, they habilitam o desenho de uma solução que privilegia a intuitividade para Maria sem sacrificar a precisão analítica.

---

## 2. Estrutura do Projeto e Arquivos

A estrutura é enxuta: arquivos de configuração e documentação na raiz, com geração e consumo de dados via PostgreSQL e Python[^1]. Essa organização facilita a execução por docker-compose e o reuso dos artefatos de dados e schema em diferentes stacks de frontend/backend.

### 2.1 Mapa de arquivos e propósito

Para orientar a exploração e a integração em uma solução, a Tabela 1 sintetiza arquivos-chave e seu papel.

Tabela 1 — Arquivos principais e propósito
| Arquivo               | Propósito                                                                                   |
|-----------------------|----------------------------------------------------------------------------------------------|
| README.md             | Visão geral do desafio, expectativas de entrega e links para documentos e recursos[^1].     |
| PROBLEMA.md           | Persona Maria, dores e sucesso do usuário; define requisitos de UX e escopo[^3].            |
| DADOS.md              | Descrição do schema, hierarquia de vendas, padrões temporais, anomalias e queries[^4].      |
| AVALIACAO.md          | Critérios de avaliação; orienta arquitetura, performance e UX[^5].                          |
| FAQ.md                | Esclarece tecnologias, performance, geração e entrega; dá dicas de execução[^6].            |
| QUICKSTART.md         | Guia de setup com Docker; passo-a-passo para subida do Postgres e geração de dados[^7].     |
| database-schema.sql   | Script DDL do PostgreSQL com tabelas, chaves e constraints[^8].                              |
| generate_data.py      | Gerador de dados em Python; cria vendas, produtos, itens, entregas e pagamentos[^9].        |
| docker-compose.yml    | Orquestra Postgres e data generator para popular o banco com ~500k vendas[^7].              |
| requirements.txt      | Dependências Python para execução do gerador de dados[^1].                                   |

A partir desses arquivos, a solução de analytics pode construir visões por loja, canal, produto e tempo, respeitando o modelo hierárquico de vendas (Sale → ProductSales → ItemProductSales → ItemItemProductSales), além de Payments e DeliverySale/DeliveryAddresses, como detalhado no DADOS.md[^4].

### 2.2 Dados e Configurações

O schema é central para o projeto: define o modelo relacional de marcas, sub-marcas, lojas, canais, catálogos (categorias, produtos, itens, grupos de opções), clientes, vendas, customizações, pagamentos e entregas, com campos financeiros e operacionais necessários a KPIs de restaurantes[^8]. O gerador de dados em Python é configurado via argumentos de linha de comando, como mostra a Tabela 2, e popula o banco com valores e padrões realistas[^7][^9].

Tabela 2 — Parâmetros do gerador de dados
| Parâmetro   | Descrição                             | Valor default |
|-------------|----------------------------------------|---------------|
| months      | Meses de dados de vendas               | 6             |
| stores      | Número de lojas                        | 50            |
| products    | Número de produtos base                | 500           |
| items       | Número de itens/complementos           | 200           |
| customers   | Número de clientes cadastrados         | 10000         |
| db-url      | String de conexão ao PostgreSQL        | postgresql://challenge:challenge@localhost:5432/challenge_db |

O docker-compose orienta a subida do Postgres e do container de geração, com verificação simples via psql (por exemplo, SELECT COUNT(*) FROM sales;) para confirmar o volume de ~500 mil vendas[^7].

---

## 3. Modelo de Dados (Schema PostgreSQL)

O schema organiza entidades transacionais e de catálogo, com destaque para o núcleo de vendas, customizações e entregas, além de pagamentos e cupons. Abaixo, consolidamos as tabelas e suas chaves, tipos e constraints principais[^8][^4].

### 3.1 Tabelas de domínio

Tabela 3 — Tabelas e campos principais
| Tabela                | Chaves e tipos                                                                                       | Constraints/Observações                                     |
|-----------------------|-------------------------------------------------------------------------------------------------------|-------------------------------------------------------------|
| brands                | id SERIAL PK; name VARCHAR(255); created_at TIMESTAMP                                                | Base de marca                                               |
| sub_brands            | id SERIAL PK; brand_id INT FK(brands); name VARCHAR(255); created_at TIMESTAMP                      | Hierarquia de marca                                         |
| stores                | id SERIAL PK; brand_id INT FK; sub_brand_id INT FK; name VARCHAR(255); city VARCHAR(100); state VARCHAR(2); district VARCHAR(100); address_street VARCHAR(200); address_number INT; zipcode VARCHAR(10); latitude DECIMAL(9,6); longitude DECIMAL(9,6); is_active BOOLEAN; is_own BOOLEAN; is_holding BOOLEAN; creation_date DATE; created_at TIMESTAMP | Localização e atributos de operação                         |
| channels              | id SERIAL PK; brand_id INT FK; name VARCHAR(100); description VARCHAR(255); type CHAR(1) CHECK (type IN ('P','D')); created_at TIMESTAMP | Canais: Presencial (P) e Delivery (D)                       |
| categories            | id SERIAL PK; brand_id INT FK; sub_brand_id INT FK; name VARCHAR(200); type CHAR(1) DEFAULT 'P'; pos_uuid VARCHAR(100); deleted_at TIMESTAMP | Tipo 'P' (produto) ou 'I' (item)                            |
| products              | id SERIAL PK; brand_id INT FK; sub_brand_id INT FK; category_id INT FK; name VARCHAR(500); pos_uuid VARCHAR(100); deleted_at TIMESTAMP | Catálogo de produtos                                        |
| option_groups         | id SERIAL PK; brand_id INT FK; sub_brand_id INT FK; category_id INT FK; name VARCHAR(500); pos_uuid VARCHAR(100); deleted_at TIMESTAMP | Grupos de opções (Adicionais, Remover, etc.)                |
| items                 | id SERIAL PK; brand_id INT FK; sub_brand_id INT FK; category_id INT FK; name VARCHAR(500); pos_uuid VARCHAR(100); deleted_at TIMESTAMP | Itens/complementos                                          |
| customers             | id SERIAL PK; customer_name VARCHAR(100); email VARCHAR(100); phone_number VARCHAR(50); cpf VARCHAR(100); birth_date DATE; gender VARCHAR(10); store_id INT FK; sub_brand_id INT FK; registration_origin VARCHAR(20); agree_terms BOOLEAN; receive_promotions_email BOOLEAN; receive_promotions_sms BOOLEAN; created_at TIMESTAMP | Base de clientes; campos de consentimento                   |
| sales                 | id SERIAL PK; store_id INT FK; sub_brand_id INT FK; customer_id INT FK; channel_id INT FK; cod_sale1 VARCHAR(100); cod_sale2 VARCHAR(100); created_at TIMESTAMP; customer_name VARCHAR(100); sale_status_desc VARCHAR(100); total_amount_items DECIMAL(10,2); total_discount DECIMAL(10,2); total_increase DECIMAL(10,2); delivery_fee DECIMAL(10,2); service_tax_fee DECIMAL(10,2); total_amount DECIMAL(10,2); value_paid DECIMAL(10,2); production_seconds INT; delivery_seconds INT; people_quantity INT; discount_reason VARCHAR(300); increase_reason VARCHAR(300); origin VARCHAR(100) | Valores financeiros e tempos operacionais                   |
| product_sales         | id SERIAL PK; sale_id INT FK; product_id INT FK; quantity FLOAT; base_price FLOAT; total_price FLOAT; observations VARCHAR(300) | Detalhe de produtos por venda                               |
| item_product_sales    | id SERIAL PK; product_sale_id INT FK; item_id INT FK; option_group_id INT FK; quantity FLOAT; additional_price FLOAT; price FLOAT; amount FLOAT DEFAULT 1; observations VARCHAR(300) | Customização de produto                                     |
| item_item_product_sales | id SERIAL PK; item_product_sale_id INT FK; item_id INT FK; option_group_id INT FK; quantity FLOAT; additional_price FLOAT; price FLOAT; amount FLOAT DEFAULT 1 | Customização aninhada (itens em itens)                      |
| delivery_sales        | id SERIAL PK; sale_id INT FK; courier_id VARCHAR(100); courier_name VARCHAR(100); courier_phone VARCHAR(100); courier_type VARCHAR(100); delivered_by VARCHAR(100); delivery_type VARCHAR(100); status VARCHAR(100); delivery_fee FLOAT; courier_fee FLOAT; timing VARCHAR(100); mode VARCHAR(100) | Operações de entrega                                        |
| delivery_addresses    | id SERIAL PK; sale_id INT FK; delivery_sale_id INT FK; street VARCHAR(200); number VARCHAR(20); complement VARCHAR(200); formatted_address VARCHAR(500); neighborhood VARCHAR(100); city VARCHAR(100); state VARCHAR(50); country VARCHAR(100); postal_code VARCHAR(20); reference VARCHAR(300); latitude FLOAT; longitude FLOAT | Endereços e geolocalização                                  |
| payment_types         | id SERIAL PK; brand_id INT FK; description VARCHAR(100) | Tipos de pagamento                                          |
| payments              | id SERIAL PK; sale_id INT FK; payment_type_id INT FK; value DECIMAL(10,2); is_online BOOLEAN; description VARCHAR(100); currency VARCHAR(10) | Pagamentos, inclusive splits                                |
| coupons               | id SERIAL PK; brand_id INT FK; code VARCHAR(50); discount_type VARCHAR(1); discount_value DECIMAL(10,2); is_active BOOLEAN; valid_from TIMESTAMP; valid_until TIMESTAMP | Regras de cupom                                             |
| coupon_sales          | id SERIAL PK; sale_id INT FK; coupon_id INT FK; value FLOAT; target VARCHAR(100); sponsorship VARCHAR(100) | Associação cupom → venda                                    |

Além das PKs, há FKs com cascades em child tables de sales, como product_sales, item_product_sales e item_item_product_sales, além de delivery_sales e delivery_addresses, reforçando a integridade referencial no núcleo transacional[^8].

### 3.2 Relacionamentos e chaves

A Tabela 4 resume as cardinalidades principais e os campos de ligação.

Tabela 4 — Relacionamentos principais (PK/FK)
| Origem                | Campo(s) FK                         | Destino               | Cardinalidade        | Cascade/Regra             |
|-----------------------|-------------------------------------|-----------------------|----------------------|---------------------------|
| stores                | brand_id, sub_brand_id              | brands, sub_brands    | N:1                  | —                         |
| channels              | brand_id                             | brands                | N:1                  | —                         |
| categories            | brand_id, sub_brand_id               | brands, sub_brands    | N:1                  | —                         |
| products              | brand_id, sub_brand_id, category_id  | brands, sub_brands, categories | N:1         | —                         |
| option_groups         | brand_id, sub_brand_id, category_id  | brands, sub_brands, categories | N:1         | —                         |
| items                 | brand_id, sub_brand_id, category_id  | brands, sub_brands, categories | N:1         | —                         |
| customers             | store_id, sub_brand_id               | stores, sub_brands    | N:1                  | —                         |
| sales                 | store_id, sub_brand_id, customer_id, channel_id | stores, sub_brands, customers, channels | N:1 | —                 |
| product_sales         | sale_id, product_id                  | sales, products       | N:1                  | ON DELETE CASCADE (sales) |
| item_product_sales    | product_sale_id, item_id, option_group_id | product_sales, items, option_groups | N:1 | ON DELETE CASCADE (product_sales) |
| item_item_product_sales | item_product_sale_id, item_id, option_group_id | item_product_sales, items, option_groups | N:1 | ON DELETE CASCADE (item_product_sales) |
| delivery_sales        | sale_id                               | sales                 | N:1                  | ON DELETE CASCADE (sales) |
| delivery_addresses    | sale_id, delivery_sale_id             | sales, delivery_sales | N:1                  | ON DELETE CASCADE (sales/delivery_sales) |
| payments              | sale_id, payment_type_id              | sales, payment_types  | N:1                  | ON DELETE CASCADE (sales) |
| coupon_sales          | sale_id, coupon_id                    | sales, coupons        | N:1                  | ON DELETE CASCADE (sales) |

 Essamalha suporta consultas que combinam o valor monetário das vendas com detalhamento de customizações, endereços e pagamentos, permitindo análises finas como ticket médio por canal, tempo de entrega por bairro e mix de complementos por produto[^8][^4].

### 3.3 Constraints e índices

O schema define chaves primárias (SERIAL), chaves estrangeiras e checks essenciais, como o tipo de canal ('P' ou 'D') e o tipo de categoria ('P' ou 'I')[^8]. Em termos de índices, o gerador de dados inclui a criação de índices para performance (DATE(created_at) com sale_status_desc em sales; e uma chave compuesta em product_sales com product_id e sale_id), o que é particularmente útil para filtros por período/status e joins de detalhamento de produtos[^9]. Considerando o volume e os casos de uso, recomenda-se complementar com índices adicionais, por exemplo:

- Índices por store_id e channel_id em sales para acelerar filtros por loja e canal.
- Índice por neighborhood/city em delivery_addresses para análises regionais de entrega.
- Índice por payment_type_id em payments para agregações por forma de pagamento.

Essas recomendações se alinham às expectativas de queries sub-1s no contexto de 500k registros, conforme orientação de performance do FAQ[^6].

---

## 4. Script de Geração de 500k Vendas (generate_data.py)

O gerador constrói dados com granularidade e realismo, espelhando operações típicas de restaurantes. A estrutura abrange marcas, sub-marcas, canais, lojas, catálogos (categorias, produtos, itens, grupos de opções), clientes e vendas, incorporando padrões temporais e anomalias injetadas[^7][^9][^4].

### 4.1 Fluxo de geração e dados de base

O script começa inserindo marcas, sub-marcas, canais e tipos de pagamento; em seguida, cria lojas com localização plausível (coordenadas brasileiras simuladas), produtos e itens com nomes e variações realistas; e, por fim, gera clientes com dados sintéticos e consentimentos[^9]. Para catálogos, usa listas de prefixes de produtos (por exemplo, “X-Burger”, “Pizza Margherita”) e nomes de itens (por exemplo, “Bacon”, “Cheddar”), além de grupos de opções (“Adicionais”, “Remover”, “Ponto da Carne”, “Tamanho”)[^9]. Os canais incluem Presencial e múltiplos canais de delivery, com pesos diferenciados que impactam diretamente a distribuição de vendas por canal[^9][^4].

### 4.2 Parâmetros e configurações

Tabela 5 — Parâmetros do gerador de dados
| Parâmetro    | Default                                              | Efeito na geração                                          |
|--------------|------------------------------------------------------|------------------------------------------------------------|
| --db-url     | postgresql://challenge:challenge@localhost:5432/challenge_db | String de conexão ao banco                                 |
| --stores     | 50                                                    | Número de lojas criadas                                   |
| --products   | 500                                                   | Quantidade de produtos base                               |
| --items      | 200                                                   | Itens/complementos                                        |
| --customers  | 10000                                                 | Clientes cadastrados                                      |
| --months     | 6                                                     | Período coberto pelas vendas                              |

 Esses parâmetros influenciam diretamente volumes, distribuições e variações temporais, permitindo simulações com mais/menos lojas, maior amplitude de catálogo ou Customer base distinta[^7][^9].

### 4.3 Padrões e distribuições injetados

Para refletir operações reais, o gerador aplica pesos por hora do dia, por dia da semana e variações mensais, além de anomalias específicas. A Tabela 6 resume os horários de pico; a Tabela 7 apresenta multiplicadores por dia da semana; e a Tabela 8 detalha anomalias programadas[^9][^4].

Tabela 6 — Distribuição intra-dia (faixas horárias e percentuais)
| Faixa (h) | Participação das vendas |
|-----------|--------------------------|
| 00–06     | 2%                       |
| 06–11     | 8%                       |
| 11–15     | 35% (almoço)             |
| 15–19     | 10%                      |
| 19–23     | 40% (jantar)             |
| 23–24     | 5%                       |

Tabela 7 — Multiplicadores por dia da semana (Segunda a Domingo)
| Dia       | Multiplicador |
|-----------|----------------|
| Segunda   | 0,8            |
| Terça     | 0,9            |
| Quarta    | 0,95           |
| Quinta    | 1,0            |
| Sexta     | 1,3            |
| Sábado    | 1,5            |
| Domingo   | 1,4            |

Tabela 8 — Anomalias injetadas
| Anomalia               | Descrição                                              | Impacto esperado                         |
|------------------------|--------------------------------------------------------|------------------------------------------|
| Semana problemática    | Queda operacional simulada                             | -30% nas vendas durante 7 dias           |
| Dia promocional        | Pico de 3x (ex.: Black Friday)                         | +200% em vendas no dia                   |
| Loja com crescimento   | Crescimento linear de 5% ao mês                        | Tendência ascendente específica          |
| Produto sazonal        | Venda 80% maior em meses específicos                   | Pico por produto em períodos determinados |

Ao combinar distribuições e anomalias, o gerador produz dados com sazonalidade, com picos e vales realistas, e com eventos que permitem testar detecção de anomalias e análises comparativas por período e canal[^4][^9].

### 4.4 Geração de vendas e customizações

Para cada venda, seleciona-se 1–5 produtos com pesos de popularidade (distribuição beta para realisticidade) e, com probabilidade ~60%, adiciona-se customizações (itens/complementos), incluindo casos aninhados (itens em itens), o que é particularmente importante para entender o mix de adicionais e remoções[^9][^4]. A Tabela 9 ilustra probabilidades e quantidades de customizações.

Tabela 9 — Customizações (probabilidades e quantidades)
| Regra                                 | Probabilidade/Quantidade |
|---------------------------------------|---------------------------|
| Vendas com customizações              | ~60%                      |
| Produtos por venda (quantidade)       | 1–5                       |
| Itens por produto (quando customizado)| 1–4                       |

Essa estrutura suporte análises típicas de restaurantes: quais adicionais mais vendem, quais produtos mais recebem remoções, e como o ticket varia por canal e loja[^4].

### 4.5 Entregas e pagamentos

Para pedidos de delivery, o gerador preenche dados de entregador (nome, telefone, tipo), tipo de entrega, status e taxas (delivery_fee e courier_fee), além de endereço com latitude/longitude plausíveis para o Brasil[^9]. Os pagamentos podem ser à vista (1 forma) ou divididos (2 formas), incluindo PIX, cartões e vales, com valores coerentes ao total da venda e ao status (COMPLETED vs CANCELLED)[^9]. A Tabela 10 resume os tipos de pagamento usados.

Tabela 10 — Tipos de pagamento
| Tipo                  |
|-----------------------|
| Dinheiro              |
| Cartão de Crédito     |
| Cartão de Débito      |
| PIX                   |
| Vale Refeição         |
| Vale Alimentação      |

A presença de múltiplos pagamentos por venda, com splits e variações por canal, torna possível analisar o mix de pagamentos e seus impactos sobre o ticket e a conversão por canal[^4][^9].

### 4.6 Valores e status

Valores financeiros e status são gerados com regras realistas, conforme Tabela 11 e Tabela 12[^9][^4].

Tabela 11 — Campos financeiros e regras
| Campo                | Regra/Observação                                 |
|----------------------|---------------------------------------------------|
| total_amount_items   | Soma de itens e customizações                    |
| total_discount       | ~20% das vendas com desconto (5%–30%)            |
| total_increase       | ~5% das vendas com acréscimo (2%–10%)            |
| delivery_fee         | Para canais de delivery (valores escalonados)    |
| service_tax_fee      | 10% em ~30% das vendas                           |
| total_amount         | Itens - desconto + acréscimo + taxa + frete      |
| value_paid           | Igual ao total_amount se COMPLETED; 0 se CANCELLED|

Tabela 12 — Status de venda e pesos
| Status      | Peso |
|-------------|------|
| COMPLETED   | 95%  |
| CANCELLED   | 5%   |

Essa lógica viabiliza análises financeiras, de desconto e de cancelamento por canal e loja, além de cálculos de ticket médio e margem operacional, considerando taxas e acréscimos.

---

## 5. Tipos de Dados Disponíveis e Hierarquia de Vendas

O DADOS.md explicita uma hierarquia clara: Sale (venda) agrege ProductSales (produtos), que por sua vez agregam ItemProductSales (customizações, como +bacon, -cebola) e, em casos aninhados, ItemItemProductSales; além de Payments (1–2 formas) e, se delivery, DeliverySale com DeliveryAddresses para geografia[^4][^8].

Tabela 13 — Campos principais por entidade (visão sintética)
| Entidade              | Campos essenciais                                                                             |
|-----------------------|-----------------------------------------------------------------------------------------------|
| Sale (sales)          | id; store_id; channel_id; customer_id; created_at; sale_status_desc; total_amount_items; total_discount; total_increase; delivery_fee; service_tax_fee; total_amount; value_paid; production_seconds; delivery_seconds; people_quantity; discount_reason; origin |
| ProductSales          | id; sale_id; product_id; quantity; base_price; total_price; observations                      |
| ItemProductSales      | id; product_sale_id; item_id; option_group_id; quantity; additional_price; price; amount; observations |
| ItemItemProductSales  | id; item_product_sale_id; item_id; option_group_id; quantity; additional_price; price; amount |
| DeliverySale          | id; sale_id; courier_name; courier_phone; courier_type; delivery_type; status; delivery_fee; courier_fee |
| DeliveryAddresses     | id; sale_id; delivery_sale_id; street; number; complement; neighborhood; city; state; postal_code; latitude; longitude |
| Payments              | id; sale_id; payment_type_id; value; is_online; description; currency                         |

Essa hierarquia sustenta análises como: “qual item adicional mais vendido?”, “produtos com maior incidência de remoções”, “tempo de entrega por bairro” e “mix de pagamentos por canal”[^4].

---

## 6. Volume e Distribuição dos Dados

O gerador produz aproximadamente 500 mil vendas em 6 meses, com 50 lojas, múltiplos canais, cerca de 1,2 milhão de produtos vendidos e 800 mil customizações. Há 200 mil entregas com endereço e cerca de 600 mil pagamentos (devido a splits), e 10 mil clientes cadastrados, dos quais cerca de 70% das vendas são identificadas (30% “guest”)[^4][^9].

### 6.1 Totais consolidados e métricas derivadas

Tabela 14 — Totais de registros (estimados)
| Entidade                 | Volume aproximado |
|--------------------------|-------------------|
| Vendas                   | ~500.000          |
| Product Sales (itens)    | ~1.200.000        |
| Item Product Sales       | ~800.000          |
| Delivery Sales           | ~200.000          |
| Delivery Addresses       | ~200.000          |
| Payments                 | ~600.000          |
| Customers                | ~10.000           |

Tabela 15 — Métricas derivadas médias
| Métrica                        | Valor médio |
|--------------------------------|-------------|
| Produtos por venda             | ~2,4        |
| % vendas com customizações     | ~60%        |
| % vendas com desconto          | ~20%        |
| % vendas canceladas            | ~5%         |

Esses valores habilitam análises de productividad (pré e pós-venda), conversão por canal e impacto de customizações no ticket.

### 6.2 Vendas por canal

Tabela 16 — Distribuição de vendas por canal
| Canal       | Participação |
|-------------|--------------|
| Presencial  | 40%          |
| iFood       | 30%          |
| Rappi       | 15%          |
| Outros      | 15%          |

A composição por canal influi em ticket médio, taxas e mix de pagamentos, exigindo comparações por canal/loja para decisões operacionais (por exemplo, otimização de menú para iFood vs presencial).

### 6.3 Padrões temporais e sazonalidade

Como detalhado nas Tabelas 6 e 7, há forte concentração nas janelas de almoço (11–15h) e jantar (19–23h), com weekend uplift (sábado e domingo acima da média). Mensalmente, observa-se crescimento gradual de 2–3% ao mês com variação aleatória de ±10%[^4]. Essa estrutura temporal permite construir análises comparativas robustas (week-over-week, month-over-month) e alertas de desvio (queda de 30% na semana problemática).

---

## 7. Métricas Relevantes para Restaurantes

A partir do schema e dos dados gerados, é possível construir KPIs essenciais para Maria e seu time: faturamento, ticket médio, cancelamentos, performance por canal, horários de pico e ranks de produtos e lojas. Adicionalmente, métricas de mix de pagamentos, tempos operacionais e análise de entrega por região são críticas para o domínio de restaurantes[^4].

Tabela 17 — Métricas → fontes de campos (exemplos)
| Métrica                         | Fonte/Consulta                                                                                                           |
|---------------------------------|---------------------------------------------------------------------------------------------------------------------------|
| Faturamento por período         | SUM(total_amount) em sales filtrado por DATE(created_at) e sale_status_desc='COMPLETED'                                  |
| Ticket médio                    | AVG(total_amount) em sales (COMPLETED), com breakdown por channel/store                                                  |
| Cancelamento (taxa)             | COUNT(CANCELLED)/COUNT(*) por período/loja/canal                                                                          |
| Ranking de lojas                | SUM(total_amount) GROUP BY store_id ORDER BY SUM(total_amount) DESC                                                      |
| Ranking de produtos             | SUM(total_price) em product_sales JOIN products; JOIN sales filtrado por status e período                                 |
| Horários de pico                | Histograma de COUNT(s.id) por hora (extraída de created_at)                                                              |
| Mix de pagamentos               | COUNT(payments) por payment_type_id; SUM(value) por tipo; avaliação por canal                                            |
| Tempo médio de preparo          | AVG(production_seconds) em sales (COMPLETED)                                                                              |
| Tempo médio de entrega          | AVG(delivery_seconds) em sales (COMPLETED)                                                                                |
| Entrega por bairro/cidade       | COUNT(delivery_addresses) por neighborhood/city; AVG(delivery_seconds/60.0); PERCENTILE_CONT(0.9)                        |
| Adicionais mais vendidos        | COUNT(item_product_sales) por item_id; SUM(additional_price) como receita incremental                                     |
| Produtos com mais remoções      | COUNT de option_group_id='Remover' (via joins e filtros); correlação com observations                                    |

Tabela 18 — KPIs primários por entidade
| Entidade            | KPIs principais                                     |
|---------------------|-----------------------------------------------------|
| Vendas (sales)      | Faturamento, ticket médio, taxa de cancelamento, tempos operacionais |
| Produto (products)  | Volume de vendas (units), receita por produto, ranking |
| Canal (channels)    | Participação de vendas, ticket médio, mix de pagamentos |
| Loja (stores)       | Faturamento, crescimento, tempo de preparo/entrega   |
| Cliente (customers) | Frequência, ticket médio, retenção (cohort básico)   |
| Pagamento (payments)| Mix por tipo, ticket médio por tipo, splits          |
| Entrega (delivery)  | Tempo médio e p90 por região, taxa de entrega, custo (courier_fee)  |

A consolidação desses KPIs em dashboards com filtros por período, loja e canal permite que Maria identifique rapidamente onde agir: reforço de staffing em picos, ajuste de preços por canal, oferta de adicionais estratégicos, e logística de entrega por bairro.

---

## 8. Relacionamentos entre Tabelas e Casos de Junção

A modelagem facilita joins úteis em um ambiente de BI: vendas com lojas e canais, detalhamento de produtos e customizações, e ampliação com pagamentos e endereços de entrega[^8][^4].

Tabela 19 — Consultas exemplares (conforme DADOS.md)
| Objetivo analítico                                 | Esquema de JOIN                                                                                 |
|----------------------------------------------------|--------------------------------------------------------------------------------------------------|
| Vendas completas com customizações                 | sales → stores → channels → product_sales → products → item_product_sales → items               |
| Top itens/complementos                             | item_product_sales → items; joins com product_sales e sales (filtrar COMPLETED)                  |
| Performance de entrega por região                  | sales → delivery_addresses; agregações por neighborhood/city; filtro delivery_seconds            |

Essas junções permitem medir impacto de customizações no ticket, identificar produtos e adicionais mais rentáveis, e monitorar performance logística por região.

---

## 9. Exemplos de Consultas (conforme DADOS.md)

O DADOS.md traz três consultas exemplares que cobrem casos essenciais de analytics em restaurantes[^4]. A seguir, as replicamos e destacamos como utilizá-las na prática.

Tabela 20 — Resumo das consultas exemplares
| Objetivo                               | Tabelas/Colunas chave                                       | Filtros principais                      | Observação de performance         |
|----------------------------------------|--------------------------------------------------------------|-----------------------------------------|-----------------------------------|
| Vendas com customizações               | s.id, s.created_at, s.total_amount; st.name; ch.name; p.name; ps.quantity; array_agg(i.name) | DATE(s.created_at); sale_status_desc     | Usar índice em DATE(created_at)   |
| Top itens/complementos                 | i.name; COUNT(*); SUM(ips.additional_price)                  | sale_status_desc='COMPLETED'             | Somar adicionais como receita     |
| Entrega por região                     | da.neighborhood, da.city; COUNT(*); AVG(s.delivery_seconds/60); PERCENTILE_CONT(0.9) | sale_status_desc='COMPLETED'; delivery_seconds IS NOT NULL | Agregações por bairro/cidade      |

A execução dessas consultas com índices em created_at e joins bem definidos assegura responsividade, alinhada às expectativas de performance do FAQ[^6].

---

## 10. Anomalias e Oportunidades de Analytics

As anomalias injetadas — semana problemática (-30%), dia promocional (+200%), loja com crescimento (5% ao mês) e produto sazonal (+80%) — habilitam a detecção de desvios, construção de alertas e análises causais simples (por exemplo, comparação de períodos e lojas com crescimento atípico)[^4].

Tabela 21 — Anomalias → padrão esperado → query de detecção (ideação)
| Anomalia           | Padrão esperado                                  | Ideia de query de detecção                                           |
|--------------------|---------------------------------------------------|------------------------------------------------------------------------|
| Semana problemática| Queda concentrada de ~30% em 7 dias              | Comparing COUNT/ SUM(total_amount) vs. baseline (média 4 semanas anteriores) |
| Dia promocional    | Pico de ~3x no dia                               | Spike detection em série diária; sinalizar dia com +200% vs média móvel         |
| Loja com crescimento| Tendência linear +5% ao mês                      | Regressão por loja; slope > threshold; comparar vs outras lojas                  |
| Produto sazonal    | +80% em meses específicos                        | Comparing vendas por produto por mês; outlier em série por produto              |

Essas ideias apoiam a construção de painéis que automaticamente destacam eventos fora do padrão, permitindo ação rápida (por exemplo, reforço de equipe, ajuste de cardápio ou promoção dirigida).

---

## 11. Recomendações para Exploração e Visualização

Para maximizar utilidade para Maria e seu time, propomos um conjunto de dashboards que cubra o essencial do negócio e seja extensível a análises mais específicas.

Tabela 22 — Blueprint de dashboards e KPIs
| Dashboard                    | Filtros principais                      | KPIs/Cartões                                      | Observações de UX                               |
|-----------------------------|-----------------------------------------|---------------------------------------------------|--------------------------------------------------|
| Visão Executiva             | Período; Loja; Canal                    | Faturamento, Ticket Médio, Taxa de Cancelamento   | Cartões no topo; linhas e colunas comparativas   |
| Produtos e Menu             | Período; Loja; Canal; Categoria         | Ranking de produtos; Receita por adicional         | Tabelas detalhadas; drill-down para produtos     |
| Performance por Canal       | Período; Canal                          | Participação; Ticket por canal; Mix de pagamentos | Gráficos de pizza/barras; destaque para canais   |
| Operações e Logística       | Período; Loja                           | Tempos médio/p90 (preparo/entrega); entregas/bairro| Mapa de calor por bairro; séries temporais       |
| Clientes e Retenção         | Período; Loja                           | Frequência; Ticket por cliente; Cohorts básicos   | Tabelas e heatmaps de retenção                   |

Essas recomendações se alinham ao problema: dashboards customizáveis por dimensão, insights acionáveis e capacidade de comparar períodos e lojas. A estrutura é suficientemente flexível para acomodar análises adicionais (combinações de produtos, otimização de rotas, retenção por campanhas).

---

## 12. Limitações, Lacunas e Próximos Passos

Algumas lacunas informacionais devem ser reconhecidas e endereçadas no desenho da solução[^1][^6][^5]:

- Commissions por canal:雖 DADOS.md define pesos por canal, não há valores explícitos de comissão por canal de delivery além dos exemplos de taxa de entrega e courier_fee; a modelagem não inclui tabela de comissões, o que limita análises de margem por canal.
- Dados de custos/estoque: não há informações sobre custos de produtos ou controle de estoque; isso impede cálculos de margem bruta/lucro por produto.
- Dimensões geográficas formais:stores possui campos de endereço; entanto, não há tabela específica de “regiões” para análises padronizadas; delivery_addresses oferece bairro/cidade, mas seria útil uma dimensão geográfica adicional.
- Políticas e regras de desconto: há discount_reason, increase_reason e coupon_sales, porém não há documentação de regras de cupom além de discount_type e discount_value; isso limita análises de eficácia de promoções.
- Dados de temperatura/clima/sazonalidade exógena: apenas sazonalidade injetada; sem séries externas para ajustar demanda por clima.
- Índices adicionais não especificados: além dos dois índices criados pelo gerador, não há especificação de índices complementares.
- Produto com sazonalidade: lista explícita não fornecida; apenas a regra de que alguns produtos vendem 80% mais em determinados meses.
- Visão unificada das cardinalidades e constraints fora das principais: o schema define; porém, não há documentação de todos os cascades e regras no nível de 每个 tabela.
- Métricas de experiência do cliente: faltam NPS ou satisfaction; o que limita análises de percepções.

Próximos passos sugeridos:

- Propor extensão do schema para comissões por canal (tabela channel_commissions) e para custos de produtos (product_costs), viabilizando análises de margem mais precisas.
- Criar dimensão geográfica padronizada (regions) a partir de delivery_addresses e stores, para relatórios por macro-região.
- Documentar e, se aplicável, implementar regras de cupom (validações, elegibilidade, plafonds) e KPIs de eficácia.
- Incluir índices adicionais guiados por padrões de query (store_id, channel_id, neighborhood/city, payment_type_id).
- Considerar ingestão de dados exógenos (clima) para ajustes de demanda em análises de produção e logística.
- Definir baseline de performance de queries (<1s) e monitorar com planos de execução, caches e agregações materializadas, conforme orientação do FAQ[^6] e critérios de avaliação[^5].

Ao endereçar essas lacunas, a solução fica mais robusta para a operação real e amplifica a utilidade para Maria e gestores de loja.

---

## Referências

[^1]: Repositório GitHub: lucasvieira94/nola-god-level. https://github.com/lucasvieira94/nola-god-level
[^2]: README.md — God Level Coder Challenge (visão geral e documentação). https://github.com/lucasvieira94/nola-god-level/blob/main/README.md
[^3]: PROBLEMA.md — Contexto do problema, persona Maria e objetivos. https://github.com/lucasvieira94/nola-god-level/blob/main/PROBLEMA.md
[^4]: DADOS.md — Schema completo, padrões, volume de dados, anomalias e queries de exemplo. https://github.com/lucasvieira94/nola-god-level/blob/main/DADOS.md
[^5]: AVALIACAO.md — Critérios de avaliação. https://github.com/lucasvieira94/nola-god-level/blob/main/AVALIACAO.md
[^6]: FAQ.md — Esclarecimentos sobre tecnologias, performance e execução. https://github.com/lucasvieira94/nola-god-level/blob/main/FAQ.md
[^7]: QUICKSTART.md — Tutorial rápido e comandos de setup. https://github.com/lucasvieira94/nola-god-level/blob/main/QUICKSTART.md
[^8]: database-schema.sql — Schema PostgreSQL. https://github.com/lucasvieira94/nola-god-level/blob/main/database-schema.sql
[^9]: generate_data.py — Script de geração de 500.000 vendas. https://github.com/lucasvieira94/nola-god-level/blob/main/generate_data.py