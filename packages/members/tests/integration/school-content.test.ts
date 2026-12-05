import { describe, expect, test } from 'bun:test'
import {
  parseSchoolAttemptsResponse,
  parseSchoolContentResolution,
} from '@sistemazero/core/institutions'
import type { Logger } from '@sistemazero/core/logging'
import { SchoolContentService } from '../../src/application/school-content/school-content.service'
import {
  coursePublicationRevisionIdFor,
  sha256Hex,
  stableJson,
} from '../../src/domain/activity-attempts/attempt'
import type { ModuleWithLessons } from '../../src/domain/course/course'
import type { SchoolContentReader } from '../../src/domain/ports/school-content-reader.port'
import type {
  SchoolAttemptRow,
  SchoolLessonRow,
  SchoolLibraryActivityRow,
} from '../../src/domain/school-content/school-content'
import { buildApp } from '../helpers'

// Sistema Zero Escola, lote E4 (04/12/2026): `POST /members/internal/school-content/resolve` e
// `/attempts`, só leitura, só o consumidor `institutions`.

const TOKEN = 'internal-token-18-chars!!'
const INSTITUTIONS = {
  'content-type': 'application/json',
  'x-internal-token': TOKEN,
  'x-consumer-id': 'institutions',
}
const uuid = (n: number) =>
  `${String(n).padStart(8, '0')}-0000-4000-8000-${String(n).padStart(12, '0')}`
const CURSO = uuid(1)
const AULA_1 = uuid(2)
const AULA_2 = uuid(3)
const AULA_RASCUNHO = uuid(4)
const ATIVIDADE = uuid(5)
const ESCOLA = uuid(6)
const TAREFA = uuid(7)
const PERFIL = uuid(8)

function lesson(id: string, sortOrder: number) {
  return {
    id,
    moduleId: uuid(9),
    courseId: CURSO,
    slug: `aula-${sortOrder}`,
    title: `Aula ${sortOrder}`,
    sortOrder,
    estimatedMinutes: null,
    isPublished: true,
  }
}

const OUTLINE: ModuleWithLessons[] = [
  {
    id: uuid(9),
    courseId: CURSO,
    title: 'Unidade',
    summary: null,
    sortOrder: 0,
    lessons: [lesson(AULA_1, 0), lesson(AULA_2, 1)],
  },
]

class FakeReader implements SchoolContentReader {
  lessons = new Map<string, SchoolLessonRow>()
  activities = new Map<string, SchoolLibraryActivityRow>()
  attempts: SchoolAttemptRow[] = []
  structures = new Map<string, string>()
  asked: unknown[] = []
  /** Cada leitura das revisões das estruturas (uma por curso, nunca uma por aula). */
  structureReads: string[][] = []

  async lesson(lessonId: string) {
    return this.lessons.get(lessonId) ?? null
  }

  async structureRevisions(lessonIds: readonly string[]) {
    this.structureReads.push([...lessonIds])
    return new Map(
      lessonIds.flatMap((id) => {
        const revision = this.structures.get(id)
        return revision ? [[id, revision] as const] : []
      }),
    )
  }

  async libraryActivity(activityId: string) {
    return this.activities.get(activityId) ?? null
  }

  async assignmentAttempts(input: {
    institutionId: string
    assignmentId: string
    profileIds: readonly string[]
  }) {
    this.asked.push(input)
    return this.attempts.filter((a) => input.profileIds.includes(a.profileId))
  }
}

