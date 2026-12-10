/**
 * A delegação de educador das oficinas da escola (proposta Família, oficinas da escola E-2; desenho
 * em `docs/familias-e-escolas/proposta-tecnica/08-oficinas-institucionais.md`, seção 4).
 *
 * A gestão ou a coordenação concede a uma pessoa da equipe da escola (conta adulta com o convite
 * aceito) as AÇÕES que ela pode fazer nas oficinas, em quais turmas, em quais formatos e por quanto
 * tempo. Professor, tutor e monitor são rótulos: a autoridade vem das ações. Nenhuma delegação dá
 * autoria de curso ou atividade nem o `staff` do Sistema Zero. Mudar a delegação é revogar e
 * conceder outra (o histórico fica).
 */

import {
  SCHOOL_WORKSHOP_FORMAT_LABELS,
  SCHOOL_WORKSHOP_FORMATS,
  type SchoolWorkshopFormat,
  type SchoolWorkshopLimits,
} from './school'

export const SCHOOL_WORKSHOP_ACTIONS = [
  'select_content',
  'schedule',
  'conduct',
  'assist',
  'review_recording',
] as const
export type SchoolWorkshopAction = (typeof SCHOOL_WORKSHOP_ACTIONS)[number]

export const SCHOOL_WORKSHOP_ACTION_LABELS: Readonly<Record<SchoolWorkshopAction, string>> = {
  select_content: 'Escolher o conteúdo',
  schedule: 'Agendar',
  conduct: 'Conduzir',
  assist: 'Auxiliar',
  review_recording: 'Revisar a gravação',
}

export const SCHOOL_EDUCATOR_LABELS = ['professor', 'tutor', 'monitor'] as const
export type SchoolEducatorLabel = (typeof SCHOOL_EDUCATOR_LABELS)[number]

export const SCHOOL_EDUCATOR_LABEL_NAMES: Readonly<Record<SchoolEducatorLabel, string>> = {
  professor: 'Professor(a)',
  tutor: 'Tutor(a)',
  monitor: 'Monitor(a)',
}

/** O que a gestão ou a coordenação manda ao conceder. */
export interface SchoolEducatorDelegationInput {
  userId: string
  label: SchoolEducatorLabel
  actions: SchoolWorkshopAction[]
  /** Todas as turmas da escola, ou só `classIds`. */
  allClasses: boolean
  classIds: string[]
  formats: SchoolWorkshopFormat[]
  /** Dia de São Paulo (`AAAA-MM-DD`). */
  startsOn: string
  endsOn: string | null
}

export const SCHOOL_DELEGATION_STATUSES = ['agendada', 'ativa', 'vencida', 'revogada'] as const
export type SchoolDelegationStatus = (typeof SCHOOL_DELEGATION_STATUSES)[number]

export interface SchoolEducatorDelegationView {
  id: string
  userId: string
  /** O nome da pessoa na equipe (vazio quando ela saiu). */
  name: string
  label: SchoolEducatorLabel
  actions: SchoolWorkshopAction[]
  allClasses: boolean
  classIds: string[]
  formats: SchoolWorkshopFormat[]
  startsOn: string
  endsOn: string | null
  status: SchoolDelegationStatus
  createdAt: string
  revokedAt: string | null
}

/** O mínimo de uma delegação gravada para as contas abaixo. */
export interface SchoolDelegationTerm {
  startsOn: string
  endsOn: string | null
  revokedAt: string | null
}

/** A situação de uma delegação no dia (de São Paulo). */
export function schoolDelegationStatus(
  delegation: SchoolDelegationTerm,
  today: string,
): SchoolDelegationStatus {
  if (delegation.revokedAt) return 'revogada'
  if (delegation.endsOn && delegation.endsOn < today) return 'vencida'
  if (delegation.startsOn > today) return 'agendada'
  return 'ativa'
}

/** A delegação ainda ocupa um lugar de educador (ativa ou agendada). */
export function schoolDelegationHoldsSeat(
  delegation: SchoolDelegationTerm,
  today: string,
): boolean {
  const status = schoolDelegationStatus(delegation, today)
  return status === 'ativa' || status === 'agendada'
}

