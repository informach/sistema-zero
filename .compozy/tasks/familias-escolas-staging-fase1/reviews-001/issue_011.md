---
status: resolved
file: packages/payments/src/application/create-subscription/create-subscription.service.ts
line: 120
severity: high
author: codex
provider_ref:
---

# Issue011: mesma captura financia crédito de troca e estorno integral

## Review Comment

O ciclo pago que alimenta o crédito da troca não possui reserva financeira na captura. A correção009 mantém corretamente o pagamentoPAID durante EXECUTING/PENDING/UNKNOWN do refund, mas o leitor de billing ainda oferece esse ciclo como fonte de crédito. No sentido inverso, depois de financiar desconto na primeira cobrança da assinatura nova, a captura antiga continua integralmente estornável.

Filtrar a leitura não resolve a concorrência: a troca pode obter cotação, o estorno reservar a captura, e a criação da assinatura consumir a cotação anterior. O mesmo agregadoPayment/CAS precisa arbitrar ambas as decisões antes dos efeitos externos. A fonte não pode financiar crédito e devolver integralmente a mesma quantia. Resultado de rede desconhecido conserva reserva; crédito aplicado não pode ser liberado apenas porque a assinatura foi criada ou cancelada.

## Triage

- Decision: `VALID`
- Notes: Integração do fluxo legado de troca com o estorno integral, não construção da razão parcial geral daP1-07. Três reproduções de comportamento: refundUNKNOWN antes da troca, crédito aplicado antes do refund e refund durante criação da assinatura alvo. Teste `packages/payments/tests/application/plan-change-credit-review009.test.ts`:0pass/3fail,4asserts,80ms emBun1.3.11, antes de alterar código produtivo. O arquivo mantém009 no nome por ter surgido na revisão independente daquela correção; esta issue registra a causa distinta de conservação da captura.


## Implementation (em verificação)

- Arbitragem no mesmo `PaymentAggregate`/CAS: reserva de crédito sem efeito `RESERVED`,
  execução exclusiva `EXECUTING`, observação `UNKNOWN`/`APPLIED` e liberação com prova.
  Estorno preempta apenas reserva sem execução; crédito não consome captura com refund
  reservado, mesmo quando ainda PAID. Metadata malformada falha fechada.
- Usa o comando existente de criação de assinatura, com fonte tipada e despacho congelado.
  Sem RPC adicional ou razão parcial genérica. Fonte, consumidor, conta, e-mail autenticado,
  lead, hash/chave, valor/período e UUID do destino ficam vinculados. A geração do destino e
  executionId cercam start/observação/liberação para impedir executor C1 de alterar C2.
- Destino local durável antes de efeitos, provas antes de preparar/ativar cartão, repetição
  recupera a mesma identidade e nunca reenvia ativação desconhecida. Worker/autosetup de troca
  sem fonte não pode prosseguir. Campo de crédito reservado não é injetável via metadata.
- Billing conserva paidCycle/paidPeriod e acrescenta fundingBusy; Funnel manda a fonte e
  distingue 409 comprovadamente anterior à criação. Admin mostra crédito em uso, explica
  a ordem inversa de desfazimento e não transforma recusa CREDIT_IN_USE em falso estorno pendente.
- Crédito já iniciado só libera após destino encerrado e cobrança devolvida ou terminal sem
  débito, com IDs/valor observados no provedor. UNPAID, timeout e cancelamento somente da
  assinatura não liberam. Liberação da origem + reserva de refund no mesmo save CAS.

## Validation evidence (execução serial pelo root; global ainda pendente)

- RED original: `packages/payments`, `bun test tests/application/plan-change-credit-review009.test.ts`:
  0 pass / 3 fail / 4 asserts. Registro original identificado em
  `.tmp/review-19-lotes/testes/red-011-credit-refund.log` no workspace principal.
- Primeira execução após cerca: Payments 12 pass / 0 fail / 38 asserts.
- Funnel arquivo completo após preservar 409: 40 pass / 0 fail / 281 asserts.
- SQL real `bun test tests/db/outbox-atomicity.test.ts -t review011`: repetição ociosa
  3 pass / 0 fail / 11 asserts. Primeira execução teve timeout no beforeEach/TRUNCATE
  antes do primeiro caso e foi preservada; nenhum aumento de timeout aplicado.
- RED de geração, anterior à correção: `-t review011-generation`, 0 pass / 3 fail /
  6 asserts. Captura C1 iniciava/liberava/observava C2. Corrigida identidade imutável
  de geração nos métodos e consumidores; aguarda nova execução.
- Adicionados casos de titularidade com e-mail da conta versus pagador, metadata malformada,
  worker sem fonte e UI de crédito em uso. Aguardar execução atual, revisão e gates globais
  antes de classificar resolved. Status permanece valid.


### Revisões adicionais e ordem de implantação

- RED do perdedor de start CAS: `-t review011-start-race`, 0 pass / 1 fail / 2 asserts.
  Antes da correção, a resposta marcava `paymentCreation=not_started` embora outro executor
  do mesmo comando já tivesse autoridade. Agora consulta a execução do comando e mantém
  resultado incerto. O perdedor conserva sua geração/lease original e não observa/libera
  a vencedora. Aguardar verde atual dessa alteração.
