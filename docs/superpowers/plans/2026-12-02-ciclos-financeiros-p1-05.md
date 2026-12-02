# Retomada financeira sem bloquear entregas P1-05

**Objetivo:** indisponibilidade do Payments não suspende a fila de entregas já
financiadas; os mesmos pedidos com falha não ocupam todas as rodadas.
**Especificação:** revisao-complementar-p1-05.md, recuperação financeira lenta.
**Execução:** inline pela coordenação, executing-plans e verificação dirigida.
**Stack:** Bun1.3.11, TypeScript, Drizzle/PostgreSQL. Sem nova dependência ou DDL.

## Decisões e interfaces

runCycle(limit=50) passa a cuidar somente de entregas, com leases/SKIP LOCKED
existentes. runFinancialCycle() retoma expirações nunca executadas e até5
créditos. Ambos são métodos reais usados pelo timer, cada um com seu controle
de execução independente; iniciar entrega antes da retomada a cada tick não
significa esperar a conclusão de uma fila para a outra começar.

claimCreditDue({cutoff,now,limit}) seleciona candidatos sob FOR UPDATE SKIP
LOCKED, ordena updated_at/id e atualiza updated_at na mesma transação antes
de sair. Atualização registra tentativa de retomada, não desfecho financeiro
nem autorização de repetição de cobrança. Erro de RPC não deixa a primeira
página permanentemente na frente; demais pedidos avançam nas rodadas seguintes.

Nenhum HTTP sob lock. Revisão/snapshot inválido continuam excluídos; cada
liquidação relê o pedido. RPCs reais usam timeout10s do Gateway. Lote5 limita
as chamadas encadeadas e mantém o trabalho separado das entregas. UNKNOWN
continua cercado pela idempotência financeira durável, sem expiração por tempo.

## Implementação e provas

- [x] RED SQL: seis famílias com intenção de crédito e dependência fora do ar;
  duas rodadas no mesmo instante devem tentar os seis sem repetir os primeiros.
  A primeira rodada tem teto5; nenhuma cobrança criada ou financiamento
  confirmado. Antes da correção, runCycle repete os mesmos seis nas duas.
- [x] Em store.ts substituir creditDue por claimCreditDue, transação breve,
  predicados existentes e desempate UUID; atualizar recência antes do RPC.
- [x] Em checkout-components.ts separar runFinancialCycle de runCycle. Retomada
  financeira retorna o número de créditos selecionados; entregas mantêm retorno
  de operações reivindicadas. Adaptar consumidores de teste que simulam ambas
  as rodadas, sem conservar método produtivo usado só por teste.
- [x] Criar cycle-runner.ts com a função familyOrderCycleTick(orders,log):
  () => void. Mantém duas flags, agenda runCycle primeiro e runFinancialCycle
  em seguida, sem await entre filas; finally libera somente sua própria fila.
  wiring.ts usa essa função no timer30s existente, conservando unref/started.
- [x] Unitário com promessas controladas: financeiro pendente não impede entrega
  inicial nem rodada posterior de entrega; ticks não sobrepõem a mesma fila;
  falha de uma fila registra log e permite retomar sem interromper a outra.
- [x] SQL prova reivindicação concorrente sem repetir candidatos, suspensão em
  revisão preservada e nenhum pedido perdido após falha. Rodar regressão do
  pedido e das rotas/checkout legado, Biome/diff e revisão do delta.
- [ ] Publicar somente staging; qualificar tipos/SQL do SHA no GitHub. Sem
  cobrança real, ativação de venda, produção ou aceite completo P1-05.

RED0/1 reproduzido; SQL48/369 e contratos/filas152/646, sem falhas/skips.
Revisão independente somente leitura sem novos bloqueadores; Biome/diff limpos.