const DAY = /^\d{4}-\d{2}-\d{2}$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function isDay(value: unknown): value is string {
  if (typeof value !== 'string' || !DAY.test(value)) return false
  const parsed = new Date(`${value}T12:00:00Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

/** O que a delegação precisa caber: os limites do contrato e o próprio contrato. */
export interface SchoolDelegationBounds {
  limits: SchoolWorkshopLimits
  contract: { startsOn: string; endsOn: string | null }
  /** Hoje, em São Paulo. */
  today: string
}

/** O último dia em que as oficinas valem: o fim delas ou o do contrato. */
export function schoolWorkshopsLastDay(
  bounds: Omit<SchoolDelegationBounds, 'today'>,
): string | null {
  return bounds.limits.endsOn ?? bounds.contract.endsOn
}

/** O motivo da recusa da delegação, ou `null`. A forma e o caber no contrato. */
export function schoolEducatorDelegationIssue(
  value: unknown,
  bounds: SchoolDelegationBounds,
): string | null {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    return 'Informe a delegação do educador.'
  const input = value as Record<string, unknown>
  const known = [
    'userId',
    'label',
    'actions',
    'allClasses',
    'classIds',
    'formats',
    'startsOn',
    'endsOn',
  ]
  if (Object.keys(input).some((key) => !known.includes(key)))
    return 'Informe só o que a delegação pede.'
  if (typeof input.userId !== 'string' || !UUID.test(input.userId))
    return 'Escolha a pessoa da equipe.'
  if (!SCHOOL_EDUCATOR_LABELS.includes(input.label as SchoolEducatorLabel))
    return 'Escolha se é professor(a), tutor(a) ou monitor(a).'
  const actions = input.actions
  if (
    !Array.isArray(actions) ||
    actions.length === 0 ||
    new Set(actions).size !== actions.length ||
    actions.some((action) => !SCHOOL_WORKSHOP_ACTIONS.includes(action as SchoolWorkshopAction))
  )
    return 'Escolha ao menos uma ação.'
  if (typeof input.allClasses !== 'boolean') return 'Escolha as turmas.'
  const classIds = input.classIds ?? []
  if (
    !Array.isArray(classIds) ||
    new Set(classIds).size !== classIds.length ||
    classIds.some((id) => typeof id !== 'string' || !UUID.test(id))
  )
    return 'Confira as turmas.'
  if (input.allClasses ? classIds.length > 0 : classIds.length === 0)
    return 'Escolha pelo menos uma turma, ou marque todas as turmas.'
  const formats = input.formats
  if (
    !Array.isArray(formats) ||
    formats.length === 0 ||
    new Set(formats).size !== formats.length ||
    formats.some((format) => !SCHOOL_WORKSHOP_FORMATS.includes(format as SchoolWorkshopFormat))
  )
    return 'Escolha ao menos um formato.'
  const outside = (formats as SchoolWorkshopFormat[]).find(
    (format) => !bounds.limits.formats.includes(format),
  )
  if (outside)
    return `O contrato não tem o formato ${SCHOOL_WORKSHOP_FORMAT_LABELS[outside].toLowerCase()}.`
  if (!isDay(input.startsOn)) return 'Confira a data de início.'
  if (input.endsOn !== null && input.endsOn !== undefined && !isDay(input.endsOn))
    return 'Confira a data de fim.'
  const startsOn = input.startsOn
  const endsOn = (input.endsOn as string | null | undefined) ?? null
  if (startsOn < bounds.today) return 'A delegação começa hoje ou depois.'
  if (startsOn < bounds.contract.startsOn) return 'A delegação começa dentro do contrato.'
  if (endsOn && endsOn < startsOn) return 'O fim vem depois do início.'
  const last = schoolWorkshopsLastDay(bounds)
  if (last && (startsOn > last || (endsOn !== null && endsOn > last)))
    return 'A delegação termina dentro do período das oficinas.'
  return null
}

/** A delegação como fica guardada: listas na ordem da régua, o fim ausente como `null`. */
export function schoolEducatorDelegationOf(
  input: SchoolEducatorDelegationInput,
  bounds: Omit<SchoolDelegationBounds, 'today'>,
): SchoolEducatorDelegationInput {
  return {
    userId: input.userId.toLowerCase(),
    label: input.label,
    actions: SCHOOL_WORKSHOP_ACTIONS.filter((action) => input.actions.includes(action)),
    allClasses: input.allClasses,
    classIds: input.allClasses ? [] : input.classIds.map((id) => id.toLowerCase()).sort(),
    formats: SCHOOL_WORKSHOP_FORMATS.filter((format) => input.formats.includes(format)),
    startsOn: input.startsOn,
    // Sem fim, vale até o fim das oficinas (ou do contrato): a delegação nunca passa do contrato.
    endsOn: input.endsOn ?? schoolWorkshopsLastDay(bounds),
  }
}

/** O pedido de autoridade que o Members faz a cada operação de uma oficina da escola. */
export interface SchoolWorkshopAuthorityQuery {
  userId: string
  action: SchoolWorkshopAction
  /** A turma da escola da oficina (`null` quando a ação não é de uma turma, como escolher conteúdo). */
  classId: string | null
  format: SchoolWorkshopFormat | null
}

export interface SchoolWorkshopAuthorityView {
  allowed: boolean
  /** A delegação que autoriza, para o Members guardar e reconferir (`null` quando recusa). */
  delegationId: string | null
}

/** A delegação gravada, para a conferência da autoridade. */
export interface SchoolDelegationGrant extends SchoolDelegationTerm {
  id: string
  userId: string
  actions: readonly SchoolWorkshopAction[]
  allClasses: boolean
  classIds: readonly string[]
  formats: readonly SchoolWorkshopFormat[]
}

/** A delegação ativa hoje que autoriza a ação pedida, ou `null`. */
export function schoolDelegationAuthorizing(
  delegations: readonly SchoolDelegationGrant[],
  query: SchoolWorkshopAuthorityQuery,
  today: string,
): SchoolDelegationGrant | null {
  return (
    delegations.find(
      (delegation) =>
        delegation.userId === query.userId &&
        schoolDelegationStatus(delegation, today) === 'ativa' &&
        delegation.actions.includes(query.action) &&
        (query.classId === null ||
          delegation.allClasses ||
          delegation.classIds.includes(query.classId)) &&
        (query.format === null || delegation.formats.includes(query.format)),
    ) ?? null
  )
}
