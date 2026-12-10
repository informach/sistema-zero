/**
 * A agenda das oficinas da escola (proposta Família, oficinas da escola E-4; desenho em
 * `docs/familias-e-escolas/proposta-tecnica/08-oficinas-institucionais.md`, seções 7 e 8).
 *
 * A escola agenda uma OFERTA (E-3) para uma turma: quem conduz (pessoas com a delegação `conduct`)
 * e um encontro por aula do recorte, na ordem do curso. A reserva é transacional no serviço das
 * escolas: o teto de salas simultâneas do contrato, a mesma turma e a mesma pessoa não se chocam no
 * horário; quando duas agendas disputam o mesmo lugar, uma vence. Reagendar cria uma versão nova e
 * guarda a anterior (o histórico fica). O choque com a agenda de outra escola ou das oficinas
 * oficiais é do Members (E-5), que vê os dois lados sem contar a ninguém qual evento ocupa o horário.
 */

import {
  LIVE_RECORDING_RETENTION_DAYS_MAX,
  LIVE_RECORDING_RETENTION_DAYS_MIN,
} from '../live/recording-policy'
import type { SchoolWorkshopFormat } from './school'

/** Cada encontro dura de 1 minuto a 4 horas (a régua das turmas ao vivo). */
export const SCHOOL_WORKSHOP_ENCOUNTER_MIN_MS = 60_000
export const SCHOOL_WORKSHOP_ENCOUNTER_MAX_MS = 4 * 60 * 60_000

export interface SchoolWorkshopEncounter {
  lessonId: string
  startsAt: string
  endsAt: string
}

/** O que a escola manda ao agendar. */
export interface SchoolWorkshopScheduleInput {
  offeringId: string
  /** A versão da oferta que a pessoa viu (mudou: abrir de novo). */
  offeringVersion: number
  classId: string
  conductorUserIds: string[]
  encounters: SchoolWorkshopEncounter[]
  /**
   * E-8: gravar os encontros online para a turma rever, por N dias. Cada família autoriza no
   * Família; sem a autorização de todas, não grava. Ausente ou `null` = não grava.
   */
  recordingRetentionDays?: number | null
}

/** A mudança de datas, de quem conduz ou da gravação (a oferta e a turma não mudam). */
export interface SchoolWorkshopRescheduleInput {
  /** A versão da agenda que a pessoa viu. */
  version: number
  conductorUserIds: string[]
  encounters: SchoolWorkshopEncounter[]
  recordingRetentionDays?: number | null
}

export const SCHOOL_WORKSHOP_SCHEDULE_STATUSES = ['agendada', 'reagendada', 'cancelada'] as const
export type SchoolWorkshopScheduleStatus = (typeof SCHOOL_WORKSHOP_SCHEDULE_STATUSES)[number]

/**
 * A turma do live da agenda (E-5): `pending` = o Members ainda não respondeu (tentar de novo);
 * `done` = a turma existe (`cohortId`), com quem ficou de fora por não ter a vaga da escola;
 * `refused` = o Members recusou (`reason`: quem conduz já ocupado em outro lugar, curso fora do ar).
 */
export interface SchoolWorkshopMaterialization {
  state: 'pending' | 'done' | 'refused'
  cohortId: string | null
  reason: string | null
  /** Os perfis da turma sem a vaga da escola (a coordenação resolve; ninguém cobra a família). */
  excludedProfileIds: string[]
  /** O encontro de cada aula na turma do live, na ordem (a sala do professor abre por ele). */
  sessions?: { lessonId: string; sessionId: string }[]
  at: string
}

export interface SchoolWorkshopScheduleView {
  id: string
  offeringId: string
  offeringVersion: number
  offeringTitle: string
  format: SchoolWorkshopFormat
  classId: string
  conductorUserIds: string[]
  encounters: SchoolWorkshopEncounter[]
  /** E-8: dias de gravação pedidos pela escola; `null` = não grava. */
  recordingRetentionDays: number | null
  status: SchoolWorkshopScheduleStatus
  version: number
  /** A agenda anterior, quando esta é um reagendamento. */
  previousId: string | null
  /** A agenda nova, quando esta foi reagendada. */
  replacedById: string | null
  createdAt: string
  cancelledAt: string | null
  /** A turma do live (E-5); `null` antes da primeira tentativa. */
  materialization: SchoolWorkshopMaterialization | null
}

