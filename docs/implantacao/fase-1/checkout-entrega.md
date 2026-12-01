# Checkout misto e entrega idempotente (P1-05)

Um pedido familiar junta componentes com contratos diferentes (plano mensal, biblioteca anual,
oficina, perfil extra) e entrega cada um com os próprios termos e a própria vigência. Este documento
descreve o que a P1-05 implementou, como provar e o que ainda depende de outras etapas. **Nada aqui
libera venda:** `FAMILY_COMMERCE_ENABLED` continua `false`, o Catalog recusa cotação nova e as portas
da família (P1-02) recusam o pedido na staging. Nenhuma cobrança real foi feita.

## Fluxo

1. **Cotação reservada.** O Funnel reserva a cotação do Catalog (P1-04) para o pedido
   (`POST /catalog/internal/family-prices/quotes/:id/claim`). O preço, os benefícios e os termos vêm
   da cotação, nunca do catálogo atual nem da página.
2. **Snapshot V2 gravado uma vez.** `buildFamilyOrder` monta o `PurchasedOfferSnapshotV2` com um
   componente por linha da cotação, o aceite de termos de cada componente e a entrega congelada
   (`benefitDelivery`, no Core). O snapshot e o seu sha256 não mudam depois de gravados.
3. **Financiamento.**
   - O crédito é reservado primeiro e só financia componentes avulsos (`applyCreditToQuote`).
   - A recorrência compatível (mesmo acordo e frequência) vira uma assinatura no cartão.
   - O anual e a oficina vão numa cobrança única.
   - Se o crédito cobre tudo, o pedido é financiado pela aplicação do crédito, sem chamar o
     Payments e sem `payment.paid`.
4. **Webhook.** `payment.paid` de um pagamento que pertence a um pedido confirma o financiamento dos
   componentes que ele cobre, **antes** do fluxo antigo de lead (que continua intacto). Cada
   componente financiado gera uma operação de entrega, única por (pedido, componente, geração).
   `payment.subscription_period_confirmed` com período verificado gera a geração seguinte só dos
   componentes recorrentes.
5. **Entrega no Members.** O módulo `fulfill-purchased-components` recebe o componente congelado e
   grava uma fonte `purchase` estável por (pedido, componente), com versão = geração, recursos,
   ações e capacidade do snapshot. A oficina responde `awaiting_dependency` (P1-16).
6. **Recuperação.** Um ciclo a cada 30 s (`SKIP LOCKED` + lease de 60 s, espera crescente até
   30 min) retoma operações pendentes ou com falha. Members fora do ar não perde a entrega nem
   duplica a licença quando volta.

## Estados

| Pedido | Quando |
|---|---|
| `awaiting_payment` | Criado, com financiamento pendente. Só um por família ao mesmo tempo. |
| `paid_pending_fulfillment` | Tudo financiado, alguma entrega ainda não concluída (inclui `awaiting_dependency`). |
| `fulfilled` | Todas as operações concluídas. |
| `needs_review` | Snapshot inválido ou alterado, ou entrega recusada pelo Members. Nunca recobra. |
| `expired` / `canceled` | Reservados no contrato; o fluxo de expiração e cancelamento é da P1-06. |

| Operação de entrega | Quando |
|---|---|
| `pending` | Criada pelo financiamento; aguarda o ciclo ou a chamada imediata. |
| `running` | Com lease ativo. Lease vencido volta a ser retomado. |
| `completed` | Recibo do Members com fonte, concessões e alocações. Equivale ao `succeeded` da proposta. |
| `awaiting_dependency` | Pago, mas a entrega depende de outra etapa (oficina: P1-16). |
| `needs_review` | O Members recusou o comando (ex.: perfil extra sobre licença já existente, P1-06). |

## Vigência por componente

- `calendar_months` (anual): conta meses de calendário a partir do financiamento confirmado.
- `billing_cycle` (mensal): só com o período verificado do ciclo, vindo do Payments.
- `co_termed` (perfil extra): acompanha o componente principal do mesmo pedido.
- `workshop_occurrences` (oficina): sem período até a P1-16.

O plano mensal e a biblioteca anual comprados juntos não compartilham vigência: a prova confere um
mês no plano e doze meses na biblioteca, cada um a partir do próprio pagamento.

## Rotas

