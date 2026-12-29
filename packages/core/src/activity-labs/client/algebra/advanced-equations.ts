// Superfície pública extraída do motor e26917c: geometria, controles e leitura de estado; sem avaliação.
import { z } from 'zod'
import type { ToolLaunch, ToolModule } from '../types'
import { quadraticRoots } from './math'
import {
  factoredCoefficients,
  fractionText,
  polynomialDegree,
  polynomialDivision,
  polynomialText,
} from './polynomial-math'
import { assertMode } from './shared'
export const advancedEquationModes = [
  'polinomios-gerais',
  'raizes-e-relacoes',
  'potencias-e-restos-polinomiais',
  'identidades-simetricas',
  'radical-com-incognita',
  'substituicoes-quadraticas',
  'modulo-distancias',
  'sistemas-nao-lineares',
]
const integer = (min: number, max: number) => z.number().int().min(min).max(max)
export const advancedEquationSchema = z.discriminatedUnion('kind', [
  z
    .object({
      kind: z.literal('polynomial'),
      coefficients: z.array(integer(-20, 20)).length(6),
      divisor: z.array(integer(-6, 6)).length(3),
      input: z
        .number()
        .min(-5)
        .max(5)
        .refine((n) => Number.isInteger(n * 2)),
      target: z.enum(['value', 'degree', 'coefficient-sum', 'remainder', 'quotient', 'candidates']),
      coefficient: integer(0, 5),
    })
    .strict(),
  z
    .object({
      kind: z.literal('roots'),
      roots: z.array(integer(-5, 5)).min(1).max(5),
      leading: integer(-4, 4).refine((n) => n !== 0),
      target: z.enum(['roots', 'sum', 'product', 'pairs', 'squares', 'reciprocals', 'coefficient']),
      coefficient: integer(0, 5),
    })
    .strict(),
  z
    .object({
      kind: z.literal('power'),
      exponent: integer(1, 100),
      root: integer(-3, 3),
      factor: integer(-5, 5),
      constant: integer(-10, 10),
    })
    .strict(),
  z
    .object({
      kind: z.literal('identity'),
      sum: integer(-20, 20),
      product: integer(-100, 100),
      left: integer(-20, 20),
      right: integer(-20, 20),
      target: z.enum(['squares', 'cubes', 'difference', 'difference-squares']),
    })
    .strict(),
  z
    .object({
      kind: z.literal('radical'),
      a: integer(-5, 5).refine((n) => n !== 0),
      b: integer(-12, 12),
      c: integer(-3, 3),
      d: integer(-12, 12),
    })
    .strict(),
  z
    .object({
      kind: z.literal('substitution'),
      a: integer(-4, 4).refine((n) => n !== 0),
      b: integer(-16, 16),
      c: integer(-20, 20),
      innerLinear: integer(-6, 6),
    })
    .strict(),
  z
    .object({
      kind: z.literal('absolute'),
      a: integer(-4, 4).refine((n) => n !== 0),
      b: integer(-10, 10),
      radius: integer(-4, 12),
      p: integer(-10, 10),
      q: integer(-10, 10),
      probe: z
        .number()
        .min(-15)
        .max(15)
        .refine((n) => Number.isInteger(n * 2)),
      target: z.enum(['equation', 'strict', 'closed', 'minimum']),
    })
    .strict(),
  z
    .object({
      kind: z.literal('nonlinear'),
      model: z.enum(['sum-product', 'line-circle']),
      sum: integer(-12, 12),
      product: integer(-20, 20),
      slope: integer(-3, 3),
      intercept: integer(-8, 8),
      radius: integer(1, 10),
      centerX: integer(-5, 5),
      centerY: integer(-5, 5),
      target: z.enum(['count', 'pairs']),
    })
    .strict(),
])
export type AdvancedEquationState = z.infer<typeof advancedEquationSchema>
const kinds: Record<string, AdvancedEquationState['kind']> = {
  'polinomios-gerais': 'polynomial',
  'raizes-e-relacoes': 'roots',
  'potencias-e-restos-polinomiais': 'power',
  'identidades-simetricas': 'identity',
  'radical-com-incognita': 'radical',
  'substituicoes-quadraticas': 'substitution',
  'modulo-distancias': 'absolute',
  'sistemas-nao-lineares': 'nonlinear',
}
export function parseAdvancedEquation(launch: ToolLaunch, raw: unknown): AdvancedEquationState {
  assertMode(launch, 'L08', advancedEquationModes)
  const state = advancedEquationSchema.parse(raw)
  if (kinds[launch.mode] !== state.kind)
    throw new Error('Montagem incompatível com este roteiro algébrico.')
  if (state.kind === 'polynomial' && (polynomialDegree(state.divisor) ?? 0) < 1)
    throw new Error('Escolha um divisor de grau 1 ou 2.')
  if (
    state.kind === 'polynomial' &&
    state.target === 'candidates' &&
    polynomialDegree(state.coefficients) === null
  )
    throw new Error(
      'O polinômio nulo se anula em todo número; o teste finito de candidatos exige um polinômio não nulo.',
    )
  if (state.kind === 'roots' && state.target === 'reciprocals' && state.roots.includes(0))
    throw new Error('Uma raiz zero não possui inverso; mude a tarefa ou as raízes.')
  if (
    state.kind === 'identity' &&
    state.target !== 'difference-squares' &&
    state.sum ** 2 < 4 * state.product
  )
    throw new Error('Essa soma e esse produto não correspondem a dois números reais.')
  return state
}
export function radicalSolutions(
  state: Extract<
    AdvancedEquationState,
    {
      kind: 'radical'
    }
  >,
) {
  const candidates = quadraticRoots(
    state.c ** 2,
    2 * state.c * state.d - state.a,
    state.d ** 2 - state.b,
  )
  return {
    candidates,
    solutions: candidates.filter((x) => {
      const radicand = state.a * x + state.b,
        right = state.c * x + state.d
      return (
        radicand >= -1e-9 &&
        right >= -1e-9 &&
        Math.abs(Math.sqrt(Math.max(0, radicand)) - right) < 1e-7
      )
    }),
  }
}
export function substitutedSolutions(
  state: Extract<
    AdvancedEquationState,
    {
      kind: 'substitution'
    }
  >,
) {
  const intermediate = quadraticRoots(state.a, state.b, state.c)
  const values = intermediate
    .flatMap((t) => quadraticRoots(1, state.innerLinear, -t))
    .sort((a, b) => a - b)
  return {
    intermediate,
    solutions: values.filter(
      (x, index) => index === 0 || Math.abs(x - (values[index - 1] ?? x)) > 1e-8,
    ),
  }
}
export function nonlinearSolutions(
  state: Extract<
    AdvancedEquationState,
    {
      kind: 'nonlinear'
    }
  >,
): {
  x: number
  y: number
}[] {
  if (state.model === 'sum-product')
    return quadraticRoots(1, -state.sum, state.product).map((x) => ({ x, y: state.sum - x }))
  const offset = state.intercept - state.centerY
  return quadraticRoots(
    1 + state.slope ** 2,
    2 * (state.slope * offset - state.centerX),
    state.centerX ** 2 + offset ** 2 - state.radius ** 2,
  ).map((x) => ({ x, y: state.slope * x + state.intercept }))
}
export function absoluteEndpoints(
  state: Extract<
    AdvancedEquationState,
    {
      kind: 'absolute'
    }
  >,
): number[] {
  if (state.radius < 0) return []
  return [
    ...new Set([(-state.radius - state.b) / state.a, (state.radius - state.b) / state.a]),
  ].sort((a, b) => a - b)
}
export function advancedEquationSummary(state: AdvancedEquationState): string {
  switch (state.kind) {
    case 'polynomial': {
      const division = polynomialDivision(state.coefficients, state.divisor)
      const task = {
        value: 'valor de P na entrada',
        degree: 'grau de P',
        'coefficient-sum': 'soma dos coeficientes',
        remainder: 'valor do resto na entrada',
        quotient: 'valor do quociente na entrada',
        candidates: 'candidatos a raízes racionais',
      }[state.target]
      return `P(x)=${polynomialText(state.coefficients)}; D(x)=${polynomialText(state.divisor)}; entrada x=${state.input}. Q, coeficientes do grau 0 em diante: ${division.quotient.map(fractionText).join(', ')}; R: ${division.remainder.map(fractionText).join(', ')}. P=DQ+R e grau R < grau D, quando R não é zero. Tarefa: ${task}.`
    }
    case 'roots': {
      const task = {
        roots: 'raízes distintas',
        sum: 'soma das raízes',
        product: 'produto das raízes',
        pairs: 'soma dos produtos dois a dois',
        squares: 'soma dos quadrados das raízes',
        reciprocals: 'soma dos inversos das raízes',
        coefficient: `coeficiente de x^${state.coefficient}`,
      }[state.target]
      return `P(x)=${state.leading}${state.roots.map((root) => `(x−(${root}))`).join('')}=${polynomialText(factoredCoefficients(state.roots, state.leading))}. As raízes repetidas têm multiplicidade; a lista de soluções distintas não repete valores. Tarefa: ${task}.`
    }
    case 'power':
      return `P(x)=${state.factor}x^${state.exponent}+(${state.constant}); divisor x−(${state.root}). O resto constante é P(${state.root}). Aritmética inteira exata até expoente 100.`
    case 'identity':
      return state.target === 'difference-squares'
        ? `a=${state.left}, b=${state.right}; a²−b²=(a−b)(a+b).`
        : `a+b=${state.sum}; ab=${state.product}. Investigar ${state.target === 'cubes' ? 'a³+b³' : state.target === 'difference' ? '(a−b)²' : 'a²+b²'}.`
    case 'radical':
      return `√(${state.a}x+(${state.b}))=${state.c}x+(${state.d}). Domínio: ${state.a}x+(${state.b})≥0, e o lado direito também deve ser não negativo. Elevar ao quadrado produz candidatos, não soluções automáticas.`
    case 'substitution':
      return `t=x²+(${state.innerLinear})x; ${state.a}t²+(${state.b})t+(${state.c})=0. Cada valor real de t exige resolver x²+(${state.innerLinear})x=t e verificar se há x real.`
    case 'absolute':
      return state.target === 'minimum'
        ? `Distâncias |x−(${state.p})|+|x−(${state.q})|; ponto móvel x=${state.probe}; soma atual ${Math.abs(state.probe - state.p) + Math.abs(state.probe - state.q)}.`
        : `|${state.a}x+(${state.b})| ${state.target === 'equation' ? '=' : state.target === 'closed' ? '≤' : '<'} ${state.radius}. Módulo é distância, portanto nunca negativo.`
    case 'nonlinear':
      return state.model === 'sum-product'
        ? `x+y=${state.sum}; xy=${state.product}. Substituir y=${state.sum}−x produz x²−(${state.sum})x+(${state.product})=0.`
        : `y=${state.slope}x+(${state.intercept}); (x−(${state.centerX}))²+(y−(${state.centerY}))²=${state.radius ** 2}. Cada solução é um ponto comum às duas curvas.`
  }
}
export const advancedEquationsTool: ToolModule = {
  family: 'L08',
  modes: advancedEquationModes,
  parse: parseAdvancedEquation,
}
