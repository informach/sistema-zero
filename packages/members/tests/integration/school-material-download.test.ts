import { describe, expect, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { defaultLessonSection } from '@sistemazero/core/learning'
import { CheckAccessService } from '../../src/application/access/check-access.service'
import { LearnerContentDownloadService } from '../../src/application/learning/learner-content-download.service'
import { LearningCourseAuthorization } from '../../src/application/learning/learning-course-authorization'
import { EntitlementReadModel } from '../../src/domain/entitlement/entitlement-read-model'
import type { LearningSectionFacts } from '../../src/domain/ports/learning-section-facts-reader.port'
import { InMemoryCourseRepository } from '../fakes/in-memory'
import { buildApp, seedSampleCourse } from '../helpers'

// Revisão da A4 (Sistema Zero Escola): o registro do download do bloco de material
// (`/members/internal/material-downloads`) é S2S (HMAC do member-shell) e não tem os cabeçalhos da
// sessão. Sem a sessão, a trilha da formação (destino `escola`) recusava o registro e o
// member-shell cancelava o arquivo; o curso canônico da Jornada no Família também (limite da J7).
// O BFF leva a sessão que ele verificou (o app e os vínculos do token); o Members a usa na mesma
// régua de acesso dos outros caminhos do curso. A rota, o ator, a autorização do curso, o
// `CheckAccessService` e o serviço do download são os de verdade; a licença, a sessão no Auth e os
// fatos da parte são dublês declarados.

const now = new Date('2026-06-02T12:00:00.000Z')
const token = 'school-material-download-token'
const ESCOLA = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const staffLink = { i: ESCOLA, k: 'escola', r: 'professor' }

type Distribution =
  | { origin: 'app_specific'; destination: 'escola'; audience: 'adult' }
  | { origin: 'shared_journey'; destination: null; audience: 'kids' }

function fixture(distribution: Distribution, licensed = true) {
  const courses = new InMemoryCourseRepository()
  const seeded = seedSampleCourse(courses, 'trilha-do-mediador', 'published', distribution.audience)
  const course = courses.courses.find((item) => item.id === seeded.courseId)
  if (!course) throw new Error('Curso do teste ausente.')
  Object.assign(course, { origin: distribution.origin, destination: distribution.destination })
  const lessonId = seeded.lessonIds[0] as string
  const blockId = randomUUID()
  const itemId = randomUUID()
  const attachmentId = randomUUID()
  const revision = 'c'.repeat(32)
  courses.blocks = courses.blocks.filter((block) => block.lessonId !== lessonId)
  courses.blocks.push({
    id: blockId,
    lessonId,
    kind: 'materials',
    sortOrder: 0,
    contentRevision: revision,
    content: { kind: 'materials', items: [{ id: itemId, kind: 'file', attachmentId }] },
  })
  courses.attachments.push({
    id: attachmentId,
    lessonId,
    label: 'Roteiro',
    url: 'r2priv:roteiro.pdf',
    fileType: 'application/pdf',
    sizeBytes: 100,
    zappyStudentNotebook: false,
    sortOrder: 9,
  })
  const section = defaultLessonSection(randomUUID(), 'Material', [blockId])
  section.completion = {
    version: 1,
    blockIds: [blockId],
    materialItems: [{ blockId, itemIds: [itemId] }],
  }
  const facts: LearningSectionFacts = {
    structure: { revision: randomUUID(), legacyLayout: false, sections: [section] },
    lessonCompleted: false,
    records: [],
    learning: { sectionId: null, blocks: [] },
    quizzes: new Map(),
    submissions: new Map(),
    certificateIssued: false,
    drafts: new Map(),
    freeOrder: false,
    lessonState: { completedAt: null, positionSeconds: null },
    publication: {
      courseId: course.id,
      modality: 'recorded',
      structureRevision: null,
      blocks: [{ id: blockId, revision, kind: 'materials', sortOrder: 0 }],
    },
  }
  const clock = () => now
  const licenses: string[][] = []
  const writes: string[] = []
  const unused = new Proxy(
    {},
    {
      get: () => () => {
        throw new Error('Dependência fora deste caminho.')
      },
    },
  )
  const access = new CheckAccessService(
    courses,
    {
      resolveCourseAccess: async () => ({ status: 'inactive', reason: 'not-owned' }),
      listActiveByUser: async (userId: string) => [EntitlementReadModel.staff(userId, now)],
    } as never,
    unused as never,
    clock,
    unused as never,
    { courseState: async () => ({ locks: new Map(), courseContexts: new Map() }) } as never,
    { adultCopiesOf: async () => [], adultJourneyConverted: async () => true },
    {
      staffJourneyLicensed: async (user: string, ids: readonly string[]) => {
        licenses.push([user, ...ids])
        return licensed
      },
    },
  )
  const regular = {
    read: async (request: { actor: { userId: string; sessionId: string } }) => ({
      state: 'resolved' as const,
      request: { purpose: 'own_regular_session' as const, actor: request.actor },
      accountId: request.actor.userId,
      role: 'customer' as const,
      userVersion: 1,
      checkedAt: now.toISOString(),
      validUntil: new Date(now.getTime() + 2000).toISOString(),
    }),
  }
  const authorization = new LearningCourseAuthorization({
    courses,
    legacy: access,
    recorded: unused as never,
    decisions: unused as never,
    rights: unused as never,
    journey: unused as never,
    live: unused as never,
    preview: unused as never,
    regular: regular as never,
    parent: unused as never,
    clock,
  })
  const downloads = new LearnerContentDownloadService({
    authorization,
    courses,
    clock,
    progress: {
      read: async () => ({
        course,
        modules: [],
        completedLessonIds: [],
        totalLessons: 0,
        completedLessons: 0,
        lastCompletedAt: null,
        lastAccess: null,
      }),
    } as never,
    sections: { assertBlock: async () => ({ facts, sectionProgress: undefined }) } as never,
    activities: {
      download: async (_context: unknown, input: { itemId: string }) => {
        writes.push(input.itemId)
        return { blockId, answers: { downloadedMaterialItemIds: [input.itemId] } }
      },
    } as never,
  })
  const { app } = buildApp({ now, internalToken: token, courseDownloads: downloads })
  const teacherId = randomUUID()
  const sessionId = randomUUID()
  const jwtExpiresAt = new Date(now.getTime() + 3_600_000).toISOString()
  const record = (session?: unknown) =>
    app.handle(
      new Request('http://localhost/members/internal/material-downloads', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-internal-token': token,
          'x-consumer-id': 'member-shell',
        },
        body: JSON.stringify({
          actor: {
            kind: 'adult_account',
            accountId: teacherId,
            sessionId,
            sessionExpiresAt: jwtExpiresAt,
          },
          requesterAccountId: teacherId,
          readReceipt: {
            authority: {
              actor: { userId: teacherId, sessionId },
              subject: { kind: 'adult_account', accountId: teacherId },
              sessionKind: 'regular',
              jwtExpiresAt,
            },
            checkedAt: now.toISOString(),
            validUntil: new Date(now.getTime() + 1500).toISOString(),
          },
          courseSlug: course.slug,
          lessonId,
          attachmentId,
          blockId,
          itemId,
          expectedRevision: revision,
          expectedStorageRefHash: createHash('sha256').update('r2priv:roteiro.pdf').digest('hex'),
          ...(session === undefined ? {} : { session }),
        }),
      }),
    )
  return { record, licenses, writes, teacherId, itemId }
}

