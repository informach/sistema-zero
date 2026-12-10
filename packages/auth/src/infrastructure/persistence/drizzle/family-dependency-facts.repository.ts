import { ValidationError } from '@sistemazero/core/errors'
import {
  FamilyDependencyFactsRequestSchema,
  FamilyDependencyFactsSchema,
} from '@sistemazero/core/family-continuity'
import { and, eq, inArray, isNotNull, lte } from 'drizzle-orm'
import { readAuthSnapshot } from './auth-read-snapshot'
import type { Database } from './db'
import { familyDependencyFact } from './family-dependency-fact'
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
            status: profiles.status,
            custodyKind: profiles.custodyKind,
            createdAt: profiles.createdAt,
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
        const byId = new Map(rows.map((row) => [row.id, row]))
        const records = request.profileIds.map((profileId) =>
          familyDependencyFact(profileId, byId.get(profileId), window.now),
        )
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
