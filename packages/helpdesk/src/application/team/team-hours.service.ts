import {
  reinforcementState,
  shiftWeek,
  TEAM_HOURS_EDITABLE_WEEKS,
  TEAM_HOURS_WEEKS,
  type TeamHoursView,
  type TeamOwnHoursView,
  teamHoursInputSchema,
  weekStartOf,
  weekStartSchema,
} from '@sistemazero/core/team-operations'
import { TeamInputInvalidError } from '../../domain/helpdesk-errors'
import type { TeamHoursRepository } from '../../domain/ports/team-hours-repository.port'
import type { TeamRepository } from '../../domain/ports/team-repository.port'
import type { Actor } from '../actor'

/** Contrato estrutural (o core usa outra versão do zod), como no `TeamService`. */
interface SafeParser<T> {
  safeParse(
    input: unknown,
  ):
    | { success: true; data: T }
    | { success: false; error: { issues: readonly { message: string }[] } }
}

function parse<T>(schema: SafeParser<T>, input: unknown): T {
  const result = schema.safeParse(input)
  if (result.success) return result.data
  throw new TeamInputInvalidError(result.error.issues[0]?.message ?? 'Horas inválidas')
}

/**
 * Horas da equipe (melhoria do admin, Lote 15). Quem está no cadastro da equipe registra as
 * próprias horas da semana por frente (da semana atual até 8 semanas atrás). A leitura mostra as
 * últimas semanas contra a capacidade planejada do cadastro e diz quando é hora de reforço: duas
 * semanas seguidas acima de 80%.
 */
export class TeamHoursService {
  constructor(
    private readonly repo: TeamHoursRepository,
    private readonly team: TeamRepository,
    private readonly now: () => Date,
  ) {}

  private week(raw: string | undefined): string {
    const current = weekStartOf(this.now())
    if (raw === undefined) return current
    const weekStart = parse(weekStartSchema, raw)
    if (weekStart > current) throw new TeamInputInvalidError('Esta semana ainda não começou.')
    return weekStart
  }

  async get(actor: Actor, rawWeek?: string): Promise<TeamHoursView> {
    const weekStart = this.week(rawWeek)
    const first = shiftWeek(weekStart, -(TEAM_HOURS_WEEKS - 1))
    const [entries, totals, members, capacities] = await Promise.all([
      this.repo.entriesOfWeek(weekStart),
      this.repo.weeklyTotals(first, weekStart),
      this.team.listMembers(),
      this.repo.capacities(first, weekStart),
    ])
    const byWeek = new Map(totals.map((row) => [row.weekStart, row]))
    const capacityByWeek = new Map(capacities.map((row) => [row.weekStart, row]))
    const weeks = Array.from({ length: TEAM_HOURS_WEEKS }, (_, index) => {
      const start = shiftWeek(first, index)
      const total = byWeek.get(start),
        capacity = capacityByWeek.get(start)
      return {
        weekStart: start,
        hours: total?.hours ?? 0,
        recorded: total !== undefined,
        planned: capacity
          ? capacity.members.reduce((sum, member) => sum + member.plannedHours, 0)
          : null,
        complete:
          !!capacity?.members.length &&
          capacity.members.every((member) => total?.submittedUserIds.includes(member.userId)),
      }
    })
    return {
      weekStart,
      weeks,
      entries,
      mine: entries
        .filter((entry) => entry.person.userId === actor.userId)
        .map(({ front, hours }) => ({ front, hours })),
      canLog: members.some((member) => member.active && member.userId === actor.userId),
      reinforcement: reinforcementState(weeks, weekStartOf(this.now())),
    }
  }

  async getMine(actor: Actor, rawWeek?: string): Promise<TeamOwnHoursView> {
    const weekStart = this.week(rawWeek)
    const own = await this.repo.ownWeek(weekStart, actor.userId)
    return {
      weekStart,
      mine: own.entries,
      canLog:
        own.active && weekStart >= shiftWeek(weekStartOf(this.now()), -TEAM_HOURS_EDITABLE_WEEKS),
      submitted: own.entries.length > 0,
      plannedHours: own.plannedHours,
      reserveHours: own.reserveHours,
    }
  }

  async saveOwn(actor: Actor, rawWeek: string, input: unknown): Promise<TeamOwnHoursView> {
    await this.writeMine(actor, rawWeek, input)
    return this.getMine(actor, rawWeek)
  }

  async saveMine(actor: Actor, rawWeek: string, input: unknown): Promise<TeamHoursView> {
    await this.writeMine(actor, rawWeek, input)
    return this.get(actor, rawWeek)
  }

  private async writeMine(actor: Actor, rawWeek: string, input: unknown): Promise<void> {
    const weekStart = this.week(rawWeek)
    if (weekStart < shiftWeek(weekStartOf(this.now()), -TEAM_HOURS_EDITABLE_WEEKS))
      throw new TeamInputInvalidError('As horas valem até 8 semanas atrás.')
    const { entries } = parse(teamHoursInputSchema, input)
    const member = (await this.team.listMembers()).find((item) => item.userId === actor.userId)
    if (!member?.active)
      throw new TeamInputInvalidError(
        'Para registrar horas, a pessoa precisa estar no cadastro da equipe, ativa.',
      )
    await this.repo.replaceMine(
      { userId: member.userId, name: member.name },
      weekStart,
      entries,
      this.now().toISOString(),
    )
  }
}
