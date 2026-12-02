# Primeira cobrança recuperável — correção052/001

**Objetivo:** conservar a assinatura preparada, o pagamento e o financiamento
quando o cartão é recusado ou a resposta fica incerta. Permitir regularização
explícita da mesma cobrança pelo preço que ela efetivamente tem, preservando o
preço contratado das renovações. Nenhum POST automático de ativação/retry.

**Base:** da3bc2b3e +fe7d74e4a, plano comercial familiar e decisão da direção de
não cancelar assinatura recuperável para forçar outra compra. Efí consultada
02/12: https://dev.efipay.com.br/docs/api-cobrancas/assinatura/ (two-step, retry
por charge_id e atualização absoluta de items). Desconto genérico não é prova
de desconto exclusivo no primeiro ciclo; conservar firstChargePricing/ID.

## Decisão e limites

Recusa HTTP400/422 da ativação não prova assinatura encerrada. FAILED, PENDING
ou resultado incerto após24h não autorizam cancelar. Remover os pedidos internos
CONSUMER/system:first-charge-*; não reclassificar histórico. Pedido explícito
já persistido conserva sua origem/autor e pertence ao executor de cancelamento
existente; o setup não cria outro pedido nem disputa sua execução.

Configuração de preço e recebimento são fatos distintos. Observar o dinheiro
pela mesma liquidação canônica mesmo se o GET de assinatura falhar. Para preço,
exigir projeção explícita do mesmo ID/plano/intervalo/status e valor positivo;
campo ausente ou fallback não prova configuração correta nem divergência.
Repetir apenas o PUT absoluto do valor contratado, quando a fonte permite.
Após PUT ou resposta perdida, GET fresco decide se ficou correto. Falha ou
divergência permanece pendente com alerta da equipe; nunca virar cancelamento
financeiro automático. O operador decide eventual cancelamento pelo fluxo
administrativo já autorizado, com autoria verdadeira.

`renewalPriceConfirmed` conserva o significado: configuração verificada E
primeiro pagamento liquidado. Enquanto faltar um deles, trabalho durável
continua. Não confirma configuração por dinheiro recebido, nem recebimento
pela configuração correta. A equipe precisa tratar alertas de preço antes da
próxima cobrança; indisponibilidade da operadora não pode ser escondida como
sucesso ou encerramento. Venda continua desligada.

## 1. Preservação e configuração com prova explícita

Arquivos: FirstChargeSetupService; projeção do gateway/port; fakes e testes de
first-charge-pricing; documentos operacionais. Sem migration prevista.

- [x] RED: HTTP422, FAILED e PENDING após24h não criam cancelamento nem repetem
  preparação/ativação; manter identidades e dinheiro.
- [x] Projeção explícita de configuração separada do calendário/histórico,
  sem fallback de ID e sem converter valor inválido em prova de divergência.
- [x] Liquidação não depende do GET da configuração estar disponível; setup
  reconhece encerramento factual e respeita pedido explícito concorrente.
- [x] Normalizar preço futuro com PUT absoluto e GET posterior, inclusive ACK
  perdido. Divergência/indisponibilidade alerta e conserva pendência.
- [x] Provar retomada após reinício, entrada tardia PAID e reentrega sem outro
  recebimento/período/criação; erro persistente de preço não é sucesso falso.

Unidade1 corrigida no código, sem DDL: RED5/6; PostgreSQL4/29 e regressão SQL
Payments219/941 (21 arquivos), probe Payments/Funnel/Members3/65. Revisão
independente somente leitura não encontrou novos problemas; acrescentada prova
de pedido ADMIN durante o PUT, preservando autor e impedindo confirmação do
setup. Nenhuma chamada financeira real. Gates do novo SHA ainda necessários.
336692137 passou os sete SQL46883296102; tipos46883296230 apontaram TS2769 em
asserção RowList do probe Funnel: corrigida comparando cópias das linhas, sem
cast/supressão. Isso não fecha unidade2, reviews052 ou P1-05.

## 2. Regularização explícita da primeira cobrança

Arquivos: RetrySubscriptionChargeService, ConfirmSubscriptionRetryService,
notificação e repositório de operação. Reutilizar consentimento/execução única
existentes; mudar apenas as cercas que confundem preço cheio e preço da cobrança.

- [x] RED SQL: primeira FAILED de4850, renovação9700, cyclesCompleted0; consentir
  retry da mesma charge, sem nova assinatura. UNKNOWN mantém proibição de repetir
  POST/token; conferência posterior apenas GET, com audit/outbox existentes.
- [x] Usar chargeAmount(chargeId) em todas as cercas de aplicação e SQL. Fonte
  canônica identifica primeira cobrança; contador não concede permissão.
- [x] Para primeira promocional, retry só com preço futuro confirmado na fonte.
  Sem período original vigente/prova/consentimento/autoridade, nenhum POST.
- [x] Provar duas abas, resposta perdida, valor/família/período divergentes e
  cancelamento concorrente; regressão de renovação comum continua verde.

Unidade2: RED SQL21/2→GREEN34/130, incluindo duas abas, sete projeções inválidas,
mudanças de preço/cancelamento/vencimento após consentimento e confirmação SQL
por GET depois de ACK perdido. Regressão SQL completa232/978 (21 arquivos) e
aplicação/unit/HTTP524/1616 sem falhas/skips. Revisão independente somente leitura
sem achados. Sem DDL nem chamada financeira real. Unidade1 publicada ec5f1377d;
esta unidade ainda precisa seu SHA, gates e qualificação de implantação.
Probe posterior Payments/Funnel/Members3/65 verde e exit0. ec5f1377d passou sete
SQL46885121044; tipos46885121072 financeiro/identidade/aprendizagem verdes,
interfaces em execução na consulta. CI geral não aprovado.

## 3. Revisão e gates

- [ ] Revisão independente, correções pela root, testes dirigidos e regressão
  pertinente. Tipos/build/CI pesados só no GitHub, sem bypass.
- [ ] Registrar source SHA e gates separadamente de rollout/aceite; P1-05 segue
  em andamento com P1-02/P1-03, credencial específica de entrega e legados.

P1-02 permanece com a outra sessão até entrega formal. Não assumir P1-06/P1-18
inteiras nem publicar UI/oferta por esta correção. Nenhuma API financeira real,
seed comercial, cobrança ou mudança em produção.
