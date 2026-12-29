# R2: revisão financeira e de direitos da integração Família (commit 6fc4670108)

Escopo: diff `c29c4eb3ce..6fc4670108` em payments, members, funnel, hub e api-gateway, lido só pelos objetos do Git, sem árvore de trabalho, testes ou builds. Também comparei com `origin/staging` (1f0585101c, 05/12 13:31) quando o achado depende do que já está na staging. Linhas referem-se ao commit 6fc4670108.

Severidade: **B** = bloqueia a integração, **I** = importante, **M** = menor. Confiança: alta (lido no código, cadeia completa), média (lido no código, impacto depende de dados ou de comportamento do provedor).

---

## B1. Todas as matrículas que já existem perdem o acesso, e as novas criadas pelo caminho legado também (alta)

**Onde**
- `members/.../migrations/0257_mp_familia_entitlement_access_projection_read.sql:27-29`: uma matrícula sem cabeça de acesso, sem recibo de reconciliação e sem fonte financeira vira `classification='unregistered'` ("não é fallback legado positivo").
- `0260_..._independent_entitlement_authority.sql:259-262`: `projected_entitlement_access_active` só devolve true para `classification IN ('financial','independent')`.
- `0261_mp_familia_entitlement_access_point.sql:100,119`: em `resolve_projected_resource_access_at`, um item fora dessas duas classes marca `uncertain` e o resultado vira `status='review'`.
- `members/src/application/access/check-access.service.ts:131-135`: `review` vira `EntitlementAccessUnavailableError`, que o error-handler mapeia para **503** (`error-handler.ts:127`). Antes era `findActiveForCourse`, que lia status e validade.
- `members/src/application/list-my-courses/list-my-courses.service.ts:96-105`: se um curso qualquer vier `review`, a vitrine inteira lança.
- `members/src/infrastructure/persistence/drizzle/entitlement.repository.ts:110`: `listActiveByUser` filtra por `projected_entitlement_access_active`. Matrículas legadas somem de access-check do hub/comunidade, catálogo, allowance de perfis, mastery, recados etc.
- `members/src/domain/ports/independent-entitlement-grant.port.ts:5`: "Existing legacy receipts are not backfilled". Nenhuma migration faz INSERT de cabeças ou recibos. As únicas escritas de cabeça estão no caminho financeiro novo (`entitlement-access.store.ts`) e no writer de concessão manual nova (`independent-entitlement-grant.transaction.ts:86`).

**Cenário**: depois do deploy, um aluno da staging com compra Pix/cartão, assinatura ou cortesia manual feita antes da integração abre uma aula. O `resolve_projected_course_access` classifica a matrícula como `unregistered`, a decisão sai `review` e a rota responde 503. "Meus cursos" também falha, e o hub deixa de ver o acesso à comunidade. O mesmo acontece com concessões novas que passam pelo caminho legado de `GrantEntitlementService.execute` (snapshot V1 do funil, renovação de assinatura histórica via `extendMembersForCycle`, `grant.execute` sem contrato), porque esse caminho só grava a linha em `entitlements` e não cria cabeça.

O admin também não consegue contornar. Uma nova concessão manual do mesmo produto colide com a chave idempotente existente (ver I2), e as ações de admin sobre a linha legada não a tiram de `unregistered`, porque 0257 só olha cabeça, recibo e fonte financeira. A própria documentação (MP-12) diz que "a transição do legado permanece na MP-28". O código falha fechado antes dessa transição.

Na `origin/staging` nada disso existe ainda: `check-access.service.ts:124` usa `findActiveForCourse`.

## B2. Os journals de migrations colidem com a staging atual e as migrations da branch seriam puladas em silêncio (alta)

A staging avançou depois do merge-base. Os números se repetem e os `when` da branch ficaram **abaixo** do maior `when` já aplicado:

