import type {
  CanonicalObjectRetirementJob,
  CanonicalObjectRetirementReceipt,
} from '@sistemazero/core/creations/canonical-object-retirement'

export interface CanonicalCreationRetirementRepository {
  /** Somente objetos canônicos sem referência viva, depois da carência e sob trava de quota. */
  claim(now: Date, leaseExpiredBefore: Date): Promise<CanonicalObjectRetirementJob | null>
  /** Confirmação externa e retirada da fila geram um único recibo durável na mesma TX. */
  confirm(job: CanonicalObjectRetirementJob, now: Date): Promise<CanonicalObjectRetirementReceipt>
  fail(job: CanonicalObjectRetirementJob, retryAt: Date): Promise<boolean>
}
