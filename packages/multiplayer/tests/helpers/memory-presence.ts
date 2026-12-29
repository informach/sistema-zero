import { type PresenceStore, PresenceUnavailable } from '../../src/domain/ports/presence-store.port'

/**
 * A presença na memória, para os testes de unidade (a de produção é o Redis). Respeita o prazo de
 * cada chave pelo relógio dado e pode ser "desligada" (`down`): cada operação falha como o Redis
 * fora do ar.
 */
export class MemoryPresence implements PresenceStore {
  readonly values = new Map<string, { value: string; until: number }>()
  readonly indexes = new Map<string, Map<string, number>>()
  down = false

  constructor(private readonly now: () => number) {}

  #check(operation: string) {
    if (this.down) throw new PresenceUnavailable(operation)
  }

  async put(key: string, value: string, ttlMs: number) {
    this.#check('put')
    this.values.set(key, { value, until: this.now() + ttlMs })
  }

  async get(key: string) {
    this.#check('get')
    const entry = this.values.get(key)
    if (!entry || entry.until <= this.now()) return null
    return entry.value
  }

  async remove(key: string) {
    this.#check('remove')
    this.values.delete(key)
  }

  async index(set: string, member: string, expiresAtMs: number) {
    this.#check('index')
    const members = this.indexes.get(set) ?? new Map<string, number>()
    members.set(member, expiresAtMs)
    this.indexes.set(set, members)
  }

  async members(set: string, nowMs: number) {
    this.#check('members')
    const members = this.indexes.get(set) ?? new Map<string, number>()
    for (const [member, until] of members) if (until <= nowMs) members.delete(member)
    return [...members.keys()]
  }

  async unindex(set: string, member: string) {
    this.#check('unindex')
    this.indexes.get(set)?.delete(member)
  }
}
