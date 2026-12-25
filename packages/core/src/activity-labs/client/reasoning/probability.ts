// Superfície pública extraída do motor e26917c: geometria, controles e leitura de estado; sem avaliação.
// Adaptado de informach/informach-apps, Missão Saber, e26917c48774e10cd3587b060056de831790f597.
import { z } from 'zod'
import type { ToolLaunch, ToolModule } from '../types'
import { casoDoVisionario } from '../visionario'
import { cardsTool } from './cards'
import { ensureMode } from './common'
import { diceTool } from './dice'
export const probabilitySchema = z
  .object({
    red: z.number().int().min(0).max(6),
    blue: z.number().int().min(0).max(6),
    replacement: z.boolean(),
    trials: z.number().int().min(0).max(1000),
    seed: z.number().int().min(1).max(2147483646),
    prizeCents: z.number().int().min(0).max(10000),
    ticketCents: z.number().int().min(0).max(10000),
  })
  .strict()
export type ProbabilityState = z.infer<typeof probabilitySchema>
type Event = 'red' | 'both-red' | 'one-red' | 'any-red' | 'same-color' | 'conditional' | 'gain'
export const probabilityDefinitions: Record<
  string,
  {
    title: string
    event: Event
    question: string
  }
> = {
  'favoraveis-e-possiveis': {
    title: 'Veja cada ficha possível',
    event: 'red',
    question:
      'Uma ficha sai da urna ao acaso, e todas têm a mesma chance. Qual é a probabilidade de sair uma vermelha?',
  },
  'espaco-amostral': {
    title: 'Resultados físicos e cores',
    event: 'one-red',
    question: 'Retire duas fichas. Qual é a probabilidade de sair exatamente uma vermelha?',
  },
  'comparar-chances': {
    title: 'Mais fichas não é a mesma coisa que mais chance',
    event: 'red',
    question:
      'Mude as quantidades e compare as vermelhas com o total. Na urna que está na tela, qual é a chance de sair uma vermelha?',
  },
  'reposicao-e-ordem': {
    title: 'A segunda retirada depende da primeira?',
    event: 'both-red',
    question:
      'Qual é a probabilidade de saírem duas vermelhas seguidas? Compare devolver e não devolver a primeira ficha.',
  },
  'arvore-com-sem-reposicao': {
    title: 'Uma árvore de duas retiradas',
    event: 'one-red',
    question:
      'Em duas retiradas, qual é a probabilidade de sair exatamente uma vermelha? Ela pode vir primeiro ou por último.',
  },
  'frequencia-e-teoria': {
    title: 'Uma amostra não é uma promessa',
    event: 'red',
    question:
      'Simule várias retiradas e compare com a conta. Pela conta, qual é a probabilidade de sair uma vermelha?',
  },
  'contagem-combinatoria': {
    title: 'Contar duplas para calcular chances',
    event: 'both-red',
    question:
      'Duas fichas saem, e nenhuma volta para a urna. Qual é a chance de as duas serem vermelhas?',
  },
  'uniao-complemento-independencia': {
    title: 'Pelo menos uma, pela união ou pelo complemento',
    event: 'any-red',
    question: 'Em duas retiradas, qual é a probabilidade de sair pelo menos uma vermelha?',
  },
  'condicional-arvore-tabela': {
    title: 'Sabemos que a primeira foi azul',
    event: 'conditional',
    question: 'A primeira ficha foi azul. Qual é a probabilidade de a segunda ser vermelha?',
  },
  'valor-esperado-e-risco': {
    title: 'Resultado médio e resultado de uma rodada',
    event: 'gain',
    question:
      'Cada rodada retira duas fichas. O prêmio só sai se as duas forem vermelhas, e a entrada é paga sempre. Em média, quanto se ganha ou se perde por rodada, em reais?',
  },
}
export function probabilityDefinition(launch: ToolLaunch) {
  ensureMode(launch, 'L13', Object.keys(probabilityDefinitions))
  const definition = probabilityDefinitions[launch.mode]
  if (!definition) throw new Error('Modelo de probabilidade não publicado.')
  if (definition.event === 'any-red' && casoDoVisionario(launch))
    return { ...definition, event: 'same-color' as const }
  return definition
}
export function parseProbability(launch: ToolLaunch, raw: unknown) {
  const definition = probabilityDefinition(launch)
  const state = probabilitySchema.parse(raw)
  const minimum = definition.event === 'red' || state.replacement ? 1 : 2
  if (state.red + state.blue < minimum)
    throw new Error('A urna precisa ter fichas suficientes para as retiradas.')
  if (definition.event === 'conditional' && state.blue === 0)
    throw new Error('Para a primeira ser azul, a urna precisa de pelo menos uma ficha azul.')
  if (launch.mode === 'contagem-combinatoria' && state.replacement)
    throw new Error('A escolha de duplas deste roteiro é sem reposição.')
  return state
}
export type Outcome = {
  id: string
  first: string
  second: string | null
  favorable: boolean
  eligible: boolean
}
export function probabilityOutcomes(launch: ToolLaunch, state: ProbabilityState): Outcome[] {
  const event = probabilityDefinition(launch).event
  const balls = [
    ...Array.from({ length: state.red }, (_, i) => `V${i + 1}`),
    ...Array.from({ length: state.blue }, (_, i) => `A${i + 1}`),
  ]
  if (event === 'red')
    return balls.map((first) => ({
      id: first,
      first,
      second: null,
      favorable: first.startsWith('V'),
      eligible: true,
    }))
  return balls.flatMap((first) =>
    balls
      .filter((second) => state.replacement || first !== second)
      .map((second) => {
        const reds = Number(first.startsWith('V')) + Number(second.startsWith('V'))
        return {
          id: `${first}→${second}`,
          first,
          second,
          eligible: event !== 'conditional' || first.startsWith('A'),
          favorable:
            event === 'conditional'
              ? second.startsWith('V')
              : event === 'one-red'
                ? reds === 1
                : event === 'any-red'
                  ? reds >= 1
                  : event === 'same-color'
                    ? reds !== 1
                    : reds === 2,
        }
      }),
  )
}
export function probabilityModel(launch: ToolLaunch, state: ProbabilityState) {
  const outcomes = probabilityOutcomes(launch, state).filter((outcome) => outcome.eligible)
  const favorable = outcomes.filter((outcome) => outcome.favorable).length
  return { favorable, total: outcomes.length, probability: favorable / outcomes.length }
}
/** Park–Miller generator: the sample is reproducible from its saved seed and length. */
export function simulateProbability(launch: ToolLaunch, state: ProbabilityState) {
  const outcomes = probabilityOutcomes(launch, state)
  let seed = state.seed
  let eligible = 0
  let favorable = 0
  const recent: Outcome[] = []
  for (let trial = 0; trial < state.trials; trial++) {
    seed = (seed * 16807) % 2147483647
    const outcome = outcomes[Math.floor(((seed - 1) / 2147483646) * outcomes.length)]
    if (!outcome) throw new Error('Resultado fora do espaço amostral.')
    if (outcome.eligible) {
      eligible++
      if (outcome.favorable) favorable++
    }
    if (trial >= state.trials - 12) recent.push(outcome)
  }
  return { favorable, eligible, frequency: eligible === 0 ? null : favorable / eligible, recent }
}
const urnTool: ToolModule = {
  family: 'L13',
  modes: Object.keys(probabilityDefinitions),
  parse: parseProbability,
}
export const probabilityTool: ToolModule = {
  family: 'L13',
  modes: [...urnTool.modes, ...diceTool.modes, ...cardsTool.modes],
  parse: (launch, raw) => selectProbabilityTool(launch).parse(launch, raw),
}
function selectProbabilityTool(launch: ToolLaunch) {
  return cardsTool.modes.includes(launch.mode)
    ? cardsTool
    : diceTool.modes.includes(launch.mode)
      ? diceTool
      : urnTool
}
