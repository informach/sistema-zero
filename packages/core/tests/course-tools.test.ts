import { expect, test } from 'bun:test'
import { answersSchema, checkTools, configSchema, gameTool, type Source } from '../src/course-tools'

test('verifica a primeira coleta por informação, independentemente da ordem e das repetições', () => {
  const a: Source = { lesson: 3, title: 'B', collects: ['nome', 'idade'] }
  const b: Source = { lesson: 2, title: 'A', collects: ['assunto', 'exercitar'] }
  const run = (list: Source[]) => checkTools(['jogo'], list, [gameTool]).checks[0]
  expect(run([a, b, { ...b, lesson: 5 }])?.from).toBe(3)
  expect(run([a])?.missing).toEqual(['assunto', 'exercitar'])
  expect(run([a, { ...b, collects: ['assunto'] }])?.missing).toEqual(['exercitar'])
  expect(
    checkTools(
      [],
      [{ ...a, readyId: 'inicio' }],
      [],
      [{ id: 'inicio', title: 'Início', collects: [], pair: 'fim' }],
    ).warnings,
  ).toHaveLength(1)
  expect(
    configSchema([gameTool]).safeParse({ title: 'OK', enabled: ['jogo', 'jogo'] }).success,
  ).toBe(false)
  for (const assunto of [[8], [86], [-1], [1, 1], [1, 2, 3, 4]])
    expect(answersSchema.shape.assunto.safeParse(assunto).success).toBe(false)
})
