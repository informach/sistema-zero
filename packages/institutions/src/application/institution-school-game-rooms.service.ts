import { ForbiddenError } from '@sistemazero/core/http'
import { type SchoolStaffRole, schoolBadgeNickname } from '@sistemazero/core/institutions'
import type { Logger } from '@sistemazero/core/logging'
import {
  SCHOOL_ROOM_LOG_MAX,
  SCHOOL_ROOM_STAFF_ROLES,
  type SchoolClassGameRooms,
  type SchoolClassGameRoomsLog,
  SchoolPlaySessionSchema,
  SchoolRoomActionReasonSchema,
  type SchoolRoomActor,
  type SchoolRoomStaffRole,
  type SchoolRoomStanding,
  SchoolRoomStandingRequestSchema,
  type SchoolUnitGameRooms,
} from '@sistemazero/core/multiplayer/school-rooms'
import { saoPauloDayKey, saoPauloMidnight } from '@sistemazero/core/time'
import { z } from 'zod'
import { type InstitutionsGateway, UpstreamUnavailableError } from '../domain/invitation'
import {
  type SchoolActor,
  type SchoolClassRecord,
  SchoolConflictError,
  type SchoolInstitution,
  SchoolInvalidError,
  SchoolNotFoundError,
  type SchoolSpaceRepository,
  type SchoolTenantTx,
} from '../domain/school'
import type { ClassStudentRef, SchoolActivitiesTenantRepository } from '../domain/school-activities'
import {
  SchoolGameRoomsUnavailableError,
  type SchoolPlaySessionGateway,
  type SchoolRoomsGateway,
} from '../domain/school-game-rooms'
import { SchoolAccess } from './school-access'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
/** Quem cuida das salas da turma: o professor (só nas turmas dele) e a coordenação. */
const STAFF: readonly SchoolStaffRole[] = SCHOOL_ROOM_STAFF_ROLES
/** Quem vê o cartão "Salas de jogo agora" na Visão da unidade (a gestão só vê). */
const OVERVIEW: readonly SchoolStaffRole[] = ['gestao', 'coordenacao']

export const SCHOOL_GAME_ROOMS_MESSAGES = {
  class: 'Não encontramos esta turma.',
  classClosed: 'Esta turma foi encerrada.',
  notThisYear: 'As salas de jogo são só das turmas do ano letivo em curso.',
  reason: 'Escolha o motivo. Em "Outro motivo", escreva em até 200 caracteres.',
  switch: 'Diga se os alunos jogam juntos online (ligado ou desligado).',
  profile: 'Escolha o aluno da sala.',
  period: 'Escolha um período válido.',
} as const
const MSG = SCHOOL_GAME_ROOMS_MESSAGES

const SwitchSchema = z.strictObject({ enabled: z.boolean() })

export interface SchoolGameRoomsDeps {
  /** O espaço da escola (as turmas, o combinado e quem dá aula). */
  school: (institutionId: string) => SchoolSpaceRepository<SchoolTenantTx>
  /** A leitura do aluno pela porta do espaço sem pessoa (a matrícula ATIVA do perfil). */
  activities: (institutionId: string) => SchoolActivitiesTenantRepository
  gateway: Pick<InstitutionsGateway, 'checkStaffLink'> & SchoolPlaySessionGateway
  /** O serviço de salas (`MULTIPLAYER_SCHOOL_URL` e o token do par). Sem ele, indisponível. */
  rooms: SchoolRoomsGateway | null
  logger: Logger
  clock?: () => Date
}

/** A turma ainda vale (a régua do ranking e da faixa): ativa, no ano letivo em curso. */
async function classInForce(
  findYear: (id: string) => Promise<{ status: string; endsOn: string } | null>,
  klass: SchoolClassRecord,
  institution: SchoolInstitution,
  today: string,
): Promise<boolean> {
  if (klass.status !== 'ativa' || institution.status === 'encerrada') return false
  const year = await findYear(klass.schoolYearId)
  return year !== null && year.status === 'ativo' && year.endsOn >= today
}

