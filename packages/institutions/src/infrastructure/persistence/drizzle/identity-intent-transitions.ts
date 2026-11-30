import { and, eq, ne, sql } from 'drizzle-orm'
import type { IdentityIntent } from '../../../domain/identity-sync'
import { identityIntents } from './schema'
import type { Transaction } from './tenant'

/** A fonte canônica e seu tombstone são gravados juntos, sem alterar outras fontes. */
export async function endIdentityIntents(
  tx: Transaction,
  kind: IdentityIntent['entityKind'],
  entityId: string,
): Promise<void> {
  await tx
    .update(identityIntents)
    .set({
      state: 'ended',
      version: sql`${identityIntents.version} + 1`,
      nextAttemptAt: sql`now()`,
      updatedAt: sql`now()`,
    })
    .where(
      and(
        eq(identityIntents.entityKind, kind),
        eq(identityIntents.entityId, entityId),
        ne(identityIntents.state, 'ended'),
      ),
    )
}
