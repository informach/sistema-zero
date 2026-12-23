import type { RulesArtifact } from '@sistemazero/core/multiplayer'
import type { RoomOrigin } from '@sistemazero/core/multiplayer/room-origin'
import type { RoomArtifactSource } from '../../domain/ports/room-artifact-source.port'
import type { RoomOriginHold } from '../../domain/ports/room-origin-resolver.port'
import { roomOriginKey } from '../persistence/drizzle/room-origin'

/**
 * As origens lidas de uma cópia selada, cujo projeto e regras ficam na memória do processo: o projeto
 * salvo na conta e o rascunho da aula da escola. A publicação não tem nada aqui (MP-27).
 */
export function sealedCopyOrigin(origin: RoomOrigin): boolean {
  return origin.kind === 'saved-project' || origin.kind === 'school-lesson-draft'
}

/** O id do projeto que a cópia selada da origem tem de ter (no rascunho da aula, o bloco). */
export function sealedCopyProjectId(origin: RoomOrigin): string | null {
  if (origin.kind === 'saved-project') return origin.projectId
  if (origin.kind === 'school-lesson-draft') return origin.blockId
  return null
}

/** O que o servidor conferiu e compilou de uma cópia selada: o que a sala roda e os jogadores abrem. */
export interface SavedProjectArtifact {
  readonly project: { readonly id: string } & Record<string, unknown>
  readonly rules: RulesArtifact
  readonly declarationRules: unknown
  readonly rulesHash: string
  /** Os dados do motor fora das regras: no Mundo 3D, o mapa publicado que cada tela confere. */
  readonly engineData?: unknown
}

interface Entry extends SavedProjectArtifact {
  readonly storedAt: number
  readonly bytes: number
}

export interface SavedProjectArtifactLimits {
  readonly maxEntries: number
  /** Medido nos bytes do JSON conferido (o documento inteiro que a sala guarda). */
  readonly maxBytes: number
}

/**
 * O teto da memória das origens: 32 entradas e 256 MiB de JSON conferido. O maior projeto que o
 * Estúdio admite tem até 33 milhões de caracteres de materiais (`MAX_ASSETS_TOTAL_CHARS`, cerca de
 * 31,5 MiB), então cabem ao menos oito salas de projeto no tamanho máximo ao mesmo tempo.
 */
export const SAVED_PROJECT_ARTIFACT_LIMITS: SavedProjectArtifactLimits = Object.freeze({
  maxEntries: 32,
  maxBytes: 256 * 1024 * 1024,
})

/**
 * Quanto uma entrada recém-guardada espera a varredura ver a sala no banco (a varredura lê as salas
 * abertas antes de soltar; a sala que nasceu no meio da leitura não pode perder as regras).
 */
const PENDING_MS = 2 * 60_000

interface Reservation {
  readonly bytes: number
  readonly entry: boolean
}

/**
 * As regras e o projeto conferidos de cada origem "projeto salvo", na memória do processo que
 * criou a sala (até a 6.6 a sala roda nele).
 *
 * - O resolvedor só RESERVA o espaço (`reserve`); a entrada fica quando a sala nasce (`commit`,
 *   depois da transação). Criação recusada ou que falhou solta a reserva (`release`) e não guarda
 *   nada.
 * - Nada sai para dar lugar a outra origem: sem espaço (entradas ou bytes, contando as reservas
 *   pendentes), a origem nova é recusada. Só a varredura solta as entradas sem sala aberta.
 * - A publicação não tem nada aqui: as regras dela ficam com a MP-27.
 */
export class SavedProjectArtifacts implements RoomArtifactSource {
  readonly #items = new Map<string, Entry>()
  readonly #pending = new Set<Reservation>()
  readonly #limits: SavedProjectArtifactLimits

  constructor(limits: SavedProjectArtifactLimits = SAVED_PROJECT_ARTIFACT_LIMITS) {
    this.#limits = limits
  }

  get size(): number {
    return this.#items.size
  }

  /** Os bytes das entradas guardadas (sem as reservas pendentes). */
  get bytes(): number {
    let total = 0
    for (const entry of this.#items.values()) total += entry.bytes
    return total
  }

  /**
   * Reserva o espaço da origem; `null` quando não cabe. A mesma origem já guardada (a chave tem o
   * hash da cópia conferida, então os bytes são os mesmos) não ocupa outra entrada.
   */
  reserve(
    origin: RoomOrigin,
    artifact: SavedProjectArtifact,
    bytes: number,
  ): RoomOriginHold | null {
    if (!sealedCopyOrigin(origin)) return null
    const key = roomOriginKey(origin)
    const stored = this.#items.has(key)
    let entries = this.#items.size
    let used = this.bytes
    for (const pending of this.#pending) {
      if (pending.entry) entries++
      used += pending.bytes
    }
    const cost = stored ? 0 : bytes
    if ((!stored && entries + 1 > this.#limits.maxEntries) || used + cost > this.#limits.maxBytes)
      return null
    const reservation: Reservation = { bytes: cost, entry: !stored }
    this.#pending.add(reservation)
    let settled = false
    return {
      commit: (now: Date) => {
        if (settled) return
        settled = true
        this.#pending.delete(reservation)
        this.#items.set(key, { ...artifact, bytes, storedAt: now.getTime() })
      },
      release: () => {
        if (settled) return
        settled = true
        this.#pending.delete(reservation)
      },
    }
  }

  artifact(origin: RoomOrigin): SavedProjectArtifact | null {
    if (!sealedCopyOrigin(origin)) return null
    const entry = this.#items.get(roomOriginKey(origin))
    return entry
      ? {
          project: entry.project,
          rules: entry.rules,
          declarationRules: entry.declarationRules,
          rulesHash: entry.rulesHash,
          ...(entry.engineData === undefined ? {} : { engineData: entry.engineData }),
        }
      : null
  }

  async rules(input: { origin: RoomOrigin; rulesHash: string }) {
    const entry = this.artifact(input.origin)
    return entry && entry.rulesHash === input.rulesHash
      ? { ok: true as const, rules: entry.rules }
      : { ok: false as const }
  }

  /** Fica o que alguma sala aberta usa e o que acabou de ser guardado (a sala chegando ao banco). */
  retainOnly(activeKeys: Iterable<string>, now: Date) {
    const active = new Set(activeKeys)
    for (const [key, entry] of this.#items)
      if (!active.has(key) && now.getTime() - entry.storedAt >= PENDING_MS) this.#items.delete(key)
  }
}
