# CLAUDE.md — @sistemazero/helpdesk

## Filas do cliente (16/12/2026, Mesa da família, lote 6)

- **Contrato** (`helpdesk-contracts`): `CUSTOMER_TICKET_QUEUES` (`acesso_conta_compra`,
  `denuncia_comunidade`, `incidente_tecnico`), `CUSTOMER_TICKET_QUEUE_LABEL`/`_HINT` (textos da
  prancha `Ajuda.dc.html`) e `CUSTOMER_TICKET_QUEUE_CATEGORIES`. A fila NÃO é coluna: é um nome
  para um par `{purpose, category}`. Sem migration.
- **Mapa** (`customerTicketQueueTarget(queue, category?)`): acesso = `support` + `curso_acesso`
  (padrão); acesso + `pagamento_reembolso` (a única categoria de pagamento) = `financial`;
  denúncia = `safety` sem categoria; incidente = `support` + `problema_tecnico` (padrão) ou
  `studio`. Categoria fora da fila = `null`. O inverso é `queueOfTicket` (`financial` = acesso,
  `safety` = denúncia, `support` pela categoria; `privacy` e o resto = `null`), e
  `customerTicketQueueConditions` é a mesma régua em colunas para o SQL. Um teste do contrato
  confere que as três concordam em todo par.
- **Portal:** `CustomerTicketView.queue` (derivado em `toCustomerTicketView`); `POST
  /helpdesk/portal/tickets` aceita `queue?` (o serviço converte em `resolveQueue`; com
  `purpose`/`category` que caem em outro par, 400 `CUSTOMER_TICKET_QUEUE_MISMATCH`; sem categoria,
  o `purpose` escolhe dentro da fila: acesso + `financial` = pagamento); `GET` aceita `?queue=`
  (WHERE e total no Drizzle, `queueWhere`; o fake espelha com `queueOfTicket`). A `queue` só entra
  no `commandHash` quando veio (replays de antes iguais). Testes:
  `tests/integration/customer-ticket-queues.test.ts`, o caso novo de
  `drizzle-customer-tickets.test.ts` e `helpdesk-contracts/tests/customer-queue.test.ts`.

## Modelo factual antes da resposta automática (revisão120,05/12/2026)

Além da avaliação/política atual, `DrizzleAutomationRepository.complete` exige uma
tentativa concluída cujo modelo real seja o avaliado. Reconfere na transação após
validar as fontes e antes de publicar; fila que mudou e voltou durante a inferência
não legitima resposta de outro modelo. Sem tentativa factual, transfere para humano.
Sombra continua sem publicação. Prova PostgreSQL em `drizzle-automation.test.ts`.


## Revisão do Admin (04/12/2026)

- `TeamOperationContext` consulta a fonte privada atual do Auth. Donos, substitutos, coberturas
  e passagens usam papéis atuais e cadastro ativo; caso protegido exige administração e ACL
  individual. A resolução acontece no servidor, com SHARE no chamado e a mesma transação da
  decisão. Exclusão manual ou automática não empresta acesso a outro membro da fila.
- Professor pode constar na equipe para registrar suas próprias horas, sem virar destinatário
  de filas. `team-own-hours.routes.ts` aceita apenas sessão regular ativa de autoria/equipe e
  retorna dados pessoais; as rotas operacionais continuam restritas a TEAM_ROLES.
- Fechar a revisão semanal exige JWT humano e origem HMAC `admin-bff`; o navegador não escolhe
  os indicadores congelados. O Gateway preserva as duas provas.
- Migrations 0027/0028: capacidade semanal imutável, capturada pelo relógio do banco e cadastro
  factual na primeira submissão da semana corrente. Sem capacidade histórica comprovada, a
  semana permanece desconhecida. Zero explícito é submissão; faltantes não confirmam carga baixa.
- A ficha da família consulta `requesterEmail` exato e `protection=standard` antes de COUNT e
  paginação. O filtro não amplia a ACL, e protegidos continuam fora dessa ficha.

Relatório e provas: `docs/implantacao/admin-melhoria/revisao-2026-12-04.md` na raiz.

> **⚠️ Antes de QUALQUER mudança, consulte a doc ATUALIZADA via MCP do Context7**
> (`resolve-library-id` → `query-docs`) para toda lib/framework/API/CLI (Elysia, Drizzle, Zod,
> Bun, APIs do Google/Gmail, OpenRouter etc.) — não confie só na memória; APIs mudam. Para
> **pesquisa, exploração e entender padrões**, use o **MCP do Octocode**.

