import type { PublicationBinding } from '@sistemazero/core/multiplayer'

export interface HostingFinancialRefreshPort {
  /** Best effort refresh only. Execution must resolve current policy after this returns or fails. */
  execute(binding: PublicationBinding, options?: { signal?: AbortSignal }): Promise<void>
}
