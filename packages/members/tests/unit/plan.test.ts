import { expect, test } from 'bun:test'
import type { Child } from '@sistemazero/core/course-tools'
import { planSkills } from '@sistemazero/core/course-tools/plan'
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
test('uma habilidade contida na outra aparece só uma vez', () => {
  expect(planSkills('Raciocínio lógico', 'raciocínio', 'Atenção')).toEqual([
    'raciocínio lógico',
    'atenção',
  ])
  expect(planSkills('raciocínio', 'Raciocínio lógico')).toEqual(['raciocínio lógico'])
})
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
test('Nesta semana cumpre cada resposta no dia prometido', () => {
  const draft = runPlan(
    initialPlan(child),
    planCommandSchema.parse({ ...preview, days: [{ weekday: 5, kind: 'corrido' }] }),
    child,
    today,
    2,
  )
  const saved = runPlan(draft, { ...edit, operation: 'saveWeek' }, child, today, 2)
  const day = saved.days.find((d) => d.date === today)!
  const target = plusDays(today, 7)
  const topic = day.topic === 0 ? 1 : 0
  const use = day.use === 'Jogar' ? 'Assistir' : 'Jogar'
  const hour = day.when === 'no carro' ? 'no jantar' : 'no carro'
  for (const result of [
    { answer: 'yes', observed: [0], next: topic, use },
    { answer: 'no', change: 'uso', use },
    { answer: 'no', change: 'assunto', topic },
    { answer: 'no', change: 'hora', when: hour },
    { answer: 'no', change: 'nada' },
    { answer: 'later', target },
  ] as const) {
    const answered = runPlan(
      saved,
      planCommandSchema.parse({ ...edit, operation: 'result', date: today, result }),
      child,
      today,
      2,
    )
    const promised = answered.days.find((d) => d.date === target)!
    const review = runPlan(answered, read, child, target, 2)
    const recap = review.review?.find((d) => d.date === today)
    expect(recap?.planned).toBe(target)
    expect(recap?.changeText).toBeTruthy()
    const week = runPlan(review, { ...edit, operation: 'closeReview' }, child, target, 2)
    const next = week.days.find((d) => d.date === target)!
    expect(next.use).toBe('use' in result ? use : day.use)
    expect(next.topic).toBe('topic' in result || 'next' in result ? topic : day.topic)
    expect(next.kind).toBe(day.kind)
    expect(next.when).toBe('when' in result ? hour : day.when)
    expect(next.frase).toBe(promised.frase)
    if (result.answer === 'later' || (result.answer === 'no' && result.change === 'nada'))
      expect(next.frase).toBe(day.frase)
    if ('when' in result) expect(next.frase).toBe(day.frase.replace(day.when ?? '', hour))
  }
})
test('a frase que aparece na escolha é a que fica na semana seguinte', () => {
  const draft = runPlan(initialPlan(child), preview, child, today, 2)
  const saved = runPlan(draft, { ...edit, operation: 'saveWeek' }, child, today, 2)
  const day = saved.days.find((d) => d.date === today)
  if (!day) throw new Error('Falta hoje')
  const choices = (topic: number) =>
    runPlan(saved, { ...read, ideas: { date: today, topic, use: day.use } }, child, today, 2).ideas
  const first = choices(1)
  const second = choices(2)
  if (!first || !second) throw new Error('Falta a frase')
  expect(first.phrases[0]).not.toBe(second.phrases[0])
  expect(second.phrases.length).toBeGreaterThan(1)
  expect(new Set(second.phrases).size).toBe(second.phrases.length)
  const original = choices(day.topic)
  expect(original?.phrases[0]).not.toBe(second.phrases[0])
  expect(
    second.phrases.some(
      (p) => !original?.phrases.slice(0, 1).includes(p) && p !== second.phrases[0],
    ),
  ).toBe(true)
  expect(saved.days.some((d) => d.date === second.date)).toBe(false)
  for (const [option, phrase] of second.phrases.entries()) {
    const result = runPlan(
      saved,
      {
        ...edit,
        operation: 'result',
        date: today,
        result: { answer: 'yes', observed: [1], next: 2, use: day.use, option },
      },
      child,
      today,
      2,
    )
    const follow = result.days.find((d) => d.date === second.date)
    expect(follow?.pergunta ?? follow?.frase).toBe(phrase)
  }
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

function planWithTwoDays() {
  const week = runPlan(initialPlan(child), preview, child, today, 2)
  return runPlan(week, { ...edit, operation: 'saveWeek' }, child, today, 2)
}
test('a frase da pessoa sobrevive à troca e pode voltar pra do plano', () => {
  const view = planWithTwoDays()
  expect(view.days[0]?.presets?.length).toBe(2)
  const original = 'Olha o que apareceu e vem me chamar.'
  const updated = runPlan(
    view,
    { ...edit, operation: 'phrase', date: today, phrase: original },
    child,
    today,
    2,
  )
  const other = runPlan(
    updated,
    { ...edit, operation: 'change', date: today, change: { topic: 2 } },
    child,
    today,
    2,
  )
  expect(other.days[0]?.frase).toBe(original)
  const back = runPlan(other, { ...edit, operation: 'phrase', date: today }, child, today, 2)
  expect(back.days[0]?.custom).toBeUndefined()
  expect(back.days[0]?.frase).toBe(other.days[0]?.original)
  expect(back.days[1]).toEqual(view.days[1])
})
test('o relato continua no mesmo uso, pode mudar e não duplica o dia que foi adiado', () => {
  const view = planWithTwoDays()
  const day = view.days[0]
  if (!day) throw Error('Dia ausente')
  const again = '2027-01-08'
  const first = runPlan(
    view,
    {
      ...edit,
      operation: 'result',
      date: today,
      result: { answer: 'yes', observed: [1, 3], note: 'Me chamou pra ver.', next: 3 },
    },
    child,
    today,
    2,
  )
  expect(first.days.find((d) => d.date === again)).toMatchObject({
    topic: 3,
    use: day.use,
    when: day.when,
  })
  const later = runPlan(
    first,
    {
      ...edit,
      operation: 'result',
      date: today,
      result: { answer: 'later', target: '2027-01-03' },
    },
    child,
    today,
    2,
  )
  expect(later.days.find((d) => d.date === '2027-01-03')?.frase).toBe(day.frase)
  expect(later.days.some((d) => d.date === again)).toBe(false)
  expect(later.days[1]).toEqual(view.days[1])
  const no = runPlan(
    later,
    {
      ...edit,
      operation: 'result',
      date: today,
      result: { answer: 'no', change: 'uso', use: 'Criar' },
    },
    child,
    today,
    2,
  )
  expect(no.days.find((d) => d.date === again)).toMatchObject({
    topic: day.topic,
    use: 'Criar',
    when: day.when,
  })
  expect(no.days.find((d) => d.date === '2027-01-03')).toBeUndefined()
  expect(() =>
    runPlan(
      no,
      {
        ...edit,
        operation: 'result',
        date: today,
        result: { answer: 'later', target: '2027-01-02' },
      },
      child,
      today,
      2,
    ),
  ).toThrow()
})
test('domingo vira resumo, aceita registro de outro dia e o fechamento vale pra semana', () => {
  const saved = planWithTwoDays()
  const week = runPlan(saved, read, child, '2027-01-04', 2)
  expect(week.review).toHaveLength(2)
  const late = runPlan(
    week,
    { ...edit, operation: 'result', date: today, result: { answer: 'yes', observed: [] } },
    child,
    '2027-01-04',
    2,
  )
  expect(late.review?.[0]?.result?.answer).toBe('yes')
  const newWeek = runPlan(late, { ...edit, operation: 'closeReview' }, child, '2027-01-04', 2)
  expect(runPlan(newWeek, read, child, '2027-01-05', 2).review).toHaveLength(0)
  const deleted = runPlan(
    newWeek,
    { ...edit, operation: 'deleteDay', date: today },
    child,
    '2027-01-05',
    2,
  )
  expect(deleted.days.some((d) => d.date === today)).toBe(false)
})
