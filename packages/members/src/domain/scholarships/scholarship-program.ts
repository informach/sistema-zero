import type { AccessGrant } from '@sistemazero/core/access-rights'
import { DomainError } from '@sistemazero/core/errors'
import type { LegacyFamilyBridgeRecord } from '@sistemazero/core/family-identity'
import {
  SCHOLARSHIP_EXPIRING_NOTICE_DAYS,
  SCHOLARSHIP_POLICY_VERSION,
  type ScholarshipErrorCode,
  type ScholarshipRenewal,
  type ScholarshipScope,
  ScholarshipScopeError,
  scholarshipDelivery,
} from '@sistemazero/core/scholarships'
import { addSaoPauloCalendarMonths, saoPauloDayKey } from '@sistemazero/core/time'
import { stableAccessId } from '../access-rights/stable-id'

const DAY = 86_400_000

/** Erro de domínio das bolsas; o código decide o status HTTP (SCHOLARSHIP_ERROR_STATUS). */
export class ScholarshipError extends DomainError {
  constructor(
    readonly code: ScholarshipErrorCode,
    message: string,
  ) {
    super(message)
  }
}

export const scholarshipErrors = {
  notFound: () =>
    new ScholarshipError('SCHOLARSHIP_NOT_FOUND', 'Bolsa ou programa não encontrado.'),
  version: () =>
    new ScholarshipError(
      'SCHOLARSHIP_VERSION_CONFLICT',
      'Outra pessoa da equipe alterou este registro. Atualize e tente de novo.',
    ),
  state: (message: string) => new ScholarshipError('SCHOLARSHIP_INVALID_STATE', message),
  budget: (message = 'O orçamento do programa não comporta esta bolsa.') =>
    new ScholarshipError('SCHOLARSHIP_BUDGET_EXHAUSTED', message),
  operation: () =>
    new ScholarshipError(
      'SCHOLARSHIP_OPERATION_CONFLICT',
      'Esta operação já foi usada com outros dados. Recarregue e tente de novo.',
    ),
  sameApprover: () =>
    new ScholarshipError(
      'SCHOLARSHIP_SAME_APPROVER',
      'Quem indicou a criança não aprova a própria indicação. Peça a outra pessoa da administração.',
    ),
  beneficiary: (message: string) =>
    new ScholarshipError('SCHOLARSHIP_BENEFICIARY_NOT_ELIGIBLE', message),
  owner: () =>
    new ScholarshipError(
      'SCHOLARSHIP_OWNER_NOT_AVAILABLE',
      'Na fase atual só existem programas do Sistema Zero; patrocínio institucional vem depois.',
    ),
  scope: (message: string) => new ScholarshipError('SCHOLARSHIP_SCOPE_INVALID', message),
  dependency: (message = 'Não conseguimos conferir a família agora. Nada foi alterado.') =>
    new ScholarshipError('SCHOLARSHIP_DEPENDENCY_UNAVAILABLE', message),
}

export type ScholarshipPeriod = Readonly<{ index: number; startsAt: Date; endsAt: Date }>

/** Período em meses civis de São Paulo, intervalo semiaberto `[início, fim)`. */
export function scholarshipPeriod(
  index: number,
  startsAt: Date,
  months: number,
): ScholarshipPeriod {
  if (!Number.isFinite(startsAt.getTime())) throw new Error('Relógio das bolsas inválido.')
  return { index, startsAt, endsAt: addSaoPauloCalendarMonths(startsAt, months) }
}

export type BudgetState = Readonly<{
  startsOn: string
  endsOn: string
  placesLimit: number | null
  amountLimitCents: number | null
  awardValueCents: number | null
  placesReserved: number
  amountReservedCents: number
}>

/** O orçamento cobre o período pelo dia civil do início (janela semiaberta em São Paulo). */
export function budgetCovers(budget: BudgetState, at: Date) {
  const day = saoPauloDayKey(at)
  return day >= budget.startsOn && day < budget.endsOn
}