| pacote | branch | staging (já aplicadas) |
|---|---|---|
| payments | 0038–0044, `when` 1796379103924…1796379117736 | 0038–0042, última 0042 `when` 1796422008848 |
| members | 0246–0263, `when` até 1796393546957 | 0246–0259, última 0259 `when` 1796480595246 |
| funnel | 0031–0036, `when` 1796333167726…1796333282784 | 0031–0040, última 0040 `when` 1796435050891 |
| hub | 0033, `when` 1796333169704 | 0033 `when` 1796416831581 |

Pela regra do CLAUDE.md, migration com `when` abaixo da maior aplicada é pulada em silêncio. O resultado seria `db:migrate` verde com colunas, triggers e funções ausentes em runtime, e o código novo quebrando (por exemplo `provider_creation` inexistente em payments). Na resolução do merge é preciso regerar e renumerar depois das da staging, como foi feito em 04/12 (`MP-13-migrations-remoto-20261204.md`), e rodar a prova de upgrade sobre o prefixo novo.

A staging também tem migrations próprias de "família" em payments (`0041_course_credit_keys_backfill_guard`, `0042_family_refund_attribution_guard`). As triggers da branch e da staging sobre `payments.payments` precisam ser revistas em conjunto. Não verifiquei essa interação.

## B3. O estorno de cartão pelo admin nunca chega a REFUNDED (alta)

- `payments/src/application/refund-payment/refund-payment.service.ts:205-214`: em `consult`, cartão com `getCardRefund` = `REFUNDED` agora devolve `state: 'UNKNOWN'`. Antes devolvia `SUCCEEDED`. No Pix, `DEVOLVIDO` também virou `UNKNOWN 'MONETARY_EVIDENCE_UNAVAILABLE'` (linha 189).
- A única saída para REFUNDED passou a ser `readPaymentSettlement` com `fullRefundEvidence` (`read-payment-settlement.ts:62-88`). Essa evidência só é produzida para Pix, em `efi.gateway.ts:148-152` (`assessPixFullRefund`). Para cartão, `parseCreatedCharge` marca `REFUND_OBSERVED` sem evidência, e `readPaymentSettlement` lança `ProviderFinancialReviewRequiredError`.

**Cenário**: o admin estorna uma compra de cartão. A Efí devolve o dinheiro, mas o pagamento local fica `PAID`, com `refundOperation` em `UNKNOWN`. Não sai `payment.refunded`, então o acesso não é revogado no members e os relatórios e o fiscal continuam vendo uma venda paga. A doc da MP-13 reconhece que "o contrato documentado de cartão não fornece os mesmos recibos Pix". É uma regressão de um fluxo vivo. Para Pix, o REFUNDED depende de a Efí trazer `devolucoes[].horario.liquidacao` e o valor integral (`pix-full-refund-evidence.ts:115-152`). Sem isso, também fica UNKNOWN.

---

## I1. Recompra de oferta "6 meses" de quem já tem matrícula legada falha na concessão (alta)

`entitlement-access.predicate.ts:95-103` (`unavailableLicensedEntitlementAccess`) é true para qualquer linha que não seja `financial` resolvida, o que inclui todas as legadas. `entitlement.repository.ts:254,271` (`latestActiveFixedExpiry`) faz `bool_or(unavailable)` e lança `EntitlementAccessUnavailableError`. Essa função é chamada por `grant-entitlement.service.ts:340-353` (`periodStart`) sempre que `stackOnActiveSameOffer` e o prazo é fixo, nos dois caminhos (legado e financeiro, porque `prepare/apply` passa por `executePrepared`).

**Cenário**: um cliente que comprou o Cadê de 6 meses antes do deploy compra a renovação antecipada. A concessão lança, o funil devolve 502 e o gateway reentrega para sempre. O pagamento fica pago sem o acesso novo.

## I2. Concessão manual repetida de uma cortesia que já existia falha (alta)

`independent-entitlement-grant.transaction.ts:94-112`: quando a chave idempotente já existe e está ativa, `requiredExisting` exige `resolution.authority === 'independent'`. Uma linha legada sai `review` ou `unregistered`, e a transação lança `EntitlementAccessUnavailableError` (503). Antes, `grant-manual-entitlement.service.ts` devolvia a matrícula existente (idempotente).

