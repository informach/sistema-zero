import type {
  TeamPerson,
  WeeklyAgreementState,
  WeeklyAgreementView,
  WeeklyLearningView,
} from '@sistemazero/core/team-operations'
import type {
  ClosedWeek,
  WeeklyReviewRepository,
} from '../../src/domain/ports/weekly-review-repository.port'

/** A Revisão da semana em memória (mesmo contrato do Drizzle). */
export class InMemoryWeeklyReviewRepository implements WeeklyReviewRepository {
  readonly weeks = new Map<string, ClosedWeek>()
  readonly agreements = new Map<string, WeeklyAgreementView>()
  readonly learnings: WeeklyLearningView[] = []

  async closedWeek(weekStart: string): Promise<ClosedWeek | null> {
    const found = this.weeks.get(weekStart)
    return found ? structuredClone(found) : null
  }

  async closeWeek(week: ClosedWeek): Promise<boolean> {
    if (this.weeks.has(week.weekStart)) return false
    this.weeks.set(week.weekStart, structuredClone(week))
    return true
  }

  async agreementsOfWeek(weekStart: string): Promise<WeeklyAgreementView[]> {
    return [...this.agreements.values()]
      .filter((agreement) => agreement.weekStart === weekStart)
      .map((agreement) => structuredClone(agreement))
  }

  async openAgreementsBefore(weekStart: string, limit: number): Promise<WeeklyAgreementView[]> {
    return [...this.agreements.values()]
      .filter((agreement) => agreement.state === 'aberto' && agreement.weekStart < weekStart)
      .sort((a, b) => a.weekStart.localeCompare(b.weekStart))
      .slice(0, limit)
      .map((agreement) => structuredClone(agreement))
  }

  async getAgreement(id: string): Promise<WeeklyAgreementView | null> {
    const found = this.agreements.get(id)
    return found ? structuredClone(found) : null
  }

  async addAgreement(
    agreement: WeeklyAgreementView,
    max: number,
  ): Promise<'ok' | 'fechada' | 'cheia'> {
    if (this.weeks.has(agreement.weekStart)) return 'fechada'
    const total = [...this.agreements.values()].filter(
      (item) => item.weekStart === agreement.weekStart,
    ).length
    if (total >= max) return 'cheia'
    this.agreements.set(agreement.id, structuredClone(agreement))
    return 'ok'
  }

  async setAgreementState(
    id: string,
    state: WeeklyAgreementState,
    by: TeamPerson,
    at: string,
  ): Promise<WeeklyAgreementView | null> {
    const found = this.agreements.get(id)
    if (!found) return null
    const next = { ...found, state, updatedBy: by, updatedAt: at }
    this.agreements.set(id, next)
    return structuredClone(next)
  }

  async learningsOfWeek(weekStart: string): Promise<WeeklyLearningView[]> {
    return this.learnings
      .filter((learning) => learning.weekStart === weekStart)
      .map((learning) => structuredClone(learning))
  }

  async addLearning(
    learning: WeeklyLearningView,
    max: number,
  ): Promise<'ok' | 'fechada' | 'cheia'> {
    if (this.weeks.has(learning.weekStart)) return 'fechada'
    const total = this.learnings.filter((item) => item.weekStart === learning.weekStart).length
    if (total >= max) return 'cheia'
    this.learnings.push(structuredClone(learning))
    return 'ok'
  }
}
