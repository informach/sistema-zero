# CLAUDE.md — `@sistemazero/funnel`

## Estorno no webhook do dinheiro (decisão 5, 24/12/2026, migration 0043_jazzy_mongoose)

`handlePaymentWebhook` com `refunds` (composto em `pages/api/webhooks/payments.ts`):
- `payment.refunded` (estorno TOTAL): grava `funil.payment_refunds` (id = pagamento, `pending`)
  ANTES de revogar; pedido familiar → `FamilyOrderService.handleRefund` (`store.refundTargets`:
  operações com `cycle_payment_id` = pagamento, inclusive as extras na mensalidade de outros
  pedidos, e as avulsas da cobrança paga por ele) → um `PurchaseRefundCommand` por entrega no
  Members (`stableUuid(pagamento, operação, 'purchase-refund')`, período da operação, a conta do
  pedido para o aviso ao Multiplayer); lead → `makeRevokeLeadRefund` (`/members/webhooks/refund`,
  com a assinatura e o período do ciclo que o Payments mandou em `cycleAccess`). Desfecho em
  `state`: `applied`, `review` (motivo do Members) ou `not_found` (pagamento que o funil não conhece,
  como uma compra do Membros). Members fora → 502 (reentrega; tudo idempotente).
- A marca segura a confirmação atrasada: `payment.paid`/`subscription_period_confirmed` de pagamento
  estornado responde `{ok, refunded:true}` sem confirmar nem conceder; o pedido que confirmou junto
  com o estorno roda o estorno de novo depois da confirmação (o estorno pode ter lido as entregas
  antes de elas existirem).
- `payment.partially_refunded`: não revoga; uma linha por devolução (`pagamento:partial:id`) em
  `review`, com os valores. Consulta da equipe:
  `select * from funil.payment_refunds where state = 'review' order by recorded_at`.
- Testes: `tests/integration/api-webhook-refund.test.ts` (fluxo antigo, parcial, marca) e os casos
  "decisão 5" de `tests/integration/family-order-postgres.test.ts` (`FAMILY_ORDERS_TEST_DATABASE_URL`).

## Oferta familiar única (24/12/2026)

Com o comércio familiar ligado, os links de venda do Kids levam à assinatura em `/kids/familia`. O checkout antigo recusa nova cobrança. A Escola de Pais mantém seus links e o prazo de seis meses. A venda separada de bibliotecas está encerrada. Ver [regra e roteiro de promoção](../../docs/cursos-avulsos.md).

## Criança extra depois de assinar, pela conta (16/12/2026, Mesa da família, lote 6)

Ações `extra-quote` e `extra-order` da porta da conta (`family-order/account-extra.ts`,
`createAccountExtra`, composta em `wiring.ts` por `familyAccountExtra`; a página
`pages/api/internal/family-account/[action].ts` passa `extra`). As duas pedem login de até 15 min
(403 `PARENT_REAUTH_REQUIRED`, "Confirme sua identidade para incluir uma criança extra.") e o
`FAMILY_COMMERCE_ENABLED` (antes de qualquer chamada); o pedido aceita até 8 KiB.
- **Cotação** (`{extras: 1..3}`, `FamilyAccountExtraQuoteRequestSchema`): `buyerFamily` sem
  família pedida (conta que não paga a assinatura = `FAMILY_EXTRA_BILLING_ONLY`), `assertCurrent`,
  cobertura do Members e `checkExtraBase` (régua pura): sem base vigente, base que acabou ou base
  mensal com mais de uma cobrança candidata = `FAMILY_EXTRA_BASE_NOT_CURRENT`; extras ativas +
  pedidas > 3 = `FAMILY_EXTRA_LIMIT`; na mensal, cobrança da base que não está `paid`, ciclo
  esperando o período (`awaiting_period`) ou período pago vencido = `FAMILY_EXTRA_BASE_OVERDUE`;
  dia (São Paulo) do fim pago até amanhã = `FAMILY_EXTRA_NEXT_CHARGE_TOO_CLOSE` (o espelho da recusa
  do Payments a menos de 1 dia). Base anual ou mês zerado pelo crédito: a extra termina com a base
  (`joinsMonthly: false`). O Catalog cota SÓ a oferta da extra da condição
  (`FAMILY_PACKAGE_OFFER_CODES[plano].extra`), com `quantity = extras`; a volta precisa ter
  `extras` componentes `additional_profile`, cada um com `coTerm` da licença da base (senão
  dependência). Vista `FamilyAccountExtraQuoteViewSchema` (base, componentes com `remainingDays`/
  `referenceDays` da `prorateByRemainingDays`, `monthlyCents` só na mensal).
- **Leitor da mensalidade** (`account-extra-store.ts`, `createExtraBaseBillingStore`): o mesmo
  candidato do `monthlyBase` das extras na mensalidade (geração 1 concluída cuja fonte é a licença),
  dentro do `account.read` (janela de 2 s); devolve `none` (base sem assinatura mensal),
  `ambiguous` ou `{chargeState, paidThrough, awaitingPeriod}`.
- **Pedido** (`FamilyAccountExtraOrderRequestSchema`): `createExtraForAccount` (checkout-components)
  só aceita o corpo autorizado (`assertFor('extra-order')`), cobrança única Pix ou cartão, sem
  `recurringCard`, sem crédito do curso e sem oficina; o e-mail é o da conta. `createOrder` recebe
  o formato da cotação (`AccountQuoteShape`): `no_coterm` no `subscribe-order` (cotação de extra
  coterminal recusada ali) e `extra_only` aqui (só `additional_profile` coterminal da MESMA base,
  quantidade 1, mesmo número de aceites; cotação vencida = `FAMILY_EXTRA_QUOTE_EXPIRED`, que também
  vem do Catalog no `claim` como `FAMILY_QUOTE_EXPIRED`; limite de novo; meio fora da cotação =
  422). A repetição pela mesma chave volta antes das conferências (mesmo pedido). O pedido sai
  `existing_family_license`/`co_termed` (seção "criança extra numa base vigente") e, pago, a extra
  da mensal entra na fila `recurring_riders` (`joining`); a da anual termina com a base.
- **Recusas:** `FamilyExtraRefusedError` (`ports.ts`, frases em `FAMILY_EXTRA_REFUSAL_MESSAGES`) vira
  409 com o código `FAMILY_EXTRA_*` do Core (`http-errors.ts`).
- **Limite conhecido:** assinatura mensal cancelada mas ainda paga não é visível ao funil (a
  cobrança segue `paid`): a extra seria cotada e a entrada na mensalidade cairia na conferência.
- Ordem de deploy: Core/Funil → Gateway (rotas `extra-quote`/`extra-order`) → Família.
- Testes: `tests/unit/family-account-extra.test.ts`, o bloco "criança extra depois de assinar" de
  `family-account-http.test.ts` e "lote 6: criança extra depois de assinar…" em
  `tests/integration/family-order-postgres.test.ts` (`FAMILY_ORDERS_TEST_DATABASE_URL`).

## As duas portas do pacote da família (proposta Família, 04/12/2026)

"Um único pacote, vendido por duas portas"; "Conteúdo e ordem diferentes; o quadro do pacote e o
preço são idênticos nas duas." `/familia` (porta dos pais: cursos em trilhas, dúvidas na aula,
comunidade, criação de jogos incluída) e `/kids/familia` (porta do Kids: trilhas por faixa,
ferramentas, aparelho autorizado e "E tem mais: o pacote também é para você").
- **Fonte única:** `content/familia-portas.ts`. `QUADRO_DO_PACOTE` e `precoDoQuadro` são
  reexportados do Core (`FAMILY_PACKAGE_BOARD_TEXT` e `familyPackagePrice`, montados de
  `FAMILY_PACKAGE_BOARD`, conferido contra `family-pricing.source.json` num teste do Catalog; o
  cadeado do app Família mostra o mesmo quadro);
  `PORTAS.pais|kids` só têm o alto e as seções. Componentes `components/familia/PortaDaFamilia.astro`
  e `QuadroDoPacote.astro` (recebe só os `links`, nenhum texto ou preço da porta).
- **Botões:** "Assinar por mês"/"Assinar por 12 meses" → `COMMUNITY_URL/conta/assinar?plano=&porta=`
  (`assinarHref`; a porta é só atribuição, o preço cobrado é a cotação do Catalog). ⚠️ Essa tela de
  assinatura no Família é a compra da P1-18 e ainda não existe.
- **Fechadas:** `FAMILY_COMMERCE_ENABLED` (env do funil, `'true'|'false'`, padrão `false`) → 404.
  Ligar só depois dos cenários de aceite, com a tela de assinatura pronta e a variável criada no
  serviço do funil no Railway (e então em `.railway/variables.ts`). Hoje `noindex` e fora do sitemap;
  a página não chama a borda.
- ⚠️ Fica para o trabalho editorial: "quem ensina" (a proposta põe na porta dos pais; depende do
  acordo de imagem e autoria) e as imagens.
- Testes: `tests/unit/familia-portas.test.ts` e `tests/browser/familia-portas.ts` (depois de
  `bun run build`; o quadro com o mesmo HTML nas duas, links, âncora, 320 a 1440 px; capturas em
  `tmp/familia-portas`).

## Revisão Família — fronteiras comerciais (04/12/2026)

- Bibliotecas avulsas: `account-library.offersForAccount` recebe página/busca/cursor estritos
  (padrão 20, máximo 50 por página). Requalifica sessão e família atuais e envolve o cursor
  Catalog com hash conta+família+busca; quem já tem o catálogo digital recebe lista vazia sem
  continuação. `gatewayFamilyPackageCatalog` usa POST HMAC com o corpo inteiro assinado em
  `/catalog/internal/family-prices/libraries` e `/libraries/lookup`, somente consumer `funnel`,
  privado/no-store. Não há GET legado nem catálogo global truncado. Cotar usa lookup exato
  ID+slug, não busca na primeira página; mantém os checks de nonce, vínculo obrigatório e
  condição mensal (`subscription/billing_cycle/1`) ou anual (`one_time/fixed12/null`).
  Testes dirigidos: `family-account-library.test.ts`, `family-library-offers-transport.test.ts`;
  a prova PG Catalog `family-library-offers-pagination.test.ts` cota ambas fora da primeira página.

- `familyState` inclui versões dos pedidos, efeitos e autorizações de crédito. Capturar ANTES
  da cobertura; comparar sob a trava `family-order:<familyId>` antes de aceitar pedido novo.
  Grant/revoke usam a mesma trava, e seus instantes efetivos são posteriores à espera e nunca
  anteriores à concessão. Replay conhecido não é uma compra nova. Nenhum HTTP sob locks.
- Avisos anuais: Funnel0035 guarda tentativas/leases por30/7. Seleção devida e base completa
  precedem LIMIT; falhas são adiadas com justiça durável. Envio aceito+ACK no mesmo commit,
  Messaging idempotente pela chave existente. Não marcar envio em falta de contato/erro.
- O anual à vista leva `familyBasis` pelos12 meses; renovação explícita não recebe bônus.
  O consumidor confere histórico factual do Payments, independente da ordem dos webhooks.


## Criança extra acompanhando a mensalidade da base (proposta Família, 04/12/2026)

"No mensal, o próximo período cobra R$ 297 e os extras ativos pelo preço previamente aceito";
"Remover um extra interrompe a renovação daquele componente e mantém o período pago". A extra
coterminal numa base MENSAL é cobrada uma vez pelos dias até o fim do mês; depois disso ela entra
na assinatura da base e renova junto. Arquivos: `family-order/recurring-riders.ts` (regras, fila e
ações), `recurring-rider-store.ts` (Postgres, tabela `funil.recurring_riders`, migration 0037) e o
adaptador `gatewayRecurringAmounts` (`POST /payments/subscriptions/:id/recurring-amount`).

- **Linha da extra:** criada no `settle` do pedido da extra quando a geração 1 dela é entregue. A
  base é a entrega concluída da geração 1 de OUTRO pedido da família cuja fonte
  (`receipt.source.id`) é o `licenseId` da extra; precisa ser `billing_cycle` de 1 mês com cobrança
  `subscription` paga. Base de 12 meses, mês zerado pelo crédito ou sem assinatura: sem linha (a
  extra termina com o período). Estados `joining → active → leaving → ended`, mais `review`.
- **Fila** (`family_order.recurring_rider_cycle`, `SKIP LOCKED` + lease de 2 min): `prepare` roda
  sob a trava `family-order:<familyId>`. Uma mudança por assinatura de cada vez (outra extra com
  mudança pendente ou em `review` adia 5 min). O valor pedido é ABSOLUTO: `amountCents` da cobrança
  da base + o mensal de cada extra `active`/`leaving` ± esta. A chave
  `rider:<pedido>:<componente>:<join|leave>:<seq>` é gravada ANTES da chamada e reaproveitada até o
  desfecho; nenhum HTTP dentro de transação. Desfechos: `confirmed` (recibo da mesma chave,
  assinatura, valor e mensalidade anterior) → `active`/`leaving` com `joined_at`, ou `ended` com
  `left_at`, `seq+1`; `requested` ou sem resposta → mesma chave, 1 min dobrando até 30 min;
  `abandoned` → chave nova em 6 h; `RECURRING_AMOUNT_UNAVAILABLE` → limpa a mudança, 1 h;
  conflito, assinatura ausente, recibo divergente ou revisão do Payments → `review`.
- **Renovação perdida:** se a base já tem um ciclo conferido começando no fim do período da extra
  ou depois, enquanto ela ainda está `joining`, a extra termina com nota (o período pago fica).
- **Gerações novas** (`planOperations` com `riders`, `planRider` em `plan.ts`): um ciclo conferido
  da cobrança da base gera a próxima geração da extra quando foi pago DEPOIS do `joined_at` e
  antes do `left_at`, e a entrega da base daquele ciclo já foi concluída (senão espera). O ciclo
  precisa começar exatamente no fim do período já entregue da extra; senão o componente vai para a
  equipe. `change(base)` re-deriva os pedidos das extras (trava família → base → extra).
- **Entrega:** geração > 1 de extra `existing_family_license` usa `riderCycleComponent` (Core) com a
  versão da base no MESMO ciclo (`riderBaseVersion`) e o fim do período do ciclo; o `fundedAt`
  enviado é o início do período (coterminal começa no `fundedAt`, contrato do Core; o Members foi
  provado assim). Sem a entrega da base conferida → revisão.
- **Fim:** assinatura da base encerrada (`handleClosed`, evento de assinatura numa cobrança de
  assinatura) → `endRecurringRiders` termina as extras da cobrança, inclusive as em `review` (sem a
  assinatura da base não há mensalidade a conferir). Retirar (ação
  `recurring-rider-leave`): `active` → `leaving`; `joining` com mudança pendente continua `joining`
  com `leave_requested_at` (entra e sai em seguida); `joining` sem mudança → `ended` na hora;
  `review` → 409. Listar: ação `recurring-riders`. As duas só para quem cuida da cobrança da
  família (`buyerFamily` + `assertCurrent`; outra família = 404).
- **Extra em conferência: a equipe (tela "Mensalidade da família" do Admin):**
  `POST /api/internal/family-rider-reviews/:action` (`family-order/rider-review-http.ts`, página
  `pages/api/internal/family-rider-reviews/[action].ts`), token interno + identidade da borda
  (`x-auth-user-id|role|status`; inativo, impersonação e sessão de perfil = 403). `rider-reviews`
  (equipe) lista até 100 extras em `review` com a direção derivada (com `joined_at` = saída, sem =
  entrada) e a chave da mudança. `rider-review-retry` (administração, corpo `{orderId, componentId,
  key}`) recalcula a MESMA mudança (mesma seq, mesmo valor: as irmãs ficam seguradas enquanto uma
  está em review) e volta para `joining`/`leaving`; chave diferente da atual = 409 "A conferência
  desta criança extra mudou…"; base sem assinatura ou irmã com mudança pendente = 409. Depois roda
  a fila daquela extra e devolve o desfecho (`FamilyRiderReviewOutcomeSchema`); o Payments responde
  pela chave (replay: confirmada vira `active`, restaurada vira `abandoned`; valor diferente =
  conflito e volta para `review` com o motivo). `rider-review-end` (administração, `+ note` de 10 a
  500) encerra SÓ a extra que nunca entrou na mensalidade (direção `join`): grava
  `"Encerrada pela equipe: <nota>"`, `ended` e `left_at`; a que já está na mensalidade sai pela
  conferência de novo (a Efí precisa parar de cobrar). O ator fica no log
  (`family_order.recurring_rider_review_reopened|ended`) e na auditoria da borda; sem migration.
  Fechar a revisão do Payments primeiro: a tela segura "Conferir de novo" enquanto a mesma chave
  está lá. Testes: o bloco "criança extra em conferência: a equipe" em
  `tests/unit/family-order-recurring-riders.test.ts` e "a equipe confere de novo ou encerra a extra
  em conferência" e "base encerrada também termina a extra em conferência" em
  `tests/integration/family-order-postgres.test.ts`.
- **Porta da conta (a tela da Conta do Família):** `POST /api/internal/family-account/:action`
  (`family-order/account-http.ts`, tabela `familyAccountActions`; página
  `pages/api/internal/family-account/[action].ts`), ações `recurring-riders` e
  `recurring-rider-leave` (mais as do crédito do curso, seção "Crédito do curso avulso", e a
  `subscribe-quote` da assinatura, abaixo). A conta vem SÓ da borda (`x-auth-user-id`, status
  `active`) e a família do Auth (`buyerFamily(accountId)` sem família pedida); o corpo nunca diz a
  família. Exige a sessão regular própria (`guardianSessionFromGatewayHeaders` do Core, portador
  `regular`): perfil, suporte, desktop e Kids recebem 403. Retirar pede login de até 15 min
  (`isRecentGuardianAuth`), senão 403 `PARENT_REAUTH_REQUIRED` com `maxAgeSeconds`. Corpo até 2 KiB
  (413), JSON inválido 400. `listForAccount` devolve `{managesBilling, riders}`: quem não cuida da
  cobrança de uma família ativa (`FamilyOrderConflictError`) vê `managesBilling: false` e lista
  vazia. Os erros do pedido familiar viram HTTP num lugar só, `family-order/http-errors.ts`
  (`familyOrderErrorResponse`: validação 422, conflito 409, ausente 404, dependência 503 com
  `retry-after: 30`), usado também por `http.ts` e `early-exit-http.ts`. Testes:
  `tests/unit/family-account-http.test.ts` e "a porta da conta (Família)" em
  `tests/unit/family-order-recurring-riders.test.ts`.
- **Assinatura do pacote pela conta: a cotação (proposta Família, "Um único pacote, vendido por
  duas portas"):** ação `subscribe-quote` da porta da conta (`family-order/account-subscribe.ts`,
  composta em `wiring.ts` por `familyAccountSubscribe`). Corpo `{plano: 'mensal'|'anual', extras:
  0..3}` (`FamilyAccountSubscribeQuoteRequestSchema` do Core); sem login recente (não cobra nada).
  Ordem: `FAMILY_COMMERCE_ENABLED` desligado → 409 "A assinatura da família ainda não está
  disponível." (`FAMILY_PACKAGE_UNAVAILABLE`, antes de qualquer chamada); `buyerFamily` +
  `assertCurrent`; ids das ofertas pelos códigos do Core (`FAMILY_PACKAGE_OFFER_CODES`, slug
  `familyOfferSlug`) com `gatewayFamilyPackageCatalog.offerId` (rota pública da oferta: rascunho
  404 ou não ativa = 409 "ainda não disponível"; outro código ou outro modelo que não `family_v2` =
  dependência); a extra só é procurada com `extras > 0`; cobertura do Members; cotação nova no
  Catalog (`POST /catalog/internal/family-prices/quotes`, ids novos de cotação e de contexto,
  conferidos na volta). A recusa `FAMILY_QUOTE_NOT_ELIGIBLE` chega com a frase do Catalog (422
  `FAMILY_ORDER_INVALID`); `FAMILY_COMMERCE_DISABLED`/`FAMILY_PRICE_UNAVAILABLE` = 409 "ainda não
  disponível". Vista `FamilyAccountSubscribeQuoteViewSchema`: componentes `base`/`extra` com os
  valores da linha, termos, garantia, meios, `endsWithBase` (`coTerm`) e `renewal`
  (`renewsLicense`); `paymentMethods` = os meios comuns a todos (a mensal é só cartão); o crédito do
  curso é o mesmo `courseCreditOptions` sobre a base cotada, com `owner: 'self'|'other'` no lugar do
  id do outro adulto. Componente que não foi pedido = dependência do Catalog. Testes:
  `tests/unit/family-account-subscribe.test.ts` (ação e adaptador) e o bloco "cotação da
  assinatura" de `family-account-http.test.ts`. As ofertas precisam estar preparadas, publicadas e
  ATIVAS no Admin (e o `FAMILY_COMMERCE_ENABLED` do Catalog e do funil ligados) para cotar.
