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
 * A subject erasure carries the lease token of this claim: complete/fail must send it back, and a
 * stale token (the erasure was repeated or re-claimed since) changes nothing.
 */
export type CreationCleanupJob = CreationCleanupFields &
  (
    | { scope?: Exclude<CreationCleanupScope, 'subject-erasure'>; accountId: string }
    | { scope: 'gallery'; accountId: null }
    | { scope: 'subject-erasure'; accountId: null; leaseToken: string }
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
  /** `leaseToken`: required by the subject-erasure queue (fencing); ignored by the others. */
  complete(id: string, now: Date, leaseToken?: string): Promise<boolean>
  fail(id: string, error: string, now: Date, retryAt: Date, leaseToken?: string): Promise<boolean>
}
