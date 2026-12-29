import type {
  AiAttempt,
  AiCompleteFailure,
  AiCompleteRequest,
  AiCompleteSuccess,
  AiErrorKind,
} from '@sistemazero/ai-contracts'

/**
 * Dublês do serviço de IA (@sistemazero/ai) visto pelo `fetch` global: o BFF fala com ele pelo
 * gateway (`GATEWAY_URL=http://gateway.test` no setup-env), em `/ai/internal/*`. Os testes trocam
 * a resposta do fornecedor pela resposta do serviço (`AiCompleteResult`), sempre com HTTP 200.
 */
export const AI_GATEWAY_URL = 'http://gateway.test'
export const AI_COMPLETE_PATH = '/ai/internal/complete'

/** URL de uma chamada do `fetch` (string, URL ou Request). */
export function fetchUrl(input: unknown): string {
  if (input instanceof Request) return input.url
  return String(input)
}

/** A chamada é ao serviço de IA? Sem `path`, qualquer rota `/ai/internal/*`. */
export function isAiCall(input: unknown, path = '/ai/internal/'): boolean {
  const url = fetchUrl(input)
  return url.startsWith(`${AI_GATEWAY_URL}${path}`)
}

/** Corpo (`AiCompleteRequest`) que o BFF mandou ao serviço de IA. */
export function aiRequestBody(init?: RequestInit): AiCompleteRequest {
  return JSON.parse(String(init?.body ?? '{}')) as AiCompleteRequest
}

/** Uma tentativa registrada pelo serviço (um elo da fila). */
export function aiAttempt(over: Partial<AiAttempt> = {}): AiAttempt {
  return {
    provider: 'openrouter',
    model: 'teste/modelo',
    outcome: 'completed',
    reason: null,
    certainty: 'confirmed',
    costUsd: 0.000002,
    estimated: false,
    inputTokens: 10,
    outputTokens: 5,
    generationId: 'gen-teste',
    durationMs: 12,
    ...over,
  }
}

/** Resposta de sucesso do serviço com o texto do modelo. */
export function aiSuccess(text: string, over: Partial<AiCompleteSuccess> = {}): AiCompleteSuccess {
  const base: AiCompleteSuccess = {
    ok: true,
    text,
    provider: 'openrouter',
    model: 'teste/modelo',
    generationId: 'gen-teste',
    inputTokens: 10,
    outputTokens: 5,
    costUsd: 0.000002,
    certainty: 'confirmed',
    attempts: [],
  }
  const result = { ...base, ...over }
  if (!over.attempts)
    result.attempts = [
      aiAttempt({
        provider: result.provider,
        model: result.model,
        certainty: result.certainty,
        costUsd: result.costUsd,
        inputTokens: result.inputTokens,
        outputTokens: result.outputTokens,
        generationId: result.generationId,
      }),
    ]
  return result
}

/** Resposta de falha do serviço (nenhum elo respondeu). */
export function aiFailure(
  kind: AiErrorKind,
  over: Partial<AiCompleteFailure> = {},
): AiCompleteFailure {
  return {
    ok: false,
    kind,
    message: 'Nenhum fornecedor respondeu',
    certainty: 'rejected',
    attempts: [],
    ...over,
  }
}

/** Resposta JSON do gateway (o serviço responde 200 também nas falhas de fornecedor). */
export function aiJson(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

/** `fetch` dublê com o `preconnect` que o tipo do Bun exige. */
export function fetchDouble(
  fn: (input: Parameters<typeof fetch>[0], init?: RequestInit) => Promise<Response> | Response,
): typeof fetch {
  return Object.assign(
    async (input: Parameters<typeof fetch>[0], init?: RequestInit) => fn(input, init),
    {
      preconnect: globalThis.fetch.preconnect,
    },
  ) as typeof fetch
}
