import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  CREATIVE_TOOL_LEVELS,
  type CreativeToolId,
  creativeToolAvailability,
  kidsCreativeToolAvailability,
  type ParentJourneyView,
} from '@sistemazero/core/journey'
import type { LearningTopicSummary } from '@sistemazero/core/learning'
import type { ChildSkillsView } from '@sistemazero/core/skills'
import type { CourseAudience } from '../../domain/course/course'
import { effectiveStreak, localDateSaoPaulo } from '../../domain/gamification/gamification'
import { computeStudentLevel } from '../../domain/gamification/levels'
import {
  monthBoundsUtc,
  monthlyPeriodKey,
  weekBoundsUtc,
  weeklyPeriodKey,
} from '../../domain/gamification/missions'
import { KidsJourneyUnavailableError } from '../../domain/kids-journey/kids-journey.errors'
import { childSkillsView } from '../../domain/learning/skill-practice'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import {
  type GamificationRepository,
  MAX_STREAK_FREEZES,
} from '../../domain/ports/gamification-repository.port'
import type { HubGateway } from '../../domain/ports/hub-gateway.port'
import type { LearningRepository } from '../../domain/ports/learning-repository.port'
import type { ProgressRepository } from '../../domain/ports/progress-repository.port'
import type { StudioSubmissionRepository } from '../../domain/ports/studio-submission-repository.port'
import type { AccessCheckService } from '../access-check/access-check.service'
import type { KidsJourneyProfilesService } from '../kids-journey/kids-journey-profiles.service'
import { kidsStudentLevel } from '../kids-journey/kids-student-level'

/** Janela "Esta semana" (semana civil SP corrente, parcial) de um filho. */
export interface ChildWeekStatsView {
  xpEarned: number
  lessonsCompleted: number
  quizzesPassed: number
  badgesUnlocked: number
  submissionsSubmitted: number
  /** @deprecated Compatibilidade temporária com clientes anteriores ao bloco Pinta. */
  projectsSubmitted: number
}

/** Jogo publicado no Mural na semana (title + link público de jogar). */
export interface ChildWeekGameView {
  title: string
  playId: string | null
  publishedAt: string
}

/** Resumo de progresso de UM filho (perfil) para a área dos pais. */
export interface ChildStatsView {
  learningTopics: LearningTopicSummary[]
  career?: ParentJourneyView
  profileId: string
  xp: number
  streak: { current: number; best: number }
  badgesCount: number
  coursesInProgress: number
  coursesCompleted: number
  /** Entregas de atividades (Estúdio ou Pinta) feitas pela criança. */
  submissionsCount: number
  /** @deprecated Compatibilidade temporária; use `submissionsCount`. */
  projectsCount: number
  /** Colocação no ranking da vitrine (null = conta sem matrícula na audiência). */
  rankingPosition: number | null
  /** "Esta semana" (semana civil SP corrente, parcial — seg→agora). */
  week: ChildWeekStatsView
  /**
   * Jogos publicados no Mural nesta semana. `null` = hub indisponível (o report
   * degrada sem a lista; NUNCA falha por causa dela).
   */
  games: ChildWeekGameView[] | null
  gamesState?: 'unavailable'
  /**
   * Mapa de habilidades da semana e do mês (Famílias e Escolas, lote 6). `null` = a leitura falhou
   * (a área dos pais e o e-mail seguem sem o bloco); listas vazias = nada marcado foi praticado.
   */
  skills: ChildSkillsView | null
}

/**
 * Resumo de progresso de CADA FILHO (perfil) p/ a área dos pais (kids). Escopo-CONTA:
 * só devolve os perfis cujo `account_id` (na gamificação) bate com o `accountId` pedido
 * — perfil de OUTRA conta NÃO volta. Registro Kids materializado inclui criança sem XP;
 * ausência de registro de uma atividade própria é indisponibilidade, nunca perda de posto.
 * Por filho: xp/streak/badges + cursos (em andamento/concluídos, sobre os cursos
 * publicados da vitrine) + projetos do Estúdio + colocação no ranking.
 */
export class GetChildrenStatsService {
  constructor(
    private readonly gamification: GamificationRepository,
    private readonly courses: CourseRepository,
    private readonly progress: ProgressRepository,
    private readonly studio: StudioSubmissionRepository,
    private readonly accessCheck: AccessCheckService,
    private readonly learning: LearningRepository,
    private readonly clock: () => Date,
    private readonly kidsProfiles: Pick<KidsJourneyProfilesService, 'getOwnedStates'>,
    /** Jogos da semana no Mural (S2S direto, best-effort — `null` degrada). */
    _legacyHub?: HubGateway,
  ) {}

