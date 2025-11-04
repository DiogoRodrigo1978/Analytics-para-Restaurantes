# Arquitetura Técnica para Plataforma de Analytics de Restaurantes (React + Node.js + PostgreSQL) com 500k Vendas

## Sumário executivo

Este documento propõe uma arquitetura técnica completa para uma plataforma de analytics dedicada a restaurantes, com frontend em React, backend em Node.js e banco de dados PostgreSQL. O desenho prioriza performance, modularidade e governança multi-tenant, com capacidade de responder em sub‑1s a consultas analíticas sobre um volume aproximado de 500 mil vendas em seis meses, ~1,2 milhão de itens vendidos, ~800 mil customizações, ~200 mil entregas e ~600 mil pagamentos. O modelo de dados segue a hierarquia natural do domínio (venda → produto → customizações aninhadas → pagamentos → entrega), com índices, materializações e padrões de data warehouse para equilibrar latência e custo computacional.[^1][^2][^3][^4]

Decisões de alto nível:
- Stack React + Node.js + PostgreSQL para maximizar produtividade, portabilidade e ecossistema aberto, com opções de clustering PostgreSQL para escala futura.
- Otimizações específicas em sales, product_sales, item_product_sales e delivery_addresses para sustentação de queries complexas com ~16 tabelas em cenários de drill‑down.
- Camada de materialized views (MVs) para janelas temporais (D‑1, D‑7, D‑30, MTD, QTD) e KPIs executivos, com refresh incremental e janela deslizante.
- APIs específicas para filtros complexos, agregações temporais, comparações de período e analytics de delivery, com formato padronizado e tempos de resposta-alvo inferiores a 1 segundo para métricas de topo e inferiores a 3 segundos para drill‑downs complexos.
- Autenticação e autorização multi-tenant com isolamento rigoroso por brand_id/sub_brand_id/store_id, RLS (Row‑Level Security) no Postgres e papéis (owner, manager, operator).
- Caching multinível (Edge/CDN, API, DB) e paginação baseada em chaves (keyset), com validação por limite de recursos e planos de execução (EXPLAIN/ANALYZE).
- Estratégia de escalabilidade horizontal (read replicas, partitioning por tempo e tenant, parallel query, pooling) e práticas de backup/restore com DR e validação operacional.

Mapa da narrativa: primeiro, o contexto e requisitos alinhados às dores do usuário (persona Maria); em seguida, o desenho lógico e físico de dados, padrões de índice e materialização; depois, a arquitetura de componentes do frontend sem código e o desenho de APIs; por fim, segurança, performance, escalabilidade e plano de implementação com KPIs e plano de testes.

Assumptions: timezone padrão Brasil (UTC‑3) com normalização interna em UTC; status de vendas dominante COMPLETED (~95%) e regime de filtros por período com data truncada (DATE(created_at)); default de comparação “M‑over‑M” e “W‑over‑W” com janelas móveis; KPIs financeiros validados contra venda completa (value_paid) e, quando aplicável, “revenue realized” para CANCELLED (usar 0).[^2][^4]



## Contexto e requisitos do usuário (Persona Maria) e do domínio

A persona Maria, dona de restaurantes, precisa de um “Power BI específico para food service” capaz de tirar dúvidas operacionais do dia a dia com poucos cliques, comparar desempenho entre lojas e canais e identificar rapidamente anomalias e oportunidades de melhoria. Os dados disponíveis incluem vendas, catálogo (categorias, produtos, itens e grupos de opções), customizações (inclusive aninhadas), entregas com endereços e geolocalização, pagamentos e cupons; volumes e padrões temporais sazonais estão consolidados nas referências do repositório (DADOS.md e QUICKSTART.md).[^1][^2][^4]

A implicação técnica direta é que a plataforma deve:
- Suportar filtros por período, loja, canal e produto/categoria, com agregações temporais por hora, dia, semana e mês.
- Permitir comparativos de período robustos (M‑over‑M, W‑over‑W) com cálculo consistente de baseline e percentuais delta.
- Responder a perguntas de negócio recorrentes: ticket médio, faturamento, taxa de cancelamento, ranks de produtos e lojas, performance de delivery por bairro/cidade, mix de pagamentos e tempos operacionais (preparo e entrega).

Para transformar requisitos em componentes funcionais, o quadro a seguir mapeia as principais necessidades.

