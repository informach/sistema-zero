import {
  FamilyOwnedRenewalPageSchema,
  type FamilyRenewalContract,
  type FamilyRenewalFamiliesPage,
  FamilyRenewalFamiliesPageSchema,
  type FamilyRenewalPage,
  FamilyRenewalPageSchema,
  type FamilyRenewalStatus,
} from '@sistemazero/core/commerce/family-renewal'
import { apiSend } from './api'

export type RenewalContract = FamilyRenewalContract
export type ScopedRenewalContract = RenewalContract & { familyId: string }
export type RenewalFamily = FamilyRenewalFamiliesPage['families'][number]
export type CaptureRenewalInstance = () => () => boolean

const dates = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'medium',
  timeZone: 'America/Sao_Paulo',
})
export const renewalDate = (value: string) => dates.format(new Date(value))
export const renewalKey = (item: RenewalContract) => item.target.subscriptionId
export const renewalFamilyKey = (item: RenewalFamily) => item.familyId
export function renewalFamilyLabel(family: RenewalFamily): string {
  const other = family.adults.find((adult) => !adult.isViewer)
  return `${other?.nickname ? `Você e ${other.nickname}` : other ? 'Você e outro adulto' : 'Sua família'} · desde ${renewalDate(family.createdAt)}`
}
export const RENEWAL_STATUS: Record<FamilyRenewalStatus, string> = {
  pending: 'Aguardando confirmação',
  renewing: 'Renovação ativa',
  cancellation_pending: 'Interrupção em confirmação',
  canceled: 'Renovação interrompida',
  expired: 'Assinatura encerrada',
  needs_review: 'Precisamos conferir este pedido',
}
export function renewalSessionEnded(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    (error.status === 401 || error.status === 403 || error.status === 409)
  )
}
export async function readRenewalFamilies(
  viewerId: string,
  cursor: string | null,
  signal: AbortSignal,
) {
  const page = FamilyRenewalFamiliesPageSchema.parse(
    await apiSend<unknown>(
      '/api/familia/conta/renovacao/familias',
      'POST',
      cursor ? { cursor } : {},
      { 'x-sz-viewer': viewerId },
      { signal },
    ),
  )
  return { items: page.families, nextCursor: page.nextCursor }
}
export async function readRenewalContracts(
  viewerId: string,
  familyId: string,
  cursor: FamilyRenewalPage['nextCursor'],
  signal: AbortSignal,
) {
  const page = FamilyRenewalPageSchema.parse(
    await apiSend<unknown>(
      '/api/familia/conta/renovacao/contratos',
      'POST',
      { familyId, ...(cursor ? { cursor } : {}) },
      { 'x-sz-viewer': viewerId },
      { signal },
    ),
  )
  if (page.familyId !== familyId) throw new Error('Resposta de outra família')
  return {
    items: page.items.map((item) => ({ ...item, familyId })),
    nextCursor: page.nextCursor,
  }
}

export async function readOwnedRenewalContracts(
  viewerId: string,
  cursor: FamilyRenewalPage['nextCursor'],
  signal: AbortSignal,
) {
  return FamilyOwnedRenewalPageSchema.parse(
    await apiSend<unknown>(
      '/api/familia/conta/renovacao/contratados',
      'POST',
      cursor ? { cursor } : {},
      { 'x-sz-viewer': viewerId },
      { signal },
    ),
  )
}