| Rota | Quem chama | Observação |
|---|---|---|
| `POST /api/internal/family-orders/{create,status,select-profiles,attention}` (Funnel) | BFF com `FUNNEL_INTERNAL_TOKEN` | A tela da família é da P1-18. `attention` lista pagos sem entrega há mais de 5 min. |
| `POST /members/internal/commerce/fulfillments` | Funnel, pelo Gateway (HMAC `funnel`) | Exige token interno e `x-consumer-id: funnel`; recusa `x-auth-*`. |
| `POST /members/internal/commerce/profile-selections` | Funnel, pelo Gateway | Aloca perfis na fonte comprada até a capacidade, sem cobrança. |
| `GET /payments/credit-applications/balance`, `POST /payments/credit-applications`, `POST .../:id/apply`, `POST .../:id/release` | Funnel, pelo Gateway | Aplicação mínima de crédito; emissão fica com P1-06/P1-07. |

## Provas

| Prova | Onde | Resultado local (01/12) |
|---|---|---|
| Contratos, vigências, grupos, crédito e entrega congelada | `packages/core/tests/family-order.test.ts` | 7/7 |
| Crédito: corrida pelo último saldo, retry, liberar depois de aplicar | `packages/payments/tests/db/credit-applications.test.ts` | 3/3 (Postgres real) |
| Entrega no Members: uma fonte por operação, extensão, escolha tardia, capacidade | `packages/members/tests/db/commerce-fulfillment.test.ts` | 5/5 (Postgres real) |
| Rota interna do Members (token, consumer, `x-auth-*`) | `packages/members/tests/commerce-fulfillment-routes.test.ts` | 1/1 |
| Rotas no Gateway só para o consumer `funnel` | `packages/api-gateway/tests/unit/family-order-config.test.ts` | verde |
| Os cinco cenários do pedido, renovação, idempotência, trava por família, snapshot adulterado | `packages/funnel/tests/integration/family-order-postgres.test.ts` | 6/6 (Postgres real) |
| Rota interna do pedido (token, 503 com a dependência, 404, 422, 409) | `packages/funnel/tests/unit/family-order-http.test.ts` | 3/3 |
| **Probe da P1-05:** pagamento entregue duas vezes → `{grantCount: 1, sourceTermsPreserved: true, operationStatus: 'completed'}` | `packages/funnel/tests/proposta/p1-05.test.ts` | 1/1 |

O probe sobe o **Members completo** em outro processo (`createApplication`, migrations oficiais) e
liga o Funnel real a ele por um repassador que faz o papel do Gateway (token interno e consumer
`funnel`). Não foi preciso dividir a prova. As provas com banco rodam no GitHub (`ci.yml` e
"Famílias e Escolas — SQL") com `FAMILY_ORDERS_TEST_REQUIRED=1`; sem as variáveis, pulam.

**Dublês rotulados**, só para o que ainda não existe: família de quem compra, escolha de perfis e
cobertura (P1-02), id da biblioteca publicada (P1-10), ingresso da oficina (P1-16), o Payments na
borda HTTP (nenhuma cobrança real) e o saldo de crédito (a prova SQL real do crédito é a do Payments).

## Dependências pendentes

| Dep. | Dono | Para quê | Até lá |
|---|---|---|---|
| D5 | P1-02 | Família durável de quem compra, com `manage_billing` | `pendingFamilyAuthority` recusa com 503 `P1-02`. |
| D2 | P1-02 | `manage_family` para escolher os perfis cobertos | `select-profiles` recusa com 503 `P1-02`. |
| D3/D4 | P1-02 | Perfis admitidos e cobertura da família para a cotação | Sem cobertura, sem pedido. |
| L1 | P1-10 | Id publicado de cada biblioteca | `pendingLibraryDirectory` devolve nada e a biblioteca é recusada. |
| W1 | P1-16 | Ocorrência, participação, lotação e preço do ingresso | Oficina recusada na criação; entrega `awaiting_dependency`. |
| C1 | P1-06/P1-07 | Emissão de crédito e razão completo | `issue()` existe sem rota; ninguém tem crédito na staging. |
| A1 | P1-21 | Venda ativada | `FAMILY_COMMERCE_ENABLED=false`. |

Também ficam fora desta etapa: a tela do checkout e do "pagamento confirmado, liberando acesso"
(P1-18), carência, troca e cancelamento de recorrência (P1-06) e o crédito recorrente.

## Procedimento: pagamento confirmado sem entrega

1. Consultar `POST /api/internal/family-orders/attention` (token interno do Funnel). Cada pedido
   listado mostra os componentes, o estado da entrega e a dependência, se houver.
2. Conferir no log do Funnel `order.paid_without_delivery` e `family_order.cycle_error`, e na tabela
   `funil.fulfillment_operations` as colunas `attempts`, `last_error` e `lease_until`.
3. Se o Members estava fora, nada a fazer: o ciclo retoma sozinho e a operação tem o mesmo
   `operationId`, então não duplica licença.
4. `awaiting_dependency` é esperado para oficina até a P1-16. `needs_review` exige análise do
   snapshot ou do recibo; **nunca** cobrar de novo nem regravar o snapshot.
