import { setTimeout as delay } from 'node:timers/promises'
import { isLearningAnswers, SectionProjectLiveContextSchema } from '@sistemazero/core/learning'
import {
  LessonInvestigationInputSchema,
  LessonInvestigationSavedSchema,
  LessonInvestigationsSchema,
  RecentLessonInvestigationsSchema,
} from '@sistemazero/core/learning/lesson-learner-investigations'
import {
  LessonLearnerNoteInputSchema,
  LessonLearnerNoteSavedSchema,
  LessonLearnerNotesSchema,
} from '@sistemazero/core/learning/lesson-learner-notes'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { isReadonlyImpersonation } from '../lib/act'
import type { CallOpts, GatewayResponse } from '../server/gateway'
import type { SessionModule } from '../server/session'

const invalidInput = () =>
  NextResponse.json(
    { error: { code: 'VALIDATION_ERROR', message: 'Os dados enviados são inválidos.' } },
    { status: 400 },
  )

const learningFields = {
  revision: z.string().min(1).max(32),
  answers: z.custom<import('@sistemazero/core/learning').LearningAnswers>(isLearningAnswers),
  hintsUsed: z.number().int().min(0).max(10),
}
/**
 * Os corpos que as rotas da aula aceitam (o player da família e, no C2, o do tablet da escola, em
 * `school-learning.ts`). O Members confere de novo; aqui só a forma e o tamanho.
 */
export const learningSchemas = {
  'studio-submission': z.strictObject({
    operationId: z.uuid(),
    revision: z.string().min(1).max(256),
    project: z.unknown(),
    message: z.string().max(1000).optional(),
    messageSpoken: z.boolean().optional(),
    fingerprint: z
      .string()
      .regex(/^v[12]:[a-f0-9]{64}$/)
      .optional(),
  }),
  'pinta-submission': z.strictObject({
    operationId: z.uuid(),
    revision: z.string().min(1).max(256),
    asset: z.unknown(),
    message: z.string().max(1000).optional(),
    messageSpoken: z.boolean().optional(),
    fingerprint: z
      .string()
      .regex(/^v1:[a-f0-9]{64}$/)
      .optional(),
  }),
  'pensa-submission': z.strictObject({
    operationId: z.uuid(),
    revision: z.string().min(1).max(256),
    board: z.unknown(),
    message: z.string().max(1000).optional(),
    messageSpoken: z.boolean().optional(),
    fingerprint: z
      .string()
      .regex(/^v1:[a-f0-9]{64}$/)
      .optional(),
  }),
  'molda-submission': z.strictObject({
    operationId: z.uuid(),
    revision: z.string().min(1).max(256),
    scene: z.unknown(),
    message: z.string().max(1000).optional(),
    messageSpoken: z.boolean().optional(),
    fingerprint: z
      .string()
      .regex(/^v1:[a-f0-9]{64}$/)
      .optional(),
  }),
  'project-check': z
    .object({
      revision: z.uuid(),
      project: z.unknown(),
      liveContext: SectionProjectLiveContextSchema.optional(),
    })
    .strict(),
  'action-check': z.object({ revision: z.uuid(), operationId: z.uuid() }).strict(),
  // A criança abriu a parte: o executor já liga o contêiner dela (23/11/2026).
  'project-check-warm': z.object({ revision: z.uuid() }).strict(),
  navigation: z.object({ sectionId: z.uuid(), opening: z.boolean().optional() }).strict(),
  'section-help': z
    .object({
      sectionId: z.uuid(),
      body: z.string().trim().min(1).max(8000),
      requestId: z.uuid().optional(),
      // O texto veio da fala transcrita (botão "Falar" do Kids): a equipe vê o chip "falado".
      spoken: z.boolean().optional(),
      // O segundo do vídeo da parte quando a pessoa perguntou (a triagem agrupa por minuto).
      videoSecond: z.number().int().min(0).max(86400).optional(),
    })
    .strict(),
  'learning-progress': z
    .object({ ...learningFields, positionSeconds: z.number().int().min(0).max(86400).nullable() })
    .strict(),
  'learning-attempts': z.object({ ...learningFields, id: z.uuid() }).strict(),
  'quiz-attempts': z.strictObject({
    operationId: z.uuid(),
    revision: z.string().min(1).max(256),
    questionId: z.string().min(1).max(64).optional(),
    answers: z
      .record(z.string().min(1).max(64), z.array(z.string().min(1).max(64)).max(20))
      .refine((answers) => Object.keys(answers).length <= 100),
    explanation: z.string().max(600).optional(),
  }),
}
export type LearningBodyEndpoint = keyof typeof learningSchemas

