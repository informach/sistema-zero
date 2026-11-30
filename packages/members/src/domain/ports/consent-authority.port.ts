import type { ConsentSelection, CurrentConsentState } from '@sistemazero/core/consents'

/** Auth owns versioned family decisions. A commercial grant or operational preference is not consent. */
export interface ConsentAuthority {
  current(selection: ConsentSelection): Promise<CurrentConsentState>
}
