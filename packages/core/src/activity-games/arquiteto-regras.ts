import { z } from 'zod'
import { quantidadeDeJogos, regraDaRodada } from './regras-financas'

const mechanic = z.literal('fin_arquiteto')
const values = z.array(z.number().int().min(-12).max(20)).min(1).max(5).readonly()
const reason = z.number().int().min(-1).max(2)
const text = z.string().trim().min(1).max(800)
export const arquitetoConfig = z
  .strictObject({
    mechanic,
    tier: z.enum(['intermediario', 'avancado']).optional(),
    game: z.number().int().min(1).max(quantidadeDeJogos('arquiteto')),
    round: z.number().int().min(1).max(3),
    card: z.never().optional(),
  })
  .readonly()
export const arquitetoPlay = z
  .strictObject({
    mechanic,
    values,
    reason,
    proving: z.boolean(),
    // O caderno transmite apenas as duas montagens. A anotação livre fica na aba.
    audit: z.array(z.boolean()).max(4).readonly().optional(),
    opened: z.array(z.boolean()).max(4).readonly().optional(),
    guess: z.union([z.literal(1), z.literal(2)]).optional(),
    trials: z.array(values).max(2).readonly().optional(),
  })
  .readonly()
export const arquitetoSolution = z
  .strictObject({
    mechanic,
    detail: text.optional(),
    prediction: text.optional(),
    accepted: z.array(values).min(1).max(32).readonly(),
    reason,
    explanation: text,
    lesson: text,
    card: z.never().optional(),
  })
  .readonly()
export type ArquitetoConfig = z.infer<typeof arquitetoConfig>
export type ArquitetoPlay = z.infer<typeof arquitetoPlay>
export type ArquitetoSolution = z.infer<typeof arquitetoSolution>
const visionMechanic = z.literal('fin_visionario')
export const visionarioConfig = arquitetoConfig
  .unwrap()
  .extend({
    mechanic: visionMechanic,
    game: z.number().int().min(1).max(quantidadeDeJogos('visionario')),
    tier: arquitetoConfig.unwrap().shape.tier,
  })
  .readonly()
// Na terceira estrela, o índice representa o ponto testado ou o par condição/fonte.
const investigation = z.number().int().min(0).max(12).optional()
export const visionarioPlay = arquitetoPlay
  .unwrap()
  .extend({ mechanic: visionMechanic, investigation })
  .readonly()
export const visionarioSolution = arquitetoSolution
  .unwrap()
  .extend({ mechanic: visionMechanic, investigation })
  .readonly()
export type VisionarioPlay = z.infer<typeof visionarioPlay>
const adultMechanic = z.literal('fin_realizador')
// No intermediário e no avançado, cada bit identifica uma condição registrada (1 e 2). A decisão exige ambas.
const adultInvestigation = z.number().int().min(0).max(45).optional()
export const realizadorConfig = arquitetoConfig
  .unwrap()
  .extend({
    mechanic: adultMechanic,
    game: z.number().int().min(1).max(quantidadeDeJogos('realizador')),
    tier: z.enum(['intermediario', 'avancado']).optional(),
  })
  .readonly()
export const realizadorPlay = arquitetoPlay
  .unwrap()
  .extend({ mechanic: adultMechanic, investigation: adultInvestigation })
  .readonly()
export const realizadorSolution = arquitetoSolution
  .unwrap()
  .extend({ mechanic: adultMechanic, investigation: adultInvestigation })
  .readonly()
export type RealizadorPlay = z.infer<typeof realizadorPlay>
export type FinanceConfig =
  | z.infer<typeof realizadorConfig>
  | ArquitetoConfig
  | z.infer<typeof visionarioConfig>
export type FinanceMove = RealizadorPlay | ArquitetoPlay | VisionarioPlay
export type FinanceAnswer =
  | z.infer<typeof realizadorSolution>
  | ArquitetoSolution
  | z.infer<typeof visionarioSolution>
