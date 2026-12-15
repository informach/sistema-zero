import type { ActivityCataloguePage } from '@sistemazero/core/activity-attempts'
import {
  FAISCA_TRAILS,
  type FaiscaGameMechanic,
  type FaiscaTrail,
  type FaiscaTrailStop,
} from '@sistemazero/core/activity-games'
export type Item = Pick<
  ActivityCataloguePage['items'][number],
  'activityId' | 'revisionId' | 'title'
> & { done?: boolean }
export type FaiscaParada = FaiscaTrailStop & { item: Item; level: FaiscaTrail['level'] }

/**
 * As paradas da trilha, quando TODAS as atividades listadas são jogos de uma mesma trilha da Faísca
 * (Básico ou Intermediário, reconhecidos pelo título, na ordem da trilha); senão `null` e a
 * biblioteca usa a lista comum.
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
    paradas.push({ ...stop, item, level: trail.level })
  }
  return paradas.sort((a, b) => a.number - b.number)
}

/** A trilha das paradas (as ilhas e o nível), pela primeira parada. */
export function faiscaTrilhaDasParadas(paradas: readonly FaiscaParada[]): FaiscaTrail {
  const level = paradas[0]?.level ?? 'basico'
  return FAISCA_TRAILS.find((trail) => trail.level === level) ?? (FAISCA_TRAILS[0] as FaiscaTrail)
}

/**
 * A parada de um jogo aberto pela ficha (a abertura da atividade), pelo título e pela mecânica:
 * dá o “o que treina” da parada e, no Intermediário, o jogo do Básico da mesma aula.
 */
export function faiscaParadaDoJogo(
  title: string,
  mechanic: FaiscaGameMechanic,
): { trail: FaiscaTrail; stop: FaiscaTrailStop; basico: FaiscaTrailStop | null } | null {
  for (const trail of FAISCA_TRAILS) {
    const stop = trail.stops.find((each) => each.title === title && each.mechanic === mechanic)
    if (!stop) continue
    const basicoTrail = FAISCA_TRAILS.find((each) => each.level === 'basico')
    const basico =
      trail.level !== 'basico' && stop.basico !== undefined
        ? (basicoTrail?.stops.find((each) => each.number === stop.basico) ?? null)
        : null
    return { trail, stop, basico }
  }
  return null
}
