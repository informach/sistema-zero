import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { defaultLessonSection, lessonCompletionRequirements } from '@sistemazero/core/learning'
import { caminhoAula } from '../../../../docs/aulas-interativas-tecnico/qa/caminhos'
import { SERIAL_RE } from '../../src/domain/certificate/certificate'
import type { CertificateBlock } from '../../src/domain/course/lesson-block'
import { publishBlock } from '../draft-authoring-helpers'
import type { InMemoryCourseRepository } from '../fakes/in-memory'
import { buildApp, grantLifetime, quizRevisionForTest, seedSampleCourse } from '../helpers'

const USER = '33333333-3333-3333-3333-333333333333'
const authHeaders = {
  'x-auth-user-id': USER,
  'x-auth-user-name': 'Maria Silva',
  'content-type': 'application/json',
}

type App = ReturnType<typeof buildApp>['app']
const readJson = (res: Response): Promise<any> => res.json()

/** Anexa uma aula FINAL publicada com um bloco de certificado ao curso já semeado. */
function seedCertificateLesson(
  courses: InMemoryCourseRepository,
  courseId: string,
  moduleId: string,
  config: Partial<CertificateBlock> = {},
  sortOrder = 9,
): { lessonId: string; blockId: string } {
  const lessonId = randomUUID()
  const blockId = randomUUID()
  courses.lessons.push({
    id: lessonId,
    moduleId,
    courseId,
    slug: 'certificado',
    title: 'Seu certificado',
    sortOrder,
    estimatedMinutes: null,
    isPublished: true,
  })
  courses.blocks.push({
    id: blockId,
    lessonId,
    kind: 'certificate',
    sortOrder: 0,
    content: { kind: 'certificate', issuerName: 'Equipe Sistema Zero', ...config },
  })
  return { lessonId, blockId }
}

const getState = (
  app: App,
  lessonId: string,
  blockId: string,
  headers: Record<string, string> = authHeaders,
) =>
  app.handle(
    new Request(`http://localhost/members/lessons/${lessonId}/blocks/${blockId}/certificate`, {
      headers,
    }),
  )

const issue = (
  app: App,
  lessonId: string,
  blockId: string,
  headers: Record<string, string> = authHeaders,
) =>
  app.handle(
    new Request(`http://localhost/members/lessons/${lessonId}/blocks/${blockId}/certificate`, {
      method: 'POST',
      headers,
    }),
  )

const complete = (app: App, lessonId: string) =>
  app.handle(
    new Request(`http://localhost/members/lessons/${lessonId}/complete`, {
      method: 'POST',
      headers: authHeaders,
    }),
  )

const validate = (app: App, id: string) =>
  app.handle(new Request(`http://localhost/members/internal/certificates/${id}/validate`))

const revoke = (app: App, id: string) =>
  app.handle(
    new Request(`http://localhost/members/admin/certificates/${id}/revoke`, {
      method: 'POST',
      headers: authHeaders,
    }),
  )

const createBlock = (app: App, lessonId: string, content: { kind: string }) =>
  publishBlock(app, lessonId, { content: { ...content } })
const updateBlock = (app: App, lessonId: string, blockId: string, content: { kind: string }) =>
  publishBlock(app, lessonId, { content: { ...content } }, {}, blockId)