const DAY = /^\d{4}-\d{2}-\d{2}$/
/** 0h do dia (São Paulo); `null` fora do formato. */
function dayStart(day: string): Date | null {
  if (!DAY.test(day)) return null
  const at = saoPauloMidnight(day)
  return Number.isNaN(at.getTime()) ? null : at
}
/** O dia seguinte (`AAAA-MM-DD`), pelo calendário. */
function nextDay(day: string): string {
  const at = new Date(`${day}T12:00:00Z`)
  at.setUTCDate(at.getUTCDate() + 1)
  return at.toISOString().slice(0, 10)
}

/** A matrícula ativada por último primeiro. */
function latestFirst(a: ClassStudentRef, b: ClassStudentRef): number {
  return (b.activatedAt ?? '').localeCompare(a.activatedAt ?? '')
}

/**
 * Multiplayer na escola (23/12/2026, proposta aprovada e contrato `school-rooms`): as salas de jogo
 * da turma.
 *
 * - **O combinado** "Os alunos jogam juntos online" (`classes.multiplayer_enabled`): desligado
 *   quando a turma nasce. Liga e desliga quem dá aula na turma e a coordenação (a gestão só vê a
 *   Visão da unidade). Desligar encerra na hora as salas abertas da turma (o serviço de salas); se
 *   ele não responder, a reconferência das salas (5 min) as fecha pelo combinado.
 * - **A aba "Salas de jogo"** (P2): as salas abertas da turma, quem está em cada uma e o registro de
 *   hoje. O professor só nas turmas dele (a de outra é 404); a coordenação em todas; a gestão é 403.
 * - **Encerrar e tirar**, sempre com motivo (o contrato do Core) e com o registro de quem fez: o
 *   papel conferido aqui (o vínculo no Auth na hora, o convite aceito no banco) e o primeiro nome.
 * - **A Visão da unidade** (G3, gestão e coordenação): só as turmas com o combinado ligado.
 * - **O aluno** (rota privada do serviço de salas): a turma da matrícula ATIVA de agora numa turma
 *   vigente desta escola, o combinado ligado e a sessão do crachá aberta no Auth (o tempo do tablet).
 *
 * ⚠️ Nenhuma chamada HTTP dentro da transação: a turma sai dela antes do serviço de salas e do Auth.
 */
export class InstitutionSchoolGameRoomsService {
  private readonly access: SchoolAccess<SchoolTenantTx>

  constructor(private readonly deps: SchoolGameRoomsDeps) {
    this.access = new SchoolAccess<SchoolTenantTx>({
      tenant: deps.school,
      gateway: deps.gateway,
      logger: deps.logger,
    })
  }

  private now(): Date {
    return this.deps.clock?.() ?? new Date()
  }

  /** O começo de hoje em São Paulo (o registro "Hoje"). */
  private since(): string {
    return saoPauloMidnight(saoPauloDayKey(this.now())).toISOString()
  }

  private rooms(): SchoolRoomsGateway {
    if (!this.deps.rooms) throw new SchoolGameRoomsUnavailableError()
    return this.deps.rooms
  }

  /** A aba "Salas de jogo" da turma: o combinado, as salas abertas e o registro de hoje. */
  async classRooms(
    institutionId: string,
    classId: string,
    actor: SchoolActor,
  ): Promise<SchoolClassGameRooms> {
    const klass = await this.access.readAs(institutionId, actor, STAFF, (tx, _i, role) =>
      this.staffClass(tx, classId, actor, role),
    )
    if (!this.deps.rooms && !klass.multiplayerEnabled)
      return { enabled: false, rooms: [], today: [] }
    const result = await this.rooms().query({
      institutionId,
      classIds: [klass.id],
      since: this.since(),
    })
    const mine = result.classes.find((entry) => entry.classId === klass.id)
    return {
      enabled: klass.multiplayerEnabled,
      rooms: klass.multiplayerEnabled ? (mine?.rooms ?? []) : [],
      today: (mine?.log ?? []).slice(0, SCHOOL_ROOM_LOG_MAX),
    }
  }

