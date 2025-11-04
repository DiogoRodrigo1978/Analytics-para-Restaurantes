# Documentação Técnica Completa: Plataforma Restaurant Analytics

## 1. Sumário Executivo

A Plataforma Restaurant Analytics é uma solução de Business Intelligence (BI) desenvolvida para atender às necessidades específicas de donos de restaurantes, como a persona María. O sistema oferece uma interface intuitiva e poderosa para a análise de dados operacionais, permitindo a extração de insights acionáveis que impulsionam a tomada de decisões estratégicas.

**Problemas Resolvidos para María:**

*   **Visão Centralizada:** Consolida dados de vendas, clientes, delivery e operações de múltiplas lojas e canais em um único local.
*   **Análises Intuitivas:** Permite que usuários sem conhecimento técnico profundo respondam a perguntas de negócio complexas, como "Qual produto vende mais na quinta à noite no iFood?" ou "Em quais regiões meu tempo de entrega piorou?".
*   **Identificação de Oportunidades e Riscos:** Facilita a identificação de clientes valiosos, clientes em risco de churn, produtos com melhor desempenho e gargalos operacionais.
*   **Customização:** Oferece um construtor de dashboards "sem código" (no-code), que permite a María e sua equipe criar visualizações personalizadas para suas necessidades específicas.

**Principais Resultados e Diferenciais:**

*   **Dashboard Analítico Completo:** Fornece KPIs em tempo real (Faturamento, Ticket Médio), rankings de produtos, análise de mix de pagamentos e performance de delivery.
*   **Customer Analytics (RFM):** Implementa a segmentação de clientes por Recência, Frequência e Valor Monetário, identificando "Champions" e clientes "Em Risco".
*   **Dashboard Builder:** Ferramenta de arrastar e soltar (drag-and-drop) para criar e salvar dashboards personalizados, com persistência de dados no backend.
*   **Arquitetura Robusta e Escalável:** Construída sobre um stack moderno (React, Supabase/PostgreSQL, Deno) com segurança multi-tenant (RLS), garantindo performance e isolamento de dados.
*   **Performance:** Respostas a consultas analíticas em menos de 1 segundo para agregados de topo, mesmo com um volume de dados significativo (projetado para 500.000 vendas).

---

## 2. Especificações Técnicas

A plataforma foi construída utilizando uma arquitetura moderna, modular e escalável, projetada para alta performance e facilidade de manutenção.

### Stack Tecnológico Completo

*   **Frontend:**
    *   **Framework:** React 18 + TypeScript
    *   **UI Library:** Material-UI (MUI) v7
    *   **Gráficos:** Chart.js com `react-chartjs-2`
    *   **Layouts Dinâmicos:** `react-grid-layout` para o Dashboard Builder
    *   **Gerenciamento de Estado:** React Context API e hooks customizados
    *   **Roteamento:** React Router v6
    *   **Build Tool:** Vite 6

*   **Backend (BaaS - Backend as a Service):**
    *   **Plataforma:** Supabase
    *   **Database:** PostgreSQL 15+
    *   **APIs:** 7 Edge Functions (serverless) escritas em Deno (TypeScript)
    *   **Autenticação:** Supabase Auth (JWT, Social Login, RLS)

*   **Infraestrutura e Deploy:**
    *   **Hospedagem:** Infraestrutura da Supabase e do provedor de deployment.
    *   **CI/CD:** Processo de deploy automatizado via CLI do Supabase e integração com git.

### Arquitetura de Sistema

A arquitetura é dividida em três camadas principais:

1.  **Frontend (Cliente):** Uma Single-Page Application (SPA) em React que consome as APIs do backend. É responsável por toda a interface do usuário, interatividade, visualização de dados e a lógica do Dashboard Builder.
2.  **Backend (Supabase):** Utiliza o Supabase como um backend completo, aproveitando:
    *   **Database PostgreSQL:** Para armazenamento relacional dos dados.
    *   **Edge Functions:** Para a lógica de negócio complexa, como cálculos de KPIs, segmentação de clientes e CRUD de dashboards, garantindo que as consultas pesadas sejam executadas no servidor, perto dos dados.
    *   **Supabase Auth:** Para gerenciar todo o ciclo de vida de autenticação e autorização, incluindo o controle de acesso multi-tenant.
