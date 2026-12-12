import {
  FAMILY_DEPENDENCY_FACTS_PATH,
  FamilyDependencyFactsRequestSchema,
  FamilyDependencyFactsSchema,
} from '@sistemazero/core/family-continuity'
import type { FamilyDependencyFactsReader } from '../../domain/ports/family-dependency-facts.port'
import {
  type FamilyDependencyGatewayOptions,
  postFamilyDependencyFrame,
} from './family-dependency-http'

/** Uma chamada em lote dentro do prazo original; sem cache, retry ou redirecionamento. */
export function createFamilyDependencyFactsHttpGateway(
  options: FamilyDependencyGatewayOptions,
): FamilyDependencyFactsReader {
  return {
    read: (input, signal) =>
      postFamilyDependencyFrame(
        options,
        FAMILY_DEPENDENCY_FACTS_PATH,
        input,
        FamilyDependencyFactsRequestSchema,
        FamilyDependencyFactsSchema,
        signal,
      ),
  }
}
