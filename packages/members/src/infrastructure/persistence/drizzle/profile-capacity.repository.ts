import {
  type CancelFamilyProfileReservationCommand,
  CancelFamilyProfileReservationCommandSchema,
  type FamilyProfileReservationCommand,
  FamilyProfileReservationCommandSchema,
  ProfileCapacityCancellationSchema,
  ProfileCapacityReservationSchema,
} from '@sistemazero/core/profile-admission'
import { sha256Hex } from '@sistemazero/core/security'
import { eq, or, sql } from 'drizzle-orm'
import type { PreparedFamilyDependency } from '../../../domain/access-rights/prepared-family-dependency'
import {
  ProfileCapacityConflictError,
  ProfileCapacityUnavailableError,
} from '../../../domain/access-rights/profile-capacity.errors'
import type { ProfileCapacityRepository } from '../../../domain/ports/profile-capacity-repository.port'
import {
  finish,
  lockAccessOperations,
  lockSource,
  readAccessOperation,
  replay,
} from './access-source-ledger'
import { accessSqlBudget } from './access-sql-budget'
import type { Database } from './db'
import { reconcilePreparedFamilyDependencyOn } from './family-dependency-reconciliation'
import {
  allocateProfileInSource,
  endProfileAllocation,
  lockProfileAllocation,
} from './profile-allocation-state'
import { profileAllocations, profileReservationCancellations } from './schema'
import { transientSqlFailure } from './transient-sql-failure'

function reservationHash(command: FamilyProfileReservationCommand) {
  return sha256Hex(JSON.stringify({ kind: 'profile_admission_reservation', command }))
}
function reservationConflict() {
  return new ProfileCapacityConflictError(
    'PROFILE_RESERVATION_CONFLICT',
    'A operação ou a reserva não corresponde a esta criação.',
  )
}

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
/** Private provisioning boundary; Auth must supply current custody from its durable admission. */
export class DrizzleProfileCapacityRepository implements ProfileCapacityRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async reserve(input: FamilyProfileReservationCommand, dependency?: PreparedFamilyDependency) {
    const command = FamilyProfileReservationCommandSchema.parse(input),
      custody = command.learner.custody
    // Refine also runs at runtime; this guard keeps the supported custody explicit for TypeScript.
    if (custody.kind !== 'family_account') throw new ProfileCapacityUnavailableError()
    const startedAt = dependency ? new Date(dependency.checkedAt) : this.clock(),
      hash = reservationHash(command)
    currentWindow(startedAt, this.clock())
    try {
      return await this.db.transaction(async (tx) => {
        const budget = accessSqlBudget(tx, dependency)
        if (!dependency) await tx.execute(sql`select set_config('lock_timeout', '2000ms', true)`)
        await budget()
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
        await budget()
        await lockSource(tx, command.source)
        await budget()
        const now = dependency?.assertCurrent() ?? this.clock()
        currentWindow(startedAt, now)
        await reconcilePreparedFamilyDependencyOn(tx, command.source, dependency)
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
          dependency,
        )
        await budget()
        if (!prior) await finish(tx, command.operationId, hash, 1, now)
        dependency?.assertCurrent()
        currentWindow(startedAt, this.clock(), allocation.validUntil)
        return ProfileCapacityReservationSchema.parse({
          operationId: command.operationId,
          allocationId: command.allocationId,
          profileId: command.learner.profileId,
          source: command.source,
          allocationVersion: prior?.version ?? 1,
          status: 'reserved',
          checkedAt: startedAt.toISOString(),
          validUntil: new Date(
            Math.min(
              startedAt.getTime() + 2000,
              allocation.validUntil?.getTime() ?? Infinity,
              dependency ? Date.parse(dependency.validUntil) : Infinity,
            ),
          ).toISOString(),
        })
      })
    } catch (cause) {
      if (transientSqlFailure(cause)) throw new ProfileCapacityUnavailableError()
      throw cause
    }
  }

  async cancel(input: CancelFamilyProfileReservationCommand) {
    const command = CancelFamilyProfileReservationCommandSchema.parse(input),
      reservation = command.reservation,
      custody = reservation.learner.custody
    if (custody.kind !== 'family_account') throw new ProfileCapacityUnavailableError()
    const startedAt = this.clock(),
      originalHash = reservationHash(reservation),
      hash = sha256Hex(JSON.stringify({ kind: 'profile_admission_cancellation', command }))
    currentWindow(startedAt, this.clock())
    try {
      return await this.db.transaction(async (tx) => {
        await tx.execute(sql`select set_config('lock_timeout','2000ms',true)`)
        await lockAccessOperations(tx, [command.operationId, reservation.operationId])
        const prior = await replay(tx, command.operationId, hash, reservationConflict)
        const reserved = await readAccessOperation(tx, reservation.operationId)
        if (reserved && reserved.requestHash !== originalHash) throw reservationConflict()
        await lockSource(tx, reservation.source)
        await lockProfileAllocation(tx, reservation.allocationId)
        const now = this.clock()
        currentWindow(startedAt, now)
        const cancellations = await tx
          .select()
          .from(profileReservationCancellations)
          .where(
            or(
              eq(profileReservationCancellations.reservationOperationId, reservation.operationId),
              eq(profileReservationCancellations.allocationId, reservation.allocationId),
            ),
          )
        const existing = cancellations[0]
        if (
          cancellations.length &&
          (cancellations.length !== 1 ||
            existing?.reservationOperationId !== reservation.operationId ||
            existing.allocationId !== reservation.allocationId ||
            existing.reservationHash !== originalHash ||
            existing.cancellationOperationId !== command.operationId)
        )
          throw reservationConflict()
        if (Boolean(prior) !== Boolean(existing) || (prior && prior.version !== 1))
          throw new ProfileCapacityUnavailableError()
        if (!prior) {
          const [allocation] = await tx
            .select()
            .from(profileAllocations)
            .where(eq(profileAllocations.id, reservation.allocationId))
            .for('update')
          if (allocation) {
            if (
              reserved?.resultVersion !== 1 ||
              allocation.sourceKind !== reservation.source.kind ||
              allocation.sourceId !== reservation.source.id ||
              allocation.profileId !== reservation.learner.profileId ||
              allocation.beneficiaryKind !== 'family' ||
              allocation.beneficiaryId !== custody.familyId
            )
              throw reservationConflict()
            if (
              allocation.state === 'active' &&
              !(await endProfileAllocation(tx, allocation.id, allocation.version, now))
            )
              throw new ProfileCapacityUnavailableError()
            if (!['active', 'ended'].includes(allocation.state))
              throw new ProfileCapacityUnavailableError()
          }
          // No reservation receipt is fabricated if cancellation wins before the first RPC.
          await finish(tx, command.operationId, hash, 1, now)
          await tx.insert(profileReservationCancellations).values({
            reservationOperationId: reservation.operationId,
            allocationId: reservation.allocationId,
            reservationHash: originalHash,
            cancellationOperationId: command.operationId,
            cancelledAt: now,
          })
        }
        currentWindow(startedAt, this.clock())
        return ProfileCapacityCancellationSchema.parse({
          operationId: command.operationId,
          reservationOperationId: reservation.operationId,
          allocationId: reservation.allocationId,
          profileId: reservation.learner.profileId,
          source: reservation.source,
          status: 'cancelled',
        })
      })
    } catch (cause) {
      if (transientSqlFailure(cause)) throw new ProfileCapacityUnavailableError()
      throw cause
    }
  }
}
