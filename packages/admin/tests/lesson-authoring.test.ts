import { describe, expect, test } from 'bun:test'
import {
  applyLessonDraftChange,
  defaultLessonSection,
  type LessonDraftDocument,
  readStudioProjectExamples,
} from '@sistemazero/core/learning'
import { chaveDeVoz } from '@sistemazero/core/learning/scene'
import { StudioProjectDocumentSchema } from '@sistemazero/core/studio/project-document'
import { createEmptyProject } from '@sistemazero/studio'
import { prepareEditableStudioProject } from '@sistemazero/studio/editable-project-validation'
import { createEditableStudioProject } from '@sistemazero/studio/project-factory'
import { authoringFixture } from '../../members/tests/fakes/studio-authoring-policy'
import {
  appendLessonSection,
  copyLessonContent,
  duplicateLessonSection,
  sectionCompletionCandidates,
  sectionCompletionSummary,
  suggestedCompletion,
} from '../src/lib/lesson-authoring'
import { buildContent, EMPTY_BLOCK } from '../src/lib/lesson-block-form'
import { prepareStudioAuthoringOptions } from '../src/lib/studio-authoring-options'
import type { LessonBlockContent } from '../src/lib/types'

test('presente e compra não são requisitos de conclusão da aula', () => {
  const blocks = [
    { id: crypto.randomUUID(), content: { kind: 'gift' as const, campaignCode: 'presente-curso' } },
    { id: crypto.randomUUID(), content: { kind: 'purchase' as const, offerRef: 'curso-oferta' } },
  ]
  const section = defaultLessonSection(
    crypto.randomUUID(),
    'Convites opcionais',
    blocks.map((b) => b.id),
  )
  const document: LessonDraftDocument<LessonBlockContent> = {
    title: 'Aula',
    slug: 'aula',
    estimatedMinutes: null,
    attachments: [],
    plannedVideos: [],
    blocks,
    sections: [section],
  }
  expect(sectionCompletionCandidates(document, section)).toEqual([])
})

test('exemplos por parte preservam nomes no limite sem alterar o inicial ou partir emoji', async () => {
  for (const language of ['javascript', 'python'] as const) {
    for (const kind of ['classic', 'pro'] as const) {
      const fixture = await authoringFixture(language, kind)
      const project = await prepareEditableStudioProject(fixture.project)
      if (!project)
        throw new Error('O projeto de autoria precisa ser aceito pelo leitor do Estúdio.')
      for (const name of ['x'.repeat(190), 'x'.repeat(200), `${'x'.repeat(188)}😀`]) {
        project.name = name
        const original = JSON.stringify(project)
        expect(StudioProjectDocumentSchema.safeParse(project).success).toBe(true)
        const solution = { ...project, id: crypto.randomUUID() }
        expect(StudioProjectDocumentSchema.safeParse(solution).success).toBe(true)
        const blockId = crypto.randomUUID(),
          sectionId = crypto.randomUUID(),
          exampleId = crypto.randomUUID()
        const document: LessonDraftDocument<LessonBlockContent> = {
          title: 'Exemplo por parte',
          slug: 'exemplo-por-parte',
          estimatedMinutes: null,
          attachments: [],
          plannedVideos: [],
          blocks: [{ id: blockId, content: { kind: 'studio', initialProject: project } }],
          sections: [
            { ...defaultLessonSection(sectionId, 'Parte', [blockId]), workspaceBlockId: blockId },
          ],
        }
        const saved = applyLessonDraftChange(document, {
          type: 'studio-example',
          blockId,
          sectionId,
          role: 'solution',
          action: { type: 'save', exampleId, project: solution },
        })
        const content = saved.blocks[0]!.content
        if (content.kind !== 'studio') throw new Error('Expected Studio')
        const read = readStudioProjectExamples(content.projectExamples)
        expect(read.kind).toBe('valid')
        if (read.kind !== 'valid') throw new Error('Expected canonical private examples')
        expect(read.value.sections[sectionId]?.solutionExampleId).toBe(exampleId)
        expect(read.value.examples[exampleId]?.name).toBe(name)
        expect(solution.name).not.toMatch(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/u)
        expect(solution.id).not.toBe(project.id)
        expect(JSON.stringify(project)).toBe(original)
      }
    }
  }
})