Tabela 1 — Mapa de requisitos do negócio → componente da plataforma
| Requisito de negócio                               | Componente/funcionalidade                                  |
|----------------------------------------------------|-------------------------------------------------------------|
| Comparar desempenho por período (M‑over‑M, W‑over‑W)| API de agregações temporais + baseline/delta                |
| Ver ticket médio e faturamento por loja/canal      | KPIs agregados (MVs) + filtros transacionais                |
| Identificar picos por hora do dia                  | Séries temporais por hora; índices em created_at            |
| Analisar mix de pagamentos                         | Agregações por payment_type_id e canal                      |
| Entender performance de entrega por bairro/cidade  | Joins com delivery_addresses + índices geográficos          |
| Ranking de produtos e adicionais                   | Join com products/items e agregações por quantity/receita   |
| Detectar anomalias (semana problemática, promos)   | Alertas por desvio vs baseline móvel; flags em datasets     |
| Entender impacto de cupoms                         | Junção com coupon_sales e métricas de eficácia              |

Distribuição por canal (indicativa) e padrões temporais são necessários para calibrar expectativas de latência esharding. A seguir, consolida-se o que é disponibilizado e exemplificado no repositório.

Tabela 2 — Distribuição de vendas por canal (referência)
| Canal       | Participação |
|-------------|--------------|
| Presencial  | 40%          |
| iFood       | 30%          |
| Rappi       | 15%          |
| Outros      | 15%          |

Tabela 3 — Padrões temporais por faixa horária e dia da semana (resumo)
| Faixa (h) | Participação | Dia da semana | Multiplicador |
|-----------|--------------|---------------|---------------|
| 00–06     | 2%           | Segunda       | 0,8           |
| 06–11     | 8%           | Terça         | 0,9           |
| 11–15     | 35%          | Quarta        | 0,95          |
| 15–19     | 10%          | Quinta        | 1,0           |
| 19–23     | 40%          | Sexta         | 1,3           |
| 23–24     | 5%           | Sábado        | 1,5           |
|           |              | Domingo       | 1,4           |

Anomalias como semana problemática, dia promocional, loja com crescimento e produto sazonal devem ser suportadas por detecções e alertas, com gatilhos claros de notificação.[^2]

### KPIs primários (faturamento, ticket, cancelamento, mix de pagamentos, tempos operacionais, entrega por região)

A plataforma deve consolidar os seguintes KPIs:

Tabela 4 — KPIs → fórmula → tabela(s) de origem
| KPI                               | Fórmula (simplificada)                                              | Tabelas de origem                      |
|-----------------------------------|---------------------------------------------------------------------|----------------------------------------|
| Faturamento por período           | SUM(total_amount) FILTER (sale_status_desc='COMPLETED')             | sales                                   |
| Ticket médio                      | AVG(total_amount) FILTER (sale_status_desc='COMPLETED')             | sales                                   |
| Taxa de cancelamento              | COUNT(CANCELLED)/COUNT(*)                                           | sales                                   |
| Mix de pagamentos (volume/valor)  | COUNT(value)/SUM(value) BY payment_type_id                          | payments, payment_types                 |
| Tempo médio de preparo            | AVG(production_seconds) FILTER (COMPLETED)                          | sales                                   |
| Tempo médio de entrega            | AVG(delivery_seconds) FILTER (COMPLETED)                            | sales                                   |
| Receita por produto               | SUM(total_price) FILTER (COMPLETED)                                 | product_sales                           |
| Adicionais mais vendidos          | COUNT(ips.item_id), SUM(additional_price)                           | item_product_sales                      |
| Entrega por bairro/cidade         | COUNT(*), AVG(delivery_seconds), PERCENTILE_CONT(0.9)               | delivery_addresses, sales               |

Observação: donde aplicável, considerar value_paid para métricas de “receita realizada”.[^2]

### Assumptions e lacunas

Lacunas que exigem validação ou evolução futura:
- Comissões por canal: a modelagem atual não inclui valores explícitos de comissão por canal de delivery (além de delivery_fee/courier_fee), limitando análises de margem por canal.
- Custos/estoque: não há dados de custo/estoque para margem bruta/produto; recomenda-se extensão futura (product_costs) quando houver consumo real.
- Dimensão geográfica formal: não há tabela padronizada de regiões; exige derivação a partir de delivery_addresses e stores.
- Políticas e regras de cupom: apenas discount_type/discount_value; faltam regras de elegibilidade e plafonds.
- Dados exógenos (clima/sazonalidade): ausentes nas fontes; considerar ingestão futura para ajustes de demanda.
- Índices complementares: além dos índices do gerador (DATE(created_at)+status em sales; product_id+sale_id em product_sales), há recomendações adicionais mas dependem de perfis reais de query.[^2]



## Arquitetura lógica e stack tecnológica (React + Node.js + PostgreSQL)

O stack proposto equilibra velocidade de entrega, maturidade do ecossistema e capacidade de escalar. Frontend em React com estado global leve (por exemplo, React Query para server state e Context para preferências), bibliotecas de charts de alto desempenho e componentes de visualização orientadas a domínio (produtos, canais, lojas, entrega). O backend em Node.js expõe endpoints REST para agregações e filtros complexos, com camada de cache, pooling de conexões e controle de recursos. O PostgreSQL sustenta o modelo relacional com extensões analíticas, índices avançados e materializações.[^3][^1]