Guia operacional deste package. Leia antes de editar.

## Exclusão definitiva do perfil da criança: o par helpdesk (lote 7, 06/12/2026)

- **Rota:** `POST /helpdesk/internal/learner-removal/peer`, S2S direto do Auth com o
  `INTERNAL_API_TOKEN`. Recusa `authorization` e `x-auth-*`. Só existe com `AUTH_BASE_URL` e
  `AUTH_INTERNAL_TOKEN`.
- **O que some:** os chamados da criança (`requester_kind='learner_profile'`) que não são
  denúncia. Mensagens, comandos, notificações e o resto caem em cascata.
- **O que fica, contado em `held`:**
  - `safety_reports`: o relato de segurança e a denúncia de conteúdo do Mural (P1-14, decisão de
    06/12/2026);
  - `adult_tickets_about_profile`: o chamado de um adulto sobre a criança, que é do adulto.
- **Decisão (06/12/2026):** todo relato da criança nasce `safety` (`protectedTicketDraft`) e fica
  guardado como denúncia. Na prática, o par só conta e guarda.
- **Recibo:** `learner_removal_peer_receipts` (migration `0029_sudden_wolf_cub`), política
  `helpdesk-learner-v1`.
- **Testes:** `tests/integration/drizzle-learner-removal-peer.test.ts` (Postgres real, com
  `HELPDESK_TEST_DATABASE_URL`) e `tests/unit/learner-removal-peer-routes.test.ts`.

## Canais próprios e casos protegidos (P1-14, 02/12/2026)

Migration `0021_abnormal_veda`: `tickets.purpose` (`support|financial|privacy|safety`),
`protection` (privacidade e denúncia ⇒ `protected`, CHECK), `subject_kind/subject_id`,
`requester_kind` (`adult_account|learner_profile`), `requester_profile_id`; `requester_email`
nulo só no relato da criança (CHECK); `ticket_access_exclusions` (afastados do caso).
- Protegido: lista, detalhe e toda rota da equipe por id (hook do `tickets.routes`) só para
  admin/superadmin não afastado; staff recebe 404. IA fora (claim, append, assistente, rotas
  manuais) e CHECK `tickets_protected_ai_check`. Aviso com o template `helpdesk-reply-protegido`.
- `POST /helpdesk/learner/protected-reports`: sessão de estudante, sem conta dona, recibo só,
  `customer_commands` com o perfil como dono da chave. Resposta recusada (409), só notas.
- `ListTicketsFilter.viewer` ausente = só chamados comuns (padrão mais restrito).
Guia: `docs/implantacao/fase-1/ajuda-recados-moderacao.md`.

## Denúncia de conteúdo Hub (P1-14, 03/12/2026)

Migration `0022_cute_lady_vermin`: `protected_hub_reports` guarda intenção por namespace,
evidência inicial e afastamento automático do autor adulto comprovado, na mesma transação do
caso protegido. Afastamentos humanos continuam em `ticket_access_exclusions`; a ACL consulta
ambos. UUID de perfil não afasta conta adulta de UUID igual. O relato nunca é enviado ao Hub:
a fonte S2S recebe somente ator/alvo, revalida Auth/acesso e retorna evidência com prazo original.
O intake público `/helpdesk/protected-hub-reports` exige `operationId` e devolve somente recibo;
a criança permanece sem dono/e-mail/listagem/resposta. Fontes/provas/SID não entram no hash ou
na evidência durável. Sem `GATEWAY_URL`/`HELPDESK_HMAC_SECRET`, falha 503 sem fila comum.
O histórico anterior em `hub.reports` exige apuração própria antes do corte geral.

## O que é

**Help desk com IA para a caixa `contato@sistemazero.com.br` e o portal do responsável** (só
back-end/API; o front interno é o **[@sistemazero/helpdesk-app](../helpdesk-app)** e a área do
cliente é consumida por Community via api-gateway). A equipe (staff+) lê a caixa do Gmail por
**polling** (Gmail API, 1 consent OAuth), agrupa cada thread num **ticket**, e a IA (OpenRouter)
**classifica, resume e rascunha** a resposta. O piloto de atendimento automático é exclusivo do
portal nativo, desligado por padrão e condicionado à avaliação editorial e aos limites da política. Chamados abertos no portal entram na mesma fila e são respondidos **no portal** (a resposta
vira mensagem da conversa + aviso por e-mail pelo messaging), sem depender da caixa Gmail; só um
ticket que já vive numa thread do Gmail segue por e-mail. Runtime: **Bun**. Framework:
**Elysia**. Porta **3013**. Schema Postgres próprio **`helpdesk`**.

