# CLAUDE.md — @sistemazero/payments

## `payment.refunded` diz qual ciclo foi estornado (decisão 5, 24/12/2026)

O evento do estorno TOTAL leva, além de `paymentId` e `consumerId`, `subscriptionId` (ou `null`),
`refundedAt` e, quando o pagamento tem, o `cycleAccess` conferido do ciclo. O funil usa isso para
revogar só o que aquele pagamento concedeu (`tests/application/refund-event-payload.test.ts`).
O evento leva também `cause`: `refund` (o estorno do Admin) ou `chargeback` (abaixo).

**Chargeback (MP-13, 28/12/2026).** Na Efí, `contested` é um status FINAL da cobrança paga ("não sai
mais desse status a não ser para outro status também final"): o dinheiro saiu. O mapeador devolve
`CONTESTED` (antes, `FAILED`, que num pagamento `PAID` não mudava nada). A notificação de cobrança
avulsa e a de ciclo de assinatura chamam `RecordChargebackService`, que relê a prova ESTRITA
(`getCardRefund`: mesmo `charge_id`, total inteiro igual ao pago, status `CONTESTED`) e chama
`PaymentAggregate.recordChargeback`: PAID → REFUNDED com `metadata.chargeback` e `refundedAt`, e o
mesmo `payment.refunded` (`cause: 'chargeback'`, com o `cycleAccess` do ciclo) no mesmo CAS/outbox. O
funil revoga pelo caminho do estorno e o fiscal trata a nota como no estorno. Idempotente (já
REFUNDED: `unchanged`). Vai para a conferência, SEM mudar o status (`metadata.chargebackReview`,
log `payment.chargeback.review`), quando há estorno nosso sem desfecho (`REFUND_IN_FLIGHT`) ou
crédito financiado pelo pagamento não devolvido (`CREDIT_LINKED`). Pendente/nunca visto pago e
contestado: `FAILED`, sem aviso de estorno. A cobrança contestada não entra na regularização
(`recovery-source`). `chargeback`/`chargebackReview` são reservados ao sistema e saem da leitura
pública; o Admin vê os dois. Prova: `tests/application/chargeback.test.ts` e os casos MP-13 de
`subscription.test.ts`; o contrato até o funil em `funnel/tests/integration/chargeback-gateway-contract.test.ts`.
O estorno feito direto no painel da Efí (status `refunded` num pagamento `PAID` sem operação nossa)
continua só registrado (`no_op`).

## A cobrança da família (16/12/2026, Mesa da família, lote 6)

Qualquer adulto CONFIRMADO e ATUAL vê a assinatura do pacote e o histórico e pausa ou cancela a
RENOVAÇÃO; trocar o cartão e cobrança nova seguem só com quem paga (`manage_billing`). A família
vem SEMPRE do Auth (`billing_view_scope`, cliente `infrastructure/gateways/family-billing.client.ts`
pela borda, HMAC `payments`), nunca do corpo nem da query. Serviço:
`application/family-billing/family-billing.service.ts`; domínio `domain/family-billing/`.
- **Rotas** (antes do `/:id`; sessão própria do adulto: perfil, suporte, desktop e Kids = 403;
  `x-auth-user-id` uuid): `GET /payments/my/family-subscriptions` → `{items (MySubscriptionView +
  payerFirstName, isMine, canManageCard), adults[{firstName, isYou}], principalFirstName,
  callerCanManageBilling}`; `POST …/:id/pause` `{reminderDays: 30|60}`; `DELETE …/:id`
  `{reason?}`; `GET /payments/my/family-payments` (`limit`, `offset`, `kind`). Outra família ou
  assinatura comum = 404; ex-membro = 403 `FAMILY_BILLING_SCOPE_REQUIRED`; Auth fora = 503
  `FAMILY_BILLING_UNAVAILABLE`. Na borda, as duas leituras têm 30 por minuto por usuário. Os
  serviços de sempre ganharam `executeForFamily` (o registro guarda a conta real do adulto,
  origem `CUSTOMER`).
- **Quem paga saiu da família:** a assinatura com `metadata.familyId` da família continua visível e
  pausável/cancelável, mas com `card: null` e `payerFirstName: null` (o pagador precisa ser adulto
  ATUAL, conferido pelos contatos do Auth).
- **Uma ação só** (migration `0043_friendly_the_professor`, tabela `family_subscription_actions`,
  PK na assinatura, CHECK pause/cancel, `reminder_days` e `notices_enqueued_at`): a primeira ação
  aceita vence (`INSERT … ON CONFLICT DO NOTHING`); a outra recebe 409
  `FAMILY_SUBSCRIPTION_ACTION_TAKEN`, a mesma repete idempotente. A trava sai se o pedido falhar
  antes de ser gravado. Vale também nas rotas `my` antigas quando a assinatura é do pedido
  familiar (`guardMyAction`).
- **Aviso aos adultos, durável** (tabela `family_subscription_notices`, um registro por
  assinatura + conta, estados PENDING/SENT/SKIPPED/FAILED, tentativas, próximo horário e posse):
  depois do aceite, o pedido grava um aviso por adulto atual (`enqueue`, só para a ação gravada na
  trava) e acorda o `FamilySubscriptionNoticeWorker` (60 s, lote 20, posse 60 s, `FOR UPDATE SKIP
  LOCKED`). O `FamilySubscriptionNoticeService.process` lê e-mail e primeiro nome no Auth na hora
  (`/auth/internal/users/emails`) e manda os modelos `family-subscription-paused`/`-canceled` com a
  chave `<modelo>:<assinatura>:<conta>` (reenviar não duplica), `quem` = "Você" ou o primeiro nome
  de quem pediu primeiro. Falha espera 1 min, 5 min, 15 min, 1 h, 6 h, 24 h e então FAILED (log
  ERROR `family_subscription.notice_failed`, só ids); conta sem e-mail = SKIPPED. Se a gravação
  falhar no pedido (Auth ou banco fora), a varredura (`FamilySubscriptionNoticeSweeper`) grava
  depois de 2 min a ação aceita sem aviso (até 30 dias), com os adultos atuais da família de quem
  pediu (outra família: sem aviso). Liga com `GATEWAY_URL`, `PAYMENTS_HMAC_SECRET` e
  `RECOVERY_ADULT_BILLING_URL` (o link); sem eles, aviso no boot e nada sai.
- **Login recente** (`interfaces/http/recent-guardian.ts`): pausar e cancelar (família e `my`), `POST
  card-intents` e `POST retry-intents` pedem `x-auth-regular-session-id` + `x-auth-session-auth-time`
  dos últimos 15 min; sem isso, 403 `PARENT_REAUTH_REQUIRED` com `maxAgeSeconds: 900` no envelope.
  Pela família vale também a hora do AUTH: a leitura do escopo leva o `regularSessionId` e o Auth
  devolve `session.authenticatedAt` da sessão viva desta conta (morta, de outra conta, 0 ou mais
  de 15 min = o mesmo 403). As rotas `my` antigas seguem só com o cabeçalho.
- **Histórico da família** (`listPayments` → `ListMyPaymentsService.executeForFamily`,
  `DrizzlePaymentMyReadRepository.listForFamily`): as compras de quem vê (e-mail da sessão) vêm
  completas, como em "minhas compras", com `kind`, `payerFirstName` e `isMine: true`; as do OUTRO
  adulto atual só quando são da família (`metadata.familyId` desta família, ou o ciclo/pedido de
  uma assinatura do pacote desta família por `subscription_id` ou `familyOrderId`) e na visão
  mínima `{id, status, method, amountInCents, createdAt, paidAt, kind, payerFirstName, offerId,
  isMine: false}`: nada de Pix, boleto, cartão, descrição nem metadata. Compra pessoal do outro
  adulto não aparece. `GET /payments/my` aceita `kind` e todo item ganhou `kind`
  (`paymentKindOf`, repetido no SQL `paymentKindSql`); `scope` não existe mais ali.
- **Cache curto** (`cacheFamilyBillingReads`, 5 s, 1000 entradas): escopo por conta e contatos por
  conjunto de contas, para as leituras da tela não esgotarem o balde do consumidor `payments` no
  Gateway. Leitura com a sessão regular (pausar, cancelar) nunca usa o cache; erro não fica
  guardado. A varredura dos avisos lê sem cache.
- **Índices de tabela grande** (`payments_customer_email_created_idx` em `(lower(customer->>'email'),
  created_at)` e o parcial `subscriptions_family_order_family_idx`): estão no `schema.ts` e no
  snapshot, mas NÃO no SQL da 0043. O `db:migrate` agora é `scripts/migrate.ts` (molde do Auth:
  trava de implantação `payments-deployment-migrations-v1`, migrations do Drizzle no mesmo journal
  e depois `scripts/online-indexes.ts`, com `CREATE INDEX CONCURRENTLY IF NOT EXISTS` fora de
  transação; índice inválido é apagado e refeito, mesmo nome com outra definição para o deploy).
  Índice novo de tabela grande: tirar do SQL gerado e pôr na lista `PAYMENTS_ONLINE_INDEXES`.
- Rollout: Auth e Gateway antes do Payments; Messaging (seed) antes de ligar os avisos; o Família
  depois (a tela precisa tratar `card: null` e o item mínimo do histórico). Testes:
  `tests/application/family-billing.test.ts`, `tests/unit/family-billing-client.test.ts`,
  `tests/unit/payment-kind.test.ts`, o caso "login recente" em `tests/integration/http-server.test.ts`
  e `tests/db/family-billing.test.ts` (banco real: migration, índices online, escopo, corrida da
  trava, avisos com posse, histórico da família e `kind` do SQL).

## Valor recorrente da base mensal: a extra entra na mensalidade (proposta Família, 04/12/2026)

`POST /payments/subscriptions/:id/recurring-amount` `{key, amountCents, itemName}` (só o funil pela
borda, `payments-subscription-recurring-amount`): muda o valor das PRÓXIMAS cobranças da base
mensal ("No mensal, o próximo período cobra R$ 297 e os extras ativos pelo preço previamente
aceito"). Domínio em `domain/subscription/recurring-amount.ts`, serviço em
`application/subscription/recurring-amount.service.ts`.
- Cada mudança fica em `metadata.recurringAmountChanges` da assinatura (chave reservada: o
  reembolso recusa, o ciclo não copia, a visão não mostra). Leitor estrito: 10 campos exatos,
  chave única por consumidor, no máximo UMA aberta (`REQUESTED` ou `REVIEW`), 60 no histórico.
- Fluxo: confere operação ativa (cartão/nova tentativa/cancelamento), lê a assinatura na Efí
  (ativa, mesmo valor do agregado, próxima cobrança depois de amanhã em São Paulo, nenhuma
  PENDING, última não FAILED), grava `REQUESTED` com as cobranças conhecidas, troca os itens
  (`updateSubscriptionAmount`, estado absoluto: repetir é seguro) e lê de novo. Só confirma quando
  a Efí mostra o valor novo; aí `amount` do agregado muda e a conferência do ciclo
  (`chargeAmount`) passa a esperar o valor novo.
- Repetir a chave nunca cria outra: devolve o estado ou retoma a conferência. Mesma chave com
  outro valor/nome é 409 `RECURRING_AMOUNT_CONFLICT`; fora das condições, 409
  `RECURRING_AMOUNT_UNAVAILABLE` sem gravar nada.
- `ABANDONED` exige prova original NOT_SENT. Valor anterior observado ou tempo não provam não
  envio. `REVIEW` preserva executor UNKNOWN/ACK e impede outra mudança concorrente; mesmo valor
  sem execução nasce `CONFIRMED`. Sem prova terminal, manter conferência e acionar operação.
- Rollout: Payments antes do Funil. Testes: `tests/application/recurring-amount.test.ts`,
  `tests/unit/recurring-amount.test.ts` e o bloco "valor recorrente da base" em
  `tests/integration/http-server.test.ts`.

## A equipe fecha a mensalidade em revisão (proposta Família, 04/12/2026)

A mudança em `REVIEW` não se resolve sozinha. `RecurringAmountReviewService`
(`application/subscription/recurring-amount-review.service.ts`) + rotas
`recurring-amount-review.routes.ts` (contratos `RecurringAmountReview*` e
`RecurringAmountTeamResolutionRequestSchema` no core `commerce/family-order`):
- `GET /payments/admin/recurring-amount-review?limit=50&cursor=...` (equipe regular atual):
  páginas de até100 assinaturas em `REVIEW`, com `nextCursor` (`DrizzleRecurringAmountReviewRepository`,
  containment do jsonb; cada agregado passa pelo leitor estrito). `GET …/:id`: a mudança e a Efí lida AGORA (valor, próxima execução,
  cobranças fora das conhecidas) com `canConfirm`/`canRestore`.
- `POST …/:id/resolve` `{consumerId, key, resolution: new_amount|previous_amount, note 10..500}`
  (`requireAdminWrite`, acesso assistido e conta de responsável recusados, ator = uuid do
  `x-auth-user-id`, nunca do corpo): lê a Efí de novo e só aceita o que ela já mostra
  (`new_amount` com ACK original e Efí no valor novo; `previous_amount` com NOT_SENT original e
  Efí no anterior) e com o agregado ainda no valor anterior. UNKNOWN nunca é promovido por preço. Nenhuma escrita na Efí. Grava `TEAM_CONFIRMED` (o `amount` passa ao
  novo) ou `TEAM_RESTORED`, com `resolvedBy` e a nota da equipe; repetir a mesma resolução devolve
  o estado sem ler a Efí; a outra é 409. Efí fora → 409 `RECURRING_AMOUNT_UNAVAILABLE`.
- O recibo do funil continua com quatro estados: `TEAM_CONFIRMED` → `confirmed`,
  `TEAM_RESTORED` → `abandoned` (o funil pede de novo com outra chave).
- Leitor: os estados da equipe têm 12 campos (`resolvedBy` uuid, nota obrigatória, execução
  `ACKNOWLEDGED` para TEAM_CONFIRMED ou `NOT_SENT` para TEAM_RESTORED); recibos históricos
  incompatíveis exigem inventário e disposição operacional protegida, sem backfill inventado.
- ⚠️ Rollout: **Payments antes de qualquer leitor novo** e sem voltar a versão depois que a equipe
  fechar uma revisão: um Payments antigo recusa o registro de 12 campos (falha fechado na assinatura
  inteira). Borda: `payments-admin-recurring-amount-review[-detail|-resolve]`.
- Testes: `tests/application/recurring-amount-review.test.ts`, os casos da equipe em
  `tests/unit/recurring-amount.test.ts` e "mensalidade em revisão" em
  `tests/integration/http-server.test.ts`.

## Revisão Família — crédito e pausa (04/12/2026)

- Payments0040/0041 projetam apenas chaves imutáveis de claim/operação→pagamento, na MESMA TX
  do CAS/outbox. Recibo/estado/valor ficam no agregado; consultar também o histórico. Backfill
  ambíguo aborta e writer antigo sem projeção falha no COMMIT. Não apagar chave para liberar crédito.
- Ausência de cobrança, qualquer que seja a idade, e FAILED recuperável de assinatura não
  liberam reserva. A primeira mensalidade exige fonte PAID sem estorno ativo em cada rechecagem;
  assinatura já criada mantém replay. Fonte do curso estornada após APPLIED exige conferência
  do pedido ligado; não gera dívida/estorno da base automaticamente.
- A primeira cobrança com crédito usa o consumidor FINANCEIRO autenticado (inclusive Gateway
  re-assinante), não o nome lógico `funnel`. Ownership/exato pedido/charge/key/valor/prazo vêm
  da reserva iniciada. O Gateway continua limitando as rotas do crédito ao Funnel na borda.
- Devoluções parciais não recusadas impedem oferecer/reservar crédito integral do curso ou
  troca de plano. PAID sozinho não comprova dinheiro disponível. Rechecagens mantêm a cerca.
- Retomada da devolução parcial compara valor E motivo mesmo após perder CAS; chave do
  vencedor não autoriza outro comando. Repetição exata consulta, nunca reenvia o PUT.
- O histórico interno de compras expõe `hasFamilyBase` factual sem offerId fiscal genérico.
  Campo ausente/legado ou histórico truncado não é prova de primeira assinatura.
- Retry da pausa mantém `pausedFrom` original; trocar30/60 usa a mesma âncora. A revisão do
  retorno factual (FAM-24) consulta a família/pedidos/funding; email+assinatura avulsa não é base.


## Devolução parcial por componente (proposta Família, 04/12/2026)

"Na saída antecipada do anual, encerrar os componentes vinculados e devolver individualmente a
parcela cabível." `POST /payments/partial-refunds` (só o funil, `PartialRefundCommandSchema`:
`paymentId`, `key`, `amountCents`, `reason`) devolve PARTE de um pagamento Pix pago. Cada
devolução mora no próprio pagamento (`metadata.partialRefunds`, chave reservada; leitor estrito
`readPartialRefunds` com 15 campos) e segue a disciplina do estorno integral: execução
identificada durável ANTES do PUT, 2xx só prova a solicitação, liquidação pela consulta da
devolução pelo id com o valor conferido (`getPixRefund`), resposta perdida fica `UNKNOWN` e a
mesma chave nunca reenvia (consulta). Regras do agregado (`requestPartialRefund`): mesma chave
com outro valor/motivo → 409; só PAID, só Pix com txid (cartão → 422
`PARTIAL_REFUND_NOT_SUPPORTED`: a consulta disponível só mostra a cobrança inteira, sem prova
do valor devolvido); uma em andamento por vez; até 20; a soma das não recusadas nunca passa do
pago; não convive com estorno integral em andamento nem com crédito (troca de plano ou curso)
vivo. Depois de qualquer devolução parcial, o estorno integral recusa
(`PARTIAL_REFUND_CONFLICT`): devolveria de novo o que já saiu.

**Evento `payment.partially_refunded` (05/12/2026).** Quando uma devolução parcial LIQUIDA
(`observePartialRefund` → `SUCCEEDED`), o agregado emite `PaymentPartiallyRefundedEvent` no outbox
da mesma transação: `{paymentId, consumerId, partialRefundId, amountInCents (desta devolução),
settledRefundedInCents (soma liquidada), paidAmountInCents, completedAt}`, valores em string. O
fan-out (`registerPaymentEventHandlers`) usa o dedup `<paymentId>:partial:<refundId>` (uma entrega
por devolução e consumidor) e envia a quem assina `payment.partially_refunded` **ou**
`payment.refunded` (`alsoSubscribedTo`): os consumidores já registrados com `payment.refunded`
(fiscal, referrals, funil) recebem sem rodar de novo o seed, que rotacionaria o segredo. Quem não
trata o evento responde ok. A leitura interna e a do Admin trazem
`partialRefundedAmountInCents` (soma liquidada, string); os consumidores leem o total dali, nunca
somam payloads, então ordem e repetição não importam. Quem consome: referrals (bônus proporcional)
e fiscal (nota pelo valor líquido). As leituras de negócio já descontam a parcial liquidada
(`settledRefundsSql`). ⚠️ Deploy: Payments ANTES de referrals e fiscal (os dois leem o campo novo;
ausente vale zero).

## Crédito do curso avulso: reserva no pagamento do curso (proposta Família, 04/12/2026)

A reserva mora no PRÓPRIO pagamento do curso, em `metadata.courseCredit` (+ `courseCreditHistory`
com as devolvidas), como a da troca de plano: reservar, iniciar, aplicar, devolver e estornar
disputam o mesmo CAS da linha. Domínio `domain/payment/course-credit-claim.ts` (leitor estrito,
estados RESERVED → EXECUTING → APPLIED | RELEASED), métodos no `PaymentAggregate`, serviço
`application/course-credit/course-credit.service.ts`, porta `course-credit-lookup.port.ts` e
`DrizzleCourseCreditLookup`. Contrato no core (`CourseCredit*Schema`, `family-commerce`).
- **Rotas** (só o consumidor autenticado, pela borda só o `funnel`; `private, no-store`; corpo
  fora do contrato → 400): `POST /payments/course-credits/sources` (fatos de até 50 pagamentos
  do próprio consumidor e das contas pedidas: titular, valor pago, liquidado, estornado e a
  reserva viva), `POST /payments/course-credits` (reservar; 201 criou, 200 repetição da mesma
  operação), `POST …/:id/start` (`targets` = chave de idempotência + `chargeId` das cobranças do
  pedido), `POST …/:id/apply` (`zeroCharge`), `POST …/:id/release`.
- **O que o Payments confere**: pagamento PAID, sem estorno ativo, não é de assinatura, titular em
  `metadata.accountUserId` (sem ele: recusa, pendência das compras antigas), valor até o pago e
  sem reserva de troca de plano viva (e vice-versa). Prazo do curso, adultos, primeira assinatura
  e base cotada são do funil (Members, Auth, cotação).
- **Aplicar**: sem cobrança, `zeroCharge: true` direto da reserva; com cobrança, só EXECUTING e
  cada chave com pagamento PAID deste pedido (`metadata.familyOrderId` e `chargeId` conferidos).
- **Devolver**: da reserva, `BEFORE_TARGET_EXECUTION`; depois de iniciar, só com prova
  (`TARGETS_UNPAID`): cada cobrança terminal sem pagamento (FAILED avulsa, EXPIRED ou CANCELED).
  Ausente, PENDING ou FAILED de assinatura recuperável → 503 `COURSE_CREDIT_RELEASE_PENDING`;
  paga → 409. Tempo decorrido não é prova de não execução: nunca liberar pela idade da tentativa.
  Aplicado nunca volta por aqui.
- **Primeira mensalidade com o crédito** (passo 6): `POST /subscriptions` aceita `courseCreditId`
  (uuid). `CourseCreditFirstChargeGuard` (`application/create-subscription/course-credit-first-charge.ts`)
  roda ANTES de qualquer efeito: num pedido da família (`metadata.familyOrderId`), primeira
  cobrança reduzida sem `planChangeCredit` exige o `courseCreditId` (400); com ele, só o consumidor
  `funnel`, com `orderId`/`chargeId` na metadata e `firstChargeAmountInCents`. A reserva precisa
  estar EXECUTING, do mesmo consumidor e pedido, com `{idempotencyKey, chargeId}` desta assinatura
  entre os alvos, crédito exato (`amountInCents − firstChargeAmountInCents`) e dentro de
  `COURSE_CREDIT_CHARGE_AUTHORITY_MS` (60 s; o funil despacha logo depois de iniciar) desde
  o início (`courseCreditAuthorizesCharge`, domínio). Fora disso → 409 `COURSE_CREDIT_CONFLICT`,
  "Nenhuma cobrança foi feita". A mesma conferência é o `assertAuthority` do
  `FirstChargeSetupService` (antes de preparar e antes de ativar na Efí). As seguintes cobram o
  preço cheio (fluxo do cupom na primeira cobrança).
- **Aplicar/devolver com assinatura**: `CourseCreditService.targetPayment` cai, sem pagamento pela
  chave do pedido, na assinatura da chave de idempotência (`metadata.familyOrderId` e `chargeId`
  conferidos, divergência → conflito) e acha a primeira cobrança pela chave sintética
  `sub:<id>:charge:<chargeId da origem confirmada>`. Teste: `tests/application/course-credit-first-charge.test.ts`.
- Rollout: **Payments antes de Funnel**. O corpo de `POST /subscriptions` não é estrito: um Payments
  antigo descartaria o `courseCreditId` e cobraria a primeira mensalidade reduzida sem conferir a reserva.
- **Estorno do curso** ("Estorno do avulso invalida crédito ainda não usado. Se já houve uso,
  vincular os pedidos para conciliação… sem criar cobrança automática de surpresa"): reserva não
  usada é devolvida no mesmo CAS (`SOURCE_REFUNDED`); iniciada (pedido em andamento) →
  `COURSE_CREDIT_IN_USE` (409, espera). **Aplicada** (passo 8) só com a conferência da equipe:
  `POST /payments/admin/payments/:id/refund` aceita o corpo OPCIONAL e estrito
  `{courseCreditAcknowledgment: {claimId, orderId}}` (sem corpo = o estorno de sempre; corpo fora
  do contrato → 400). Sem ela → 409 `COURSE_CREDIT_REFUND_ACK_REQUIRED`; reserva ou pedido
  diferentes do que a tela mostrou (ou conferência sem crédito aplicado) → 409
  `COURSE_CREDIT_CONFLICT`. O ator vem do `x-auth-user-id` e acesso assistido
  (`x-auth-impersonator-id`) é recusado (403). `PaymentAggregate.requestRefund(now, ack)` grava
  `metadata.courseCreditRefundAcknowledgment` `{claimId, orderId, familyId, amountInCents,
  actorId, acknowledgedAt}` NO MESMO CAS da operação de estorno, conferido pelo leitor estrito
  ANTES de gravar (ator fora do registro → 400, nada gravado). A reserva continua APPLIED (o
  desconto aconteceu) e nenhuma cobrança nasce daqui: o pedido ligado fica para a conciliação.
  `AdminPaymentView.courseCredit` (`id`, `orderId`, `familyId`, `buyerAccountId`,
  `amountInCents`, `state`, `refundAcknowledgment`) leva isso ao Admin. Borda:
  `payments-admin-refund` ganhou `maxBodyBytes: 1024`.
- **Banco** (migration `0039_bizarre_abomination`, só três índices únicos parciais em `payments`):
  id da reserva, (consumidor, operação) e **uma reserva viva por família** (`state <> 'RELEASED'`).
  A recusa do índice da família vira `COURSE_CREDIT_FAMILY_TAKEN` (409).
- `courseCredit*` (incl. `courseCreditRefundAcknowledgment`) é reservado ao sistema
  (`assertRefundMetadataNotSupplied`) e sai das leituras públicas (`payment-view.ts`).
- Provas: `tests/application/course-credit.test.ts` (inclui o estorno do curso já usado: sem
  conferência, tela velha, ator inválido e a conferência gravada), `tests/db/course-credit.test.ts`
  (duas abas no mesmo curso, uma família um crédito, repetição pelo índice) e o bloco "crédito do
  curso avulso" de `tests/integration/http-server.test.ts` (rota do estorno com e sem corpo,
  corpo extra, acesso assistido, sem ator, tela velha).

## Pausa mensal da família (proposta Família, 04/12/2026)

"Pausa mensal: cancelar a próxima renovação e oferecer lembrete em 30 ou 60 dias, sem reativação
automática." Não existe estado PAUSED: a pausa é o MESMO `CancelSubscriptionService.executeForEmail`
(origem `CUSTOMER`, o acesso segue até o fim pago) mais um lembrete guardado.
- **Rota** `POST /payments/my/subscriptions/:id/pause` `{reminderDays: 30|60}` (estrito; borda
  `payments-my-subscription-pause`, 1 KB). Exige `x-auth-user-id` (o ator do lembrete). Resposta
  `{subscription, reminder: {days, remindAt}}`. 409 `SUBSCRIPTION_PAUSE_UNAVAILABLE` fora do mensal
  familiar ativo (`isPausableSubscription`: ciclo mensal + origem familiar + base canônica);
  409 `SUBSCRIPTION_CANCELLATION_PENDING` quando a operadora ainda não confirmou (o lembrete JÁ
  ficou guardado). Pausa sem lembrete é o cancelamento comum.
- **`PauseSubscriptionService`** (`application/subscription-pause`): escopa pelo e-mail, cancela,
  lê o fim pago (`billing.readForSubscriptions(...).paidPeriod.endsAt`) e grava o lembrete por
  `familyPauseReminderAt` (core). Só grava depois de o cancelamento ser aceito (concluído ou
  pendente na operadora). `MySubscriptionView.pause = {available, reminder}` (a lista lê os
  lembretes PENDING em lote: `ListMySubscriptionsService`, 5º argumento opcional).
- **Tabela** `subscription_pause_reminders` (migration gerada `0038_overrated_newton_destine`: só a
  tabela, a FK em cascata e o índice parcial `next_attempt_at` where PENDING). Uma linha por
  assinatura; pedir de novo só troca os dias enquanto PENDING, sem tentativas e sem posse viva.
  CHECKs de dias, estado, motivo, datas, tentativas e resolução.
- **Envio** (`SendPauseReminderService` + `PauseReminderWorker`, 300 s, lote 10, posse 120 s,
  `FOR UPDATE SKIP LOCKED`): só manda com a assinatura CANCELED/EXPIRED e prova privada atual de
  ausência de outra base financiada da MESMA família. Inclui anual à vista, mês por crédito,
  entrega pendente e cortes antecipados; assinatura avulsa de biblioteca não é base. Inventário
  completo, família qualificada e janela original de2s são obrigatórios; legado sem familyId
  ou fonte incerta fica WAIT. `not_active` de saída não comprova corte de acesso.
  Cancelamento ainda pendente espera 1 h sem contar
  tentativa; falhas 15 min / 1 h / 6 h / 24 h e então FAILED. Messaging `family-pause-reminder`
  (`nome`, `dias`, `link`), idempotência `pause-reminder:<assinatura>`. O link reusa
  `RECOVERY_ADULT_BILLING_URL` (validado no construtor); sem Messaging ou sem essa URL o worker
  não sobe (aviso no boot) e os lembretes esperam. Resultado gravado só com a posse
  (`ConcurrencyConflictError` `pause-reminder:<id>`).
- Testes: `tests/unit/subscription-pause.test.ts` e o opt-in `tests/db/subscription-pause-reminders.test.ts`
  (`DATABASE_URL` local; rodado num Postgres 16 descartável em 04/12/2026).

## `subscription.canceled` diz quem pediu (proposta Família, 04/12/2026)

`SubscriptionCanceledEvent` leva `cancellationOrigin` (a origem do registro confirmado: `CUSTOMER`,
`ADMIN`, `CONSUMER`, `PLAN_CHANGE`, `NONPAYMENT`, `EXTERNAL`). O funil tira a carência da família
só nas origens de pedido (`subscriptionEndedByRequest`, Core): "Cancelar o mensal: acesso até o fim
do período pago". Teste: "o cancelamento diz de onde veio o pedido" em
`tests/unit/subscription-aggregate.test.ts`; o contrato com o funil é conferido em
`funnel/tests/integration/family-order-payments-contract.test.ts`.

## Carência da assinatura familiar na regularização (proposta Família, 04/12/2026)

- A assinatura com `metadata.billingAudienceSource = FAMILY_ORDER_BILLING_SOURCE` e um
  `familyOrderId` uuid (`isFamilyOrderSubscription`, `billing-audience.ts`) é do adulto
  responsável (`verifiedBillingAudience` = `adult`; o SQL da fila de revisão faz o mesmo).
- `recoveryPolicyForSubscription` (`recovery-policy.ts`) é a régua única das duas entradas
  (admissão automática e revisão histórica): na assinatura familiar o caso congela
  `familyRecoveryPolicy` (janela = carência 7, lembrete no dia 3, `program: 'family'`, versão da
  política vigente). D0 = aviso inicial, D3 = lembrete, D7 = releitura da operadora antes de
  cancelar. A revisão (`reviewed-admission.repository.ts`) compara o retrato com a mesma derivação.
- ⚠️ Não existe tentativa automática no cartão: a Efí pede `payment_token` novo e o token nunca é
  guardado. Cada tentativa é a regularização que a família confirma; resultado desconhecido é
  conciliado antes (regras da regularização, abaixo).
- Avisos: `recoveryNoticeTemplateKey` dá `recovery-family-*` quando o caso tem `program: 'family'`
  (o link continua o do público adulto). Os modelos estão no seed do Messaging.
- Teste: `tests/unit/family-recovery-policy.test.ts`.

## Leituras financeiras do Admin (revisão, 04/12/2026)

`ListPaymentsQuery.customerEmail` é igualdade normalizada antes de COUNT/LIMIT; `q` permanece
busca textual. A ficha da família usa o filtro exato, sem selecionar depois de paginar.

Conversão de avulso respeita consumidor e exclusões tanto na compra quanto na assinatura alvo.
`usedCredit` só atribui crédito ao curso com a ligação factual da compra à assinatura, validada
pelos parsers financeiros existentes. Carteira aplicada no pedido não prova qual compra gerou
seu saldo. Evidência insuficiente retorna null, mostrado como atribuição não qualificada;
nunca contar aplicação de outro pedido da mesma conta. Este recorte não altera cobranças ou razão.

## Execução financeira durável, revisão045/001 (01/12/2026)

IdempotencyStore.claimExecution CAS por consumidor/chave/hash/dono/lease válida
é obrigatório antes de processar Pay/Sub. execution_phase0032: nova reserva
unstarted; claim started; NULL legado é desconhecido. Só unstartedIN_FLIGHT
recicla/expira; COMPLETED e started duráveis. Release apenas nos ramos sem
efeito comprovado. Histórico positivo sem recibo não autoriza nova criação nem
inventar hash. Lookup histórico anterior ao claim evita marcar SELECT falho.
App56/162 +regressão30/87; SQL9/38; review independente limpo. Guia
cerca-execucao-financeira.md tem operação/corte obrigatório: não conviver com
cleanup do binário antigo em produção. Sem cobrança/produção neste recorte;
outras045 e reconciliação completa permanecem abertas.

## Crédito mínimo P1-05: emissão e saldo coerentes (01/12/2026)

Emissão da mesma referência compara valor sob a trava da conta: valor diferente
conflita; repetição legítima conserva o lançamento. `available` usa um único
SELECT para razão/reservas no mesmo snapshot, inclusive na leitura pública do
saldo, e valida centavos seguros. Dois SELECTs em READ COMMITTED misturavam o
razão anterior com reservas posteriores à aplicação, exibindo saldo inexistente.
SQL real RED3/2→GREEN5/19, com bloqueio de tabela/pg_blocking_pids e aplicação
atômica concorrente. Revisão independente limpa; reviews042. Sem DDL, emissão
por rota ou integração Efí. Razão completo/reembolsos futuros não estão aceitos.

## Estorno integral durável (revisão 001, 29/11/2026)

- A correção é de um risco herdado: o antigo bump de versão não reservava o pagamento durante o
  efeito. `PaymentAggregate.requestRefund` agora cria operação E execução na mesma gravação CAS,
  antes do POST/PUT. Não existe estado READY persistido nem engine/tabela financeira paralela.
  `metadata.refundOperation` guarda fonte, valor integral, IDs e estado; preserva o resto do
  metadata. `refundOperationHistory` conserva tentativas recusadas de forma comprovada.
- Os dois campos são reservados: entradas de pagamento/assinatura e o agregado recusam injeção;
  dado persistido malformado ou com fonte/valor alterado falha fechado, nunca vira ausência.
  `UNKNOWN` e `PENDING` conservam reserva. Só `NAO_REALIZADO` confirmado admite novo pedido
  explícito de Pix. Cartão incerto nunca tem POST reenviado automaticamente.
- Resposta de solicitação em processamento não é liquidação. Pix consulta a devolução de ID
  exato, com valor exato e `DEVOLVIDO`; cartão usa `getCardRefund` com parser estrito próprio:
  `charge_id` explícito, total inteiro, mesmo ID/valor e `REFUNDED`. O parser legado de cartão
  continua nas leituras normais, nunca serve como prova de estorno. Fonte confirmada atualiza
  operação + pagamento + `payment.refunded` no mesmo save/outbox.
- `RefundReconciliationWorker` só consulta. Usa IDs paginados por cursor estável: uma linha
  corrompida não bloqueia as seguintes, mesmo com batch 1. Reinício repete leituras, não efeitos.
  Reutiliza `RECONCILE_INTERVAL_MS/BATCH_SIZE`. Migration `0030_bright_gideon` adiciona somente
  índice parcial de operações pendentes, sem varredura de todas as vendas pagas.
- O Admin recebe a operação em listagem/detalhe/retorno do pedido; `toPaymentView` omite os dois
  JSONs reservados nas leituras públicas/self-service. O painel consulta o estado depois de
  erro/timeout e acompanha a confirmação; PAID sem operação em GET anterior ao commit não prova
  ausência de efeito. Não apagar reserva UNKNOWN para permitir nova tentativa: primeiro obter
  prova na fonte e registrar a correção auditada.
- Documentação Efí conferida: `https://dev.efipay.com.br/docs/api-cobrancas/cartao/`,
  `https://dev.efipay.com.br/docs/api-cobrancas/status/`,
  `https://dev.efipay.com.br/docs/api-pix/gestao-de-pix/` e `/docs/api-pix/status/`.
- Regressões `review009`: `tests/application/refund-operation-review009.test.ts`, casos de
  injeção em `process-payment.test.ts`/`subscription.test.ts`, `tests/unit/refund-observation.test.ts`
  e casos SQL em `tests/db/outbox-atomicity.test.ts`. Nenhuma API financeira real nos testes.

> **⚠️ Antes de QUALQUER mudança, consulte a doc ATUALIZADA via MCP do Context7**
> (`resolve-library-id` → `query-docs`) para toda lib/framework/API/CLI (Elysia, Drizzle, Zod, jose,
> Bun, SDKs de pagamento, etc.) — não confie só na memória; APIs mudam. Para **pesquisa, exploração e
> entender padrões**, use o **MCP do Octocode** em repositórios GitHub relevantes. Faça certo e
> atualizado — não "de cabeça".
>
> **💳 Efí Pay (provedor de pagamentos):** SEMPRE consulte também a documentação oficial ATUALIZADA da
> Efí antes de mexer em qualquer integração (Pix/boleto/cartão/assinaturas/credenciais/webhooks):
> **https://dev.efipay.com.br/docs/api-pix/credenciais/** (e as seções relacionadas da mesma doc).

Guia operacional para trabalhar neste package. Leia antes de editar.

## Troca de plano da família (29/11/2026, Famílias e Escolas, lote 15)

Contrato: `docs/familias-e-escolas/contratos/lote-15-planos.md` (seções 8.2 e 11.3).
- **Origem `PLAN_CHANGE`** (`cancellation-record.ts`): o funil cancela a assinatura antiga da
  família na troca de plano (depois de a nova ser paga, ou no pedido guardado). É um PEDIDO
  (`requestedAt` obrigatório) e o autor é o id da CONTA (uuid; o `restore` recusa outro formato).
  Pedido da própria família já em andamento não é trocado (o `requestCancellation` de sempre).
- **Migration `0029_plan_change_cancellation_origin`** (gerada pelo `db:generate`, `when`
  1795943637529): só o drop e add do `subscription_cancellation_audit_origin_check`, mais largo
  (as linhas antigas passam). Os outros CHECKs do audit já tratam qualquer origem fora de
  `EXTERNAL`/`SCHEDULE_COMPLETED`/`NONPAYMENT` como pedido com autor.
- **`POST /subscriptions/:id/cancel`** `{origin: 'PLAN_CHANGE', accountId, planChangeId}`
  (consumidor HMAC; na borda só o `funnel`, rota `member-checkout-subscription-cancel`):
  `CancelSubscriptionService.executeForPlanChange`, escopado pelo consumidor (404 de outro), log
  `subscription.cancellation.plan_change` com o id da troca, a conta e a assinatura (sem dado
  pessoal). Idempotente (já cancelada devolve a view); operadora sem confirmação → 409
  `SUBSCRIPTION_CANCELLATION_PENDING` (o worker de cancelamento termina). Qualquer falha sai também
  como ERROR `subscription.cancellation.plan_change_failed` (só ids e o `code`; o espelho do
  Sentry alerta: a antiga que não fecha pode renovar).
- **`GET /subscriptions/:id`** (`GetSubscriptionService`) anexa `billing` (o
  `SubscriptionBillingRepository.readForSubscriptions`) e `pendingOperation` (troca de cartão,
  nova tentativa ou cancelamento em andamento). `billing.paidCycle {paymentId, amountInCents,
  paidAt}` = a cobrança PAID com período verificado do ciclo em curso (a mesma linha do
  `paidPeriod`): o funil usa o valor PAGO no crédito da troca e o `paymentId` para notar a
  renovação no meio (`PLAN_CHANGE_STALE`). Vale também no `MySubscriptionView.billing`. Campos
  opcionais na `SubscriptionView` (a criação e o cancelamento não os trazem).
- **Assinatura agendada (melhoria possível, não usada):** o port NÃO usa `trial_days`. A Efí aceita
  `trial_days` na assinatura no cartão ("período de teste gratuito", só `credit_card`,
  https://dev.efipay.com.br/docs/api-cobrancas/assinatura; a página não dá tipo nem limites). Fica
  como possível "assinatura agendada" futura no lugar do pedido guardado, decisão da dona; mexeria
  na primeira cobrança inteira (`FirstChargeSetupService`, confirmação de 24 h, reconciliação).
- Testes: `tests/application/cancel-plan-change.test.ts`, o bloco "lote 15" em
  `tests/integration/http-server.test.ts`, `tests/unit/cancellation-record.test.ts` e, no Postgres
  (`TEST_DATABASE_URL`), `tests/db/subscription-cancellation-audit.test.ts` (o CHECK) e
  `tests/db/subscription-billing.test.ts` (o `paidCycle`).

## Entrega das renovações pagas (21/11/2026)

O limite de tentativas do `WebhookDeliveryWorker` não encerra `payment.paid` com
`subscriptionId` nem `payment.subscription_period_confirmed`. Essas entregas permanecem
PENDING, com backoff limitado a uma hora e log `webhook.renewal_delivery_pending` após o teto.
A fila é persistida; o worker relê o consumer e assina a cada tentativa. Não cria cobrança,
não estende por data inventada e conserva o mesmo delivery para deduplicação no destino.
Demais eventos conservam o teto; consumidor sem destino continua DEAD. Testes em
`tests/application/webhook-delivery.test.ts` reproduzem HTTP 401/500 após o limite e recuperação.

## O que é

Microserviço de **pagamentos/checkout** consumido por outros sistemas internos
(apenas IPs/URLs autorizados). Processa **Pix, boleto e cartão** (avulso e
recorrente) via **Efí Pay**. Runtime: **Bun**. Linguagem: **TypeScript (ESM)**.

> Estado atual: **Pix e boleto** funcionando ponta a ponta (criar cobrança →
> webhook/notificação → evento `payment.paid`), validados com cobrança real no
> sandbox. **Cartão** (avulso) e **assinaturas de cartão** (recorrência via
> Cobranças Efí) também implementados — domínio + aplicação + rotas
> (`POST/GET/DELETE /subscriptions`). **Assinaturas VERIFICADAS em sandbox
> (13/07/2026):** plano + `one-step` (ACTIVE + 1ª cobrança) + detalhe + cancelamento
> ponta a ponta — ver §Recorrência. **Pix Automático** (recorrência Pix nativa) é o
> próximo passo.

## Arquitetura (DDD + Hexagonal)

Regra de dependência aponta **sempre para dentro**. O domínio não conhece
Elysia, Drizzle nem a Efí.

```
src/
├── domain/          # núcleo puro (SEM framework)
│   ├── shared/         # AggregateRoot, Entity, ValueObject, DomainEvent, Result, DomainError
│   ├── value-objects/  # money, document (CPF/CNPJ), customer, idempotency-key, payment-method
│   ├── payment/        # payment.aggregate (máquina de estados) + status/events/errors
│   ├── subscription/   # subscription.aggregate (recorrência via cartão) + status/events/errors
│   └── ports/          # interfaces: payment-gateway, *-repository, subscription-plan-registry, outbox, idempotency-store, webhook-inbox
├── application/     # casos de uso: process-payment, get-payment, handle-provider-webhook
│   ├── event-handlers/ · mappers/payment-view
├── infrastructure/  # adapters (implementam os ports)
│   ├── config/env      # validação de env com Zod (fail-fast no boot)
│   ├── security/       # hmac, hash, ip (CIDR)
│   ├── persistence/drizzle/  # schema, db, repositórios, migrations
│   ├── gateways/efi/   # certificate, efi.client (nativo!), efi.gateway, efi.mapper, efi.errors
│   ├── events/ · outbox/ · logging/
├── interfaces/http/ # Elysia: server, routes/, auth, error-handler, raw-body, dtos
├── composition-root.ts  # injeção de dependências (ÚNICO lugar que instancia adapters)
└── index.ts             # entrypoint (loadEnv → createApplication → start)
scripts/             # ferramentas de operação (ver "Scripts")
tests/               # unit/ · application/ · integration/ · fakes/
```

## Comandos (rode de dentro de `packages/payments`)

| Comando | O quê |
|---------|-------|
| `bun run dev` | sobe o servidor com watch |
| `bun run start` | sobe o servidor |
| `bun run typecheck` | `tsc --noEmit` (cobre `src`, `tests`, `scripts`) |
| `bun test` | testes (unit + app com fakes + integração via `app.handle` + `tests/db/` contra Postgres real — estes PULAM sem banco na :5433) |
| `bun run db:generate` | gera migration SQL a partir do `schema.ts` |
| `bun run db:migrate` | aplica migrations |
| `bun run db:seed --id <id> --cidrs "ip/32,..." [--webhook-url <url>]` | cadastra/atualiza um consumidor (imprime o HMAC secret); `--webhook-url` define o destino dos webhooks de saída |
| `bun run pix:key` | cria/lista chave Pix aleatória (EVP) na Efí |
| `bun run boleto:create` | cria uma cobrança de boleto no sandbox (teste) |
| `bun run card:create --token <payment_token>` | cria uma cobrança de cartão avulso no sandbox (teste) |
| `bun run subscription:create --token <payment_token> [--detail] [--cancel]` | cria/consulta/cancela uma assinatura de cartão (sandbox) |
| `bun run webhook:register --url https://<dominio>/webhooks/efi` | registra o webhook (skip mTLS por padrão) |
| `bun run call-example` | cliente de teste: assina (HMAC) e dispara `POST /payments` |

**Sempre** rode `bun run typecheck` e `bun test` antes de concluir uma mudança.

## ⚠️ Armadilhas (leia com atenção)

1. **Efí + Bun = NÃO use o SDK oficial.** O `sdk-node-apis-efi` faz mTLS com o
   `.p12` (pfx) num `https.Agent`, que o Bun não suporta → `ECONNRESET` em toda
   chamada. Usamos um **cliente nativo** (`infrastructure/gateways/efi/efi.client.ts`)
   com `fetch` + `tls: { cert, key }` (PEM). O `.p12` é convertido em PEM na
   memória no boot por `node-forge` (`certificate.ts`). **Não reintroduza o SDK.**
   **Efí FRIA é cara** (mTLS + OAuth ~15-16s sob Bun → era a causa dos 502 do 1º
   Pix): o boot faz `warmUp()` dos clients (best-effort) e um **re-warm periódico
   do token Pix** (`EFI_TOKEN_REWARM_INTERVAL_MS` = 45min; só o Pix — o da API
   Cobranças não usa mTLS e o token vive ~600s). Ver `composition-root.ts`.
   **Budget TOTAL de retry** (`EFI_TOTAL_RETRY_BUDGET_MS` = 30s): o timeout
   (`EFI_REQUEST_TIMEOUT_MS` = 20s) é POR TENTATIVA — sem o budget, o pior caso
   de uma chamada idempotente re-tentada era (3+1)×20s + backoff ≈ 86s, acima do
   timeout do gateway (35s) E do TTL de idempotência. O `withRetry` (`http.ts`)
   só re-tenta se a próxima tentativa couber INTEIRA no budget; a 1ª tentativa
   sempre roda. O boot valida `budget >= timeout` e `TTL*1000 >= budget + 10s`.

2. **Corpo bruto (raw body) é sagrado.** A assinatura HMAC e o hash de
   idempotência usam o texto EXATO do corpo. Ele é capturado no `onParse`
   (`server.ts`) num `WeakMap` (`raw-body.ts`) e lido via `getRawBody`. Não
   troque o parser nem reserialize o corpo.

3. **Transactional outbox.** `DrizzlePaymentRepository.save` grava o agregado **e**
   os eventos de domínio no `outbox` na MESMA transação. Não emita eventos por
   fora. O `OutboxPoller` publica depois (entrega ≥1 vez → handlers idempotentes).
   O `processPending` usa `FOR UPDATE SKIP LOCKED` → **seguro com várias réplicas**
   (não publica em dobro). Mantenha a publicação rápida (in-process) — entregas
   lentas (HTTP) vão para a fila `webhook_deliveries`, não para dentro do outbox.
   A atomicidade (rollback CONJUNTO de pagamento + eventos numa falha no meio) é
   **provada contra Postgres real** em `tests/db/outbox-atomicity.test.ts` —
   banco dedicado `sistemazero_test` criado na mesma instância (:5433), migrations
   aplicadas pelo próprio teste; sem Postgres alcançável os testes são **pulados**
   (`bun test` segue verde sem infra; override: `TEST_DATABASE_URL`). O mesmo
   arquivo prova a corrida de `version` sem evento duplicado, a unique do txid e
   a reciclagem concorrente de reserva de idempotência. ⚠️ **bun:test gotcha**:
   NÃO use `expect(...).rejects` com promises do drizzle/postgres-js (thenable
   preguiçoso — a rejeição de um erro de query dentro de transação só chega
   quando o pool morre no teardown → timeout de 5s + teste "(unnamed)" fantasma);
   capture com try/catch (helper `rejectionOf` no próprio arquivo).

4. **Nunca confie no webhook.** `HandleProviderWebhookService` **re-consulta a
   cobrança na Efí** (`getPixCharge`) antes de marcar como pago, confere o **valor
   efetivamente PAGO** contra o cobrado (`getPixCharge` lê `pix[].valor` — o
   exemplo oficial da Efí mostra pago ≠ original; fallback no `valor.original`
   enquanto não há pagamento), e deduplica via `webhook_events` (o token só é
   consumido em `markProcessed` → falha no meio NÃO descarta a reentrega). **Mismatch de valor**
   é determinístico → consome o dedupe (`markProcessed`) p/ não reprocessar a cada
   reentrega; loga ERROR (alertável) e o pagamento fica PENDING (revisão manual). No
   **boleto** o valor conferido é o **principal** (`parseDetailCharge` lê os itens/`value`,
   NÃO o `total`, que num boleto pago em atraso inclui multa/juros). Cada item é isolado
   (try/catch por item). O endpoint não tem auth de consumidor (vem da Efí); se
   `EFI_WEBHOOK_SECRET` estiver definido, exige `?token=<segredo>` (defesa extra).

5. **Idempotência (escopada por consumidor, com _fencing_).** `POST /payments`
   reserva a `(consumerId, Idempotency-Key)` antes de trabalhar e só **libera na
   falha SE nenhum efeito colateral ocorreu** (cobrança no provedor / persistência);
   caso contrário deixa `IN_FLIGHT` para o TTL reciclar — senão um retry geraria novo
   `paymentId`/`txid` e **cobraria de novo** (vale p/ Pix também, não só boleto).
   Conclui em sucesso (cacheando a resposta). Mesma chave + payload diferente → 409.
   Retry da MESMA chave com reserva `IN_FLIGHT` viva → **409 `IDEMPOTENCY_IN_FLIGHT`**
   (o funil traduz p/ `PAYMENT_IN_PROGRESS` "aguarde" + auto-retry no PixCheckout).
   O TTL da reserva (`IDEMPOTENCY_IN_FLIGHT_TTL_SECONDS`, env, default 60s) é
   também o LOCKOUT pós-falha-com-efeito. A perna Efí agora é LIMITADA por
   `EFI_TOTAL_RETRY_BUDGET_MS` (30s) e o boot EXIGE `TTL*1000 >= budget + 10s`
   (refine) — a reserva expirar com a request original viva = novo paymentId/txid
   = risco de cobrança duplicada, então a invariante é validada, não convenção.
   `reserve` retorna `ReserveResult` (`{kind:'acquired',reservationId}` |
   `{kind:'existing',record}`); `complete`/`release` **exigem o `reservationId`** +
   `state='IN_FLIGHT'` → uma request zumbi (reserva já reciclada por outra) **não
   sobrescreve/apaga** a reserva viva. Reservas presas (crash) expiram por TTL curto
   e são recicladas. A chave é **por consumidor** → dois consumidores podem usar o
   mesmo valor sem colidir.

10. **Pix aceita `devedor` opcional.** Quando o consumidor envia `customer` num pagamento PIX
   (`name`+`document`), o adapter monta `devedor: { cpf|cnpj, nome }` na cob (chave escolhida pelo
   tamanho do documento: 11 = cpf, 14 = cnpj; a Efí valida os dígitos). Sem `customer`, a cob vai
   sem devedor (comportamento anterior). O funil envia os dados pessoais do checkout por aqui.

8. **Cobrança Pix é idempotente no provedor.** Criamos via `PUT /v2/cob/{txid}`
   com `txid` **determinístico** (derivado do `paymentId`), não `POST /v2/cob`
   (txid gerado pela Efí). Assim, retry/reprocessamento do MESMO pagamento aponta
   para a MESMA cobrança — não duplica. O cliente Efí também só repete (retry)
   chamadas idempotentes (GET/PUT/token), nunca POST que cria recurso. **Boleto é o
   oposto:** `POST /charge/one-step` **NÃO é idempotente** (gera novo `charge_id`).
   Por isso o POST nunca é re-tentado **e** o lease do worker é validado no boot como
   `CHARGE_CLAIM_STALE_MS >= 2× EFI_REQUEST_TIMEOUT_MS` (uma réplica só re-reivindica
   depois que a outra já parou). Resíduo irredutível (resposta perdida pós-criação) é
   rastreável por `metadata.custom_id = paymentId`.

9. **Concorrência otimista.** `payments.version` + `save` com `UPDATE ... WHERE
   version = ?` evita lost-update e eventos duplicados quando dois writers
   (reconciliação × webhook, ou réplicas) tocam o mesmo pagamento. Conflito →
   `ConcurrencyConflictError` (o worker/handler trata como "o outro venceu";
   a reconciliação loga `reconcile.lost_race` em INFO — não é alarme). O `save`
   NÃO atualiza a `version` da instância em memória: para gravar de novo o mesmo
   agregado, **recarregue** (`findById`) antes (ver `RefundPaymentService`).
   `markPaid`/`markFailed`/`markExpired` são idempotentes no agregado (re-marcar
   estado terminal já alcançado = no-op, sem evento duplicado). O `restore` NÃO
   revalida CPF/e-mail (`Customer.restore` — endurecer validação não pode tornar
   registro antigo ilegível) e falha ALTO num CREDIT_CARD persistido sem `card`
   (sem fallback silencioso p/ PIX). `payments.txid` tem UNIQUE parcial no banco.

6. **PCI.** Nunca persista o PAN do cartão. O `payment_token` da Efí também **NÃO
   é persistido** (single-use, consumido na cobrança — `snapshotToRow` faz o strip;
   restore via `PaymentMethod.storedCard`, que preserva parcelas e tolera linhas
   legadas com token). No banco ficam só `brand` + `last4` + `installments`.

7. **Certificados são segredo.** `certs/`, `secrets/`, `*.p12`, `*.pem` estão no
   `.gitignore`/`.dockerignore`. Não commite. No Railway o cert vai em
   `EFI_CERTIFICATE_BASE64` (base64 do `.p12`). P12 protegido por senha →
   `EFI_CERTIFICATE_PASSWORD`. Se fornecer PEM já convertido, ele precisa conter
   **o certificado E a chave privada** (o boot falha alto se faltar metade).

## Escala, modos e workers

**Dois modos de criação de cobrança** (`ASYNC_CHARGE_CREATION`):
- **Síncrono (padrão):** `POST /payments` chama a Efí na request e responde **201**
  com o QR. Bom para tráfego normal.
- **Assíncrono (opt-in, para picos/lançamento):** responde **202** sem chamar a
  Efí; o `ChargeCreationWorker` cria a cobrança depois, em lotes (rate-limited),
  **suavizando o burst** contra o rate limit da Efí. O cliente consulta
  `GET /payments/:id` até o `pix` aparecer. O controller escolhe 201 vs 202 pela
  presença de `view.pix`.

**Workers** (em `infrastructure/workers/`, iniciados no `composition-root`):
- `OutboxPoller` — publica eventos de domínio (SKIP LOCKED). Acordado na hora por
  `LISTEN/NOTIFY` (canal `payments_outbox`, disparado no `save` dentro da MESMA
  transação); o intervalo de poll é só a rede de segurança. Idem o
  `WebhookDeliveryWorker` (canal `payments_webhook_deliveries`). Desligável via
  `PG_LISTEN_ENABLED=false` (ex.: atrás de PgBouncer transaction pooling).
- `ChargeCreationWorker` — só roda se `ASYNC_CHARGE_CREATION=true`; claim via SKIP
  LOCKED (colunas `charge_attempts`/`charge_claimed_at`); processa o lote com
  concorrência `CHARGE_WORKER_CONCURRENCY`; claims presos voltam à fila após
  `CHARGE_CLAIM_STALE_MS` (lease); após `CHARGE_MAX_ATTEMPTS` → FAILED.
  Vazão ≈ `concorrência / latência_da_Efí` por réplica — escale réplicas p/ mais.
- `ReconciliationWorker` — varre PENDING com cobrança e **re-consulta a Efí**
  (rede de segurança p/ webhooks perdidos). `markPaid` é idempotente.
- `WebhookDeliveryWorker` — entrega os webhooks de saída (`webhook_deliveries`)
  aos consumidores, assinados (HMAC), com retry/backoff; **at-least-once** (o
  consumidor deve deduplicar). `claimDue` incrementa `attempts` NO claim (crash no
  meio conta como tentativa → eventualmente DEAD, sem re-entrega infinita). Fila
  alimentada por `registerPaymentEventHandlers` em `payment.paid`/`payment.failed`/
  `payment.expired`/`payment.refunded` (precisa de `consumers.webhook_url`).
  **FAN-OUT (06/2026, migration 0004):** além do dono, o evento é entregue a todo
  consumer com o nome em `consumers.subscribed_events` (ex.: o **fiscal** assina
  `payment.paid`/`payment.refunded` p/ NFS-e; seed: `--subscribed-events "a,b"`).
  A unique `(consumer_id, event_name, dedup_key)` deduplica POR consumer; falha
  no lookup de subscribers não derruba a entrega ao dono (`findSubscribers` com
  cache TTL 30s no `CachingConsumerRepository`).

**Rota interna S2S (06/2026):** `GET /payments/internal/payments/:id` → `AdminPaymentView`
cross-consumer, auth = `x-internal-token` (`assertInternalCaller`). Consumida pelo **fiscal**
(o payload do webhook só traz ids; a view tem customer/valor/metadata/status). NÃO exposta no
gateway — private networking direto. Log `payments.internal_read`.

`GET /payments/internal/subscriptions/:id` usa o mesmo token interno e devolve somente `{id, createdAt}`. Referrals consulta a data original para não atribuir a um presente posterior a renovação de uma assinatura antiga. Continua fora do gateway público; não expõe cartão nem dados do cliente. Teste de autorização e contrato em `tests/integration/http-server.test.ts`.

`GET /payments/internal/customers/paid-offers?email&before&exclude` (25/11/2026, mesmo token
interno, fora do gateway): os ids distintos de `metadata.offerId` dos pagamentos `PAID` do e-mail
(`lower(customer->>'email')`) com `paid_at` antes de `before`, fora o `exclude`, até 50
(`PaidOffersReader`, implementado pelo `DrizzlePaymentMyReadRepository`). É o histórico da
"primeira assinatura" do bônus do referrals. SQL em `tests/db/paid-offers-read.test.ts`.

**Outros:** rate limit por consumidor (`RATE_LIMIT_PER_MINUTE` → 429 + `Retry-After`,
em memória/por instância — troque por Redis p/ limite global) + rate limit **GLOBAL
dos webhooks** (`WEBHOOK_RATE_LIMIT_PER_MINUTE`, chave única — backpressure, a auth é
o `EFI_WEBHOOK_SECRET`); **job periódico de limpeza** (fora do hot path): idempotência
expirada + **retenção** das tabelas append-only (`outbox`/`webhook_events`/
`webhook_deliveries` terminais mais antigos que `RETENTION_DAYS`) — gateado por
**advisory lock** (`pg_try_advisory_xact_lock`, só UMA réplica limpa por ciclo; a
chave é global ao banco compartilhado, não reutilize a constante); pool do Postgres
em `DATABASE_POOL_MAX` (default 20); **consumer cacheado** (TTL 30s,
`CachingConsumerRepository` — desativar um consumer vale em ≤30s; só cacheia
acertos); `GET /metrics` (TOKEN obrigatório em prod — `METRICS_TOKEN`, header
`x-metrics-token`/Bearer) expõe lag + **idade do backlog**
(`*OldestPendingAgeSeconds` — alerte na idade, pega poller morto) +
`amountMismatchPending` (divergência de valor pago → flag durável
`metadata.amountMismatch` via `flagAmountMismatch`, idempotente; setado pelo
webhook Pix, notificação Cobranças e reconciliação). **Access log** (`http.access`):
1 linha/request com o `X-Request-Id` do gateway (correlação), método, path, status
e latência; pula `/health`,`/readyz`,`/metrics`.

**Escala horizontal:** stateless → várias réplicas OK. Os pollers/claims usam
`FOR UPDATE SKIP LOCKED`, então rodar em N instâncias é seguro. Cuidado com
`max_connections` do Postgres (use pooler). O teto de throughput é a **API da Efí**
— por isso o modo assíncrono + retry/backoff existem.

## Convenções de código

- **`verbatimModuleSyntax: true`** → use `import type` para imports só-de-tipo.
- Imports relativos **sem extensão**; `strict` + `noUncheckedIndexedAccess` ligados.
- **Não anote** o retorno das factories de rota Elysia como `: Elysia` — deixe
  inferir (o tipo carrega o prefixo/rotas e quebra se anotado). Ver `routes/*`.
- Nomes de arquivo em kebab-case com sufixo de papel: `.aggregate.ts`,
  `.port.ts`, `.repository.ts`, `.service.ts`, `.routes.ts`.
- Erros de domínio estendem `DomainError` (têm `code`); o mapeamento para status
  HTTP fica centralizado em `interfaces/http/error-handler.ts`.

## Autenticação service-to-service

Consumidor cadastrado em `consumers` (`id`, `hmac_secret`, `allowed_cidrs`,
`is_active`). Cada requisição protegida precisa de:
- IP de origem dentro de um CIDR permitido (`TRUST_PROXY=true` atrás de proxy →
  usa `X-Forwarded-For`, pegando a `TRUSTED_PROXY_HOPS`-ésima entrada a partir da
  direita; **fail-closed**: cadeia mais curta que os hops → usa o IP do socket,
  nunca a entrada controlada pelo cliente; via private networking → `false`);
- `X-Consumer-Id`;
- `X-Signature: t=<unix_ts>,v1=<hmac_sha256_hex>` onde a mensagem assinada é
  `"<ts>.<MÉTODO>.<path>.<idempotencyKey>.<corpo_bruto>"` quando há
  `Idempotency-Key` (POST), ou `"<ts>.<MÉTODO>.<path>.<corpo_bruto>"` sem ela
  (`canonicalHmacMessage` do core; path = pathname SEM query). A chave na
  assinatura impede replay trocando a `Idempotency-Key`; **método+path impedem
  replay cross-endpoint** (a assinatura de um GET de corpo vazio valia num DELETE
  do mesmo recurso). Tolerância de timestamp anti-replay. ⚠️ Os webhooks de SAÍDA
  (entregas aos consumidores) continuam assinando SÓ o corpo — contrato público.

## Admin (painel @sistemazero/admin)

Rotas de **leitura + ações** para o dono operar, sob `/payments/admin/*` (caminho
distinto das rotas consumer `/payments`,`/payments/:id` — ≥3 segmentos, sem colisão).
O RBAC REAL é do **gateway** (JWT + `authorize.roles:[superadmin,admin,staff]`); o
serviço confere os headers `X-Auth-User-*` injetados (`requireAdmin` em
`interfaces/http/admin-auth.ts`, **defesa em profundidade**, ligada por `REQUIRE_ADMIN`,
default `true`). **Desde 06/2026 exige TAMBÉM o `x-internal-token`** injetado pelo
gateway (`INTERNAL_API_TOKEN`, MESMO valor do `PAYMENTS_INTERNAL_TOKEN` de lá;
`assertInternalCaller` em `interfaces/http/internal-auth.ts`, comparação em tempo
constante via `safeEqual` do core) — é a prova de que os `X-Auth-User-*` vieram do
gateway; sem ela, qualquer processo na rede interna forjaria um admin (estorno!)
chamando o serviço direto. Ausente em dev/local = checagem desligada; obrigatório
em produção (refine). Espelha members/catalog/messaging/auth. **Fail-closed**:
exige role E status PRESENTES (o gateway sempre injeta os dois; header de status
ausente = não passou pelo gateway → 401) e `status === 'active'` (senão 403) —
"ausente" nunca equivale a "ativo". Estas rotas **NÃO** usam auth de consumidor
(HMAC) nem `resign` no gateway. São cross-consumer (o painel enxerga todos).

## Sentry (monitoramento de erros)

`@sentry/bun` (estável — o `@sentry/elysia` é ALPHA, não usar em pagamentos),
ligado por `SENTRY_DSN` (ausente = no-op; projeto `sistema-zero-payments` na org
`informach-nucleo-de-aprendizag`). Init no TOPO do `index.ts` (após `loadEnv`),
`environment` = NODE_ENV, `release` = `RAILWAY_GIT_COMMIT_SHA`,
**`sendDefaultPii: false`** (pagamentos — nada de headers/IP) e `tracesSampleRate: 0`
(só erros). Três camadas (`infrastructure/observability/sentry.ts`):
1. **Espelho de logs** (`withSentryMirror`, no composition-root): TODO log de
   nível ERROR vira evento (fingerprint = nome do evento; contexto = extras) —
   cobre workers/outbox/mismatch sem tocar call sites. `MIRROR_SKIP` evita
   duplicar o que já é capturado como exceção (mantenha em sincronia!).
2. **`captureException` no error-handler** (500 `unhandled.error` + 502
   `EfiGatewayError`, fingerprint por providerCode) — evento canônico com stack.
3. **Process handlers/boot** (`index.ts`): captureException + `flushSentry()` no
   shutdown (entrega pendentes antes do exit).

- **Leitura:** `GET /payments/admin/payments` (`?q&status&method&consumerId&from&to&limit&offset`),
  `GET /payments/admin/payments/:id`, `GET /payments/admin/subscriptions` (`?q&status&consumerId&limit&offset`),
  `GET /payments/admin/subscriptions/:id`,
  **`GET /payments/admin/stats/subscriptions`** (`?from&to`, 07/2026 — recorrência do painel:
  ativas por periodicidade + **MRR = Σ(amount/intervalMonths) das ativas** [round de NUMERIC,
  bigint como string] + novas/canceladas na janela + churn = canceladas/(ativas+canceladas);
  `SubscriptionAdminReadRepository.stats` + `GetSubscriptionStatsService`),
  `GET /payments/admin/stats` (`?from&to` → receita/contagens),
  `GET /payments/admin/stats/daily` (`?from&to&offerIds` → série diária do painel "Gestão de vendas":
  buckets esparsos por dia civil em `America/Sao_Paulo` com líquido/recebido/estornado/transações/
  estornos; "recebido" agrupa por `paid_at` e INCLUI linhas hoje REFUNDED — o estorno desconta no
  dia em que ocorreu, via `metadata.refundedAt`/`updated_at`; `offerIds` = CSV de UUIDs, filtra
  `metadata->>'offerId'`; o BFF do admin densifica os dias vazios),
  `GET /payments/admin/ops` (lag de outbox/entregas/reconciliação). Ports de leitura
  dedicados (`*-admin-read.port` + `Drizzle*AdminReadRepository`) — **separados** do
  hot-path de escrita; devolvem agregados (a app mapeia via `toAdminPaymentView`/`toSubscriptionView`).
- **Ações:** `POST /payments/admin/payments/:id/refund` (estorno) e
  `DELETE /payments/admin/subscriptions/:id` (cancela, `CancelSubscriptionService.executeAdmin`).
- **Estorno (`RefundPaymentService`):** só `PAID`; **Pix** (devolução `PUT /v2/pix/:e2eId/devolucao/:id`,
  e2eId resolvido do detalhe do cob) e **cartão** (`POST /v1/charge/card/:id/refund`); **boleto não
  tem estorno programático** (→ `REFUND_NOT_SUPPORTED`). Idempotente (já `REFUNDED` → no-op);
  marca via `PaymentAggregate.refund({providerRefundId,refundedAt})` (grava em `metadata`, **sem
  coluna nova**) e emite `payment.refunded` (outbox → entrega ao consumidor revogar acesso).
  Métodos no port/adapter: `refundPixCharge`/`refundCardCharge`.
  A operação + execução são persistidas no agregado via CAS antes do efeito (revisão 001, acima).
  Uma segunda leitura da versão nova ainda encontra a reserva, não autoriza outro POST. Retorno
  desconhecido exige consulta; processamento não marca REFUNDED. O worker só consulta a fonte,
  com identidade/valor exatos. Pix usa ID de devolução durável; cartão não é reenviado às cegas.

## Minhas compras (app @sistemazero/familia — self-service do comprador)

Rotas de leitura sob `/payments/my*` para o COMPRADOR ver as próprias compras
(`GET /payments/my` paginada + `GET /payments/my/:id`). A auth real é do **gateway**
(JWT + `authorize.statuses:['active']`, **sem roles** — qualquer conta ativa); o
serviço exige o `x-internal-token` do gateway (`INTERNAL_API_TOKEN` — mesma prova
de origem do admin, 06/2026) e lê o e-mail de `X-Auth-User-Email` (`requireBuyer`
em `interfaces/http/my-auth.ts`, defesa em profundidade). TODA consulta é **escopada
por `lower(customer->>'email')`** (índice de expressão `payments_customer_email_idx`)
— id de outro comprador → 404 (anti-IDOR). Port de leitura dedicado
(`payment-my-read.port` + `DrizzlePaymentMyReadRepository`), fora do hot-path;
resposta usa a `PaymentView` PÚBLICA (sem customer/provider/failureReason).
O vínculo compra↔conta é o E-MAIL (o fulfillment do funil registra o comprador no
auth com o mesmo e-mail do checkout; o perfil self-service do auth NÃO permite
trocar e-mail). O literal `/payments/my` vence o param `/payments/:id` tanto no
matcher do gateway quanto no Elysia (coberto por testes nos dois lados).

**Minhas ASSINATURAS (07/2026, migration `0005` = índice de expressão
`subscriptions_customer_email_idx` em `lower(customer->>'email')`):**
`GET /payments/my/subscriptions` (lista, view PÚBLICA `MySubscriptionView` — sem
consumerId/metadata/providerSubscriptionId) e `DELETE /payments/my/subscriptions/:id`
(cancela a PRÓPRIA — `CancelSubscriptionService.executeForEmail`, escopado por
e-mail, anti-IDOR; o acesso segue até o fim do ciclo + carência, o members expira
sozinho). Port dedicado `subscription-my-read` + `DrizzleSubscriptionMyReadRepository`.
⚠️ O literal `/payments/my/subscriptions` vence o param `/payments/my/:id` nos DOIS
matchers (gateway + Elysia — rota declarada ANTES do `/:id` e coberta por teste).

## Como estender (adicionar um novo método de pagamento)

1. Adicione o método ao port `PaymentGateway` e implemente em `EfiClient` +
   `EfiPaymentGateway`.
2. `ProcessPaymentService.buildMethod` já cria os `PaymentMethod`; o caso de uso
   processa PIX, boleto e cartão. Para um método novo, habilite lá.
3. Reaproveite agregado/outbox/idempotência. Adicione testes em `tests/`.

### Recorrência (assinaturas de cartão — DONE; consumidor real = FUNIL desde 07/2026)

Efí **Cobranças "Assinaturas"**: a Efí gerencia a recorrência (cria-se plano +
assinatura 1x e ela cobra o cartão guardado a cada ciclo, notificando pelo MESMO
token model do boleto/cartão) — **não há worker/scheduler de cobrança nosso**.

> ⚠️⚠️ **INCIDENTE 17/08/2026 — um assinante PAGOU a renovação e PERDEU o acesso.**
> A assinatura tinha `notification_url: **null**` na Efí, porque
> `EFI_BOLETO_NOTIFICATION_URL` **não existia no host de produção**. Sem aviso: nenhum
> ciclo virou linha, nenhum `payment.paid` saiu, o funil não estendeu a matrícula e ela
> venceu no fim da carência. O inbox `webhook_events` tinha **3 entradas na história
> inteira**, nenhuma de assinatura — e ninguém notou porque **a 1ª cobrança vem na
> resposta SÍNCRONA do `one-step`**, então só a 1ª RENOVAÇÃO revela o furo.
> Consertado com: a env nos dois ambientes, `PUT /v1/subscription/:id/metadata`
> (`{custom_id, notification_url}` — preservar o `custom_id`, que é o NOSSO id) nas
> assinaturas que já existiam, e as três redes abaixo. Detalhe em
> `~/.claude/memory/incidente-assinatura-sem-notification-url.md`.

- ⭐ **`SubscriptionReconciliationWorker`** (`infrastructure/workers/`, 08/2026) — a rede
  que faltava. Reivindica assinaturas `ACTIVE`
  (`SubscriptionRepository.claimActiveForReconcile`) em lote com transação CURTA,
  `FOR UPDATE SKIP LOCKED` e cursor durável `subscriptions.last_reconciled_at`
  (migration `0006`): nunca varrida primeiro, depois tentativa mais antiga. Isso
  divide réplicas e garante que um lote menor que o total ROTACIONE, sem manter
  transação aberta na chamada externa. Depois pede o histórico de ciclos
  (`PaymentGateway.listSubscriptionCharges` → o MESMO `GET /subscription/:id` do
  `getSubscription`) e, para cada cobrança `paid` sem linha em `payments`, chama
  `HandleSubscriptionNotificationService.handleCycle`. ⭐ Ela só DESCOBRE: quem age é o
  caminho da notificação, já idempotente (dedupe no inbox). Envs
  `SUBSCRIPTION_RECONCILE_INTERVAL_MS` (6h), `_BATCH_SIZE`, `_CONCURRENCY`.
  ⚠️ **Sem advisory lock de propósito**: ele exigiria manter a transação viva durante
  a Efí. O claim acima termina ANTES da rede; uma queda depois do claim só adia aquela
  linha até a rotação seguinte, e o caminho continua idempotente nas duas camadas.
  ⚠️ **`subscription.reconcile.cycle_recovered` sai em ERROR de propósito** (log ERROR =
  sinal alertável): recuperar um ciclo é sucesso, mas PROVA que a notificação se perdeu.
- **`subscriptionsOverdue` no `/metrics`**: assinaturas `ACTIVE` cujo último ciclo pago já
  passou do intervalo + `SUBSCRIPTION_OVERDUE_GRACE_DAYS` (3, espelha a carência do
  members). A conta é em SQL e em `America/Sao_Paulo`, espelhando a regra da Efí:
  se o ciclo atual caiu no último dia, o próximo também cai no último dia
  (28/02 → 31/03, não 28/03). Não aproxima mês por 30 dias em JS.
- ⚠️⚠️ **A cobrança de CARTÃO não tem `paid_at`** (medido na Efí real, 08/2026): o
  `GET /charge/:id` traz `payment.created_at` e um `history[]` cujas entradas têm
  `created_at` + `message` (texto em português) e **nenhum `status`** — diferente do
  `history` do `GET /subscription/:id`, que TEM `status`. O `parseCardDetailCharge`
  procurava `h.status` e nunca casava, então `paidAt` saía `undefined` e o `markPaid`
  carimbava a hora do PROCESSAMENTO (num ciclo recuperado dias depois, 3 dias de erro).
  Hoje lê `paid_at` → `payment.created_at` → última entrada do histórico; a `message`
  NUNCA é parseada. ⚠️ E os timestamps da Cobranças vêm **sem fuso, em horário de São
  Paulo**: `parseProviderDate` converte o formato ingênuo `YYYY-MM-DD HH:MM:SS` de SP
  para UTC (offset perguntado ao ICU, não cravado em -03:00) e deixa string com `Z`
  intocada. O parser exige round-trip dos componentes civis e de São Paulo: `Date.UTC`
  normaliza overflow, então sem essa prova `2026-99-99 25:61:00` virava uma data válida
  em 2034. Sem a conversão de fuso, em produção (TZ=UTC) todo pagamento de cartão ficava
  3h adiantado.
  ⚠️ Documentado e NÃO consertado: `markPaid` sai cedo se já está `PAID`, então uma
  notificação posterior não corrige uma data errada já gravada.
- Agregado `SubscriptionAggregate` (PENDING→ACTIVE→CANCELED/EXPIRED); ports
  `subscription-repository` + `subscription-plan-registry`; serviços
  `create/cancel/get-subscription`; rotas `POST/GET/DELETE /subscriptions`. O funil
  consome via gateway (rota `payments-subscriptions-create`, HMAC + resign, 35s).
- **Cada ciclo é uma linha em `payments`** (CREDIT_CARD com `subscription_id`) →
  reaproveita `payment.paid`/outbox/webhook-delivery. `idempotencyKey` sintética
  `sub:<subId>:charge:<chargeId>`. **O ciclo PROPAGA a `metadata` da assinatura**
  (07/2026 — leadId/offerId do funil: stats por oferta e NFS-e enxergam a
  recorrência) + `subscriptionId`.
- **`payment.paid`/`payment.failed` carregam `subscriptionId`** (07/2026, null em
  avulso) — é o que o webhook do funil usa p/ RAMIFICAR renovação (extend no
  members, sem welcome) e dunning (e-mail de falha de cobrança).
- **`SubscriptionView.firstPayment {id, status, paidAt}`** (09/2026): a CRIAÇÃO expõe o
  pagamento do 1º ciclo quando a resposta da Efí o traz — o funil linka o
  `paymentId` ao lead sem esperar o webhook e usa o instante pago no contrato de
  acesso. Ausente/null nas leituras posteriores.
- Planos são **reutilizáveis** (tabela `subscription_plans`, chave
  `(provider, intervalMonths, repeats_key=repeats??-1)`, get-or-create via ON CONFLICT).
- Notificação: `HandleBoletoNotificationService` resolve o token 1x e despacha
  entradas com `subscriptionId` → `HandleSubscriptionNotificationService.handleCycle`.
  Um ciclo FALHO **não** cancela a assinatura (a Efí pode retentar).
- ✅ **Sandbox-verify COMPLETO (13/07): o `one-step` VOLTOU a funcionar** (o 504/500 de 10/07
  era instabilidade do sandbox da Efí, não nossa). `bun run subscription:create --token <tok>
  --amount 300 --detail --cancel`: `POST /plan` (70475) → `POST /subscription/one-step`
  (subscription **107051 ACTIVE** + 1ª cobrança **44986280**) → `GET /subscription/:id`
  (active, next_execution) → `PUT /:id/cancel` (200). Os parsers do mapper batem com a resposta
  REAL. ⚠️ **mínimo de cartão R$ 3,00** (R$1 → "valor inferior ao limite"). A 1ª cobrança fica
  `waiting` e vira `paid` pela notificação (não forçável numa sessão — coberto por fakes/integração).
  O `payment_token` é de BROWSER (vida curta): tokenizador local com `payment-token-efi`
  (`setAccount(<PUBLIC_EFI_ACCOUNT_IDENTIFIER>).setEnvironment('sandbox').setCreditCardData({...,
  reuse:true}).getPaymentToken()`, cartão aprovado `4485785674290087`).
- **Pix Automático** (recorrência Pix nativa) é um esforço separado, ainda pendente.
  Anual "à vista" via Pix/boleto NÃO passa por aqui — é pagamento único que o
  members converte em acesso de 12 meses (`accessPeriodMonths` no grant do funil).

## Banco — PADRÃO DO MONOREPO (1 Postgres, 1 schema por serviço)

Um **único Postgres compartilhado** (`sistemazero`), com **um schema por bounded
context**: `payments` (este package, via `pgSchema('payments')` + `schemaFilter`),
`funil` ([[funnel]]) e `auth` (identidade). Cada serviço roda seu próprio
`db:migrate` (cada migration cria o seu `CREATE SCHEMA`); não há FK cross-schema,
então a ordem não importa.

⚠️ **Journal de migrations POR PACOTE** (`migrations: { table: '<pkg>_migrations' }`
em cada `drizzle.config.ts`, todas no schema `drizzle`). NÃO compartilhe a tabela
`__drizzle_migrations` entre pacotes: o drizzle-kit deduplica por `created_at` (a
marca d'água da última migration aplicada), então um journal compartilhado faz a
migration de um pacote — gerada "mais cedo" — ser **PULADA em silêncio** ("applied
successfully" sem rodar). Foi exatamente o que aconteceu com auth/funnel antes do fix.

> Histórico: o payments já viveu no schema `public` do banco `payments`. Foi
> padronizado — banco renomeado p/ `sistemazero` e tabelas movidas p/ o schema
> `payments` (migrations regeneradas; era pré-lançamento, sem dados a preservar).

## Dev local

- Postgres via Docker na **porta 5433** (a 5432 costuma estar ocupada por outro
  projeto). `.env`: `DATABASE_URL=...localhost:5433/sistemazero` (banco compartilhado).
- Variáveis: copie de `.env.example`. `EFI_SANDBOX=true` para homologação.
- Teste sandbox: cobranças de **R$0,01 a R$10,00** são as usadas em homologação.
- **Cartão em sandbox:** qualquer número **Luhn-válido**; o **último dígito** simula o resultado
  (1 = dados inválidos · 2 = recusa de segurança · 3 = tente mais tarde · resto = **aprovado**;
  ex. aprovado: visa `4485785674290087`; recusas: finais 1/2/3 — tabela com exemplos no `README.md`).
  Validade futura + CVV de 3-4 dígitos quaisquer; **CPF** do titular válido (ex. `529.982.247-25`).
- O webhook precisa de URL pública (Efí não alcança `localhost`) → teste após o
  deploy ou via túnel.

## Deploy (Railway)

`Dockerfile` (oven/bun) + `railway.json` na raiz do repo (builder DOCKERFILE,
`preDeployCommand = db:migrate`, **`healthcheckPath = /readyz`** — readiness =
banco OK + warm-up da Efí concluído; sem isso o redeploy promove a réplica fria e
o 1º Pix paga o mTLS de ~15s na request). Bind **dual-stack `::`** (env `HOST`)
— obrigatório p/ `payments.railway.internal` (private networking é IPv6). **Em
produção o boot exige** (refines fail-fast): `EFI_SANDBOX=false`,
**`EFI_WEBHOOK_SECRET`** (webhook é público; sem segredo = amplificação não
autenticada), **`METRICS_TOKEN`** (≥16 chars; /metrics fica em ingress público) e
**`INTERNAL_API_TOKEN`** (≥16 chars; prova de origem do gateway nas rotas
admin/minhas compras — MESMO valor do `PAYMENTS_INTERNAL_TOKEN` do gateway;
⚠️ setar a env no host de prod ANTES do próximo deploy, senão o boot falha).
`TRUST_PROXY` depende da topologia (ver `.env.example`): gateway via private
networking → `false` (socket IP = gateway; allowlist fd00::/8); via domínio
público → `true` + `HOPS=1`. ⚠️ **Migrations expand-then-contract** (o pre-deploy
roda com a réplica velha viva; índice em tabela grande → `CONCURRENTLY` custom).
Migrations geradas/commitadas via `db:generate` — `0002` = UNIQUE parcial do txid;
**`0003`** = `CREATE EXTENSION pg_trgm` (editada à mão) + índices trgm GIN da
busca `q` do admin (4 em payments, 3 em subscriptions — as expressões dos índices
DEVEM casar com o `buildWhere`) + `created_at` (payments/subscriptions) +
`paid_at` parcial. Detalhes no `README.md`.

## Período de cobrança e histórico da recusa (24/10/2026)

Migrations aditivas 0016/0017 guardam `cycle_access`, `prior_failure_reason` e
`prior_failed_at`. Ao confirmar ciclo recusado, o dinheiro fica PAID e a recusa anterior
é preservada. A origem confirmada da cobrança + intervalo comprado definem o período;
sem prova, acesso fica REVIEW_REQUIRED. `confirmSubscriptionPeriod` emite somente
`payment.subscription_period_confirmed`, nunca outro `payment.paid`/recibo fiscal.
Pagamento + outbox são atômicos; eventos só são retirados do agregado após commit.
Deploy Members/Funnel antes do Payments para que o consumidor respeite esse contrato.

A fila administrativa `/payments/admin/subscription-recovery/review` reúne CASE,
ADMISSION, OPERATION e PERIOD, com paginação/busca limitadas e SQL parametrizado.
Dinheiro PAID não oculta UNKNOWN ou período pendente; audiência não validada continua
unknown. É leitura da equipe, sem enviar aviso, cobrar, cancelar ou conceder acesso.

A confirmação administrativa de período exige consulta nova na Efí e versão do
pagamento. O corpo HTTP não aceita datas/ator: somente expectedVersion/requestId;
ator vem da sessão administrativa própria, nunca staff/impersonação/perfil infantil.
A migration0019 guarda period_confirmation permanentemente no pagamento, na mesma
transação do ciclo/outbox; retenção de outbox não apaga a autoria. Só emite evento de
confirmação de período, sem segundo payment.paid. Não usar essa operação para débito.

## Cupom apenas na primeira cobrança (05/11/2026)

`firstChargeAmountInCents` preserva o valor recorrente em `amountInCents`. O fluxo cria a
assinatura sem pagamento, persiste as identidades e só então ativa o cartão uma vez.
Não usar `credit_card.discount` da Efí: ele desconta todas as recorrências. Confirmar por
GET o preço integral após atualizar os itens. `FirstChargeSetupWorker` retoma a configuração
com lease PostgreSQL e cancela a recorrência após 24 horas sem confirmação. A primeira
cobrança é validada por identidade e valor próprio; demais ciclos exigem o preço integral.
Nenhum token é persistido. A migração 0028 é aditiva e não reescreve assinaturas existentes.


## Conservação da captura em estorno e troca (revisão 011)

`POST /subscriptions` aceita `planChangeCredit` somente do consumidor Funnel. O comando
congela pagamento de origem, conta autenticada, e-mail da conta (não contato de cobrança),
troca, lead de destino e centavos. Payments reserva a própria captura por CAS: `RESERVED`
ainda não autoriza RPC e pode ser preemptido pelo estorno no mesmo save; `EXECUTING`,
`UNKNOWN` e `APPLIED` bloqueiam devolução integral da origem. A geração é o UUID imutável
do destino, e a execução tem UUID próprio: executor antigo não inicia, observa ou libera
a geração seguinte, mesmo com o mesmo `changeId`.

O destino local existe antes de autorizar efeito. Preparação e ativação conferem a autoridade
da geração; repetição recupera o mesmo destino e nunca reenvia ativação desconhecida.
Workers de primeira cobrança exigem vínculo à mesma fonte durável para uma troca.
`fundingBusy` é projeção para a interface, preservando prazo e valor históricos; não substitui CAS.
Metadata reservada de crédito/estorno é rejeitada na entrada e omitida da view pública.

Para desfazer crédito já executado, encerrar o destino e comprovar sua devolução integral,
ou seu encerramento financeiro sem débito. `UNPAID`, tempo decorrido e cancelamento apenas
da assinatura não provam isso. Identidades e valores do destino são conferidos na fonte;
a liberação e a reserva de estorno da origem compartilham o mesmo CAS. Reverter cadeias do
último destino para a origem. Resultado desconhecido preserva reserva e requer conciliação;
nunca liberar por timeout nem conceder crédito usando preço de tabela como substituto.


Rollout deste contrato de captura: **Payments antes de Funnel**. O produtor novo rejeita troca
com primeira cobrança reduzida e `planChangeId` sem fonte, preservando segurança durante
a atualização do consumidor. Não colocar Funnel novo diante de Payments antigo que ignore
`planChangeCredit`. Essa ordem específica não reutiliza a nota histórica de rollout do período.


Rascunho de troca sem provider/charge/ciclos só é encerrado localmente com prova durável
RELEASED/BEFORE_TARGET_EXECUTION da sua geração. O worker existente seleciona esse caso
específico, inclusive prova histórica, e o helper revalida antes do CAS. Não selecionar
rascunhos RESERVED/EXECUTING/UNKNOWN só porque providerId é null. O registro de encerramento
é CONSUMER/system:plan-change-not-created, nunca observação EXTERNAL fictícia.

## Aplicação mínima de crédito (P1-05, 01/12/2026)

Guia: `docs/implantacao/fase-1/checkout-entrega.md`. Migration 0031: `credit_ledger_entries`
(razão só de acréscimo: `issued`, `applied`, `reversed`) e `credit_applications` (única por
consumer e `operationId`).

- `DrizzleCreditApplicationRepository`: reservar com trava advisory por conta (saldo = emitido −
  aplicado − reservado), aplicar e liberar, tudo idempotente por `operationId`.
- `issue()` não tem rota: é a porta que a P1-06/P1-07 vão usar para emitir crédito. Hoje ninguém
  tem crédito na staging.
- Liberar uma aplicação já aplicada é recusado (o estorno em crédito é da P1-06/P1-07).
- Rotas `GET /payments/credit-applications/balance`, `POST /payments/credit-applications`,
  `POST .../:id/apply`, `POST .../:id/release`, só pelo Gateway para o consumer `funnel`. Erros:
  saldo insuficiente 422, outro comando com a mesma operação 409, aplicação inexistente 404.
- Nada aqui cria `payment.paid` nem cobrança de valor zero.
- Prova: `tests/db/credit-applications.test.ts` (corrida pelo último saldo, retry, liberar depois de
  aplicar).


## Revisão da composição Família (05/12/2026)

Conciliação manual exige fonte própria regular Auth atual (`RecurringReviewAuthorityClient`),
ator/SID/JWT originais e papel atual (TEAM para ler, ADMIN para resolver), até a transação final.
UNKNOWN/EXECUTING não viram prova por preço observado. Confirmar requer ACK original; restaurar
requer NOT_SENT original; sem novoPUT. As constraints diferidas executam antes da guarda final.

Lista74: `GET /payments/admin/recurring-amount-review?limit=50&cursor=...` responde `{items,nextCursor}`.
`RecurringAmountReviewListQuerySchema` no Core normaliza consulta estrita (máximo100). Cursor
opaco/canônico por created_at/id imutáveis, com6dígitos de microssegundo do Postgres. Leitura
singleRR, sem N+1 e com o orçamento original de2s; cada página exige autoridade atual vinculada
à sua consulta. O Admin precisa consumir nextCursor, não descartar os casos depois de100.

Consulta66: `POST /payments/subscriptions/:id/recurring-amount/receipt`, HMAC do consumidor dono e
comando original inteiro. É somente leitura, com janela2s desdeonRequest (Auth/pool/SQL incluídos).
Retorna missing ou recibo+executor originais; não chama request/reconcile, operadora ou writer.
Missing não prova que um request anterior não está em voo; consumidor deve manter conferência.
