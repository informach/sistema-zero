import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'
import { LIVE_EDUCATOR_ACTIONS, LIVE_EDUCATOR_ROLES } from './educator-scope'
import { LiveRecordingPolicySchema } from './recording-policy'

/**
 * A turma da oficina da escola no live (proposta Família, oficinas da escola E-5; desenho em
 * `docs/familias-e-escolas/proposta-tecnica/08-oficinas-institucionais.md`, seções 3 e 6).
 *
 * A agenda da escola (serviço das escolas, E-4) vira UMA turma do live com dono `institution`: os
 * encontros da agenda, o plano de conteúdo fixado de cada aula, quem conduz com escopo e vigência, e
 * os alunos da turma da escola que têm a vaga da escola. O comando é idempotente pela primeira agenda
 * da cadeia (`rootScheduleId`): reagendar refaz as datas da MESMA turma, sem perder o histórico.
 * Dono institucional não concede autoria do curso. Os formatos da escola: presencial até 40, grupo
 * guiado online até 8 e sala de aula online até 40.
 */
export const LIVE_SCHOOL_WORKSHOP_FORMATS = ['onsite', 'guided_group', 'classroom'] as const
export type LiveSchoolWorkshopFormat = (typeof LIVE_SCHOOL_WORKSHOP_FORMATS)[number]

/** Quem é dono da turma. Ausente = a equipe do Sistema Zero (as oficinas oficiais). */
export interface LiveCohortOwner {
  kind: 'institution'
  institutionId: string
  classId: string
  offeringId: string
  rootScheduleId: string
  scheduleId: string
  scheduleVersion: number
  format: LiveSchoolWorkshopFormat
}

const Instant = z.iso.datetime({ offset: true })

export const LiveSchoolWorkshopCommandSchema = z
  .strictObject({
    institutionId: IdentityUuidSchema,
    classId: IdentityUuidSchema,
    offeringId: IdentityUuidSchema,
    rootScheduleId: IdentityUuidSchema,
    scheduleId: IdentityUuidSchema,
    scheduleVersion: z.number().int().min(1),
    courseId: IdentityUuidSchema,
    title: z.string().trim().min(1).max(160),
    format: z.enum(LIVE_SCHOOL_WORKSHOP_FORMATS),
    conductors: z
      .array(
        z.strictObject({
          userId: IdentityUuidSchema,
          name: z.string().trim().max(80),
          role: z.enum(LIVE_EDUCATOR_ROLES),
          actions: z.array(z.enum(LIVE_EDUCATOR_ACTIONS)).min(1).max(3),
        }),
      )
      .min(1)
      .max(4),
    encounters: z
      .array(z.strictObject({ lessonId: IdentityUuidSchema, startsAt: Instant, endsAt: Instant }))
      .min(1)
      .max(24),
    participants: z
      .array(z.strictObject({ profileId: IdentityUuidSchema, name: z.string().trim().max(80) }))
      .max(40),
    /**
     * E-8: a escola pediu a gravação dos encontros online para a turma rever. Mesma política das
     * oficinas oficiais: só grava com a autorização de CADA família (decisão de 06/12/2026: quem
     * autoriza é a família). Ausente = não grava; no presencial é recusada.
     */
    recordingPolicy: LiveRecordingPolicySchema.nullable().optional(),
  })
  .superRefine((value, ctx) => {
    if (value.recordingPolicy && value.format === 'onsite')
      ctx.addIssue({ code: 'custom', message: 'Encontro presencial não tem gravação.' })
  })
export type LiveSchoolWorkshopCommand = z.infer<typeof LiveSchoolWorkshopCommandSchema>

/**
 * `materialized`: a turma e quem ficou de fora (sem a vaga da escola: a escola avisa a
 * coordenação, sem cobrar a família); `refused`: a frase (uma pessoa já conduz outra coisa no
 * horário, o curso saiu do ar), sem dizer qual evento ocupa o horário.
 */
export const LiveSchoolWorkshopResultSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('materialized'),
    cohortId: IdentityUuidSchema,
    excluded: z.array(z.object({ profileId: IdentityUuidSchema, reason: z.literal('sem_vaga') })),
    /** O encontro de cada aula, na ordem (a sala do professor abre por ele; E-9). */
    sessions: z
      .array(z.object({ lessonId: IdentityUuidSchema, sessionId: IdentityUuidSchema }))
      .max(24)
      .default([]),
  }),
  z.object({ kind: z.literal('refused'), reason: z.string().min(1).max(300) }),
])
export type LiveSchoolWorkshopResult = z.infer<typeof LiveSchoolWorkshopResultSchema>

/** O cancelamento da agenda: a turma fecha (sem apagar). */
export const LiveSchoolWorkshopCancelSchema = z.strictObject({
  institutionId: IdentityUuidSchema,
  rootScheduleId: IdentityUuidSchema,
  scheduleId: IdentityUuidSchema,
})
export type LiveSchoolWorkshopCancel = z.infer<typeof LiveSchoolWorkshopCancelSchema>

/** A modalidade do live para o formato da escola. */
export function liveDeliveryOfSchoolFormat(
  format: LiveSchoolWorkshopFormat,
): 'onsite' | 'online_live' {
  return format === 'onsite' ? 'onsite' : 'online_live'
}

/** O teto de alunos por encontro de cada formato da escola. */
export const LIVE_SCHOOL_WORKSHOP_CAPACITY: Readonly<Record<LiveSchoolWorkshopFormat, number>> =
  Object.freeze({ onsite: 40, guided_group: 8, classroom: 40 })

/**
 * A sala de aula online da escola (E-6): até 40 alunos acompanham UM palco (a professora e o
 * material), cada um no próprio editor. A câmera dos alunos fica desligada; a fala é na vez, uma
 * pessoa por vez, com prazo curto: conceder a vez a alguém tira a de quem falava, e ela vence
 * sozinha. O servidor recusa o microfone fora da vez (o SFU recebe a revogação).
 */
export const LIVE_CLASSROOM_TURN_MS = 2 * 60_000

/** A turma é a sala de aula online de uma escola. */
export function liveIsClassroom(cohort: { owner?: LiveCohortOwner | null }): boolean {
  return cohort.owner?.kind === 'institution' && cohort.owner.format === 'classroom'
}

/** A vez de falar vale agora (concedida e dentro do prazo, quando há prazo). */
export function liveTurnActive(
  participant: { turnGranted: boolean; turnUntil?: string | null },
  now: number,
): boolean {
  if (!participant.turnGranted) return false
  if (!participant.turnUntil) return true
  return Date.parse(participant.turnUntil) > now
}