> Estado: **F0–F7 COMPLETAS (01/09/2026)** — roadmap inteiro entregue e testado.
> - **F0 (fundação):** schema+migration 0000, repos, rotas tickets-GET/kb/settings, auth
>   (x-internal-token + X-Auth staff+), Sentry, retenção com advisory lock.
> - **F1 (conectar Gmail + ingestão):** secret-box AES-256-GCM, OAuth Google `gmail.modify`+PKCE
>   (client PRÓPRIO, consent INTERNAL), `mime.ts` puro, `gmail-sync-worker` (backfill/incremental/
>   404-resync idempotente por `gmail_message_id`).
> - **F2 (responder pelo app):** `rfc2822.ts` (In-Reply-To/References), outbox transacional de
>   entrega (guard de duplo-envio por `version`), notas internas e colapso de citação.
> - **F3 (IA):** `OpenRouterClient` (json_object+Zod+1 retry), `prompts.ts` puro, `ticket-ai.service`,
>   `ai-worker` (claim SKIP LOCKED), rotas summarize/regenerate. Sem API key → `ai_status=skipped`.
> - **F4 (KB, atualizado 16/10/2026):** revisões imutáveis, publicação administrativa, índice
>   durável por trecho e busca portuguesa. Copiloto com fontes e inserção explícita; automação
>   em off/sombra/piloto com jobs próprios, controle de concorrência, orçamento e handoff.
> - **F5 (painel):** `GET /helpdesk/tickets/stats` (agregado no banco: contagens por status +
>   resolvidos hoje/7d + série densa de 14 dias EM SP), `.env.example` e este guia.
> - **F6 (portal):** tickets iniciados pelo responsável, mensagens do portal com visibilidade
>   explícita, ownership aplicado no SQL e sessão infantil recusada em profundidade.
> - **F7 (fila operacional):** SLA interno de primeira resposta (alta 4h, normal 12h, baixa
>   24h), filtros/ordenação de atenção e responsável, e visibilidade explícita de copiloto IA.

## Decisões travadas (não afrouxar)

1. **Ingestão por POLLING da Gmail API** (não SendGrid Inbound Parse) — 1 consent OAuth, sem
   mexer em DNS/MX. O `gmail-sync-worker` claima a linha da conexão, faz backfill (`last_history_id`
   null → `messages.list(q=GMAIL_BACKFILL_QUERY)`) ou incremental (`history.list`); **404 do
   history (expira ~1 semana) → zera `last_history_id` → full-resync** com dedupe por
   `gmail_message_id` (idempotente). Restart retoma do `last_history_id`.
2. **OAuth Google com consent screen INTERNAL** (org Workspace de sistemazero.com.br), escopo
   **`gmail.modify`** (lê + envia num escopo só). Client OAuth **PRÓPRIO** (≠ marketing). ⚠️ App
   External em "Testing" expira o refresh token em 7 dias — INTERNAL não. Grupo de env ATÔMICO:
   incompleto → rotas de conexão/OAuth respondem 503 `GMAIL_NOT_CONFIGURED`, o boot NUNCA quebra.
   O perfil devolvido pelo Gmail precisa coincidir com `HELPDESK_MAILBOX_ADDRESS` (default
   `contato@sistemazero.com.br`) e o banco permite uma única conexão ativa.
3. **Tokens NUNCA em claro**: `access_token_enc`/`refresh_token_enc` (AES-256-GCM versionado
   `v1.<iv>.<tag>.<ct>`, AAD `helpdesk.gmail_connection`, chave `HELPDESK_TOKEN_ENC_KEY`). As
   views nunca expõem `*_enc`; o logger redige.
4. **IA fail-soft**: desde 05/12/2026 a IA vem do **serviço de IA** (`@sistemazero/ai`, cliente
   `ServiceLlmClient`) pelo gateway com o HMAC do helpdesk; sem `GATEWAY_URL`/`HELPDESK_HMAC_SECRET`
   → `ai_status='skipped'` e tudo mais funciona; o `ai-worker` nem monta. A avaliação do piloto
   confere o 1º elo da fila do helpdesk no serviço de IA (mudar fila/modelo no Admin pede nova
   avaliação). JSON inválido → 1 retry com nudge → `failed` sem quebrar o ticket.
