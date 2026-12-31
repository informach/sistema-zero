import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ConversationPageSchema, ConversationViewSchema } from '@sistemazero/core/conversations'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  blockCheckpoint,
  defaultLessonSection,
  type InteractiveBlock,
  isLearningAnswers,
} from '@sistemazero/core/learning'
import { readExperimentSession, sceneSegmentAnswers } from '@sistemazero/core/learning/scene'
import { z } from 'zod'

/**
 * ⚠️⚠️ A resposta da pergunta que a experimentação HERDA do modelo da cena.
 *
 * Desde 15/09/2026 a experimentação que não escreve a própria pergunta recebe a do modelo, e é
 * ela que dá a palavra final sobre a conclusão (o terceiro tempo do ciclo: mexer, prever,
 * enunciar). O caminho de sucesso da criança passa por respondê-la, e o destes testes também.
 */
const explicando = (block: { content: unknown }) => {
  const resolvida = blockCheckpoint(block.content as InteractiveBlock)
  return resolvida ? { checkpoint: resolvida.correctChoiceId } : {}
}

import { createLessonAsset, pintaAssetToWire } from '@sistemazero/pinta/assets'
import {
  changeDraft,
  draftRequest,
  publishBlock,
  publishDraft,
  readDraft,
} from '../draft-authoring-helpers'
import { createPintaModelAuthoringFixture } from '../fixtures/pinta-model-authoring'
import { buildApp, grantLifetime, seedSampleCourse } from '../helpers'

let models: ReturnType<typeof createPintaModelAuthoringFixture>
beforeAll(() => {
  models = createPintaModelAuthoringFixture()
})
afterAll(() => {
  models.close()
})

const USER = '11111111-1111-1111-1111-111111111111'
const OTHER = '22222222-2222-2222-2222-222222222222'
const REVISION = '12345678901234567890123456789012'

