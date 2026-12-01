import type { BoletoDetails } from '../../../domain/payment/payment.aggregate'
import type {
  CreatedChargeObservation,
  CreatedSubscriptionObservation,
  ProviderFinancialReviewReason,
} from '../../../domain/ports/provider-creation-observation'
import { ProviderCreationEvidenceError } from '../../../domain/ports/provider-creation-observation'
import { cardFailureReason } from './card-failure-reason'
import {
  mapCardStatus,
  mapCobrancasStatus,
  mapSubscriptionStatus,
  parseProviderDate,
} from './efi-cobrancas.mapper'

type ObjectValue = Record<string, unknown>
const maxInteger = BigInt(Number.MAX_SAFE_INTEGER)
const chargeStatuses = new Set([
  'new',
  'waiting',
  'identified',
  'approved',
  'link',
  'unpaid',
  'canceled',
  'contested',
  'paid',
  'settled',
  'refunded',
  'expired',
])

function invalid(): never {
  throw new ProviderCreationEvidenceError()
}
function object(value: unknown): ObjectValue {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return invalid()
  return value as ObjectValue
}
function integer(value: unknown): bigint {
  if (
    (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1) &&
    (typeof value !== 'string' || !/^[1-9]\d{0,15}$/.test(value))
  )
    return invalid()
  const result = BigInt(value)
  return result > maxInteger ? invalid() : result
}
function id(value: unknown): string {
  if (typeof value === 'string' && /^[1-9]\d{0,63}$/.test(value)) return value
  return integer(value).toString()
}
function reference(value: unknown): string | null {
  if (value === undefined || value === null || value === '') return null
  if (typeof value !== 'string' || !/^[\x20-\x7e]{1,256}$/.test(value)) return invalid()
  return value
}
function currency(data: ObjectValue): 'BRL' {
  if (data.currency !== undefined && data.currency !== 'BRL') return invalid()
  return 'BRL' // The documented Efí Pix/Cobranças contracts settle BRL.
}
function principal(data: ObjectValue): bigint {
  if (!Array.isArray(data.items) || data.items.length < 1 || data.items.length > 256)
    return invalid()
  let result = 0n
  for (const value of data.items) {
    const item = object(value)
    result += integer(item.value) * integer(item.amount)
    if (result > maxInteger) return invalid()
  }
  return result
}

/** Calendar validation comes before the legacy timezone conversion; no Date overflow or numeric epoch fallback. */
function recordedDate(value: unknown): Date {
  if (typeof value !== 'string') return invalid()
  const parts =
    /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})?$/.exec(
      value,
    )
  if (!parts) return invalid()
  const year = Number(parts[1]),
    month = Number(parts[2]),
    day = Number(parts[3])
  const hour = Number(parts[4]),
    minute = Number(parts[5]),
    second = Number(parts[6])
  const calendar = new Date(Date.UTC(year, month - 1, day, hour, minute, second))
  if (
    calendar.getUTCFullYear() !== year ||
    calendar.getUTCMonth() + 1 !== month ||
    calendar.getUTCDate() !== day ||
    calendar.getUTCHours() !== hour ||
    calendar.getUTCMinutes() !== minute ||
    calendar.getUTCSeconds() !== second
  )
    return invalid()
  const zoned = /(?:Z|[+-]\d{2}:\d{2})$/.test(value)
  const fraction = /\.(\d{1,3})$/.exec(value)?.[1]
  const parsed = parseProviderDate(
    !zoned && fraction ? value.slice(0, value.lastIndexOf('.')) : value,
  )
  if (parsed && !zoned && fraction)
    parsed.setTime(parsed.getTime() + Number(fraction.padEnd(3, '0')))
  return parsed && Number.isFinite(parsed.getTime()) ? parsed : invalid()
}

function chargePaidAt(data: ObjectValue, card: boolean): Date | undefined {
  // Efí `settled` is a manual mark, not a confirmed receipt. It can bind identity but never prove cash.
  if (data.status === 'settled') return undefined
  if (data.paid_at !== undefined && data.paid_at !== null) return recordedDate(data.paid_at)
  if (data.history !== undefined) {
    if (!Array.isArray(data.history) || data.history.length > 4096) return invalid()
    const recorded = new Map<number, Date>()
    for (const entry of data.history) {
      const item = object(entry)
      if (item.status === 'paid' || (card && item.status === 'approved')) {
        const date = recordedDate(item.created_at)
        recorded.set(date.getTime(), date)
      }
    }
    if (recorded.size > 1) return invalid()
    if (recorded.size === 1) return [...recorded.values()][0]
  }
  if (card && data.payment !== undefined && data.payment !== null) {
    const payment = object(data.payment)
    if (payment.created_at !== undefined && payment.created_at !== null)
      return recordedDate(payment.created_at)
  }
  return undefined
}