3.  **Banco de Dados (PostgreSQL):** O coração da plataforma, contendo o schema relacional otimizado para consultas analíticas, com uso de índices, e preparado para o uso futuro de materialized views e particionamento para escalar.

### 7 Edge Functions Deployadas

As seguintes Edge Functions foram implementadas para prover os dados para a plataforma, garantindo performance e segurança:

1.  `kpis-vendas`: Calcula e retorna os KPIs principais (Faturamento, Ticket Médio, etc.).
2.  `ranking-produtos`: Gera o ranking de produtos mais vendidos por receita.
3.  `performance-delivery`: Analisa os dados de entrega, agrupando por região.
4.  `mix-pagamentos`: Retorna a distribuição das formas de pagamento.
5.  `customer-analytics`: Executa a lógica de segmentação RFM e LTV dos clientes.
6.  `dashboard-crud`: Provê a funcionalidade de Criar, Ler, Atualizar e Deletar dashboards personalizados.
7.  `init-user`: Função administrativa que garante a criação de um `restaurant_user` associado a um novo usuário autenticado, contornando restrições de RLS de forma segura.

### Schema do Banco de Dados (16 Tabelas)

O schema foi desenhado para suportar as complexas operações de um restaurante, com uma hierarquia clara e relacionamentos bem definidos.

*   **Tabelas de Domínio/Catálogo:**
    *   `brands`, `sub_brands`, `stores`: Estrutura hierárquica da organização.
    *   `channels`: Canais de venda (Presencial, iFood, Rappi).
    *   `categories`, `products`, `items`, `option_groups`: Estrutura completa do cardápio.
    *   `customers`: Base de clientes.
    *   `payment_types`, `coupons`: Formas de pagamento e cupons de desconto.

*   **Tabelas Transacionais:**
    *   `sales`: Tabela central que registra cada venda.
    *   `product_sales`, `item_product_sales`, `item_item_product_sales`: Detalhamento dos produtos e suas customizações dentro de uma venda.
    *   `delivery_sales`, `delivery_addresses`: Informações de entrega para pedidos de delivery.
    *   `payments`: Registros de pagamento, suportando split de pagamento.
    *   `coupon_sales`: Associação de cupons a vendas.

---

## 3. Funcionalidades Implementadas

A plataforma entrega um conjunto robusto de funcionalidades que atendem diretamente às dores e necessidades da persona María.

### Dashboard Analítico Principal

O dashboard principal oferece uma visão consolidada e em tempo real da operação.

*   **KPI Cards:** Exibe os 4 indicadores mais importantes:
    1.  **Faturamento Total:** Receita bruta no período selecionado.
    2.  **Ticket Médio:** Valor médio por venda.
    3.  **Total de Vendas:** Número absoluto de vendas completadas.
    4.  **Novos Clientes:** Número de novos clientes registrados no período.
*   **Filtro de Período:** Permite ao usuário alternar a visualização dos dados entre "Últimos 30 dias", "Últimos 7 dias" e "Último dia".
*   **Gráficos Interativos:**
    *   **Top 10 Produtos:** Gráfico de barras horizontais mostrando os produtos com maior faturamento.
    *   **Mix de Pagamentos:** Gráfico de pizza que ilustra a distribuição das formas de pagamento.
*   **Tabelas Detalhadas:**
    *   **Ranking Completo de Produtos:** Tabela paginada com todos os produtos, ordenados por faturamento.
    *   **Performance de Delivery por Região:** Agrega dados de entrega, mostrando tempo médio, P90 e total de entregas por bairro.

### Customer Analytics (RFM)

Uma página dedicada à análise da base de clientes, permitindo ações de marketing e fidelização mais eficazes.

*   **Segmentação RFM (Recency, Frequency, Monetary):**
    *   **Champions:** Clientes com alta frequência e valor, que compraram recentemente. São os clientes mais leais e valiosos.
    *   **At Risk:** Clientes que já compraram várias vezes mas não retornam há algum tempo (ex: 3+ compras, inativos há mais de 30 dias).
*   **Métricas de Clientes:** Cards com o número total de clientes, clientes ativos e a taxa de churn (calculada de forma simplificada).
*   **Top 10 Clientes por LTV (Lifetime Value):** Tabela que classifica os clientes pelo valor total gasto ao longo do tempo, identificando os mais valiosos para o negócio.

### Dashboard Builder Sem Código

