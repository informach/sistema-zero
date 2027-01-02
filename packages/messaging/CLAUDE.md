# CLAUDE.md — @sistemazero/messaging

## Aviso de pausa e cancelamento da renovação da família (16/12/2026, Mesa da família, lote 6)

`scripts/family-subscription-notice-templates.ts` → `family-subscription-paused` (`nome`, `quem`,
`data`, `dias`, `link`) e `family-subscription-canceled` (`nome`, `quem`, `data`, `link`), só
e-mail, consumer `payments`, compostos no `seed-templates.ts`. Vão a cada adulto atual da família
depois que a pausa ou o cancelamento foi aceito; `quem` chega "Você" ou o primeiro nome de quem
pediu, `data` é o fim do período pago. Idempotência `<modelo>:<assinatura>:<conta>`. Rodar o seed
antes de ligar os avisos no Payments. Teste: `tests/unit/family-subscription-notice-templates.test.ts`.

## Aviso do fim do plano de 12 meses (proposta Família, 04/12/2026)

`scripts/family-annual-renewal-templates.ts` → `family-annual-renewal-notice` (só e-mail, consumer
`funnel`, variáveis `nome`, `dias`, `data`, `link`), composto no `seed-templates.ts`. A copy diz a
data do fim, que a renovação não é automática e exige novo aceite de 12 meses, que nenhuma cobrança
acontece sem essa confirmação e a continuidade 30/90 dos trabalhos iniciados. Rodar o seed antes de
ligar a assinatura familiar. Teste: `tests/unit/family-annual-renewal-templates.test.ts`.

## Lembrete da pausa mensal (proposta Família, 04/12/2026)

`scripts/family-pause-templates.ts` → `family-pause-reminder` (só e-mail, consumer `payments`,
variáveis `nome`, `dias`, `link`), composto no `seed-templates.ts`. A copy diz que a assinatura não
foi renovada, que nenhuma cobrança acontece sem nova contratação e que o histórico fica preservado;
nunca promete reativação. Rodar o seed antes de ligar a assinatura familiar. Teste:
`tests/unit/family-pause-templates.test.ts`. O seed restrito da regularização
(`scripts/recovery-template-seed.ts`) passou a esperar os DOZE modelos (Kids, adulto e família).

## Avisos da regularização da assinatura familiar (proposta Família, 04/12/2026)

`scripts/subscription-recovery-templates.ts` ganhou `recovery-family-{initial,reminder,recovered,
canceled}` (mesmas variáveis dos outros: `nome`, `produto`, `valor`, `dias`, `prazo`, `link`). A
copy diz que o acesso da família continua na carência e que nenhuma tentativa de pagamento acontece
sem confirmação; não diz "não amplia o período de acesso já pago" (a família tem a carência). O
Payments escolhe a chave pela política do caso. Rodar o seed dos modelos no ambiente antes de ligar
a assinatura familiar. Teste: `tests/unit/subscription-recovery-templates.test.ts`.

O seed restrito `scripts/recovery-template-seed.ts` exige exatamente os doze modelos
Kids/adult/family × initial/reminder/recovered/canceled. O catálogo inteiro é validado antes
de escrever: faltas, duplicatas, canal diferente de email e chaves recovery desconhecidas são
recusados. Campos de modelos alheios e desativações intencionais são preservados. A prova
PostgreSQL em `tests/db/recovery-template-seed.test.ts` cobre também preview/replay/aposentadoria
explícita do legado; não substituir a lista fechada por uma contagem derivada do catálogo recebido.

## Conta e Planos (29/11/2026, Famílias e Escolas, lote 15)

Dois e-mails (só e-mail), pelo `templates:seed` do deploy; copy da seção 9.5 de
`docs/familias-e-escolas/contratos/lote-15-planos.md`:
- `plan-change-ready` (consumer `funnel`, ciclo `plan-change-cycle`): a troca guardada está
  pronta. Variáveis `nome`, `plano` (o nome do plano novo), `data` (o fim do período pago, já
  formatado; vai no pré-cabeçalho, "Seu plano foi pago até {{data}}") e `link` (a tela Planos do
  Kids). Idempotência `plan-change-ready:<troca>:1|2` (o primeiro e o lembrete 2 dias depois).
- `code-plan-ended` (consumer `members`, `SendAccessEndedMessagesService`): o plano pelo código
  terminou. Variáveis `nome` e `link` (a tela Planos do Kids).
Nenhum valor em reais na copy (os preços vêm do catálogo). Seed DEPOIS do deploy do members e do
funil. Teste: `tests/plans-copy.test.ts` (contrato, canal, textos, Light Copy na fonte).

## Convite para a equipe de uma instituição (28/11/2026, Famílias e Escolas, lote 11)

⚠️ **Parado desde 03/12/2026 (proposta Família):** a página `/convite/instituicao` e as telas de
instituição do Admin saíram, então nada no produto envia este e-mail hoje. O modelo fica porque o
serviço `institutions` fica parado como base do futuro Sistema Zero Escola; quando o Escola existir,
o link muda para a área dele.
`institutions-staff-invite` (só e-mail), enviado pelo serviço `institutions` (consumer HMAC
`institutions`, que na borda só alcança o `messaging-send` e as rotas de vínculo do auth) ao
convidar e ao reenviar. Variáveis (contrato em `docs/familias-e-escolas/contratos/lote-11-api.md`):
`instituicao` (nome), `papel` (rótulo do core: Gestão, Coordenação, Professor, Profissional) e
`link` (`<COMMUNITY_URL>/convite/instituicao?token=`). O texto diz quem convidou, o que a pessoa
vai fazer, que entra com a conta que já tem ou cria uma com o mesmo e-mail e o prazo de 14 dias;
sem artigo antes do nome da instituição ("Colégio" e "Escola" pedem artigos diferentes).
Idempotência `institutions-staff-invite:<convite>:<16 hex do hash do token>` (uma por token: o
reenvio sai de novo). Entra pelo `templates:seed` do deploy; enquanto o seed não roda, o serviço
recebe 404 `TEMPLATE_NOT_FOUND` e responde `emailSent: false` (o convite fica criado e dá para
reenviar). Testes: `tests/institutions-copy.test.ts` (aqui) e
`packages/institutions/tests/unit/message-templates-contract.test.ts` (lá).

## Delegação da equipe pelo auth (15/10/2026)

`POST /messaging/staff/send` e `/status` recebem ator validado exclusivamente do consumer HMAC auth, com token interno obrigatório inclusive em desenvolvimento. AUTH_CONSUMER_ID deve coincidir com auth (gateway reserva auth). Mensagens usam consumerId staff:UUID para isolar recibos por usuário. A mesma intenção com payload diferente retorna IDEMPOTENCY_CONFLICT/409; a comparação vale também para consumidores S2S existentes e para a corrida da unique. Nenhuma alteração no transporte SendGrid/Evolution ou nas políticas do worker. O TUI jamais recebe segredo interno. Testes em staff-routes.test.ts e send-message.test.ts.

