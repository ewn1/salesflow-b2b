# Sales Flow B2B

[![CI](https://github.com/ewn1/salesflow-b2b/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ewn1/salesflow-b2b/actions/workflows/ci.yml)

Plataforma de gestão comercial para equipes de vendas B2B. A equipe importa as
vendas a partir de planilhas (CSV) e acompanha os indicadores num painel:
receita, ticket médio, evolução mensal, desempenho por categoria, segmento e
região, e os melhores clientes. Cada conta enxerga somente os próprios dados.

<!-- GIF do fluxo (login, upload e painel) entra aqui -->

> **Status:** a versão 1 está completa: API REST (backend) e aplicação web
> (front end) com cadastro, login, importação de CSV e dashboard. Os próximos
> passos do produto estão em [Roadmap](#roadmap) e o detalhe técnico em
> [`docs/BACKLOG.md`](docs/BACKLOG.md).

## O problema

Equipes comerciais de campo convivem com relatórios em planilha que chegam
grandes, atrasados e difíceis de ler. Até alguém consolidar os números, a
decisão sobre metas e clientes já passou. O Sales Flow importa essas planilhas
em segundo plano, sem travar a tela, e transforma o resultado em indicadores
prontos para a gestão.

## O que o projeto faz

- Cadastro e login com JWT
- Importação assíncrona de CSV (Celery + Redis), com acompanhamento do
  progresso e relatório de erros linha a linha
- CSV de exemplo para baixar na própria tela de importação
- Dashboard com receita, número de pedidos, ticket médio e clientes ativos
- Receita por mês, por categoria de produto, por segmento de cliente, por
  região (UF) e os 10 melhores clientes
- Filtro de período (últimos 30 e 90 dias, últimos 12 meses, todo o período ou
  um intervalo de datas à escolha), aplicado a todos os indicadores
- Tema escuro e claro, layout responsivo e gráficos com alternativa em tabela
- Isolamento de dados por usuário em todos os endpoints
- CRUD completo de clientes e pedidos, com busca, filtros e paginação (API)

## Stack

| Camada | Tecnologias |
|---|---|
| Backend | Python 3.12, Django 6, Django REST Framework, SimpleJWT, PostgreSQL 16, Celery, Redis |
| Front end | React 19, TypeScript, Vite, Redux Toolkit, React Router, Recharts, CSS Modules |
| Testes e qualidade | pytest, ruff, Vitest, Testing Library, ESLint, Prettier |
| Infra | Docker Compose, GitHub Actions |

## Como rodar localmente

Requisitos: Docker com o plugin Compose e Node.js (versão LTS atual).

### 1. Backend

```bash
git clone https://github.com/ewn1/salesflow-b2b.git
cd salesflow-b2b

# Cria sua configuração local; depois edite SECRET_KEY e POSTGRES_PASSWORD
cp .env.example .env

# Constrói as imagens e sobe a API, o worker, o banco e o Redis
docker compose up -d --build

# Cria as tabelas do banco
docker compose exec web python manage.py migrate
```

A API fica em `http://localhost:8000/api/`.

### 2. Front end

```bash
cd frontend
npm install
npm run dev
```

A aplicação fica em `http://localhost:5173`.

### 3. Primeiro uso

1. Crie uma conta na tela de cadastro.
2. Na tela **Enviar vendas**, clique em **Baixar CSV de exemplo** e envie o
   arquivo baixado. São 300 pedidos fictícios, com 3 linhas propositalmente
   inválidas para mostrar o relatório de erros.
3. Quando a importação terminar, siga o link para o **Painel**.

Para gerar outro arquivo de exemplo (só usa a biblioteca padrão do Python, não
precisa do Docker):

```bash
python3 backend/sales/sample_data.py --rows 300 --output vendas_exemplo.csv
```

### Experimentando só a API

```bash
# 1. Cria uma conta
curl -X POST http://localhost:8000/api/auth/register/ \
  -H "Content-Type: application/json" \
  -d '{"username": "demo", "email": "demo@example.com", "password": "S3cure-pass-phrase!"}'

# 2. Faz login e guarda o access token numa variável do shell
TOKEN=$(curl -s -X POST http://localhost:8000/api/auth/token/ \
  -H "Content-Type: application/json" \
  -d '{"username": "demo", "password": "S3cure-pass-phrase!"}' \
  | sed -E 's/.*"access":"([^"]+)".*/\1/')

# 3. Chama um endpoint protegido com ele
curl http://localhost:8000/api/dashboard/summary/ \
  -H "Authorization: Bearer $TOKEN"
```

## Estrutura do projeto

```text
backend/      API Django (accounts, clients, sales e core)
frontend/     Aplicação React + TypeScript
docs/         Backlog e limitações conhecidas
.github/      Pipeline de CI (GitHub Actions)
```

No front end, `frontend/src` é organizado por responsabilidade: `api/`
(cliente HTTP), `auth/` (sessão e tokens), `dashboard/` (regras, gráficos e
tabelas do painel), `uploads/` (acompanhamento da importação), `pages/` (telas)
e `components/` (peças compartilhadas).

## Decisões de arquitetura

- **Processamento assíncrono.** O upload responde `202` na hora e a importação
  roda no Celery. O front acompanha o progresso consultando o status.
- **Filtros e agregações no servidor.** O período é aplicado em todos os
  endpoints do dashboard, então o navegador nunca recebe mais dados do que
  mostra. Os meses sem vendas são preenchidos com zero no front, para o
  gráfico não "pular" meses.
- **Uma regra, vários agrupamentos.** Categoria, segmento e região usam a mesma
  view base no backend e o mesmo componente de ranking no front.
- **Dinheiro como texto.** A API devolve valores como strings com duas casas
  (`"1500.50"`) para não perder precisão no JSON; o front converte só na hora
  de calcular e formatar.
- **A API não escolhe palavras.** Um valor em branco no CSV chega como `null`,
  e é a interface que decide o texto ("Sem categoria", "UF não informada").
- **Acessibilidade desde o início.** Todo gráfico tem uma alternativa em
  tabela, os estados de carregamento e erro são anunciados para leitores de
  tela e o contraste das cores foi medido (WCAG AA) nos dois temas.
- **Carregamento sob demanda.** A biblioteca de gráficos só é baixada quando o
  painel precisa dela: o bundle principal caiu de 762 kB para 372 kB.

## Testes

- **Backend:** 141 testes (pytest) e lint com ruff.
- **Front end:** 206 testes (Vitest + Testing Library), lint com ESLint,
  formatação com Prettier e checagem de tipos no build.
- **CI:** o GitHub Actions roda o backend (ruff + pytest) e o front end
  (formatação, lint, testes e build) a cada push.

```bash
# Backend
docker compose exec web pytest -q
docker compose exec web ruff check .

# Front end
cd frontend
npm run format:check && npm run lint && npm test && npm run build
```

## Roadmap

O Sales Flow nasceu como o primeiro módulo de uma ferramenta de gestão
comercial completa. Próximos passos, em ordem:

1. **Filtros do painel** por cliente, categoria, segmento, região e status do
   pedido, e a opção de ver só a receita de pedidos concluídos.
2. **Gestão de clientes (CRM):** lista com busca e paginação, ficha do cliente
   com histórico de pedidos, cadastro e edição. A API já oferece o CRUD.
3. **Gestão de pedidos:** lista, busca e edição pela interface.
4. **Produção:** deploy, imagem de produção, armazenamento compartilhado dos
   arquivos e endurecimento de segurança (veja abaixo).

## Referência da API

Todas as rotas ficam em `/api/` e exigem `Authorization: Bearer <access-token>`,
exceto cadastro e login. Mensagens de erro saem em português quando a
requisição envia `Accept-Language: pt-BR` (o front sempre envia).

| Método | Rota | Descrição |
|---|---|---|
| POST | `/auth/register/` | Cria uma conta (público) |
| POST | `/auth/token/` | Login: devolve os tokens `access` e `refresh` (público) |
| POST | `/auth/token/refresh/` | Obtém um novo `access` a partir do `refresh` (público) |
| GET | `/auth/me/` | Dados do usuário logado |
| GET, POST | `/clients/` | Lista (com `?search=`) ou cria clientes |
| GET, PUT, PATCH, DELETE | `/clients/{id}/` | Lê, atualiza ou apaga um cliente |
| GET, POST | `/orders/` | Lista ou cria pedidos |
| GET, PUT, PATCH, DELETE | `/orders/{id}/` | Lê, atualiza ou apaga um pedido |
| POST | `/upload-csv/` | Envia um CSV (campo `file`); responde `202` e o `upload_id` |
| GET | `/upload-csv/{upload_id}/status/` | Status da importação, progresso e relatório de erros |
| GET | `/dashboard/summary/` | Receita, número de pedidos, ticket médio e clientes ativos |
| GET | `/dashboard/sales-by-month/` | Receita e pedidos por mês, do mais antigo ao mais recente |
| GET | `/dashboard/sales-by-category/` | Receita e pedidos por categoria, do maior ao menor |
| GET | `/dashboard/sales-by-segment/` | Receita e pedidos por segmento do cliente, do maior ao menor |
| GET | `/dashboard/sales-by-state/` | Receita e pedidos por UF do cliente, do maior ao menor |
| GET | `/dashboard/top-clients/` | Clientes por receita (`?limit=`, de 1 a 50, padrão 5) |

As listas são paginadas (20 por página, `?page=`). A lista de pedidos também
aceita `?search=` (número do pedido, nome do cliente ou categoria), `?status=`
e filtro de período, `?order_date_after=AAAA-MM-DD` e
`?order_date_before=AAAA-MM-DD` (a data final é inclusiva). Todos os endpoints
do dashboard aceitam o mesmo filtro de período. Parâmetros inválidos devolvem
`400`. Nos agrupamentos por categoria, segmento e UF, um valor em branco vem
como `null`.

### Regras de negócio por trás dos números

- **Isolamento de dados:** toda consulta é restrita ao usuário logado; dados de
  outro usuário nunca são devolvidos.
- **Receita:** pedidos cancelados ficam de fora. Pedidos pendentes e em
  processamento entram na conta.
- **Meses** são calculados no fuso `America/Sao_Paulo`.
- **Valores monetários** são devolvidos como strings com duas casas (por
  exemplo `"1500.50"`).

## Importação de CSV

Envie o arquivo para `POST /api/upload-csv/` como `multipart/form-data`. O
processamento roda em segundo plano; consulte
`GET /api/upload-csv/{upload_id}/status/` para acompanhar o progresso.

| Coluna | Obrigatória | Observações |
|---|---|---|
| `documento_cliente` | sim | CPF ou CNPJ, com ou sem pontuação (guardado só com dígitos) |
| `nome_cliente` | sim | |
| `numero_pedido` | sim | Único por cliente |
| `data_pedido` | sim | `AAAA-MM-DD` ou `DD/MM/AAAA` |
| `valor_pedido` | sim | `1500.50`, `1500,50` ou `1.500,50` |
| `status_pedido` | sim | `Pendente`, `Processando`, `Concluido` ou `Cancelado` (acentos opcionais) |
| `email_cliente`, `telefone_cliente`, `segmento_cliente`, `estado_cliente`, `categoria_produto` | não | |

- O separador (`,` ou `;`) e a codificação (UTF-8 com ou sem BOM, ou
  Windows-1252) são detectados automaticamente. Tamanho máximo: 5 MB.
- Linhas com problema são puladas e listadas no relatório de erros com o número
  da linha; as demais são importadas normalmente.
- Importar o mesmo arquivo de novo atualiza os registros existentes em vez de
  duplicá-los.

## Segurança

O front end guarda os tokens de sessão (`access` e `refresh`) no
`localStorage`. É uma escolha simples, com um custo conhecido: qualquer script
que rode na página (por exemplo, por uma falha de XSS) consegue ler esses
tokens. Por isso o projeto não renderiza HTML vindo de dados e conta com o
escape padrão do React.

Para a versão em produção, o caminho planejado é: `refresh` token em cookie
`HttpOnly` + `SameSite` com proteção contra CSRF, `access` token só em memória
e uma política de segurança de conteúdo (CSP) restritiva.

## Notas de produção

A configuração do Docker Compose fornecida serve para desenvolvimento (código
montado no contêiner, recarga automática, ferramentas de teste instaladas). Uma
imagem de produção está no roadmap.

Antes de subir os contêineres num servidor Linux, ajuste a configuração de
memória do kernel de que o Redis precisa:

```bash
# Habilita o overcommit de memória na sessão atual
sudo sysctl vm.overcommit_memory=1

# Torna a mudança permanente após reinicializações
echo "vm.overcommit_memory = 1" | sudo tee -a /etc/sysctl.conf
```

## Como este projeto foi construído

Construí o Sales Flow B2B em parceria com o Claude (Anthropic), usado como
colaborador de ensino, passo a passo. O combinado era que eu entendesse cada
linha que entrava no repositório:

- Cada funcionalidade começou por um **teste que falha**, depois o código
  mínimo para passar e só então o commit (red → green).
- Eu executei todos os comandos, li as saídas e decidi o que entrava. A IA
  propunha, explicava o porquê e corrigia quando eu apontava um erro.
- Antes de cada commit rodo o mesmo ritual: formatação, lint, testes e build.
  O CI repete tudo a cada push.
- Decisões de produto e de design (escopo da v1, estrutura do painel, escolha
  do logo, o que ficar para depois) foram minhas.

Também aprendi com os erros do caminho: uma hipótese errada sobre um bug de
tooltip dos gráficos foi descartada com dados do navegador antes da correção
definitiva, e a checagem de tipos do build já pegou um teste desatualizado que
os testes, sozinhos, deixavam passar.

## Autor

**Edwim Marciano** · [GitHub](https://github.com/ewn1)
