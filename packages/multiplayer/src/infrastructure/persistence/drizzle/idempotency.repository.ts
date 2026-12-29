import { and, eq } from 'drizzle-orm'
import { idempotencyKeys } from './schema'
import type { RoomTransaction } from './transaction'

export type IdempotencyLookup =
  | { kind: 'new' }
  | { kind: 'replay'; roomId: string; responseStatus: number }
  | { kind: 'conflict' }

/**
 * Chave de idempotência dentro da MESMA transação da sala: um reenvio (timeout, duplo clique)
 * devolve a resposta já gravada e nunca cria segunda sala. Só guarda hashes, nunca a chave.
 */
export class IdempotencyRepository {
  constructor(private readonly context: RoomTransaction) {}

  async lookup(input: {
    actorId: string
    operation: string
    keyHash: string
    payloadHash: string
    now: Date
  }): Promise<IdempotencyLookup> {
    const c = this.context
    c.assertActive()
    const [row] = await c.db
      .select()
      .from(idempotencyKeys)
      .where(
        and(
          eq(idempotencyKeys.actorId, input.actorId),
          eq(idempotencyKeys.operation, input.operation),
          eq(idempotencyKeys.keyHash, input.keyHash),
        ),
      )
      .for('update')
    if (!row) return { kind: 'new' }
    if (row.expiresAt <= input.now) {
      await c.db
        .delete(idempotencyKeys)
        .where(
          and(
            eq(idempotencyKeys.actorId, input.actorId),
            eq(idempotencyKeys.operation, input.operation),
            eq(idempotencyKeys.keyHash, input.keyHash),
          ),
        )
      return { kind: 'new' }
    }
    if (row.payloadHash !== input.payloadHash) return { kind: 'conflict' }
    if (row.status !== 'complete' || !row.resultRoomId || row.responseStatus === null)
      throw new Error('Chave de idempotência pendente dentro de uma transação serializada.')
    return { kind: 'replay', roomId: row.resultRoomId, responseStatus: row.responseStatus }
  }

  async complete(input: {
    actorId: string
    operation: string
    keyHash: string
    payloadHash: string
    roomId: string
    responseStatus: number
    now: Date
    expiresAt: Date
  }) {
    this.context.assertRoom(input.roomId)
    await this.context.db.insert(idempotencyKeys).values({
      actorId: input.actorId,
      operation: input.operation,
      keyHash: input.keyHash,
      payloadHash: input.payloadHash,
      resultRoomId: input.roomId,
      status: 'complete',
      responseStatus: input.responseStatus,
      createdAt: input.now,
      expiresAt: input.expiresAt,
    })
  }
}
