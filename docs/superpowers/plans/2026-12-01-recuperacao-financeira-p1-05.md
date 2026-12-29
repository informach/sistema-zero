# Recuperação financeira da compra — ajustes da coordenação

**Objetivo:** nenhuma resposta perdida, expiração ou retomada pode gerar outra
cobrança, liberar crédito indevidamente ou inventar um período recorrente.
Escopo: reviews045, entrega20e404b01 e os produtores financeiros usados por ela.
Oferta comercial permanece desativada; esta unidade não aprova P1-05/P1-06.

## 1. Cerca durável antes de iniciar execução financeira

Reutilizar o ledger de idempotência do Payments; não criar um cache paralelo.
Acrescentar fase de execução explícita: nova reserva é `unstarted`, e a request
deve reivindicar `started` por CAS de consumidor/chave/dono/hash/lease ainda
válida antes de processar criação. Estado antigo sem fase é desconhecido,
nunca prova de não execução. Reservas `started` e recibos COMPLETED não são
reciclados ou apagados por TTL. TTL só permite recuperar reserva explicitamente
não iniciada. Release continua cercado e só é chamado quando o caso de uso
comprova que não houve efeito. Falha antes da reivindicação não chama provedor.

- [x] Registrar avanço Payments0032 via gerador oficial; somente coluna/check
  próprios, sem alterar migrations publicadas. Conferir remoto antes de gerar.
- [x] SQL RED: reserva iniciada com ACK perdido permanece após TTL/cleanup;
  outra request não inicia segunda execução. Reserva não iniciada expirada pode
  ser retomada; dono antigo não reivindica/conclui/libera a nova.
- [x] Os serviços de pagamento e assinatura reivindicam antes do processamento,
  preservando hash e resultado exatos no recibo. Caso histórico com agregado já
  existente e sem recibo não permite chamar o provedor novamente: exige leitura
  canônica/reconciliação, sem inventar o requestHash original.
- [x] Provar com serviço real e ledger SQL: provedor chamado uma vez depois de
  resposta perdida; conclusão não duplica após limpeza/expiração; comando
  divergente conflita; falha comprovadamente anterior ao efeito pode repetir.
- [x] Resultado desconhecido permanece observável para reconciliação. Não
  afirmar inexistência pelo tempo decorrido. Documentar resolução por fato
  canônico; nunca liberar chave para tentar novamente sem essa prova.

## 2. Pedido incerto e recusa inicial recuperável

- [x] Provar RED da expiração atual após tentativa desconhecida. staleOrders e
  closeUncharged só encerram intenção nunca executada ou definitivamente
  encerrada na fonte; manter trava familiar e crédito em UNKNOWN.
- [x] Persistir o impedimento da recusa inicial junto do despacho. Retomada não
  avança aos avulsos até pagamento/recuperação canônicos; não cancelar uma
  assinatura recuperável para forçar outra compra. Avanço Funnel0028 coordenado
  separadamente, gerado sobre0027 atual.
- [ ] Provas SQL de retry imediato após recusa, recuperação paga, UNKNOWN
  além de24h, evento tardio e disputa entre expiração/dispatch/financiamento.

## 3. Integridade antes de reservar ou cobrar

- [x] Snapshot inválido sempre põe pedido em revisão, mesmo não financiado.
- [x] Retomada reconfere estado/snapshot antes de reservar crédito ou despachar;
  claim do despacho não aprova um pedido inválido/encerrado. Sem HTTP sob lock.
- [x] RED com pedido interrompido antes da cobrança e snapshot adulterado:
  nenhuma chamada financeira é feita e nenhum crédito é aplicado.

## 4. Período inicial canônico

A documentação oficial Efí ancora a recorrência na criação da primeira
cobrança, incluindo regra própria de último dia; captura tardia não demonstra
nova âncora. Fonte: https://dev.efipay.com.br/docs/api-cobrancas/assinatura/.

- [x] Remover cálculo `paidAt + interval` do Funnel como prova financeira.
  Pagamento sem período fica `awaiting_period`, sem licença recorrente falsa.
- [x] Inspecionar o produtor Payments existente e registrar primeiro período
  com identidade da captura e origem da âncora/regra. Preferir o mecanismo
  canônico de ciclos já existente. Nenhuma API financeira real nos testes.
- [x] Provar captura atrasada, último dia, fevereiro bissexto, limite exato e
  passagem à renovação seguinte. Não fechar a issue004 sem fonte real.

