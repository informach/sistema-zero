import { ValidationError } from '@sistemazero/core/errors'
import {
  type FamilyDependencyFact,
  FamilyDependencyFactsRequestSchema,
  FamilyDependencyFactsSchema,
  familyContinuityMilestones,
  familyDependentStage,
} from '@sistemazero/core/family-continuity'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { and, eq, inArray, isNotNull, lte } from 'drizzle-orm'
import { readAuthSnapshot } from './auth-read-snapshot'
import type { Database } from './db'
import { profiles } from './schema'

/**
 * Fatos privados para Members, inclusive antes de concluir a reserva do perfil.
 * Admissão/licença continuam em suas autoridades; ler o marco não torna o cadastro pronto.
 */
export class DrizzleFamilyDependencyFactsRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  read(input: unknown) {
    const parsed = FamilyDependencyFactsRequestSchema.safeParse(input)
    if (!parsed.success) throw new ValidationError('Consulta de dependência financeira inválida.')
    const request = parsed.data
    return readAuthSnapshot(
      this.db,
      this.clock,
      async (tx, window) => {
        const rows = await tx
          .select({
            id: profiles.id,
            familyId: profiles.familyId,
            birthDate: profiles.birthDate,
            ageVersion: profiles.ageVersion,
          })
          .from(profiles)
          .where(
            and(
              inArray(profiles.id, [...request.profileIds]),
              eq(profiles.status, 'active'),
              eq(profiles.custodyKind, 'family_account'),
              isNotNull(profiles.familyId),
              lte(profiles.createdAt, window.now),
            ),
          )
          .limit(request.profileIds.length)
        const byId = new Map(rows.map((row) => [row.id, row])),
          today = saoPauloDayKey(window.now)
        const records = request.profileIds.map((profileId): FamilyDependencyFact => {
          const row = byId.get(profileId),
            milestones = familyContinuityMilestones(row?.birthDate ?? null)
          return row?.familyId &&
            milestones &&
            familyDependentStage(row.birthDate, today) !== 'unknown'
            ? {
                state: 'known',
                profileId,
                familyId: row.familyId,
                profileAgeVersion: row.ageVersion,
                dependentUntil: milestones.dependentUntil,
              }
            : { state: 'unknown', profileId }
        })
        return FamilyDependencyFactsSchema.parse({
          source: 'auth-family-dependency-facts-v1',
          request,
          records,
          checkedAt: request.window.checkedAt,
          validUntil: window.validUntil(),
        })
      },
      request.window,
    )
  }
}
