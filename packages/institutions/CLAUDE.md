# CLAUDE.md — @sistemazero/institutions

> **⚠️ Antes de QUALQUER mudança, consulte a doc ATUALIZADA via MCP do Context7** para Elysia,
> Drizzle, Zod e Bun. Para pesquisa/exploração, use o MCP do Octocode.

## O que é

Serviço das **instituições** (escolas, clínicas e projetos parceiros) da frente Famílias e Escolas
(plano e controle em `docs/familias-e-escolas/`). Porta **3016**, schema Postgres
**`institutions`**, journal `institutions_migrations`. Runtime **Bun**, molde `packages/referrals`
(DDD + Hexagonal, env Zod fail-fast, borda Elysia, testes em 4 camadas). O vocabulário (tipos,
modos de contratação, situações, papéis, código, CNPJ) mora em `@sistemazero/core/institutions`.

Estado (28/11/2026, lote 11): tabelas `institutions`, `institution_codes`, `invitations`,
`staff_entries`; rotas da EQUIPE do Sistema Zero (cadastro, códigos, entrada com motivo, pessoas e
convites) e as de quem foi convidado (consulta pública e aceite). As rotas de quem trabalha na
instituição (a área dela) chegam num lote seguinte.

## Pessoas, convites e aceite (28/11/2026, Famílias e Escolas, lote 11)

Contrato (fonte da verdade, combinado com as telas do Admin e da comunidade adulta):
`docs/familias-e-escolas/contratos/lote-11-api.md`. Os tipos moram em
`@sistemazero/core/institutions` (`InstitutionPersonView`, `InvitationPublicView`,
`InvitationAcceptedView`, `INSTITUTION_INVITATION_TTL_DAYS = 14`, `maskInvitationEmail`,
`normalizeInvitationEmail`); as telas importam de lá.
- **Serviço** `InstitutionPeopleService` (`application/institution-people.service.ts`): convidar,
  reenviar, cancelar/retirar (equipe), `publicView` e `accept` (quem foi convidado). Token: 32 bytes
  aleatórios em base64url (43 caracteres), só no link do e-mail; o banco guarda o SHA-256 hex.
  Token de formato impossível nem consulta o banco (404).
- **Banco (migration `0002_invitation_people`, gerada pelo `db:generate`):** colunas
  `accepted_name` (o nome da conta no aceite), `auth_link_id` (o vínculo do auth, encerrado ao
  retirar) e `ended_at`; estado `ended` no CHECK; `invitations_accepted_check` (aceito ou retirado
  sempre com `accepted_at`, `accepted_user_id` e `auth_link_id`) e `invitations_ended_check`
  (`ended_at` só no retirado). O único parcial virou `invitations_open_email_uq`: no máximo um
  convite ABERTO (pendente, mesmo vencido, ou aceito) por e-mail em cada instituição. Sem tabela
  nova: o espaço já tinha `SELECT, INSERT, UPDATE` em `invitations` (vale para as colunas novas).
- **Situações** (`personView`): `pending` no prazo, `expired` (pendente vencido), `active`
  (aceito), `ended` (retirado), `revoked` (cancelado). Na página pública: `valid`, `expired`,
  `used` (aceito), `revoked`, `ended` (a pessoa foi retirada) e `unavailable` (pendente de
  instituição pausada ou encerrada, vencido ou não).
- **Portas:** tudo do lado da equipe passa pelo ESPAÇO da instituição (`withInstitution`,
  `tenantRepositoryFactory`): convite de outra instituição é invisível e dá 404
  `INVITATION_NOT_FOUND`, sem filtro na consulta. Achar o convite pelo token é do próprio serviço
  (`DrizzleInvitationLookupRepository`, `withStaff`, só leitura com o nome e o tipo da
  instituição); o aceite grava depois pelo espaço da instituição.
