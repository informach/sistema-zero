import type {
  ActivityMeasurement,
  ActivityPlayerView,
  RecordActivityInteractionCommand,
  SubmitActivityInteractionsCommand,
} from '@sistemazero/core/activity-attempts'
import { ActivityAttemptCardSchema } from '@sistemazero/core/activity-attempts/card'
import type { GuardianActivityDemo } from '@sistemazero/core/activity-guidance'
import { z } from 'zod'
import { demoResumeUrl, takeDocumentRead } from '../../lib/demo-resume'
import { checkSessionResponse, sessionFetch as fetch } from '../../lib/session-fetch'

/** Falha que a tela mostra como veio do BFF (mensagem já em português). */
export class ActivityRequestError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message)
  }
}

const FALLBACK = 'Não deu para falar com a atividade agora. Tente de novo.'

async function request<T>(
  url: string,
  init: RequestInit,
  parse: (body: unknown) => T | Promise<T>,
  early?: Promise<Response | null>,
): Promise<T> {
  let response: Response
  try {
    const read = early ? await early : null
    init.signal?.throwIfAborted()
    response = read
      ? await checkSessionResponse(read)
      : await fetch(url, {
          ...init,
          headers: { 'content-type': 'application/json', ...(init.headers ?? {}) },
          cache: 'no-store',
        })
  } catch {
    throw new ActivityRequestError(
      0,
      'NETWORK',
      'Sem conexão. Seu trabalho continua aqui; tente de novo.',
    )
  }
  const body = (await response.json().catch(() => null)) as unknown
  if (!response.ok) {
    const error = (body as { error?: { code?: unknown; message?: unknown } } | null)?.error
    throw new ActivityRequestError(
      response.status,
      typeof error?.code === 'string' ? error.code : 'UNAVAILABLE',
      typeof error?.message === 'string' ? error.message : FALLBACK,
    )
  }
  return parse(body)
}

// A tela do mapa só lê cartões. Ao abrir uma partida, carregar o validador
// completo em paralelo ao primeiro pedido, inclusive na retomada.
async function requestView(url: string, init: RequestInit): Promise<ActivityPlayerView> {
  return parseActivityView(request(url, init, (value) => value))
}

/** A abertura já devolve a visão atual. Validar como na retomada, sem uma segunda leitura. */
export async function parseActivityView(response: Promise<unknown>): Promise<ActivityPlayerView> {
  const [body, { ActivityPlayerViewSchema }] = await Promise.all([
    response,
    import('@sistemazero/core/activity-attempts'),
  ])
  return ActivityPlayerViewSchema.parse(body)
}
/** Da ficha, só o que diz se a atividade tem outra forma e se ela pode começar agora. */
const FormasDaFichaSchema = z.object({
  current: z.boolean(),
  withdrawn: z.boolean(),
  variants: z.array(z.object({ id: z.string() })),
  libraryAccess: z.object({ libraryLicenseId: z.string() }).nullable(),
})
const operationId = () => crypto.randomUUID()

export type SavedProject = Readonly<{ revision: number; sha256: string; text: string }>
export type LoadedProject = Readonly<{ revision: number; project: unknown; text: string }>

/** Projeto de uma etapa (da tentativa ou da demonstração): o BFF devolve o texto conferido. */
function loadProjectAt(url: string, headers: Record<string, string> = {}) {
  return request(url, { method: 'GET', headers }, (body) => {
    const value = body as { revision?: unknown; project?: unknown; text?: unknown }
    if (typeof value.revision !== 'number' || typeof value.text !== 'string')
      throw new ActivityRequestError(503, 'UNAVAILABLE', FALLBACK)
    return { revision: value.revision, project: value.project, text: value.text } as LoadedProject
  })
}