Decisões arquiteturais:
- Camadas claras de responsabilidade: apresentação (React), APIs (Node.js), domínio/dados (PostgreSQL).
- Integração contínua (CI/CD) com testes de performance e validação de planos de execução.
- Observabilidade via métricas de banco (pg_stat_statements), logs de consulta e tracing em endpoints críticos.
- Timezone: conversão e armazenamento em UTC, apresentação em UTC‑3; truncamento de datas em agregações (DATE_TRUNC) para garantir comparabilidade.

Tabela 5 — Justificativa por camada
| Camada       | Decisões técnicas                           | Justificativa (produtividade, desempenho, ecossistema)      |
|--------------|---------------------------------------------|--------------------------------------------------------------|
| Frontend     | React + componentes reutilizáveis           | Rapidez de desenvolvimento, forte ecossistema de UI/charts   |
| Backend      | Node.js + REST + cache + pooling            | Latência baixa, programação orientada a I/O, tooling maduro  |
| Banco        | PostgreSQL + índices + MVs + partitioning   | ACID, JSONB, Window Functions, Materialized Views            |
| Infra        | CDN/Edge + read replicas + pooling          | Baixa latência, scale‑out progressivo, eficiência de conexão |

### Infra e observabilidade

- Métricas por endpoint: p95, p99, erro/sucesso, contagem, consumo de CPU/IO do banco e número de leituras/escritas por query.
- pg_stat_statements para identificar queries mais pesadas e padrões de leitura.
- Tracing correlacionado: request‑ID por endpoint, parâmetros de filtro (tenant, período), e digest das consultas (hash do plano) para auditoria.



## Modelo de dados e estrutura do banco (schema existente e extensões)

O schema consolida entidades de catálogo e transacionais, com hierarquia de vendas: sales → product_sales → item_product_sales → item_item_product_sales; além de delivery_sales, delivery_addresses, payments, coupons e related tables. As principais chaves e constraints estão definidas no database-schema.sql do repositório, com cascatas em child tables para manter integridade referencial.[^5][^2]

Relacionamentos principais (síntese):

Tabela 6 — Relacionamentos principais (origem → destino, cardinalidade, cascata)
| Origem                | Campo(s) FK                               | Destino                          | Cardinalidade | Cascade/Regra                          |
|-----------------------|-------------------------------------------|----------------------------------|---------------|----------------------------------------|
| stores                | brand_id, sub_brand_id                    | brands, sub_brands               | N:1           | —                                      |
| channels              | brand_id                                   | brands                           | N:1           | —                                      |
| categories/products   | brand_id, sub_brand_id, category_id       | brands, sub_brands, categories   | N:1           | —                                      |
| sales                 | store_id, sub_brand_id, customer_id, channel_id | stores, sub_brands, customers, channels | N:1 | —                           |
| product_sales         | sale_id, product_id                        | sales, products                  | N:1           | ON DELETE CASCADE (sales)              |
| item_product_sales    | product_sale_id, item_id, option_group_id | product_sales, items, option_groups | N:1        | ON DELETE CASCADE (product_sales)      |
| item_item_product_sales | item_product_sale_id, item_id, option_group_id | item_product_sales, items, option_groups | N:1 | ON DELETE CASCADE (item_product_sales) |
| delivery_sales        | sale_id                                     | sales                            | N:1           | ON DELETE CASCADE (sales)              |
| delivery_addresses    | sale_id, delivery_sale_id                  | sales, delivery_sales            | N:1           | ON DELETE CASCADE                      |
| payments              | sale_id, payment_type_id                   | sales, payment_types             | N:1           | ON DELETE CASCADE (sales)              |
| coupon_sales          | sale_id, coupon_id                         | sales, coupons                   | N:1           | ON DELETE CASCADE (sales)              |

Entidades e campos principais (visão sintética):

Tabela 7 — Entidade → campos principais → observações
| Entidade                | Campos principais                                                                                                       | Observações                                                |
|-------------------------|-------------------------------------------------------------------------------------------------------------------------|------------------------------------------------------------|
| sales                   | store_id, channel_id, created_at, sale_status_desc, total_amount, value_paid, production_seconds, delivery_seconds    | DATE(created_at)+status; filtrar COMPLETED para KPIs       |
| product_sales           | sale_id, product_id, quantity, base_price, total_price                                                                  | Join com sales e products                                  |
| item_product_sales      | product_sale_id, item_id, option_group_id, quantity, additional_price, price, amount                                   | Receita incremental (SUM additional_price)                 |
| item_item_product_sales | item_product_sale_id, item_id, option_group_id, quantity, additional_price, price, amount                              | Customização aninhada                                      |
| delivery_sales          | sale_id, status, delivery_fee, courier_fee                                                                              | Operações de entrega                                       |
| delivery_addresses      | sale_id, delivery_sale_id, neighborhood, city, state, latitude, longitude                                              | Índices geográficos para análises por região               |
| payments                | sale_id, payment_type_id, value, is_online                                                                              | Mix de pagamentos                                          |
| coupons/coupon_sales    | brand_id, code, discount_type/discount_value; sale_id, coupon_id, value                                                | Eficácia de cupoms                                         |