function edicaoMaior(c: FinanceConfig) {
  const faixa =
    c.mechanic === 'fin_realizador'
      ? 'realizador'
      : c.mechanic === 'fin_visionario'
        ? 'visionario'
        : 'arquiteto'
  return c.tier ? (`${faixa}-${c.tier}` as const) : faixa
}
function regra(c: FinanceConfig) {
  return regraDaRodada(edicaoMaior(c), c.game, c.round)
}
export function initialArquitetoPlay(c: z.infer<typeof realizadorConfig>): RealizadorPlay
export function initialArquitetoPlay(c: ArquitetoConfig): ArquitetoPlay
export function initialArquitetoPlay(c: z.infer<typeof visionarioConfig>): VisionarioPlay
export function initialArquitetoPlay(c: FinanceConfig): FinanceMove
export function initialArquitetoPlay(c: FinanceConfig): FinanceMove {
  return { mechanic: c.mechanic, values: [...regra(c).init], reason: -1, proving: false }
}
export function arquitetoBoard(c: FinanceConfig, p: FinanceMove) {
  const scene = regra(c)
  function possible(v: readonly number[]) {
    if (
      v.length !== scene.bounds.length ||
      !scene.bounds.every(([lo = 0, hi = 0], i) => (v[i] ?? -99) >= lo && (v[i] ?? 99) <= hi)
    )
      return false
    if (scene.kind === 'link') {
      const used = v.filter((x) => x >= 0)
      return new Set(used).size === used.length
    }
    return true
  }
  const valid =
    c.mechanic === p.mechanic &&
    (c.game === (c.tier ? 22 : 48) || (!p.audit && !p.opened)) &&
    (p.mechanic !== 'fin_visionario' ||
      p.investigation === undefined ||
      (c.tier === 'avancado' && c.round === 3)) &&
    (p.mechanic !== 'fin_realizador' ||
      p.investigation === undefined ||
      (c.round === 3 && p.investigation <= (scene.testLimit ?? -1))) &&
    possible(p.values) &&
    (!p.proving || Boolean(scene.proof)) &&
    (p.guess === undefined || c.round === 2) &&
    (p.reason === -1 || p.proving) &&
    (p.trials?.every(possible) ?? true)
  return { valid, ready: valid && p.values.some((v, i) => v !== scene.init[i]) }
}
export function arquitetoIssue(c: FinanceConfig, s: FinanceAnswer) {
  const scene = regra(c)

  if (c.mechanic !== s.mechanic) return 'Faixa incompatível.'
  if (
    s.mechanic === 'fin_visionario' &&
    (s.investigation !== undefined) !== (c.tier === 'avancado' && c.round === 3)
  )
    return 'Confira a investigação da terceira estrela.'
  if (
    s.mechanic === 'fin_realizador' &&
    (c.round === 3
      ? s.investigation === undefined ||
        s.investigation > (scene.testLimit ?? -1) ||
        (c.tier !== undefined && s.investigation !== 3)
      : s.investigation !== undefined)
  )
    return 'Confira a evidência da terceira estrela.'
  // Apenas o orçamento avançado permite repartir o saldo entre lazer e meta de muitas formas.
  if (s.accepted.length > 8 && !(c.tier === 'avancado' && c.game === 43 && c.round < 3))
    return 'Número excessivo de combinações.'
  if (Boolean(scene.proof) !== s.reason >= 0) return 'Confira a justificativa da estrela.'
  if (c.round === 2) {
    if (
      !s.detail ||
      !s.prediction ||
      !('forecast' in scene) ||
      !scene.forecast?.slice(1).includes(s.prediction)
    )
      return 'Confira a previsão.'
  } else if (s.prediction || s.detail) return 'Previsão fora da rodada.'
  if (new Set(s.accepted.map((a) => a.join())).size !== s.accepted.length)
    return 'Combinações repetidas.'
  if (s.accepted.some((values) => !arquitetoBoard(c, { ...initialArquitetoPlay(c), values }).ready))
    return 'Confira os limites da rodada.'
  return null
}