/** Salva com a revisão esperada; repetir o MESMO salvamento usa o mesmo `operationId`. */
function saveProjectAt(
  url: string,
  expectedRevision: number,
  project: unknown,
  saveOperationId: string,
  headers: Record<string, string> = {},
) {
  return request(
    url,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({ operationId: saveOperationId, expectedRevision, project }),
    },
    (body) => {
      const value = body as { revision?: unknown; sha256?: unknown; text?: unknown }
      if (
        typeof value.revision !== 'number' ||
        typeof value.sha256 !== 'string' ||
        typeof value.text !== 'string'
      )
        throw new ActivityRequestError(503, 'UNAVAILABLE', FALLBACK)
      return { revision: value.revision, sha256: value.sha256, text: value.text } as SavedProject
    },
  )
}

/**
 * O Members pode ter gravado antes de o BFF devolver 503. Só para comandos com recibo de
 * operação. Cada envio passa pela autorização, mesmo quando o primeiro já foi gravado.
 */
export async function retryActivityWrite<T>(
  send: () => Promise<T>,
  signal?: AbortSignal,
): Promise<T> {
  try {
    return await send()
  } catch (error) {
    if (
      !(error instanceof ActivityRequestError) ||
      error.status !== 503 ||
      error.code !== 'ACTIVITY_UNAVAILABLE'
    )
      throw error
    signal?.throwIfAborted()
    await new Promise((resolve) => setTimeout(resolve, 1000))
    signal?.throwIfAborted()
    return send()
  }
}

// A tela pode mudar durante a espera. O recibo exige os mesmos dados e o mesmo operationId.
function postWithReceipt(
  url: string,
  command: { operationId: string; expectedVersion: number },
  signal?: AbortSignal,
) {
  const body = JSON.stringify(command)
  return retryActivityWrite(() => requestView(url, { method: 'POST', body }), signal)
}