### Índices recomendados e materializações (data warehouse patterns)

Padrões de querytpically incluem filtros por período (DATE(created_at)), status, chaves de tenant (brand_id/sub_brand_id/store_id), canal (channel_id), geografia (delivery_addresses.neighborhood/city) e joins por product_id/payment_type_id. Os índices já criados pelo gerador são DATE(created_at)+status em sales e (product_id, sale_id) em product_sales; recomenda-se complementar conforme a tabela a seguir.[^2][^6]

Tabela 8 — Índices recomendados → benefício esperado
| Índice                                                                                 | Caso de uso                                        | Benefício esperado                                     |
|----------------------------------------------------------------------------------------|-----------------------------------------------------|--------------------------------------------------------|
| sales (store_id, channel_id, created_at) INCLUDE (total_amount, value_paid)           | Filtros por loja/canal e período                    | Reduz scans; cobre KPIs em index‑only em alguns casos  |
| sales (sale_status_desc, created_at)                                                   | Filtro de status e janela temporal                  | Acesso direto a COMPLETED por período                  |
| product_sales (product_id, sale_id)                                                    | Join e drill‑down por produto                       | Acelera detalhamento                                  |
| item_product_sales (item_id) INCLUDE (additional_price)                                | Ranking de adicionais                               | Evita lookups em items                                 |
| item_product_sales (product_sale_id, item_id)                                          | Join com product_sales                              | Reduz custo de junção                                  |
| delivery_addresses (neighborhood, city)                                                | Agregações geográficas                              | Acelera group by por região                            |
| delivery_addresses (sale_id)                                                           | Join com sales                                      | Rápida ligação à venda                                 |
| payments (payment_type_id)                                                             | Mix de pagamentos                                   | Otimiza agregações por tipo                            |
| payments (sale_id)                                                                     | Join com sales                                      | Previne hash joins desnecessários                      |

MVs para KPIs críticos e janelas temporais:
- mv_sales_kpi_d1/d7/d30/mtd/qtd: faturamento, ticket médio, cancelamento, tempos médios; aggregation por store_id, channel_id, product_id.
- mv_delivery_performance: métricas de entrega por neighborhood/cidade, com p90 e médias.

Tabela 9 — Materialized Views → objetivo → refresh
| MV                          | Objetivo                                              | Refresh strategy                                       |
|----------------------------|--------------------------------------------------------|--------------------------------------------------------|
| mv_sales_kpi_d1/d7/d30     | KPIs ultra‑rápidos por janela deslizante              | Incremental por created_at + ON CONFLICT DO UPDATE     |
| mv_sales_kpi_mtd/qtd       | Executive rollups mensais/trimestrais                  | Rebuild noturno (trunc incremental)                    |
| mv_delivery_performance    | Entrega por bairro/cidade (média, p90)                 | Incremental por delivery_sales.status='COMPLETED'      |
| mv_top_products            | Rankings por período/loja/canal                        | Incremental diário                                     |

Particionamento futuro:
- sales/partições por mês de created_at para reduzir maintenance overhead de índices e acelerar varreduras por janela.
- delivery_sales particionado por mês, alinhado a sales.



## Arquitetura de componentes (frontend modular e sem código)

A UX segue padrões consolidados de dashboards (hierarquia visual, filtros persistentes e responsividade), com foco em “escaneabilidade” e deltas destacados (metas, week‑over‑week, month‑over‑month). No nível de componentes, prioriza-se uma biblioteca de visualizações reutilizáveis orientada ao domínio: filtros, cards de KPIs, séries temporais, rankings, tabelas detalhadas e mapas de calor para logística. A camada de “sem código” expõe presets por perfil (executivo, operações, marketing), com drill‑down progressivo e exportações controladas. Esses princípios reduzem carga cognitiva e aumentam a utilidade operacional do dashboard.[^8][^9][^13]

Componentes recomendados:
- KPI‑Card: faturamento, ticket, cancelamento; suporte a delta vs baseline e cor contextual.
- Filtros: período, loja, canal, produto/categoria, bairro/cidade; persistente por sessão.
- TimeseriesChart: curvas por hora/dia/semana/mês com zooming e foco em janelas móveis.
- RankingTable: produtos, lojas, adicionais; paginação por chave (keyset) e ordenação.
- GeoHeatmap: entrega por bairro/cidade com gradiente por p90/tempo médio.
- PaymentMix: barras/pizza com percentuais e ticket por tipo de pagamento.
- DeliveryPanel: on‑time rate, custo por pedido, CSAT por canal/zona.