  /** Encerra a sala da turma (motivo obrigatório). Todo mundo sai; o jogo do aluno fica guardado. */
  async close(
    institutionId: string,
    classId: string,
    roomId: string,
    body: unknown,
    actor: SchoolActor,
  ): Promise<{ closed: true }> {
    const reason = this.reasonOf(body)
    if (!UUID.test(roomId)) throw new SchoolNotFoundError(MSG.class)
    const { klass, by } = await this.staffAction(institutionId, classId, actor)
    await this.rooms().close(roomId.toLowerCase(), {
      institutionId,
      classId: klass.id,
      actor: by,
      ...reason,
    })
    this.deps.logger.info('institutions.school.game_room_closed', {
      institutionId,
      classId: klass.id,
      roomId,
      role: by.role,
      actorId: actor.userId,
      reason: reason.reason,
    })
    return { closed: true }
  }

  /** Tira o aluno da sala (motivo obrigatório): ele não volta para ESTA sala. */
  async remove(
    institutionId: string,
    classId: string,
    roomId: string,
    profileId: string,
    body: unknown,
    actor: SchoolActor,
  ): Promise<{ removed: true }> {
    const reason = this.reasonOf(body)
    if (!UUID.test(roomId)) throw new SchoolNotFoundError(MSG.class)
    if (!UUID.test(profileId)) throw new SchoolInvalidError(MSG.profile)
    const { klass, by } = await this.staffAction(institutionId, classId, actor)
    await this.rooms().remove(roomId.toLowerCase(), {
      institutionId,
      classId: klass.id,
      actor: by,
      profileId: profileId.toLowerCase(),
      ...reason,
    })
    this.deps.logger.info('institutions.school.game_room_removed', {
      institutionId,
      classId: klass.id,
      roomId,
      role: by.role,
      actorId: actor.userId,
      reason: reason.reason,
    })
    return { removed: true }
  }

  /**
   * Liga ou desliga o combinado da turma. Desligar encerra na hora as salas abertas da turma
   * (`closedRooms`); com o serviço de salas fora, `closedRooms: null` e a reconferência as fecha.
   */
  async setSwitch(
    institutionId: string,
    classId: string,
    body: unknown,
    actor: SchoolActor,
  ): Promise<{ enabled: boolean; closedRooms: number | null }> {
    const parsed = SwitchSchema.safeParse(body)
    if (!parsed.success) throw new SchoolInvalidError(MSG.switch)
    const { enabled } = parsed.data
    const today = saoPauloDayKey(this.now())
    const { changed, role } = await this.access.actAs(
      institutionId,
      actor,
      STAFF,
      async (tx, institution, role) => {
        const current = await this.staffClass(tx, classId, actor, role)
        if (current.status === 'encerrada') throw new SchoolConflictError(MSG.classClosed)
        // Ligar só na turma do ano em curso; desligar sempre pode.
        if (
          enabled &&
          !(await classInForce((id) => tx.findYear(id, 'share'), current, institution, today))
        )
          throw new SchoolConflictError(MSG.notThisYear)
        if (current.multiplayerEnabled === enabled) return { changed: false, role }
        const updated = await tx.updateClass(current.id, { multiplayerEnabled: enabled })
        if (!updated) throw new SchoolConflictError(MSG.classClosed)
        return { changed: true, role }
      },
      // Desligar é tirar: vale também com a escola pausada.
      { whilePaused: !enabled },
    )
    this.deps.logger.info('institutions.school.game_rooms_switch', {
      institutionId,
      classId,
      enabled,
      changed,
      actorId: actor.userId,
    })
    if (enabled) return { enabled, closedRooms: 0 }
    // Desligado (agora ou antes): as salas abertas da turma se encerram (repetir não muda nada).
    if (!this.deps.rooms) return { enabled, closedRooms: null }
    try {
      const closed = await this.deps.rooms.switchOff({
        institutionId,
        classId: classId.toLowerCase(),
        actor: this.actorOf(actor, role),
      })
      return { enabled, closedRooms: closed }
    } catch (error) {
      this.deps.logger.warn('institutions.school.game_rooms_switch_off_failed', {
        institutionId,
        classId,
        name: error instanceof Error ? error.name : 'unknown',
      })
      return { enabled, closedRooms: null }
    }
  }