export function createActivityPlayerApi(base: string) {
  const attempt = (id: string) => `${base}/tentativas/${id}`
  const post = (url: string, body: unknown) =>
    requestView(url, { method: 'POST', body: JSON.stringify(body) })
  return {
    get: (attemptId: string, signal?: AbortSignal) =>
      requestView(attempt(attemptId), { method: 'GET', signal }),
    /** As formas da atividade nesta edição. */
    sheet: (activityId: string, revisionId: string) =>
      request(`${base}/fichas/${activityId}/${revisionId}`, { method: 'GET' }, (body) =>
        FormasDaFichaSchema.parse(body),
      ),
    /** A tentativa aberta e a última entrega de cada forma, da mais nova para a mais antiga. */
    history: (activityId: string) =>
      request(
        `${base}/tentativas?activityId=${activityId}&history=true`,
        { method: 'GET' },
        (body) => ActivityAttemptCardSchema.array().parse(body),
      ),
    /** Começa a forma pedida. O servidor recusa se houver outra tentativa aberta da atividade. */
    start: (input: Readonly<{ revisionId: string; variantId: string; libraryLicenseId: string }>) =>
      post(`${base}/tentativas`, {
        operationId: operationId(),
        revisionId: input.revisionId,
        variantId: input.variantId,
        origin: { kind: 'family_library', libraryLicenseId: input.libraryLicenseId },
      }),
    pause: (attemptId: string, expectedVersion: number) =>
      post(`${attempt(attemptId)}/pause`, { operationId: operationId(), expectedVersion }),
    resume: (attemptId: string, expectedVersion: number) =>
      post(`${attempt(attemptId)}/resume`, { operationId: operationId(), expectedVersion }),
    restart: (attemptId: string, expectedVersion: number, restartId: string = operationId()) =>
      post(`${attempt(attemptId)}/restarts`, {
        operationId: restartId,
        expectedVersion,
        reason: 'learner_restart',
      }),
    verify: (attemptId: string, stepId: string, saved: SavedProject) =>
      post(`${attempt(attemptId)}/verifications`, {
        operationId: operationId(),
        stepId,
        revision: saved.revision,
        project: JSON.parse(saved.text) as unknown,
      }),
    declare: (
      attemptId: string,
      input: Readonly<{
        stepId: string
        criterionId: string | null
        projectRevision: number | null
        statement: string
        withSupport: boolean
      }>,
    ) =>
      post(`${attempt(attemptId)}/participation-records`, { operationId: operationId(), ...input }),
    complete: (attemptId: string, expectedVersion: number) =>
      postWithReceipt(`${attempt(attemptId)}/complete`, {
        operationId: operationId(),
        expectedVersion,
      }),
    interact: (attemptId: string, input: RecordActivityInteractionCommand, signal?: AbortSignal) =>
      postWithReceipt(`${attempt(attemptId)}/interactions`, input, signal),
    /** A entrega da prova: várias respostas num pedido só (todas ou nenhuma). */
    submitAll: (attemptId: string, input: SubmitActivityInteractionsCommand) =>
      postWithReceipt(`${attempt(attemptId)}/interactions`, input),
    loadProject: (attemptId: string, stepId: string) =>
      loadProjectAt(`${attempt(attemptId)}/projetos/${stepId}`),
    saveProject: (
      attemptId: string,
      stepId: string,
      expectedRevision: number,
      project: unknown,
      saveOperationId: string = operationId(),
    ) =>
      saveProjectAt(
        `${attempt(attemptId)}/projetos/${stepId}`,
        expectedRevision,
        project,
        saveOperationId,
      ),
    /**
     * Medição agregada do Jogo de Treino (sem perfil no servidor): sem resposta útil e sem erro na
     * tela. `keepalive` deixa o último lote sair quando a página fecha.
     */
    measure: (
      attemptId: string,
      items: readonly ActivityMeasurement[],
      options: Readonly<{ keepalive?: boolean }> = {},
    ): Promise<boolean> =>
      fetch(`${attempt(attemptId)}/measurements`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ items }),
        cache: 'no-store',
        ...(options.keepalive ? { keepalive: true } : {}),
      }).then(
        (response) => response.ok,
        () => false,
      ),
    materialUrl: (attemptId: string, materialId: string) =>
      `${attempt(attemptId)}/materiais/${encodeURIComponent(materialId)}`,
  }
}
export type ActivityPlayerApi = ReturnType<typeof createActivityPlayerApi>

// A única resposta que permite criar sem carregar o contrato do conteúdo.
// O objeto é estrito: campo extra, ausência de demo e qualquer valor não nulo
// passam obrigatoriamente pelo validador completo da retomada.
const EmptyDemoSchema = z.strictObject({ demo: z.null() })

/**
 * "Experimentar como adulto" no Família (`base`, ex.: `/api/familia/children/<id>/bibliotecas`):
 * a demonstração do responsável, que nunca vira tentativa nem conclusão da criança. Mesmo
 * salvamento com revisão esperada e mesmos materiais do player. Toda chamada leva a conta que
 * abriu a página (`x-sz-viewer`): o BFF recusa se a sessão mudou noutra aba.
 */
