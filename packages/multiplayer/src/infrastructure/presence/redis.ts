import { RedisClient } from 'bun'
import { type PresenceStore, PresenceUnavailable } from '../../domain/ports/presence-store.port'

/** Cada operação tem prazo: Redis travado sem lançar também é "indisponível". */
const OPERATION_TIMEOUT_MS = 1_000

/**
 * Presença no Redis (6.6, MP-24), pelo cliente do próprio Bun. Sem fila offline: com o servidor
 * fora, o comando falha na hora (nunca fica guardado para ser aplicado depois, quando o valor já
 * não vale). Toda chave leva o prefixo do ambiente (`MP_REDIS_NAMESPACE`).
 */
export class RedisPresenceStore implements PresenceStore {
  readonly #client: RedisClient
  readonly #prefix: string

  constructor(url: string, namespace: string) {
    this.#client = new RedisClient(url, {
      connectionTimeout: OPERATION_TIMEOUT_MS,
      autoReconnect: true,
      enableOfflineQueue: false,
    })
    this.#prefix = `${namespace}:`
  }

  async #run<T>(operation: string, work: (client: RedisClient) => Promise<T>): Promise<T> {
    let timer: ReturnType<typeof setTimeout> | undefined
    const expired = new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => reject(new PresenceUnavailable(operation)), OPERATION_TIMEOUT_MS)
    })
    try {
      return await Promise.race([
        (async () => {
          if (!this.#client.connected) await this.#client.connect()
          return work(this.#client)
        })(),
        expired,
      ])
    } catch (error) {
      if (error instanceof PresenceUnavailable) throw error
      throw new PresenceUnavailable(operation)
    } finally {
      clearTimeout(timer)
    }
  }

  async put(key: string, value: string, ttlMs: number): Promise<void> {
    await this.#run('put', (client) =>
      client.send('SET', [this.#prefix + key, value, 'PX', String(Math.max(1, Math.ceil(ttlMs)))]),
    )
  }

  async get(key: string): Promise<string | null> {
    const value: unknown = await this.#run('get', (client) =>
      client.send('GET', [this.#prefix + key]),
    )
    if (value === null || value === undefined) return null
    if (typeof value !== 'string') throw new PresenceUnavailable('get')
    return value
  }

  async remove(key: string): Promise<void> {
    await this.#run('remove', (client) => client.send('DEL', [this.#prefix + key]))
  }

  async index(set: string, member: string, expiresAtMs: number): Promise<void> {
    await this.#run('index', (client) =>
      client.send('ZADD', [this.#prefix + set, String(expiresAtMs), member]),
    )
  }

  async members(set: string, nowMs: number): Promise<string[]> {
    const key = this.#prefix + set
    const value: unknown = await this.#run('members', async (client) => {
      await client.send('ZREMRANGEBYSCORE', [key, '-inf', String(nowMs)])
      return client.send('ZRANGEBYSCORE', [key, `(${nowMs}`, '+inf'])
    })
    if (!Array.isArray(value) || value.some((item) => typeof item !== 'string'))
      throw new PresenceUnavailable('members')
    return value as string[]
  }

  async unindex(set: string, member: string): Promise<void> {
    await this.#run('unindex', (client) => client.send('ZREM', [this.#prefix + set, member]))
  }

  close(): void {
    this.#client.close()
  }
}
