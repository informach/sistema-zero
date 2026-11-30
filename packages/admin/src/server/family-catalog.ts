import 'server-only'
import type {
  FamilyCatalogPreparation,
  FamilyCatalogSourceView,
} from '@sistemazero/core/family-commerce'
import { type GatewayResponse, gatewayFetch } from './gateway'

export function readFamilyCatalogSource(): Promise<GatewayResponse<FamilyCatalogSourceView>> {
  return gatewayFetch('/catalog/admin/family-prices/source')
}
export function prepareFamilyCatalog(
  body: unknown,
): Promise<GatewayResponse<FamilyCatalogPreparation>> {
  return gatewayFetch('/catalog/admin/family-prices/prepare', { method: 'POST', body })
}
