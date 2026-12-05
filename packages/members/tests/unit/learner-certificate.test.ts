import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { LearnerCertificateService } from '../../src/application/learning/learner-certificate.service'
import type { LearningCourseRequest } from '../../src/application/learning/learning-course-authorization'
import { LearningOwnIdentityService } from '../../src/application/learning/learning-own-identity.service'
import type { LessonWithContent } from '../../src/domain/course/course'
import { CertificateRevokedError } from '../../src/domain/course/course.errors'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import type { LearningCertificate } from '../../src/domain/ports/learning-certificate-repository.port'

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
      parent: {
        read: async () => {
          throw new Error('Fonte parental não esperada.')
        },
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