5. **Três defesas contra envio duplicado**: (a) intenção humana e bump de `version` entram na mesma
   transação antes do Gmail; (b) timeout de transporte vira `delivery_state='unknown'` e exige
   reconciliação explícita por `Message-ID` RFC 822 antes de reenvio. Um `pending` só pode ser
   remediado após dois minutos, protegendo contra crash do processo sem competir com envio em curso;
   rejeição conhecida fica `failed` e libera nova resposta; (c) o poller confirma o intent pendente
   em vez de criar uma segunda mensagem.
6. **Autonomia limitada ao portal nativo:** Gmail exige envio humano. Publicação automática
   confere política, avaliação, geração, epoch, lease, prazo e fontes na transação; não usa outbox
   de notificação. Intervenção humana invalida os jobs e mantém o ticket com a equipe. Nunca
   adicionar ferramenta de escrita em contas/pagamentos ao modelo. Política nasce desligada.
7. **Categoria/prioridade manual NUNCA são sobrescritas pela IA** (`applyClassification`:
   `category = case when category_manual then category else <novo> end`, `priority = coalesce`).
8. **Concorrência otimista** em `tickets.version` (update confere → 0 linhas = `CONCURRENCY_CONFLICT`
   409). A máquina de estado `ai_status` NÃO toca em `version`; cada inbound atual incrementa
   `ai_generation`, limpa artefatos anteriores e todas as escritas assíncronas da IA usam CAS por
   geração + tentativa do claim.
9. **Sem FK cross-schema**: `assigned_to`/`connected_by`/`created_by` são snapshots do auth
   (equipe), com `*_name` snapshot.
10. **Portal é exclusivo do responsável:** o gateway remove headers de identidade forjados e o
    serviço recusa `x-auth-account-id` (marca de sessão de perfil/kids). A busca e a escrita usam
    `requester_account_id` no SQL; tickets de e-mail anteriores ao portal só entram quando o
    e-mail verificado da conta coincide. Notas internas (`visibility='internal'`) jamais cruzam
    essa fronteira.
11. **Ticket do portal responde NO portal (09/2026).** O Gmail serve para LER a caixa; responder
    por e-mail só onde a conversa já É e-mail. `ReplyService.reply()` bifurca ANTES do
    `requireConnection()`: `source='portal' && gmail_thread_id IS NULL` → `appendPortalReply`
    (transação única: CAS em `version` +1, `new/open → waiting`, contadores; mensagem
    `kind='portal'`, `direction='outbound'`, `delivery_state` NULL) e depois um AVISO por
    e-mail via gateway → messaging (consumer HMAC `helpdesk`, template `helpdesk-reply`,
    idempotência por MENSAGEM, só o link — nunca o texto). Mensagem e job entram na MESMA
    transação; o `portal-notification-worker` usa claim com lease e retry exponencial sem teto de
    tentativas. Ticket de portal COM thread do Gmail (legado
    respondido por e-mail) segue pelo Gmail. `tickets.portal` (`adult`|`kids`, migration
    0009) vem do BFF (config compilada do app, o cliente não escolhe) e decide o link
    (`/ajuda` vs `/pais/ajuda/atendimento`, que desde 11/10/2026 substitui o `/responsavel/ajuda`, mantido como redirecionamento); nulo cai no adulto. O guarda de "uma saída em voo"
    (`pending`/`unknown`) vale nos dois canais.