> **⚠️ Antes de QUALQUER mudança, consulte a doc ATUALIZADA via MCP do Context7**
> (`resolve-library-id` → `query-docs`) para toda lib/framework/API/CLI (Elysia, Drizzle, Zod, Bun,
> **SendGrid**, **Evolution API**, etc.) — não confie só na memória; APIs mudam. Para **pesquisa,
> exploração e entender padrões**, use o **MCP do Octocode** em repositórios GitHub relevantes.
>
> **📨 Provedores:** e-mail = **SendGrid** (`POST /v3/mail/send`, Event Webhook ECDSA); WhatsApp =
> **Evolution API** (self-hosted, protocolo WhatsApp Web — NÃO oficial → **risco de ban**). SEMPRE
> revise a doc atual de ambos antes de mexer no envio/webhooks.

Guia operacional deste package. Leia antes de editar.

## O que é

**Serviço de mensageria transacional**: envia **e-mail (SendGrid)** e **WhatsApp (Evolution)** a
partir de **templates** guardados no nosso banco. Quem solicita passa o **canal**, a **chave do
template** e os **dados do destinatário** (nome + e-mail OU telefone) + variáveis. Runtime: **Bun**.
Porta **3006**. Schema Postgres próprio **`messaging`**.

> Estado: **fatia standalone completa e testada** (86 testes) + **1º full review implementado**
> (06/2026): reaper de SENDING, token bucket de e-mail, dedupe de webhook pós-aplicação,
> fail-closed em prod, soft bounce não suprime, normalização de endereço, default atômico,
> /readyz + bind `::`. Enfileira → worker envia com ritmo → webhooks de status atualizam a entrega.

## Decisões de design (leia antes de mexer)

1. **Anti-ban é a restrição dominante do WhatsApp.** A Evolution não tem fila/rate-limit/retry — o
   **worker** (`infrastructure/workers/send-worker.ts`) controla tudo: envio **serializado por
   número** (lane), **delay aleatório** entre mensagens, **descanso após N**, **teto diário** por
   número, **aquecimento** de número novo e **rotação entre vários números** (pool de instâncias). A
   matemática está PURA e testável em `domain/services/pacing.ts` (relógio e RNG injetados).
2. **Remetente de e-mail configurável** (pool `email_senders`, não fixo) — o envio escolhe `senderId`
   ou usa o `is_default`. **Números de WhatsApp** também são um pool (`whatsapp_instances`) que o
   worker reveza.
3. **Templates no nosso banco** (`message_templates`), renderizados localmente com `{{variável}}`
   (`domain/services/render-template.ts`). **Valores escapados em HTML** no corpo de e-mail
   (anti-injeção); WhatsApp é texto puro. Sem engine que execute código. O CONTEÚDO padrão é
   versionado em `scripts/seed-templates.ts` (seed = upsert): e-mails com layout da marca
   (600px, card branco, CTA gradiente cyan→lime `#42e5e0→#bfea00`, paleta hex ≈ tokens oklch do
   community) e logo PNG hospedada (`EMAIL_LOGO_URL`). Variáveis são CONTRATO com os
   consumidores — `welcome`/`password-reset`/`new-access`: `nome`+`link` (funil/auth); `otp`:
   `nome`+`codigo` (auth); `nfse-emitida`: `nome`+`produto`+`valor`+`chave` (fiscal — DANFSe anexado
   por URL); `weekly-report` (Fase 5, 07/2026): `nome`+`criancas`+`semana`+`resumo`+`link` — o
   resumo semanal dos pais enviado pelo MEMBERS (consumer HMAC `members` via gateway,
   `idempotencyKey = weekly-report:<accountId>:<weekKey>` — o dedupe absorve o retry do
   mark-after-send de lá; `resumo` é multilinha, renderizado num bloco `white-space:pre-wrap`);
   `marketing-reminder` (whatsapp, F1 do app de marketing 07/2026): `titulo`+`formato`+`horario`
   (já formatado SP)+`link` — lembrete de publicação MANUAL enviado pelo MARKETING (consumer HMAC
   `marketing` via gateway, `idempotencyKey = marketing-reminder-<publicationId>-<fone>` — retry
   do publisher-worker nunca duplica);
   `renewal-reminder` (**e-mail SÓ**, assinaturas 07/2026): `nome`+`produto`+`data`
   (dd/mm/aaaa)+`link` (`/renovar?oferta=` do funil) — lembrete do plano ANUAL À VISTA vencendo,
   enviado pelo MEMBERS (consumer `members`, `idempotencyKey =
   renewal-reminder:<entitlementId>:<expiresOn>`). ⚠️ **É e-mail só** (o members NÃO carrega
   telefone — `AccountIdentity` = `{id,email,firstName}` por decisão de privacidade); NÃO existe
   template/braço whatsapp deste. Para mandar por WhatsApp um dia, precisaria expor o telefone no auth→members;
   `recovery-{kids|adult|family}-{initial|reminder|recovered|canceled}` (e-mail): doze
   modelos de regularização solicitados pelo Payments. O envio antigo
   `subscription-charge-failed` foi retirado do Funil; suas linhas históricas
   podem ser desativadas pelo seed restrito, sem apagar mensagens anteriores.
   **indicações/bolsas (e-mail SÓ, consumer HMAC `referrals`, 08/2026 — decisão de produto: a
   plataforma NUNCA dispara WhatsApp frio; o embaixador compartilha o link no próprio WhatsApp):**
   `referrals-ambassador-link`: `nome`+`link` (página do embaixador, `idempotencyKey =
   ambassador-link:<id>:<n>` — versionada por reenvio); `referrals-scholarship-invite`:
   `nome`+`indicador`+`link` (convite ÚNICO com rodapé LGPD "não enviaremos de novo",
   `idempotencyKey = ambassador-invite:<inviteId>:<n>`); `referrals-scholarship-welcome`:
   `nome`+`indicador`+`link` (boas-vindas com link de definir senha — TTL 14 dias,
   `idempotencyKey = scholarship-welcome:<redemptionId>`). Bolsista com conta PRÉ-EXISTENTE
   recebe o template da política do resgate; o histórico sem prazo usa `kids-new-access` desde
   10/10/2026, com reserva em `new-access`. O convite e o link do embaixador
   nomeiam **Cadê Todo Mundo?**; boas-vindas e `new-access` ficam neutros sobre qual curso foi
   liberado, pois resgates históricos do Desafio ainda podem reprocessar o e-mail.
   `referrals-bonus-eligible` (09/2026):
   `nome`+`valor`+`link` — o bônus de indicação liberou (garantia passou), pede a chave Pix na
   página do embaixador (`idempotencyKey = bonus-eligible:<conversionId>`; enviado pelo sweep do
   referrals, mark-after-send).
   `new-access` (e-mail + whatsapp) = aviso de "novo curso liberado" a quem já tem conta
   (compra ou indicação) — link p/ `/cursos`, SEM token de senha (≠ do `welcome`, que é 1º acesso).
   **Desafio do Primeiro Jogo (09/2026):** `challenge-access-approved` (e-mail + WhatsApp;
   `nome`+`link`+`expira_em`+`acao`+`orientacao`) confirma os 30 dias no funil;
   `challenge-not-activated`, `challenge-not-started`, `challenge-day-one-complete` e
   `challenge-completed` (e-mail; `nome`+`link`) cobrem ativação/progresso (o "não ativou" leva
   ao login com código desde 15/11/2026: a senha é opcional); `challenge-expiry-7d`,
   `challenge-expiry-3d` e `challenge-expired` (e-mail; `nome`+`data`+`link`) cobrem o vencimento.
   Os envios pós-compra partem do MEMBERS com idempotência por matrícula+vencimento+marco.
   NÃO renomeie sem mudar os chamadores. Template novo → o `db:deploy` do Railway roda
   a migration e o `templates:seed` (UPSERT) antes de iniciar o serviço.
