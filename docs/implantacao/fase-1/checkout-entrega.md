# Checkout misto e entrega idempotente (P1-05)

Um pedido familiar junta componentes com contratos diferentes (plano mensal, biblioteca anual,
oficina, perfil extra) e entrega cada um com os próprios termos e a própria vigência. Este guia
descreve o pedido, o financiamento e a recuperação, no Funnel. A entrega no Members está em
[ajustes-entrega-comercial.md](ajustes-entrega-comercial.md).

**Nada aqui libera venda:** `FAMILY_COMMERCE_ENABLED` continua `false`, o Catalog recusa cotação
nova e as portas da família (P1-02) recusam o pedido. Nenhuma cobrança real foi feita.

### Primeira cobrança promocional recuperável

Recusa do cartão, HTTP400/422 de ativação, resposta perdida e prazo de24h não
autorizam cancelar a assinatura preparada. Preservar os IDs da assinatura e da
cobrança; não repetir ativação. O recebimento é conciliado mesmo quando a consulta
da configuração está indisponível. Para confirmar o preço das renovações, exigir
fonte explícita com mesmo ID/plano/intervalo/status e valor positivo; campo ausente
permanece pendente. PUT absoluto seguido de GET confirma inclusive resposta perdida.
`renewalPriceConfirmed` exige configuração correta e primeiro pagamento PAID.

Erro persistente de preço mantém trabalho durável e alerta operacional; acompanhar
antes da próxima cobrança, sem inventar cancelamento CONSUMER. Pedido explícito
preserva autor/origem e fica com o executor central. Antes do corte, inventariar
pedidos legados `system:first-charge-*` já persistidos: a correção não reclassifica
histórico nem impede que um executor antigo execute tais pedidos. Venda permanece
desligada até qualificação.

Regularização explícita usa a mesma cobrança e o consentimento existente. O valor
é `chargeAmount(chargeId)` em aplicação, conciliação e confirmação SQL: primeiro
ciclo de4850 e renovação9700 continuam distintos. Zero ciclos pagos não impede
conferir uma primeira cobrança identificada; contador não concede autorização.
Primeira promocional exige preço futuro confirmado na fonte, período canônico
vigente e nova conferência depois do consentimento. Ausência de prova bloqueia
o POST. Resposta perdida conserva UNKNOWN/token usado; conferência posterior
somente GET, com autoria e período auditados, sem novo débito. Duas abas disputam
a mesma operação CAS. Fonte corrigida não é aceite integrado ou liberação de venda.

## Fluxo

1. **Cotação reservada.** O Funnel reserva no Catalog (P1-04) a cotação para o pedido. Preço,
   benefícios e termos vêm da cotação, nunca do catálogo atual nem da página.
2. **Pedido gravado antes de qualquer efeito externo.** O snapshot V2 tem um componente por linha
   da cotação, o aceite de termos de cada um e a entrega congelada. O hash dele (chaves ordenadas,
   porque o `jsonb` não preserva a ordem) é conferido a cada leitura.
3. **Crédito, depois cobrança.**
   - O crédito é reservado antes de cobrar: sem saldo, o pedido acaba sem nenhuma cobrança.
   - Ele só financia componentes avulsos e é aplicado quando a cobrança avulsa é paga. Se os
     avulsos forem 100% crédito, espera a assinatura do mesmo pedido; sem assinatura, aplica já.
   - A assinatura é cobrada primeiro. Se ela for recusada ou ficar sem resposta, os avulsos não
     são cobrados.
   - 100% crédito não chama cobrança nem cria `payment.paid`.
4. **Webhook.** O pagamento de um pedido é reconhecido antes do fluxo antigo de lead, que não
   mudou. O dinheiro, a operação de entrega e os estados são gravados na **mesma transação**.
5. **Entrega.** Uma operação por pedido, componente e geração. Uma geração só sai depois que as
   anteriores daquele componente foram concluídas, porque ela é a versão da fonte no Members.
6. **Ciclo (30 s).** Filas independentes retomam entrega, crédito e consulta de avulsos.
   Só vence intenção comprovadamente não executada; tempo não encerra cobrança incerta.

### O que falta é derivado do que está gravado

Depois de cada mudança, sob a trava do pedido, o store relê o que está gravado e calcula
(`family-order/plan.ts`, regras puras) quais componentes estão pagos, quais operações faltam e os
estados. Nenhum passo depende de o anterior ter terminado. Reentrega do webhook, repetição da mesma
chave e ciclo completam o que um processo interrompido deixou, sem duplicar.