/** Uma vaga e o valor de referência; `null` quando qualquer limite seria ultrapassado. */
export function budgetReservation(budget: BudgetState): { places: 1; amountCents: number } | null {
  const amountCents = budget.awardValueCents ?? 0
  if (budget.placesLimit !== null && budget.placesReserved + 1 > budget.placesLimit) return null
  if (
    budget.amountLimitCents !== null &&
    budget.amountReservedCents + amountCents > budget.amountLimitCents
  )
    return null
  return { places: 1, amountCents }
}

/** Decisão da direção (02/12): quem indica não aprova; aprovação só da administração. */
export function assertDistinctApprover(requestedBy: string, approverUserId: string) {
  if (requestedBy === approverUserId) throw scholarshipErrors.sameApprover()
}

/** Revogar devolve só o período que ainda não começou; o período em andamento fica consumido. */
export function refundable(period: Readonly<{ startsAt: Date }>, now: Date) {
  return now.getTime() < period.startsAt.getTime()
}

export function expiringFrom(endsAt: Date) {
  return new Date(endsAt.getTime() - SCHOLARSHIP_EXPIRING_NOTICE_DAYS * DAY)
}

export function renewalsAllowed(renewal: ScholarshipRenewal) {
  return renewal.kind === 'review' ? renewal.maxRenewals : 0
}

/** Família e perfis vêm do Auth (D3): todos ativos, da mesma família e sob guarda familiar. */
export function beneficiaryFamily(
  profileIds: readonly string[],
  records: readonly LegacyFamilyBridgeRecord[],
): string {
  const byProfile = new Map(records.map((record) => [record.profileId, record]))
  let familyId: string | null = null
  for (const profileId of profileIds) {
    const record = byProfile.get(profileId)
    if (!record?.found || record.status !== 'active')
      throw scholarshipErrors.beneficiary('Perfil não encontrado ou inativo.')
    if (record.custody !== 'family_account' || !record.familyId)
      throw scholarshipErrors.beneficiary('O perfil ainda não está sob a guarda de uma família.')
    if (familyId !== null && record.familyId !== familyId)
      throw scholarshipErrors.beneficiary('Os perfis indicados precisam ser da mesma família.')
    familyId = record.familyId
  }
  if (!familyId) throw scholarshipErrors.beneficiary('Indique pelo menos um perfil.')
  return familyId
}

export function scopeCapacity(scope: ScholarshipScope) {
  try {
    return scholarshipDelivery(scope).profileCapacity
  } catch (error) {
    if (error instanceof ScholarshipScopeError) throw scholarshipErrors.scope(error.message)
    throw error
  }
}

/**
 * Concessões da revisão da fonte `scholarship`: os recursos do escopo congelado, para a família,
 * cobrindo do início do primeiro período ao fim do último. Ids estáveis por versão.
 */
export function scholarshipGrants(
  input: Readonly<{
    awardId: string
    familyId: string
    scope: ScholarshipScope
    sourceVersion: number
    startsAt: Date
    endsAt: Date
  }>,
): AccessGrant[] {
  const delivery = scholarshipDelivery(input.scope)
  const beneficiary = { kind: 'family' as const, familyId: input.familyId }
  const source = { kind: 'scholarship' as const, id: input.awardId, version: input.sourceVersion }
  return delivery.resources.map((resource, index) => ({
    id: stableAccessId('scholarship-grant', input.awardId, String(input.sourceVersion), `${index}`),
    beneficiary,
    source,
    resource,
    actions: [...delivery.actions],
    startsAt: input.startsAt.toISOString(),
    endsAt: input.endsAt.toISOString(),
    policyVersion: SCHOLARSHIP_POLICY_VERSION,
    status: 'active',
  }))
}

export function scholarshipCovers(scope: ScholarshipScope, capacity: number) {
  return {
    journey: scope.benefits.journey,
    freeTools: scope.benefits.freeTools,
    game: scope.benefits.game,
    library: scope.benefits.library !== null,
    profileCapacity: capacity,
  }
}
