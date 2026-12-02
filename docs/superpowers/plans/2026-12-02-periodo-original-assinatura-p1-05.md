# Período original da assinatura — implementação045004

**Objetivo:** entregar o período inicial e as renovações pelo calendário factual da
primeira cobrança, sem mover a vigência pela captura tardia nem registrar dinheiro
duas vezes. Complementa a seção4 de `2026-12-01-recuperacao-financeira-p1-05.md`.

**Execução:** coordenação, com executing-plans, no checkout próprio. P1-02 continua
reservada à outra sessão. Não chamar APIs financeiras reais, habilitar venda ou
alterar produção. As correções pertencem à P1-05, que permanece em andamento.

## Contrato e decisões

Fonte oficial consultada02/12: https://dev.efipay.com.br/docs/api-cobrancas/assinatura/.
A primeira cobrança identificada pela criação/preparação ancora o dia; último dia
original permanece último dia, dia numérico original apenas se limita em meses
curtos. Não usar posição/mínimo do histórico, contador, data local da assinatura
ou paidAt como origem. `GET /subscription/:id` precisa confirmar ID explícito,
plano, intervalo e criação da cobrança identificada. O parsing tolerante existente
continua separado dessa projeção estrita de prova.

O horário da licença é política do Sistema Zero, não promessa da documentação
Efí: calendário `EFI_CIVIL_SP_V1`, limites semiabertos à meia-noite civil em
America/Sao_Paulo. Cada limite é derivado diretamente do dia original. Não mudar
o helper genérico de meses usado por outros produtos. Data/fuso impossível,
origem ausente ou fonte divergente não gera período verificado.

Uma coluna nullable `subscriptions.billing_origin` conserva identidade e,
quando confirmada, âncora factual imutável. Sem payload de cartão, cliente ou
histórico integral; sem ledger paralelo e sem backfill por estimativa. Fluxo
normal guarda primeiraID independentemente de desconto. Preparação two-step
conserva a gravação anterior ao POST de ativação. Legado só pode obter identidade
do first_charge_pricing factual ou recibo COMPLETED original, cruzado com o
pagamento do mesmo consumidor/assinatura/provedor. Recibo não é reescrito.

Dinheiro e evidência de acesso são independentes. Falha na consulta do calendário
conserva PAID e REVIEW_REQUIRED; confirmação posterior usa o outbox existente
`payment.subscription_period_confirmed`, nunca outro payment.paid, novo débito,
recordPaidCycle ou nota. Período VERIFIED antigo não é sobrescrito automaticamente.
Enriquecimento precisa funcionar após inbox já consumido e reinício, com CAS que
perde para estorno/mudança concorrente. Nenhuma chamada HTTP sob trava SQL.

## 1. Origem e calendário puros, persistência e parsing de fronteira

Arquivos: domínio `subscription/billing-origin.ts`, agregado de assinatura,
schema/repositório Drizzle; mapper/gateway Efí e port; testes unitários e SQL.

- [x] Testes RED do último dia original, dia29 depois de fevereiro, bissexto,
  intervalo maior, UTC/São Paulo, fonte sem ID/plano/datas e origem divergente.
- [x] Tipo e validação estrita de origem com identidades, proveniência, criação
  observada e política versionada; transições null → identidade → calendário,
  sem trocar fatos existentes. Clone defensivo em leitura/snapshot.
- [x] Parser estrito separado exposto pelo mesmo GET já existente. Preservar
  comportamento tolerante para outros consumidores; não promover fallback a prova.
- [x] Reservar próximo avanço Payments no roteiro após fetch; gerar coluna
  nullable pelo script oficial, conferir DDL/snapshot/journal e testar banco próprio.
- [x] Provar save/reload, concorrência de origem igual/divergente e ausência de
  vazamento da origem em views/metadados públicos. Revisão da unidade.

## 2. Produtor completo e conferência sem outro recebimento

Arquivos: criação normal/two-step, novo serviço de resolução e leitor de origem
legada, notification/cycle-payment, retry/recovery/confirm-period, composição,
reconciliação de pagamentos e assinaturas, agregado de pagamento/outbox.

- [x] Persistir primeiraID explícita nos dois caminhos antes de depender do GET.
- [x] Reutilizar uma resolução canônica em todos os produtores de ciclos;
  retirar INITIAL_CAPTURE decidido por cyclesCompleted.
- [x] Confirmar PAID sem período ou REVIEW_REQUIRED por prova fresca. Separar
  enriquecimento da dedupe financeira e não recontar ciclo já pago.
