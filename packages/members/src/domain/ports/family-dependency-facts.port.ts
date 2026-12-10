import type {
  FamilyDependencyFacts,
  FamilyDependencyFactsRequest,
} from '@sistemazero/core/family-continuity'

/** Fatos privados atuais do Auth; não significam licença nem permissão de acompanhamento. */
export interface FamilyDependencyFactsReader {
  read(request: FamilyDependencyFactsRequest, signal?: AbortSignal): Promise<FamilyDependencyFacts>
}
