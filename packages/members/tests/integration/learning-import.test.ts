import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import {
  type DraftBlockContent,
  isLearningManifest,
  readManifestStudioProjectExamples,
  readStudioProjectExamples,
  remapStudioExampleSections,
  type StudioProjectExamples,
} from '@sistemazero/core/learning'
import { isStudioAuthoringProject } from '@sistemazero/core/studio/authoring-project'
import { importedLearningId } from '../../src/domain/learning/learning-import'
import { changeDraft, readDraft } from '../draft-authoring-helpers'
import { buildApp, seedSampleCourse } from '../helpers'

const actor = '11111111-1111-1111-1111-111111111111'
function importedStudioContent(content: { kind: string }, lessonId: string): DraftBlockContent {
  if (typeof content !== 'object' || content === null || !('projectExamples' in content))
    return { ...content }
  const examples = readManifestStudioProjectExamples(content.projectExamples)
  if (examples.kind !== 'valid') throw new Error('Invalid source example registry')
  return {
    ...content,
    projectExamples: remapStudioExampleSections(examples.value, (key) =>
      importedLearningId(lessonId, 'section', key),
    ),
  }
}
async function setup(number: 1 | 2) {
  const env = buildApp({ requireAdmin: true })
  const course = seedSampleCourse(env.courses, 'corre-dino', 'published', 'kids')
  const lessonId = course.lessonIds[number - 1]
  if (!lessonId) throw new Error('Aula ausente na fixture')
  const document: unknown = await Bun.file(
    resolve(
      import.meta.dir,
      `../../../../docs/aulas-interativas/inventor/corre-dino/corre-dino-aula-0${number}.manifesto.json`,
    ),
  ).json()
  if (!isLearningManifest(document)) throw new Error('Manifesto inválido na fixture')
  const lesson = env.courses.lessons.find((item) => item.id === lessonId)
  if (!lesson) throw new Error('Aula ausente na fixture')
  lesson.slug = document.lessonSlug
  const request = (action: string, body: unknown) =>
    env.app.handle(
      new Request(`http://localhost/members/admin/lessons/${lessonId}/${action}`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-auth-user-id': actor,
          'x-auth-user-role': 'admin',
          'x-auth-user-status': 'active',
        },
        body: JSON.stringify(body),
      }),
    )
  const preview = (mode: 'preserve' | 'replace' = 'preserve') =>
    request('import-preview', { document, mode })
  const apply = (
    expectedFingerprint: string,
    mode: 'preserve' | 'replace' = 'preserve',
    operationId = randomUUID(),
  ) => request('import-learning', { document, mode, expectedFingerprint, operationId })
  return { ...env, lessonId, document, preview, apply }
}

async function revision(response: Response) {
  const body: unknown = await response.json()
  if (
    !body ||
    typeof body !== 'object' ||
    !('fingerprint' in body) ||
    typeof body.fingerprint !== 'string'
  )
    throw new Error('A prévia não retornou sua revisão')
  return body.fingerprint
}