function instruction(value: unknown, maxLength: number): string {
  if (
    typeof value !== 'string' ||
    value.length < 1 ||
    value.length > maxLength ||
    [...value].some((character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127)
  )
    return invalid()
  return value
}

function boletoInstructions(payment: ObjectValue | null): BoletoDetails | undefined {
  if (payment?.banking_billet === undefined || payment.banking_billet === null) return undefined
  const billet = object(payment.banking_billet)
  const barcode = billet.barcode == null ? undefined : instruction(billet.barcode, 128)
  if (barcode && !/^[0-9. ]+$/.test(barcode)) return invalid()
  const pdf = billet.pdf == null ? undefined : object(billet.pdf).charge
  const pdfUrl = pdf == null ? undefined : instruction(pdf, 2048)
  if (pdfUrl) {
    let url: URL
    try {
      url = new URL(pdfUrl)
    } catch {
      return invalid()
    }
    if (url.protocol !== 'https:' || url.username || url.password) return invalid()
  }
  // The provider's barcode field is its printable digitable line. Missing instructions stay unknown.
  return barcode && pdfUrl ? { barcode, digitableLine: barcode, pdfUrl } : undefined
}

export function parseCreatedCharge(raw: unknown, expectedId: string): CreatedChargeObservation {
  const data = object(object(raw).data)
  const providerPaymentId = id(data.charge_id)
  if (providerPaymentId !== expectedId) return invalid()
  const payment = data.payment === undefined || data.payment === null ? null : object(data.payment)
  const method =
    payment?.method === 'credit_card'
      ? 'CREDIT_CARD'
      : payment?.method === 'banking_billet'
        ? 'BOLETO'
        : null
  if (payment?.method !== undefined && payment.method !== null && !method) return invalid()
  if (typeof data.status !== 'string' || !chargeStatuses.has(data.status)) return invalid()
  const status =
    method === 'CREDIT_CARD' ? mapCardStatus(data.status) : mapCobrancasStatus(data.status)
  const amountInCents = principal(data)
  const reviewReason: ProviderFinancialReviewReason | undefined =
    data.status === 'settled'
      ? 'MANUAL_SETTLEMENT'
      : data.status === 'contested'
        ? 'CONTESTED'
        : data.status === 'refunded'
          ? 'REFUND_OBSERVED'
          : undefined
  if (method === 'CREDIT_CARD' && integer(data.total) !== amountInCents) return invalid()
  return {
    providerPaymentId,
    localReference: reference(data.custom_id),
    method,
    currency: currency(data),
    amountInCents,
    status,
    paidAt:
      status === 'PAID' && !reviewReason
        ? (chargePaidAt(data, method === 'CREDIT_CARD') ?? null)
        : null,
    ...(reviewReason ? { reviewReason } : {}),
    ...(method === 'BOLETO' && payment?.banking_billet != null
      ? { boleto: boletoInstructions(payment) }
      : {}),
    ...(method === 'CREDIT_CARD' && status === 'FAILED'
      ? { failureReason: cardFailureReason(data) }
      : {}),
  }
}

export function parseCreatedSubscription(
  raw: unknown,
  expectedId: string,
): CreatedSubscriptionObservation {
  const data = object(object(raw).data)
  const providerSubscriptionId = id(data.subscription_id)
  if (
    providerSubscriptionId !== expectedId ||
    typeof data.status !== 'string' ||
    !['new', 'active', 'canceled', 'expired'].includes(data.status)
  )
    return invalid()
  if (
    data.payment_method !== undefined &&
    data.payment_method !== null &&
    data.payment_method !== 'credit_card'
  )
    return invalid()
  const plan = object(data.plan)
  const repeats = plan.repeats === null ? null : Number(integer(plan.repeats))
  return {
    providerSubscriptionId,
    localReference: reference(data.custom_id),
    currency: currency(data),
    amountInCents: integer(data.value),
    status: mapSubscriptionStatus(data.status),
    method: data.payment_method === 'credit_card' ? 'CREDIT_CARD' : null,
    planId: id(plan.plan_id),
    intervalMonths: Number(integer(plan.interval)),
    repeats,
  }
}

function pixAmount(value: unknown): bigint {
  if (typeof value !== 'string' || !/^(?:0|[1-9]\d{0,13})\.\d{2}$/.test(value)) return invalid()
  const result = BigInt(value.replace('.', ''))
  return result > 0n && result <= maxInteger ? result : invalid()
}

export function parseCreatedPix(raw: unknown, expectedTxid: string): CreatedChargeObservation {
  const data = object(raw)
  if (data.txid !== expectedTxid || !/^[a-zA-Z0-9]{26,35}$/.test(expectedTxid)) return invalid()
  if (
    typeof data.status !== 'string' ||
    !['ATIVA', 'CONCLUIDA', 'REMOVIDA_PELO_USUARIO_RECEBEDOR', 'REMOVIDA_PELO_PSP'].includes(
      data.status,
    )
  )
    return invalid()
  const amountInCents = pixAmount(object(data.valor).original)
  const status =
    data.status === 'CONCLUIDA' ? 'PAID' : data.status === 'ATIVA' ? 'PENDING' : 'EXPIRED'
  const copiaECola = data.pixCopiaECola == null ? undefined : instruction(data.pixCopiaECola, 4096)
  const locationId = data.loc == null ? undefined : id(object(data.loc).id)
  let expiresAt: Date | undefined
  if (data.calendario != null) {
    const calendar = object(data.calendario)
    if (calendar.criacao != null && calendar.expiracao != null) {
      if (
        typeof calendar.criacao !== 'string' ||
        !/(?:Z|[+-]\d{2}:\d{2})$/.test(calendar.criacao) ||
        typeof calendar.expiracao !== 'number' ||
        !Number.isSafeInteger(calendar.expiracao) ||
        calendar.expiracao < 1
      )
        return invalid()
      expiresAt = new Date(recordedDate(calendar.criacao).getTime() + calendar.expiracao * 1000)
      if (!Number.isFinite(expiresAt.getTime()) || expiresAt.getUTCFullYear() > 9999)
        return invalid()
    }
  }
  let paidAt: Date | undefined
  let reviewReason: ProviderFinancialReviewReason | undefined
  if (data.pix !== undefined) {
    if (!Array.isArray(data.pix) || data.pix.length > 100) return invalid()
    let received = 0n
    for (const value of data.pix) {
      const pix = object(value)
      const receivedAmount = pixAmount(pix.valor)
      if (pix.devolucoes !== undefined) {
        if (!Array.isArray(pix.devolucoes) || pix.devolucoes.length > 100) return invalid()
        for (const value of pix.devolucoes) {
          const refund = object(value)
          if (
            typeof refund.id !== 'string' ||
            !/^[a-zA-Z0-9]{1,35}$/.test(refund.id) ||
            typeof refund.status !== 'string' ||
            !['EM_PROCESSAMENTO', 'DEVOLVIDO', 'NAO_REALIZADO'].includes(refund.status) ||
            pixAmount(refund.valor) > receivedAmount
          )
            return invalid()
          // A warning, not confirmation of a full refund. The request instant is not settlement.
          reviewReason = 'REFUND_OBSERVED'
        }
      }
      received += receivedAmount
      if (status === 'PAID' && data.pix.length === 1 && pix.horario !== undefined) {
        if (typeof pix.horario !== 'string' || !/(?:Z|[+-]\d{2}:\d{2})$/.test(pix.horario))
          return invalid()
        paidAt = recordedDate(pix.horario)
      }
    }
    if (status === 'PAID' && data.pix.length > 0 && received !== amountInCents) return invalid()
  }
  return {
    providerPaymentId: expectedTxid,
    localReference: expectedTxid,
    method: 'PIX',
    currency: currency(data),
    amountInCents,
    status,
    paidAt: reviewReason ? null : (paidAt ?? null),
    ...(reviewReason ? { reviewReason } : {}),
    ...(copiaECola ? { pixQrCode: { copiaECola, ...(locationId ? { locationId } : {}) } } : {}),
    ...(expiresAt ? { expiresAt } : {}),
  }
}