- **Regras:** papel conferido com `staffRolesFor(kind)` (400 `INSTITUTION_INVALID` com a frase);
  convite pendente (no prazo OU vencido) para o mesmo e-mail → 409 `INVITATION_EXISTS` (vencido:
  a mensagem manda reenviar); pessoa ativa → 409 `PERSON_ALREADY_ACTIVE`; dois convites ao mesmo
  tempo caem no único parcial (`InvitationConflictError` → 409). Reenviar só o pendente (token e
  prazo novos; o antigo para de valer; senão 409 `INVITATION_UNAVAILABLE`). Retirar: encerra o
  vínculo no auth ANTES (404 do auth = já não existe, segue); auth fora do ar → 502
  `UPSTREAM_ERROR` e a pessoa continua ativa. Repetir é idempotente; se um aceite chegar enquanto
  se cancela, o cancelar relê e retira. Cancelar e retirar recebem o ator (`staffActor`) e
  registram `actorId` no log (`institutions.invitation.revoked`, `institutions.person.ended`).
- **Instituição pausada ou encerrada** (`institutionReceivesPeople` do core: só `preparando` e
  `em_uso` recebem): convidar, reenviar e aceitar dão 409 `INSTITUTION_UNAVAILABLE` ("Esta
  instituição não está recebendo pessoas agora."); a consulta pública diz `unavailable`. Quem já
  está ativo continua, e cancelar ou retirar nunca é bloqueado.
- **Vínculo compartilhado:** o auth guarda UM vínculo aberto por conta, instituição e papel; a mesma
  conta pode aceitar dois convites de e-mails diferentes (trocou de e-mail no meio) e os dois
  apontam para o mesmo `auth_link_id`. Retirar só encerra o vínculo quando nenhum outro convite
  aceito da instituição o usa (`otherAcceptedWithLink`); o convite vira `ended` de qualquer jeito.
  Dois retirar ao mesmo tempo dos que dividem: quem marca por último confere de novo e encerra.
  ⚠️ Resto conhecido: aceitar o segundo convite AO MESMO TEMPO em que se retira o primeiro pode
  deixar o segundo aceito com o vínculo encerrado (janela de milissegundos, mesma conta).
- **Aceite** (nenhuma chamada HTTP dentro de transação): lê pelo token, confere estado (aceito
  pela MESMA conta → responde igual sem gravar; usado ou cancelado → 409
  `INVITATION_UNAVAILABLE`), a instituição (409 `INSTITUTION_UNAVAILABLE`), prazo (410
  `INVITATION_EXPIRED`) e e-mail sem diferença de
  maiúsculas (409 `INVITATION_EMAIL_MISMATCH`, a dica do e-mail certo na mensagem); grava o vínculo
  ATIVO no auth (`saveStaffLink`, sujeito `account`); só então `markAccepted` com o token AINDA
  igual e o estado AINDA pendente. Corrida de dois aceites: o segundo não grava (vínculo do auth
  idempotente) e responde como o primeiro se a conta for a mesma. Convite cancelado ou reenviado
  no meio: o vínculo é encerrado SÓ se este aceite o criou (o auth responde 201 e `created: true`;
  200 com `created: false` é o vínculo de outro convite aceito, que fica), com `orphan_link` no log
  se o encerrar falhar, e 409.
  Auth fora do ar → 502 e o convite continua pendente.
- **Conta que aceita** (`inviteeAccount`, `interfaces/http/auth.ts`): `x-auth-user-id/-email/
  -status` sempre exigidos (também no dev local); o e-mail chega URI-encoded quando tem caractere
  fora do ASCII (regra da borda) e é decodificado, depois passa pelo `normalizeInvitationEmail`
  (aparo, minúsculas e NFC) antes de comparar; 403 para sessão de perfil (`x-auth-account-id`),
  suporte (`x-auth-impersonator-id`), Kids (`x-auth-kids-context`) e computador do Marketing.
- **Borda pelo serviço** (`infrastructure/gateways/gateway.client.ts`, molde do referrals):
  consumidor HMAC `institutions` chama `POST /auth/internal/institution-links`, `POST
  …/:id/end` e `POST /messaging/send` (template `institutions-staff-invite`, variáveis
  `instituicao`, `papel` = rótulo do core, `link` = `${COMMUNITY_URL}/convite/instituicao?token=`;
  idempotência `institutions-staff-invite:<convite>:<16 hex do hash>`, uma por token). Rede e tempo
  viram 502/504, nunca exceção. Sem `GATEWAY_URL` ou sem o segredo (só fora de produção), cliente
  nulo: aceite e retirar dão 502, o convite sai com `emailSent: false`. Falha no e-mail nunca
  desfaz o convite. Contrato do template conferido em `tests/unit/message-templates-contract.test.ts`.
- **Env novas:** `GATEWAY_URL`, `INSTITUTIONS_HMAC_SECRET` (≥16, aparado; o MESMO do gateway),
  `COMMUNITY_URL` (obrigatórias em produção, URLs sem loopback) e `S2S_TIMEOUT_MS` (5 s: o aceite
  pode fazer duas chamadas e o gateway espera 15 s).
- Testes: `tests/application/institution-people.service.test.ts` (fakes em
  `tests/fakes/in-memory.ts`: `InMemoryInvitationStore` com as regras do banco e
  `FakeInstitutionsGateway` com o vínculo idempotente e `beforeSave` para corridas),
  `tests/integration/people-routes.test.ts`, `tests/unit/gateway-client.test.ts` e os casos novos
  em `tests/db/isolation.test.ts` (B não acha, renova, aceita nem retira o convite de A; as regras
  novas do banco; o fluxo inteiro num Postgres de verdade; a instituição encerrada).
- Acertos da revisão (28/11/2026, seção no fim do contrato): instituição pausada ou encerrada,
  consulta por POST, estados `ended` e `unavailable`, vínculo compartilhado, trilha e e-mail
  decodificado.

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
  que é dele e só grava convites (inserir, renovar, cancelar, aceitar e retirar).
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
- Lote 11: `GET /:id/people` (equipe), `POST /:id/invitations` `{email, role}` (201),
  `POST /:id/invitations/:invitationId/resend` e `/revoke` (admin).
- Quem foi convidado (prefixo `/institutions/invitations`, `private, no-store`, só o token interno):
  `POST /lookup` `{token}` (pública na borda; o token vai no corpo porque o log de acesso grava o
  caminho, e a antiga `GET /:token` não existe mais) e `POST /accept` `{token}` (JWT de conta
  ativa na borda, com `audit: {}`).
- Erros: 400 `VALIDATION_ERROR` (envelope fixo) ou `INSTITUTION_INVALID` (frase da regra), 404
  `INSTITUTION_NOT_FOUND`, 409 `INSTITUTION_CODE_TAKEN`; dos convites: 404 `INVITATION_NOT_FOUND`,
  409 `INVITATION_EXISTS`, `PERSON_ALREADY_ACTIVE`, `INVITATION_UNAVAILABLE`,
  `INVITATION_EMAIL_MISMATCH` e `INSTITUTION_UNAVAILABLE`, 410 `INVITATION_EXPIRED`, 403
  `FORBIDDEN` (sessão que não aceita) e 502 `UPSTREAM_ERROR` (o auth pela borda).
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
`INSTITUTIONS_INTERNAL_TOKEN` do gateway; os dois lados aparam) e `METRICS_TOKEN`; desde o lote 11
também `GATEWAY_URL` (`http://api-gateway.railway.internal:3000`, como o referrals),
`INSTITUTIONS_HMAC_SECRET` (= `INSTITUTIONS_HMAC_SECRET` do gateway) e `COMMUNITY_URL` (a comunidade
adulta do staging), que o boot de produção exige. `SENTRY_DSN`
é opcional e ainda não existe: ao criar no painel, entra também na lista. No gateway da staging:
`INSTITUTIONS_URL=http://institutions.railway.internal:3016` e `INSTITUTIONS_INTERNAL_TOKEN` (fora
de `PROD_REQUIRED_SECRETS`; URL ausente, inválida ou loopback, ou token curto, desligam só estas
rotas, a borda nunca cai). A migration `0001` CRIA os papéis no servidor do banco: o usuário do
`DATABASE_URL` precisa poder criar papel (no Railway é o `postgres`, superusuário). Produção quando
a dona decidir.