**Avanço confirmado:**0032/0028 oficiais; execução financeira56/162,
regressão30/87 e SQL9/38; pedido SQL34/240; consumidor/contrato14/75; probe
Funnel+Members2/30 com ausência de período seguida de confirmação explícita.
Reviews independentes limpas dos deltas. Hash confere JSON persistido, antes
de normalização trim; RED reproduziu adulteração que antes passava. Não é
prova do provedor financeiro real nem aceite de oferta.

**Diretriz da004, implementada na fonte em02/12:** persistir no Payments a
identidade da primeira cobrança e âncora factual vinculada à assinatura,
intervalo observado e versão de calendário. GET Efí fornece history.created_at;
paidAt/createdAt do agregado/contador local não provam essa âncora. Resolver
todos os ciclos desde a âncora original (inclusive último dia e fevereiro),
sem somar iterativamente a partir do ciclo anterior. Informação divergente ou
ausente deve conservar dinheiro PAID e período REVIEW_REQUIRED. Atualizar
criação/notificação/retry/recovery/confirmação sem novo débito. Migrar somente
por avanço oficial reservado e provas adversariais; nenhum backfill estimado.

## Verificação e implantação

02/12: plano complementar2026-12-02-periodo-original-assinatura-p1-05.md
registra produtor e retomada com0034/0035 geradas,1010 testes/3952 asserções
locais verdes e probe de três bancos reais. Fonte12eddbefc qualificada em
tipos/SQL; novo corte ainda precisa gates/rollout.045004 permanece pending
somente nessa qualificação, sem aceite da P1-05. reviews052 registra o setup
antigo que cancela recusa/24h e será corrigido pela própria coordenação.

### Diagnóstico factual045004, confirmado02/12 (sem implementação do produtor)

O resolvedor atual soma o intervalo a cada createdAt de cobrança. Reprodução
local executada com a função real,0pass/2fail: origem28/02/2027 deveria terminar
31/03, mas retorna28/03; origem29/01 seguida de cobrança28/02 deveria terminar
29/03, mas retorna28/03. Casos inteiramente sintéticos, nenhuma chamada Efí.
Regra de referência: documentação oficial de assinatura já citada acima.

Normal createSubscription não persiste a primeiraID, embora a resposta a
exponha; registerFirstCharge hoje exige firstChargePricing. Separar identidade
universal da cobrança inicial do preço promocional. Notificação não pode usar
cyclesCompleted para decidir INITIAL_CAPTURE: fora de ordem não prova início.
PAID/NULL inicial hoje não é aceito pela conferência, que exige REVIEW_REQUIRED;
criar um caminho cercado de conferência desse fato, sem reemitir pagamento.

Para parte dos legados há prova de criação na própria idempotency_keys.COMPLETED:
response.id/consumerId/providerSubscriptionId e firstPayment.id originais.
Uma leitura readonly pode cruzar esses campos com a chave da assinatura e o
Payment.subscriptionId/providerPaymentId. Não usar reserve/complete para obter
ou inventar esse recibo. firstChargePricing.ID também é referência factual.
Sem prova explícita, não escolher mínimo/posição do history ou contador local.

Parser estrito deve exigir subscription_id explícito e plan.interval/plan_id
compatíveis. O mapper atual usa fallbackId e descarta intervalo observado;
manter parsing tolerante de outros usos separado da prova financeira. Histórico
só localiza a primeiraID já provada e a cobrança corrente, sem decidir a origem.

Persistir âncora imutável com identidades, criação observada, intervalo, fuso,
versão de calendário e proveniência. Resolver limites diretamente da âncora,
inclusive último dia/dia numérico/bissexto e meia-noite de São Paulo. Mesmo
resolvedor em criação, notificação, retry, recovery e confirmação; fonte
ausente/divergente mantém dinheiro confirmado e período pendente. Não converter
VERIFIED legado automaticamente. A próxima migration Payments ainda NÃO está
reservada/gerada;0033 pertence somente à recusa de crédito já publicada.

Context7 Drizzle/Postgres e documentação oficial Efí consultados antes de
alterar fluxo financeiro. Provas dirigidas/SQL em banco próprio; tipos, suites
globais e browser no GitHub. Read-only review independente do delta final.
Publicar somente na staging, sem cobrança/produção. Confirmar o SHA realmente
implantado e os gates antes do aceite. Root executa todos os ajustes.
