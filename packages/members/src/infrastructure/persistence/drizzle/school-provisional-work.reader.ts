import { and, eq } from 'drizzle-orm'
import type { SchoolProvisionalWorkReader } from '../../../domain/ports/school-provisional-work.port'
import { canonicalLearnerProfiles } from './canonical-learner-profile.schema'
import type { Database } from './db'
import { activityAttempts } from './schema'

/**
 * Revisão final da Escola: o trabalho da escola do perfil provisório, numa leitura só.
 * - O registro canônico do perfil: o Members admite o perfil do crachá logo antes da primeira
 *   escrita canônica (rascunho da aula, progresso, quiz, conclusão e entrega) e nunca numa leitura;
 *   o envio ao mural da escola exige o objeto canônico confirmado da aula. Sem registro, nada disso
 *   existe. Com registro, conta como trabalho mesmo que a escrita tenha sido recusada depois (a
 *   escolha mais restritiva).
 * - A tentativa da Biblioteca Escolar no tablet (`institution_assignment`), que não passa pela
 *   admissão.
 * Só lê; não trava nem adota nada.
 */
export class DrizzleSchoolProvisionalWorkReader implements SchoolProvisionalWorkReader {
  constructor(private readonly db: Database) {}

  async hasWork(profileId: string): Promise<boolean> {
    const [registry] = await this.db
      .select({ profileId: canonicalLearnerProfiles.profileId })
      .from(canonicalLearnerProfiles)
      .where(eq(canonicalLearnerProfiles.profileId, profileId))
      .limit(1)
    if (registry) return true
    const [attempt] = await this.db
      .select({ id: activityAttempts.id })
      .from(activityAttempts)
      .where(
        and(
          eq(activityAttempts.profileId, profileId),
          eq(activityAttempts.originKind, 'institution_assignment'),
        ),
      )
      .limit(1)
    return Boolean(attempt)
  }
}