function setup() {
  const reader = new FakeReader()
  const journeyLesson = (id: string, extra: Partial<SchoolLessonRow> = {}): SchoolLessonRow => ({
    id,
    title: 'A nave se move',
    courseId: CURSO,
    courseTitle: 'Nave Contra Asteroides',
    courseStatus: 'published',
    courseOrigin: 'shared_journey',
    courseAudience: 'kids',
    courseLearner: 'child',
    courseModality: 'recorded',
    lessonOnAir: true,
    ...extra,
  })
  reader.lessons.set(AULA_2, journeyLesson(AULA_2))
  reader.lessons.set(AULA_RASCUNHO, journeyLesson(AULA_RASCUNHO, { lessonOnAir: false }))
  reader.lessons.set(AULA_1, journeyLesson(AULA_1, { courseOrigin: 'app_specific' }))
  reader.activities.set(ATIVIDADE, {
    activityId: ATIVIDADE,
    libraryId: uuid(10),
    librarySlug: 'biblioteca-escolar',
    libraryTitle: 'Biblioteca Escolar',
    libraryState: 'published',
    revisionId: uuid(11),
    revisionTitle: 'Grupos que multiplicam',
    revisionBlocked: false,
  })
  reader.structures.set(AULA_1, uuid(12))
  const logs: { message: string; context?: Record<string, unknown> }[] = []
  const logger: Logger = {
    debug: () => {},
    info: (message, context) => logs.push({ message, context }),
    warn: () => {},
    error: () => {},
  }
  const service = new SchoolContentService({
    reader,
    courses: { findOutline: async () => OUTLINE },
    logger,
  })
  const built = buildApp({ internalToken: TOKEN, schoolContent: service })
  return { app: built.app, reader, service, logs }
}

