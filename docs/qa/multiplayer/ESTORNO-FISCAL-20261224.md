# Estorno revoga o que o pagamento concedeu e o fiscal deduplica pelo id assinado (24/12/2026)

Decisão 5, aprovada pela dona a partir dos achados da
[MP-56](MP-56-INTEGRACAO-20261224.md) ("Achados sem correção nesta MP"). Segue a regra
"revogação e estorno têm efeito explícito" do
[subplano 10](../../superpowers/plans/2026-11-29-multiplayer-completo/10-eventos-financeiros.md) e a
[Etapa 5](../../superpowers/plans/2026-12-11-multiplayer-etapa5-direitos.md). Só staging; nada de
produção.

- **Onde:** worktree `D:/sz-mp-estorno-20261224`, branch `feat/multiplayer-estorno-20261224`, a
  partir da origin/staging `6289e31859`, com a staging juntada (`4fd7ae0182`).
- **SHA qualificado:** `34b2349cac`, CI completo na run `51677205037` (ref
  `qa/multiplayer-estorno-20261224-c`), com o agregador `ci` verde. O commit deste recibo só
  acrescenta documentos.
- **Migrations novas (geradas pelo `db:generate` oficial, `when` de relógio acima do maior da
  origin/staging):**
  - Members `0350_silky_beast` (`members.purchase_refunds`, `members.payment_refunds`), acima da
    `0349_mural_review`.
  - Funil `0043_jazzy_mongoose` (`funil.payment_refunds`), acima da `0042_keen_radioactive_man`.
  - O Multiplayer não muda (continua na 0027).
- **Variáveis novas:** nenhuma.

## O que mudou

### Payments: o aviso do estorno diz qual pagamento e qual ciclo

`payment.refunded` (estorno TOTAL confirmado pelo provedor, o do Admin) passa a levar
`subscriptionId` (ou `null`), `refundedAt` e, quando o pagamento tem, o `cycleAccess` conferido
do ciclo. Antes era só `{paymentId, consumerId}`: o funil não sabia qual ciclo cortar.
`payment.partially_refunded` não mudou (já ia ao dono e a quem assina o estorno).

### Funil: trata o estorno (antes só marcava a entrega)

- `payment.refunded`: grava `funil.payment_refunds` (id = pagamento, `pending`) ANTES de revogar.
  - **Pedido familiar V2:** `FamilyOrderService.handleRefund` acha o que o pagamento financiou
    (`store.refundTargets`: as operações com `cycle_payment_id` = pagamento, inclusive as das
    crianças extras que acompanham a mensalidade da base em outros pedidos, e as operações avulsas
    da cobrança paga por ele) e manda ao Members um `PurchaseRefundCommand` por entrega, com o
    período pago dela e a conta do pedido para o aviso ao Multiplayer.
  - **Fluxo antigo (lead):** `makeRevokeLeadRefund` chama `/members/webhooks/refund` com o
    pagamento, a assinatura e o período do ciclo (o `cycleAccess` do Payments).
  - Desfecho no registro: `applied`, `review` (com o motivo do Members) ou `not_found`
    (pagamento que o funil não conhece). Members fora do ar: 502 e o Payments reentrega; todos os
    comandos são idempotentes.
- **A marca segura a confirmação atrasada:** `payment.paid` ou `subscription_period_confirmed` de
  um pagamento já estornado responde `{ok, refunded:true}` sem confirmar nem conceder. Se a
  confirmação do pedido correu junto com o estorno, o estorno roda de novo depois dela (ele pode
  ter lido as entregas antes de elas existirem).
- `payment.partially_refunded`: não revoga; uma linha por devolução (`pagamento:partial:id`) em
  `review`, com os valores.

### Members: revoga só o que aquele pagamento concedeu

