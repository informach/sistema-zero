import { expect, test } from 'bun:test'
import { defaultLessonSection, type LessonSection } from '../../../packages/core/src/learning'
import teacherFinance from '../../aulas-interativas/educadores/educacao-financeira/nativo/simulado-final-formacao.manifesto.json'
import { runUsingAdmin } from '../../aulas-interativas/matematica-olimpica/producao/staging-remoto.mjs'
import parentMath from '../../aulas-interativas/pais/apoiar-a-preparacao-matematica/avaliacao/simulado-final-formacao.manifesto.json'
import sample from '../../aulas-interativas/pais/educacao-financeira/nativo/simulado-final-formacao.manifesto.json'
import teacherMath from '../../aulas-interativas/professores/ensinar-matematica-olimpica/avaliacao/simulado-final-formacao.manifesto.json'

const slug = sample.courseSlug
const request = {
  environmentId: 'f634cff6-aafb-4804-8b69-172fad4e946e',
  ownedCourseSlugs: [slug],
  action: 'final-lessons',
  courseId: 'c',
  moduleId: 'b',
  documents: [sample],
}
function api(
  existing = false,
  divergent = false,
  initial?: LessonSection,
  document: {
    courseSlug: string
    lessonSlug: string
    title: string
    blocks: readonly unknown[]
  } = sample,
) {
  const writes: string[] = []
  const entry = { id: 'x', slug: document.lessonSlug, isPublished: false }
  const call = async (path: string, method = 'GET') => {
    if (method !== 'GET') writes.push(path)
    switch (path) {
      case '/courses/c':
        return {
          slug: document.courseSlug,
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
            title: document.title,
            blocks: [],
            sections: initial ? [initial] : [],
            attachments: [],
            plannedVideos: [],
          },
        }
      case '/lessons/x/import-preview':
        return {
          fingerprint: 'r',
          blocks: document.blocks.map((_, i) => ({
            action: divergent && i === 0 ? 'update' : 'create',
          })),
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

test('a emissão precisa de uma seção própria após a aprovação e só cabe nas formações certificadas', async () => {
  const [quiz, closing] = sample.sections
  for (const document of [
    { ...sample, sections: [closing, quiz] },
    { ...sample, blocks: sample.blocks.slice(0, 2), sections: [quiz] },
    { ...sample, sections: [quiz, { ...closing, blockKeys: ['simulado-final'] }] },
    { ...sample, sections: [quiz, { ...closing, completion: { version: 1, blockIds: [] } }] },
    { ...sample, blocks: [...sample.blocks, sample.blocks[2]] },
  ]) {
    const { call, writes } = api()
    await expect(runUsingAdmin({ ...request, documents: [document] }, call)).rejects.toThrow(
      'escopo',
    )
    expect(writes).toEqual([])
  }
})

test('os quatro manifestos de Matemática e Educação Financeira passam no cadastro e o educador não recebe certificado indevido', async () => {
  for (const document of [parentMath, sample, teacherMath, teacherFinance]) {
    const params = { ...request, ownedCourseSlugs: [document.courseSlug], documents: [document] }
    const target = api(false, false, undefined, document)
    await runUsingAdmin(params, target.call)
    expect(target.writes.at(-1)).toBe('/lessons/x/import-learning')
    if (document === teacherMath || document === teacherFinance) {
      const extra = {
        ...document,
        blocks: [...document.blocks, sample.blocks[2]],
        sections: [...document.sections, sample.sections[1]],
      }
      const invalid = api(false, false, undefined, document)
      await expect(runUsingAdmin({ ...params, documents: [extra] }, invalid.call)).rejects.toThrow(
        'escopo',
      )
      expect(invalid.writes).toEqual([])
    }
  }
})
