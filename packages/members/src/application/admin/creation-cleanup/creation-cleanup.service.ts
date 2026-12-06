import {
  CREATION_CLEANUP_SCOPES,
  type CreationCleanupJob,
  type CreationCleanupRepository,
  type CreationCleanupScope,
} from '../../../domain/ports/creation-cleanup-repository.port'

const LEASE_MS = 10 * 60_000
const BASE_RETRY_MS = 60_000
const MAX_RETRY_MS = 60 * 60_000

export function creationCleanupRetryDelayMs(attempts: number): number {
  const exponent = Math.max(0, Math.min(30, Math.trunc(attempts) - 1))
  return Math.min(MAX_RETRY_MS, BASE_RETRY_MS * 2 ** exponent)
}

export class CreationCleanupService {
  constructor(
    private readonly repo: CreationCleanupRepository,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  /**
   * `scopes` = o que o worker declarou entender. Sem declaração, só a limpeza de conta.
   * Escopo desconhecido é ignorado (worker mais novo que o members não derruba a fila).
   */
  claim(scopes: readonly string[] = []): Promise<CreationCleanupJob | null> {
    const now = this.clock()
    const known = CREATION_CLEANUP_SCOPES.filter((scope: CreationCleanupScope) =>
      scopes.includes(scope),
    )
    return this.repo.claimDue(now, new Date(now.getTime() - LEASE_MS), known)
  }

  /** `leaseToken`: a ficha do claim do apagamento de um sujeito; a ficha velha não confirma. */
  complete(id: string, leaseToken?: string): Promise<boolean> {
    return this.repo.complete(id, this.clock(), leaseToken)
  }

  fail(id: string, error: string, attempts: number, leaseToken?: string): Promise<boolean> {
    const now = this.clock()
    const retryAt = new Date(now.getTime() + creationCleanupRetryDelayMs(attempts))
    return this.repo.fail(id, error.slice(0, 1000), now, retryAt, leaseToken)
  }
}
