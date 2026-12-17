import { z } from 'zod'
import data from './inventor-cenas.json'

export { default as inventorDemos } from './inventor-demonstracoes.json'

export const inventorGames = data
export const inventorTitle = (title: string) => title + ' · Finanças do Inventor · Básico'

const mechanic = z.literal('fin_inventor')
const values = z.array(z.number().int().min(-12).max(20)).min(1).max(4).readonly()
const reason = z.number().int().min(-1).max(2)
const text = z.string().trim().min(1).max(800)
export const inventorConfig = z
  .strictObject({
    mechanic,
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
    trials: z.array(values).max(2).readonly().optional(),
  })
  .readonly()
export const inventorSolution = z
  .strictObject({
    mechanic,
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
export function inventorScene(c: InventorConfig) {
  const scene = data[c.game - 1]?.rounds[c.round - 1]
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
    (!p.proving || c.round === 3) &&
    (p.reason === -1 || p.proving) &&
    (p.trials?.every(possible) ?? true)
  return { valid, ready: valid && p.values.some((v, i) => v !== scene.init[i]) }
}
export function inventorIssue(c: InventorConfig, s: InventorSolution) {
  if ((c.round === 3) !== s.reason >= 0) return 'Confira a justificativa da terceira estrela.'
  if (new Set(s.accepted.map((a) => a.join())).size !== s.accepted.length)
    return 'Combinações repetidas.'
  if (s.accepted.some((values) => !inventorBoard(c, { ...initialInventorPlay(c), values }).ready))
    return 'Confira os limites da rodada.'
  return null
}