- **Assinatura do pacote pela conta: o pedido e o estado:** ações `subscribe-order` e
  `subscribe-status` (`orderForAccount`/`statusForAccount` em `account-subscribe.ts`). O pedido
  (`FamilyAccountSubscribeOrderRequestSchema`, corpo até 8 KiB pelo `maxBodyBytes` da ação; as
  outras seguem com 2 KiB) é o MESMO `FamilyOrderService.create` do pedido familiar, com a conta
  da sessão, o e-mail da conta no pagador (`x-auth-user-email`, `session.email` de
  `FamilyAccountAction.run`: a compra aparece em Minhas compras do Payments e a pausa acha a
  assinatura; sem e-mail = 409) e o aceite carimbado pelo relógio do servidor. ⚠️ O hash do pedido
  inclui o aceite: `orders.acceptedAt(conta, chave)` devolve o instante já gravado para a chave e a
  repetição o reaproveita (mesmo pedido, nunca outro); duas abas ao mesmo tempo: a que perde recebe
  o conflito da chave, relê o instante da vencedora e repete uma vez. Cartão = `recurringCard` e
  `oneTimeMethod` cartão; Pix = só `oneTimeMethod` (a mensal recusa com "A assinatura mensal exige
  cartão e dados do pagador."). Sem login recente (é a própria conta pagando). Fechado pelo
  `FAMILY_COMMERCE_ENABLED` antes de qualquer chamada. O estado (`{orderId}`, só da própria conta;
  outra = 404) vira `FamilyAccountSubscribeOrderViewSchema`: `paid`/`delivered`/`inReview` por
  componente, `inReview` do pedido sem o motivo interno, e o Pix só da cobrança única `dispatched`
  com `paymentId` (`gatewayPixCharges`, `GET /payments/:id`: só `PENDING` mostra o QR; outro id ou
  Payments fora = 503, nunca "sem Pix"). Nenhum id de pagamento sai. Pedido de Pix aberto segura
  outro pedido da família até expirar ou ser pago ("A família já tem um pedido aguardando
  pagamento"): a tela guarda a chave e o `orderId`. Testes: o bloco "o pedido e o estado" e o
  adaptador do Pix em `tests/unit/family-account-subscribe.test.ts`, o bloco "pedido e estado da
  assinatura" de `family-account-http.test.ts` e "assinatura pela conta: o aceite gravado…" em
  `tests/integration/family-order-postgres.test.ts` (`FAMILY_ORDERS_TEST_DATABASE_URL`).
- **Ingresso da oficina oficial pela conta (proposta Família, Etapa 4, 05/12/2026):** ações
  `workshop-quote` (2 KiB) e `workshop-order` (8 KiB, sem login recente, como o `subscribe-order`)
  em `family-order/account-subscribe.ts`; o estado é o `subscribe-status`. Fechadas pelo
  `FAMILY_COMMERCE_ENABLED` ("A venda das oficinas ainda não está aberta.").
  - **Cotar** (`{operationId, cohortId, profileId}`): `buyerFamily` + `canSelectProfiles` (criança
    de outra família = 422) e a reserva no Members (`gatewayWorkshopHolds` →
    `/members/internal/commerce/workshop-holds`, 60 min). Devolve título, fuso, encontros, preço,
    total, garantia e o texto do ingresso com o hash (`workshopTicketTerms`). Reserva vencida ou
    turma fora da venda = 409.
  - **Pedir:** `createWorkshopForAccount` só aceita o corpo que a sessão autorizou
    (`assertFor('workshop-order')` + reconstrução, como o `createForAccount`). Confere de novo a
    criança, relê a MESMA reserva (mesma operação), confere versão e hash do texto ("O texto do
    ingresso mudou. Leia de novo antes de pagar.") e monta o pedido só do ingresso
    (`workshop-ticket.ts`: componente `workshop_occurrences` com uma
    `official_workshop_participation` por encontro, `participantId` = a reserva, rateio e prazos
    do Core; cotação sintética sem o Catalog). O resto é o `persistBuiltOrder` de sempre: Pix ou
    cartão, idempotência pela chave, entrega ao Members no pagamento.
  - **Turma exclusiva** (decisão preservada 9): `workshop-group-quote` (reserva a turma inteira
    no Members, `holdGroup`, sem escolher criança) e `workshop-group-order` (8 KiB). O pedido é o
    mesmo `createWorkshopOrder` com `exclusive: true` e `profileId: null`
    (`createWorkshopGroupForAccount` confere o corpo autorizado), montado por
    `buildWorkshopGroupTicket`: um recurso `official_workshop_group`, `profileCapacity` = a lotação,
    preço do grupo por encontro e o texto `liveGroupTermsText`.
  - **Turma cancelada por não formar (07/12/2026, técnica 08, seção 11):**
    `workshop-cancellation.ts` + `workshop-cancellation-store.ts` (tabela
    `workshop_cancellation_refunds`, migration `0042`, uma operação por componente). O ciclo
    (`family_order.workshop_cancellation_cycle`) lê no Members as compras pagas das turmas
    canceladas (`workshop-cancellations`), grava a operação de cada componente com pagamento
    confirmado e devolve cada pagamento inteiro com a chave
    `workshop-cancellation:<turma>:<componente>:<pagamento>` (repetir consulta). Recusa do Payments
    ou pagamento sem id = `review` (a equipe); crédito aplicado não volta como dinheiro. ⚠️ O cartão
    SEMPRE cai em `review`: o Payments não faz devolução parcial no cartão
    (`PARTIAL_REFUND_NOT_SUPPORTED`), e o estorno integral é da equipe no Admin. Por isso o
    `review` vai ao log (`family_order.workshop_cancellation_review`) e aparece no Admin › Família
    (`workshopRefunds` da visão da saída antecipada, `workshop-refund-overview.ts`, que mostra
    também as desistências da turma exclusiva). Members fora não para as operações já gravadas.
    Teste: os casos da turma cancelada em `tests/integration/family-workshop-order-postgres.test.ts`.
  - **Compra que fecha sem pagamento (07/12/2026):** com o pedido `canceled` (cobrança recusada,
    vencida ou falha) ou `expired` (pedido parado), `releaseWorkshopHolds` em
    `checkout-components.ts` devolve na hora a vaga (`release`, o `participantId`) ou a turma
    (`releaseGroup`, o `offeringId`). A operação vem da linha da cotação
    (`quantityBasis.operationId`, a mesma da reserva), porque o Members só libera com ela e só o
    que ainda está `held`. Repetir pede a mesma liberação, e uma vaga confirmada nunca é desfeita.
    Roda no `handleClosed`, no `proceed` e no `closeUncharged` do ciclo. Falha fica no log
    `family_order.workshop_release_failed`, e a varredura do Members ainda libera a reserva no
    prazo. Teste: `tests/integration/family-workshop-order-postgres.test.ts` (o Pix que vence).
  - **Desistência da turma exclusiva (06/12/2026, CDC art. 49):** ação `workshop-group-withdraw`
    (`{cohortId}`, login recente). `workshop-withdrawal.ts` acha a compra pelo pedido gravado
    (`snapshot @> official_workshop_group`), grava a operação (`workshop_withdrawals`, migration
    `0041`, uma por componente), pede ao Members a liberação (a régua do prazo é dele; recusa apaga a
    operação e volta a frase) e devolve no Payments cada pagamento confirmado do componente, com a
    chave `workshop-withdrawal:<operação>:<pagamento>` (repetir consulta). `refunded` só com a
    confirmação do provedor; pendente ou Payments fora: a fila `family_order.workshop_withdrawal_cycle`
    retoma com a mesma chave; recusa do Payments ou pagamento sem id: `review` (a equipe). Crédito
    aplicado não volta como dinheiro. Testes: `tests/unit/family-workshop-withdrawal.test.ts` e o
    fim do caso da turma exclusiva em `family-workshop-order-postgres.test.ts`.
  - Testes: `tests/unit/family-account-workshop.test.ts`, `workshop-ticket.test.ts`, o bloco do
    ingresso em `family-account-http.test.ts` e
    `tests/integration/family-workshop-order-postgres.test.ts` (`FAMILY_ORDERS_TEST_DATABASE_URL`).
- **Biblioteca avulsa pela conta (proposta Família: "avulsos para não assinantes", 05/12/2026):**
  ações `library-offers` e `library-quote` da porta da conta (`family-order/account-library.ts`,
  `createAccountLibrary`, composta em `wiring.ts` por `familyAccountLibrary`); sem login recente e
  com 2 KiB. Fechadas pelo `FAMILY_COMMERCE_ENABLED` antes de qualquer chamada (409 "ainda não
  disponível"). A vitrine: `buyerFamily` + `assertCurrent`, cobertura do Members e, se a assinatura
  vigente inclui o catálogo digital, `{includedInSubscription: true, items: []}` sem chamar o
  Catalog; senão os itens de `GET /catalog/internal/family-prices/libraries`
  (`gatewayFamilyPackageCatalog.libraryOffers`, lista conferida por `FamilyLibraryOfferListSchema`;
  lista vazia é resposta de verdade; 409 de venda desligada = "ainda não disponível"; o resto =
  dependência). A cotação (`{libraryId, slug, plano}`, `FamilyAccountLibraryQuoteRequestSchema`):
  a biblioteca precisa estar na vitrine com o mesmo id e slug e com preço naquela condição (senão
  422 "Esta biblioteca não está à venda nesta condição."); a oferta vem de
  `familyLibraryOfferCodes(libraryId)[plano]`, nunca do corpo; a cobertura leva o slug e o assinante
  recebe 422 "Incluído na sua assinatura."; a volta do Catalog precisa ter um componente só, com a
  mesma oferta, quantidade 1, `benefits.library` = slug e, quando houver, `libraryBinding.libraryId`
  igual (senão dependência). Vista `FamilyAccountLibraryQuoteViewSchema`. O pedido e o
  acompanhamento são os da assinatura (`subscribe-order`/`subscribe-status` com `courseCredit:
  null`). Testes: `tests/unit/family-account-library.test.ts`, o adaptador em
  `family-account-subscribe.test.ts` e o bloco "biblioteca avulsa" de `family-account-http.test.ts`.
- **Limites conhecidos:** entrar ou sair a menos de 1 dia da cobrança só vale depois dela (o
  Payments recusa como indisponível e a fila tenta depois); a renovação perdida encerra a extra; o
  cliente HTTP do funil espera 10 s e a rota da borda 35 s, então resposta lenta é repetida pela
  mesma chave. Ordem de deploy: Payments → Gateway → Funil para o valor recorrente; Members antes do
  Funil para a entrega da extra renovada; Core/Funil → Gateway → Família para a porta da
  conta.
- Testes: `tests/unit/family-order-recurring-riders.test.ts` (regras, fila, ações, adaptador),
  os casos de `planRider` em `family-order-plan.test.ts`, as ações em `family-order-http.test.ts`
  e os dois cenários "proposta Família" da mensalidade em
  `tests/integration/family-order-postgres.test.ts` (`FAMILY_ORDERS_TEST_DATABASE_URL`, rodados num
  Postgres local em 04/12/2026).
- **O dinheiro do ciclo com extras (decisão de 05/12/2026):** a cobrança da renovação traz a base
  e as extras juntas. O pedido guarda a parte de cada extra (`monthly_cents` da linha). O bônus do
  embaixador não muda: renovação não converte (referrals) e a primeira cobrança da base nunca leva
  extra, porque a extra só entra depois da cobrança proporcional dela. O Fiscal emite uma nota pelo
  total pago no ciclo, com a descrição do pacote: é o mesmo serviço. Devolução de parte do ciclo
  passa por `payment.partially_refunded` (Payments), que reduz bônus pendente e nota agendada.

## Saída antecipada do anual com devolução por componente (proposta Família, 04/12/2026)

`src/server/family-order/early-exit.ts` (regras e orquestração), `early-exit-store.ts`
(Postgres, tabela `funil.component_early_exits`, migration 0036) e `early-exit-http.ts`
(`POST /api/internal/family-early-exits/:action`, só pela borda com JWT da equipe: `early-exits`
lê, `early-exit`/`early-exit-resume` são da administração; sessão de suporte e de perfil → 403).

- Elegível (`earlyExitRole`): componente avulso pago e entregue, base de 12 meses ou criança
  extra desse plano (12 meses no mesmo carrinho ou coterminal avulsa). Mensal, mês sem cobrança
  do crédito do curso e bibliotecas ficam fora (o mensal só não renova). Renovação já paga da
  família começando no fim do período → 409 (tratar a renovação antes).
- A saída vale na hora do pedido (`endsAt` gravado no `begin`). O Members encerra
  (`license-early-ends`, a base leva as extras vinculadas) e devolve, por fonte, o período
  comprado. Cada fonte é ligada ao pedido pela entrega concluída (`receipt.source.id`) e o
  dinheiro é a soma dos financiamentos `payment` confirmados do componente: crédito não é
  dinheiro devolvido ("Não descontar crédito promocional como se fosse dinheiro"). A memória
  é a de `refundUnusedDays`, limitada ao já devolvido por outras saídas do mesmo componente.
- Sem exatamente um pedido e um pagamento conferíveis, a linha vai para a equipe
  (`needs_review`), nunca se devolve valor não conferido. Cada linha pede
  `/payments/partial-refunds` com a chave `early-exit:<operação>:<fonte>`; só `succeeded` conta
  como devolvido. Recusa do Payments (cartão, saldo, outro estorno) → `needs_review`; sem
  resposta → continua `pending` e o ciclo (`family_order.early_exit_cycle`, parada há 2 min)
  consulta pela mesma chave. Repetir a mesma operação retoma, nunca duplica; outra operação
  sobre o mesmo componente recebe `not_active` do Members.

## Crédito do curso avulso no pedido familiar (proposta Família, 04/12/2026)

O crédito do curso SUBSTITUIU o crédito de carteira (`credit_applications`) no pedido familiar. A
regra é a do Core (`familyCourseCredit`); o funil junta os fatos de cada dono e reserva no Payments.
- **Entrada:** `CreateFamilyOrderInput.courseCredit = {sourcePaymentId, expectedCreditCents} | null`
  (o `creditCents` saiu). `expectedCreditCents` é o ACEITE explícito do valor: diferente do que a
  regra dá agora → 422 "O valor do crédito do curso mudou…".
- **Resolução** (`family-order/course-credit.ts`, `resolveOrderCourseCredit`, antes de gravar o
  pedido): adultos atuais pelo Auth (`FamilyAuthority.courseCreditAdults`, op `course_credit_scope`;
  quem compra precisa estar entre eles), cursos pelo Members (`/members/internal/commerce/standalone-courses`)
  e dinheiro/reserva pelo Payments (`/payments/course-credits/sources`, até 50), adaptador
  `gatewayCourseCreditFacts`. Titular divergente entre Members e Payments, ou resposta de outra
  conta, é indisponibilidade (nunca "sem curso"). Primeira assinatura = `activeFamilyPlan === null`
  E nenhuma base FINANCIADA da família em outro pedido (`store.familyHadBase`, mesma régua
  `baseComponentRow`; 200 ou mais componentes contam como base). A reserva do PRÓPRIO pedido não
  conta como uso (retomada pela mesma chave).
- **Plano de 12 meses e mensal (passos 6 e 9):** `creditableBase` exige base sem `coTerm` e sem
  `renewsLicense`, e devolve `{componentId, base: {netCents, recurring}}`; o valor é o do Core
  (`familyCourseCreditCents`): no anual, até a base inteira; no mensal (`pricingMode:
  'subscription'`), a mensalidade inteira OU no máximo a base menos R$ 3
  (`PLAN_CHANGE_MIN_FIRST_CHARGE_CENTS`, o mínimo de cartão da Efí). Ex.: curso de R$ 197 →
  primeira mensalidade de R$ 100; curso de R$ 297 ou mais → primeiro mês sem cobrança; curso de
  R$ 295 → crédito de R$ 294 e o R$ 1 que sobra aparece como não usado antes do aceite (a opção
  traz `coversFirstMonth`). Biblioteca sozinha ou renovação → "O crédito do curso vale na
  assinatura familiar.". `buildFamilyOrder` recebe `courseCredit {baseComponentId, creditCents}`,
  confere com `familyCourseCreditFitsBase` ("O crédito do curso passa do que a primeira
  mensalidade comporta.") e aloca com `applyCourseCreditToBase`.
  **Mês zerado (passo 9, "base R$ 0 ativa por benefício sem pagamento fictício"):** quando o
  crédito cobre a mensalidade, a base e as extras do MESMO carrinho saem com `duration
  calendar_months` (o intervalo da oferta, 1), `billingAgreementRef: null` e `autoRenew: false`.
  Sem assinatura, não há cartão nem cobrança recorrente: sem extras o pedido aplica o crédito com
  `zeroCharge` e entrega na hora (mesmo caminho do anual zerado); com extras, elas vão numa
  cobrança única à parte. A vigência conta da confirmação e dura um mês (`componentPeriod`). Não
  leva base de bônus (a cobrança não tem a base). Continuar é uma nova contratação da mensalidade
  a partir do fim do mês (o Catalog recusa com a data enquanto ele vale; a Efí não tem como cobrar
  depois sem um cartão guardado, e nenhum token é guardado). Ainda NÃO entra o
  cupom (`couponCents: 0`). O estorno do curso já usado é do Payments + Admin (conferência do
  pedido ligado, a reserva fica APPLIED e o pedido NÃO é cobrado de novo; ver o CLAUDE.md do
  Payments).
- **Autorização do titular** (passo 7, "Se quem contrata for o outro adulto, o titular autoriza o
  uso do benefício"): tabela `course_credit_authorizations` (migration `0034`, tabela nova; uma
  viva por família e curso pelo único parcial `revoked_at is null`; CHECK titular ≠ adulto;
  revogar só marca `revoked_at`), porta `CourseCreditAuthorizations` e
  `createCourseCreditAuthorizationStore` (dar/trocar sob a trava da família + curso). O
  `ownerAuthorized` da regra é `courseCreditOwnerAuthorized` (Core): o próprio titular, ou a viva
  exata (família, pagamento, titular e quem compra). Os dois seguem tendo de estar entre os adultos
  atuais do Auth no pedido, então titular que saiu da família não leva crédito. Ações internas
  (`/api/internal/family-orders/:action`, token do funil, conta do BFF):
  `course-credit-authorizations` `{accountId}` → cursos do titular e as vivas;
  `course-credit-authorize` `{accountId, familyId, sourcePaymentId, granteeAccountId}` (curso
  avulso do próprio titular, não estornado, sem reserva; os dois adultos atuais lidos pela
  autoridade de quem vai contratar, porque só quem cuida da cobrança contrata);
  `course-credit-authorization-revoke` `{accountId, familyId, sourcePaymentId}` (pedido com o
  crédito já reservado segue com o aceite dado). Logs `family_order.course_credit_authorized` /
  `_authorization_revoked`, só ids. **Pela conta do Família** (porta da conta, `account-http.ts`):
  `course-credits`, `course-credit-authorize` e `course-credit-authorization-revoke`
  (`family-order/account-course-credit.ts`, `createAccountCourseCredit`). O corpo é só
  `{sourcePaymentId}`; a família vem de `buyerFamily` + `assertCurrent` e o outro adulto de
  `courseCreditAdults` (exatamente um outro adulto; sem ele, autorizar é 422 com a frase).
  Autorizar e deixar de autorizar pedem login de até 15 min. A lista marca `authorized` só para a
  viva desta família e deste outro adulto; sem família ativa, `otherAdult: false` e nada marcado.
  Testes: `tests/unit/family-account-course-credit.test.ts` e o bloco do passo 7 em
  `family-account-http.test.ts`.
- **Primeira mensalidade reduzida:** `order_charges.first_charge_cents` (migration `0033`, CHECK:
  nulo, ou cobrança `subscription` com ≥ 300 e < `amount_cents`) guarda a primeira cobrança
  (preço cheio − crédito da base). O `dispatch` manda ao Payments `createSubscription({...,
  courseCredit: {firstChargeCents, courseCreditId: order.creditApplicationId}})`, que vira
  `firstChargeAmountInCents` + `courseCreditId` no `POST /subscriptions` (o Payments só aceita a
  redução com a reserva iniciada para este pedido, esta cobrança e este valor). Sem reserva
  guardada não despacha. `adoptPayment` compara o valor com `coalesce(first_charge_cents,
  amount_cents)` (resposta perdida da primeira cobrança reduzida é adotada).
- **Persistência:** `family_orders.credit_source_payment_id` (migration `0032`, CHECK só com
  crédito > 0); `credit_application_id` guarda o id da reserva do curso.
- **Ciclo da reserva** (`CreditsPort`, `gatewayCredits` em `/payments/course-credits*`): `reserve`
  → `start(targets)` ANTES do `beginDispatch` (todas as cobranças do pedido, por id; falha nunca
  deixa `attemptedAt` sem cobrança; recusa → `holdCredit` e log `family_order.credit_refused`
  com `decision: 'start'`) → `apply(id, zeroCharge)` (`zeroCharge` = pedido sem cobrança, 100%
  crédito) ou `release`. Recibo conferido por operação, comprador, pedido, família, origem e valor.
  Recusa só por código canônico em 409/422 (`COURSE_CREDIT_NOT_ELIGIBLE|SOURCE_BUSY|FAMILY_TAKEN` →
  `not_available`; `COURSE_CREDIT_CONFLICT` 409 e `NOT_FOUND` 404 → `conflict`); 503
  `RELEASE_PENDING` e o resto são indisponibilidade.
- **Tela:** ação interna `course-credit-options` (`{accountId, baseNetCents, baseRecurring}` → `{options}`: curso,
  titular, prazo, pago, quanto abate, o que sobra e a recusa com a frase de
  `COURSE_CREDIT_REFUSALS`). Sem rota no Gateway, como as outras ações do pedido familiar.
- ⚠️ A base do plano de 12 meses é `fixed`, e `familyReferralBasisMetadata` só grava a base do bônus
  pelo ciclo faturado ou pelos12 meses do anual à vista; renovação explícita fica fora do bônus.
- Testes: `tests/unit/family-order-course-credit.test.ts` (recusas, aceite, primeira assinatura,
  opções), `family-order-credit-gateway.test.ts` (contrato HTTP), `family-order-http.test.ts` e o
  bloco "primeira base" e os casos de crédito de `tests/integration/family-order-postgres.test.ts`
  (`FAMILY_ORDERS_TEST_DATABASE_URL`, rodado num Postgres local em 04/12/2026).

## Avisos de 30 e 7 dias do plano de 12 meses (proposta Família, 04/12/2026)

Fila extra do relógio do pedido familiar (`cycle-runner.ts` aceita filas extras com trava própria;
`wiring.ts` a compõe; `deps.ts` passa `accountUrl` = `COMMUNITY_URL/conta`, a conta no Família onde
a família renova). `family-order/annual-notices.ts` (`createAnnualRenewalNotices`): no máximo uma
volta a cada 10 min por processo, só das 8 h às 21 h de São Paulo; o prazo devido vem do Core
(`familyAnnualNoticeDue`); o contato é de quem comprou (`/auth/internal/users/emails` pelo Gateway,
lotes de 100; contato ilegível fica sem aviso, Auth fora do ar interrompe a volta) e o envio é o
modelo `family-annual-renewal-notice` do Messaging com a chave
`annual-renewal:<pedido>:<componente>:<dias>`. Só depois do envio aceito grava
`funil.annual_renewal_notices` (PK pedido+componente+prazo, prazo restrito a 30/7; migration
`0031`). `annual-notice-store.ts`: base de 12 meses (`calendar_months` 12, espelho SQL de
`isFamilyBaseDelivery`, conferido de novo no Core) com operação de entrega concluída, componente
sem retenção, `period.endsAt` na janela, sem o aviso de 7 dias e sem renovação PAGA da mesma família
(`renew_license` financiada começando no fim deste período). Reembolso por componente ainda não
existe; quando existir, a fila precisa pular o componente devolvido. Testes:
`tests/unit/family-order-annual-notices.test.ts`, a fila extra em `family-order-cycle.test.ts` e o
SQL em `tests/integration/family-order-annual-notices-postgres.test.ts`
(`FAMILY_ORDERS_TEST_DATABASE_URL`, também nos dois workflows de CI).

## Pedido familiar: renovação do plano de 12 meses (proposta Família, 04/12/2026)

`buildFamilyOrder` (`family-order/build-order.ts`, `acquisitionOf`): a base cotada com
`renewsLicense` vira a aquisição `renew_license` (licença e versão renovadas, período novo da
cotação) e cada criança extra da mesma cotação (sem `coTerm`) vira `scheduled_license` com o mesmo
período; o resto continua `new_license`. Assim o pagamento antes do fim nunca adianta o período: o
plano de entrega usa o período congelado. Os avisos de 30 e 7 dias estão na seção seguinte. Fixtures
`ANNUAL_PLAN`/`ANNUAL_EXTRA`; teste: o caso "renovação do plano de 12 meses" em
`tests/unit/family-order-plan.test.ts`.

## Pedido familiar: assinatura paga cancelada a pedido (proposta Família, 04/12/2026)

`handleClosed` (`checkout-components.ts`) recebe do webhook o `cancellationOrigin` do
`subscription.canceled`. Cobrança de assinatura já PAGA e origem de pedido
(`subscriptionEndedByRequest`, Core) → `members.endSubscription` para cada componente da cobrança
(`operationId = stableUuid(assinatura, componente, 'subscription-end')`, reentrega repete a mesma
operação; Members fora do ar → 502 e o Gateway reentrega). Falta de pagamento e sinal externo da
operadora mantêm a carência. Porta `MembersDelivery.endSubscription`, adaptador
`/members/internal/commerce/subscription-ends`. Testes: "cancelar o mensal a pedido" em
`tests/integration/family-order-postgres.test.ts` (`FAMILY_ORDERS_TEST_DATABASE_URL`) e o
contrato do evento em `family-order-payments-contract.test.ts`.

## Pedido familiar: origem da assinatura da base (proposta Família, 04/12/2026)

`dispatch` (`checkout-components.ts`) grava `billingAudienceSource: FAMILY_ORDER_BILLING_SOURCE` no
`metadata` da ASSINATURA da base (junto de `familyOrderId` e `chargeId`). É o que faz o Payments
abrir a regularização com a carência da família (7 dias, D0/D3/D7) e os avisos próprios. As
cobranças únicas não levam a origem. Teste: a conferência da cobrança no caso "base paga e ainda não
entregue" de `tests/integration/family-order-postgres.test.ts`.

## Pedido familiar: criança extra numa base vigente (proposta Família, 04/12/2026)

Quando a cotação traz `coTerm` (criança extra com a base da família em andamento),
`buildFamilyOrder` (`family-order/build-order.ts`) monta o componente com pai
`existing_family_license` (a licença e a versão cotadas), duração `co_termed` até o fim da base,
`billingAgreementRef: null` e `autoRenew: false`, mesmo que a oferta da extra seja mensal: ela é
cobrança ÚNICA proporcional (`fundingGroups` → `oneTime`; nada de assinatura nova nem exigência de
cartão por recorrência; o crédito pode financiar). Na base MENSAL a extra passa depois a
acompanhar a mensalidade (seção "Criança extra acompanhando a mensalidade da base"). A entrega manda `parentComponent: null`
(o Members lê a base no banco). Teste: o caso "proposta Família" em
`tests/unit/family-order-plan.test.ts`.

## Pedido familiar: uma base por família (proposta Família, 04/12/2026)

`createFamilyOrderStore().create` (`family-order/store.ts`), sob o mesmo advisory lock
`family-order:<familyId>` da recusa de pedido aberto, recusa um pedido com plano principal
(`isFamilyBaseDelivery` do Core, a mesma régua do `purchaseSourceTerm` do Members) quando outro
pedido da família tem a base FINANCIADA e ainda não entregue (`paid_pending_fulfillment` ou
`needs_review`, `funding_state = funded`, entrega diferente de `completed`):
`FamilyOrderConflictError` "O plano da família já foi pago e está sendo liberado; aguarde antes de
comprar outro." Biblioteca, extra e avulso passam. Snapshot ilegível conta como base (fecha); mais
de 200 componentes pendentes também. Depois de entregue, a base vigente é coberta pela cotação
(`activeFamilyPlan`), não por aqui. Teste: "proposta Família: base paga e ainda não entregue…" em
`tests/integration/family-order-postgres.test.ts` (`FAMILY_ORDERS_TEST_DATABASE_URL`, rodado num
Postgres 16 local descartável em 04/12/2026).

## Pedido familiar: base do bônus do embaixador (proposta Família, 04/12/2026)

`dispatch` (`checkout-components.ts`) acrescenta ao `metadata` da cobrança que leva o plano
principal a base do bônus (`familyReferralBasisMetadata`, `family-order/referral-basis.ts`): oferta
do componente, lista (`grossCents`), dinheiro novo da linha cotada e ciclo (1 ou 12). As outras
cobranças não levam nada. O serviço de indicações paga o bônus proporcional a partir disso.
Testes: `tests/unit/family-order-referral-basis.test.ts` e a conferência da cobrança no caso
"base paga e ainda não entregue" de `tests/integration/family-order-postgres.test.ts`.

## Pedido familiar: biblioteca publicada pelo Members (P1-10, 02/12/2026)

`gatewayLibraryDirectory` (`family-order/gateway-adapters.ts`, ligado em `wiring.ts`) pergunta
`POST /members/internal/activity-libraries/published {slug}` (HMAC `funnel`). `null` é resposta
de verdade (biblioteca não publicada, o pedido recusa com a dependência); status ou corpo fora de
`PublishedActivityLibraryAnswerSchema`, ou slug trocado, é indisponibilidade
(`OrderDependencyUnavailableError`), nunca "não publicada". A porta pendente da P1-10 saiu; família
(P1-02) e ingresso (P1-16) continuam pendentes. Teste: `tests/unit/family-order-library-directory.test.ts`.

## Período recorrente exige prova explícita, inclusive no primeiro ciclo

Não existe initialCyclePeriod/paidAt+interval no consumidor. Ciclo sem
VERIFIED_PERIOD fica awaiting_period, dinheiro confirmado preservado e sem
licença. period_confirmed atualiza o mesmo paymentId e planeja sem débito novo.
Hash do snapshot compara JSON bruto persistido; não usar parsed.data após
trim. SQL34/240, regras/contrato14/75 e probe2/30; review independente limpo.
045004 permanece aberta no produtor Payments e na qualificação dos períodos
anteriores. Não ativar oferta por esse avanço isolado.

## Recusa e integridade antes do efeito financeiro (01/12/2026)

Funnel0028 persiste initial_outcome; assinatura dispatched recusada ou de
resultado legado desconhecido impede avulsos no retry até pagamento canônico.
Não cancelar a assinatura recuperável. Snapshot inválido sempre vira revisão,
inclusive antes de financiar: snapshot_invalid_at conserva a interrupção e
retira o pedido da fila de crédito. settleCredit valida antes dos efeitos e
beginDispatch reconfere sob o lock do pedido (sem HTTP). SQL34/231, RED dos dois
sintomas e review independente limpo. Reviews045003/005 resolvidas;004 ainda
aberta. A unidade não fecha o aceite comercial nem ativa ofertas.

## P1-05: tentativa incerta não expira (01/12/2026)

pending+attemptedAt pode ter criado cobrança mesmo sem recordDispatch. Tanto
staleOrders quanto closeUncharged preservam essa intenção, crédito e bloqueio
familiar. Só nunca tentada ou definitivamente encerrada pode fechar; não
tratar24h como ausência de efeito. Compõe Payments0032: execução financeira
iniciada/recibo não reciclam por TTL. SQL33/226 inclui pagamento tardio e
expiração sem tentativa; review independente limpo. Reviews045002 resolvida;
recusa retomada/período/hash e aceite P1-05 continuam pendentes.

## Correções financeiras da revisão 001 (29/11/2026)

- Troca guardada com `oldCancel: failed` não é autorização de nova recorrência. A guarda consulta
  `fromSubscriptionId` mesmo se a matrícula venceu, exige a mesma identidade e `CANCELED`/`EXPIRED`
  e persiste a confirmação condicional. `ACTIVE`, erro ou resposta desconhecida bloqueiam.
- Perfil extra usa slot durável livre, nunca `ativos + 1`. `extra-profile-slots.ts` lê somente
  `store.extraProfileClaims(accountId)` (três chaves e eventual fonte legada da oferta extra).
  O lead identifica a fonte mesmo após rotação do checkout. Outra assinatura do mesmo produto
  não impede liberar o slot encerrado. A prova é comparada ao claim atual sob o lock, sem HTTP.
- Slot pedido comprovadamente ocupado dá `EXTRA_PROFILE_SLOT_TAKEN`, mesmo com outra fonte
  desconhecida. UNKNOWN de qualquer slot suspende nova intenção enquanto não conciliado; o
  processamento existente continua recuperável, sem abrir outra cobrança. Fontes legadas/manuais
  ativas sem numeração continuam consumindo capacidade. Renovação usa o lead/subscriptionId original.
- Regressões: `tests/integration/family-plan-change.test.ts` (`review002`/`review003`),
  `tests/unit/extra-profile-slots.test.ts` e o teste SQL de slots na mesma revisão.

## `/entrar`: Família e Kids (proposta Família, 03/12/2026)

Fonte: `docs/propostas/sistema-zero-familia-2026-12-03/index.html` ("Três sistemas. Uma identidade
por pessoa."). A página (`src/pages/entrar.astro`, `prerender = false`, `no-store`, `noindex`, tema
Kids) tem dois cartões: **Sistema Zero Família** (adultos responsáveis: e-mail e senha ou código
enviado ao e-mail) e **Sistema Zero Kids** (a criança, no aparelho autorizado pelo código de acesso).
O Escola é etapa posterior e não aparece (nada de "em breve"). O cartão da instituição saiu.
- Textos e links em `src/content/entrar.ts` (`ENTRAR_TEXTOS`, `entrarLinks({ kidsUrl })`).
- O cartão do Família leva ao login do app Família (`COMMUNITY_URL/login`, desde a etapa 1.7). A
  ajuda é uma só, a `/ajuda/entrar` do Kids, que cobre também o código do aparelho.
- O rodapé do site (`Footer.astro`) leva a `/entrar`; a página não chama a borda (fora do teto de
  GET por IP).
- Teste: `tests/unit/entrar-page.test.ts` (textos, links, guardas de cópia, a página e o rodapé).

## O plano de cortesia na leitura do plano (29/11/2026, Famílias e Escolas, lote 16)

Contrato: `docs/familias-e-escolas/contratos/lote-16-cortesia.md` (seções 3.9 e 9.2). Só leitura:
- O `accessSchema` e o `AccessItem` de `member-commerce-plan-group.ts` e o `accessSchema` de
  `family-plan.ts` (com o mapeamento para `FamilyPlanAccessItem`) guardam `origin` (texto livre,
  opcional: o members anterior não manda; um valor novo nunca derruba a leitura). O
  `activeFamilyPlan` e o `resolveFamilyPlanCurrent` do core leem: a cortesia
  (`institution-courtesy`) vira `{state: 'manual', sku: 'plano-familia-codigo', courtesy:
  {accessUntil}}` na tela Planos (todo alvo `not-allowed`; com a elegibilidade `yes`, que a família
  da cortesia tem, o motivo é `manual-plan`), e a vaga da escola sem oferta (`institution`) não é a
  Comunidade manual.
- `FAMILY_PLAN_ACTIVE` e o `enroll-existing-plan` já tratam a cortesia como plano pelo código ativo
  (pelo SKU da oferta). ⚠️ A trava do grupo NÃO: `otherFamilyPlanInAccess` ignora o item com
  `origin: 'institution-courtesy'` (a cortesia não é um plano pago e não segura a reivindicação de
  uma compra antiga; quem decide se a conta pode comprar é a régua do core, que responde `purchase`
  do último dia do mês liberado da cortesia até ela vencer, `courtesyPlanEnding`), e o zod do
  `canReleaseProductClaim` (`member-commerce-claim.ts`) guarda a `origin`.
- Testes: o bloco do lote 16 em `tests/integration/family-plan-change.test.ts` (inclui o último dia
  da cortesia comprando a Comunidade e o plano pelo código com uma reivindicação antiga, provado
  por mutação), os dois casos do lote 16 em `tests/integration/member-commerce-institution.test.ts`
  e o caso da cortesia em `tests/unit/member-commerce-plan-group.test.ts`.

## Conta e Planos: troca, pedido guardado, renovação e perfil extra (29/11/2026, Famílias e Escolas, lote 15)

Contrato: `docs/familias-e-escolas/contratos/lote-15-planos.md` (seções 3, 4, 5, 6, 8.3, 9.4, 10 e
os acertos da revisão). O funil DECIDE e COBRA; a régua é a do core (`@sistemazero/core/family-plan`:
`resolveFamilyPlanCurrent`, `planTargetQuote`, `planChangeCredit`). ⚠️ Dinheiro: nenhuma chamada HTTP
dentro da trava (`withProductLock`) nem dentro de transação. As guardas leem tudo ANTES; a trava só
grava no banco. O ciclo reivindica em transação curta e chama fora.
- **Tabela `funil.plan_changes`** (migration `0025_plan_changes`, por `db:generate`): uma linha por
  pedido; vocabulário em texto com CHECK das listas do core (`PLAN_CHANGE_STATUSES`,
  `PLAN_TARGET_REASONS`, `OLD_PLAN_CANCEL_STATES`, os SKUs do grupo: valor novo exige migration);
  `first_charge_cents` só na troca na hora (com crédito: ≥ 300 e < preço); `available_on` só no
  pedido guardado. Índice ÚNICO PARCIAL `plan_changes_open_uq (account_id) where status in
  ('scheduling','scheduled','paying')`: um pedido aberto por conta (o `insert` usa `ON CONFLICT DO
  NOTHING` e devolve `null`). A loja (`member-commerce-store.ts`) tem `store.planChanges` (fora da
  trava: `open`, `get`, `byNewLead`, `transition` condicional `where status = …`,
  `completeForLead` atômico, `releasePaying`, `claimForCycle`, `expireScheduled`) e
  `unit.planChanges` (na trava: `open`, `insert`, `transition`). ⚠️ `transition` que só solta o
  `lease_until` NÃO mexe em `updated_at` (é o relógio das esperas do ciclo).
- **Leitura do estado** (`server/family-plan.ts`, `readFamilyPlanFacts`, prazo TOTAL de 3 s): os
  acessos ativos do members (o zod guarda `productId`, `subscriptionId`, `expiresAt`, `grantedAt`),
  o SKU e o resumo de cada oferta (catálogo), `GET /subscriptions/:id` de cada assinatura do grupo e
  do perfil extra (precisa de `billing` com `paidPeriod`/`paidCycle` e de `pendingOperation`: sem os
  dois, a assinatura conta como sem resposta) e `POST
  /institutions/internal/families/code-plan-eligibility` em paralelo (`getCodePlanEligibility`; 404
  genérico em produção = `unknown`). Leitura incompleta = `unknown` (503 com o código da fonte:
  `CATALOG_UNAVAILABLE`, `PAYMENTS_UNAVAILABLE` ou `INSTITUTIONS_UNAVAILABLE`).
- **Guardas do mini checkout** (`familyPlanGuards`, em `member-commerce.ts` logo depois do
  `institutionOriginGuard`, nas mesmas ações): perfil extra por outra origem → 403
  `EXTRA_PROFILE_REQUIRES_PLANOS`; origem `extra-profile` (`extraProfileOriginGuard`: oferta certa,
  plano ativo ou manual, menos de 3 ativos, `slot` livre resolvido pela fonte → senão `ORIGIN_OFFER_MISMATCH`,
  `FAMILY_PLAN_REQUIRED`, `EXTRA_PROFILE_LIMIT`, `EXTRA_PROFILE_SLOT_TAKEN`); origem `family-plan`
  (`familyPlanOriginGuard`): `purchase` passa pelo preço cheio; `now` monta a troca (no `pay`, a
  cotação de agora tem de bater com o `expectedPriceCents`, senão 409 `PLAN_CHANGE_STALE`);
  `renew-early` (os 6 meses nos últimos 30 dias) liga `stackOnActiveSameOffer`; `scheduled` → 409
  `PLAN_CHANGE_SCHEDULE_REQUIRED`; `not-allowed` → a recusa do motivo (seção 9.3). Com `changeId`:
  a compra do pedido guardado (linha da conta, `scheduled` ou `paying` desta compra, alvo igual,
  `available_on` ≤ hoje, elegibilidade de novo no código; a antiga ainda RENOVANDO segura a compra
  com `PLAN_CHANGE_BUSY`; outro plano renovando, `PLAN_CHANGE_STALE`). ⚠️ A anual da Comunidade tem
  duas cotações: a do catálogo é a do cartão; a do Pix é a mesma oferta com `paymentMethods:
  ['pix']` (`familyPlanQuotes`); no `pay` o meio escolhe, sem o meio vale a que deixa seguir. O
  `institutionOriginGuard` aceita o plano pelo código pela origem `family-plan`.
- **Troca na hora** (`member-commerce-charge.ts`): a reivindicação do grupo é liberada se for da
  compra do plano trocado (`canReleaseProductClaim(…, replacing)`: o lead pago e concedido, achado
  pelo `findLeadBySubscription` ou pela oferta que ele comprou; só banco). Na trava: um pedido aberto
  de outra compra → 409 `PLAN_CHANGE_OPEN`; `prepareSubscription` recebe `firstChargeCents` (recusa
  cupom, compara com o `expectedPriceCents`, manda `firstChargeAmountInCents` só se < preço, põe
  `metadata.planChangeId`) e a linha `paying` entra ANTES do `savePlan`, na mesma transação. A troca
  na hora é só no cartão (409 `PAYMENT_METHOD_NOT_ALLOWED` no Pix). Recusa antes de criar a cobrança
  (`rejectPlan` → `finish`) fecha a linha (`canceled`, `old_cancel = 'not-needed'`; o pedido
  guardado volta a `scheduled`). O retrato da compra leva `planChangeCreditCents` (`chargedPriceCents
  = lista − desconto − crédito`, só na assinatura) e o estado do checkout leva `planChange`
  (`FamilyPlanCheckoutChange`: da cotação no `inspect`, da linha depois do `pay`; só com chave
  `family-plan:`).
- **`afterGrant`** = `composeAfterGrant(confirmInstitutionEnrollments, completePlanChanges)`
  (`members-grant.ts`: todos rodam, o primeiro erro é relançado), em `[action].ts` e no webhook.
  `makeCompletePlanChanges`: `completeForLead` (atômico) e, na troca na hora, cancela a antiga
  (`POST /subscriptions/:id/cancel`, `cancelSubscriptionForPlanChange`, 35 s, corpo `{origin:
  'PLAN_CHANGE', accountId, planChangeId}`): 200 `CANCELED`/`EXPIRED` → `confirmed` (e confere se a
  antiga renovou no meio: `funnel.plan_change.old_renewed_after_switch`); 409
  `SUBSCRIPTION_CANCELLATION_PENDING` → `requested`; rede/5xx/408/429 → `pending` com espera; 404 e
  outros 4xx → `failed`. ⚠️ Falha ao cancelar NÃO lança (a família não fica presa); sai como erro
  alertável (acerto 3) e o ciclo repete. Pagamento que chega depois de a troca ter sido devolvida
  conclui pela compra do lead (`funnel.plan_change.late_payment`).
- **Pedido guardado** (ação `plan-change`, `schedule`): a cotação (cartão OU Pix na anual) tem de
  ser `scheduled`; na trava do grupo, a linha `scheduling` (409 `PLAN_CHANGE_OPEN` com
  `details.changeId`); FORA da trava, a antiga que renova (ou com cobrança em aberto) é cancelada NA
  HORA, e a linha vira `scheduled`. `retarget` troca o alvo e mantém o dia; `cancel` só em
  `scheduled` e não chama o payments (desistir não religa a antiga). Em andamento → 409
  `PLAN_CHANGE_BUSY`; encerrado ou de outra conta → 404 `PLAN_CHANGE_NOT_FOUND`.
- **Ação `plan-options`**: `FamilyPlanOptionsView` (estado, elegibilidade, as cinco ofertas do
  catálogo, uma cotação por oferta do grupo, o pedido aberto e os perfis extras com
  `nextSlot`/`canBuy`/`reason`). As duas ações têm esquema próprio, antes do genérico; só a conta
  Kids (adulto 404).
- **Ciclo** (`server/plan-change-cycle.ts`, `startPlanChangeCycle` em `getDeps()`, a cada 10 min,
  uma volta por vez no processo): `claimForCycle` com `FOR UPDATE SKIP LOCKED` + `lease_until`
  (transação curta) e as chamadas fora; `scheduling` > 2 min repete o cancelamento; `old_cancel`
  pendente repete com espera de 10 min dobrando até 2 h e vira `failed` depois de 48 h
  (`funnel.plan_change.old_cancel_failed`); ⚠️ a troca na hora em `paying` NUNCA tem a antiga
  cancelada; `paying` parado: concluída se paga e concedida, devolvida se o pagamento encerrou ou
  passou de 26 h; o e-mail `plan-change-ready` (`nome`, `plano`, `data`, `link` =
  `KIDS_COMMUNITY_URL/login/responsavel?next=%2Fpais%2Fconta%2Fplanos`, idempotência
  `plan-change-ready:<id>:1` e `:2`) a partir das 8 h de São Paulo e 2 dias depois; o pedido vence
  30 dias depois do dia.
- **Perfil extra**: a reivindicação é por VAGA (`commerceClaimKey(produto, origem)` →
  `extraProfileClaimKey(n)`, `00000000-0000-4000-8000-0000000e00<n em hex>`); a vaga seguinte troca o
  checkout pago (`prepare` com `replaceCheckoutId` e `resetOriginKeys`: as chaves recomeçam só com
  `extra-profile:<n>`). O perfil extra por outra origem antes do lote 15 segue com a chave do produto.
- **Chaves de origem**: `family-plan:<offerRef>`, `family-plan:<offerRef>:<changeId>`,
  `extra-profile:<n>` (antes do fallback `community`); o `store.recover` também casa o `offerRef` da
  origem `family-plan`.
- **Termos**: `/termos/perfil-extra` (`content/termos-perfil-extra.ts`,
  `EXTRA_PROFILE_TERMS_VERSION = 'perfil-extra-2026-12-15'`, `extraProfileTermsFor` no
  `termsForOffer`); o termo do plano pelo código subiu para `plano-codigo-2026-12-15` (compra e
  renovação pela tela Planos com inscrição elegível, a troca a pedido com crédito proporcional, o
  pedido guardado e a renovação antecipada). Textos para a Helena conferir.
- **Página do código** (seção 9.4): E1 e B3 ganharam "Se preferir, pode trocar para o plano pelo
  código, em Conta, na tela Planos. A troca acontece no fim do período pago." (a regra adotada 22
  saiu).
- `deps.ts` ganhou `alert` (stderr e Sentry SEMPRE, qualquer nome de evento; o `log` só espelha
  `*_error`/`*_failed`).
- **Consertos da revisão (code-review em high):** (1) a compra do pedido guardado também espera
  (`PLAN_CHANGE_BUSY`) com o `old_cancel` da linha `pending`/`requested` ou a assinatura atual `busy`
  (o `renewing` já fica falso só com o PEDIDO de cancelamento); (2) no `schedule`, falha DEFINITIVA
  ao cancelar a antiga (404, 4xx) fecha a linha (`canceled`, `old_cancel_failed` com `closed`) e
  responde 424 `PLAN_CHANGE_CANCEL_FAILED` (424 e não 502: todo 5xx do funil conta no disjuntor da borda); o `scheduling` parado no ciclo faz o mesmo; (3) dentro de
  requisição (o `schedule` e o `afterGrant` do `pay`/`status`) o cancelar da troca usa
  `PLAN_CHANGE_CANCEL_REQUEST_TIMEOUT_MS` (12 s, `cancelSubscriptionForPlanChange(id, corpo, {
  timeoutMs })`) para caber nos 45 s da borda; estourou, fica `pending` e o ciclo termina com os 35 s;
  (4) o `prepareCard` também grava `stackOnActiveSameOffer` no retrato (renovação antecipada no
  cartão); (5) a própria linha `paying` reaproveitada na trava recebe a cotação de agora (crédito, 1ª
  cobrança, preço e o ciclo pago).
- Testes: `tests/integration/family-plan-change.test.ts`, `tests/unit/plan-change-cycle.test.ts`,
  `tests/unit/family-plan-funnel.test.ts`, blocos do lote 15 em `member-commerce-origin.test.ts`,
  `gateway-client.test.ts`, `message-templates-contract.test.ts` e
  `member-commerce-postgres.test.ts` (opt-in: índice único parcial, CHECKs, transições, conclusão
  atômica, SKIP LOCKED e lease, a troca na hora com pool de uma conexão). O gateway falso ganhou
  `setCodePlanEligibilityResult`/`setPlanChangeCancelResult` (padrões: 404 genérico e 200
  `CANCELED`) e a loja falsa, `createFakePlanChangeStore` (fiel à real).

## O código da instituição e o plano pelo código (29/11/2026, Famílias e Escolas, lote 14)

Contrato: `docs/familias-e-escolas/contratos/lote-14-codigo.md` (seções 2, 3.2, 5, 7.1 a 7.3 e os
acertos da revisão). O funil é QUEM RECUSA DE VERDADE: o plano pelo código só é cobrado com uma
inscrição pagável de instituição.
- **Guardas do mini checkout** (`server/institution-enrollment.ts`, `institutionOriginGuard`), no
  `member-commerce.ts` logo depois de ler a oferta e ANTES do `quote`, dos termos, do `prepare` e da
  trava (`chargeMemberCheckout`: nenhuma chamada HTTP lá dentro), nas ações `inspect`, `pay` sem
  `resume`, `restart` e `quote` (o `pay` com `resume` e o `status` não passam: o dinheiro já está em
  curso): 1) plano pelo código (`isCodePlanOffer` do core) por origem que não é
  `institution-enrollment` → 403 `CODE_PLAN_REQUIRES_INSTITUTION`; 2) a origem nova com outra oferta
  → 403 `ORIGIN_OFFER_MISMATCH`; 3) `POST /institutions/internal/enrollments/check` (404
  `ENROLLMENT_NOT_FOUND` → 404 `NOT_FOUND`; `payable: false` → 409 `INSTITUTION_CODE_UNAVAILABLE`;
  rede, 5xx, corpo torto ou o 404 GENÉRICO da borda, que é a rota ausente em produção → 503
  `INSTITUTIONS_UNAVAILABLE`); 4) o plano da família ativo (`readFamilyPlan` =
  `resolveAccessOfferSkus`, que agora devolve `{items, skus}`, + `activeFamilyPlan` do core): ativo
  → 409 `FAMILY_PLAN_ACTIVE`, desconhecido → 503 `CATALOG_UNAVAILABLE`. As frases estão em
  `INSTITUTION_COMMERCE_MESSAGES` (o painel do member-shell mostra como vêm). ⚠️ Os itens guardam
  o `accessType` (revisão do lote 14): a Comunidade concedida à mão pela equipe vem do members SEM
  oferta, com a chave-mestra `all_kids_courses`, e o core a conta como o plano completo (o zod
  descartaria o campo não declarado).
