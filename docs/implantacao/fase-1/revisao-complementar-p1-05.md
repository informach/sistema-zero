# P1-05 — repasse das correções à coordenação

Decisão confirmada pela direção em02/12: a coordenação termina todos os ajustes
da P1-05. A implementadora segue para P1-09 pelo repasse específico. O commit
local6bfa7a7f4 permanece preservado e não será integrado inteiro. Funnel0028 da
coordenação já foi publicada; sua alternativa local não pode substituí-la.

## Crédito: correção local e qualificação pendente (02/12)

Itens alerta/créditoHTTP/retenção da tabela abaixo foram corrigidos no código:
recibos exigem operação/conta/pedido/valor/ID; errosHTTP genéricos preservam a
incerteza; revisão suspende a retomada automática sem inventar saldo liberado;
pagamento confirmado do próprio componente aparece no alerta após5min mesmo
com crédito pendente. Erro tardio não desfaz aplicação concluída.

A revisão do delta encontrou mais um P1: a recusa422 antiga não era durável no
Payments. Saldo4.000, outra reserva1.000, pedido5.000: A recebe recusa atrasada;
após liberar a outra reserva, B aceita a mesma operação. A poderia encerrar o
pedido e afirmar released sem liberar a reserva de B. Reproduzido no Payments
real (RED5pass/1fail). Correção na fonte: mesma credit_applications registra
refused permanente, sem lançamento/reserva, sob locks operação→conta; só após
COMMIT emite422/CREDIT_RESERVATION_REFUSED. Replay não troca a decisão após
saldo subir, reinício ou dez anos; outra tupla conflita. Nenhum ledger paralelo.

Consumidor reconhece apenas esse novo código; CREDIT_NOT_AVAILABLE antigo e
201/refused são incertos. Encerramento local exige pending sem aplicação e sem
cobrança tentada, grava crédito e pedido na mesma transação, inclusive depois
de expiração sem efeito financeiro. Uma reserva observada nunca é apagada por
essa operação. Payments0033_purple_sway amplia somente o CHECK, gerada pelo
script oficial;0028/0032 preservadas. Plano contém implantação e rollback.

Provas locais: Funnel SQL45/314, Payments SQL7/35, contratos/regressão Funnel
148/633 e HTTP Payments93/337:293 testes/1319 asserções, sem falhas ou skips.
Uma segunda reprodução RED1pass/1fail mostrou revisão falsa após expiração,
corrigida pela transação única. Biome/diff limpos. Tipos, SQL remotos e rollout
do novo SHA ainda pendentes. Não significa conclusão P1-05 nem ativação da venda.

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
| ErroHTTP genérico de crédito vira recusa financeira definitiva | Na base revisada, `gatewayCredits` usa o leitor genérico;409/404/400 podem encerrar pedido | Corrigido no código: somente422/CREDIT_RESERVATION_REFUSED durável e409/CREDIT_APPLICATION_CONFLICT; demais resultados permanecem incertos; recibos correlacionados. Código antigo não é prova |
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
