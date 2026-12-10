/**
 * Presença auxiliar dos nós (6.6, MP-24): quem está de pé, onde e em que versão. Não é autoridade
 * de nada: posse, geração, slots e lugares moram no Postgres. A implementação de produção é o
 * Redis (`infrastructure/presence/redis.ts`); os testes de unidade usam a da memória.
 *
 * Toda falha (servidor fora, prazo, resposta estranha) vira `PresenceUnavailable`: quem chama
 * recusa com motivo, nunca segue com um valor velho.
 */
export class PresenceUnavailable extends Error {
  readonly reason = 'registry-unavailable'
  constructor(readonly operation: string) {
    super(`Presença indisponível (${operation}).`)
    this.name = 'PresenceUnavailable'
  }
}

export interface PresenceStore {
  /** Grava com prazo (ms). O valor some sozinho depois do prazo. */
  put(key: string, value: string, ttlMs: number): Promise<void>
  get(key: string): Promise<string | null>
  remove(key: string): Promise<void>
  /** Índice com prazo por membro (o prazo é o instante em ms em que o membro deixa de valer). */
  index(set: string, member: string, expiresAtMs: number): Promise<void>
  /** Os membros do índice ainda no prazo; os vencidos saem do índice. */
  members(set: string, nowMs: number): Promise<string[]>
  unindex(set: string, member: string): Promise<void>
}