4. **Outbox + worker + webhooks de status** (espelha o `payments`): enfileira em `QUEUED`, o worker
   envia respeitando o ritmo, e os webhooks (`delivered`/`read`/`bounce`/`spam`) atualizam a `Message`
   e alimentam a **supressão** (não reenviar a hard-bounce/spam/unsub). ⚠️ `bounce` com
   `type: 'blocked'` é SOFT (caixa cheia/greylisting) → **NÃO suprime** (suprimir baniria cliente
   pagante p/ sempre); só `type: 'bounce'` (hard) e `dropped` suprimem. **Endereços são
   NORMALIZADOS** (`domain/services/address.ts`: e-mail minúsculo, fone só dígitos) na criação da
   Message E nos repositórios de supressão — igualdade não pode depender do formato do consumidor.
5. **Claim com LEASE + reaper** (`SEND_CLAIM_LEASE_MS`, 10min): o claim marca SENDING com
   `next_attempt_at = now + lease`; mensagem presa em SENDING (crash/erro entre claim e update)
   volta a ser elegível quando o lease vence (re-claim incrementa `attempts`; worker falha o claim
   zumbi quando `attempts >= maxAttempts`). Erro num item do lote NÃO derruba os demais (try/catch
   por mensagem). **E-mail usa token bucket** (taxa `EMAIL_RATE_PER_SEC` sustentada por relógio,
   rajada = `taxa × intervalo`) — limite "por tick" furava a taxa quando o LISTEN/NOTIFY disparava
   ticks back-to-back.
6. **Dedupe de webhook é pós-aplicação**: `alreadyReceived` (gate de leitura) na entrada →
   aplica (com retry em `ConcurrencyConflictError`: recarrega e re-aplica) → `markReceived` por
   ÚLTIMO. Marcar antes "consumia" o evento numa falha no meio (a reentrega caía no dedupe e o
   status se perdia). Anti-replay do SendGrid: timestamp assinado conferido contra
   `WEBHOOK_TIMESTAMP_TOLERANCE_SECONDS` (600s).
7. **Anexos por URL (e-mail)**: o body do `/messaging/send` tem teto de 64KB → os bytes NUNCA
   viajam inline nem são persistidos. `SendBody.attachments` (máx. 3: `{filename,url,contentType?}`,
   url http(s)) guarda SÓ os METADADOS na coluna jsonb `messages.attachments` (migration `0003`);
   o **worker** busca cada URL no momento do envio (`HttpAttachmentFetcher`: fetch nativo +
   `AbortSignal.timeout(15s)`, `redirect: 'error'` — seguir redirect driblaria a allowlist) e
   injeta o base64 no gateway (`disposition: 'attachment'`, COEXISTE com as logos inline `cid:`).
   Política de erro: timeout/rede/4xx/5xx/tamanho = falha **RE-TENTÁVEL** (mesmo retry/backoff de
   um erro do SendGrid — o anexo pode ainda não estar disponível); URL inválida/host fora da
   allowlist = **PERMANENTE** (FAILED). Envs: `ATTACHMENT_MAX_BYTES` (teto por anexo, default 5MB —
   confere content-length E o tamanho real lido em streaming) e `ATTACHMENT_FETCH_ALLOWED_HOSTS`
   (CSV de hostnames, anti-SSRF; VAZIA = dev liberado; **em prod SETE** — ex.:
   `fiscal.railway.internal`). Anexo só no canal e-mail (domínio rejeita em whatsapp).
   Consumidor: serviço fiscal envia o template `nfse-emitida` com o DANFSe (PDF) por URL.

## Arquitetura (DDD + Hexagonal — espelha `payments`)

```
src/
├── domain/
│   ├── shared/        # AggregateRoot, DomainEvent, Result/errors (re-export core), Channel
│   ├── template/      # Template (aggregate + errors)
│   ├── message/       # Message (máquina de estados) + status/events/errors
│   ├── sender/        # EmailSender (pool de remetentes)
│   ├── lane/          # WhatsAppInstance (número/lane + estado de ritmo)
│   ├── services/      # render-template (PURO) · pacing (PURO: ritmo anti-ban)
│   └── ports/         # repos + email-/whatsapp-gateway + outbox + webhook-inbox + clock + rng + provider-error
├── application/       # send-message, get-message, list-messages, apply-delivery-status,
│   │                  #   templates/senders/instances (admin) + mappers/*-view
├── infrastructure/
│   ├── config/env     # Zod fail-fast
│   ├── persistence/drizzle/  # schema (7 tabelas), db, repos, migrations
│   ├── gateways/sendgrid/    # gateway (fetch nativo) + webhook (ECDSA, node:crypto)
│   ├── gateways/evolution/   # gateway (fetch nativo, sendText)
│   ├── outbox/ · events/ · workers/send-worker (o coração)
├── interfaces/http/   # server, routes/{send,admin,webhooks,health}, dtos (TypeBox), auth, error-handler, raw-body
├── composition-root.ts (DI; instancia adapters + worker) · index.ts (loadEnv→createApplication→start)
scripts/  templates:seed · evolution:create-instance · webhooks:register · send:test
tests/    unit/ (render, pacing, message, send-worker, sendgrid-webhook) · integration/ (http, webhooks) · fakes/
```

## Comandos (de dentro de `packages/messaging`)

