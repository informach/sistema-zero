import { createHmac } from 'node:crypto'

/**
 * MP-59: anel de chaves com `kid` para as assinaturas HMAC do Multiplayer que hoje não tinham anel:
 * o bilhete do socket e a prova da borda (`MP_SOCKET_TICKET_KEYS` no serviço,
 * `MULTIPLAYER_SOCKET_TICKET_KEYS` na borda, o MESMO valor) e o registro dos nós no Redis
 * (`MP_NODE_REGISTRY_KEYS`, só no serviço). Mesmo estilo do `MP_JOURNAL_KEYS`: entradas
 * separadas por vírgula, a PRIMEIRA assina e todas conferem.
 *
 * Cada entrada é `kid:base64` (32 bytes ou mais, só deste uso) ou a palavra `legado`: a chave de
 * antes do anel (derivada do `INTERNAL_API_TOKEN` no bilhete, do `MP_NODE_REGISTRY_KEY` no
 * registro), que assina no formato antigo, sem `kid`. Sem a variável, o anel é só o `legado`
 * (o comportamento de antes). Assim a troca acontece em três passos, cada um publicado nos dois
 * lados em qualquer ordem, sem recusa: `antiga,nova` (aceita a nova), `nova,antiga` (assina com a
 * nova) e, depois do prazo do bilhete (15 s) e do anúncio (15 s), `nova`. O roteiro está em
 * `docs/operacao/multiplayer/rotacao-chaves.md`.
 *
 * Só servidor (usa `node:crypto`). O editor e o SDK do navegador nunca importam este arquivo.
 */
export const KEY_RING_LEGACY = 'legado'
/** O `kid`: curto, sem separador do formato (`.`, `,` e `:`). */
export const KEY_RING_ID = /^[A-Za-z0-9_-]{1,32}$/
const MIN_SECRET_BYTES = 32
const BASE64 = /^[A-Za-z0-9+/_-]+={0,2}$/

export interface RingKey {
  /** `null` é a chave de antes do anel (formato sem `kid`). */
  readonly id: string | null
  readonly secret: Buffer
}

export interface KeyRing {
  /** A que assina tudo o que sai. */
  readonly signer: RingKey
  /** As que conferem, na ordem do anel. */
  readonly keys: readonly RingKey[]
  /** A chave do `kid` (`null`: o formato sem `kid`), se o anel a aceita. */
  find(id: string | null): RingKey | null
}

function ringOf(keys: readonly RingKey[]): KeyRing {
  const [signer] = keys
  if (!signer) throw new Error('O anel precisa de ao menos uma chave.')
  return Object.freeze({
    signer,
    keys: Object.freeze([...keys]),
    find: (id: string | null) => keys.find((key) => key.id === id) ?? null,
  })
}

/**
 * Lê o anel. `legacySecret` é o segredo de antes do anel (sem ele, `legado` no anel é inválido).
 * Sem `raw` (variável ausente), o anel é só o `legado`; sem os dois, `null` (nada assina).
 * Lança com uma mensagem sem valor de segredo quando o formato não vale.
 */
export function parseKeyRing(
  raw: string | undefined,
  legacySecret: string | undefined,
): KeyRing | null {
  const legacy: RingKey | null = legacySecret
    ? { id: null, secret: Buffer.from(legacySecret, 'utf8') }
    : null
  if (raw === undefined || raw.trim() === '') return legacy ? ringOf([legacy]) : null
  const keys: RingKey[] = []
  for (const entry of raw.split(',').map((part) => part.trim())) {
    if (entry === KEY_RING_LEGACY) {
      if (!legacy) throw new Error('`legado` no anel exige o segredo de antes do anel.')
      if (keys.some((key) => key.id === null)) throw new Error('`legado` repetido no anel.')
      keys.push(legacy)
      continue
    }
    const colon = entry.indexOf(':')
    const id = colon > 0 ? entry.slice(0, colon) : ''
    const value = colon > 0 ? entry.slice(colon + 1) : ''
    if (!KEY_RING_ID.test(id) || id === KEY_RING_LEGACY)
      throw new Error('Cada chave do anel é kid:base64 (kid com letras, números, _ ou -).')
    if (keys.some((key) => key.id === id)) throw new Error(`kid repetido no anel: ${id}.`)
    if (!BASE64.test(value)) throw new Error(`A chave ${id} do anel não é base64.`)
    const secret = Buffer.from(value.replace(/-/g, '+').replace(/_/g, '/'), 'base64')
    if (secret.length < MIN_SECRET_BYTES)
      throw new Error(`A chave ${id} do anel precisa de ${MIN_SECRET_BYTES} bytes ou mais.`)
    keys.push({ id, secret })
  }
  return ringOf(keys)
}

/** `true` quando o texto é um anel válido (para o schema do boot). */
export function isValidKeyRing(raw: string, legacySecret: string | undefined): boolean {
  try {
    parseKeyRing(raw, legacySecret)
    return true
  } catch {
    return false
  }
}

/**
 * A chave de uma finalidade (`upgrade-ticket`, `upgrade-proof`, `node-registry`), separada por
 * finalidade como antes. A chave de antes do anel deriva com o rótulo `v1` (os bytes de sempre); as
 * do anel, com `v2` e o `kid`, para a mesma chave nunca servir a duas finalidades nem a dois `kid`.
 */
export function ringPurposeKey(key: RingKey, purpose: string): Buffer {
  const label =
    key.id === null
      ? `sistemazero/multiplayer/${purpose}/v1`
      : `sistemazero/multiplayer/${purpose}/v2/${key.id}`
  return createHmac('sha256', key.secret).update(label).digest()
}
