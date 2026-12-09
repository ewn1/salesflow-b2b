# Backlog

Revisado contra o código em 09/12/2026.

## Próximos passos (em ordem)
- [x] Base do front end: Vite + React + TypeScript, Redux Toolkit, CSS Modules (no lugar do Styled-Components planejado), Vitest e Testing Library
- [x] Telas de autenticação: login, cadastro, guardas de rota, logout, alternador de tema e mensagens em pt-BR via `Accept-Language`
- [x] Tela de upload: envio de CSV com acompanhamento do status, relatório de erros e link para o painel ao concluir
- [x] Dashboard: cartões de resumo, filtro de período, receita por mês, categoria, segmento e UF, top 10 clientes e alternativa em tabela para todo gráfico
- [x] Gerador de CSV de exemplo (`backend/sales/sample_data.py`), oferecido como download na tela de upload
- [x] Polimento da Sprint 4: layout responsivo, logo e favicon, rodapé, caixa de alerta, estado vazio e Recharts carregado sob demanda
- [ ] README final: screenshots ou GIF (o texto está pronto)

Escopo da v1: login, upload e dashboard. As telas de clientes e pedidos ficaram
fora da v1 (a API já dá suporte a elas) e abrem a v2, abaixo.

## v2: do dashboard ao CRM
- [ ] Filtros do painel por cliente, categoria, segmento, UF e status do pedido (`OrderFilter` no backend + controles no front)
- [ ] Opção de receita "só concluídos" (hoje pedidos pendentes e em processamento entram na conta)
- [ ] Tela de clientes: lista com busca e paginação, ficha do cliente com histórico de pedidos, cadastro e edição
- [ ] Tela de pedidos: lista, busca, filtro por status e edição
- [ ] CSV de exemplo gerado sob demanda (um endpoint), para as datas sempre terminarem no dia atual; o arquivo estático envelhece e "Últimos 30 dias" fica vazio
- [ ] Agrupar em "Outros" os rankings com muitos itens (por exemplo, mais de 8 categorias)

## Ajustes rápidos
Itens pequenos que quem lê o repositório percebe.
- [ ] Traduzir para o inglês os comentários em português do `Dockerfile` e do `docker-compose.yml` (o código segue em inglês); traduzir o `backend/api_tests.http` e acrescentar as requisições de cadastro, `me` e dashboard
- [ ] Remover a configuração morta `MAILERS` do `core/settings.py` (o Django lê `EMAIL_BACKEND`); rever junto com a confirmação de e-mail
- [ ] Reduzir o `max_length` de `Client.cnpj_cpf` para 14 (os documentos são guardados só com dígitos) + migração
- [ ] Organização dos testes do backend: mover os helpers compartilhados (`api_for`, `make_client`, `make_order`, `at`) para o `conftest.py` (hoje o `api_for` está copiado em 4 arquivos e o `make_order` em 2), fazer os testes de `normalize_document` importarem de `clients.documents` e terminar de passar os testes antigos do importador para o helper `import_rows`
- [ ] Organização dos testes do front: fazer `authSlice.test.ts` e `store.test.ts` usarem os helpers de `src/test/http.ts`

## Produção
- [ ] Escolha da hospedagem e custos (web, worker do Celery, Postgres, Redis, front estático); pesquisar os planos atuais antes
- [ ] Imagem de produção: build multi-stage ou ARG de build sem as ferramentas de desenvolvimento
- [ ] Armazenamento compartilhado dos uploads: hoje web e worker dividem os arquivos por um volume do Docker (`upload.file.path`), o que quebra quando rodam em máquinas separadas. Limpar também os CSVs antigos
- [ ] Arquivos estáticos: WhiteNoise + `collectstatic`. Isso também decide o `/admin` (registrar os modelos ou remover a rota; hoje o `admin.py` está vazio em todos os apps) e a API navegável do DRF sem estilo (`/static/rest_framework/*` responde 404 no Docker). A alternativa é restringir os renderers a JSON fora do desenvolvimento
- [ ] Limite de requisições (throttling) e confirmação de e-mail no cadastro
- [ ] Configurações de HTTPS (HSTS, cookies seguros) e uma Content Security Policy
- [ ] Docker/CI: mapear o UID do usuário do contêiner para o do host, para as ferramentas gravarem cache sem `--no-cache` (hoje o CI roda `ruff check --no-cache` e `pytest -p no:cacheprovider` como contorno)
- [ ] Fixar as dependências indiretas de desenvolvimento (por exemplo, pluggy) ou usar um arquivo de lock, para os rebuilds serem reproduzíveis
- [ ] Adotar o `ruff format` e acrescentar `ruff format --check` ao CI
- [ ] Mensagens de erro próprias na API: a de e-mail duplicado vem do `UniqueValidator` do DRF (genérica, já traduzida). Mensagens mais amigáveis precisam do `gettext` na imagem e de um arquivo de locale `pt_BR`