12. **Triagem determinística na chegada (09/2026): o que NÃO é atendimento não entra na fila.**
    `domain/mail/triage.ts` (PURO, sem I/O) decide por mensagem, em ORDEM, primeira regra que
    casa vence: `bounce` (Return-Path vazio, mailer-daemon@/postmaster@, multipart/report
    delivery-status, X-Failed-Recipients) → `auto_reply` (Auto-Submitted: auto-replied,
    X-Autoreply, Precedence: auto_reply) → `system` (Auto-Submitted
    ≠ no, local-part `no-reply|noreply|notifications?|alerts?|mailer|newsletter|bounces?` por
    SEGMENTO, remetente em `ignoredSenders`) → `bulk` (List-Id, List-Post, Precedence list/junk)
    → sinais FRACOS só em dupla (List-Unsubscribe, Feedback-ID, Precedence: bulk, categorias
    Promoções/Social/Fóruns; Atualizações + 1 fraco = `system`) → `internal` (SÓ mensagem
    enviada por nós cujos To/CC são TODOS de `internalDomains`) → `human`. Um sinal fraco
    sozinho é atendimento (CRMs põem List-Unsubscribe em 1:1 de gente).
    **Ticket:** `triage='human'` é atendimento (fila, SLA, IA, painel). Thread nova + não-humano
    → nasce `closed`, `triage`/`triage_rule`/`triaged_at`, `ai_status='skipped'`,
    `last_inbound_at` NULL. Thread existente + não-humano → só contabiliza (contadores,
    `last_message_at`), sem SLA nem IA; **`bounce` em ticket humano reabre** (nossa resposta não
    chegou). Inbound HUMANO em ticket triado automaticamente → **promoção** (`promoted:inbound`,
    `new`, SLA do inbound humano, `ai_generation + 1`), **independente do gate temporal**
    (backfill vem do mais novo p/ o mais antigo). **Decisão humana vence:** `PATCH
    {triage:'human'|'system'}` grava `manual:promoted`/`manual:demoted` e a ingestão/backfill
    nunca re-triam; outbound humano NÃO promove. Transições puras em
    `domain/ticket/ticket-triage.ts` (`promoteTicket`/`demoteTicket`) e `statusOnInbound`/
    `statusOnOutbound` em `ticket.ts` — o SQL da ingestão (`ticket-ingestion.repository.ts`) e o
    fake in-memory ESPELHAM essas funções (mudou um, muda o outro; o teste `drizzle-triage` é o
    que alcança o SQL). Fila padrão = `triage='human'` (`?triage=automated` mostra o resto);
    stats/SLA/série excluem triados; `ReplyService.deliver()` responde ao último inbound HUMANO;
    `buildThreadText` ignora não-humano. Regras editáveis em `settings.triage_rules` (jsonb:
    `ignoredSenders` endereço ou `@dominio` incl. subdomínios; `internalDomains`), lidas UMA vez
    por sync do worker. Enum `triage_kind` é construído de `TRIAGE_KINDS` do contrato (teste de
    conformidade). Tickets anteriores à 0012: `bun run triage:backfill [--apply]` no container.
    Rótulo/arquivamento no Gmail: lote seguinte.

## Arquitetura (DDD + Hexagonal — espelha marketing/hub/messaging)

```
src/
├── domain/
│   ├── ticket/{ticket,ticket-message,ticket-sla,ticket-stats,ticket-triage}.ts # regras PURAS
│   ├── mail/triage.ts         # triagem PURA do e-mail (decisão 12) + normalizeTriageRules
│   ├── settings/settings.ts · kb/kb-article.ts
│   └── ports/                 # repos + gmail/llm/oauth/secret-box/messaging + outbox de aviso
├── application/
│   ├── connection/{gmail-account,oauth,connection}.service.ts
│   ├── tickets/{ticket,reply,ingest,customer-ticket}.service.ts · tickets/portal-reply-notification.ts (PURO)
│   ├── ai/{ticket-ai.service,prompts,kb-context}.ts · kb/kb.service · settings/settings.service
│   └── views.ts               # NUNCA expõe *_enc
├── infrastructure/
│   ├── config/env.ts          # Zod fail-fast; grupos atômicos (Google, IA, aviso do portal) → null-config
│   ├── security/secret-box.ts # AES-256-GCM, AAD 'helpdesk.gmail_connection'
│   ├── persistence/drizzle/{schema,db,pg-errors,migrations/,*.repository.ts}
│   ├── gateways/google/{gmail-oauth-provider,gmail-client,mime,rfc2822}.ts   # mime/rfc2822 PUROS
│   ├── gateways/openrouter/openrouter-client.ts
│   ├── gateways/messaging/gateway-messaging-client.ts   # HMAC consumer `helpdesk` → /messaging/send
│   ├── observability/sentry.ts
│   └── workers/{gmail-sync-worker,ai-worker,portal-notification-worker}.ts
├── interfaces/http/{server,error-handler,auth,dtos}.ts
│   └── routes/{health,tickets,customer-tickets,kb,settings,connection,oauth}.routes.ts
├── composition-root.ts (DI + workers + retenção advisory lock 71130324050607093) · index.ts
scripts/triage-backfill.ts  # vai na imagem (só tests/ fica fora): `bun run triage:backfill [--apply]`
tests/  fakes/{in-memory,gmail,ai,messaging}.ts · helpers.ts (monta a app inteira sem banco) · unit/ ·
        integration/ (via app.handle; os `drizzle-*` só rodam com
        `HELPDESK_TEST_DATABASE_URL` apontando p/ um banco `helpdesk_test` migrado — local:
        `postgres://postgres:postgres@localhost:5433/helpdesk_test`, migre com `DATABASE_URL`
        apontando p/ ele e `bun run db:migrate`; sem a env eles PULAM em silêncio)
