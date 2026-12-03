import type {
  ActivityLibraryCommercialAnswer,
  ActivityLibraryCommercialQuery,
  ActivityLibraryCommercialSearch,
  ActivityLibraryCommercialSearchPage,
} from '@sistemazero/core/activity-library'

/** Prova privada de metadados, nunca corpo público, licença ou aceite comercial. */
export interface QualifiedFamilyLibraryDirectory {
  readonly answer: ActivityLibraryCommercialAnswer
  /** Menor prazo entre o início original do RPC e a janela do produtor. */
  readonly deadline: number
  assertCurrent(): number
}
export interface FamilyLibraryDirectory {
  read(query: ActivityLibraryCommercialQuery): Promise<QualifiedFamilyLibraryDirectory>
  /** Descoberta de nomes; leitores antigos sem esse recurso recusam a nova consulta. */
  search?(query: ActivityLibraryCommercialSearch): Promise<ActivityLibraryCommercialSearchPage>
}
