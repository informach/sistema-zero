/**
 * Virada, lote V1: com a fonte antiga das criações pausada para a virada, o Members responde 503
 * `CREATION_SOURCE_MIGRATING` com `retry-after` (nada foi gravado). O BFF repassa o mesmo corpo e o
 * mesmo `retry-after`, para o cliente guardar o trabalho na fila deste aparelho e voltar depois. Só
 * esse 503 leva o cabeçalho: os outros erros continuam como antes.
 */
export const CREATION_SOURCE_MIGRATING = 'CREATION_SOURCE_MIGRATING'
/** O mesmo valor do Members (`CREATION_SOURCE_RETRY_AFTER_SECONDS`) quando o cabeçalho não veio. */
export const CREATION_SOURCE_RETRY_AFTER_SECONDS = 30
/** Teto do que o BFF repassa (o cliente também limita a espera a 5 minutos). */
const MAX_RETRY_AFTER_SECONDS = 300

function errorCode(body: unknown): string | null {
  if (!body || typeof body !== 'object' || !('error' in body)) return null
  const error = (body as { error?: unknown }).error
  if (!error || typeof error !== 'object' || !('code' in error)) return null
  const code = (error as { code?: unknown }).code
  return typeof code === 'string' ? code : null
}

/** O 503 da fonte pausada (o corpo de erro do Members com o código da virada). */
export function isCreationSourceMigrating(upstream: { status: number; body?: unknown }): boolean {
  return upstream.status === 503 && errorCode(upstream.body) === CREATION_SOURCE_MIGRATING
}

/** O `retry-after` em segundos (1 a 300) do Members, ou 30 quando veio ausente ou estranho. */
export function creationSourceRetryAfterSeconds(retryAfter: string | undefined): number {
  const seconds = Number(retryAfter)
  return Number.isInteger(seconds) && seconds >= 1 && seconds <= MAX_RETRY_AFTER_SECONDS
    ? seconds
    : CREATION_SOURCE_RETRY_AFTER_SECONDS
}

/** Os cabeçalhos da resposta repassada: `retry-after` só no 503 da fonte pausada. */
export function creationSourceRetryHeaders(upstream: {
  status: number
  body?: unknown
  retryAfter?: string
}): Record<string, string> {
  if (!isCreationSourceMigrating(upstream)) return {}
  return { 'retry-after': String(creationSourceRetryAfterSeconds(upstream.retryAfter)) }
}

/** O `retryAfter` de uma resposta do gateway (as respostas sintéticas do BFF não têm). */
export function upstreamRetryAfter(response: object): string | undefined {
  return 'retryAfter' in response && typeof response.retryAfter === 'string'
    ? response.retryAfter
    : undefined
}