- Com o plano pelo código ativo, a origem da inscrição responde 409 `FAMILY_PLAN_ACTIVE` antes
  da trava; renovar e voltar a assinar passam pela origem `family-plan` da tela Planos (lote 15,
  acima).
- **Chave da origem:** `commerceOriginKey` dá `institution-enrollment:<id>` ANTES do fallback
  `'community'` (sem isso a compra do código recuperaria a da Comunidade). O `store.recover` casa
  pela chave e pelo JSON, sem ramo novo.
- **Ação `enroll-existing-plan`** (caso c, S2S do member-shell pela rota `member-commerce`): confere
  a inscrição, lê o plano no servidor e confirma com `planSource: 'plano-existente'` e o SKU achado.
  200 = a `InstitutionEnrollmentConfirmView` do serviço; 409 `FAMILY_PLAN_REQUIRED`, 409
  `INSTITUTION_CODE_UNAVAILABLE`, 404 `NOT_FOUND`, 503 `CATALOG_UNAVAILABLE`/`INSTITUTIONS_UNAVAILABLE`;
  origem errada 400; conta adulta 404. Inscrição que já não espera o pagamento segue para a
  confirmação (idempotente no serviço).
- **Confirmação depois do pagamento:** `GrantMembersDeps.afterGrant` (`members-grant.ts`), chamado
  depois do 200/201 do members e ANTES de `setMembersGranted`; erro vira `GrantRetryError(502)`
  (repetem a reentrega do webhook e a consulta da tela; o grant do members é idempotente). Só na 1ª
  concessão, nunca no ciclo. O `afterGrant` é `makeConfirmInstitutionEnrollments`, ligado em
  `pages/api/internal/commerce/[action].ts` e em `pages/api/webhooks/payments.ts`: as inscrições vêm
  das `origin_keys` do checkout do lead (`store.institutionEnrollmentsForLead`, que devolve
  `{enrollmentIds, productSku}`; o `prepare` junta as origens no mesmo checkout, então um Pix
  confirma as duas inscrições que esperavam por ele); nenhuma → nada (uma consulta a mais por
  concessão, sem índice em `member_checkouts.lead_id`: tabela pequena; o contrato veda migration
  neste lote). ⚠️ Só segue se a oferta comprada é do plano pelo código pela MESMA régua das guardas
  (`isCodePlanOffer`): o SKU do produto da oferta do checkout (`presentation.offer.product.sku`,
  gravado no `prepare`), com o slug comprado (snapshot, `lead_payments.offer_ref` ou
  `lead.offerRef`) só como reserva (revisão do lote 14: uma oferta do produto com slug sem o prefixo,
  criada no Admin, era cobrada e a inscrição nunca confirmada). As inscrições são confirmadas EM
  PARALELO (`Promise.all`, 15 s cada no cliente): o `status` cabe nos 45 s da rota
  `member-commerce` da borda.
  ⚠️ **Acerto 1:** só falha PASSAGEIRA (5xx, rede, tempo esgotado, 408, 429, ou 200 com corpo torto)
  faz lançar, depois de tentar todas; 4xx é DEFINITIVO: registra
  `funnel.institution_enrollment.confirm_rejected` (id da inscrição, lead, status e código, sem PII)
  e segue, para a família que pagou não ficar presa em "processando".
- **Checkout público:** `page-offer.ts` recusa o plano pelo código (`isPageOffer`, `resolvePageOffer`,
  `sellableOnPage` e `pageForOffer`, pelo slug e, com a oferta lida, pelo SKU): uma marcação no
  Admin não abre a venda.
- **Termo:** `content/termos-plano-codigo.ts` (`TERMOS_PLANO_CODIGO`, `CODE_PLAN_TERMS_VERSION =
  'plano-codigo-2026-12-01'`, `CODE_PLAN_TERMS_PATH = '/termos/plano-pelo-codigo'`), página
  `pages/termos/plano-pelo-codigo.astro`; o `termsForOffer` do mini checkout passa por
  `codePlanTermsFor` (SKU `plano-familia-codigo`, só Kids) antes de procurar a página do produto.
  ⚠️ Acerto 2: o termo diz só o que existe (nada de "preço do código enquanto durar o vínculo",
  fim do vínculo ou troca de plano). Texto para a Helena conferir antes da produção. Fora de
  `/codigo/termos` porque `TERMOS` seria um código válido.
- **Páginas `/codigo`: SAÍRAM em 03/12/2026** (proposta Família, sem produto de instituições):
  `pages/codigo/*`, `pages/api/codigo.ts`, `components/codigo/*`, `server/codigo-page.ts` e o
  teste. O preço mensal da Comunidade Kids usado pelo ciclo da troca de plano mudou para
  `server/community-price.ts` (`readCommunityMonthlyCents`, `formatarPreco`). O termo do plano pelo
  código e o comércio dele continuam (revistos na Etapa 2); o "Voltar" dos termos vai à página
  inicial.
- **Cliente da borda:** `checkInstitutionEnrollment` e `confirmInstitutionEnrollment` (15 s,
  `INSTITUTION_CONFIRM_TIMEOUT_MS`), HMAC `funnel` (a consulta pública do código saiu com a
  página). No fake: `setInstitutionCheckResult` (padrão: pagável, ecoando o id), `setInstitutionConfirmResult`
  (padrão: `confirmada`) e `calls.institution*`. A loja falsa compartilhada é
  `tests/fakes/fake-member-commerce-store.ts` (chaves pelo `commerceOriginKey`, como a real).
- Testes: `tests/integration/member-commerce-institution.test.ts`,
  `tests/unit/member-commerce-origin.test.ts`, blocos do lote 14 em `offer.test.ts`,
  `rate-limit-paths.test.ts`, `gateway-client.test.ts` e `member-commerce-postgres.test.ts` (opt-in).
  O bloco do lote 13 de `member-commerce.test.ts` passou a comprar o plano pelo código pela origem da
  inscrição.

## Meio de pagamento da oferta e trava por grupo de planos (29/11/2026, Famílias e Escolas, lote 13)

- **Meio de pagamento conferido no servidor.** `CatalogOfferView.paymentMethods` (`server/catalog.ts`:
  ausente = `null`, todos os meios; lista malformada = oferta recusada, falha fechada) e
  `paymentMethodError(offer, meio, log)` (`server/checkout.ts`): 409 `PAYMENT_METHOD_NOT_ALLOWED`
  ("Esta compra é paga só no Pix."), evento `checkout.payment_method_not_allowed`. Chamado em
  `preparePix` (pix), `startBoleto` (boleto), `prepareCard` e `prepareSubscription` (card), antes de
  cotar e cobrar. A página do funil e o mini checkout da conta passam pelos mesmos handlers; o
  payments não conhece a oferta. A tela pública do checkout não esconde o meio recusado (o plano
  pelo código não está em página nenhuma); a do mini checkout esconde.
- **Trava por GRUPO de planos** (`server/member-commerce-plan-group.ts`): para os SKUs do grupo do
  core (`familyPlanGroupOf`: Comunidade Kids e plano pelo código) o advisory lock e a
  `member_product_claims` usam `FAMILY_PLAN_CLAIM_KEY` (uuid fixo) no lugar do id do produto
  (`commerceClaimKey`): as duas réplicas que cobram os dois planos ao mesmo tempo despacham UMA
  cobrança. A liberação da reivindicação (`canReleaseProductClaim`) também olha os acessos que vêm do
  OUTRO plano do grupo (`otherFamilyPlanInAccess`; o mesmo plano segue a regra de antes, então o
  período seguinte se compra antes de vencer). Revisão do lote 13:
  - o SKU da oferta de cada matrícula é lido ANTES da trava (`resolveAccessOfferSkus`: members e
    catálogo em paralelo, cada oferta uma vez, prazo total de 3 s); dentro da trava só o mapa decide.
    Sem resposta a tempo, 503 `CATALOG_UNAVAILABLE` ("Não conseguimos conferir os planos…"): nada é
    cobrado e a reivindicação fica;
  - a compra que tem a vez só volta à tela (e junta as origens) quando é do MESMO produto; a do
    outro plano dá 409 `PAYMENT_IN_PROGRESS` ("Já existe um pagamento de plano em andamento…");
  - a reivindicação de um plano gravada antes do deploy (com o id do produto) ainda é lida sob a
    chave do grupo (`legacyFamilyPlanClaim`, pelo SKU da compra que a gravou) e sai no `savePlan`
    seguinte ou na recusa do despacho. ⚠️ O advisory lock antigo (pelo id do produto) não é tomado:
    só uma réplica antiga no meio do deploy escaparia.
  O checkout público da página não tem conta: lá não há trava de grupo.
- Testes: `tests/integration/checkout-payment-methods.test.ts`, `tests/unit/member-commerce-plan-group.test.ts`,
  o bloco do lote 13 de `tests/integration/member-commerce.test.ts` e o de
  `member-commerce-postgres.test.ts` (opt-in, `MEMBER_COMMERCE_TEST_DATABASE_URL`).

## Prévia ao compartilhar (WhatsApp e redes, 26/11/2026)

Regra única no `BaseLayout`: toda página manda `og:image` ABSOLUTA (sem `ogImage`, o cartão do site
`/img/compartilhar.jpg`), com `og:image:secure_url`, `type`, `alt`, `twitter:image` e, nos cartões
do funil, `width`/`height` 1200×630. Cada funil tem o cartão JPEG em `${imagesBase}/compartilhar.jpg`
(`funnelOgImage`; gerados das capas por `bun scripts/gerar-cartoes-compartilhar.ts`, fundo desfocado,
≤ 300 KB): as capas WebP do checkout não aparecem com segurança no WhatsApp, e o guia e o curso da
Vivianne mandavam caminho relativo. O TEXTO compartilhado (`og:title`/`og:description`/`twitter:*`)
vem de `content/compartilhamento.ts` (aprovado pela dona, por chave de funil + `bio`): a venda, as
subpáginas da oferta, o checkout e o obrigado de cada produto compartilham o MESMO texto, e nenhum
diz "Pagamento" ou "oferta" (`PALAVRAS_PROIBIDAS`; nas outras páginas, título com essas palavras cai
no texto do site). O `<title>` do checkout passou a `<produto> | Sistema Zero`. Teste:
`tests/unit/share-image.test.ts`. O WhatsApp guarda a prévia por URL: link já compartilhado pode
mostrar a antiga por um tempo (outra query string força a nova).

## A bio do Instagram no estilo Linktree (26/11/2026)

`/` (`src/pages/index.astro`), proposta aprovada pela dona no Canvas da bio: foto do perfil
(`helena-julio-perfil.webp`), "Helena e Júlio", @criecomhelenaejulio, a frase de posicionamento e TRÊS
botões, cada um dizendo para quem é. O principal (azul cheio, selo "De presente para você") leva ao
presente do guia dos pais pela campanha `vilao-em-aliado` (`/i/vilao-em-aliado`); os secundários
(brancos, com contorno) levam ao Desafio Kids e ao Desafio adulto. UTMs da bio
(`utm_source=instagram&utm_medium=bio`, `utm_campaign` por produto, `utm_content` por botão); a
atribuição que a visita já traz (anúncio, evento, cupom) SUBSTITUI as da bio, sem misturar. Ids de
métrica `bio-guia-pais-presente`, `bio-desafio-kids`, `bio-desafio-adulto`. A bio deixou de levar aos
quizzes (a decisão de 20/10/2026 abaixo é história); os quizzes seguem no ar pelos próprios links.
O botão flutuante "Privacidade" das métricas continua (é o controle de consentimento). Testes:
`tests/unit/bio.test.ts`; os browsers `analytics-smoke.ts`/`analytics-panel.ts` usam `bio-desafio-kids`.

## Modo presente = o cartão da venda + a janela do cadastro (26/11/2026)