/** O mínimo da oferta para conferir a agenda. */
export interface SchoolWorkshopScheduleOffering {
  status: 'ativa' | 'arquivada'
  version: number
  format: SchoolWorkshopFormat
  lessons: readonly { id: string }[]
}

/** E-8: a gravação só no online, com o prazo da régua das oficinas (1 a 90 dias). */
function recordingIssue(value: unknown, format: SchoolWorkshopFormat): string | null {
  if (value === undefined || value === null) return null
  if (format === 'onsite') return 'Encontro presencial não tem gravação.'
  if (
    typeof value !== 'number' ||
    !Number.isInteger(value) ||
    value < LIVE_RECORDING_RETENTION_DAYS_MIN ||
    value > LIVE_RECORDING_RETENTION_DAYS_MAX
  )
    return `A gravação fica disponível de ${LIVE_RECORDING_RETENTION_DAYS_MIN} a ${LIVE_RECORDING_RETENTION_DAYS_MAX} dias.`
  return null
}

/** O que a agenda precisa caber: a oferta, o período das oficinas e o agora. */
export interface SchoolWorkshopScheduleBounds {
  offering: SchoolWorkshopScheduleOffering
  /** Até 4 educadores por unidade (o teto do contrato). */
  maxConductors: number
  /** O primeiro dia do contrato e o último das oficinas (dias de São Paulo), ou `null`. */
  firstDay: string
  lastDay: string | null
  now: number
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/

/** O dia de São Paulo de um instante (`AAAA-MM-DD`). */
export function schoolWorkshopDayOf(instant: number): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(instant))
}

function conductorsIssue(value: unknown, max: number): string | null {
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    value.length > max ||
    new Set(value.map((id) => String(id).toLowerCase())).size !== value.length ||
    value.some((id) => typeof id !== 'string' || !UUID.test(id))
  )
    return `Escolha de 1 a ${max} ${max === 1 ? 'pessoa' : 'pessoas'} para conduzir.`
  return null
}

function encountersIssue(
  value: unknown,
  lessonIds: readonly string[],
  bounds: Pick<SchoolWorkshopScheduleBounds, 'firstDay' | 'lastDay' | 'now'>,
): string | null {
  if (!Array.isArray(value) || value.length !== lessonIds.length)
    return 'Agende um encontro para cada aula da oficina.'
  let previousEnd = Number.NEGATIVE_INFINITY
  for (const [index, raw] of value.entries()) {
    const encounter = raw as Record<string, unknown> | null
    if (
      !encounter ||
      typeof encounter !== 'object' ||
      Object.keys(encounter).some((key) => !['lessonId', 'startsAt', 'endsAt'].includes(key))
    )
      return 'Confira os encontros.'
    if (encounter.lessonId !== lessonIds[index])
      return 'Os encontros seguem as aulas da oficina, na ordem.'
    if (
      typeof encounter.startsAt !== 'string' ||
      typeof encounter.endsAt !== 'string' ||
      !INSTANT.test(encounter.startsAt) ||
      !INSTANT.test(encounter.endsAt)
    )
      return 'Confira a data e o horário de cada encontro.'
    const start = Date.parse(encounter.startsAt)
    const end = Date.parse(encounter.endsAt)
    if (!Number.isFinite(start) || !Number.isFinite(end))
      return 'Confira a data e o horário de cada encontro.'
    if (
      end - start < SCHOOL_WORKSHOP_ENCOUNTER_MIN_MS ||
      end - start > SCHOOL_WORKSHOP_ENCOUNTER_MAX_MS
    )
      return 'Cada encontro dura de 1 minuto a 4 horas.'
    if (start <= bounds.now) return 'Os encontros ficam no futuro.'
    if (start < previousEnd) return 'Um encontro começa depois que o anterior termina.'
    if (schoolWorkshopDayOf(start) < bounds.firstDay)
      return 'Os encontros ficam dentro do contrato.'
    if (bounds.lastDay && schoolWorkshopDayOf(end) > bounds.lastDay)
      return 'Os encontros ficam dentro do período das oficinas.'
    previousEnd = end
  }
  return null
}