## Backend: decisões e opcionais
- [ ] Definir a regra para valores negativos (estornos): hoje o importador os rejeita como "Invalid amount", e nenhum teste fixa esse comportamento
- [ ] Opcional: validar os dígitos verificadores de CPF/CNPJ (hoje só o tamanho é conferido)

## Front end
### Acessibilidade
- [ ] `disabled` vs `aria-disabled` nos botões de envio: um botão desabilitado com foco pode fazer o teclado perder o foco. Avaliar `aria-disabled` com uma trava no envio nos dois formulários de autenticação
- [ ] Teste de contraste: ler os tokens do `index.css` e verificar os pares WCAG AA, para uma mudança de paleta não quebrar o contraste sem ninguém perceber

### Outros
- [ ] Piscada de tema: conferir no build de produção, com rede lenta (DevTools, Slow 4G), se o tema escuro aparece antes de aplicar o tema claro salvo. Se aparecer, definir o `data-theme` com um pequeno script inline no `index.html`
- [ ] Erros de armazenamento: o `localStorage` pode lançar erro (bloqueado ou cheio). Tratar em `theme.ts` e `tokenStorage.ts`
- [ ] Tentar de novo após falha ao conferir a sessão: numa falha de rede ao restaurar a sessão, o usuário cai como anônimo. Uma ação "Tentar de novo" seria mais amigável
- [ ] Redirecionar após o login: lembrar a página que o usuário queria (estado `from`) quando houver mais de uma página privada
- [ ] Subconjuntos de fontes: o build gera arquivos de cirílico, grego e vietnamita que o app nunca usa. Importar só os subconjuntos latinos
- [ ] Histórico de uploads: a API não tem endpoint para listar os uploads anteriores, só o status por id
- [ ] Opcional: menu recolhível no celular (hoje os quatro botões do cabeçalho empilham)

## Limitações conhecidas
- O leitor de valores aceita entradas estranhas como `1..5` (valida os caracteres, não a posição dos separadores)
- Os números de linha no relatório de erros do CSV supõem uma linha física por registro
- O CSV inteiro é lido para a memória
- A busca de clientes por `cnpj_cpf` só compara dígitos: uma busca pontuada como `11.111.111/0001-91` não encontra nada
- A busca usa `LIKE '%termo%'` (sem índice); bom para volumes pequenos, lento na casa dos milhões de linhas
- A receita do dashboard inclui todos os pedidos não cancelados, inclusive os pendentes e em processamento; uma visão "só concluídos" está na v2

### Autenticação: levar o refresh token para um cookie HttpOnly

**Decisão atual:** o front guarda os tokens de acesso e de refresh no
`localStorage` (isolado num módulo só, `auth/tokenStorage`). Qualquer XSS
consegue lê-los e enviá-los para fora. A escolha evitou reabrir o backend e
manteve a hospedagem em aberto; o custo está documentado de propósito.

**Objetivo:** refresh token num cookie `HttpOnly`, `Secure` e `SameSite`;
access token mantido em memória; renovação silenciosa ao abrir o app.

**Precisa de:**
- Views no backend que gravam e apagam o cookie e renovam a partir dele, com
  testes
- CORS com credenciais (as origens já são explícitas) e cuidado com CSRF no
  refresh e no logout
- Front e API no mesmo site (ou atrás de um proxy reverso), decidido junto com
  a hospedagem
- Um estado de carregamento na guarda de rota privada enquanto a renovação
  silenciosa roda (a guarda já tem o status `checking` para isso)
- Rever os tempos de vida do SimpleJWT e a rotação do refresh: a rotação está
  ligada, mas o app de blacklist de tokens não está instalado, então refresh
  tokens antigos continuam válidos até expirarem
