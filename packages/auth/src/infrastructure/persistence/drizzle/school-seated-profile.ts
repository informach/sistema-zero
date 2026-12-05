import { and, eq, isNull, notExists, type SQL, sql } from 'drizzle-orm'
import type { Database } from './db'
import { institutionLearnerProfiles as learners, profiles } from './schema'

type Reader = Pick<Database, 'select'>

/**
 * Revisão do E5 (Sistema Zero Escola): o perfil que veio da escola. A família assumiu o provisório
 * do aluno (`take_provisional`) e a matrícula segue em curso (`ended_at` nulo). A vaga dele é paga
 * pela escola: ele não conta no teto de perfis do plano da família (`maxProfiles`), e assumir o
 * provisório nunca consulta esse teto (a família que só tem a escola, F7, também assume). O perfil
 * da família LIGADO à escola (`link_existing`) já era da família e segue contando. Encerrada a
 * matrícula, o perfil assumido passa a contar no teto, como qualquer outro filho da conta (sem
 * arquivar nada: o teto vale na criação, como num plano que diminuiu).
 */
export function notSchoolSeatedProfile(db: Reader): SQL {
  return notExists(
    db
      .select({ one: sql`1` })
      .from(learners)
      .where(
        and(
          eq(learners.profileId, profiles.id),
          eq(learners.linkMode, 'take_provisional'),
          isNull(learners.endedAt),
        ),
      ),
  )
}
