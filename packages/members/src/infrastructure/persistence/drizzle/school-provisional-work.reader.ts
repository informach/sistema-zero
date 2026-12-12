import { SchoolProvisionalWorkBatchRequestSchema } from '@sistemazero/core/profile-admission/institutional-admission'
import { sql } from 'drizzle-orm'
import type { SchoolProvisionalWorkBatchReader } from '../../../domain/ports/school-provisional-work.port'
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
export class DrizzleSchoolProvisionalWorkReader implements SchoolProvisionalWorkBatchReader {
  constructor(private readonly db: Database) {}

  async hasWork(profileId: string): Promise<boolean> {
    const result = await this.hasWorkBatch([profileId])
    if (!result.has(profileId)) throw new Error('Incomplete school work read')
    return result.get(profileId) === true
  }

  async hasWorkBatch(profileIds: readonly string[]): Promise<ReadonlyMap<string, boolean>> {
    const request = SchoolProvisionalWorkBatchRequestSchema.parse({
      purpose: 'school_provisional_work_batch_v1',
      profileIds,
    })
    const requested = sql.join(
      request.profileIds.map((id, index) => sql`(${index}::integer, ${id}::uuid)`),
      sql`, `,
    )
    const rows = await this.db.execute<{ profileId: string; hasWork: boolean }>(sql`
      select requested.profile_id as "profileId",
        (exists (select 1 from ${canonicalLearnerProfiles}
          where ${canonicalLearnerProfiles.profileId}=requested.profile_id)
        or exists (select 1 from ${activityAttempts}
          where ${activityAttempts.profileId}=requested.profile_id
            and ${activityAttempts.originKind}='institution_assignment')) as "hasWork"
      from (values ${requested}) as requested(position, profile_id)
      order by requested.position
    `)
    if (rows.length !== request.profileIds.length) throw new Error('Incomplete school work batch')
    const result = new Map<string, boolean>()
    for (const [index, row] of rows.entries()) {
      const id = request.profileIds[index]
      if (
        id === undefined ||
        row.profileId !== id.toLowerCase() ||
        typeof row.hasWork !== 'boolean'
      )
        throw new Error('Incomplete school work batch')
      result.set(id, row.hasWork)
    }
    return result
  }
}
