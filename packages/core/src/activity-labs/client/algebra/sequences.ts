// Superfície pública extraída do motor e26917c: geometria, controles e leitura de estado; sem avaliação.
// Adaptado de informach/informach-apps, Missão Saber, e26917c48774e10cd3587b060056de831790f597.
import { z } from 'zod'
import type { ToolLaunch, ToolModule } from '../types'
import { formatNumber } from './math'
import { assertMode } from './shared'
export const sequenceModes = [
  'testar-regras',
  'posicao-e-quantidade',
  'regra-com-exemplos',
  'termo-geral',
  'diferencas-ciclos-recorrencias',
  'maquina-de-instrucoes',
  'repetir-e-crescer',
  'posicao-distante',
  'ciclos',
  'quadros-e-figuras',
  'prever-e-explicar',
  'pa-termo',
  'pa-soma',
  'pg-termo-soma',
  'recorrencia',
  'modelos-crescimento',
  'casos-e-conjecturas',
  'processos',
  'padrao-repetido',
  'crescer-diminuir',
  'figuras-crescentes',
  'lacunas',
]
const sequenceRuleSchema = z.enum([
  'linear',
  'geometric',
  'recurrence',
  'squares',
  'cycle',
  'machine',
  'competing',
])
export const sequenceStateSchema = z
  .object({
    rule: sequenceRuleSchema,
    start: z.number().int().min(-10).max(20),
    step: z.number().int().min(-6).max(8),
    ratio: z
      .number()
      .min(0.5)
      .max(3)
      .refine((value) => Number.isInteger(value * 2)),
    position: z.number().int().min(1).max(30),
    visible: z.number().int().min(3).max(12),
    second: z.number().int().min(0).max(10),
    period: z.number().int().min(2).max(5),
    multiplyFirst: z.boolean(),
    showSum: z.boolean(),
  })
  .strict()
export type SequenceState = z.infer<typeof sequenceStateSchema>
export function ruleForMode(mode: string): SequenceState['rule'] {
  if (['pg-termo-soma', 'modelos-crescimento'].includes(mode)) return 'geometric'
  if (['recorrencia', 'processos', 'diferencas-ciclos-recorrencias'].includes(mode))
    return 'recurrence'
  if (['padrao-repetido', 'ciclos', 'posicao-distante'].includes(mode)) return 'cycle'
  if (['quadros-e-figuras', 'figuras-crescentes'].includes(mode)) return 'squares'
  if (['testar-regras', 'casos-e-conjecturas'].includes(mode)) return 'competing'
  if (mode === 'maquina-de-instrucoes') return 'machine'
  return 'linear'
}
export function parseSequence(launch: ToolLaunch, raw: unknown) {
  assertMode(launch, 'L09', sequenceModes)
  const state = sequenceStateSchema.parse(raw)
  if (state.rule !== ruleForMode(launch.mode))
    throw new Error('A regra não pertence a esta experiência.')
  if (state.rule === 'recurrence' && state.start < 0)
    throw new Error('O processo usa quantidades não negativas.')
  if (state.rule === 'squares' && state.start < 0)
    throw new Error('A quantidade de peças fixas acrescentadas ao quadrado não pode ser negativa.')
  if (
    launch.grade <= 5 &&
    (state.start < 0 ||
      state.start + (Math.max(state.position, state.visible) - 1) * state.step < 0) &&
    state.rule === 'linear'
  )
    throw new Error('Nesta atividade inicial, a quantidade de peças não pode ficar negativa.')
  return state
}
export function sequenceTerm(s: SequenceState, position: number, alternative = false): number {
  if (!Number.isInteger(position) || position < 1 || position > 30)
    throw new Error('A posição deve estar entre 1 e 30.')
  if (s.rule === 'cycle') return (position - 1) % s.period
  if (s.rule === 'geometric') return s.start * s.ratio ** (position - 1)
  if (s.rule === 'squares') return position ** 2 + s.start
  if (s.rule === 'machine')
    return s.multiplyFirst ? position * s.ratio + s.step : (position + s.step) * s.ratio
  if (s.rule === 'recurrence') {
    if (position === 1) return s.start
    let a = s.start,
      b = s.second
    for (let index = 2; index < position; index++) {
      ;[a, b] = [b, a + b]
    }
    return b
  }
  const linear = s.start + (position - 1) * s.step
  return s.rule === 'competing' && alternative
    ? linear + (position - 1) * (position - 2) * (position - 3)
    : linear
}
export const cycleNames = ['círculo', 'quadrado', 'triângulo', 'estrela', 'losango']
export function sequenceFormula(s: SequenceState, grade = 12) {
  if (grade <= 7) {
    if (s.rule === 'cycle') return `Repita o bloco inteiro de ${s.period} figuras.`
    if (s.rule === 'recurrence')
      return `Comece com ${s.start} e ${s.second}. Cada próxima quantidade junta as duas anteriores.`
    if (s.rule === 'squares')
      return `Em cada posição, faça um quadrado com esse número de peças em cada lado e acrescente ${s.start} peças fixas.`
    if (s.rule === 'geometric')
      return `Comece com ${s.start}. Em cada nova posição, multiplique a quantidade anterior por ${s.ratio}.`
    if (s.rule === 'machine')
      return s.multiplyFirst
        ? `Multiplique a entrada por ${s.ratio}; depois some ${s.step}.`
        : `Some ${s.step} à entrada; depois multiplique por ${s.ratio}.`
    if (s.rule === 'competing')
      return `A regra A começa em ${s.start} e muda ${s.step} a cada posição. A regra B acrescenta (posição−1)×(posição−2)×(posição−3).`
    return `Comece com ${s.start}. Em cada nova posição, ${s.step < 0 ? `retire ${Math.abs(s.step)}` : `acrescente ${s.step}`}.`
  }
  if (s.rule === 'cycle') return `Ciclo de ${s.period} figuras, recomeçando depois da última.`
  if (s.rule === 'recurrence')
    return `a₁ = ${s.start}, a₂ = ${s.second}; aₙ = aₙ₋₁ + aₙ₋₂ para n ≥ 3.`
  if (s.rule === 'squares') return `aₙ = n² + ${s.start}.`
  if (s.rule === 'geometric') return `aₙ = ${s.start} × ${s.ratio}^(n − 1).`
  if (s.rule === 'machine')
    return s.multiplyFirst
      ? `Saída = n × ${s.ratio} + ${s.step}.`
      : `Saída = (n + ${s.step}) × ${s.ratio}.`
  return `Regra A: aₙ = ${s.start} + (n − 1) × ${s.step}.${s.rule === 'competing' ? ' Regra B soma (n − 1)(n − 2)(n − 3) à regra A.' : ''}`
}
export function sequenceSummary(launch: ToolLaunch, s: SequenceState) {
  return `${sequenceFormula(s, launch.grade)} Posição investigada: ${s.position}. ${Array.from(
    { length: Math.min(s.visible, 6) },
    (_, index) => {
      const value = sequenceTerm(s, index + 1)
      return s.rule === 'cycle' ? cycleNames[value] : formatNumber(value)
    },
  ).join(
    ', ',
  )}. ${launch.mode === 'pa-soma' || s.showSum ? 'A pergunta considera a soma até a posição investigada.' : ''}`
}
export const sequencesTool: ToolModule = {
  family: 'L09',
  modes: sequenceModes,
  parse: parseSequence,
}