| Comando | O quê |
|---------|-------|
| `bun run dev` / `start` | servidor (watch / produção), porta **3006** |
| `bun run typecheck` | `tsc --noEmit` |
| `bun test` | testes (**sandbox off** — gotcha do monorepo) |
| `bun run db:generate` / `db:migrate` | migrations (Drizzle; cria o schema `messaging`) |
| `bun run templates:seed` | **UPSERT** dos templates padrão: `welcome` (e-mail + whatsapp), `new-access` (e-mail + whatsapp — comprador recorrente; `{{nome}}/{{link}}` p/ `/cursos`, sem token), `challenge-*` (confirmação, ativação, progresso e vencimento do Desafio; contratos na Decisão 3), `password-reset` (e-mail), `otp` (e-mail + whatsapp — `{{codigo}}`), `nfse-emitida` (e-mail — `{{nome}}/{{produto}}/{{valor}}/{{chave}}`, NFS-e anexada em PDF via anexos por URL), `weekly-report` (e-mail — report semanal dos pais, `{{nome}}/{{criancas}}/{{semana}}/{{resumo}}/{{link}}`), `marketing-reminder` (whatsapp — lembrete de publicação manual, `{{titulo}}/{{formato}}/{{horario}}/{{link}}`), `renewal-reminder` (**e-mail SÓ** — plano anual à vista vencendo, `{{nome}}/{{produto}}/{{data}}/{{link}}`; o members não tem telefone, ver Decisões §3) `recovery-{kids|adult|family}-{initial|reminder|recovered|canceled}` (doze e-mails coordenados pelo Payments), os três `referrals-*` (e-mail) e `helpdesk-reply` (e-mail — aviso de que a equipe respondeu um chamado aberto no PORTAL da Ajuda, enviado pelo helpdesk como consumer HMAC `helpdesk`; `{{saudacao}}/{{assunto}}/{{link}}`, SÓ o link, nunca o texto da resposta). É a fonte da verdade versionada do conteúdo — key existente tem subject/body/variables/name ATUALIZADOS (`active` preservado). E-mails têm layout HTML da marca (tabelas + CSS inline) com **logos EMBUTIDAS** (attachment inline + `cid:`, padrão do comunidade-sistema-zero — a imagem viaja DENTRO do e-mail; sem hospedagem externa/proxy/R2; PNGs PURAS em `assets/logo-sistema-zero-{light,dark}.png`, injetadas no gateway pelo composition-root, anexadas só quando o HTML referencia o `cid:`) e **dark mode** via `@media (prefers-color-scheme: dark)` com o tema dark do community + swap da logo (Apple Mail/Samsung/Outlook iOS; o Gmail que inverte à força mantém a logo de tinta escura — limitação aceita). ⚠️ NUNCA apague asset remoto referenciado por e-mail JÁ ENVIADO (aprendido na marra) |
| `bun run evolution:create-instance <name> <phone>` | cria instância na Evolution (QR) + registra no banco |
| `bun run webhooks:register <name> <url>` | aponta o webhook da instância p/ o nosso endpoint |
| `bun run send:test <email\|whatsapp> <templateKey> <contato>` | dispara um envio de teste |
| `bun run check` / `check:fix` | Biome |

**Sempre** rode `typecheck` + `bun test` + `check` antes de concluir.

## HTTP

**Envio (S2S, atrás do gateway):**
- `POST /messaging/send` → enfileira e responde **202** `{ messageId, status }`. Body:
  `{ channel, templateKey, recipient:{name,email?,phone?}, variables?, attachments?, senderId?, scheduledAt?, priority? }`
  (`attachments`: máx. 3 `{filename,url,contentType?}` — anexos por URL, só e-mail; ver decisão 7).
  Idempotência por header `Idempotency-Key` + `X-Consumer-Id` — ⚠️ o `x-consumer-id` que chega aqui
  é **injetado pelo GATEWAY a partir do principal HMAC autenticado** (o do cliente é stripado como
  credencial de borda; sem essa injeção a idempotência ficava morta em prod). Corrida
  check-then-insert coberta: 23505 na unique → devolve a mensagem existente (202, nunca 500).
  Auth: `x-internal-token` (injetado pelo gateway; espelha o members). Em e-mail exige remetente
  (senderId ou default); destinatário suprimido → 409.
- `GET /messaging/messages/:id` → status (`:id` validado como uuid → 400; inexistente → 404).

**Admin (painel — JWT + RBAC no gateway; defesa em profundidade FAIL-CLOSED: role E status
PRESENTES e `active` — header ausente = não veio do gateway → 401; distinção leitura/escrita:
staff+ lê, admin+ escreve; e o gateway injeta o **`x-internal-token` TAMBÉM no admin** — prova de
que os X-Auth-User-* vieram dele, igual members/catalog):**
`/messaging/admin/templates` (POST/PATCH/GET/lista), `/messaging/admin/senders` (POST/PATCH/lista —
promoção de default é ATÔMICA: `clearOtherDefaults` na mesma transação), `/messaging/admin/whatsapp-instances`
(POST/PATCH/lista), `GET /messaging/admin/messages` (log). Params `:id` validados como uuid.

**Health/observabilidade:** `/health` (liveness, sempre 200), `/readyz` (readiness = banco
respondendo — healthcheck do deploy) e **`GET /metrics`** (backlog/lag: outbox pending/dead + idade,
due/sending + idade do mais antigo POR CANAL — alerte na IDADE, pega worker morto; token
`METRICS_TOKEN` via `x-metrics-token`/Bearer, OBRIGATÓRIO em prod). **Access log** (`http.access`):
1 linha/request com o `X-Request-Id` do gateway; pula health/readyz/metrics. **Sentry** (`SENTRY_DSN`,
ausente = no-op): espelho de logs ERROR→evento + captureException no error-handler/process handlers
(espelha o payments). Bind dual-stack `::` via `HOST` (private networking do Railway é IPv6).

**Teto de corpo POR ROTA:** 64KB geral (`MAX_REQUEST_BODY_BYTES`) e **2MB nas rotas de webhook**
(`WEBHOOK_MAX_BODY_BYTES`) — a SendGrid posta eventos em LOTES de até 768KB; com 64KB o lote levaria
413 em loop e os status se perderiam. O check de oversize roda no `onTransform` (ANTES da validação
de schema — senão viraria 400 em vez de 413).

**Retenção:** ciclo periódico (advisory lock, 1 réplica por vez) limpa outbox/webhook_events
(`RETENTION_DAYS`, 30d) e **mensagens TERMINAIS** (`MESSAGES_RETENTION_DAYS`, 90d — o
`rendered_body` de ~6KB/linha cresceria p/ sempre; QUEUED/SCHEDULED/SENDING nunca são tocadas).
O `update()` de mensagem grava SÓ campos mutáveis (não regrava o rendered_body a cada transição).