**Cenário**: o admin concede de novo um curso a quem já tem a cortesia, ou referrals, institutions ou bolsas reentregam `/members/webhooks/grant-manual` com o mesmo `sourceId`. Antes respondia 200; agora responde 503 em loop. O `mural_trial` também passa a exigir janela provada da matrícula do presente (`grant-manual-entitlement.service.ts`, bloco `readAccessByIds`) e falha para presentes legados.

## I3. Falha transitória da Efí na criação vira PENDING permanente, sem nova tentativa (alta)

- Pix e cartão síncronos: `process-payment.service.ts:299,384,454` grava o agregado PREPARED → EXECUTING antes do POST. No erro, o `catch` (linhas 155-185) marca `UNKNOWN` e **completa** a idempotência com a view PENDING, sem QR nem cartão. Antes nenhuma linha era gravada, a reserva IN_FLIGHT expirava e o retry com a mesma chave criava a cobrança.
- O Pix do funil usa chave `funil-${lead}-${fingerprint}` (`funnel/src/server/checkout.ts:543`). O mesmo checkout passa a receber sempre o PENDING sem QR. A reconciliação (`reconciliation-worker.ts`, `recoverCharge`) consulta `GET /cob/:txid`. Se a Efí não criou a cobrança, a consulta falha e a cada ciclo (120 s) cai em REVIEW ou erro, sem fim.
- Cartão com erro HTTP de validação na Efí (token expirado, dado inválido) agora responde 201/202 PENDING em vez do erro. Como o cartão sem `providerPaymentId` não entra em `findStalePendingCharges` (`payment.repository.ts:312-318`), a tela fica "processando" para sempre. O funil gera um `attemptId` novo por tentativa, então o cliente pode tentar de novo, mas não vê o motivo.
- Assíncrono (`ASYNC_CHARGE_CREATION=true`): `claimPendingCharges` só pega `chargeAttempts = 0` (`payment.repository.ts:234-235`) e o worker marca UNKNOWN no erro (`charge-creation-worker.ts:160-172`). As variáveis `CHARGE_MAX_ATTEMPTS` e `CHARGE_CLAIM_STALE_MS` foram removidas. Boleto em UNKNOWN nunca vira FAILED nem é reconciliado. Antes havia até 5 tentativas e depois FAILED. Não sei se a staging usa o modo assíncrono.

## I4. Toda gravação de pagamento ou assinatura passa a depender da captura financeira completa da fonte, na mesma transação (média: depende dos dados)

`payment.repository.ts:63-163` (e o repositório de assinaturas) passou a usar `DrizzleFinancialSourceJournal.transact` (`financial-source-journal.ts:67-110`), com `lock_timeout` de 1,5 s, `statement_timeout` de 5 s e `capture()` de todos os filhos PAID/REFUNDED da assinatura. Validações que falham fechadas abortam o `markPaid` ou a renovação:
- `:474`: pagamento com status `AUTHORIZED` → "Situação financeira legada não suportada";
- `:376-382,436-442`: filho com `consumer_id`, `provider`, moeda ou `purchaseContractId/Hash` diferentes da assinatura-pai;
- `:525-540`: `refundOperation` incoerente com o status (por exemplo `SUCCEEDED` com status PAID);
- `readSubscriptionCycleAccess` ou `readRefundOperation` com formato antigo inválido.

**Cenário**: um registro histórico com qualquer uma dessas anomalias impede que o webhook marque PAID ou que a renovação seja gravada. O erro volta, a reentrega se repete e o cliente não recebe acesso.

Recomendo consultas read-only na staging antes do deploy: `status='AUTHORIZED'`, filhos com consumer/provider/currency/contrato divergentes, `refundOperation.state` versus status. Além disso, cada gravação de uma fonte legada passa a publicar `entitlement_source.changed`. O handler entrega sem olhar `subscribedEvents` (`payment-event-handlers.ts:68-80`) e a entrega é "durável", nunca vira DEAD (`webhook-delivery-worker.ts:99-104,155-160`). No members, a fila marca a fonte como retry `ORIGINAL_REQUIRED` (`financial-source-notification.worker.ts:44-47`; o funil devolve `original-required` em `accepted-purchase-financial-recovery.ts:75`) até o limite de tentativas, com uma chamada members→gateway→funil→payments por tentativa. É carga e ruído para todo pagamento legado.