describe('Certificado — elegibilidade, emissão idempotente e validação', () => {
  test.each([
    false,
    true,
  ])('legacy same-ID child requires confirmed identity (%s) and keeps certificate immutable', async (confirmed) => {
    let offline = false
    const ctx = buildApp({
      authGateway: {
        getAccountIdentities: async () => [],
        getProfileNames: async () => new Map(),
        getProfileIdentities: async () => new Map(),
        getCertificateIdentity: async (accountId, profileId) => {
          expect(accountId).toBe(USER)
          expect(profileId).toBe(USER)
          if (offline) throw new Error('offline')
          return { fullName: 'Maria Silva Santos', confirmed }
        },
      },
    })
    const { courseId, moduleId, lessonIds, slug } = seedSampleCourse(
      ctx.courses,
      'legacy-child',
      'published',
      'kids',
    )
    grantLifetime(ctx.entitlements, { userId: USER, courseRef: slug })
    for (const id of lessonIds)
      await ctx.progress.markComplete(USER, id, courseId, new Date(), 'adult_account')
    const { lessonId, blockId } = seedCertificateLesson(ctx.courses, courseId, moduleId)
    const headers = {
      ...authHeaders,
      'x-auth-account-id': USER,
      'x-auth-kids-context': 'student',
      'x-auth-profile-name': 'Fada Azul',
    }
    const response = await issue(ctx.app, lessonId, blockId, headers)
    expect(response.status).toBe(confirmed ? 200 : 409)
    if (!confirmed) {
      expect(await response.json()).toMatchObject({ error: { code: 'PROFILE_IDENTITY_REQUIRED' } })
      expect(await ctx.certificates.findByUserAndCourse(USER, courseId)).toBeNull()
      return
    }
    const body = await response.json()
    expect(body.certificate.studentName).toBe('Maria Silva Santos')
    offline = true
    const replay = await issue(ctx.app, lessonId, blockId, {
      ...headers,
      'x-auth-profile-name': 'Novo Apelido',
    })
    expect(replay.status).toBe(200)
    expect(await replay.json()).toMatchObject({ certificate: body.certificate })
  })
  test('criança usa nome completo confirmado, ignora apelido da sessão e preserva replay sem Auth', async () => {
    let unavailable = false
    const parent = randomUUID()
    const ctx = buildApp({
      authGateway: {
        getAccountIdentities: async () => [],
        getProfileNames: async () => new Map(),
        getProfileIdentities: async () => new Map(),
        getCertificateIdentity: async (accountId, profileId) => {
          expect(accountId).toBe(parent)
          expect(profileId).toBe(USER)
          if (unavailable) throw new Error('offline')
          return { fullName: 'Maria Silva Santos', confirmed: true }
        },
      },
    })
    const { courseId, moduleId, lessonIds, slug } = seedSampleCourse(
      ctx.courses,
      'curso-crianca',
      'published',
      'kids',
    )
    grantLifetime(ctx.entitlements, { userId: parent, courseRef: slug })
    const { lessonId, blockId } = seedCertificateLesson(ctx.courses, courseId, moduleId)
    for (const id of lessonIds)
      await ctx.progress.markComplete(USER, id, courseId, new Date(), 'adult_account')
    const headers = {
      ...authHeaders,
      'x-auth-account-id': parent,
      'x-auth-profile-name': 'Fada Azul',
      'x-auth-user-name': 'Nome forjado',
    }
    const issued = await issue(ctx.app, lessonId, blockId, headers)
    expect({ status: issued.status, body: await issued.clone().json() }).toMatchObject({
      status: 200,
    })
    const result = (await issued.json()) as { certificate: { studentName: string; id: string } }
    expect(result.certificate.studentName).toBe('Maria Silva Santos')
    unavailable = true
    const replay = await issue(ctx.app, lessonId, blockId, headers)
    expect(replay.status).toBe(200)
    expect(((await replay.json()) as typeof result).certificate).toEqual(result.certificate)
  })
  test.each([
    false,
    true,
  ])('criança sem identidade confirmada ou Auth disponível não recebe certificado com apelido (%s)', async (offline) => {
    const parent = randomUUID()
    const ctx = buildApp({
      authGateway: {
        getAccountIdentities: async () => [],
        getProfileNames: async () => new Map(),
        getProfileIdentities: async () => new Map(),
        getCertificateIdentity: async () => {
          if (offline) throw new Error('offline')
          return { fullName: 'Apelido antigo', confirmed: false }
        },
      },
    })
    const { courseId, moduleId, slug } = seedSampleCourse(
      ctx.courses,
      'curso-crianca',
      'published',
      'kids',
    )
    grantLifetime(ctx.entitlements, { userId: parent, courseRef: slug })
    const { lessonId, blockId } = seedCertificateLesson(ctx.courses, courseId, moduleId)
    const response = await issue(ctx.app, lessonId, blockId, {
      ...authHeaders,
      'x-auth-account-id': parent,
      'x-auth-profile-name': 'Fada Azul',
    })
    expect({ status: response.status, body: await response.clone().json() }).toMatchObject({
      status: offline ? 503 : 409,
    })
    expect(((await response.json()) as { error: { code: string } }).error.code).toBe(
      offline ? 'PROFILE_IDENTITY_UNAVAILABLE' : 'PROFILE_IDENTITY_REQUIRED',
    )
    expect(await ctx.certificates.findByUserAndCourse(USER, courseId)).toBeNull()
  })
  test.each([
    false,
    true,
  ])('em breve impede a primeira emissão, inclusive pela equipe (%s)', async (staff) => {
    const { app, courses, entitlements } = buildApp()
    const { slug, courseId, moduleId, lessonIds } = seedSampleCourse(courses)
    grantLifetime(entitlements, { userId: USER, courseRef: slug })
    const { lessonId, blockId } = seedCertificateLesson(courses, courseId, moduleId)
    for (const id of lessonIds) expect((await complete(app, id)).status).toBe(200)
    const soonId = randomUUID()
    courses.blocks.push({
      id: soonId,
      lessonId,
      kind: 'coming_soon',
      sortOrder: 1,
      content: { kind: 'coming_soon' },
    })
    const headers = staff
      ? {
          ...authHeaders,
          'x-auth-user-role': 'staff',
          'x-auth-user-status': 'active',
          'x-consumer-id': 'admin-bff',
        }
      : authHeaders
    if (staff) {
      const preview = await getState(app, lessonId, blockId, headers).then(readJson)
      expect(preview).toMatchObject({
        viewMode: 'content_preview',
        config: { kind: 'certificate' },
      })
      expect(preview.eligible).toBeUndefined()
      expect((await issue(app, lessonId, blockId, headers)).status).toBe(403)
      return
    }
    expect(await getState(app, lessonId, blockId, headers).then(readJson)).toMatchObject({
      eligible: false,
      issued: false,
    })
    const denied = await issue(app, lessonId, blockId, headers)
    expect(denied.status).toBe(409)
    expect((await readJson(denied)).error.code).toBe('LESSON_COMING_SOON')
    expect((await complete(app, lessonId)).status).toBe(409)
    courses.blocks = courses.blocks.filter((b) => b.id !== soonId)
    expect((await issue(app, lessonId, blockId, headers)).status).toBe(200)
    courses.blocks.push({
      id: soonId,
      lessonId,
      kind: 'coming_soon',
      sortOrder: 1,
      content: { kind: 'coming_soon' },
    })
    expect(await getState(app, lessonId, blockId, headers).then(readJson)).toMatchObject({
      eligible: true,
      issued: true,
    })
    expect((await issue(app, lessonId, blockId, headers)).status).toBe(200)
  })

  test.each([
    'cade-todo-mundo',
    'desafio',
  ])('%s: quiz final impede emissão antecipada, permite corrigir e preserva certificado emitido', async (prefix) => {
    const { app, courses, entitlements, learningRepository } = buildApp()
    const { slug, courseId, moduleId, lessonIds } = seedSampleCourse(courses)
    grantLifetime(entitlements, { userId: USER, courseRef: slug })
    const { lessonId, blockId } = seedCertificateLesson(courses, courseId, moduleId)
    const manifest = await Bun.file(caminhoAula(`${prefix}-certificado.manifesto.json`)).json()
    const content = manifest.blocks.find(
      (b: { content?: { kind: string } }) => b.content?.kind === 'quiz',
    ).content
    const quizId = randomUUID(),
      dialogueId = randomUUID(),
      revision = 'a'.repeat(32)
    courses.blocks.find((b) => b.id === blockId)!.contentRevision = revision
    courses.blocks.push(
      {
        id: dialogueId,
        lessonId,
        kind: 'dialogue',
        sortOrder: 0,
        contentRevision: revision,
        content: { kind: 'dialogue', text: 'Confira as regras do seu jogo.' },
      },
      { id: quizId, lessonId, kind: 'quiz', sortOrder: 1, contentRevision: revision, content },
    )
    learningRepository.structures.set(lessonId, {
      revision: randomUUID(),
      sections: [
        {
          ...defaultLessonSection(randomUUID(), 'Revisão', [dialogueId, quizId]),
          completion: { version: 1, blockIds: [quizId] },
        },
        {
          ...defaultLessonSection(randomUUID(), 'Certificado', [blockId]),
          completion: { version: 1, blockIds: [blockId] },
        },
      ],
    })
    for (const id of lessonIds) expect((await complete(app, id)).status).toBe(200)
    expect(await getState(app, lessonId, blockId).then(readJson)).toMatchObject({
      eligible: false,
      issued: false,
    })
    const blocked = await issue(app, lessonId, blockId)
    expect(blocked.status).toBe(423)
    expect((await readJson(blocked)).error.code).toBe('SECTION_LOCKED')
    const answers = Object.fromEntries(
      content.questions.map((q: { id: string; correctChoiceIds: string[] }) => [
        q.id,
        q.correctChoiceIds,
      ]),
    )
    const attempt = async (value: typeof answers) =>
      app.handle(
        new Request(`http://localhost/members/lessons/${lessonId}/blocks/${quizId}/quiz-attempts`, {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify({
            operationId: randomUUID(),
            revision: await quizRevisionForTest(app, quizId),
            answers: value,
          }),
        }),
      )
    const first = content.questions[0]
    const wrong = first.choices.find((c: { id: string }) => !first.correctChoiceIds.includes(c.id))
    const failed = await attempt({ ...answers, [first.id]: [wrong.id] })
    expect(failed.status).toBe(200)
    expect(await readJson(failed)).toMatchObject({ passed: false, retryAvailableAt: null })
    expect((await issue(app, lessonId, blockId)).status).toBe(423)
    const corrected = await attempt(answers)
    expect(corrected.status).toBe(200)
    expect(await readJson(corrected)).toMatchObject({ passed: true, retryAvailableAt: null })
    expect(await getState(app, lessonId, blockId).then(readJson)).toMatchObject({
      eligible: true,
      issued: false,
    })
    const issued = await issue(app, lessonId, blockId)
    expect(issued.status).toBe(200)
    const saved = await readJson(issued)
    // Conteúdo revisto não revoga conquista: não há novas respostas à revisão nova.
    courses.blocks.find((b) => b.id === quizId)!.contentRevision = 'b'.repeat(32)
    const newQuizId = randomUUID()
    courses.blocks.push({
      id: newQuizId,
      lessonId,
      kind: 'quiz',
      sortOrder: 3,
      contentRevision: revision,
      content,
    })
    const structure = learningRepository.structures.get(lessonId)!
    structure.revision = randomUUID()
    structure.sections.unshift({
      ...defaultLessonSection(randomUUID(), 'Nova revisão', [newQuizId]),
      completion: { version: 1, blockIds: [newQuizId] },
    })
    expect(await getState(app, lessonId, blockId).then(readJson)).toMatchObject({ issued: true })
    const replay = await issue(app, lessonId, blockId)
    expect(replay.status).toBe(200)
    expect((await readJson(replay)).certificate.id).toBe(saved.certificate.id)
  })
  test('aula com certificado e vídeo só conclui após emissão, 90% do vídeo e botão final', async () => {
    const { app, courses, entitlements, progress, learningRepository } = buildApp()
    const { slug, courseId, moduleId, lessonIds } = seedSampleCourse(courses)
    grantLifetime(entitlements, { userId: USER, courseRef: slug })
    const { lessonId, blockId } = seedCertificateLesson(courses, courseId, moduleId)
    const videoId = randomUUID()
    const revision = 'a'.repeat(32)
    const certificateBlock = courses.blocks.find((block) => block.id === blockId)!
    certificateBlock.contentRevision = revision
    courses.blocks.push({
      id: videoId,
      lessonId,
      kind: 'video',
      sortOrder: 1,
      contentRevision: revision,
      content: { kind: 'video', provider: 'vimeo', src: 'https://vimeo.com/123456789' },
    })
    learningRepository.structures.set(lessonId, {
      revision: randomUUID(),
      sections: [
        {
          ...defaultLessonSection(randomUUID(), 'Seu certificado', [blockId]),
          completion: { version: 1, blockIds: [blockId] },
        },
        {
          ...defaultLessonSection(randomUUID(), 'Próximos passos', [videoId]),
          completion: { version: 1, blockIds: [videoId] },
        },
      ],
    })
    await complete(app, lessonIds[0])
    await complete(app, lessonIds[1])
    const detail = () =>
      app
        .handle(
          new Request(`http://localhost/members/courses/${slug}/lessons/${lessonId}`, {
            headers: authHeaders,
          }),
        )
        .then(readJson)
    const watch = (percent: number) =>
      app.handle(
        new Request(
          `http://localhost/members/lessons/${lessonId}/blocks/${videoId}/learning-progress`,
          {
            method: 'PUT',
            headers: { ...authHeaders, 'content-type': 'application/json' },
            body: JSON.stringify({
              revision,
              answers: { videoDuration: 100, videoRanges: [`0:${percent}`] },
              hintsUsed: 0,
              positionSeconds: percent,
            }),
          },
        ),
      )

    expect(
      (await detail()).sectionProgress.sections.map((s: { status: string }) => s.status),
    ).toEqual(['available', 'locked'])
    expect((await watch(90)).status).not.toBe(200)
    expect((await issue(app, lessonId, blockId)).status).toBe(200)
    expect(await progress.listCompletedLessonIds(USER, courseId)).not.toContain(lessonId)
    expect(
      (await detail()).sectionProgress.sections.map((s: { status: string }) => s.status),
    ).toEqual(['completed', 'available'])
    expect((await watch(89)).status).toBe(200)
    expect((await detail()).sectionProgress.completed).toBe(1)
    expect((await complete(app, lessonId)).status).not.toBe(200)
    expect((await watch(90)).status).toBe(200)
    expect((await detail()).sectionProgress.completed).toBe(2)
    expect(await progress.listCompletedLessonIds(USER, courseId)).not.toContain(lessonId)
    const finished = await complete(app, lessonId)
    expect(finished.status).toBe(200)
    expect((await readJson(finished)).percent).toBe(100)
    expect(await progress.listCompletedLessonIds(USER, courseId)).toContain(lessonId)
  })
  test('não elegível enquanto faltam aulas (estado + 409 na emissão)', async () => {
    const { app, courses, entitlements } = buildApp()
    const { slug, courseId, moduleId } = seedSampleCourse(courses)
    grantLifetime(entitlements, { userId: USER, courseRef: slug })
    const { lessonId, blockId } = seedCertificateLesson(courses, courseId, moduleId)

    const state = await getState(app, lessonId, blockId).then(readJson)
    expect(state).toMatchObject({ eligible: false, issued: false })

    const res = await issue(app, lessonId, blockId)
    expect(res.status).toBe(409)
    expect((await readJson(res)).error.code).toBe('CERTIFICATE_NOT_ELIGIBLE')
  })

  test('emite após concluir todas as outras aulas; reemissão é idempotente', async () => {
    const { app, courses, entitlements } = buildApp()
    const { slug, courseId, moduleId, lessonIds } = seedSampleCourse(courses)
    grantLifetime(entitlements, { userId: USER, courseRef: slug })
    const { lessonId, blockId } = seedCertificateLesson(courses, courseId, moduleId)

    await complete(app, lessonIds[0])
    await complete(app, lessonIds[1])

    const eligible = await getState(app, lessonId, blockId).then(readJson)
    expect(eligible).toMatchObject({ eligible: true, issued: false })

    const first = await issue(app, lessonId, blockId)
    expect(first.status).toBe(200)
    const body = await readJson(first)
    expect(body.certificate.studentName).toBe('Maria Silva')
    expect(body.certificate.courseTitle).toBe('Curso Demo')
    expect(body.certificate.serial).toMatch(SERIAL_RE)
    expect(body.config).toMatchObject({ kind: 'certificate', issuerName: 'Equipe Sistema Zero' })

    // Reemissão: MESMO certificado (não reemite).
    const again = await issue(app, lessonId, blockId).then(readJson)
    expect(again.certificate.id).toBe(body.certificate.id)
    expect(again.certificate.serial).toBe(body.certificate.serial)

    const state = await getState(app, lessonId, blockId).then(readJson)
    expect(state).toMatchObject({ eligible: true, issued: true, serial: body.certificate.serial })
  })

  test('certificado no MEIO: elegível com as aulas ANTERIORES feitas, ignorando a de depois', async () => {
    const { app, courses, entitlements } = buildApp()
    const { slug, courseId, moduleId, lessonIds } = seedSampleCourse(courses)
    grantLifetime(entitlements, { userId: USER, courseRef: slug })
    // lessonIds = [sortOrder 0, sortOrder 1]. Põe o certificado ENTRE elas (0.5): a aula
    // ANTERIOR é lessonIds[0]; lessonIds[1] (sortOrder 1) fica DEPOIS do certificado.
    const { lessonId, blockId } = seedCertificateLesson(courses, courseId, moduleId, {}, 0.5)

    // Nada concluído → não elegível (falta a anterior).
    expect(await getState(app, lessonId, blockId).then(readJson)).toMatchObject({ eligible: false })

    // Conclui SÓ a aula anterior; a de DEPOIS (lessonIds[1]) segue pendente.
    await complete(app, lessonIds[0])

    const state = await getState(app, lessonId, blockId).then(readJson)
    expect(state).toMatchObject({ eligible: true, issued: false })

    // Emite mesmo com a aula posterior pendente.
    const res = await issue(app, lessonId, blockId)
    expect(res.status).toBe(200)
  })

  test('a rota genérica de complete não conclui aula de certificado', async () => {
    const { app, courses, entitlements, progress, certificates } = buildApp()
    const { slug, courseId, moduleId, lessonIds } = seedSampleCourse(courses)
    grantLifetime(entitlements, { userId: USER, courseRef: slug })
    const { lessonId, blockId } = seedCertificateLesson(courses, courseId, moduleId)
    await complete(app, lessonIds[0])
    await complete(app, lessonIds[1])

    const res = await complete(app, lessonId)
    expect(res.status).toBe(409)
    expect((await readJson(res)).error.code).toBe('CERTIFICATE_GATE_NOT_ISSUED')
    expect(await progress.listCompletedLessonIds(USER, courseId)).not.toContain(lessonId)
    expect(certificates.rows).toHaveLength(0)

    const state = await getState(app, lessonId, blockId).then(readJson)
    expect(state).toMatchObject({ eligible: true, issued: false, revoked: false })
  })

  test('replay de registro existente preserva progresso ausente sem executar emissão ou prêmio', async () => {
    const { app, courses, entitlements, progress, certificates } = buildApp()
    const { slug, courseId, moduleId, lessonIds } = seedSampleCourse(courses)
    grantLifetime(entitlements, { userId: USER, courseRef: slug })
    const { lessonId, blockId } = seedCertificateLesson(courses, courseId, moduleId)
    await complete(app, lessonIds[0])
    await complete(app, lessonIds[1])

    certificates.rows.push({
      id: randomUUID(),
      userId: USER,
      accountId: USER,
      courseId,
      courseRef: slug,
      serial: 'SZ-2026-0123456789ABCDEF',
      studentName: 'Maria Silva',
      courseTitle: 'Curso Demo',
      completedAt: new Date('2026-06-02T12:00:00.000Z'),
      issuedAt: new Date('2026-06-02T12:00:00.000Z'),
      revokedAt: null,
      workloadHours: null,
    })
    expect(await progress.listCompletedLessonIds(USER, courseId)).not.toContain(lessonId)

    const res = await issue(app, lessonId, blockId)
    expect(res.status).toBe(200)
    expect((await readJson(res)).certificate.serial).toBe('SZ-2026-0123456789ABCDEF')
    expect(await progress.listCompletedLessonIds(USER, courseId)).not.toContain(lessonId)
  })

  test('certificado JÁ emitido com a aula aberta: o "Concluir aula" conclui (aula sem critério de seção)', async () => {
    const { app, courses, entitlements, progress, certificates } = buildApp()
    const { slug, courseId, moduleId, lessonIds } = seedSampleCourse(courses)
    grantLifetime(entitlements, { userId: USER, courseRef: slug })
    const { lessonId } = seedCertificateLesson(courses, courseId, moduleId)
    await complete(app, lessonIds[0])
    await complete(app, lessonIds[1])
    // O registro existe e a aula não foi concluída (a conclusão da emissão falhou, por exemplo).
    certificates.rows.push({
      id: randomUUID(),
      userId: USER,
      accountId: USER,
      courseId,
      courseRef: slug,
      serial: 'SZ-2026-00AA11BB22CC33DD',
      studentName: 'Maria Silva',
      courseTitle: 'Curso Demo',
      completedAt: new Date('2026-06-02T12:00:00.000Z'),
      issuedAt: new Date('2026-06-02T12:00:00.000Z'),
      revokedAt: null,
      workloadHours: null,
    })

    const res = await complete(app, lessonId)
    expect(res.status).toBe(200)
    expect(await progress.listCompletedLessonIds(USER, courseId)).toContain(lessonId)
  })

  test('a prévia da equipe não emite certificado nem simula conquista de aluno', async () => {
    const { app, courses, entitlements, learningRepository } = buildApp()
    const { slug, courseId, moduleId, lessonIds } = seedSampleCourse(courses)
    grantLifetime(entitlements, { userId: USER, courseRef: slug })
    const { lessonId, blockId } = seedCertificateLesson(courses, courseId, moduleId)
    const videoId = randomUUID()
    const revision = 'b'.repeat(32)
    courses.blocks.find((block) => block.id === blockId)!.contentRevision = revision
    courses.blocks.push({
      id: videoId,
      lessonId,
      kind: 'video',
      sortOrder: 1,
      contentRevision: revision,
      content: { kind: 'video', provider: 'vimeo', src: 'https://vimeo.com/123456789' },
    })
    learningRepository.structures.set(lessonId, {
      revision: randomUUID(),
      sections: [
        {
          ...defaultLessonSection(randomUUID(), 'Seu certificado', [blockId]),
          completion: { version: 1, blockIds: [blockId] },
        },
        {
          ...defaultLessonSection(randomUUID(), 'Próximos passos', [videoId]),
          completion: { version: 1, blockIds: [videoId] },
        },
      ],
    })
    const staff = {
      ...authHeaders,
      'x-auth-user-role': 'admin',
      'x-auth-user-status': 'active',
      'x-consumer-id': 'admin-bff',
    }
    const certificateRequirements = async () => {
      const detail = await app
        .handle(
          new Request(`http://localhost/members/courses/${slug}/lessons/${lessonId}`, {
            headers: staff,
          }),
        )
        .then(readJson)
      // A equipe não recebe progresso por seção: os requisitos saem bloco a bloco.
      expect(detail.sectionProgress).toBeUndefined()
      const certificate = (list: { reason: string; complete: boolean }[]) =>
        list.find((r) => r.reason === 'CERTIFICATE_GATE_NOT_ISSUED')?.complete
      // ⚠️ A tela NÃO lê `requirements`: ela recalcula a partir de `blocks`, como aqui. Era por
      // isso que o servidor dizia "pego" e o botão continuava apagado.
      return {
        servidor: certificate(detail.requirements),
        tela: certificate(
          lessonCompletionRequirements({ ...detail, learningProgress: detail.learningProgress }),
        ),
      }
    }

    await complete(app, lessonIds[0])
    await complete(app, lessonIds[1])
    expect(await certificateRequirements()).toEqual({ servidor: false, tela: false })
    expect((await issue(app, lessonId, blockId, staff)).status).toBe(403)
    expect(await certificateRequirements()).toEqual({ servidor: false, tela: false })
    // A prévia continua sem certificado próprio e não pode concluir por esse caminho.
    const done = await app.handle(
      new Request(`http://localhost/members/lessons/${lessonId}/complete`, {
        method: 'POST',
        headers: staff,
      }),
    )
    expect(done.status).toBe(403)
  })

  test('certificado REVOGADO conta como pego na aula sem critério de seção (reemitir devolve 410)', async () => {
    const { app, courses, entitlements, progress, certificates } = buildApp()
    const { slug, courseId, moduleId, lessonIds } = seedSampleCourse(courses)
    grantLifetime(entitlements, { userId: USER, courseRef: slug })
    const { lessonId } = seedCertificateLesson(courses, courseId, moduleId)
    await complete(app, lessonIds[0])
    await complete(app, lessonIds[1])
    certificates.rows.push({
      id: randomUUID(),
      userId: USER,
      accountId: USER,
      courseId,
      courseRef: slug,
      serial: 'SZ-2026-00FF11EE22DD33CC',
      studentName: 'Maria Silva',
      courseTitle: 'Curso Demo',
      completedAt: new Date('2026-06-02T12:00:00.000Z'),
      issuedAt: new Date('2026-06-02T12:00:00.000Z'),
      revokedAt: new Date('2026-06-03T12:00:00.000Z'),
      workloadHours: null,
    })

    const res = await complete(app, lessonId)
    expect(res.status).toBe(200)
    expect(await progress.listCompletedLessonIds(USER, courseId)).toContain(lessonId)
  })

  test('re-baixar certificado já emitido pula a conclusão/award redundante', async () => {
    const { app, courses, entitlements } = buildApp()
    const { slug, courseId, moduleId, lessonIds } = seedSampleCourse(courses)
    grantLifetime(entitlements, { userId: USER, courseRef: slug })
    const { lessonId, blockId } = seedCertificateLesson(courses, courseId, moduleId)
    await complete(app, lessonIds[0])
    await complete(app, lessonIds[1])
    await issue(app, lessonId, blockId) // 1ª emissão: conclui a aula + award

    // A partir daqui, conta o caminho PESADO (só roda dentro de completeCertificateLesson).
    let heavyCalls = 0
    const orig = courses.countPublishedLessons.bind(courses)
    courses.countPublishedLessons = ((...args: Parameters<typeof orig>) => {
      heavyCalls++
      return orig(...args)
    }) as typeof courses.countPublishedLessons

    const again = await issue(app, lessonId, blockId) // re-download
    expect(again.status).toBe(200)
    // Aula do certificado já concluída → markComplete devolve false → contagens + award pulados.
    expect(heavyCalls).toBe(0)
  })

  test('validação pública confirma; revogar invalida', async () => {
    const { app, courses, entitlements } = buildApp()
    const { slug, courseId, moduleId, lessonIds } = seedSampleCourse(courses)
    grantLifetime(entitlements, { userId: USER, courseRef: slug })
    const { lessonId, blockId } = seedCertificateLesson(courses, courseId, moduleId)
    await complete(app, lessonIds[0])
    await complete(app, lessonIds[1])
    const { certificate } = await issue(app, lessonId, blockId).then(readJson)

    const ok = await validate(app, certificate.id).then(readJson)
    expect(ok).toMatchObject({
      valid: true,
      studentName: 'Maria Silva',
      courseTitle: 'Curso Demo',
      serial: certificate.serial,
    })

    expect((await revoke(app, certificate.id)).status).toBe(200)
    const state = await getState(app, lessonId, blockId).then(readJson)
    expect(state).toMatchObject({ issued: true, revoked: true, serial: certificate.serial })
    const download = await issue(app, lessonId, blockId)
    expect(download.status).toBe(410)
    expect((await readJson(download)).error.code).toBe('CERTIFICATE_REVOKED')
    const revoked = await validate(app, certificate.id).then(readJson)
    expect(revoked).toMatchObject({ valid: false, revoked: true, studentName: 'Maria Silva' })
  })

  test('carga horária: a emissão grava a do curso; mudar o curso depois não muda o certificado', async () => {
    const { app, courses, entitlements } = buildApp()
    const { slug, courseId, moduleId, lessonIds } = seedSampleCourse(courses)
    grantLifetime(entitlements, { userId: USER, courseRef: slug })
    const course = courses.courses.find((c) => c.id === courseId)
    if (!course) throw new Error('curso não semeado')
    course.workloadHours = 8
    const { lessonId, blockId } = seedCertificateLesson(courses, courseId, moduleId)
    await complete(app, lessonIds[0])
    await complete(app, lessonIds[1])

    const { certificate } = await issue(app, lessonId, blockId).then(readJson)
    expect(certificate.workloadHours).toBe(8)

    course.workloadHours = 20
    expect((await validate(app, certificate.id).then(readJson)).workloadHours).toBe(8)
    expect((await issue(app, lessonId, blockId).then(readJson)).certificate.workloadHours).toBe(8)
  })

  test('carga horária: certificado de antes do campo mostra a carga ATUAL do curso', async () => {
    const { app, courses, certificates } = buildApp()
    const { slug, courseId } = seedSampleCourse(courses)
    const course = courses.courses.find((c) => c.id === courseId)
    if (!course) throw new Error('curso não semeado')
    const id = randomUUID()
    certificates.rows.push({
      id,
      userId: USER,
      accountId: USER,
      courseId,
      courseRef: slug,
      serial: 'SZ-2026-AAAABBBBCCCCDDDD',
      studentName: 'Maria Silva',
      courseTitle: 'Curso Demo',
      completedAt: new Date('2026-06-02T12:00:00.000Z'),
      issuedAt: new Date('2026-06-02T12:00:00.000Z'),
      revokedAt: null,
      workloadHours: null,
    })
    expect((await validate(app, id).then(readJson)).workloadHours).toBe(1)
    course.workloadHours = 15
    expect((await validate(app, id).then(readJson)).workloadHours).toBe(15)
  })

  test('validação mostra quem ministrou (a assinatura de ministrante do bloco do curso)', async () => {
    const { app, courses, entitlements } = buildApp()
    const { slug, courseId, moduleId, lessonIds } = seedSampleCourse(courses)
    grantLifetime(entitlements, { userId: USER, courseRef: slug })
    const { lessonId, blockId } = seedCertificateLesson(courses, courseId, moduleId, {
      signatures: [
        { name: 'Helena Oliveira', role: 'company' },
        {
          name: 'Vivianne Lima C. Moura',
          role: 'instructor',
          credentials: 'Psicóloga Infantil / Neuropsicóloga\n CRP-04/19096 ',
        },
      ],
    })
    await complete(app, lessonIds[0])
    await complete(app, lessonIds[1])
    const { certificate } = await issue(app, lessonId, blockId).then(readJson)

    expect((await validate(app, certificate.id).then(readJson)).instructor).toEqual({
      name: 'Vivianne Lima C. Moura',
      credentials: ['Psicóloga Infantil / Neuropsicóloga', 'CRP-04/19096'],
    })
  })

  test('validação sem ministrante: assinaturas sem papel não inventam quem ministrou', async () => {
    const { app, courses, entitlements } = buildApp()
    const { slug, courseId, moduleId, lessonIds } = seedSampleCourse(courses)
    grantLifetime(entitlements, { userId: USER, courseRef: slug })
    const { lessonId, blockId } = seedCertificateLesson(courses, courseId, moduleId, {
      signatures: [{ name: 'Helena Oliveira' }, { name: 'Júlio Felipe' }],
    })
    await complete(app, lessonIds[0])
    await complete(app, lessonIds[1])
    const { certificate } = await issue(app, lessonId, blockId).then(readJson)
    expect((await validate(app, certificate.id).then(readJson)).instructor).toBeNull()
  })

  test('autoria: a formação do ministrante cabe em 2 linhas', async () => {
    const { app, courses } = buildApp()
    const { courseId, moduleId } = seedSampleCourse(courses)
    const lessonId = randomUUID()
    courses.lessons.push({
      id: lessonId,
      moduleId,
      courseId,
      slug: 'certificado-formacao',
      title: 'Certificado',
      sortOrder: 9,
      estimatedMinutes: null,
      isPublished: true,
    })
    const tooLong = await createBlock(app, lessonId, {
      kind: 'certificate',
      coursePhrase: 'concluiu o curso',
      signatures: [{ name: 'Vivianne', role: 'instructor', credentials: 'Um\nDois\nTrês' }],
    } as { kind: string })
    expect(tooLong.status).toBe(400)
    const ok = await createBlock(app, lessonId, {
      kind: 'certificate',
      coursePhrase: 'concluiu o curso',
      signatures: [
        { name: 'Vivianne', role: 'instructor', credentials: 'Psicóloga\nCRP-04/19096' },
      ],
    } as { kind: string })
    expect(ok.status).toBeLessThan(300)
  })

  test('id inexistente → valid:false (sem vazar)', async () => {
    const { app } = buildApp()
    const res = await validate(app, randomUUID())
    expect(res.status).toBe(200)
    expect(await readJson(res)).toMatchObject({
      valid: false,
      revoked: false,
      studentName: null,
      serial: null,
    })
  })

  test('nome com acento chega URI-encodado do gateway e é decodificado', async () => {
    const { app, courses, entitlements } = buildApp()
    const { slug, courseId, moduleId, lessonIds } = seedSampleCourse(courses)
    grantLifetime(entitlements, { userId: USER, courseRef: slug })
    const { lessonId, blockId } = seedCertificateLesson(courses, courseId, moduleId)
    await complete(app, lessonIds[0])
    await complete(app, lessonIds[1])

    const headers = { ...authHeaders, 'x-auth-user-name': 'Andr%C3%A9 Jos%C3%A9' }
    const body = await issue(app, lessonId, blockId, headers).then(readJson)
    expect(body.certificate.studentName).toBe('André José')
  })

  test('apelido no cabeçalho sem sessão Study não fornece autoridade para emitir certificado infantil', async () => {
    const { app, courses, entitlements } = buildApp()
    const { slug, courseId, moduleId, lessonIds } = seedSampleCourse(courses, 'curso-kids')
    grantLifetime(entitlements, { userId: USER, courseRef: slug })
    const { lessonId, blockId } = seedCertificateLesson(courses, courseId, moduleId)
    await complete(app, lessonIds[0])
    await complete(app, lessonIds[1])

    const headers = { ...authHeaders, 'x-auth-profile-name': 'Lulu' }
    const response = await issue(app, lessonId, blockId, headers)
    expect(response.status).toBe(401)
    expect(await response.json()).toMatchObject({ error: { code: 'UNAUTHORIZED' } })
  })

  test('autoria bloqueia mais de um bloco certificado por curso', async () => {
    const { app, courses } = buildApp()
    const { lessonIds, ebookBlockId } = seedSampleCourse(courses)

    const first = await createBlock(app, lessonIds[1], { kind: 'certificate' })
    expect(first.status).toBe(200)

    const second = await createBlock(app, lessonIds[0], { kind: 'certificate' })
    expect(second.status).toBe(400)
    expect((await readJson(second)).error.code).toBe('VALIDATION_ERROR')

    const update = await updateBlock(app, lessonIds[0], ebookBlockId, { kind: 'certificate' })
    expect(update.status).toBe(400)
    expect((await readJson(update)).error.code).toBe('VALIDATION_ERROR')
  })

  test('aula do certificado: conteúdo livre convive, mas blocos travantes são recusados', async () => {
    const { app, courses } = buildApp()
    const { lessonIds } = seedSampleCourse(courses)

    // lessonIds[0] tem 4 blocos NÃO-travantes (texto/vídeo/embed/ebook) → certificado OK
    // (regra relaxada: "encerramento com vídeo + certificado" é caso válido).
    const cert = await createBlock(app, lessonIds[0], { kind: 'certificate' })
    expect(cert.status, await cert.clone().text()).toBe(200)

    // Adicionar mais conteúdo livre (texto de parabéns) à aula do certificado → OK.
    const free = await createBlock(app, lessonIds[0], {
      kind: 'rich_text',
      markdown: 'Parabéns pela conquista!',
    } as never)
    expect(free.status).toBe(200)

    // Mas um bloco que TRAVA a conclusão (estúdio) na aula do certificado → 400.
    const studio = await createBlock(app, lessonIds[0], {
      kind: 'studio',
      initialProject: {
        formatVersion: 2,
        name: 'Atividade',
        files: { 'index.html': '<h1>Oi</h1>' },
      },
    } as never)
    expect(studio.status).toBe(400)
    expect((await readJson(studio)).error.code).toBe('VALIDATION_ERROR')
  })

  test('não dá para criar certificado numa aula que já trava a conclusão (estúdio)', async () => {
    const { app, courses } = buildApp()
    const { lessonIds } = seedSampleCourse(courses)

    // Semeia um estúdio (travante) na aula vazia → criar certificado ali deve falhar.
    courses.blocks.push({
      id: randomUUID(),
      lessonId: lessonIds[1],
      kind: 'studio',
      sortOrder: 0,
      content: {
        kind: 'studio',
        initialProject: { formatVersion: 2, name: 'Jogo', files: { 'index.html': '' } },
      },
    })
    const cert = await createBlock(app, lessonIds[1], { kind: 'certificate' })
    expect(cert.status).toBe(400)
    expect((await readJson(cert)).error.code).toBe('VALIDATION_ERROR')

    // Um quiz de FIXAÇÃO (sem nota de corte) NÃO trava → pode conviver com o certificado.
    const { lessonIds: l2 } = seedSampleCourse(courses, 'curso-2')
    const cert2 = await createBlock(app, l2[1], { kind: 'certificate' })
    expect(cert2.status).toBe(200)
    const formativeQuiz = await createBlock(app, l2[1], {
      kind: 'quiz',
      questions: [
        {
          id: 'q1',
          prompt: 'Gostou?',
          choices: [
            { id: 'a', label: 'Sim' },
            { id: 'b', label: 'Muito' },
          ],
          correctChoiceIds: ['a'],
        },
      ],
    } as never)
    expect(formativeQuiz.status).toBe(200)
  })
})

test('equipe no Família emite certificado pelo próprio estudo e sem modo de prévia', async () => {
  const { app, courses, entitlements } = buildApp()
  const { slug, courseId, moduleId, lessonIds } = seedSampleCourse(courses)
  grantLifetime(entitlements, { userId: USER, courseRef: slug })
  const { lessonId, blockId } = seedCertificateLesson(courses, courseId, moduleId)
  for (const id of lessonIds) expect((await complete(app, id)).status).toBe(200)
  const headers = {
    ...authHeaders,
    'x-auth-user-role': 'admin',
    'x-auth-user-status': 'active',
    'x-consumer-id': 'familia-bff',
  }
  const state = await getState(app, lessonId, blockId, headers).then(readJson)
  expect(state.viewMode).toBe('study')
  expect(state.eligible).toBe(true)
  expect((await issue(app, lessonId, blockId, headers)).status).toBe(200)
})
