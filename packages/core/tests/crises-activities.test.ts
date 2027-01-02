import { expect, test } from 'bun:test'
import {
  type Answer,
  activityAnswer,
  applyActivity,
  changeEntry,
  type Inputs,
  initialSeconds,
  methods,
} from '../src/course-tools/crises/activities'
import { marked, patterns } from '../src/course-tools/crises/diary'

const empty: Inputs = { entries: [] }
const first: Extract<Answer, { kind: 'firstEntry' }> = {
  kind: 'firstEntry',
  date: '2027-01-02',
  time: '12:20',
  before: ['Parecia dor', 'barulho'],
  action: ['ouvido'],
  after: ['saiu'],
}
const send = (state: Inputs, a: Answer) => applyActivity(state, 'lesson-id', a, () => 'a')
test('aula 2: quatro partes, dor no corpo e contagem como as demais crises', () => {
  const state = send(empty, first)
  const item = state.entries[0]
  if (!item) throw Error('Anotação ausente')
  expect(item).toEqual({
    id: 'a',
    date: first.date,
    time: first.time,
    before: ['barulho'],
    body: ['dor'],
    action: ['ouvido'],
    after: ['saiu'],
    place: '',
    note: '',
    duration: '',
    help: [],
  })
  expect(marked(item)).toBe(true)
  expect(
    patterns([item, ...['b', 'c', 'd'].map((id) => ({ ...item, id }))], first.date)?.before.map(
      (x) => x.count,
    ),
  ).toEqual([4, 4])
  expect(activityAnswer.safeParse({ ...first, action: ['desconhecido'] }).success).toBe(false)
  expect(activityAnswer.safeParse({ ...first, after: ['saiu', 'nada'] }).success).toBe(false)
})
test('aula 2: mantém o id e respeita edição e exclusão, mesmo ao reabrir', () => {
  const original = send(empty, first)
  const changed = applyActivity(
    original,
    'lesson-id',
    { ...first, before: ['espera'], time: '17:30' },
    () => 'b',
  )
  expect(changed.entries).toHaveLength(1)
  expect(changed.entries[0]).toMatchObject({ id: 'a', time: '17:30', before: ['espera'], body: [] })
  const item = changed.entries[0]
  if (!item) throw Error('Anotação ausente')
  const edited = changeEntry(changed, item.id, { ...item, note: 'Depois do almoço' })
  expect(send(JSON.parse(JSON.stringify(edited)), first)).toEqual(edited)
  for (const previous of [edited, original]) {
    const deleted = changeEntry(previous, 'a', null)
    expect(send(JSON.parse(JSON.stringify(deleted)), first).entries).toEqual([])
  }
})
test('aula 5: quatro pedidos e quatro formas, sem substituir o combinado', () => {
  expect(Object.values(methods)).toEqual([
    'falar uma palavra',
    'entregar uma figura',
    'fazer um gesto',
    'usar o aparelho',
  ])
  for (const request of ['ajuda', 'pausa', 'tô nervoso', 'posso esperar'] as const) {
    for (const method of ['palavra', 'figura', 'gesto', 'aparelho'] as const) {
      const answer = { kind: 'request', request, method } as const
      expect(send(empty, answer)).toMatchObject({ request, method })
      const mine: Inputs = { entries: [], method: 'gesto', request: 'água' }
      expect(send(mine, answer)).toEqual(mine)
    }
  }
  for (const request of ['parar', 'mais tempo'])
    expect(activityAnswer.safeParse({ kind: 'request', request, method: 'gesto' }).success).toBe(
      false,
    )
  expect(
    activityAnswer.safeParse({ kind: 'request', request: 'pausa', method: 'nao' }).success,
  ).toBe(false)
})
test('aula 4: não sei é ausência, diferente da resposta explícita de três segundos', () => {
  const unknown = { kind: 'firstWait', size: 'Não sei' } as const
  expect(send(empty, unknown)).toEqual(empty)
  expect(initialSeconds(send(empty, unknown))).toBe(3)
  for (const [size, seconds] of [
    ['Quase nada', 1],
    ['Uns segundos', 3],
    ['Um minutinho', 30],
  ] as const) {
    const got = send(empty, { kind: 'firstWait', size })
    expect(got.wait).toEqual({ seconds, source: { size, lessonId: 'lesson-id' } })
    expect(send(got, unknown)).toEqual(empty)
  }
  const mine = { entries: [], wait: { seconds: 15 } }
  expect(send(mine, unknown)).toEqual(mine)
  expect(send(mine, { kind: 'firstWait', size: 'Quase nada' })).toEqual(mine)
})
test('aula 6: não sei ainda deixa cada lugar vazio separadamente', () => {
  const unknown = { kind: 'signals', signs: 'Não sei ainda', help: 'Não sei ainda' } as const
  expect(send(empty, unknown)).toEqual(empty)
  const partial = send(empty, { ...unknown, help: ['quarto'] })
  expect(partial).toEqual({ ...empty, help: ['quarto'] })
  expect(send(partial, { kind: 'signals', help: ['fone'], signs: ['Tapa os ouvidos'] })).toEqual({
    ...partial,
    signs: ['Tapa os ouvidos'],
  })
  expect(send(partial, unknown)).toEqual(partial)
})