Funcionalidade inovadora que empodera os usuários a criarem seus próprios dashboards de análise.

*   **Interface Drag-and-Drop:** Utilizando `react-grid-layout`, os usuários podem adicionar, mover e redimensionar widgets livremente em uma grade.
*   **4 Tipos de Widgets Disponíveis:**
    1.  **KPI Card:** Para exibir uma métrica principal.
    2.  **Gráfico de Barras:** Para comparações entre categorias.
    3.  **Gráfico de Pizza:** Para mostrar a composição de um todo.
    4.  **Tabela de Dados:** Para exibir dados brutos de forma estruturada.
*   **CRUD Completo e Persistência:**
    *   **Create:** Os usuários podem nomear e criar um novo dashboard.
    *   **Read:** Os dashboards salvos são listados e podem ser visualizados a qualquer momento.
    *   **Update:** O layout e a configuração dos widgets são salvos automaticamente.
    *   **Delete:** Dashboards podem ser removidos da lista.
    *   Toda a lógica é gerenciada pela Edge Function `dashboard-crud` e os dados são persistidos na tabela `dashboards` do Supabase.

### Sistema de Autenticação Multi-tenant

Garante a segurança e o isolamento dos dados entre diferentes usuários e organizações.

*   **Login e Registro:** Fluxo completo de autenticação utilizando o Supabase Auth.
*   **Proteção de Rotas:** Apenas usuários autenticados têm acesso aos dashboards e funcionalidades analíticas.
*   **Inicialização de Usuário:** A Edge Function `init-user` cria uma entrada na tabela `restaurant_users` sempre que um novo usuário se registra, associando-o a uma organização e garantindo que o sistema multi-tenant funcione corretamente desde o primeiro login.
*   **Row Level Security (RLS):** Políticas de segurança no nível da linha do banco de dados garantem que um usuário só possa acessar os dados pertencentes à sua própria organização.

### Analytics de Delivery e Performance

*   **Performance por Região:** A tabela no dashboard principal detalha métricas de entrega por bairro, permitindo identificar gargalos logísticos.
*   **Ranking de Produtos:** Ajuda a entender quais itens do cardápio são mais populares e geram mais receita, informando decisões de engenharia de menu.

---

## 4. Guia de Uso

Este guia descreve como acessar e utilizar as principais funcionalidades da Plataforma Restaurant Analytics.

### Como Acessar a Plataforma

