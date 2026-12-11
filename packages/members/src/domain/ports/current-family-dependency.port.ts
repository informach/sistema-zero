import type { AuthorityWindowClock } from '@sistemazero/core/contracts'
import type { FamilyDependencySnapshot } from '../access-rights/family-dependency-snapshot'

/** Deve terminar antes da transação comercial, conservando a janela física de quem chamou. */
export interface CurrentFamilyDependencyReader {
  prepare(
    profileIds: readonly string[],
    window?: AuthorityWindowClock,
  ): Promise<FamilyDependencySnapshot>
}
