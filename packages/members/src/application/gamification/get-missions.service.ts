import type { CourseAudience } from '../../domain/course/course'
import { localDateSaoPaulo } from '../../domain/gamification/gamification'
import { ESTUDIO_ACCESS_REF } from '../../domain/gamification/missions'
import type { GamificationRepository } from '../../domain/ports/gamification-repository.port'
import type { HubGateway } from '../../domain/ports/hub-gateway.port'
import type { LiveLessonAccessPort } from '../../domain/ports/live-lesson-access.port'
import type { AccessCheckService } from '../access-check/access-check.service'
import type { AdultJourneyService } from '../adult-journey/adult-journey.service'
import type { KidsJourneyQueryService } from '../kids-journey/kids-journey-query.service'
import type { ListMyCoursesService } from '../list-my-courses/list-my-courses.service'
import type { MissionsMeView } from '../mappers/views'
import { resolveMissionAccess } from './mission-access'
import { readMissionShelf } from './mission-shelf'

/**
 * Missões do aluno NA VITRINE: set diário + semanal + mensal (determinísticos por
 * perfil/período), com progresso DERIVADO do ledger (conta eventos no período) e flag
 * de resgate. Sem hook no award — a leitura é a fonte do progresso. Missões GATED
 * (Clube) só entram no sorteio de quem tem o produto (posse resolvida pela CONTA).
 */
export class GetMissionsService {
  constructor(
    private readonly repo: GamificationRepository,
    private readonly accessCheck: AccessCheckService,
    private readonly clock: () => Date,
    private readonly listMyCourses: ListMyCoursesService,
    private readonly kidsJourney: Pick<KidsJourneyQueryService, 'get' | 'staffPreview'>,
    /** Vaga nas oficinas ao vivo (missão `live_encounter`). Ausente = a missão não entra. */
    private readonly liveSeats?: Pick<LiveLessonAccessPort, 'hasActiveSeat'>,
    private readonly adultJourney?: Pick<AdultJourneyService, 'get'>,
    private readonly hub?: Pick<HubGateway, 'canUseAdultShowcase'>,
  ) {}

  async execute(
    userId: string,
    accountId: string,
    audience: CourseAudience,
    privileged = false,
  ): Promise<MissionsMeView> {
    const today = localDateSaoPaulo(this.clock())
    const hasAccess = await resolveMissionAccess({
      accessCheck: this.accessCheck,
      liveSeats: this.liveSeats,
      accountId,
      userId,
      audience,
      privileged,
      now: this.clock(),
    })
    // Kids `privileged` = the team preview admitted by `resolveKidsStaffPreviewActor` (staff
    // account or a profile of its OWN account, never support); progress stays on `userId`.
    const kidsCapabilities =
      audience !== 'kids'
        ? null
        : privileged
          ? (await this.kidsJourney.staffPreview()).capabilities
          : (await this.kidsJourney.get({ userId, accountId })).earned.capabilities
    const adult = audience === 'adult' ? await this.adultJourney?.get(userId, privileged) : null
    const freeCreation =
      audience === 'adult'
        ? Boolean(adult?.capabilities.includes('studio') && hasAccess(ESTUDIO_ACCESS_REF))
        : Boolean(kidsCapabilities?.includes('studio') && hasAccess(ESTUDIO_ACCESS_REF))
    const communityAvailable =
      audience === 'adult'
        ? privileged || (await this.hub?.canUseAdultShowcase?.(userId, accountId)) === true
        : true
    return readMissionShelf({
      userId,
      audience,
      today,
      hasAccess,
      freeCreation,
      communityAvailable,
      repo: this.repo,
      courseSlugs: (await this.listMyCourses.execute(userId, privileged, audience, accountId))
        .filter((course) => !course.careerLock.locked)
        .map((course) => course.courseSlug),
    })
  }
}
