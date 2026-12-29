# Recuperação canônica de avulsos — P1-05

Execução inline com executing-plans, pela coordenação. Especificação:
`docs/implantacao/fase-1/revisao-complementar-p1-05.md`, primeiro achado adicional.

## Desenho e alternativas

Consultar somente paymentId resolve aviso perdido, mas não resposta perdida.
Repetir POST de criação depende de um efeito financeiro e não é reconciliação.
A escolha é leitura por consumidor + chave original no repositório canônico
Payments, que já tem findByIdempotencyKey e unicidade correspondente. Consulta
assinada não toca Efí, não cria pagamento e não precisa de ledger/DDL paralelo.

Ausência/404 não prova que uma execução iniciada nunca ocorreu: conservar
UNKNOWN e seu bloqueio. Apenas PAID com paidAt canônico e identidade/valor
correlacionados pode financiar. Assinatura/período inicial seguem na045004.

## Unidade 1 — fonte canônica, sem efeito financeiro

- [x] RED HTTP real Payments: consulta da mesma chave devolve o estado atual
  sem segunda cobrança; outra credencial não enxerga o pagamento. Ausente404,
  sem assinatura401, corpo inválido400. Usar fixtures existentes, sem casts novos.
- [x] GetPaymentService.byIdempotencyKey valida IdempotencyKey existente,
  consulta PaymentRepository.findByIdempotencyKey e reconfere consumerId.
  Reutiliza toPaymentView, sem DTO do provedor nem estado sintético.
- [x] POST /payments/lookup é exclusivamente leitura com HMAC+rate limit já
  existentes; corpo assinado {idempotencyKey}. Registrar rota exata HMAC/resign
  no Gateway, sem JWT/Kids, mantendo criação e consulta por id.
- [x] Prova de banco canônico por consumidor/chave e integração HTTP/Gateway;
  revisão, tipos/SQL remotos/publicação. Sem criar cobranças ou mensagens reais.


Unidade1: RED HTTP0/1, GREEN HTTP94/346, SQL1/4 e Gateway66/848.
Revisão independente limpa. Tipos/SQL remotos/publicação ainda necessários;
este checklist registra o código e suas provas locais, não antecipa gates.

## Unidade 2 — retomada do pedido pelo fato financeiro

- [x] PaymentsPort.lookupOneTime e adaptador usam gateway.postSigned na rota
  nova. Correlacionar consumer=funnel, BRL, id/key buscada, metadata order/charge,
  valor, ausência de assinatura e paidAt real. JSON inválido/erro/mismatch falham
  fechados; nunca newDate() como substituto para paidAt.
- [x] Claim SQL de avulsos tentados pendentes/despachados/encerrados não pagos,
  sob SKIP LOCKED, recência antes do HTTP, teto5 e ordem updated_at/id. Índice
  se necessário por migration oficial seguinte, sem tocar0028/0029 publicadas.
- [x] Leitura fora da TX; adotar mesma cobrança quando resposta se perdeu;
  confirmar por recordPayment existente e entregar pelo ledger existente. Não
  criar/cancelar cobrança nem assinatura. Evento/reconciliação concorrentes são
  idempotentes; pagamento tardio de pedido encerrado permanece em revisão.
- [x] Recuperação monetária não deve bloquear outras filas: fila/timer próprios
  ou agendamento equivalente com flags independentes, preservando crédito e
  entrega. Provar justiça, dois claims disjuntos e leitura lenta sem bloquear
  entrega/crédito. Falhas seguem para alerta sem expor dados do pagamento.
- [x] REDs de aviso perdido e resposta+aviso perdidos; GREEN por rotas reais,
  banco real, confirmação uma vez, falhas/mismatch/404 sem nova cobrança e
  regressões de crédito/recusa/UNKNOWN/período. Registrar evidências e gates.

## Restrições

P1-02 fica com a outra sessão até entrega. Não integrar6bfa7a7f4 inteiro, não
alterar migrations publicadas, não ativar venda ou presumir aceite completo.
Core/Payments/Funnel/Gateway seguem seus contratos e identidade existentes.
Context7 oficial Elysia/Drizzle e código de Payments via Octocode conferidos;
nenhuma mudança na integração Efí nesta fonte de leitura local.

## Qualificação local da unidade2

RED SQL0/1; GREEN SQL59/450, contratos112/484 e legado107/478,278 testes sem
falhas/skips. Revisão independente readonly sem achados. Canonical mapper real
Payments aceito pelo consumidor; confirmação/adopção e webhook concorrentes
conservam uma entrega. Erros/ausência/divergência não iniciam cobrança.
Funnel0030_brief_eddie_brock gerada oficialmente: somente índice parcial
updated_at/id, sem backfill ou mudança de0028/0029. when é relógio e excede0029.

Implantação: Payments lookup e Gateway primeiro; depois Funnel/index/worker.
Produtor antigo404 permanece incerto e não causa nova cobrança. O preDeploy
aplica o índice. Pode haver bloqueio curto de escrita durante CREATE INDEX;
verificar execução no rollout. Rollback do consumidor ignora o índice, sem
reverter fatos financeiros ou apagar recibos. Não rodar DROP em ambiente real
por este checklist; retirada do índice, se necessária, tem migration própria.

Produtor7ba aprovou quatro tipos46862475699 e sete SQL46862475626. Publicação,
tipos/SQL/CI/rollout do consumidor continuam necessários. Este checklist local
não antecipa esses gates.045004 e aceite real P1-02/P1-03 permanecem abertos.