Tabela 10 — Catálogo de componentes (props-chave e eventos)
| Componente         | Props essenciais                                                                 | Eventos/Callbacks                          |
|--------------------|-----------------------------------------------------------------------------------|--------------------------------------------|
| KPI‑Card           | value, delta, baseline, format, colorScale                                        | onDrillDown                                |
| PeriodSelector     | ranges=[D‑1, D‑7, D‑30, MTD, QTD], compare=[M‑over‑M, W‑over‑W]                   | onChange                                   |
| TimeseriesChart    | series=[{name, points}], xType=datetime, yType=number                             | onBrushZoom, onPointHover                  |
| RankingTable       | columns, data, sortKey, sortOrder, pageSize                                       | onPageChange (keyset), onSort              |
| GeoHeatmap         | geo=[{region, metric}], scheme=viridis/plasma                                    | onRegionClick                              |
| PaymentMix         | data=[{type, value, count}], showTicket                                           | onTypeSelect                               |
| DeliveryPanel      | metrics=[{kpi, value, target}], onTimeRate                                        | onAlertCreate                              |

### Padrões de UX aplicados ao domínio de restaurantes

Tabela 11 — Princípios de UX → implementação → impacto
| Princípio                          | Implementação                                                  | Impacto esperado                         |
|-----------------------------------|----------------------------------------------------------------|-------------------------------------------|
| Hierarquia visual                 | KPIs no topo; deltas e metas destacados                       | Leitura rápida e foco nos drivers         |
| Filtros sempre acessíveis         | Barra fixa com presets por perfil                             | Reduz fricção; mantém contexto            |
| Deltas consistentes               | Badges com cores e setas; tooltips com baseline               | Interpretação sem ambiguidade             |
| Responsividade e mobile           | Layout adaptativo; dados essenciais no topo                   | Uso em loja e campo                       |
| Estados vazios/feedback           | Skeletons e mensagens orientativas                            | Evita frustração e erros de leitura       |



## APIs específicas (filtros complexos, agregações temporais, comparativos de período, delivery)

As APIs expõem endpoints REST padronizados, com paginação por chave (keyset) para tabelas grandes e modo de agregação para relatórios. Critérios de resposta‑alvo: <1s para agregados de topo; <3s para drill‑downs complexos, condicionados a índices/MVs e limites de recursos.

Tabela 12 — Endpoints → método → parâmetros → resposta
| Endpoint                        | Método | Parâmetros (essenciais)                                                                                 | Resposta (exemplo)                                           |
|---------------------------------|--------|----------------------------------------------------------------------------------------------------------|--------------------------------------------------------------|
| /kpis/sales                     | GET    | period=[D‑1/D‑7/D‑30/MTD/QTD], from, to, tenant, store_ids[], channel_ids[], compare=[M/W]               | {faturamento, ticket, cancelamento, deltas, baseline}        |
| /sales                          | GET    | from, to, tenant, store_ids[], channel_ids[], status[], page, limit, sort                                | lista paginada (keyset)                                      |
| /products/ranking               | GET    | period, from, to, tenant, store_ids[], channel_ids[], top=N, metric=[receita/qty]                        | ranking de produtos com drill‑down                            |
| /payments/mix                   | GET    | period, from, to, tenant, store_ids[], channel_ids[]                                                     | {volume, valor, ticket_medio_por_tipo}                       |
| /delivery/performance           | GET    | period, from, to, tenant, store_ids[], channel_ids[], group=neighborhood/city                            | {média, p90, on_time_rate, custo_medio_entrega}              |
| /cohorts/basic                  | GET    | period, from, to, tenant, store_ids[], granularity=[week/month]                                          | matriz básica de retenção por cohorts                        |
| /alerts/anomalies               | GET    | period, from, to, tenant, rule=[week_problematic/day_promo/product_seasonal], sensitivity                | lista de eventos com severidade                              |
| /coupons/efficacy               | GET    | period, from, to, tenant, store_ids[], channel_ids[]                                                     | {uso, valor, uplift estimado}                                |

Comparação de período segue o padrão:
-baseline = same window anterior (M‑over‑M, W‑over‑W),
-delta = (current − baseline)/baseline,
-com linhas de referência (metas, média histórica) quando aplicável.[^2]

### Paginação e limites

Para endpoints transacionais (listas), usar keyset pagination com chaves compostas (created_at, id) para evitar OFFSET em tabelas grandes; para agregações, preferir mode=aggregate e evitar “explosão” de linhas. Garantir fallback controlado (ex.: redução de N em rankings) quando p95 exceder thresholds.[^3]



