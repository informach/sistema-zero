import {
  type ActivityPlayerView,
  ActivityPlayerViewSchema,
} from '@sistemazero/core/activity-attempts'

import { sessionFetch as fetch } from '../../lib/session-fetch'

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

async function request<T>(url: string, init: RequestInit, parse: (body: unknown) => T): Promise<T> {
  let response: Response
  try {
    response = await fetch(url, {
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

const view = (body: unknown) => ActivityPlayerViewSchema.parse(body)
const operationId = () => crypto.randomUUID()

export type SavedProject = Readonly<{ revision: number; sha256: string; text: string }>
export type LoadedProject = Readonly<{ revision: number; project: unknown; text: string }>

/**
 * Chamadas do player ao BFF do app (`base`, ex.: `/api/bibliotecas`). Cada comando sorteia o
 * próprio `operationId`, menos salvar: quem chama repete o MESMO salvamento (queda de rede) com o
 * mesmo id, e o Members devolve a revisão já gravada em vez de conflito.
 */
export function createActivityPlayerApi(base: string) {
  const attempt = (id: string) => `${base}/tentativas/${id}`
  const post = (url: string, body: unknown) =>
    request(url, { method: 'POST', body: JSON.stringify(body) }, view)
  return {
    get: (attemptId: string) => request(attempt(attemptId), { method: 'GET' }, view),
    pause: (attemptId: string, expectedVersion: number) =>
      post(`${attempt(attemptId)}/pause`, { operationId: operationId(), expectedVersion }),
    resume: (attemptId: string, expectedVersion: number) =>
      post(`${attempt(attemptId)}/resume`, { operationId: operationId(), expectedVersion }),
    restart: (attemptId: string, expectedVersion: number) =>
      post(`${attempt(attemptId)}/restarts`, {
        operationId: operationId(),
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
      post(`${attempt(attemptId)}/complete`, { operationId: operationId(), expectedVersion }),
    loadProject: (attemptId: string, stepId: string) =>
      request(`${attempt(attemptId)}/projetos/${stepId}`, { method: 'GET' }, (body) => {
        const value = body as { revision?: unknown; project?: unknown; text?: unknown }
        if (typeof value.revision !== 'number' || typeof value.text !== 'string')
          throw new ActivityRequestError(503, 'UNAVAILABLE', FALLBACK)
        return {
          revision: value.revision,
          project: value.project,
          text: value.text,
        } as LoadedProject
      }),
    saveProject: (
      attemptId: string,
      stepId: string,
      expectedRevision: number,
      project: unknown,
      saveOperationId: string = operationId(),
    ) =>
      request(
        `${attempt(attemptId)}/projetos/${stepId}`,
        {
          method: 'POST',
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
          return {
            revision: value.revision,
            sha256: value.sha256,
            text: value.text,
          } as SavedProject
        },
      ),
    materialUrl: (attemptId: string, materialId: string) =>
      `${attempt(attemptId)}/materiais/${encodeURIComponent(materialId)}`,
  }
}
export type ActivityPlayerApi = ReturnType<typeof createActivityPlayerApi>
export type { ActivityPlayerView }