Decisão da dona: `?presente=<código>` abre a MESMA página e o MESMO cartão da venda. Como no modo
cupom, só mudam a etiqueta ("Um presente de <primeiro nome> para você" / "Um presente da campanha
<título> para você"), o preço da oferta riscado até R$ 0 e o botão "Quero o meu presente", que abre o
cadastro numa janela (`islands/PresenteModal.tsx`, com o `BolsaResgate` e todos os estados dele; Esc,
foco preso e devolvido como no `PreCheckoutModal`). Em volta do cartão, nada pode contradizer um
presente gratuito (preço, pagamento, garantia, "1 ano"): Cadê usa a copy aprovada do presente
(`presenteKidsDaOferta`/`presenteAdultoDaOferta`, prazo e Mural da oferta do presente), guia e Vivianne
usam `GUIA_PAIS_PRESENTE`/`CURSO_PAIS_AUTISMO_PRESENTE`, e o Desafio (sem copy própria de presente)
passa a copy da venda por `server/presente-copy.ts` (`copyDoPresente`: condições viram a frase do
cartão, "aprovação do pagamento" vira "cadastro", as dúvidas de pagamento/garantia/compra saem).
Peças compartilhadas: `server/presente-cartao.ts` (`cartaoDoPresente`: etiqueta, preço, prazo
divulgado do presente, estado e props do resgate), `PresenteAcao.astro` (o botão com a classe do
botão de compra da página, ou o estado da campanha com a retomada) e `PresenteJanela.astro` (a
janela, DENTRO do `.c917`/`.cda`, que vestem o formulário). `styles/presente-modal.css` tira a moldura
do `BolsaResgate` na janela e na retomada: nunca um cartão dentro do outro. A barra do celular abre a
mesma janela (`barra.presente` / `AdultOfferBar presente`); o "Depois da compra" do Desafio adulto sai no
presente. Usado por Cadê Kids/adulto, Desafio Kids/adulto, guia e curso da Vivianne; o
`OfertaPresente` saiu. Testes: `tests/unit/presente-cartao.test.ts`, `cade-oferta.test.ts` e o browser
`curso-pais-vilao.ts` (cadastro pela janela até o concluído).

**Bloco de preço (26/11/2026, pedido da dona):** todo cartão de compra dessas seis páginas usa
`PrecoDoCartao.astro` (`styles/preco-cartao.css`, `.c917`/`.cda`): selo do desconto em cima, "De
~~R$ X~~ por" pequeno e apagado, o preço final grande e o sufixo NA LINHA DE BAIXO ("pagamento
único"; no presente, `cartao.condicao` = "sem custo e sem cartão"). Sem desconto, preço e sufixo no
mesmo ritmo. No presente, `cartao.texto` é só o prazo (embaixo do preço) e `cartao.frase` (prazo +
"Sem custo e sem cartão.") vai fora do cartão (ao lado, topo e fim; `copyDoPresente`). Cupom que
valeu não repete aviso dentro do cartão (o selo e o preço riscado já dizem); só o aviso de problema
(`preco.aviso.alerta`) aparece ali. As assinaturas da Comunidade não usam o bloco (cupom sem preço
riscado).

## Curso para pais da Vivianne com página de venda (25/11/2026)

**Prazo de 6 meses (26/11/2026, pedido da Vivianne; só este curso, guia e Cadê seguem com 1 ano):**
o contrato virou `fixed` + `months` + `anyDuration` (a duração vem da oferta do catálogo) e toda frase
de prazo da venda sai de `cursoAutismoVenda(garantia, prazo)`, com `prazo = prazoDaOferta(access).dias`
no corpo (sem prazo em meses no catálogo, as frases saem sem prazo). O obrigado diz "pelo prazo do
acesso". Termo `curso-autismo-2026-11-26` com 6 (seis) meses. A oferta do catálogo mantém o slug
`como-ajudar-seu-filho-autista-nas-frustracoes-1-ano` (curso e produto apontam para ele) e passa a
6 meses no Admin de staging e de produção. O texto abaixo que fala em 1 ano é história.

`kids/como-ajudar-seu-filho-autista-nas-frustracoes` (`src/funnels/autismo-frustracoes/`): o curso
"Como ajudar seu filho autista a lidar com frustrações e evitar crises", com a psicóloga Vivianne Lima,
da Laopa (curso `como-ajudar-seu-filho-autista-nas-frustracoes`, R$ 67 no catálogo, 1 ano de acesso,
contrato `one_time` + `fixed`/12/`months` + `anyGuarantee`, apelido `frustracoes`). Mesmo molde do
guia: a página pública `/kids/como-ajudar-seu-filho-autista-nas-frustracoes` renderiza a oferta do
funil (`CursoPaisAutismoBody`, dentro do `CursoPaisOferta`), com venda (`cursoAutismoVenda`, preço
por `comPreco`) e modo presente (`CURSO_PAIS_AUTISMO_PRESENTE`, `content/curso-pais-autismo.ts`; o
`OfertaPresente` sem `formulario`, isto é, a variante `pais`). `CursoPaisOferta` ganhou
`depoimentos` (padrão: os do guia) e só mostra o selo da surpresa quando `hero.surpresa` não é vazio
(este curso não tem presente no fim). Termo `termos-curso-autismo.ts` (`curso-autismo-2026-11-25`),
que diz que o curso não substitui o acompanhamento da criança. A copy nunca promete acabar com as
crises. Imagens WebP em `public/img/como-ajudar-seu-filho-autista/` (capa, apostila, certificado, a
ilustração da Vivianne recortada da capa e o `compartilhar.jpg`). Pontos de extensão: registry (por
último), `OfertaPage`, `analyticsPage`, `rate-limit-paths`, sitemap, `content/embaixador.ts`
(cartão `pais` e mensagens) e `PAGE_PRIMARIES` dos browsers. ⚠️ Sem a oferta principal marcada no
Admin, a página fica 503. Teste: `tests/unit/curso-pais-autismo.test.ts`.

## Mini checkout da conta: origem da oferta, lugar e cupom (25/11/2026, Lote 5)

`server/member-commerce.ts` (S2S do member-shell):
- origem `{kind:'offer', offerRef}` (a página de um curso na área dos pais): chave
  `offer:<slug>` (`commerceOriginKey`), recuperada também pelo `offerRef` (`store.recover`);
- `place` no corpo (saneado por `sanitizeOriginPlace`): no `pay`, dentro da trava do produto e antes
  de preparar a cobrança, vira `lead.origin = {version:1, code:null, place}`, então o metadata leva
  `origemLugar` e o fingerprint do Pix o inclui (a cobrança da conta não tem o cookie do funil);
- ação `quote` (`quoteMemberOffer`): só oferta disponível, avulsa e com `content.allowsCoupon`; senão
  422 `COUPON_NOT_ALLOWED`; código vazio 422 `INVALID_COUPON`; cotação por `resolveCharge` e resposta
  `{listPriceCents, discountCents, finalPriceCents, couponCode}`. No `pay`, cupom em assinatura ou em
  oferta sem a marca também é 422 `COUPON_NOT_ALLOWED`; o `expectedPriceCents` é o valor cotado.
- Trocar de plano: o BFF manda o `offerRef` da irmã e o `inspect` prepara a compra daquela oferta
  (uma por conta e oferta), sem mexer na outra.
- O estado da compra (`memberCheckoutState`) traz `payment.charge` `{listPriceCents, discountCents,
  chargedPriceCents, couponCode}`, lido do `offer_snapshot` da cobrança em `lead_payments`: a tela do
  Pix mostra o valor cobrado com o cupom (revisão de 25/11/2026).
- Testes: o bloco "mini checkout da área dos pais" de `tests/integration/member-commerce.test.ts`.

## Oferta de cada página no CATÁLOGO e links curtos por curso (25/11/2026)

**Oferta resolvida pelo catálogo.** O código e o `.env.example` não usam `FUNNEL_OFFER_*`.
O IaC preserva os cinco valores legados existentes durante a transição, para as réplicas anteriores
e rollback; não são uma fonte de configuração do código novo. A oferta de cada página é a
**oferta principal do PRODUTO** da página (`FunnelDef.productSku`),
marcada no Admin (Catálogo › Produto › "Oferta principal da página de venda"; coluna
`catalog.products.primary_offer_id`, `PATCH /catalog/products/:id {primaryOfferId}`). O funil lê
`GET /catalog/products/by-sku/:sku` → `primaryOfferSlug` (`gateway.getProductBySku`)
em `server/page-offer.ts` (`primaryOfferSlug`, cache de 60 s por SKU; 404/sem principal → `null` também
em cache; falha não-200 usa o valor antigo). Todos os consumidores passam por ali: `oferta`/`checkout`
(`resolvePageOffer`), a cobrança e o grant (`makeResolveOffer(gateway)`, agora assíncrono e `null` sem
principal), `/cupom`, `/api/oferta-link`, `/i/`, `/renovar` (`pageForOffer`) e o commerce interno
(`defaultOfferRef`, `termsForOffer` pelo `offer.product.sku`).
- **Sem principal marcada:** a página e o checkout respondem 503 "temporariamente indisponível"
  (eventos `offer.page_without_primary_offer` / `checkout.page_without_primary_offer`; log
  `page_offer.no_primary_offer`), a cobrança 503 `OFFER_UNAVAILABLE` e o grant sem `offerRef` re-tenta
  (`GrantRetryError(503)`). O boot NUNCA falha por isso. O modo presente (`?presente=`) segue sem
  depender da principal.
- **`?oferta=<slug>`** na página e no checkout escolhe OUTRA oferta do MESMO produto, se ela estiver
  disponível e passar no `offerContract` da página; senão vale a principal (sem erro). A irmã do
  alternador continua indo ao checkout. No `POST` da cobrança o conjunto aceito é a principal, a
  irmã do alternador e as ofertas do mesmo produto dentro do contrato; slug forjado segue 400
  `INVALID_OFFER`. O cupom é cotado contra a oferta mostrada. `CatalogOfferView.productSku` vem do
  `product.sku` da oferta.
- **Links curtos por curso:** `FunnelDef.apelido` (`comunidade`, `desafio`, `cade`, `guia`; único por
  público, o mesmo nos dois públicos porque o público vem do código) e `funnelsByApelido` /
  `apelidoDoProduto` no registry. `/i/<código>/<apelido>` (página de venda),
  `/i/<código>/<apelido>/pagamento` (checkout) e `/i/<código>/<apelido>/presente` (presente):
  `referralLinkRedirect` pede ao referrals `GET /referrals/internal/links/:code?product=<skus>&kind=
  gift|referral[&checkout=1]` (`gateway.resolveReferralLinkForProduct`; o HMAC assina o pathname, sem a
  query) com os SKUs das páginas desse apelido; o referrals devolve a oferta da lista do embaixador
  daquele tipo para o produto. O presente segue `/bolsa/<código>?oferta=` → a página do curso com
  `?presente=&oferta-presente=`. Código de campanha ignora o apelido (vale a oferta da campanha).
  `/presente` depois de um slug de oferta é 404. Os links antigos (`/i/<código>`,
  `/i/<código>/<oferta>[/pagamento]`) continuam iguais; a venda que não é a principal vai com
  `?oferta=` (campanhas inclusive).
- **Painel do embaixador:** `server/ambassador-links.ts` (`comLinksCurtos`, aplicado no
  `[token].astro`) troca o `link`/`checkoutLink` das ofertas pelo link curto quando o produto tem
  apelido e aparece uma vez naquele tipo e público; senão fica o link do referrals. As ofertas
  chegam com `productSku` do referrals.
- Testes: `tests/unit/offer.test.ts` (principal, cache, `?oferta=`, contrato, `pageForOffer`, nenhuma
  `FUNNEL_OFFER_*` sobrando), `tests/unit/ambassador-links.test.ts`, `referral-origin.test.ts` (link
  curto). No fake: `setProductPrimary(sku, slug|null)` e `setOfferConfig(slug, { productSku })`; nos
  browsers, `tests/browser/helpers/page-primaries.ts` (`productResponse`).
- **Correções da revisão (25/11/2026):** o produto é lido por `GET /catalog/products/by-sku/:sku`
  (`gateway.getProductBySku`; slug e SKU não se misturam). `?oferta=` e a cobrança só aceitam,
  além da principal e da irmã do alternador, oferta do mesmo produto MARCADA no Admin "Pode ser
  vendida na página do produto" (`content.pageSellable`, `CatalogOfferView.pageSellable`) e no
  contrato: oferta de presente nunca abre à venda. A oferta da página que não é a principal vai ao
  checkout por todo CTA (`PreCheckoutModal ofertaPadrao`, de `bodyProps.offerPrimary/offerSlug`).
  `primaryOfferLookup` distingue `none` de `unavailable` (catálogo fora sem cópia em cache):
  `pageForOffer` LANÇA `PageOfferUnavailableError`, e `/i/` responde 502, `/cupom` e `/renovar`
  503, `/api/oferta-link` 503 `CATALOG_UNAVAILABLE` ("tente de novo", nunca "não existe"). Todo
  `makeResolveOffer` recebe o `log`. No fake: `setOfferConfig(slug, { pageSellable })` e
  `setProductResult(503)`.
- ⚠️ **Antes do deploy** (staging e produção): marcar no Admin a oferta principal de cada uma das sete
  páginas; sem isso a página fica 503. Os parágrafos abaixo que falam de `FUNNEL_OFFER_*` são história.

## Origem de cada compra e links `/i/` (25/11/2026, Lote 3 da frente de embaixadores)

Plano no `CLAUDE.md` do referrals (seção "Origem por aquisição").
- **Cookie `funil_origem`** (`lib/lead-origin.ts`, HttpOnly, 30 dias, `Secure` pelo
  `NODE_ENV` de runtime): `c:<código>` gravado pelo link `/i/...` e pelo middleware em qualquer GET
  de página com `?indicacao=` (a página que o `/i/` abriu, inclusive copiada para outro navegador),
  ou `p:<lugar>` com `?lugar=` (botões da plataforma; o código vence o lugar). O último link ou
  botão vence; o middleware não sobrescreve o cookie que a própria resposta (o `/i/`) grava. Diferente de `leads.attribution` (mídia,
  primeiro toque, nunca sobrescrita).
- **`leads.origin`** (migration `0024_lead_origin`): os handlers de Pix, cartão e assinatura copiam
  o cookie para o lead (`syncLeadOrigin`) antes da cobrança. `leadMetadata` grava as chaves planas
  `origemCodigo`, `origemLugar` (do lead) e `origemFonte` (`attribution.utmSource`, saneada); o
  referrals lê do `GET /payments/internal/payments/:id` e grava a aquisição. O BOLETO vai sem elas
  (chave de idempotência fixa por lead). O Pix põe no fingerprint tudo o que a origem leva ao
  metadata (código, lugar e fonte); lead sem nada disso mantém a chave de antes.
- **`/i/<código>[/<oferta>][/pagamento]`** (`server/referral-link.ts`, rotas finas em
  `pages/i/`): resolve no referrals (`resolveReferralLink`), grava o cookie e responde 302
  `no-store`. Presente → `/bolsa/<código>` (até o Lote 4 trocar pela página da oferta em modo
  presente). Venda → página da oferta ou o checkout, sempre com `?indicacao=` (impede o laço do
  endereço antigo) e o cupom da campanha e as UTMs; a irmã do alternador (`altOffer`) vai sempre
  ao checkout com `?oferta=`, porque a página da oferta mostra e cota a principal. Slug até 80;
  4xx do referrals = 404. A página certa vem de `resolveOfferFunnel`
  (`server/coupon-link.ts`, também usado pelo `/cupom`). 404 uniforme; referrals fora = 502.
  Entrou no teto de GET por IP (`rate-limit-paths.ts`).
- **Endereço antigo de campanha** (`server/campaign-redirect.ts`, instância em `getDeps()`): o
  funil guarda a LISTA dos endereços ativos (`GET /referrals/internal/redirects` sem `path`), uma
  chamada por minuto e por instância qualquer que seja o tráfego (renova em segundo plano; só a
  primeira visita da instância espera, até 1,5 s; falha também espera o próximo ciclo). O
  middleware só monta as dependências para caminhos que podem ser endereço antigo
  (`isCampaignRedirectPath`, sem `presente`/`indicacao`/`cupom`) e confere localmente. Ativo →
  302 para o `/i/` da campanha com a query da visita menos `lugar`; só aceita destino `/i/...`.
  Erro ou nada → a página abre.
- Testes: `tests/integration/referral-origin.test.ts`.

**Uma página por oferta, modo presente (Lote 4, 25/11/2026).** `?presente=<código>` na página da
oferta (`server/offer-page.ts`) resolve o presente com a oferta da página (`resolveReferralGiftPage(
gateway, código, slug)`, que manda `?offer=` ao referrals). Presente DESTA oferta → `bodyProps.presente`
e a resposta vira `no-store`; presente de outra oferta (campanha) → 302 `/bolsa/<código>`; código
inválido ou referrals fora → a venda normal. No modo presente muda só o selo do topo
(`origemDoPresente`, a frase da página do presente) e o bloco de compra: `OfertaPresente.astro`
(o `BolsaResgate` com `oferta`, ou o estado da campanha com a retomada) no lugar do cartão de preço,
sem `PreCheckoutModal`, sem aviso de cupom; a barra do celular mostra a origem. Aplicado em
`Desafio917Body` e `DesafioAdultoBody` (os únicos vendidos que podem ser presente; assinatura não é
presente). `/bolsa/<código>` redireciona à página da oferta quando o presente tem página de venda
(`resolveOfferFunnel`, irmã do alternador não); senão segue nos corpos de presente de sempre, que
agora repassam `?oferta=` (a escolha do embaixador) ao resgate. O `/i/` de presente faz o mesmo:
página da oferta com `?presente=` ou `/bolsa/<código>[?oferta=]`. `BolsaResgate` aceita `oferta`
(vai como `oferta` ao `/api/bolsa/resgatar` e como `offer` ao referrals, que só aceita oferta ligada
na lista do público).

## Cadê Todo Mundo e guia para pais com página de venda (25/11/2026, Lote 4 parte 2)

Uma página por oferta: as três ofertas que só tinham página de presente viraram funis do registry.
- **`kids/cade-todo-mundo`** (`CadeKidsBody`) e **`pro/cade-todo-mundo`** (`CadeAdultoBody`, tema
  arcade): o corpo é o da página do presente (`PresenteOferta`/`PresenteAdultoOferta`, seções
  aprovadas) com o bloco de compra no slot `compra` (prop `compra`; sem ela, as páginas do presente
  seguem iguais). Venda: `cadeKidsVenda`/`cadeAdultoVenda` (`funnels/cade-*/oferta.ts`) trocam só o
  topo, as condições, as dúvidas que falavam do presente e o bloco de compra; preço e cupom pelo
  `precoDoDesafio`, `PreCheckoutModal`, barra do celular para `#oferta`. Modo presente
  (`?presente=`): a copy do presente inteira (`presenteKids`/`presenteAdulto`, agora exportadas) e o
  `OfertaPresente`. O PRAZO e a GARANTIA vêm da oferta do catálogo (`bodyProps.access`, novo em
  `resolveOfferPage`, junto com `offerSlug`): nada de "7 dias" escrito à mão. O contrato da VENDA exige
  pagamento único com prazo fixo em MESES (1 ano; `FunnelOfferContract.anyDuration`/`anyGuarantee`);
  o presente é outra oferta, de dias.
- **`kids/vilao-em-aliado`** (`GuiaPaisBody`): o guia é curso pago (R$ 27, 1 ano de acesso; contrato
  `one_time` + `fixed`/12/`months`, garantia da oferta). `/kids/vilao-em-aliado` renderiza a oferta do funil
  (o `/oferta` do funil é o mesmo corpo, com canonical na página pública). `CursoPaisOferta`
  recebe a copy (`copy`) e o slot `compra` no lugar do formulário do topo; venda pela
  `guiaPaisVenda` (sem "gratuito", `{{preco}}` trocado por `comPreco`), presente pela copy aprovada
  do guia gratuito (`GUIA_PAIS_PRESENTE`) e o `OfertaPresente` com `formulario="guia"`. Saíram
  `server/curso-pais-vilao.ts` e `CODIGO_DA_CAMPANHA`: o presente do guia sai por link de campanha
  ou de embaixador, e o endereço antigo pelo redirecionamento genérico de campanha. A métrica da
  página passou a `kind: 'oferta'` do funil, com o mesmo id.
- `PresenteLayout`/`PresenteAdultoLayout` ganharam `alvo` (o id do botão do topo e da barra),
  `termosHref`, `canonical`, `indexavel` (adulto) e o slot `head`. Termos próprios:
  `termos-cade-kids.ts`, `termos-cade-adulto.ts`, `termos-guia-pais.ts` (versões
  `cade-kids-2026-11-25`, `cade-adulto-2026-11-25`, `guia-pais-2026-11-25`).
- ⚠️ (Até 25/11/2026; hoje a oferta é a principal do produto no catálogo, ver o topo.) **Envs obrigatórias (fail-fast) antes do deploy**, staging e produção:
  `FUNNEL_OFFER_KIDS_CADE_TODO_MUNDO` (a oferta do Cadê, hoje `cade-todo-mundo-7-dias`),
  `FUNNEL_OFFER_PRO_CADE_TODO_MUNDO` (`cade-todo-mundo-adulto-7-dias`) e
  `FUNNEL_OFFER_KIDS_VILAO_EM_ALIADO` (a oferta vitalícia do guia). Declaradas em
  `.railway/variables.ts`. Com a env do Cadê apontando para a oferta do presente, o `/bolsa` dos
  presentes do Cadê passa a abrir esta página no modo presente.
- Testes: `tests/unit/cade-oferta.test.ts` e `tests/unit/curso-pais-vilao.test.tsx`. Os browsers
  `tests/browser/curso-pais-vilao.ts` e `presente.ts` ainda descrevem o fluxo anterior (formulário
  da campanha fixa; `/bolsa` do Cadê sem redirecionar) e precisam ser revistos.

## Painel do embaixador novo (25/11/2026, Lote 4 da frente de embaixadores)

`/embaixador/<token>` segue o Canvas da frente (quadro embaixador-painel): três números (pessoas
que entraram pelos links, com presentes e compras; convites; assinaturas que viraram bônus), passo
1 "Dar um presente" ou "Indicar uma oferta", passo 2 com as ofertas das listas do Admin (o
`offers` do `GET by-token`, Kids, pais e adulto em cartões próprios; "Pode render um bônus para
você" na assinatura) e passo 3 com o link (na oferta, "Página da oferta" ou "Direto para o
pagamento", o `checkoutLink`), o cartão, a mensagem de WhatsApp e o convite por e-mail. Depois vêm
Bônus, Minhas campanhas, as dúvidas do Canvas (`PAINEL_DUVIDAS`) e o fechamento; saíram "Para quem
o presente faz sentido" e a tabela "O que o presente inclui". A copy de cada oferta mora em
`content/embaixador.ts` (`opcaoDeOferta`: a assinatura por público, os cursos conhecidos pelo
`courseSlug`, o resto montado do nome e do prazo), sem preço escrito (o preço é do catálogo).
Sem lista do Admin, o presente padrão de cada público com os `shareUrls` de sempre. O convite por
e-mail manda `offer` + `kind` (`POST /api/embaixador/convites`); o presente do Cadê vai sem a
oferta, no e-mail aprovado do Cadê. `OFFER_NOT_FOUND` tem mensagem própria. Só quantidades:
nenhum valor de venda chega ao embaixador. Testes: `referral-gift-copy.test.tsx`,
`referrals-handlers.test.ts` e os browsers `presente.ts` (painel e o `/bolsa` do Cadê que vai à
página de venda no modo presente) e `curso-pais-vilao.ts` (a página de venda do guia, o modo
presente com a oferta no resgate, pausada e presente de outra oferta).

**Prazo único de 6 meses (decisão de 27/11/2026, substitui os prazos abaixo).** Toda compra avulsa
(fora as assinaturas) tem UMA oferta com 6 meses de acesso: Desafio Kids e adulto (R$ 67,
contrato rígido 6/`months`, Termos `desafio-2026-11-27`/`desafio-adulto-2026-11-27`), guia dos
pais (R$ 27, contrato rígido 6/`months`, Termo `guia-pais-2026-11-27`), Cadê vendido, curso da
Vivianne e as ferramentas Pinta, Pensa, Molda e Estúdio completo. O presente desses cursos é a
MESMA oferta (o referrals aceita presente em meses desde então e manda `gift.accessMonths`, que
vence os dias no texto: `giftDurationLabel(dias, meses)`). Única exceção: o presente do Cadê
segue na oferta `-7-dias` (15 reais, 7 divulgados), porta de entrada da Comunidade. Os slugs
antigos (`-30-dias`, `-1-ano`) ficam, porque links e pagamentos os citam. `copyDoPresente` troca
"6 meses" (e os "30 dias" antigos) pelo prazo do presente.

**Prazos (decisão de 25/11/2026, histórico).** Guia dos pais e Cadê VENDIDO: 1 ano (oferta de venda
`fixed`/12/`months`; o guia tem contrato rígido e o Cadê lê os meses da oferta). Desafio: 30 dias.
Presentes: 7 dias divulgados e 15 reais (`advertisedAccessDays` no catálogo; a copy do presente
usa `gift.accessDays`, o divulgado). Comunidade: enquanto a assinatura estiver ativa. Nada promete
acesso vitalício nem "sem prazo". Curso vendido e dado de presente tem DUAS ofertas no catálogo
(venda de 1 ano na env do funil; presente de 15 dias nas listas dos embaixadores), mas UMA página:
a página é escolhida pelo CURSO (`FunnelDef.giftCourses` + `funnelForGiftCourse`), nunca pela
oferta. `/bolsa/<código>` e o `/i/` de presente só redirecionam à página do curso com
`?presente=<código>` (e `&oferta-presente=<slug>` quando o embaixador escolheu a oferta, que vai
ao resgate); `/bolsa` só desenha corpo para curso sem página de venda. `prazoDaOferta` (`content/presente-resgate.ts`) dá
"1 ano" no rótulo e "12 meses" nas frases com artigo.

## Comunidade Kids: oferta única de 5 a 17 anos (19/11/2026)

A dona confirmou a unificação da oferta Kids: `/kids/comunidade-dos-criadores/oferta` cobre 5 a 17 anos, com acompanhante abaixo de 9. A copy destaca escolhas com causa e consequência e tolerância à frustração, mantendo exemplos observáveis e apoio conforme a criança.

**Promessa nova da copy Kids (28/11/2026, Famílias e Escolas, lote 8):** "aprender a pensar criando jogos" (criar jogos é o meio; aprender a pensar é o fim). Cada jogo pede as seis habilidades do Mapa: Planejar, Dividir o problema, Pensar em passos, Testar e corrigir, Persistir, Criar e mostrar; a copy cita uma ou duas por frase, numa situação do jogo. A copy fala em praticar e em aprender a pensar, nunca em "habilidades cognitivas para a vida", "funções executivas", "treino cognitivo", "treinamento de habilidades" nem ganho garantido. Vale para a bio, o compartilhamento, as ofertas do Desafio e da Comunidade, o presente e a leitura do resultado do quiz (nos 58 resultados aprovados saiu todo "treinamento/treinar/treino": o título da seção virou "Aprender a pensar com escolhas, tentativas e orientação", o botão "Conhecer o Desafio" ou "Conhecer a Comunidade", e as frases do formato e do fim trocaram o "treinamento" pelo nome do produto; o resto de cada resultado ficou igual, e o fixture `kids-vida-approved.json` guarda os hashes novos). Guardas: `bio`, `comunidade-funnel` (SEO, o corpo inteiro da página e todos os textos de compartilhamento), `desafio-offer-copy`, `referral-gift-copy` e `kids-vida` (a leitura do resultado) reprovam a promessa antiga; os h1 das ofertas (autonomia, resolver problemas, escolhas) e a copy adulta não mudaram. Fonte: `docs/familias-e-escolas/especificacao/Main.txt` e `docs/marketing/kids/posicionamento.md`. `pagina-9a17.ts` e `Comunidade917Body` mantêm os nomes internos históricos; a continuidade compartilha a copy e muda somente a headline. **Revisto em 19/12/2026:** o posicionamento voltou a permitir "treino de habilidades", "treino cognitivo" e "funções executivas", tratados como treino (aumenta as chances, não garante resultado). A copy das páginas ainda não mudou e os guardas acima continuam reprovando esses termos: quem reescrever uma página com eles afrouxa o guarda daquela página na mesma mudança, mantendo a reprovação de garantia de resultado.

`/oferta/criar-junto` é endereço antigo: 301 à principal, com a query intacta (cupom e atribuição). Saiu do sitemap, do despacho de corpos e dos novos destinos dos quizzes. O corpo, a copy tipada e o CSS separados foram retirados; o espelho anterior está em `docs/marketing/kids/comunidade-dos-criadores/copy/historico/2026-11-19-criar-junto/`. Os dois espelhos ativos são gerados por `bun scripts/espelho-copy-comunidade.ts`.

Preços, seleção de plano, garantia, créditos, dois perfis e requisitos da Jornada continuam iguais. A FAQ explica acompanhamento abaixo de 9, apoio em qualquer idade e como acolher a frustração. Verificação: contratos de oferta e quiz, tipo/build e browser `tests/browser/comunidade-oferta.ts`, incluindo HTTP 301 com cupom/UTMs, planos e larguras de 320 a 1440.

## Página do minicurso gratuito para pais (18/11/2026)

`/kids/vilao-em-aliado` é a página pública e indexável do curso para pais "Transformando o vilão em
aliado" (7 aulas, slug `transformando-o-vilao-em-aliado`). É avulsa, fora do registry (curso
gratuito não tem oferta de checkout nem env `FUNNEL_OFFER_*`), no molde de `/kids/embaixadores`.

- **Cadastro = fluxo do presente.** `cursoPaisVilaoView` (`server/curso-pais-vilao.ts`) lê a campanha
  fixa `CODIGO_DA_CAMPANHA` (`vilao-em-aliado`) com `resolveReferralGiftPage` e só abre o formulário
  (`BolsaResgate`, variante `pais`) quando a campanha é Kids, está ativa e entrega exatamente este
  curso para pais. Em qualquer outro caso (campanha ainda não criada, agendada, referrals fora do
  ar, oferta de outro curso) a página continua no ar com 200 e o estado "Em breve" no lugar do
  formulário; pausada ou encerrada mostra "Inscrições fechadas" com a retomada. Nenhuma rota de API
  nova: o envio é o `/api/bolsa/resgatar` de sempre.
- **Peças:** copy em `content/curso-pais-vilao.ts`, corpo em
  `components/referrals/CursoPaisOferta.astro`, dentro do `PresenteLayout` (que ganhou as props
  `links`, `cta`, `indexavel` e `ogImage`; o padrão segue sendo o do presente, fora dos buscadores).
  Veste o layout `.c917`; as peças próprias ficam em `styles/curso-pais.css` (`.cpv-*`, só tokens).
  O tema do curso (roxo, rosa e amarelo da ilustração) entra pelas classes de cor que o layout já
  tem. Imagens em `public/img/transformando-o-vilao-em-aliado/`.
- **O presente do fim do curso é surpresa.** A página só diz que há um presente no final. Nada de
  Cadê Todo Mundo, "7 dias" ou segunda oferta (o teste reprova).
- **Depoimentos:** `DEPOIMENTOS_DE_PAIS` nasce vazio e a seção só aparece quando houver ao menos
  um, com nome e autorização da família para a página pública.
- **Mesmo e-mail, dois presentes:** quem pega o curso aqui ainda resgata o presente da criança na
  Aula 7. Isso depende da vaga do presente no referrals (`gift_slot`, ver o CLAUDE.md de lá):
  **referrals antes do funil no deploy**.
- **Pontos de extensão tocados:** `rate-limit-paths.ts` (cada visita chama o gateway), sitemap
  (`astro.config.mjs`) e métricas (`analyticsPage`, `kind: 'curso-pais'`).
- **Fora do código, no Admin:** publicar o curso, criar a oferta sem prazo dele no catálogo e a
  campanha Kids com o código `vilao-em-aliado` (data final distante), e preencher o `salesPageUrl`
  do curso com o endereço da página.
- **Testes:** `tests/unit/curso-pais-vilao.test.tsx` e, depois do build,
  `node --import tsx tests/browser/curso-pais-vilao.ts` (4 larguras, cadastro e estados).

## Presente pela oferta do catálogo (15/11/2026)

O curso, o prazo e o Mural do presente vêm do `gift` da leitura pública do referrals
(`ReferralGiftView.gift`: `offerTitle`, `courseSlug`, `courseTitle`, `learner`, `accessDays`,
`includesMural`). `resolveReferralGiftPage` valida o `gift` (`parseGiftOffer`): ausente = leitura
antiga (comportamento de antes); presente e torto = `unavailable` (falha fechada). O referrals manda
o `gift` também com a campanha agendada, pausada ou encerrada (sem abrir cadastro).
`giftVariant(gift, audience)` escolhe o corpo de `/bolsa/[codigo].astro`:
- **`cade`** (`isCadeGift`: `courseSlug` `cade-todo-mundo`/`cade-todo-mundo-adulto` COM `accessDays`
  em dias, ou sem `gift`): a página editorial de sempre. O texto editorial é TEMPLATING:
  `presenteKids(prazo)`/`presenteAdulto(prazo)` recebem os marcadores de `prazoDoCade(dias)`
  (`dias` "7 dias", `diasCaixaAlta`, `extenso` "sete dias" e `extensoInicial`; com outro prazo o
  extenso vira algarismo) e `PRESENTE_KIDS`/`PRESENTE_ADULTO` são o texto de sete dias. Texto novo
  do Cadê que fale do prazo usa o marcador, nunca "7 dias" escrito. `presenteKidsDaOferta`/
  `presenteAdultoDaOferta` (só recebem `CadeGiftOffer`) tiram o Mural do topo, da seção e do cartão
  quando `includesMural` é falso. O Cadê SEM prazo cai na variante `curso`. Os corpos do Cadê
  recebem `CadeGiftView` (a página passa a oferta já conferida).
- **`pais`** (`learner: 'parents'` numa campanha Kids; no adulto vira `curso`, porque
  `/pais/cursos/<slug>` só existe no app Kids): `PresenteCursoOferta` enxuto, "um curso para você,
  pai ou mãe", sem Mural, sem perfil do filho e sem as seções do Cadê. Copy em `presenteCursoCopy`
  (`content/presente-curso.ts`). No formulário (`resgateCopy(..., 'pais')`, que no adulto devolve a
  copy de `curso`): "Estes dados são seus", aceite de 18 anos ou mais, e o "Abrir o curso" da
  confirmação leva a `${KIDS_COMMUNITY_URL}/pais/cursos/<courseSlug>` (`cursoParaPaisHref`, só no
  Kids). Conta nova: o "Criar ou recuperar a senha" segue o primeiro acesso de sempre; o
  `redefinir-senha` do Kids volta ao `/login/responsavel` SEM `next`, então o curso fica como
  próximo passo no texto ("abra o curso em Cursos para pais"), não como redirecionamento.
- **`curso`** (outro curso, Kids ou adulto): o mesmo componente com o nome e o prazo da oferta.
O prazo em texto ("7 dias", "1 dia", "sem prazo") vem do `giftDurationLabel` do Core. A frase do
Mural na confirmação (`muralAccess: 'trial'`) só diz "até a mesma data" com prazo e só cita a aula 2
no Cadê Kids (`muralTrialTexto`).
A prévia do Admin (`/bolsa/previa`) não recebe a oferta e mostra a página do Cadê.

## Presente Kids: 5 a 17 anos e ajustes da Viviane (13/11/2026)

Por decisão da dona, a faixa do presente Kids passou a ser **5 a 17 anos; abaixo de 9, com
acompanhante**, sempre nessa ordem (nunca "menores também podem"). Vale para a página do presente,
`/kids/embaixadores`, o painel do embaixador, a mensagem de WhatsApp, os cartões "Seja embaixador",
o Admin e o e-mail de convite. Na página do
presente: o topo diz "7 dias de acesso ao curso e ao Mural" (sem "contados do cadastro") e a
frase das escolhas (causa e consequência, tolerância à frustração) fica no fim da seção da aula.
Canvas da aprovação: https://claude.ai/artifact/VdLE8MeHMQk6yvf9m7GUH3. Desde 28/11/2026
(Famílias e Escolas, lote 8) a seção das habilidades diz "ele pratica um jeito de pensar que vocês
podem retomar fora da tela" e "a criança aprende a pensar criando jogos", no lugar de "habilidades
cognitivas para a vida" e da frase das funções executivas (ver a promessa nova na seção da
Comunidade Kids de 19/11/2026).