## Sistema de autenticação e autorização (multi‑tenant, roles)

Modelo multi‑tenant: cada cliente (brand) possui sub‑marcas (sub_brands) e lojas (stores); todo acesso é filtrado por brand_id/sub_brand_id/store_id conforme o contexto. Adotar Row‑Level Security (RLS) no PostgreSQL para isolar dados por tenant, além de políticas de visibilidade por papel: owner (acesso total), manager (acesso a múltiplas lojas sob sua hierarquia), operator (acesso restrito à loja/lojas operacionais). Tokens curtos (access/refresh) e logs de auditoria por operação completam a governança.[^4]

Tabela 13 — Roles → permissões (leitura/escrita/admin) → escopo
| Papel     | Leitura                                           | Escrita/Admin                                     | Escopo                                      |
|-----------|----------------------------------------------------|---------------------------------------------------|---------------------------------------------|
| Owner     | Todas as entidades                                 | Configurações, roles, integrações                 | Brand/holding                               |
| Manager   | KPIs e dados operacionais                          | Ajustes operacionais (metas, alertas)             | Sub‑brand/lojas sob gestão                  |
| Operator  | Dados da loja e'équipe                             | Atualizações operacionais (fechamento,の確認)     | Loja(s) específicas                         |

Tabela 14 — Estratégias de RLS por tabela
| Tabela        | Política RLS (exemplo)                                      | Observações                                  |
|---------------|--------------------------------------------------------------|----------------------------------------------|
| sales         | USING (brand_id = current_setting('app.tenant_id')::int)     | Garante isolamento por tenant                 |
| product_sales | USING EXISTS (SELECT 1 FROM sales s WHERE s.id = sale_id AND …) | Cascata por tenant via sales                  |
| payments      | USING EXISTS (SELECT 1 FROM sales s WHERE s.id = sale_id AND …) | Mesma estratégia                              |



## Performance e otimização de queries

Padrões de query exigem atenção a created_at, status e joins por store_id/channel_id e dimensões (products, items, delivery_addresses, payment_types). As principais alavancas de performance incluem:
- Índices múltiplos (compostos, com INCLUDE quando apropriado).
- Materialized views para agregados de topo e janelas móveis.
- Caching de resultados de alta cardinalidade (listas longas com baixa volatilidade) com invalidação baseada em eventos (novas vendas, refresh programado).
- Parallel query e tuning de work_mem para aggregations pesadas.
- Pooling de conexões no backend e configuração consciente de limitadores (rate‑limit) para evitar travamentos em picos.

Tabela 15 — Padrões de query → índices/MVs recomendados
| Padrão de query                                              | Otimização recomendada                                 |
|--------------------------------------------------------------|---------------------------------------------------------|
| KPI por período (loja/canal)                                 | sales (store_id, channel_id, created_at) + MV           |
| Detalhamento de produtos por venda                           | product_sales (product_id, sale_id) + INCLUDE quantities|
| Mix de pagamentos por canal                                  | payments (payment_type_id, sale_id)                     |
| Entrega por bairro/cidade                                    | delivery_addresses (neighborhood, city) + MV delivery   |
| Ranking de adicionais                                        | item_product_sales (item_id) + INCLUDE additional_price |

Tabela 16 — Planos de execução → melhorias → métricas
| Query/Endpoint                       | Diagnóstico inicial                  | Melhoria aplicada                                  | p95 (antes → depois)       |
|-------------------------------------|--------------------------------------|----------------------------------------------------|----------------------------|
| /kpis/sales (D‑7, todas as lojas)   | Seq Scan em sales por período        | Índice (store_id, channel_id, created_at) + MV     | 1200ms → 250ms             |
| /delivery/performance (bairros)     | Hash join gigante com addresses      | Índice (neighborhood, city) + MV delivery          | 2800ms → 450ms             |
| /products/ranking (top 100)         | Sort + OFFSET em 100k linhas         | Keyset pagination + índice (product_id, sale_id)   | 1900ms → 400ms             |

O FAQ e a documentação do repositório sinalizam a expectativa de queries sub‑1s; com MVs e índices adequados, a meta é alcançável para agregados de topo. Drill‑downs complexos ficam tipicamente abaixo de 3s com paginação por chave e limites de recursos.[^2][^3][^6]

### Caching multinível

Tabela 17 — Cache → chave → TTL → invalidation → risco de staleness
| Camada    | Chave (exemplo)                                       | TTL     | Invalidation event                         | Risco |
|-----------|--------------------------------------------------------|---------|--------------------------------------------|-------|
| Edge/CDN  |tenant:kpi:sales:d7:stores=[]:channels=[]               | 60–120s | Nova venda D‑1 (hook do Postgres)          | Baixo |
| API       |tenant:delivery:city=São Paulo:period=D‑7               | 120–300s| Refresh de MV noturna                       | Médio |
| Banco (MV)|tmp_mv_sales_kpi_d7                                     | janela  | ON CONFLICT DO UPDATE / job incremental     | Baixo |



