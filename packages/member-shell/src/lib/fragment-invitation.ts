import { z } from 'zod'

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/** Convites distintos compartilham o protocolo, nunca a chave nem o esquema do segredo. */
export function createFragmentInvitation(config: {
  key: string
  path: string
  parameter: string
  token: z.ZodType<string>
}) {
  const maxAgeMs = 60 * 60 * 1000
  const stored = z.strictObject({ token: config.token, storedAt: z.number().int().nonnegative() })
  function forget(storage: Store) {
    storage.removeItem(config.key)
  }
  function read(storage: Store, now = Date.now()) {
    const raw = storage.getItem(config.key)
    if (raw === null) return null
    let value: unknown
    try {
      value = JSON.parse(raw)
    } catch (cause) {
      if (!(cause instanceof SyntaxError)) throw cause
      forget(storage)
      return null
    }
    const parsed = stored.safeParse(value)
    if (
      !parsed.success ||
      !Number.isFinite(now) ||
      now < parsed.data.storedAt ||
      now - parsed.data.storedAt >= maxAgeMs
    ) {
      forget(storage)
      return null
    }
    return parsed.data.token
  }
  function capture(storage: Store, hash: string, now = Date.now()) {
    if (!hash) return read(storage, now)
    forget(storage)
    if (!Number.isFinite(now) || now < 0 || hash.length > 128) return null
    const params = new URLSearchParams(hash.replace(/^#/, ''))
    const keys = [...params.keys()]
    const value = config.token.safeParse(params.get(config.parameter))
    if (keys.length !== 1 || keys[0] !== config.parameter || !value.success) return null
    storage.setItem(config.key, JSON.stringify({ token: value.data, storedAt: now }))
    return value.data
  }
  function link(origin: string, token: string) {
    const url = new URL(config.path, origin)
    url.hash = new URLSearchParams({ [config.parameter]: config.token.parse(token) }).toString()
    return url.toString()
  }
  return { forget, read, capture, link }
}
