/**
 * Tipos de job que um worker pode DECLARAR que entende, além da limpeza de conta (sempre
 * entendida). `pensa` = apagar só os arquivos de um plano, SEM finalizar exclusão de conta.
 * `subject-erasure` = os prefixos das criações de UM sujeito (`creation_subject_erasures`), também
 * sem finalizar a conta: o job não leva conta nem perfis.
 */
export const CREATION_CLEANUP_SCOPES = [
  'pensa',
  'gallery',
  'pinta',
  'studio-seal',
  'subject-erasure',
] as const
export type CreationCleanupScope = (typeof CREATION_CLEANUP_SCOPES)[number]

interface CreationCleanupFields {
  id: string
  userIds: string[]
  prefixes: string[]
  objectKeys?: string[]
  attempts: number
}

/**
 * An institutional copy or a subject erasure can never be interpreted as deletion of an account.
 * A subject erasure carries the revision of its prefix list: complete must send it back, and an
 * old revision (the erasure was repeated with other prefixes since) completes nothing. A re-claim
 * after the lease keeps the revision, so the first worker can still complete the same list.
 */
export type CreationCleanupJob = CreationCleanupFields &
  (
    | { scope?: Exclude<CreationCleanupScope, 'subject-erasure'>; accountId: string }
    | { scope: 'gallery'; accountId: null }
    | { scope: 'subject-erasure'; accountId: null; revision: number }
  )

/** Fila durável da limpeza R2 posterior ao vencimento das URLs pré-assinadas. */
export interface CreationCleanupRepository {
  /**
   * ⚠️ Job com `scope` só sai para quem o declarou em `scopes`. Um worker antigo trata
   * todo job como exclusão de conta e chamaria o finalize com a conta da família.
   */
  claimDue(
    now: Date,
    leaseExpiredBefore: Date,
    scopes: readonly CreationCleanupScope[],
  ): Promise<CreationCleanupJob | null>
  /**
   * `revision`: required to complete a subject erasure (fencing); ignored by the other queues. A
   * fail without it still reaches the subject erasure by id (it only releases and reschedules).
   */
  complete(id: string, now: Date, revision?: number): Promise<boolean>
  fail(id: string, error: string, now: Date, retryAt: Date, revision?: number): Promise<boolean>
}
