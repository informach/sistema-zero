# P1-05 — recusa financeira, suspensão e alerta de crédito

**Objetivo:** erro de transporte nunca prova recusa financeira; crédito em revisão
não é repetido automaticamente nem desaparece do acompanhamento após pagamento.
**Especificação:** revisão complementar P1-05, itens créditoHTTP/revisão/alerta;
propostas comercial/técnica e regra vinculante de preservar dinheiro incerto.
**Execução:** coordenação inline; diagnóstico por reprodução, no-workarounds,
executing-plans e verificação dirigida antes de publicação.
**Stack:** Bun1.3.11, TypeScript, Drizzle/PostgreSQL; sem nova dependência.
**Migração:** Payments0033_purple_sway, gerada pelo script oficial; somente
ampliação do CHECK de credit_applications para a decisão negativa refused.

## Decisão de domínio

CreditApplication é a verdade financeira. A revisão do componente já é a verdade
operacional: qualquer componente dependente de crédito com reviewReason exige
decisão humana antes de retomar a aplicação compartilhada do pedido. Reusar
esse estado persistido, sem interpretar prefixos/textos nem inventar estado de
saldo. Não criar outro ledger ou um held que perca pending/reserved/applied.

Somente422/CREDIT_RESERVATION_REFUSED e409/CREDIT_APPLICATION_CONFLICT são
recusas próprias. CREDIT_NOT_AVAILABLE do produtor anterior é incerto: a
recusa não era persistida e a mesma operação podia reservar após saldo subir.
A revisão reproduziu esse defeito no banco real (5pass/1fail). A correção é
na fonte: a mesma credit_applications registra refused sem débito/razão nem
reserva; operação→conta é a ordem de locks; replay da mesma tupla nunca muda
a decisão, mesmo depois de liberar outro saldo. Tupla divergente conflita.
A transação confirma antes de emitir o novo erro422. O registro é permanente,
não entra no saldo reservado nem pode sofrer apply/release ou virar recibo201.

Somente a recusa durável permite encerrar a intenção: creditReservationRefused
confirma sob lock crédito pending, sem aplicação e sem cobrança tentada/registrada,
e grava encerramento e released na mesma transação. Se já expirou sem cobrança,
completa o mesmo encerramento, sem revisão falsa. Caso contrário, manter para
revisão; nunca marcar uma reserva observada como liberada sem recibo do Payments.
Demais4xx, falhas de contrato/rede/5xx são dependência indisponível/incerta.

Recibos precisam corresponder à operação estável, conta, pedido, centavos e ID
da aplicação. Uma resposta estruturalmente válida de outra operação não pode
reservar, aplicar ou liberar o crédito deste pedido. Divergência não é recusa
definitiva nem autoriza outra cobrança. Não usar mensagens arbitrárias do
upstream para justificar cancelamento ou registrar dados sensíveis.

## Arquivos e construção

- `family-order/ports.ts`: CreditRefusedError com motivos canônicos.
- `family-order/gateway-adapters.ts`: leitor exclusivo de recibos/erros de
  crédito, correlação de reserva e de ID nas transições.
- `checkout-components.ts`: correlacionar recibos com o pedido; tratar só a
  recusa canônica como definitiva; impedir retomada do crédito em revisão,
  inclusive após reler uma reserva; cancelamento só com prova durável e guarda
  atômica creditReservationRefused=true.
- `family-order/store.ts`: crédito em revisão fora de creditDue; holdCredit
  conserva a verdade financeira e ignora erro tardio após estado terminal;
  attention inclui dinheiro confirmado do próprio componente ainda pendente.
- Payments: persistência da recusa na operação existente, código próprio após
  commit, bloqueio de transições e leitura positiva; sem ledger paralelo.
- Testes de contrato/adapters e PostgreSQL reais Funnel/Payments. Nenhuma
  alteração em Auth, Members, P1-02, migrations0028/0032 ou commit6bfa7a7f4.

## Implantação e reversão

Manter venda desativada. Consumidor conservador deve rejeitar respostas antigas;
0033 precisa preceder o produtor novo, cujo rollout integral será conferido.
Não retirar refused do CHECK em rollback: preservar a migração e a decisão,
desativar a oferta e reparar o binário. Binário antigo pode emitir201/refused,
que o consumidor recusa por contrato, sem cobrar. Nenhum backfill converte
respostas antigas em prova durável. A migração só amplia estados permitidos,
sem transformar linhas antigas, mas requer a trava curta do ALTER TABLE;
qualificação é feita em banco descartável antes do rollout de staging.

## Provas e aceite deste recorte

- [x] RED:400/404/409/422 genéricos não podem encerrar a intenção/liberar crédito;
  códigos próprios são discriminados por status e código exatos.
- [x] RED: recibos com operação/conta/pedido/centavos/ID divergentes não alteram
  financiamento; falha temporária pode retomar pela mesma operação.
- [x] RED SQL: revisão de crédito persiste, não muda reserved para released e
  não chama apply/release/reserve após ciclo, retry ou webhook repetido.
- [x] RED SQL: dinheiro confirmado com crédito indisponível aparece após5min;
  não alertar componente distinto que apenas espera pagamento.
- [x] Implementar e executar os testes dirigidos e a regressão da compra mista;
  provar ausência de cobrança extra e continuidade das regras045001–005.
- [ ] Revisão do delta, lint/diff; publicar e qualificar tipos/SQL no GitHub.

Revisão independente final sem novos achados;293 testes/1319 asserções locais
sem falhas/skips, Biome e diff limpos. Último item aguarda publicação e remoto.

045004/produtor de período, reconciliação de avisos perdidos, paginação de alertas,
ciclo sem uso e justiça do worker continuam na fila P1-05. Não cancelar assinatura
recuperável, expirar UNKNOWN ou inventar paidAt/período. Sem cobrança real, venda
ativada, produção ou conclusão de P1-05 por este recorte.