test('o formulário salva nível Python independente sem traduzir o código nem a curadoria', async () => {
  const fixture = await authoringFixture('python', 'classic')
  const prepared = await prepareStudioAuthoringOptions({
    legacyJavaScript: true,
    catalog: fixture.configuration,
  })
  const project = await createEditableStudioProject(
    { id: 'python-form', name: 'Python', programmingLanguage: 'python' },
    { catalog: prepared.catalog!, runtime: fixture.project.runtime, releaseStatus: 'active' },
  )
  const content = buildContent(
    {
      ...EMPTY_BLOCK,
      kind: 'studio',
      studioPythonLevel: 2,
      studioAllowBlocks: ['sz_py_print'],
      studioCategories: ['Entrada e saída'],
    },
    project,
  )
  expect(content).toMatchObject({
    kind: 'studio',
    pythonLevel: 2,
    allowBlocks: ['sz_py_print'],
    allowCategories: ['Entrada e saída'],
    initialProject: project,
  })
  expect(content).not.toHaveProperty('level')
  expect(content).not.toHaveProperty('solutionProject')
  expect(() =>
    buildContent({ ...EMPTY_BLOCK, kind: 'studio' }, project, {
      kind: 'studio',
      initialProject: project,
      solutionProject: { ...project, id: crypto.randomUUID() },
    }),
  ).toThrow('gabarito global')
  const legacy = buildContent({ ...EMPTY_BLOCK, kind: 'studio' }, createEmptyProject('old', 'JS'))
  expect(legacy).toHaveProperty('level', 'iniciante-2d')
  expect(legacy).not.toHaveProperty('pythonLevel')
})

