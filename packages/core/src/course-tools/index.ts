import { z } from 'zod'
import { topicIds } from './topics'

export { topicIds }
export const infoNames = {
  nome: 'Nome do filho, menino ou menina',
  idade: 'Idade do filho',
  assunto: 'Assunto que ele adora',
  exercitar: 'O que vale a pena ele exercitar',
  participar: 'Como costuma ser um dia comum',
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
  participar: z.enum(['tempo', 'corrido', 'parar']).optional(),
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
export const planTool: Tool = {
  id: 'plano',
  slug: 'plano-telas-aliadas',
  title: 'Plano Telas Aliadas',
  description: 'A semana pronta, com a frase de cada dia e os cinco usos da tela.',
  art: 'plano',
  duration: '3 minutos',
  audience: 'Feita para cursos de quem tem filho',
  requires: ['nome', 'idade', 'assunto', 'exercitar', 'participar'],
}
export const dizerTool: Tool = {
  id: 'dizer',
  slug: 'o-que-eu-digo-agora',
  title: 'O que eu digo agora?',
  description: 'Uma frase pra hora em que você não sabe o que falar.',
  art: 'fala',
  duration: '1 minuto',
  audience: 'Feita para cursos de quem tem filho',
  requires: ['nome', 'idade', 'assunto'],
}
export const tools: readonly Tool[] = [dizerTool, gameTool, planTool]
export const defaultTitle = 'Use a tela a favor do seu filho'
export const configSchema = (catalog: readonly Tool[] = tools) =>
  z
    .strictObject({
      title: z.string().trim().min(1).max(100),
      release: z.record(z.string(), z.uuid().nullable()),
      enabled: z
        .array(z.string().refine((id) => catalog.some((tool) => tool.id === id)))
        .max(catalog.length)
        .refine(unique),
    })
    .refine(
      (x) =>
        Object.keys(x.release).length === x.enabled.length &&
        x.enabled.every((id) => Object.hasOwn(x.release, id)),
      'Escolha uma aula para cada ferramenta.',
    )
export type ToolConfig = z.infer<ReturnType<typeof configSchema>>
export function lessonTools(config: ToolConfig | null | undefined, lessonId: string) {
  return config?.enabled.filter((id) => config.release[id] === lessonId) ?? []
}
export interface ToolGate {
  open: boolean
  lessonId: string | null
  number?: number
  lessonTitle?: string
  remaining?: number
  nextId?: string
  started?: boolean
  sequential?: boolean
}
export type CourseToolView = ToolConfig & { gates: Record<string, ToolGate> }
export function remapTools(
  config: ToolConfig,
  lookup: (id: string) => string | undefined,
): ToolConfig {
  return {
    ...config,
    release: Object.fromEntries(
      config.enabled.map((id) => {
        const from = config.release[id]
        return [id, from ? (lookup(from) ?? null) : null]
      }),
    ),
  }
}
export function releaseView(
  config: ToolConfig,
  lessons: { id: string; title: string }[],
  completed: ReadonlySet<string>,
  unlocked: readonly string[],
  sequential: boolean,
  resume: string | null,
): CourseToolView {
  const gates: Record<string, ToolGate> = {}
  for (const id of config.enabled) {
    const lessonId = config.release[id] ?? null,
      index = lessons.findIndex((l) => l.id === lessonId)
    const lesson = lessons[index]
    const open = !lesson || completed.has(lesson.id) || unlocked.includes(id)
    const missing = lessons.slice(0, index + 1).filter((l) => !completed.has(l.id))
    gates[id] = {
      open,
      lessonId,
      ...(lesson
        ? {
            lessonTitle: lesson.title,
            number: index + 1,
            sequential,
            started: completed.size > 0,
            nextId: sequential ? (resume ?? missing[0]?.id) : lesson.id,
            ...(sequential ? { remaining: missing.length } : {}),
          }
        : {}),
    }
  }
  return { ...config, gates }
}

import { lessons } from './lesson-copy'

export { lessons }
export interface ReadyActivity {
  instructions: string
  goal: string
  id: string
  title: string
  collects: Info[]
  pair?: string
  description?: string
}
export const readyActivities: readonly ReadyActivity[] = [
  {
    instructions: lessons[0].instructions,
    goal: lessons[0].goal,
    id: 'antes-de-comecar',
    pair: 'antes-de-ir',
    title: 'Antes de começar',
    description: 'As quatro perguntas, antes do primeiro vídeo.',
    collects: [],
  },
  {
    instructions: lessons[1].instructions,
    goal: lessons[1].goal,
    id: 'mapa-de-interesses',
    title: 'Mapa de interesses do meu filho',
    description: 'Quem é o filho, do que ele gosta e o que faz na tela.',
    collects: ['nome', 'idade', 'assunto'],
  },
  {
    instructions: lessons[2].instructions,
    goal: lessons[2].goal,
    id: 'o-que-entrou-em-acao',
    title: 'O que entrou em ação?',
    description: 'Seis cenas para reconhecer a habilidade.',
    collects: [],
  },
  {
    instructions: lessons[3].instructions,
    goal: lessons[3].goal,
    id: 'o-que-treinar',
    title: 'O que a tela pode ajudar seu filho a treinar',
    description: 'A pessoa escolhe uma ou duas dificuldades do filho.',
    collects: ['exercitar'],
  },
  {
    instructions: lessons[4].instructions,
    goal: lessons[4].goal,
    id: 'tres-jeitos-de-ajudar',
    title: 'Três jeitos de ajudar',
    description: 'Quatro momentos da semana, com o jeito e a frase.',
    collects: ['participar'],
  },
  {
    instructions: lessons[5].instructions,
    goal: lessons[5].goal,
    id: 'assiste-comigo',
    title: 'Assiste comigo?',
    description: 'Um desenho de um minuto e três conversas.',
    collects: [],
  },
  {
    instructions: lessons[6].instructions,
    goal: lessons[6].goal,
    id: 'uma-rodada-do-seu-lado',
    title: 'Uma rodada do seu lado',
    description: 'Observar uma partida e escolher a pista.',
    collects: [],
  },
  {
    instructions: lessons[7].instructions,
    goal: lessons[7].goal,
    id: 'quem-ta-do-outro-lado',
    title: 'Quem tá do outro lado?',
    description: 'Uma chamada, uma mensagem e uma foto.',
    collects: [],
  },
  {
    instructions: lessons[8].instructions,
    goal: lessons[8].goal,
    id: 'da-pra-concluir-isso',
    title: 'Dá pra concluir isso?',
    description: 'Três respostas para a mesma pergunta.',
    collects: [],
  },
  {
    instructions: lessons[9].instructions,
    goal: lessons[9].goal,
    id: 'atelie-de-ideias',
    title: 'Ateliê de ideias',
    description: 'O pedido que deixa a ideia com a criança.',
    collects: [],
  },
  {
    instructions: lessons[10].instructions,
    goal: lessons[10].goal,
    id: 'esconderijo-do-filhote',
    title: 'O esconderijo do filhote',
    description: 'A pessoa cria um jogo de três telas.',
    collects: [],
  },
  {
    instructions: lessons[11].instructions,
    goal: lessons[11].goal,
    id: 'antes-de-ir',
    pair: 'antes-de-comecar',
    title: 'Antes de ir',
    description: 'As mesmas perguntas no fim, com as duas respostas lado a lado.',
    collects: [],
  },
  {
    id: 'o-que-veio-antes',
    title: 'O que veio antes?',
    instructions: 'A Luna empurra o prato em três dias. Descubra o que pesou em cada um.',
    goal: 'Treinar o olhar pro que aconteceu antes, em vez de ficar só na reação.',
    description: 'Três dias da Luna e a primeira anotação do Diário.',
    collects: [],
  },
  {
    id: 'quanto-ele-aguenta',
    title: 'Quanto ele aguenta hoje?',
    instructions: 'Treine uma espera com o Beto, de quatro anos.',
    goal: 'Acertar o tamanho da espera e perceber a hora de parar.',
    description: 'Uma espera que corre de verdade e a hora de parar.',
    collects: [],
  },
  {
    id: 'qual-pedido-cabe',
    title: 'Qual pedido cabe aqui?',
    instructions: 'O Léo, a Bia e o Tito, cada um com o seu jeito de se comunicar.',
    goal: 'Escolher um pedido que a criança consiga fazer mesmo nervosa, e atender na hora.',
    description: 'Três crianças, e o pedido que cada uma consegue fazer.',
    collects: [],
  },
  {
    id: 'treino-da-hora-dificil',
    title: 'Treino da hora difícil',
    instructions: 'Uma festa de aniversário, com a Lia, de seis anos. Você decide o que fazer.',
    goal: 'Ensaiar com calma o que você vai precisar fazer com o coração disparado.',
    description: 'Cinco momentos de uma crise numa festa.',
    collects: [],
  },
]
export interface Source {
  optional?: boolean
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
  ready: readonly Omit<ReadyActivity, 'instructions' | 'goal'>[] = readyActivities,
  release: Record<string, number | undefined> = {},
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
    const when = release[id] ?? Infinity
    const late = tool.requires.filter((k) => (byInfo.get(k)?.[0]?.lesson ?? 0) > when)
    const optional = tool.requires.filter(
      (k) =>
        byInfo.get(k)?.some((s) => s.lesson <= when) &&
        !byInfo.get(k)?.some((s) => s.lesson <= when && !s.optional),
    )
    const n = missing.length + late.length
    const summary =
      n > 1
        ? 'Confira ' + (n === 2 ? 'duas' : n) + ' informações'
        : missing.length
          ? 'Falta uma informação'
          : late.length
            ? 'Uma informação chega depois'
            : optional.length
              ? 'Quem fez as atividades já chega com tudo'
              : 'Quando abrir, já tem tudo o que precisa'
    return [
      {
        tool,
        late,
        optional,
        summary,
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
      ...checks.flatMap(({ tool, late }) =>
        late.map(
          (k) =>
            '“' +
            infoNames[k] +
            '” só chega depois de “' +
            tool.title +
            '” abrir. A ferramenta vai perguntar.',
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
const takeawaySchema = z.strictObject({
  practice: z.enum(['wait', 'request']).optional(),
  lessonId: id,
  topic: topicSchema.nullable(),
  use: z.number().int().min(0).max(4),
  workshop: z.boolean(),
  fixed: z.enum(['memory', 'days', 'unknown']).optional(),
  variant: z.number().int().min(0).max(2),
  partner: z.number().int().min(0).max(3),
})
export type Takeaway = z.infer<typeof takeawaySchema>
export type ActivityIdeas = Pick<
  import('./plan').Catalog,
  'topics' | 'help' | 'alternatives' | 'ready' | 'trains'
>
export const surveySchema = z.strictObject({
  belief: z.number().int().min(0).max(3).optional(),
  idea: z.string().max(600).optional(),
  recognize: z.number().int().min(0).max(2).optional(),
  example: z.string().max(600).optional(),
  times: z.number().int().min(0).max(3).optional(),
})
export type Survey = z.infer<typeof surveySchema>
export interface Reflection {
  start?: Survey
  end?: Survey
  due?: string
  child?: string
  sent?: boolean
  consent?: string
  week?: number
}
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
  z.strictObject({ action: z.literal('ideas') }),
  z.strictObject({
    action: z.literal('survey'),
    lessonId: id,
    blockId: id,
    phase: z.enum(['start', 'end']),
    data: surveySchema,
    finished: z.boolean(),
    child: id.optional(),
  }),
  z.strictObject({ action: z.literal('week'), child: id, times: z.number().int().min(0).max(3) }),
  z.strictObject({
    action: z.literal('map'),
    lessonId: id,
    blockId: id,
    child: id,
    topics: z.array(topicSchema).max(3).refine(unique),
    uses: z.array(z.number().int().min(0).max(63)).max(3),
  }),
  z.strictObject({
    action: z.literal('takeaway'),
    child: id.nullable(),
    idea: takeawaySchema,
    operation: z.enum(['agree', 'cancel', 'reply']),
  }),
  z.strictObject({ action: z.literal('select'), child: id }),
  z.strictObject({ action: z.literal('remove'), child: id }),
  z.strictObject({
    action: z.literal('activity'),
    child: id,
    lessonId: id,
    blockId: id,
    data: data.extend({ exercitar: z.array(z.enum(skills)).max(2).refine(unique).optional() }),
  }),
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
  usos?: Record<number, number>
  takeaway?: Takeaway
  practiceIdea?: Takeaway
  games: SavedGame[]
}
export interface ToolState {
  practiceIdea?: Takeaway
  guestIdea?: Takeaway
  reflection?: Reflection
  legacyUses?: number
  weekDue?: boolean
  ideas?: ActivityIdeas
  children: Child[]
  active?: string
  legacy?: number[]
  mapOwner?: string | null
  skillLessons?: string[]
  activityLessons?: { id: string; readyId: string }[]
}
export function currentChild(state: ToolState) {
  return state.children.find((x) => x.id === state.active)
}

export function applyToolCommand(
  state: ToolState,
  cmd: ToolCommand,
  at: string,
  invalid: () => never,
): ToolState {
  if (cmd.action === 'ideas') return state
  if (cmd.action === 'survey') {
    if (cmd.child && !state.children.some((x) => x.id === cmd.child)) invalid()
    const r = state.reflection ?? {}
    const data = { ...cmd.data }
    if (data.recognize !== 2) delete data.example
    if (cmd.phase === 'end') {
      delete data.times
      if (cmd.finished) {
        if (data.belief === undefined || data.recognize === undefined) invalid()
        if (!r.due) {
          r.due = new Date(Date.parse(at) + 7 * 86400000).toISOString()
          r.child = cmd.child
          r.consent = crypto.randomUUID()
        }
      }
    }
    r[cmd.phase] = data
    state.reflection = r
    return state
  }
  if (cmd.action === 'add') {
    if (state.children.length >= 30) invalid()
    const id = crypto.randomUUID()
    const source = { origin: 'tool' as const, at }
    const legacy = !state.children.length && state.mapOwner !== null ? state.legacy : undefined
    const child = {
      id,
      answers: { ...cmd.data, ...(legacy ? { assunto: legacy } : {}) },
      source: {
        nome: source,
        idade: source,
        ...(legacy ? { assunto: { at, origin: 'activity' as const } } : {}),
      },
      games: [],
    }
    return {
      ...state,
      legacy: undefined,
      mapOwner: state.mapOwner === undefined ? (state.children[0]?.id ?? id) : state.mapOwner,
      active: id,
      children: [...state.children, child],
    }
  }
  if (cmd.action === 'takeaway' && cmd.idea.practice) {
    const owner = cmd.child ? state.children.find((c) => c.id === cmd.child) : state
    if (!owner) invalid()
    if (cmd.operation === 'agree') owner.practiceIdea = cmd.idea
    else if (
      owner.practiceIdea &&
      Object.entries(cmd.idea).every(([key, v]) => Reflect.get(owner.practiceIdea!, key) === v)
    )
      delete owner.practiceIdea
    return state
  }
  if (cmd.action === 'takeaway' && !cmd.child) {
    if (cmd.operation === 'agree') state.guestIdea = cmd.idea
    else if (state.guestIdea?.lessonId === cmd.idea.lessonId) delete state.guestIdea
    return state
  }
  const child = state.children.find((x) => x.id === cmd.child)
  if (!child) invalid()
  if (cmd.action === 'week') {
    const r = state.reflection
    if (!r?.due || r.due > at || (r.child && r.child !== child.id)) invalid()
    r.week ??= cmd.times
    return state
  }
  if (cmd.action === 'map') {
    if (cmd.topics.length !== cmd.uses.length) invalid()
    child.usos = Object.fromEntries(cmd.topics.map((id, i) => [id, cmd.uses[i] ?? 0]))
    if (cmd.topics.length) child.answers.assunto = cmd.topics
    else delete child.answers.assunto
    child.source.assunto = { origin: 'activity', lessonId: cmd.lessonId, blockId: cmd.blockId, at }
    return state
  }
  if (cmd.action === 'takeaway') {
    const previous = child.takeaway
    if (cmd.operation === 'agree') child.takeaway = cmd.idea
    else if (
      previous &&
      Object.entries(cmd.idea).every(([key, v]) => Reflect.get(previous, key) === v)
    )
      delete child.takeaway
    return state
  }
  if (cmd.action === 'remove') {
    if (state.reflection?.child === child.id) {
      delete state.reflection.child
      delete state.reflection.consent
    }
    if ((state.mapOwner === undefined ? state.children[0]?.id : state.mapOwner) === child.id)
      state.mapOwner = null
    state.children = state.children.filter((x) => x !== child)
    if (child.id === state.active) state.active = state.children[0]?.id
  } else if (cmd.action === 'select') state.active = child.id
  else if (cmd.action === 'save') {
    // Uma nova tentativa após perder a conexão não deve duplicar o mesmo jogo.
    const game = cmd.game
    const existing =
      !cmd.replace &&
      child.games.find(
        ({ game: g }) =>
          g.seed === game.seed &&
          g.version === game.version &&
          g.game === game.game &&
          g.topic === game.topic &&
          g.age === game.age &&
          g.answer === game.answer &&
          g.custom?.join(',') === game.custom?.join(','),
      )
    const id = cmd.replace ?? (existing ? existing.id : crypto.randomUUID())
    if (cmd.replace && !child.games.some((x) => x.id === id)) invalid()
    if (!cmd.replace && !existing && child.games.length >= 300) invalid()
    child.games = [{ id, at, game: cmd.game }, ...child.games.filter((x) => x.id !== id)]
  } else if (cmd.action === 'drop') child.games = child.games.filter((x) => x.id !== cmd.id)
  else {
    for (const key of Object.keys(cmd.data) as Info[]) {
      if (cmd.action === 'first' && child.answers[key] !== undefined) continue
      if (cmd.action === 'activity' && key === 'exercitar' && cmd.data.exercitar?.length === 0) {
        delete child.answers.exercitar
        delete child.source.exercitar
        continue
      }
      Object.assign(child.answers, { [key]: Reflect.get(cmd.data, key) })
      child.source[key] =
        cmd.action === 'activity'
          ? { origin: 'activity', at, lessonId: cmd.lessonId, blockId: cmd.blockId }
          : { origin: 'tool', at }
    }
  }
  return state
}
