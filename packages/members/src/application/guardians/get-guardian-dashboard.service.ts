import type { ParentProfileActor } from '@sistemazero/core/family-identity'
import { ParentDashboardSchema } from '@sistemazero/core/family-identity/parent-dashboard'
import { effectiveStreak, localDateSaoPaulo } from '../../domain/gamification/gamification'
import { captureGuardianActionWindow } from '../../domain/guardians/guardian-action-authorization'
import { ParentAuthorityUnavailableError } from '../../domain/parent-controls/errors'
import { MAX_STREAK_FREEZES } from '../../domain/ports/gamification-repository.port'
import type { GuardianAuthorizationAuthority } from '../../domain/ports/guardian-authorization.port'
import type { GuardianDashboardReader } from '../../domain/ports/guardian-dashboard-reader.port'
import { kidsStudentLevel } from '../kids-journey/kids-student-level'
import { authorizeGuardianAction } from './authorize-guardian-action'

/** Minimum parental projection of local facts; no commercial, ranking or Hub authority is inferred. */
export class GetGuardianDashboardService {
  constructor(
    private readonly deps: {
      authority: GuardianAuthorizationAuthority | undefined
      reader: GuardianDashboardReader
      clock: () => Date
    },
  ) {}
  async execute(actor: ParentProfileActor, profileId: string) {
    const prepared = await this.prepare(actor, profileId)
    prepared.assertCurrent()
    return prepared.value
  }

  /** Somente composição interna: conserva a janela de cada filho até o retorno do lote. */
  async prepare(actor: ParentProfileActor, profileId: string) {
    const authorization = await authorizeGuardianAction(this.deps.authority, this.deps.clock, {
      actor,
      profileId,
      permission: 'read_progress',
    })
    const current = captureGuardianActionWindow(authorization, 'read_progress', this.deps.clock)
    const facts = await this.deps.reader.read(current.authorization)
    current.assertCurrent()
    if (facts.profileId !== authorization.profileId) throw new ParentAuthorityUnavailableError()
    if (facts.gamification && facts.gamification.userId !== authorization.profileId)
      throw new ParentAuthorityUnavailableError()
    const level = kidsStudentLevel(facts.journey.journey),
      profile = facts.gamification,
      today = localDateSaoPaulo(this.deps.clock())
    const result = ParentDashboardSchema.safeParse({
      schemaVersion: 1,
      profileId: authorization.profileId,
      journey: {
        policyVersion: facts.journey.journey.policyVersion,
        mode: facts.journey.journey.mode,
        level: level.slug,
        nextLevel: level.next,
        curriculum: facts.journey.journey.curriculum ?? null,
      },
      gamification: profile
        ? {
            state: 'recorded',
            xp: profile.xp,
            streak: {
              current: effectiveStreak(
                {
                  streakCurrent: profile.streakCurrent,
                  streakBest: profile.streakBest,
                  lastActivityDate: profile.lastActivityDate,
                  freezes: Math.min(
                    MAX_STREAK_FREEZES,
                    profile.streakFreezes +
                      (profile.freezeGrantedMonth !== today.slice(0, 7) ? 1 : 0),
                  ),
                  vacationFrom: profile.vacationFrom,
                  vacationTo: profile.vacationTo,
                },
                today,
              ),
              best: profile.streakBest,
            },
          }
        : { state: 'not_recorded' },
      counts: {
        badges: facts.badgesCount,
        coursesInProgress: facts.coursesInProgress,
        coursesCompleted: facts.coursesCompleted,
        submissions: facts.submissionsCount,
      },
      week: facts.week,
      skills: facts.skills,
      learningTopics: facts.learningTopics,
      limits: facts.limits,
    })
    if (!result.success) throw new ParentAuthorityUnavailableError(result.error)
    current.assertCurrent()
    return { value: result.data, assertCurrent: current.assertCurrent }
  }
}
