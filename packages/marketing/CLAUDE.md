# CLAUDE.md — @sistemazero/marketing

> **⚠️ Antes de QUALQUER mudança, consulte a doc ATUALIZADA via MCP do Context7**
> (`resolve-library-id` → `query-docs`) para toda lib/framework/API/CLI (Elysia, Drizzle, Zod,
> Bun, APIs da Meta/Google/TikTok etc.) — não confie só na memória; APIs mudam. Para **pesquisa,
> exploração e entender padrões**, use o **MCP do Octocode** em repositórios GitHub relevantes.

Guia operacional deste package. Leia antes de editar.

## O que é

**Gerenciamento de marketing digital** (só back-end/API; o front é o
**[@sistemazero/marketing-app](../marketing-app)**, que consome via api-gateway). Ferramenta
INTERNA da equipe (staff+): **pipeline de produção de conteúdo** (ideia → roteiro → gravação →
edição → capa/legenda → revisão → aprovado), **publicações cross-post** por rede/formato
(Instagram/Facebook/YouTube/TikTok) com agendamento, **mídia** (R2 presigned + Google Drive nas
próximas fases) e **métricas** (snapshots por publicação/conta). Runtime: **Bun**. Framework:
**Elysia**. Porta **3011**. Schema Postgres próprio **`marketing`**.

