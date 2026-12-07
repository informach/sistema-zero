import { randomUUID } from 'node:crypto'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { ForbiddenError } from '@sistemazero/core/http'
import {
  type LearningStorageContext,
  type LearningStorageIdentity,
  LearningStorageIdentitySchema,
} from '@sistemazero/core/learning-identity'
import {
  and,
  count,
  desc,
  eq,
  gt,
  gte,
  inArray,
  isNotNull,
  isNull,
  lt,
  notInArray,
  or,
  sql,
  sum,
} from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import type { CourseAudience, CourseLevel, CourseTrack } from '../../../domain/course/course'
import type { BadgeSlug } from '../../../domain/gamification/badges'
import {
  applyDailyCap,
  DAILY_COIN_CAP,
  streakMilestoneCoins,
} from '../../../domain/gamification/coins'
import {
  advanceStreak,
  avatarStyleBadgeSlugs,
  challengeBadgeSlugs,
  clubeBadgeSlugs,
  coinsSaverBadgeSlugs,
  courseBadgeSlugs,
  liveCourseBadgeSlugs,
  liveEncounterBadgeSlugs,
  localDateSaoPaulo,
  muralCommenterBadgeSlugs,
  pensaDefinitionBadgeSlugs,
  pensaProjectBadgeSlugs,
  playsBadgeSlugs,
  quizPerfectBadgeSlugs,
  remixBadgeSlugs,
  roomDecoratorBadgeSlugs,
  showcaseBadgeSlugs,
  streakBadgeSlugs,
  studioMasteryBadgeSlugs,
  trackBadgeSlugs,
  wentBeyondBadgeSlugs,
} from '../../../domain/gamification/gamification'
import {
  courseTier,
  emptyQualifyingByTier,
  type QualifyingByTier,
} from '../../../domain/gamification/levels'
import {
  monthBoundsUtc,
  monthlyPeriodKey,
  weeklyPeriodKey,
} from '../../../domain/gamification/missions'
import { studioUnlockRevision } from '../../../domain/gamification/studio-unlock-revision'
import { LearnerProfileConflictError } from '../../../domain/learning/learner-profile.errors'
import {
  type AwardInput,
  type AwardResult,
  type ClaimMissionInput,
  type ClaimMissionResult,
  type CourseMilestones,
  type GamificationProfileRecord,
  type GamificationRanking,
  type GamificationRankingEntry,
  type GamificationRankingPage,
  type GamificationRepository,
  type JourneyCourseState,
  type LeagueMembershipRecord,
  type ListGamificationRankingInput,
  MAX_STREAK_FREEZES,
  type SpendCoinsInput,
  type SpendCoinsResult,
  type XpSourceType,
} from '../../../domain/ports/gamification-repository.port'
import { RETIRED_ROOM_IDS } from '../../../domain/room/morada-retirement'
import { RoomItemNotPurchasableError } from '../../../domain/room/room.errors'
import { TROPHY_FOR_BADGE, TROPHY_SHELF_ITEM_ID } from '../../../domain/room/room-catalog'
import type { Database } from './db'
import { readGamificationProfile } from './gamification-profile-read'
import { rankingXpSourceOn } from './gamification-ranking-xp.sql'
import {
  activeAudienceAccessPredicate,
  entitlementInAudience,
  shownInRanking,
} from './general-gamification-access.sql'
import { institutionalProfileOriginOn } from './institutional-subject-origin'
import { learnerBandSnapshots } from './learner-band.schema'
import { lockLearningOwner } from './learning-owner-lock'
import { withLearningStorageWrite } from './learning-storage-context'
import { learningAudience, learningSubjectCoordinates } from './learning-subject-coordinates'
import { contentMissionOpportunities } from './mission-opportunities'
import {
  avatarInventory,
  coinEvents,
  courses,
  entitlements,
  gamificationProfiles,
  leagueMembership,
  missionClaims,
  moradaHouses,
  roomInventory,
  userBadges,
  xpEvents,
} from './schema'
import { DrizzleStudioUnlockRepository } from './studio-unlock.repository'
import { eligibleStudioGrants, studioGrantSourceInAudience } from './studio-unlock-eligibility'
import { trackRewardFollowUps } from './track-rewards.reader'

type CoinSourceTypeValue = (typeof coinEvents.sourceType.enumValues)[number]

// Tipo de XP (faucet de rotina) → tipo de moeda. Marcos (course_complete/
// quiz_perfect) não dão moeda e não aparecem aqui.
const COIN_TYPE_FOR_XP: Partial<Record<XpSourceType, CoinSourceTypeValue>> = {
  lesson_complete: 'lesson_complete',
  quiz_passed: 'quiz_passed',
  unit_complete: 'unit_complete',
  studio_passed: 'studio_passed',
  pensa_stage_complete: 'pensa_stage_complete',
  pensa_cycle_complete: 'pensa_cycle_complete',
  studio_publish_day: 'studio_publish_day',
  // Trilhas por faixa (G2): moedas de rotina, no teto diário.
  activity_complete: 'activity_complete',
  track_complete: 'track_complete',
  challenge_bonus: 'challenge_bonus',
  challenge_extra: 'challenge_extra',
}

/** O que pode disparar prêmios de trilha: a conclusão de um item e o conteúdo pago de um curso. */
const TRACK_FOLLOW_UP_TRIGGERS: ReadonlySet<string> = new Set([
  'course_complete',
  'activity_complete',
  'lesson_complete',
  'quiz_passed',
  'studio_passed',
  'unit_complete',
])

type AwardTransaction = Parameters<Parameters<Database['transaction']>[0]>[0]