| Interrupção | Como se resolve |
|---|---|
| Crédito reservado, aplicado ou devolvido, mas com a resposta perdida | Mesma chave, webhook ou ciclo repetem a chamada, que é idempotente. |
| Cobrança criada, mas com a resposta perdida | Preserva a mesma chave e consulta os fatos existentes. Webhook desconhecido lê `GET /payments/:id`; avulso tentado sem aviso usa `POST /payments/lookup` com consumidor/chave originais. Só adota a mesma cobrança após conferir pedido, cobrança, tipo, valor e tentativa registrada. Ausência/404 não autoriza outro débito. |
| Members fora do ar ou resposta perdida depois da entrega | O ciclo repete a mesma operação, e o Members devolve o mesmo recibo. |
| Réplica lenta termina depois de outra | `attempts` é a cerca: só quem tem a reivindicação grava. A exceção é um recibo `completed`, que é verdade no Members em qualquer tentativa. |

## Assinatura: primeiro ciclo e renovações

Cada pagamento da assinatura vira uma linha em `order_cycles`, com o `paymentId` como chave.
Reentrega, com qualquer `x-delivery-id`, não cria outra.

- **Primeiro ciclo.** Exige `VERIFIED_PERIOD`, assim como a renovação. Sem fonte, o produtor
  atual registra `REVIEW_REQUIRED`; captura histórica sem `cycleAccess` também aguarda prova.
  Dinheiro fica confirmado, período `awaiting_period`, sem licença calculada pelo Funnel.
  A confirmação posterior emite apenas `payment.subscription_period_confirmed`.
- **Renovação.** Só entrega com `VERIFIED_PERIOD`. Com `REVIEW_REQUIRED`, o dinheiro fica gravado
  como `awaiting_period`, aparece em `attention` e **não gasta geração**. O evento
  `payment.subscription_period_confirmed` libera a entrega.
- **Ciclo antigo que chega depois de um mais novo** fica registrado, mas não volta a vigência.
- **Assinatura sem `firstPayment` na resposta** (permitido pelo Payments) é reconhecida pelo id.

O Payments conserva `subscriptions.billing_origin`: primeira cobrança factual, plano, intervalo,
proveniência e calendário original imutáveis. A criação/preparação identifica a primeira cobrança;
um GET estrito confirma sua criação e o vínculo. No legado, só preço inicial factual ou recibo
COMPLETED original cruzado com seu pagamento; nunca mínimo/posição do histórico ou contador.
Último dia original permanece último dia; dia numérico apenas se limita em meses curtos.
Limites semiabertos à meia-noite de America/Sao_Paulo são política versionada do Sistema Zero
(`EFI_CIVIL_SP_V1`); a documentação Efí define o dia de cobrança, não esse horário de licença.
Captura tardia não muda os limites. Período VERIFIED antigo não é substituído automaticamente.

Retomada de PAID sem período independe do inbox financeiro e do pai continuar ativo: fila SQL
com recência, SKIP LOCKED e até5 consultas por rodada, sem novo débito ou outro payment.paid.
Conferência administrativa usa a mesma origem. Sem prova, o operador não informa datas livres;
preserva dinheiro, acompanha a dependência e qualifica a origem. Antes de produção, inventariar
legados sem origem recuperável e resolver seu atendimento; não estimar backfill. Pagamento de
ciclo já encerrado precisa da destinação financeira da P1-07, sem deslocar o mês por conveniência.

## Recusa, vencimento e pagamento atrasado

| Situação | Resultado |
|---|---|
| O Payments prova que nada foi criado, cartão avulso recusado, PIX vencido (`payment.expired`/`payment.failed`) ou assinatura encerrada sem pagar (`subscription.canceled`/`expired`) | A cobrança é encerrada e o crédito dos avulsos volta. Se nada mais foi cobrado nem tentado, o pedido vira `canceled` e a família pode comprar de novo. |
| Primeira cobrança da assinatura recusada (`payment.failed` com assinatura) | Não encerra: a operadora ainda pode recuperar. Se for paga depois, entrega. |
| Assinatura já paga e depois cancelada | Fora desta etapa (P1-06). |
| Nenhuma cobrança registrada em 24 h (abandono ou chamada perdida) | `expired`, crédito devolvido e família livre. |
| Dinheiro que chega depois do encerramento | `needs_review`, sem entrega automática. O crédito volta inteiro, mesmo que a devolução estivesse interrompida. |
| Crédito recusado de vez pelo Payments depois de o dinheiro entrar | Os componentes que usam crédito vão para `needs_review`. |

## Estados

| Pedido | Quando |
|---|---|
| `awaiting_payment` | Há financiamento em aberto, **mesmo com outro componente já pago e entregue**. É o que impede uma compra paralela da família. |
| `paid_pending_fulfillment` | Nada em aberto para pagar, mas falta entrega (inclui renovação, `awaiting_dependency` e período em conferência). |
| `fulfilled` | Tudo o que foi pago está entregue. |
| `needs_review` | Snapshot inválido ou alterado, recusa definitiva do Members, dinheiro atrasado, crédito recusado, perfil extra sem o plano do pedido ou vigência inválida. Nunca cobra de novo. Um novo evento não tira o pedido da revisão. |
| `canceled` / `expired` | Nenhum financiamento vale mais. |

