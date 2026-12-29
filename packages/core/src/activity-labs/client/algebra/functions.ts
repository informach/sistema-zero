// Superfície pública extraída do motor e26917c: geometria, controles e leitura de estado; sem avaliação.
// Adaptado de informach/informach-apps, Missão Saber, e26917c48774e10cd3587b060056de831790f597.
import { z } from 'zod'
import type { ToolLaunch, ToolModule } from '../types'
import { expressionDomainCuts, expressionPoint } from './math'
import { assertMode } from './shared'
export const functionModes = [
  'relacao-dominio-imagem',
  'afim',
  'quadratica',
  'ler-transformar-graficos',
  'modelar-compor-inverter',
  'raizes-graficas',
  'retas-inclinacao',
  'intersecoes-sistemas',
  'circunferencia',
  'intersecoes',
  'intervalos-sinais',
]
export const functionStateSchema = z
  .object({
    a: z
      .number()
      .min(-5)
      .max(5)
      .refine((value) => Number.isInteger(value * 2)),
    b: z.number().int().min(-8).max(8),
    c: z.number().int().min(-8).max(8),
    input: z
      .number()
      .min(-10)
      .max(10)
      .refine((value) => Number.isInteger(value * 2)),
    secondSlope: z
      .number()
      .min(-4)
      .max(4)
      .refine((value) => Number.isInteger(value * 2)),
    secondIntercept: z.number().int().min(-8).max(8),
    domainMin: z.number().int().min(-10).max(9),
    domainMax: z.number().int().min(-9).max(10),
    includeMin: z.boolean(),
    includeMax: z.boolean(),
    expression: z.string().trim().min(1).max(120),
    shape: z.enum(['linear', 'quadratic', 'reciprocal', 'sqrt', 'log', 'expression']),
    operation: z.enum(['compose', 'inverse']),
  })
  .strict()
  .refine((s) => s.domainMin < s.domainMax, 'O início do domínio deve ser menor que o fim.')
