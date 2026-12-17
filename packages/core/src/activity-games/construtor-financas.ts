export { default as constructorDemos } from './construtor-demonstracoes.json'

import { z } from 'zod'
import advancedData from './construtor-avancado-cenas.json'

export { default as advancedDemos } from './construtor-avancado-demonstracoes.json'
export const advancedGames = advancedData

import intermediateData from './construtor-intermediario-cenas.json'

export { default as intermediateDemos } from './construtor-intermediario-demonstracoes.json'

import data from './construtor-cenas.json'

export const constructorGames = data
export const intermediateGames = intermediateData
export type FinanceTier = 'basico' | 'intermediario' | 'avancado'
export const constructorTitle = (title: string, tier: FinanceTier = 'basico') =>
  title +
  ' · Finanças do Construtor' +
  (tier === 'avancado' ? ' · Avançado' : tier === 'intermediario' ? ' · Intermediário' : '')
const mechanic = z.literal('fin_construtor')
export const constructorConfig = z
  .strictObject({
    mechanic,
    tier: z.enum(['intermediario', 'avancado']).optional(),
    game: z.number().int().min(1).max(data.length),
    round: z.number().int().min(1).max(3),
    card: z.never().optional(),
  })
  .readonly()
export type ConstructorConfig = z.infer<typeof constructorConfig>
const values = z.array(z.number().int().min(-12).max(20)).min(1).max(4).readonly()
const reason = z.number().int().min(-1).max(2)
export const constructorPlay = z
  .strictObject({
    mechanic,
    values,
    first: values.optional(),
    reason,
    proving: z.boolean(),
  })
  .readonly()
export type ConstructorPlay = z.infer<typeof constructorPlay>
const text = z.string().trim().min(1).max(800)
export const constructorSolution = z
  .strictObject({
    mechanic,
    accepted: z.array(values).min(1).max(8).readonly(),
    reason,
    explanation: text,
    lesson: text,
    card: z.never().optional(),
  })
  .readonly()
export type ConstructorSolution = z.infer<typeof constructorSolution>
export function constructorScene(c: ConstructorConfig) {
  const scene = (c.tier === 'avancado' ? advancedData : c.tier ? intermediateData : data)[
    c.game - 1
  ]?.rounds[c.round - 1]
  if (!scene) throw Error('Rodada desconhecida.')
  return scene
}
export const initialConstructorPlay = (c: ConstructorConfig): ConstructorPlay => ({
  mechanic: c.mechanic,
  values: constructorScene(c).init,
  reason: -1,
  proving: false,
})
export function constructorBoard(c: ConstructorConfig, p: ConstructorPlay) {
  const scene = constructorScene(c)
  const { values: v, first, reason, proving } = p
  const twice = !c.tier && c.game === 1 && c.round === 3
  const inside = (a: readonly number[]) =>
    a.length === scene.bounds.length &&
    scene.bounds.every(([lo = 0, hi = 0], i) => (a[i] ?? -99) >= lo && (a[i] ?? 99) <= hi)
  const coins = ([one = 0, two = 0, five = 0]: readonly number[]) => one + 2 * two + 5 * five
  const selected = v.filter((id) => id >= 0)
  let valid =
    inside(v) &&
    (!proving || c.round === 3) &&
    (reason === -1 || proving) &&
    (!first || (twice && inside(first) && coins(first) === 9))
  if (scene.kind === 'pay') valid = valid && coins(v) <= 12
  if (scene.kind === 'split' && 'visual' in scene && scene.visual && 'total' in scene.visual)
    valid = valid && (v[0] ?? 0) + (v[1] ?? 0) <= scene.visual.total
  if (scene.kind === 'link') valid = valid && new Set(selected).size === selected.length
  if (c.tier) {
    const [x = 0, y = 0] = v
    switch (scene.kind) {
      case 'trade':
        valid &&= !y || x === 1 || (x === 2 && c.round === 3)
        break
      case 'inspect':
      case 'fund':
      case 'maturity':
        valid &&= y === -1 || (x & (1 << y)) !== 0
        break
      case 'discount':
        valid &&= x === 1 || y === -1
        break
      case 'window':
        valid &&= y === -1 || x === y
        break
      case 'growth':
        valid &&= x === -1 ? y === 0 : (y & (1 << x)) !== 0
        break
      case 'indexMix':
        valid &&= (x & y) === x
    }
  }
  return { valid, ready: valid && (!twice || !!first) && v.some((x, i) => x !== scene.init[i]) }
}
export function constructorMatch(s: ConstructorSolution, v: readonly number[]) {
  return s.accepted.some((a) => a.length === v.length && a.every((x, i) => x === v[i]))
}
export function constructorIssue(c: ConstructorConfig, s: ConstructorSolution) {
  if ((c.round === 3) !== s.reason >= 0) return 'Confira a justificativa da terceira estrela.'
  if (new Set(s.accepted.map((a) => a.join())).size !== s.accepted.length)
    return 'Combinações repetidas.'
  if (!c.tier && c.game === 1 && c.round === 3 && s.accepted.length < 2)
    return 'Inclua dois pagamentos diferentes.'
  for (const v of s.accepted) {
    const p = {
      ...initialConstructorPlay(c),
      values: v,
      ...(!c.tier && c.game === 1 && c.round === 3 ? { first: v } : {}),
    }
    if (!constructorBoard(c, p).ready) return 'Confira os limites da rodada.'
  }
  return null
}