const content: InteractiveBlock = {
  kind: 'interactive',
  title: 'O que vem primeiro?',
  instructions: 'Ordene a preparação e o desenho.',
  hints: ['Prepare antes de desenhar.'],
  required: true,
  activity: { type: 'html', html: '<p>Prepare antes de desenhar.</p>' },
  checkpoint: {
    prompt: 'O que vem primeiro?',
    choices: [
      { id: 'prepare', label: 'Preparar' },
      { id: 'draw', label: 'Desenhar' },
    ],
    correctChoiceId: 'prepare',
    explanation: 'A preparação cria o que será desenhado.',
  },
}
function setup(options: Parameters<typeof buildApp>[0] = {}) {
  const env = buildApp(options)
  const course = seedSampleCourse(env.courses)
  grantLifetime(env.entitlements, { userId: USER, courseRef: course.slug })
  const lessonId = course.lessonIds[0]
  const blockId = randomUUID()
  env.courses.blocks.push({
    id: blockId,
    lessonId,
    kind: 'interactive',
    content,
    sortOrder: 15,
    contentRevision: REVISION,
  })
  const request = (path: string, method = 'GET', body?: unknown, user = USER, admin = false) =>
    env.app.handle(
      new Request(`http://localhost/members${path}`, {
        method,
        headers: {
          'content-type': 'application/json',
          'x-auth-user-id': user,
          ...(admin ? { 'x-auth-user-role': 'admin', 'x-auth-user-status': 'active' } : {}),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      }),
    )
  const attempt = (escolha: string, id = randomUUID(), revision = REVISION) =>
    request(`/lessons/${lessonId}/blocks/${blockId}/learning-attempts`, 'POST', {
      id,
      revision,
      answers: { participated: true, checkpoint: escolha },
      hintsUsed: 0,
    })
  const read = () => request(`/courses/${course.slug}/lessons/${lessonId}`)
  return { ...env, ...course, lessonId, blockId, request, attempt, read }
}

describe('learning activities and sections', () => {
  test('v2 default hints are saved and reported with the same limits as displayed hints', async () => {
    const ctx = setup()
    const block = ctx.courses.blocks.find((b) => b.id === ctx.blockId)
    if (!block) throw new Error('Missing fixture')
    const activity = { type: 'experimentation', scene: 'layers' } as const
    block.content = { ...content, activity, hints: [] }
    const answers = sceneSegmentAnswers({
      sessionId: 'sessao-dica',
      segmentId: 'segmento-dica',
      baseSequence: 0,
      commands: [{ type: 'hint', level: 1 }],
    })
    const path = `/lessons/${ctx.lessonId}/blocks/${block.id}`
    const progress = { revision: REVISION, answers, hintsUsed: 1, positionSeconds: null }
    const saved = await ctx.request(`${path}/learning-progress`, 'PUT', progress)
    expect(saved.status).toBe(200)
    const gravado = await saved.json()
    expect(gravado).toMatchObject({ hintsUsed: 1 })
    // ⚠️ A tentativa confere a versão GUARDADA, não repete o segmento: quem aprova é a
    // evidência que o servidor montou.
    const attempt = await ctx.request(`${path}/learning-attempts`, 'POST', {
      id: randomUUID(),
      revision: REVISION,
      answers: (gravado as { answers: Record<string, unknown> }).answers,
      hintsUsed: 1,
    })
    expect(attempt.status).toBe(200)
    expect(await attempt.json()).toMatchObject({
      attempt: { hintsUsed: 1 },
      progress: { hintsUsed: 1 },
    })
    expect(
      (
        await ctx.request(`${path}/learning-progress`, 'PUT', {
          ...progress,
          hintsUsed: 4,
        })
      ).status,
    ).toBe(400)
    expect(
      (
        await ctx.request(`${path}/learning-attempts`, 'POST', {
          id: randomUUID(),
          revision: REVISION,
          answers,
          hintsUsed: 4,
        })
      ).status,
    ).toBe(400)
    block.content = { ...content, activity, hints: ['A pista escrita pelo professor.'] }
    expect(
      (
        await ctx.request(`${path}/learning-progress`, 'PUT', {
          ...progress,
          hintsUsed: 2,
        })
      ).status,
    ).toBe(400)
  })
  test('v3 saves server checkpoints, rejects forgery and stale tabs, and retries idempotently', async () => {
    const ctx = setup()
    const block = ctx.courses.blocks.find((b) => b.id === ctx.blockId)
    if (!block) throw new Error('Missing fixture')
    const activity = { type: 'experimentation', scene: 'world' } as const
    block.content = { ...content, activity, checkpoint: undefined }
    const path = `/lessons/${ctx.lessonId}/blocks/${block.id}`
    const save = (answers: unknown) =>
      ctx.request(`${path}/learning-progress`, 'PUT', {
        revision: REVISION,
        answers,
        hintsUsed: 0,
        positionSeconds: null,
      })
    const first = sceneSegmentAnswers({
      sessionId: 'session-123',
      segmentId: 'segment-123',
      baseSequence: 0,
      commands: [{ type: 'create' }],
    })
    const response = await save(first)
    expect(response.status).toBe(200)
    const progress = await response.json()
    if (
      !progress ||
      typeof progress !== 'object' ||
      !('answers' in progress) ||
      !isLearningAnswers(progress.answers)
    )
      throw new Error('Invalid progress response')
    // O servidor guarda a sessão inteira; o que a criança descobriu vem de lá.
    expect(
      readExperimentSession('world', progress.answers.sceneCheckpoint)?.state.evidence.discoveries,
    ).toEqual(['hidden'])
    expect((await save(first)).status).toBe(200)
    expect(
      (
        await save({
          ...first,
          // Mesmo id de segmento, conteúdo diferente: é conflito de verdade, não reenvio.
          sceneCommands: [JSON.stringify({ type: 'connect', port: 'draw', enabled: true })],
        })
      ).status,
    ).toBe(409)
    expect((await save(progress.answers)).status).toBe(400)
    const fabricated = await ctx.request(`${path}/learning-attempts`, 'POST', {
      id: randomUUID(),
      revision: REVISION,
      hintsUsed: 0,
      answers: {
        ...progress.answers,
        checkpoint: [JSON.stringify({ passed: true, discoveries: ['hidden', 'visible'] })],
      },
    })
    expect(fabricated.status).toBe(200)
    expect(await fabricated.json()).toMatchObject({ attempt: { result: { passed: false } } })
    const next = (sessionId: string, segmentId: string) =>
      sceneSegmentAnswers({
        sessionId,
        segmentId,
        baseSequence: 1,
        commands: [{ type: 'connect', port: 'draw', enabled: true }],
      })
    const races = await Promise.all([
      save(next('session-123', 'segment-456')),
      save(next('session-456', 'segment-789')),
    ])
    expect(races.map((r) => r.status).sort()).toEqual([200, 409])
    const accepted = races.find((r) => r.status === 200)
    if (!accepted) throw new Error('No accepted segment')
    const confirmed = await accepted.json()
    if (
      !confirmed ||
      typeof confirmed !== 'object' ||
      !('answers' in confirmed) ||
      !isLearningAnswers(confirmed.answers)
    )
      throw new Error('Invalid checkpoint response')
    const attempt = await ctx.request(`${path}/learning-attempts`, 'POST', {
      id: randomUUID(),
      revision: REVISION,
      hintsUsed: 0,
      answers: { ...confirmed.answers, ...explicando(block) },
    })
    expect(attempt.status).toBe(200)
    expect(await attempt.json()).toMatchObject({ attempt: { result: { passed: true } } })
  })
  test('v2 discovery requires replayable actions, survives reload and refuses another revision', async () => {
    const ctx = setup()
    const block = ctx.courses.blocks.find((b) => b.id === ctx.blockId)
    if (!block) throw new Error('Missing fixture')
    ctx.courses.blocks = ctx.courses.blocks.filter(
      (b) => b.lessonId !== ctx.lessonId || b.id === block.id,
    )
    const activity = { type: 'experimentation', scene: 'world' } as const
    block.content = { ...content, activity, checkpoint: undefined }
    const section = {
      ...defaultLessonSection(randomUUID(), 'Faça aparecer', [block.id]),
      completion: { version: 1 as const, blockIds: [block.id] },
    }
    ctx.learningRepository.structures.set(ctx.lessonId, {
      revision: randomUUID(),
      sections: [section],
    })
    const attempt = (answers: unknown, revision = REVISION) =>
      ctx.request(`/lessons/${ctx.lessonId}/blocks/${block.id}/learning-attempts`, 'POST', {
        id: randomUUID(),
        revision,
        answers,
        hintsUsed: 0,
      })
    const caminho = `/lessons/${ctx.lessonId}/blocks/${block.id}`
    const gravar = (answers: unknown) =>
      ctx.request(`${caminho}/learning-progress`, 'PUT', {
        revision: REVISION,
        answers,
        hintsUsed: 0,
        positionSeconds: null,
      })

    // ⚠️ Uma tentativa de cena NÃO é avaliada pelo que o cliente manda: ela confere a
    // versão que o SERVIDOR guardou. Uma forja sem progresso gravado não tem o que conferir.
    const fabricated = await attempt({ completed: true, discoveries: ['hidden', 'visible'] })
    expect(fabricated.status).toBe(409)

    const primeiro = await gravar(
      sceneSegmentAnswers({
        sessionId: 'sessao-a',
        segmentId: 'segmento-1',
        baseSequence: 0,
        commands: [{ type: 'create' }],
      }),
    )
    expect(primeiro.status).toBe(200)
    const parcial = (await primeiro.json()) as { answers: Record<string, unknown> }
    expect(await (await attempt(parcial.answers)).json()).toMatchObject({
      attempt: { result: { passed: false } },
    })

    const segundo = await gravar(
      sceneSegmentAnswers({
        sessionId: 'sessao-a',
        segmentId: 'segmento-2',
        baseSequence: 1,
        commands: [{ type: 'connect', port: 'draw', enabled: true }],
      }),
    )
    expect(segundo.status).toBe(200)
    const completo = (await segundo.json()) as { answers: Record<string, unknown> }
    expect(
      await (await attempt({ ...completo.answers, ...explicando(block) })).json(),
    ).toMatchObject({
      attempt: { result: { passed: true, verifiedBy: 'server' } },
    })
    expect(await (await ctx.read()).json()).toMatchObject({
      sectionProgress: { sections: [{ id: section.id, status: 'completed' }] },
    })
    expect((await attempt(completo.answers, 'another-revision')).status).toBe(409)
    // A evidência é de QUEM a produziu: outra conta não herda a aprovação.
    expect(
      (
        await ctx.request(
          `${caminho}/learning-attempts`,
          'POST',
          { id: randomUUID(), revision: REVISION, answers: completo.answers, hintsUsed: 0 },
          OTHER,
        )
      ).status,
    ).not.toBe(200)
  })
  test('repeating a help request keeps one message and preserves its lesson context', async () => {
    const ctx = setup()
    const section = defaultLessonSection(
      randomUUID(),
      'Minha dúvida',
      ctx.courses.blocks.filter((b) => b.lessonId === ctx.lessonId).map((b) => b.id),
    )
    ctx.learningRepository.structures.set(ctx.lessonId, {
      revision: randomUUID(),
      sections: [section],
    })
    const body = { requestId: randomUUID(), sectionId: section.id, body: 'Não entendi.' }
    const first = await ctx.request(`/lessons/${ctx.lessonId}/section-help`, 'POST', body)
    expect(first.status).toBe(200)
    expect((await ctx.request(`/lessons/${ctx.lessonId}/section-help`, 'POST', body)).status).toBe(
      200,
    )
    const receipt = z.strictObject({ threadId: IdentityUuidSchema }).parse(await first.json()),
      read = () => ctx.request(`/teacher-threads/${receipt.threadId}?audience=adult`)
    const conversation = ConversationViewSchema.parse(await (await read()).json())
    expect(conversation.messages).toHaveLength(1)
    expect(conversation.messages[0]?.helpContext).toMatchObject({
      courseSlug: ctx.slug,
      sectionId: section.id,
      sectionTitle: section.title,
    })
    expect(
      (
        await ctx.request(`/lessons/${ctx.lessonId}/section-help`, 'POST', {
          ...body,
          body: 'Outro texto',
        })
      ).status,
    ).toBe(409)
    expect(ConversationViewSchema.parse(await (await read()).json()).messages).toHaveLength(1)
    expect(ctx.teacherThreadsRepo.messages).toHaveLength(0)
    // Lote 10: o minuto do vídeo viaja com a pergunta; fora de 0 a 86400 é recusado na borda.
    const withMinute = await ctx.request(`/lessons/${ctx.lessonId}/section-help`, 'POST', {
      requestId: randomUUID(),
      sectionId: section.id,
      body: 'No minuto 3 o personagem some.',
      videoSecond: 185,
    })
    expect(withMinute.status).toBe(200)
    const minuteThread = z
      .strictObject({ threadId: IdentityUuidSchema })
      .parse(await withMinute.json())
    // O contrato da conversa que os apps leem não muda: o minuto não aparece no helpContext.
    const minuteView = ConversationViewSchema.parse(
      await (await ctx.request(`/teacher-threads/${minuteThread.threadId}?audience=adult`)).json(),
    )
    expect(minuteView.messages.at(-1)?.helpContext).not.toHaveProperty('videoSecond')
    expect(
      (
        await ctx.request(`/lessons/${ctx.lessonId}/section-help`, 'POST', {
          requestId: randomUUID(),
          sectionId: section.id,
          body: 'Minuto inválido.',
          videoSecond: -1,
        })
      ).status,
    ).toBe(400)
  })
  test('P1-14: a criança não usa o caminho antigo da ajuda da aula (o servidor decide o destino)', async () => {
    const token = 'native-help-integration',
      ctx = setup({ internalToken: token })
    const course = ctx.courses.courses.find((course) => course.id === ctx.courseId)
    if (!course) throw new Error('Curso da fixture ausente')
    course.audience = 'kids'
    const section = defaultLessonSection(
      randomUUID(),
      'Minha dúvida',
      ctx.courses.blocks.filter((b) => b.lessonId === ctx.lessonId).map((b) => b.id),
    )
    ctx.learningRepository.structures.set(ctx.lessonId, {
      revision: randomUUID(),
      sections: [section],
    })
    // Acesso financeiro e Study atual existem; a recusa deve ser a fronteira de roteamento, não ACCESS_DENIED.
    const profileId = randomUUID()
    const headers: Record<string, string> = {
      'content-type': 'application/json',
      'x-internal-token': token,
      'x-auth-user-status': 'active',
      'x-auth-kids-context': 'student',
      'x-auth-kids-session-id': randomUUID(),
      'x-auth-user-id': profileId,
      'x-auth-account-id': USER,
    }
    const response = await ctx.app.handle(
      new Request(`http://localhost/members/lessons/${ctx.lessonId}/section-help`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ requestId: randomUUID(), sectionId: section.id, body: 'Socorro' }),
      }),
    )
    expect(response.status).toBe(403)
    expect(JSON.stringify(await response.json())).toContain('Preciso de ajuda')
    const own = await ctx.app.handle(
      new Request('http://localhost/members/teacher-threads?audience=kids', { headers }),
    )
    expect(own.status).toBe(200)
    expect(ConversationPageSchema.parse(await own.json()).threads).toHaveLength(0)
    expect(ctx.teacherThreadsRepo.messages).toHaveLength(0)
  })
  for (const kind of ['studio', 'pinta'] as const) {
    test(`${kind} experiment authoring survives the HTTP schema and never requires submission`, async () => {
      const ctx = setup({ pintaLessonModelSource: models.source })
      const experiment =
        kind === 'studio'
          ? {
              kind,
              purpose: 'experiment',
              initialProject: { formatVersion: 2, name: 'Exploração', files: { 'index.html': '' } },
            }
          : {
              kind,
              purpose: 'experiment',
              initialAsset: pintaAssetToWire(createLessonAsset('pixel-sprite', 32, 'Experimento')),
            }
      const publishExperiment = (
        candidate: typeof experiment & { chain?: string },
        blockId?: string,
      ) =>
        kind === 'pinta'
          ? models.publish(ctx.app, ctx.lessonId, { content: candidate }, {}, blockId)
          : publishBlock(ctx.app, ctx.lessonId, { content: candidate }, {}, blockId)
      const id = randomUUID()
      const created = await publishExperiment(experiment, id)
      expect(created.status).toBe(200)
      expect(
        (await readDraft(ctx.app, ctx.lessonId)).document.blocks.find((b) => b.id === id)?.content
          .purpose,
      ).toBe('experiment')
      expect((await publishExperiment({ ...experiment, chain: 'principal' })).status).toBe(400)
      expect((await publishExperiment({ ...experiment, purpose: 'unknown' })).status).toBe(400)
      // The unchanged discovery keeps its revision when another block is published.
      const learningBlock = ctx.courses.blocks.find((b) => b.id === ctx.blockId)
      if (!learningBlock) throw new Error('Missing activity')
      expect(learningBlock.contentRevision).toBe(REVISION)
      await ctx.attempt('prepare')
      expect((await ctx.request(`/lessons/${ctx.lessonId}/complete`, 'POST')).status).toBe(200)
    })
  }
  test('removed authoring endpoints cannot bypass the shared draft', async () => {
    const ctx = setup()
    for (const [path, method, body] of [
      [
        `/admin/lessons/${ctx.lessonId}`,
        'PATCH',
        { title: 'Bypass', slug: 'aula', isPublished: true },
      ],
      [
        `/admin/lessons/${ctx.lessonId}/blocks`,
        'POST',
        { content: { kind: 'rich_text', markdown: 'Bypass' } },
      ],
      [`/admin/blocks/${ctx.blockId}`, 'DELETE', undefined],
      [`/admin/lessons/${ctx.lessonId}/structure`, 'PUT', { sections: [] }],
    ] as const)
      expect((await ctx.request(path, method, body, USER, true)).status).toBe(404)
    const read = await (await ctx.read()).json()
    expect(JSON.stringify(read)).not.toContain('objective')
    expect(JSON.stringify(read)).not.toContain('intent')
  })
  test('answer keys are private, grading gates completion, retries are idempotent', async () => {
    const ctx = setup()
    const raw = await (await ctx.read()).text()
    expect(raw).not.toContain('solution')
    expect(raw).toContain('sections')
    expect((await ctx.request(`/lessons/${ctx.lessonId}/complete`, 'POST')).status).toBe(409)
    const wrong = await ctx.attempt('draw')
    expect(wrong.status).toBe(200)
    expect(await wrong.json()).toMatchObject({
      progress: { result: { passed: false }, attemptsCount: 1 },
    })
    const id = randomUUID()
    expect(await (await ctx.attempt('prepare', id)).json()).toMatchObject({
      progress: { result: { passed: true }, attemptsCount: 2 },
    })
    expect(await (await ctx.attempt('draw', id)).json()).toMatchObject({
      progress: { result: { passed: true }, attemptsCount: 2 },
    })
    expect((await ctx.request(`/lessons/${ctx.lessonId}/complete`, 'POST')).status).toBe(200)
    const block = ctx.courses.blocks.find((b) => b.id === ctx.blockId)
    if (!block) throw new Error('Missing fixture')
    block.contentRevision = 'changed'
    // An already completed lesson never becomes incomplete after an author edit.
    expect((await ctx.request(`/lessons/${ctx.lessonId}/complete`, 'POST')).status).toBe(200)
  })

  test('draft state cannot forge a pass, revisions conflict, and access is checked', async () => {
    const ctx = setup()
    const path = `/lessons/${ctx.lessonId}/blocks/${ctx.blockId}/learning-progress`
    const body = {
      revision: REVISION,
      answers: { order: ['prepare', 'draw'], passed: true },
      hintsUsed: 1,
      positionSeconds: null,
    }
    expect((await ctx.request(path, 'PUT', body)).status).toBe(200)
    expect((await ctx.request(`/lessons/${ctx.lessonId}/complete`, 'POST')).status).toBe(409)
    expect((await ctx.attempt('prepare', randomUUID(), 'obsolete')).status).toBe(409)
    expect((await ctx.request(path, 'PUT', body, OTHER)).status).toBe(403)
    expect((await ctx.request(path, 'PUT', { ...body, hintsUsed: 2 })).status).toBe(400)
    expect(
      (
        await ctx.request(
          `/admin/lessons/${ctx.lessonId}/learning-report?userId=${USER}&accountId=${USER}`,
        )
      ).status,
    ).toBe(404)
  })

  test('section authoring preserves IDs, checks coverage, and detects a stale edit', async () => {
    const ctx = setup()
    const blockIds = ctx.courses.blocks.filter((b) => b.lessonId === ctx.lessonId).map((b) => b.id)
    const section = defaultLessonSection(ctx.lessonId, 'Descubra a ordem', blockIds)
    const draft = await readDraft(ctx.app, ctx.lessonId)
    const change = { type: 'structure' as const, sections: [section] }
    const saved = await changeDraft(ctx.app, ctx.lessonId, change)
    expect(saved.status).toBe(200)
    expect((await readDraft(ctx.app, ctx.lessonId)).document.sections[0]).toMatchObject({
      id: ctx.lessonId,
      blockIds,
    })
    expect(
      (
        await draftRequest(ctx.app, ctx.lessonId, '', 'PATCH', {
          expectedRevision: draft.revision,
          operationId: randomUUID(),
          change,
        })
      ).status,
    ).toBe(409)
    expect((await publishDraft(ctx.app, ctx.lessonId)).status).toBe(200)
    expect(
      (await ctx.request(`/lessons/${ctx.lessonId}/navigation`, 'PUT', { sectionId: section.id }))
        .status,
    ).toBe(200)
    expect(await (await ctx.read()).json()).toMatchObject({
      learningProgress: { sectionId: section.id },
    })
  })

  test('help is anchored to a real accessible section and reaches the existing inbox', async () => {
    const ctx = setup()
    const response = await ctx.request(`/lessons/${ctx.lessonId}/section-help`, 'POST', {
      sectionId: ctx.lessonId,
      body: 'Não entendi a ordem.',
    })
    expect(response.status).toBe(200)
    const payload: unknown = await response.json()
    expect(payload).toMatchObject({ threadId: expect.any(String) })
    expect(
      (
        await ctx.request(`/lessons/${ctx.lessonId}/section-help`, 'POST', {
          sectionId: randomUUID(),
          body: 'Oi',
        })
      ).status,
    ).toBe(404)
  })

  test('voz para texto: o pedido de ajuda FALADO chega marcado à equipe; payload antigo vale digitado', async () => {
    const ctx = setup()
    const falado = await ctx.request(`/lessons/${ctx.lessonId}/section-help`, 'POST', {
      sectionId: ctx.lessonId,
      body: 'Não sei onde fica o bloco de pular.',
      spoken: true,
    })
    expect(falado.status).toBe(200)
    const { threadId } = (await falado.json()) as { threadId: string }
    const digitado = await ctx.request(`/lessons/${ctx.lessonId}/section-help`, 'POST', {
      sectionId: ctx.lessonId,
      body: 'E o de girar?',
    })
    expect(digitado.status).toBe(200)

    const own = await ctx.request(`/teacher-threads/${threadId}?audience=adult`)
    expect(own.status).toBe(200)
    expect(
      ConversationViewSchema.parse(await own.json()).messages.map((message) => [
        message.body,
        message.spoken,
      ]),
    ).toEqual([
      ['Não sei onde fica o bloco de pular.', true],
      ['E o de girar?', false],
    ])
    expect(ctx.teacherThreadsRepo.messages).toHaveLength(0)
    const open = await ctx.request(
      `/admin/teacher-threads/${threadId}`,
      'GET',
      undefined,
      randomUUID(),
      true,
    )
    expect(open.status).toBe(200)
    const view = (await open.json()) as { messages: Array<{ body: string; spoken: unknown }> }
    expect(view.messages.map((m) => [m.body, m.spoken])).toEqual(
      expect.arrayContaining([
        ['Não sei onde fica o bloco de pular.', true],
        ['E o de girar?', false],
      ]),
    )
  })

  test('a dúvida mostra ao professor o NOME DO CURSO, na lista e na conversa aberta', async () => {
    const ctx = setup()
    const course = ctx.courses.courses.find((c) => c.id === ctx.courseId)
    if (!course) throw new Error('Missing fixture')
    const sent = await ctx.request(`/lessons/${ctx.lessonId}/section-help`, 'POST', {
      sectionId: ctx.lessonId,
      body: 'Não entendi a ordem.',
    })
    const { threadId } = (await sent.json()) as { threadId: string }

    const list = await ctx.request('/admin/teacher-threads', 'GET', undefined, randomUUID(), true)
    expect(list.status).toBe(200)
    const rows = (await list.json()) as { threads: Array<{ id: string; courseTitle: unknown }> }
    expect(rows.threads.find((t) => t.id === threadId)?.courseTitle).toBe(course.title)

    const open = await ctx.request(
      `/admin/teacher-threads/${threadId}`,
      'GET',
      undefined,
      randomUUID(),
      true,
    )
    expect(open.status).toBe(200)
    expect(((await open.json()) as { courseTitle: unknown }).courseTitle).toBe(course.title)

    // O título é o do curso VIVO: renomear o curso vale também para a conversa antiga.
    course.title = 'Curso renomeado'
    const renamed = await ctx.request(
      `/admin/teacher-threads/${threadId}`,
      'GET',
      undefined,
      randomUUID(),
      true,
    )
    expect(((await renamed.json()) as { courseTitle: unknown }).courseTitle).toBe('Curso renomeado')
  })

  test('essential HTML must have a native server checkpoint and iframe claims do not pass it', async () => {
    const ctx = setup()
    const html: InteractiveBlock = {
      ...content,
      activity: { type: 'html', html: '<button>Experimentar</button>' },
      checkpoint: {
        prompt: 'O que a gravidade muda?',
        choices: [
          { id: 'velocity', label: 'Velocidade' },
          { id: 'color', label: 'Cor' },
        ],
        correctChoiceId: 'velocity',
        explanation: 'A gravidade altera a velocidade a cada passo.',
      },
    }
    const block = ctx.courses.blocks.find((b) => b.id === ctx.blockId)
    if (!block) throw new Error('Missing fixture')
    block.content = html
    const raw = await (await ctx.read()).text()
    expect(raw).not.toContain('correctChoiceId')
    expect(raw).not.toContain(html.checkpoint?.explanation ?? 'missing')
    const res = await ctx.request(
      `/lessons/${ctx.lessonId}/blocks/${ctx.blockId}/learning-attempts`,
      'POST',
      {
        id: randomUUID(),
        revision: REVISION,
        answers: { participated: true, passed: true, checkpoint: 'color' },
        hintsUsed: 0,
      },
    )
    expect(await res.json()).toMatchObject({
      progress: { result: { passed: false, verifiedBy: 'server' } },
    })
  })

  test('só o banco do titular recebe o mapa, separado das próprias respostas', async () => {
    const ctx = setup()
    const aula = ctx.courses.lessons.find((l) => l.id === ctx.lessonIds[1])
    const primeira = ctx.courses.lessons.find((l) => l.id === ctx.lessonId)
    const bloco = ctx.courses.blocks.find((b) => b.id === ctx.blockId)
    if (!aula || !primeira || !bloco) throw new Error('Missing fixture')
    primeira.slug = 'transformando-o-vilao-em-aliado-aula-1'
    aula.slug = 'transformando-o-vilao-em-aliado-aula-10'
    bloco.content = {
      kind: 'interactive',
      title: 'Mapa de interesses do meu filho',
      required: false,
      hints: [],
      instructions: 'Escolha até três assuntos.',
      activity: content.activity,
    }
    ctx.learningRepository.familyMapSources.set(ctx.courseId, {
      lessonId: primeira.id,
      blockId: bloco.id,
      revision: REVISION,
    })
    const bancoId = randomUUID()
    ctx.courses.blocks.push({
      id: bancoId,
      lessonId: aula.id,
      kind: 'interactive',
      content: {
        ...content,
        required: false,
        activity: { type: 'html', html: '<main data-mapa-interesses="7"></main>' },
      },
      sortOrder: 16,
      contentRevision: REVISION,
    })
    const mapa = { topics: [39, 3, 0], uses: 65 }
    const caminho = `/courses/${ctx.slug}/lessons/${aula.id}`
    const gravar = (answers: Record<string, unknown>) =>
      ctx.request(`/lessons/${primeira.id}/blocks/${bloco.id}/learning-progress`, 'PUT', {
        revision: REVISION,
        answers,
        hintsUsed: 0,
        positionSeconds: null,
      })
    const escolhas = { passo: 2, tema: 39, segundo: 3, terceiro: 0, usos: 65 }
    const respostas = { ed: 7, ...escolhas, mapa: escolhas, participated: true }
    expect((await gravar(respostas)).status).toBe(200)
    expect(await (await ctx.read()).json()).toMatchObject({
      learningProgress: { blocks: [{ blockId: bloco.id, answers: respostas }] },
    })
    expect((await gravar({ ...respostas, passo: 0, tema: 1 })).status).toBe(200)
    const res = await ctx.request(caminho)
    expect(res.status).toBe(200)
    const view = (await res.json()) as {
      blocks: { id: string; familyInterests?: unknown }[]
      learningProgress: unknown
    }
    expect(view.blocks.filter((b) => b.familyInterests).map((b) => b.id)).toEqual([bancoId])
    expect(view.blocks.find((b) => b.id === bancoId)?.familyInterests).toEqual(mapa)
    expect(JSON.stringify(view.learningProgress)).not.toContain('familyInterests')
    grantLifetime(ctx.entitlements, { userId: OTHER, courseRef: ctx.slug })
    const outra = await ctx.request(caminho, 'GET', undefined, OTHER)
    expect(outra.status).toBe(200)
    expect(await outra.text()).not.toContain('familyInterests')
  })

  test('Conheça a aula: o tema feito numa aula aparece como feito na outra, sem travar nada', async () => {
    const ctx = setup()
    const [aula1, aula2] = ctx.lessonIds
    const conheca = { kind: 'conheca' as const, tema: 'video' as const }
    const bloco1 = randomUUID()
    const bloco2 = randomUUID()
    ctx.courses.blocks.push(
      {
        id: bloco1,
        lessonId: aula1,
        kind: 'conheca',
        content: conheca,
        sortOrder: 1,
        contentRevision: REVISION,
      },
      {
        id: bloco2,
        lessonId: aula2,
        kind: 'conheca',
        content: conheca,
        sortOrder: 1,
        contentRevision: REVISION,
      },
    )
    const ler = async (aula: string) =>
      (await (await ctx.request(`/courses/${ctx.slug}/lessons/${aula}`)).json()) as {
        blocks: { id: string; conhecaJaFeito?: boolean }[]
      }
    expect((await ler(aula2)).blocks.find((b) => b.id === bloco2)?.conhecaJaFeito).toBeUndefined()
    const errado = await ctx.request(
      `/lessons/${aula1}/blocks/${bloco1}/learning-progress`,
      'PUT',
      {
        revision: REVISION,
        answers: { conheca: 'jogo' },
        hintsUsed: 0,
        positionSeconds: null,
      },
    )
    expect(errado.status).toBe(400)
    const feito = await ctx.request(`/lessons/${aula1}/blocks/${bloco1}/learning-progress`, 'PUT', {
      revision: REVISION,
      answers: { conheca: 'video' },
      hintsUsed: 0,
      positionSeconds: null,
    })
    expect(feito.status).toBe(200)
    expect((await ler(aula2)).blocks.find((b) => b.id === bloco2)?.conhecaJaFeito).toBe(true)
  })
})
