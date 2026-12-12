import { ActivityAttemptCardSchema } from '@sistemazero/core/activity-attempts'
import { LearnerActivitySuggestionListSchema } from '@sistemazero/core/activity-guidance'
import { parseSchoolLearnerHomeActivities } from '@sistemazero/core/institutions'
import { z } from 'zod'
import { composeParaFazer, type ParaFazerView } from '../lib/para-fazer'
import type { GatewayResponse } from './gateway'

/** Uma leitura só de GET pela borda (a sessão do perfil no Kids). */
export type ParaFazerFetch = (path: string) => Promise<GatewayResponse>

/** As rotas que o "Para fazer" de casa lê (a borda e a política do Kids liberam as três). */
export const PARA_FAZER_PATHS = {
  school: '/institutions/learner/school-activities',
  suggestions: '/members/activity-suggestions/mine',
  attempts: '/members/activity-attempts',
} as const

async function read<T>(
  fetch: ParaFazerFetch,
  path: string,
  parse: (body: unknown) => T | null,
): Promise<T | null> {
  try {
    const response = await fetch(path)
    return response.status === 200 ? parse(response.body) : null
  } catch {
    return null
  }
}

/**
 * Marco B (B3): o "Para fazer" de casa, lido pelo servidor do app (o BFF): as atividades da escola
 * (`institutions`), as sugestões da família e as tentativas (`members`), em paralelo. Cada parte
 * que falha vira `null` (a tela diz que não carregou); a composição é a de `lib/para-fazer`.
 * As sugestões vêm só da primeira página (até 20): o Para fazer é curto por natureza.
 */
export async function readParaFazer(
  fetch: ParaFazerFetch,
  opts: { withFamily: boolean },
): Promise<ParaFazerView> {
  const [school, suggestions, attempts] = await Promise.all([
    read(fetch, PARA_FAZER_PATHS.school, parseSchoolLearnerHomeActivities),
    opts.withFamily
      ? read(fetch, PARA_FAZER_PATHS.suggestions, (body) => {
          const parsed = LearnerActivitySuggestionListSchema.safeParse(body)
          return parsed.success ? parsed.data.suggestions : null
        })
      : Promise.resolve(null),
    read(fetch, PARA_FAZER_PATHS.attempts, (body) => {
      const parsed = z.array(ActivityAttemptCardSchema).safeParse(body)
      return parsed.success ? parsed.data : null
    }),
  ])
  return composeParaFazer({ school, suggestions, attempts, withFamily: opts.withFamily })
}
