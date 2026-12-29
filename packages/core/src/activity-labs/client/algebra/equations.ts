// Superfície pública extraída do motor e26917c: geometria, controles e leitura de estado; sem avaliação.
// Adaptado de informach/informach-apps, Missão Saber, e26917c48774e10cd3587b060056de831790f597.
import { z } from 'zod'
import type { ToolLaunch, ToolModule } from '../types'
import { formatNumber } from './math'
import { assertMode } from './shared'
export const equationModes = [
  'traduzir-e-resolver',
  'dois-lados-e-parenteses',
  'modelar-e-interpretar',
  'sistemas-substituir-eliminar',
  'modelar',
  'comparar-pratos',
  'trocas-equivalentes',
  'ordenar-pesos',
  'peso-desconhecido',
  'numero-escondido',
  'termos-grau-coeficientes',
  'fatoracao-raizes',
  'divisao-e-resto',
  'girard',
  'identidades',
  'quadraticas-e-substituicao',
  'sistemas',
  'modulo-radicais-e-dominio',
  'exponenciais-logaritmos',
  'inequacoes',
  'massas',
]
const coefficient = z.number().int().min(-30).max(30)
export const equationStateSchema = z
  .object({
    a: coefficient,
    b: coefficient,
    c: coefficient,
    d: coefficient,
    e: coefficient,
    f: coefficient,
    p: z.number().int().min(-8).max(8),
    q: z.number().int().min(-8).max(8),
    probe: z.number().min(-30).max(30),
    added: z.number().int().min(-20).max(20),
    scale: z.number().int().min(1).max(6),
    domainKind: z.enum(['raiz', 'modulo']),
  })
  .strict()
export type EquationState = z.infer<typeof equationStateSchema>
export const balanceModes = [
  'comparar-pratos',
  'trocas-equivalentes',
  'ordenar-pesos',
  'peso-desconhecido',
  'numero-escondido',
  'massas',
]
export const polynomialModes = [
  'termos-grau-coeficientes',
  'fatoracao-raizes',
  'divisao-e-resto',
  'girard',
  'identidades',
  'quadraticas-e-substituicao',
]
export const systemModes = ['sistemas-substituir-eliminar', 'sistemas']
export function parseEquation(launch: ToolLaunch, raw: unknown): EquationState {
  assertMode(launch, 'L08', equationModes)
  const state = equationStateSchema.parse(raw)
  if (
    balanceModes.includes(launch.mode) &&
    (state.a < 1 || state.b < 0 || state.c < 0 || state.d < 0 || state.p < 1 || state.q < 1)
  )
    throw new Error('Uma massa física e a quantidade de objetos não podem ser negativas.')
  if (balanceModes.includes(launch.mode) && state.probe < 0)
    throw new Error('O teste de uma massa física não pode usar valor negativo.')
  if (
    ['peso-desconhecido', 'numero-escondido'].includes(launch.mode) &&
    state.a !== state.c &&
    (state.d - state.b) / (state.a - state.c) < 0
  )
    throw new Error(
      'Essa igualdade exigiria massa negativa. Troque as quantidades para criar uma balança possível.',
    )
  if (launch.mode === 'exponenciais-logaritmos' && (state.a < 2 || state.b <= 0))
    throw new Error('A base deve ser pelo menos 2, e o argumento deve ser positivo.')
  if (launch.mode === 'inequacoes' && state.a === 0)
    throw new Error('O coeficiente de x não pode ser zero neste modo.')
  return state
}
export function equationSummary(launch: ToolLaunch, s: EquationState) {
  const mode = launch.mode
  if (systemModes.includes(mode))
    return `${s.a}x + ${s.b}y = ${s.c}; ${s.d}x + ${s.e}y = ${s.f}. Teste atual: x = ${s.probe}.`
  if (['fatoracao-raizes', 'girard'].includes(mode))
    return `(x − ${s.p})(x − ${s.q}) = x² + ${-(s.p + s.q)}x + ${s.p * s.q}.`
  if (mode === 'identidades') return `(x + ${s.p})² = x² + ${2 * s.p}x + ${s.p ** 2}.`
  if (polynomialModes.includes(mode))
    return `${s.a}x² + ${s.b}x + ${s.c}; divisor de teste x − ${s.p}; x de teste ${s.probe}.`
  if (mode === 'modulo-radicais-e-dominio')
    return s.domainKind === 'raiz'
      ? `√(x + ${s.a}) = ${s.b}. Domínio x ≥ ${-s.a}. Candidato por quadrado: ${s.b ** 2 - s.a}.`
      : `|x + ${s.a}| = ${s.b}. Domínio real; distância não negativa até ${-s.a}.`
  if (mode === 'exponenciais-logaritmos')
    return `${s.a} elevado a x = ${s.b}; base positiva diferente de 1.`
  if (mode === 'inequacoes')
    return `${s.a}x + ${s.b} < ${s.c}; em x = ${s.probe}, lado esquerdo = ${s.a * s.probe + s.b}.`
  if (['trocas-equivalentes', 'ordenar-pesos'].includes(mode))
    return `Massas: A = ${s.p}, B = ${s.q}, C = ${s.d}.`
  const value =
    balanceModes.includes(mode) && ['comparar-pratos', 'massas'].includes(mode) ? s.p : s.probe
  return `${s.a} caixas e ${s.b} unidades à esquerda; ${s.c} caixas e ${s.d} unidades à direita. Para x = ${value}, totais ${formatNumber(s.a * value + s.b)} e ${formatNumber(s.c * value + s.d)}. Ambos os lados receberam ${s.added} e foram divididos por ${s.scale}.`
}
export const equationsTool: ToolModule = {
  family: 'L08',
  modes: equationModes,
  parse: parseEquation,
}
