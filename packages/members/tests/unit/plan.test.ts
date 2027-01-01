import { expect, test } from 'bun:test'
import type { Child } from '@sistemazero/core/course-tools'
import { planCommandSchema } from '@sistemazero/core/course-tools/plan-commands'
import { requiredTool, requireToolGrant } from '../../src/application/learning/course-tools'
import {
  initialPlan,
  localDay,
  monday,
  plusDays,
  runPlan,
} from '../../src/application/learning/plan'

const child: Child = {
  id: crypto.randomUUID(),
  answers: {
    nome: { first: 'Lara', pronoun: 'ela' },
    idade: 9,
    assunto: [0],
    exercitar: ['memoria'],
  },
  source: {},
  games: [],
}
const today = '2027-01-01'
const base = { action: 'plan' as const, child: child.id }
const edit = { ...base, revision: null }
const read = { ...base, operation: 'read' as const }
const preview = planCommandSchema.parse({
  ...edit,
  operation: 'preview',
  topics: [0, 1, 2, 3],
  skills: ['memoria'],
  days: [{ weekday: 5 }, { weekday: 6, kind: 'tempo' }],
})
test('datas de São Paulo e primeira segunda de janeiro', () => {
  expect(localDay(new Date('2027-01-01T02:59:59Z'))).toBe('2026-12-31')
  expect(localDay(new Date('2027-01-01T03:00:00Z'))).toBe(today)
  expect(monday(today)).toBe('2026-12-28')
  expect(plusDays(monday(today), 7)).toBe('2027-01-04')
})
test('o plano exige a própria liberação e recusa dados de outro filho e versão antiga', () => {
  const tool = requiredTool(read)!
  expect(tool.id).toBe('plano')
  expect(() => requireToolGrant(tool, ['jogo'])).toThrow()
  expect(() => requireToolGrant(tool, ['plano'])).not.toThrow()
  expect(() =>
    runPlan(initialPlan(child), { ...read, child: crypto.randomUUID() }, child, today, 0),
  ).toThrow()
  expect(() =>
    runPlan({ ...initialPlan(child), revision: crypto.randomUUID() }, preview, child, today, 0),
  ).toThrow()
})
test('o comando aceita só uma escolha e limita o texto', () => {
  expect(planCommandSchema.safeParse({ ...read, settings: {} }).success).toBe(false)
  expect(
    planCommandSchema.safeParse({
      ...edit,
      operation: 'phrase',
      date: today,
      phrase: 'x'.repeat(241),
    }).success,
  ).toBe(false)
  expect(
    planCommandSchema.safeParse({ ...preview, days: [{ weekday: 2 }, { weekday: 2 }] }).success,
  ).toBe(false)
})
test('só os interesses do plano mudam e uma edição mantém a outra data', () => {
  const initial = initialPlan(child)
  const view = runPlan(initial, preview, child, today, 2)
  expect(view.settings.topics.length).toBe(4)
  expect(child.answers.assunto).toEqual([0])
  expect(view.days[0]).toMatchObject({ date: today, kind: 'corrido', use: 'Jogar' })
  const editDay = runPlan(
    view,
    { ...edit, operation: 'change', date: today, change: { kind: 'tempo' } },
    child,
    today,
    2,
  )
  expect(editDay.days[1]).toEqual(view.days[1])
  expect(editDay.days[0]?.frase).not.toBe(view.days[0]?.frase)
  expect(editDay.days[0]?.topic).toBe(view.days[0]?.topic)
  const saved = runPlan(editDay, { ...edit, operation: 'saveWeek' }, child, today, 2)
  const reload = runPlan(saved, read, child, today, 1)
  expect(reload.days).toEqual(saved.days)
  const next = runPlan(saved, read, child, '2027-01-04', 1)
  expect(next.days.map((d) => d.date)).toEqual([
    '2027-01-01',
    '2027-01-02',
    '2027-01-08',
    '2027-01-09',
  ])
})
test('quando ainda precisa de ajuda a atividade vai para o dia com tempo', () => {
  const draft = planCommandSchema.parse({
    ...preview,
    days: [
      { weekday: 5, kind: 'parar' },
      { weekday: 6, kind: 'tempo' },
    ],
  })
  const week = runPlan(initialPlan(child), draft, child, today, 2)
  const daytime = week.days[0]!
  const next = runPlan(
    week,
    { ...edit, operation: 'alone', date: today, can: false },
    child,
    today,
    2,
  )
  expect(next.days[0]?.frase).not.toBe(daytime.frase)
  expect(next.days[0]?.together).toBe('2027-01-02')
  expect(next.days[1]).toMatchObject({ use: daytime.use, topic: daytime.topic, kind: 'tempo' })
  const only = runPlan(
    { ...week, days: [daytime] },
    { ...edit, operation: 'alone', date: today, can: false },
    child,
    today,
    2,
  )
  expect(only.days).toHaveLength(1)
  expect(only.days[0]?.together).toBeUndefined()
})
test('uma nova sugestão não aceita trocar a data, a chave da frase ou o conteúdo pelo navegador', () => {
  for (const change of [
    { topic: 8 },
    { frase: 'eu decido' },
    { another: true, key: 'chave' },
    { date: '2027-02-06' },
  ]) {
    expect(
      planCommandSchema.safeParse({ ...edit, operation: 'change', date: today, change }).success,
    ).toBe(false)
  }
})
test('os jogos disponíveis são do filho e cada escolha traz a habilidade e o treino do jogo', () => {
  const withGames: Child = {
    ...child,
    games: (['lista', 'caminho'] as const).map((game, i) => ({
      id: crypto.randomUUID(),
      at: today + 'T10:00:00Z',
      game: { version: 1, game, topic: 0, age: 9, answer: 0, seed: i + 1 },
    })),
  }
  const start = runPlan(
    initialPlan(withGames),
    planCommandSchema.parse({ ...preview, days: [{ weekday: 5, kind: 'parar' }] }),
    withGames,
    today,
    2,
  )
  const pick = (gameId: string | null) =>
    runPlan(
      start,
      { ...edit, operation: 'change', date: today, change: { gameId } },
      withGames,
      today,
      2,
    ).days[0]
  expect(start.activities).toHaveLength(2)
  const first = pick(start.activities[0]?.id ?? null)
  const second = pick(start.activities[1]?.id ?? null)
  expect(first?.skill).toBe('memoria')
  expect(second?.skill).toBe('planejar')
  expect(first?.exercise).toBeTruthy()
  expect(second?.exercise).not.toBe(first?.exercise)
  expect(pick(null)?.gameId).toBeUndefined()
  expect(() => pick(crypto.randomUUID())).toThrow()
})
