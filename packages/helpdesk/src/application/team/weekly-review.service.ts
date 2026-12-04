import {
  MAX_CARRIED_AGREEMENTS,
  MAX_WEEKLY_ITEMS,
  type TeamPerson,
  type WeeklyAgreementView,
  type WeeklyLearningView,
  type WeeklyReviewView,
  weeklyAgreementInputSchema,
  weeklyAgreementStateSchema,
  weeklyCloseInputSchema,
  weeklyLearningInputSchema,
  weekStartOf,
  weekStartSchema,
} from '@sistemazero/core/team-operations'
import { z } from 'zod'
import {
  TeamInputInvalidError,
  WeeklyAgreementNotFoundError,
  WeeklyReviewClosedError,
} from '../../domain/helpdesk-errors'
import type { TeamRepository } from '../../domain/ports/team-repository.port'
import type { WeeklyReviewRepository } from '../../domain/ports/weekly-review-repository.port'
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
  throw new TeamInputInvalidError(result.error.issues[0]?.message ?? 'Dados da semana inválidos')
}

function personOf(actor: Actor): TeamPerson {
  return { userId: actor.userId, name: actor.displayName }
}

/** O resultado da gravação com trava: semana fechada vira 409, semana cheia vira 400. */
function added(result: 'ok' | 'fechada' | 'cheia', what: string): void {
  if (result === 'fechada') throw new WeeklyReviewClosedError()
  if (result === 'cheia')
    throw new TeamInputInvalidError(`A semana já tem ${MAX_WEEKLY_ITEMS} ${what}.`)
}

/**
 * Revisão da semana (melhoria do admin, Lote 14). Quem é da equipe lê a semana, registra
 * combinados e aprendizados enquanto ela está aberta, marca combinados como feitos e fecha a
 * semana depois que ela termina (os sinais ficam congelados como estavam). A semana fechada não
 * recebe mais nada, e uma semana que ainda não começou não abre.
 */
export class WeeklyReviewService {
  constructor(
    private readonly repo: WeeklyReviewRepository,
    private readonly team: TeamRepository,
    private readonly now: () => Date,
    private readonly idGen: () => string,
  ) {}

  /** A semana pedida, que precisa ser uma segunda-feira que já começou. */
  private week(raw: string): string {
    const weekStart = parse(weekStartSchema, raw)
    if (weekStart > weekStartOf(this.now()))
      throw new TeamInputInvalidError('Esta semana ainda não começou.')
    return weekStart
  }

  private async openWeek(raw: string): Promise<string> {
    const weekStart = this.week(raw)
    if (await this.repo.closedWeek(weekStart)) throw new WeeklyReviewClosedError()
    return weekStart
  }

  async get(_actor: Actor, rawWeek: string): Promise<WeeklyReviewView> {
    const weekStart = this.week(rawWeek)
    const [closed, agreements, carriedPlusOne, learnings] = await Promise.all([
      this.repo.closedWeek(weekStart),
      this.repo.agreementsOfWeek(weekStart),
      this.repo.openAgreementsBefore(weekStart, MAX_CARRIED_AGREEMENTS + 1),
      this.repo.learningsOfWeek(weekStart),
    ])
    const carried = carriedPlusOne.slice(0, MAX_CARRIED_AGREEMENTS)
    return {
      weekStart,
      state: closed ? 'fechada' : 'aberta',
      signals: closed?.signals ?? null,
      closedBy: closed?.closedBy ?? null,
      closedAt: closed?.closedAt ?? null,
      agreements,
      carried,
      carriedTruncated: carriedPlusOne.length > MAX_CARRIED_AGREEMENTS,
      learnings,
    }
  }

  async addAgreement(actor: Actor, rawWeek: string, input: unknown): Promise<WeeklyAgreementView> {
    const weekStart = await this.openWeek(rawWeek)
    const data = parse(weeklyAgreementInputSchema, input)
    const member = (await this.team.listMembers()).find((item) => item.userId === data.owner.userId)
    if (!member?.active)
      throw new TeamInputInvalidError(
        'Quem cuida do combinado precisa estar no cadastro da equipe, ativo.',
      )
    const at = this.now().toISOString()
    const agreement: WeeklyAgreementView = {
      id: this.idGen(),
      weekStart,
      text: data.text,
      owner: { userId: member.userId, name: member.name },
      dueOn: data.dueOn,
      state: 'aberto',
      createdBy: personOf(actor),
      createdAt: at,
      updatedBy: personOf(actor),
      updatedAt: at,
    }
    added(await this.repo.addAgreement(agreement, MAX_WEEKLY_ITEMS), 'combinados')
    return agreement
  }

  /** Feito, cancelado ou de volta para aberto: vale também para combinados de semanas fechadas. */
  async setAgreementState(
    actor: Actor,
    rawId: string,
    input: unknown,
  ): Promise<WeeklyAgreementView> {
    const id = parse(z.string().uuid(), rawId)
    const { state } = parse(weeklyAgreementStateSchema, input)
    const updated = await this.repo.setAgreementState(
      id,
      state,
      personOf(actor),
      this.now().toISOString(),
    )
    if (!updated) throw new WeeklyAgreementNotFoundError()
    return updated
  }

  async addLearning(actor: Actor, rawWeek: string, input: unknown): Promise<WeeklyLearningView> {
    const weekStart = await this.openWeek(rawWeek)
    const { text } = parse(weeklyLearningInputSchema, input)
    const learning: WeeklyLearningView = {
      id: this.idGen(),
      weekStart,
      text,
      createdBy: personOf(actor),
      createdAt: this.now().toISOString(),
    }
    added(await this.repo.addLearning(learning, MAX_WEEKLY_ITEMS), 'aprendizados')
    return learning
  }

  /**
   * Fecha a semana com os sinais lidos pelo admin, só depois que ela termina (a partir da
   * segunda-feira seguinte): fechada no meio, os sinais sairiam pela metade e a semana em curso
   * ficaria sem lugar para combinados. A segunda tentativa é recusada.
   */
  async close(actor: Actor, rawWeek: string, input: unknown): Promise<WeeklyReviewView> {
    const weekStart = this.week(rawWeek)
    if (weekStart >= weekStartOf(this.now()))
      throw new TeamInputInvalidError('A semana só fecha depois que termina, a partir de segunda.')
    const { signals } = parse(weeklyCloseInputSchema, input)
    const closed = await this.repo.closeWeek({
      weekStart,
      signals,
      closedBy: personOf(actor),
      closedAt: this.now().toISOString(),
    })
    if (!closed) throw new WeeklyReviewClosedError()
    return this.get(actor, weekStart)
  }
}
