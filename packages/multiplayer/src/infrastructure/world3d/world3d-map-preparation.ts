import {
  type SavedWorldMapCapture,
  SavedWorldMapUnavailable,
  world3dCaptureProjectHash,
} from '@sistemazero/studio/multiplayer-saved-project'
import type { World3dMapSource } from './studio-runtime-world-map.client'

export type { World3dMapSource } from './studio-runtime-world-map.client'

type WorldPhoto = Awaited<ReturnType<SavedWorldMapCapture>>

export interface World3dMapPreparationOptions {
  readonly source: World3dMapSource
  readonly clock?: () => Date
  /** Quanto a criação da sala espera pela preparação antes de pedir para tentar de novo. */
  readonly waitMs?: number
  /** Quando quem pediu tenta de novo. */
  readonly retryAfterMs?: number
  readonly maxJobs?: number
  readonly maxEntries?: number
  readonly failureBackoffMs?: number
  readonly jobTimeoutMs?: number
  /** O motivo da falha (só o texto do serviço, sem o projeto). */
  readonly onFailure?: (detail: string) => void
}

/**
 * A foto do Mundo 3D preparada FORA do prazo da criação da sala (23/12/2026). A criação tem 7 s
 * de servidor dentro dos 10 s da borda, e um contêiner com Chromium montando o mundo não cabe
 * nisso; os prazos não mudam. Então:
 *
 * - o mapa conferido fica na memória por hash do projeto, até a validade da assinatura;
 * - sem mapa, a criação começa a preparação em segundo plano (no máximo `maxJobs` ao mesmo tempo, o
 *   mesmo projeto não começa duas), espera `waitMs` e, sem mapa ainda, recusa com `preparing` e
 *   `retryAfterMs` (quem pediu repete a mesma criação);
 * - a falha fica guardada por `failureBackoffMs` e responde fechada (`unavailable` ou `world`).
 */
export class World3dMapPreparation {
  readonly #ready = new Map<string, { readonly map: unknown; readonly expiresAt: number }>()
  readonly #jobs = new Map<string, Promise<void>>()
  readonly #failures = new Map<
    string,
    { readonly until: number; readonly error: SavedWorldMapUnavailable }
  >()
  readonly #clock: () => Date
  readonly #options: Required<Omit<World3dMapPreparationOptions, 'clock' | 'onFailure' | 'source'>>

  constructor(private readonly deps: World3dMapPreparationOptions) {
    this.#clock = deps.clock ?? (() => new Date())
    this.#options = {
      waitMs: deps.waitMs ?? 3_000,
      retryAfterMs: deps.retryAfterMs ?? 3_000,
      maxJobs: deps.maxJobs ?? 4,
      maxEntries: deps.maxEntries ?? 32,
      failureBackoffMs: deps.failureBackoffMs ?? 30_000,
      // MP-44: cabe a árvore do Pro da foto, que o runtime compila antes da foto (145 s no cliente).
      jobTimeoutMs: deps.jobTimeoutMs ?? 160_000,
    }
  }

  /** A porta do compilador (`compileSavedMultiplayerProject`). */
  port(): SavedWorldMapCapture {
    return (project, signal) => this.lookup(project, signal)
  }

  /** Espera as preparações em andamento (testes e desligamento). */
  async settled(): Promise<void> {
    await Promise.all([...this.#jobs.values()])
  }

  /**
   * O mapa com a assinatura conferida. A forma inteira (terreno, colisores, limites e orçamento) é
   * conferida pelo compilador (`withWorld3dMap`), como a de qualquer foto.
   */
  async lookup(project: unknown, signal: AbortSignal): Promise<WorldPhoto> {
    const key = world3dCaptureProjectHash(project)
    const known = this.#known(key)
    if (known) return known()
    let job = this.#jobs.get(key)
    if (!job) {
      if (this.#jobs.size >= this.#options.maxJobs) throw this.#preparing()
      job = this.#start(key, project)
    }
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(done, this.#options.waitMs)
      function done() {
        clearTimeout(timer)
        signal.removeEventListener('abort', aborted)
        resolve()
      }
      function aborted() {
        clearTimeout(timer)
        reject(signal.reason)
      }
      if (signal.aborted) return aborted()
      signal.addEventListener('abort', aborted, { once: true })
      void job.then(done, done)
    })
    const settled = this.#known(key)
    if (settled) return settled()
    throw this.#preparing()
  }

  /** O que já se sabe do projeto: o mapa na validade ou a falha recente. */
  #known(key: string): (() => WorldPhoto) | null {
    const now = this.#clock().getTime()
    const ready = this.#ready.get(key)
    if (ready && ready.expiresAt > now) return () => structuredClone(ready.map) as WorldPhoto
    if (ready) this.#ready.delete(key)
    const failed = this.#failures.get(key)
    if (failed && failed.until > now)
      return () => {
        throw failed.error
      }
    if (failed) this.#failures.delete(key)
    return null
  }

  #preparing() {
    return new SavedWorldMapUnavailable('preparing', {
      retryAfterMs: this.#options.retryAfterMs,
      detail: 'O mapa do mundo ainda está sendo preparado.',
    })
  }

  #start(key: string, project: unknown): Promise<void> {
    const snapshot = structuredClone(project)
    const fail = (error: SavedWorldMapUnavailable) => {
      this.#failures.set(key, {
        until: this.#clock().getTime() + this.#options.failureBackoffMs,
        error,
      })
      this.deps.onFailure?.(error.message)
    }
    const job = (async () => {
      try {
        const outcome = await this.deps.source.capture(
          snapshot,
          AbortSignal.timeout(this.#options.jobTimeoutMs),
        )
        if (outcome.kind === 'world') {
          fail(new SavedWorldMapUnavailable('world', { hint: outcome.hint }))
          return
        }
        this.#ready.delete(key)
        this.#ready.set(key, { map: outcome.map, expiresAt: outcome.expiresAt.getTime() })
        while (this.#ready.size > this.#options.maxEntries) {
          const oldest = this.#ready.keys().next().value
          if (oldest === undefined) break
          this.#ready.delete(oldest)
        }
      } catch (error) {
        fail(
          error instanceof SavedWorldMapUnavailable
            ? error
            : new SavedWorldMapUnavailable('unavailable', { detail: String(error) }),
        )
      } finally {
        this.#jobs.delete(key)
      }
    })()
    this.#jobs.set(key, job)
    return job
  }
}
