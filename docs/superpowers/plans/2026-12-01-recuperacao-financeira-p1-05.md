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

- [ ] Registrar avanço Payments0032 via gerador oficial; somente coluna/check
  próprios, sem alterar migrations publicadas. Conferir remoto antes de gerar.
- [ ] SQL RED: reserva iniciada com ACK perdido permanece após TTL/cleanup;
  outra request não inicia segunda execução. Reserva não iniciada expirada pode
  ser retomada; dono antigo não reivindica/conclui/libera a nova.
- [ ] Os serviços de pagamento e assinatura reivindicam antes do processamento,
  preservando hash e resultado exatos no recibo. Caso histórico com agregado já
  existente e sem recibo não permite chamar o provedor novamente: exige leitura
  canônica/reconciliação, sem inventar o requestHash original.
- [ ] Provar com serviço real e ledger SQL: provedor chamado uma vez depois de
  resposta perdida; conclusão não duplica após limpeza/expiração; comando
  divergente conflita; falha comprovadamente anterior ao efeito pode repetir.
- [ ] Resultado desconhecido permanece observável para reconciliação. Não
  afirmar inexistência pelo tempo decorrido. Documentar resolução por fato
  canônico; nunca liberar chave para tentar novamente sem essa prova.

## 2. Pedido incerto e recusa inicial recuperável

- [ ] Provar RED da expiração atual após tentativa desconhecida. staleOrders e
  closeUncharged só encerram intenção nunca executada ou definitivamente
  encerrada na fonte; manter trava familiar e crédito em UNKNOWN.
- [ ] Persistir o impedimento da recusa inicial junto do despacho. Retomada não
  avança aos avulsos até pagamento/recuperação canônicos; não cancelar uma
  assinatura recuperável para forçar outra compra. Avanço Funnel0028 coordenado
  separadamente, gerado sobre0027 atual.
- [ ] Provas SQL de retry imediato após recusa, recuperação paga, UNKNOWN
  além de24h, evento tardio e disputa entre expiração/dispatch/financiamento.

## 3. Integridade antes de reservar ou cobrar

- [ ] Snapshot inválido sempre põe pedido em revisão, mesmo não financiado.
- [ ] Retomada reconfere estado/snapshot antes de reservar crédito ou despachar;
  claim do despacho não aprova um pedido inválido/encerrado. Sem HTTP sob lock.
- [ ] RED com pedido interrompido antes da cobrança e snapshot adulterado:
  nenhuma chamada financeira é feita e nenhum crédito é aplicado.

## 4. Período inicial canônico

A documentação oficial Efí ancora a recorrência na criação da primeira
cobrança, incluindo regra própria de último dia; captura tardia não demonstra
nova âncora. Fonte: https://dev.efipay.com.br/docs/api-cobrancas/assinatura/.

- [ ] Remover cálculo `paidAt + interval` do Funnel como prova financeira.
  Pagamento sem período fica `awaiting_period`, sem licença recorrente falsa.
- [ ] Inspecionar o produtor Payments existente e registrar primeiro período
  com identidade da captura e origem da âncora/regra. Preferir o mecanismo
  canônico de ciclos já existente. Nenhuma API financeira real nos testes.
- [ ] Provar captura atrasada, último dia, fevereiro bissexto, limite exato e
  passagem à renovação seguinte. Não fechar a issue004 sem fonte real.

## Verificação e implantação

Context7 Drizzle/Postgres e documentação oficial Efí consultados antes de
alterar fluxo financeiro. Provas dirigidas/SQL em banco próprio; tipos, suites
globais e browser no GitHub. Read-only review independente do delta final.
Publicar somente na staging, sem cobrança/produção. Confirmar o SHA realmente
implantado e os gates antes do aceite. Root executa todos os ajustes.