  async execute(
    inputAccountId: string,
    inputProfileIds: string[],
    opts: { audience: CourseAudience },
  ): Promise<ChildStatsView[]> {
    const { audience } = opts
    const accountId =
      audience === 'kids' ? IdentityUuidSchema.parse(inputAccountId) : inputAccountId
    // A própria conta nunca é um filho (o responsável faz os cursos para pais, 14/11/2026).
    const profileIds = inputProfileIds
      .filter((id) => id !== inputAccountId)
      .map((id) => (audience === 'kids' ? IdentityUuidSchema.parse(id) : id))
    if (profileIds.length === 0) return []

    // 1) AUTORIZA + xp/streak num passo: só perfis da CONTA (account_id). Perfil de
    //    outra conta não volta (defesa em profundidade); sem atividade tb não volta.
    const [authorized, learningProfiles, kidsStates] = await Promise.all([
      this.gamification.listByAccount(accountId, profileIds, audience),
      this.learning.listProfileIdsByAccount(accountId, audience),
      audience === 'kids' ? this.kidsProfiles.getOwnedStates(accountId, profileIds) : null,
    ])
    // Uma primeira descoberta já é atividade, mesmo antes de qualquer prêmio de XP.
    // O elo de conta vem da persistência autenticada, nunca do perfil pedido pelo cliente.
    for (const userId of learningProfiles) {
      if (profileIds.includes(userId) && !authorized.some((record) => record.userId === userId)) {
        authorized.push({
          userId,
          accountId,
          xp: 0,
          streakCurrent: 0,
          streakBest: 0,
          lastActivityDate: null,
          coinBalance: 0,
          streakFreezes: 0,
          vacationFrom: null,
          vacationTo: null,
        })
      }
    }
    if (kidsStates) {
      for (const record of authorized)
        if (!kidsStates.has(record.userId)) throw new KidsJourneyUnavailableError()
      for (const profileId of kidsStates.keys())
        if (!authorized.some((record) => record.userId === profileId))
          authorized.push({
            userId: profileId,
            accountId,
            xp: 0,
            streakCurrent: 0,
            streakBest: 0,
            lastActivityDate: null,
            coinBalance: 0,
            streakFreezes: 0,
            vacationFrom: null,
            vacationTo: null,
          })
    }
    if (authorized.length === 0) return []
    const authorizedIds = authorized.map((rec) => rec.userId)
    const toolIds: CreativeToolId[] = ['estudio-completo', 'pinta', 'pensa', 'molda']
    const ownedByProfile = new Map<string, ReadonlySet<string>>()
    if (audience === 'kids') {
      for (let offset = 0; offset < authorizedIds.length; offset += 5) {
        const rows = await Promise.all(
          authorizedIds.slice(offset, offset + 5).map(async (id) => {
            const access = await this.accessCheck.execute(accountId, toolIds, id)
            return { id, tools: new Set([...access.grants, ...access.communities]) }
          }),
        )
        for (const row of rows) ownedByProfile.set(row.id, row.tools)
      }
    } else {
      const access = await this.accessCheck.execute(accountId, toolIds)
      for (const id of authorizedIds)
        ownedByProfile.set(id, new Set([...access.grants, ...access.communities]))
    }

    // 2) Cursos publicados da vitrine UMA vez (denominador compartilhado entre os filhos).
    const published = await this.courses.listPublishedCourses(audience)
    const courseIds = published.map((c) => c.id)
    const totals = courseIds.length
      ? await this.courses.countPublishedLessonsByCourseIds(courseIds)
      : new Map<string, number>()

    // 3) Ranking de TODOS os filhos numa só passada (coorte da audiência resolvida UMA
    //    vez) — evita o fan-out de N `getRanking`, cada um re-derivando a mesma coorte.
    const now = this.clock()
    const today = localDateSaoPaulo(now)
    const positions = await this.gamification.rankProfiles(accountId, authorizedIds, audience, now)

    // 3b) Janela "Esta semana" (semana civil SP CORRENTE, parcial: seg → agora — o
    //     report de sexta fala de "essa semana"). XP em 1 ida p/ todos os filhos;
    //     jogos do Mural em 1 ida ao hub (best-effort → null degrada, nunca falha).
    const weekKey = weeklyPeriodKey(today)
    const { from: weekFrom } = weekBoundsUtc(weekKey)
    const { from: monthFrom } = monthBoundsUtc(monthlyPeriodKey(today))
    const skillsSince = weekFrom < monthFrom ? weekFrom : monthFrom
    // This financial legacy report has no current guardian or durable delivery purpose.
    // Native interactive games use GetGuardianGamesService; a weekly job cannot invent its SID.
    const weekXpByProfile = await this.gamification.sumWeeklyXp(
      audience,
      authorizedIds,
      weekFrom,
      now,
    )

    // 4) Por filho (em paralelo): badges + progresso + entregas + contadores da semana.
    return Promise.all(
      authorized.map(async (rec) => {
        const profileId = rec.userId
        const [
          badges,
          completedByCourse,
          submissionsCount,
          weekLessons,
          weekQuizzes,
          weekBadges,
          weekSubmissions,
          journeyState,
          learningTopics,
          skills,
        ] = await Promise.all([
          this.gamification.listBadges(profileId, audience),
          courseIds.length
            ? this.progress.countCompletedPublishedByCourseIds(profileId, courseIds)
            : Promise.resolve(new Map<string, number>()),
          this.studio.countByUserAndAudience(profileId, audience),
          this.gamification.countEventsInPeriod(
            profileId,
            audience,
            ['lesson_complete'],
            weekFrom,
            now,
          ),
          this.gamification.countEventsInPeriod(
            profileId,
            audience,
            ['quiz_passed'],
            weekFrom,
            now,
          ),
          this.gamification.countBadgesUnlockedInPeriod(profileId, audience, weekFrom, now),
          this.studio.countSubmittedInPeriodByAudience(profileId, audience, weekFrom, now),
          audience === 'adult'
            ? this.gamification.listJourneyCourseState(profileId, 'adult')
            : null,
          this.learning.weeklyTopics(accountId, profileId, audience, weekFrom, now),
          // Best-effort: o Mapa nunca derruba a área dos pais nem o e-mail da semana.
          this.learning
            .skillFacts(accountId, profileId, audience, skillsSince, now)
            .then((facts) => childSkillsView(facts, { weekFrom, monthFrom }))
            .catch(() => null),
        ])

        let coursesInProgress = 0
        let coursesCompleted = 0
        for (const id of courseIds) {
          const total = totals.get(id) ?? 0
          if (total === 0) continue
          const done = completedByCourse.get(id) ?? 0
          if (done >= total) coursesCompleted++
          else if (done > 0) coursesInProgress++
        }

        const kids = kidsStates?.get(profileId)
        if (audience === 'kids' && !kids) throw new KidsJourneyUnavailableError()
        const level = kids
          ? kidsStudentLevel(kids.journey)
          : computeStudentLevel(journeyState!.qualified)
        const pendingIds = kids
          ? new Set(
              kids.milestones
                .filter(
                  (milestone) =>
                    milestone.completed &&
                    !milestone.showcased &&
                    kids.journey.missing.some(
                      (requirement) =>
                        requirement.milestone === 'showcase' &&
                        (requirement.kind === 'course'
                          ? requirement.courseId === milestone.courseId
                          : requirement.tier === milestone.qualifiedTier &&
                            requirement.slot === milestone.qualifiedSlot),
                    ),
                )
                .map((milestone) => milestone.courseId),
            )
          : null
        return {
          career: {
            ...(kids?.journey.curriculum ? { curriculum: kids.journey.curriculum } : {}),
            level: level.slug,
            nextLevel: level.next,
            pendingPublications: published
              .filter((course) => {
                if (pendingIds) return pendingIds.has(course.id)
                const milestones = journeyState!.milestones.get(course.id)
                return course.careerSlot !== null && milestones?.completed && !milestones.showcased
              })
              .map((course) => ({ courseSlug: course.slug, title: course.title })),
            tools: toolIds.map((id) => {
              const owned = ownedByProfile.get(rec.userId)?.has(id) === true
              if (kids)
                return {
                  id,
                  owned,
                  ...kidsCreativeToolAvailability({ tool: id, owned, journey: kids.journey }),
                }
              // Adult still uses its existing course report; do not remove its legitimate helper.
              return {
                id,
                owned,
                requiredLevel: CREATIVE_TOOL_LEVELS[id],
                state: creativeToolAvailability({ tool: id, owned, level: level.slug }),
              }
            }),
          },
          learningTopics,
          profileId,
          xp: rec.xp,
          // Streak de EXIBIÇÃO (igual ao `GetGamificationService`): projeta o freeze grátis do
          // mês e as férias/freezes p/ não mostrar ao pai um streak "vivo" que já quebrou (nem
          // culpar à toa um que a próxima atividade ainda cobriria). Cru (`streakCurrent`) mentia.
          streak: {
            current: effectiveStreak(
              {
                streakCurrent: rec.streakCurrent,
                streakBest: rec.streakBest,
                lastActivityDate: rec.lastActivityDate,
                freezes: Math.min(
                  MAX_STREAK_FREEZES,
                  rec.streakFreezes + (rec.freezeGrantedMonth !== today.slice(0, 7) ? 1 : 0),
                ),
                vacationFrom: rec.vacationFrom,
                vacationTo: rec.vacationTo,
              },
              today,
            ),
            best: rec.streakBest,
          },
          badgesCount: badges.length,
          coursesInProgress,
          coursesCompleted,
          submissionsCount,
          // Alias de rollout: o BFF antigo ainda lê este nome. O valor já tem semântica
          // neutra de entrega e será removido quando todos os consumidores migrarem.
          projectsCount: submissionsCount,
          rankingPosition: positions.get(profileId) ?? null,
          week: {
            xpEarned: weekXpByProfile.get(profileId) ?? 0,
            lessonsCompleted: weekLessons,
            quizzesPassed: weekQuizzes,
            badgesUnlocked: weekBadges,
            submissionsSubmitted: weekSubmissions,
            projectsSubmitted: weekSubmissions,
          },
          games: null,
          gamesState: 'unavailable' as const,
          skills,
        }
      }),
    )
  }
}
