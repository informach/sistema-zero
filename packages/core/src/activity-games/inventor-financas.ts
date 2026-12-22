import { z } from 'zod'
import data from './inventor-cenas.json'

export { default as inventorDemos } from './inventor-demonstracoes.json'

import advanced from './inventor-avancado-cenas.json'
import middle from './inventor-intermediario-cenas.json'

// Evita propagar a união de todos os cenários JSON pelos consumidores do jogo.
type InventorActivity = {
  title: string
  skill: string
  img: string
  words: string[]
  rounds: {
    kind: string
    q: string
    goal: string
    h: string
    init: number[]
    bounds: number[][]
    visual: Record<string, unknown> & {
      arr?: (string | number)[][]
      div?: number
      readings?: string[][]
    }
    speech: string[]
    example?: (string | number)[][]
    demoInit?: number[]
    lines?: string[]
    rows?: (string | number[])[][]
    facts?: string[]
    ask?: string
    proof?: string[]
    evidence?: string
    cue?: string
    forecast?: string[]
  }[]
}
export const inventorAdvancedGames: InventorActivity[] = advanced
export const inventorIntermediateGames: InventorActivity[] = middle
export const inventorGames: InventorActivity[] = data
export const inventorTitle = (title: string, tier?: 'intermediario' | 'avancado') =>
  title +
  ' · Finanças do Inventor · ' +
  (tier === 'avancado' ? 'Avançado' : tier ? 'Intermediário' : 'Básico')
const tier = z.enum(['intermediario', 'avancado']).optional()

const mechanic = z.literal('fin_inventor')
const values = z.array(z.number().int().min(-12).max(20)).min(1).max(5).readonly()
const reason = z.number().int().min(-1).max(2)
const text = z.string().trim().min(1).max(800)
export const inventorConfig = z
  .strictObject({
    mechanic,
    tier,
    game: z.number().int().min(1).max(data.length),
    round: z.number().int().min(1).max(3),
    card: z.never().optional(),
  })
  .readonly()
export const inventorPlay = z
  .strictObject({
    mechanic,
    values,
    reason,
    proving: z.boolean(),
    // O caderno transmite apenas as duas montagens. A anotação livre fica na aba.
    guess: z.union([z.literal(1), z.literal(2)]).optional(),
    trials: z.array(values).max(2).readonly().optional(),
  })
  .readonly()
export const inventorSolution = z
  .strictObject({
    mechanic,
    tier,
    prediction: text.optional(),
    accepted: z.array(values).min(1).max(8).readonly(),
    reason,
    explanation: text,
    lesson: text,
    card: z.never().optional(),
  })
  .readonly()
export type InventorConfig = z.infer<typeof inventorConfig>
export type InventorPlay = z.infer<typeof inventorPlay>
export type InventorSolution = z.infer<typeof inventorSolution>
export function inventorCollection(tier: InventorConfig['tier']) {
  return tier === 'avancado'
    ? inventorAdvancedGames
    : tier
      ? inventorIntermediateGames
      : inventorGames
}
export function inventorScene(c: InventorConfig) {
  const scene = inventorCollection(c.tier)[c.game - 1]?.rounds[c.round - 1]
  if (!scene) throw Error('Rodada desconhecida.')
  return scene
}
export function initialInventorPlay(c: InventorConfig): InventorPlay {
  return { mechanic: c.mechanic, values: inventorScene(c).init, reason: -1, proving: false }
}
export function inventorBoard(c: InventorConfig, p: InventorPlay) {
  const scene = inventorScene(c)
  function possible(v: readonly number[]) {
    if (
      v.length !== scene.bounds.length ||
      !scene.bounds.every(([lo = 0, hi = 0], i) => (v[i] ?? -99) >= lo && (v[i] ?? 99) <= hi)
    )
      return false
    const [x = 0, y = 0] = v
    switch (scene.kind) {
      case 'trade':
        return y === 0 || x === 1
      case 'link': {
        const marked = v.filter((k) => k >= 0)
        return marked.length === new Set(marked).size
      }
      case 'growth':
        return x === -1 ? y === 0 : (y & (1 << x)) !== 0
      case 'inspect':
        return y === -1 || (x & (1 << y)) !== 0
      case 'discount':
        return x === 1 || y === -1
      default:
        return true
    }
  }
  const valid =
    possible(p.values) &&
    (!p.proving || Boolean(scene.proof)) &&
    (p.guess === undefined || (c.tier !== undefined && c.round === 2)) &&
    (p.reason === -1 || p.proving) &&
    (p.trials?.every(possible) ?? true)
  return { valid, ready: valid && p.values.some((v, i) => v !== scene.init[i]) }
}
export function inventorIssue(c: InventorConfig, s: InventorSolution) {
  const scene = inventorScene(c)
  if (c.tier !== s.tier) return 'Nível incompatível.'
  if (Boolean(scene.proof) !== s.reason >= 0) return 'Confira a justificativa da estrela.'
  if (c.tier && c.round === 2) {
    if (!s.prediction || !('forecast' in scene) || !scene.forecast?.slice(1).includes(s.prediction))
      return 'Confira a previsão.'
  } else if (s.prediction) return 'Previsão fora da rodada.'
  if (new Set(s.accepted.map((a) => a.join())).size !== s.accepted.length)
    return 'Combinações repetidas.'
  if (s.accepted.some((values) => !inventorBoard(c, { ...initialInventorPlay(c), values }).ready))
    return 'Confira os limites da rodada.'
  return null
}
