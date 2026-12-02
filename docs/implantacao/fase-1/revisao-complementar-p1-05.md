# P1-05 — repasse das correções à coordenação

Decisão confirmada pela direção em02/12: a coordenação termina todos os ajustes
da P1-05. A implementadora segue para P1-09 pelo repasse específico. O commit
local6bfa7a7f4 permanece preservado e não será integrado inteiro. Funnel0028 da
coordenação já foi publicada; sua alternativa local não pode substituí-la.

## Regras vinculantes e estado conferido

- Tentativa com resultado UNKNOWN não expira só por24h nem libera dinheiro ou
  nova cobrança.045001/002 corrigidas na staging.
- Assinatura com primeira cobrança recusada continua recuperável: não cancelar
  para forçar outra compra.045003 corrigida e avulsos bloqueados no retry.
- Primeiro período só com fonte canônica Payments. O Funnel já conserva
  awaiting_period, sem paidAt+interval.045004 permanece aberta no produtor.
- Snapshot bruto inválido impede crédito/despacho;045005 corrigida. Não reabrir
  como novo achado o hash após normalização, também já corrigido.

## Achados adicionais confirmados por leitura independente

Base:2d0bb8b62, comparada com6bfa7a7f4. Nenhum teste do commit local foi tomado
como aprovação das regras acima; não houve cobrança ou operação remota.

| Pendência | Evidência no código atual | Correção pertencente à coordenação |
|---|---|---|
| Avulso pago depende de um webhook que pode chegar a DEAD | `payments/.../webhook-delivery-worker.ts` preserva retries de ciclos, não todos os avulsos; `checkout-components::resumeOrders` não consulta a cobrança registrada | Reconciliação por leitura canônica, correlacionada e agendada; sem recriar cobrança nem inventar paidAt/período |
| Dinheiro confirmado com crédito pendente não aparece no alerta | `family-order/store::attention` exige componente funded ou operação/ciclo já criado | Incluir financiamento monetário confirmado do próprio componente há mais de5min, mesmo com crédito ainda pendente |
| ErroHTTP genérico de crédito vira recusa financeira definitiva | `gatewayCredits` usa o leitor genérico;409/404/400 podem encerrar pedido | Classificar somente códigos financeiros próprios422/CREDIT_NOT_AVAILABLE e409/CREDIT_APPLICATION_CONFLICT; demais resultados continuam indisponíveis/incertos; correlacionar recibos |
| Crédito retido continua na retomada automática | `holdCredit` não altera pending/reserved; `creditDue` volta a selecionar | Suspensão operacional durável, sem afirmar saldo aplicado/liberado, visível para revisão e fora da retomada automática |
| Recuperação financeira lenta segura entregas já financiadas | `runCycle` faz resumeOrders antes de reivindicar entregas; ciclo único aguarda todas as chamadas | Entregas elegíveis primeiro e orçamento limitado/fair de recuperação externa |
| Ciclo pago já coberto desaparece da decisão operacional | `planOperations` ignora endsAt<=coveredUntil e não registra destinação | Classificar e exibir ciclo sem entrega incremental, sem criar prazo ou devolução automática e sem invalidar componente que de fato recebeu parte |
| Primeiros100 alertas ocultam os seguintes | `attention` limita100, sem cursor no consumidor | Paginação determinística ponta a ponta e prova100+1, sem perder casos antigos ou novos |

## Aproveitamento seletivo

Podem orientar o trabalho os testes, o leitor específico de crédito, o estado
retido, os alertas e a leitura de pagamento do commit suspenso, após adaptação e
novas provas. Não transplantar reconcile que cancela assinatura, staleCharges
que expira tentativa ou checkCharge que inventa paidAt com newDate(). Não usar
o store local que volta a calcular primeiro período. O adaptador de família não
será misturado às correções financeiras; sua integração depende da P1-02 real.

A coordenação reproduz e corrige cada causa; nenhuma pendência volta à
implementadora. Necessidade de DDL exige próximo avanço oficial coordenado,
nunca edição da0028 publicada. P1-05 permanece aberta e a venda desativada.