function fixture(): LessonDraftDocument<LessonBlockContent> {
  return {
    title: 'Aula',
    slug: 'aula',
    estimatedMinutes: null,
    attachments: [],
    plannedVideos: [{ blockId: 'video', instructions: 'Explique o salto', videoId: '123456789' }],
    blocks: [
      {
        id: 'video',
        content: {
          kind: 'video',
          provider: 'vimeo',
          src: 'https://player.vimeo.com/video/123456789',
          posterUrl: 'https://example.test/cover.png',
        },
      },
      {
        id: 'project',
        content: {
          kind: 'studio',
          purpose: 'experiment',
          initialProject: createEmptyProject('seed', 'Dino'),
          chain: 'dino',
          allowBlocks: ['sz_g2d_setup_stage'],
          allowedModes: ['blocks'],
        },
      },
    ],
    sections: [
      {
        ...defaultLessonSection('first', 'Primeira parte', ['video']),
        workspaceBlockId: 'project',
        completion: {
          version: 1,
          blockIds: [],
          projectChecks: [
            {
              id: 'objective',
              label: 'Prepare o palco',
              rule: { type: 'usesBlock', blockType: 'sz_g2d_setup_stage', count: 1 },
            },
          ],
        },
      },
      {
        ...defaultLessonSection('next', 'Outra parte', ['project']),
        completion: { version: 1, blockIds: [] },
      },
    ],
  }
}
describe('lesson authoring integrity', () => {
  test('o resumo distingue objetivos obrigatórios e opcionais do Estúdio', () => {
    const doc = fixture()
    const part = doc.sections[0]!
    const goal = part.completion!.projectChecks![0]!
    const extra = { ...goal, id: 'extra', optional: true as const }
    const summary = () => sectionCompletionSummary(part, doc.blocks)
    part.completion = {
      version: 1,
      blockIds: ['video'],
      projectChecks: [extra, { ...extra, id: 'mais' }],
    }
    expect(summary()).toBe('Assistir a 95% do vídeo · Prática opcional em Dino (2 objetivos)')
    part.completion = { version: 1, blockIds: [], projectChecks: [goal, extra] }
    expect(summary()).toBe('Conferir 1 objetivo em Dino · Prática opcional em Dino (1 objetivo)')
    part.completion = { version: 1, blockIds: [], projectChecks: [extra] }
    expect(summary()).toStartWith('Falta definir o avanço')
  })
  test('moving a project to a new delivery keeps every saved draft structurally complete', () => {
    let document = fixture()
    const project = document.blocks.find((b) => b.id === 'project')!
    const section = {
      ...defaultLessonSection('delivery', 'Entregue seu jogo', []),
      intent: 'delivery' as const,
    }
    const orientation = {
      id: 'orientation',
      content: { kind: 'dialogue' as const, text: 'Envie seu jogo!', pose: 'speaking' as const },
    }
    const changes = appendLessonSection(document, section, [orientation, project])
    for (const change of changes) {
      document = applyLessonDraftChange(document, change)
      const assigned = document.sections.flatMap((s) => s.blockIds)
      expect(new Set(assigned).size).toBe(assigned.length)
      expect([...assigned].sort()).toEqual(document.blocks.map((b) => b.id).sort())
    }
    expect(document.sections.at(-1)?.blockIds).toEqual(['orientation', 'project'])
    expect(document.sections[0]?.workspaceBlockId).toBe('project')
    expect(document.sections[1]?.blockIds).toEqual([])
    expect(document.plannedVideos).toEqual(fixture().plannedVideos)
  })
  test('section copy refuses to partially create a copy beyond the document limit', () => {
    const document = fixture()
    document.blocks.push(
      ...Array.from({ length: 198 }, (_, i) => ({
        id: `extra-${i}`,
        content: { kind: 'dialogue' as const, text: 'Olá', pose: 'speaking' as const },
      })),
    )
    const before = JSON.stringify(document)
    expect(() => duplicateLessonSection(document, 'first', 'independent')).toThrow('200 conteúdos')
    expect(JSON.stringify(document)).toBe(before)
  })
  test('duplicate section can keep one shared workspace with independent content and objectives', () => {
    const before = fixture()
    const serialized = JSON.stringify(before)
    const copy = duplicateLessonSection(before, 'first', 'shared').reduce(
      applyLessonDraftChange<LessonBlockContent>,
      before,
    )
    const section = copy.sections[1]!
    expect(section.workspaceBlockId).toBe('project')
    expect(section.id).not.toBe('first')
    expect(section.completion?.projectChecks?.[0]?.id).not.toBe('objective')
    expect(section.completion?.projectChecks?.[0]?.rule).toEqual(
      before.sections[0]!.completion!.projectChecks![0]!.rule,
    )
    expect(copy.blocks.filter((b) => b.content.kind === 'studio')).toHaveLength(1)
    expect(copy.plannedVideos[1]).toMatchObject({
      blockId: section.blockIds[0],
      instructions: 'Explique o salto',
      videoId: '123456789',
    })
    expect(JSON.stringify(before)).toBe(serialized)
  })
  test('independent project copies reset cross-lesson chain and keep authoring configuration', () => {
    const before = fixture()
    const copy = duplicateLessonSection(before, 'first', 'independent').reduce(
      applyLessonDraftChange<LessonBlockContent>,
      before,
    )
    const section = copy.sections[1]!
    expect(section.workspaceBlockId).not.toBe('project')
    expect(section.blockIds).toContain(section.workspaceBlockId!)
    const project = copy.blocks.find((b) => b.id === section.workspaceBlockId)!.content
    expect(project).toMatchObject({
      kind: 'studio',
      purpose: 'experiment',
      allowBlocks: ['sz_g2d_setup_stage'],
      allowedModes: ['blocks'],
    })
    if (project.kind !== 'studio') throw new Error('Wrong kind')
    expect(project.chain).toBeUndefined()
    expect(project.initialProject.id).not.toBe('seed')
    expect(project.initialProject.name).toBe('Dino')
  })
  test('video completion remains available with another instructional block', () => {
    const document = fixture()
    const section = {
      ...defaultLessonSection('only', 'Tour', ['video']),
      completion: { version: 1 as const, blockIds: [] },
    }
    expect(suggestedCompletion(document, section)?.blockIds).toEqual(['video'])
    document.blocks.push({
      id: 'zappy',
      content: { kind: 'dialogue', text: 'Vamos começar!', pose: 'speaking' },
    })
    section.blockIds.push('zappy')
    expect(sectionCompletionCandidates(document, section)[0]?.issue).toBeUndefined()
    expect(suggestedCompletion(document, section)?.blockIds).toEqual(['video'])
  })
  test('certificate issuance can be selected as a section completion criterion', () => {
    const document = fixture()
    document.blocks.push({ id: 'certificate', content: { kind: 'certificate' } })
    const section = {
      ...defaultLessonSection('certificate-section', 'Seu certificado', ['certificate']),
      completion: { version: 1 as const, blockIds: ['certificate'] },
    }
    expect(sectionCompletionCandidates(document, section)[0]?.issue).toBeUndefined()
    expect(sectionCompletionSummary(section, document.blocks)).toBe('Emitir o certificado')
  })
  test('book completion and multiple goals have understandable summaries without changing their data', () => {
    const document = fixture()
    document.blocks.push({ id: 'book', content: { kind: 'ebook', attachmentId: 'pdf-book' } })
    const material = {
      ...defaultLessonSection('material', 'Caderno', ['book']),
      intent: 'material' as const,
      completion: { version: 1 as const, blockIds: ['book'] },
    }
    expect(sectionCompletionSummary(material, document.blocks)).toBe('Abrir o livro')
    expect(sectionCompletionCandidates(document, material)[0]?.issue).toBeUndefined()
    expect(sectionCompletionSummary(document.sections[0]!, document.blocks)).toContain(
      '1 objetivo em Dino',
    )
  })
  test('o Livro 3D guarda só o id do PDF escolhido, sem criar material baixável', () => {
    const content = buildContent({
      ...EMPTY_BLOCK,
      kind: 'ebook',
      ebookAttachmentId: 'pdf-da-aula',
      title: 'Caderno do Dino',
    })
    expect(content).toEqual({
      kind: 'ebook',
      attachmentId: 'pdf-da-aula',
      title: 'Caderno do Dino',
    })
  })
  test('legacy video editing retains cover, provider and captions; explicit removal clears stale metadata', () => {
    const previous: LessonBlockContent = {
      kind: 'video',
      src: 'https://example.test/movie.mp4',
      provider: 'file',
      posterUrl: 'https://example.test/cover.jpg',
      durationSeconds: 42,
      captions: [{ lang: 'pt', url: 'https://example.test/pt.vtt' }],
    }
    const form = {
      ...EMPTY_BLOCK,
      kind: 'video' as const,
      src: previous.src,
      provider: previous.provider,
      posterUrl: previous.posterUrl!,
      durationSeconds: '42',
      captions: previous.captions!,
    }
    expect(buildContent(form, undefined, previous)).toEqual(previous)
    const removed = buildContent(
      { ...form, src: '', posterUrl: '', durationSeconds: '', captions: [] },
      undefined,
      previous,
    )
    expect(removed).toMatchObject({
      src: '',
      posterUrl: undefined,
      durationSeconds: undefined,
      captions: undefined,
    })
  })
  test('a fala escrita e o roteiro do Zappy são salvos separadamente', () => {
    const content = buildContent({
      ...EMPTY_BLOCK,
      kind: 'dialogue',
      dialogueText: 'Agora aperte a tecla X.',
      dialogueZappySpeech: {
        sourceText: 'Agora aperte a tecla X.',
        speechText: 'Agora aperte a tecla xis.<break time="0.5s" />',
      },
      dialogueVozes: {
        [chaveDeVoz('Agora aperte a tecla xis.<break time="0.5s" />')]:
          'https://cdn.test/aulas/voz/xis.mp3',
      },
    })
    expect(content).toMatchObject({
      kind: 'dialogue',
      text: 'Agora aperte a tecla X.',
      zappySpeech: {
        sourceText: 'Agora aperte a tecla X.',
        speechText: 'Agora aperte a tecla xis.<break time="0.5s" />',
      },
      vozes: {
        [chaveDeVoz('Agora aperte a tecla xis.<break time="0.5s" />')]:
          'https://cdn.test/aulas/voz/xis.mp3',
      },
    })
  })
  test('a cópia troca as identidades E as referências a elas', () => {
    // ⚠️ Remapear só as opções deixaria o gabarito apontando para a opção da aula ORIGINAL:
    // a cópia nasceria com a resposta certa errada, e ninguém veria até uma criança responder.
    const content: LessonBlockContent = {
      kind: 'interactive',
      title: 'Antes de testar',
      instructions: 'Escolha',
      hints: [],
      required: false,
      activity: { type: 'html', html: '<p>Escolha o que acontece.</p>' },
      checkpoint: {
        prompt: 'O que acontece?',
        choices: [
          { id: 'a', label: 'A' },
          { id: 'b', label: 'B' },
        ],
        correctChoiceId: 'b',
        explanation: 'Porque sim.',
      },
    }
    const copied = copyLessonContent(content)
    if (copied.kind !== 'interactive' || !copied.checkpoint) throw new Error('Wrong kind')
    expect(copied.checkpoint.choices[0]!.id).not.toBe('a')
    expect(copied.checkpoint.correctChoiceId).toBe(copied.checkpoint.choices[1]!.id)
  })
})