  /**
   * O registro completo da turma no período (Relatórios, gestão e coordenação; só leitura): encerrar
   * e tirar, com quem fez e o motivo. O período é de dias de São Paulo (`de` e `ate` inclusivos).
   */
  async log(
    institutionId: string,
    classId: string,
    period: { from: string; to: string },
    actor: SchoolActor,
  ): Promise<SchoolClassGameRoomsLog> {
    const since = dayStart(period.from)
    const until = dayStart(period.to)
    if (!since || !until || since > until) throw new SchoolInvalidError(MSG.period)
    const klass = await this.access.readAs(institutionId, actor, OVERVIEW, async (tx) => {
      if (!UUID.test(classId)) throw new SchoolNotFoundError(MSG.class)
      const found = await tx.findClass(classId.toLowerCase())
      if (!found) throw new SchoolNotFoundError(MSG.class)
      return found
    })
    const result = await this.rooms().query({
      institutionId,
      classIds: [klass.id],
      since: since.toISOString(),
      until: saoPauloMidnight(nextDay(period.to)).toISOString(),
    })
    const log = result.classes.find((entry) => entry.classId === klass.id)?.log ?? []
    return {
      entries: log.slice(0, SCHOOL_ROOM_LOG_MAX),
      truncated: log.length > SCHOOL_ROOM_LOG_MAX,
    }
  }

  /** O cartão "Salas de jogo agora" (Visão da unidade): só turmas com o combinado ligado. */
  async unit(institutionId: string, actor: SchoolActor): Promise<SchoolUnitGameRooms> {
    const today = saoPauloDayKey(this.now())
    const classes = await this.access.readAs(
      institutionId,
      actor,
      OVERVIEW,
      async (tx, institution) => {
        const all = await tx.classes({})
        const on: SchoolClassRecord[] = []
        for (const klass of all)
          if (
            klass.multiplayerEnabled &&
            (await classInForce((id) => tx.findYear(id), klass, institution, today))
          )
            on.push(klass)
        return on
      },
    )
    if (!classes.length) return { classes: [], today: { closed: 0, removed: 0 } }
    const result = await this.rooms().query({
      institutionId,
      classIds: classes.slice(0, 200).map((klass) => klass.id),
      since: this.since(),
    })
    const byClass = new Map(result.classes.map((entry) => [entry.classId, entry]))
    let closed = 0
    let removed = 0
    for (const entry of result.classes)
      for (const row of entry.log) {
        if (row.kind === 'close') closed += 1
        else removed += 1
      }
    return {
      classes: classes
        .map((klass) => {
          const entry = byClass.get(klass.id)
          const players = new Set(
            (entry?.rooms ?? []).flatMap((room) => room.players.map((p) => p.profileId)),
          )
          return {
            classId: klass.id,
            className: klass.name,
            rooms: entry?.rooms.length ?? 0,
            players: players.size,
          }
        })
        .filter((entry) => entry.rooms > 0),
      today: { closed, removed },
    }
  }

