/**
 * Redação dos registros do serviço (MP-55). Todo `log` do Multiplayer passa por aqui antes de sair:
 * os registros vão para o provedor (Railway) e não podem levar segredo, bilhete, código de convite,
 * nome, apelido nem contato. Ficam ids (pseudônimos), contagens, nomes de erro e códigos do
 * contrato. A regra é por nome de campo E por forma do valor, porque um campo inocente pode
 * carregar um valor perigoso (uma URL com o bilhete na query, por exemplo).
 */
export const REDACTED = '[redigido]'

/**
 * Campos cujo valor nunca sai, qualquer que seja a forma: a última palavra do nome do campo
 * (`hostLabel` → `label`, `client_ip` → `ip`, `x-mp-upgrade-ticket` → `ticket`).
 */
const SENSITIVE_WORDS = new Set([
  'token',
  'secret',
  'password',
  'senha',
  'ticket',
  'bilhete',
  'cookie',
  'authorization',
  'signature',
  'proof',
  'label',
  'nickname',
  'apelido',
  'nome',
  'email',
  'phone',
  'telefone',
  'code',
  'codigo',
  'ip',
  'query',
  'key',
  'chave',
  'jti',
])
/** Campos que são de fato só o nome do erro, o motivo do contrato ou um código de estado. */
const SAFE_KEYS = new Set(['name', 'reason', 'event', 'kind', 'status', 'state', 'detail', 'type'])

function sensitiveKey(key: string): boolean {
  const words = key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(/[\s_.-]+/)
    .filter(Boolean)
    .map((word) => word.toLowerCase())
  const last = words.at(-1) ?? ''
  // `name` sozinho é o nome do erro; `displayName`, `profileName` e afins são de pessoa.
  return SENSITIVE_WORDS.has(last) || (last === 'name' && words.length > 1)
}
const JWT = /^[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}$/
/** O código de convite (32 bytes em base64url) e outros segredos longos sem separador. */
const OPAQUE_SECRET = /^[A-Za-z0-9_-]{32,}$/
const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/
const URL_WITH_QUERY = /^[a-z][a-z0-9+.-]*:\/\/[^\s?#]+[?#]/i
const HEX_DIGEST = /^[a-f0-9]{64}$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
/**
 * MP-59/63: o SHA do commit que o contêiner roda (`RAILWAY_GIT_COMMIT_SHA`, público no GitHub) sai
 * no campo `commit`, para a conferência do deploy pelo `app.started`. Exceção estreita: só esse
 * campo e só a forma exata do SHA-1 do git (40 hexadecimais minúsculos); em qualquer outro campo,
 * 40 caracteres sem separador continuam com cara de segredo (`OPAQUE_SECRET`).
 */
const GIT_COMMIT_SHA = /^[0-9a-f]{40}$/
const PUBLIC_COMMIT_KEY = 'commit'
const MAX_STRING = 200
const MAX_DEPTH = 4
const MAX_ENTRIES = 50

export function redactLogDetails(details: Record<string, unknown> | undefined) {
  if (!details) return details
  return redactRecord(details, 0)
}

function redactRecord(record: Record<string, unknown>, depth: number): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  let entries = 0
  for (const [key, value] of Object.entries(record)) {
    if (++entries > MAX_ENTRIES) {
      out['…'] = 'truncado'
      break
    }
    out[key] =
      key === PUBLIC_COMMIT_KEY && typeof value === 'string' && GIT_COMMIT_SHA.test(value)
        ? value
        : SAFE_KEYS.has(key)
          ? redactValue(value, depth, true)
          : sensitiveKey(key)
            ? REDACTED
            : redactValue(value, depth, false)
  }
  return out
}

function redactValue(value: unknown, depth: number, safeKey: boolean): unknown {
  if (value === null || value === undefined) return value
  if (typeof value === 'number' || typeof value === 'boolean') return value
  if (typeof value === 'bigint') return value.toString()
  if (typeof value === 'string') return redactString(value, safeKey)
  if (value instanceof Date) return value.toISOString()
  if (depth >= MAX_DEPTH) return REDACTED
  if (Array.isArray(value))
    return value.slice(0, MAX_ENTRIES).map((item) => redactValue(item, depth + 1, false))
  if (value instanceof Error) return { name: value.name }
  if (typeof value === 'object') return redactRecord(value as Record<string, unknown>, depth + 1)
  return REDACTED
}

function redactString(value: string, safeKey: boolean): string {
  if (UUID.test(value) || HEX_DIGEST.test(value)) return value
  if (JWT.test(value) || OPAQUE_SECRET.test(value) || EMAIL.test(value)) return REDACTED
  if (URL_WITH_QUERY.test(value)) return `${value.split(/[?#]/)[0]}?${REDACTED}`
  if (value.length > MAX_STRING) return safeKey ? `${value.slice(0, MAX_STRING)}…` : REDACTED
  return value
}

/** Envolve o `log` do serviço: o que sai já foi redigido. */
export function redactingLog(
  log: (event: string, details?: Record<string, unknown>) => void,
): (event: string, details?: Record<string, unknown>) => void {
  return (event, details) => log(event, redactLogDetails(details))
}