describe('manifest import through the authoring HTTP boundary', () => {
  test('missing registry preserves compatible private examples while replace explicitly removes them', async () => {
    const f = await setup(2)
    const sourceStudio = f.document.blocks.find(
      (block) => 'content' in block && block.content.kind === 'studio',
    )
    if (!sourceStudio || !('content' in sourceStudio) || sourceStudio.content.kind !== 'studio')
      throw new Error('Expected source Studio')
    delete sourceStudio.content.projectExamples
    expect((await f.apply(await revision(await f.preview()))).status).toBe(200)
    const draft = f.drafts.drafts.get(f.lessonId)
    const studio = draft?.document.blocks.find((block) => block.content.kind === 'studio')
    const section = draft?.document.sections.find((part) => part.workspaceBlockId === studio?.id)
    if (!draft || !studio || !section) throw new Error('Expected the imported Studio workspace')
    const exampleId = randomUUID()
    const projectExamples = {
      version: 1,
      examples: { [exampleId]: studio.content.initialProject },
      sections: { [section.id]: { solutionExampleId: exampleId } },
    }
    studio.content.projectExamples = projectExamples
    const before = structuredClone(draft.document)
    const preserved = await f.preview()
    expect(preserved.status).toBe(200)
    expect((await f.apply(await revision(preserved))).status).toBe(200)
    expect((await readDraft(f.app, f.lessonId)).document).toEqual(before)
    const replaced = await f.preview('replace')
    expect(replaced.status).toBe(200)
    expect(await replaced.clone().json()).toMatchObject({
      removedExamples: [{ sectionId: section.id, role: 'solutionExampleId', exampleId }],
    })
    expect((await f.apply(await revision(replaced), 'replace')).status).toBe(200)
    const after = await readDraft(f.app, f.lessonId)
    expect(
      after.document.blocks.find((block) => block.id === studio.id)?.content.projectExamples,
    ).toBeUndefined()
  })

  test('portable examples map stable section keys, present empty clears, and immutable IDs cannot be overwritten', async () => {
    const f = await setup(2)
    const authored = f.document.blocks.find(
      (block) => 'content' in block && block.content.kind === 'studio',
    )
    if (!authored || !('content' in authored) || authored.content.kind !== 'studio')
      throw new Error('Expected Studio')
    const part = f.document.sections.find((section) => section.workspaceKey === authored.key)
    if (!part) throw new Error('Expected workspace part')
    const initial = authored.content.initialProject
    if (!isStudioAuthoringProject(initial)) throw new Error('Expected valid initial project')
    const exampleId = randomUUID()
    const projectExamples = {
      version: 1,
      examples: {
        [exampleId]: {
          ...initial,
          name: 'Solução com outra cor livre',
        },
      },
      sections: { [part.key]: { solutionExampleId: exampleId } },
    } satisfies StudioProjectExamples
    authored.content.projectExamples = projectExamples
    expect(isLearningManifest(f.document)).toBe(true)
    expect((await f.apply(await revision(await f.preview()))).status).toBe(200)
    const first = await readDraft(f.app, f.lessonId)
    const studio = first.document.blocks.find((block) => block.content.kind === 'studio')
    const section = first.document.sections.find(
      (section) => section.workspaceBlockId === studio?.id,
    )
    if (!studio || !section) throw new Error('Expected persisted workspace')
    const parsed = readStudioProjectExamples(studio.content.projectExamples)
    if (parsed.kind !== 'valid') throw new Error('Expected canonical registry')
    expect(parsed.value.sections).toEqual({ [section.id]: { solutionExampleId: exampleId } })
    expect(parsed.value.examples[exampleId]?.name).toBe('Solução com outra cor livre')
    const again = await f.preview()
    expect((await f.apply(await revision(again))).status).toBe(200)
    expect((await readDraft(f.app, f.lessonId)).document).toEqual(first.document)
    const snapshot = projectExamples.examples[exampleId]
    if (!snapshot) throw new Error('Expected solution snapshot')
    snapshot.name = 'Different bytes under the same ID'
    const overwritten = await f.preview()
    expect(overwritten.status).toBe(400)
    expect(JSON.stringify(await overwritten.json())).toContain('imutável')
    expect((await readDraft(f.app, f.lessonId)).document).toEqual(first.document)
    authored.content.projectExamples = { version: 1, examples: {}, sections: {} }
    const empty = await f.preview()
    expect(empty.status).toBe(200)
    expect((await f.apply(await revision(empty))).status).toBe(200)
    expect(
      (await readDraft(f.app, f.lessonId)).document.blocks.find((block) => block.id === studio.id)
        ?.content.projectExamples,
    ).toEqual({ version: 1, examples: {}, sections: {} })
  })

  test('a importação mantém a marca de prévia em livro no bloco de materiais', async () => {
    const f = await setup(1)
    const caderno = f.document.blocks.find((block) => block.key === 'caderno')
    if (!caderno || !('content' in caderno) || caderno.content.kind !== 'materials')
      throw new Error('Caderno ausente na fixture')
    caderno.content.bookPreview = true
    const preview = await f.preview()
    expect(preview.status).toBe(200)
    expect((await f.apply(await revision(preview))).status).toBe(200)
    const draft = await readDraft(f.app, f.lessonId)
    const imported = draft.document.blocks.find((block) => block.content.kind === 'materials')
    expect(imported?.content).toMatchObject({ kind: 'materials', bookPreview: true })
  })

  test('a reimportação preservada pode aposentar um bloco de materiais importado', async () => {
    const f = await setup(1)
    const first = await f.preview()
    expect(first.status).toBe(200)
    expect((await f.apply(await revision(first))).status).toBe(200)
    const before = await readDraft(f.app, f.lessonId)
    const materials = before.document.blocks.find((block) => block.content.kind === 'materials')
    expect(materials).toBeDefined()

    f.document.blocks = f.document.blocks.filter((block) => block.key !== 'caderno')
    f.document.sections = f.document.sections.map((section) => ({
      ...section,
      blockKeys: section.blockKeys.filter((key) => key !== 'caderno'),
      completion: section.completion && {
        ...section.completion,
        blockIds: section.completion.blockIds.filter((key) => key !== 'caderno'),
      },
    }))
    f.document.retireBlockKeys = [...(f.document.retireBlockKeys ?? []), 'caderno']
    const preview = await f.preview()
    expect(preview.status).toBe(200)
    expect((await f.apply(await revision(preview))).status).toBe(200)
    const after = await readDraft(f.app, f.lessonId)
    expect(after.document.blocks.some((block) => block.id === materials?.id)).toBe(false)
    expect(
      after.document.sections.some((section) => section.blockIds.includes(materials?.id ?? '')),
    ).toBe(false)
  })

  test('Corre Dino 1 preserves the Studio ID and replaces its initial project from the manifest', async () => {
    const f = await setup(1)
    const id = randomUUID()
    const content = {
      kind: 'studio' as const,
      chain: 'corre-dino',
      initialProject: {
        formatVersion: 2,
        name: 'Projeto original',
        files: { 'index.html': '<p>Dino</p>' },
      },
    }
    f.courses.blocks.push({ id, lessonId: f.lessonId, kind: 'studio', content, sortOrder: 20 })
    const published = await f.courses.findLessonWithContent(f.lessonId)
    const before = await f.preview()
    expect(before.status).toBe(200)
    expect(await before.clone().json()).toMatchObject({
      warnings: expect.arrayContaining([
        'O projeto inicial do Estúdio será substituído pelo manifesto. Projetos e entregas já salvos pelos alunos não são apagados.',
      ]),
    })
    const expectedRevision = await revision(before)
    const response = await f.apply(expectedRevision)
    expect(response.status).toBe(200)
    const draft = await readDraft(f.app, f.lessonId)
    const configured = f.document.blocks.find(
      (block) => 'content' in block && block.content.kind === 'studio',
    )
    if (!configured || !('content' in configured) || configured.content.kind !== 'studio')
      throw new Error('Estúdio ausente')
    expect(draft.document.blocks.filter((b) => b.content.kind === 'studio')).toEqual([
      { id, content: importedStudioContent(configured.content, f.lessonId) },
    ])
    expect(draft.document.sections.filter((s) => s.workspaceBlockId)).toHaveLength(
      f.document.sections.filter((s) => s.workspaceKey).length,
    )
    expect(
      draft.document.sections
        .filter((s) => s.workspaceBlockId)
        .every((s) => s.workspaceBlockId === id),
    ).toBe(true)
    expect(draft.document.plannedVideos).toHaveLength(
      f.document.blocks.filter((b) => 'plannedVideo' in b).length,
    )
    expect(await f.courses.findLessonWithContent(f.lessonId)).toEqual(published)
    expect((await f.apply(expectedRevision)).status).toBe(409)
    const next = await revision(await f.preview())
    expect((await f.apply(next)).status).toBe(200)
    expect((await readDraft(f.app, f.lessonId)).document).toEqual(draft.document)
    expect((await f.apply('not-a-revision')).status).toBe(400)
  })

  test('the normal importer refuses global legacy solutions in the file and existing draft', async () => {
    const f = await setup(1)
    const id = randomUUID()
    const gabaritoDoAdmin = {
      formatVersion: 2,
      name: 'Gabarito do Admin',
      files: { 'index.html': '<p>feito no Admin</p>' },
    }
    f.courses.blocks.push({
      id,
      lessonId: f.lessonId,
      kind: 'studio',
      content: {
        kind: 'studio',
        chain: 'corre-dino',
        initialProject: { formatVersion: 2, name: 'Projeto original', files: {} },
        solutionProject: gabaritoDoAdmin,
      },
      sortOrder: 20,
    })
    const before = await readDraft(f.app, f.lessonId)
    const refused = await f.preview()
    expect(refused.status).toBe(400)
    expect(JSON.stringify(await refused.json())).toContain('Converta')
    expect((await readDraft(f.app, f.lessonId)).document).toEqual(before.document)
    const authored = f.document.blocks.find(
      (block) => 'content' in block && block.content.kind === 'studio',
    )
    if (!authored || !('content' in authored) || authored.content.kind !== 'studio')
      throw new Error('Estúdio ausente')
    Object.assign(authored.content, { solutionProject: authored.content.initialProject })
    expect(isLearningManifest(f.document)).toBe(false)
    expect((await f.preview()).status).toBe(400)
  })

  test('an empty lesson creates its configured Studio and reimports without changing the ID', async () => {
    const f = await setup(2)
    const before = await readDraft(f.app, f.lessonId)
    const preview = await f.preview()
    expect(preview.status).toBe(200)
    expect((await readDraft(f.app, f.lessonId)).document).toEqual(before.document)
    expect((await f.apply(await revision(preview))).status).toBe(200)
    const draft = await readDraft(f.app, f.lessonId)
    const studio = draft.document.blocks.find((b) => b.content.kind === 'studio')
    const authored = f.document.blocks.find((b) => 'content' in b && b.content.kind === 'studio')
    if (!authored || !('content' in authored)) throw new Error('Estúdio ausente')
    const actual: unknown = studio?.content
    expect(actual).toEqual(importedStudioContent(authored.content, f.lessonId))
    expect(draft.document.sections.filter((s) => s.workspaceBlockId)).toHaveLength(
      f.document.sections.filter((s) => s.workspaceKey).length,
    )
    expect(
      draft.document.sections
        .filter((s) => s.workspaceBlockId)
        .every((s) => s.workspaceBlockId === studio?.id),
    ).toBe(true)
    const next = await f.preview()
    expect((await f.apply(await revision(next))).status).toBe(200)
    expect((await readDraft(f.app, f.lessonId)).document).toEqual(draft.document)
    expect((await f.courses.findLessonWithContent(f.lessonId))?.blocks).toHaveLength(0)
  })

  test('refuses to guess which existing Studio block should keep student evidence', async () => {
    const f = await setup(2)
    for (const name of ['Primeiro', 'Segundo'])
      expect(
        (
          await changeDraft(f.app, f.lessonId, {
            type: 'block',
            block: {
              id: randomUUID(),
              content: { kind: 'studio', initialProject: { formatVersion: 2, name, files: {} } },
            },
          })
        ).status,
      ).toBe(200)
    const response = await f.preview()
    expect(response.status).toBe(400)
    expect(JSON.stringify(await response.json())).toContain('mais de um bloco de studio')
  })

  test('replace removes omissions, updates the Studio project and leaves published content unchanged', async () => {
    const f = await setup(2)
    const existing = await readDraft(f.app, f.lessonId)
    const studioBlockId = randomUUID()
    const initialProject = {
      formatVersion: 2 as const,
      name: 'Projeto que já estava configurado',
      files: { 'index.html': '<p>Configuração preservada</p>' },
    }
    const omittedBlockId = randomUUID()
    const omittedSectionId = randomUUID()
    expect(
      (
        await changeDraft(f.app, f.lessonId, {
          type: 'block',
          block: {
            id: studioBlockId,
            content: {
              kind: 'studio',
              chain: 'configuracao-anterior',
              initialProject,
            },
          },
          sectionId: existing.document.sections[0]?.id,
        })
      ).status,
    ).toBe(200)
    const withStudio = await readDraft(f.app, f.lessonId)
    expect(
      (
        await changeDraft(f.app, f.lessonId, {
          type: 'block',
          block: {
            id: omittedBlockId,
            content: { kind: 'rich_text', markdown: 'Texto que não existe no novo manifesto.' },
          },
          sectionId: withStudio.document.sections[0]?.id,
        })
      ).status,
    ).toBe(200)
    const withBlock = await readDraft(f.app, f.lessonId)
    expect(
      (
        await changeDraft(f.app, f.lessonId, {
          type: 'structure',
          sections: [
            ...withBlock.document.sections.map((section) => ({
              ...section,
              blockIds: section.blockIds.filter((id) => id !== omittedBlockId),
            })),
            {
              id: omittedSectionId,
              title: 'Seção antiga',
              objective: 'Será substituída pelo manifesto.',
              intent: 'closing',
              blockIds: [omittedBlockId],
              workspaceBlockId: null,
              externalTool: null,
              pendingMedia: [],
              completion: { version: 1, blockIds: [] },
            },
          ],
        })
      ).status,
    ).toBe(200)
    const published = await f.courses.findLessonWithContent(f.lessonId)

    const response = await f.preview('replace')
    expect(response.status).toBe(200)
    const body = (await response.json()) as {
      fingerprint: string
      blocks: Array<{ id: string; label?: string; action: string }>
      removedSections: Array<{ id: string; title: string }>
      warnings: string[]
    }
    expect(body.warnings).toContain(
      'O projeto inicial do Estúdio será substituído pelo manifesto. Projetos e entregas já salvos pelos alunos não são apagados.',
    )
    expect(body.blocks).toContainEqual({
      id: omittedBlockId,
      label: 'Texto · Seção antiga',
      action: 'remove',
    })
    expect(body.blocks).not.toContainEqual(
      expect.objectContaining({ id: studioBlockId, action: 'remove' }),
    )
    expect(body.removedSections).toContainEqual({ id: omittedSectionId, title: 'Seção antiga' })

    const operationId = randomUUID()
    const applied = await f.apply(body.fingerprint, 'replace', operationId)
    expect(applied.status).toBe(200)
    const draft = await readDraft(f.app, f.lessonId)
    const configured = f.document.blocks.find(
      (block) => 'content' in block && block.content.kind === 'studio',
    )
    if (!configured || !('content' in configured) || configured.content.kind !== 'studio')
      throw new Error('Estúdio ausente')
    expect(draft.document.blocks.some((block) => block.id === omittedBlockId)).toBe(false)
    expect(draft.document.sections.some((section) => section.id === omittedSectionId)).toBe(false)
    expect(draft.document.blocks.find((block) => block.id === studioBlockId)?.content).toEqual(
      importedStudioContent(configured.content, f.lessonId),
    )
    expect(
      draft.document.sections
        .filter((section) => section.workspaceBlockId)
        .every((section) => section.workspaceBlockId === studioBlockId),
    ).toBe(true)
    expect(await f.courses.findLessonWithContent(f.lessonId)).toEqual(published)
  })
})
