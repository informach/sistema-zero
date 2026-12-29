import { expect, test } from 'bun:test'
import { studentTestsRunSummary } from './outcome'

const observation = {} as never
test('o resumo conta passou e falhou; rodada incompleta não vira resumo', () => {
  const tests = [
    { id: 'a', name: 'Chão plano' },
    { id: 'b', name: 'Teto baixo' },
    { id: 'c', name: 'Beirada' },
  ]
  expect(
    studentTestsRunSummary({ id: 'p', name: 'Pulo duplo' }, tests, {
      a: { status: 'passed', observation },
      b: { status: 'failed', detail: 'x', observation, ending: null },
      c: { status: 'remote', passed: true, detail: null },
    }),
  ).toEqual({
    projectId: 'p',
    projectName: 'Pulo duplo',
    total: 3,
    passed: 2,
    firstFailed: 'Teto baixo',
  })
  expect(
    studentTestsRunSummary({ id: 'p', name: 'Pulo duplo' }, tests, {
      a: { status: 'passed', observation },
      b: { status: 'unavailable' },
      c: { status: 'passed', observation },
    }),
  ).toBeNull()
  expect(studentTestsRunSummary({ id: 'p', name: 'x' }, [], {})).toBeNull()
})