**Webhooks de status (públicos; o serviço valida):** `POST /messaging/webhooks/sendgrid` (assinatura
**ECDSA**, `SENDGRID_WEBHOOK_PUBLIC_KEY` + janela de timestamp `WEBHOOK_TIMESTAMP_TOLERANCE_SECONDS`)
e `POST /messaging/webhooks/evolution` (`?token=`, `MESSAGING_WEBHOOK_TOKEN`, comparação
timing-safe). Deduplica por `(provider, providerEventId)` em `webhook_events` — gate de leitura na
entrada, marca DEPOIS de aplicar. `connection.update` NÃO sobrescreve `PAUSED`/`BANNED` (decisão do
admin prevalece sobre reconexão da Evolution).

**Fail-closed em produção (refines no `env.ts`):** `MESSAGING_INTERNAL_TOKEN`,
`MESSAGING_WEBHOOK_TOKEN`, `METRICS_TOKEN` (todos ≥16) e `REQUIRE_ADMIN=true` são OBRIGATÓRIOS;
`ATTACHMENT_FETCH_ALLOWED_HOSTS` precisa ter pelo menos um hostname permitido (anti-SSRF);
`SENDGRID_WEBHOOK_PUBLIC_KEY` obrigatória quando `SENDGRID_API_KEY` está setada;
`EVOLUTION_URL`⟺`EVOLUTION_API_KEY` andam em par (qualquer ambiente).

## Deploy (Railway)

`packages/messaging/Dockerfile` (contexto = raiz do monorepo; os `assets/` das logos cid VÊM no
COPY) + `packages/messaging/railway.json` (preDeploy `db:migrate`, healthcheck `/readyz`,
watchPatterns messaging/core/lockfile). Serviço **PRIVADO** (sem domínio — topologia do projeto:
público = só gateway/payments/evolution-QR). Envs: `DATABASE_URL=${{Postgres.DATABASE_URL}}`,
tokens (`MESSAGING_INTERNAL_TOKEN` = o MESMO do gateway, `MESSAGING_WEBHOOK_TOKEN`,
`METRICS_TOKEN`, `SENTRY_DSN`), `SENDGRID_API_KEY`+`SENDGRID_WEBHOOK_PUBLIC_KEY`,
`EVOLUTION_URL=http://evolution-api.railway.internal:8080`+`EVOLUTION_API_KEY` (ler do serviço
evolution-api) e **`ALERT_EMAIL`** (destinatário do aviso de queda do WhatsApp; vazio = só Sentry). Pós-deploy: seed de templates + remetente default via **`railway ssh`** (o Postgres
de prod é privado — `railway run` local não alcança). Webhook da Evolution usa a URL INTERNA
(`http://messaging.railway.internal:3006/...`); o Event Webhook da SendGrid só quando o GATEWAY
(público) subir — até lá e-mails saem mas bounce não suprime.

DTOs em **TypeBox**; erros de domínio → status no `error-handler` (TEMPLATE_NOT_FOUND→404,
TEMPLATE_ALREADY_EXISTS→409, MISSING_TEMPLATE_VARIABLE→400, NO_SENDER_AVAILABLE/NO_WHATSAPP_INSTANCE_AVAILABLE→422,
RECIPIENT_SUPPRESSED→409, CONCURRENCY_CONFLICT/INVALID_STATE_TRANSITION→409, PROVIDER_ERROR→502).

## Evolution API (infra do WhatsApp)

- **Dev:** `docker compose up -d` em `docker/evolution/` (imagem `evoapicloud/evolution-api:v2.3.7` —
  a org `atendai` parou no v2.2.x; porta 8080; Manager UI em `http://localhost:8080/manager`, login =
  `AUTHENTICATION_API_KEY` do `.env` da pasta, gitignored — copie do `.env.example`). Usa o MESMO
  Postgres do monorepo (`host.docker.internal:5433/sistemazero`) com **schema separado `evolution`**
  (o Prisma da Evolution cria/migra sozinho — NÃO gerencie por aqui). No `.env` do messaging:
  `EVOLUTION_URL=http://localhost:8080` + `EVOLUTION_API_KEY` (a MESMA chave).
- **Prod (Railway, projeto `sistema-zero`):** serviço **`evolution-api`** (mesma imagem), domínio
  `https://evolution-api-production-dd85.up.railway.app`, volume em `/evolution/instances`, banco =
  Postgres compartilhado via `${{Postgres.DATABASE_URL}}?schema=evolution`, cache local (sem Redis —
  1 réplica). Chave de prod SÓ no Railway (`railway variables --kv`, serviço evolution-api). Quando o
  messaging subir em prod: `EVOLUTION_URL=http://evolution-api.railway.internal:8080` (private networking).
- **Parear um número (1x por número/ambiente):** `bun run evolution:create-instance <nome> <fone>` →
  escanear o QR com o WhatsApp do chip (ou parear pelo Manager UI). A instância nasce `DISCONNECTED`
  + aquecimento; vira `CONNECTED` pelo webhook `connection.update` (registre:
  `bun run webhooks:register <nome> "<url-do-messaging>/messaging/webhooks/evolution?token=<MESSAGING_WEBHOOK_TOKEN>"`)
  ou manualmente via `PATCH /messaging/admin/whatsapp-instances/:id {status:"CONNECTED"}` (dev sem URL pública).
- **⚠️ Baileys DESCONECTA (é WhatsApp Web não-oficial):** a sessão cai por `device_removed`/conflito
  (a linked-device removida no celular, número usado noutro WhatsApp Web) ou expiração (phone offline
  >14d). Quando cai, **`reserveAvailableLane` para de achar lane** (filtra `status='CONNECTED'`) e o
  WhatsApp acumula em QUEUED **em silêncio** (o `POST /send` sempre responde 202 — o
  `NoWhatsAppInstanceAvailableError` existe mas NÃO é lançado; a decisão é async). **ALERTA de queda
  (07/2026):** o `SetInstanceConnectionService` detecta a transição CONECTADA→caída no
  `connection.update` e (a) loga `whatsapp.lane.disconnected` em ERROR → **espelho Sentry** e (b) manda
  um **e-mail** best-effort p/ `ALERT_EMAIL` (via SendGrid, remetente default; vazio = só Sentry).
  Só na TRANSIÇÃO (não spamma). **Recuperação = re-escanear o QR** (device_removed é terminal p/ auto-
  reconnect); redundância real = parear ≥2 chips (o pool `whatsapp_instances` já reveza). Estado ao
  vivo: `GET <evolution>/instance/connectionState/<nome>` (header `apikey`) → `"open"`|`"close"`.

## Integração com o gateway

Rotas em `packages/api-gateway/gateway.config.ts` (serviço `messaging`, `MESSAGING_URL`). `messaging-send`
+ `messaging-message-get`: `auth: hmac` + injeção de `x-internal-token` (`messagingInternalTransforms`,
`MESSAGING_INTERNAL_TOKEN`) + **`x-consumer-id` re-injetado pelo gateway com o principal HMAC
autenticado** (o header do cliente é stripado como credencial de borda; a re-injeção é o que faz a
idempotência por consumidor funcionar — request-transform.stage do gateway). `messaging-admin-*`:
`jwt` + RBAC (LEITURA staff+; ESCRITA admin+) **+ `messagingInternalTransforms`** (o serviço exige o
token também no admin). `messaging-webhook-{sendgrid,evolution}`: `public` (o serviço valida
assinatura/token; aceita o token também via header `x-webhook-token`).