- Sessão raiz confirmou rodada anterior: 18 casos de crédito / 54 asserts, Admin 2 / 12 e
  arquivo SQL completo 15 / 60, todos sem falha. A mudança de start exige repetição focada.
- Implantar **Payments antes de Funnel** para o novo contrato de captura. Payments novo
  rejeita a troca reduzida identificada por planChangeId quando o consumidor antigo não
  envia fonte; Funnel novo não deve operar diante de Payments antigo que ignore a fonte.
- Leitura autorizada da sessão raiz encontrou zero linhas em `funil.plan_changes` na staging;
  não foi criado backfill hipotético. Capturas históricas continuam com seu recibo/período.


### Rascunho local sem efeito financeiro

- RED `-t 'reserva sem efeito'`: 0 pass / 1 fail / 4 asserts. Após refund preemptar
  a reserva durante createPlan, o alvo local permanecia PENDING sem provedor.
- Agora fecha somente alvo PENDING sem provider/charge/ciclos cuja geração está
  RELEASED/BEFORE_TARGET_EXECUTION, conferindo fonte, consumidor, conta, troca, lead,
  destino e chave. Usa cancelamento local CONSUMER/system:plan-change-not-created,
  sem afirmar observação de cancelamento externo. O executor perdedor do mesmo comando
  não encerra o alvo do vencedor.
- RED SQL worker: 0 pass / 1 fail / 1 assert, 402 ms. O seletor excluía todos os alvos
  sem providerId; portanto o crash entre preempção e fechamento não era recuperado.
  A seleção existente ganhou exclusivamente o ramo com a prova liberada da geração,
  atual ou histórica. UUID é validado antes do cast; histórico não-array não quebra
  jsonb_array_elements. O helper revalida antes do save CAS. Mantém índice e lease existentes.
- Caso SQL ampliado garante que RESERVED não entra no worker, histórico malformado não
  quebra a query e limpeza histórica de C1 preserva C2 RESERVED. Caso de aplicação
  comprova retomada do fechamento após interrupção. Aguardar greens atuais.
- Hipótese adicional de erro anterior a start foi ajustada ao contrato real Efí:
  EfiGatewayError não é DomainError e não recebe marcador not_started. Não foi registrada
  como bug produtivo; teste usa a classe real e exige resposta financeira incerta.


## Verificação financeira final — código congelado

A sessão raiz executou serialmente os arquivos atuais, após cercas de geração, classificação
start-race, fechamento local e seleção do worker. Todos passaram:

- Crédito/troca: **21 testes, 70 asserts** — `final-011-all.log`.
- Estorno durável: **10 testes, 33 asserts** — `final-009-after011.log`.
- Configuração da primeira cobrança: **8 testes, 54 asserts** — `final-first-charge-after011.log`.
- Funnel, arquivo completo de troca: **40 testes, 281 asserts** — `final-002-003-011-funnel.log`.
- Admin React, incluindo recusa tipada e conciliação: **2 testes, 12 asserts** —
  `final-009-011-admin-closed.log`.
- PostgreSQL real, arquivo completo: **16 testes, 70 asserts** — `final-financial-sql-all.log`.
  Inclui CAS nos dois sentidos, reserva desconhecida, preempção, worker sem provedor,
  histórico protegido e limpeza de C1 com C2 preservada.

Logs em `C:/Users/tocha/projects/sistema-zero/.tmp/review-19-lotes/testes/`.
Nenhuma chamada real de dinheiro; execuções coordenadas pela sessão raiz. Código financeiro
congelado. Status continua `valid` até revisão/gates globais: estes verdes não são declaração
sobre CI, build global, publicação ou deploy. Nenhum commit/push pelo agente.


## Fechamento da correção pela sessão principal

A reprodução, a regressão local e a revisão das integrações confirmam a correção deste achado. O conjunto financeiro final e seus resultados estão em `docs/familias-e-escolas/revisao-staging-fase1/evidencias.json`. A [conferência de tipos dos 14 pacotes afetados](https://github.com/informach/sistema-zero/actions/runs/46306415376), no SHA `dac9c0929c029b59bc2f0bd9d808ae2d648b4e4b`, concluiu os quatro grupos com sucesso.

Estado `resolved` refere-se ao achado de código e às provas descritas. CI global e implantação permanecem gates separados; consultar o workflow canônico antes de liberar a base. As notas `valid` acima registram momentos anteriores da revisão.


## Integração com o calendário financeiro

O CI 46304683598 mostrou que a comparação exata do calendário ainda não declarava o campo fundingBusy da projeção 011. O contrato foi conferido: captura verificada sem estorno/crédito reservado retorna false. O teste preserva toEqual integral, incluindo período e valor, e declara fundingBusy:false. Arquivo SQL completo: 9 testes, zero falhas, 21 verificações; log .tmp/ci-fix011-subscription-billing.log no checkout da revisão. Não altera o prazo de acesso nem a implementação financeira.
