/**
 * Para onde a setinha da página do curso volta (trilhas por faixa, U1).
 *
 * A origem viaja na URL (`?de=`): `inicio` (as saídas da home), `trilha-<id>` (os itens de uma
 * trilha) ou `desafio` (os itens da trilha desafio). É ALLOWLIST, nunca um caminho livre (a mesma régua do `resolveAvatarReturnPath`): valor
 * desconhecido, link direto, favorito ou volta da aula caem em Trilhas.
 */
export interface CourseBackTarget {
  href: string
  label: string
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const TRILHAS: CourseBackTarget = { href: '/trilhas', label: 'Voltar para Aprender' }

/** O `?de=` dos itens da trilha desafio (eles moram nas trilhas da faixa seguinte). */
export const FROM_CHALLENGES = 'desafio'

/** O `?de=` que os itens de uma trilha emitem. */
export function fromTrack(trackId: string): string {
  return `trilha-${trackId}`
}

export function resolveCourseBack(from: string | undefined): CourseBackTarget {
  if (from === 'inicio') return { href: '/', label: 'Voltar ao início' }
  if (from === FROM_CHALLENGES) return { href: '/trilhas/desafio', label: 'Voltar aos desafios' }
  const trackId = from?.startsWith('trilha-') ? from.slice('trilha-'.length) : null
  if (trackId && UUID.test(trackId))
    return { href: `/trilhas/${trackId.toLowerCase()}`, label: 'Voltar à trilha' }
  return TRILHAS
}
