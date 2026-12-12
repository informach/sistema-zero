import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { currentLearningStorageContext } from '@sistemazero/core/learning-identity/current-actor'
import { LearnerCertificateService } from '../../src/application/learning/learner-certificate.service'
import { LearnerCertificateNameService } from '../../src/application/learning/learner-certificate-name.service'
import type { LearningCourseRequest } from '../../src/application/learning/learning-course-authorization'
import { LearningOwnIdentityService } from '../../src/application/learning/learning-own-identity.service'
import type { Course, LessonWithContent } from '../../src/domain/course/course'
import { CertificateRevokedError } from '../../src/domain/course/course.errors'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import type { LearningCertificate } from '../../src/domain/ports/learning-certificate-repository.port'
import { freeToolActorFixture } from '../fakes/free-tool-actor-fixture'

function fixture() {
  const base = Date.parse('2027-01-10T15:00:00Z'),
    accountId = randomUUID(),
    sessionId = randomUUID(),
    courseId = randomUUID(),
    lessonId = randomUUID(),
    blockId = randomUUID()
  let now = base,
    financialCalls = 0,
    effectCalls = 0,
    nameCalls = 0
  const clock = () => new Date(now),
    context: LearningStorageContext = { kind: 'adult_account', accountId },
    request: LearningCourseRequest = {
      actor: {
        userId: accountId,
        accountId,
        regularSessionId: sessionId,
        privileged: false,
        sessionExpiresAt: new Date(base + 3600000).toISOString(),
      },
      storage: { resolve: async () => context },
    },
    certificate: LearningCertificate = {
      id: randomUUID(),
      courseId,
      courseRef: 'curso-antigo',
      courseTitle: 'Título congelado',
      studentName: 'Nome congelado',
      serial: 'SERIAL',
      workloadHours: 10,
      completedAt: new Date(base - 90 * 86400000),
      issuedAt: new Date(base - 90 * 86400000),
      revokedAt: null,
    },
    lesson: LessonWithContent = {
      id: lessonId,
      courseId,
      moduleId: randomUUID(),
      slug: 'certificado',
      title: 'Certificado',
      sortOrder: 1,
      estimatedMinutes: null,
      isPublished: true,
      blocks: [
        {
          id: blockId,
          lessonId,
          kind: 'certificate',
          sortOrder: 0,
          content: { kind: 'certificate' },
        },
      ],
      attachments: [],
    },
    own = new LearningOwnIdentityService({
      clock,
      regular: {
        read: async (input) => ({
          state: 'resolved',
          request: input,
          accountId,
          role: 'customer',
          userVersion: 1,
          checkedAt: new Date(base).toISOString(),
          validUntil: new Date(base + 1500).toISOString(),
        }),
      },
    }),
    deps: ConstructorParameters<typeof LearnerCertificateService>[0] = {
      own,
      clock,
      courses: {
        findLessonWithContent: async () => lesson,
        findPublishedCertificateBlock: async () => null,
      },
      certificates: {
        find: async () => certificate,
        byId: async (_context, id) => (id === certificate.id ? certificate : null),
        list: async () => ({ certificates: [certificate], nextCursor: null, legacyState: 'known' }),
        issue: async () => {
          throw new Error('Persistência não qualificada proibida.')
        },
      },
      authorization: {
        course: async () => {
          financialCalls++
          throw new Error('Plano expirado: nova emissão não autorizada.')
        },
      },
      issuance: {
        inspect: async () => {
          effectCalls++
          throw new Error('Inspeção nova não esperada.')
        },
        issue: async () => {
          effectCalls++
          throw new Error('Emissão não esperada.')
        },
      },
      names: {
        resolve: async () => {
          nameCalls++
          throw new Error('Nome atual não substitui snapshot.')
        },
      },
    }
  return {
    request,
    lessonId,
    blockId,
    certificate,
    deps,
    service: () => new LearnerCertificateService(deps),
    counts: () => ({ financialCalls, effectCalls, nameCalls }),
    advance: (ms: number) => {
      now = base + ms
    },
  }
}

function ownedRequest(f: ReturnType<typeof fixture>) {
  const sessionId = f.request.actor.regularSessionId
  if (!sessionId) throw Error('SID regular de teste ausente.')
  const current = freeToolActorFixture({
      clock: f.deps.clock,
      kind: 'owned_learner_profile',
      authorizer: f.request.actor.accountId,
      sessionId,
    }),
    context = currentLearningStorageContext(current)
  if (context.kind !== 'owned_learner_profile') throw Error('Perfil próprio de teste ausente.')
  const request: LearningCourseRequest = {
    ...f.request,
    actor: { ...f.request.actor, userId: context.scope.identity.profileId },
    storage: { resolve: async () => context },
  }
  return { current, context, request }
}

