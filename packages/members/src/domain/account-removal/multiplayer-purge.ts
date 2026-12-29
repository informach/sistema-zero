import { DomainError } from '@sistemazero/core/errors'
import type { SubjectPurgeCommand } from '@sistemazero/core/multiplayer/subject-purge'

/**
 * Multiplayer (MP-55): a exclusão também cerca e apaga a pessoa no serviço de salas. As três
 * exclusões do Members (a conta pelo painel, a remoção adulta V2 e a criança) só terminam com o
 * recibo do serviço; sem ele, recusam e quem pediu tenta de novo (nada fica pela metade de um jeito
 * que deixe sala, convite ou lugar valendo).
 */
export interface MultiplayerSubjectPurge {
  purge(command: SubjectPurgeCommand): Promise<void>
}

/** Ambiente sem Multiplayer (a produção, hoje): não há nada a apagar lá. */
export const NO_MULTIPLAYER: MultiplayerSubjectPurge = { purge: async () => {} }

/** O Multiplayer não confirmou a exclusão. → 503 (quem pediu repete; tudo é idempotente). */
export class MultiplayerPurgeUnavailableError extends DomainError {
  readonly code = 'MULTIPLAYER_PURGE_UNAVAILABLE'
  constructor() {
    super('A exclusão no Multiplayer não pôde ser confirmada agora.')
  }
}