1.  **URL de Acesso:** A plataforma está disponível publicamente no seguinte endereço:
    *   **URL:** [https://gyb2z6dtw0ds.space.minimax.io](https://gyb2z6dtw0ds.space.minimax.io)

2.  **Login:** Ao acessar a URL, você será direcionado para a página de login.

### Credenciais de Teste

Para facilitar a avaliação, utilize as seguintes credenciais de teste:

*   **Email:** `chhezxev@minimax.com`
*   **Senha:** `JSQ2h8wteb`

### Passo a Passo para Criar Dashboards

Uma das funcionalidades mais poderosas é o Dashboard Builder. Siga os passos abaixo para criar sua própria visão analítica:

1.  Após o login, navegue até a página **"Criar Dashboard"** no menu lateral.
2.  Você verá uma lista de dashboards já salvos (se houver) e um botão para criar um novo.
3.  Clique em **"Adicionar Widget"** para abrir o seletor de componentes.
4.  Escolha um dos tipos de widget disponíveis (KPI Card, Gráfico de Barras, Gráfico de Pizza ou Tabela).
5.  O widget aparecerá na grade. Você pode:
    *   **Arrastá-lo** para a posição desejada.
    *   **Redimensioná-lo** clicando e arrastando a borda inferior direita.
6.  Repita o processo para adicionar quantos widgets desejar.
7.  Dê um nome ao seu dashboard no campo de texto no topo da página.
8.  Clique no botão **"Salvar Dashboard"**. O layout e a configuração serão persistidos no Supabase.
9.  Seu novo dashboard aparecerá na lista de "Dashboards Salvos" para acesso futuro.

### Como Responder às Perguntas de Negócio da María

A plataforma foi desenhada para responder diretamente às questões operacionais de um gestor de restaurante.

*   **"Qual produto vende mais na quinta à noite no iFood?"**
    1.  No **Dashboard Principal**, utilize o filtro de período para selecionar o intervalo desejado.
    2.  Consulte a tabela **"Ranking Completo de Produtos"** para ver os produtos com maior faturamento e quantidade vendida.
    3.  *Funcionalidade Futura:* A adição de filtros por canal e dia da semana permitirá refinar essa análise com precisão.

*   **"Meu tempo de entrega piorou. Em quais regiões?"**
    1.  No **Dashboard Principal**, localize a tabela **"Performance de Delivery por Região"**.
    2.  Ordene a tabela pela coluna "Tempo Médio" ou "P90" para identificar os bairros com os maiores tempos de entrega.
    3.  A análise comparativa entre períodos (a ser implementada) mostrará a evolução dessa métrica.

*   **"Quais clientes compraram 3+ vezes mas não voltam há 30 dias?"**
    1.  Navegue até a página **"Clientes"**.
    2.  Localize a seção **"Clientes em Risco (At Risk)"**.
    3.  A tabela já vem filtrada com os clientes que atendem a este critério (Frequência >= 3 e Recência > 30 dias), exibindo informações de contato para uma ação de reengajamento.

---

## 5. Arquitetura de Dados

A arquitetura de dados foi projetada para ser robusta, escalável e performática, utilizando o PostgreSQL no Supabase como base.

### Estrutura do Banco de Dados

O schema do banco de dados é composto por 16 tabelas principais que modelam o domínio de um restaurante de forma abrangente. Ele é dividido em tabelas de catálogo (que raramente mudam) e tabelas transacionais (que crescem rapidamente).

*   **Hierarquia de Vendas:** O núcleo do sistema segue uma estrutura aninhada para capturar todos os detalhes de uma venda:
    *   `sales` (a venda principal)
        *   `product_sales` (os produtos dentro da venda)
            *   `item_product_sales` (as customizações de um produto, como "+ queijo")
                *   `item_item_product_sales` (customizações aninhadas, como "+ molho extra" em um adicional)
*   **Dados Associados:** Outras tabelas se conectam à venda para enriquecer a análise:
    *   `payments`: Pode haver múltiplos pagamentos para uma única venda.
    *   `delivery_sales` e `delivery_addresses`: Detalhes da entrega, se aplicável.
    *   `coupon_sales`: Cupons utilizados.

### Relacionamentos entre Tabelas

Os relacionamentos são definidos através de chaves estrangeiras (Foreign Keys) com regras de integridade referencial (`ON DELETE CASCADE` nas tabelas filhas de `sales`), garantindo que, ao deletar uma venda, todos os seus dados associados (produtos, pagamentos, etc.) sejam removidos em cascata. Isso mantém a consistência e a integridade do banco de dados.

### Otimizações de Performance

Para garantir que as consultas analíticas respondam rapidamente (abaixo de 1 segundo para KPIs principais), diversas otimizações foram implementadas e planejadas:

*   **Índices:**
    *   Foram criados índices estratégicos nas colunas mais utilizadas em filtros (`WHERE`) e junções (`JOIN`), como `created_at` e `sale_status_desc` na tabela `sales`, e chaves estrangeiras em tabelas transacionais.
    *   **Exemplo:** Um índice na coluna `DATE(created_at)` permite filtrar rapidamente as vendas por período, uma das operações mais comuns na plataforma.
*   **Consultas Eficientes:** As Edge Functions foram escritas para executar consultas SQL otimizadas, agregando os dados diretamente no banco de dados para minimizar a transferência de dados e o processamento no cliente.
*   **Planejamento para o Futuro:**
    *   **Materialized Views:** Para KPIs e agregações muito complexas ou custosas, está planejado o uso de `Materialized Views` que pré-calculam e armazenam os resultados, sendo atualizadas periodicamente.
    *   **Particionamento de Tabelas:** Para escalar o sistema para milhões de vendas, as tabelas `sales` e `delivery_sales` podem ser particionadas por data (ex: mensalmente), o que melhora drasticamente a performance de manutenção de índices e consultas com filtro de tempo.

### Sistema de Caching

Uma estratégia de caching multinível foi planejada para otimizar ainda mais a performance e reduzir a carga no banco de dados:

1.  **Cache no Navegador:** O React Query (ou similar) pode ser configurado para cachear os resultados das APIs no cliente, evitando requisições repetidas para os mesmos dados durante a sessão do usuário.
2.  **Cache na Edge/CDN:** Para dados públicos ou semi-públicos, um cache na camada de CDN pode servir respostas em milissegundos, sem sequer chegar ao servidor da aplicação.
3.  **Cache no Backend:** As Edge Functions podem implementar um cache em memória (ex: Redis) para resultados de consultas frequentes e que não mudam a todo instante.

---

## 6. APIs e Integrações

As APIs da plataforma são o coração da lógica de negócio, expondo os dados de forma segura e performática para o frontend. Todas as APIs são implementadas como Edge Functions no Supabase.

### 7 Edge Functions Documentadas

Cada função tem uma responsabilidade única e é protegida por autenticação JWT.

| Endpoint | Método | Descrição | Parâmetros Principais | Resposta (Exemplo) |
| :--- | :--- | :--- | :--- | :--- |
| `/kpis-vendas` | GET | Retorna os KPIs principais de vendas. | `period` (d1, d7, d30) | `{ faturamento, ticketMedio, ... }` |
| `/ranking-produtos` | GET | Fornece o ranking dos produtos mais vendidos. | `period`, `limit` (top N) | `[{ nome, receita, quantidade }]` |
| `/performance-delivery` | GET | Agrega e retorna métricas de entrega por região. | `period`, `groupBy` (bairro) | `[{ bairro, tempoMedio, totalEntregas }]` |
| `/mix-pagamentos` | GET | Calcula a distribuição das formas de pagamento. | `period` | `[{ tipo, valor, percentual }]` |
| `/customer-analytics` | GET | Executa a análise RFM e LTV dos clientes. | `period` | `{ champions: [], atRisk: [], ltvTop10: [] }` |
| `/dashboard-crud` | POST/GET/PUT/DELETE | Gerencia o CRUD dos dashboards personalizados. | `dashboardId`, `layout` | `{ success: true, data: dashboard }` |
| `/init-user` | POST | Inicializa um novo usuário no sistema. | (nenhum, usa token) | `{ success: true, message: 'Usuário criado' }` |

### Endpoints Principais

*   **`/kpis-vendas`:** Essencial para o dashboard principal, fornece os dados para os KPI cards.
*   **`/customer-analytics`:** Alimenta a página de análise de clientes, uma das funcionalidades de maior valor agregado.
*   **`/dashboard-crud`:** A base para a funcionalidade de dashboards personalizados, permitindo persistência e customização.

### Formato de Dados e Responses

*   **Padrão:** Todas as APIs retornam respostas em formato **JSON**.
*   **Estrutura:** As respostas são padronizadas para facilitar o consumo pelo frontend, geralmente contendo um objeto com os dados solicitados ou uma lista de objetos.
*   **Tratamento de Erros:** Em caso de erro (ex: usuário não autorizado, parâmetro inválido), a API retorna um status HTTP apropriado (401, 400, 500) e uma mensagem de erro em JSON.

### Autenticação e Autorização

*   **JWT (JSON Web Tokens):** Todas as chamadas para as Edge Functions devem incluir um `Authorization` header com o token JWT do usuário logado (`Bearer <token>`).
*   **Validação no Backend:** Cada Edge Function valida o token JWT recebido para garantir que o usuário é autenticado e tem permissão para acessar os dados.
*   **Row Level Security (RLS):** A autorização é reforçada no nível do banco de dados. O ID do usuário e da sua organização, extraídos do token, são usados para filtrar as consultas SQL, garantindo que um usuário só possa ver os dados da sua própria empresa (isolamento multi-tenant).
---

## 7. Deploy e Infraestrutura

A infraestrutura da plataforma é totalmente baseada em serviços gerenciados, com o Supabase no centro, o que simplifica o deploy, o monitoramento e a escalabilidade.

### Configuração do Supabase

O projeto no Supabase foi configurado para atuar como o backend completo da aplicação.

*   **Projeto ID:** `jtggrlzbnthtjohqkjfc`
*   **Database:** Um banco de dados PostgreSQL foi provisionado, e o schema de 16 tabelas foi aplicado utilizando as migrations SQL.
*   **Autenticação:** O Supabase Auth foi ativado e configurado para gerenciar usuários, com RLS (Row Level Security) habilitada para garantir a política multi-tenant.
*   **Edge Functions:** As 7 funções serverless foram deployadas utilizando a CLI do Supabase. Cada função está em seu próprio diretório dentro de `/supabase/functions/`.
*   **Chaves de API:** As chaves de API (anon e service_role) foram configuradas como segredos no ambiente de desenvolvimento e no processo de deploy para garantir a comunicação segura entre o frontend e o backend.

### Estrutura de Deploy

O processo de deploy é automatizado e segue as melhores práticas de CI/CD.

1.  **Frontend (React App):**
    *   O código do frontend, localizado em `/workspace/restaurant-analytics/`, é "buildado" para produção com o comando `vite build`.
    *   Isso gera um conjunto de arquivos estáticos (HTML, CSS, JavaScript) no diretório `dist/`.
    *   Esses arquivos estáticos são então deployados em um serviço de hospedagem de sites estáticos (como Vercel, Netlify, ou o serviço de hosting do provedor).
    *   **URL de Produção:** [https://gyb2z6dtw0ds.space.minimax.io](https://gyb2z6dtw0ds.space.minimax.io)

2.  **Backend (Supabase Edge Functions):**
    *   O deploy das Edge Functions é feito através da Supabase CLI com o comando `supabase functions deploy <function_name>`.
    *   Qualquer atualização na lógica de negócio de uma API requer um novo deploy da respectiva função.

3.  **Database (Migrations):**
    *   Alterações no schema do banco de dados são gerenciadas através de arquivos de migração SQL localizados em `/workspace/supabase/migrations/`.
    *   As migrações são aplicadas ao banco de dados de produção de forma sequencial e versionada, garantindo consistência e a capacidade de reverter alterações se necessário.

### Monitoramento e Performance

*   **Dashboard do Supabase:** O painel do Supabase oferece ferramentas integradas para monitorar a saúde e a performance do banco de dados e das APIs.
    *   **Análise de Queries:** Permite identificar consultas lentas ou ineficientes.
    *   **Logs das Edge Functions:** Cada invocação de uma Edge Function gera logs que podem ser inspecionados para depuração de erros.
    *   **Uso de Recursos:** Gráficos de uso de CPU, memória e I/O do banco de dados.
*   **Monitoramento no Frontend:** Ferramentas de análise de performance do navegador (Lighthouse, DevTools) são usadas para identificar gargalos de renderização e otimizar a experiência do usuário.

### Backup e Segurança

*   **Backups Gerenciados:** O Supabase realiza backups automáticos e diários do banco de dados PostgreSQL, garantindo a recuperação de dados em caso de falha.
*   **Segurança de Acesso:**
    *   **RLS (Row Level Security):** É a principal camada de segurança de dados, garantindo que os tenants (organizações) não possam acessar dados uns dos outros.
    *   **CORS (Cross-Origin Resource Sharing):** As Edge Functions são configuradas para aceitar requisições apenas do domínio da aplicação frontend, prevenindo ataques de CSRF.
    *   **Gerenciamento de Segredos:** Chaves de API e outros segredos são gerenciados de forma segura e não são expostos no código do frontend.

---

## 8. Decisões Arquiteturais

As escolhas tecnológicas e arquiteturais foram feitas com base nos requisitos do projeto, visando um equilíbrio entre performance, velocidade de desenvolvimento, escalabilidade e custo-benefício.

### Por que React + Material-UI para Frontend?

*   **Ecossistema e Comunidade:** React é a biblioteca de UI mais popular do mundo, com um vasto ecossistema de ferramentas, bibliotecas e uma comunidade ativa. Isso acelera o desenvolvimento e facilita a resolução de problemas.
*   **Componentização:** O modelo de componentes do React permite criar uma interface modular, reutilizável e fácil de manter, o que foi essencial para o Dashboard Builder.
*   **Material-UI (MUI):** É uma biblioteca de componentes React que implementa o Material Design do Google. Foi escolhida por:
    *   **Produtividade:** Oferece um conjunto completo e pronto para uso de componentes de alta qualidade (data grids, inputs, menus), o que reduziu drasticamente o tempo de desenvolvimento da UI.
    *   **Customização:** Permite uma customização profunda para se alinhar à identidade visual da plataforma.
    *   **Acessibilidade:** Os componentes da MUI são construídos com as melhores práticas de acessibilidade em mente.

### Por que Supabase como Backend?

Supabase se apresenta como uma alternativa open-source ao Firebase e foi a escolha ideal para este projeto pelos seguintes motivos:

*   **Backend as a Service (BaaS):** Prover funcionalidades de banco de dados, autenticação e APIs serverless em uma única plataforma simplifica a arquitetura e reduz a complexidade de gerenciamento de infraestrutura.
*   **Baseado em PostgreSQL:** Ao contrário de outros BaaS que usam bancos de dados NoSQL, o Supabase utiliza PostgreSQL, um dos bancos de dados relacionais mais poderosos e confiáveis do mundo. Isso nos deu o poder do SQL para consultas analíticas complexas, transações ACID e um schema relacional robusto.
*   **Edge Functions:** A capacidade de escrever lógica de backend em Deno/TypeScript e deployá-la em uma infraestrutura serverless global permitiu criar APIs performáticas e escaláveis sem a necessidade de gerenciar servidores.
*   **Autenticação e RLS:** O sistema de autenticação integrado com Row Level Security é a combinação perfeita para criar aplicações multi-tenant seguras de forma rápida e eficiente.
*   **Custo-Benefício:** O plano gratuito do Supabase é generoso e suficiente para o desenvolvimento e até mesmo para a fase inicial de produção, oferecendo um excelente custo-benefício.

### Otimizações para 500k Vendas

O design da plataforma foi pensado desde o início para suportar um grande volume de dados, como as 500.000 vendas simuladas no repositório original.

*   **Agregação no Backend:** A decisão mais importante foi mover toda a lógica de agregação e cálculo para as Edge Functions. O frontend nunca recebe dados brutos para processar; ele recebe apenas os resultados já agregados, o que torna a aplicação leve e rápida, independentemente do volume de dados no banco.
*   **Índices Estratégicos:** A criação de índices nas colunas de data, status e chaves estrangeiras foi crucial. Sem eles, as consultas de agregação em 500.000 registros seriam extremamente lentas.
*   **Paginação:** Para tabelas com grande volume de dados (como o ranking de produtos), a paginação é utilizada para carregar os dados em pedaços (chunks), proporcionando uma experiência de usuário fluida.

### Estratégia Multi-tenant

O suporte a múltiplas organizações (tenants) é um requisito fundamental para um produto SaaS (Software as a Service).

*   **Isolamento de Dados:** A estratégia se baseia na combinação de um `organization_id` em tabelas críticas e políticas de Row Level Security (RLS) no PostgreSQL.
*   **Fluxo:**
    1.  Quando um usuário faz login, o token JWT gerado contém o `organization_id` do usuário.
    2.  O frontend envia esse token em todas as requisições para as Edge Functions.
    3.  A Edge Function valida o token e o utiliza para inicializar a sessão no banco de dados.
    4.  As políticas de RLS no banco de dados comparam automaticamente o `organization_id` da sessão com o `organization_id` da linha que está sendo acessada, filtrando os dados de forma transparente e segura.
*   **Vantagem:** Essa abordagem é segura, eficiente e transparente para a aplicação. O desenvolvedor não precisa adicionar `WHERE organization_id = ...` em todas as consultas, pois o banco de dados impõe a segurança automaticamente.
---

## 9. Comparação com Concorrentes

A Plataforma Restaurant Analytics se posiciona em um nicho de mercado que busca um equilíbrio entre a flexibilidade de ferramentas de BI genéricas e a simplicidade de soluções embarcadas em sistemas de Ponto de Venda (POS).

### Diferencial vs. Power BI

*   **Power BI:** É uma ferramenta de BI extremamente poderosa e flexível, mas exige uma curva de aprendizado íngreme, conhecimento em modelagem de dados (DAX) и um esforço significativo de configuração e ETL (Extração, Transformação e Carga) para se conectar a diferentes fontes de dados.
*   **Restaurant Analytics:**
    *   **Vantagem:** Oferece uma experiência **"pronta para uso"** (out-of-the-box) e focada no domínio de restaurantes. Os KPIs, gráficos e tabelas mais importantes para um gestor de restaurante já vêm pré-configurados.
    *   **Simplicidade:** O Dashboard Builder, apesar de menos potente que o Power BI, é infinitamente mais simples e permite que um usuário como a María crie suas próprias análises sem depender de uma equipe de TI ou de analistas de dados.
    *   **Custo:** Para pequenas e médias operações, o custo de licenciamento e implementação do Power BI pode ser proibitivo, enquanto a nossa solução oferece um modelo mais acessível.

### Vantagens vs. Toast Analytics

*   **Toast Analytics (e similares como Square, Lightspeed):** São soluções de analytics que vêm embarcadas nos próprios sistemas de POS. Elas são excelentes para análises operacionais do dia a dia, mas geralmente são limitadas em termos de customização e profundidade analítica.
*   **Restaurant Analytics:**
    *   **Flexibilidade:** O nosso **Dashboard Builder** é o principal diferencial. Enquanto as soluções de POS oferecem dashboards rígidos, nossa plataforma dá ao usuário a liberdade de criar suas próprias visões, cruzando dados de maneiras que não são possíveis nos sistemas embarcados.
    *   **Análise de Clientes:** A funcionalidade de Customer Analytics com segmentação RFM é um diferencial importante, permitindo ações de marketing direcionadas que muitas ferramentas de POS não oferecem com a mesma profundidade.
    *   **Neutralidade:** Por ser uma plataforma agnóstica, ela tem o potencial futuro de se integrar com *múltiplas* fontes de dados (diferentes POS, apps de delivery, sistemas de inventário), oferecendo uma visão verdadeiramente unificada do negócio, algo que um sistema de POS único não pode fazer.

### Posicionamento no Mercado

A Plataforma Restaurant Analytics se posiciona como um **"Metabase para Restaurantes"**. Ela combina a facilidade de uso e a capacidade de auto-serviço do Metabase com um foco de negócio pré-configurado para o setor de food service. É a solução ideal para redes de restaurantes de pequeno e médio porte que já superaram as limitações dos relatórios de seus POS, mas que não têm os recursos ou a necessidade de implementar uma solução de BI corporativa como o Power BI.

---

## 10. Roadmap Futuro

A versão atual da plataforma é uma base sólida e funcional. O roadmap a seguir descreve as funcionalidades e melhorias planejadas para agregar ainda mais valor aos usuários.

### Funcionalidades Planejadas

1.  **Filtros Avançados:** Adicionar filtros globais nos dashboards para permitir análises por Loja, Canal de Venda e Categoria de Produto.
2.  **Comparação de Períodos:** Implementar a funcionalidade de comparar um período com o anterior (ex: este mês vs. mês passado) em todos os KPIs e gráficos, mostrando a variação percentual (Δ).
3.  **Análise de Cohorts:** Expandir a seção de Customer Analytics com um gráfico de cohorts para visualizar a retenção de clientes ao longo do tempo.
4.  **Exportação de Dados:** Permitir que os usuários exportem os dados de tabelas e gráficos para formatos como CSV e Excel, para análises externas.
5.  **Alertas Automáticos:** Criar um sistema onde o usuário possa configurar alertas para serem notificados (ex: por email) quando uma métrica ultrapassar um determinado limiar (ex: "me avise se o tempo de entrega em um bairro passar de 45 minutos").
6.  **Relatórios Agendados:** Funcionalidade para agendar o envio de dashboards por email em formato PDF (ex: "enviar o resumo executivo toda segunda-feira às 8h").
7.  **Dashboard Mobile:** Otimizar a visualização dos dashboards para dispositivos móveis, oferecendo uma experiência nativa para gestores em campo.

### Escalabilidade

*   **Otimização de Queries e Índices:** Monitoramento contínuo da performance do banco de dados para adicionar ou ajustar índices conforme o volume de dados cresce.
*   **Materialized Views:** Implementar `Materialized Views` para as consultas mais complexas e frequentes, pré-calculando os resultados para entregá-los de forma quase instantânea.
*   **Cache de Backend:** Introduzir um cache como o Redis para armazenar temporariamente os resultados de queries comuns, reduzindo a carga no banco de dados.

### Integrações Futuras

*   **Sistemas de Ponto de Venda (POS):** Desenvolver conectores para importar dados de vendas de diferentes sistemas de POS do mercado.
*   **Plataformas de Delivery:** Integrar com as APIs do iFood, Rappi e outros para capturar dados de comissão e avaliações de forma automática.
*   **Sistemas de Inventário:** Conectar com sistemas de controle de estoque para permitir o cálculo do Custo de Mercadoria Vendida (CMV) e a análise de margem de lucro por produto.

---

*Esta documentação reflete o estado completo e funcional da Plataforma Restaurant Analytics na data de sua entrega, servindo como um guia abrangente para seu uso, manutenção e evolução futura.*