## Convenções

- `verbatimModuleSyntax: true` → `import type`. Imports relativos sem extensão. **Não anote** `: Elysia`
  no retorno das factories de rota. Biome. Sem `any` novo; entradas validadas (Zod/TypeBox).
- **Relógio e aleatoriedade são injetados** (`Clock`/`Rng` em `domain/ports`) — o domínio/worker NUNCA
  chamam `new Date()`/`Math.random()` direto (testes determinísticos do ritmo/agendamento).
- Concorrência otimista: `version` + `UPDATE … WHERE version = ?` → 0 linhas = `ConcurrencyConflictError`.
- Provedores via **`fetch` nativo** (sem SDK) → evita risco de SDK sob Bun + zero deps extras.

## Banco (schema `messaging`)

1 Postgres compartilhado (`sistemazero`, Docker **5433**), schema próprio (`pgSchema('messaging')` +
`schemaFilter:['messaging']`). Tabelas: `message_templates`, `email_senders`, `whatsapp_instances`,
`messages`, `webhook_events` (dedupe), `suppressions`, `outbox`. **Journal próprio**
(`migrations: { table: 'messaging_migrations' }`) — NÃO compartilhe `__drizzle_migrations`. A 1ª
migration faz `CREATE SCHEMA "messaging"`; a `0001` dropa a coluna `weight`; a `0002` troca o índice
de claim por `messages_claim_idx (channel, status, priority DESC, scheduled_at)` (serve o ORDER BY —
sem ele, pico de fila = sort do backlog inteiro por tick) + `messages_created_at_idx` (listagem do
admin); a `0003` adiciona `messages.attachments` (jsonb, default `[]` — SÓ metadados de anexo por
URL). Seleção de lane em `whatsapp_instances(enabled,status,next_available_at)`.
Escritas do worker na lane (`reserve`/`applyLanePacing`/`delayLane`) fazem **bump de `version`** —
um PATCH admin concorrente conflita (409) em vez de regravar contadores de ritmo velhos por cima.
Retenção (outbox/webhook_events) gateada por **advisory lock** (`pg_try_advisory_xact_lock`, chave
própria do messaging — só UMA réplica limpa por ciclo).

## Ritmo anti-ban (env — `domain/services/pacing.ts`)

`WA_MIN_DELAY_MS`(15s)/`WA_MAX_DELAY_MS`(45s) entre mensagens · `WA_REST_AFTER_N`(50) +
`WA_REST_DURATION_MS`(10min) descanso · `WA_DEFAULT_DAILY_CAP` (no agregado, default 200) ·
`WA_WARMUP_DAYS`(10)/`WA_WARMUP_START_CAP`(20) · `WA_LANE_LEASE_MS` (reserva da lane no envio) ·
`SEND_CLAIM_LEASE_MS`(10min — lease/reaper do claim de MENSAGEM) · `EMAIL_RATE_PER_SEC`(5) token
bucket de e-mail (taxa sustentada; rajada = taxa × `SEND_POLL_INTERVAL_MS`; por réplica) ·
`SEND_RETRY_BASE_MS`/`SEND_RETRY_MAX_MS` (backoff). A **rotação entre números** sai do worker: ele
puxa a próxima mensagem para qualquer lane livre, então a carga se distribui e os envios ficam
escalonados (cada lane com seu próprio `next_available_at`).

## Pontos em aberto (futuro)

- ~~Integração com a compra~~ **FEITA (jun/2026):** o funil RAMIFICA por tipo de comprador no
  `payment.paid` — NOVO recebe `welcome` (definir senha); **RECORRENTE recebe `new-access`** (aviso
  de novo curso, link p/ `/cursos`, sem token). Ambos pelos **dois canais** (e-mail + WhatsApp;
  chaves de idempotência POR tipo+canal — `welcome-`/`new-access-<leadId>` + `-wa-`; o funil prefixa
  o DDI 55 no telefone BR). O `welcome` leva o link de **definir senha**
  (o `auth` emite o token via `POST /auth/internal/password-tokens`;
  link aponta p/ o app `@sistemazero/familia` `/redefinir-senha?token=...`). O `auth` também envia
  o `password-reset` (reset por link) e o **`otp`** (login passwordless + recuperação de senha por
  código — variáveis `nome`/`codigo`). Tudo chega aqui via gateway (HMAC consumers
  `funnel`/`auth` + `x-internal-token`). **Falta p/ e-mails saírem de fato:** `SENDGRID_API_KEY`
  real + remetente default cadastrado (`POST /messaging/admin/senders`).
- UI no painel `@sistemazero/admin` (templates/remetentes/números/log de mensagens).
- Quiet hours por timezone, automação de aquecimento, métricas `/metrics` (lag de fila), rotação de
  remetentes de e-mail por reputação.
- ~~Anti-replay forte do webhook~~ **FEITO no 1º full review (06/2026):** janela de timestamp
  assinado no SendGrid + dedupe pós-aplicação. Resíduo: Evolution não tem assinatura (só `?token=`).

## Checklist antes de finalizar

- [ ] `bun run typecheck` limpo · `bun test` verde (sandbox off) · `bun run check` limpo.
- [ ] Mudou schema? Gerou a migration (`db:generate`) e commitou.
- [ ] Mudou contrato de rota/config/modelo? Atualizou este `CLAUDE.md` (e o do gateway, se a rota mudou).

## Presente de campanha (02/10/2026)

Templates `referrals-campaign-welcome` (conta nova, link de senha) e `referrals-campaign-existing` (conta existente, link de cursos): variáveis `nome`, `campanha`, `validade`, `link`. `validade` é o vencimento dos sete dias do resgate, formatado em Brasília pelo referrals; não é o encerramento da campanha. Os templates entram pelo seed de deploy já existente. Preservar templates históricos de indicação. Não executar seed remoto ou enviar mensagens reais para verificar copy.

## Acesso infantil por aparelho (10/10/2026)

Templates do Kids, todos com `nome` + `link`: `kids-welcome` (conta nova, link de definir senha), `kids-new-access` (conta existente, link `<kids>/login/responsavel`) e `kids-access-transition` (aviso às famílias atuais de que a entrada mudou, link `<kids>/login/responsavel`), em e-mail e WhatsApp. A preparação do computador (`DEVICE_SETUP`) usa os rótulos reais da Área dos pais e começa por **Adicionar criança**, porque a conta nova nasce sem perfil. Funil e Referrals caem na chave antiga (`welcome`/`new-access`) quando o Messaging ainda responde 404 `TEMPLATE_NOT_FOUND` para a chave nova; os testes de contrato deles conferem as chaves neste seed. O `kids-access-transition` não tem chamador nem script de envio: lista de destinatários e horário dependem de decisão da dona. Não rodar o seed contra um ambiente para conferir a copy.