export class DrizzleGamificationRepository implements GamificationRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
    private readonly beforeSql: () => Promise<void> = async () => {},
  ) {}

  async award(input: AwardInput): Promise<AwardResult> {
    return this.db.transaction(this.awardOperation(input))
  }

  /** Infrastructure unit of work: the outbox and award must share one SQL transaction. */
  async awardInTransaction(tx: AwardTransaction, input: AwardInput): Promise<AwardResult> {
    return this.awardOperation(input)(tx)
  }

  async awardForSubject(context: LearningStorageContext, input: AwardInput): Promise<AwardResult> {
    const captured = structuredClone(input)
    const award = this.awardLockedOperation(captured)
    return withLearningStorageWrite(this.db, context, this.clock, async (tx, identity) => {
      const owner = learningSubjectCoordinates(identity)
      if (
        captured.userId !== owner.userId ||
        captured.accountId !== owner.accountId ||
        captured.audience !== learningAudience(identity.kind)
      )
        throw new ForbiddenError('A premiação não pertence a este sujeito de aprendizagem.')
      const result = await award(tx)
      // O perfil tem origem imutável; um resíduo legado conflitante não pode receber o novo fato.
      const profile = await readGamificationProfile(tx, owner.userId, captured.audience)
      if (profile && profile.accountId !== owner.accountId) throw new LearnerProfileConflictError()
      return result
    })
  }

  /** O chamador mantém locks/identidade e a janela nativa até o commit da unidade composta. */
  async awardForSubjectInTransaction(
    tx: AwardTransaction,
    identityInput: LearningStorageIdentity,
    input: AwardInput,
    beforeSql: () => Promise<void> = async () => {},
  ): Promise<AwardResult> {
    const identity = LearningStorageIdentitySchema.parse(identityInput),
      captured = structuredClone(input),
      owner = learningSubjectCoordinates(identity)
    if (
      captured.userId !== owner.userId ||
      captured.accountId !== owner.accountId ||
      captured.audience !== learningAudience(identity.kind)
    )
      throw new ForbiddenError('A premiação não pertence a este sujeito de aprendizagem.')
    await beforeSql()
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${`gamification:${owner.userId}`}, 0))`,
    )
    await beforeSql()
    const before = await readGamificationProfile(tx, owner.userId, captured.audience)
    if (before && before.accountId !== owner.accountId) throw new LearnerProfileConflictError()
    const result = await this.awardLockedOperation(captured, beforeSql)(tx)
    await beforeSql()
    const after = await readGamificationProfile(tx, owner.userId, captured.audience)
    if (after && after.accountId !== owner.accountId) throw new LearnerProfileConflictError()
    return result
  }

  private awardOperation(input: AwardInput) {
    input = structuredClone(input)
    const award = this.awardLockedOperation(input)
    return async (tx: AwardTransaction) => {
      // Same ownership/account fence and lock order as learning, journey and purge.
      // A delivery after deletion is terminally acknowledged without recreating data.
      try {
        await lockLearningOwner(tx, { userId: input.userId, accountId: input.accountId })
      } catch (error) {
        if (!(error instanceof ForbiddenError)) throw error
        return {
          xpAwarded: 0,
          totalXp: 0,
          streak: { current: 0, best: 0, extended: false, freezesConsumed: 0 },
          newEvents: [],
          badgesUnlocked: [],
          coinsAwarded: 0,
          coinBalance: 0,
          coinsCapped: false,
        }
      }
      return award(tx)
    }
  }

  /**
   * Shared SQL primitive. Both entrances hold their own authenticated ownership locks first.
   * Trilhas por faixa (G2): quando o award conclui um curso ou uma atividade, ou paga conteúdo de um
   * curso já feito como desafio, os prêmios de trilha (trilha completa, desafio e o complemento do
   * desafio) entram na MESMA transação, num segundo award com o mesmo dono e o mesmo instante. Eles
   * não disparam outro: nenhum conclui item nem é conteúdo de curso.
   */
  private awardLockedOperation(input: AwardInput, beforeSql: () => Promise<void> = async () => {}) {
    const once = this.awardOnceOperation(input, beforeSql)
    return async (tx: AwardTransaction): Promise<AwardResult> => {
      const first = await once(tx)
      if (!first.newEvents.some((event) => TRACK_FOLLOW_UP_TRIGGERS.has(event.sourceType)))
        return first
      const followUps = await trackRewardFollowUps(tx, {
        userId: input.userId,
        audience: input.audience,
        newEvents: first.newEvents,
        beforeSql,
      })
      if (followUps.length === 0) return first
      const { standalonePublicationId: _publication, ...rest } = input
      const second = await this.awardOnceOperation({ ...rest, events: followUps }, beforeSql)(tx)
      return mergeAwardResults(first, second)
    }
  }

  private awardOnceOperation(input: AwardInput, beforeSql: () => Promise<void> = async () => {}) {
    return async (tx: AwardTransaction) => {
      // Serializa o award POR ALUNO: dois completes simultâneos não correm no
      // read-then-upsert do perfil. Namespace 'gamification:' distinto do lock
      // de quiz ('userId:blockId') — o espaço de advisory locks é global ao
      // banco compartilhado. Solta sozinho no commit/rollback.
      await beforeSql()
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`gamification:${input.userId}`}, 0))`,
      )

      // SNAPSHOT do degrau dos MARCOS de curso (course_complete/course_showcased):
      // resolve `courses.level`+`courses.track` AGORA (1 query) p/ congelar o degrau
      // no ledger — o rank do aluno deixa de depender do curso ao vivo, então
      // re-nivelar/apagar o curso depois NUNCA rebaixa o rank. Demais sources não
      // têm degrau (null).
      const requestedMarcoIds = input.events
        .filter((e) => e.sourceType === 'course_complete' || e.sourceType === 'course_showcased')
        .map((e) => e.sourceId)
      const tierByCourseId = new Map<string, { level: CourseLevel; track: CourseTrack }>()
      // Curso AO VIVO nunca gera marco da Jornada (14/10/2026): `course_complete` e
      // `course_showcased` de um curso `live` são descartados AQUI, numa régua só para todos os
      // caminhos (conclusão de aula, certificado e o webhook do Mural). O curso ao vivo concluído
      // vira `live_course_complete` em quem o pede (`awardLessonCompletion`).
      const liveCourseIds = new Set<string>()
      if (requestedMarcoIds.length > 0) {
        await beforeSql()
        const tierRows = await tx
          .select({
            id: courses.id,
            level: courses.level,
            track: courses.track,
            modality: courses.modality,
          })
          .from(courses)
          .where(inArray(courses.id, requestedMarcoIds))
        for (const r of tierRows) {
          if (r.modality === 'live') {
            liveCourseIds.add(r.id)
            continue
          }
          tierByCourseId.set(r.id, { level: r.level, track: r.track })
        }
      }
      await beforeSql()
      const [publication] = input.standalonePublicationId
        ? await tx
            .select({ id: xpEvents.id })
            .from(xpEvents)
            .where(
              and(
                eq(xpEvents.userId, input.userId),
                eq(xpEvents.sourceType, 'studio_published'),
                eq(xpEvents.sourceId, input.standalonePublicationId),
              ),
            )
            .limit(1)
        : []
      const events = (publication ? [] : input.events).filter(
        (e) =>
          !(
            (e.sourceType === 'course_complete' || e.sourceType === 'course_showcased') &&
            liveCourseIds.has(e.sourceId)
          ),
      )
      const courseMarcoIds = requestedMarcoIds.filter((id) => !liveCourseIds.has(id))
      // Curriculum rewards are independent from recorded-course journey milestones and product access.
      const curriculumIds = [
        ...new Set([
          ...courseMarcoIds,
          ...input.events
            .filter((event) => event.sourceType === 'live_course_complete')
            .map((event) => event.sourceId),
        ]),
      ]

      // Trilhas por faixa (T7b): o marco do curso não mexe mais na Jornada (nem o posto, nem as
      // capacidades, nem os cursos liberados por ela); a Jornada fica como histórico.

      // Ledger idempotente: só os eventos realmente NOVOS voltam do RETURNING.
      await beforeSql()
      const newEvents =
        events.length > 0
          ? await tx
              .insert(xpEvents)
              .values(
                events.map((e) => ({
                  id: randomUUID(),
                  userId: input.userId,
                  audience: input.audience,
                  sourceType: e.sourceType,
                  sourceId: e.sourceId,
                  amount: e.amount,
                  sourceLevel: tierByCourseId.get(e.sourceId)?.level ?? null,
                  sourceTrack: tierByCourseId.get(e.sourceId)?.track ?? null,
                  createdAt: input.now,
                })),
              )
              // Sem alvo (Jornada única): a chave inclui o público desde a J2b-2b, e o mesmo
              // curso rende XP ao adulto e ao perfil de UUID igual, cada um no seu público.
              .onConflictDoNothing()
              .returning({
                sourceType: xpEvents.sourceType,
                sourceId: xpEvents.sourceId,
                amount: xpEvents.amount,
              })
          : []

      // Freeze the earned curriculum in the SAME transaction as its milestone.
      // Retried events also reconcile existing qualifying courses; no first GET is required.
      if (curriculumIds.length > 0) {
        await beforeSql()
        const grants = await eligibleStudioGrants(tx, input.userId, input.audience, curriculumIds)
        await beforeSql()
        await new DrizzleStudioUnlockRepository(tx).saveGrants(input.userId, input.audience, grants)
      }

      // Todas as badges são DERIVADAS do estado (ledger/streak) — sem candidatas
      // do caller (o dedupe do user_badges torna o re-check inócuo).
      const badgeCandidates = new Set<BadgeSlug>()

      // Contagens de marco são POR VITRINE (o ledger carrega a audiência).
      const countByType = async (sourceType: (typeof xpEvents.sourceType.enumValues)[number]) => {
        await beforeSql()
        const [row] = await tx
          .select({ c: count() })
          .from(xpEvents)
          .where(
            and(
              eq(xpEvents.userId, input.userId),
              eq(xpEvents.audience, input.audience),
              eq(xpEvents.sourceType, sourceType),
            ),
          )
        return row?.c ?? 0
      }

      // Badge 'first-lesson': o INSERT desta chamada foi o 1º lesson_complete
      // da VITRINE (count == 1 já inclui a linha recém-inserida na tx).
      if (newEvents.some((e) => e.sourceType === 'lesson_complete')) {
        if ((await countByType('lesson_complete')) === 1) badgeCandidates.add('first-lesson')
      }

      // Badges de CURSOS concluídos: o ledger `course_complete` (1 evento por
      // curso, marco de amount 0) é o contador — 1º/2º/3º curso destravam
      // course-complete / -2 / -3.
      if (newEvents.some((e) => e.sourceType === 'course_complete')) {
        for (const slug of courseBadgeSlugs(await countByType('course_complete'))) {
          badgeCandidates.add(slug)
        }
      }

      // Badges de NOTAS MIL: o ledger `quiz_perfect` (1 marco por quiz/bloco)
      // conta quizzes com nota 100 — 1/10/30 destravam quiz-perfect / -10 / -30.
      if (newEvents.some((e) => e.sourceType === 'quiz_perfect')) {
        for (const slug of quizPerfectBadgeSlugs(await countByType('quiz_perfect'))) {
          badgeCandidates.add(slug)
        }
      }

      // Badge do 1º JOGO PUBLICADO no Mural: ledger `course_showcased` (marco do
      // webhook do hub). Universal: todo comprador de curso alcança (07/2026).
      if (newEvents.some((e) => e.sourceType === 'course_showcased')) {
        for (const slug of showcaseBadgeSlugs(await countByType('course_showcased'))) {
          badgeCandidates.add(slug)
        }
      }

      // Badges de MAESTRIA do Estúdio: ledger `studio_passed` (projetos aprovados).
      if (newEvents.some((e) => e.sourceType === 'studio_passed')) {
        for (const slug of studioMasteryBadgeSlugs(await countByType('studio_passed'))) {
          badgeCandidates.add(slug)
        }
      }

      // Badges do PENSA: 1ª etapa concluída (é sempre a Z = 1ª Carta da Ideia) e
      // 1º/3º ciclo lançado — contados pelo ledger, como as demais de maestria.
      if (newEvents.some((e) => e.sourceType === 'pensa_stage_complete')) {
        for (const slug of pensaDefinitionBadgeSlugs(await countByType('pensa_stage_complete'))) {
          badgeCandidates.add(slug)
        }
      }
      if (newEvents.some((e) => e.sourceType === 'pensa_cycle_complete')) {
        for (const slug of pensaProjectBadgeSlugs(await countByType('pensa_cycle_complete'))) {
          badgeCandidates.add(slug)
        }
      }

      // Badge da 1ª participação no Desafio do mês (game jam) — ledger
      // `challenge_entry` (1 marco/mês pelo sourceId determinístico do monthKey).
      if (newEvents.some((e) => e.sourceType === 'challenge_entry')) {
        for (const slug of challengeBadgeSlugs(await countByType('challenge_entry'))) {
          badgeCandidates.add(slug)
        }
      }

      // Badge da 1ª conversa aprovada no Clube — ledger `clube_thread` (1 evento por
      // tópico aprovado). Só thread conta (comentário não destrava badge por ora).
      if (newEvents.some((e) => e.sourceType === 'clube_thread')) {
        for (const slug of clubeBadgeSlugs(await countByType('clube_thread'))) {
          badgeCandidates.add(slug)
        }
      }

      // Badges de JOGADAS RECEBIDAS: um jogo do autor cruzou 10/100 plays no /jogar
      // público — ledgers `play_milestone_10/100` (1 marco por playId, do hub). A de
      // 100 concede o troféu do quarto via TROPHY_FOR_BADGE (bloco abaixo).
      if (
        newEvents.some(
          (e) => e.sourceType === 'play_milestone_10' || e.sourceType === 'play_milestone_100',
        )
      ) {
        const [tens, hundreds] = await Promise.all([
          countByType('play_milestone_10'),
          countByType('play_milestone_100'),
        ])
        for (const slug of playsBadgeSlugs(tens, hundreds)) {
          badgeCandidates.add(slug)
        }
      }

      // Badges do full review 24/07 (mesmo padrão count-no-ledger dos blocos acima):
      // 1º remix (`studio_remix`), 5 itens do quarto (`room_item_buy`), 5 peças do
      // avatar (`avatar_part_buy`) e 10 comentários aprovados no Mural (`mural_comment`).
      if (newEvents.some((e) => e.sourceType === 'studio_remix')) {
        for (const slug of remixBadgeSlugs(await countByType('studio_remix'))) {
          badgeCandidates.add(slug)
        }
      }
      if (newEvents.some((e) => e.sourceType === 'room_item_buy')) {
        for (const slug of roomDecoratorBadgeSlugs(await countByType('room_item_buy'))) {
          badgeCandidates.add(slug)
        }
      }
      if (newEvents.some((e) => e.sourceType === 'avatar_part_buy')) {
        for (const slug of avatarStyleBadgeSlugs(await countByType('avatar_part_buy'))) {
          badgeCandidates.add(slug)
        }
      }
      if (newEvents.some((e) => e.sourceType === 'mural_comment')) {
        for (const slug of muralCommenterBadgeSlugs(await countByType('mural_comment'))) {
          badgeCandidates.add(slug)
        }
      }
      // Cursos ao vivo (14/10/2026): 1º encontro recebido e curso ao vivo inteiro concluído.
      if (newEvents.some((e) => e.sourceType === 'live_encounter')) {
        for (const slug of liveEncounterBadgeSlugs(await countByType('live_encounter'))) {
          badgeCandidates.add(slug)
        }
      }
      if (newEvents.some((e) => e.sourceType === 'live_course_complete')) {
        for (const slug of liveCourseBadgeSlugs(await countByType('live_course_complete'))) {
          badgeCandidates.add(slug)
        }
      }
      // Trilhas por faixa (G2): trilhas completas e "Foi além" (itens feitos como desafio).
      if (newEvents.some((e) => e.sourceType === 'track_complete')) {
        for (const slug of trackBadgeSlugs(await countByType('track_complete'))) {
          badgeCandidates.add(slug)
        }
      }
      if (newEvents.some((e) => e.sourceType === 'challenge_bonus')) {
        for (const slug of wentBeyondBadgeSlugs(await countByType('challenge_bonus'))) {
          badgeCandidates.add(slug)
        }
      }

      await beforeSql()
      const [profile] = await tx
        .select()
        .from(gamificationProfiles)
        .where(
          and(
            eq(gamificationProfiles.userId, input.userId),
            eq(gamificationProfiles.audience, input.audience),
          ),
        )
        .limit(1)

      const historical = Boolean(
        profile?.lastActivityDate && profile.lastActivityDate > input.today,
      )
      const lastActivityDate = historical ? profile!.lastActivityDate : input.today
      const updatedAt =
        profile?.updatedAt && profile.updatedAt > input.now ? profile.updatedAt : input.now
      const xpAwarded = newEvents.reduce((sum, e) => sum + e.amount, 0)
      let totalXp = profile?.xp ?? 0
      let streak = {
        current: profile?.streakCurrent ?? 0,
        best: profile?.streakBest ?? 0,
        extended: false,
        freezesConsumed: 0,
      }
      let coinsAwarded = 0
      let coinBalance = profile?.coinBalance ?? 0
      let coinsCapped = false

      // Streak/lastActivityDate só avançam com evento novo de XP REAL (amount
      // > 0) — MARCOS (course_complete/quiz_perfect, amount 0) não movem streak
      // (regra: "só atividade que rende XP conta"); badges concedem mesmo assim.
      // A carteira Zappy também só ganha AQUI (faucets têm amount > 0; marcos não dão moeda).
      if (newEvents.some((e) => e.amount > 0)) {
        // Freeze GRÁTIS do mês (lazy/idempotente): +1 na 1ª atividade do mês civil EM QUE
        // houver espaço no teto. Só MARCA o mês como concedido quando o freeze realmente
        // entra — senão um aluno NO TETO (5) no 1º dia do mês perderia o grátis do mês
        // inteiro (o marcador avançava mesmo com o +1 descartado pelo teto) ao gastar depois.
        const monthKey = input.today.slice(0, 7)
        const currentFreezes = profile?.streakFreezes ?? 0
        const grantsFreeFreeze =
          !historical &&
          (!profile?.freezeGrantedMonth || profile.freezeGrantedMonth < monthKey) &&
          currentFreezes < MAX_STREAK_FREEZES
        const freezesBefore = currentFreezes + (grantsFreeFreeze ? 1 : 0)
        // Avança o marcador só quando o grátis entrou; senão PRESERVA o anterior p/ o
        // benefício continuar disponível numa atividade futura em que haja espaço no teto.
        const freezeGrantedMonthNext = grantsFreeFreeze
          ? monthKey
          : (profile?.freezeGrantedMonth ?? null)
        streak = historical
          ? streak
          : advanceStreak(
              {
                streakCurrent: profile?.streakCurrent ?? 0,
                streakBest: profile?.streakBest ?? 0,
                lastActivityDate: profile?.lastActivityDate ?? null,
                freezes: freezesBefore,
                vacationFrom: profile?.vacationFrom ?? null,
                vacationTo: profile?.vacationTo ?? null,
              },
              input.today,
            )
        const freezesAfter = freezesBefore - streak.freezesConsumed
        totalXp += xpAwarded

        // ── Carteira Zappy: faucet desta ação, sob o MESMO advisory lock ───────
        // ROTINA (conta no teto): cada evento novo com `coins`. MARCO de streak
        // (EXEMPTO do teto — raro, não-grindável) só quando o streak avançou.
        // `newEvents` vem do RETURNING (sem `coins`) → reidrata pelo input por source.
        const coinsBySource = new Map(
          input.events.map((e) => [`${e.sourceType}:${e.sourceId}`, e.coins ?? 0]),
        )
        const routine = newEvents.flatMap((e) => {
          const coinType = COIN_TYPE_FOR_XP[e.sourceType]
          const coins = coinsBySource.get(`${e.sourceType}:${e.sourceId}`) ?? 0
          return coinType && coins > 0
            ? [{ sourceType: coinType, sourceId: e.sourceId, amount: coins }]
            : []
        })
        const milestones = streak.extended
          ? streakMilestoneCoins(streak.current).map((m) => ({
              sourceType: 'streak_milestone' as const,
              sourceId: m.sourceId,
              amount: m.amount,
            }))
          : []
        // Teto diário: reseta o acumulado se virou o dia civil SP; aplica só à rotina.
        const historicalWallet = Boolean(
          profile?.coinsEarnedDate && profile.coinsEarnedDate > input.today,
        )
        await beforeSql()
        const [historicalCoins] = historicalWallet
          ? await tx
              .select({ total: sum(coinEvents.amount) })
              .from(coinEvents)
              .where(
                and(
                  eq(coinEvents.userId, input.userId),
                  eq(coinEvents.audience, input.audience),
                  inArray(
                    coinEvents.sourceType,
                    Object.values(COIN_TYPE_FOR_XP).filter(
                      (value): value is CoinSourceTypeValue => value !== undefined,
                    ),
                  ),
                  sql`(${coinEvents.createdAt} at time zone 'America/Sao_Paulo')::date = ${input.today}::date`,
                ),
              )
          : []
        const earnedTodayBase = historicalWallet
          ? Number(historicalCoins?.total ?? 0)
          : profile?.coinsEarnedDate === input.today
            ? (profile.coinsEarnedToday ?? 0)
            : 0
        const cap = applyDailyCap(
          routine.map((c) => c.amount),
          earnedTodayBase,
          DAILY_COIN_CAP,
        )
        coinsCapped = cap.capped
        const grants: { sourceType: CoinSourceTypeValue; sourceId: string; amount: number }[] = []
        routine.forEach((c, i) => {
          const give = cap.granted[i] ?? 0
          if (give > 0) grants.push({ ...c, amount: give })
        })
        // `streakMilestoneCoins` re-emite TODOS os marcos `<= current` (não só o recém-
        // cruzado); os já creditados em dias anteriores conflitam e são descartados pelo
        // `onConflictDoNothing`. Filtrar os já existentes ANTES de acumular o `balance_after`
        // — senão o running soma marcos que não entram e infla o `balance_after` das linhas
        // que entram (audit-only, mas reconciliação por balance_after ficaria errada).
        const freshMilestones =
          milestones.length > 0
            ? await (async () => {
                await beforeSql()
                const existing = await tx
                  .select({ sourceId: coinEvents.sourceId })
                  .from(coinEvents)
                  .where(
                    and(
                      eq(coinEvents.userId, input.userId),
                      eq(coinEvents.audience, input.audience),
                      eq(coinEvents.sourceType, 'streak_milestone'),
                      inArray(
                        coinEvents.sourceId,
                        milestones.map((m) => m.sourceId),
                      ),
                    ),
                  )
                const seen = new Set(existing.map((r) => r.sourceId))
                return milestones.filter((m) => !seen.has(m.sourceId))
              })()
            : milestones
        grants.push(...freshMilestones)

        // `balance_after` é AUDITORIA (a verdade é `coin_balance` no perfil): soma
        // corrente dos grants. O ledger dedupa por (user, audience, source_type,
        // source_id) — só os novos retornam; `coinsAwarded`/saldo saem do RETURNING.
        let running = coinBalance
        const coinRows = grants.map((g) => {
          running += g.amount
          return {
            id: randomUUID(),
            userId: input.userId,
            audience: input.audience,
            sourceType: g.sourceType,
            sourceId: g.sourceId,
            amount: g.amount,
            balanceAfter: running,
            createdAt: input.now,
          }
        })
        await beforeSql()
        const insertedCoins =
          coinRows.length > 0
            ? await tx
                .insert(coinEvents)
                .values(coinRows)
                .onConflictDoNothing({
                  target: [
                    coinEvents.userId,
                    coinEvents.audience,
                    coinEvents.sourceType,
                    coinEvents.sourceId,
                  ],
                })
                .returning({ amount: coinEvents.amount })
            : []
        coinsAwarded = insertedCoins.reduce((sum, r) => sum + r.amount, 0)
        coinBalance = (profile?.coinBalance ?? 0) + coinsAwarded
        const earnedTodayNext = earnedTodayBase + cap.totalGranted
        const newLifetime = (profile?.lifetimeCoinsEarned ?? 0) + coinsAwarded

        // Valores absolutos calculados sob o lock — o upsert não precisa de
        // incremento relativo no banco.
        await beforeSql()
        await tx
          .insert(gamificationProfiles)
          .values({
            ...(await institutionalProfileOriginOn(tx, input.userId, input.accountId)),
            id: randomUUID(),
            userId: input.userId,
            accountId: input.accountId,
            audience: input.audience,
            xp: totalXp,
            streakCurrent: streak.current,
            streakBest: streak.best,
            lastActivityDate,
            privileged: input.privileged,
            coinBalance,
            coinsEarnedToday: historicalWallet ? profile!.coinsEarnedToday : earnedTodayNext,
            coinsEarnedDate: historicalWallet ? profile!.coinsEarnedDate : input.today,
            lifetimeCoinsEarned: newLifetime,
            streakFreezes: freezesAfter,
            freezeGrantedMonth: freezeGrantedMonthNext,
            createdAt: input.now,
            updatedAt,
          })
          .onConflictDoUpdate({
            target: [gamificationProfiles.userId, gamificationProfiles.audience],
            // `accountId` NÃO entra no update: é IMUTÁVEL por perfil (o elo da
            // coorte do ranking) — gravado só no INSERT. Sobrescrever a cada award
            // pelo valor derivado da request re-keyaria o perfil p/ si mesmo se uma
            // chamada de sessão de perfil chegasse sem `x-auth-account-id`.
            set: {
              xp: totalXp,
              streakCurrent: streak.current,
              streakBest: streak.best,
              lastActivityDate,
              privileged: input.privileged,
              coinBalance,
              coinsEarnedToday: historicalWallet ? profile!.coinsEarnedToday : earnedTodayNext,
              coinsEarnedDate: historicalWallet ? profile!.coinsEarnedDate : input.today,
              lifetimeCoinsEarned: newLifetime,
              streakFreezes: freezesAfter,
              freezeGrantedMonth: freezeGrantedMonthNext,
              updatedAt,
            },
          })
        for (const slug of streakBadgeSlugs(streak.current)) badgeCandidates.add(slug)
        for (const slug of coinsSaverBadgeSlugs(newLifetime)) badgeCandidates.add(slug)
      }

      await beforeSql()
      const badgesUnlocked =
        badgeCandidates.size > 0
          ? await tx
              .insert(userBadges)
              .values(
                [...badgeCandidates].map((slug) => ({
                  id: randomUUID(),
                  userId: input.userId,
                  audience: input.audience,
                  badgeSlug: slug,
                  unlockedAt: input.now,
                })),
              )
              .onConflictDoNothing({
                target: [userBadges.userId, userBadges.audience, userBadges.badgeSlug],
              })
              .returning({ slug: userBadges.badgeSlug, unlockedAt: userBadges.unlockedAt })
          : []

      // 🏆 TROFÉUS do quarto (07/2026): badge NOVA com troféu mapeado concede o item
      // na MESMA transação (idempotente pelo UNIQUE de room_inventory) — a "estante
      // de troféus viva": a conquista vira um objeto 3D no quarto da criança.
      const trophyIds = badgesUnlocked
        .map((b) => TROPHY_FOR_BADGE[b.slug as BadgeSlug])
        .filter((id): id is string => Boolean(id))
      if (trophyIds.length > 0) {
        await beforeSql()
        // A ESTANTE DE TROFÉUS (24/07) vem junto com o 1º troféu — nos seguintes o
        // onConflictDoNothing ignora (mesma idempotência dos troféus).
        await tx
          .insert(roomInventory)
          .values(
            [...trophyIds, TROPHY_SHELF_ITEM_ID].map((itemId) => ({
              id: randomUUID(),
              userId: input.userId,
              audience: input.audience,
              itemId,
              acquiredAt: input.now,
            })),
          )
          .onConflictDoNothing({
            target: [roomInventory.userId, roomInventory.audience, roomInventory.itemId],
          })
      }

      return {
        xpAwarded,
        totalXp,
        streak,
        newEvents,
        badgesUnlocked,
        coinsAwarded,
        coinBalance,
        coinsCapped,
      }
    }
  }

  async spendCoins(input: SpendCoinsInput): Promise<SpendCoinsResult> {
    return this.db.transaction((tx) => spendCoinsInTransaction(tx, input))
  }

  async getBalance(userId: string, audience: CourseAudience): Promise<number> {
    const [row] = await this.db
      .select({ balance: gamificationProfiles.coinBalance })
      .from(gamificationProfiles)
      .where(
        and(eq(gamificationProfiles.userId, userId), eq(gamificationProfiles.audience, audience)),
      )
      .limit(1)
    return row?.balance ?? 0
  }

  async hasXpEvent(
    userId: string,
    audience: CourseAudience,
    sourceType: XpSourceType,
    sourceId: string,
  ): Promise<boolean> {
    const [row] = await this.db
      .select({ id: xpEvents.id })
      .from(xpEvents)
      .where(
        and(
          eq(xpEvents.userId, userId),
          eq(xpEvents.audience, audience),
          eq(xpEvents.sourceType, sourceType),
          eq(xpEvents.sourceId, sourceId),
        ),
      )
      .limit(1)
    return Boolean(row)
  }

  async listClaimedUnits(
    userId: string,
    audience: CourseAudience,
    moduleIds: string[],
  ): Promise<Set<string>> {
    if (moduleIds.length === 0) return new Set()
    const rows = await this.db
      .select({ sourceId: xpEvents.sourceId })
      .from(xpEvents)
      .where(
        and(
          eq(xpEvents.userId, userId),
          eq(xpEvents.audience, audience),
          eq(xpEvents.sourceType, 'unit_complete'),
          inArray(xpEvents.sourceId, moduleIds),
        ),
      )
    return new Set(rows.map((r) => r.sourceId).filter((id): id is string => id !== null))
  }

  async getProfile(
    userId: string,
    audience: CourseAudience,
  ): Promise<GamificationProfileRecord | null> {
    await this.beforeSql()
    return readGamificationProfile(this.db, userId, audience)
  }

  async listByUserIds(
    userIds: string[],
    audience: CourseAudience,
  ): Promise<GamificationProfileRecord[]> {
    if (userIds.length === 0) return []
    const rows = await this.db
      .select()
      .from(gamificationProfiles)
      .where(
        and(
          inArray(gamificationProfiles.userId, userIds),
          eq(gamificationProfiles.audience, audience),
        ),
      )
    return rows.map((row) => ({
      userId: row.userId,
      accountId: row.accountId,
      xp: row.xp,
      streakCurrent: row.streakCurrent,
      streakBest: row.streakBest,
      lastActivityDate: row.lastActivityDate,
      coinBalance: row.coinBalance,
      streakFreezes: row.streakFreezes,
      freezeGrantedMonth: row.freezeGrantedMonth,
      vacationFrom: row.vacationFrom,
      vacationTo: row.vacationTo,
    }))
  }

  async listByAccount(
    accountId: string,
    userIds: string[],
    audience: CourseAudience,
  ): Promise<GamificationProfileRecord[]> {
    if (userIds.length === 0) return []
    const rows = await this.db
      .select()
      .from(gamificationProfiles)
      .where(
        and(
          eq(gamificationProfiles.accountId, accountId),
          inArray(gamificationProfiles.userId, userIds),
          eq(gamificationProfiles.audience, audience),
        ),
      )
    return rows.map((row) => ({
      userId: row.userId,
      accountId: row.accountId,
      xp: row.xp,
      streakCurrent: row.streakCurrent,
      streakBest: row.streakBest,
      lastActivityDate: row.lastActivityDate,
      coinBalance: row.coinBalance,
      streakFreezes: row.streakFreezes,
      // Necessário p/ o streak de EXIBIÇÃO da área dos pais projetar o freeze grátis do mês.
      freezeGrantedMonth: row.freezeGrantedMonth,
      vacationFrom: row.vacationFrom,
      vacationTo: row.vacationTo,
    }))
  }

  async listBadges(
    userId: string,
    audience: CourseAudience,
  ): Promise<{ badgeSlug: string; unlockedAt: Date }[]> {
    await this.beforeSql()
    const rows = await this.db
      .select({ badgeSlug: userBadges.badgeSlug, unlockedAt: userBadges.unlockedAt })
      .from(userBadges)
      .where(and(eq(userBadges.userId, userId), eq(userBadges.audience, audience)))
    return rows
  }

  async listQualifyingJourneySlots(
    userId: string,
    audience: CourseAudience,
  ): Promise<QualifyingByTier> {
    // INTERSEÇÃO dos marcos `course_complete` ∩ `course_showcased` (mesmo curso, mesma
    // vitrine). O degrau (dificuldade × eixo) vem do SNAPSHOT congelado no ledger
    // (`source_level`/`source_track`) — o curso ao vivo é só FALLBACK p/ linhas legadas
    // sem snapshot; o track legado sem curso cai em `'2d'` (literal final do coalesce,
    // deliberado: re-taggear um curso 3D no admin corrige os marcos legados sozinho).
    // Assim o RANK NUNCA REGRIDE quando o curso é re-nivelado depois. O self-join
    // cruza os dois marcos pelo mesmo curso e o agrupamento devolve cada posição
    // qualificada uma vez. `courses` é LEFT join: curso APAGADO ainda conta pelo snapshot.
    const showcased = alias(xpEvents, 'sc')
    const level = sql<CourseLevel>`coalesce(${showcased.sourceLevel}, ${xpEvents.sourceLevel}, ${courses.level})`
    const track = sql<CourseTrack>`coalesce(${showcased.sourceTrack}, ${xpEvents.sourceTrack}, ${courses.track}, '2d')`
    const careerSlot = sql<
      number | null
    >`coalesce(${showcased.sourceCareerSlot}, ${xpEvents.sourceCareerSlot}, ${courses.careerSlot})`
    await this.beforeSql()
    const rows = await this.db
      .select({ level, track, careerSlot })
      .from(xpEvents)
      .leftJoin(courses, eq(courses.id, xpEvents.sourceId))
      .innerJoin(
        showcased,
        and(
          eq(showcased.userId, xpEvents.userId),
          eq(showcased.audience, xpEvents.audience),
          eq(showcased.sourceType, 'course_showcased'),
          eq(showcased.sourceId, xpEvents.sourceId),
        ),
      )
      .where(
        and(
          eq(xpEvents.userId, userId),
          eq(xpEvents.audience, audience),
          eq(xpEvents.sourceType, 'course_complete'),
        ),
      )
      .groupBy(level, track, careerSlot)
    const result = emptyQualifyingByTier()
    // `level` nunca é null na prática (todo marco pós-deploy tem snapshot); o guard
    // descarta uma linha residual sem dificuldade (curso apagado + snapshot legado null).
    for (const row of rows) {
      // `lenda` é FORA da jornada (também teria careerSlot null) → nunca conta.
      if (!row.level || row.level === 'lenda' || !row.track || row.careerSlot === null) continue
      const tier = courseTier(row.level, row.track)
      // Par que não é degrau da jornada (só existe `primeiros-passos-2d`) não conta.
      if (!tier) continue
      const slots = result[tier]
      const slot = Number(row.careerSlot)
      if (!slots.includes(slot)) slots.push(slot)
    }
    return result
  }

  async listCourseMilestones(
    userId: string,
    audience: CourseAudience,
  ): Promise<Map<string, CourseMilestones>> {
    const events = await this.db
      .select({ courseId: xpEvents.sourceId, type: xpEvents.sourceType })
      .from(xpEvents)
      .where(
        and(
          eq(xpEvents.userId, userId),
          eq(xpEvents.audience, audience),
          inArray(xpEvents.sourceType, ['course_complete', 'course_showcased']),
        ),
      )
    const milestones = new Map<string, CourseMilestones>()
    for (const event of events) {
      const value = milestones.get(event.courseId) ?? { completed: false, showcased: false }
      if (event.type === 'course_complete') value.completed = true
      if (event.type === 'course_showcased') value.showcased = true
      milestones.set(event.courseId, value)
    }
    return milestones
  }

  /** Uma consulta, um snapshot: a trava e os selos nunca observam versões diferentes do ledger. */
  async listJourneyCourseState(
    userId: string,
    audience: CourseAudience,
  ): Promise<JourneyCourseState> {
    const rows = await this.db
      .select({
        sourceId: xpEvents.sourceId,
        sourceType: xpEvents.sourceType,
        sourceLevel: xpEvents.sourceLevel,
        sourceTrack: xpEvents.sourceTrack,
        sourceCareerSlot: xpEvents.sourceCareerSlot,
        courseLevel: courses.level,
        courseTrack: courses.track,
        courseJourneySlot: courses.careerSlot,
      })
      .from(xpEvents)
      .leftJoin(courses, eq(courses.id, xpEvents.sourceId))
      .where(
        and(
          eq(xpEvents.userId, userId),
          eq(xpEvents.audience, audience),
          inArray(xpEvents.sourceType, ['course_complete', 'course_showcased']),
        ),
      )

    type JourneyEventRow = (typeof rows)[number]
    const byCourse = new Map<
      string,
      {
        milestones: CourseMilestones
        complete?: JourneyEventRow
        showcased?: JourneyEventRow
      }
    >()
    for (const row of rows) {
      const current = byCourse.get(row.sourceId) ?? {
        milestones: { completed: false, showcased: false },
      }
      if (row.sourceType === 'course_complete') {
        current.milestones.completed = true
        current.complete = row
      } else if (row.sourceType === 'course_showcased') {
        current.milestones.showcased = true
        current.showcased = row
      }
      byCourse.set(row.sourceId, current)
    }

    const qualified = emptyQualifyingByTier()
    const milestones = new Map<string, CourseMilestones>()
    for (const [courseId, state] of byCourse) {
      milestones.set(courseId, state.milestones)
      const { complete, showcased } = state
      if (!complete || !showcased) continue
      const level = showcased.sourceLevel ?? complete.sourceLevel ?? complete.courseLevel
      const track = showcased.sourceTrack ?? complete.sourceTrack ?? complete.courseTrack ?? '2d'
      const careerSlot =
        showcased.sourceCareerSlot ?? complete.sourceCareerSlot ?? complete.courseJourneySlot
      if (!level || level === 'lenda' || careerSlot === null) continue
      const tier = courseTier(level, track)
      if (!tier) continue
      const slot = Number(careerSlot)
      if (!qualified[tier].includes(slot)) qualified[tier].push(slot)
    }

    return { qualified, milestones }
  }

  /**
   * Recorded Kids courses with a position need completion + Mural; bonus Kids and Adult
   * need completion. Live courses need their own live_course_complete, without Mural.
   * ⚠️ `courses` entra por INNER join (≠ do `listQualifyingJourneySlots`, que usa LEFT):
   * aqui o dado vem do curso VIVO, então curso apagado simplesmente não contribui —
   * quem impede a perda é o snapshot em `studio_block_grants`. Bônus e `lenda` CONTAM
   * (todo curso pode ensinar ferramenta; só a JORNADA os ignora).
   */
  async listStudioUnlocksByCourse(
    userId: string,
    audience: CourseAudience,
  ): Promise<{ courseId: string; blocks: string[] }[]> {
    return eligibleStudioGrants(this.db, userId, audience)
  }

  async getStudioUnlockRevision(userId: string, audience: CourseAudience): Promise<string> {
    await this.beforeSql()
    const rows = await this.db
      .select({
        courseId: xpEvents.sourceId,
        completedAt: xpEvents.createdAt,
        courseUpdatedAt: courses.updatedAt,
      })
      .from(xpEvents)
      .leftJoin(courses, studioGrantSourceInAudience(audience))
      .where(
        and(eq(xpEvents.userId, userId), eq(xpEvents.audience, audience), isNotNull(courses.id)),
      )

    return studioUnlockRevision(
      rows.map((row) => ({
        courseId: row.courseId,
        completedAt: row.completedAt,
        showcasedAt: null,
        courseUpdatedAt: row.courseUpdatedAt,
      })),
    )
  }

  async listQualifyingJourneySlotsForProfiles(
    profileIds: string[],
    audience: CourseAudience,
  ): Promise<Map<string, QualifyingByTier>> {
    // MESMA interseção `course_complete` ∩ `course_showcased` do single-profile, só que
    // agrupada TAMBÉM por `user_id` (um GROUP BY a mais) e filtrada por `IN (ids)` — 1
    // query serve a página inteira do fórum. Degrau vem do SNAPSHOT do ledger
    // (fallback curso ao vivo p/ legado), como no `listQualifyingJourneySlots`.
    const result = new Map<string, QualifyingByTier>()
    if (profileIds.length === 0) return result
    const showcased = alias(xpEvents, 'sc')
    const level = sql<CourseLevel>`coalesce(${showcased.sourceLevel}, ${xpEvents.sourceLevel}, ${courses.level})`
    const track = sql<CourseTrack>`coalesce(${showcased.sourceTrack}, ${xpEvents.sourceTrack}, ${courses.track}, '2d')`
    const careerSlot = sql<
      number | null
    >`coalesce(${showcased.sourceCareerSlot}, ${xpEvents.sourceCareerSlot}, ${courses.careerSlot})`
    const rows = await this.db
      .select({
        userId: xpEvents.userId,
        level,
        track,
        careerSlot,
      })
      .from(xpEvents)
      .leftJoin(courses, eq(courses.id, xpEvents.sourceId))
      .innerJoin(
        showcased,
        and(
          eq(showcased.userId, xpEvents.userId),
          eq(showcased.audience, xpEvents.audience),
          eq(showcased.sourceType, 'course_showcased'),
          eq(showcased.sourceId, xpEvents.sourceId),
        ),
      )
      .where(
        and(
          inArray(xpEvents.userId, profileIds),
          eq(xpEvents.audience, audience),
          eq(xpEvents.sourceType, 'course_complete'),
        ),
      )
      .groupBy(xpEvents.userId, level, track, careerSlot)
    for (const row of rows) {
      // `lenda` é FORA da jornada (também teria careerSlot null) → nunca conta.
      if (!row.level || row.level === 'lenda' || !row.track || row.careerSlot === null) continue
      let q = result.get(row.userId)
      if (!q) {
        q = emptyQualifyingByTier()
        result.set(row.userId, q)
      }
      const tier = courseTier(row.level, row.track)
      // Par que não é degrau da jornada (só existe `primeiros-passos-2d`) não conta.
      if (!tier) continue
      const slots = q[tier]
      const slot = Number(row.careerSlot)
      if (!slots.includes(slot)) slots.push(slot)
    }
    return result
  }

  async getRanking(
    userId: string,
    accountId: string,
    audience: CourseAudience,
    now: Date,
  ): Promise<GamificationRanking | null> {
    const joinCourseInAudience = entitlementInAudience(audience)
    const grantsActiveAudienceAccess = activeAudienceAccessPredicate(audience, now)

    // As 5 leituras num ÚNICO snapshot — sob award concorrente, posição e total não
    // divergem entre si (ex.: position > totalStudents). O default READ COMMITTED tira
    // um snapshot por statement (não dava a garantia do comentário); REPEATABLE READ
    // sim. É barato aqui (read-only, curto).
    // A CONTA tem acesso à audiência? Sem isso o perfil não está na vitrine → `null`.
    const [member] = await this.db
      .select({ u: entitlements.userId })
      .from(entitlements)
      .leftJoin(courses, joinCourseInAudience)
      .where(and(eq(entitlements.userId, accountId), grantsActiveAudienceAccess))
      .limit(1)
    if (!member) return null
    // Trilhas por faixa (G1): a posição é a do ranking do mês, dentro da faixa do perfil (a mesma
    // consulta da lista). Sem XP no mês, ou fora do ranking (a chave dos pais), sem posição.
    const page = await this.monthlyBandRanking(userId, audience, now)
    const entry = page.entries[0]
    return entry ? { position: entry.position, totalStudents: page.totalParticipants } : null
  }

  /** O ranking do mês na faixa do perfil, só com a linha dele (posição antes do filtro). */
  private async monthlyBandRanking(userId: string, audience: CourseAudience, now: Date) {
    const bands = await this.bandsOf([userId], audience)
    const band = bands === undefined ? undefined : (bands.get(userId) ?? null)
    return this.listRanking({
      audience,
      now,
      limit: 1,
      offset: 0,
      userIds: [userId],
      period: monthBoundsUtc(monthlyPeriodKey(localDateSaoPaulo(now))),
      ...(band === undefined ? {} : { band }),
    })
  }

  async listRanking(input: ListGamificationRankingInput): Promise<GamificationRankingPage> {
    const joinCourseInAudience = entitlementInAudience(input.audience)
    const grantsActiveAudienceAccess = activeAudienceAccessPredicate(input.audience, input.now)

    return this.db.transaction(
      async (tx) => {
        const rankingSnapshot =
          input.snapshot?.kind === 'capture'
            ? await (async () => {
                const [row] = await tx
                  .select({ value: sql<string>`pg_current_snapshot()::text` })
                  .from(sql`(values (1))`)
                  .limit(1)
                if (!row) throw new Error('PostgreSQL não devolveu o snapshot do ranking')
                return row.value
              })()
            : (input.snapshot?.value ?? null)
        const accountsWithEntitlement = tx
          .select({ accountId: entitlements.userId })
          .from(entitlements)
          .leftJoin(courses, joinCourseInAudience)
          .where(grantsActiveAudienceAccess)
        // Trilhas por faixa (G1): só a faixa pedida, pelo retrato guardado (sem faixa = sem retrato
        // ou retrato sem faixa).
        const bandFilter =
          input.band === undefined
            ? undefined
            : input.band === null
              ? notInArray(
                  gamificationProfiles.userId,
                  tx
                    .select({ profileId: learnerBandSnapshots.profileId })
                    .from(learnerBandSnapshots)
                    .where(isNotNull(learnerBandSnapshots.band)),
                )
              : inArray(
                  gamificationProfiles.userId,
                  tx
                    .select({ profileId: learnerBandSnapshots.profileId })
                    .from(learnerBandSnapshots)
                    .where(eq(learnerBandSnapshots.band, input.band)),
                )
        const eligibleProfiles = and(
          eq(gamificationProfiles.audience, input.audience),
          eq(gamificationProfiles.privileged, false),
          inArray(gamificationProfiles.accountId, accountsWithEntitlement),
          shownInRanking(gamificationProfiles.userId, input.audience),
          bandFilter,
        )

        const currentRanking = tx
          .select({
            userId: gamificationProfiles.userId,
            accountId: gamificationProfiles.accountId,
            position: sql<number>`(rank() over (order by ${gamificationProfiles.xp} desc))::int`.as(
              'position',
            ),
            xp: sql<number>`${gamificationProfiles.xp}`.as('xp'),
            lastActivityDate: gamificationProfiles.lastActivityDate,
          })
          .from(gamificationProfiles)
          .where(and(eligibleProfiles, gt(gamificationProfiles.xp, 0)))

        // O perfil é a fonte da verdade do XP total (inclui prêmios de missão). No
        // replay, remove eventos cuja TRANSAÇÃO não era visível no snapshot MVCC da
        // primeira página. `created_at` não serve: uma transação pode começar antes
        // do cursor e confirmar depois. O corte por xmin mantém o índice seletivo.
        const replaySnapshot = input.snapshot?.kind === 'replay' ? input.snapshot.value : null
        const { xpAfterSnapshot, snapshotXp } = rankingXpSourceOn(
          tx,
          input.audience,
          replaySnapshot,
        )
        // Trilhas por faixa (G1): o ranking do mês soma o XP do período no ledger. No replay, só os
        // eventos que a fotografia MVCC da primeira página já via.
        const periodXp = input.period
          ? tx
              .select({
                userId: xpEvents.userId,
                amount: sql<number>`coalesce(sum(${xpEvents.amount}), 0)::int`.as('period_amount'),
              })
              .from(xpEvents)
              .where(
                and(
                  eq(xpEvents.audience, input.audience),
                  gte(xpEvents.createdAt, input.period.from),
                  lt(xpEvents.createdAt, input.period.to),
                  replaySnapshot
                    ? sql<boolean>`pg_visible_in_snapshot(${xpEvents.transactionId}, ${replaySnapshot}::pg_snapshot)`
                    : undefined,
                ),
              )
              .groupBy(xpEvents.userId)
              .as('period_xp')
          : null
        const periodRanking = periodXp
          ? tx
              .select({
                userId: gamificationProfiles.userId,
                accountId: gamificationProfiles.accountId,
                position: sql<number>`(rank() over (order by ${periodXp.amount} desc))::int`.as(
                  'position',
                ),
                xp: sql<number>`${periodXp.amount}`.as('xp'),
                lastActivityDate: gamificationProfiles.lastActivityDate,
              })
              .from(gamificationProfiles)
              .innerJoin(periodXp, eq(periodXp.userId, gamificationProfiles.userId))
              .where(and(eligibleProfiles, gt(periodXp.amount, 0)))
          : null
        const snapshotRanking = periodRanking
          ? periodRanking
          : xpAfterSnapshot
            ? tx
                .select({
                  userId: gamificationProfiles.userId,
                  accountId: gamificationProfiles.accountId,
                  position: sql<number>`(rank() over (order by ${snapshotXp} desc))::int`.as(
                    'position',
                  ),
                  xp: snapshotXp.as('xp'),
                  lastActivityDate: gamificationProfiles.lastActivityDate,
                })
                .from(gamificationProfiles)
                .leftJoin(xpAfterSnapshot, eq(xpAfterSnapshot.userId, gamificationProfiles.userId))
                .where(and(eligibleProfiles, gt(snapshotXp, 0)))
            : currentRanking

        const ranked = tx.$with('gamification_ranking').as(snapshotRanking)
        const filterIds = input.userIds === undefined ? undefined : [...new Set(input.userIds)]
        const filtered =
          filterIds === undefined
            ? undefined
            : filterIds.length === 0
              ? sql<boolean>`false`
              : inArray(ranked.userId, filterIds)
        const after = input.after
          ? or(
              lt(ranked.xp, input.after.xp),
              and(eq(ranked.xp, input.after.xp), gt(ranked.userId, input.after.userId)),
            )
          : undefined

        const rankingPage = tx.$with('gamification_ranking_page').as(
          tx
            .select({
              entryUserId: sql<string>`${ranked.userId}`.as('entry_user_id'),
              entryAccountId: sql<string>`${ranked.accountId}`.as('entry_account_id'),
              entryPosition: sql<number>`${ranked.position}`.as('entry_position'),
              entryXp: sql<number>`${ranked.xp}`.as('entry_xp'),
              entryLastActivityDate: sql<string | null>`${ranked.lastActivityDate}`.as(
                'entry_last_activity_date',
              ),
            })
            .from(ranked)
            .where(and(filtered, after))
            .orderBy(desc(ranked.xp), ranked.userId)
            .limit(input.limit)
            .offset(input.offset),
        )
        const rankingStats = tx.$with('gamification_ranking_stats').as(
          tx
            .select({
              totalParticipants: sql<number>`count(*)::int`.as('total_participants'),
              totalMatches: filtered
                ? sql<number>`count(*) filter (where ${filtered})::int`.as('total_matches')
                : sql<number>`count(*)::int`.as('total_matches'),
            })
            .from(ranked),
        )
        const viewerRanking = tx.$with('gamification_viewer_ranking').as(
          tx
            .select({
              viewerUserId: sql<string>`${ranked.userId}`.as('viewer_user_id'),
              viewerAccountId: sql<string>`${ranked.accountId}`.as('viewer_account_id'),
              viewerPosition: sql<number>`${ranked.position}`.as('viewer_position'),
              viewerXp: sql<number>`${ranked.xp}`.as('viewer_xp'),
              viewerLastActivityDate: sql<string | null>`${ranked.lastActivityDate}`.as(
                'viewer_last_activity_date',
              ),
            })
            .from(ranked)
            .where(input.viewerUserId ? eq(ranked.userId, input.viewerUserId) : sql<boolean>`false`)
            .limit(1),
        )

        // Um único statement referencia `ranked` três vezes; o PostgreSQL materializa
        // o CTE uma vez e reutiliza o mesmo ranking em página, totais e linha do viewer.
        const rows = await tx
          .with(ranked, rankingPage, rankingStats, viewerRanking)
          .select({
            totalParticipants: rankingStats.totalParticipants,
            totalMatches: rankingStats.totalMatches,
            entryUserId: rankingPage.entryUserId,
            entryAccountId: rankingPage.entryAccountId,
            entryPosition: rankingPage.entryPosition,
            entryXp: rankingPage.entryXp,
            entryLastActivityDate: rankingPage.entryLastActivityDate,
            viewerUserId: viewerRanking.viewerUserId,
            viewerAccountId: viewerRanking.viewerAccountId,
            viewerPosition: viewerRanking.viewerPosition,
            viewerXp: viewerRanking.viewerXp,
            viewerLastActivityDate: viewerRanking.viewerLastActivityDate,
          })
          .from(rankingStats)
          .leftJoin(rankingPage, sql<boolean>`true`)
          .leftJoin(viewerRanking, sql<boolean>`true`)
          .orderBy(desc(rankingPage.entryXp), rankingPage.entryUserId)

        const first = rows[0]
        if (!first) throw new Error('PostgreSQL não devolveu as estatísticas do ranking')
        const entries: GamificationRankingEntry[] = rows.flatMap((row) =>
          row.entryUserId &&
          row.entryAccountId &&
          row.entryPosition !== null &&
          row.entryXp !== null
            ? [
                {
                  userId: row.entryUserId,
                  accountId: row.entryAccountId,
                  position: row.entryPosition,
                  xp: row.entryXp,
                  lastActivityDate: row.entryLastActivityDate,
                },
              ]
            : [],
        )
        return {
          entries,
          totalParticipants: first.totalParticipants,
          totalMatches: first.totalMatches,
          me:
            first.viewerUserId &&
            first.viewerAccountId &&
            first.viewerPosition !== null &&
            first.viewerXp !== null
              ? {
                  userId: first.viewerUserId,
                  accountId: first.viewerAccountId,
                  position: first.viewerPosition,
                  xp: first.viewerXp,
                  lastActivityDate: first.viewerLastActivityDate,
                }
              : null,
          snapshot: rankingSnapshot,
        }
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }

  /**
   * Posições no ranking p/ VÁRIOS perfis da MESMA conta (área dos pais): a do mês na faixa
   * de cada perfil, uma leitura por faixa. Map vazio = conta sem matrícula na audiência.
   */
  async rankProfiles(
    accountId: string,
    profileIds: string[],
    audience: CourseAudience,
    now: Date,
  ): Promise<Map<string, number>> {
    if (profileIds.length === 0) return new Map()
    const joinCourseInAudience = entitlementInAudience(audience)
    const grantsActiveAudienceAccess = activeAudienceAccessPredicate(audience, now)
    const [member] = await this.db
      .select({ u: entitlements.userId })
      .from(entitlements)
      .leftJoin(courses, joinCourseInAudience)
      .where(and(eq(entitlements.userId, accountId), grantsActiveAudienceAccess))
      .limit(1)
    if (!member) return new Map<string, number>()
    // Trilhas por faixa (G1): cada filho na posição do ranking do mês da faixa dele. Uma leitura
    // por faixa (não por filho): a posição sai antes do filtro por `userIds`, então os irmãos da
    // mesma faixa saem da mesma consulta com as posições de todo mundo.
    const ids = [...new Set(profileIds)]
    const bands = await this.bandsOf(ids, audience)
    const groups = new Map<AgeBand | null | undefined, string[]>()
    for (const id of ids) {
      const band = bands === undefined ? undefined : (bands.get(id) ?? null)
      groups.set(band, [...(groups.get(band) ?? []), id])
    }
    const period = monthBoundsUtc(monthlyPeriodKey(localDateSaoPaulo(now)))
    const out = new Map<string, number>()
    for (const [band, userIds] of groups) {
      const page = await this.listRanking({
        audience,
        now,
        limit: userIds.length,
        offset: 0,
        userIds,
        period,
        ...(band === undefined ? {} : { band }),
      })
      for (const entry of page.entries) out.set(entry.userId, entry.position)
    }
    return out
  }

  /** A faixa guardada de cada perfil do Kids (sem retrato = sem faixa); no adulto, `undefined`. */
  private async bandsOf(
    profileIds: readonly string[],
    audience: CourseAudience,
  ): Promise<Map<string, AgeBand | null> | undefined> {
    if (audience !== 'kids') return undefined
    const rows =
      profileIds.length === 0
        ? []
        : await this.db
            .select({ profileId: learnerBandSnapshots.profileId, band: learnerBandSnapshots.band })
            .from(learnerBandSnapshots)
            .where(inArray(learnerBandSnapshots.profileId, [...profileIds]))
    return new Map(rows.map((row) => [row.profileId, row.band]))
  }

  async hasActiveAudienceAccess(
    accountId: string,
    audience: CourseAudience,
    now: Date,
    options: { ignoreFamilyTier?: boolean } = {},
  ): Promise<boolean> {
    const [row] = await this.db
      .select({ id: entitlements.id })
      .from(entitlements)
      .leftJoin(courses, entitlementInAudience(audience))
      .where(
        and(
          eq(entitlements.userId, accountId),
          activeAudienceAccessPredicate(audience, now, options),
        ),
      )
      .limit(1)
    return !!row
  }

  async countEventsInPeriod(
    userId: string,
    audience: CourseAudience,
    sourceTypes: XpSourceType[],
    from: Date,
    to: Date,
  ): Promise<number> {
    if (sourceTypes.length === 0) return 0
    await this.beforeSql()
    const [row] = await this.db
      .select({ c: count() })
      .from(xpEvents)
      .where(
        and(
          eq(xpEvents.userId, userId),
          eq(xpEvents.audience, audience),
          inArray(xpEvents.sourceType, sourceTypes),
          gte(xpEvents.createdAt, from),
          lt(xpEvents.createdAt, to),
        ),
      )
    return row?.c ?? 0
  }

  listContentMissionOpportunities(userId: string, audience: CourseAudience, courseSlugs: string[]) {
    return contentMissionOpportunities(this.db, userId, audience, courseSlugs, this.beforeSql)
  }

  async listClaimedMissions(
    userId: string,
    audience: CourseAudience,
    periodKeys: string[],
  ): Promise<Set<string>> {
    if (periodKeys.length === 0) return new Set()
    await this.beforeSql()
    const rows = await this.db
      .select({ slug: missionClaims.missionSlug, period: missionClaims.periodKey })
      .from(missionClaims)
      .where(
        and(
          eq(missionClaims.userId, userId),
          eq(missionClaims.audience, audience),
          inArray(missionClaims.periodKey, periodKeys),
        ),
      )
    return new Set(rows.map((r) => `${r.slug}:${r.period}`))
  }

  async claimMission(input: ClaimMissionInput): Promise<ClaimMissionResult> {
    return this.db.transaction((tx) => claimMissionInTransaction(tx, input, this.beforeSql))
  }

  async setVacation(
    userId: string,
    accountId: string | null,
    audience: CourseAudience,
    from: string | null,
    to: string | null,
    now: Date,
  ): Promise<void> {
    return setVacationOn(this.db, userId, accountId, audience, from, to, now, this.beforeSql)
  }

  async getLeagueMembership(
    userId: string,
    audience: CourseAudience,
    weekKey: string,
  ): Promise<LeagueMembershipRecord | null> {
    const [row] = await this.db
      .select({
        weekKey: leagueMembership.weekKey,
        tier: leagueMembership.tier,
        band: leagueMembership.band,
      })
      .from(leagueMembership)
      .where(
        and(
          eq(leagueMembership.userId, userId),
          eq(leagueMembership.audience, audience),
          eq(leagueMembership.weekKey, weekKey),
        ),
      )
      .limit(1)
    return row ?? null
  }

  async leagueTiersOf(
    userIds: readonly string[],
    audience: CourseAudience,
    weekKey: string,
  ): Promise<Map<string, string>> {
    if (userIds.length === 0) return new Map()
    const rows = await this.db
      .select({ userId: leagueMembership.userId, tier: leagueMembership.tier })
      .from(leagueMembership)
      .where(
        and(
          eq(leagueMembership.audience, audience),
          eq(leagueMembership.weekKey, weekKey),
          inArray(leagueMembership.userId, [...userIds]),
          // Quem está fora do ranking (a chave dos pais, mesmo no meio da semana, ou o padrão da
          // faixa) fica sem a cor da divisão: a inscrição da semana continua, a cor não aparece.
          shownInRanking(leagueMembership.userId, audience),
        ),
      )
    return new Map(rows.map((row) => [row.userId, row.tier]))
  }

  async getMostRecentLeagueMembership(
    userId: string,
    audience: CourseAudience,
    beforeWeekKey: string,
  ): Promise<LeagueMembershipRecord | null> {
    // weekKey = `w:YYYY-MM-DD` → ordem lexicográfica == cronológica (data ISO fixa).
    const [row] = await this.db
      .select({
        weekKey: leagueMembership.weekKey,
        tier: leagueMembership.tier,
        band: leagueMembership.band,
      })
      .from(leagueMembership)
      .where(
        and(
          eq(leagueMembership.userId, userId),
          eq(leagueMembership.audience, audience),
          lt(leagueMembership.weekKey, beforeWeekKey),
        ),
      )
      .orderBy(desc(leagueMembership.weekKey))
      .limit(1)
    return row ?? null
  }

  async createLeagueMembership(
    userId: string,
    accountId: string,
    audience: CourseAudience,
    weekKey: string,
    tier: string,
    now: Date,
    band: AgeBand | null = null,
  ): Promise<void> {
    await this.db
      .insert(leagueMembership)
      .values({
        id: randomUUID(),
        userId,
        accountId,
        audience,
        weekKey,
        tier,
        band,
        createdAt: now,
      })
      .onConflictDoNothing({
        target: [leagueMembership.userId, leagueMembership.audience, leagueMembership.weekKey],
      })
  }

  async listLeagueCohort(
    audience: CourseAudience,
    weekKey: string,
    tier: string,
    now: Date,
    band?: AgeBand | null,
  ): Promise<string[]> {
    const accountsWithEntitlement = this.db
      .select({ accountId: entitlements.userId })
      .from(entitlements)
      .leftJoin(courses, entitlementInAudience(audience))
      .where(activeAudienceAccessPredicate(audience, now))
    const rows = await this.db
      .select({ userId: leagueMembership.userId })
      .from(leagueMembership)
      .leftJoin(
        gamificationProfiles,
        and(
          eq(gamificationProfiles.userId, leagueMembership.userId),
          eq(gamificationProfiles.audience, audience),
        ),
      )
      .where(
        and(
          eq(leagueMembership.audience, audience),
          eq(leagueMembership.weekKey, weekKey),
          eq(leagueMembership.tier, tier),
          band === undefined
            ? undefined
            : band === null
              ? isNull(leagueMembership.band)
              : eq(leagueMembership.band, band),
          inArray(leagueMembership.accountId, accountsWithEntitlement),
          // A chave dos pais só tira o perfil da liga da semana CORRENTE: a semana já fechada,
          // refeita sob demanda pelo `ensureTier`, não muda quando os pais mexem depois.
          weekKey === weeklyPeriodKey(localDateSaoPaulo(now))
            ? shownInRanking(leagueMembership.userId, audience)
            : undefined,
          or(isNull(gamificationProfiles.userId), eq(gamificationProfiles.privileged, false)),
        ),
      )
    return rows.map((r) => r.userId)
  }

  async sumWeeklyXp(
    audience: CourseAudience,
    userIds: string[],
    from: Date,
    to: Date,
  ): Promise<Map<string, number>> {
    if (userIds.length === 0) return new Map()
    const rows = await this.db
      .select({ userId: xpEvents.userId, total: sum(xpEvents.amount) })
      .from(xpEvents)
      .where(
        and(
          eq(xpEvents.audience, audience),
          inArray(xpEvents.userId, userIds),
          gte(xpEvents.createdAt, from),
          lt(xpEvents.createdAt, to),
        ),
      )
      .groupBy(xpEvents.userId)
    return new Map(rows.map((r) => [r.userId, Number(r.total ?? 0)]))
  }

  async countBadgesUnlockedInPeriod(
    userId: string,
    audience: CourseAudience,
    from: Date,
    to: Date,
  ): Promise<number> {
    const [row] = await this.db
      .select({ c: count() })
      .from(userBadges)
      .where(
        and(
          eq(userBadges.userId, userId),
          eq(userBadges.audience, audience),
          gte(userBadges.unlockedAt, from),
          lt(userBadges.unlockedAt, to),
        ),
      )
    return row?.c ?? 0
  }

  async listActiveAccountsInPeriod(
    audience: CourseAudience,
    from: Date,
    to: Date,
  ): Promise<string[]> {
    // DISTINCT contas com atividade de XP da vitrine na janela — destinatários do
    // report semanal. O join usa o par (user_id, audience) do perfil.
    const rows = await this.db
      .selectDistinct({ accountId: gamificationProfiles.accountId })
      .from(xpEvents)
      .innerJoin(
        gamificationProfiles,
        and(
          eq(gamificationProfiles.userId, xpEvents.userId),
          eq(gamificationProfiles.audience, xpEvents.audience),
        ),
      )
      .where(
        and(
          eq(xpEvents.audience, audience),
          gte(xpEvents.createdAt, from),
          lt(xpEvents.createdAt, to),
        ),
      )
    return rows.map((r) => r.accountId).filter((id): id is string => Boolean(id))
  }

  async listProfileIdsByAccount(accountId: string, audience: CourseAudience): Promise<string[]> {
    const rows = await this.db
      .select({ userId: gamificationProfiles.userId })
      .from(gamificationProfiles)
      .where(
        and(
          eq(gamificationProfiles.accountId, accountId),
          eq(gamificationProfiles.audience, audience),
        ),
      )
    return rows.map((r) => r.userId)
  }
}

/** Mesmo primitivo da loja, reutilizado dentro da transação de posse do Arquipélago. */
export async function spendCoinsInTransaction(
  tx: Parameters<Parameters<Database['transaction']>[0]>[0],
  input: SpendCoinsInput,
  beforeSql: () => Promise<void> = async () => {},
): Promise<SpendCoinsResult> {
  // MESMO lock por aluno do award — serializa o read-then-write do saldo
  // (dois gastos simultâneos não furam o saldo).
  await beforeSql()
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${`gamification:${input.userId}`}, 0))`,
  )
  // O swap usa a mesma trava: uma compra antiga já em voo não pode debitar depois da devolução.
  if (input.grantInventory?.scope === 'room' && RETIRED_ROOM_IDS.has(input.grantInventory.itemId)) {
    await beforeSql()
    const [migrated] = await tx
      .select({ id: moradaHouses.id })
      .from(moradaHouses)
      .where(and(eq(moradaHouses.userId, input.userId), eq(moradaHouses.audience, input.audience)))
      .limit(1)
    if (migrated)
      throw new RoomItemNotPurchasableError('Este item foi substituído pela biblioteca Morada.')
  }
  // Idempotência: a MESMA compra (reason + key) já debitou? (duplo-clique/retry).
  await beforeSql()
  const [existing] = await tx
    .select({ id: coinEvents.id })
    .from(coinEvents)
    .where(
      and(
        eq(coinEvents.userId, input.userId),
        eq(coinEvents.audience, input.audience),
        eq(coinEvents.sourceType, input.reason),
        eq(coinEvents.sourceId, input.idempotencyKey),
      ),
    )
    .limit(1)
  await beforeSql()
  const [profile] = await tx
    .select({ balance: gamificationProfiles.coinBalance })
    .from(gamificationProfiles)
    .where(
      and(
        eq(gamificationProfiles.userId, input.userId),
        eq(gamificationProfiles.audience, input.audience),
      ),
    )
    .limit(1)
  const balance = profile?.balance ?? 0
  // A posse também pode vir de uma adoção ou de outra entrada da galeria. Conferir
  // sob a trava da carteira evita cobrar novamente numa corrida com esses caminhos.
  if (input.grantInventory) {
    const g = input.grantInventory
    await beforeSql()
    const owned =
      g.scope === 'room'
        ? await tx
            .select({ id: roomInventory.id })
            .from(roomInventory)
            .where(
              and(
                eq(roomInventory.userId, input.userId),
                eq(roomInventory.audience, input.audience),
                eq(roomInventory.itemId, g.itemId),
              ),
            )
            .limit(1)
        : await tx
            .select({ id: avatarInventory.id })
            .from(avatarInventory)
            .where(
              and(
                eq(avatarInventory.userId, input.userId),
                eq(avatarInventory.audience, input.audience),
                eq(avatarInventory.partId, g.itemId),
              ),
            )
            .limit(1)
    if (owned.length) return { ok: false, code: 'ALREADY_SPENT', balance }
  }
  // Concede a posse NA MESMA transação (compra atômica): nunca cobra sem entregar.
  // Idempotente; roda também no caminho ALREADY_SPENT p/ recuperar uma tentativa anterior
  // que debitou mas não chegou a conceder (crash entre as 2 transações antigas).
  const grantInventory = async () => {
    const g = input.grantInventory
    if (!g) return
    if (g.scope === 'avatar') {
      await beforeSql()
      await tx
        .insert(avatarInventory)
        .values({
          id: randomUUID(),
          userId: input.userId,
          audience: input.audience,
          partId: g.itemId,
          acquiredAt: input.now,
        })
        .onConflictDoNothing({
          target: [avatarInventory.userId, avatarInventory.audience, avatarInventory.partId],
        })
    } else {
      await beforeSql()
      await tx
        .insert(roomInventory)
        .values({
          id: randomUUID(),
          userId: input.userId,
          audience: input.audience,
          itemId: g.itemId,
          acquiredAt: input.now,
        })
        .onConflictDoNothing({
          target: [roomInventory.userId, roomInventory.audience, roomInventory.itemId],
        })
    }
  }

  if (existing) {
    await grantInventory()
    return { ok: false, code: 'ALREADY_SPENT', balance }
  }
  if (balance < input.amount) return { ok: false, code: 'INSUFFICIENT_BALANCE', balance }

  const balanceAfter = balance - input.amount
  await beforeSql()
  await tx.insert(coinEvents).values({
    id: randomUUID(),
    userId: input.userId,
    audience: input.audience,
    sourceType: input.reason,
    sourceId: input.idempotencyKey,
    amount: -input.amount,
    balanceAfter,
    createdAt: input.now,
  })
  // O perfil existe (balance ≥ amount > 0 implica linha): atualiza só o saldo.
  await beforeSql()
  await tx
    .update(gamificationProfiles)
    .set({ coinBalance: balanceAfter, updatedAt: input.now })
    .where(
      and(
        eq(gamificationProfiles.userId, input.userId),
        eq(gamificationProfiles.audience, input.audience),
      ),
    )
  await grantInventory()
  return { ok: true, balanceAfter }
}

/** Mesma operação de claim; chamador nativo conserva identidade, orçamento e TX. */
export async function claimMissionInTransaction(
  tx: Parameters<Parameters<Database['transaction']>[0]>[0],
  input: ClaimMissionInput,
  beforeSql: () => Promise<void> = async () => {},
): Promise<ClaimMissionResult> {
  await beforeSql()
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${`gamification:${input.userId}`}, 0))`,
  )
  // Idempotência do PRÊMIO: 1 linha por (perfil, missão, período). Conflito = já resgatou.
  await beforeSql()
  const claimed = await tx
    .insert(missionClaims)
    .values({
      id: randomUUID(),
      userId: input.userId,
      audience: input.audience,
      missionSlug: input.missionSlug,
      periodKey: input.periodKey,
      claimedAt: input.now,
    })
    .onConflictDoNothing({
      target: [
        missionClaims.userId,
        missionClaims.audience,
        missionClaims.missionSlug,
        missionClaims.periodKey,
      ],
    })
    .returning({ id: missionClaims.id })

  await beforeSql()
  const [profile] = await tx
    .select({
      coinBalance: gamificationProfiles.coinBalance,
      coinsEarnedToday: gamificationProfiles.coinsEarnedToday,
      coinsEarnedDate: gamificationProfiles.coinsEarnedDate,
      lifetimeCoinsEarned: gamificationProfiles.lifetimeCoinsEarned,
    })
    .from(gamificationProfiles)
    .where(
      and(
        eq(gamificationProfiles.userId, input.userId),
        eq(gamificationProfiles.audience, input.audience),
      ),
    )
    .limit(1)
  const balance = profile?.coinBalance ?? 0
  const claim = claimed[0]
  if (!claim) {
    return { claimed: false, xpAwarded: 0, coinsAwarded: 0, coinBalance: balance }
  }

  // O prêmio continua sem passar pelo motor de award (não move streak), mas
  // entra no ledger para snapshots do ranking e métricas semanais de XP ganho.
  if (input.rewardXp > 0) {
    await beforeSql()
    await tx.insert(xpEvents).values({
      id: randomUUID(),
      userId: input.userId,
      audience: input.audience,
      sourceType: 'mission_reward',
      sourceId: claim.id,
      amount: input.rewardXp,
      createdAt: input.now,
    })
  }

  // Moedas do prêmio CONTAM no teto diário (anti-bypass ético).
  const earnedTodayBase =
    profile?.coinsEarnedDate === input.today ? (profile?.coinsEarnedToday ?? 0) : 0
  const cap = applyDailyCap([input.rewardCoins], earnedTodayBase, DAILY_COIN_CAP)
  const coinsAwarded = cap.totalGranted
  const coinBalance = balance + coinsAwarded
  const newLifetime = (profile?.lifetimeCoinsEarned ?? 0) + coinsAwarded
  if (coinsAwarded > 0) {
    await beforeSql()
    await tx.insert(coinEvents).values({
      id: randomUUID(),
      userId: input.userId,
      audience: input.audience,
      sourceType: 'mission_reward',
      sourceId: `${input.missionSlug}:${input.periodKey}`,
      amount: coinsAwarded,
      balanceAfter: coinBalance,
      createdAt: input.now,
    })
  }
  // XP do prêmio é absoluto no perfil (idempotência = o claim). NÃO mexe no streak.
  await beforeSql()
  await tx
    .update(gamificationProfiles)
    .set({
      xp: sql`${gamificationProfiles.xp} + ${input.rewardXp}`,
      coinBalance,
      coinsEarnedToday: earnedTodayBase + coinsAwarded,
      coinsEarnedDate: input.today,
      lifetimeCoinsEarned: newLifetime,
      updatedAt: input.now,
    })
    .where(
      and(
        eq(gamificationProfiles.userId, input.userId),
        eq(gamificationProfiles.audience, input.audience),
      ),
    )
  const saverBadges = coinsSaverBadgeSlugs(newLifetime)
  if (saverBadges.length > 0) {
    await beforeSql()
    await tx
      .insert(userBadges)
      .values(
        saverBadges.map((slug) => ({
          id: randomUUID(),
          userId: input.userId,
          audience: input.audience,
          badgeSlug: slug,
          unlockedAt: input.now,
        })),
      )
      .onConflictDoNothing({
        target: [userBadges.userId, userBadges.audience, userBadges.badgeSlug],
      })
  }
  return { claimed: true, xpAwarded: input.rewardXp, coinsAwarded, coinBalance }
}