export type FunctionState = z.infer<typeof functionStateSchema>
export function parseFunction(launch: ToolLaunch, raw: unknown) {
  assertMode(launch, 'L11', functionModes)
  const state = functionStateSchema.parse(raw)
  expressionDomainCuts(state.expression)
  if (launch.mode === 'circunferencia' && state.c < 1) throw new Error('O raio deve ser positivo.')
  return state
}
export function insideDomain(s: FunctionState, x: number) {
  return (
    (s.includeMin ? x >= s.domainMin : x > s.domainMin) &&
    (s.includeMax ? x <= s.domainMax : x < s.domainMax)
  )
}
export function functionExpression(launch: ToolLaunch, s: FunctionState): string {
  if (
    ['afim', 'retas-inclinacao', 'intersecoes-sistemas', 'modelar-compor-inverter'].includes(
      launch.mode,
    )
  )
    return `${s.a}*x+(${s.b})`
  if (launch.mode === 'ler-transformar-graficos') return `${s.a}*(x-(${s.b}))^2+(${s.c})`
  if (['quadratica', 'raizes-graficas', 'intersecoes', 'intervalos-sinais'].includes(launch.mode))
    return `${s.a}*x^2+(${s.b})*x+(${s.c})`
  if (s.shape === 'linear') return `${s.a}*x+(${s.b})`
  if (s.shape === 'quadratic') return `${s.a}*x^2+(${s.b})*x+(${s.c})`
  if (s.shape === 'reciprocal') return `${s.a}/(x-(${s.b}))+(${s.c})`
  if (s.shape === 'sqrt') return `${s.a}*sqrt(x-(${s.b}))+(${s.c})`
  if (s.shape === 'log') return `${s.a}*log(x-(${s.b}))+(${s.c})`
  return s.expression
}
export function functionPoint(
  launch: ToolLaunch,
  s: FunctionState,
  x: number,
):
  | {
      value: number
      error?: never
      limit?: never
    }
  | {
      value?: never
      error: string
      limit?: boolean
    } {
  if (!insideDomain(s, x)) return { error: 'Entrada fora do intervalo de domínio escolhido.' }
  return expressionPoint(functionExpression(launch, s), x)
}
export function operationPoint(s: FunctionState, x: number): ReturnType<typeof functionPoint> {
  if (s.operation === 'inverse' && s.a === 0) return { error: 'sem inversa' }
  const intermediate =
    s.operation === 'compose' ? s.secondSlope * x + s.secondIntercept : (x - s.b) / s.a
  if (!insideDomain(s, intermediate)) return { error: 'fora do domínio' }
  return { value: s.operation === 'compose' ? s.a * intermediate + s.b : intermediate }
}
export function operationDomain(s: FunctionState) {
  if (s.operation === 'inverse') {
    if (s.a === 0) return null
    const endpoints = [
      { x: s.a * s.domainMin + s.b, included: s.includeMin },
      { x: s.a * s.domainMax + s.b, included: s.includeMax },
    ].sort((left, right) => left.x - right.x)
    return endpoints
  }
  if (s.secondSlope === 0) return insideDomain(s, s.secondIntercept) ? [] : null
  return [
    { x: (s.domainMin - s.secondIntercept) / s.secondSlope, included: s.includeMin },
    { x: (s.domainMax - s.secondIntercept) / s.secondSlope, included: s.includeMax },
  ].sort((left, right) => left.x - right.x)
}
export function operationSegments(s: FunctionState) {
  const domain = operationDomain(s)
  if (domain === null) return []
  const min = Math.max(-10, domain[0]?.x ?? -10),
    max = Math.min(10, domain[1]?.x ?? 10)
  if (min >= max) return []
  // Domain endpoints are rendered with their own open/closed markers.
  const value = (x: number) =>
    s.operation === 'compose'
      ? s.a * (s.secondSlope * x + s.secondIntercept) + s.b
      : (x - s.b) / s.a
  return [
    { x: min, y: value(min) },
    { x: max, y: value(max) },
  ]
}
/** Separate path segments at undefined points and steep jumps; never draw across a pole. */
export function graphSegments(launch: ToolLaunch, s: FunctionState, samples = 320) {
  if (!Number.isInteger(samples) || samples < 10 || samples > 1000)
    throw new Error('Resolução de gráfico inválida.')
  const segments: {
    x: number
    y: number
  }[][] = []
  const cuts = expressionDomainCuts(functionExpression(launch, s))
  const inputs = [
    ...new Set([
      ...Array.from({ length: samples + 1 }, (_, index) => -10 + (20 * index) / samples),
      ...cuts.filter((x) => x >= -10 && x <= 10),
      s.domainMin,
      s.domainMax,
    ]),
  ].sort((a, b) => a - b)
  let current: {
    x: number
    y: number
  }[] = []
  let previous: number | undefined
  for (const [index, x] of inputs.entries()) {
    const result = functionPoint(launch, s, x)
    const previousX = inputs[index - 1] ?? x
    const crossesBoundary = index > 0 && cuts.some((cut) => cut > previousX && cut < x)
    if (
      result.value === undefined ||
      Math.abs(result.value) > 10 ||
      crossesBoundary ||
      (previous !== undefined && Math.abs(result.value - previous) > 3)
    ) {
      if (current.length > 0) segments.push(current)
      current = []
      previous = result.value
      continue
    }
    current.push({ x, y: result.value })
    previous = result.value
  }
  if (current.length > 0) segments.push(current)
  return segments
}
export function functionSummary(launch: ToolLaunch, s: FunctionState) {
  if (launch.mode === 'circunferencia')
    return `Circunferência de centro (${s.a}; ${s.b}) e raio ${s.c}; ponto de teste (${s.input}; ${s.secondIntercept}). Equação (x − ${s.a})² + (y − ${s.b})² = ${s.c ** 2}.`
  const second =
    ['intersecoes', 'intersecoes-sistemas'].includes(launch.mode) ||
    (launch.mode === 'modelar-compor-inverter' && s.operation === 'compose')
  return `f(x) = ${functionExpression(launch, s)}. Domínio de f ${s.includeMin ? '[' : ']'}${s.domainMin}; ${s.domainMax}${s.includeMax ? ']' : '['}, respeitando as restrições da expressão. Entrada ${s.input}.${second ? ` g(x) = ${s.secondSlope}x + ${s.secondIntercept}, definida para todo real.` : ''}${launch.mode === 'modelar-compor-inverter' ? (s.operation === 'inverse' ? ' Investigar f⁻¹: sua entrada deve pertencer à imagem de f.' : ' Investigar f(g(x)): g(x) deve pertencer ao domínio de f.') : ''}`
}
export const functionsTool: ToolModule = {
  family: 'L11',
  modes: functionModes,
  parse: parseFunction,
}