## Fim do acesso e perfil que fez 18 anos (20/10/2026)

Templates de e-mail (só e-mail), entram pelo `templates:seed` do deploy. Fim do acesso, enviados
pelo MEMBERS (consumer `members`, `SendAccessEndedMessagesService`): `gift-expiry-2d`
(`nome`+`data`+`link`, dois dias antes do fim do presente de 7 dias), `gift-expired`
(`nome`+`link`, no dia), `subscription-ended-kids` e `subscription-ended-adult` (`nome`+`link`, no
dia em que a assinatura da Comunidade venceu). `data` chega `dd/mm/aaaa` (São Paulo) e `link`
chega pronto, com UTMs, para a página de continuidade Kids (`/kids/comunidade-dos-criadores/oferta/continuar`)
ou adulta (`/pro/...`). `profile-turned-18` (`nome` do responsável + `nome_perfil` + `link` da área
adulta) é enviado pelo AUTH. Light Copy (sem "!", travessão, pergunta, emoji, "carreira"); o teste
`tests/access-ended-copy.test.ts` confere contrato, textos aprovados e essas regras na fonte.
O presente é um CURSO + o Mural por tempo limitado, nunca a assinatura da Comunidade: os textos
de `gift-expiry-2d`/`gift-expired` (Kids) falam em "presente do curso" e não citam a Comunidade
(o teste confere; os `-adult` estão na seção abaixo). A volta da
assinatura começa "no dia em que o pagamento é aprovado". O perfil Kids que fez 18 anos continua
"enquanto a sua assinatura estiver ativa"; a conta adulta começa nova.


## Presente Kids e adulto (20/10/2026)

Templates de e-mail (só e-mail), pelo `templates:seed` do deploy. O referrals escolhe a chave pelo
público do resgate; o Kids continua com as chaves de sempre.

- Consumer `referrals`: convite `referrals-scholarship-invite-adult` (`nome`+`indicador`+`link`,
  link = `/bolsa/<código adulto>` do funil); boas-vindas por indicação
  `referrals-scholarship-welcome-adult` (conta nova) e `referrals-scholarship-existing-adult`
  (conta existente), com `nome`+`indicador`+`validade`+`link`; por campanha
  `referrals-campaign-welcome-adult` e `referrals-campaign-existing-adult`, com
  `nome`+`campanha`+`validade`+`link`. `validade` chega formatada (Brasília). O `link` é montado
  pelo referrals sobre a env **`COMMUNITY_URL`** dele (base do app adulto):
  `<COMMUNITY_URL>/redefinir-senha?token=` na conta nova e `<COMMUNITY_URL>/cursos` na existente.
  Sem `COMMUNITY_URL` o referrals fecha o presente adulto (nenhum desses e-mails sai). Desde
  15/11/2026 o presente é uma OFERTA do catálogo: as boas-vindas (adultas e as Kids `-mural-trial`)
  recebem `curso`, `prazo` e `mural` prontos do referrals, sem curso nem prazo fixos na copy; as
  Kids `-mural-trial` também recebem `orientacao` (o próximo passo: perfil e aparelho da criança,
  ou o curso em Cursos para pais), no lugar do `DEVICE_SETUP`/`DEVICE_ALREADY_READY` fixos; e os
  `gift-*` do members recebem `curso` e `mural`. Seed DEPOIS do deploy de referrals e members.
- Consumer `members`: `gift-expiry-2d-adult` (`nome`+`data`+`link`) e `gift-expired-adult`
  (`nome`+`link`), as MESMAS variáveis do Kids, com o `link` da continuidade adulta (`/pro/...`).
  Diferente dos `gift-*` Kids, os adultos citam a assinatura da Comunidade como próximo passo. O
  e-mail de 2 dias tem um botão só: o desenho previa um segundo para entrar na Comunidade, mas o
  members não manda variável com a URL do app adulto e o template não monta URL.
- `referrals-ambassador-link` e `referrals-bonus-eligible` falam dos dois presentes (o bônus diz
  "uma pessoa que recebeu o presente", sem presumir família).
- Testes: `tests/referral-copy.test.ts` e `tests/access-ended-copy.test.ts` conferem contrato,
  copy aprovada e Light Copy na fonte. Não rodar o seed contra um ambiente para conferir a copy.

## Dias de surpresa no curso (25/11/2026)

`gift-bonus-days` (Kids, ao responsável) e `gift-bonus-days-adult`, só e-mail, enviados pelo
MEMBERS (`SendAccessEndedMessagesService`) no fim do prazo DIVULGADO da oferta, quando o prazo real é
maior: "você ganhou mais {{dias}}". Variáveis `nome`, `curso`, `dias` ("8 dias"), `data` (fim real,
dd/mm/aaaa) e `link` (Kids: entrada do responsável; adulto: `/cursos`). Texto neutro entre presente e
compra ("o acesso ao curso"). Teste em `tests/access-ended-copy.test.ts`.

## Convites do embaixador por oferta (25/11/2026)

Quatro e-mails do consumer `referrals`: `referrals-offer-gift-invite` e `-adult` (o presente que o
embaixador escolheu na lista do público, quando não é o Cadê padrão) e
`referrals-offer-referral-invite` e `-adult` (a indicação de uma oferta à venda). Variáveis
`nome`, `indicador`, `oferta` (nome da oferta no catálogo) e `link` (`/i/<código>/<oferta>` do
funil). Light Copy, sem nome de produto fixo; o Kids fala com o responsável e mantém a frase do
convite único. Seed depois do deploy do referrals.

## Lembretes do curso (25/11/2026)

Seis e-mails do consumer `members` para o curso comprado ou recebido de presente (fora o Desafio):
`course-not-started`, `course-stalled` e `course-completed`, com a versão `-adult`. Variáveis
`nome`, `curso` e `link` (onde continuar, pronto do members); a conclusão também `comunidade` (a
página de continuidade da Comunidade, com UTMs). Kids fala com o responsável sem presumir quem
estuda (vale também para o guia dos pais); o adulto fala com a pessoa. Nada de prazo nem de acesso
vitalício. Teste: `tests/course-reminders-copy.test.ts`.

## Lembretes dos cursos para pais (25/11/2026)

Seis e-mails do consumer `members`: `course-{not-started,stalled,completed}-vilao-em-aliado` (o guia
"Transformando o vilão em aliado", com o conteúdo dele: a Helena, as aulas curtas, a apostila e o
certificado; o presente do fim do guia continua surpresa; variáveis `nome`, `link` e, na conclusão,
`comunidade`) e os neutros `course-*-pais` (com `curso`) para curso para pais que ainda não tem os
próprios. Falam com o responsável sobre o curso DELE, nunca da criança criando jogos; só a
conclusão apresenta a Comunidade. Teste: `tests/course-reminders-copy.test.ts`.