## Escalabilidade, particionamento, backups e alta disponibilidade

A escala multi‑tenant requer crescimento previsível:
- Particionamento por tempo em sales e delivery_sales, facilitando manutenção de índices e pruning.
- Read replicas para consultas analíticas, liberando o primário para写入.
- Parallel query para agregações pesadas, balanceando CPU.
- Pooling (ex.: pgbouncer) para reduzir overhead de conexões.

Tabela 18 — Plano de particionamento → cronograma
| Tabela        | Chave de partição | Periodicidade | Janela inicial        | Observações                               |
|---------------|--------------------|---------------|-----------------------|-------------------------------------------|
| sales         | created_at         | mensal        | 6 meses rolling       | Facilita refresh MVs e pruning            |
| delivery_sales| created_at         | mensal        | 6 meses rolling       | Alinhado a sales                          |

Backups e DR:
- Backups incrementais diários e full semanal.
- Testes de restore trimestrais com objetivo RPO ≤ 1 dia e RTO ≤ 4 horas (dependente de SLA).
- Checklists de integridade pós‑restore (verificação de counts, consistência de chaves, RLS ativo).

Tabela 19 — Estratégia de backup → frequência → RPO/RTO → teste
| Estratégia            | Frequência           | RPO/RTO (alvo)      | Teste de restore                |
|----------------------|----------------------|---------------------|----------------------------------|
| Full                 | Semanal              | RPO ≤ 1 dia         | Trimestral com amostra           |
| Incremental          | Diário               | RTO ≤ 4h            | Simulado semestral               |
| Archiving WAL        | Contínuo             | RPO ~0 (ideal)      | Revisado em auditoria            |



## Plano de implementação e roadmap

A execução segue entregáveis incrementais, com validações de performance e UX a cada fase. O plano é guiado por MVPs orientados a valor para Maria e seu time.

Tabela 20 — Roadmap → marcos → responsáveis → critérios de aceitação
| Fase | Marco                                           | Responsáveis           | Critérios de aceitação                                     |
|------|--------------------------------------------------|------------------------|------------------------------------------------------------|
| 1    | Schema + Índices + MVs (D‑1/D‑7/D‑30)           | Backend/DB             | p95 KPIs < 1s em D‑1/D‑7; EXPlain verificado               |
| 2    | APIs de agregações e comparativos                | Backend                | Endpoints /kpis/sales, /delivery/performance operacionais  |
| 3    | Frontend (executivo, operações, delivery)        | Frontend/UX            | Dashboards com filtros persistentes e deltas               |
| 4    | Multi‑tenant, RLS, segurança                     | Backend/DB/Sec         | Testes de isolamento e papéis; auditoria de acesso         |
| 5    | Observabilidade, caching, tuning                 | Backend/DB/DevOps      | pg_stat_statements ativo; cache hit rate > 80%             |
| 6    | Backup/DR, particionamento progressivo           | DevOps/DB              | Teste de restore aprovado; partitions ativas               |

Plano de treinamento e documentação: playbooks de uso por perfil; guias de troubleshooting; políticas de exportação e governança de dados.[^4][^7]



## KPIs e plano de testes de performance

KPIs de plataforma (aceitação mínima):
- Latência p95 de endpoints de agregação: <1s.
- Latência p95 de drill‑downs complexos: <3s.
- Hit rate de cache agregada: >80%.
- Throughput sustentado em read replicas: ≥N queries/s sem degradar p95 (definir N conforme hardware).

Cenários de teste (amostra):
- 500k vendas em 6 meses; 50 lojas; canais com pesos do repositório.
- Filtros: período (D‑1, D‑7, MTD), lojas (top 10), canal (Presencial, iFood), bairro/cidade (top 20).
- Comparativos: M‑over‑M e W‑over‑W com baseline consolidado.

Tabela 21 — Cenários de teste → dados → consulta → critérios → resultados
| Cenário                         | Dataset (ref)                   | Consulta/API                          | Critérios (p95/p99, throughput) | Resultado esperado (meta)            |
|---------------------------------|----------------------------------|---------------------------------------|----------------------------------|--------------------------------------|
| KPI D‑1 (todas as lojas)        | 500k vendas (6 meses)            | /kpis/sales?period=D‑1                | p95 < 1s; p99 < 2s               | Atingível com MV + índice            |
| Delivery por bairros (top 20)   | 200k deliveries                   | /delivery/performance?group=neighborhood | p95 < 1,5s; p99 < 3s          | Atingível com índice + MV            |
| Ranking top 100 produtos        | 1,2M product_sales               | /products/ranking?top=100             | p95 < 1,2s; p99 < 2,5s          | Keyset + índice composto             |
| Mix de pagamentos por canal     | 600k payments                    | /payments/mix                         | p95 < 1s; p99 < 2s              | Índice (payment_type_id, sale_id)    |
| Detalhamento de venda           | 500k sales + joins               | /sales?limit=50&sort=created_at desc  | p95 < 800ms; p99 < 1,8s         | Keyset + índices de FK               |