```

Enums, views públicas e o parser puro de citações vivem em
`@sistemazero/helpdesk-contracts`; backend, console e member-shell importam a mesma fonte.

## Comandos (de dentro de `packages/helpdesk`)

| Ação | Comando |
| --- | --- |
| Dev (watch) | `bun run dev` (porta 3013) |
| Testes | `bun test` |
| Typecheck | `bun run typecheck` |
| Migrations | `bun run db:generate` / `db:migrate` |
| Lint | `bun run check` / `check:fix` |
| Backfill da triagem (no container) | `bun run triage:backfill` (dry-run) / `--apply` |

Da raiz: `dev:helpdesk`, `test:helpdesk`, `db:helpdesk:generate/migrate`.

## HTTP (tudo via gateway; aqui `x-internal-token` + identidade injetada fail-closed)

Saúde: `GET /health` · `GET /readyz` (banco). Negócio (rate limits no gateway):

- **Portal do responsável:** `GET|POST /helpdesk/portal/tickets` (listagem própria e abertura) ·
  `GET /helpdesk/portal/tickets/:id` (somente mensagens `visibility='customer'`) ·
  `POST …/:id/messages`. O gateway exige JWT de conta ativa, e o serviço revalida token interno,
  status, identidade/e-mail e a ausência de `x-auth-account-id`; ids de terceiros retornam 404.
  `tickets.source='portal'` começa sem `gmail_thread_id` e é respondido NO portal (decisão 11);
  a thread do Gmail só existe em ticket legado respondido por e-mail, e esse segue por e-mail.
  O BFF manda `portal` (`adult`|`kids`) na criação — campo fora do DTO é DESCARTADO pelo
  Elysia (não 422), o que deixa app e helpdesk deployarem em qualquer ordem. A listagem usa cursor
  opaco por `lastMessageAt,id`; não reintroduza offset numa fila que muda enquanto o cliente navega.

- Tickets: `GET /helpdesk/tickets` (filtros status/category/q + `sla=attention|at_risk|breached`
  + `assignment=assigned|unassigned` e `queue=unassigned` para trabalho ativo sem responsável,
  + **`triage=human|automated`** (AUSENTE = human: a fila padrão esconde os triados),
  cursor opaco com snapshot + `hasMore`; fila ordena estourados/risco antes da recência) ·
  **`GET /helpdesk/tickets/stats`** (painel — agregado no banco, SÓ `triage='human'`, registrada
  ANTES de `/:id` p/ a rota estática vencer a paramétrica) · `GET /helpdesk/tickets/:id`
  (+ messages[]; ticket e mensagens trazem `triage`/`triageRule`) ·
  `PATCH /helpdesk/tickets/:id` (status/category/priority/assignToMe + **`triage: 'human' |
  'system'`** = "É atendimento"/"Não é atendimento", só esses dois de fora; + `version`→409) ·
  `POST …/:id/reply` `{body, version}` (portal → mensagem na conversa + aviso pelo messaging;
  e-mail → Gmail na mesma thread) ·
  `POST …/:id/deliveries/:messageId/reconcile` (consulta o Gmail, sem reenviar) ·
  `POST …/:id/deliveries/:messageId/mark-failed` `{confirmation:'delivery-not-confirmed'}`
  (decisão humana explícita após revisar o risco) · `POST …/:id/notes` `{body}` ·
  `POST …/:id/summarize` · `POST …/:id/draft/regenerate` (IA on-demand, síncrona).
- KB CRUD: `GET|POST /helpdesk/kb` · `GET|PATCH|DELETE /helpdesk/kb/:id` (PATCH exige `version`).
- Config: `GET|PATCH /helpdesk/settings` (assinatura das respostas humanas + `triageRules`
  `{ignoredSenders[], internalDomains[]}`, normalizadas/validadas → 400 `TRIAGE_RULES_INVALID`;
  PATCH admin+ e auditado no gateway).
- Conexão: `GET|DELETE /helpdesk/connection` (admin+ na escrita).
- OAuth: `POST /helpdesk/oauth/google/start` (admin+) · `GET /helpdesk/oauth/google/callback`
  (PÚBLICA — o serviço valida o state single-use; sempre 302 p/ `HELPDESK_APP_URL/configuracoes?…`).

**`stats` (contrato do painel):** `{counts:{new,open,waiting}, resolvedToday, resolved7d,
sla:{atRisk,breached,unassigned}, volume:[{date 'YYYY-MM-DD' (dia SP), created}]}`. Cada ticket
interno também devolve `sla` com estado,
meta, deadline e minutos restantes, ou `null` quando o relógio está pausado.
As janelas/série vivem em `domain/ticket/ticket-stats.ts` (PURO, testado) — Drizzle e in-memory
usam o MESMO recorte (dia SP = UTC-3 fixo, `- interval '3 hours'` no SQL).
`resolvedToday/7d` usa `resolved_at`, gravado somente na transição a `resolved`/`closed`; a
migração de backfill usa `updated_at` apenas como aproximação dos registros históricos.

**SLA:** é meta operacional, nunca promessa ao cliente. Em transferência, usa `human_sla_started_at`
ancorado no início da automação; novos inbounds não reiniciam essa espera. Fora desse ciclo, usa a
última mensagem inbound. Fica ativo apenas no modo humano em `new`/`open`, entra em risco no último quarto da meta e pausa em `waiting`/`resolved`/
`closed`. A política pura em `ticket-sla.ts` é a fonte de verdade; a expressão SQL só replica a
mesma regra para filtro, ordenação e agregados paginados.

## Workers (processo único, iniciados no composition-root — molde messaging)

1. **gmail-sync-worker** (~45s): claim da linha da conexão (`sync_next_at` + lease) → token fresco
   (refresh lazy) → lê as regras de triagem das settings (UMA vez por sync) → backfill
   (`messages.list(q=GMAIL_BACKFILL_QUERY)`)/incremental (`history.list`) → parse MIME (o parser
   guarda os cabeçalhos da allowlist da triagem) → `IngestService.ingest` (from==contato@ →
   outbound `sent_via='gmail'`; senão inbound; veredito da triagem decide se o ticket nasce na
   fila com `ai_status=pending` ou já `closed`/triado — decisão 12).
2. **ai-worker** (~15s): claim `pending` ou lease `processing` vencido (SKIP LOCKED) → `runPipeline`
   (classifica+resume, rascunha com KB relevante e limitada) → `markAiDone`, sempre condicionado
   à geração/tentativa reivindicada.
3. **portal-notification-worker** (~5s): claim do outbox persistente → gateway/messaging com a
   mesma chave idempotente; falha volta a `pending` com backoff e crash é recuperado pelo lease.

Retenção (fora do hot path, advisory xact-lock `71130324050607093` — só 1 réplica limpa por ciclo):
`oauth_states` vencidos e notificações `sent` antigas (30 dias por padrão). Jobs pendentes nunca
são apagados. ⚠️ `Date` em SQL cru só via `.toISOString()` (gotcha Bun+postgres.js).

## Gotchas (mantenha ao editar)

1. **postgres.js + Bun**: em `sql` cru, `Date` como param SÓ via `.toISOString()`; `count(*)` volta
   como STRING → coagir com `Number()`. Ler timestamp cru volta string → coagir p/ Date se precisar.
2. **`forwardUpstream` × 204/205/304**: `Response.json` estoura em corpo vazio — o error-handler
   trata esses status sem corpo (bug documentado; não regredir).
3. **uuid validado na borda** (DTOs TypeBox) — id lixo → 400, nunca 22P02→500.
4. **OpenRouter e cliente do messaging**: `AbortController` + `clearTimeout` (NUNCA
   `AbortSignal.timeout` — o sinal da fábrica não cancela e o timer pendura o `bun test`).
5. **`x-internal-token` é defesa em profundidade**, não a auth: o RBAC real é do gateway.
6. Testes via `app.handle` com fakes in-memory (`tests/helpers.ts` monta a app inteira sem banco);
   SQL cru novo (não coberto pelos fakes) validar com smoke descartável contra o Postgres local.

## Deploy (Railway) — pendências da usuária (fora do código)

1. **GCP**: projeto na org Workspace + OAuth client NOVO, consent screen **INTERNAL**, escopo
   `gmail.modify`; redirect URI `<OAUTH_PUBLIC_BASE_URL>/helpdesk/oauth/google/callback` (por ambiente).
2. **Railway**: criar serviços `helpdesk` (3013) e `helpdesk-app` (3014) em staging+prod, setar
   envs — inclui `HELPDESK_TOKEN_ENC_KEY` (`openssl rand -base64 32`) e
   `HELPDESK_INTERNAL_TOKEN` espelhado no gateway. Depois registrar os IDs como variáveis de
   repositório `RAILWAY_HELPDESK_SERVICE_ID` e `RAILWAY_HELPDESK_APP_SERVICE_ID`: o CI passa a
   incluí-los no staging e o deploy de produção aceita `services=helpdesk,helpdesk-app`.
3. **Gateway**: `HELPDESK_INTERNAL_TOKEN` está no `PROD_REQUIRED_SECRETS` do gateway — enquanto o
   serviço não existir, isso derruba o boot do gateway em staging a cada redeploy. Remover da lista
   (ou setar a env) até o helpdesk subir.
4. IA: o serviço de IA (`@sistemazero/ai`) no ar com o modelo do helpdesk (`AI_MODEL_HELPDESK`
   lá, ou a página IA do Admin) + `GATEWAY_URL` e `HELPDESK_HMAC_SECRET` aqui (o mesmo par do aviso
   do portal, item 5). Chaves de fornecedor ficam só no serviço de IA.
5. **Aviso do portal** (grupo atômico): `GATEWAY_URL`, `HELPDESK_HMAC_SECRET` (MESMO valor no
   gateway, que cadastra o consumer `helpdesk`), `COMMUNITY_URL`, `KIDS_COMMUNITY_URL`; e rodar
   `bun run templates:seed` no messaging de cada ambiente (template `helpdesk-reply` — chave
   ausente = 404 no aviso, a resposta continua indo).
6. ⚠️⚠️ **Staging NUNCA conecta a caixa real `contato@`**: o escopo `gmail.modify` mandaria
   resposta de teste a cliente de verdade e os dois ambientes brigariam pela mesma thread. Para
   testar com e-mail real, criar uma caixa de teste no Workspace e apontar
   `HELPDESK_MAILBOX_ADDRESS` de staging para ela. Sem caixa, a triagem se prova por fixture
   (unit + `drizzle-triage`); a produção é onde o backfill roda (`triage:backfill --dry-run` →
   ler → `--apply`, dentro do container, depois do deploy do `helpdesk` e ANTES do `helpdesk-app`
   — o `SettingsPatchBody` é fechado, então o app novo contra o backend velho tomaria 400 ao
   salvar as regras).

## Checklist antes de finalizar

- [ ] `bun run typecheck` limpo · `bun test` verde · `bun run check` limpo.
- [ ] Mudou schema? `db:generate` + commitou a migration (confira o journal `helpdesk_migrations`).
- [ ] Mudou contrato de rota? Atualizou este guia, o `lib/types.ts` do app e o gateway (se a rota mudou).

## Baseline Studio (08/2026)

- A migration `0002_zappy_studio_category` acrescenta `studio` à classificação. Dúvidas sobre
  Estúdio, blocos, projetos e Zappy usam essa dimensão, separada de `problema_tecnico`, para
  comparar o atendimento humano antes e durante o piloto.

## Conhecimento e automação (16/10/2026)

Consulte [operação, avaliação e retenção](../../docs/helpdesk/operacao-ia.md). Migrações 0013 em
 diante são geradas pelo Drizzle. Não há migração entre versões de clientes: implante backend,
 contratos, gateway, console e portais juntos. Identidade, gate parental e readonly permanecem.

- `triage=human` significa demanda de atendimento; `handling_mode` identifica equipe/assistente.
- Workers independentes de índice e automação rodam a cada segundo; watchdog não depende do LLM.
- Mensagens paginadas usam `position` monotônica sob lock do ticket, inclusive transições de entrega.
  Não substituir por timestamp: mensagens importadas e confirmação tardia podem ter data antiga.
- Guards de publicação: política → ticket → job → artigos ordenados. Nenhuma chamada externa na TX.
- Máximo 3 respostas, 1 esclarecimento, 2 tentativas e 60 s por geração; lease de 30 s.
- `customer_commands` mantém dedupe por 90 dias; jobs terminais/execuções por 30 dias (configurável
  até 90). Jobs ativos não são apagados; custos desconhecidos continuam reservados.
- `resolution_events` separa confirmação explícita de reabertura. Waiting/silêncio não é resolução.
- `settings/automation/*` é admin; execuções do ticket são staff; fontes públicas exigem ownership
  e revisão ainda publicada, válida e acessível ao público/produto do ticket.