## Desafio do Primeiro Jogo para adultos (21/10/2026)

Oito templates com o sufixo `-adult`, as MESMAS variáveis do equivalente Kids, falando com a própria
pessoa (sem criança, responsável ou Área dos pais), pelo `templates:seed` do deploy:
`challenge-access-approved-adult` (e-mail + WhatsApp; `nome`+`link`+`expira_em`+`acao`, sem a
`orientacao` do Kids), enviado pelo FUNIL depois da compra; `challenge-not-activated-adult`,
`challenge-not-started-adult`, `challenge-day-one-complete-adult` e `challenge-completed-adult`
(`nome`+`link`), e `challenge-expiry-7d-adult`, `challenge-expiry-3d-adult` e `challenge-expired-adult`
(`nome`+`data`+`link`), só e-mail, enviados pelo MEMBERS. O link chega pronto: app adulto
(`/login`, `/cursos/desafio-primeiro-jogo-adulto`, `/progresso`) ou a continuidade adulta do funil
com UTM. Enquanto o seed não roda, o funil cai em `welcome`/`new-access` (404 `TEMPLATE_NOT_FOUND`); o
members não tem reserva e o envio falha e é tentado de novo no ciclo seguinte. Teste:
`tests/challenge-adult-copy.test.ts` (contrato, canais, botões, segunda pessoa e Light Copy na fonte).


## Aceitação privada do relatório parental (P1-02, 03/12/2026)

Unidade preparada: `AcceptParentReportService`, porta de autoridade de finalidade fixa e
`DrizzleMessageRepository.createQualifiedWeekly/findQualifiedWeekly`. A integração do produtor
Members/Auth, Gateway e cron é um gate separado; dublê não qualifica a fonte real.

`POST /messaging/parent-reports/accept` recebe ParentReportAcceptRequest do Core e retorna202
recibo `accepted` (não sent/delivered). `POST /messaging/parent-reports/status` recebe locator
`{guardian:{accountId,generationCreatedAt},weekKey}`. Exige token interno e consumer members;
recusa Authorization, x-auth-*, query e aliases com barra. Cache privado/no-store é restrito aos
paths canônicos. O aceite admite1MiB (Core constante compartilhada), sem mudar64KiB genérico.

Chave lógica é por responsável+geração UTC6+semanaSP. Primeiro aceite vence; payload/escopo
conflitante retorna409. Status not_found não prova ausência de outro POST em voo: outro candidato
atualmente qualificado pode disputar o primeiro aceite, mas somente um Message/outbox é gravado;
409 deve consultar o vencedor pelo locator, sem atribuí-lo ao hash do perdedor. Semana encerrada
retorna410 sem abrir admissão antiga; histórico não retido não permite reenviar. Não há ledger
perpétuo. Generic send só admite replay factual de weekly-report existente; novo envio exige a
borda qualificada, inclusive tombstone genérico novo não contorna a política.

Messaging0004 adiciona somente JSONB nullable `messages.parent_report_acceptance`, privado,
sem dados pessoais/texto duplicados no evento ou MessageView. Custom0005 protege contexto/payload
imutáveis e usa constraint diferida/clock_timestamp para aceite NOVO até o fechamento da TX.
Update do worker após prazo não repete autoridade. Source RPC é foraTX; original2s e fim de semana
só estreitam. acceptedAt é expressão DB no INSERT. Message/context/outbox reverte integralmente.

Retenção terminal preserva qualificado até o fim da admissão mesmo com MESSAGES_RETENTION_DAYS=1;
demais mensagens mantêm política existente. Contexto malformado não vira registro ausente nem é
expurgado por inferência. Weekly V1 sem contexto é preservado conservadoramente na semana atual,
sem classificar destinatário/geração como V2.

Provas: `tests/unit/weekly-report-generic.test.ts`, `tests/unit/parent-report-acceptance.test.ts`,
`tests/integration/parent-report-acceptance.test.ts`, `tests/db/parent-report-acceptance.test.ts`.
O SQL cria/migra/apaga só GUID messaging_parent_test_*, usa TEST_DATABASE_URL local para servidor
e falha se MESSAGING_PARENT_REPORT_TEST_REQUIRED=1 sem DSN. Não envia a provedor real.


## Aviso de retenção da demo adulta (05/12/2026)

activity-demo-retention usa a fila e a idempotência nativas. POST /intents/status
é consulta estrita por consumer/intent; não envia nem retenta o provider.
Members só considera DELIVERED/READ com deliveredAt factual para retenção;
QUEUED/SENT não autorizam limpeza. Seed dedicado tem prévia e apply, preserva
template desativado e não envia email. Guia em demonstracoes-adultas.md.


## Lembrete do Plano Telas Aliadas

O modelo `plano-telas-aliadas` entra na carga de modelos do serviço. Members fornece a frase do dia, o sinal, o endereço para abrir Hoje e o link de cancelamento. O envio é transacional e usa a chave de repetição da ficha por data. A prova de largura do Família abre o HTML do modelo com texto de teste e bloqueia os pedidos externos.

## Atividades prontas da Família

O modelo plano-pergunta-semana de scripts/seed-templates.ts recebe o tratamento do filho e os links do plano e de cancelamento. Registre o modelo no ambiente de teste antes do ensaio. O agendamento e a limitação ao destinatário de teste fora de produção pertencem ao Members.

## SendGrid compartilhado (02/01/2027)

O envio define `custom_args.sz_environment` pelo `RAILWAY_ENVIRONMENT_NAME`.
O webhook público do SendGrid continua em produção. Depois de validar a assinatura e a
data do provedor, Messaging processa os eventos locais e encaminha os de staging ao
Gateway HTTPS de staging. Só o serviço messaging de staging aceita o repasse assinado.
O segredo `SENDGRID_STAGING_RELAY_SECRET` deve ser exclusivo desse fluxo, gerado com
32 bytes aleatórios e igual nos dois serviços. Configure antes da promoção. Não reutilize
a chave de envio ou o token interno. Implante o receptor em staging antes de produção.
Mantenha a rota e os headers `x-sz-sendgrid-relay` e `x-sz-sendgrid-time` no Gateway.

Sem confirmação do lote, produção devolve 503 e registra `sendgrid.staging_relay_pending`.
O SendGrid pode reenviar o lote completo. Os eventos já aplicados são deduplicados.
Eventos antigos sem a marca continuam locais. Nunca envie um evento sem marca a staging
por falta de correspondência em produção. Em rollback, mantenha o receptor de staging
até cessarem as reentregas marcadas. Testes em `tests/integration/webhooks.test.ts`.

