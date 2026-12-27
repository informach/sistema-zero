import { z } from 'zod'
import { quantidadeDeJogos, regraDaRodada } from './regras-financas'

const tier = z.enum(['intermediario', 'avancado']).optional()

const mechanic = z.literal('fin_inventor')
const values = z.array(z.number().int().min(-12).max(20)).min(1).max(5).readonly()
const reason = z.number().int().min(-1).max(2)
const text = z.string().trim().min(1).max(800)
export const inventorConfig = z
  .strictObject({
    mechanic,
    tier,
    game: z.number().int().min(1).max(quantidadeDeJogos('inventor')),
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
function regra(c: InventorConfig) {
  return regraDaRodada(c.tier ? `inventor-${c.tier}` : 'inventor', c.game, c.round)
}
export function initialInventorPlay(c: InventorConfig): InventorPlay {
  return { mechanic: c.mechanic, values: [...regra(c).init], reason: -1, proving: false }
}
export function inventorBoard(c: InventorConfig, p: InventorPlay) {
  const scene = regra(c)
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
        return y === -1 || x === 7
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
  const scene = regra(c)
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
