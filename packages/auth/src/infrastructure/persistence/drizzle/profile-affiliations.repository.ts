import {
  type ProfileAffiliationsRequest,
  ProfileAffiliationsRequestSchema,
  ProfileAffiliationsSnapshotSchema,
} from '@sistemazero/core/support-routing'
import { and, asc, eq, gt, isNull, lt, or, sql } from 'drizzle-orm'
import type { ProfileAffiliationsRepository } from '../../../domain/ports/profile-affiliations.port'
import { ProfileAffiliationsUnavailableError } from '../../../domain/profile/profile-affiliations.errors'
import type { Database } from './db'
import { institutionLinkInForce } from './institution-link.repository'
import { institutionLinks, profiles } from './schema'

/** Lista factual completa; não usa a lista abreviada de vínculos de um JWT. */
export class DrizzleProfileAffiliationsRepository implements ProfileAffiliationsRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  async read(input: ProfileAffiliationsRequest) {
    const request = ProfileAffiliationsRequestSchema.parse(input),
      started = this.clock().getTime()
    if (!Number.isFinite(started)) throw new ProfileAffiliationsUnavailableError()
    let deadline = started + 2_000,
      last = started
    const assertCurrent = () => {
      const now = this.clock().getTime()
      if (!Number.isFinite(now) || now < last || now >= deadline)
        throw new ProfileAffiliationsUnavailableError()
      last = now
      return now
    }
    try {
      const snapshot = await this.db.transaction(
        async (tx) => {
          const now = assertCurrent(),
            at = new Date(started)
          await tx.execute(
            sql`select set_config('statement_timeout',${`${Math.max(1, deadline - now)}ms`},true)`,
          )
          const [profile] = await tx
            .select({ id: profiles.id })
            .from(profiles)
            .where(
              and(
                eq(profiles.id, request.profileId),
                eq(profiles.status, 'active'),
                eq(profiles.admissionState, 'ready'),
              ),
            )
            .limit(1)
          if (!profile) throw new ProfileAffiliationsUnavailableError()
          const subject = and(
            eq(institutionLinks.subjectId, request.profileId),
            eq(institutionLinks.subjectKind, 'profile'),
            eq(institutionLinks.role, 'aluno'),
          )
          await tx.execute(
            sql`select set_config('statement_timeout',${`${Math.max(1, deadline - assertCurrent())}ms`},true)`,
          )
          const rows = await tx
            .select({ id: institutionLinks.institutionId, endsAt: institutionLinks.endsAt })
            .from(institutionLinks)
            .where(and(subject, institutionLinkInForce(at)))
            .orderBy(asc(institutionLinks.institutionId))
            .limit(101)
          // Proteção de recursos: ultrapassar a seleção representável é indisponibilidade, nunca lista parcial.
          if (rows.length > 100) throw new ProfileAffiliationsUnavailableError()
          for (const row of rows)
            if (row.endsAt) deadline = Math.min(deadline, row.endsAt.getTime())
          await tx.execute(
            sql`select set_config('statement_timeout',${`${Math.max(1, deadline - assertCurrent())}ms`},true)`,
          )
          const [next] = await tx
            .select({ startsAt: institutionLinks.startsAt })
            .from(institutionLinks)
            .where(
              and(
                subject,
                eq(institutionLinks.status, 'active'),
                gt(institutionLinks.startsAt, at),
                lt(institutionLinks.startsAt, new Date(deadline)),
                or(isNull(institutionLinks.endsAt), gt(institutionLinks.endsAt, at)),
              ),
            )
            .orderBy(asc(institutionLinks.startsAt))
            .limit(1)
          if (next) deadline = Math.min(deadline, next.startsAt.getTime())
          assertCurrent()
          return ProfileAffiliationsSnapshotSchema.parse({
            request,
            activeInstitutionIds: rows.map((row) => row.id),
            checkedAt: at.toISOString(),
            validUntil: new Date(deadline).toISOString(),
          })
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      )
      assertCurrent()
      return snapshot
    } catch {
      throw new ProfileAffiliationsUnavailableError()
    }
  }
}