async function post(
  app: ReturnType<typeof setup>['app'],
  path: string,
  body: unknown,
  headers = INSTITUTIONS,
) {
  const res = await app.handle(
    new Request(`http://local/members/internal/school-content/${path}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    }),
  )
  const text = await res.text()
  return {
    status: res.status,
    cache: res.headers.get('cache-control'),
    body: text ? (JSON.parse(text) as Record<string, unknown>) : null,
  }
}

describe('o conteúdo da atividade da escola (E4)', () => {
  test('a aula da Jornada sai com a revisão publicada do curso (a régua da execução da Jornada)', async () => {
    const { app, reader } = setup()
    const res = await post(app, 'resolve', { kind: 'jornada_aula', lessonId: AULA_2 })
    expect([res.status, res.cache]).toEqual([200, 'private, no-store'])
    // Revisão: as revisões das estruturas do curso inteiro numa leitura só, nunca uma por aula.
    expect(reader.structureReads).toEqual([[AULA_1, AULA_2]])
    const content = parseSchoolContentResolution(res.body)
    const manifest = [
      { lessonId: AULA_1, structureRevision: uuid(12) },
      { lessonId: AULA_2, structureRevision: null },
    ]
    expect(content).toEqual({
      kind: 'jornada_aula',
      id: AULA_2,
      revisionId: coursePublicationRevisionIdFor(CURSO, sha256Hex(stableJson(manifest))),
      title: 'A nave se move',
      parentId: CURSO,
      parentTitle: 'Nave Contra Asteroides',
      number: 2,
      librarySlug: null,
      available: true,
    })
    // A aula em rascunho: existe, mas fora do ar e sem número.
    const rascunho = parseSchoolContentResolution(
      (await post(app, 'resolve', { kind: 'jornada_aula', lessonId: AULA_RASCUNHO })).body,
    )
    expect([rascunho?.available, rascunho?.number]).toEqual([false, null])
    // Curso específico de um app não é Jornada; a aula que não existe também é 404.
    for (const lessonId of [AULA_1, uuid(99)]) {
      const fora = await post(app, 'resolve', { kind: 'jornada_aula', lessonId })
      expect([fora.status, (fora.body?.error as { code: string }).code]).toEqual([
        404,
        'SCHOOL_CONTENT_NOT_FOUND',
      ])
    }
  })

  test('revisão: a aula da Jornada de curso sem as evidências da aula (não é Kids, das crianças, gravado) é 409', async () => {
    const { app, reader } = setup()
    const base = reader.lessons.get(AULA_2)
    if (!base) throw new Error('semente')
    for (const extra of [
      { courseAudience: 'adult' as const },
      { courseLearner: 'parents' as const },
      { courseModality: 'live' as const },
    ]) {
      reader.lessons.set(AULA_2, { ...base, ...extra })
      const recusa = await post(app, 'resolve', { kind: 'jornada_aula', lessonId: AULA_2 })
      expect([recusa.status, (recusa.body?.error as { code: string }).code]).toEqual([
        409,
        'SCHOOL_CONTENT_UNAVAILABLE',
      ])
    }
    // Recusada antes de ler o curso: nenhuma estrutura lida.
    expect(reader.structureReads).toEqual([])
  })

  test('a atividade da biblioteca sai com a revisão de agora, o slug e se está no ar', async () => {
    const { app, reader } = setup()
    const res = await post(app, 'resolve', { kind: 'biblioteca_atividade', activityId: ATIVIDADE })
    expect(parseSchoolContentResolution(res.body)).toEqual({
      kind: 'biblioteca_atividade',
      id: ATIVIDADE,
      revisionId: uuid(11),
      title: 'Grupos que multiplicam',
      parentId: uuid(10),
      parentTitle: 'Biblioteca Escolar',
      number: null,
      librarySlug: 'biblioteca-escolar',
      available: true,
    })
    const atividade = reader.activities.get(ATIVIDADE)
    if (atividade) atividade.revisionBlocked = true
    const retirada = await post(app, 'resolve', {
      kind: 'biblioteca_atividade',
      activityId: ATIVIDADE,
    })
    expect(parseSchoolContentResolution(retirada.body)?.available).toBe(false)
    const torto = await post(app, 'resolve', { kind: 'curso', id: ATIVIDADE })
    expect([torto.status, (torto.body?.error as { code: string }).code]).toEqual([
      400,
      'SCHOOL_CONTENT_INVALID',
    ])
  })

  test('as tentativas: a mais nova de cada perfil com a origem da atividade, sem perfil no log', async () => {
    const { app, reader, logs } = setup()
    reader.attempts = [
      {
        profileId: PERFIL,
        attemptId: uuid(13),
        revisionId: uuid(11),
        state: 'completed',
        completionMode: 'independent',
        startedAt: new Date('2027-03-09T13:00:00.000Z'),
        updatedAt: new Date('2027-03-09T14:00:00.000Z'),
        completedAt: new Date('2027-03-09T14:00:00.000Z'),
      },
    ]
    const res = await post(app, 'attempts', {
      institutionId: ESCOLA,
      assignmentId: TAREFA,
      profileIds: [PERFIL],
    })
    expect(res.status).toBe(200)
    expect(parseSchoolAttemptsResponse(res.body)).toEqual([
      {
        profileId: PERFIL,
        attemptId: uuid(13),
        revisionId: uuid(11),
        state: 'completed',
        completionMode: 'independent',
        startedAt: '2027-03-09T13:00:00.000Z',
        updatedAt: '2027-03-09T14:00:00.000Z',
        completedAt: '2027-03-09T14:00:00.000Z',
      },
    ])
    expect(reader.asked).toEqual([
      { institutionId: ESCOLA, assignmentId: TAREFA, profileIds: [PERFIL] },
    ])
    expect(JSON.stringify(logs)).not.toContain(PERFIL)
    // Mais de 60 perfis, repetidos ou tortos: 400.
    for (const profileIds of [
      Array.from({ length: 61 }, (_, i) => uuid(100 + i)),
      [PERFIL, PERFIL],
      ['torto'],
      [],
    ]) {
      const recusa = await post(app, 'attempts', {
        institutionId: ESCOLA,
        assignmentId: TAREFA,
        profileIds,
      })
      expect(recusa.status).toBe(400)
    }
  })

  test('só o consumidor institutions, com o token interno', async () => {
    const { app } = setup()
    const corpo = { kind: 'jornada_aula', lessonId: AULA_2 }
    expect(
      (await post(app, 'resolve', corpo, { ...INSTITUTIONS, 'x-consumer-id': 'funnel' })).status,
    ).toBe(403)
    expect(
      (
        await post(app, 'resolve', corpo, {
          ...INSTITUTIONS,
          'x-internal-token': 'errado-errado-errado',
        })
      ).status,
    ).toBe(401)
    // Sem o serviço montado, 424 com as mesmas guardas.
    const semServico = buildApp({ internalToken: TOKEN })
    const res = await semServico.app.handle(
      new Request('http://local/members/internal/school-content/resolve', {
        method: 'POST',
        headers: INSTITUTIONS,
        body: JSON.stringify(corpo),
      }),
    )
    expect(res.status).toBe(424)
  })
})
