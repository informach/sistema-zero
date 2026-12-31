import { describe, expect, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { CourseTransferTaskSchema } from '@sistemazero/core/course/publication'
import { defaultLessonSection, type LessonDraftDocument } from '@sistemazero/core/learning'
import {
  type PintaLessonModel,
  pintaLessonModelKey,
} from '@sistemazero/core/learning/pinta-lesson-model'
import {
  adultSalesUrl,
  hash,
  type MediaProof,
  missingAdultTarget,
  missingKidsTarget,
  planCourseSync,
  type Snapshot,
  sourceHash,
} from '../../src/domain/course-publication/course-sync'
import {
  readPublicationSnapshot,
  storePublicationSnapshot,
} from '../../src/domain/course-publication/jobs'
import { promotedCourseSource } from '../../src/domain/course-publication/promotion'
import {
  courseTransferProof,
  courseTransferTasks,
} from '../../src/domain/course-publication/transfer'
import type { PublicationWorkTask } from '../../src/domain/ports/course-publication.port'
import { canonicalJson, stableJson } from '../../src/domain/shared/stable-json'
import { pedagogicalClassification } from '../support/pedagogical-classification'

describe('promoção do Kids staging para produção', () => {
  test('a impressão não depende do idioma do servidor e mantém as identidades já derivadas', () => {
    const value = { é: 1, z: 2, A: 3, a: 4 }
    expect(canonicalJson(value)).toBe('{"A":3,"a":4,"z":2,"é":1}')
    const identity = ['course-audience-sync-v1', 'destino', 'lesson', 'origem']
    expect(hash(identity)).toBe(createHash('sha256').update(stableJson(identity)).digest('hex'))
  })
  test('mantém identidade de destino e remapeia mídias explícitas, planejamentos e oferta', () => {
    const snapshot = fixture()
    snapshot.environment = 'production'
    snapshot.sourceEnvironment = 'staging'
    snapshot.operation = 'promote-kids'
    snapshot.target.course.audience = 'kids'
    snapshot.source.course.coverImageUrl = 'https://stage.test/capa.png'
    snapshot.source.course.metadata!.salesPageUrl = 'https://oferta-staging.test/kids/busca'
    const lesson = snapshot.source.lessons[0]!
    lesson.draft = null
    const block = lesson.published.blocks[0]!
    block.content = {
      kind: 'video',
      provider: 'vimeo',
      src: '1000',
      captions: [{ lang: 'pt', url: 'https://stage.test/a.vtt' }],
    }
    lesson.published.plannedVideos = [
      { blockId: block.id, instructions: 'Vídeo da aula', videoId: '1000' },
    ]
    lesson.published.attachments = [
      {
        id: randomUUID(),
        label: 'Passo a passo',
        url: 'r2priv:curso.pdf',
        fileType: 'application/pdf',
        sizeBytes: 100,
        zappyStudentNotebook: true,
      },
    ]
    lesson.draft = { revision: 'rascunho-publicado', document: structuredClone(lesson.published) }
    snapshot.source.course.courseTools = {
      title: 'Teste',
      enabled: ['jogo'],
      release: { jogo: lesson.row.id },
    }
    const before = structuredClone(snapshot)
    const media: MediaProof = {
      environment: 'production',
      sourceHash: sourceHash(snapshot),
      checkedAt: new Date().toISOString(),
      readyVideoIds: ['2000'],
      voices: {},
      generated: 0,
      reused: 0,
      promotion: {
        origin: {
          publicBaseUrl: 'https://stage.test',
          publicBucket: 'testes',
          privateBucket: 'testes-privado',
        },
        replacements: {
          'https://stage.test/capa.png': 'https://prod.test/capa.png',
          'https://stage.test/a.vtt': 'https://prod.test/a.vtt',
          'r2priv:curso.pdf': 'r2priv:producao/curso.pdf',
          'https://player.vimeo.com/video/1000': 'https://player.vimeo.com/video/2000?h=novo',
        },
        videos: { '1000': 'https://player.vimeo.com/video/2000?h=novo' },
        salesPageUrl: 'https://sistemazero.com.br/kids/busca',
      },
    }
    const plan = planCourseSync(snapshot, media)
    expect(plan.course.courseTools?.release.jogo).toBe(plan.lessons[0]!.row.id)
    expect(plan.course.courseTools?.release.jogo).not.toBe(lesson.row.id)
    expect(plan.course.id).toBe(snapshot.target.course.id)
    expect(plan.course.audience).toBe('kids')
    expect('careerSlot' in plan.course).toBe(false)
    expect(plan.course.coverImageUrl).toBe('https://prod.test/capa.png')
    expect(plan.course.metadata?.salesPageUrl).toBe('https://sistemazero.com.br/kids/busca')
    expect(plan.lessons[0]!.document.plannedVideos[0]!.videoId).toBe('2000')
    expect(plan.lessons[0]!.document.attachments[0]!.url).toBe('r2priv:producao/curso.pdf')
    expect(plan.lessons[0]!.document.blocks[0]!.content.src).toBe(
      'https://player.vimeo.com/video/2000?h=novo',
    )
    expect(JSON.stringify(plan.lessons)).not.toContain('stage.test')
    expect(snapshot).toEqual(before)
    delete media.promotion!.replacements['https://stage.test/a.vtt']
    expect(() => planCourseSync(snapshot, media)).toThrow('mídia ainda não foi preparada')
  })
  test('recusa destinos fora do fluxo e prepara identidade estável para curso ausente', () => {
    const snapshot = fixture()
    snapshot.operation = 'promote-kids'
    expect(() => planCourseSync(snapshot)).toThrow('staging')
    const first = missingKidsTarget(snapshot.source.course, 'busca', 'production')
    expect(first).toEqual(missingKidsTarget(snapshot.source.course, 'busca', 'production'))
    expect(first.course.audience).toBe('kids')
    expect(first.course.id).not.toBe(snapshot.source.course.id)
  })
})

export function fixture(): Snapshot {
  const now = new Date('2026-11-01T10:00:00Z')
  const sourceId = randomUUID(),
    targetId = randomUUID(),
    moduleId = randomUUID(),
    targetModule = randomUUID(),
    lessonId = randomUUID(),
    targetLesson = randomUUID(),
    blockId = randomUUID()
  const document: LessonDraftDocument = {
    title: 'Uma busca',
    slug: 'aula-1',
    estimatedMinutes: 15,
    blocks: [{ id: blockId, content: { kind: 'dialogue', text: 'Jogue e observe.' } }],
    sections: [defaultLessonSection(randomUUID(), 'Comece', [blockId])],
    attachments: [],
    plannedVideos: [],
  }
  const course = {
    id: sourceId,
    version: 4,
    slug: 'busca',
    title: 'Busca',
    subtitle: 'Crie',
    description: 'Um jogo',
    coverImageUrl: 'https://assets.example/capa.webp',
    status: 'published' as const,
    audience: 'kids' as const,
    level: 'primeiros-passos' as const,
    track: '2d' as const,
    sequentialLock: true,
    videoBeforeActivity: true,
    workloadHours: 1,
    modality: 'recorded' as const,
    learner: 'child' as const,
    metadata: {
      studioUnlockBlocks: ['sz_frame_start'],
      salesPageUrl: 'https://sistemazero.com.br/kids/busca',
    },
    createdAt: now,
    updatedAt: now,
  }
  const source = {
    course,
    modules: [
      {
        id: moduleId,
        courseId: sourceId,
        title: 'Primeiro',
        summary: 'Observe',
        animation: null,
        sortOrder: 0,
        archivedAt: null,
        createdAt: now,
        updatedAt: now,
      },
    ],
    lessons: [
      {
        row: {
          id: lessonId,
          courseId: sourceId,
          moduleId,
          title: document.title,
          slug: document.slug,
          estimatedMinutes: 15,
          sortOrder: 0,
          isPublished: true,
          archivedAt: null,
          createdAt: now,
          updatedAt: now,
        },
        published: document,
        publishedRevision: 'source-rev',
        draft: { revision: randomUUID(), document: structuredClone(document) },
      },
    ],
  }
  const empty = { ...structuredClone(document), blocks: [], sections: [], attachments: [] }
  const target = {
    course: {
      ...course,
      id: targetId,
      slug: 'busca-adulto',
      version: 1,
      audience: 'adult' as const,
      status: 'draft' as const,
      metadata: {
        salesPageUrl: 'https://sistemazero.com.br/pro/antiga',
        creatorSeed: { requiredLessonIds: [targetLesson] },
      },
    },
    modules: [{ ...source.modules[0]!, id: targetModule, courseId: targetId }],
    lessons: [
      {
        row: {
          ...source.lessons[0]!.row,
          id: targetLesson,
          moduleId: targetModule,
          courseId: targetId,
          isPublished: false,
        },
        published: empty,
        publishedRevision: 'target-rev',
        draft: { revision: randomUUID(), document: empty },
      },
    ],
  }
  return { environment: 'local', source, target }
}
export function proof(snapshot: Snapshot): MediaProof {
  return {
    environment: snapshot.environment,
    sourceHash: sourceHash(snapshot),
    checkedAt: new Date().toISOString(),
    readyVideoIds: [],
    voices: {},
    generated: 0,
    reused: 0,
  }
}

describe('sincronizar curso publicado entre públicos', () => {
  test('o registro durável hidrata só as datas das linhas, preservando strings dentro dos projetos', () => {
    const snapshot = fixture()
    const project = { createdAt: '2026-10-31T00:00:00Z', updatedAt: '2026-11-01T00:00:00Z' }
    snapshot.source.lessons[0]!.published.blocks[0]!.content.initialProject = project
    snapshot.source.archivedModules = [
      { ...snapshot.source.modules[0]!, archivedAt: new Date('2026-11-01T00:00:00Z') },
    ]
    snapshot.source.archivedLessons = [
      { ...snapshot.source.lessons[0]!.row, archivedAt: new Date('2026-11-02T00:00:00Z') },
    ]
    const stored = storePublicationSnapshot(snapshot)
    const hydrated = readPublicationSnapshot(stored)
    expect(hydrated.source.course.createdAt).toBeInstanceOf(Date)
    expect(hydrated.source.archivedModules?.[0]?.archivedAt).toBeInstanceOf(Date)
    expect(hydrated.source.archivedLessons?.[0]?.archivedAt).toBeInstanceOf(Date)
    expect(hydrated.target.course.createdAt).toBeInstanceOf(Date)
    expect(hydrated.source.lessons[0]!.published.blocks[0]!.content.initialProject).toEqual(project)
    expect(hash(hydrated)).toBe(hash(snapshot))
    stored.source.course.createdAt = 'ontem'
    expect(() => readPublicationSnapshot(stored)).toThrow('Data inválida')
  })
  test('publica seguindo módulo e aula, mesmo quando o inventário chega em outra ordem', () => {
    const snapshot = fixture()
    const module = {
      ...snapshot.source.modules[0]!,
      id: randomUUID(),
      sortOrder: 1,
      title: 'Depois',
    }
    snapshot.source.modules.push(module)
    const lesson = structuredClone(snapshot.source.lessons[0]!)
    lesson.row = {
      ...lesson.row,
      id: randomUUID(),
      moduleId: module.id,
      slug: 'aula-depois',
      title: 'Depois',
    }
    const block = randomUUID()
    lesson.published = {
      ...lesson.published,
      slug: 'aula-depois',
      title: 'Depois',
      blocks: [{ id: block, content: { kind: 'dialogue', text: 'Depois.' } }],
      sections: [defaultLessonSection(randomUUID(), 'Depois', [block])],
    }
    lesson.draft = null
    snapshot.source.lessons.unshift(lesson)
    const plan = planCourseSync(snapshot)
    expect(plan.lessons.map((l) => l.row.slug)).toEqual(['aula-1', 'aula-depois'])
    lesson.row.moduleId = randomUUID()
    expect(() => planCourseSync(snapshot)).toThrow('módulo da origem')
  })
  test('planeja o curso ausente sem criar identidade nova a cada tentativa', () => {
    const snapshot = fixture()
    snapshot.target = missingAdultTarget(snapshot.source.course, 'busca-adulto', 'local')
    const first = planCourseSync(snapshot)
    const second = planCourseSync(structuredClone(snapshot))
    expect(first.planHash).toBe(second.planHash)
    expect(first.course.id).not.toBe(snapshot.source.course.id)
    expect(first.course.status).toBe('published')
    expect(first.lessons).toHaveLength(1)
    expect(snapshot.target.modules).toHaveLength(0)
  })
  test('preserva identidade adulta e origem, copia conteúdo e publica', () => {
    const snapshot = fixture(),
      before = hash(snapshot),
      plan = planCourseSync(snapshot)
    expect(plan.course.id).toBe(snapshot.target.course.id)
    expect(plan.course.slug).toBe('busca-adulto')
    expect(plan.course.audience).toBe('adult')
    expect(plan.course.status).toBe('published')
    expect('journeyRole' in plan.course).toBe(false)
    expect(plan.course.metadata?.salesPageUrl).toBe('https://sistemazero.com.br/pro/busca')
    expect(plan.course.metadata?.creatorSeed).toBeUndefined()
    expect(plan.course.metadata?.studioUnlockBlocks).toEqual(['sz_frame_start'])
    expect(plan.lessons[0]!.row.id).toBe(snapshot.target.lessons[0]!.row.id)
    expect(plan.lessons[0]!.row.isPublished).toBe(true)
    expect(plan.lessons[0]!.document.blocks[0]!.id).not.toBe(
      snapshot.source.lessons[0]!.published.blocks[0]!.id,
    )
    expect(hash(snapshot)).toBe(before)
  })
  test('a repetição é semântica, sem criar outra aula', () => {
    const snapshot = fixture(),
      plan = planCourseSync(snapshot, proof(snapshot))
    snapshot.target = {
      course: plan.course,
      modules: plan.modules,
      lessons: plan.lessons.map((l) => ({
        row: l.row,
        published: l.document,
        publishedRevision: 'next',
        draft: { revision: randomUUID(), document: l.document },
      })),
    }
    const again = planCourseSync(snapshot, proof(snapshot))
    expect(again.changed).toBe(false)
    expect(again.lessons.map((l) => l.row.id)).toEqual(plan.lessons.map((l) => l.row.id))
  })
  test('capturas externas não transferem a classificação e a revisão própria do destino não cria diferenças', () => {
    for (const operation of ['copy-adult', 'promote-kids'] as const) {
      const snapshot = fixture()
      snapshot.source.course.metadata = {
        ...snapshot.source.course.metadata,
        pedagogicalClassifications: [pedagogicalClassification({ status: 'reviewed' })],
      }
      snapshot.operation = operation
      if (operation === 'promote-kids') {
        snapshot.environment = 'production'
        snapshot.sourceEnvironment = 'staging'
        snapshot.target = missingKidsTarget(snapshot.source.course, 'busca', 'production')
      } else {
        snapshot.target = missingAdultTarget(snapshot.source.course, 'busca-adulto', 'local')
      }
      const before = hash(snapshot.source)
      const plan = planCourseSync(snapshot)
      expect(plan.course.metadata?.pedagogicalClassifications).toBeUndefined()
      snapshot.target = {
        course: {
          ...plan.course,
          metadata: {
            ...plan.course.metadata,
            pedagogicalClassifications: [
              pedagogicalClassification({
                ageBand: 'inventor',
                difficulty: { from: 'advanced', to: 'advanced' },
                status: 'reviewed',
              }),
            ],
          },
        },
        modules: plan.modules,
        lessons: plan.lessons.map((lesson) => ({
          row: lesson.row,
          published: lesson.document,
          publishedRevision: 'next',
          draft: { revision: randomUUID(), document: lesson.document },
        })),
      }
      expect(planCourseSync(snapshot).changed).toBe(false)
      expect(hash(snapshot.source)).toBe(before)
      expect(sourceHash(snapshot)).toBe(plan.sourceHash)
    }
  })
  test('recusa edição não publicada, curso e aulas não publicados', () => {
    const snapshot = fixture()
    snapshot.source.lessons[0]!.draft!.document.title = 'Não publicada'
    expect(() => planCourseSync(snapshot)).toThrow('não publicada')
    snapshot.source.lessons[0]!.draft = null
    snapshot.source.lessons[0]!.row.isPublished = false
    expect(() => planCourseSync(snapshot)).toThrow('todas as aulas')
    snapshot.source.course.status = 'draft'
    expect(() => planCourseSync(snapshot)).toThrow('curso gravado publicado')
  })
  test('usa o projeto publicado quando só o relógio do editor mudou', () => {
    const snapshot = fixture(),
      lesson = snapshot.source.lessons[0]!
    const block = lesson.published.blocks[0]!
    block.content = {
      kind: 'studio',
      initialProject: { updatedAt: 10, files: { 'script.js': 'let velocidade = 3' } },
    }
    lesson.draft!.document = structuredClone(lesson.published)
    const edited = lesson.draft!.document.blocks[0]!.content.initialProject as Record<
      string,
      unknown
    >
    edited.updatedAt = 20
    const copied = planCourseSync(snapshot).lessons[0]!.document.blocks[0]!.content
      .initialProject as Record<string, unknown>
    expect(copied.updatedAt).toBe(10)
    edited.files = { 'script.js': 'let velocidade = 8' }
    expect(() => planCourseSync(snapshot)).toThrow('não publicada')
  })
  test('recusa prova de outro ambiente ou conteúdo alterado', () => {
    const snapshot = fixture(),
      media = proof(snapshot)
    media.environment = 'production'
    expect(() => planCourseSync(snapshot, media)).toThrow('ambiente')
    media.environment = 'local'
    snapshot.source.course.description = 'Mudou'
    expect(() => planCourseSync(snapshot, media)).toThrow('origem')
  })
  test('planeja retirar a aula excedente sem apagar o histórico', () => {
    const snapshot = fixture()
    snapshot.target.lessons.push({
      ...snapshot.target.lessons[0]!,
      row: { ...snapshot.target.lessons[0]!.row, id: randomUUID(), slug: 'extra' },
    })
    const plan = planCourseSync(snapshot)
    expect(plan.retirements.lessons).toEqual([snapshot.target.lessons[1]!.row.id])
    expect(plan.lessons).toHaveLength(1)
  })
  test('remapeia anexos, critérios, workspace e planos de vídeo', () => {
    const snapshot = fixture(),
      doc = snapshot.source.lessons[0]!.published
    const attachmentId = randomUUID(),
      book = randomUUID(),
      video = randomUUID()
    doc.attachments = [
      {
        id: attachmentId,
        label: 'Passo a passo',
        url: 'r2priv:materiais/livro.pdf',
        fileType: 'application/pdf',
        sizeBytes: 123,
        zappyStudentNotebook: true,
      },
    ]
    doc.blocks = [
      { id: book, content: { kind: 'ebook', attachmentId } },
      {
        id: video,
        content: { kind: 'video', provider: 'vimeo', src: 'https://player.vimeo.com/video/1234' },
      },
    ]
    doc.sections = [
      {
        ...defaultLessonSection(randomUUID(), 'Leia', [book, video]),
        workspaceBlockId: book,
        completion: {
          version: 1,
          blockIds: [book],
          materialItems: [{ blockId: book, itemIds: ['item'] }],
        },
      },
    ]
    snapshot.source.lessons[0]!.draft!.document = structuredClone(doc)
    snapshot.source.lessons[0]!.draft!.document.plannedVideos = [
      { blockId: video, instructions: 'Assista', videoId: '1234' },
    ]
    const mapped = planCourseSync(snapshot).lessons[0]!.document
    const b = mapped.blocks[0]!.id,
      a = mapped.attachments[0]!.id
    expect(mapped.blocks[0]!.content.attachmentId).toBe(a)
    expect(mapped.sections[0]!.blockIds[0]).toBe(b)
    expect(mapped.sections[0]!.workspaceBlockId).toBe(b)
    expect(mapped.sections[0]!.completion!.materialItems![0]!.blockId).toBe(b)
    expect(mapped.plannedVideos[0]!.blockId).toBe(mapped.blocks[1]!.id)
    expect(mapped.attachments[0]!.url).toBe(doc.attachments[0]!.url)
  })
  test('referência desconhecida nunca é deixada apontando para o Kids', () => {
    const snapshot = fixture()
    snapshot.source.lessons[0]!.published.sections[0]!.blockIds = [randomUUID()]
    snapshot.source.lessons[0]!.draft = null
    expect(() => planCourseSync(snapshot)).toThrow('Referência sem destino')
  })
  test('traduz somente o segmento comercial e recusa adivinhação', () => {
    expect(adultSalesUrl('https://sistemazero.com.br/kids/busca?ref=kids', null)).toBe(
      'https://sistemazero.com.br/pro/busca?ref=kids',
    )
    expect(adultSalesUrl(null, 'https://sistemazero.com.br/pro/busca')).toBe(
      'https://sistemazero.com.br/pro/busca',
    )
    expect(() => adultSalesUrl('https://sistemazero.com.br/outra', null)).toThrow('/kids/')
  })
})

describe('modelo Pinta nativo na promoção e cópia de curso', () => {
  const model: PintaLessonModel = {
    kind: 'pinta-lesson-model',
    version: 1,
    formatVersion: 8,
    sha256: 'a'.repeat(64),
    bytes: 100,
    root: { id: 'mapa', name: 'Modelo completo', kind: 'tilemap' },
    contentFingerprint: 'v2:' + 'b'.repeat(64),
    storageRef: 'r2priv:' + pintaLessonModelKey('a'.repeat(64)),
  }
  const context = {
    version: 1 as const,
    profileHash: 'c'.repeat(64),
    origin: {
      publicBaseUrl: 'https://stage.test',
      publicBucket: 'stage',
      privateBucket: 'stage-private',
    },
  }
  const source = () => {
    const value = fixture().source,
      lesson = value.lessons[0]!
    delete value.course.metadata?.salesPageUrl
    lesson.published.blocks[0]!.content = { kind: 'pinta', initialAsset: structuredClone(model) }
    lesson.draft = { revision: 'draft', document: structuredClone(lesson.published) }
    return value
  }
  test('publicado e rascunho compartilham uma tarefa privada e preservam o modelo inteiro no destino', () => {
    const value = source(),
      tasks = courseTransferTasks(value, context)
    expect(tasks).toHaveLength(1)
    const task = tasks[0]!
    expect(CourseTransferTaskSchema.safeParse(task.input).success).toBe(true)
    expect(task.input).toMatchObject({
      kind: 'r2-copy',
      visibility: 'private',
      key: model.storageRef.slice(7),
      destinationKind: 'pinta-model',
      model,
    })
    const result = {
      kind: 'r2-copy',
      visibility: 'private',
      sourceKey: model.storageRef.slice(7),
      sourceEtag: 'source',
      bytes: model.bytes,
      destinationKey: model.storageRef.slice(7),
      destinationEtag: 'target',
      url: model.storageRef,
    }
    const work: PublicationWorkTask = { ...task, taskKey: task.id, status: 'completed', result }
    const proof = courseTransferProof(context, [work]),
      promoted = promotedCourseSource(value, proof)
    expect(proof.verifiedPintaModels).toEqual([model])
    expect(courseTransferProof(context, []).verifiedPintaModels).toBeUndefined()
    expect(() =>
      courseTransferProof(context, [{ ...work, result: { ...result, bytes: model.bytes + 1 } }]),
    ).toThrow('chave canônica')
    expect(promoted.lessons[0]?.published.blocks[0]?.content.initialAsset).toEqual(model)
    expect(promoted.lessons[0]?.draft?.document.blocks[0]?.content.initialAsset).toEqual(model)
    expect(value.lessons[0]?.published.blocks[0]?.content.initialAsset).toEqual(model)
    expect(() =>
      courseTransferProof(context, [
        {
          ...work,
          result: {
            ...result,
            destinationKey: 'admin/course-publication/other/file.gz',
            url: 'r2priv:admin/course-publication/other/file.gz',
          },
        },
      ]),
    ).toThrow('chave canônica')
  })
  test('mesmo hash com metadados divergentes ou modelo futuro é recusado antes de copiar', () => {
    const value = source(),
      draft = value.lessons[0]!.draft!
    draft.document.blocks[0]!.content.initialAsset = {
      ...model,
      root: { ...model.root, name: 'Outro nome' },
    }
    expect(() => courseTransferTasks(value, context)).toThrow('metadados conflitantes')
    draft.document.blocks[0]!.content.initialAsset = { ...model, version: 2 }
    expect(() => courseTransferTasks(value, context)).toThrow()
  })
  test('chave didática sem modelo completo e downgrade para papel genérico são recusados', () => {
    const value = source(),
      lesson = value.lessons[0]!
    lesson.published.blocks[0]!.content = {
      kind: 'image',
      url: model.storageRef,
      alt: 'Não é um modelo',
    }
    lesson.draft = null
    expect(() => courseTransferTasks(value, context)).toThrow('sem referência completa')
    expect(
      CourseTransferTaskSchema.safeParse({
        kind: 'r2-copy',
        visibility: 'private',
        key: model.storageRef.slice(7),
        destinationKind: 'file',
        sources: [model.storageRef],
      }).success,
    ).toBe(false)
  })
})
