import type { GrantSource } from '@sistemazero/core/access-rights'
import type { AuthorityWindowClock } from '@sistemazero/core/contracts'
import type {
  FamilyDependencyFacts,
  FamilyDependencyFactsRequest,
} from '@sistemazero/core/family-continuity'

/** Fatos privados atuais do Auth; não significam licença nem permissão de acompanhamento. */
export interface FamilyDependencyFactsReader {
  read(request: FamilyDependencyFactsRequest, signal?: AbortSignal): Promise<FamilyDependencyFacts>
}

export type FamilyDependencySource = Pick<GrantSource, 'kind' | 'id'>

/** Pré-leitura sem travas comerciais. A escrita deve conferir novamente a fonte real. */
export interface FamilyDependencySourceReader {
  requiresDependency(source: FamilyDependencySource, window: AuthorityWindowClock): Promise<boolean>
}
