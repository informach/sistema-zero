import { UNKNOWN_LEARNER_AGE_BAND } from '@sistemazero/core/age-bands'
import type { LearnerTracksView } from '@sistemazero/core/band-tracks'
import type { ParentProfileActor } from '@sistemazero/core/family-identity'
import { ParentDashboardSchema } from '@sistemazero/core/family-identity/parent-dashboard'
import type { Logger } from '@sistemazero/core/logging'
import { effectiveStreak, localDateSaoPaulo } from '../../domain/gamification/gamification'
import { captureGuardianActionWindow } from '../../domain/guardians/guardian-action-authorization'
import { LearningSubjectClassificationRequiredError } from '../../domain/learning/learning-subject.errors'
import { ParentAuthorityUnavailableError } from '../../domain/parent-controls/errors'
import { MAX_STREAK_FREEZES } from '../../domain/ports/gamification-repository.port'
import type { GuardianAuthorizationAuthority } from '../../domain/ports/guardian-authorization.port'
import type { GuardianDashboardReader } from '../../domain/ports/guardian-dashboard-reader.port'
import type { LearnerTracksService } from '../band-tracks/learner-tracks.service'
import { authorizeGuardianAction } from './authorize-guardian-action'

/** A folga entre o fim da leitura das trilhas e o fim da janela da autorização. */
const TRACKS_WINDOW_MARGIN_MS = 150
/**
 * A parte da janela que a leitura das trilhas pode usar: o resto fica para o resumo (as idas ao
 * banco depois da faixa) e para a conferência final da janela.
 */
const TRACKS_WINDOW_SHARE = 0.5

/**
 * O que o responsável vê das trilhas (trilhas por faixa, U2): a faixa, cada trilha da faixa com o
 * feito e o próximo item, e a trilha desafio (opcional). Sem o feito item por item.
 */
export function childTracksSummary(view: LearnerTracksView) {
  return {
    band: view.band,
    tracks: {
      state: 'read' as const,
      items: view.official.map((track) => ({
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
    },
  }
}

/** As trilhas que não deu para ler a tempo: sem faixa lida, e o resumo segue. */
export const CHILD_TRACKS_UNAVAILABLE = Object.freeze({
  band: UNKNOWN_LEARNER_AGE_BAND,
  tracks: Object.freeze({ state: 'unavailable' as const }),
})

/** Minimum parental projection of local facts; no commercial, ranking or Hub authority is inferred. */
export class GetGuardianDashboardService {
  constructor(
    private readonly deps: {
      authority: GuardianAuthorizationAuthority | undefined
      reader: GuardianDashboardReader
      /** Trilhas por faixa (U2): a faixa e as trilhas da criança, como ela vê no Kids. */
      tracks: Pick<LearnerTracksService, 'forChild'>
      clock: () => Date
      logger?: Pick<Logger, 'warn'>
    },
  ) {}
  async execute(actor: ParentProfileActor, profileId: string) {
    const prepared = await this.prepare(actor, profileId)
    prepared.assertCurrent()
    if ('pending' in prepared) throw prepared.pending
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
    const [facts, tracks] = await Promise.all([
      // Um perfil novo ainda pode não ter sujeito de aprendizagem. Preserve a
      // janela original também para ele. Conflitos de identidade continuam erros.
      this.deps.reader.read(current.authorization).catch((error: unknown) => {
        if (
          error instanceof LearningSubjectClassificationRequiredError &&
          error.reason === 'unclassified_subject'
        )
          return error
        throw error
      }),
      this.childTracks(authorization.profileId, current),
    ])
    current.assertCurrent()
    if (facts instanceof LearningSubjectClassificationRequiredError)
      return {
        pending: facts,
        profileId: authorization.profileId,
        assertCurrent: current.assertCurrent,
      }
    if (facts.profileId !== authorization.profileId) throw new ParentAuthorityUnavailableError()
    if (facts.gamification && facts.gamification.userId !== authorization.profileId)
      throw new ParentAuthorityUnavailableError()
    const profile = facts.gamification,
      today = localDateSaoPaulo(this.deps.clock())
    const result = ParentDashboardSchema.safeParse({
      schemaVersion: 2,
      profileId: authorization.profileId,
      ...tracks,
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
      courses: facts.courses,
      week: facts.week,
      skills: facts.skills,
      learningTopics: facts.learningTopics,
      limits: facts.limits,
    })
    if (!result.success) throw new ParentAuthorityUnavailableError(result.error)
    current.assertCurrent()
    return { value: result.data, assertCurrent: current.assertCurrent }
  }

  /**
   * As trilhas da criança em melhor esforço (revisão do U2): a leitura tem um orçamento próprio,
   * uma parte da janela da autorização. Estourou o orçamento ou falhou (a faixa, as trilhas, o
   * feito), o resumo segue com as trilhas `unavailable`; só a janela vencida derruba o resumo, e
   * isso a conferência de quem chama já faz.
   */
  private async childTracks(
    profileId: string,
    current: ReturnType<typeof captureGuardianActionWindow>,
  ) {
    const remaining = Date.parse(current.authorization.validUntil) - current.assertCurrent()
    const budget = Math.max(
      1,
      Math.floor((remaining - TRACKS_WINDOW_MARGIN_MS) * TRACKS_WINDOW_SHARE),
    )
    const deadline = new AbortController()
    let timer: ReturnType<typeof setTimeout> | undefined
    const expired = new Promise<'expired'>((resolve) => {
      timer = setTimeout(() => {
        deadline.abort()
        resolve('expired')
      }, budget)
    })
    const read = this.deps.tracks
      .forChild(profileId, {
        signal: deadline.signal,
        assertCurrent: () => {
          current.assertCurrent()
        },
      })
      .then(
        (view) => ({ ok: true as const, summary: childTracksSummary(view) }),
        (error: unknown) => ({ ok: false as const, error }),
      )
    try {
      const outcome = await Promise.race([read, expired])
      if (outcome === 'expired') {
        this.deps.logger?.warn('members.guardian_dashboard.tracks_expired', { budgetMs: budget })
        return CHILD_TRACKS_UNAVAILABLE
      }
      if (!outcome.ok) {
        this.deps.logger?.warn('members.guardian_dashboard.tracks_unavailable', {
          error: outcome.error instanceof Error ? outcome.error.name : 'unknown',
        })
        return CHILD_TRACKS_UNAVAILABLE
      }
      return outcome.summary
    } finally {
      clearTimeout(timer)
    }
  }
}