- [x] Retomar pagamentos com período pendente por recência durável/fairness,
  inclusive assinatura cancelada/expirada; reconciliador genérico não pode
  liquidar ciclo recorrente por markPaid ignorando a origem.
- [x] Provar consulta indisponível após pagamento, retomada/reinício, notificação
  duplicada, legado cruzado, captura tardia, estorno concorrente e CAS perdido.
- [x] Revisão independente do delta, correções pela própria coordenação.

## 3. Contrato integrado, gates e entrega

- [x] Probe real Payments → Funnel → Members: aguarda período, confirma, entrega
  uma licença; renovação seguinte e repetição não duplicam direitos/dinheiro.
- [ ] Suítes dirigidas e regressão pertinente local; tipos, SQL e CI globais no
  GitHub, sem compilar tipos/build/browser localmente nem cancelar gates.
- [ ] Atualizar issue045004/roteiro/controles somente com evidência observada;
  registrar rollout e SHA real separadamente de fonte publicada. Sem declarar
  P1-05 aceita com dependências P1-02/P1-03 ainda pendentes.

**Unidade2, fonte preparada02/12:**0035_cultured_epoch gerada somente para carimbo
operacional nullable/índice parcial. Primeira geração local inédita foi descartada
antes de uso/publicação: conferência detectou campo incorreto no predicado;
schema corrigido e artefatos regenerados sobre0034, sem editar DDL/journal.
Snapshot e clock conferidos. Fonte inicial12eddbefc passou quatro tipos46870938325
e sete SQL46870938253; nova unidade ainda requer seus próprios gates e rollout.

Provas finais locais: Payments513/1553 sem SQL +215/912 SQL em20arquivos;
Funnel219/962 contrato/legado +60/460 SQL; probe de três serviços/DBs3/65.
Total1010 testes/3952 asserções sem falhas/skips nesses conjuntos. A suíte
business-audience tem três testes e banco próprio no CI canônico, fora do SQL local citado.
Só Efí/etapas externas rotuladas são dublês no probe; criação, repos/outbox
Payments, webhook/pedido Funnel e concessões Members são reais. Nenhum provedor
financeiro real, bolsa, envio ou produção foi acionado.

Revisão corrigiu formato oficial charge.id/first_execution, legado PAID/NULL no
coordenador, versão anterior à própria autoancoragem e limpeza após erro de filho.
Fonte histórica de primeiro ciclo sem cycleAccess continua coberta por caso SQL
próprio, além do REVIEW_REQUIRED atual. Encerramento por stdin substitui SIGTERM
que não entrega shutdown JS no Windows; três bancos GUID próprios remanescentes
foram conferidos sem sessões e removidos, sem força. Execução posterior limpou o
novo banco. Não limpar namespaces/contas de outras frentes.

**Pendência separada P1-05/reviews052:** FirstChargeSetup ainda cancela por recusa
inicial/24h; é regra anterior a esta unidade e será corrigida pela root a seguir.
P1-05 não está aceita. Inventário/qualificação de legados sem origem, token próprio
da entrega, P1-02/P1-03 e gates/rollout continuam necessários antes da liberação.

## Implantação e reversão

Migration aditiva e nullable, sem transformação de dados. O preDeploy aplica o
avanço antes do novo binário; considerar a trava breve de ALTER TABLE. A coluna
é interna e não altera o contrato de ciclo da Core. Não apagar fatos/origem para
repetir pagamento. Rollback de binário que desconhece a prova não autoriza voltar
a estimar períodos; manter venda fechada e conferir writers antigos antes do corte.

**Estado inicial02/12:** fonte f1e2417e6; tipos46866229618 e sete SQL46866229720
aprovados. CI geral46866229637 ainda em andamento na consulta. Nenhum aceite ou
deploy inferido.

**Unidade1, evidência local02/12:**0034_wide_wither gerada: somente coluna
nullable, snapshot comparado ao0033 sem outro delta, when1796210278493 crescente.
SQL4/16 contra banco GUID exclusivo; regressão/unit90/291. Revisão independente
encontrou dois problemas: fração sem offset escapava para TZ do servidor, e
comandos antigos podiam invalidar a nova origem. Corrigidos com testes; RED
da fração0/1, GREEN em subprocessos UTC/SP/Tóquio, guardas preservam snapshot.
Revisão posterior sem achados remanescentes. Sem APIs reais, backfill ou corte
do resolvedor antigo: a unidade2 ainda é obrigatória para fechar045004.
