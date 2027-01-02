import { expect, test } from 'bun:test'
import {
  addDays,
  brasilia,
  type Entry,
  health,
  outcome,
  patterns,
  type Trial,
} from '../src/course-tools/crises'

const day = '2027-01-14'
const item = (n: number, patch: Partial<Entry> = {}): Entry => ({
  date: addDays(day, n),
  time: '19:00',
  id: String(n),
  place: '',
  action: [],
  after: [],
  body: ['bem'],
  before: ['espera'],
  help: [],
  duration: '',
  note: '',
  ...patch,
})
test('virada em Brasília e janelas de dias inclusivas, sem sucessos nem datas futuras', () => {
  expect(brasilia(Date.parse('2027-01-15T02:59Z'))).toEqual({ date: day, time: '23:59' })
  expect(brasilia(Date.parse('2027-01-15T03:00Z'))).toEqual({ date: '2027-01-15', time: '00:00' })
  const three = [item(0), item(-1), item(-2), item(-28), item(1), item(0, { success: 'esperou' })]
  expect(patterns(three, day)).toBeNull()
  for (const [age, days] of [
    [13, 14],
    [14, 28],
    [27, 28],
  ] as const) {
    const list = [...three, item(-age)]
    expect(patterns(list, day)).toMatchObject({
      days,
      total: 4,
      canStart: true,
      before: [{ key: 'espera', count: 4 }],
    })
    expect(patterns(list, day, true)?.canStart).toBe(false)
  }
})
test('desempata por data e hora, limita a três e conta cada pista uma vez por crise', () => {
  const list = [
    item(0, { before: ['parar', 'parar', 'mudou'], time: '20:00' }),
    item(-3, { before: ['parar', 'barulho'] }),
    item(-2, { before: ['mudou', 'barulho', 'espera'] }),
    item(-1),
    item(0, { before: ['mudou', 'espera'] }),
  ]
  expect(patterns(list, day)?.before.map((x) => [x.key, x.count])).toEqual([
    ['mudou', 3],
    ['espera', 3],
    ['parar', 2],
  ])
})
test('quatro resultados, dias sem resposta e janelas de 14 dias antes e depois', () => {
  const trial: Trial = { start: day, clue: 'espera', text: 'Teste', days: {} }
  const end = addDays(day, 14)
  const list = [item(-15), item(-14), item(-1, { before: ['mudou'] }), item(14)]
  for (let n = 0; n < 4; n++) trial.days[addDays(day, n)] = 'yes'
  trial.days[end] = 'yes'
  expect(outcome(list, trial, end)?.result).toBe('poucos')
  trial.days[addDays(day, 4)] = 'yes'
  expect(outcome(list, trial, addDays(day, 13))).toBeNull()
  expect(outcome(list, trial, end)).toMatchObject({
    result: 'menos',
    before: { total: 2, hits: 1 },
    during: { total: 0, hits: 0 },
  })
  expect(outcome([...list, item(0)], trial, end)?.result).toBe('igual')
  for (let n = 0; n < 5; n++) trial.days[addDays(day, n)] = 'skip'
  expect(outcome([...list, item(0), item(13)], trial, end)).toMatchObject({
    result: 'mais',
    done: 0,
    skipped: 5,
  })
})
test('aviso imediato e repetição em 28 dias', () => {
  const saved = item(0, { action: ['machucou'] })
  expect(health([saved], saved, day)).toEqual({ injury: true, consult: false })
  expect(health([saved, item(-27, { action: ['machucou'] })], saved, day).consult).toBe(true)
  const pain = item(0, { body: ['dor'] })
  expect(health([pain, item(-28, { body: ['dor'] })], pain, day).consult).toBe(false)
  expect(health([pain, item(-27, { body: ['dor'] })], pain, day).consult).toBe(true)
})