test('nova emissão própria entrega o nome confirmado de P à persistência, preservando A/D e a janela', async () => {
  const f = fixture(),
    owned = ownedRequest(f),
    clock = f.deps.clock,
    at = clock().getTime(),
    scopeWindow = owned.context.executionWindow
  if (!scopeWindow) throw Error('Janela própria ausente.')
  const course: Course = {
    id: f.certificate.courseId,
    version: 1,
    slug: 'curso',
    title: 'Curso',
    subtitle: null,
    description: null,
    coverImageUrl: null,
    status: 'published',
    audience: 'adult',
    level: 'iniciante',
    track: '2d',
    sequentialLock: true,
    videoBeforeActivity: false,
    workloadHours: 1,
    modality: 'recorded',
    learner: 'child',
    origin: 'app_specific',
    destination: 'familia',
    metadata: null,
    createdAt: clock(),
    updatedAt: clock(),
  }
  let namesRead = 0,
    issued = 0
  f.deps.certificates.find = async () => null
  f.deps.authorization.course = async () => ({
    mode: 'study',
    context: owned.context,
    commerceAccessSource: null,
    liveLessonIds: null,
    course,
    access: { accessType: 'family-license', expiresAt: null },
    period: null,
    window: scopeWindow,
    readReceipt: null,
    assertCurrent: owned.current.assertCurrent,
  })
  f.deps.names = new LearnerCertificateNameService(
    {
      read: async () => {
        throw Error('Não usar Study para o titular regular.')
      },
      readOwned: async (request) => {
        namesRead++
        return {
          ...owned.context.scope,
          request,
          session: {
            ...owned.context.scope.session,
            validUntil: new Date(at + 1000).toISOString(),
          },
          validUntil: new Date(at + 1000).toISOString(),
          certificateIdentity: { fullName: 'Nome confirmado de P', confirmed: true },
        }
      },
    },
    clock,
  )
  f.deps.issuance.issue = async (context, command) => {
    issued++
    expect(context.kind === 'owned_learner_profile' && context.scope.identity).toEqual(
      owned.context.scope.identity,
    )
    expect(context.executionWindow?.validUntil).toBe(new Date(at + 1000).toISOString())
    expect(command.studentName).toBe('Nome confirmado de P')
    return {
      certificate: { ...f.certificate, studentName: command.studentName },
      config: { kind: 'certificate' },
    }
  }
  const result = await f.service().issue(owned.request, f.lessonId, f.blockId, 'Nome da conta D')
  expect(result.certificate.studentName).toBe('Nome confirmado de P')
  expect(result.readReceipt.authority).toMatchObject({
    subject: { kind: 'learner_profile', profileId: owned.context.scope.identity.profileId },
    actor: { userId: f.request.actor.accountId },
    sessionKind: 'regular_profile',
  })
  expect(namesRead).toBe(1)
  expect(issued).toBe(1)
})

test('o titular lê e repete o certificado histórico de P sem substituir nome ou exigir compra atual', async () => {
  const f = fixture(),
    owned = ownedRequest(f)
  expect((await f.service().list(owned.request)).certificates[0]?.studentName).toBe(
    'Nome congelado',
  )
  expect(
    (await f.service().exported(owned.request, f.certificate.id)).certificate.studentName,
  ).toBe('Nome congelado')
  expect(
    (await f.service().issue(owned.request, f.lessonId, f.blockId, 'Nome da conta D')).certificate
      .studentName,
  ).toBe('Nome congelado')
  expect(f.counts()).toEqual({ financialCalls: 0, effectCalls: 0, nameCalls: 0 })
})
test('certificado emitido conserva leitura, export e replay após fim do plano sem reabrir licença, nome, conclusão ou prêmio', async () => {
  const f = fixture(),
    service = f.service()
  expect((await service.exported(f.request, f.certificate.id)).certificate.studentName).toBe(
    'Nome congelado',
  )
  expect((await service.list(f.request)).certificates[0]?.id).toBe(f.certificate.id)
  expect(await service.state(f.request, f.lessonId, f.blockId)).toMatchObject({
    issued: true,
    certificateId: f.certificate.id,
  })
  expect(
    (await service.issue(f.request, f.lessonId, f.blockId, 'Nome novo')).certificate.studentName,
  ).toBe('Nome congelado')
  expect(f.counts()).toEqual({ financialCalls: 0, effectCalls: 0, nameCalls: 0 })
})
test('revisão da A3 do Escola: a lista diz o curso do certificado, além do slug da emissão', async () => {
  const f = fixture()
  const [listed] = (await f.service().list(f.request)).certificates
  expect([listed?.courseId, listed?.courseRef]).toEqual([f.certificate.courseId, 'curso-antigo'])
  expect((await f.service().exported(f.request, f.certificate.id)).certificate.courseId).toBe(
    f.certificate.courseId,
  )
})
test('revogação fica visível na lista e bloqueia novo download/replay, sem reemitir', async () => {
  const f = fixture()
  f.certificate.revokedAt = new Date('2027-01-09T12:00:00Z')
  expect((await f.service().list(f.request)).certificates[0]?.revokedAt).toBe(
    f.certificate.revokedAt.toISOString(),
  )
  await expect(f.service().exported(f.request, f.certificate.id)).rejects.toBeInstanceOf(
    CertificateRevokedError,
  )
  await expect(
    f.service().issue(f.request, f.lessonId, f.blockId, 'Outro nome'),
  ).rejects.toBeInstanceOf(CertificateRevokedError)
  expect(f.counts()).toEqual({ financialCalls: 0, effectCalls: 0, nameCalls: 0 })
})
test('resposta do leitor fora da janela original não devolve diploma privado tardio', async () => {
  const f = fixture(),
    byId = f.deps.certificates.byId
  f.deps.certificates.byId = async (context, id) => {
    const result = await byId(context, id)
    f.advance(1500)
    return result
  }
  await expect(f.service().exported(f.request, f.certificate.id)).rejects.toBeInstanceOf(
    LearningIdentityUnavailableError,
  )
})
test('ausência de registro emitido exige novamente a licença atual, sem converter replay em emissão gratuita', async () => {
  const f = fixture()
  f.deps.certificates.find = async () => null
  await expect(f.service().issue(f.request, f.lessonId, f.blockId, 'Nome')).rejects.toThrow(
    'Plano expirado',
  )
  expect(f.counts()).toEqual({ financialCalls: 1, effectCalls: 0, nameCalls: 0 })
})
