import { and, eq, ne, notExists, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import type { AdultRemovalSoleGuardianCheck } from '../../../domain/ports/adult-removal-case.port'
import { AdultRemovalSoleGuardianError } from '../../../domain/user/adult-removal-case.errors'
import type { Database } from './db'
import { guardianMinorAgePredicate } from './guardian-age-state'
import { profileGuardians, profiles, users } from './schema'

/**
 * Recusa a remoção do adulto que é o único responsável ativo de alguma criança ativa (07/12/2026,
 * decisão da direção). Outro responsável ativo, com a conta ativa, mantém a criança acompanhada;
 * sem ele, a criança ficaria sem ninguém e sem estudo. Leitura antes da análise e da confirmação
 * (os serviços chamam): a janela entre a leitura e a transação do repositório é curta e, se o outro
 * responsável sair nela, a criança fica preservada como antes desta regra (família fechada).
 */
export class DrizzleAdultRemovalSoleGuardianCheck implements AdultRemovalSoleGuardianCheck {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async assertNotSoleGuardian(accountId: string) {
    const other = alias(profileGuardians, 'other_guardian')
    const [row] = await this.db
      .select({ children: sql<number>`count(distinct ${profileGuardians.profileId})::int` })
      .from(profileGuardians)
      .innerJoin(profiles, eq(profiles.id, profileGuardians.profileId))
      .where(
        and(
          eq(profileGuardians.userId, accountId),
          eq(profileGuardians.state, 'active'),
          eq(profiles.status, 'active'),
          guardianMinorAgePredicate(this.clock()),
          notExists(
            this.db
              .select({ id: other.userId })
              .from(other)
              .innerJoin(users, eq(users.id, other.userId))
              .where(
                and(
                  eq(other.profileId, profileGuardians.profileId),
                  ne(other.userId, accountId),
                  eq(other.state, 'active'),
                  eq(users.status, 'active'),
                ),
              ),
          ),
        ),
      )

    const children = row?.children ?? 0
    if (children > 0) throw new AdultRemovalSoleGuardianError(children)
  }
}