**Desafio Kids numa página só (13/11/2026, Canvas https://claude.ai/artifact/PswwnM7AETQC17mHf57hWk):**
a `/kids/desafio-primeiro-jogo/oferta` passou a ser de 5 a 17 anos (abaixo de 9, com acompanhante) e a
`/oferta/criar-junto` do Desafio SAIU, sem redirecionamento (decisão da dona): `DesafioMenor9Body`,
`pagina-menor9.ts` e `desafio-menor9.css` apagados, espelho em `copy/historico/2026-11-13-criar-junto/`.
O quiz Kids do Desafio (v6 em `kids-vida/narrative.ts` e o v5 em `quiz/result.ts`) leva o menor de 9 à
página principal; a Comunidade segue com a "criar junto" dela. Os botões de compra dizem "Quero ajudar
meu filho", sem preço. Com cupom válido, `precoDoDesafio` dá `descontoPct` e o corpo mostra o selo do
cupom, "De R$ X por R$ Y" no topo, o selo no cartão e o desconto na barra do celular; `formatarPreco`
mostra centavos quando houver (50% de R$ 67 é R$ 33,50, não R$ 34). O Termo do Desafio não mudou
(`desafio-2026-10-21`). A seção "Desafio do Primeiro Jogo em três públicos" abaixo é anterior a isso.

## Quizzes adultos: autonomia para criar (06/11/2026)

As versões vigentes são `desafio-autonomia-v2` e `comunidade-autonomia-v2`.
`src/funnels/adulto-autonomia` compartilha perguntas, motor e narrativa da proposta V2 aprovada.
O mote é autonomia para criar e realizar suas ideias. Produto somente no resultado.
Cada percurso tem dez perguntas SPIN; não há idade gravada (a entrada oferece a saída Kids).
A Q6 aceita várias condições; “nenhuma” é exclusiva. Todas as escolhas exigem confirmação.
Q4/Q5/Q7 dependem da experiência; Q8 também do efeito; Q10 depende da conquista.
Variantes têm chaves e textos próprios, mas compartilham a posição e o evento de Performance.
O perfil `autonomia-*` é a conquista declarada na Q9. Condições se acumulam no resultado,
sem suprimir limites de computador, formato, tempo ou Estúdio livre.

A edição apaga somente respostas que perderam contexto e pede nova confirmação dessas perguntas.
O servidor controla versão, snapshot, revisão, token, sequência e opções válidas. Leads v1
permanecem intactos; abrir o quiz vigente cria uma nova sessão quando necessário.
O admin usa snapshots para títulos e alternativas exatos; o fallback conserva perguntas/perfis
v1. Performance mostra dez marcos; Perfis distingue histórico; Métricas usa variantes próprias.
A posição analítica adulta é 1–10. O offset +1 vale apenas para quizzes com entrada em posição 0.
Rever respostas preserva campanha, cupom e UTMs na URL. O resultado usa capturas reais e rodapé único.

Referências: `docs/marketing/pro/posicionamento.md` e espelhos em `docs/marketing/pro/quizzes`.
Gerador: `bun scripts/espelho-quiz-adulto.ts`. Testes: `adulto-autonomia.test.ts`,
`api-adulto-autonomia.test.ts` e `tests/browser/adulto-autonomia.ts` (PostgreSQL local isolado).
Os módulos v1 ficam disponíveis para histórico e testes; não são a definição publicada atual.

## Quizzes Kids: habilidades para a vida (06/11/2026)

Desafio usa `desafio-vida-v6`; Comunidade, `comunidade-vida-v7`. O módulo `kids-vida`
compartilha o motor, dez perguntas SPIN e resultados personalizados. Filho/filha é uma
entrada fora da contagem. Há exemplos próprios para menores de 9, 9–12 e 13–17 anos;
18+ encaminha ao adulto. O produto aparece apenas no resultado. O corpo `leitura` usa
destaques, listas e captura real do Farol, preservando as condições de participação.

Cada variante contextual tem chave e snapshot próprios; variantes da mesma pergunta e
idade compartilham o evento de Performance. `quizPosition` preserva a contagem de 1 a 10;
`displayPosition` no snapshot identifica também a entrada (0). Mudanças de idade, situação
ou prioridade eliminam respostas que perderam contexto. O servidor valida percurso,
versão, revisão, token e snapshot. Leads antigos não são migrados nem sobrescritos.

Admin: Respostas usa o snapshot arquivado, Performance agrupa variantes, Perfis distingue
os perfis atuais dos históricos e Métricas mede visualização e resposta por variante.
O filtro de versão atual começa ligado para todo quiz versionado; desligá-lo inclui o
histórico. As definições e rótulos anteriores ficam disponíveis para leitura histórica.
Não alterar os quizzes adultos ao revisar esse módulo.

`tests/unit/kids-vida.test.ts` confere os 58 resultados aprovados e os percursos possíveis;
o contrato de API cobre os dois produtos. `tests/browser/kids-vida.ts` testa o build com
PostgreSQL local isolado, seis jornadas, 58 resultados e as quatro abas administrativas.
Os scripts `espelho-quiz-desafio.ts` e `espelho-quiz-comunidade.ts` geram os espelhos atuais;
a copy anterior está arquivada em `copy/historico/`.

## Comunidade Kids: prática e continuidade (06/11/2026)

As três ofertas Kids implementam as propostas aprovadas a partir da revisão de Vivianne:
habilidades para a vida, criação orientada e oportunidades de continuar praticando. Os layouts
`c917` e `cm9` são preservados; `ComunidadePratica` renderiza as seções tipadas e usa capturas
reais, `OfferImage`/`OfferImageZoom` e depoimentos canônicos. Há apenas o rodapé compartilhado.

`PAGINA_CONTINUAR` deriva de `PAGINA_9A17`: somente a headline visível muda para “Continue
ajudando”. `ComunidadeContinuarBody` delega ao corpo principal; o pré-checkout conserva o
lembrete de usar a conta existente. Preços, inclusive no FAQ, são preenchidos com o catálogo.
O teste de navegador compara a copy completa das duas páginas e confere planos, atribuição,
ampliação, teclado e responsividade. O espelho editorial é gerado por
`bun scripts/espelho-copy-comunidade.ts`.

O presente de campanha usa seus cards de estado para abertura, pausa e encerramento. O
parágrafo redundante “Novos cadastros até” foi retirado do hero Kids e adulto; as regras e os
sete dias de quem já resgatou permanecem no serviço de Referrals.

## Ofertas Kids aprovadas e primeiro nome público (05/11/2026)

`PRESENTE_KIDS`, `PAGINA_DESAFIO_9A17` e `PAGINA_DESAFIO_MENOR9` implementam as propostas
aprovadas: habilidades para a vida, situações de prática no jogo, conexões com escola e
rotina, papel do responsável e condições de acesso. A programação é a ferramenta; a copy
não promete mudança clínica ou transferência automática para a vida. As duas origens do
presente compartilham o corpo, com estado, nome e prazo reais da campanha. O FAQ distingue
9 a 17 anos de menores acompanhados por um responsável.

As capturas em `public/img/cade-todo-mundo/` mostram o Cadê; as `farol-*.webp` do Desafio
mostram A Chave do Farol, incluindo blocos reais. Os visuais de situações ficam em
`kids-aprender-criando/`. Capturas foram convertidas para WebP sem perdas; ilustrações usam
WebP otimizado. `OfferImage`/`OfferImageZoom` ampliam em diálogo centralizado, com teclado,
retorno de foco e fallback para a imagem sem JavaScript. Cada página tem apenas o rodapé
compartilhado. No Desafio, André e Débora ficam na história da família; Rafael, no compartilhar.

Preços continuam no catálogo e os links mantêm atribuição e cupom. Os testes de navegador
`presente.ts` e `desafio-ofertas.ts` cobrem estados, resgate, checkout, imagens e responsividade.

`resolveReferralGiftPage` aplica `publicGiftSourceName` antes de passar props ao corpo e à ilha:
convites pessoais mostram só o primeiro nome, inclusive com respostas antigas do Referrals.
Campanhas preservam o título público completo. Nenhuma alteração do nome administrativo.
O navegador confere os estados Kids também a 320 e 768 px e a ausência do sobrenome no HTML.

## Minhas campanhas e cartões (05/11/2026)

O painel privado mostra `EmbaixadorCampanhas`, somente leitura, com datas em Brasília,
situação e termos próprios da campanha. Rascunhos são excluídos pelo Referrals. Pausadas e
encerradas não oferecem divulgação. A paginação SSR usa `?campanhas=N` e consulta a própria
capability; preserva no-store/no-referrer/noindex. O HMAC continua assinando o pathname.
`ShareCard` do UI oferece prévia e PNG dos links públicos, sem incluir o token do painel.

> **⚠️ Antes de QUALQUER mudança, consulte a doc ATUALIZADA via MCP do Context7**
> (`resolve-library-id` → `query-docs`) para toda lib/framework/API/CLI (Astro, React, Tailwind,
> Drizzle, Zod, Bun, etc.) — não confie só na memória; APIs mudam. Para **pesquisa, exploração e
> entender padrões**, use o **MCP do Octocode** em repositórios GitHub relevantes. Faça certo e
> atualizado — não "de cabeça".
>
> **💳 Efí Pay (provedor de pagamentos):** o checkout do funil usa a Efí (via gateway→payments). SEMPRE
> consulte também a documentação oficial ATUALIZADA da Efí antes de mexer em pagamento/tokenização de
> cartão/credenciais: **https://dev.efipay.com.br/docs/api-pix/credenciais/** (e seções relacionadas).

Orientações para agentes trabalhando **dentro deste package**. Para setup local ponta a ponta
(subir payments + gateway + funil, seed de consumer, imagens), veja o `README.md`.

## O que é

Plataforma **multi-funil** de vendas (vários produtos, por público). Cada funil vive sob
`/<audience>/<produto>/<passo>` — `audience ∈ {pro (adultos), kids (crianças)}`. Passos:
`quiz → resultado → oferta (página de vendas) → checkout (Hotmart-style; Pix/cartão na UI, boleto só API) → obrigado`,
com **upsell/downsell** opcionais. Só `oferta+checkout+obrigado` são obrigatórios; `quiz`,
`resultado`, `upsell`, `downsell` são opcionais por funil. + legais (`/privacidade`, a Política
única, e `/termos`, o índice dos Termos; cada oferta tem o seu Termo em `/<audience>/<produto>/termos`,
e as URLs antigas redirecionam) e painel `/admin` (globais, fora dos funis).

O funil adulto de entrada é a **Comunidade dos Criadores** em `/pro/comunidade-dos-criadores/*`. O No Comando da IA foi retirado por decisão da dona em 23/10/2026. `/` é a página da bio (ver abaixo);
`/pro` e `/kids` são landings de área (redirecionam ao produto, ou "em breve" se vazia); URLs
planas antigas (`/quiz`, `/oferta`, …) redirecionam (301) ao funil default. **Ver `## Multi-funil`.**

**Stack:** Astro 6 (`output: 'server'` + `@astrojs/node` standalone, roda no Bun) · ilhas **React 19**
só onde há interação · **Drizzle + postgres.js** (schema `funil` no Postgres compartilhado com o
payments) · **Tailwind v4** (`@theme` em `src/styles/global.css`) · **Zod** env fail-fast · **Biome**.

## Comandos

```bash
bun run dev        # dev server :4321 (--host)
bun run build      # marketing pré-renderizado + servidor SSR
bun run start      # sobe o build via scripts/start.mjs (Sentry no boot + graceful shutdown)
bun run typecheck  # astro check (cobre .astro + .ts + .tsx)
bun test           # bun:test
bun run check      # biome (lint+format); check:fix p/ aplicar
bun run db:generate / db:migrate   # migrations Drizzle (schema funil)
```

Após qualquer mudança, antes de concluir: **`bun test` + `bun run typecheck` + `bun run check`**
devem passar (e idealmente `bun run build`, pois é o que valida a middleware/SSR).

## Multi-funil (`src/funnels`)

**Fonte da verdade:** `src/funnels/registry.ts` — `FUNNELS` (map por `${audience}/${produto}`),
`getFunnel(audience, produto)`, `getFunnelByKey(key)`, `isFunnelKey`, `DEFAULT_FUNNEL`, `FUNNEL_KEYS`.
Cada produto é um módulo (ex.: `src/funnels/comunidade-adulto/index.ts`) que monta um `FunnelDef`:
`catalogOfferSlug`, `productName/Sku`, `basePath`, `imagesBase`, `byline`, `seoTitle/seoDescription`,
`steps {quiz,resultado,upsell,downsell}` e `content {copy, landing, sales, obrigado, quiz?, hero?,
result?}`. Os módulos `src/content/*` guardam contratos e conteúdo compartilhado; um
novo produto traz o seu próprio conteúdo + imagens. O registry é **client-safe** (sem env/segredo/IO)
— importado por páginas e `/api`, **nunca** por uma ilha (passe dados por prop).

**Adicionar um funil = só registrar:** crie o módulo, adicione em `FUNNELS`, ponha as imagens em
`public/img/<produto>/`. As rotas `[audience]/[produto]/*`, a resolução de oferta no checkout e a
navegação passam a funcionar — sem tocar em página, componente ou handler. Para indexar, inclua a
URL da oferta no `customPages` do sitemap (`astro.config.mjs`).

**Rotas (`src/pages/[audience]/[produto]/`):** uma página por passo (o segmento `[audience]`
colapsa pro+kids num arquivo só). Cada página resolve `getFunnel(...)`, **404 se o funil ou o passo
não existir**, lê o conteúdo de `f.content.*` e navega por `f.basePath`. As ilhas NÃO leem a rota —
recebem tudo por prop: `Quiz` (steps/total/landing/funnel/donePath), `PreCheckoutModal`
(basePath/funnel), `CheckoutForm`→`Pix/Card` (successPath; boleto é só API — `startBoleto` +
`/api/checkout/boleto`, sem ilha). `[audience]/index.astro`
= landing de área (redireciona ao produto, ou "em breve" se vazia). **`/` (raiz,
`src/pages/index.astro`) = página "bio"** (link da bio do Instagram @criecomhelenaejulio; Canvas
`PaginaBio.html`, desde 20/10/2026): foto de Helena e Júlio, "Criar jogos não tem idade." e dois
cartões, um para cada quiz: "É para mim" → `/pro/comunidade-dos-criadores/quiz`
(`data-analytics-id="bio-quiz-adulto"`) e "É para meu filho ou filha" →
`/kids/comunidade-dos-criadores/quiz` (`bio-quiz-infantil`). Sem atalho para oferta, por decisão da
dona; o cartão adulto leva a classe `theme-arcade` só para ler os tokens `--cda-*`. Links preservam a
atribuição sanitizada, com HTML `no-store`; a raiz não cria lead. URLs planas antigas → 301.
**`/como-funciona/` saiu em 20/10/2026** (decisão da dona): as páginas de oferta já explicam como a
plataforma funciona e a bio leva aos quizzes. `src/pages/como-funciona.astro` só faz 301 para
`/kids/comunidade-dos-criadores/oferta#experiencia`, com a query; os links do Desafio apontam direto
para lá (o menu do Desafio usa a própria seção `#experiencia`), e a página saiu do sitemap e das
métricas (`analyticsPage` reconhece só a bio fora dos funis).

**Métricas próprias (03/10/2026):** `src/analytics/`, `components/Analytics.astro` no BaseLayout,
`/api/analytics/*`, `/api/admin/analytics` e aba Métricas. Por decisão explícita de 03/10/2026,
a coleta começa automaticamente, sem janela de autorização. `analytics/preference.ts` é a regra
compartilhada: `sz_metrics=rejected` desativa; não gravar `accepted` automaticamente. Privacidade
abre somente por clique e permite desativar/reativar. ⚠️ A desativação grava `sz_metrics=rejected`
e `sz_metrics_cleanup=1` no navegador ANTES da rede (vale offline e nas outras abas, via
BroadcastChannel), espera a abertura de sessão em andamento (`stop()` devolve essa promessa) e
repete a exclusão ao carregar/reconectar até o servidor apagar o marcador. Não simplificar: sem
isso, uma exclusão que falhou reabre a coleta no reload ou deixa um visitante órfão. Sem
`navigator.cookieEnabled` a coleta não inicia; `/api/events` não grava comportamento com
`rejected`. Pedidos com prazo usam `AbortController` (não `AbortSignal.timeout`, ausente antes do
Safari 16). Eventos não copiam PII dos formulários,
mas a sessão é vinculada ao lead identificado no pré-checkout. Descoberta automática de elementos,
versões do DOM, quizzes com snapshots imutáveis e
`quizDefinitionId` no lead. Respostas salvas usam `quiz_answer_saved` (não depender do nome legado
do evento de cada produto). Migrações aditivas 0017–0020. Contato/resposta e marco são atômicos;
`paid_payment_id` identifica a cobrança confirmada no relatório. Prints/mapas usam worker separado
`bun run analytics:snapshots` (Node + Playwright; nunca iniciar Chromium no handler do site).
Operação, limites, retenção e testes: `docs/marketing/medicao-funil.md` na raiz do repositório.
Contrato compartilhado com o novo Desafio e achados da revisão:
`docs/marketing/revisao-medicao-2026-10-03.md`. Não criar um segundo coletor ou cadastro de perguntas.

**Funil no lead + respostas (`leads.funnel` migration 0010; `leads.quiz_answers` jsonb migrations
0011 [drop das 12 colunas fixas] + 0012 [add `quiz_answers`]):** o funil é gravado na CRIAÇÃO (a
página passa `f.key` ao `POST /api/leads` e ao `createLead` do checkout; validado com `isFunnelKey`).
As respostas do quiz vão para o JSON `quiz_answers` (chave snake_case → valor) via
`repo.mergeQuizAnswers` (merge atômico) — **genérico: cada funil tem o seu quiz, com perguntas
diferentes** (não há mais colunas por pergunta).

**Oferta de cada funil (28/06 a 25/11/2026 por ENV; HOJE é a principal do produto no catálogo, ver o topo deste arquivo):**
o `catalogOfferSlug` SAIU do `FunnelDef`. Cada funil lê a sua oferta da env **`FUNNEL_OFFER_<KEY>`**
(`offerEnvKey(key)` em `lib/env.ts`: key em MAIÚSCULAS, não-alfanumérico→`_`; ex.:
`pro/no-comando-da-ia`→`FUNNEL_OFFER_PRO_NO_COMANDO_DA_IA`,
`kids/desafio-primeiro-jogo`→`FUNNEL_OFFER_KIDS_DESAFIO_PRIMEIRO_JOGO`). **OBRIGATÓRIA + FAIL-FAST:**
`readFunnelOffers` monta `env.offerByFunnel` lendo SÓ as envs e LANÇA se faltar a de QUALQUER funil do
registry → o `getEnv()` quebra → o `/readyz` 503 → o deploy não fica saudável (não há fallback no
código). O helper **`resolveOfferSlug(env, f.key)`** (`server/offer.ts`) é a FONTE ÚNICA do slug em
`oferta.astro`+`checkout.astro` (preço exibido) E `makeResolveOffer` (cobrança/grant) — nunca mostra
uma oferta e cobra outra. **Trocar oferta/campanha = só mudar a env no Railway** (sem deploy de código;
o preço é cotado ao vivo no catálogo). `leads.offerRef` segue gravado no checkout (a concessão usa ela;
o `resolveOffer` é só o fallback quando `offerRef` é nulo, e também resolve pela env do funil). ⚠️ o
slug da env TEM que existir no catálogo (senão **502 CATALOG_ERROR** na cotação). Criar funil novo →
**criar a env `FUNNEL_OFFER_<KEY>` no Railway (staging+prod)**, senão o funil nem sobe. (`CATALOG_OFFER_SLUG`/
`CATALOG_OFFER_OVERRIDES` REMOVIDOS.) Promoção só de PREÇO/cupom não precisa de nada disso: edite a oferta no
admin do catálogo. A view da oferta traz também `accessMode/accessDurationValue/accessDurationUnit`:
`server/catalog.ts` valida preço e política na mesma resposta/cache, rejeita combinações incoerentes e
aceita resposta legada sem os três campos apenas durante a implantação (`one_time → lifetime`,
`subscription → billing_cycle`), sempre emitindo
`catalog.offer_access_policy_legacy_fallback`. Resposta parcial não usa fallback. Testes:
`tests/unit/offer.test.ts` e `tests/unit/catalog-cache.test.ts`.

**Quiz por funil (`FunnelQuiz`):** cada funil declara `steps`, `valueSchema` (zod por chave),
`derive?(answers)` (calculadas, ex.: custo_mensal) e `computePerfil?(answers)` (diagnóstico → string,
perfil é POR FUNIL, não mais o enum global). `FunnelResult` traz `profiles` + `perfilLabels` +
`renderCorpo?`. `patchLead` é GENÉRICO: valida a chave/valor pelo `valueSchema` do funil do lead,
grava em `quiz_answers`, roda `derive`, e só aceita `eventName` que seja um passo do funil
(anti-forja de marco server-side). `resultado.astro` usa `computePerfil`+`renderCorpo` do funil;
`oferta.astro` escolhe o hero por `perfil ∈ porPerfil` no NCI. Comunidade e Desafio usam
rotas de oferta e resultados próprios. No Desafio, `?perfil/?quer` legados não personalizam
copy nem substituem o motivo declarado nas respostas; o `PreCheckoutModal` não os registra
como perfil. O NCI liga scoring/derive/render em
`src/funnels/no-comando-da-ia/quiz.ts`. **Adicionar o quiz de um produto = só preencher o
`FunnelQuiz` do módulo dele** (perguntas, validação, e — opcional — diagnóstico/resultado).

**Tipos de pergunta (`src/content/quiz-config.ts` → união `QuizStep`):** `multipla_escolha`
(clicar avança; `comImagem` faz cards com imagem — exige `image` em TODAS as opções, senão cai no
layout compacto com `badge`), `calculadora` (2 campos → `derive` calcula o `resultadoKey` no
servidor), `calculadora_prefilled` (igual, mas `campo1.sourceKey` pré-preenche de uma resposta
anterior; preview = `campo1 × campo2 × multiplicador`), `input_numero`, `slider` (min..max + rótulos
das pontas), `sim_nao`. Cada tipo tem um renderer em `src/islands/questions/` (chamam
`onSubmit([{key,value}])`); pontos a estender ao add um tipo: o `switch` + `firstUnanswered` em
`islands/Quiz.tsx`, `isQuizComplete` + `quizAnswerLabels` no registry, e o `find` de passo em
`server/leads.ts patchLead`. As calculadoras NÃO enviam o `resultadoKey` (o `derive` o calcula
server-side — invariante 3); `isQuizComplete` exige campo1/campo2/resultadoKey.

**Tema por funil (`FunnelDef.theme`):** `theme:'kids'` → as páginas passam
`htmlClass={f.theme ? 'theme-'+f.theme : undefined}` ao `BaseLayout` (compatível com o `dark` do
admin). O escopo `.theme-kids` em `global.css` **redefine os tokens** `--color-*` e a
`--font-sans` → Nunito (h1–h3 **Baloo 2**, via `@fontsource` — a MESMA display do
community-kids, unificada em 07/2026; Fredoka foi removida do pacote). Como as utilitárias
(`text-lime`/`bg-card`/`border-line`…) são `var(--color-*)`, **todas as páginas/ilhas compartilhadas
re-skinam sem mudar markup** (quiz, resultado, checkout, obrigado, PreCheckoutModal). A fonte
CANÔNICA é `packages/ui/src/styles/community-kids-theme.css` (`--sz-community-*`), importada por
`@sistemazero/ui/theme-kids.css`; o funil inteiro, inclusive o Desafio, usa a mesma identidade da
plataforma. Não repetir valores Pen em `global.css` nem nos bodies bespoke: criar somente aliases
semânticos com `var(--sz-community-*)`.

**Tema kids = identidade da Comunidade Kids (17/09; é o tema oficial de TODO funil kids futuro —
basta `theme:'kids'`):** as páginas compartilhadas e as duas ofertas usam o chão Pen, cartões
brancos, tinta Pen e ação azul. O CTA é azul chapado com o degrau
`--sz-community-action-step`; cartões interativos usam `--sz-community-card-step`. Os pontos de
alegria (rosa, verde, amarelo, roxo e laranja) também vêm da fonte canônica. Textos logo abaixo de
um CTA 3D pedem **respiro extra**; num container de altura fixa, compense a sombra com
`margin-bottom` igual à sua altura.
⚠️ `overflow-x` em wrapper que contém um sticky deve ser `clip` (nunca `hidden`, que cria scroll
container e mata o sticky). O wordmark branco (`img[alt="Sistema Zero"]`) recebe filtro escuro no
kids. Ilustrações dos personagens: 3D cartoon, geradas com chroma key `#00B140` e recortadas para
WebP pelo script `preparar-assets-funil-kids.py` do repo de marketing (fluxo-criativo); a capa do
checkout/OG vem de `FunnelDef.checkoutImage`; no Desafio, `farol-capa.webp` mostra o projeto real atual.

**Tema arcade (`theme: 'arcade'`, funil adulto da Comunidade, 20/10/2026):** as cores e as fontes do
desenho (Bricolage Grotesque, Silkscreen e Atkinson Hyperlegible Next, por `@fontsource`) moram UMA
vez em `src/styles/theme-arcade.css`, como tokens `--cda-*` sob `.theme-arcade`; o `global.css` o
importa e faz o mapeamento semântico (`--color-*`, cantos retos, CTA amarelo com sombra rosa), então
checkout, obrigado, pré-checkout e Termos re-skinam como no Kids. As receitas `.theme-arcade
.btn-primary`/`.card` ficam no FIM do `global.css` (depois das regras base, senão o biome acusa
especificidade decrescente).

**Oferta POR FUNIL (`src/pages/[audience]/[produto]/oferta.astro` despacha o body):** a rota resolve
preço/perfil e `components/funnel/OfertaPage.astro` escolhe o body pela CHAVE do funil, nunca por
exclusão (funil sem body declarado lança): `content.sales` → `NoComandoOfertaBody`; Comunidade Kids →
`Comunidade917Body` (`/oferta`), `ComunidadeMenor9Body` (`/oferta/criar-junto`) ou
`ComunidadeContinuarBody` (`/oferta/continuar`); Comunidade adulta → `ComunidadeAdultoOfertaBody`
ou `ComunidadeAdultoContinuarBody` (`/oferta/continuar`, prop `comunidadeAdultoPage`); Desafio Kids →
`Desafio917Body` (`/oferta`) ou `DesafioMenor9Body` (`/oferta/criar-junto`, prop `desafioPage`);
Desafio adulto → `DesafioAdultoBody` (ver "Desafio do Primeiro Jogo em três públicos"). `content.sales` (shape `SalesSections`) é
**opcional** — funis com layout de vendas próprio (Desafio, Comunidade) trazem a cópia no próprio
body e ficam sem `sales`. Cada body monta o seu PRÓPRIO `<BaseLayout>` (título/tema/JSON-LD/
preload). `src/components/funnel/oferta/NoComandoOfertaBody.astro` = template padrão (16 seções a
partir de `SALES`). O layout `.cdc` mora em
`src/styles/comunidade-oferta.css` (sem o escopo do Astro; ver "Direção de arte das quatro páginas"),
hoje vestido pelas páginas do presente e do embaixador (o quiz e o resultado antigos do Desafio,
que também o vestiam, saíram em 21/10/2026). ⚠️ Astro escopa somando um
atributo por elo do seletor: um override tipo `.kid.verde .name` só vence a base `.kid .char .name`
se incluir os MESMOS elos (`.kid.verde .char .name`). Os CTAs de compra levam `data-checkout-cta` →
o `PreCheckoutModal` (mesma ilha do NCI) abre o checkout; opcionalmente levam também
**`data-checkout-oferta="<slug>"`** (o modal anexa `?oferta=` ao redirect e o checkout PRÉ-SELECIONA
o plano — validado no servidor contra `{principal, altOffer}`, slug forjado → 400 INVALID_OFFER).
Links/QRs promocionais aceitam `?cupom=` e o alias `?coupon=`. A rota normaliza um único código,
faz a cotação autoritativa e repassa o código pelo `PreCheckoutModal`; a UI só exibe desconto
confirmado pelo servidor. Cupom inválido/esgotado ou falha técnica bloqueia os componentes de
pagamento até o adulto aplicar outro código ou clicar explicitamente em “Continuar sem cupom”.
Nas cinco páginas de assinatura da Comunidade (Kids e adulta), `cupomDaOferta`
(`comunidade-dos-criadores/oferta/cupom.ts`, 20/10/2026) dá o código ao modal e o aviso da seção dos
planos; os preços dos planos seguem os do catálogo, porque o cupom foi cotado contra a oferta
principal e pode não valer no outro plano. Para ASSINATURA, a rota da oferta também resolve a IRMÃ do alternador (`offer.altOffer` →
`getActiveOffer`) e passa `plans {main, alt}` ao body próprio (o Comunidade normaliza mensal/anual
por `billingIntervalMonths`, sem assumir qual é a principal da env). ⚠️ O fallback de preço da rota
(`env.PRODUCT_PRICE_CENTS`) é o do NCI — body de outro funil com catálogo fora deve usar o SEU
fallback (`COMUNIDADE_PRECO_FALLBACK`).

**Funil kids "Desafio do Primeiro Jogo" (Farol, 03/10/2026; 9 a 17 desde 21/10/2026):** computador,
pagamento único, 30 dias de curso e Mural completo contados da aprovação; depois Mural visitante.
R$ 67 é a referência editorial: preço/cupom vêm do catálogo e da cotação. O contrato exige
`one_time/fixed/30/days`, garantia de sete dias. O funil público deve apontar para
`desafio-primeiro-jogo-30-dias`; a oferta `desafio-primeiro-jogo` continua reservada aos contratos
vitalícios históricos e ao fluxo de bolsas. Não mudar direitos históricos para fazer a oferta passar.

**Quizzes do Desafio em conversa (21/10/2026, Canvas "Quiz do Desafio · Kids e adulto",
https://claude.ai/artifact/7RLNMmkCa6yMrSUnWR9UHs; registro em
`docs/marketing/kids/desafio-primeiro-jogo/quiz-2026-10-21.md`):** o mesmo motor e as mesmas peles
dos quizzes da Comunidade (ver "Peças comuns aos dois quizzes em conversa"), com perguntas mais curtas
e um resultado que fala de um jogo só, A Chave do Farol. NENHUMA tela antes do resultado cita o
Desafio, o Farol, curso, aula, plataforma, preço ou prazo, nem as saídas e o topo (decisão da dona;
a régua é `tests/browser/desafio-quiz-frio.ts`). Única exceção, deliberada: a opção adulta "Não ser
curso de criança", que é o medo do adulto nas palavras dele. Os links do quiz levam a atribuição da
página (UTMs, `event_code` e o `cupom` do anúncio, que a oferta só lê da própria URL):
`linkWithAttribution` em `useSpinQuiz.ts` (resultado e saídas) e `funnelLinkWithAttribution` no botão
da carta, em `resultado.astro`.
- **Kids v5** (`desafio-primeiro-jogo/quiz/`, `desafio-farol-v5`, `presentation: 'desafio-kids'`):
  filho ou filha em cartas, a idade em cartas e sete perguntas por ramo (`9a17` e `m9`, chaves `m9_*`);
  "18 ou mais" sai para o quiz adulto do Desafio. Perfil por soma (cena 3, cena desejada 2, síntese 3;
  empate vai para a síntese, depois para a cena; abaixo de 4 pontos a carta avisa). O 9 a 17 usa os
  slugs da v4 (`tempo-de-tela`, `criacao-de-jogos`, `expressao-visual`, `iniciacao-tecnologica`) para a
  aba Perfis continuar comparável; o menor de 9 tem `m9-*`. Eventos `respondeu_desafio_v5_*` e
  `entrou_ramo_<id>`; manchetes `padrao` e `?manchete=tela`; a v4 fica em `questions-v4.ts` só como
  `legacySteps`. Carta (`result.ts`/`result-copy.ts`): 4 títulos, a tela do jogo, um relato
  (André no A e no D, Rafael no B e no C, Débora no menor de 9) e o botão para `/oferta` ou
  `/oferta/criar-junto`; só celular ou tablet e professor ao vivo trocam o botão por "Ver os
  requisitos e como funciona", com a âncora da seção que responde (`#duvidas` para o computador,
  `#aula` no 9 a 17 e `#sessao` no menor de 9 para o professor ao vivo). Texto no masculino, `flexionar` troca para "ela".
- **Adulto v1** (`desafio-adulto/quiz/`, `desafio-adulto-v1`, `presentation: 'desafio-adulto'`):
  "Começar" e o link "Tenho menos de 18 anos" (saída para o quiz Kids do Desafio, nada gravado),
  oito perguntas sem ramo nem condicional, manchetes `padrao` e `?manchete=ideia`. Carta sem relato,
  com o parágrafo dos fundadores da página adulta; só celular ou tablet, professor ao vivo e trabalhar
  com jogos trocam o botão (`/pro/desafio-primeiro-jogo/oferta` com `#duvidas`, `#aula` ou `#jogo`). O título das necessidades
  conta as frases ("Duas coisas…", "Três coisas…"). O topo leva só a logo, sem nome de produto.
- O botão das duas cartas leva a nota "O preço aparece na próxima página." (`cta.nota`; sem ela vale a
  da assinatura, "O preço e os planos…"). O `resultado.astro` não tem mais ramo próprio do Desafio: a
  `/resultado` desenha a carta de qualquer `FunnelQuiz.conversa`.
- **Espelho:** `bun scripts/espelho-quiz-desafio.ts` →
  `docs/marketing/kids/desafio-primeiro-jogo/copy/{quiz,resultados-quiz,adulto-quiz,adulto-resultados-quiz}.md`.
- **Testes:** `desafio-quiz.test.ts` e `desafio-adulto-quiz.test.ts` (as combinações das perguntas de
  perfil nos dois gêneros, Light Copy, produto fora antes do resultado, exemplos do Canvas, espelho),
  `api-desafio-quiz.test.ts`, `quiz-branches.test.ts` (definições fixadas, ramos no /admin),
  `api-admin.test.ts`; navegador, com banco, `desafio-quiz-frio.ts` e `desafio-farol.ts` (a carta,
  o feedback, rever e outra criança).
- Saíram com o quiz antigo: `DesafioQuizLayout`, `DesafioResultado`, `DesafioConvite`,
  `DesafioVisual`, `visuals.ts`, `server/desafio-price.ts`, `desafio-farol.css` e `comunidade-quiz.css`.

Ofertas: desde 21/10/2026, três páginas (ver "Desafio do Primeiro Jogo em três públicos"). As
variantes por motivo (`/oferta/tempo-de-tela`, `/oferta/iniciacao-tecnologica` e o alias
`/oferta/primeiro-jogo`) fazem 301 para `/oferta` com a query. As ofertas
usam `no-store` e conferem o contrato antes de vender; indisponibilidade não recebe preço fictício.
O quiz não mostra preço; o resultado continua informativo quando não consegue consultar o preço.

A raiz é a bio e a Comunidade continua sendo a opção ampla, que pode ser contratada diretamente
(`/como-funciona/` virou 301 para a experiência da página de 9 a 17 em 20/10/2026). Links usam `funnelLinkWithAttribution`.
Capturas do Farol e do caderno são reais; telas compartilhadas identificam a interface e o
curso usado no exemplo. Não recolocar nave, asteroides, Mapa dos Pais ou depoimentos antigos
como prova do Farol. Detalhes, testes e pendências operacionais em
`docs/marketing/kids/desafio-primeiro-jogo/implementacao.md`.

