import type { FamilyProfileRequestReference } from '@sistemazero/core/profile-admission/requests'
import { and, eq } from 'drizzle-orm'
import { ProfileCreationConflictError } from '../../../domain/profile/profile.errors'
import type { Database } from './db'
import { closedProfileRequests } from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Caller holds profile:actor and account row, shared with negative resolution. */
export async function assertProfileRequestOpen(
  tx: Transaction,
  userId: string,
  ref: FamilyProfileRequestReference,
) {
  const [closed] = await tx
    .select({ requestId: closedProfileRequests.requestId })
    .from(closedProfileRequests)
    .where(
      and(
        eq(closedProfileRequests.userId, userId),
        eq(closedProfileRequests.kind, ref.kind),
        eq(closedProfileRequests.requestId, ref.requestId),
      ),
    )
    .limit(1)
  if (closed) throw new ProfileCreationConflictError()
}
