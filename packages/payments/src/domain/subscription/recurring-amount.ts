import { DomainError, ValidationError } from '../shared/errors'

/**
 * Valor recorrente da assinatura familiar (proposta Família: "No mensal, o próximo período cobra
 * R$ 297 e os extras ativos pelo preço previamente aceito"). A criança extra que entra numa base
 * mensal paga os dias até o fim do mês numa cobrança única e, daí em diante, entra no valor da
 * mensalidade da base; retirar a extra baixa o valor. Quem pede é o funil, com uma chave por
 * mudança; o Payments guarda cada mudança na própria assinatura (`metadata.recurringAmountChanges`),
 * reserva uma execução única antes do PUT e só confirma após ACK durável dessa chamada e
 * consulta da assinatura na Efí mostrando o valor novo. Uma cobrança que apareça no meio da mudança
 * vai para a equipe: não se sabe com qual valor ela foi gerada.
 */
export const RECURRING_AMOUNT_METADATA_KEY = 'recurringAmountChanges'
export const RECURRING_AMOUNT_HISTORY_LIMIT = 60
/** Mínimo de cobrança no cartão da Efí. */
export const RECURRING_AMOUNT_MIN_CENTS = 300n
const KNOWN_CHARGES_LIMIT = 400

/**
 * `TEAM_CONFIRMED` e `TEAM_RESTORED`: a equipe fechou uma mudança em `REVIEW` depois de conferir a
 * Efí de novo (o valor novo vale / o valor anterior continua). Só elas têm `resolvedBy`.
 */
export type RecurringAmountState =
  | 'REQUESTED'
  | 'CONFIRMED'
  | 'ABANDONED'
  | 'REVIEW'
  | 'TEAM_CONFIRMED'
  | 'TEAM_RESTORED'
const STATES = [
  'REQUESTED',
  'CONFIRMED',
  'ABANDONED',
  'REVIEW',
  'TEAM_CONFIRMED',
  'TEAM_RESTORED',
] as const
export type RecurringAmountTeamResolution = 'TEAM_CONFIRMED' | 'TEAM_RESTORED'
export function isTeamResolution(
  state: RecurringAmountState,
): state is RecurringAmountTeamResolution {
  return state === 'TEAM_CONFIRMED' || state === 'TEAM_RESTORED'
}
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export interface RecurringAmountExecution {
  id: string
  startedAt: string
  outcome: 'EXECUTING' | 'ACKNOWLEDGED' | 'UNKNOWN' | 'NOT_SENT'
  settledAt: string | null
}

export interface RecurringAmountChange {
  /** Chave de quem pediu: a mesma mudança nunca vira duas. */
  key: string
  consumerId: string
  fromCents: string
  toCents: string
  /** Nome do item na Efí (aparece na fatura do cartão). */
  itemName: string
  state: RecurringAmountState
  requestedAt: string
  resolvedAt: string | null
  /** Cobranças que a Efí já tinha quando a mudança foi pedida. */
  knownChargeIds: string[]
  note: string | null
  execution: RecurringAmountExecution | null
  /** Conta da equipe que fechou a revisão; só em `TEAM_CONFIRMED`/`TEAM_RESTORED`. */
  resolvedBy?: string
}

export class RecurringAmountConflictError extends DomainError {
  readonly code = 'RECURRING_AMOUNT_CONFLICT'
}
export class RecurringAmountUnavailableError extends DomainError {
  readonly code = 'RECURRING_AMOUNT_UNAVAILABLE'
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
function text(value: unknown, max: number): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= max
}
function instant(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString() === value
  )
}
function cents(value: unknown): value is string {
  return typeof value === 'string' && /^[1-9][0-9]{0,11}$/.test(value)
}

function readExecution(value: unknown): RecurringAmountExecution | null {
  if (value === null) return null
  if (
    !record(value) ||
    Object.keys(value).length !== 4 ||
    typeof value.id !== 'string' ||
    !UUID.test(value.id) ||
    !instant(value.startedAt) ||
    !(value.settledAt === null || instant(value.settledAt)) ||
    !(
      value.outcome === 'EXECUTING' ||
      value.outcome === 'ACKNOWLEDGED' ||
      value.outcome === 'UNKNOWN' ||
      value.outcome === 'NOT_SENT'
    ) ||
    (value.outcome === 'EXECUTING') !== (value.settledAt === null) ||
    (typeof value.settledAt === 'string' &&
      Date.parse(value.settledAt) < Date.parse(value.startedAt))
  )
    throw new ValidationError('Execução de valor recorrente persistida inválida')
  return {
    id: value.id,
    startedAt: value.startedAt,
    outcome: value.outcome,
    settledAt: value.settledAt,
  }
}

