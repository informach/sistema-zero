import type { AdultCourseMilestone, AdultCreatorCapability } from '@sistemazero/core/journey'
import type {
  AdultJourneyPolicyRecord,
  AdultJourneyRepository,
} from '../../src/domain/ports/adult-journey-repository.port'
import { groupMilestones } from '../../src/infrastructure/persistence/drizzle/adult-journey.repository'
import type { InMemoryGamificationRepository } from './in-memory'

/** O histórico da Jornada adulta em memória (lote FA: só leitura, para as Maestrias do adulto). */
export class InMemoryAdultJourneyRepository implements AdultJourneyRepository {
  record: AdultJourneyPolicyRecord | null = null
  readonly grants = new Map<string, Set<AdultCreatorCapability>>()
  readonly reached = new Map<string, number>()
  readonly courseGrants = new Map<string, Set<string>>()
  constructor(private readonly gamification: Pick<InMemoryGamificationRepository, 'events'>) {}
  async getPolicy() {
    return this.record ? structuredClone(this.record) : null
  }
  async listMilestones(userId: string): Promise<AdultCourseMilestone[]> {
    return (
      groupMilestones(
        this.gamification.events
          .filter(
            (event) =>
              event.userId === userId &&
              event.audience === 'adult' &&
              ['course_complete', 'course_showcased'].includes(event.sourceType),
          )
          .map((event) => ({
            userId: event.userId,
            courseId: event.sourceId,
            type: event.sourceType,
          })),
      ).get(userId) ?? []
    )
  }
  async listGranted(userId: string) {
    return [...(this.grants.get(userId) ?? [])]
  }
  async getReached(userId: string) {
    return this.reached.get(userId) ?? null
  }
  async listCourseGrants(userId: string) {
    return [...(this.courseGrants.get(userId) ?? [])]
  }
}
