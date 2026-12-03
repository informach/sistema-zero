import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { falasDoQuiz } from '@sistemazero/core/learning/scene'
import { publishBlock } from '../draft-authoring-helpers'
import type { InMemoryCourseRepository } from '../fakes/in-memory'
import { quizRevisionForTest, buildApp, grantLifetime, seedSampleCourse } from '../helpers'

const USER = '11111111-1111-1111-1111-111111111111'
const authHeaders = { 'x-auth-user-id': USER, 'content-type': 'application/json' }

type App = ReturnType<typeof buildApp>['app']
const readJson = (res: Response): Promise<any> => res.json()

/** Anexa um bloco de quiz (2 questões, gabarito conhecido) a uma aula existente. */
function seedQuizBlock(
  courses: InMemoryCourseRepository,
  lessonId: string,
  opts: { passingScore?: number } = {},
) {
  const blockId = randomUUID()
  courses.blocks.push({
    id: blockId,
    lessonId,
    kind: 'quiz',
    sortOrder: 10,
    content: {
      kind: 'quiz',
      ...(opts.passingScore !== undefined ? { passingScore: opts.passingScore } : {}),
      questions: [
        {
          id: 'q1',
          prompt: '2 + 2?',
          choices: [
            { id: 'a', label: '3' },
            { id: 'b', label: '4' },
          ],
          correctChoiceIds: ['b'],
          explanation: 'Aritmética básica.',
        },
        {
          id: 'q2',
          prompt: 'Capital do Brasil?',
          choices: [
            { id: 'a', label: 'Brasília' },
            { id: 'b', label: 'Rio' },
          ],
          correctChoiceIds: ['a'],
        },
      ],
    },
  })
  return blockId
}

const submit = async (
  app: App,
  lessonId: string,
  blockId: string,
  answers: unknown,
  operationId = randomUUID(),
  revision?: string,
) =>
  app.handle(
    new Request(`http://localhost/members/lessons/${lessonId}/blocks/${blockId}/quiz-attempts`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        operationId,
        revision: revision ?? (await quizRevisionForTest(app, blockId)),
        answers,
      }),
    }),
  )

const complete = (app: App, lessonId: string) =>
  app.handle(
    new Request(`http://localhost/members/lessons/${lessonId}/complete`, {
      method: 'POST',
      headers: authHeaders,
    }),
  )

const getLesson = (app: App, slug: string, lessonId: string) =>
  app.handle(
    new Request(`http://localhost/members/courses/${slug}/lessons/${lessonId}`, {
      headers: authHeaders,
    }),
  )

const updateBlock = (
  app: App,
  lessonId: string,
  blockId: string,
  content: { kind: string; [key: string]: unknown },
) => publishBlock(app, lessonId, { content }, {}, blockId)