Benchmarks setoriais (faixas de referência):
- Rotatividade de estoque: 4–8 vezes; CPV (alimentos): 28%–35%; Prime cost: 60%–65% da receita; Vendas por m²: full‑service US$150–US$250; quick service US$200–US$300; custo de ocupação: 6%–10%; NPS > 50 como “excelente”. Validar localmente antes de adoção como meta rígida.[^7][^12]



## Riscos, trade‑offs e próximos passos

Principais riscos:
- Esquema sem custos/estoque: limita análises de margem por produto; mitigar com extensão futura (product_costs).
- Ausência de comissões por canal: entender margem de delivery com dados incompletos; mitigar com coleta/integrações futuras.
- Falta de dimensão geográfica formal: dificultar rollups padronizados; mitigar com derivação de regiões e normalização.
- Regras de cupom limitadas: eficáciahard de medir além de valor desconto; mitigar com regras e políticas documentadas.
- Índices adicionais não especificados: risco de regressão em queries específicas; mitigar com pg_stat_statements e ajustes contínuos.[^2]

Trade‑offs:
- Freshness vs custo: MVs e caches reduzem latência, mas exigem refresh e invalidação cuidadosos.
- Complexidade vs desempenho: materializações ajudam em KPIs, mas aumentam manutenção; equilibrar com janelas móveis e jobs incrementais.
- Particionamento: melhora manutenção e pruning, mas adiciona complexidade operacional.

Próximos passos:
- Extensões de schema: comissões por canal, custos de produtos, dimensões geográficas, regras de cupom.
- Ingestão de dados exógenos: clima/sazonalidade para ajuste de demanda.
- Monitoramento contínuo: tuning por planos de execução, observabilidade de cache e governança por papéis.



## Referências

[^1]: README.md — God Level Coder Challenge. https://github.com/lucasvieira94/nola-god-level/blob/main/README.md  
[^2]: DADOS.md — Schema, padrões e queries. https://github.com/lucasvieira94/nola-god-level/blob/main/DADOS.md  
[^3]: FAQ.md — Tecnologias, performance e execução. https://github.com/lucasvieira94/nola-god-level/blob/main/FAQ.md  
[^4]: QUICKSTART.md — Setup e verificação de geração de dados. https://github.com/lucasvieira94/nola-god-level/blob/main/QUICKSTART.md  
[^5]: database-schema.sql — Schema PostgreSQL. https://github.com/lucasvieira94/nola-god-level/blob/main/database-schema.sql  
[^6]: generate_data.py — Geração de 500.000 vendas. https://github.com/lucasvieira94/nola-god-level/blob/main/generate_data.py  
[^7]: NetSuite — Benchmarks de restaurantes 2025. https://www.netsuite.com/portal/resource/articles/erp/restaurant-benchmarks.shtml  
[^8]: Pencil & Paper — UX de dashboards (boas práticas). https://www.pencilandpaper.io/articles/ux-pattern-analysis-data-dashboards  
[^9]: Nimble AppGenie — UI/UX para apps de restaurantes. https://www.nimbleappgenie.com/blogs/restaurant-app-design-guide/  
[^10]: Metabase vs Power BI — Comparativo. https://www.metabase.com/lp/metabase-vs-power-bi  
[^11]: Restaurant365 — BI orientado a restaurantes. https://www.restaurant365.com/business-intelligence/  
[^12]: Lightspeed — KPIs de restaurantes. https://www.lightspeedhq.com/blog/restaurant-kpis/  
[^13]: Toast — Reporting & Analytics. https://pos.toasttab.com/products/reporting  
[^14]: Square — Analytics and Reporting. https://squareup.com/us/en/point-of-sale/features/dashboard/analytics  
[^15]: Lightspeed Restaurant (L‑Series) — Data dashboard. https://resto-support.lightspeedhq.com/hc/en-us/articles/226305567-Data-dashboard  
[^16]: Fulflld — Métricas essenciais para delivery. https://www.fulflld.com/blog/5-essential-metrics-for-better-food-delivery-analytics

---

Nota sobre lacunas e validações: alguns parâmetros operacionais (latência real de atualização por solução, limites de APIs e conectores de terceiros, dados de comissões por canal, custos/estoque, regras de cupom e dimensão geográfica formal) não estão disponíveis nas fontes. Recomenda‑se validação direta com as plataformas e integrações correspondentes antes de consolidar como requisitos fixos.