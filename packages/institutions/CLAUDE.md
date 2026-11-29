# CLAUDE.md — @sistemazero/institutions

> **⚠️ Antes de QUALQUER mudança, consulte a doc ATUALIZADA via MCP do Context7** para Elysia,
> Drizzle, Zod e Bun. Para pesquisa/exploração, use o MCP do Octocode.

## O que é

Serviço das **instituições** (escolas, clínicas e projetos parceiros) da frente Famílias e Escolas
(plano e controle em `docs/familias-e-escolas/`). Porta **3016**, schema Postgres
**`institutions`**, journal `institutions_migrations`. Runtime **Bun**, molde `packages/referrals`
(DDD + Hexagonal, env Zod fail-fast, borda Elysia, testes em 4 camadas). O vocabulário (tipos,
modos de contratação, situações, papéis, código, CNPJ) mora em `@sistemazero/core/institutions`.

Estado (28/11/2026, lote 9): tabelas `institutions`, `institution_codes`, `invitations`,
`staff_entries`; rotas só da EQUIPE do Sistema Zero; o espaço de cada instituição já tem o
repositório isolado, sem rota (as rotas de quem trabalha na instituição chegam com os vínculos do
lote 10 e o Admin do lote 11).

## ⚠️⚠️ Isolamento por instituição NO BANCO (a razão de este serviço existir)

A especificação pede que o próprio banco recuse a leitura de outra instituição. Todos os serviços
migram e rodam com a mesma conexão, e o dono das tabelas ignora as políticas de linha; por isso um
schema à parte, com papéis próprios:

- **Dois papéis sem login e sem posse** (migration `0001_tenant_isolation`, escrita à mão):
  `institutions_tenant` (o espaço de UMA instituição: as políticas filtram por
  `institution_id = nullif(current_setting('app.institution_id', true), '')::uuid`, em USING e WITH
  CHECK; na `institutions`, pelo `id`) e `institutions_staff` (a equipe: `USING (true)`). O usuário
  da aplicação recebe os dois.
- **`ENABLE` + `FORCE ROW LEVEL SECURITY`** em toda tabela: sem um dos dois papéis, o dono (quando
  não é superusuário) não vê nada. ⚠️ Superusuário ignora as políticas: no local, no CI e no
  Railway (o usuário `postgres` é superusuário) o isolamento só vale DENTRO do papel.
- **As duas portas** (`infrastructure/persistence/drizzle/tenant.ts`): `withInstitution(db, id, fn)`
  abre a transação, marca a instituição (`set_config(..., true)`) e entra no papel do espaço
  (`SET LOCAL ROLE`); `withStaff(db, fn)` entra no papel da equipe. Os dois são locais à transação:
  o pool nunca fica preso numa instituição. Nenhuma chamada HTTP dentro delas. ⚠️ Repositório novo
  usa uma das duas, nunca o `db` direto.
- O repositório do espaço (`DrizzleTenantInstitutionRepository`) **não filtra por
  `institution_id`** de propósito: quem filtra é a política. Um filtro na consulta esconderia uma
  política furada.
- **Permissões:** a equipe ganha leitura e escrita em toda tabela nova do schema
  (`ALTER DEFAULT PRIVILEGES`); o espaço da instituição NÃO ganha nada automático (cada tabela nova
  diz o que ele pode: esquecer dá "permission denied", nunca vazamento). Hoje o espaço lê tudo o
  que é dele e só grava convites (inserir e revogar).
- **Tabela nova:** `db:generate` para a tabela e, em seguida, `db:generate --custom` com o
  `ENABLE`/`FORCE`, as duas políticas e o `GRANT` do espaço. O primeiro teste da bateria confere
  `pg_class` e `pg_policies` de TODAS as tabelas do schema e reprova a que faltar (atualize também
  a lista `TABLES` dele).
- Os papéis são do servidor inteiro (não do banco): a migration os cria só se faltarem e tolera a
  corrida de dois bancos migrando juntos.

## Rotas (todas pelo gateway; módulo opcional `institutions-routes.ts` lá)

Prefixo `/institutions/admin/institutions`. Defesa em profundidade: `x-internal-token`
(`INTERNAL_API_TOKEN`) e os cabeçalhos `X-Auth-User-*` (fail-closed, `requireTeam`).
- `GET ''` (`?kind=`) e `GET /:id` (com códigos, convites pendentes e as 20 últimas entradas da
  equipe): equipe.