describe('Quiz server-side', () => {
  test('publicação diferente exige atualizar a tentativa e não interpreta o nonce antigo com outra revisão', async () => {
    const { app, courses, entitlements, quizAttempts } = buildApp(),
      course = seedSampleCourse(courses),
      lessonId = course.lessonIds[0],
      blockId = seedQuizBlock(courses, lessonId, { passingScore: 100 }),
      operationId = randomUUID(),
      answers = { q1: ['b'], q2: ['a'] }
    grantLifetime(entitlements, { userId: USER, courseRef: course.slug })
    const original = await quizRevisionForTest(app, blockId)
    expect((await submit(app, lessonId, blockId, answers, operationId, original)).status).toBe(200)
    const block = courses.blocks.find((item) => item.id === blockId)
    if (!block) throw new Error('Quiz da prova ausente.')
    block.contentRevision = randomUUID()
    for (const revision of [original, block.contentRevision]) {
      const response = await submit(app, lessonId, blockId, answers, operationId, revision)
      expect(response.status).toBe(409)
      expect(await response.text()).not.toContain('correctChoiceIds')
    }
    expect(quizAttempts.attempts).toHaveLength(1)
    expect((await submit(app, lessonId, blockId, answers)).status).toBe(200)
    expect(quizAttempts.attempts).toHaveLength(2)
  })
  test('falha de prêmio recusa tentativa parcial; nonce repete aceite e recusa outro corpo', async () => {
    const { app, courses, entitlements, quizAttempts, gamification } = buildApp(),
      course = seedSampleCourse(courses),
      blockId = seedQuizBlock(courses, course.lessonIds[0], { passingScore: 100 }),
      operationId = randomUUID(),
      answers = { q1: ['b'], q2: ['a'] }
    grantLifetime(entitlements, { userId: USER, courseRef: course.slug })
    gamification.failAlways = true
    const first = await submit(app, course.lessonIds[0], blockId, answers, operationId)
    expect(first.status).toBe(503)
    expect(await first.json()).toMatchObject({ error: { code: 'LEARNING_STORAGE_UNAVAILABLE' } })
    expect(quizAttempts.attempts).toHaveLength(0)
    gamification.failAlways = false
    const replay = await submit(app, course.lessonIds[0], blockId, answers, operationId)
    expect(replay.status).toBe(200)
    expect(await replay.json()).toMatchObject({
      attemptsCount: 1,
      passed: true,
      gamification: { xpAwarded: 30 },
    })
    expect(quizAttempts.attempts).toHaveLength(1)
    expect(
      (await submit(app, course.lessonIds[0], blockId, { q1: ['a'], q2: ['a'] }, operationId))
        .status,
    ).toBe(409)
    expect(quizAttempts.attempts).toHaveLength(1)
    const missing = await app.handle(
      new Request(
        `http://localhost/members/lessons/${course.lessonIds[0]}/blocks/${blockId}/quiz-attempts`,
        { method: 'POST', headers: authHeaders, body: JSON.stringify({ answers }) },
      ),
    )
    expect(missing.status).toBe(400)
  })
  test('previsão corrige só a pergunta pedida, permite corrigir e não registra aprovação parcial', async () => {
    const { app, courses, entitlements } = buildApp()
    const course = seedSampleCourse(courses)
    grantLifetime(entitlements, { userId: USER, courseRef: course.slug })
    const lessonId = course.lessonIds[0]
    const blockId = seedQuizBlock(courses, lessonId, { passingScore: 100 })
    const block = courses.blocks.find((b) => b.id === blockId)!
    if (block.content.kind !== 'quiz') throw Error('Quiz ausente')
    block.content.questions[0]!.predictionScene = 'garden-touch'
    const check = async (questionId: string, answers: Record<string, string[]>) =>
      app.handle(
        new Request(
          `http://localhost/members/lessons/${lessonId}/blocks/${blockId}/quiz-attempts`,
          {
            method: 'POST',
            headers: authHeaders,
            body: JSON.stringify({
              operationId: randomUUID(),
              revision: await quizRevisionForTest(app, blockId),
              questionId,
              answers,
            }),
          },
        ),
      )
    const wrong = await check('q1', { q1: ['a'] })
    expect(wrong.status).toBe(200)
    const correction = await readJson(wrong)
    expect(correction.questions).toHaveLength(1)
    expect(correction.questions[0].correct).toBe(false)
    expect(correction.attemptsCount).toBe(0)
    expect(correction.passed).toBe(false)
    expect(correction.gamification).toBeNull()
    expect((await readJson(await check('q1', { q1: ['b'] }))).questions[0].correct).toBe(true)
    const lesson = await readJson(await getLesson(app, course.slug, lessonId))
    const shown = lesson.blocks.find((b: { id: string }) => b.id === blockId)
    expect(shown.quizState.attemptsCount).toBe(0)
    expect(shown.quizState.passed).toBe(false)
    expect(shown.content.questions[0].predictionScene).toBe('garden-touch')
    expect(JSON.stringify(shown.content)).not.toContain('correctChoiceIds')
    const plain = await readJson(await check('q2', { q2: ['a'] }))
    expect(plain.questions).toHaveLength(1)
    expect(plain.questions[0].correct).toBe(true)
    expect(plain.attemptsCount).toBe(0)
    expect(plain.passed).toBe(false)
    expect((await check('inexistente', { inexistente: ['a'] })).status).toBe(404)
    expect((await check('q1', { q1: ['b'], q2: ['a'] })).status).toBe(404)
    const final = await readJson(await submit(app, lessonId, blockId, { q1: ['b'], q2: ['a'] }))
    expect(final.passed).toBe(true)
    expect(final.attemptsCount).toBe(1)
  })
  test('GET da aula NÃO vaza gabarito e traz quizState zerado', async () => {
    const { app, courses, entitlements } = buildApp()
    const course = seedSampleCourse(courses)
    grantLifetime(entitlements, { userId: USER, courseRef: course.slug })
    seedQuizBlock(courses, course.lessonIds[0], { passingScore: 100 })

    const res = await getLesson(app, course.slug, course.lessonIds[0])
    expect(res.status).toBe(200)
    const raw = await res.text()
    expect(raw).not.toContain('correctChoiceIds')
    expect(raw).not.toContain('explanation')

    const body = JSON.parse(raw)
    const quizBlock = body.blocks.find((b: { kind: string }) => b.kind === 'quiz')
    expect(quizBlock.content.passingScore).toBe(100)
    expect(quizBlock.quizState).toEqual({
      lastScore: null,
      passed: false,
      attemptsCount: 0,
      retryAvailableAt: null,
    })
  })

  test('submit aprovado → score 100, correções com gabarito, sem cooldown', async () => {
    const { app, courses, entitlements } = buildApp()
    const course = seedSampleCourse(courses)
    grantLifetime(entitlements, { userId: USER, courseRef: course.slug })
    const blockId = seedQuizBlock(courses, course.lessonIds[0], { passingScore: 100 })

    const res = await submit(app, course.lessonIds[0], blockId, { q1: ['b'], q2: ['a'] })
    expect(res.status).toBe(200)
    const body = await readJson(res)
    expect(body).toMatchObject({ score: 100, passed: true, passingScore: 100, attemptsCount: 1 })
    expect(body.retryAvailableAt).toBeNull()
    expect(body.questions[0]).toMatchObject({ correct: true, correctChoiceIds: ['b'] })
  })

  test('reprovou → cooldown: retry imediato 429; após 90s liberado', async () => {
    const { app, courses, entitlements, clockRef } = buildApp()
    const course = seedSampleCourse(courses)
    grantLifetime(entitlements, { userId: USER, courseRef: course.slug })
    const blockId = seedQuizBlock(courses, course.lessonIds[0], { passingScore: 100 })

    const fail = await submit(app, course.lessonIds[0], blockId, { q1: ['a'], q2: ['a'] })
    expect(fail.status).toBe(200)
    const failBody = await readJson(fail)
    expect(failBody).toMatchObject({ score: 50, passed: false })
    expect(failBody.retryAvailableAt).toBe('2026-06-02T12:01:30.000Z')

    const blocked = await submit(app, course.lessonIds[0], blockId, { q1: ['b'], q2: ['a'] })
    expect(blocked.status).toBe(429)
    expect((await readJson(blocked)).error.code).toBe('QUIZ_COOLDOWN')

    // GET da aula reflete o cooldown no quizState.
    const lesson = await readJson(await getLesson(app, course.slug, course.lessonIds[0]))
    const qb = lesson.blocks.find((b: { kind: string }) => b.kind === 'quiz')
    expect(qb.quizState).toMatchObject({
      lastScore: 50,
      passed: false,
      attemptsCount: 1,
      retryAvailableAt: '2026-06-02T12:01:30.000Z',
    })

    // 90 segundos depois → liberado e aprova.
    clockRef.now = new Date('2026-06-02T12:01:31.000Z')
    const retry = await submit(app, course.lessonIds[0], blockId, { q1: ['b'], q2: ['a'] })
    expect(retry.status).toBe(200)
    expect(await readJson(retry)).toMatchObject({ passed: true, attemptsCount: 2 })
  })

  test('aprovado antes: reprovar num re-treino NÃO re-arma cooldown (retryAvailableAt null)', async () => {
    const { app, courses, entitlements } = buildApp()
    const course = seedSampleCourse(courses)
    grantLifetime(entitlements, { userId: USER, courseRef: course.slug })
    const blockId = seedQuizBlock(courses, course.lessonIds[0], { passingScore: 100 })

    // Aprova (gate destravado para sempre).
    const pass = await submit(app, course.lessonIds[0], blockId, { q1: ['b'], q2: ['a'] })
    expect((await readJson(pass)).passed).toBe(true)

    // Re-treino reprovado: como já aprovou, NÃO há cooldown — e a resposta não pode
    // anunciar um `retryAvailableAt` que o GET (computeRetryAvailableAt) dá como nulo.
    const refail = await submit(app, course.lessonIds[0], blockId, { q1: ['a'], q2: ['a'] })
    expect(refail.status).toBe(200)
    const body = await readJson(refail)
    expect(body.passed).toBe(false)
    expect(body.retryAvailableAt).toBeNull()

    const lesson = await readJson(await getLesson(app, course.slug, course.lessonIds[0]))
    const qb = lesson.blocks.find((b: { kind: string }) => b.kind === 'quiz')
    expect(qb.quizState.retryAvailableAt).toBeNull()
  })

  test('corrida de submits simultâneos: o guard atômico do save barra o perdedor (429)', async () => {
    const { app, courses, entitlements, quizAttempts } = buildApp()
    const course = seedSampleCourse(courses)
    grantLifetime(entitlements, { userId: USER, courseRef: course.slug })
    const blockId = seedQuizBlock(courses, course.lessonIds[0], { passingScore: 100 })

    // Simula a corrida check-then-act: a pré-checagem passou (sem cooldown), mas
    // o save com guard perde para um submit concorrente que reprovou primeiro.
    const originalSave = quizAttempts.save.bind(quizAttempts)
    let rejectedId = ''
    quizAttempts.save = async (attempt, guard) => {
      rejectedId = attempt.id
      // The competing winner exists in storage when the atomic guard rejects this submit.
      await originalSave({ ...attempt, id: randomUUID() }, guard)
      return false
    }
    const lost = await submit(app, course.lessonIds[0], blockId, { q1: ['a'], q2: ['a'] })
    expect(lost.status).toBe(429)
    expect((await readJson(lost)).error.code).toBe('QUIZ_COOLDOWN')
    quizAttempts.save = originalSave
    // Only the concurrent winner remains; the rejected command has no attempt.
    expect(quizAttempts.attempts).toHaveLength(1)
    expect(quizAttempts.attempts[0]?.id).not.toBe(rejectedId)
  })

  test('gate: complete 409 sem quiz aprovado; após aprovar → 200', async () => {
    const { app, courses, entitlements, clockRef } = buildApp()
    const course = seedSampleCourse(courses)
    grantLifetime(entitlements, { userId: USER, courseRef: course.slug })
    const lessonId = course.lessonIds[0]
    const blockId = seedQuizBlock(courses, lessonId, { passingScore: 100 })

    const blocked = await complete(app, lessonId)
    expect(blocked.status).toBe(409)
    expect((await readJson(blocked)).error.code).toBe('QUIZ_GATE_NOT_PASSED')

    // Reprovar não destrava.
    await submit(app, lessonId, blockId, { q1: ['a'], q2: ['a'] })
    expect((await complete(app, lessonId)).status).toBe(409)

    // Aprovar destrava (avança o relógio p/ sair do cooldown).
    clockRef.now = new Date('2026-06-02T12:10:00.000Z')
    await submit(app, lessonId, blockId, { q1: ['b'], q2: ['a'] })
    const ok = await complete(app, lessonId)
    expect(ok.status).toBe(200)
    expect((await readJson(ok)).completedLessons).toBe(1)

    // Idempotente: completar de novo continua 200.
    expect((await complete(app, lessonId)).status).toBe(200)
  })

  test('editar quiz avaliativo invalida aprovação anterior do mesmo bloco', async () => {
    const { app, courses, entitlements } = buildApp()
    const course = seedSampleCourse(courses)
    grantLifetime(entitlements, { userId: USER, courseRef: course.slug })
    const lessonId = course.lessonIds[0]
    const blockId = seedQuizBlock(courses, lessonId, { passingScore: 100 })

    const oldPass = await submit(app, lessonId, blockId, { q1: ['b'], q2: ['a'] })
    expect(oldPass.status).toBe(200)
    expect((await readJson(oldPass)).passed).toBe(true)

    const patched = await updateBlock(app, lessonId, blockId, {
      kind: 'quiz',
      passingScore: 100,
      questions: [
        {
          id: 'q1',
          prompt: '2 + 2?',
          choices: [
            { id: 'a', label: '3' },
            { id: 'b', label: '4' },
          ],
          correctChoiceIds: ['a'],
        },
        {
          id: 'q2',
          prompt: 'Capital do Brasil?',
          choices: [
            { id: 'a', label: 'Brasília' },
            { id: 'b', label: 'Rio' },
          ],
          correctChoiceIds: ['b'],
        },
      ],
    })
    expect(patched.status, await patched.clone().text()).toBe(200)

    const blocked = await complete(app, lessonId)
    expect(blocked.status).toBe(409)
    expect((await readJson(blocked)).error.code).toBe('QUIZ_GATE_NOT_PASSED')

    const state = await readJson(await getLesson(app, course.slug, lessonId))
    const quiz = state.blocks.find((b: { id: string }) => b.id === blockId)
    expect(quiz.quizState).toMatchObject({ attemptsCount: 0, passed: false })

    const newPass = await submit(app, lessonId, blockId, { q1: ['a'], q2: ['b'] })
    expect(newPass.status).toBe(200)
    expect((await readJson(newPass)).passed).toBe(true)
    expect((await complete(app, lessonId)).status).toBe(200)
  })

  test('quiz SEM passingScore (fixação) não bloqueia o complete', async () => {
    const { app, courses, entitlements } = buildApp()
    const course = seedSampleCourse(courses)
    grantLifetime(entitlements, { userId: USER, courseRef: course.slug })
    seedQuizBlock(courses, course.lessonIds[0])

    expect((await complete(app, course.lessonIds[0])).status).toBe(200)
  })

  test('fixação: submit < 100% → concluído, sem cooldown, reenvio liberado na hora', async () => {
    const { app, courses, entitlements } = buildApp()
    const course = seedSampleCourse(courses)
    grantLifetime(entitlements, { userId: USER, courseRef: course.slug })
    const blockId = seedQuizBlock(courses, course.lessonIds[0]) // sem passingScore

    const res = await submit(app, course.lessonIds[0], blockId, { q1: ['a'], q2: ['a'] })
    expect(res.status).toBe(200)
    const body = await readJson(res)
    // Sem nota de corte: passou ao enviar mesmo com 50% — e SEM cooldown.
    expect(body).toMatchObject({ score: 50, passed: true })
    expect(body.retryAvailableAt).toBeNull()

    // Reenvio imediato NÃO é bloqueado (fixação não impõe espera).
    const again = await submit(app, course.lessonIds[0], blockId, { q1: ['b'], q2: ['a'] })
    expect(again.status).toBe(200)
    expect((await readJson(again)).passed).toBe(true)
  })

  test('quiz gated mas SEM perguntas não trava o complete (não-respondível)', async () => {
    const { app, courses, entitlements } = buildApp()
    const course = seedSampleCourse(courses)
    grantLifetime(entitlements, { userId: USER, courseRef: course.slug })
    // Estado que a UI não cria, mas dados legados/escrita direta poderiam ter.
    courses.blocks.push({
      id: randomUUID(),
      lessonId: course.lessonIds[0],
      kind: 'quiz',
      sortOrder: 11,
      content: { kind: 'quiz', passingScore: 50, questions: [] },
    })
    expect((await complete(app, course.lessonIds[0])).status).toBe(200)
  })

  test('bloco inexistente/não-quiz → 404; sem matrícula → 403; corpo inválido → 400', async () => {
    const { app, courses, entitlements } = buildApp()
    const course = seedSampleCourse(courses)
    grantLifetime(entitlements, { userId: USER, courseRef: course.slug })
    const lessonId = course.lessonIds[0]
    const blockId = seedQuizBlock(courses, lessonId, { passingScore: 100 })

    // ⚠️ 423, não 404: com a progressão por seções, um bloco que não está na seção
    // acessível é barrado ANTES de o servidor dizer se ele existe (a regra que
    // `legacy-lesson-progression.test.ts` fixa). Um id que não é de bloco nenhum cai aí.
    // O bloco de texto abaixo ESTÁ na seção aberta, então chega ao 404 de "não é quiz".
    expect(
      (await submit(app, lessonId, randomUUID(), { q1: ['b'] }, randomUUID(), 'revision-ausente'))
        .status,
    ).toBe(423)
    const richTextBlock = courses.blocks.find((b) => b.kind === 'rich_text')
    expect((await submit(app, lessonId, richTextBlock?.id ?? '', { q1: ['b'] })).status).toBe(404)

    const outro = seedSampleCourse(courses, 'outro-curso')
    const outroBlock = seedQuizBlock(courses, outro.lessonIds[0], { passingScore: 100 })
    expect((await submit(app, outro.lessonIds[0], outroBlock, { q1: ['b'] })).status).toBe(403)

    expect((await submit(app, lessonId, blockId, 'nao-e-objeto')).status).toBe(400)
  })

  test('a voz do Zappy: publicar guarda o dicionário, o GET só leva a pergunta e a correção leva a explicação', async () => {
    const { app, courses, entitlements } = buildApp()
    const course = seedSampleCourse(courses)
    grantLifetime(entitlements, { userId: USER, courseRef: course.slug })
    const lessonId = course.lessonIds[0]
    const blockId = seedQuizBlock(courses, lessonId, { passingScore: 100 })
    const questions = [
      {
        id: 'q1',
        prompt: '2 + 2?',
        choices: [
          { id: 'a', label: '3' },
          { id: 'b', label: '4' },
        ],
        correctChoiceIds: ['b'],
        explanation: 'Dois mais dois dá quatro.',
        zappySpeech: {
          explanation: {
            sourceText: 'Dois mais dois dá quatro.',
            speechText: 'Dois mais dois, quatro.',
          },
        },
      },
    ]
    const vozes = Object.fromEntries(
      falasDoQuiz({ questions }).map((f) => [f.key, `https://cdn.test/aulas/voz/${f.slot}.mp3`]),
    )
    const patched = await updateBlock(app, lessonId, blockId, {
      kind: 'quiz',
      passingScore: 100,
      questions,
      vozes,
    })
    expect(patched.status, await patched.clone().text()).toBe(200)

    const raw = await (await getLesson(app, course.slug, lessonId)).text()
    expect(raw).toContain('https://cdn.test/aulas/voz/question.mp3')
    expect(raw).not.toContain('explanation.mp3')
    expect(raw).not.toContain('Dois mais dois')

    const body = await readJson(await submit(app, lessonId, blockId, { q1: ['a'] }))
    expect(body.questions[0].explanationAudioUrl).toBe('https://cdn.test/aulas/voz/explanation.mp3')

    const torto = await updateBlock(app, lessonId, blockId, {
      kind: 'quiz',
      passingScore: 100,
      questions,
      vozes: { 'zappy:outro:texto': 'https://cdn.test/x.mp3' },
    })
    expect(torto.status).toBe(400)
  })

  test('ajustar a voz ou a pronúncia NÃO apaga a aprovação de quem já passou', async () => {
    const { app, courses, entitlements } = buildApp()
    const course = seedSampleCourse(courses)
    grantLifetime(entitlements, { userId: USER, courseRef: course.slug })
    const lessonId = course.lessonIds[0]
    const blockId = seedQuizBlock(courses, lessonId, { passingScore: 100 })
    expect(
      (await readJson(await submit(app, lessonId, blockId, { q1: ['b'], q2: ['a'] }))).passed,
    ).toBe(true)
    const atual = courses.blocks.find((b) => b.id === blockId)?.content as {
      questions: { id: string; prompt: string; choices: { label: string }[] }[]
    }
    const questions = atual.questions.map((q) =>
      q.id === 'q1'
        ? {
            ...q,
            zappySpeech: {
              question: {
                sourceText: '2 + 2? Letra A: 3. Letra B: 4.',
                speechText: 'Dois mais dois? Letra A: três. Letra B: quatro.',
              },
            },
          }
        : q,
    )
    const vozes = Object.fromEntries(
      falasDoQuiz({ questions }).map((f) => [
        f.key,
        `https://cdn.test/aulas/voz/${f.questionId}.mp3`,
      ]),
    )
    const patched = await updateBlock(app, lessonId, blockId, {
      ...atual,
      kind: 'quiz',
      questions,
      vozes,
    })
    expect(patched.status, await patched.clone().text()).toBe(200)
    const lesson = await readJson(await getLesson(app, course.slug, lessonId))
    const quiz = lesson.blocks.find((b: { kind: string }) => b.kind === 'quiz')
    expect(quiz.quizState.passed).toBe(true)
  })
})
