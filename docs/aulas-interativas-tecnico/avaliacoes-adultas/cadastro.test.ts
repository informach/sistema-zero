import { expect, test } from 'bun:test'
import { defaultLessonSection, type LessonSection } from '../../../packages/core/src/learning'
import { runUsingAdmin } from '../../aulas-interativas/matematica-olimpica/producao/staging-remoto.mjs'
import sample from '../../aulas-interativas/pais/educacao-financeira/nativo/simulado-final-formacao.manifesto.json'

const slug = sample.courseSlug
const request = {
  environmentId: 'f634cff6-aafb-4804-8b69-172fad4e946e',
  ownedCourseSlugs: [slug],
  action: 'final-lessons',
  courseId: 'c',
  moduleId: 'b',
  documents: [sample],
}
function api(existing = false, divergent = false, initial?: LessonSection) {
  const writes: string[] = []
  const entry = { id: 'x', slug: sample.lessonSlug, isPublished: false }
  const call = async (path: string, method = 'GET') => {
    if (method !== 'GET') writes.push(path)
    switch (path) {
      case '/courses/c':
        return {
          slug,
          status: 'published',
          modules: [
            { id: 'a', lessons: [] },
            { id: 'b', lessons: existing ? [entry] : [] },
          ],
        }
      case '/modules/b/lessons':
        return entry
      case '/lessons/x/draft':
        return {
          revision: 'r',
          document: {
            slug: entry.slug,
            title: sample.title,
            blocks: [],
            sections: initial ? [initial] : [],
            attachments: [],
            plannedVideos: [],
          },
        }
      case '/lessons/x/import-preview':
        return {
          fingerprint: 'r',
          blocks: [{ action: divergent ? 'update' : 'create' }, { action: 'create' }],
          removedSections: initial ? [{ id: initial.id, title: initial.title }] : [],
          removedExamples: [],
        }
      case '/lessons/x/import-learning':
        return {}
      default:
        throw Error(path)
    }
  }
  return { call, writes }
}
test('cadastra só o simulado, sem publicar o curso nem a aula', async () => {
  const { call, writes } = api()
  await runUsingAdmin(request, call)
  expect(writes).toEqual([
    '/modules/b/lessons',
    '/lessons/x/import-preview',
    '/lessons/x/import-learning',
  ])
})
test('um curso no ar continua protegido contra cadastro comum, outro módulo e outra prova', async () => {
  const changed = structuredClone(sample)
  changed.blocks[1]!.content.passingScore = 60
  for (const patch of [
    { action: 'lessons' },
    { moduleId: 'a' },
    { documents: [sample, sample] },
    { documents: [changed] },
    { ownedCourseSlugs: [] },
  ]) {
    const { call, writes } = api()
    await expect(runUsingAdmin({ ...request, ...patch }, call)).rejects.toThrow()
    expect(writes).toEqual([])
  }
})
test('um rascunho com alterações não é substituído', async () => {
  const { call, writes } = api(true, true)
  await expect(runUsingAdmin(request, call)).rejects.toThrow('divergente')
  expect(writes).toEqual(['/lessons/x/import-preview'])
})

test('aceita a seção vazia criada pelo Members e protege edições mesmo sem blocos', async () => {
  const empty = defaultLessonSection('x', sample.title, [])
  const fresh = api(true, false, empty)
  await runUsingAdmin(request, fresh.call)
  expect(fresh.writes).toEqual(['/lessons/x/import-preview', '/lessons/x/import-learning'])
  for (const changes of [
    { id: 'outra' },
    { teacherNotes: 'Anotações do editor' },
    { title: 'Uma introdução personalizada' },
    { objective: 'Objetivo já revisado' },
    { blockIds: ['b'] },
    { pendingMedia: ['Parte em preparação'] },
    { completion: { version: 1 as const, blockIds: [] } },
  ]) {
    const { call, writes } = api(true, false, { ...empty, ...changes })
    await expect(runUsingAdmin(request, call)).rejects.toThrow('divergente')
    expect(writes).toEqual(['/lessons/x/import-preview'])
  }
})