/** Upsert legado compartilhado; origem e lifecycle são qualificados pelo chamador. */
export async function setVacationOn(
  tx: Pick<Database, 'insert' | 'select'>,
  userId: string,
  accountId: string | null,
  audience: CourseAudience,
  from: string | null,
  to: string | null,
  now: Date,
  beforeSql: () => Promise<void> = async () => {},
): Promise<void> {
  // O perfil pode não existir ainda (criança que nunca pontuou querendo agendar férias):
  // upsert garante a linha. `accountId` imutável (só no INSERT).
  await beforeSql()
  const saved = await tx
    .insert(gamificationProfiles)
    .values({
      id: randomUUID(),
      userId,
      accountId,
      ...(await institutionalProfileOriginOn(tx, userId, accountId)),
      audience,
      xp: 0,
      streakCurrent: 0,
      streakBest: 0,
      lastActivityDate: null,
      privileged: false,
      vacationFrom: from,
      vacationTo: to,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [gamificationProfiles.userId, gamificationProfiles.audience],
      set: { vacationFrom: from, vacationTo: to, updatedAt: now },
      where: sql`${gamificationProfiles.accountId} is not distinct from ${accountId}::uuid`,
    })
    .returning({ id: gamificationProfiles.id })
  if (!saved.length) throw new ForbiddenError('A origem deste perfil mudou.')
}

