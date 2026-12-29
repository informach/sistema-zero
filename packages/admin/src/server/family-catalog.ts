import 'server-only'
import { ActivityLibraryCommercialSearchSchema } from '@sistemazero/core/activity-library'
import type {
  FamilyCatalogPreparation,
  FamilyCatalogSourceView,
  FamilyPreparedPricingView,
  FamilyPriceApproval,
  FamilyPricingStateView,
} from '@sistemazero/core/family-commerce'
import { FamilyPricingStateRequestSchema } from '@sistemazero/core/family-commerce'
import { IDENTITY_UUID_PATTERN, IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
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
const invalid = {
  status: 400,
  body: { error: { code: 'VALIDATION_ERROR', message: 'Consulta comercial inválida.' } },
} as const
export function readFamilyPricingState(
  input: unknown = {},
): Promise<GatewayResponse<FamilyPricingStateView> | typeof invalid> {
  const parsed = FamilyPricingStateRequestSchema.safeParse(input)
  if (!parsed.success) return Promise.resolve(invalid)
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(parsed.data))
    if (value !== undefined) query.set(key, String(value))
  return gatewayFetch<FamilyPricingStateView>(`/catalog/admin/family-prices/state?${query}`)
}
export function readFamilyCatalogLibrarySource(
  body: unknown,
): Promise<GatewayResponse<FamilyCatalogSourceView> | typeof invalid> {
  const parsed = z.strictObject({ libraryId: IdentityUuidSchema }).safeParse(body)
  if (!parsed.success) return Promise.resolve(invalid)
  return gatewayFetch<FamilyCatalogSourceView>('/catalog/admin/family-prices/source/library', {
    method: 'POST',
    body: parsed.data,
  })
}
export function searchFamilyCatalogLibraries(body: unknown): Promise<GatewayResponse<unknown>> {
  const parsed = ActivityLibraryCommercialSearchSchema.safeParse(body)
  if (!parsed.success) return Promise.resolve(invalid)
  return gatewayFetch('/catalog/admin/family-prices/libraries/search', {
    method: 'POST',
    body: parsed.data,
  })
}
export function readFamilyPreparedPricing(): Promise<GatewayResponse<FamilyPreparedPricingView>> {
  return gatewayFetch('/catalog/admin/family-prices/prepared')
}
export function createFamilyPriceRevision(body: unknown): Promise<GatewayResponse<unknown>> {
  return gatewayFetch('/catalog/admin/family-prices/revisions', { method: 'POST', body })
}
export function familyApprovalScope() {
  return process.env.RAILWAY_PROJECT_ID === '415d5a1c-5f75-432c-8445-b395d0977ce3' &&
    process.env.RAILWAY_ENVIRONMENT_NAME === 'production' &&
    process.env.RAILWAY_ENVIRONMENT_ID === '19c212a5-85c0-493c-9630-a7a0569e8412'
    ? ('sale' as const)
    : ('homologation' as const)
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
