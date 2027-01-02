import { expect, test } from 'bun:test'
import {
  checkTools,
  configSchema,
  gameTool,
  lessonTools,
  planTool,
  releaseView,
} from '../src/course-tools'

test('o plano aceita o mapa da aula 1 e avisa sobre as duas respostas que faltam sem impedir salvar', () => {
  const catalog = [gameTool, planTool]
  const lessons = Array.from({ length: 10 }, (_, i) => ({
    id: crypto.randomUUID(),
    title: 'Aula ' + (i + 1),
  }))
  const view = checkTools(
    ['plano'],
    [{ title: 'Mapa', lesson: 1, collects: ['nome', 'idade', 'assunto'] }],
    catalog,
  )
  expect(view.checks[0]?.missing).toEqual(['exercitar', 'participar'])
  const last = lessons.at(-1)!.id
  const config = configSchema(catalog).parse({
    title: 'Ferramentas',
    enabled: ['jogo', 'plano'],
    release: { jogo: lessons[4]!.id, plano: last },
  })
  expect(lessonTools(config, last)).toEqual(['plano'])
  const gates = releaseView(
    config,
    lessons,
    new Set(lessons.slice(0, 9).map((l) => l.id)),
    [],
    true,
    null,
  ).gates
  expect(gates.jogo?.open).toBe(true)
  expect(gates.plano).toMatchObject({ open: false, number: 10, remaining: 1 })
  expect(releaseView(config, lessons, new Set([last]), [], true, null).gates.plano?.open).toBe(true)
})