/**
 * Trilhas por faixa (G2): o presente da faixa nova (moedas sem XP, fora do teto diário: não mexe no
 * ganho do dia). Uma vez por faixa pelo ledger; devolve as moedas que entraram agora (0 quando o
 * presente já tinha sido dado). Origem e lifecycle qualificados pelo chamador, sob o lock do award.
 */
export async function grantBandGiftOn(
  tx: Pick<Database, 'insert' | 'select'>,
  input: {
    userId: string
    accountId: string
    sourceId: string
    amount: number
    now: Date
  },
  beforeSql: () => Promise<void> = async () => {},
): Promise<number> {
  await beforeSql()
  const [profile] = await tx
    .select({ coinBalance: gamificationProfiles.coinBalance })
    .from(gamificationProfiles)
    .where(
      and(eq(gamificationProfiles.userId, input.userId), eq(gamificationProfiles.audience, 'kids')),
    )
    .limit(1)
  const balanceAfter = (profile?.coinBalance ?? 0) + input.amount
  await beforeSql()
  const granted = await tx
    .insert(coinEvents)
    .values({
      id: randomUUID(),
      userId: input.userId,
      audience: 'kids',
      sourceType: 'band_gift',
      sourceId: input.sourceId,
      amount: input.amount,
      balanceAfter,
      createdAt: input.now,
    })
    .onConflictDoNothing({
      target: [coinEvents.userId, coinEvents.audience, coinEvents.sourceType, coinEvents.sourceId],
    })
    .returning({ amount: coinEvents.amount })
  if (!granted.length) return 0
  // A criança que nunca pontuou ganha o perfil com o presente; `accountId` só no INSERT.
  await beforeSql()
  const saved = await tx
    .insert(gamificationProfiles)
    .values({
      id: randomUUID(),
      userId: input.userId,
      accountId: input.accountId,
      ...(await institutionalProfileOriginOn(tx, input.userId, input.accountId)),
      audience: 'kids',
      xp: 0,
      streakCurrent: 0,
      streakBest: 0,
      lastActivityDate: null,
      privileged: false,
      coinBalance: input.amount,
      lifetimeCoinsEarned: input.amount,
      createdAt: input.now,
      updatedAt: input.now,
    })
    .onConflictDoUpdate({
      target: [gamificationProfiles.userId, gamificationProfiles.audience],
      set: {
        coinBalance: sql`${gamificationProfiles.coinBalance} + ${input.amount}`,
        lifetimeCoinsEarned: sql`${gamificationProfiles.lifetimeCoinsEarned} + ${input.amount}`,
        updatedAt: sql`greatest(${gamificationProfiles.updatedAt}, ${input.now.toISOString()}::timestamptz)`,
      },
      where: sql`${gamificationProfiles.accountId} is not distinct from ${input.accountId}::uuid`,
    })
    .returning({ id: gamificationProfiles.id })
  if (!saved.length) throw new ForbiddenError('A origem deste perfil mudou.')
  return input.amount
}

/** Dois awards da mesma operação (o de trilha depois do principal) numa resposta só. */
function mergeAwardResults(first: AwardResult, second: AwardResult): AwardResult {
  return {
    xpAwarded: first.xpAwarded + second.xpAwarded,
    totalXp: second.totalXp,
    streak: { ...second.streak, extended: first.streak.extended || second.streak.extended },
    newEvents: [...first.newEvents, ...second.newEvents],
    badgesUnlocked: [...first.badgesUnlocked, ...second.badgesUnlocked],
    coinsAwarded: first.coinsAwarded + second.coinsAwarded,
    coinBalance: second.coinBalance,
    coinsCapped: first.coinsCapped || second.coinsCapped,
  }
}
