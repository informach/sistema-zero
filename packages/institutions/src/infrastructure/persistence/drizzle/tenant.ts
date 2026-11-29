import { sql } from 'drizzle-orm'
import type { Database } from './db'

/** O espaço de UMA instituição (as políticas filtram pelo `app.institution_id`). */
export const TENANT_ROLE = 'institutions_tenant'
/** A equipe do Sistema Zero (o Admin): vê todas as instituições. */
export const STAFF_ROLE = 'institutions_staff'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

export class InvalidInstitutionIdError extends Error {
  constructor() {
    super('Instituição inválida')
    this.name = 'InvalidInstitutionIdError'
  }
}

/**
 * ⚠️⚠️ A ÚNICA porta para ler ou gravar dados de uma instituição pelo lado dela. Abre uma
 * transação, marca a instituição (`set_config(..., true)`: vale só nesta transação) e entra no
 * papel `institutions_tenant` (`SET LOCAL ROLE`). As políticas de linha do banco recusam qualquer
 * linha de outra instituição, também para gravar. A transação devolve a conexão sem o papel e sem a
 * marca (os dois são locais), então o pool nunca fica "preso" numa instituição.
 *
 * Nenhuma chamada HTTP dentro de `fn`: segura conexão e trava enquanto o outro serviço responde.
 */
export async function withInstitution<T>(
  db: Database,
  institutionId: string,
  fn: (tx: Transaction) => Promise<T>,
): Promise<T> {
  if (!UUID.test(institutionId)) throw new InvalidInstitutionIdError()
  return db.transaction(async (tx) => {
    await tx.execute(sql`select set_config('app.institution_id', ${institutionId}, true)`)
    await tx.execute(sql.raw(`set local role ${TENANT_ROLE}`))
    return fn(tx)
  })
}

/**
 * A porta da equipe do Sistema Zero (Admin): transação no papel `institutions_staff`, que vê
 * todas as instituições. Fora das duas portas, o dono das tabelas não vê nada (FORCE ROW LEVEL
 * SECURITY), a não ser que a conexão seja de superusuário.
 */
export async function withStaff<T>(db: Database, fn: (tx: Transaction) => Promise<T>): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.execute(sql.raw(`set local role ${STAFF_ROLE}`))
    return fn(tx)
  })
}
