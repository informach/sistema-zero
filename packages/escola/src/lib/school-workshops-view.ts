import {
  SCHOOL_EDUCATOR_LABEL_NAMES,
  SCHOOL_WORKSHOP_ACTION_LABELS,
  SCHOOL_WORKSHOP_FORMAT_LABELS,
  type SchoolDelegationStatus,
  type SchoolEducatorDelegationView,
  type SchoolWorkshopMaterialization,
  type SchoolWorkshopScheduleView,
} from '@sistemazero/core/institutions'
import type { ChipTone } from '@/components/escola-ui'

/**
 * As oficinas da escola no app Escola (E-9): as frases e as contas das telas, puras (testadas sem
 * Next). A régua de verdade é do Core e do serviço das escolas; aqui só o que a tela mostra.
 */

const DELEGATION_STATUS: Record<SchoolDelegationStatus, { tone: ChipTone; text: string }> = {
  ativa: { tone: 'ok', text: 'Ativa' },
  agendada: { tone: 'wait', text: 'Começa depois' },
  vencida: { tone: 'mute', text: 'Vencida' },
  revogada: { tone: 'mute', text: 'Revogada' },
}

export function delegationChip(status: SchoolDelegationStatus): { tone: ChipTone; text: string } {
  return DELEGATION_STATUS[status]
}

/** "Professor(a) · Conduzir, Auxiliar · Presencial" */
export function delegationSummary(delegation: SchoolEducatorDelegationView): string {
  const actions = delegation.actions.map((action) => SCHOOL_WORKSHOP_ACTION_LABELS[action])
  const formats = delegation.formats.map((format) => SCHOOL_WORKSHOP_FORMAT_LABELS[format])
  return [
    SCHOOL_EDUCATOR_LABEL_NAMES[delegation.label],
    actions.join(', '),
    formats.join(', '),
  ].join(' · ')
}

/** A turma da agenda no Members, em texto (sempre com palavras, nunca só a cor). */
export function materializationChip(
  value: SchoolWorkshopMaterialization | null,
  status: SchoolWorkshopScheduleView['status'],
): { tone: ChipTone; text: string } {
  if (status === 'cancelada') return { tone: 'mute', text: 'Cancelada' }
  if (status === 'reagendada') return { tone: 'mute', text: 'Reagendada' }
  if (!value || value.state === 'pending') return { tone: 'wait', text: 'Montando a turma' }
  if (value.state === 'refused') return { tone: 'bad', text: 'Não montou' }
  return { tone: 'ok', text: 'Turma pronta' }
}

/** Quantos alunos ficaram de fora por não ter a vaga da escola (a coordenação resolve). */
export function excludedText(value: SchoolWorkshopMaterialization | null): string | null {
  const count = value?.state === 'done' ? value.excludedProfileIds.length : 0
  if (!count) return null
  return count === 1
    ? '1 aluno ficou de fora: falta a vaga da escola para ele.'
    : `${count} alunos ficaram de fora: falta a vaga da escola para eles.`
}

/**
 * O instante de um encontro a partir do dia e da hora que a pessoa digitou, no horário de São
 * Paulo (sem horário de verão desde 2019: sempre -03:00). `null` quando o dia ou a hora não valem.
 */
export function encounterInstant(day: string, time: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !/^\d{2}:\d{2}$/.test(time)) return null
  const value = `${day}T${time}:00-03:00`
  return Number.isFinite(Date.parse(value)) ? value : null
}

/** Os encontros da agenda: um por aula, com o mesmo horário e a mesma duração em cada dia. */
export function buildEncounters(
  lessonIds: readonly string[],
  days: readonly string[],
  time: string,
  durationMinutes: number,
): { lessonId: string; startsAt: string; endsAt: string }[] | null {
  if (days.length !== lessonIds.length || durationMinutes < 1 || durationMinutes > 240) return null
  const encounters: { lessonId: string; startsAt: string; endsAt: string }[] = []
  for (const [index, lessonId] of lessonIds.entries()) {
    const startsAt = encounterInstant(days[index] ?? '', time)
    if (!startsAt) return null
    const endsAt = new Date(Date.parse(startsAt) + durationMinutes * 60_000).toISOString()
    encounters.push({ lessonId, startsAt, endsAt })
  }
  return encounters
}