const escola = { origin: 'app_specific', destination: 'escola', audience: 'adult' } as const

describe('o registro do download de material leva a sessão verificada pelo BFF (revisão da A4)', () => {
  test('no Escola, com o vínculo de equipe e a licença: grava o download da trilha', async () => {
    const f = fixture(escola)
    const response = await f.record({ app: 'escola', institutions: [staffLink] })
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ required: true })
    expect(f.writes).toEqual([f.itemId])
    expect(f.licenses).toEqual([[f.teacherId, ESCOLA]])
  })

  test('sem o vínculo de equipe, no Família, sem a licença ou sem a sessão: recusa sem gravar', async () => {
    for (const [session, licensed] of [
      [{ app: 'escola', institutions: [] }, true],
      [{ app: 'escola', institutions: [{ ...staffLink, r: 'aluno', g: 'ef5' }] }, true],
      [{ app: 'familia', institutions: [staffLink] }, true],
      [{ app: 'escola', institutions: [staffLink] }, false],
      [undefined, true],
    ] as const) {
      const f = fixture(escola, licensed)
      const response = await f.record(session)
      expect({ session, status: response.status }).toEqual({ session, status: 403 })
      expect(f.writes).toEqual([])
    }
  })

  test('o app da sessão precisa casar com o ator: a conta adulta não vem do Kids', async () => {
    const f = fixture(escola)
    expect((await f.record({ app: 'kids', institutions: [staffLink] })).status).toBe(403)
    expect(f.licenses).toEqual([])
    expect(f.writes).toEqual([])
  })

  test('sessão fora do formato é recusada na borda', async () => {
    const f = fixture(escola)
    expect((await f.record({ app: 'outro', institutions: [] })).status).toBe(400)
    expect(f.writes).toEqual([])
  })

  test('o curso canônico da Jornada no Família fecha pelo download (limite da J7)', async () => {
    const f = fixture({ origin: 'shared_journey', destination: null, audience: 'kids' })
    const response = await f.record({ app: 'familia', institutions: [] })
    expect(response.status).toBe(200)
    expect(f.writes).toEqual([f.itemId])
    // Sem a sessão, a régua antiga (o público do curso) recusa o adulto no curso Kids.
    const old = fixture({ origin: 'shared_journey', destination: null, audience: 'kids' })
    expect((await old.record()).status).toBe(403)
    expect(old.writes).toEqual([])
  })
})
