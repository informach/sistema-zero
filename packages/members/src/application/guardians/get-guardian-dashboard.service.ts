import type { LearnerTracksView } from '@sistemazero/core/band-tracks'
import type { ParentProfileActor } from '@sistemazero/core/family-identity'
import { ParentDashboardSchema } from '@sistemazero/core/family-identity/parent-dashboard'
import { effectiveStreak, localDateSaoPaulo } from '../../domain/gamification/gamification'
import { captureGuardianActionWindow } from '../../domain/guardians/guardian-action-authorization'
import { ParentAuthorityUnavailableError } from '../../domain/parent-controls/errors'
import { MAX_STREAK_FREEZES } from '../../domain/ports/gamification-repository.port'
import type { GuardianAuthorizationAuthority } from '../../domain/ports/guardian-authorization.port'
import type { GuardianDashboardReader } from '../../domain/ports/guardian-dashboard-reader.port'
import type { LearnerTracksService } from '../band-tracks/learner-tracks.service'
import { authorizeGuardianAction } from './authorize-guardian-action'

/** A folga entre o fim da leitura das trilhas e o fim da janela da autorização. */
const TRACKS_WINDOW_MARGIN_MS = 150

/**
 * O que o responsável vê das trilhas (trilhas por faixa, U2): a faixa, cada trilha da faixa com o
 * feito e o próximo item, e a trilha desafio (opcional). Sem o feito item por item.
 */
export function childTracksSummary(view: LearnerTracksView) {
  return {
    band: view.band,
    tracks: view.official.map((track) => ({
      id: track.id,
      name: track.name,
      areaSlug: track.areaSlug,
      ageBand: track.ageBand,
      done: track.done,
      total: track.total,
      next: track.items.find((item) => !item.done)?.title ?? null,
    })),
    challenges: view.challenges
      ? {
          band: view.challenges.band,
          done: view.challenges.items.filter((item) => item.done).length,
          total: view.challenges.items.length,
        }
      : null,
  }
}

/** Minimum parental projection of local facts; no commercial, ranking or Hub authority is inferred. */
export class GetGuardianDashboardService {
  constructor(
    private readonly deps: {
      authority: GuardianAuthorizationAuthority | undefined
      reader: GuardianDashboardReader
      /** Trilhas por faixa (U2): a faixa e as trilhas da criança, como ela vê no Kids. */
      tracks: Pick<LearnerTracksService, 'forChild'>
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
    // A leitura das trilhas não passa da janela da autorização (a folga é a do resto do resumo).
    const deadline = new AbortController()
    const remaining = Date.parse(current.authorization.validUntil) - current.assertCurrent()
    const timer = setTimeout(
      () => deadline.abort(),
      Math.max(1, remaining - TRACKS_WINDOW_MARGIN_MS),
    )
    const [facts, tracks] = await Promise.all([
      this.deps.reader.read(current.authorization),
      this.deps.tracks.forChild(authorization.profileId, {
        signal: deadline.signal,
        assertCurrent: () => {
          current.assertCurrent()
        },
      }),
    ]).finally(() => clearTimeout(timer))
    current.assertCurrent()
    if (facts.profileId !== authorization.profileId) throw new ParentAuthorityUnavailableError()
    if (facts.gamification && facts.gamification.userId !== authorization.profileId)
      throw new ParentAuthorityUnavailableError()
    const profile = facts.gamification,
      today = localDateSaoPaulo(this.deps.clock())
    const result = ParentDashboardSchema.safeParse({
      schemaVersion: 2,
      profileId: authorization.profileId,
      ...childTracksSummary(tracks),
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
