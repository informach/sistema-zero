import type { ActivityCataloguePage } from '@sistemazero/core/activity-attempts'
import type { FaiscaGameMechanic, FaiscaTrailStop } from '@sistemazero/core/activity-games'
import { FAISCA_TRAILS, type FaiscaTrail } from '@sistemazero/core/activity-games/trilhas'
export type Item = Pick<
  ActivityCataloguePage['items'][number],
  'activityId' | 'revisionId' | 'title'
> & { done?: boolean }
export type FaiscaParada = FaiscaTrailStop & {
  item: Item
  level: FaiscaTrail['level']
  /** Faísca ou Explorador: há duas trilhas com o mesmo nível (o Básico de cada perfil). */
  perfil: FaiscaTrail['perfil']
}

/**
 * As paradas da trilha, quando TODAS as atividades listadas são jogos de uma mesma trilha (Faísca:
 * Básico, Intermediário ou Avançado; Explorador: Básico), reconhecidos pelo título, na ordem da
 * trilha; senão `null` e a biblioteca usa a lista comum.
 */
export function faiscaTrilhaDaBiblioteca(items: readonly Item[]): FaiscaParada[] | null {
  if (!items.length) return null
  for (const trail of FAISCA_TRAILS) {
    const paradas = paradasDa(trail, items)
    if (paradas) return paradas
  }
  return null
}

function paradasDa(trail: FaiscaTrail, items: readonly Item[]): FaiscaParada[] | null {
  const porTitulo = new Map(trail.stops.map((stop) => [stop.title, stop]))
  const paradas: FaiscaParada[] = []
  for (const item of items) {
    const stop = porTitulo.get(item.title)
    if (!stop) return null
    porTitulo.delete(item.title)
    paradas.push({ ...stop, item, level: trail.level, perfil: trail.perfil })
  }
  return paradas.sort((a, b) => a.number - b.number)
}

/** A trilha de um perfil e nível (há um Básico da Faísca e um do Explorador). */
export function faiscaTrilha(
  perfil: FaiscaTrail['perfil'],
  level: FaiscaTrail['level'],
): FaiscaTrail | null {
  return FAISCA_TRAILS.find((trail) => trail.perfil === perfil && trail.level === level) ?? null
}

/** A trilha das paradas (as ilhas, o perfil e o nível), pela primeira parada. */
export function faiscaTrilhaDasParadas(paradas: readonly FaiscaParada[]): FaiscaTrail {
  const primeira = paradas[0]
  return (
    faiscaTrilha(primeira?.perfil ?? 'faisca', primeira?.level ?? 'basico') ??
    (FAISCA_TRAILS[0] as FaiscaTrail)
  )
}

/** O jogo da mesma aula no nível de baixo, para rever se a criança travar. */
export type FaiscaRever = Readonly<{ nivel: 'Básico' | 'Intermediário'; stop: FaiscaTrailStop }>

/**
 * A parada de um jogo aberto pela ficha (a abertura da atividade), pelo título e pela mecânica:
 * dá o “o que treina” da parada e o jogo da mesma aula para rever (o do Básico no Intermediário, o
 * do Intermediário no Avançado).
 */
export function faiscaParadaDoJogo(
  title: string,
  mechanic: FaiscaGameMechanic,
): { trail: FaiscaTrail; stop: FaiscaTrailStop; rever: FaiscaRever | null } | null {
  for (const trail of FAISCA_TRAILS) {
    const stop = trail.stops.find((each) => each.title === title && each.mechanic === mechanic)
    if (!stop) continue
    return { trail, stop, rever: jogoParaRever(trail, stop) }
  }
  // No Avançado, uma rodada pode usar outro brinquedo que o da parada (as filas no jogo 1, o colar
  // no 4, os moldes no 13): vale o título, quando ele é de uma parada só.
  const porTitulo = FAISCA_TRAILS.flatMap((trail) =>
    trail.stops.filter((each) => each.title === title).map((stop) => ({ trail, stop })),
  )
  const unica = porTitulo.length === 1 ? porTitulo[0] : undefined
  if (!unica) return null
  return {
    trail: unica.trail,
    stop: unica.stop,
    rever: jogoParaRever(unica.trail, unica.stop),
  }
}

function jogoParaRever(trail: FaiscaTrail, stop: FaiscaTrailStop): FaiscaRever | null {
  // O jogo para rever é sempre do mesmo perfil (o Básico do Explorador não volta à Faísca).
  const daTrilha = (nivel: FaiscaTrail['level'], number: number | undefined) =>
    number === undefined
      ? null
      : (faiscaTrilha(trail.perfil, nivel)?.stops.find((each) => each.number === number) ?? null)
  const level = trail.level
  if (level === 'avancado') {
    const intermediario = daTrilha('intermediario', stop.intermediario)
    if (intermediario) return { nivel: 'Intermediário', stop: intermediario }
  }
  if (level === 'financas-avancado') {
    const anterior = daTrilha('financas-intermediario', stop.intermediario)
    return anterior ? { nivel: 'Intermediário', stop: anterior } : null
  }
  if (level === 'financas-intermediario') {
    const anterior = daTrilha('financas-basico', stop.basico)
    return anterior ? { nivel: 'Básico', stop: anterior } : null
  }
  // O Básico da Matemática e a Educação financeira não têm um jogo mais fácil para rever.
  if (level === 'basico' || level === 'financas-basico') return null
  const basico = daTrilha('basico', stop.basico)
  return basico ? { nivel: 'Básico', stop: basico } : null
}
