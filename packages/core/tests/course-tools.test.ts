import { expect, test } from 'bun:test'
import {
  answersSchema,
  checkTools,
  configSchema,
  gameTool,
  lessonTools,
  releaseView,
  remapTools,
  type Source,
} from '../src/course-tools'
import {
  defaultLessonSection,
  evaluateLearning,
  lessonCompletionRequirements,
  sectionCompletionIssues,
} from '../src/learning'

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

test('Bônus por conclusão, sem exigir ordem em cursos livres e sem prender em aula indisponível', () => {
  const lessons = ['a', 'b', 'c'].map((id) => ({ id, title: id }))
  const config = { title: 'Teste', enabled: ['jogo'], release: { jogo: 'c' } }
  const gate = (done: string[], seq = true, grants: string[] = []) =>
    releaseView(config, lessons, new Set(done), grants, seq, null).gates.jogo
  expect(gate([])).toMatchObject({ open: false, nextId: 'a', started: false, remaining: 3 })
  expect(gate(['a'])).toMatchObject({ open: false, nextId: 'b', remaining: 2 })
  expect(gate([], false)).toMatchObject({ open: false, nextId: 'c' })
  expect(gate([], false)).not.toHaveProperty('remaining')
  expect(gate(['c'])?.open).toBe(true)
  expect(gate([], true, ['jogo'])?.open).toBe(true)
  expect(lessonTools(config, 'c')).toEqual(['jogo'])
  expect(lessonTools(config, 'b')).toEqual([])
  expect(lessonTools(null, 'c')).toEqual([])
  expect(releaseView(config, [], new Set(), [], true, null).gates.jogo?.open).toBe(true)
  expect(remapTools(config, () => undefined).release.jogo).toBeNull()
  expect(configSchema().safeParse({ ...config, release: {} }).success).toBe(false)
  expect(configSchema().safeParse({ ...config, release: { jogo: null } }).success).toBe(true)
})
test('o verificador diferencia coleta opcional, tardia e ausente', () => {
  const check = checkTools(
    ['jogo'],
    [
      { title: 'Mapa', lesson: 1, optional: true, collects: ['nome', 'idade'] },
      { title: 'Assuntos', lesson: 3, collects: ['assunto'] },
    ],
    [gameTool],
    [],
    { jogo: 2 },
  ).checks[0]
  expect(check).toMatchObject({
    optional: ['nome', 'idade'],
    late: ['assunto'],
    missing: ['exercitar'],
  })
})
test('HTML que recolhe conta por participação, inclusive ainda não sei', () => {
  const content = {
    kind: 'interactive' as const,
    title: 'Mapa',
    instructions: 'Escolha uma opção.',
    hints: [],
    required: true,
    activity: { type: 'html' as const, html: '<p>Escolha</p>' },
  }
  const sections = [
    {
      ...defaultLessonSection('s', 'Mapa', ['b']),
      completion: { version: 1 as const, blockIds: ['b'] },
    },
  ]
  expect(sectionCompletionIssues(sections, [{ id: 'b', content }]).length).toBeGreaterThan(0)
  const block = { ...content, collects: ['assunto' as const] }
  expect(sectionCompletionIssues(sections, [{ id: 'b', content: block }])).toEqual([])
  for (const answer of [undefined, 'ainda não sei', 'aviões']) {
    const result = evaluateLearning(block, { participated: !!answer, answer } as never)
    const checks = lessonCompletionRequirements({
      completed: false,
      blocks: [{ id: 'b', kind: 'interactive', content: block, blockRevision: 'v1' }],
      learningProgress: { blocks: [{ blockId: 'b', revision: 'v1', result }] } as never,
    })
    expect(checks[0]?.complete).toBe(!!answer)
  }
})
