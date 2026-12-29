/** Original expiry of the verified access JWT; never a renewed current-authority proof. */
export const SESSION_EXPIRATION_HEADER = 'x-auth-session-expires-at'

/** Signed ID of the persisted regular refresh family; never a Kids or desktop session. */
export const REGULAR_SESSION_HEADER = 'x-auth-regular-session-id'
export function parseRegularSessionId(value: unknown): string | null {
  return typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
    ? value.toLowerCase()
    : null
}

/**
 * Hora (segundos desde a época) da última autenticação REAL do dono naquela sessão regular:
 * login por senha ou código, cadastro ou confirmação em `POST /auth/session/step-up`. O Gateway
 * a injeta só ao lado de `x-auth-regular-session-id`, a partir da claim `auth_time` assinada, e
 * a remove da entrada como os demais `x-auth-*`. Ausente = hora desconhecida, que NUNCA vale
 * como login recente.
 */
export const REGULAR_SESSION_AUTH_TIME_HEADER = 'x-auth-session-auth-time'

const MAX_AUTH_TIME_SECONDS = 253_402_300_799

/**
 * Leitura estrita da hora de autenticação na CLAIM `auth_time`: número inteiro positivo de
 * segundos. Qualquer outra forma (inclusive texto) devolve `null`, e quem recebe `null` trata
 * a sessão como login antigo.
 */
export function parseRegularSessionAuthTime(value: unknown): number | null {
  return typeof value === 'number' &&
    Number.isSafeInteger(value) &&
    value > 0 &&
    value <= MAX_AUTH_TIME_SECONDS
    ? value
    : null
}

/**
 * A mesma hora lida do HEADER `x-auth-session-auth-time`: só dígitos decimais, sem sinal,
 * espaço ou zero à esquerda. Ausente ou fora do formato devolve `null` (login antigo).
 */
export function parseRegularSessionAuthTimeHeader(value: unknown): number | null {
  return typeof value === 'string' && /^[1-9]\d{0,11}$/.test(value)
    ? parseRegularSessionAuthTime(Number(value))
    : null
}
