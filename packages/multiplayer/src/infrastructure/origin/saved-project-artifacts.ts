import type { RulesArtifact } from '@sistemazero/core/multiplayer'
import type { RoomOrigin } from '@sistemazero/core/multiplayer/room-origin'
import type { RoomArtifactSource } from '../../domain/ports/room-artifact-source.port'
import { roomOriginKey } from '../persistence/drizzle/room-origin'

/** O que o servidor conferiu e compilou de uma cópia selada: o que a sala roda e os jogadores abrem. */
export interface SavedProjectArtifact {
  readonly project: { readonly id: string } & Record<string, unknown>
  readonly rules: RulesArtifact
  readonly declarationRules: unknown
  readonly rulesHash: string
}

interface Entry extends SavedProjectArtifact {
  readonly storedAt: number
}

/** Quanto uma origem recém-resolvida espera a sala nascer antes de sair da memória. */
const PENDING_MS = 2 * 60_000
const MAX_ENTRIES = 32

/**
 * As regras e o projeto conferidos de cada origem "projeto salvo", na memória do processo que
 * criou a sala (até a 6.6 a sala roda nele). Saem quando nenhuma sala aberta usa a origem.
 * A publicação não tem nada aqui: as regras dela ficam com a MP-27.
 */
export class SavedProjectArtifacts implements RoomArtifactSource {
  readonly #items = new Map<string, Entry>()

  get size(): number {
    return this.#items.size
  }

  put(origin: RoomOrigin, artifact: SavedProjectArtifact, now: Date) {
    if (origin.kind !== 'saved-project') return
    const key = roomOriginKey(origin)
    this.#items.delete(key)
    while (this.#items.size >= MAX_ENTRIES) {
      const oldest = this.#items.keys().next().value
      if (oldest === undefined) break
      this.#items.delete(oldest)
    }
    this.#items.set(key, { ...artifact, storedAt: now.getTime() })
  }

  artifact(origin: RoomOrigin): SavedProjectArtifact | null {
    if (origin.kind !== 'saved-project') return null
    const entry = this.#items.get(roomOriginKey(origin))
    return entry
      ? {
          project: entry.project,
          rules: entry.rules,
          declarationRules: entry.declarationRules,
          rulesHash: entry.rulesHash,
        }
      : null
  }

  async rules(input: { origin: RoomOrigin; rulesHash: string }) {
    const entry = this.artifact(input.origin)
    return entry && entry.rulesHash === input.rulesHash
      ? { ok: true as const, rules: entry.rules }
      : { ok: false as const }
  }

  /** Fica o que alguma sala aberta usa e o que acabou de ser resolvido (a sala ainda nascendo). */
  retainOnly(activeKeys: Iterable<string>, now: Date) {
    const active = new Set(activeKeys)
    for (const [key, entry] of this.#items)
      if (!active.has(key) && now.getTime() - entry.storedAt >= PENDING_MS) this.#items.delete(key)
  }
}
