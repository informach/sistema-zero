// Superfície pública extraída do motor e26917c: geometria, controles e leitura de estado; sem avaliação.
// Adaptado de informach/informach-apps, Missão Saber, e26917c48774e10cd3587b060056de831790f597.
import { z } from 'zod'
import type { ToolLaunch, ToolModule } from '../types'
import { formatNumber, quadraticRoots } from './math'
import { assertMode } from './shared'
export const advancedFunctionModes = [
  'vertice-e-extremos',
  'relacoes-e-funcoes',
  'inequacoes-quadraticas',
]
const integer = (min: number, max: number) => z.number().int().min(min).max(max)
export const advancedFunctionSchema = z.discriminatedUnion('kind', [
  z
    .object({
      kind: z.literal('vertex'),
      a: integer(-4, 4).refine((a) => a !== 0),
      b: integer(-12, 12),
      c: integer(-12, 12),
      target: z.enum(['x', 'y', 'type']),
    })
    .strict(),
  z
    .object({
      kind: z.literal('relation'),
      pairs: z
        .array(z.object({ x: integer(-4, 4), y: integer(-4, 4) }).strict())
        .min(2)
        .max(6),
    })
    .strict(),
  z
    .object({
      kind: z.literal('inequality'),
      a: integer(-4, 4).refine((a) => a !== 0),
      b: integer(-12, 12),
      c: integer(-12, 12),
      relation: z.enum(['<', '≤', '>', '≥']),
    })
    .strict(),
])
export type AdvancedFunctionState = z.infer<typeof advancedFunctionSchema>
const kinds: Record<string, AdvancedFunctionState['kind']> = {
  'vertice-e-extremos': 'vertex',
  'relacoes-e-funcoes': 'relation',
  'inequacoes-quadraticas': 'inequality',
}
export function parseAdvancedFunction(launch: ToolLaunch, raw: unknown): AdvancedFunctionState {
  assertMode(launch, 'L11', advancedFunctionModes)
  const state = advancedFunctionSchema.parse(raw)
  if (kinds[launch.mode] !== state.kind)
    throw new Error('A representação pertence a outro roteiro de funções.')
  return state
}
export function vertex(state: { a: number; b: number; c: number }) {
  const x = -state.b / (2 * state.a)
  return { x, y: state.c - state.b ** 2 / (4 * state.a) }
}
export function advancedFunctionSummary(state: AdvancedFunctionState) {
  if (state.kind === 'relation')
    return `Relação: ${state.pairs.map(({ x, y }) => `${x}→${y}`).join('; ')}. Domínio: ${[...new Set(state.pairs.map(({ x }) => x))].sort((a, b) => a - b).join(', ')}; imagem: ${[...new Set(state.pairs.map(({ y }) => y))].sort((a, b) => a - b).join(', ')}. Repetir o mesmo par não cria uma nova saída.`
  if (state.kind === 'vertex') {
    const point = vertex(state)
    return `f(x)=${state.a}x²+(${state.b})x+(${state.c}), para todo real x. Forma de vértice: ${state.a}(x−(${formatNumber(point.x)}))²+(${formatNumber(point.y)}). ${state.a > 0 ? 'Mínimo' : 'Máximo'} no vértice. Tarefa: ${{ x: 'entrada do vértice', y: 'valor extremo', type: 'máximo ou mínimo' }[state.target]}.`
  }
  return `${state.a}x²+(${state.b})x+(${state.c}) ${state.relation} 0. Discriminante ${state.b ** 2 - 4 * state.a * state.c}; raízes ${quadraticRoots(state.a, state.b, state.c).map(formatNumber).join('; ') || 'nenhuma'}. As raízes particionam a reta; raiz dupla não troca o sinal.`
}
export const advancedFunctionsTool: ToolModule = {
  family: 'L11',
  modes: advancedFunctionModes,
  parse: parseAdvancedFunction,
}
