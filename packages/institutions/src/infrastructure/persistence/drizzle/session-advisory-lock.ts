import type { DbConnection } from './db'

/**
 * Executa `work` só se ESTA réplica obtiver o advisory lock `key` (texto + cast `::bigint`, como
 * os ciclos dos outros serviços). Cópia do helper do members (`withSessionAdvisoryLock`, lote 16).
 *
 * Usa lock de SESSÃO numa conexão reservada, não `pg_try_advisory_xact_lock` numa transação
 * "portão": o ciclo da cortesia faz chamadas HTTP (members, auth, Messaging) e a transação aberta
 * ficaria `idle in transaction`, morta pelo `idle_in_transaction_session_timeout` de 30 s do pool
 * (`db.ts`) no meio do ciclo. A conexão reservada fica fora do pool até o `release` e só segura o
 * lock (o trabalho usa o pool normal); se ela cair, o Postgres solta o lock sozinho.
 *
 * Unlock e `release` rodam em todos os caminhos, inclusive quando `work` lança (o erro sobe).
 * Devolve `false` quando outra sessão segura o lock (nada é executado). Duas chamadas na MESMA
 * réplica usam conexões reservadas diferentes, então a segunda também recebe `false`.
 */
export async function withSessionAdvisoryLock(
  sql: DbConnection['sql'],
  key: string,
  work: () => Promise<void>,
): Promise<boolean> {
  const reserved = await sql.reserve()
  try {
    const [row] = await reserved`select pg_try_advisory_lock(${key}::bigint) as locked`
    if (!row?.locked) return false
    try {
      await work()
    } finally {
      await reserved`select pg_advisory_unlock(${key}::bigint)`
    }
    return true
  } finally {
    reserved.release()
  }
}

/**
 * A chave do ciclo da cortesia (lote 16): a contagem do dia, as indicações vencidas, os aceites e
 * as liberações pendentes, a renovação e o "Contar de novo agora". Nenhuma outra trava do monorepo
 * usa este número (conferido com `git grep`).
 */
export const COURTESY_CYCLE_LOCK_KEY = '1616000000000016'

/**
 * A chave do ciclo da sincronização do mural (lote 17): empurrar ao hub as instituições com o
 * pedido pendente. Diferente da do ciclo da cortesia (os dois ciclos rodam ao mesmo tempo sem se
 * esperar). Nenhuma outra trava do monorepo usa este número (conferido com `git grep`).
 */
export const MURAL_SYNC_LOCK_KEY = '1717000000000017'

/**
 * A chave do ciclo da tarefa e do plano (lote 18): gravar o resultado no fim do prazo e das
 * encerradas, e reler o atraso. Diferente das outras duas (os três ciclos rodam ao mesmo tempo sem
 * se esperar). Lock de transação não serve: o ciclo chama o members. Nenhuma outra trava do monorepo
 * usa este número (conferido com `git grep`).
 */
export const ASSIGNMENT_CYCLE_LOCK_KEY = '1818000000000018'

/** Durable identity source deliveries, independent of the content cycles. */
export const IDENTITY_SYNC_LOCK_KEY = '1920000000000001'
