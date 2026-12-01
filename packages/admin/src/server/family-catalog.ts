import 'server-only'
import type {
  FamilyCatalogPreparation,
  FamilyCatalogSourceView,
  FamilyPreparedPricingView,
  FamilyPriceApproval,
  FamilyPricingStateView,
} from '@sistemazero/core/family-commerce'
import { IDENTITY_UUID_PATTERN } from '@sistemazero/core/identity'
import { type GatewayResponse, gatewayFetch } from './gateway'

const UUID = new RegExp(IDENTITY_UUID_PATTERN)

export function readFamilyCatalogSource(): Promise<GatewayResponse<FamilyCatalogSourceView>> {
  return gatewayFetch('/catalog/admin/family-prices/source')
}
export function prepareFamilyCatalog(
  body: unknown,
): Promise<GatewayResponse<FamilyCatalogPreparation>> {
  return gatewayFetch('/catalog/admin/family-prices/prepare', { method: 'POST', body })
}
export function readFamilyPricingState(): Promise<GatewayResponse<FamilyPricingStateView>> {
  return gatewayFetch('/catalog/admin/family-prices/state')
}
export function readFamilyPreparedPricing(): Promise<GatewayResponse<FamilyPreparedPricingView>> {
  return gatewayFetch('/catalog/admin/family-prices/prepared')
}
export function createFamilyPriceRevision(body: unknown): Promise<GatewayResponse<unknown>> {
  return gatewayFetch('/catalog/admin/family-prices/revisions', { method: 'POST', body })
}
export function registerFamilyPriceApproval(
  body: unknown,
): Promise<GatewayResponse<FamilyPriceApproval>> {
  return gatewayFetch('/catalog/admin/family-prices/approvals', { method: 'POST', body })
}

/** Revoga um aceite; o id só vai na URL do gateway depois de validado. */
export function revokeFamilyPriceApproval(
  id: string,
  body: unknown,
): Promise<GatewayResponse<unknown>> {
  if (!UUID.test(id))
    return Promise.resolve({
      status: 404,
      body: { error: { code: 'FAMILY_PRICE_UNAVAILABLE', message: 'Aceite não encontrado.' } },
    })
  return gatewayFetch(`/catalog/admin/family-prices/approvals/${id}/revoke`, {
    method: 'POST',
    body,
  })
}

const NOT_FOUND = {
  status: 404,
  body: { error: { code: 'FAMILY_PRICE_UNAVAILABLE', message: 'Revisão não encontrada.' } },
} as const

/** Publica ou retira uma revisão; o id vai na URL do gateway só depois de validado. */
export function changeFamilyPriceRevision(
  id: string,
  action: 'publish' | 'withdraw',
  body: unknown,
): Promise<GatewayResponse<unknown>> {
  if (!UUID.test(id)) return Promise.resolve(NOT_FOUND)
  return gatewayFetch(`/catalog/admin/family-prices/revisions/${id}/${action}`, {
    method: 'POST',
    body,
  })
}