## I5. Os índices únicos novos podem falhar a migration se a staging tiver duplicatas (média)

`payments 0038:101,106` troca os índices não únicos `payments_provider_payment_idx` e `subscriptions_provider_sub_idx` por `UNIQUE (provider, provider_payment_id)` e `UNIQUE (provider, provider_subscription_id)`, sem pré-checagem e sem `CONCURRENTLY`. Se a staging tiver duas linhas com a mesma cobrança, por exemplo um ciclo recriado por recuperação ou corrida antiga (o código base tinha um caminho explícito de "corrida: a unique barrou um 2º insert"), o `db:migrate` do preDeploy falha. Conferir antes com `select provider, provider_payment_id, count(*) ... having count(*)>1` (e o equivalente para assinaturas).

## I6. Um webhook Pix com item sem `txid` (ou fora do formato) recusa o lote inteiro (média: depende do payload da Efí)

`payments/src/interfaces/http/routes/webhooks.routes.ts:97-116`: antes, itens sem `txid` eram ignorados. Agora `else throw ValidationError` (linha 113) e `validateProviderPixBatch` (`provider-pix-receipt.ts`) exige `^[a-zA-Z0-9]{26,35}$`. Pelo que entendo do contrato da Efí, um Pix recebido na chave sem cobrança vem sem `txid`; nesse caso a notificação inteira volta 400 e os itens válidos do mesmo lote se perdem até a reconciliação (atraso de cerca de 2 min). Não verifiquei o payload real. Também não há limite de retentativas para txid desconhecido (`handle-provider-webhook.service.ts:75-78` devolve RETRY `SOURCE_MISSING`).

---

## M1. O funil agora responde 502 em loop quando o lead não tem `buyerUserId` (alta, caso raro)

`funnel/src/server/webhook.ts:429-430` (primeira compra) e `members-grant.ts:205` (renovação): antes ignorava e respondia 200; agora responde 502. Na renovação de assinatura a entrega do payments é durável (`webhook-delivery-worker.ts`), então são retentativas de hora em hora sem fim. Acontece, por exemplo, com lead sem e-mail, em que `fulfillPaidLead` retorna sem registrar o comprador.

## M2. Consumidor sem `webhook_url` passa a ter retentativas eternas de eventos financeiros (alta, impacto depende dos consumidores cadastrados)

`webhook-delivery-worker.ts:110-113`: antes ia para DEAD; agora, quando a entrega é `durable` (todo `entitlement_source.changed`), lança e reagenda. Qualquer consumidor de payments sem URL (scripts ou testes) que crie pagamento acumula entregas pendentes para sempre.

---

## O que conferi e está correto (sem achado)
- Triggers de members 0250 (`financial_entitlement_writer_guard`) só se aplicam a fontes com cabeça financeira. Revogação, expiração natural e exclusão de conta legadas seguem permitidas.
- Funil 0032-0036: as linhas antigas de `lead_payments` só recebem INSERT `ON CONFLICT DO NOTHING` no código atual da branch e da staging. A trigger permite o `SET NULL` em cascata.
- payments 0040: linhas com `provider_creation` NULL passam, e a adoção de fila legada segue PREPARED→EXECUTING.
- O cancelamento de assinatura e o `subscription.canceled` do funil não mudaram de semântica no que li.
- Rotas novas do gateway: as de financial-source/recovery/refresh são HMAC, com `allowedConsumers` restrito (funnel ou members). `creation-review` GET é para TEAM_ROLES, o recheck para TEAM_ADMIN_ROLES com auditoria. O payments recusa impersonação no recheck.
- A idempotência de webhooks de assinatura continua por `eventId` da inbox. O mismatch de valor deixou de consumir o dedupe de propósito.
