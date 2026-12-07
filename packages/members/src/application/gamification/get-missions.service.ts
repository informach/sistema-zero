import type { CourseAudience } from '../../domain/course/course'
import { localDateSaoPaulo } from '../../domain/gamification/gamification'
import { ESTUDIO_ACCESS_REF } from '../../domain/gamification/missions'
import type { GamificationRepository } from '../../domain/ports/gamification-repository.port'
import type { HubGateway } from '../../domain/ports/hub-gateway.port'
import type { LiveLessonAccessPort } from '../../domain/ports/live-lesson-access.port'
import type { AccessCheckService } from '../access-check/access-check.service'
import type { ToolAccessService } from '../creator-tools/tool-access.service'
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
    /** Trilhas por faixa (T8): as ferramentas de quem aprende (a equipe tem todas). */
    private readonly tools: Pick<ToolAccessService, 'capabilitiesOf'>,
    /** Vaga nas oficinas ao vivo (missão `live_encounter`). Ausente = a missão não entra. */
    private readonly liveSeats?: Pick<LiveLessonAccessPort, 'hasActiveSeat'>,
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
    // account or a profile of its OWN account, never support): the team has every tool.
    const capabilities = await this.tools.capabilitiesOf(
      privileged
        ? { kind: 'staff' }
        : audience === 'kids'
          ? { kind: 'kids', profileId: userId }
          : { kind: 'adult' },
    )
    const freeCreation = capabilities.includes('studio') && hasAccess(ESTUDIO_ACCESS_REF)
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
      courseSlugs: (await this.listMyCourses.execute(userId, privileged, audience, accountId)).map(
        (course) => course.courseSlug,
      ),
    })
  }
}
