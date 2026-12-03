import type {
  ActivityLibraryCommercialAnswer,
  ActivityLibraryCommercialQuery,
} from '@sistemazero/core/activity-library'

/** Prova privada de metadados, nunca corpo público, licença ou aceite comercial. */
export interface QualifiedFamilyLibraryDirectory {
  readonly answer: ActivityLibraryCommercialAnswer
  assertCurrent(): number
}
export interface FamilyLibraryDirectory {
  read(query: ActivityLibraryCommercialQuery): Promise<QualifiedFamilyLibraryDirectory>
}