- **Pedido familiar V2:** `POST /members/internal/commerce/purchase-refunds` (só o funil, mesma
  guarda da entrega) → `refundPurchase`. Trava a entrega estornada (a mesma trava do `fulfill`:
  os dois nunca correm juntos) e a fonte; grava `purchase_refunds` e aplica a conta pura
  `purchaseRefundRevision`:
  - corte em `max(agora, começo do período estornado)`;
  - nada começou antes do período estornado → fonte `revoked` (`commercial_end`, vale até a
    revogação);
  - ciclo anterior existe → revisão nova só com ele, terminando no corte;
  - acesso pago depois do período estornado mais a carência (outro ciclo) → `needs_review`, nada
    muda;
  - período já terminado → `unchanged`.
  O período estornado em `purchase_source_periods` termina no corte (ou sai, se o corte é o
  começo dele). A entrega que chega depois da marca responde `needs_review` ("O pagamento desta
  entrega foi estornado; nada foi concedido.") e não entra no ledger.
- **Fluxo antigo:** `POST /members/webhooks/refund` → `RefundPaymentService` →
  `DrizzlePaymentRefundRepository` (marca + revogação numa transação, matrículas travadas) com a
  conta pura `paymentRefundPlan`: compra única revoga as matrículas ativas e vigentes do
  pagamento (o bônus permanente do Mural da mesma compra também); assinatura, só com o período
  conferido e só se o ciclo é o último (começo já passou → revogada; senão o prazo volta ao começo
  dele). `GrantEntitlementService` confere a marca antes (não concede) e depois de gravar (desfaz o
  que entrou junto com o estorno).
- **Multiplayer:** quando algo muda, `invalidateToolOwnership` das contas → o ouvinte que já existe
  no composition-root manda `access_ended` e as salas daquela conta reconferem na hora, pela regra
  de sempre. Nenhuma mudança no Multiplayer.

### Gateway

`members-commerce-purchase-refunds` (POST, só o funil, credencial da entrega) e
`members-webhook-refund` (POST, HMAC só do funil, re-assinado, corpo até 4 KiB).

### Fiscal: deduplica pelo id assinado

O fiscal já usava o id do corpo, mas com o cabeçalho `x-delivery-id` diferente só registrava um
aviso e seguia. Agora responde 400 `DELIVERY_ID_MISMATCH` sem processar nem marcar nada (o mesmo
ajuste do funil na MP-56). O id com mais de 200 caracteres é recusado (antes era cortado, o que
juntaria entregas diferentes).

## Testes

Negativos primeiro: os do fiscal e o do aviso do Payments reprovaram no código da origin/staging
(2 de 31 no `server.test.ts` do fiscal; 2 de 2 no `refund-event-payload.test.ts`) e passaram
depois da mudança.

| Arquivo | O que prova | Local |
| --- | --- | --- |
| `packages/fiscal/tests/integration/server.test.ts` | cabeçalho diferente do corpo → 400 e nada processado/marcado; id longo demais → 400; a entrega certa passa e a repetida é dedupada | 31/31 |
| `packages/payments/tests/application/refund-event-payload.test.ts` | o aviso leva assinatura, período e instante; a compra única, sem assinatura nem período | 2/2 |
| `packages/members/tests/unit/purchase-refund.test.ts` | a conta pura do V2: conferência com ciclo depois, revogação, corte, pago adiantado, nada a cortar, repetição | 10/10 |
| `packages/members/tests/unit/payment-refund-plan.test.ts` | a conta pura do fluxo antigo | 8/8 |
| `packages/members/tests/unit/purchase-refund-notice.test.ts` | aviso às contas só quando o acesso muda; comando fora do contrato não chega ao repositório | 6/6 |
| `packages/members/tests/integration/payment-refund-webhook.test.ts` | rota do fluxo antigo pela assinatura real: corpo inválido, compra única, repetição, estorno antes da concessão, ciclo sem período, ciclo com outro pago depois | 5/5 |
| `packages/members/tests/commerce-fulfillment-routes.test.ts` | a rota nova só para o funil e com o comando estrito | 4/4 |
| `packages/members/tests/db/purchase-refund.test.ts` | o SQL real do V2: conferência, revogação com fim comercial e repetição, corte do último ciclo, estorno antes da entrega | CI (`ci-banco`) |
| `packages/funnel/tests/integration/api-webhook-refund.test.ts` | lead com período, conferência, Members fora (502), resposta fora do contrato, marca antes do `payment.paid`, pagamento desconhecido, parcial | 9/9 |
| `packages/funnel/tests/integration/family-order-postgres.test.ts` (casos "decisão 5") | V2 no Postgres real: avulso, estorno antes da confirmação, só o ciclo de renovação, parcial | CI (`ci-banco`) |
| `packages/api-gateway/tests/unit/family-order-config.test.ts` | as duas rotas só para o funil | 5/5 |

Também passaram localmente, sem mudança de comportamento: `members/tests/application/grant.test.ts`
(32), `members/tests/integration/grant-stack.test.ts` (7), `members/tests/integration/http.test.ts`
(22), `members/tests/unit/early-exit-delivery.test.ts`, `payments/tests/application/refund-operation-review009.test.ts`
(10), `funnel/tests/integration/api-webhook.test.ts` (15),
`funnel/tests/integration/payments-webhook-gateway-contract.test.ts` (4) e
`funnel/tests/unit/gateway-client.test.ts` (11). Tipos do fiscal limpos localmente; os demais
pacotes no CI.

## CI completo

Run `51677205037` no SHA `34b2349cac` (ref `qa/multiplayer-estorno-20261224-c`): 36 jobs verdes,
inclusive o agregador obrigatório `ci`, os quatro `typecheck-*`, `ci-pacotes`, `ci-banco` (onde
rodam `members/tests/db/purchase-refund.test.ts`, 4/4, e os quatro casos "decisão 5" de
`funnel/tests/integration/family-order-postgres.test.ts`, 4/4, sem nenhuma falha no job),
`ci-multiplayer`, `ci-demais`, `ci-estudio`, `ci-sandbox`, `community-kids-e2e`,
`multiplayer-online-browser` e todos os e2e do Estúdio. Um pulado (o do deploy, que não roda fora da
staging).

**Falha aceita:** `community-kids-scenes` foi cancelado pelo prazo do job (45 min, de 22:25 a
23:10). O mesmo job foi cancelado do mesmo jeito no CI da origin/staging da base, run `51660490734`
(SHA `6289e31859`, de 20:34 a 21:20), e na run `51665821059` (`80b966cb2c`). Nada deste trabalho
toca o Kids.

Runs superadas e canceladas: `51671414105` (ref `-a`: `ci-pacotes` reprovou na contagem de rotas
da entrega comercial no teste da borda, corrigida em `4493a1e123`) e `51673581779` (ref `-b`:
`typecheck-0`, `typecheck-1` e `ci-banco` reprovaram no tipo do estado da matrícula, que inclui
`pending`, corrigido em `34b2349cac`; os testes de banco do Members da decisão 5 já passavam ali). Os
CI focados das três refs foram cancelados.

## Decisões tomadas pela recomendação

1. **Estorno total (inclui o arrependimento de 7 dias)** revoga na hora só o que aquele pagamento
   concedeu: a compra avulsa inteira; no ciclo de assinatura (e na criança extra que acompanha a
   mensalidade), só o período dele, sem tocar nos ciclos anteriores nem em outros pagamentos.
2. **O corte é em `max(agora, começo do período estornado)`.** O que o período estornado já usou
   não volta a ser acesso: sem ciclo anterior, a fonte é revogada (vale até a revogação); com ciclo
   anterior, o acesso termina agora, mesmo que a carência do ciclo anterior ainda não tivesse
   acabado (a carência existe para a renovação recusada, não para o ciclo devolvido).
3. **Quando não dá para revogar só aquele pagamento** (há ciclo pago depois do estornado, ou uma
   concessão sem fim na mesma fonte), nada muda e o caso vai para conferência com o motivo.
   Abrir um buraco no meio da cobertura de outro pagamento não é "só o que ele concedeu".
4. **Estorno parcial não revoga.** Fica registrado em `funil.payment_refunds` (`state = review`),
   uma linha por devolução, com os valores. O Admin não tem tela para isso: a consulta é
   `select * from funil.payment_refunds where state = 'review' order by recorded_at` (o mesmo
   registro guarda o estorno total que foi para conferência e o pagamento desconhecido).
5. **Estorno repetido ou fora de ordem:** a marca é gravada antes de revogar, no funil e no Members;
   a confirmação ou a entrega que chega depois não concede nada; o mesmo comando repete o recibo e
   outro comando sobre a mesma entrega dá `unchanged`.
6. **Chargeback:** não implementado (ver pendências). O produtor que já existe é o estorno do Admin
   (`RefundPaymentService`), que agora diz qual ciclo foi.
7. **Fluxo antigo de assinatura:** a matrícula guarda um prazo só por assinatura. Sem o período
   conferido do ciclo (o `cycleAccess` do Payments) ou com ciclo pago depois do estornado, vai para
   conferência em vez de cortar às cegas.
8. **NFS-e:** o fiscal já cancela a nota no estorno total (agendada → `SKIPPED`; emitida →
   `CANCEL_PENDING` dentro da janela de cancelamento). Nada a fazer; não é achado aberto.
9. **Sem passo novo de CI:** os testes novos entram nos passos que já rodam a pasta de cada pacote
   (os de banco no `ci-banco`).

## O que é de mentira

Nos testes de unidade e de rota: o Members de mentira do funil (`membersDouble`, agora com o
estorno e a marca), o repositório de matrículas em memória com o estorno pela mesma conta pura do
SQL, e o gateway de mentira. As provas de SQL são as dos arquivos `tests/db` e
`family-order-postgres`, no Postgres descartável do CI.

## Pendências

- **Chargeback (contestação na Efí).** O mapeador do Payments trata `contested` como `FAILED`, e as
  notificações de cobrança e de assinatura só mudam pagamento `PENDING`: num pagamento já `PAID`,
  a contestação é só registrada (`cobrancas.notification.no_op`). O estorno feito direto no painel
  da Efí (status `refunded` num pagamento `PAID` sem operação nossa) também. Falta decidir e
  provar, na Efí, qual sinal diz que a disputa foi PERDIDA (`contested` é a disputa em andamento) e
  então o Payments chamar `refund()` por ele, que já publica o `payment.refunded` que este trabalho
  consome. Nada disso foi inventado aqui.
- **Renovação depois de um ciclo estornado no pedido V2.** O corte do ciclo cria uma revisão da
  fonte; a entrega do ciclo seguinte (geração n+1) confere a versão e vai para a revisão da
  entrega (409 → conferência), em vez de entrar sozinha. Se a fonte foi revogada (era o único
  ciclo), a renovação também vai para conferência (fonte revogada não reabre). O caso comum
  (arrependimento) vem com o cancelamento da assinatura.
- **Criança extra comprada à parte numa base estornada.** Ela foi paga por outro pagamento e
  continua (só o que o pagamento estornado concedeu sai). A recomendação da MP-56 para a criança
  extra depois do encerramento (a mesma marca de encerramento conferida pela base da extra) ficou
  de fora: mexe no contrato funil × Members das extras (P1-05: `riderCycleComponent`, versão da
  base gravada no recibo e a conferência de geração), maior que este trabalho.
- **Ingresso de oficina** num pedido estornado: a vaga é confirmada pelo serviço das oficinas
  (P1-16), fora do ledger de direitos; o Members grava a marca e responde `not_delivered`, e o funil
  registra o caso em conferência ("conferir a vaga"). A vaga não é liberada pelo estorno (a
  desistência e o cancelamento da oficina têm fluxo próprio).
- **Compra do Membros** (`member-commerce`) e outros pagamentos que não são pedido nem lead: o
  estorno fica registrado como `not_found`, sem revogação.
- **Deploy na staging:** é da integração (Members, funil, Payments, gateway e fiscal; migrations do
  Members e do funil no preDeploy).