A entrega mostrada para cada componente é a da primeira geração ainda não concluída, inclusive a de
uma renovação. Um componente retido não para os outros. Recusa do Members com **409 ou 422** vai
para revisão, e a próxima geração espera. Os demais erros (inclusive 400/404, comuns durante um
deploy) continuam sendo tentados, com espera de até 30 min, e aparecem em `attention` com o erro.

## Rotas

| Rota | Quem chama | Observação |
|---|---|---|
| `POST /api/internal/family-orders/{create,status,select-profiles,attention}` (Funnel) | BFF com `FUNNEL_INTERNAL_TOKEN` | A tela da família é da P1-18. `create` com a mesma chave retoma a compra. `charges[].paymentId` serve para o BFF buscar o PIX. |
| `POST /members/internal/commerce/{fulfillments,profile-selections}` | Funnel, pelo Gateway (HMAC `funnel`) | Ver o guia da entrega. |
| `GET /payments/credit-applications/balance`, `POST /payments/credit-applications`, `POST .../:id/{apply,release}` | Funnel, pelo Gateway | Só aplicação mínima. A emissão é da P1-06/P1-07. |

A escolha posterior dos perfis não cobra nada e aceita renovação em andamento. A porta da P1-02
recebe a **lista de perfis**: precisa confirmar a autoridade e que todos são daquela família.

## Migrations do Funnel

- `0026_silky_doctor_strange`: pedido, componentes, aceites, cobranças, financiamentos e operações.
- `0027_foamy_shen`: `order_cycles`; `cycle_payment_id` nas operações; `attempted_at` nas cobranças;
  `review_reason` nos componentes; crédito `pending`. Refaz duas restrições das tabelas do próprio
  pedido. O financiamento por crédito agora existe antes da reserva, mas só é confirmado com ela.

## Provas

**Coordenação02/12, período canônico:** Payments513/1553 unit/app/http e215/912
SQL; Funnel219/962 contrato/legado e60/460 SQL; probe com três bancos3/65.
1010 testes/3952 asserções verdes nesses conjuntos, sem falhas/skips. O opt-in
business-audience usa seu banco separado no CI canônico. Fonte0034/12eddbefc
passou quatro tipos/sete SQL;0035 e os produtores novos ainda exigem qualificação
remota/rollout. P1-05 não aceita, venda desligada. O quadro abaixo é histórico
da entrega anterior; não substitui esses gates nem as dependências reais.

| Prova | Onde | Resultado local (01/12) |
|---|---|---|
| **Probe da P1-05:** pagamento entregue duas vezes → `{grantCount: 1, sourceTermsPreserved: true, operationStatus: 'completed'}`. Também plano mensal com o aviso real do primeiro ciclo e renovação, ambos repetidos | `packages/funnel/tests/proposta/p1-05.test.ts` | 2/2, 27 verificações (Funnel e Members completo em outro processo, migrations oficiais) |
| Cinco cenários do aceite, assinatura, retomada, recusa, vencimento, compra paralela e integridade, pelo webhook real | `packages/funnel/tests/integration/family-order-postgres.test.ts` | 32/32, 222 verificações (Postgres real) |
| **Contrato com o Payments:** eventos criados pelas classes reais, corpos validados pelos DTOs reais, respostas e origem do pagamento | `packages/funnel/tests/integration/family-order-payments-contract.test.ts` | 6/6, 37 verificações |
| Regras puras | `packages/funnel/tests/unit/family-order-plan.test.ts` | 9/9 |
| Rota interna do pedido | `packages/funnel/tests/unit/family-order-http.test.ts` | 3/3 |
| Fluxo antigo (checkout, assinatura, webhook, troca de plano, instituição) | cinco arquivos em `packages/funnel/tests/integration` | 146/146 |
| Entrega no Members e crédito no Payments | suítes da coordenação | Members 16/16; crédito no guia dela |

Antes da correção, o primeiro ciclo com o aviso real ficava com período nulo (0/1). Depois, cada uma
de 12 proteções foi quebrada de propósito, uma por vez. Uma quebra passou despercebida, e o cenário
foi reforçado. Agora os testes acusam as 12. As provas com banco rodam no GitHub (`ci.yml` e
"Famílias e Escolas — SQL") com `FAMILY_ORDERS_TEST_REQUIRED=1`. Sem as variáveis, elas pulam.