/** O motivo da recusa da agenda nova, ou `null`. */
export function schoolWorkshopScheduleIssue(
  value: unknown,
  bounds: SchoolWorkshopScheduleBounds,
): string | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return 'Informe a agenda.'
  const input = value as Record<string, unknown>
  const known = [
    'offeringId',
    'offeringVersion',
    'classId',
    'conductorUserIds',
    'encounters',
    'recordingRetentionDays',
  ]
  if (Object.keys(input).some((key) => !known.includes(key)))
    return 'Informe só o que a agenda pede.'
  if (typeof input.classId !== 'string' || !UUID.test(input.classId)) return 'Escolha a turma.'
  if (bounds.offering.status !== 'ativa') return 'Esta oficina está arquivada.'
  if (input.offeringVersion !== bounds.offering.version)
    return 'A oficina mudou. Abra de novo para agendar a versão de agora.'
  return (
    conductorsIssue(input.conductorUserIds, bounds.maxConductors) ??
    encountersIssue(
      input.encounters,
      bounds.offering.lessons.map((lesson) => lesson.id),
      bounds,
    ) ??
    recordingIssue(input.recordingRetentionDays, bounds.offering.format)
  )
}

/** O motivo da recusa do reagendamento, ou `null`. */
export function schoolWorkshopRescheduleIssue(
  value: unknown,
  bounds: Omit<SchoolWorkshopScheduleBounds, 'offering'> & {
    lessonIds: readonly string[]
    format: SchoolWorkshopFormat
  },
): string | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return 'Informe a nova agenda.'
  const input = value as Record<string, unknown>
  if (
    Object.keys(input).some(
      (key) =>
        !['version', 'conductorUserIds', 'encounters', 'recordingRetentionDays'].includes(key),
    )
  )
    return 'Para trocar a oficina ou a turma, cancele e agende de novo.'
  if (typeof input.version !== 'number' || !Number.isInteger(input.version) || input.version < 1)
    return 'Abra a agenda de novo antes de mudar.'
  return (
    conductorsIssue(input.conductorUserIds, bounds.maxConductors) ??
    encountersIssue(input.encounters, bounds.lessonIds, bounds) ??
    recordingIssue(input.recordingRetentionDays, bounds.format)
  )
}

/** Dois intervalos se cruzam (encostar não é cruzar). */
export function schoolWorkshopOverlaps(
  a: { startsAt: string; endsAt: string },
  b: { startsAt: string; endsAt: string },
): boolean {
  return (
    Date.parse(a.startsAt) < Date.parse(b.endsAt) && Date.parse(b.startsAt) < Date.parse(a.endsAt)
  )
}

/** A agenda em vigor ocupa sala, turma e pessoas (a reagendada e a cancelada não ocupam). */
export function schoolWorkshopScheduleHolds(status: SchoolWorkshopScheduleStatus): boolean {
  return status === 'agendada'
}

/** O que já está reservado, para conferir o choque. */
export interface SchoolWorkshopBooking {
  id: string
  classId: string
  conductorUserIds: readonly string[]
  encounters: readonly { startsAt: string; endsAt: string }[]
}

/**
 * O choque da agenda nova com as reservas em vigor da escola, ou `null`: a mesma turma, a mesma
 * pessoa, ou mais salas ao mesmo tempo do que o contrato tem. `ignoreId` é a agenda que está sendo
 * reagendada (ela sai quando a nova entra).
 */
export function schoolWorkshopScheduleClash(
  candidate: Omit<SchoolWorkshopBooking, 'id'>,
  booked: readonly SchoolWorkshopBooking[],
  simultaneousRooms: number,
  ignoreId: string | null = null,
): string | null {
  const others = booked.filter((booking) => booking.id !== ignoreId)
  for (const encounter of candidate.encounters) {
    const crossing = others.filter((booking) =>
      booking.encounters.some((other) => schoolWorkshopOverlaps(encounter, other)),
    )
    if (crossing.some((booking) => booking.classId === candidate.classId))
      return 'Esta turma já tem uma oficina neste horário.'
    if (
      crossing.some((booking) =>
        booking.conductorUserIds.some((id) => candidate.conductorUserIds.includes(id)),
      )
    )
      return 'Uma das pessoas que conduzem já tem outra oficina neste horário.'
    if (crossing.length >= simultaneousRooms)
      return simultaneousRooms === 1
        ? 'O contrato tem uma sala por vez, e ela já está reservada neste horário.'
        : `O contrato tem ${simultaneousRooms} salas ao mesmo tempo, e elas já estão reservadas neste horário.`
  }
  return null
}