> Estado: **F0–F5 COMPLETAS e testadas (roadmap inteiro; 07–08/07/2026)** — além da fundação (CRUD +
> mídia R2 + mark-published), a F1 trouxe secret-box AES-256-GCM, OAuth Google REAL
> (network `youtube`, escopos Drive+YouTube), contas (`GET/DELETE /marketing/accounts`),
> Drive (picker + import → media-transfer-worker Drive→R2), publisher-worker ramo MANUAL
> (awaiting_manual + lembrete WhatsApp via messaging), token-refresh-worker e
> `GET /marketing/publications` (janela p/ Calendário/Painel); a F2 trouxe o
> **youtube-publisher AUTOMÁTICO** (resumable idempotente por provider_session +
> `status.publishAt` nativo com upload antecipado no lead), quota-guard (tabela
> `provider_quota_usage`, reset à meia-noite PT), ramo AUTO do worker, liberação do
> `publish_mode: 'auto'` p/ youtube (binding de conta) e o yt-metrics-worker (snapshots
> canal/vídeos + rotas `GET /marketing/metrics/summary` e `GET /marketing/publications/:id/metrics`).
> Migrations `0000..0003`. 133 testes.
> **F3 (backend) COMPLETA (07/07/2026):** OAuth Meta (1 consent no `facebook` → N contas:
> Página com PAGE token que NÃO expira + IG business com o MESMO page token; user token 60d no
> refresh, renovado pelo 2º passe do token-refresh-worker), **MetaPublisher** (ig_feed/
> ig_carousel/ig_reels via container→poll→media_publish NA HORA agendada; fb_post direto;
> fb_reels start→upload file_url→finish com fase CONSULTÁVEL; JPEG-only no feed; rate → deferred
> +1h; guard de fase = retry ambíguo vira falha honesta com CTA "Vincular post real"), claim
> automático com **lead POR REDE** (YouTube 6h, Meta 10min), **metrics-worker genérico com
> DECAIMENTO** (`metrics_next_collect_at`, <48h→1h · <14d→6h · <90d→24h · depois 7d; fonte por
> rede: YouTube + MetaMetricsSource — IG fields+insights vivos, FB só fields estáveis),
> `PUT /publications/:id/assets` (ordem do carrossel), summary EXPANDIDA + followers-series e
> `POST /publications/:id/link-external`. Migrations `0000..0004`. 191 testes.
> **F4 COMPLETA (08/07/2026):** **TikTok automático** (OAuth Login Kit v2 — token form-urlencoded
> com `client_key`, access 24h + refresh 365d que ROTACIONA [o AccountService re-sela o novo];
> Direct Post por **FILE_UPLOAD em chunks** [PULL_FROM_URL exigiria verificar o domínio da URL —
> presigned do R2 não serve]: SEM side-effect antes da hora [upload = publicar], creator_info →
> privacidade das OPTIONS [sem auditoria = SELF_ONLY com `privacyNote` na sessão] → init →
> chunks [<5MB inteiro; clampado 5..64MB; resto no último] → poll status/fetch; retry RETOMA de
> `uploaded_bytes`; TikTokMetricsSource [follower_count + video/query em lotes de 20]),
> **arquivador R2→Drive** (media-archiver-worker: conteúdo `published` há
> `MEDIA_ARCHIVE_AFTER_DAYS`=30d → upload resumable no Drive [pasta "Sistema Zero Marketing —
> Arquivo"] → persiste archived+driveFileId ANTES do delete no R2; falha volta a `ready` +7d,
> nunca `failed`; exige o escopo NOVO `drive.file` — conta antiga precisa RECONECTAR, o worker
> espera com warn; resolve de arquivado devolve o link do Drive) e **melhores horários**
> (`GET /metrics/best-times` — bucket dia×hora EM SP). SEM migration. 220 testes.
> **F5 COMPLETA (08/07/2026):** **IA da copy** (OpenRouter) — gera/melhora legenda (rede-aware,
> com hashtags) e roteiro no padrão **Light Copy** (as 12 proibições do VTSD); a chamada LLM vive
> no BACKEND (fail-soft: sem IA configurada os botões somem e a rota responde 503; o linter
> mecânico segue). Desde 05/12/2026 a chamada passa pelo **serviço de IA** (`@sistemazero/ai`, via
> gateway com o HMAC do marketing): Zod → JSON Schema + 1 reparo (`completeJson`). As
> rotas `/marketing/ai/*` NÃO escrevem no banco (compute-only: leem o conteúdo, devolvem
> sugestão; a pessoa revisa e salva). Rota `marketing-ai` no gateway (staff+, 20/min, 64KB).
> SEM migration. 238 testes. **Roadmap COMPLETO (F0–F5).**

## Decisões travadas (não afrouxar)

1. **Etapas em ENUM fixo + checklist por conteúdo.** As etapas de produção (idea..approved) são
   movidas manualmente (`domain/content/stage.ts`: qualquer direção/distância DENTRO da banda;
   mover p/ a mesma etapa = 409). `scheduled`/`published` são **DERIVADAS** das publicações
   (`PublicationService.syncContentStage` materializa) — movimento manual para elas = 409.
   Entrar em `approved` **exige checklist completo** (`CHECKLIST_INCOMPLETE` → 409).
   Os checklists são copiados de **templates EM CÓDIGO** (`domain/pipeline/checklist-templates.ts`,
   snapshot na criação) + itens manuais. NÃO criar builder de workflow em banco.
2. **Conteúdo-mestre → N publicações (cross-post).** Publicação só nasce de conteúdo
   `approved|scheduled|published` (`CONTENT_NOT_APPROVED` → 409). Cada publicação tem
   legenda/capa/horário/status próprios. `network` é DENORMALIZADA do `format`
   (`FORMAT_NETWORK` em `domain/publication/publication.ts`).
3. **`publish_mode manual` é first-class** (o produto funciona SEM nenhuma API social aprovada):
   agendar cria o compromisso; `mark-published` fecha o ciclo (guarda `external_url`).
   `ig_story` é SEMPRE manual (Stories não têm API de publicação em lugar nenhum).
   `publish_mode: 'auto'` hoje responde `AUTO_PUBLISH_UNAVAILABLE` (409) — libera por rede
   quando o publisher da rede existir E houver conta conectada.
4. **Idempotência do futuro publisher**: `publications.provider_session` (jsonb) é o CHECKPOINT
   (creation_id da Meta, uploadUri do YouTube, publish_id do TikTok) — persistir ANTES/DEPOIS de
   cada side-effect; retry NUNCA recria side-effect com id salvo. Claim por
   `publications_claim_idx (status, scheduled_at)` + lease em `next_attempt_at`
   (`publications_lease_idx` parcial) — espelha o send-worker do messaging.
5. **Mídia: presign no SERVIÇO** (≠ hub, que delega ao BFF — aqui o serviço é o dono do bucket
   p/ archiver/import/presigned GET da Meta). Key SERVER-SIDE `marketing/<contentId|inbox>/<uuid>.<ext>`;
   presigned PUT assina **content-type + content-length** (teto real, não consultivo); `confirm`
   confere via HEAD (tamanho divergente → apaga + 400). Bucket R2 **privado** próprio
   (`R2_MARKETING_BUCKET`); a URL que a Meta baixa é presigned GET de 24h — nada público permanente.
   ⚠️ CORS do bucket precisa das origens do marketing-app ANTES do 1º upload (gotcha clássico).
6. **Tokens sociais NUNCA em claro** (fase F1+): colunas `*_enc` (AES-256-GCM versionado
   `v1.<iv>.<tag>.<ct>`, chave `MARKETING_TOKEN_ENC_KEY`); views nunca expõem `_enc`; logger redige.
7. **Concorrência otimista**: `contents`/`publications`/`social_accounts` têm `version`; update
   confere e 0 linhas → `CONCURRENCY_CONFLICT` (409).
8. **Sem FK cross-schema**: `created_by`/`owner_user_id` são snapshots do auth (equipe), com
   `*_name` snapshot (padrão hub).

## Arquitetura (DDD + Hexagonal — espelha hub/messaging)

```
src/
├── domain/            # stage machine, checklist-templates, regras de publicação (PUROS),
│   └── ports/         #   repos + media-store (R2)
├── application/       # idea/content/publication/media services + promote-idea + mappers/views
├── infrastructure/
│   ├── config/env.ts  # Zod fail-fast (R2_* opcionais → presign 503 amigável)
│   ├── persistence/drizzle/  # schema (12 tabelas), db, pg-errors, migrations/, 6 repos
│   ├── gateways/r2/   # R2MediaStore (@aws-sdk, presign PUT/GET + HEAD)
│   └── observability/sentry.ts
├── interfaces/http/   # server, routes/{health,ideas,contents,publications,media}, dtos (TypeBox),
│                      #   auth (x-internal-token + X-Auth-User-* fail-closed staff+), error-handler
├── composition-root.ts (DI + retenção com advisory lock `61120324050607091`) · index.ts
tests/  fakes/in-memory.ts · unit/ (stage, publication-rules) · integration/ (auth, ideas,
        contents, publications, media) — 238 testes via app.handle
```

## Comandos (de dentro de `packages/marketing`)

| Ação | Comando |
| --- | --- |
| Dev (watch) | `bun run dev` (porta 3011) |
| Testes | `bun test` (**sandbox off** — gotcha do monorepo) |
| Typecheck | `bun run typecheck` |
| Migrations | `bun run db:generate` / `db:migrate` |
| Lint | `bun run check` / `check:fix` |

## HTTP (tudo via gateway; JWT staff+ verificado lá; aqui `x-internal-token` + X-Auth fail-closed)

Saúde: `GET /health` · `GET /readyz` (banco). Rotas de negócio (rate limits no gateway:
GET 300/min, escrita 120/min, corpo 512KB):

- Ideias: `GET|POST /marketing/ideas` · `PATCH /marketing/ideas/:id` (status só anda
  `inbox ↔ discarded`; `accepted` é EXCLUSIVO da promoção → 409) ·
  `POST /marketing/ideas/:id/promote` `{contentType, title?}` (cria conteúdo + arquiva a ideia;
  exige status `inbox` e o claim é CONDICIONAL no banco — dupla promoção/corrida → 409
  `IDEA_NOT_PROMOTABLE`)
- Conteúdos: `GET|POST /marketing/contents` (lista = kanban c/ badges checklist/comentários/redes) ·
  `GET /marketing/contents/stage-counts` → `{counts}` (painel; agregado no banco, não pagina) ·
  `GET|PATCH /marketing/contents/:id` (PATCH exige `version`) ·
  `POST …/:id/stage` `{to}` · `POST …/:id/cancel` (cancela JUNTO as publicações ainda
  canceláveis) · `POST …/:id/checklist` ·
  `PATCH|DELETE /marketing/checklist/:id` · `POST …/:id/comments`
- Publicações: `POST /marketing/contents/:id/publications` `{formats[], caption?}` (dedupe de
  formatos; formato com publicação ATIVA no conteúdo → 409; insert único) ·
  `GET|PATCH /marketing/publications/:id` (PATCH não anula `scheduledAt` de agendada → 409;
  cancele ou reagende) · `POST …/:id/schedule` `{scheduledAt}` (janela válida: nada no
  passado ±5min, teto de 2 anos → 400) ·
  `POST …/:id/cancel` · `POST …/:id/mark-published` `{externalUrl?, externalPostId?}`
- Carrossel (F3): `PUT /marketing/publications/:id/assets` `{assetIds[]}` (1..10, PUT semântico —
  a lista enviada É o estado final, na ordem do post; cada asset precisa estar `ready` e ser do
  MESMO conteúdo → 400; publicação não editável → 409). A view de UMA publicação
  (`GET /publications/:id` e retornos de escrita) traz `assetIds` na ordem; listagens trazem `[]`.
  ⚠️ gateway: `marketing-write` ganhou o método `PUT`.
- Publicações (F1/F2): `GET /marketing/publications` (janela `from/to` OPCIONAL sobre
  `scheduled_at` [ambas presentes: from<=to, máx 92d → 400] + `status` CSV validado + `network`/
  `format`/`contentId`, limit 1..200, itens = PublicationView + `contentTitle`/`contentType`) ·
  PATCH aceita `socialAccountId` (binding do modo auto) · `publish_mode: 'auto'` LIBERADO p/
  yt_* quando o publisher está montado E há conta conectada com escopos (senão 409); PÓS-upload
  (`provider_session.videoId` presente, view expõe `hasRemoteVideo`): PATCH de metadados → 409
  (Studio ou cancelar/recriar), reagendar → fase `resync_publish_at` (worker sincroniza o
  publishAt via videos.update), cancelar → aviso de limpeza manual no `lastError`
- Vínculo (F3): `POST /marketing/publications/:id/link-external` `{url}` — exige `published`;
  YouTube extrai o videoId por REGEX; IG casa o shortcode contra `GET /{ig}/media` paginado e
  FB contra `/{page}/posts` (exigem conta conectada → 409 sem); sem match → 404
  `EXTERNAL_POST_NOT_FOUND`; match → externalPostId/Url + `metrics_next_collect_at = now`.
- Métricas (F3): `GET /marketing/metrics/summary` → CONTRATO `{accounts[] (card por conta
  conectada: followers do último snapshot), networkTotals[] (28d por rede: posts/views/likes/
  comments), topPublications[] (top 10 por views, 90d, com network)}` ·
  `GET /marketing/metrics/followers-series?network=&days=30` → `{series: [{accountId, network,
  displayName, points: [{date 'YYYY-MM-DD' (dia SP), followers}]}]}` (1 ponto/dia = último
  snapshot do dia) · `GET /marketing/publications/:id/metrics` → `{snapshots}` (série, 30 últimos)
- Métricas (F4): `GET /marketing/metrics/best-times?network=&days=180` → `{cells: [{dow 0-6,
  hour 0-23, posts, views, likes}] (só células com posts, dia×hora EM SP), totalPosts}` —
  heatmap 7×24 do front (intensidade/normalização é lá)
- Mídia (F4): `GET /marketing/media/:id/resolve` de asset `archived` devolve
  `{url: drive.google.com/file/d/<driveFileId>/view}` (o objeto saiu do R2)
- Contas/OAuth (F1/F3/F4): `POST /marketing/oauth/:network/start` (`youtube`, `facebook` e
  `tiktok`; `instagram` → 404 orientando conectar pelo Facebook — 1 consent upserta a Página E o
  IG business vinculado; admin+ no gateway) →
  `{authorizeUrl}` · `GET /marketing/oauth/:network/callback` (pública; state single-use ATÔMICO;
  browser → SEMPRE 302 p/ `MARKETING_APP_URL/conexoes?connected=…|error=<code>`) ·
  `GET /marketing/accounts` → `{items (views SEM _enc, com canAutoPublish), autoCapableNetworks}` ·
  `DELETE /marketing/accounts/:id` (revoke best-effort + `revoked`, linha PRESERVADA — FK das métricas)
- Drive (F1): `GET /marketing/drive/files?q&pageToken` (picker; sem conta → 409
  ACCOUNT_NOT_CONNECTED; OAuth off → 503 OAUTH_NOT_CONFIGURED) · `POST /marketing/media/import`
  `{driveFileId|driveUrl, contentId?, kind?}` (id extraído por REGEX — a URL nunca é fetchada;
  asset nasce `importing`, o media-transfer-worker faz o stream Drive→R2)
- Métricas (F3 — CONTRATO fixo com o front): `GET /marketing/metrics/summary` →
  `{accounts[] (card por conta conectada: followers do último snapshot), networkTotals[]
  (28d por rede: posts/views/likes/comments), topPublications[] (top 10 por views, 90d, com
  network)}` · `GET /marketing/metrics/followers-series?network=&days=30` → `{series:
  [{accountId, network, displayName, points: [{date 'YYYY-MM-DD' (dia SP), followers}]}]}`
  (1 ponto/dia = último snapshot do dia) ·
  `GET /marketing/publications/:id/metrics` → `{snapshots}` (série, 30 últimos)
- IA da copy (F5, compute-only — não grava nada): `POST /marketing/ai/caption` `{contentId?,
  format, mode: generate|improve, caption?}` → `{caption, hashtags[], notes[]}` (generate exige
  contentId → 400 sem material; improve exige `caption`); `POST /marketing/ai/script`
  `{contentId?, mode, script?, instruction?}` → `{script, notes[]}`; `GET /marketing/ai/status` →
  `{configured}`. Sem chave → 503 `AI_NOT_CONFIGURED`; upstream falho → 502 `AI_UNAVAILABLE`. O
  prompt leva a voz sistemazero + as 12 proibições do Light Copy + o teto de legenda/hashtags do
  formato + os achados do linter mecânico (`domain/copy/light-copy.ts`).
- Vínculo (F3): `POST /marketing/publications/:id/link-external` `{url}` — exige `published`;
  YouTube extrai o videoId por REGEX; IG casa o shortcode contra `GET /{ig}/media` paginado e FB
  contra `/{page}/posts` (exigem conta conectada → 409 sem conta); sem match → 404
  `EXTERNAL_POST_NOT_FOUND`; match → externalPostId/Url + `metrics_next_collect_at = now`
- Mídia: `POST /marketing/media/presign` `{filename,contentType,sizeBytes,contentId?,kind?}` →
  `{assetId, uploadUrl, contentType}` (PUT direto browser→R2) · `POST /marketing/media/:id/confirm` ·
  `GET /marketing/media/:id/resolve` → `{url}` (presigned GET) · `GET /marketing/media` ·
  `PATCH /marketing/media/:id` (vincular a conteúdo/kind). `contentId` inexistente em
  presign/PATCH → 404 (validado antes da FK; id lixo nunca vira 500)

## Workers (processo único, iniciados no composition-root — molde messaging)

Claim `FOR UPDATE SKIP LOCKED` + lease; shutdown para os workers ANTES de fechar o pool.
1. **publisher-worker** (30s): ramo MANUAL — `scheduled`(manual) vencida → `awaiting_manual` +
   lembrete WhatsApp por fone (`/messaging/send` via gateway, consumer HMAC `marketing`,
   Idempotency-Key `marketing-reminder-<pubId>-<fone>`); teto de tentativas desiste do AVISO mas
   mantém awaiting_manual (Painel é o fallback). Ramo AUTO (F2/F3) — claim de `auto` agendadas
   dentro do LEAD **POR REDE** (YouTube `YT_UPLOAD_LEAD_HOURS` 6h — upload antecipado com
   publishAt nativo; Meta `META_PUBLISH_LEAD_MS` 10min — o container processa na espera e o
   publish sai NA hora) → `publishing` + publisher da rede; outcomes: published / pending (repoll
   SEM gastar tentativa) / deferred (quota YT → virada do dia PT; rate Meta → +1h) / retryable
   (backoff) / permanent (failed). **Idempotência**: checkpoint no `provider_session` ANTES/
   DEPOIS de cada side-effect; com uploadUri/containerId salvo o retry consulta e retoma — um
   side-effect com id salvo NUNCA é recriado; passos NÃO-consultáveis (media_publish do IG,
   create do FB) têm guard de FASE — retry ambíguo vira falha honesta com CTA "Vincular post
   real", nunca post duplicado. Carrossel: filhos na ordem de `publication_assets`, retomada por
   ÍNDICE; fb_reels: fase de publicação consultável via `status.publishing_phase`.
2. **media-transfer-worker** (15s): assets `importing` — token fresco → metadado revalidado →
   stream Drive→R2 (`MediaStore.put`, client S3 com timeout próprio de 30min) → head confere →
   `ready`; 403/404/conta desconectada = failed permanente; transitório = backoff.
2b. **media-archiver-worker** (1h, F4): assets `ready` com r2_key de conteúdo `published` há
   `MEDIA_ARCHIVE_AFTER_DAYS` (30d) — claim SKIP LOCKED reusando transfer_next_at/attempts +
   reaper de `archiving`. Fluxo: pasta find-or-create no Drive → `MediaStore.getStream` →
   upload resumable (`DriveClient.uploadStream`: init + UM PUT com Content-Length) → persiste
   `archived`+driveFileId (CHECKPOINT) → delete no R2 → r2DeletedAt. Falha permanente/teto →
   volta a `ready` + transferError + retry 7d (NUNCA failed); delete falho = warn (órfão
   documentado). Exige o escopo `drive.file` na conta Google — sem ele espera com warn
   (`media_archiver.scope_missing` = reconectar em Conexões).
3. **token-refresh-worker** (10min): renova PROATIVAMENTE tokens vencendo em
   `TOKEN_REFRESH_MARGIN_MS`; `invalid_grant` → `needs_reauth` + log error (Sentry). 2º passe
   (Meta): user token 60d vencendo em `META_TOKEN_RENEW_MARGIN_DAYS` → `renewDerivedTokens`
   (fb_exchange_token) re-sela TODAS as contas irmãs; falha permanente → `needs_reauth`.
4. **metrics-worker** (genérico, advisory lock `61120324050607092`): por REDE com fonte
   registrada (YouTube + Meta ×2) — snapshot de seguidores de TODAS as contas conectadas +
   coleta das publicações ELEGÍVEIS pelo DECAIMENTO (`metrics_next_collect_at <= now`; função
   pura `nextCollectDelayMs`: <48h→1h · <14d→6h · <90d→24h · <maxAge→7d · além→sai do radar),
   agrupadas pela conta DONA do post (na Meta cada Página tem o próprio token). IG: fields +
   insights VIVOS (views/reach/saved/shares — impressions/plays morreram); FB: SÓ fields
   estáveis (reactions/comments summary + shares — Page Insights por post deprecado 11/2025).
   Séries append-only; quota do YouTube fica DENTRO da YoutubeMetricsSource.

Quota do YouTube: `provider_quota_usage (provider, day PT)` + `YtQuotaGuard` — tetos
`YT_QUOTA_BUDGET_UNITS` (9000) e `YT_UPLOAD_DAILY_CAP` (20); `YT_VIDEOS_INSERT_UNITS` default 1600
(fail-safe modelo antigo; projetos no modelo novo → setar 1). Estouro = deferred p/ meia-noite PT.

Gateway (`gateway.config.ts`): `marketing-read`/`marketing-write` (staff+ wildcards) +
`marketing-accounts-write`/`marketing-oauth-start` (admin+ com `audit`, vencem o wildcard) +
`marketing-oauth-callback` (pública — o serviço validará o state single-use). Envs no gateway:
`MARKETING_URL` + `MARKETING_INTERNAL_TOKEN` (= `INTERNAL_API_TOKEN` daqui). ⚠️ Ao ir a PROD,
adicionar `MARKETING_INTERNAL_TOKEN` na lista `PROD_REQUIRED_SECRETS` do env.ts do gateway.

## Banco (schema `marketing`, journal `marketing_migrations`)

12 tabelas: `ideas`, `contents` (+`content_stage_events`), `checklist_items`, `comments`,
`media_assets` (r2_key/drive_file_id + status pending_upload|importing|ready|archiving|archived|failed),
`social_accounts` (tokens `_enc`), `publications` (+`publication_assets` p/ carrossel),
`metric_publication_snapshots`/`metric_account_snapshots` (append-only), `oauth_states`
(single-use, TTL 10min). Retenção periódica: oauth_states vencidos, snapshots >
`METRICS_RETENTION_DAYS` (730d), stage_events > 365d.

## Config (env.ts)

Obrigatórias: `DATABASE_URL`, `INTERNAL_API_TOKEN` (≥16). Opcionais: `DATABASE_SSL`
(default false — Railway private networking dispensa TLS), `R2_ACCOUNT_ID` /
`R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` / `R2_MARKETING_BUCKET` (ausentes → presign 503
`MEDIA_NOT_CONFIGURED`, nunca quebra o boot), `MARKETING_MAX_UPLOAD_BYTES` (2GB),
`R2_PRESIGN_PUT_TTL_SECONDS` (1h) / `R2_PRESIGN_GET_TTL_SECONDS` (24h), `REQUIRE_STAFF`
(default true; `false` só em dev sem gateway), `SENTRY_DSN`, retenções.

**OAuth Google (grupo ATÔMICO — qualquer um ausente → OAuth/Drive/publisher 503, boot ok):**
`GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` (client Web; redirect URI
`<OAUTH_PUBLIC_BASE_URL>/marketing/oauth/youtube/callback`; APIs Drive + YouTube Data v3
habilitadas; ⚠️ PUBLICAR o app OAuth — em "Testing" o refresh expira em 7 dias),
`MARKETING_TOKEN_ENC_KEY` (32B base64 — `openssl rand -base64 32`), `OAUTH_PUBLIC_BASE_URL`,
`MARKETING_APP_URL`. O publisher automático do YouTube exige o grupo Google + R2.
**OAuth Meta (grupo próprio, fail-soft):** `META_APP_ID`/`META_APP_SECRET` (app Facebook Login
em LIVE MODE, redirect `<OAUTH_PUBLIC_BASE_URL>/marketing/oauth/facebook/callback`; Página
vinculada ao IG profissional), `META_GRAPH_VERSION` (v25.0), `META_TOKEN_RENEW_MARGIN_DAYS`
(10), `META_PUBLISH_LEAD_MS` (10min). Publisher/métricas Meta montam com META_* (+ R2 p/
publicar). **OAuth TikTok (grupo próprio, fail-soft):** `TIKTOK_CLIENT_KEY`/`TIKTOK_CLIENT_SECRET`
(app no TikTok for Developers com Login Kit + Content Posting API; redirect
`<OAUTH_PUBLIC_BASE_URL>/marketing/oauth/tiktok/callback`; SEM auditoria os posts saem
SELF_ONLY), `TT_UPLOAD_CHUNK_BYTES` (16MiB, clampado 5..64MB). **Arquivador (F4):**
`MEDIA_ARCHIVER_INTERVAL_MS` (1h), `MEDIA_ARCHIVE_AFTER_DAYS` (30) — roda com Google+R2; o
escopo `drive.file` entrou no GOOGLE_SCOPES (conta conectada antes da F4 → reconectar).
**Metrics-worker:** `METRICS_WORKER_INTERVAL_MS`/`METRICS_MAX_AGE_DAYS` (fallback
nos `YT_METRICS_*`), `METRICS_BATCH_SIZE` (50). **IA da copy (F5, grupo fail-soft):**
pelo serviço de IA (`@sistemazero/ai`) com `GATEWAY_URL` + `MARKETING_HMAC_SECRET`; fornecedor,
modelo (`AI_MODEL_MARKETING` lá) e chaves ficam no serviço de IA e na página IA do Admin.
`AI_COPY_MAX_TOKENS` (1200)/`AI_COPY_TIMEOUT_MS` (60s)/`AI_COPY_MAX_INPUT_CHARS` (8000). Sem o
HMAC, a IA fica desligada (linter passivo segue).
⚠️ Toda copy gerada segue a VOZ da marca: humana/fluida, SEM travessão, SEM jargão de IA, no
padrão Light Copy (as 12 proibições vivem em `domain/copy/light-copy-rules.ts`, fonte única do
prompt e do linter).
**Lembrete WhatsApp:** `MARKETING_HMAC_SECRET` (≥16; MESMO valor no gateway — ausente = lembrete
desligado), `MARKETING_REMINDER_PHONES` (CSV E.164 DDI 55; vazio = no-op logado), `GATEWAY_URL`.
**Knobs** (defaults sensatos, ver .env.example): `PUBLISHER_*`, `REMINDER_*`, `MEDIA_TRANSFER_*`,
`TOKEN_REFRESH_*`, `YT_UPLOAD_LEAD_HOURS` (6), `YT_UPLOAD_CHUNK_BYTES` (8MiB, múltiplo de 256KB),
`YT_QUOTA_BUDGET_UNITS` (9000), `YT_VIDEOS_INSERT_UNITS` (1600), `YT_UPLOAD_DAILY_CAP` (20),
`YT_METRICS_INTERVAL_MS` (6h), `YT_METRICS_MAX_AGE_DAYS` (90).

## Deploy (Railway) — PROVISIONADO 07/07/2026

Dockerfile (contexto raiz) + railway.json (preDeploy `db:migrate`, healthcheck `/readyz`,
watchPatterns marketing+core). Serviço `marketing` criado em **staging E produção**
(id `7b8a87e6…`, instâncias com `railwayConfigFile` apontado, repo conectado, triggers
nativos DESARMADOS — deploy só via CI/serviceInstanceDeployV2, padrão da frota). Envs setadas
nos 2 ambientes: `DATABASE_URL` (ref `${{Postgres.DATABASE_URL}}`), `INTERNAL_API_TOKEN`
(gerado, distinto por ambiente; espelhado no `MARKETING_INTERNAL_TOKEN` do gateway),
`R2_ACCESS_KEY_ID`/`R2_SECRET_ACCESS_KEY` (refs `${{admin.R2_*}}` — mesmo token S3 da conta),
`R2_MARKETING_BUCKET` = `testes-marketing` (staging) / `sistemazero-marketing` (prod). Buckets
R2 criados com CORS das origens do app. CI: SVC_IDs preenchidos + cases descomentados.

## Gotchas (mantenha ao editar)

1. **postgres.js + Bun**: em `sql` cru, `Date` como param SÓ via `.toISOString()` (escrita) e
   coagir string→Date na leitura (bug documentado do monorepo; a retenção daqui já faz).
2. **23505 via `error.cause`** (Drizzle ≥0.44): usar `pg-errors.ts` (`isUniqueViolation`/`escapeLike`).
3. **uuid validado na borda** (DTOs TypeBox) — id lixo → 400, nunca 22P02→500.
4. **`x-internal-token` é defesa em profundidade**, não a auth: o RBAC real é do gateway.
5. Testes via `app.handle` com fakes in-memory (`tests/helpers.ts` monta a app inteira sem banco).

## Checklist antes de finalizar

### Importação editorial em validação (outubro de 2026)

`POST /marketing/workspace/projects/:projectId/assets/confirmed` recebe até 100 IDs distintos e devolve somente manifestos do projeto com asset e transferência confirmados. Acesso é revalidado em snapshot `repeatable read` somente leitura; ausências não autorizam exclusão local. O desktop compara hash/tamanho antes de liberar cópias, preserva vínculos de trabalhos pendentes e respeita `Retry-After`. Esta consulta substitui a verificação individual por arquivo na limpeza de cache; não altera cotas do gateway.

`GET /marketing/workspace/projects/:projectId/snapshot-page` inicia a sincronização pelo estado editorial em uma sequência fixa. As páginas seguintes exigem `at` e `after` (UUID): no máximo 100 itens e resposta inferior a 2 MiB, ordenadas por identidade, reconstruídas das revisões/eventos imutáveis. Cada página revalida acesso em transação `repeatable read` somente leitura; nenhuma transação sobrevive ao HTTP. A migração gerada `0026` acrescenta índice parcial dos eventos editoriais. `/protocol` anuncia `snapshotPages: 1`; o desktop antigo continua usando o delta. Os clientes só substituem o cache ao completar o retrato e depois leem `/changes?cursor=at`. SQLite v8 persiste páginas incompletas e preserva recibos posteriores/rascunhos; a web retém o progresso durante falhas transitórias na sessão aberta.

`GET .../items/:entityId/history-page?before=revisionId` consulta versões anteriores sem truncar o percurso em 200 revisões. A âncora deve pertencer ao mesmo projeto/item. A ordem `(created_at DESC, id DESC)` e a comparação da âncora ficam no PostgreSQL, sem perder microssegundos por conversão JavaScript. Máximo de 50 revisões e 2 MiB por página; `nextBefore` conserva a continuação. Migração gerada `0027` acrescenta o índice composto. A rota `/history` antiga permanece compatível; a bancada usa a paginação e restaura conteúdo como nova revisão com base esperada, sem apagar o histórico.

As rotas de `/marketing/workspace/projects/:projectId/imports` registram inventários e carregam fontes imutáveis. `GET /marketing/workspace/projects/:projectId/import-sources/:sourceId/structure` apresenta a extração editorial; `POST /marketing/workspace/projects/:projectId/import-structures` aplica uma ficha com operação idempotente e revisão de mapeamento esperada. A fonte é reconstruída das revisões preservadas e conferida por SHA. Edição humana impede substituição automática por uma origem alterada. Mensagens de direct são conteúdo editorial, sem integração de envio.

`GET|POST .../import-sources/:sourceId/office-text` consulta/prepara texto DOCX/XLSX em referências separadas. O POST aceita somente bytes limitados (192 KiB) idênticos ao original confirmado. Extrator `office-text-v1` não executa Office/fórmulas nem consulta relacionamentos externos. Tabela `editorial_import_office_texts` (migração gerada `0025`) fixa hash do texto, versão, notas, destinos/revisões e autor. Replay e extração concorrente conservam edições humanas; a origem permanece imutável. GET usa snapshot autorizado sem lock de escrita; POST usa o lock editorial do projeto. Não guardar texto derivado em `editorial_import_source_texts`, que representa os bytes textuais exatos da origem.

`GET /marketing/workspace/projects/:projectId/import-sources/:sourceId/calendar` resolve referências exatas para peças; `POST /marketing/workspace/projects/:projectId/import-calendars` aplica semana/posição com revisão esperada e recibo. Não infere datas nem agenda. Mapeamentos de calendário e copy têm famílias de parser separadas. A conversão de copy pode adotar a amostra v1 somente por recibos originais, caminho/âncora do calendário e revisões intactas; não por título parecido. Ver `.audits/marketing-l8-review-2026-10-15.md` para os critérios ainda abertos.

Migrações `0017` e `0018` criam a identidade composta da fonte e o histórico de conversões, nessa ordem. Validar somente no banco de revisão antes da liberação. Estado e evidências: [auditoria L8](../../.audits/marketing-l8-review-2026-10-15.md).

`GET/PUT /marketing/workspace/projects/:projectId/import-products` controla o produto de cada origem, com autoria administrativa e revisão esperada. Todas as cargas verificam esse vínculo. `POST/GET /marketing/workspace/projects/:projectId/imports/:runId/production-reports` preserva/consulta conferências recalculadas a partir das fontes imutáveis e originais confirmados. Textos extraídos de anexos mantêm a mesma identidade da fonte e seus destinos anteriores.

`GET /marketing/workspace/projects/:projectId/imports/:runId/coverage?state=all&cursor=0` apresenta cobertura agregada e origens paginadas no mesmo snapshot de leitura, com acesso ao projeto e vínculo de produto. Recibo significa preservação, não ativação/aprovação. Relatórios v2 reconhecem fixados/destaques e preservam lacunas de montagem/alt; v1 continua válido para posts. Sem ficha textual de montagem, contagem e nome dos PNGs não liberam vínculo automático.

`GET/POST /marketing/workspace/projects/:projectId/production-reports/:reportId/link` confere/aplica o vínculo das artes à copy estruturada. O plano depende das revisões atuais; a transação revalida copy, ordem, acesso, inventário e arquivos finais com hash, dimensões e origem exatos. A aplicação modifica somente assets e alt dos componentes visuais; o vínculo fica imutável e retomadas não reaplicam sobre edições humanas. A preparação dos finais ocorre no desktop. Migrações aditivas geradas `0020` (produto), `0021` (textos preservados/relatórios) e `0022` (vínculos de produção); nenhuma muda mídia ou ativa projetos existentes.

`GET .../imports/:runId/compare?previousId=UUID&state=all&cursor=0` compara snapshots completos da mesma origem/projeto; remoção local não exclui destinos. Leitura de cobertura/comparação/liberação usa `snapshotProjectAccess` sem bloquear escritores, em `repeatable read`. Escritas mantêm `projectAccess` com lock. Inventário retirado antes de selar não é completo por inferência. Compartilhamento de produção deduplica a identidade natural sob o lock do projeto, revalidando o conteúdo antes de emitir recibo para outro autor.

`PUT .../imports/:runId/decisions` registra adiamento, omissão ou reabertura por origem, com motivo e revisão esperada. Bloqueios de segurança não podem ser substituídos; fontes preservadas não podem ser omitidas. Carregamento respeita decisões concorrentes; recibos anteriores continuam idempotentes. `GET/POST .../imports/:runId/release` confere/libera a continuidade administrativa: exige disposição integral, nova leitura de mesmo digest e conferências de produção compartilhadas; um hash de plano defende mudanças concorrentes. Pendências permanecem explícitas, sem aprovar ou publicar conteúdo. Migrações geradas `0023` (decisões) e `0024` (liberações); reversão por desativação da carga, sem apagar referências ou recibos.

### Análise e acompanhamento editorial (L10, revisão local)

`GET .../projects/:projectId/analytics?days=1..365` usa edição aprovada e snapshots com disponibilidade explícita; reporta limite de 500 publicações e 200 observações públicas/importadas. `evidence.observation` é conteúdo versionado, validado, nunca uma coleta autenticada por inferência. `learning-pieces` preserva a revisão exata da análise e sua base; novas evidências anexadas são congeladas inclusive em batch.

`GET .../monitors/overview`, `GET .../monitors/:watchlistId`, `POST .../configure` e `POST .../observations`: consulta e configura feeds/pesquisa local/manual. Agenda durável, orçamento por fuso, lease e retry limitado. Só feed HTTPS público roda no servidor. DNS fixado, sem redirects/cookies/credenciais pessoais, limites de bytes/tempo/XML. Configuração exige revisão da fonte e versão do monitor. Fonte alterada, membro revogado ou resultado tardio não pode aplicar coleta. A → B → A é nova alteração; repetição idêntica consecutiva não é. Evidência manual repetida não renova coleta. Não alterar direção/publicar/enviar mensagens no worker.

`GET .../production?days=1..365`, `POST .../production-records` e `POST .../production-records/void` cobrem produção, tempo declarado e avaliação de utilidade. Autor de tempo é a sessão, não o payload. Correção mantém registro original e exige identidade anterior; bloqueio por autor impede intervalos sobrepostos inclusive entre projetos. Consumo soma resultados confirmados, não checkpoints. Falta de telemetria é cobertura ausente.

Migrações geradas `0028..0031`, tabelas novas desta entrega ainda sem deploy; aplicar o conjunto antes do worker. Reversão preserva registros e pausa coleta. Consulte `.audits/marketing-l10-review-2026-10-16.md` para provas e limites.

- [ ] `bun run typecheck` limpo · `bun test` verde (sandbox off) · `bun run check` limpo.
- [ ] Mudou schema? `db:generate` + commitou a migration (confira o journal).
- [ ] Mudou contrato de rota? Atualizou este CLAUDE.md (e o gateway.config, se a rota mudou).