**Dublês rotulados:** família, escolha de perfis e cobertura (P1-02); id da biblioteca (P1-10);
ingresso (P1-16); Payments na borda HTTP (nenhuma cobrança real); e saldo de crédito. O dublê do
Members valida o comando com o schema real e exige a versão seguinte da fonte. No probe atual,
Payments também usa serviços, repositórios e outbox reais em banco descartável;
somente a Efí é simulada. Fonte indisponível, confirmação do mesmo ciclo e renovação
EOM atravessam os três serviços. Família/perfis continuam dublês rotulados. Um
repassador faz o papel do Gateway (injeta o token e o consumer). As rotas reais do Gateway têm teste
de configuração próprio, mas não estão nesse percurso.

## Dependências pendentes

Inventário somente de leitura02/12: staging não tem assinaturas;0033 foi
conferida por hash/carimbo.0034/0035 e suas colunas ainda ausentes, coerente com
runtimef1e anterior às correções de calendário. Produção executava8e24c452 e
tem dois contratos Efí em curso: nenhum traz identidade de origem persistida,
identidade promocional ou recibo de criação atualmente cruzável pelo novo leitor.
Esses totais são candidatos de migração, sem provar ausência de documentação
externa. Recuperar/qualificar a evidência original antes do corte; não escolher
a menor cobrança, usar paidAt/contador, inventar aceite ou criar fonte financeira
para contornar a falta. Nenhum contrato, cobrança ou acesso foi alterado.
Fatos sem dados pessoais: `evidencias/2026-12-02-conferencia-comercial.json`.

| Dep. | Dono | Para quê | Até lá |
|---|---|---|---|
| D5 | P1-02 | Família de quem compra, com `manage_billing` | 503 `P1-02`. |
| D2 | P1-02 | `manage_family` e perfis da própria família | 503 `P1-02`. O Auth já publicou a autoridade (`c16aa05ef`). Pelo registro da P1-02, a troca das portas é um commit dela. |
| D3/D4 | P1-02 | Perfis admitidos e cobertura para a cotação | Sem cobertura, sem pedido. |
| L1 | P1-10 | Id publicado de cada biblioteca | 503 `P1-10`, antes de cobrar ou gravar. |
| W1 | P1-16 | Ocorrência, participação, lotação e preço do ingresso | Oficina recusada na criação. Nas provas, a entrega fica `awaiting_dependency`. |
| C1 | P1-06/P1-07 | Emissão de crédito e razão completo | `issue()` sem rota. Ninguém tem crédito na staging. |
| A1 | P1-21 | Venda ativada | `FAMILY_COMMERCE_ENABLED=false`. |

**Credencial exclusiva, fonte corrigida; implantação pendente:**
`MEMBERS_COMMERCE_DELIVERY_TOKEN` substitui o token geral somente nas duas rotas
de entrega/seleção do Members. Gateway autentica HMAC Funnel, remove qualquer
token/identidade recebidos e injeta o dedicado. Members não aceita token geral,
Bearer, identidade de usuário ou ausência de configuração. Segredo curto/vazio
ou reutilizado em outra finalidade recusa o boot; nenhuma autorização por um
`x-consumer-id` isolado. Sem fallback para INTERNAL_API_TOKEN.

O par foi criado só na staging, sem deploy/reinício. Gateway referencia o segredo
do Members; Auth/Hub/Funnel não o recebem. Manifesto preserva apenas staging;
produção precisa provisionamento próprio no corte. Conferir gates do novo SHA,
binários dos dois serviços e negativas HTTP antes do aceite. Runtime conferido
em f1e2417e6 ainda usa o contrato anterior. Plano e provas:
`2026-12-02-credencial-entrega-comercial-p1-05.md`.

**Fora desta etapa:** telas do checkout e do "pagamento confirmado, liberando acesso" (P1-18);
carência, troca e cancelamento (P1-06); estorno (`payment.refunded`) e crédito recorrente
(P1-06/P1-07); e uma ação para reabrir um pedido em revisão.

## Procedimento: pagamento confirmado sem entrega

1. Consultar `POST /api/internal/family-orders/attention` e percorrer `nextCursor`. Cada pedido traz os componentes, o motivo
   da revisão, a dependência e as operações abertas, com `attempts` e `lastError`.
2. Conferir no log do Funnel: `order.paid_without_delivery`, `family_order.fulfillment_retry`,
   `family_order.resume_failed`, `family_order.credit_refused`, `family_order.payment_not_adopted`
   e `family_order.cycle_error`.
3. **Operação `pending` com `lastError`:** corrigir o serviço. O ciclo retoma com o mesmo
   `operationId` e não duplica licença.
4. **`dependency: payments_period`:** conferir o período no Payments. A confirmação libera a entrega.
5. **`awaiting_dependency`:** esperado para oficina até a P1-16.
6. **`needs_review`:** analisar o motivo. **Nunca** cobrar de novo, regravar o snapshot ou apagar a
   operação. O dinheiro atrasado precisa de decisão: entregar ou devolver.
