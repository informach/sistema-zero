import { StudioRoomLeaseReplySchema } from '@sistemazero/core/studio/artifact-authorization'
import type { RoomArtifactLeases } from '../../domain/ports/room-artifact-lease.port'
import { sealedStorageBase } from './sealed-copy-reader'

/** Prazo de cada pedido ao Worker (a varredura não espera um runtime pendurado). */
const LEASE_TIMEOUT_MS = 5_000

/**
 * O lease do pin no studio-runtime (MP-27). Só fala com a ORIGEM do runtime do ambiente (a base de
 * `MP_WORLD_MAP_RUNTIME_URL`): a capacidade gravada na sala que aponte para outro lugar não sai
 * daqui. Sem redirecionamento, sem cookie, sem cache.
 *
 * - Soltar (`DELETE`): 204 (ou 200) é solto; 404 também (o Worker não conhece mais o pin: venceu
 *   ou já foi solto). O resto, inclusive a rede fora, fica para a varredura repetir.
 * - Renovar (`POST`): 200 com `{ leaseUntil }` (`StudioRoomLeaseReplySchema`).
 */
export class StudioRuntimeRoomLeases implements RoomArtifactLeases {
  readonly #origin: string
  readonly #request: typeof fetch

  constructor(
    private readonly deps: {
      runtimeBase: URL
      allowLoopbackHttp?: boolean
      request?: typeof fetch
      onUnavailable?: (name: string) => void
    },
  ) {
    this.#origin = sealedStorageBase(deps.runtimeBase.href, deps.allowLoopbackHttp).origin
    this.#request = deps.request ?? fetch
  }

  async release(url: string): Promise<boolean> {
    const response = await this.#send(url, 'DELETE')
    if (!response) return false
    await response.body?.cancel().catch(() => undefined)
    if (response.status === 204 || response.status === 200 || response.status === 404) return true
    this.deps.onUnavailable?.(`release-status-${response.status}`)
    return false
  }

  async renew(url: string): Promise<Date | null> {
    const response = await this.#send(url, 'POST')
    if (!response) return null
    if (response.status !== 200) {
      await response.body?.cancel().catch(() => undefined)
      this.deps.onUnavailable?.(`renew-status-${response.status}`)
      return null
    }
    const parsed = StudioRoomLeaseReplySchema.safeParse(await response.json().catch(() => null))
    if (!parsed.success) {
      this.deps.onUnavailable?.('renew-invalid-response')
      return null
    }
    return new Date(parsed.data.leaseUntil)
  }

  async #send(url: string, method: 'DELETE' | 'POST'): Promise<Response | null> {
    let target: URL
    try {
      target = new URL(url)
    } catch {
      return null
    }
    if (target.origin !== this.#origin || target.username || target.password || target.hash) {
      this.deps.onUnavailable?.('lease-outside-runtime')
      return null
    }
    try {
      return await this.#request(target.href, {
        method,
        cache: 'no-store',
        redirect: 'error',
        credentials: 'omit',
        signal: AbortSignal.timeout(LEASE_TIMEOUT_MS),
      })
    } catch (error) {
      this.deps.onUnavailable?.(`lease-${error instanceof Error ? error.name : 'unknown'}`)
      return null
    }
  }
}
