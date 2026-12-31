import { z } from 'zod'
import { topicIds } from './topics'

export { topicIds }
export const infoNames = {
  nome: 'Nome do filho, menino ou menina',
  idade: 'Idade do filho',
  assunto: 'Assunto que ele adora',
  exercitar: 'O que vale a pena ele exercitar',
  participar: 'Jeito de participar',
}
export type Info = keyof typeof infoNames
export const infos = Object.keys(infoNames) as Info[]
export const unique = (items: readonly unknown[]) => new Set(items).size === items.length
export const collectedSchema = z.array(z.enum(infos)).max(infos.length).refine(unique)
export const skills = [
  'memoria',
  'atencao',
  'freio',
  'persistir',
  'planejar',
  'mudar',
  'explicar',
  'pensar',
  'sentir',
] as const
export const games = [
  'lista',
  'rota',
  'mudou',
  'todos',
  'aviao',
  'contrario',
  'pousa',
  'torre',
  'caminho',
  'ordem',
  'regra',
  'fechou',
  'pista',
  'igual',
  'secreta',
  'agora',
  'historia',
  'quanto',
] as const
export const topicSchema = z
  .int()
  .min(0)
  .max(85)
  .refine((id) => !!topicIds[id])
export const answersSchema = z.strictObject({
  nome: z.strictObject({
    first: z
      .string()
      .trim()
      .min(1)
      .max(40)
      .regex(/^[\p{L}][\p{L}\p{M}’'-]*$/u),
    pronoun: z.enum(['ele', 'ela']),
  }),
  idade: z.int().min(0).max(17),
  assunto: z.array(topicSchema).min(1).max(3).refine(unique),
  exercitar: z.array(z.enum(skills)).min(1).max(9).refine(unique),
  participar: z.never().optional(),
})
export type Answers = Partial<z.infer<typeof answersSchema>>
export interface Tool {
  id: string
  slug: string
  title: string
  description: string
  art: string
  duration: string
  audience: string
  requires: Info[]
}
export const gameTool: Tool = {
  id: 'jogo',
  slug: 'criar-um-jogo',
  title: 'Criar um jogo',
  description: 'Um jogo do jeito do seu filho, com o assunto que ele adora.',
  art: 'jogo',
  duration: '5 minutos',
  audience: 'Feita para cursos de quem tem filho',
  requires: ['nome', 'idade', 'assunto', 'exercitar'],
}
export const tools: readonly Tool[] = [gameTool]
export const defaultTitle = 'Use a tela a favor do seu filho'
export const configSchema = (catalog: readonly Tool[] = tools) =>
  z.strictObject({
    title: z.string().trim().min(1).max(100),
    enabled: z
      .array(z.string().refine((id) => catalog.some((tool) => tool.id === id)))
      .max(catalog.length)
      .refine(unique),
  })
export type ToolConfig = z.infer<ReturnType<typeof configSchema>>
export interface ReadyActivity {
  id: string
  title: string
  collects: Info[]
  pair?: string
}
export const readyActivities: readonly ReadyActivity[] = []
export interface Source {
  lesson: number
  title: string
  href?: string
  collects?: Info[]
  readyId?: string
}
export function checkTools(
  enabled: string[],
  activities: Source[],
  catalog = tools,
  ready = readyActivities,
) {
  const sorted = [...activities].sort((a, b) => a.lesson - b.lesson)
  const byInfo = new Map(
    infos.map((key) => [
      key,
      sorted.filter((s) =>
        (s.readyId ? ready.find((r) => r.id === s.readyId)?.collects : s.collects)?.includes(key),
      ),
    ]),
  )
  const checks = enabled.flatMap((id) => {
    const tool = catalog.find((t) => t.id === id)
    if (!tool) return []
    const missing = tool.requires.filter((k) => !byInfo.get(k)?.length)
    return [
      {
        tool,
        missing,
        from: missing.length
          ? null
          : Math.max(0, ...tool.requires.map((k) => byInfo.get(k)?.[0]?.lesson ?? 0)),
      },
    ]
  })
  const unpaired = ready.filter(
    (a) =>
      a.pair &&
      activities.some((s) => s.readyId === a.id) &&
      !activities.some((s) => s.readyId === a.pair),
  )
  return {
    byInfo,
    checks,
    unpaired,
    warnings: [
      ...checks.flatMap(({ tool, missing }) =>
        missing.map(
          (k) =>
            '“' +
            tool.title +
            '” está ligada neste curso, e nenhuma atividade recolhe “' +
            infoNames[k] +
            '”. A ferramenta vai perguntar.',
        ),
      ),
      ...unpaired.map((a) => 'Falta a atividade que faz par com “' + a.title + '”.'),
    ],
  }
}
export const gameSchema = z
  .strictObject({
    version: z.literal(1),
    game: z.enum(games),
    topic: topicSchema,
    age: answersSchema.shape.idade,
    answer: z.int().min(0).max(2),
    seed: z.int().min(1).max(2147483647),
    custom: z.array(z.int().min(0).max(99)).min(1).max(24).optional(),
  })
  .refine(({ custom: values, game, age, answer }) => {
    if (!values) return true
    const [x = 99, y = 99] = values
    const pair = (a: number, b: number) => values.length === 2 && x < a && y < b
    const level = (age <= 4 ? 1 : age <= 6 ? 2 : age <= 9 ? 3 : age <= 12 ? 5 : 6) + answer
    switch (game) {
      case 'lista':
        return values.every((n) => n < 8) && unique(values)
      case 'rota':
        return values.length <= 8 && values.every((n) => n < 4)
      case 'mudou': {
        const positions = values.slice(0, -1)
        return (
          positions.length > 0 &&
          unique(positions) &&
          positions.every((n) => n < (level < 3 ? 6 : 8)) &&
          [20, 21, 22].includes(values.at(-1)!)
        )
      }
      case 'igual':
        return (
          values.length === (level <= 3 ? 4 : 9) &&
          values.some((n) => n < 8) &&
          values.every((n) => n < 8 || n === 16)
        )
      case 'todos':
        return pair(4, 4) && x !== y
      case 'pousa':
        return pair(10, 3) && [2, 5, 8].includes(x)
      case 'torre':
        return pair(8, 6) && y >= 2
      case 'secreta':
      case 'fechou':
        return pair(3, 8)
      case 'contrario':
      case 'caminho':
        return pair(2, 8)
      case 'regra':
        return pair(3, 3)
      case 'pista':
        return pair(8, 5)
      case 'ordem':
      case 'agora':
      case 'aviao':
        return pair(8, 8) && x !== y
      default:
        return pair(8, 8)
    }
  })
export type Game = z.infer<typeof gameSchema>
const id = z.uuid()
const data = answersSchema.partial()
export const toolCommandSchema = z.discriminatedUnion('action', [
  z.strictObject({
    action: z.literal('add'),
    data: answersSchema.pick({ nome: true, idade: true }),
  }),
  z.strictObject({
    action: z.literal('edit'),
    child: id,
    data: answersSchema.pick({ nome: true, idade: true }),
  }),
  z.strictObject({ action: z.literal('select'), child: id }),
  z.strictObject({ action: z.literal('remove'), child: id }),
  z.strictObject({ action: z.literal('activity'), child: id, lessonId: id, blockId: id, data }),
  z.strictObject({
    action: z.literal('first'),
    child: id,
    data: answersSchema.pick({ assunto: true, exercitar: true }).partial(),
  }),
  z.strictObject({
    action: z.literal('save'),
    child: id,
    game: gameSchema,
    replace: id.optional(),
  }),
  z.strictObject({ action: z.literal('drop'), child: id, id }),
])
export type ToolCommand = z.infer<typeof toolCommandSchema>
export interface SavedGame {
  id: string
  game: Game
  at: string
}
export interface Child {
  id: string
  answers: Answers
  source: Partial<
    Record<Info, { at: string; lessonId?: string; blockId?: string; origin: 'activity' | 'tool' }>
  >
  games: SavedGame[]
}
export interface ToolState {
  children: Child[]
  active?: string
  legacy?: number[]
  mapOwner?: string | null
  skillLessons?: string[]
}
export function currentChild(state: ToolState) {
  return state.children.find((x) => x.id === state.active)
}
