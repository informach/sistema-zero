import {
  SCHOOL_ENROLLMENT_OPEN_STATUSES,
  type SchoolProfileLink,
} from '@sistemazero/core/institutions'
import { and, eq, inArray, isNull, ne, or, sql } from 'drizzle-orm'
import type { SchoolProfileLinksRepository } from '../../../domain/school-access'
import type { Database } from './db'
import { classEnrollments } from './schema'
import { withInstitution } from './tenant'

const OPEN = [...SCHOOL_ENROLLMENT_OPEN_STATUSES]

/**
 * E5 (Sistema Zero Escola): o `profile_id` das matrículas abertas acompanha o perfil de agora de cada
 * aluno no Auth (o provisório ou o da família que ligou o perfil que já tinha). Cada escola na
 * transação do espaço dela (`withInstitution`): a política de linha recusa tocar outra escola.
 */
export class DrizzleSchoolProfileLinksRepository implements SchoolProfileLinksRepository {
  constructor(private readonly db: Database) {}

  async apply(links: readonly SchoolProfileLink[]): Promise<number> {
    const byInstitution = new Map<string, SchoolProfileLink[]>()
    for (const link of links) {
      const list = byInstitution.get(link.institutionId) ?? []
      list.push(link)
      byInstitution.set(link.institutionId, list)
    }
    let changed = 0
    for (const [institutionId, list] of [...byInstitution].sort(([a], [b]) => (a < b ? -1 : 1)))
      changed += await withInstitution(this.db, institutionId, async (tx) => {
        let count = 0
        for (const link of [...list].sort((a, b) =>
          a.registrationId < b.registrationId ? -1 : 1,
        )) {
          const rows = await tx
            .update(classEnrollments)
            .set({ profileId: link.profileId, updatedAt: sql`now()` })
            .where(
              and(
                eq(classEnrollments.registrationId, link.registrationId),
                inArray(classEnrollments.status, OPEN),
                or(
                  isNull(classEnrollments.profileId),
                  ne(classEnrollments.profileId, link.profileId),
                ),
              ),
            )
            .returning({ id: classEnrollments.id })
          count += rows.length
        }
        return count
      })
    return changed
  }

  async hasOpenEnrollment(institutionId: string, profileId: string): Promise<boolean> {
    return withInstitution(this.db, institutionId, async (tx) => {
      const [row] = await tx
        .select({ id: classEnrollments.id })
        .from(classEnrollments)
        .where(
          and(eq(classEnrollments.profileId, profileId), inArray(classEnrollments.status, OPEN)),
        )
        .limit(1)
      return Boolean(row)
    })
  }
}
