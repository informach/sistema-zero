import {
  type FamilyProfileReservationCommand,
  FamilyProfileReservationCommandSchema,
  ProfileCapacityReservationSchema,
} from '@sistemazero/core/profile-admission'
import { sha256Hex } from '@sistemazero/core/security'
import { sql } from 'drizzle-orm'
import {
  ProfileCapacityConflictError,
  ProfileCapacityUnavailableError,
} from '../../../domain/access-rights/profile-capacity.errors'
import type { ProfileCapacityRepository } from '../../../domain/ports/profile-capacity-repository.port'
import { finish, lockSource, replay } from './access-source-ledger'
import type { Database } from './db'
import { allocateProfileInSource } from './profile-allocation-state'

function currentWindow(start: Date, end: Date, validUntil: Date | null = null) {
  if (
    !Number.isFinite(start.getTime()) ||
    !Number.isFinite(end.getTime()) ||
    end < start ||
    (validUntil !== null && !Number.isFinite(validUntil.getTime())) ||
    end.getTime() >= Math.min(start.getTime() + 2000, validUntil?.getTime() ?? Infinity)
  )
    throw new ProfileCapacityUnavailableError()
}
function transientSqlFailure(cause: unknown): boolean {
  const seen = new Set<unknown>()
  while (cause && typeof cause === 'object' && !seen.has(cause)) {
    seen.add(cause)
    if ('code' in cause && (cause.code === '55P03' || cause.code === '57014')) return true
    cause = 'cause' in cause ? cause.cause : null
  }
  return false
}

/** Private provisioning boundary; Auth must supply current custody from its durable admission. */
export class DrizzleProfileCapacityRepository implements ProfileCapacityRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async reserve(input: FamilyProfileReservationCommand) {
    const command = FamilyProfileReservationCommandSchema.parse(input),
      custody = command.learner.custody
    // Refine also runs at runtime; this guard keeps the supported custody explicit for TypeScript.
    if (custody.kind !== 'family_account') throw new ProfileCapacityUnavailableError()
    const startedAt = this.clock(),
      hash = sha256Hex(JSON.stringify({ kind: 'profile_admission_reservation', command }))
    currentWindow(startedAt, this.clock())
    try {
      return await this.db.transaction(async (tx) => {
        await tx.execute(sql`select set_config('lock_timeout', '2000ms', true)`)
        const prior = await replay(
          tx,
          command.operationId,
          hash,
          () =>
            new ProfileCapacityConflictError(
              'PROFILE_RESERVATION_CONFLICT',
              'Esta operação já foi usada com outro comando.',
            ),
        )
        await lockSource(tx, command.source)
        const now = this.clock()
        currentWindow(startedAt, now)
        const allocation = await allocateProfileInSource(
          tx,
          {
            operationId: command.operationId,
            allocationId: command.allocationId,
            source: command.source,
            profileId: command.learner.profileId,
          },
          now,
          { familyId: custody.familyId, replayVersion: prior?.version ?? null },
        )
        if (!prior) await finish(tx, command.operationId, hash, 1, now)
        currentWindow(startedAt, this.clock(), allocation.validUntil)
        return ProfileCapacityReservationSchema.parse({
          operationId: command.operationId,
          allocationId: command.allocationId,
          profileId: command.learner.profileId,
          source: command.source,
          allocationVersion: prior?.version ?? 1,
          status: 'reserved',
        })
      })
    } catch (cause) {
      if (transientSqlFailure(cause)) throw new ProfileCapacityUnavailableError()
      throw cause
    }
  }
}