No pós-pagamento desse funil, `welcome-email.ts` lê o snapshot congelado da cobrança. Quando a
política é `fixed`, usa `challenge-access-approved` (e-mail + WhatsApp) e informa a data/hora exata
de término em São Paulo; comprador novo recebe o link de definir senha, e comprador recorrente o
link da entrada dos responsáveis (`/login/responsavel`, desde 10/10/2026). Snapshot legado/inválido
cai nos templates genéricos `kids-welcome`/`kids-new-access`, sem inventar uma validade.
⚠️ **Pré-checkout no KIDS deixa explícito que os dados são do RESPONSÁVEL** (28/06): o
`PreCheckoutModal` deriva `isKids = funnel.startsWith('kids/')` (a `funnel` prop é a chave
`audience/produto`) e, no kids, troca o subtítulo, adiciona um callout ("Estes dados são do
responsável… o perfil da criança você cria depois, na plataforma") e rotula os campos
"… do responsável". Evita o pai preencher os dados da criança no pré-checkout (o perfil da
criança nasce depois, na área kids).

## Desafio do Primeiro Jogo em três públicos (21/10/2026)

Implementação do Canvas "Desafio do Primeiro Jogo · três páginas", aprovado pela dona (registro em
`docs/marketing/kids/desafio-primeiro-jogo/implementacao-2026-10-21.md`). Decisões: a faixa Kids é
9 a 17; o adulto tem a MESMA oferta do Kids (R$ 67 de referência, pagamento único, 30 dias,
garantia de 7, cupom aceito); os relatos do Rafael, da Débora e do André ficam, com a legenda do
código; a copy Kids fala de "seu filho" e "ele" (a maioria dos alunos são meninos).

- **Páginas Kids:** `/kids/desafio-primeiro-jogo/oferta` (9 a 17, `Desafio917Body` +
  `oferta/pagina-9a17.ts` + `styles/desafio-917.css` sob `.c917`, vestindo `comunidade-917.css`) e
  `/oferta/criar-junto` (menor de 9 criando com um adulto, `DesafioMenor9Body` + `pagina-menor9.ts` +
  `desafio-menor9.css` sob `.cm9`). `DESAFIO_SUBPAGINAS`/`isDesafioSubpagina` em `offer.ts`;
  `DESAFIO_OFERTAS_ANTIGAS` dão 301. Relatos por id (`RELATOS_DESAFIO_9A17`, `RELATOS_DESAFIO_MENOR9`).
- **Funil adulto** `pro/desafio-primeiro-jogo` (`src/funnels/desafio-adulto/`), registrado no `FUNNELS`
  desde 21/10/2026, DEPOIS da Comunidade adulta (o `/pro` segue no NCI; a ordem é pinada por teste). A
  env `FUNNEL_OFFER_PRO_DESAFIO_PRIMEIRO_JOGO` existe no Railway de staging e de produção (criada pela
  dona) e está declarada em `.railway/variables.ts`; a oferta e o Termo estão no sitemap. Desde
  21/10/2026 o quiz Kids do Desafio leva quem marca 18 ou mais ao quiz adulto do Desafio, e o adulto
  leva quem tem menos de 18 ao Kids (`desafioAdultQuizPath`/`desafioKidsQuizPath` em `quiz.astro`).
  `DesafioAdultoBody` + `oferta/pagina.ts` +
  `styles/desafio-adulto.css` sob `.cda` (tema arcade), quiz e resultado desde 21/10/2026 (ver
  "Quizzes do Desafio em conversa"; as dúvidas têm `id="duvidas"`), Termo próprio
  `termos-desafio-adulto.ts` (`desafio-adulto-2026-10-21`), `chargeName` "(adultos)". Oferta pela env
  `FUNNEL_OFFER_PRO_DESAFIO_PRIMEIRO_JOGO` (`desafio-primeiro-jogo-adulto-30-dias`, criada pelo seed do
  catálogo com o curso `desafio-primeiro-jogo-adulto` e o Mural adulto). O jogo e os blocos são os
  mesmos do Kids (o `projeto-final.szproject.json` e o `blocos.json` adultos são idênticos), por isso
  vêm de `/img/desafio-primeiro-jogo` sem legenda de versão; a página do Caderno é a do PDF adulto
  (`/img/desafio-adulto/farol-caderno.png`, página 18). Os 4 passos da aula ainda são telas do Kids, com
  a nota dizendo isso, até haver capturas da área adulta (o curso adulto precisa estar publicado em
  staging).
- **Preço** só do catálogo: `oferta/preco.ts` (`precoDoDesafio` com o cupom já cotado, `preencherPreco`
  troca `{{preco}}` e `{{preco_dia}}`; o por dia é `precoPorDiaCents`, sempre acima da conta exata).
- **Os dois Desafios nas etapas compartilhadas:** `isDesafioFunnel(key)` no registry (`checkout.astro`,
  `obrigado.astro`); o `PreCheckoutModal` reconhece por `funnel.endsWith('/desafio-primeiro-jogo')`
  (ilha não importa o registry) e só o Kids mostra o aviso dos dados do responsável. O e-mail de
  boas-vindas com a data final tem duas versões: `challenge-access-approved` no Kids e, desde
  21/10/2026, `challenge-access-approved-adult` no adulto (e-mail e WhatsApp; `nome`, `link`,
  `expira_em`, `acao`; o link é o de sempre do adulto, `COMMUNITY_URL` com `/redefinir-senha?token=` ou
  `/cursos`). Se o Messaging ainda responder 404 `TEMPLATE_NOT_FOUND` para a chave adulta, `sendOne`
  reenvia com a chave genérica (`welcome`/`new-access`), a mesma Idempotency-Key e o mesmo link
  (`fallbackKey`). No Members, o adulto ganha o Mural adulto visitante depois dos 30 dias e os avisos
  de prazo e progresso nas versões `-adult` (ver o `CLAUDE.md` do Members).
- **Navegador:** `tests/browser/desafio-ofertas.ts` confere as páginas registradas (as três, desde
  o registro do adulto).
- **Espelhos:** `bun scripts/espelho-copy-desafio.ts` →
  `docs/marketing/kids/desafio-primeiro-jogo/copy/pagina-{9-a-17,menor-9,adulto}.md`.
- **Testes:** `desafio-offer-copy.test.ts` (rotas, despacho, 301, contrato igual, env, Light Copy,
  imagens, relatos, dois CTAs, preço, espelhos), `comunidade-offer-css.test.ts` (as três folhas só por
  tokens), o browser `tests/browser/desafio-ofertas.ts` e, com banco, `tests/browser/desafio-quiz-frio.ts`
  e `desafio-farol.ts` (os quizzes).

## Comunidade dos Criadores em três públicos (20/10/2026)

Implementação do Canvas "Três páginas de oferta · proposta", aprovado pela dona em 19/10/2026 (fonte e
quadros em `docs/marketing/comunidade-dos-criadores/proposta-2026-10-19/`; registro em
`docs/marketing/comunidade-dos-criadores/implementacao-2026-10-20.md`).

- **Páginas Kids:** `/kids/comunidade-dos-criadores/oferta` (9 a 17, `Comunidade917Body` +
  `oferta/pagina-9a17.ts` + `styles/comunidade-917.css` sob `.c917`) e `/oferta/criar-junto` (menor de
  9 criando com um adulto, `ComunidadeMenor9Body` + `pagina-menor9.ts` + `comunidade-menor9.css` sob
  `.cm9`). Copy em módulos tipados, preços dos planos ao vivo, dois CTAs com `data-checkout-oferta`,
  sem os botões "Jogue um jogo". Espelhos: `copy/pagina-9-a-17.md`, `copy/pagina-menor-9.md` e
  `copy/pagina-e-continuidade.md` (`bun scripts/espelho-copy-comunidade.ts`). Relato fora de todas as
  páginas e resultados vai para `RELATOS_RESERVA` (`oferta/relatos.ts`) com o motivo.
- **Continuidades (20/10/2026, Canvas "PaginaContinuarKids" e "PaginaContinuarAdulto"):** para quem já
  conhece a plataforma, na ordem alívio (o que ficou guardado) → situações com o próximo passo → o que
  fica × o que a assinatura acrescenta → Jornada ou etapas → prova → planos com quando começa, mesmo
  e-mail e garantia. Kids: `/oferta/continuar`, `ComunidadeContinuarBody` + `oferta/pagina-continuar.ts`
  + `comunidade-continuar.css` (sob `.c917`, vestindo o layout da 9 a 17; o verde conduz), faixa no
  topo para a criança que chega pela tela de ferramenta fechada, cinco situações (a primeira é "ainda
  no primeiro projeto"), os oito postos conferidos contra `initialKidsJourneyPolicy` no teste, falas
  N18, AV11 e N15, 9 dúvidas, faixa 9 a 17. Adulta: `/pro/comunidade-dos-criadores/oferta/continuar`
  (`isComunidadeAdultoSubpagina`, `comunidade-adulto/oferta/index.ts`), `ComunidadeAdultoContinuarBody`
  + `comunidade-adulto/oferta/continuar.ts` + `comunidade-adulto-continuar.css` (sob `.cda`), metáfora
  do save (tela de carregar jogo, SAVE 1 a 4: quem cancelou, quem já tem conta, quem fez 18 no Kids,
  quem acompanha alguém no Kids), sem contagem regressiva; o que a página adulta já diz (requisitos,
  cartão dos planos, escada, tela do Mural, links legais) vem de `PAGINA_ADULTO` por referência.
  Espelho adulto em `adulto/copy/pagina-continuar.md`. A continuidade antiga (motor de seções,
  `ComunidadeOfertaBody`, `continuidade*.ts`, `shared.ts`, faixa `TOUR`) saiu; o espelho dela ficou em
  `copy/historico/2026-10-20-continuidade-antiga/`.
- **Quiz Kids v6** (`comunidade-dos-criadores/quiz/`): entrada com cartas filho/filha e a idade em
  cartas; ramos `9a17` (chaves da v5) e `m9` (chaves `m9_*`, pontuação própria); "18 ou mais" sai para
  o quiz adulto. Eventos `respondeu_comunidade_v6_*`, `entrou_ramo_<id>` ao entrar num ramo (cadeias
  por ramo no /admin), `legacySteps` = v5 + v4. Espelho: `bun scripts/espelho-quiz-comunidade.ts`.
- **Funil adulto** `pro/comunidade-dos-criadores` (`src/funnels/comunidade-adulto/`), registrado
  DEPOIS do NCI (o `/pro` segue no NCI): oferta `ComunidadeAdultoOfertaBody` (`styles/comunidade-adulto.css`
  sob `.cda`, tema arcade), quiz v1 (`ComunidadeAdultoQuiz.tsx`; entrada com "Começar" e o link
  "Tenho menos de 18 anos", saída para o quiz Kids sem gravar idade), resultado em carta
  (`buildAdultResult`), Termo próprio `comunidade-adulto-2026-10-20`. Oferta pela env
  `FUNNEL_OFFER_PRO_COMUNIDADE_DOS_CRIADORES` (`comunidade-dos-criadores-adulto-mensal`, irmã anual
  pelo `altOffer`; ofertas criadas pelo seed do catálogo). As telas adultas são PRÉVIAS com legenda
  "prévia com dados de teste": trocar por capturas reais antes de produção. Espelho:
  `bun scripts/espelho-comunidade-adulto.ts` → `docs/marketing/comunidade-dos-criadores/adulto/copy/`.
- **Peças comuns aos dois quizzes em conversa:** `islands/spin-quiz/useSpinQuiz.ts` (sessão,
  revisão, token, conflito, próxima tela), `QuizConversaLayout.astro`, `styles/quiz-spin.css` (`.qz`,
  peles `--kids`, `--m9`, `--adulto` só por variáveis), resultado `components/funnel/resultado/
  ResultadoConversa.astro` + `content/resultado-conversa.ts` (blocos `p|h|img|relato|cta`, trechos
  `[[...]]` viram destaque) + `QuizResultadoFeedback.tsx`. `FunnelQuiz.conversa` liga o construtor da
  carta do funil; a `/resultado` desenha qualquer funil que o declare. Desde 21/10/2026 as ilhas são
  genéricas: `spin-quiz/KidsConversaQuiz.tsx` (`KidsQuizConfig`) e `spin-quiz/AdultoConversaQuiz.tsx`
  (`AdultoQuizConfig`), e cada funil tem uma ilha fina com a sua configuração (`ComunidadeQuiz`,
  `ComunidadeAdultoQuiz`, `DesafioQuiz`, `DesafioAdultoQuiz`), porque funções não atravessam as props
  do Astro. Os `data-analytics-id` próprios levam o prefixo da configuração.
- **Etapas compartilhadas sem chave presa ao Kids:** a abertura do checkout vem de
  `FunnelContent.checkout` (título vira o h1) e a confirmação do obrigado de `FunnelObrigado.titulo`,
  `acesso`, `passosTitulo` e `botao`. ⚠️ Duas expressões Astro separadas só por espaço perdem o
  espaço (`{a} {b}` renderiza "a.B"): junte numa template string. O `PreCheckoutModal` recebe
  `assinatura` no adulto para o rodapé não prometer Pix no mensal.
- **Testes:** `comunidade-adulto-funnel.test.ts` (registro e ordem do `/pro`, despacho, copy, imagens,
  CTAs, etapas compartilhadas, espelho), `comunidade-adulto-quiz.test.ts`, `bio.test.ts`, e o browser
  `tests/browser/comunidade-oferta.ts` (as cinco páginas: 9 a 17, menor de 9, continuidade Kids, adulta
  e continuidade adulta; preços ao vivo, pré-checkout até o checkout, 301 das páginas antigas e da
  `/como-funciona`, 404 das subpáginas que o adulto não tem; `QA_CHROMIUM_PATH=/opt/pw-browsers/chromium`
  na nuvem).

**Funil kids "Comunidade dos Criadores" (`kids/comunidade-dos-criadores`, ASSINATURA mensal R$ 97 /
anual R$ 970, 07/2026):** a assinatura da plataforma kids inteira; **quiz opcional de orientação**
em `/kids/comunidade-dos-criadores/quiz` (implementado em 01/10/2026). Oferta → checkout → obrigado
continua acessível diretamente. Módulo em `src/funnels/comunidade-dos-criadores/`, com motor e
copy do quiz em `quiz/`; `lifetimeAccess: false`
(rodapé sem o disclaimer de vitalício; copy usa "cancele quando quiser", NUNCA "pagamento
único"/"vitalício"). A oferta principal da env é a MENSAL (`comunidade-dos-criadores-mensal` no
catálogo, criada pelo SEED do catalog junto com a irmã anual + o combo); os cards de plano da
página levam `data-checkout-oferta` com o slug de cada oferta. Registrado DEPOIS do Desafio no
`FUNNELS` — a landing `/kids` redireciona ao 1º funil kids do map (ordem pinada por teste).
`FunnelCopy.artigo?: 'o'|'a'` = gênero do nome do produto p/ frases montadas (a /obrigado monta
"acesso AO Desafio" × "acesso À Comunidade"). Imagens em `public/img/comunidade-dos-criadores/`
(capa do checkout = `checkout-capa.webp`, arte "Corre, Dino!"; hero/ilustras começaram como cópias
dos assets do Desafio — a arte nova substitui por cima com os MESMOS nomes). A página bio da raiz
(`/`) leva aos dois quizzes desde 20/10/2026 (ver acima). A ampliação dos prints
(`ComunidadeImageZoom.astro`) é compartilhada pelo Desafio e pelo quiz do Desafio.
**Copies da Comunidade:** a copy vive no código, em
`src/funnels/comunidade-dos-criadores/oferta/`; `docs/marketing/kids/comunidade-dos-criadores/copy/pagina-*.md`
é o espelho gerado por `bun scripts/espelho-copy-comunidade.ts` (o teste reprova espelho velho). Desde
20/10/2026 cada página tem a copy inteira no próprio módulo: `pagina-9a17.ts`, `pagina-menor9.ts` e
`pagina-continuar.ts` (fatos, dúvidas e relatos citados ali); o `shared.ts` com as 26 respostas comuns e
o `FAQ_EXTRA` saíram com as páginas de perfil.
**Proposta de copy de 16/10/2026 (aprovada pela dona e implementada):** diagnóstico, régua e copy
de cada página em `docs/marketing/kids/comunidade-dos-criadores/copy/proposta-melhoria-2026-10-16/`.
Tese comum (no jogo pronto alguém já decidiu tudo; criando, ele decide e o jogo responde), a
plataforma orienta (Ouvir, Verificar esta parte, O que falta para seguir, Guardado na sua conta;
Uma pista só nos experimentos) e Recados SÓ nas dúvidas. A Chave do Farol é o curso de entrada que
leva ao Construtor; a ordem dos projetos é Cadê Todo Mundo, A Chave do Farol, Nave Contra
Asteroides, O Jogo do Meu Jeito e Corre, Dino (nomes sem `?`/`!` na copy). Por decisão dela, a copy
mostra o que a plataforma oferece e NÃO fala de curso em preparação ou de ferramenta "ainda não
liberada" (o teste reprova "em preparação"); a liberação por posto continua explicada. Zappy:
"falas do Zappy" nas aulas (desde a primeira, sem créditos) × "ajuda do Zappy no Estúdio" (Inventor,
com créditos), sempre distinguidas. **Relatos reais**
(`oferta/relatos.ts`, termos de autorização assinados): cartelas AV do destaque Avaliações e
trechos N conferidos por segunda transcrição (segundos em `trechos-novos.md` da proposta);
identificação igual à do Instagram (André e Débora como Aluno/Aluna). Até 20/10/2026, nas páginas de
perfil: seção `layout: 'relatos'` = faixa de cartas com retrato; `falas` em outra seção = fala solta no
fim (nunca em `band`); `page.founder` trocava os fundadores (`FOUNDER_COM_ESCOLA` na F,
`FOUNDER_SEM_RELATO` em B e E); `offer.falas` punha uma fala antes dos planos. Hoje cada página cita os
relatos pelo id (`RELATOS_9A17`, `RELATOS_MENOR9`, `RELATOS_CONTINUAR`) e os não citados ficam em
`RELATOS_RESERVA` com o motivo. Retratos `relato-*.webp` recortados dos quadros dos
vídeos (`depo-*.webp` para Rafael, Débora e André). Os vídeos de criança explicando o próprio jogo
(V1/V2 da proposta) ainda não entraram: falta hospedagem. Os `copy/pagina-*.md` viraram ESPELHO
gerado da copy tipada (versões anteriores em `copy/historico/2026-10-16-antes-da-proposta/`).

Desde 20/10/2026 a página padrão `/kids/comunidade-dos-criadores/oferta` é a de 9 a 17 anos e
`/oferta/criar-junto` a do menor de 9 (ver "Comunidade dos Criadores em três públicos"); as cinco
páginas de perfil (`tempo-de-tela`, `criacao-de-jogos`, `expressao-visual`, `formacao-tecnologica`,
`habilidades-escolares`) fazem 301 para `/oferta` mantendo a query. O que segue sobre os perfis A a F
é histórico.
`server/offer-page.ts` resolve os dados comerciais para as rotas; Responses de erro devem
retornar na ROTA, nunca no componente Astro compartilhado. `OfertaPage.astro` despacha os bodies.
CTA principal aponta para `#planos`; link secundário para `#experiencia`.
A página pública `/oferta/continuar` atende famílias que já conhecem a plataforma, sem presumir
conclusão; desde 20/10/2026 é a `ComunidadeContinuarBody` (ver "Comunidade dos Criadores em três
públicos"). É uma etapa de relacionamento, não um quinto avatar. Os convites de assinatura no Kids e
nos serviços de continuidade/expiração do Members apontam para ela. Histórico da versão de 01/10 a
20/10: `docs/marketing/kids/comunidade-dos-criadores/implementacao-continuidade.md`.
**Habilidades escolares (15/10/2026, até 20/10/2026; hoje a URL faz 301):** `/oferta/habilidades-escolares` era uma sexta apresentação
da assinatura, em `habilidades-escolares.ts`/`habilidades-escolares-faq.ts`; desde a v5 do quiz
(16/10/2026) é o destino do perfil F. A dor e a explicação ficavam imediatamente abaixo do hero;
`tourAfterSection: 'f01'` colocava o tour depois dessa seção (o `ComunidadeTour.astro` saiu em 20/10/2026).
As quatro cartas (leitura, matemática, ciências e resolver problemas) ligam tarefas do projeto às
habilidades escolares, com ícones por assunto; quatro cartas ficam 2×2 no computador.
Ciências usa o experimento do jardim; não há promessa de notas nem de reforço por série.
Registro: `docs/marketing/kids/comunidade-dos-criadores/implementacao-habilidades-escolares.md`.
Até 20/10/2026 as dúvidas tinham pesos e ordem próprios: as 26 comuns mais as próprias de cada página
(FAQ_EXTRA em B e C, respostas da escola na F, continuidade na E). Hoje cada página lista as suas.
Não prometer revisão de toda atividade, prazo de resposta ou jogo pronto em prazo universal.
Recados é canal de dúvidas; a progressão e a disponibilidade dos cursos condicionam as ferramentas.
Preços e equivalência mensal vêm dos planos ao vivo. O anual informa pagamento anual, com Pix
sem renovação automática e cartão recorrente. A economia do anual (`{{economia_anual}}`, selo do
cartão) é calculada ao vivo como 12 mensalidades menos o anual; sem economia positiva a frase sai
(`comEconomia`). Nenhum valor escrito à mão; relatos só os de `relatos.ts`.
Pré-checkout, checkout e obrigado preservam os dados do responsável e a continuidade de quem já
começou. Guardas: `tests/unit/comunidade-offer-copy.test.ts` e `comunidade-funnel.test.ts`.
O manifesto `oferta/visuals.ts` relaciona cada demonstração às suas telas, legenda e texto
alternativo. **Só telas REAIS (01/10/2026, decisão da dona):** as 28 prévias SVG saíram; o que
ainda não tem captura fica em `PENDING_VISUALS` e NÃO renderiza (a seção ou a resposta segue só
com o texto). ⚠️ **Nada de "em construção" nas telas (16/10/2026):** as capturas da Jornada trazem
o cartão "Mais 6 postos estão sendo construídos"; o visual `jornada` usa só o RECORTE
`tela-jornada-meus-postos` (Faísca + Construtor) e o mapa saiu; o `catalogo` usa
o recorte `tela-catalogo-trilha`, sem o fim do mapa. Recapturou, refaça o recorte
(caixa no comentário de `visuals.ts`); `comunidade-offer-copy.test.ts` reprova a tela inteira. Ligar uma pendente = capturar e mover a chave para `COMUNIDADE_VISUALS`; as páginas
pedem a tela pelo id (`visualDe`), e o `FAQ_VISUALS` saiu em 20/10/2026. Ver "Direção de arte das quatro páginas".
**Termos e Privacidade (20/10/2026):** um Termo por oferta (`content/legal/termos-desafio.ts`,
`termos-comunidade-kids.ts`, `termos-comunidade-adulto.ts`; o NCI mantém o seu em `content/legal.ts`),
ligado ao funil por `FunnelDef.legal = { termos, termsVersion }` e servido em
`/<audience>/<produto>/termos`; a versão vai congelada no snapshot de cada compra
(`termsVersionForFunnel`). Mudou o texto de um Termo? Suba a `termsVersion`. A Política de
Privacidade é única (`content/legal/privacidade.ts`, `/privacidade`), com capítulos para crianças e
adolescentes e para adultos. `/termos` é o índice; `/kids/termos`, `/pro/termos`, `/termos-de-uso`,
`/kids/privacidade`, `/pro/privacidade` e `/politica-de-privacidade` redirecionam. Rodapé, checkout e
obrigado apontam o Termo da oferta da página (`Footer termosHref`). Revisão jurídica pendente.
**Quiz da Comunidade (v5, 16/10/2026, SPIN + resultado-ponte; substituído pela v6 em 20/10/2026,
ver "Comunidade dos Criadores em três públicos"; leads da v5 seguem legíveis por `legacySteps`):** proposta aprovada e decisões em
`docs/marketing/kids/comunidade-dos-criadores/quiz/revisao-copy-2026-10-16.md` e no README da pasta.
O quiz é a fase ANTES da oferta: qualifica e sobe o nível de consciência. Nenhuma tela antes do
resultado cita Comunidade/aula/curso/plataforma/preço nem apresenta criar jogos como solução ("jogo"
só quando descreve a família); o teste `comunidade-quiz.test.ts` reprova. Dez perguntas em SPIN
(`quiz/questions.ts`, chaves semânticas `crianca`…`sintese`, eventos `respondeu_comunidade_v5_*`) e
UMA condicional nos perfis B (`ferramenta`), C (`desenho`) e F (`escola`). A P1 (filho/filha + idade)
fica na própria entrada; `genero.ts` (`paraFeminino`) troca o texto para "ela" (copy escrita no
masculino, sem adjetivo que muda com o gênero; o teste varre 1.080 combinações). A I6 é a
calculadora (horas/dia × 365, em faixa; `stepOnScreen`). **Perfil = soma de pontos**
(`engine.ts`): cena de casa 3, preocupação 2, cena desejada 2, frase-síntese 3; empate → síntese,
depois cena; a cena desejada não tem opção neutra (sempre sai perfil); < 4 pontos = "caminho mais
perto". Cinco perfis: A tempo de tela, B jogos, C desenho, D programação, **F habilidades escolares**
(→ `/oferta/habilidades-escolares`). QT, estado misto e resultado sem perfil SAÍRAM. **Resultado**
(`result.ts`/`result-copy.ts`/`ComunidadeResultado.astro`): título com o PROBLEMA → quadro "O que você
contou" (espelho de cada resposta) → "Por que isso acontece" (só afirma a cena de casa se a família a
escolheu) → "O que muda isso" (criação de jogos, ainda sem produto) → "Onde isso acontece"
(Comunidade, UMA tela real, relatos de `relatos.ts`) → "Antes de seguir" (condições) → "O próximo
passo" (botão; sem preço). Recados SÓ quando a necessidade é "a quem recorrer". Sem a atividade de
casa. **Manchete A/B:** `quiz/entry-copy.ts` (`QUIZ_HEADLINES`); a rota lê `?manchete=tela` e a ilha
grava a variante em `attribution.quizHeadline` (`lib/lead-attribution.ts`, campo opcional). **Admin:**
Performance e Perfis aceitam `?quiz=atual` (versão pela definição gravada no lead, via
`analytics_quiz_definitions`; quem foi direto à oferta não tem definição e fica de fora) e
`?manchete=<id>` (`QuizScope` no repo + fake; manchete escolhida força `quiz=atual`; a padrão é
`FunnelQuiz.defaultHeadline` e conta também os leads sem registro). O painel mostra os filtros
quando o funil tem quiz versionado (`AdminFunnelInfo.quiz`) e só liga o recorte por padrão no funil
com teste A/B. Os links do resultado de volta ao quiz mantêm a manchete
(`quizPathWithHeadline`); "Responder pensando em outra criança" vai a `quiz#outra-crianca` e a ilha
reinicia ali (com definição e manchete). "ele" na copy é SEMPRE a criança (o personagem usa o
substantivo), senão `paraFeminino` erra; o botão usa `completesQuiz`. Performance nomeia as perguntas
(`rotuloCurto`) e a condicional (`condicional`) não quebra a cadeia "da etapa"; leads da v4 ficam
legíveis em Respostas por `legacySteps` (`questions-v4.ts`). Espelho editorial gerado:
`bun scripts/espelho-quiz-comunidade.ts` → `copy/quiz-comunidade.md` e `copy/resultados-quiz.md` (o
teste reprova espelho velho; v4 em `copy/historico/2026-10-16-quiz-v4/`). Mantido da v4:
`FunnelQuiz.version` inicia novo lead para respostas de versão anterior (lead antigo preservado);
PATCH exige revisão e token da sessão; outro filho recebe novo lead; feedback persistido antes de
confirmar. ⚠️ O PATCH recusa com 409 `QUIZ_CONFLICT` a gravação num lead de OUTRA versão do quiz (aba
aberta antes do deploy): o `applyAnswer` tomaria as respostas antigas por vazias e apagaria o lead.
**Desenho do quiz (02/10/2026, "mesmo estilo da oferta"):** `comunidade-quiz.css` (`.cq`) usa as
receitas da oferta (`kof-eyebrow`, `cap-chip` na cor da etapa via `STAGE_CHIP`, `kof-ladrilho`,
`kof-banda`, `kof-marca`, `fundo-folha`, `bloco--lado|largo`) e não cria cor própria. Etapas com
linha de ligação e check nas feitas; opções táteis com o degrau de 3 px. Na v5 o resultado é: herói
com o Zappy, o quadro "O que você contou" na banda navy (fixo ao rolar à direita no computador,
antes do texto no celular), a Comunidade em folha branca com a tela (`bloco--largo` quando a tela
tem mais de um quadro), os relatos, o aviso amarelo "Antes de seguir", o próximo passo no cartão azul
e a opinião.

**Redesenho visual da Comunidade (30/09/2026, "a oficina do criador"):** a copy v2 ficou intacta e a
página ganhou o desenho da plataforma kids: topo navy com a logo kids e o preço, herói com a TELA
REAL de uma aula num cartão azul (`.kof-marca`) e o Dedé e o Zappy apresentando, eyebrow amarelo,
ladrilhos coloridos nos benefícios, banda navy nos relatos (3 cartas-criador + o Mural real) e no
convite, a fita dos 8 postos da Jornada (`jornada-<slug>.webp`, copiados do kids), objeções em
cartas com ladrilho por unidade, o plano anual como o cartão da marca com o selo amarelo de
economia, FAQ em cartas, reveal ao rolar (saiu em 20/10/2026) e a barra fixa do celular (`.kof-mobar`, `href="#planos"`,
sem `data-checkout-cta`: a contagem segue 2). Plano e prints:
`docs/plans/2026-09-30-comunidade-redesenho-visual.md`.
- ⚠️ **As RECEITAS da identidade moram em `src/styles/kids-oferta.css`** (importado pelo body):
  aliases `--kof-*` que só apontam para `--sz-community-*`, e as classes `.kof-btn`, `.kof-carta`,
  `.kof-marca`, `.kof-eyebrow`, `.kof-chip`, `.kof-ladrilho`, `.kof-selo`, `.kof-banda`,
  `.kof-tela`, `.kof-decor`, `.kof-mobar` (só o que a página usa: o balão de
  personagem e o "stat" da banda do Desafio NÃO vieram). O funil recebe da
  plataforma só os TOKENS, nunca as receitas (`.kids-carta`/`.sz-btn-gradient` ficam no kids), por
  isso elas nascem aqui, por token, sem nenhuma cor própria. O LAYOUT mora em
  `src/styles/comunidade-oferta.css`, prefixado por `.cdc` (dois elos onde colide com `.theme-kids X` do
  `global.css`, como o `.cdc .topbar` contra o `.theme-kids header`). Não reaproveitar
  `.btn/.card/.reveal-up` do `global.css` (outro raio, outro peso, animam no load).
  `tests/unit/comunidade-offer-css.test.ts` trava: sem hex/rgb/hsl/oklch, `color-mix` só
  `in oklab`, sem `!important`, namespaces, Baloo 800 no `BaseLayout` (os títulos são 800).
- ⚠️ **Contraste medido** (`tests/unit/comunidade-offer-contrast.test.ts`, lê a paleta gerada do
  ui pelo caminho e usa o `contrast()` de lá): o link azul sobre o chão-alt dá 4,27 e REPROVA, então
  no layout `.cdc` (Desafio, presente, embaixador) todo `.kof-link` sobre o `.fundo-alt` fica na tinta
  com o traço azul, e volta ao azul dentro de uma `.kof-carta` (o teste trava as duas regras); a
  `.kof-eyebrow` quebra linha abaixo de 760px (com `nowrap` numa coluna `1fr` a pílula vira a
  largura MÍNIMA da coluna e empurra o herói para fora da margem a 390px).
- ⚠️ **As telas `tela-*.webp` são capturas REAIS do kids em staging** (perfil de teste), geradas por
  `scripts/captura-telas-kids.ts` (Chrome instalado em headless + CDP por WebSocket, sem
  Playwright): `KIDS_COOKIES_FILE` aponta para o Netscape exportado do navegador LOGADO NO PERFIL
  (o script recusa um caminho dentro do repo e os cookies expiram em poucas horas), `KIDS_SO`
  filtra telas, `KIDS_AULA_PATH` escolhe a aula. Ele esconde o "Pular para o conteúdo" (o CDP deixa
  o foco visível nele), fecha o diálogo que chega depois dos dados (os Combinados do Clube) e
  grava 1x e @2x (`srcset`). Toda imagem passa por revisão humana antes do commit (nomes de outros
  perfis de teste aparecem no Mural). Os antigos `print-*.webp` não são capturas reais, e as
  prévias SVG de 01/10/2026 foram apagadas no mesmo dia (só tela real entra na página).
- ⚠️ O dev server local sem Postgres mostra a página, mas o `POST /api/leads` cai e o Astro
  injeta o overlay de erro por cima: para prints via CDP, remova os elementos
  `vite-error-overlay` e `astro-dev-toolbar` antes de fotografar (`tmp/` é gitignorado; o
  script fica na sessão). ⚠️ O anel de foco dos botões sobre o azul da marca e sobre o navy é
  BRANCO (`.kof-marca .kof-btn:focus-visible`): o azul sumia no botão de compra do plano anual.
  A fonte de ícones é a instância estática 400 (sem eixo `FILL`): as estrelas decorativas saem
  vazadas de propósito.
- ⚠️ **Ícone ao lado de texto tem ACERTO ÓPTICO (02/10/2026, a dona viu "os ícones mais para
  baixo do texto").** Centrar as caixas não centra o que se vê: a Nunito e a Baloo desenham as
  letras acima do meio da linha, e o ícone ficava 1,5 a 3 px abaixo (7 px no ladrilho dos
  benefícios do herói, alinhado pelo topo). Medido na TINTA (foto em escala 3 + contagem de
  pixels), em Chromium, nas cinco páginas, a 1440 e a 390 px. Os acertos: ícone da `.kof-eyebrow`
  sobe 0,1em (0,05em no celular), o da `.kof-chip` 0,07em, o check da `.kof-selo` 0,07em; o
  texto do `.cap-chip` desce 0,08em (num `<span class="cap-chip-texto">`, para o círculo não sair
  do meio da pílula); o ladrilho ao lado de título Baloo (`.sub-head`, `.guarantee-head`,
  `.faq-group h3`) e a seta da dúvida sobem 12% do tamanho do título; o ladrilho dos benefícios
  do herói 0,06em; a marca da comparação 0,06em.
  ⭐ **Texto de várias linhas: o ícone fica no MEIO DO BLOCO** (02/10/2026, decisão da dona: com
  o ícone preso à 1ª linha, a frase de duas linhas deixava o ícone "mais para cima"). Por isso
  benefícios do herói, selo, comparação e títulos usam `align-items`/`align-self: center` e só o
  empurrão óptico acima, que vale igual para uma ou mais linhas. Ícone novo ao lado de texto:
  medir com uma linha E com duas antes de achar que `align-items: center` resolve.

**Direção de arte das quatro páginas (01/10/2026, "capítulos da oficina"):** a copy não mudou uma
palavra; mudou a composição, e todas as imagens passaram a ser telas reais.
- **O layout saiu do `<style>` do body** para `src/styles/comunidade-oferta.css` (ainda todo
  prefixado por `.cdc`; o biome o formata). O body importa as duas folhas e não tem `<style>`
  (`comunidade-offer-css.test.ts` trava). ⚠️ `<header>` dentro de `.cdc` herda o
  `.theme-kids header` do `global.css` (fundo e borda): os cabeçalhos de capítulo são `<div>`.
- **Capítulo** (`ComunidadeSection.astro`, recebe `index`): cor de unidade (`.cor-azul|rosa|verde|
  roxo|laranja` → `--cor`/`--cor-fundo`), fundo que nunca repete o da vizinha (`.fundo-chao|folha|
  alt`; `band` = navy) e cabeçalho com chip + título + ABERTURA (o 1º parágrafo do 1º grupo sem
  subtítulo, em `.cap-lead`). Arranjo por bloco: `lado` (uma tela, texto ao lado, lado alternado),
  `largo` (tira de telas embaixo, texto em colunas) e `texto` (sem tela; carta quando tem
  subtítulo). `cards` = três cartas com a tela em cima; `tools` = uma carta larga por ferramenta;
  `journey` = trilha dos 8 postos com o NOME da ferramenta que cada um libera.
- **Vínculo imagem × texto** (`section.visuals`): a imagem i acompanha o i-ésimo grupo QUE VIRA
  BLOCO e o último fica com as que sobrarem; `'a+b'` põe duas no mesmo grupo. Um grupo que é SÓ a
  abertura (sem subtítulo, um parágrafo) não vira bloco e não recebe imagem. Grupo sem subtítulo
  com duas ou mais telas REAIS se DIVIDE em dois blocos (texto, tela, texto, tela); com uma só (a
  outra pendente), o texto fica inteiro ao lado dela, sem parágrafo solto. As pendentes saem
  DEPOIS do vínculo. Mexer em `visuals`/`heroVisual`/`layout` é decisão de desenho; os textos não
  se tocam.
- **Página de continuidade (`continuar`, 01/10/2026 a 20/10/2026; hoje tem corpo próprio):** mesma
  direção de arte, com três peças próprias. (1) `layout: 'cases'` em `#proximo-passo`: uma carta por SITUAÇÃO (`.situacoes`), com
  o marco na cor do grupo ligado por uma linha, texto e a tela dela (`only="first"`); na folha
  branca a carta vira painel na cor do chão. (2) A comparação de acessos
  (`ComunidadeComparacao.astro`, `group.comparison`) é uma carta por PAR, metade neutra → seta →
  metade na cor do capítulo, com papéis ARIA de tabela (não é `<table>`: em grid perderia a
  semântica); no celular o par empilha e o rótulo de cada coluna entra na carta. O CSS mora no
  layout (`.cdc .comparacao-*`), sem `<style>` no componente. (3) `ENFASE_NUMA_LINHA` em
  `oferta/arte.ts` (largura da ênfase do título em `em`: o h1 encolhe por `cqi` até a frase azul
  caber inteira numa linha; antes o equilíbrio de linhas deixava "continuar" sozinho). Desde 16/10
o mapa ficou vazio, e saiu em 20/10 com a continuidade antiga (os cartões `cases` e a comparação
seguem no motor de seções, sem página que os use).
- **`oferta/arte.ts` (o que depende do ASSUNTO, não da posição), no motor de seções:**
  `ICONES_DE_CAPITULO` (chip do capítulo, por id de seção) e `ICONES_DE_GRUPO` (ícone de cada
  subtítulo). Sem entrada vale o ícone pela posição. Desde 20/10/2026 sobra só `experiencia:
  'extension'` (o primeiro capítulo do presente e do embaixador; as outras entradas eram da
  continuidade antiga), e o teste exige que toda entrada aponte para uma seção do presente ou do
  embaixador.
- **Revisão das cinco páginas (01/10/2026):** o TEXTO fica ao lado da tela que ele descreve. Ao
  mexer em `visuals`, confira o par de cada bloco (o grupo sem subtítulo se divide: a 1ª tela vai
  com a primeira metade dos parágrafos, as demais com a segunda): o parágrafo do Clube estava ao
  lado do Mural, o do Pensa ao lado da Jornada. NENHUMA demonstração se repete no corpo de uma
  página (o teste trava; só a D repete `aprendizagem`, de propósito), e duas telas quase iguais
  não ficam na mesma seção (`pinta` × `animacao`). Seção sem tela real (as três "Você acompanha",
  enquanto a Área dos pais está pendente) leva `aprendizagem`. Quatro parágrafos em colunas ficam
  dois a dois (`:has(> p:nth-child(4):last-child)`). Tela única quase quadrada
  (`.visual--estreita`, os combinados do Clube) fica na coluna menor.
- **`ComunidadeVisual`**: 1 a 3 telas (`frames`), `mode: 'steps'` numera e põe a seta, `'set'` só
  agrupa; `variant="plana"` (sem palco) nas cartas e dúvidas; `only="first|last"` nas cartas e
  ferramentas. Todo quadro abre ampliado (`a[data-zoom]` → `<dialog class="zoom">`; sem JS abre em
  outra aba). ⚠️ O `<dialog>` precisa de `margin: auto`: o reset do Tailwind zera a margem e ele
  ia para o canto.
- **Destaques** (`oferta/destaques.ts` + `destacar.ts` + `ComunidadeProsa.astro`): trechos
  LITERAIS da copy em `<strong>` (marca-texto amarelo), por id de seção do motor. O mapa ficou vazio
  em 20/10 (as entradas eram da continuidade antiga); o mecanismo segue para as seções do presente.
- **Faixa "Por dentro da Comunidade"** (`TOUR`, até 20/10/2026): dez telas com o nome da área e UMA
  linha PESSOAL de função ("Onde seu filho monta e testa os jogos"); saiu com a continuidade antiga.
  A regra da dona continua valendo para frases novas: descrever o filho fazendo algo ali, nunca a
  ferramenta.
- **Capturas** (`scripts/captura-telas-kids.ts`, reescrito em roteiros): cada roteiro leva a
  plataforma a um estado e tira 1x e @2x, inteira ou recortada. `KIDS_SO` aceita nome de foto ou
  de roteiro; `KIDS_CDP_PORT` anexa a um Chrome já logado. ⚠️⚠️ **O token de sessão do kids GIRA**:
  usar os cookies do arquivo depois que outra sessão já os renovou derruba as DUAS (foi o que
  aconteceu em 01/10: a 2ª execução com o arquivo invalidou a sessão viva). Um arquivo de cookies
  serve para UMA execução. ⚠️ A Área dos pais pede a senha e vale 15 min: cookies exportados logo
  depois de entrar nela + `KIDS_SO=pais`. ⚠️ O cartão do jogo sai CORTADO no meio do QR (inteiro,
  a câmera o leria e levaria o visitante ao staging). O conteúdo fotografado (plano `ParOuImpar`,
  a dúvida nos Recados, o cavaleiro `base-3-2` em Materiais do jogo) está no perfil de teste Lipe;
  os roteiros só leem.
- **Recaptura de 07/10/2026 (vocabulário da aventura):** 19 telas refeitas no perfil Lipe com
  `KIDS_CDP_PORT` (Explorar, Recados da equipe, fase/parte, Voltar à fase, Enviar meu projeto). O
  `tela-certificado` saiu da conta Leninha (`KIDS_CURSO_CONCLUIDO=cade-todo-mundo`), a única com o
  certificado do Cadê já como "Certificado de Criador": o do Lipe é da Nave, ainda não reimportada,
  com "Certificado de Conclusão". O jogo pronto clica nos esconderijos pela posição DO JOGO (o layout
  mudou e o clique em pixel caía fora) e o certificado mira o botão Baixar certificado. Ficaram as
  de antes `tela-estudio-lista`, `tela-pinta` e `tela-animacao` (não tinham rótulo velho, e as novas
  saíram com "Buscando…" da nuvem e cartões sem capa). Os vídeos fictícios das fases ainda mostram
  "AULA 1 DE 3": somem com os vídeos novos.
  ⚠️ Essas telas são de antes da unificação de 21/10/2026: o menu agora diz **Cursos** (não
  Explorar), a aula é **aula** (não fase), a ampliação volta por **Voltar à aula**, e o grupo de
  aulas passa a se chamar **módulo** (decisão de 23/10/2026; a trilha e o baú do Kids já dizem
  "Módulo N", então telas com "Mundo N" são antigas). Nenhuma recaptura depois de 21/10 está registrada aqui:
  antes de usar uma dessas telas numa oferta, confira os rótulos nas Diretrizes Pedagógicas, seção 6.
- **Recaptura de 01/10/2026 à tarde (pedidos da dona):** (1) **os desenhos BONITOS**: o boneco
  `heroi` foi apagado por ela ("muito simples"); o Pinta mostra o cavaleiro `base-3-2`, o animado
  `dumb-animation` e o cenário `dumb-scene-2`, e a galeria entra com a busca `base`; o Molda
  mostra o `player-2` (bonequinho de blocos) e não o carrinho. (2) **Blocos organizados**: antes
  de fotografar o Estúdio, botão direito numa área vazia › "Organizar blocos", zoom por Ctrl+roda
  e arrastar o ESPAÇO até o programa ficar no alto (`organizarBlocos`/`zoomDosBlocos`/
  `enquadrarBlocos`). ⚠️ Arrastar pegando em cima de um bloco DESMONTA o programa (aconteceu; o
  Ctrl+Z desfez): o ponto de pega é sempre fundo (`vazio()`, pelo elemento sob o ponto, não pela
  caixa da pilha). (3) **Área dos pais**: `KIDS_PAIS_SENHA_FILE` (arquivo fora do repositório,
  senha na 1ª linha, nunca impressa) + `KIDS_SO=pais`; saíram `responsavel` (painel cortado ANTES
  da lista de ferramentas, que na conta de teste diz "Não incluído na conta", + "Para conversar
  sobre uma criação"), `privacidade`, `conta` e `indicacao`. Em 02/10/2026 entraram `creditos`,
  `compras` e `perfis` a partir de capturas da PRÓPRIA dona na conta dela (produção, escala 1):
  recortadas por um script do scratchpad, com o sobrenome da criança e os dígitos do cartão
  EMBAÇADOS antes do recorte e o @2x ampliado (não há captura em escala 2). Segue pendente só
  `conexao`. ⚠️ Numa tira (`bloco--largo`/`visual--tira`) a moldura é 16:10 com `object-fit:
  cover`: tela com proporção entre 1,4 e 1,8 NÃO ganha o `quadro-recorte` e perde o pé (o
  `pais-perfis` nasceu 640×454 e cortava o botão; foi recortado em 640×400). (4) **Certificado**: a aula final de um curso CONCLUÍDO (`KIDS_CURSO_CONCLUIDO`), com
  o número do certificado escondido, e o documento (`tela-certificado-modelo` = o
  `entrega-certificado.webp` da página do Desafio, 760 px, sem @2x de verdade). Os roteiros
  `aula-estudio`, `pinta`, `estudio`, `molda` e `pais` foram rodados de ponta a ponta com
  `KIDS_CDP_PORT`; pedir um roteiro pelo nome em `KIDS_SO` tira todas as fotos dele.

**Admin por funil (`/admin`):** seletor de funil no topo filtra as 3 abas. `adminLeads/adminFunnel/
adminPerfis` aceitam `?funnel=` (repo filtra por `leads.funnel`; `eventCounts` junta ao lead).
A página passa `adminFunnelList()` (rótulos do dropdown + rótulos de respostas/perfis por funil) ao
`AdminDashboard`. `RespostasTable` mostra as respostas do `quiz_answers` rotuladas pelas perguntas do
funil + coluna Funil; Perfis/Performance rotulam por funil (perguntas viram "Pergunta N").

**Landings de indicação (`/bolsa/[codigo]` e `/embaixador/[token]`, 08/2026 — Fase 1 do sistema
de indicações):** páginas FLAT fora do registry (molde `/renovar` — registrar um funil exigiria
`FUNNEL_OFFER_<KEY>` no Railway), tema kids, `no-store` + `noindex` (a do embaixador é
capability-URL: o token de 32 bytes É a chave de acesso, sem conta/senha; desde 20/10/2026 há um
tema por público, ver "Presente por convite e campanha"). O funil é só a BORDA:
o estado (códigos, embaixadores, resgates, convites) vive no **@sistemazero/referrals**, alcançado
via gateway com o HMAC de borda de sempre (`gateway-client.ts`: `resolveReferralCode`,
`getAmbassadorByToken`, `createAmbassadorInvite`, `redeemScholarship`). SSR resolve o código/token
(404 amigável UNIFORME p/ inexistente/desativado; gateway fora → tela "recarregue", NUNCA afirmar
que o código não existe). Em `/bolsa`, `resolveReferralGiftPage` exige `giftAvailable:boolean`
na resposta do referrals: `false` mantém o link, mas mostra "ainda não abriu" sem formulário;
resposta incompleta/erro do gateway falha fechada. A página apresenta somente o curso
**Cadê Todo Mundo** (Kids 9 a 17 anos ou a versão adulta), não o Desafio ou a assinatura. Quando disponível, passa
os dados por prop às ilhas `BolsaResgate` (form do RESPONSÁVEL —
mesmo aviso kids do pré-checkout; telefone OPCIONAL, não reusar `ContactSchema`; estados
completed/processing/409s por `ApiError.code`; o resgate é RETOMÁVEL no servidor — re-enviar após
falha continua de onde parou) e `EmbaixadorPainel` (copiar link/mensagem pronta pro WhatsApp DELE
— a plataforma NUNCA dispara WhatsApp; convite por e-mail único). Handlers puros em
`server/referrals.ts` (`postRedeemScholarship`/`postAmbassadorInvite` — repassam envelopes
conhecidos [404/409/429 e 503 `GIFT_UNAVAILABLE` no resgate], demais 5xx/timeout viram 502 `GATEWAY_ERROR`), rotas finas
`/api/bolsa/resgatar` e `/api/embaixador/convites`. ⚠️ Rate limit: as escritas entraram no
`RATE_LIMITED_WRITE` da middleware e os GETs SSR no `rate-limit-paths.ts` (cada hit = 1 chamada
assinada ao gateway) — landing nova DEVE entrar nos dois regex. Testes:
`tests/unit/referrals-handlers.test.ts` (+ fake-gateway com os 4 métodos).
**Bônus na página do embaixador (extensão 09/2026):** o `GET by-token` passou a trazer `bonus:
{pixKey, items}` e o `EmbaixadorPainel` ganhou o card **"Seus bônus"** — SÓ aparece com ≥1
conversão (quem só presenteia não vê nada de dinheiro): lista cada bônus (valor via
`formatBRLFromCents2` do `lib/money.ts` — invariante 3, nada de formatador local; estado: na
garantia/liberado/pago — ⚠️ **"liberado, pagamento a caminho" SÓ com chave cadastrada**, senão diz
"falta a sua chave Pix": sem ela o Pix fica parado e prometer o contrário faz a pessoa fechar a
página sem resolver), campo de **chave Pix** (salvar → POST `/api/embaixador/pix` →
`postAmbassadorPix` → PATCH by-token no referrals, envelope [200/404/429]; ⚠️ o catch distingue
4xx — chave inválida é DETERMINÍSTICO, a copy não pode dizer "tente em instantes"; a mensagem é
`role="alert"` + `aria-describedby` no input, e EDITAR o campo limpa o "Chave Pix salva.", senão
quem corrige a chave sai achando que salvou) e o texto dos
termos (agradecimento único por Pix, sem vínculo; a usuária valida o texto com o contador ANTES
de divulgar). Client `updateAmbassadorPix` no `gateway-client.ts`; `TOKEN_RE` único no
`server/referrals.ts` (invite + pix); o `[token].astro` tipa o bônus por
`EmbaixadorBonusProps['bonus']` (shape da ilha `EmbaixadorBonus`, sem cópia; até 20/10/2026 o bônus morava no `EmbaixadorPainel`); a rota de escrita já caía no regex
`/embaixador/` do `RATE_LIMITED_WRITE`.

**Pendência (decidida):**
- **Upsell/downsell:** rotas + flags + cadeia de `successPath` prontas (scaffolding; **404 até** um
  funil definir `upsell`/`downsell` no `FunnelDef`). A 2ª cobrança de um lead JÁ PAGO (guard
  `409 ALREADY_PAID` no checkout) será finalizada quando existir uma oferta de upsell real.

## Copy do funil kids (guarda de vocabulário — decisão 14/08/2026)

O filtro de público fala de COMPORTAMENTO observável (vive em jogo, computador e tecnologia; já
cria no computador). **"hiperfoco"/"foco intenso"/"interesse intenso"/"concentração fora do comum"
só podem existir na HISTÓRIA DO ANDRÉ**, delimitada por `<!-- historia-andre:inicio -->`/
`<!-- historia-andre:fim -->` quando essa história for utilizada. As novas ofertas da Comunidade
e do Farol não precisam incluí-la e não usam esses termos clínicos. O teste
`tests/unit/copy-vocabulario.test.ts` varre `src/**` inteiro e reprova termo fora dos marcadores
(regex tolerante a markup/plural/palavra no meio); todo bloco marcado precisa conter o André + o
hiperfoco e ter <2k chars (marcador não é isenção genérica). Ao editar a história, mantenha os
marcadores abraçando SÓ ela; um novo body que conte a história = marcar igual (a descoberta é
automática). Os marcadores são comentários HTML e SAEM no HTML servido (inofensivo, consciente).
Títulos de página usam **`Página | Sistema Zero`** (barra vertical; nada de travessão nem `·` em
`<title>`/`seoTitle` — o byline visual "Helena e Júlio · Sistema Zero" mantém o `·`).

### "Jornada" é NOME PRÓPRIO (22/09/2026)

A **Carreira do Criador** virou **Jornada do Criador** (a dona achou "carreira" pesado demais para
criança; e o app kids já dizia "jornada" em oito lugares). A regra da copy: **"jornada" pertence ao
conceito**. Onde a frase precisar da palavra comum, use outra — *caminho*, *percurso*, *escada*.
Sem isso o nome se dissolve e o texto produz coisas como "uma jornada: a Jornada do Criador" ou
"a Jornada organiza a jornada", que foi exatamente o que a troca mecânica gerou aqui.
⚠️ **Exceção deliberada:** `src/content/legal-kids.ts` mantém "não promete renda, emprego ou
**carreira**" — ali a palavra está no sentido adulto/profissional, que é justamente o que a
cláusula nega. O nome do produto não pode entrar naquela frase.

## Arquitetura (o padrão central — preserve-o)

Lógica fica em **handlers puros** `(@/server/*.ts)` com a forma `(request: Request, deps) => Response`
(ou `Promise<Response>`). As rotas `(@/pages/api/*)` são **finas**: só montam `deps` via `getDeps()`
e chamam o handler. Isso mantém tudo testável com fakes, sem subir Astro/Postgres.

```
src/
  pages/api/**      Rotas finas (APIRoute). prerender=false. Sem lógica de negócio.
  server/*.ts       Handlers puros + deps interfaces (checkout, leads, webhook, admin,
                    catalog [preço/cupom via gateway], members-grant [matrícula], fulfillment [registro do comprador]).
  server/deps.ts    getDeps(): singleton {repo, env, gateway} (reusa o pool do Postgres).
  db/
    schema.ts       pgSchema('funil'): leads, funnel_events, processed_webhooks.
    repo.ts         Porta FunnelRepo (interface) + impl Drizzle. Endpoints dependem da interface.
    client.ts       postgres.js + Drizzle (singleton lazy, casing snake_case).
  lib/              Utilitários client-safe e server-only (ver regra de import abaixo).
  islands/          Ilhas React (só onde há interação). Falam com /api/* via lib/api-fetch.
  content/          Copy/config tipados (quiz-config, copy, sales-sections, result-messages).
  middleware.ts     Security headers + rate-limit best-effort (SSR only).
tests/
  fakes/            fake-db (FunnelRepo em memória), fake-gateway.
  unit/ integration/  Testam handlers/libs direto com fakes.
```

Ao adicionar um endpoint: escreva o handler em `server/`, exporte uma rota fina em `pages/api/`,
adicione o método ao `FunnelRepo` (interface + Drizzle + **fake**) se precisar de persistência, e
cubra com teste usando os fakes.

## Invariantes (NÃO quebrar)

1. **O funil nunca chama o `payments` direto.** Todo pagamento passa pelo **api-gateway (BFF)** via
   `lib/gateway-client.ts`. Ver `packages/api-gateway` e `packages/payments`.
2. **Nunca importar `lib/env.ts`, `server/*`, `db/*` ou qualquer segredo de uma ilha React** — vaza
   para o browser. Ilhas só falam com `/api/*` (mesma origem) via `lib/api-fetch.ts`.
3. **Dinheiro sempre em centavos** (inteiro). Formatação só na borda (`lib/money.ts`).
   `custo_mensal = horas × valor_hora(centavos) × 4`, **recalculado no servidor** (não confie no client).
4. **Toda operação de lead deriva do cookie `funil_lead`** (HttpOnly) — nunca id na URL (ilhas não
   leem HttpOnly). Ver `lib/lead-session.ts`.
5. **Sempre `content-type: application/json`** nas chamadas `/api/*` (o `apiPost`/`apiPatch` já fazem).
   Astro 6 `checkOrigin` (CSRF) só barra content-types de form; o JSON + cookie `SameSite=Lax` é a
   defesa CSRF efetiva.
6. **Valide a entrada do usuário no servidor.** Em `server/leads.ts`, `VALUE_SCHEMA` valida o `value`
   por chave do quiz (escolhas = enums A-D/sim-nao; numéricos com teto que cabe em `integer`/int4).
7. **Mantenha os handlers puros** — sem `process.env`/`Date`/IO escondidos; receba tudo por `deps`.

## Pagamentos (gateway = BFF)

Browser → funil `/api/checkout/*` (mesma origem) → `gateway-client` assina **edge-HMAC** (consumer
`funnel`, `FUNNEL_HMAC_SECRET`) → gateway `POST /payments` (re-assina como consumer `gateway`).

**Canônicos HMAC** — `core.signHmac(secret, msg, ts)` assina `"<ts>.<msg>"` com
`msg = canonicalHmacMessage({method, path, idempotencyKey?, body})` (06/2026: método+path
amarrados → sem replay cross-endpoint); header `x-signature: t=<ts>,v1=<hex>`:
- POST com Idempotency-Key: `msg = "POST.<path>.<idempotencyKey>.<rawBody>"`.
- GET (corpo vazio): `msg = "GET.<path>."`.
- O `path` assinado = pathname SEM query, o MESMO usado na URL (o gateway verifica
  com o pathname que recebe — construa o path uma vez e use nos dois lugares).
- Idempotency-Key do Pix: **`funil-<leadId>-<fingerprint12>`** — determinística por lead+CONTEÚDO
  (`pixContentFingerprint`: valor+cupom+dados pessoais). Retry com os MESMOS dados → MESMA cobrança
  (não duplica transação); dados diferentes (cupom novo, CPF corrigido) → chave nova → cobrança
  nova, em vez de 409 IDEMPOTENCY_CONFLICT (que travava o Pix do lead p/ sempre). Boleto:
  `funil-<leadId>-boleto`; cartão: `funil-<leadId>-card-<attemptId>` (nonce por tentativa).

**Checkout (estilo Hotmart, 06/2026):** card do produto (capa + nome + autor + preço) → **"Dados
pessoais"** (e-mail + confirmação [só client] + nome + CPF, pré-populados do lead com fallback nos
**query params** `?nome&email&telefone` que o `PreCheckoutModal` anexa ao redirect — sobrevive a
refresh/cookie perdido; `checkout.astro` cria lead novo no SSR **só com contato VÁLIDO nos params**
— sem cookie e sem contato → redirect p/ `/oferta` SEM insert, senão bot/crawler em `/checkout`
inseria uma linha por hit) → formas de pagamento como **radio-cards** (Pix default + cartão; boleto fora da UI). O
corpo de `POST /api/checkout/{pix,card}` EXIGE `contact {nome,email,cpf}` (`CheckoutContactSchema`):
o handler atualiza o lead (`document` = CPF sem máscara) e monta o `customer` da cobrança — no Pix
vira o `devedor` da cob na Efí. **O Pix NÃO gera QR automático**: botão "Gerar código Pix"
desabilitado até o contato validar (motivos: enviar dados completos à Efí + não criar transação à
toa); depois do clique vale a máquina de estados de sempre (auto-retry, 409 "aguarde", polling,
expiração 15min). O cartão usa o MESMO CPF compartilhado (o form não o coleta mais).

**Timeouts do `gateway-client` (full review 06/2026):** TODA chamada ao gateway tem
`AbortSignal.timeout` — 40s na criação de pagamento (Efí fria ~15-16s + idleTimeout 45s do
gateway), 10s no resto. Timeout/rede fora **nunca lançam**: viram `GatewayResult` `504
GATEWAY_TIMEOUT` / `502 GATEWAY_UNREACHABLE` (os chamadores já tratam por status; antes um gateway
pendurado segurava o handler e o SSR do checkout p/ sempre).

**ASSINATURAS mensal/anual (07/2026 — migrations `0014`: `leads.subscription_id` +
`subscription_interval_months` + índice, `lead_payments.access_period_months`):** oferta com
`pricingMode: 'subscription'` no catálogo muda o checkout:
- **Alternador mensal↔anual** (`content.altOffer` da oferta principal): o corpo dos handlers
  aceita `offerSlug?` (a oferta ESCOLHIDA) e `resolveChosenOffer` VALIDA contra
  `{principal, altOffer}` — slug forjado → **400 `INVALID_OFFER`** (nunca cobra oferta não
  linkada). A UI (`CheckoutForm`) mostra os dois planos com preço; `?oferta=<slug da irmã>` na
  URL do checkout (vindo do `/renovar`) pré-seleciona.
- **Cartão em oferta subscription = SEMPRE recorrente**: `startCard` recusa (**409
  `USE_SUBSCRIPTION`**); o caminho é `POST /api/checkout/subscription` (`startSubscription` +
  `SubscriptionChargeSchema`: cartão tokenizado SEM parcelas + contato + **nascimento** +
  **endereço** — a Efí exige o pagador completo; tokenização com `reuse: true`). Síncrono via
  gateway `POST /subscriptions` (idempotência `funil-<leadId>-sub-<attemptId>`); a resposta traz
  `firstPayment` → `setSubscription` + `setPayment` + (ACTIVE/PAID) markPaid + `runPostPayment`.
  O grant leva `subscription {subscriptionId, intervalMonths}` (members cria/estende com validade).
- **Anual à VISTA (Pix/boleto)**: permitido SÓ com intervalo 12 (**409 `SUBSCRIPTION_CARD_ONLY`**
  no mensal); grava `accessPeriodMonths: 12` no `lead_payments` → o grant leva
  `accessPeriodMonths` (members concede 12 meses + carência, SEM assinatura; renovar = nova compra).
- **Cupom NÃO se aplica a assinatura** (**422 `COUPON_NOT_ALLOWED`** — o valor cotado viraria o
  plano de TODOS os ciclos); a UI nem exibe o campo.
- **Webhook — ramo de RENOVAÇÃO**: `payment.paid` com `subscriptionId` de cobrança DESCONHECIDA →
  resolve o lead por `findLeadBySubscription` + `linkCyclePayment` (histórico, SEM mover o
  ponteiro); lead JÁ pago e cobrança ≠ da 1ª → SÓ `extendMembersForCycle` (grant com o `paidAt`
  DO CICLO — o do lead é a compra original e não moveria a validade; SEM
  markPaid/fulfill/welcome/cupom; falha → 502 GRANT_RETRY, re-entrega). Lead ainda NÃO pago
  (resposta da criação perdida) → recovery: repoint + fluxo normal de 1ª compra. Reentrega da 1ª
  cobrança segue o fluxo normal (backstop dos one-shots).
- **Regularização de assinaturas**: Payments coordena os casos, avisos e prazo.
  O Funil reconhece `payment.failed` com `subscriptionId`, deduplica a entrega e
  não envia outro aviso nem altera acesso. O remetente antigo foi removido.
- **`/renovar?oferta=<slug>`** (destino do lembrete de renovação do members): resolve o funil
  pela oferta (principal por env; irmã via altOffer no catálogo) → 302 p/ o checkout dele
  (com `?oferta=` quando é a irmã). Slug desconhecido → `/`.
- ⚠️ `getActiveOffer` agora é OBRIGATÓRIO nos handlers (modo de cobrança, intervalo e política de
  acesso): catálogo indisponível → **502 `CATALOG_ERROR`** (sem view não dá p/ saber o modo — cobrar
  anual como vitalícia seria bug de dinheiro). Preço e política são renovados juntos no cache. Uma
  resposta 200 indisponível/incoerente apaga a cópia antiga; só falha transitória não-200 pode usar
  stale. `clearOfferCache()` é hook de TESTE (cache por slug em módulo).
- A cotação autoritativa devolve preço, modo de cobrança, intervalo, garantia e política de acesso
  no MESMO contrato. Antes de chamar o provedor, o funil grava a versão validada em
  `lead_payments.offer_snapshot` (migration `0015`): boleto/Pix antigos preservam exatamente os
  termos aceitos mesmo que a oferta mude depois. Snapshot presente e malformado falha fechado com
  `502 SNAPSHOT_RETRY`; cobrança legada sem snapshot continua pelo caminho compatível. O anual pago
  à vista é congelado como compra única com 12 meses fixos. A modalidade `lifetime` segue válida.

**Confirmação de pagamento (duas vias):**
- **Polling** (`PixCheckout` → `GET /api/checkout/:id` via gateway) — UX/fallback.
- **Webhook** (`payment.paid`: payments → gateway → funil `/api/webhooks/payments`). O gateway valida
  a assinatura do payments e injeta `x-internal-token` (= `FUNNEL_INTERNAL_TOKEN`); o funil confere o
  token (`safeEqual`), deduplica por `x-delivery-id` e marca pago.

`markPaid` é um `UPDATE … WHERE paid_at IS NULL … RETURNING` → **idempotente**: o evento
`pagamento_confirmado` dispara uma única vez, mesmo com polling + múltiplas entregas de webhook.
O webhook **processa antes** de registrar o `delivery_id`, para que uma falha transitória não faça o
retry do gateway ser descartado.

**Histórico de cobranças (`funil.lead_payments`, full review 06/2026):** `leads.payment_id` guarda
só a cobrança MAIS RECENTE (sobrescrita a cada checkout). O `setPayment` também grava o par
`payment_id → lead_id` no histórico, e o `findLeadByPayment` cai nele como fallback — sem isso, o
webhook de uma cobrança antiga ainda pagável (**boleto vale 3 dias**; Pix re-gerado após corrigir
dados) não encontrava o lead e a compra se perdia EM SILÊNCIO (entrega marcada como processada).
Quando a cobrança paga não é a apontada, o webhook **re-aponta** `leads.payment_id` p/ ela antes do
`markPaid` (o grant referencia a cobrança certa). **Lead já pago não inicia nova cobrança**: os 3
handlers devolvem `409 ALREADY_PAID` (guard ANTES da validação do corpo); recompra = lead novo
(a página de checkout já faz isso).

**Concessão na área de membros (`grantMembers`):** roda DEPOIS do registro do comprador, em
**três caminhos** (espelhando o `fulfill`): webhook (`payment.paid` → 502 `GRANT_RETRY` se falhar →
gateway re-entrega) e **best-effort** no polling do Pix (`pixStatus`) e no cartão síncrono PAID
(`startCard`) — via `server/members-grant.ts` (`makeGrantMembers`). Idempotente do lado do members
(chave da matrícula), então reentregar/retentar é seguro; o webhook é o backstop durável.
**ONE-SHOT (`leads.members_granted_at`, 2º full review 06/2026):** concessão concluída marca a
coluna e não re-chama o members — antes, CADA poll pós-pago disparava um S2S real. Falha NÃO
marca (retry segue); corrida webhook×polling pode chamar 2× (inócuo — members deduplica).

**Notificação pós-compra (`sendWelcome`) — e-mail + WhatsApp, RAMIFICADA por tipo de comprador:**
roda no webhook E nos caminhos síncronos (`runPostPayment`: cartão PAID/polling — simetria com o
grant; se a entrega do webhook quebrar de vez, o comprador não fica sem o aviso) DEPOIS de
fulfill+grant, decidindo pelo `buyerIsNew` (do `created` do `ensure-buyer`):
- **NOVO** (`buyerIsNew===true`): template `welcome` + link de DEFINIR senha (1º acesso),
  `…/redefinir-senha?token=` (token single-use do auth).
- **RECORRENTE** (`buyerIsNew===false`): já tem credenciais → template **`new-access`** (aviso de
  "novo curso liberado"), link `…/cursos`, **SEM token** (mandar criar senha de novo seria confuso).
  Antes o recorrente não recebia NADA.
`buyerIsNew` nulo (não registrado) → não envia. O nome `makeSendWelcome`/coluna `welcome_sent_at`
seguem (compat do wiring), mas cobrem os dois casos; chaves de idempotência por tipo+canal
(`welcome-`/`new-access-` + `-wa-`). No caso NOVO,
via `server/welcome-email.ts` (`makeSendWelcome`): pede o token de definição de senha ao auth
(`POST /auth/internal/password-tokens`, HMAC via gateway), monta o link
`${COMMUNITY_URL}/redefinir-senha?token=...` e enfileira o template `welcome` no messaging
(`POST /messaging/send`) pelos **DOIS canais** — o template existe em e-mail E whatsapp no seed do
messaging, com o MESMO link/token (single-use: o 1º clique vale, tanto faz o canal). Cada canal é
**independente e best-effort** (a falha de um não impede o outro) com `Idempotency-Key` **POR
CANAL** (`welcome-<leadId>` / `welcome-wa-<leadId>` — o messaging deduplica por consumer+chave;
chave única deduplicaria o 2º canal contra o 1º). O WhatsApp só sai se o telefone do lead virar
formato internacional (`toWhatsAppPhone`: BR 10–11 dígitos → prefixa DDI `55`; já com 55 → mantém;
outro formato → pula — e-mail é o canal primário). **BEST-EFFORT deliberado:** falha só loga e
NUNCA muda o status do webhook (fallback do aluno = "esqueci minha senha"). Env: `COMMUNITY_URL`
(+ **`KIDS_COMMUNITY_URL`**: lead de funil `kids/*` recebe o link no app KIDS — `makeSendWelcome`
resolve o base pela audiência do `lead.funnel`; ausente cai no COMMUNITY_URL).
- ⚠️ **ONE-SHOT ATÔMICO obrigatório (`claimWelcome` → `leads.welcome_sent_at`, 2º full review
  06/2026):** o auth CONSOME os tokens pendentes ao emitir um novo (1 vivo/usuário) e o messaging
  deduplica o reenvio — sem o claim, a 2ª execução (webhook×polling, em TODA compra Pix/cartão)
  emitia token novo invalidando o do e-mail JÁ entregue: o comprador clicava num **link morto**.
  Só quem vence o claim (`UPDATE … WHERE welcome_sent_at IS NULL RETURNING`) emite/envia; o claim
  só é liberado (`releaseWelcome`) se a EMISSÃO do token falhou (nada saiu — retry futuro pode);
  depois de emitido, NUNCA libere (re-emitir mata o link entregue). NÃO remova esse claim.

**Cupom por COBRANÇA (`lead_payments.coupon_code`, 2º full review 06/2026):** o redeem da
confirmação (webhook e polling) lê o cupom da **cobrança paga** (`couponForPayment(paymentId)`),
não do lead — `leads.coupon_code` é só o contexto do ÚLTIMO checkout (sobrescrito SEMPRE, null
limpa) e ficava obsoleto: re-cotação sem cupom redimia cupom não aplicado; boleto antigo com cupom
pago depois não redimia o certo. `setPayment(id, paymentId, couponCode)` grava o cupom no
histórico (conflito preserva o original — re-aponte do webhook passa sem cupom).

## Renderização (tudo SSR desde o 2º full review 06/2026)

- **NÃO há mais páginas pré-renderizadas.** `quiz`, `privacidade`, `termos` e
  `[audience]/[produto]/termos` são SSR (`prerender = false`) DE PROPÓSITO: página pré-renderizada é servida estática pelo
  adapter **sem passar pela middleware** → ficava SEM security headers (CSP/HSTS/XFO) em produção,
  onde NÃO há CDN/proxy p/ repô-los. O custo de render é trivial e elas levam `cache-control:
  public` curto (`max-age=60` no quiz, `max-age=300` nas legais). ⚠️ Se uma página voltar ao
  prerender, lembre: middleware não roda nela em runtime (headers somem) e o branch de rate limit
  da middleware não pode executar no prerender do build (sem env/clientAddress).
- **SSR:** `index` (redirect 302 → `/quiz`), `oferta` (nome/preço vêm do
  catálogo em runtime; sem dado por-usuário → `cache-control: public, max-age=60,
  stale-while-revalidate=300`), `resultado`, `checkout`, `obrigado`, `admin`, `admin/login`,
  **todas** `/api/*`, `health`. Páginas com dados do lead setam `cache-control: no-store` e
  redirecionam se faltar cookie/contato.
  - ⚠️ **`obrigado` lê o lead e o snapshot da cobrança:** só afirma aprovação se `paid_at` existe e,
    em prazo fixo, calcula a data final a partir desse instante com o mesmo algoritmo do members.
    Pagamento pendente nunca inicia a contagem. O cookie é mantido para que a confirmação sobreviva
    a um reload; uma nova jornada continua segura porque `POST /api/leads` e `checkout.astro` nunca
    reaproveitam lead pago. O **CPF NUNCA é pré-preenchido** (`initialContact.cpf = ''`).

## Segurança

- **`src/middleware.ts`** seta security headers (CSP, `X-Frame-Options: DENY`, `nosniff`,
  `Referrer-Policy`, `Permissions-Policy`, HSTS em prod), um **rate-limit best-effort** em memória
  (`lib/rate-limit.ts`, 240/min/IP nos POST/PATCH de `/api/{leads,events,contact,checkout}` +
  bucket PRÓPRIO de **10/min/IP no `POST /api/admin/login`** — anti brute-force + bucket de **GET
  360/min/IP**, ver abaixo), captura exceção de rota p/ o Sentry (rethrow — o Astro renderiza o
  500) e o default `cache-control: no-store` em `/api/*` (quando o handler não seta o próprio).
  - Como TODAS as páginas são SSR (ver "Renderização"), a middleware cobre o site inteiro.
  - **Rate limit de GET (2º full review 06/2026 — antes NENHUM GET tinha teto):** bucket
    `funnel-get` 360/min/IP em `/checkout` e `/resultado` (SSR que ESCREVE no banco — lead com
    contato válido na URL / evento), `/api/checkout/:id` (cada hit = 1 chamada assinada ao
    gateway; o teto de 3000/min lá é AGREGADO do consumer `funnel` — sem teto por IP, um cliente
    esgotava o polling de todos), `/api/leads` e `/admin*` + `/api/admin/*` (cookie lixo dispara 2
    S2S por request). 360 = folga p/ CGNAT (polling ≈ 17/min/comprador).
  - ⚠️ O rate-limit é **por instância** (não compartilhado, não persiste). A defesa de borda real é
    do gateway/CDN. Mantenha o limite generoso (o quiz faz ~12 PATCH por sessão). O Map tem **teto
    duro de 50k buckets** (cheio = fail-open p/ chaves novas; sweep no máx. a cada 30s) — botnet
    com IPs distintos não cresce a memória sem limite.
  - ⚠️ **IP do cliente atrás de proxy = `TRUST_PROXY=true`** (`lib/client-ip.ts`): o Astro IGNORA o
    `x-forwarded-for` sem `security.allowedDomains` (verificado no fonte — `core/app/node.js`), então
    `clientAddress` em Railway seria o IP do PROXY → bucket único p/ TODOS os visitantes (self-DoS
    com ~20 usuários simultâneos no quiz). Com `TRUST_PROXY=true`, usamos o **ÚLTIMO** hop do XFF
    (anexado pela borda confiável; o primeiro é forjável pelo cliente). OBRIGATÓRIO explicitar
    true|false em produção (fail-fast no env). `getEnv()`/`clientAddress` são lidos SÓ dentro do
    branch de escrita — a middleware também roda no prerender do build, onde não existem.
  - **Corpo de request**: `node({ bodySizeLimit: 64 * 1024 })` no `astro.config.mjs` — o default do
    adapter é 1GB(!); 64KB cobre com folga o maior corpo legítimo (cartão ≈ 2KB). Excedente quebra
    o parse → 400.
  - A CSP usa `'unsafe-inline'` em script/style — necessário p/ hidratação do Astro, JSON-LD inline
    (`ProductJsonLd`) e o `onerror` do `ImageSlot`. Ao adicionar inline scripts, lembre disso.
  - A CSP também libera as origens do **checkout de cartão** (`payment-token-efi`): API de cobranças
    da Efí (`cobrancas[-h].api.efipay.com.br` em `connect-src`), tokenizer (`tokenizer.sejaefi.com.br`
    em `connect-src`) e fingerprint antifraude da ClearSale (`device.clearsale.com.br` em
    `script-src`/`connect-src`/`img-src`; `web.fpcs-monitor.com.br` em `connect-src`/`img-src`).
    Sem isso a tokenização falha e o `isScriptBlocked()` acusa "adblock" à toa. Se a Efí mudar de
    endpoints numa atualização da lib, re-extraia as URLs do bundle
    (`rg -o 'https://[a-z0-9.-]+' node_modules/payment-token-efi/dist/payment-token-efi-esm.min.js`).
  - **Extras DEV-only na CSP** (`import.meta.env.DEV`; NUNCA em prod): `worker-src 'self' blob:` +
    `'unsafe-eval'` no script-src. O cliente HMR do Vite cria um **SharedWorker via `blob:`** para
    detectar o restart do dev server — sem `worker-src` o fallback é o script-src e a CSP o
    bloqueava ("Creating a worker from 'blob:...' ... has been blocked" no console + auto-reload
    quebrado após restart; o `[vite] Error: send was called before connect` é ruído da mesma
    reconexão). Em prod não existe `/@vite/client` e nada cria worker (verificado no bundle da Efí
    e em runtime) — a CSP segue estrita.
- **Admin** (`/admin`, `/api/admin/*`): login com **usuário REAL do auth (IdP)** via gateway
  (`lib/admin-auth.ts`). `POST /api/admin/login` (ilha `AdminLogin`, e-mail+senha validados com Zod)
  chama o gateway `POST /auth/login`; só `role ∈ {admin, superadmin}` + `status: active` entra (senão
  403). Os tokens (access+refresh) viram cookies **HttpOnly** `admin_access`/`admin_refresh`
  (`SameSite=Lax`, `Secure` em prod). Cada request valida via gateway `GET /auth/me` (`resolveAdmin`); se
  o access expira, troca o refresh por um par novo (rotação no auth) e reseta os cookies. `/admin` sem
  sessão → redireciona p/ `/admin/login`; `/api/admin/*` sem sessão → 401. Logout: `POST /api/admin/logout`
  revoga o refresh no auth e limpa os cookies. **O funil não guarda credencial/segredo de admin** — crie
  o admin no auth (`bun run --filter @sistemazero/auth db:seed --email <e> --password <p> --role admin`).
  Só seguro sob HTTPS.
  - ⚠️ **Sem SSO com o painel `admin` (3005):** são apps separados — cookies de nomes diferentes
    (`admin_*` aqui vs. `sz_admin_*` lá) e, em prod, domínios diferentes. Logar num NÃO loga no outro;
    cada um faz o próprio login contra o mesmo IdP.
- **UI do painel (06/2026):** o `/admin` (login + dashboard) usa o **`@sistemazero/ui`**
  (Button/Card/Table/Badge/Dialog/Input/PasswordInput/Field) + o tema sistema-zero + o **logo**
  (`public/logo_dark.svg`/`logo_white.svg`), espelhando o pacote `admin`. **Dark-only**: `BaseLayout`
  tem prop `htmlClass` e só as páginas `/admin*` passam `htmlClass="dark"`. O tema no `global.css` é
  **ADITIVO** — mantém os `@theme { --color-* }` de marca do funil e **OMITE de propósito**
  `--color-card`/`--color-muted` (já significam card escuro e o cinza de TEXTO `text-muted` das
  públicas; remapear regrediria-as). **REGRA: nessa camada só ADICIONE token novo.** As deps do ui
  (`lucide-react`/`class-variance-authority`/`clsx`/`tailwind-merge`) viraram deps DIRETAS do funil +
  entraram no `optimizeDeps.include` (senão o Vite não as resolve da raiz). Abas: **Respostas** (tabela
  enxuta → `Dialog` c/ os 16 campos; cards no mobile) + **Performance** (KPIs/barras, intacta).
- **`GET /api/admin/leads` pagina no SERVIDOR**: `?limit` (1..100, default 25) `&offset&q&sort`
  (asc|desc) → `{ leads, total, limit, offset }`. Busca (ILIKE nome/e-mail) e ordenação valem sobre
  TODOS os leads (repo `listLeads(limit, offset, {q,sort})` + `countLeads(q)`, mesmo WHERE no count);
  a UI usa o `Pagination` do ui c/ busca debounced (reseta p/ página 1). Antes capava em 1000 sem
  paginação. **Status por lead** (coluna na tabela + badge no detalhe + seção "Compra"): derivado
  dos dados reais — `paidAt`→**Comprou**, senão `paymentId`→**Checkout**, senão `email`→**Pré-checkout**,
  senão **Quiz**. ⚠️ Usar esses campos, NÃO `last_step` (que fica na última pergunta do quiz — não
  avança p/ checkout/pagamento; era por isso que comprador aparecia "na pergunta 10").
- **Não importar `middleware.ts` em testes** (`bun test` não resolve o módulo virtual
  `astro:middleware`). Teste a lógica isolada (ex.: `lib/rate-limit.ts`).

## Convenções de status HTTP (`lib/http.ts` → `json`/`jsonError`)

| Situação | Status | code |
|---|---|---|
| Sem cookie de lead (ops autenticadas) | 401 | `NO_LEAD` |
| Cookie presente mas lead inexistente | 404 | `NOT_FOUND` |
| Payload/valor inválido | 400 | `BAD_REQUEST` |
| Checkout sem e-mail (sem contato p/ entregar) | 409 | `NO_CONTACT` |
| Lead já pago tentando nova cobrança (recompra = lead novo) | 409 | `ALREADY_PAID` |
| Cobrança ainda em criação (retry durante a reserva de idempotência do payments) | 409 | `PAYMENT_IN_PROGRESS` |
| Oferta escolhida não é `{principal, altOffer}` do funil (slug forjado no alternador) | 400 | `INVALID_OFFER` |
| Cartão em oferta subscription (o caminho é `POST /api/checkout/subscription`) | 409 | `USE_SUBSCRIPTION` |
| Assinatura à vista (Pix/boleto) num intervalo mensal (só anual/12 à vista) | 409 | `SUBSCRIPTION_CARD_ONLY` |
| Cupom aplicado a oferta subscription (não permitido) | 422 | `COUPON_NOT_ALLOWED` |
| Rate limit | 429 | `RATE_LIMITED` |
| Falha no gateway | 502 | `GATEWAY_ERROR` |
| Gateway pendurado (timeout do `gateway-client`) | — interno | `GATEWAY_TIMEOUT` (504) / `GATEWAY_UNREACHABLE` (502) |
| Admin sem sessão / login inválido (`/admin/*`) | 401 | `UNAUTHORIZED` |

## Banco (schema `funil`)

**Padrão do monorepo:** 1 Postgres compartilhado (`sistemazero`) com 1 schema por
serviço (`payments`/`funil`/`auth`). Este package é dono do schema `funil`
(`pgSchema('funil')` + `schemaFilter:['funil']`). Tabelas: `leads`
(1 linha/lead, enriquecida a cada resposta; centavos em colunas `integer`; `document` = CPF sem
máscara coletado nos dados pessoais do checkout; índice em `payment_id`), `funnel_events`
(analytics; conversão por etapa usa `count(distinct lead_id)`; eventos do CLIENTE são um **enum
fechado** `CLIENT_EVENTS` em `server/leads.ts` — marcos server-side como `pagamento_confirmado`
NÃO são aceitos de ilha, senão inflariam a conversão), `processed_webhooks` (dedupe; **retenção de
30 dias** via `db/retention.ts` — ciclo de 6h com advisory lock `47713920114417`, 1 réplica por
vez; `funnel_events` NÃO é limpa de propósito: é o analytics histórico) e `lead_payments`
(histórico payment→lead, ver seção de pagamentos; além do par payment→lead + `coupon_code` +
`access_period_months`, guarda o SNAPSHOT de payment-context da migration `0013`: `offer_ref` +
`customer_name`/`customer_email`/`customer_phone`/`customer_document` — os dados da cobrança no
momento do checkout) e o contrato comercial versionado da migration `0015` em `offer_snapshot`
(preço cheio/final, cupom, garantia, versão dos termos e política de acesso).
Migrations forward-only por `drizzle-kit`, com **journal próprio por pacote**
(`migrations: { table: 'funil_migrations' }`) no schema `drizzle` — NÃO compartilhe
`__drizzle_migrations` entre pacotes (a dedupe por `created_at` pularia migrations).

**Atribuição de eventos (migration `0016`):** `leads.attribution` guarda first-touch versionado com
UTMs, `eventCode`, cupom inicial e landing path; só aceita identificadores técnicos curtos e nunca
PII. `funnel_events.event_key` é único e dá idempotência aos marcos enviados por outros serviços.
O admin filtra Respostas por `event_code` e agrega leads únicos por etapa e pagamentos pelo preço
real do snapshot. A rota interna `POST /api/internal/challenge-events` exige
`x-internal-token = FUNNEL_INTERNAL_TOKEN`, aceita no máximo 500 eventos por lote e resolve os leads
em batch. O Members envia ativação, início, Dia 1 e conclusão; a compra da Comunidade só é atribuída
quando existe uma jornada anterior do Desafio para o mesmo responsável.

**Trava copy × oferta:** `FunnelDef.offerContract` torna uma promessa rígida da página verificável
em runtime. O Desafio declara `one_time/fixed/30/days`; `/oferta`, `/checkout` e os quatro caminhos
de cobrança falham fechados com 503/`OFFER_CONTRACT_MISMATCH` se a env apontar para outra política
ou se o catálogo não puder comprová-la. A view é conferida para apresentação e a cotação
autoritativa é conferida novamente antes de criar a cobrança, fechando também a corrida de cache.
O preço permanece dinâmico no catálogo; só a política prometida pela copy é rígida.

Colunas de controle pós-pagamento no lead (2º full review 06/2026): `welcome_sent_at` (claim
atômico do welcome — ver "Boas-vindas") e `members_granted_at` (one-shot da concessão);
`lead_payments.coupon_code` (cupom POR cobrança — fonte do redeem). Índice composto
`funnel_events_name_lead_idx (event_name, lead_id)` substitui o índice só de `event_name`:
o dashboard agrega `count(distinct lead_id) group by event_name` numa tabela que nunca é podada —
com o composto é index-only scan.

> Centavos em `integer` (int4, máx ~2,1e9): os tetos do `VALUE_SCHEMA` garantem que nenhum valor —
> nem o produto `horas×valor×4` — estoure int4. Se um dia precisar de valores maiores, migre as
> colunas de centavos para `bigint` (e ajuste os tetos).

## Deploy (Railway)

`packages/funnel/Dockerfile` (contexto = raiz do monorepo; roda `astro build` DENTRO do build da
imagem) + `packages/funnel/railway.json` (preDeploy `db:migrate`, healthcheck **`/readyz`** —
readiness com ping no banco e teto de 5s; `/health` segue liveness puro). Serviço **PÚBLICO** (é o
site de vendas). **O start é o wrapper `scripts/start.mjs`** (start script, CMD do Dockerfile e
`startCommand` do railway.json — invocado DIRETO, sem `bun run` no meio, p/ o SIGTERM chegar):
desliga o autostart do adapter (`ASTRO_NODE_AUTOSTART=disabled`), inicializa o **Sentry no boot**
(+ process handlers de unhandledRejection/uncaughtException) e faz **graceful shutdown** no
SIGTERM — o standalone NÃO trata sinais; sem o wrapper o deploy matava cobrança in-flight (Efí
fria ~15s). Drena por até 25s e então derruba o restante (retry é seguro: Idempotency-Key
determinística + auto-retry da ilha). Envs de runtime: `DATABASE_URL=${{Postgres.DATABASE_URL}}`,
`GATEWAY_URL` (**prefira o private networking**: `http://api-gateway.railway.internal:3000` — sem
egress/ida à internet; a borda pública também funciona), `FUNNEL_HMAC_SECRET`/
`FUNNEL_INTERNAL_TOKEN` (os MESMOS do gateway, ≥16 — fail-fast), `COMMUNITY_URL` (app adulto) +
**`KIDS_COMMUNITY_URL`** (app kids — destino do funil `kids/*`: botão da /obrigado E link de senha
do welcome; ausente cai no COMMUNITY_URL, então **setar em prod/staging**), (as antigas `FUNNEL_OFFER_<KEY>` saíram em 25/11/2026: a oferta é a principal do produto no
catálogo), `SENTRY_DSN`
(projeto sistema-zero-funnel; ausente = desligado), **`NODE_ENV=production`** (controla o `Secure`
dos cookies!), **`TRUST_PROXY=true`** (obrigatório explicitar em prod) e **`HOST=::`** (standalone
lê HOST/PORT do ambiente; `::` p/ dual-stack). ⚠️ **Envs de BUILD** (inlined pelo Vite no `astro
build`): `PUBLIC_EFI_ACCOUNT_IDENTIFIER`, `PUBLIC_EFI_SANDBOX=false` e `FUNNEL_PUBLIC_URL`
(site/canonical/sitemap — sem ela sai `localhost`). **O Railway SÓ passa variáveis ao build do
Dockerfile quando declaradas como `ARG`** (aprendido no 1º deploy: sem os ARG o bundle saiu com
localhost e sem o identificador da Efí) — os `ARG`/`ENV` correspondentes estão no Dockerfile antes
do `astro build`; ao criar env de build NOVA, declare-a lá também.

## Sentry (monitoramento de erros)

`@sentry/bun`, ligado por `SENTRY_DSN` (ausente = no-op). Espelha o padrão do
payments/catalog/auth, adaptado ao Astro (sem error-handler central de framework):
1. **Espelho de eventos de erro** no `deps.log` (`server/deps.ts`): todo evento cujo nome termina
   em `error`/`failed` (`checkout.*.gateway_error`, `fulfill.ensure_failed`, `grant.failed`,
   `welcome.*_failed`, `retention.error`…) vira evento Sentry (fingerprint = nome; meta = extra).
   Sucessos (`welcome.sent`, `grant.done`…) ficam só no stderr — siga a convenção de sufixo ao
   nomear evento novo.
2. **`captureError` na middleware**: exceção não tratada de rota/render → `captureException`
   (com stack) + rethrow (o Astro renderiza o 500 normalmente).
3. **Boot/process handlers no `scripts/start.mjs`** (produção): init no topo,
   unhandledRejection/uncaughtException capturados, `flush` no shutdown. Em dev o init é o
   fallback lazy do `getDeps()` (idempotente). `release` = `RAILWAY_GIT_COMMIT_SHA`,
   `sendDefaultPii: false`, `tracesSampleRate: 0` (só erros).

## Pendências conhecidas (decididas, não esquecidas)

- **`/metrics`**: sem endpoint próprio (Railway metrics + Sentry cobrem o lançamento; espelhar o
  payments quando houver scraper/dashboard).
- **Retenção LGPD de leads não-compradores**: `leads` guarda PII (nome/e-mail/telefone/CPF) por
  prazo indefinido — definir janela de anonimização (decisão de produto) e um cron como o de
  `processed_webhooks`.

## Testes

`bun:test`. Handlers/libs são testados **direto**, injetando `fake-db` (`FunnelRepo` em memória) e
`fake-gateway`. Ao mudar a interface `FunnelRepo`, atualize **os três**: interface, impl Drizzle e o
fake — senão o typecheck/teste quebra. Padronize asserts por status + efeito no fake (lead/evento).

## Gotchas de Biome / `.astro`

Biome 2.4 tem suporte parcial a `.astro`. Os overrides ficam no **`biome.json` da raiz**: funnel
`*.tsx` relaxa a11y (espelha a TUI), `*.astro` desliga `noUnused*` (falsos positivos com imports
usados no template), `*.css` desliga `noImportantStyles`; `!**/.astro` exclui os tipos gerados.
O typecheck de `.astro` é o `astro check`.

## Gotcha: ilhas React não hidratam (`jsxDEV is not a function`)

**Sintoma:** uma ilha React quebra na hidratação com `Uncaught TypeError: jsxDEV is not a function`
(ou simplesmente "as opções/o componente pararam de aparecer, antes apareciam"). Afeta **todas** as
ilhas, não só uma.

**Causa:** o pre-bundle de deps do Vite (`node_modules/.vite/deps`) ficou otimizado em **modo
production**, onde o React entrega `jsxDEV = void 0` de propósito (em prod usa-se `jsx`, não `jsxDEV`).
Mas em dev o `@vitejs/plugin-react` transforma as ilhas chamando `jsxDEV(...)`. O Vite chaveia esse
cache por hash de lockfile/config — **não** por `NODE_ENV` — então uma única otimização rodada com
`NODE_ENV=production` (um shell com a var setada, etc.) envenena o cache e ele **não** se regenera
sozinho ao voltar pro dev.

**Fix:** `bun run dev:clean` (limpa `.vite`/`.astro` e sobe o dev → Vite re-otimiza em modo dev).
E **não** rode `bun run dev` com `NODE_ENV=production` no shell. O `NODE_ENV=development` no `.env` é
legítimo (consumido por `src/lib/env.ts` p/ `secureCookie`) — não é a causa.

## Gotcha: o build quebra com `Missing field tsconfigPaths` no Tailwind

Desde 16/10/2026 o Vite da raiz do monorepo é o 8 (rolldown), e o `@tailwindcss/vite` do funil passou
a resolvê-lo como peer, enquanto o Astro 6 roda o Vite 7: o `astro build` (o mesmo do Dockerfile)
falhava em `[@tailwindcss/vite:generate:build] Missing field tsconfigPaths`. O funil fixa
`vite: 7.3.3` nas devDependencies para os plugins do Tailwind e do React ligarem o MESMO Vite do Astro.
Subiu o Astro e ele trouxe outro Vite? Ajuste o pin para a versão de `astro/vite` no `bun.lock`.

## Gotcha: ilha não hidrata com `504 (Outdated Optimize Dep)`

**Sintoma:** uma ilha **lazy** (`client:idle` ou carregada por `import()` dinâmico) não hidrata; o
console mostra `504 (Outdated Optimize Dep)` numa dep (ex.: `zod.js`) **+** `Failed to fetch
dynamically imported module: .../src/islands/<Ilha>.tsx`. Diferente do gotcha do `jsxDEV` acima,
costuma afetar **uma** ilha (a lazy) e some sozinho num restart — só pra voltar depois.

**Causa:** no cold-start o scanner do Vite só pré-bundla as deps que alcança a partir dos entry
points. Ilhas `client:idle`/`import()` são entry points carregados **tarde**; quando finalmente
hidratam e puxam uma dep que não foi pré-bundlada, o Vite a descobre na hora, **re-otimiza** e troca
o hash dos chunks — as requisições em voo do hash antigo viram **504 Outdated Optimize Dep** e o
import dinâmico da ilha falha. Deps assim no funil: `zod` (via `contact-schema`/`checkout-schema`/
`admin-schema`, usadas por `PreCheckoutModal client:idle` e abas do checkout), `motion/react` e
`payment-token-efi` (`import('payment-token-efi')` em `CardCheckout`).

**Fix:** já estão listadas em `vite.optimizeDeps.include` no `astro.config.mjs` (força o pré-bundle
no cold-start). Também ali: as deps do **`@sistemazero/ui`** (`lucide-react`/`class-variance-authority`/
`clsx`/`tailwind-merge`, consumidas pelas ilhas do `/admin`) — e, como vivem só em
`packages/ui/node_modules`, foram declaradas como deps DIRETAS do funil p/ o Vite resolvê-las da raiz
(senão dá `Failed to resolve dependency`). Ao adicionar uma **nova** dep de terceiros consumida só por
ilha lazy/import dinâmico, inclua-a ali também. Um restart simples basta (mudar `optimizeDeps` muda o
config-hash → re-otimização automática).

## Presente por convite e campanha (02/10/2026; Kids e adulto desde 20/10/2026)

**Dois públicos (Canvas "Presente Kids e adulto · proposta", aprovado em 20/10/2026; quadros
RecebimentoKids, RecebimentoAdulto, Embaixador e Estados):** o público vem do CÓDIGO.
`resolveReferralGiftPage` lê `audience` da resposta de `GET referrals/internal/codes/:code` (ausente ou
`null` = `kids`, para o referrals anterior; valor desconhecido falha fechado como `unavailable`) e devolve
`audience` no topo e no `gift` (`ResolvedGiftView`). `/bolsa/[codigo].astro` despacha:
- **Kids** → `PresenteLayout` (`theme-kids`, logo Kids, `Footer audience="kids"` com o Termo da Comunidade
  Kids) + `PresenteOferta`, na linguagem da página de 9 a 17: receitas em `kids-oferta.css`, layout em
  `comunidade-917.css` (`.c917`) e as peças do presente em `styles/presente-kids.css` (`.pk-*`). Copy em
  `PRESENTE_KIDS` (`content/presente.ts`). Quem lê é o responsável.
- **Adulto** → `PresenteAdultoLayout` (`theme-arcade`, logo e selo da oferta adulta, `Footer
  audience="pro"` com `/pro/comunidade-dos-criadores/termos`) + `PresenteAdultoOferta`, no layout
  `.cda` de `comunidade-adulto.css` com as peças de `styles/presente-adulto.css` (`.pa-*`). Copy em
  `PRESENTE_ADULTO` (`content/presente-adulto.ts`), com marca do topo, foto dos fundadores, prévia do
  Mural e links legais de `PAGINA_ADULTO` por referência. Decisões da dona: as telas do curso são as
  capturas Kids com a legenda "Tela da versão Kids do curso. Na área adulta, a aparência é outra."; o
  Mural é `/img/comunidade-adulto/previa-mural.webp` com "Prévia do Mural adulto com dados de teste."; o
  link do jogo publicado continua depois dos 7 dias, como no Kids.
- Código inexistente (404) ou referrals fora do ar (503) não revelam público: tela de status no tema
  Kids, sem os atalhos das seções (`secoes={false}`).
- Estados (os dois temas, copy em `estados` de cada módulo): `preparing` "ainda não abriu", `scheduled`
  "abre em dd/mm/aaaa", `paused`, `ended` "terminaram em dd/mm/aaaa" (sem data no convite pessoal) com a
  retomada em `<details id="retomar">` (`BolsaResgate retryOnly`). O botão do topo e a barra fixa do
  celular (`lib/barra-fixa.ts`) só aparecem com o formulário aberto; abaixo de 520px o botão do topo sai.

**`BolsaResgate` (`audience`, padrão `kids`):** copy por público em `content/presente-resgate.ts`
(`RESGATE_COPY`, client-safe; a ilha NÃO lê env, a URL do app chega por prop: `KIDS_COMMUNITY_URL` no Kids,
`COMMUNITY_URL` no adulto). Kids: aviso "Estes dados são do responsável", campos do responsável, aceite
"é o responsável pela criança" + Termo Kids, concluído "O presente está liberado para a sua família" e
"crie o perfil do seu filho". Adulto: "Seu nome", "Seu e-mail", telefone opcional, sem aviso de perfil,
aceite "tem 18 anos ou mais" + Termo adulto, concluído "Está tudo pronto para o seu primeiro jogo" com
"Entrar na Comunidade" (`/login`) e "Criar ou recuperar a senha" (`/esqueci-senha`). `SCHOLARSHIP_ALREADY_
REDEEMED` agora é "este e-mail já resgatou um presente DESTE público" (o mesmo e-mail pode ter um Kids e
um adulto): bloco "Este e-mail já recebeu um presente Kids/adulto", e no adulto "Ver como continuar" vai a
`/pro/comunidade-dos-criadores/oferta/continuar`. O Mural da confirmação segue `muralAccess` (trial =
"liberado até a mesma data"; visitor = só ver e jogar). Vencimento por `dataBrasilia` ("27/10/2026, às
14h"). Visual pelas classes `bz-*`, desenhadas em `presente-kids.css` e `presente-adulto.css`. Não afirmar
entrega confirmada a partir de HTTP 202 do messaging ("está a caminho do seu e-mail").

**Painel do embaixador (`/embaixador/[token]`):** `EmbaixadorLayout` + `styles/embaixador.css` (`.emb`,
painel neutro: chão e cartões `--kof-*`, títulos Bricolage e corpo Atkinson; a carta adulta leva a classe
`theme-arcade` só para ler os tokens `--cda-*`, como o cartão da bio). Copy em `content/embaixador.ts`
(`PAINEL_EMBAIXADOR`, `EMBAIXADOR_DUVIDAS`). O `GET by-token` traz `shareUrls: {kids, adult}` (o `shareUrl`
segue como o link Kids de reserva; `linksDoEmbaixador`), e a ilha `EmbaixadorPainel` tem o seletor "Para
quem é o presente" (rádios nativos, Kids por padrão), o link, a mensagem de WhatsApp editável (uma por
público) e o convite por e-mail com o `audience` escolhido; link `null` mostra o aviso e desliga o convite
daquele público. `postAmbassadorInvite` valida `audience` (`kids|adult`) e só repassa o campo quando é
`adult` (o Kids viaja como antes, compatível com o referrals anterior). O bônus e a chave Pix moram na ilha
`EmbaixadorBonus` (seção `#bonus`), com o valor SEMPRE de `bonus.amountCents` ("Kids ou adulta"). A
contagem de resgates é o total (o contrato não separa por público). Seções: para quem faz sentido, os três
passos, a tabela "O que o presente inclui", as dúvidas e o fechamento.

`/kids/embaixadores` (público, indexado) usa o `ProgramaLayout` (o antigo `PresenteLayout`, layout `.cdc`)
e fala dos dois presentes: hero, `AMBASSADOR_SECTIONS`, entrada pelo app adulto (`/perfil`) ou pela Área
dos pais, e as dúvidas de `EMBAIXADOR_DUVIDAS`; a experiência detalhada (`GIFT_SECTIONS`/`GIFT_FAQ`) é a
do presente Kids. A faixa Kids comunicada é **9 a 17 anos**; o adulto, 18 anos ou mais. O nome do curso
vai sem a interrogação ("Cadê Todo Mundo").

`/bolsa/previa` é pública, noindex e sem formulário: somente apresentação escapada e datas, sem buscar campanha ou aceitar cadastro; aceita `?audience=kids|adult` (padrão `kids`) para a prévia do Admin. O código `previa` é reservado no serviço. A resolução pública distingue scheduled/paused/ended/preparing; o backend revalida a janela no envio. Encerrada/pausada oferece retomada de cadastro previamente aceito, sem novos direitos.

O painel privado usa no-store, no-referrer e canonical público sem token. O link do WhatsApp é sempre o presente público. As rotas continuam `/bolsa` e `/embaixador`, então `middleware.ts` e `rate-limit-paths.ts` não mudaram.

**Testes:** `referral-gift-page.test.ts` (público do código e despacho da rota), `referral-gift-copy.test.tsx`
(regras de voz nos módulos dos dois públicos, `BolsaResgate` Kids e adulto, seletor e convite do painel,
bônus pelo serviço), `referrals-handlers.test.ts` (convite com `audience`), `comunidade-offer-css.test.ts`
(as três folhas novas só por tokens) e `comunidade-offer-contrast.test.ts` (pares do formulário nos dois
temas). Navegador: `node --import tsx tests/browser/presente.ts` depois do `bun run build` (referrals falso
pelo gateway falso; Kids, Kids legado, adulto, estados, prévias e painel a 390 e 1440 px, resgates e o
convite com o público; capturas em `QA_OUTPUT`, `QA_CHROMIUM_PATH=/opt/pw-browsers/chromium-1194/chrome-linux/chrome`
na nuvem).

O referrals e o funil precisam ser liberados de forma coordenada, após a migration do serviço e o seed dos templates (os adultos inclusive). Sem o curso `cade-todo-mundo-adulto` publicado, o link adulto mostra o estado "ainda não abriu" (`giftAvailable=false`). Pendências e validação: `docs/marketing/kids/cade-todo-mundo/implementacao.md`.

## Acesso infantil por aparelho (10/10/2026)

No funil `kids/*`, o pós-compra usa `kids-welcome` (comprador novo, link de definir senha) e `kids-new-access` (recorrente, link `<kids>/login/responsavel`); o adulto continua em `welcome`/`new-access` com `/cursos`. A orientação do Desafio (`challenge-access-approved`) manda clicar em **Adicionar criança** (a conta nasce sem perfil) e, na página da criança, em **Autorizar aparelho** (desde 11/10/2026 cada criança tem página própria; o embaixador mora em `/pais/conta#embaixador`). Se o Messaging responder 404 `TEMPLATE_NOT_FOUND` para a chave Kids, `sendOne` reenvia com a chave antiga (`LEGACY_TEMPLATE_KEYS`), as mesmas variáveis e a mesma Idempotency-Key: o comprador nunca fica sem o link de senha, mesmo que o Funil suba antes do seed. A regularização de assinaturas é coordenada pelo Payments e leva o responsável a `/pais/conta`. `tests/unit/message-templates-contract.test.ts` confere as chaves usadas contra `packages/messaging/scripts/seed-templates.ts`, nos dois canais.

## Acesso por período confirmado (24/10/2026)

Webhooks `payment.paid` e `payment.subscription_period_confirmed` aceitam `cycleAccess`
validado por Core. `REVIEW_REQUIRED` registra entrega sem conceder acesso; confirmação
posterior usa evento separado e encaminha `billingPeriod` ao Members sem repetir evento
financeiro. Renovação de comprador já pago não refaz aquisição/boas-vindas. `paidAt` é
preservado e o período antigo nunca é calculado a partir da data tardia do pagamento.
Deploy consumidor primeiro: Members, depois Funnel, só então produtor Payments.

## Tipos do retorno da trava de schedulePlanChange (integração LG07, 29/11/2026)

O callback da trava declara Promise<{row: PlanChangeRow} | {conflict: string | null}>.
A inferência dos objetos de retorno introduzia row opcional no ramo conflict: testar só a
presença da chave não estreitava seu valor. A união explícita mantém o percurso e os erros
existentes, sem casts, nova chamada ou alteração de cobrança. Qualificar Astro/typecheck e
family-plan-change no GitHub; a candidata LG07 de produção não inclui este código comercial.


Na troca imediata com crédito, o despacho `createSubscription` congela `planChangeCredit`
com a captura efetivamente paga, conta/e-mail autenticados, troca, lead e valor. O contato
editável do pagador não prova titularidade da captura. Payments arbitra estorno versus
crédito no CAS da origem; `billing.fundingBusy` suspende novas cotações sem apagar prazo/
recibo histórico. Somente `409 CREDIT_SOURCE_BUSY` com `paymentCreation=not_started`
libera a intenção como rejeição comprovada; 409 incerto/timeout conserva o despacho.

## Pedido familiar V2 com vários componentes (P1-05, 01/12/2026)

Guia: `docs/implantacao/fase-1/checkout-entrega.md`. Nada disso libera venda: as portas da família
(P1-02) e do ingresso (P1-16) recusam com 503 e o nome da
dependência, e o Catalog não cota com `FAMILY_COMMERCE_ENABLED=false`.

- **Código:** serviço em `src/server/checkout-components.ts`; em `src/server/family-order/`, as
  regras puras (`plan.ts`), o snapshot e o hash (`snapshot.ts`), o store, as portas, os adaptadores
  do Gateway, a DI e a rota. `payment-creation.ts` é a regra, comum ao checkout antigo, de quando o
  Payments prova que nada foi criado. Rota interna
  `POST /api/internal/family-orders/{create,status,select-profiles,attention}` com
  `FUNNEL_INTERNAL_TOKEN` (a tela é da P1-18).
- **Migration 0026:** `family_orders` (snapshot gravado uma vez, com sha), `purchased_components`,
  `component_acceptances` (aceite por componente), `order_charges`, `order_fundings` e
  `fulfillment_operations` (única por pedido, componente e geração; lease e recibo).
  **0027:** `order_cycles` (um por cobrança paga da assinatura), `attempted_at`, `review_reason`,
  `cycle_payment_id` e crédito `pending`.
- **Webhook:** `handlePaymentWebhook` pergunta primeiro ao pedido (`handlePayment`; `handleClosed`
  em recusa, vencimento ou fim da assinatura). `adoptPayment` só roda quando nem o pedido nem um
  lead reconhecem o pagamento. Erro devolve 502 `FAMILY_ORDER_RETRY`. O resto segue o fluxo V1.
- **Armadilhas:**
  - **o Payments não manda `cycleAccess` no primeiro `payment.paid` da assinatura.** Não invente
    campo em teste: use `paymentEvents` das fixtures, conferidos com as classes reais do Payments em
    `family-order-payments-contract.test.ts`;
  - toda escrita do pedido passa por `change()` no store (trava do pedido, efeito e `settle` na
    mesma transação). Estado e operação são **derivados** do que está gravado; não grave à parte;
  - a geração é a versão da fonte no Members: só nasce com vigência conhecida e só sai depois das
    anteriores. `REVIEW_REQUIRED` fica em `order_cycles` e não gasta geração;
  - `pending` com `attempted_at` é resposta perdida, nunca "não cobrada". `beginDispatch` abre a
    tentativa sob a trava, antes de chamar o Payments;
  - crédito: grava o pedido, reserva, cobra e só então aplica ou devolve. A decisão segue o
    financiamento gravado, e pagamento atrasado nunca aplica crédito já encerrado;
  - `awaiting_payment` vale enquanto houver financiamento em aberto, mesmo com entrega parcial. É
    isso que impede compra paralela da família;
  - nunca regravar o snapshot: V2 inválido ou com outro hash vai para `needs_review`;
  - só 409/422 do Members viram revisão. Outros erros seguem em tentativa e aparecem em `attention`;
  - o ciclo (30 s) sobe em `server/deps.ts`: crédito, compras vencidas e entregas em lotes de 5.
- **Testes com banco:** `FAMILY_ORDERS_TEST_DATABASE_URL` (cria um banco novo por bateria) e, no
  probe `tests/proposta/p1-05.test.ts`, também `ACCESS_RIGHTS_TEST_DATABASE_URL` (o probe sobe o
  Members completo em outro processo). `FAMILY_ORDERS_TEST_REQUIRED=1` faz faltar a variável
  reprovar em vez de pular.