  /**
   * A pergunta do serviço de salas (rota privada): a turma de agora do aluno do crachá. Sem
   * matrícula ativa numa turma vigente desta escola, `not_enrolled`; com o combinado desligado,
   * `switched_off`; com a sessão do crachá fechada no Auth, `session_ended`.
   */
  async standing(raw: unknown): Promise<SchoolRoomStanding> {
    const parsed = SchoolRoomStandingRequestSchema.safeParse(raw)
    if (!parsed.success) throw new SchoolInvalidError('Pedido inválido.')
    const { institutionId, profileId, sessionId } = parsed.data
    const today = saoPauloDayKey(this.now())
    const result = await this.deps.activities(institutionId).run(null, async (tx) => {
      const institution = await tx.institution()
      if (institution?.kind !== 'escola') return null
      const enrollments = (await tx.enrollmentsOfProfile(profileId))
        .filter((enrollment) => enrollment.status === 'ativa')
        .sort(latestFirst)
      for (const enrollment of enrollments) {
        const klass = await tx.findClass(enrollment.classId)
        if (!klass || !(await classInForce((id) => tx.findYear(id), klass, institution, today)))
          continue
        return { klass, enrollment }
      }
      return null
    })
    if (!result.ok || !result.value) return { allowed: false, reason: 'not_enrolled' }
    const { klass, enrollment } = result.value
    if (!klass.multiplayerEnabled) return { allowed: false, reason: 'switched_off' }
    const answer = await this.deps.gateway.schoolPlaySession({
      institutionId,
      profileId,
      sessionId,
    })
    const session = answer.status === 200 ? SchoolPlaySessionSchema.safeParse(answer.body) : null
    if (!session?.success) {
      this.deps.logger.warn('institutions.school.play_session_unavailable', {
        institutionId,
        status: answer.status,
      })
      throw new UpstreamUnavailableError('A sessão do crachá não pôde ser conferida agora.')
    }
    if (!session.data.open) return { allowed: false, reason: 'session_ended' }
    return {
      allowed: true,
      classId: klass.id,
      className: klass.name,
      label: schoolBadgeNickname(enrollment.name),
      sessionEndsAt: session.data.endsAt,
    }
  }

  /** A turma pela régua das telas de turma: o professor só a dele (a de outra é como não existir). */
  private async staffClass(
    tx: Pick<SchoolTenantTx, 'findClass'>,
    classId: string,
    actor: SchoolActor,
    role: SchoolStaffRole,
  ): Promise<SchoolClassRecord> {
    if (!UUID.test(classId)) throw new SchoolNotFoundError(MSG.class)
    const klass = await tx.findClass(classId.toLowerCase())
    if (!klass || (role === 'professor' && !klass.teacherIds.includes(actor.userId)))
      throw new SchoolNotFoundError(MSG.class)
    if (role !== 'professor' && role !== 'coordenacao') throw new ForbiddenError(MSG.class)
    return klass
  }

  /** Encerrar e tirar: o papel conferido NA HORA no Auth e a turma de quem age. */
  private async staffAction(institutionId: string, classId: string, actor: SchoolActor) {
    return this.access.actAs(
      institutionId,
      actor,
      STAFF,
      async (tx, _institution, role) => ({
        klass: await this.staffClass(tx, classId, actor, role),
        by: this.actorOf(actor, role),
      }),
      // Encerrar e tirar só tiram: valem também com a escola pausada.
      { whilePaused: true },
    )
  }

  private actorOf(actor: SchoolActor, role: SchoolStaffRole): SchoolRoomActor {
    const first = (actor.name ?? '').trim().split(/\s+/)[0] ?? ''
    return {
      accountId: actor.userId,
      role: role as SchoolRoomStaffRole,
      label: first.slice(0, 60) || (role === 'professor' ? 'Professor' : 'Coordenação'),
    }
  }

  private reasonOf(body: unknown) {
    const parsed = SchoolRoomActionReasonSchema.safeParse(body)
    if (!parsed.success) throw new SchoolInvalidError(MSG.reason)
    return parsed.data
  }
}