export function createGuardianDemoApi(base: string, viewerId: string) {
  const demos = `${base}/demonstracoes`
  const demo = (id: string) => `${demos}/${id}`
  const viewer = { 'x-sz-viewer': viewerId }
  const parse = async (body: unknown): Promise<GuardianActivityDemo> => {
    const { SimulatorDemoSchema } = await import('@sistemazero/core/activity-guidance/simulator')
    const direct = SimulatorDemoSchema.safeParse(body)
    if (direct.success) return direct.data
    const { GuardianActivityDemoSchema } = await import('@sistemazero/core/activity-guidance')
    return GuardianActivityDemoSchema.parse(body)
  }
  return {
    // A consulta só informa se há uma demonstração. É a tela ainda ativa que
    // decide iniciar uma operação quando recebe explicitamente { demo: null }.
    async resume(
      revisionId: string,
      variantId: string | null,
      signal: AbortSignal,
      onInteractive?: () => void,
    ) {
      const url = demoResumeUrl(demos, revisionId, variantId)
      const raw = await request(
        url,
        { method: 'GET', headers: viewer, signal },
        (value) => value,
        takeDocumentRead(url, viewerId, signal),
      )
      const empty = EmptyDemoSchema.safeParse(raw)
      if (empty.success) return empty.data
      // Só uma pista para baixar os controles. A validação completa continua
      // obrigatória antes de exibir qualquer dado ou decidir abrir um trabalho.
      const hint = raw as { demo?: { content?: { modality?: unknown } } } | null
      if (!signal.aborted && hint?.demo?.content?.modality === 'interactive') onInteractive?.()
      const { ResumeSimulatorDemoSchema } = await import(
        '@sistemazero/core/activity-guidance/simulator'
      )
      const direct = ResumeSimulatorDemoSchema.safeParse(raw)
      if (direct.success) return direct.data
      const { ResumeGuardianDemoResultSchema } = await import('@sistemazero/core/activity-guidance')
      return ResumeGuardianDemoResultSchema.parse(raw)
    },
    async open(
      revisionId: string,
      variantId: string | null,
      isCurrent: () => boolean,
      signal: AbortSignal,
    ) {
      signal.throwIfAborted()
      if (!isCurrent()) throw new ActivityRequestError(409, 'SESSION_CHANGED', FALLBACK)
      // Compatibilidade com o BFF anterior. Repetir a mesma operação
      // permite recuperar a resposta sem criar outro trabalho para o responsável.
      const body = JSON.stringify({ operationId: operationId(), revisionId, variantId })
      // O contrato completo só será necessário na resposta. Carregá-lo durante a gravação.
      const send = async () => {
        const [raw] = await Promise.all([
          request(demos, { method: 'POST', headers: viewer, body, signal }, (value) => value),
          import('@sistemazero/core/activity-guidance/simulator'),
        ])
        return parse(raw)
      }
      try {
        return await send()
      } catch (error) {
        if (
          !(error instanceof ActivityRequestError) ||
          error.status !== 503 ||
          error.code !== 'ACTIVITY_UNAVAILABLE' ||
          !isCurrent()
        )
          throw error
        await new Promise((resolve) => setTimeout(resolve, 450))
        if (!isCurrent()) throw error
        return send()
      }
    },
    get: (demoId: string, signal?: AbortSignal) =>
      request(demo(demoId), { method: 'GET', headers: viewer, signal }, parse),
    loadProject: (demoId: string, stepId: string) =>
      loadProjectAt(`${demo(demoId)}/projetos/${stepId}`, viewer),
    saveProject: (
      demoId: string,
      stepId: string,
      expectedRevision: number,
      project: unknown,
      saveOperationId: string,
    ) =>
      saveProjectAt(
        `${demo(demoId)}/projetos/${stepId}`,
        expectedRevision,
        project,
        saveOperationId,
        viewer,
      ),
    /** O material da etapa (com o cabeçalho da conta, por isso não é um link). */
    material: async (demoId: string, materialId: string): Promise<Blob> => {
      let response: Response
      try {
        response = await fetch(`${demo(demoId)}/materiais/${encodeURIComponent(materialId)}`, {
          headers: viewer,
          cache: 'no-store',
        })
      } catch {
        throw new ActivityRequestError(0, 'NETWORK', 'Sem conexão. Tente de novo.')
      }
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: { code?: unknown; message?: unknown }
        } | null
        throw new ActivityRequestError(
          response.status,
          typeof body?.error?.code === 'string' ? body.error.code : 'UNAVAILABLE',
          typeof body?.error?.message === 'string' ? body.error.message : FALLBACK,
        )
      }
      return response.blob()
    },
  }
}
export type GuardianDemoApi = ReturnType<typeof createGuardianDemoApi>
export type { ActivityPlayerView, GuardianActivityDemo }
