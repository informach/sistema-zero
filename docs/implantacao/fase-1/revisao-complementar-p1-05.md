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
corrigida pela transação única. Biome/diff limpos. Publicado17ae7af32;
tipos46841446522 aprovou quatro grupos, SQL46841447131 aprovou Funnel/Payments
e mais quatro serviços. Members falhou por fixture de linhagem que enumera
até202 e recebeu203 da P1-09. CI global desse SHA foi substituído na fila;
runtime Railway consultado ainda d560c24. Não afirmar implantação nem aceite
integrado; P1-02 aguarda entrega externa. P1-05/venda continuam abertas/desligadas.

## Alertas: paginação integral corrigida no código (02/12)

Store, serviço e rota interna agora retornam orders/nextCursor, até100 por
página, ordenados por created_at/id. A posição mantém os seis microssegundos
do SQL, sem Date/offset; não depende do caso anterior continuar na fila.
Cursor/limite são estritos e a autenticação interna continua obrigatória.
Fila viva: reiniciar a primeira página mostra novos casos anteriores à posição.
P1-18 deve consumir nextCursor; a rota interna ainda não é uma tela comercial.

Funnel0029_sweet_squadron_supreme, gerada, cria somente o índice da ordem.
RED SQL0/1 reproduziu o limite escondido. GREEN47/337 e contratos149/637.
Revisão encontrou ano0000 aceito pelo schema, recusado pelo Postgres:
RED0/1; schema restringido e GREEN dirigido2/24, incluindo100+1 com timestamp
igual e remoção do último caso da página anterior. Sem falhas/skips; tipos/SQL
remotos e rollout do novo delta ainda pendentes. Demais achados continuam abertos.

## Regras vinculantes e estado conferido

**02/12 — sete achados complementares com correção no código.** A leitura de
avulso pago sem aviso usa POST /payments/lookup, publicado7ba5c3510, com HMAC
e consumidor/chave originais. O Funnel consulta fora da TX, correlaciona
identidade/valor/BRL/paidAt e reutiliza adoção/financiamento/entrega existentes.
Ausência, erro ou divergência preservam UNKNOWN. Não há nova cobrança/cancelamento
ou paidAt inventado. Lote5, recência sob SKIP LOCKED e terceira fila independente
de crédito/entrega; Funnel0030_brief_eddie_brock gerada somente para o índice.

RED SQL0/1; GREEN SQL59/450 (inclui resposta perdida, crédito, webhook concorrente,
origem/valor/data divergentes e claims3+3), contratos112/484 e legado107/478:
278 testes,1412 asserções, zero falhas/skips. Revisão independente sem achados.
Produtor7ba aprovou sete SQL46862475626 e quatro tipos46862475699. O consumidor
novo ainda precisa publicação/tipos/SQL/CI/rollout.045004 do produtor de período
inicial e o aceite real P1-02/P1-03 permanecem abertos; P1-05 não está concluída.

Ciclos sem entrega incremental corrigidos no código02/12: registro verificado
com componente recorrente financiado e sem operação própria aparece após5min,
com paymentId/paidAt/período/componentIds e requires_review. Não se presume
"já coberto" pela maior data final de outra operação; lacunas e entregas
pendentes impedem essa conclusão. O DTO somente descreve o fato persistido.
Não muda fulfilled, revisões dos componentes, vigência, licença, crédito ou
estorno; a destinação financeira real é da P1-07. Sem ACK fictício, o caso
continua visível. RED0/1→SQL49/384 e contratos152/646, sem falhas/skips;
revisão independente sem achados. Novo SHA ainda precisa tipos/SQL/rollout.

Retomada financeira também corrigida no código02/12: timer com filas separadas
para entrega e crédito; runFinancialCycle seleciona até5 créditos, marca recência
na transação SKIP LOCKED e chama Payments depois do commit. Erro não ocupa sempre
os primeiros lugares; recência não autoriza novo débito nem libera UNKNOWN.
RED0/1 e GREEN48/369; contratos+fila152/646. Prova SQL3+3 concorrente sem
duplicação e promessas controladas com financeiro pendente/entrega avançando.
Revisão sem novos achados. Próximo SHA ainda aguarda tipos/SQL/CI/implantação.

- Tentativa com resultado UNKNOWN não expira só por24h nem libera dinheiro ou
  nova cobrança.045001/002 corrigidas na staging.
- Assinatura com primeira cobrança recusada continua recuperável: não cancelar
  para forçar outra compra.045003 corrigida e avulsos bloqueados no retry.
- Primeiro período só com fonte canônica Payments.045004 tem produtor e retomada
  corrigidos,1010/3952 locais verdes; falta qualificação remota/rollout. O Funnel
  conserva awaiting_period sem paidAt+interval. reviews052/001 é pendência distinta
  do setup promocional antigo; root corrige a seguir, P1-05 continua em andamento.
- Snapshot bruto inválido impede crédito/despacho;045005 corrigida. Não reabrir
  como novo achado o hash após normalização, também já corrigido.

## Achados adicionais confirmados por leitura independente

Base:2d0bb8b62, comparada com6bfa7a7f4. Nenhum teste do commit local foi tomado
como aprovação das regras acima; não houve cobrança ou operação remota.

| Pendência | Evidência no código atual | Correção pertencente à coordenação |
|---|---|---|
| Avulso pago depende de um webhook que pode chegar a DEAD | `payments/.../webhook-delivery-worker.ts` preserva retries de ciclos, não todos os avulsos; a base de `checkout-components::resumeOrders` não consultava a cobrança registrada | Corrigido no código: lookup canônico por consumidor/chave, correlação, adoção da mesma cobrança se resposta perdida, lote5 justo e fila independente. Sem recriar cobrança/data; ausência/erro preservam UNKNOWN. Qualificação remota do consumidor pendente |
| Dinheiro confirmado com crédito pendente não aparece no alerta | `family-order/store::attention` exige componente funded ou operação/ciclo já criado | Incluir financiamento monetário confirmado do próprio componente há mais de5min, mesmo com crédito ainda pendente |
| ErroHTTP genérico de crédito vira recusa financeira definitiva | Na base revisada, `gatewayCredits` usa o leitor genérico;409/404/400 podem encerrar pedido | Corrigido no código: somente422/CREDIT_RESERVATION_REFUSED durável e409/CREDIT_APPLICATION_CONFLICT; demais resultados permanecem incertos; recibos correlacionados. Código antigo não é prova |
| Crédito retido continua na retomada automática | `holdCredit` não altera pending/reserved; `creditDue` volta a selecionar | Suspensão operacional durável, sem afirmar saldo aplicado/liberado, visível para revisão e fora da retomada automática |
| Recuperação financeira lenta segura entregas já financiadas | Na base revisada, `runCycle` aguarda resumeOrders antes de entregar | Corrigido no código: filas independentes no timer, teto5 de crédito e reivindicação/recência SQL por rodada; próximo SHA aguarda qualificação remota |
| Ciclo pago sem entrega incremental desaparece da decisão operacional | Na base revisada, `planOperations` ignora endsAt<=coveredUntil | Corrigido no código: alerta/DTO por ciclo e componente sem operação, sem presumir cobertura ou alterar outros direitos; destinação monetária real permanece P1-07 |
| Primeiros100 alertas ocultam os seguintes | Na base revisada, `attention` limita100 sem cursor | Corrigido no código: paginação created_at/id com precisão SQL6, serviço/HTTP/consumidores e prova100+1; próximo SHA aguarda qualificação remota |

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