function readOne(value: unknown): RecurringAmountChange {
  const team =
    record(value) && (value.state === 'TEAM_CONFIRMED' || value.state === 'TEAM_RESTORED')
  if (
    !record(value) ||
    Object.keys(value).length !== (team ? 12 : 11) ||
    (team
      ? typeof value.resolvedBy !== 'string' || !UUID.test(value.resolvedBy)
      : 'resolvedBy' in value) ||
    (team && value.note === null) ||
    !text(value.key, 200) ||
    !text(value.consumerId, 200) ||
    !cents(value.fromCents) ||
    !cents(value.toCents) ||
    !text(value.itemName, 120) ||
    typeof value.state !== 'string' ||
    !(STATES as readonly string[]).includes(value.state) ||
    !instant(value.requestedAt) ||
    !(value.resolvedAt === null || instant(value.resolvedAt)) ||
    (value.state === 'REQUESTED') !== (value.resolvedAt === null) ||
    !Array.isArray(value.knownChargeIds) ||
    value.knownChargeIds.length > KNOWN_CHARGES_LIMIT ||
    !value.knownChargeIds.every((id) => text(id, 200)) ||
    !(value.note === null || text(value.note, 500))
  )
    throw new ValidationError('Mudança de valor recorrente persistida inválida')
  const execution = readExecution(value.execution)
  if (
    (execution && Date.parse(execution.startedAt) < Date.parse(value.requestedAt)) ||
    (value.state === 'CONFIRMED' &&
      (execution ? execution.outcome !== 'ACKNOWLEDGED' : value.fromCents !== value.toCents)) ||
    (value.state === 'ABANDONED' && execution?.outcome !== 'NOT_SENT') ||
    (value.state === 'REQUESTED' &&
      execution &&
      execution.outcome !== 'EXECUTING' &&
      execution.outcome !== 'ACKNOWLEDGED') ||
    (execution?.outcome === 'EXECUTING' && value.state !== 'REQUESTED') ||
    (value.state === 'REVIEW' && !execution) ||
    // A equipe só fecha o que a execução deixou em revisão (ACK ou chamada incerta).
    (value.state === 'TEAM_CONFIRMED' && execution?.outcome !== 'ACKNOWLEDGED') ||
    (value.state === 'TEAM_RESTORED' && execution?.outcome !== 'NOT_SENT') ||
    (typeof value.resolvedAt === 'string' &&
      execution?.settledAt &&
      Date.parse(value.resolvedAt) < Date.parse(execution.settledAt))
  )
    throw new ValidationError('Mudança sem prova da execução correspondente')
  return {
    key: value.key,
    consumerId: value.consumerId,
    fromCents: value.fromCents,
    toCents: value.toCents,
    itemName: value.itemName,
    state: value.state as RecurringAmountState,
    requestedAt: value.requestedAt,
    resolvedAt: value.resolvedAt as string | null,
    knownChargeIds: [...(value.knownChargeIds as string[])],
    note: value.note as string | null,
    execution,
    ...(team ? { resolvedBy: value.resolvedBy as string } : {}),
  }
}

/** Leitor estrito: dado torto falha fechado, nunca vira "sem mudanças". */
export function readRecurringAmountChanges(value: unknown): RecurringAmountChange[] {
  if (value === undefined) return []
  if (!Array.isArray(value) || value.length > RECURRING_AMOUNT_HISTORY_LIMIT)
    throw new ValidationError('Histórico de valor recorrente persistido inválido')
  const changes = value.map(readOne)
  if (new Set(changes.map((item) => `${item.consumerId}\u0000${item.key}`)).size !== changes.length)
    throw new ValidationError('Histórico de valor recorrente com chave repetida')
  if (changes.filter((item) => item.state === 'REQUESTED' || item.state === 'REVIEW').length > 1)
    throw new ValidationError('Histórico de valor recorrente com duas mudanças abertas')
  return changes
}

export function recurringAmountOpen(change: Pick<RecurringAmountChange, 'state'>): boolean {
  return change.state === 'REQUESTED' || change.state === 'REVIEW'
}

/**
 * Nova mudança, ou a mesma pela chave. Uma aberta de cada vez (a em revisão também segura);
 * mesma chave com outro valor ou outro nome é conflito.
 */
export function planRecurringAmountChange(
  changes: readonly RecurringAmountChange[],
  input: Readonly<{
    consumerId: string
    key: string
    currentCents: bigint
    toCents: bigint
    itemName: string
    knownChargeIds: readonly string[]
    now: Date
  }>,
): { change: RecurringAmountChange; created: boolean } {
  if (!text(input.key, 200) || !text(input.itemName, 120))
    throw new ValidationError('Chave ou nome do item inválidos')
  if (input.toCents < RECURRING_AMOUNT_MIN_CENTS || input.toCents > 999_999_999_999n)
    throw new ValidationError('Valor recorrente fora do permitido')
  const same = changes.find(
    (item) => item.consumerId === input.consumerId && item.key === input.key,
  )
  if (same) {
    if (same.toCents !== input.toCents.toString() || same.itemName !== input.itemName)
      throw new RecurringAmountConflictError('Esta mudança já foi pedida com outro valor.')
    return { change: same, created: false }
  }
  if (changes.some(recurringAmountOpen))
    throw new RecurringAmountConflictError('Outra mudança de valor ainda está em andamento.')
  if (changes.length >= RECURRING_AMOUNT_HISTORY_LIMIT)
    throw new RecurringAmountUnavailableError('Limite de mudanças de valor desta assinatura.')
  if (input.knownChargeIds.length > KNOWN_CHARGES_LIMIT)
    throw new RecurringAmountUnavailableError('Histórico de cobranças longo demais para conferir.')
  const now = input.now.toISOString()
  const unchanged = input.toCents === input.currentCents
  return {
    created: true,
    change: {
      key: input.key,
      consumerId: input.consumerId,
      fromCents: input.currentCents.toString(),
      toCents: input.toCents.toString(),
      itemName: input.itemName,
      // Mesmo valor: nada a mudar na Efí, a mudança já nasce feita.
      state: unchanged ? 'CONFIRMED' : 'REQUESTED',
      requestedAt: now,
      resolvedAt: unchanged ? now : null,
      knownChargeIds: [...input.knownChargeIds],
      note: null,
      execution: null,
    },
  }
}