- `POST ''` `{kind, name, contractModes, document?}`, `PATCH /:id` `{name?, status?,
  contractModes?}`, `POST /:id/codes` `{code?}` (sem código, propõe um pelo nome): admin.
- `POST /:id/entries` `{reason}` (10 a 500 caracteres): equipe. A equipe registra que entrou no
  espaço da instituição.
- Erros: 400 `VALIDATION_ERROR` (envelope fixo) ou `INSTITUTION_INVALID` (frase da regra), 404
  `INSTITUTION_NOT_FOUND`, 409 `INSTITUTION_CODE_TAKEN`.
- `/healthz`, `/readyz` (select 1) e `/metrics` (só existe com `METRICS_TOKEN`).

## Regras de negócio deste lote

- A **grade** (a escola paga a sala de aula) só existe na escola: `contractModesFor` no core e o
  CHECK `institutions_grade_only_school_check` no banco.
- **Código** da instituição (o que a família digita): maiúsculas, números e hífen, 4 a 32, sem
  hífen nas pontas nem repetido, único na plataforma (`normalizeInstitutionCode`).
- **CNPJ** opcional, guardado sem pontuação e com os verificadores conferidos; aceita o CNPJ
  alfanumérico da Receita (desde julho de 2026), por isso o CHECK é `^[0-9A-Z]{12}[0-9]{2}$`.
- **Convite:** o token só existe no e-mail; o banco guarda o SHA-256 (hex). Um pendente por e-mail
  em cada instituição.
- **Entrada da equipe** no espaço sempre com motivo (CHECK de 10 caracteres no banco).

## Comandos (de dentro de `packages/institutions`)

`bun run dev|start` · `typecheck` (no CI) · `test` (sandbox off) · `db:generate|db:migrate` ·
`check|check:fix`. Bateria de isolamento: `INSTITUTIONS_TEST_DATABASE_URL` apontando para um banco
DESCARTÁVEL cujo nome começa com `institutions_` (o teste recusa outro nome); sem a variável, ela se
pula calada (pulado não prova o SQL); no CI o passo leva `INSTITUTIONS_TEST_DATABASE_REQUIRED=1`,
e aí a falta da URL reprova.

## Testes

`tests/unit` (env, journal), `tests/application` (serviço com o repositório em memória),
`tests/integration` (Elysia por `app.handle`: token, papéis, envelope, 404/409, métricas) e
`tests/db/isolation.test.ts` (a bateria: FORCE e políticas em todas as tabelas, papéis sem login e
sem BYPASSRLS, B não lê nem grava A em nenhuma tabela, papel sem instituição marcada não vê nada na
mesma conexão, papel qualquer sem política não vê nada, equipe vê tudo). Provada por mutação:
abrir a política dos convites (`USING (true)`) derruba 5 testes. ⚠️ `expect(...).rejects` não
funciona com o query builder do drizzle: use try/catch (`sqlState` do teste).

## Deploy (Railway)

⚠️ `.railway/staging-services/institutions.json`, NUNCA `.railway/services/` (essa pasta é a lista
de PRODUÇÃO do `railway.ts`, e a produção não tem o serviço nem as variáveis). Dockerfile com
contexto na raiz, preDeploy `db:migrate`, healthcheck `/readyz`. Serviço criado na staging do
Railway em 28/11/2026 (`3c791a84-6eff-49a1-b282-8953447eab9b`, região us-west2, branch `staging`),
com `RAILWAY_INSTITUTIONS_SERVICE_ID` no GitHub para o CI fazer o deploy. Variáveis no painel (a
lista de `.railway/variables.ts` precisa ser IGUAL à do painel): `NODE_ENV=production`,
`APP_ENV=staging`, `PORT=3016`, `DATABASE_URL` (referência ao Postgres), `INTERNAL_API_TOKEN` (=
`INSTITUTIONS_INTERNAL_TOKEN` do gateway; os dois lados aparam) e `METRICS_TOKEN`. `SENTRY_DSN`
é opcional e ainda não existe: ao criar no painel, entra também na lista. No gateway da staging:
`INSTITUTIONS_URL=http://institutions.railway.internal:3016` e `INSTITUTIONS_INTERNAL_TOKEN` (fora
de `PROD_REQUIRED_SECRETS`; URL ausente, inválida ou loopback, ou token curto, desligam só estas
rotas, a borda nunca cai). A migration `0001` CRIA os papéis no servidor do banco: o usuário do
`DATABASE_URL` precisa poder criar papel (no Railway é o `postgres`, superusuário). Produção quando
a dona decidir.
