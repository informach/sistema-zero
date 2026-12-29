import { randomUUID } from 'node:crypto'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { and, asc, eq, isNull, lte, or, type SQL, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { z } from 'zod'
import type {
  ProfileAdmissionFailure,
  ProfileAdmissionJob,
  ProfileAdmissionRepository,
} from '../../../domain/ports/profile-admission-repository.port'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import { profileHasGuardianHistory } from './guardian-authority-state'
import { readLearnerStorageProvenance } from './learner-storage-provenance'
import { profileAdmissions, profiles, users } from './schema'

// PostgreSQL FOR UPDATE OF accepts a relation alias, never a schema-qualified name.
const claimAdmissions = alias(profileAdmissions, 'admission_claim')

// Revisão do C3: o mesmo formato de UUID do Members e da borda (`IdentityUuidSchema`). O `z.uuid()`
// estrito (versão e variante) recusava ids válidos no Postgres e derrubava o claim inteiro.
const InstitutionSchema = z.strictObject({
  institutionId: IdentityUuidSchema,
  registrationId: IdentityUuidSchema,
  authCreatedAtUTC6: z.iso.datetime({ precision: 6 }),
})
const JobSchema = z
  .strictObject({
    profileId: IdentityUuidSchema,
    accountUserId: IdentityUuidSchema,
    leaseId: IdentityUuidSchema,
    attempts: z.number().int().positive(),
    authCreatedAtUTC6: z.iso.datetime({ precision: 6 }).optional(),
    institution: InstitutionSchema.optional(),
    originUnavailable: z.literal(true).optional(),
  })
  .refine((job) => !(job.institution && job.originUnavailable), 'Origem do job ambígua.')
const OwnerSchema = z.strictObject({
  profileId: IdentityUuidSchema,
  accountUserId: IdentityUuidSchema,
})
const FailureSchema = z.enum([
  'MEMBERS_UNAVAILABLE',
  'JOURNEY_NOT_READY',
  'ORIGIN_UNAVAILABLE',
  'INSTITUTIONAL_ROUTE_REQUIRED',
])
const DateSchema = z.date()

function capturedDate(input: Date): Date {
  return new Date(DateSchema.parse(input).getTime())
}

function claimDates(nowInput: Date, leaseInput: Date) {
  const now = capturedDate(nowInput)
  const leaseUntil = capturedDate(leaseInput)
  if (leaseUntil <= now) throw new Error('Admission lease must end after its claim')
  return { now, leaseUntil }
}

/** Only local Auth locks. No Members RPC or cross-database coordination occurs in this adapter. */
export class DrizzleProfileAdmissionRepository implements ProfileAdmissionRepository {
  constructor(private readonly db: Database) {}

  claimPending(nowInput: Date, leaseInput: Date, limitInput: number) {
    const { now, leaseUntil } = claimDates(nowInput, leaseInput)
    const limit = z.number().int().min(1).max(50).parse(limitInput)
    return this.claim(now, leaseUntil, limit)
  }

  async claimProfile(
    profileId: string,
    accountUserId: string,
    nowInput: Date,
    leaseInput: Date,
  ): Promise<ProfileAdmissionJob | null> {
    const owner = OwnerSchema.parse({ profileId, accountUserId })
    const { now, leaseUntil } = claimDates(nowInput, leaseInput)
    const [job] = await this.claim(
      now,
      leaseUntil,
      1,
      and(
        eq(claimAdmissions.profileId, owner.profileId),
        eq(claimAdmissions.accountUserId, owner.accountUserId),
      ),
    )
    return job ?? null
  }

  private async claim(now: Date, leaseUntil: Date, limit: number, ownerFilter?: SQL) {
    const claimed = await this.db.transaction(async (tx) => {
      const candidates = await tx
        .select({ profileId: claimAdmissions.profileId })
        .from(claimAdmissions)
        .innerJoin(profiles, eq(profiles.id, claimAdmissions.profileId))
        .innerJoin(users, eq(users.id, profiles.accountUserId))
        .where(
          and(
            eq(claimAdmissions.status, 'pending'),
            eq(profiles.status, 'active'),
            eq(profiles.admissionState, 'pending'),
            isNull(profiles.custodyKind),
            isNull(claimAdmissions.currentAttemptId),
            sql`not ${profileHasGuardianHistory()}`,
            activeAccountPredicate(),
            eq(claimAdmissions.accountUserId, profiles.accountUserId),
            lte(claimAdmissions.nextAttemptAt, now),
            or(isNull(claimAdmissions.leaseUntil), lte(claimAdmissions.leaseUntil, now)),
            ownerFilter,
          ),
        )
        .orderBy(asc(claimAdmissions.nextAttemptAt), asc(claimAdmissions.profileId))
        .limit(limit)
        .for('update', { of: claimAdmissions, skipLocked: true })
      const jobs: ProfileAdmissionJob[] = []
      for (const candidate of candidates) {
        const [claimed] = await tx
          .update(profileAdmissions)
          .set({
            leaseId: randomUUID(),
            leaseUntil,
            attempts: sql`${profileAdmissions.attempts} + 1`,
            updatedAt: now,
          })
          .where(eq(profileAdmissions.profileId, candidate.profileId))
          .returning({
            profileId: profileAdmissions.profileId,
            accountUserId: profileAdmissions.accountUserId,
            leaseId: profileAdmissions.leaseId,
            attempts: profileAdmissions.attempts,
          })
        jobs.push(JobSchema.parse(claimed))
      }
      return jobs
    })
    // Revisão do C3: a origem é lida por job, depois do claim confirmado e fora da transação dele.
    // Uma origem que não abre (leitura, esquema) marca só aquele job; antes, a exceção desfazia o
    // lote e o mesmo job voltava primeiro para sempre, parando a admissão de todas as famílias.
    const jobs: ProfileAdmissionJob[] = []
    for (const job of claimed) jobs.push(await this.classify(job))
    return jobs
  }

  /**
   * C3: o perfil que veio da escola (`take_provisional`) leva a origem da matrícula original e o
   * nascimento do perfil, os mesmos fatos que a sessão do crachá e o estudo leem. A admissão dele
   * nunca vai pela materialização da conta. Sem a origem, o job volta marcado e o worker reagenda.
   */
  private async classify(job: ProfileAdmissionJob): Promise<ProfileAdmissionJob> {
    try {
      const provenance = await readLearnerStorageProvenance(
        this.db,
        job.profileId,
        job.accountUserId,
        async () => {},
      )
      const identity = provenance.identity
      return JobSchema.parse(
        identity.kind === 'learner_profile' && identity.creatorAccountSnapshotId === null
          ? {
              ...job,
              institution: {
                institutionId: identity.provenance.institutionId,
                registrationId: identity.provenance.registrationId,
                authCreatedAtUTC6: provenance.authCreatedAtUTC6,
              },
            }
          : { ...job, authCreatedAtUTC6: provenance.authCreatedAtUTC6 },
      )
    } catch {
      return JobSchema.parse({ ...job, originUnavailable: true })
    }
  }

  async complete(jobInput: ProfileAdmissionJob, nowInput: Date) {
    const job = JobSchema.parse(jobInput)
    if (job.originUnavailable) throw new Error('Admission origin was not read for this job')
    const now = capturedDate(nowInput)
    return this.db.transaction(async (tx): Promise<'ready' | 'cancelled' | 'lost'> => {
      // Same local order as create/prepareDeletion; the user row also excludes physical deletion.
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${job.accountUserId}`}, 0))`,
      )
      const [account] = await tx
        .select({ status: users.status })
        .from(users)
        .where(and(eq(users.id, job.accountUserId), activeAccountPredicate()))
        .for('update')
      const [profile] = await tx
        .select({ profile: profiles, hasGuardianHistory: profileHasGuardianHistory() })
        .from(profiles)
        .where(eq(profiles.id, job.profileId))
        .for('update')
      const [current] = await tx
        .select()
        .from(profileAdmissions)
        .where(eq(profileAdmissions.profileId, job.profileId))
        .for('update')
      if (
        !profile ||
        !current ||
        profile.profile.accountUserId !== job.accountUserId ||
        profile.profile.admissionState !== 'pending' ||
        profile.profile.custodyKind !== null ||
        profile.hasGuardianHistory ||
        current.accountUserId !== job.accountUserId ||
        current.currentAttemptId !== null ||
        current.status !== 'pending' ||
        current.leaseId !== job.leaseId
      )
        return 'lost'
      const ready = account?.status === 'active' && profile.profile.status === 'active'
      if (ready) {
        await tx
          .update(profiles)
          .set({ admissionState: 'ready', updatedAt: now })
          .where(eq(profiles.id, job.profileId))
      }
      await tx
        .update(profileAdmissions)
        .set({
          status: ready ? 'completed' : 'cancelled',
          completedAt: now,
          leaseId: null,
          leaseUntil: null,
          lastErrorCode: null,
          updatedAt: now,
        })
        .where(eq(profileAdmissions.profileId, job.profileId))
      return ready ? 'ready' : 'cancelled'
    })
  }

  async retry(
    jobInput: ProfileAdmissionJob,
    nowInput: Date,
    nextInput: Date,
    failureInput: ProfileAdmissionFailure,
  ): Promise<boolean> {
    const job = JobSchema.parse(jobInput)
    const now = capturedDate(nowInput)
    const nextAttemptAt = capturedDate(nextInput)
    const lastErrorCode = FailureSchema.parse(failureInput)
    if (nextAttemptAt < now) throw new Error('Admission retry cannot precede its failure')
    const rows = await this.db
      .update(profileAdmissions)
      .set({ nextAttemptAt, lastErrorCode, leaseId: null, leaseUntil: null, updatedAt: now })
      .where(
        and(
          eq(profileAdmissions.profileId, job.profileId),
          eq(profileAdmissions.accountUserId, job.accountUserId),
          eq(profileAdmissions.status, 'pending'),
          eq(profileAdmissions.leaseId, job.leaseId),
        ),
      )
      .returning({ id: profileAdmissions.profileId })
    return rows.length === 1
  }
}
