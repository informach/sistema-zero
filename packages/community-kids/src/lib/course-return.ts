import { voltarPara } from '@/components/kids/nav'

/**
 * Para onde a setinha da página do curso volta (trilhas por faixa, U1).
 *
 * A origem viaja na URL (`?de=`): `inicio` (as saídas da home), `trilha-<id>` (os itens de uma
 * trilha) ou `desafio` (os itens da trilha desafio). É ALLOWLIST, nunca um caminho livre (a mesma régua do `resolveAvatarReturnPath`): valor
 * desconhecido, link direto, favorito ou volta da aula caem em Trilhas.
 */
export type CourseBackTarget = ReturnType<typeof voltarPara>

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** O `?de=` dos itens da trilha desafio (eles moram nas trilhas da faixa seguinte). */
export const FROM_CHALLENGES = 'desafio'

/** O `?de=` que os itens de uma trilha emitem. */
export function fromTrack(trackId: string): string {
  return `trilha-${trackId}`
}

export function resolveCourseBack(from: string | undefined): CourseBackTarget {
  if (from === 'inicio') return voltarPara('/')
  if (from === FROM_CHALLENGES) return voltarPara('/trilhas/desafio', 'os desafios')
  const trackId = from?.startsWith('trilha-') ? from.slice('trilha-'.length) : null
  if (trackId && UUID.test(trackId))
    return voltarPara(`/trilhas/${trackId.toLowerCase()}`, 'a trilha')
  return voltarPara('/trilhas')
}