export function createLearningRoutes({
  session,
  gateway,
}: {
  session: Pick<SessionModule, 'getSession'>
  gateway: { gatewayFetch: (path: string, opts: CallOpts) => Promise<GatewayResponse> }
}) {
  async function authorizeViewer(req: Request, write: boolean): Promise<NextResponse | null> {
    const user = await session.getSession()
    if (!user)
      return NextResponse.json(
        { error: { code: 'UNAUTHORIZED', message: 'Sessão expirada.' } },
        { status: 401 },
      )
    if (write && isReadonlyImpersonation(user))
      return NextResponse.json(
        {
          error: {
            code: 'IMPERSONATION_READONLY',
            message: 'Sessão de suporte é somente-leitura.',
          },
        },
        { status: 403 },
      )
    if (user.status !== 'active')
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'Conta inativa.' } },
        { status: 403 },
      )
    if (req.headers.get('x-sz-viewer') !== user.id)
      return NextResponse.json(
        {
          error: {
            code: 'VIEWER_CHANGED',
            message: 'O perfil mudou. Abra esta página de novo para continuar no perfil atual.',
          },
        },
        { status: 409 },
      )
    return null
  }
  // Uma decisão pode vencer enquanto o banco confirma a auditoria. Só a leitura
  // e a abertura idempotente da aula admitem uma nova conferência. O Members
  // mantém a posição de uma navegação mais recente quando recebe opening=true.
  async function lessonEntry(req: Request, path: string, opts: CallOpts) {
    const deadline = performance.now() + 8000
    const first = await gateway.gatewayFetch(path, opts)
    if (
      first.status !== 503 ||
      first.retryAfter ||
      req.signal.aborted ||
      !z
        .object({ error: z.object({ code: z.literal('LEARNING_IDENTITY_UNAVAILABLE') }) })
        .safeParse(first.body).success ||
      deadline - performance.now() < 1200
    )
      return first
    await delay(150, undefined, { signal: req.signal }).catch(() => undefined)
    if (req.signal.aborted) return first
    const denied = await authorizeViewer(req, opts.method !== 'GET')
    if (denied) return denied
    const remaining = Math.floor(deadline - performance.now())
    if (remaining < 1000 || req.signal.aborted) return first
    return gateway.gatewayFetch(path, { ...opts, timeoutMs: Math.min(remaining, 3000) })
  }

  function learningHandler(endpoint: keyof typeof learningSchemas, method: 'POST' | 'PUT') {
    return async (
      req: Request,
      ctx: { params: Promise<{ lessonId: string; blockId?: string; sectionId?: string }> },
    ) => {
      const denied = await authorizeViewer(req, true)
      if (denied) return denied
      const params = await ctx.params
      const needsSection =
        endpoint === 'project-check' ||
        endpoint === 'action-check' ||
        endpoint === 'project-check-warm'
      const needsBlock =
        endpoint === 'learning-progress' ||
        endpoint === 'learning-attempts' ||
        endpoint === 'quiz-attempts' ||
        endpoint.endsWith('-submission')
      if (
        !z.uuid().safeParse(params.lessonId).success ||
        (needsSection && !z.uuid().safeParse(params.sectionId).success) ||
        (needsBlock && !z.uuid().safeParse(params.blockId).success)
      )
        return invalidInput()
      const raw = await req.text()
      if (
        new TextEncoder().encode(raw).length >
        (needsSection || endpoint.endsWith('-submission') ? 2 * 1024 * 1024 : 64000)
      )
        return NextResponse.json(
          { error: { code: 'PAYLOAD_TOO_LARGE', message: 'Respostas excedem o limite.' } },
          { status: 413 },
        )
      let input: unknown
      try {
        input = JSON.parse(raw)
      } catch {
        return invalidInput()
      }
      const parsed = learningSchemas[endpoint].safeParse(input)
      if (!parsed.success) return invalidInput()
      const blockPath = needsBlock
        ? `/blocks/${encodeURIComponent(params.blockId ?? '')}`
        : needsSection
          ? `/sections/${encodeURIComponent(params.sectionId ?? '')}`
          : ''
      const leaf = endpoint === 'project-check-warm' ? 'project-check/warm' : endpoint
      const path = `/members/lessons/${encodeURIComponent(params.lessonId)}${blockPath}/${leaf}`
      const opts: CallOpts = {
        method,
        body: parsed.data,
        // O "Verificar" com objetivos que RODAM o jogo espera o executor (o gateway dá 160 s).
        ...(endpoint === 'project-check' ? { timeoutMs: 165_000 } : {}),
        signal: req.signal,
      }
      const response =
        endpoint === 'navigation' && 'opening' in parsed.data && parsed.data.opening === true
          ? await lessonEntry(req, path, opts)
          : await gateway.gatewayFetch(path, opts)
      if (response instanceof NextResponse) return response
      const { status, body } = response
      return NextResponse.json(
        body ??
          (status === 200
            ? { error: { code: 'UPSTREAM_ERROR', message: 'A operação não foi confirmada.' } }
            : { ok: false }),
        {
          status: body == null && status === 200 ? 502 : status,
          headers: { 'Cache-Control': 'private, no-store' },
        },
      )
    }
  }
  const learningNavigation = { POST: learningHandler('navigation', 'PUT') }
  const learningProgress = { POST: learningHandler('learning-progress', 'PUT') }
  const learningAttempt = { POST: learningHandler('learning-attempts', 'POST') }
  const learningHelp = { POST: learningHandler('section-help', 'POST') }

  const learningProjectCheck = { POST: learningHandler('project-check', 'POST') }
  /**
   * O que a criança conta na aula (11/12/2026): ler os registros da aula e gravar um. O Members
   * confere a aula e o perfil da sessão; aqui só a forma, o tamanho e a resposta (uma resposta fora
   * do contrato vira 502, nunca "guardado").
   */
  async function learnerNotes(
    req: Request,
    ctx: { params: Promise<{ lessonId: string }> },
    method: 'GET' | 'PUT',
  ) {
    const denied = await authorizeViewer(req, method === 'PUT')
    if (denied) return denied
    const { lessonId } = await ctx.params
    if (!z.uuid().safeParse(lessonId).success) return invalidInput()
    let body: unknown
    if (method === 'PUT') {
      const raw = await req.text()
      if (new TextEncoder().encode(raw).length > 4096)
        return NextResponse.json(
          { error: { code: 'PAYLOAD_TOO_LARGE', message: 'O texto passou do limite.' } },
          { status: 413 },
        )
      try {
        const parsed = LessonLearnerNoteInputSchema.safeParse(JSON.parse(raw))
        if (!parsed.success) return invalidInput()
        body = parsed.data
      } catch {
        return invalidInput()
      }
    }
    const result = await gateway.gatewayFetch(
      `/members/lessons/${encodeURIComponent(lessonId)}/learner-notes`,
      method === 'PUT' ? { method, body, signal: req.signal } : { method, signal: req.signal },
    )
    const headers = { 'Cache-Control': 'private, no-store' }
    if (result.status !== 200)
      return NextResponse.json(
        result.body ?? {
          error: { code: 'UPSTREAM_ERROR', message: 'Não foi possível guardar agora.' },
        },
        { status: result.status, headers },
      )
    const valid =
      method === 'PUT'
        ? LessonLearnerNoteSavedSchema.safeParse(result.body)
        : LessonLearnerNotesSchema.safeParse(result.body)
    if (!valid.success || ('lessonId' in valid.data && valid.data.lessonId !== lessonId))
      return NextResponse.json(
        { error: { code: 'UPSTREAM_ERROR', message: 'A operação não foi confirmada.' } },
        { status: 502, headers },
      )
    return NextResponse.json(valid.data, { headers })
  }
  /** Teto do corpo de um teste do diário (seis campos de até 280 caracteres e a data). */
  const INVESTIGATION_BODY_MAX = 8192
  /**
   * O diário de testes do Inventor (11/12/2026): ler os testes da aula, gravar um pelo id da tela e
   * ler os recentes do perfil todo. Mesmas regras dos registros da aula: o Members confere a aula
   * e o perfil da sessão; aqui só a forma, o tamanho e a resposta (fora do contrato vira 502).
   */
  async function learnerInvestigations(
    req: Request,
    params: { lessonId?: string; investigationId?: string },
    method: 'GET' | 'PUT',
  ) {
    const denied = await authorizeViewer(req, method === 'PUT')
    if (denied) return denied
    const { lessonId, investigationId } = params
    if (
      (lessonId !== undefined && !z.uuid().safeParse(lessonId).success) ||
      (method === 'PUT' && !z.uuid().safeParse(investigationId).success)
    )
      return invalidInput()
    let body: unknown
    if (method === 'PUT') {
      const raw = await req.text()
      if (new TextEncoder().encode(raw).length > INVESTIGATION_BODY_MAX)
        return NextResponse.json(
          { error: { code: 'PAYLOAD_TOO_LARGE', message: 'O teste passou do limite.' } },
          { status: 413 },
        )
      try {
        const parsed = LessonInvestigationInputSchema.safeParse(JSON.parse(raw))
        if (!parsed.success) return invalidInput()
        body = parsed.data
      } catch {
        return invalidInput()
      }
    }
    const path =
      lessonId === undefined
        ? '/members/learner-investigations/recent'
        : `/members/lessons/${encodeURIComponent(lessonId)}/investigations${
            method === 'PUT' ? `/${encodeURIComponent(investigationId ?? '')}` : ''
          }`
    const result = await gateway.gatewayFetch(
      path,
      method === 'PUT' ? { method, body, signal: req.signal } : { method, signal: req.signal },
    )
    const headers = { 'Cache-Control': 'private, no-store' }
    if (result.status !== 200)
      return NextResponse.json(
        result.body ?? {
          error: { code: 'UPSTREAM_ERROR', message: 'Não foi possível guardar agora.' },
        },
        { status: result.status, headers },
      )
    const confirmed = (() => {
      if (lessonId === undefined) {
        const parsed = RecentLessonInvestigationsSchema.safeParse(result.body)
        return parsed.success ? parsed.data : null
      }
      if (method === 'PUT') {
        const parsed = LessonInvestigationSavedSchema.safeParse(result.body)
        return parsed.success &&
          parsed.data.investigation.id === investigationId &&
          parsed.data.investigation.lessonId === lessonId
          ? parsed.data
          : null
      }
      const parsed = LessonInvestigationsSchema.safeParse(result.body)
      return parsed.success &&
        parsed.data.lessonId === lessonId &&
        parsed.data.investigations.every((item) => item.lessonId === lessonId)
        ? parsed.data
        : null
    })()
    if (!confirmed)
      return NextResponse.json(
        { error: { code: 'UPSTREAM_ERROR', message: 'A operação não foi confirmada.' } },
        { status: 502, headers },
      )
    return NextResponse.json(confirmed, { headers })
  }
  const learningProjectCheckWarm = { POST: learningHandler('project-check-warm', 'POST') }
  return {
    learningResume: {
      GET: async (req: Request, ctx: { params: Promise<{ slug: string; lessonId: string }> }) => {
        const denied = await authorizeViewer(req, false)
        if (denied) return denied
        const { slug, lessonId } = await ctx.params
        if (
          !z.uuid().safeParse(lessonId).success ||
          !z.string().min(1).max(200).safeParse(slug).success
        )
          return invalidInput()
        // O Members mantém as regras de público, matrícula, perfil e trava da aula.
        const response = await lessonEntry(
          req,
          `/members/courses/${encodeURIComponent(slug)}/lessons/${encodeURIComponent(lessonId)}`,
          { method: 'GET', signal: req.signal },
        )
        if (response instanceof NextResponse) return response
        const { status, body } = response
        return NextResponse.json(
          body ?? {
            error: { code: 'UPSTREAM_ERROR', message: 'Não foi possível recuperar a aula.' },
          },
          {
            status: body == null && status === 200 ? 502 : status,
            headers: { 'Cache-Control': 'private, no-store' },
          },
        )
      },
    },
    learningNavigation,
    learningProgress,
    learningAttempt,
    learningHelp,
    learningProjectCheck,
    learningProjectCheckWarm,
    learningActionCheck: { POST: learningHandler('action-check', 'POST') },
    learningNotes: {
      GET: (req: Request, ctx: { params: Promise<{ lessonId: string }> }) =>
        learnerNotes(req, ctx, 'GET'),
      PUT: (req: Request, ctx: { params: Promise<{ lessonId: string }> }) =>
        learnerNotes(req, ctx, 'PUT'),
    },
    learningInvestigations: {
      GET: async (req: Request, ctx: { params: Promise<{ lessonId: string }> }) =>
        learnerInvestigations(req, await ctx.params, 'GET'),
    },
    learningInvestigation: {
      PUT: async (
        req: Request,
        ctx: { params: Promise<{ lessonId: string; investigationId: string }> },
      ) => learnerInvestigations(req, await ctx.params, 'PUT'),
    },
    learnerInvestigationsRecent: {
      GET: (req: Request) => learnerInvestigations(req, {}, 'GET'),
    },
    quizAttempts: { POST: learningHandler('quiz-attempts', 'POST') },
    studioSubmit: { POST: learningHandler('studio-submission', 'POST') },
    pintaSubmit: { POST: learningHandler('pinta-submission', 'POST') },
    moldaSubmit: { POST: learningHandler('molda-submission', 'POST') },
    pensaSubmit: { POST: learningHandler('pensa-submission', 'POST') },
    pensaSubmissionGet: {
      GET: async (
        req: Request,
        ctx: { params: Promise<{ lessonId: string; blockId: string }> },
      ) => {
        const denied = await authorizeViewer(req, false)
        if (denied) return denied
        const { lessonId, blockId } = await ctx.params
        if (!z.uuid().safeParse(lessonId).success || !z.uuid().safeParse(blockId).success)
          return invalidInput()
        const { status, body } = await gateway.gatewayFetch(
          `/members/lessons/${encodeURIComponent(lessonId)}/blocks/${encodeURIComponent(blockId)}/pensa-submission`,
          { method: 'GET' },
        )
        if (status === 200 && (!body || typeof body !== 'object' || !('board' in body)))
          return NextResponse.json(
            {
              error: {
                code: 'INVALID_UPSTREAM_RESPONSE',
                message: 'Não foi possível conferir seu envio.',
              },
            },
            { status: 502 },
          )
        return NextResponse.json(body, {
          status,
          headers: { 'Cache-Control': 'private, no-store' },
        })
      },
    },
  }
}
