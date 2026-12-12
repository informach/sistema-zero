import type { CourseLearner } from '@sistemazero/core/course/learner'
import type { CourseModality } from '@sistemazero/core/course/modality'
import type { LessonEvidence } from '@sistemazero/core/learning'
import { z } from 'zod'
import type { CourseAudience } from '../course/course'
import type { AwardXpEventInput } from '../ports/gamification-repository.port'
import { COIN_VALUES, quizPassedCoins } from './coins'
import { quizPassedXp, XP_VALUES } from './gamification'
import { objectiveExtraSourceId } from './source-id'

/** A avaliação é produzida no servidor; o mesmo snapshot alimenta evidência e prêmio. */
export function sectionProjectEvents(
  lessonId: string,
  evidence: LessonEvidence | undefined,
): AwardXpEventInput[] {
  if (evidence?.kind !== 'section_project' || !evidence.sectionId) return []
  const result = z
    .object({
      passed: z.boolean(),
      results: z.array(
        z.object({
          checkId: z.string().min(1),
          passed: z.boolean(),
          optional: z.boolean().optional(),
        }),
      ),
    })
    .parse(evidence.payload)
  return sectionObjectivesEvents({
    lessonId,
    sectionId: evidence.sectionId,
    workspaceBlockId: evidence.blockId ?? null,
    requiredPassed: result.passed,
    extraPassed: result.results
      .filter((item) => item.optional && item.passed)
      .map((item) => item.checkId),
  })
}

/** A mesma régua para o serviço legado e os efeitos transacionais nativos. Nenhum plano é uma licença. */
export function lessonCompletionEvents(input: {
  lessonId: string
  moduleId: string
  courseId: string
  audience: CourseAudience
  unitCompleted: boolean
  courseCompleted: boolean
  modality?: CourseModality
  learner?: CourseLearner
}): AwardXpEventInput[] {
  if (input.learner === 'parents') return []
  const events: AwardXpEventInput[] = [
    {
      sourceType: 'lesson_complete',
      sourceId: input.lessonId,
      amount: XP_VALUES.LESSON_COMPLETE,
      coins: COIN_VALUES.LESSON_COMPLETE,
    },
  ]
  if (input.unitCompleted && input.audience === 'adult')
    events.push({
      sourceType: 'unit_complete',
      sourceId: input.moduleId,
      amount: XP_VALUES.UNIT_COMPLETE,
      coins: COIN_VALUES.UNIT_COMPLETE,
    })
  if (input.courseCompleted)
    events.push({
      sourceType: input.modality === 'live' ? 'live_course_complete' : 'course_complete',
      sourceId: input.courseId,
      amount: 0,
    })
  return events
}
export function quizPassedEvents(input: { blockId: string; score: number }): AwardXpEventInput[] {
  const events: AwardXpEventInput[] = [
    {
      sourceType: 'quiz_passed',
      sourceId: input.blockId,
      amount: quizPassedXp(input.score),
      coins: quizPassedCoins(input.score),
    },
  ]
  if (input.score === 100)
    events.push({ sourceType: 'quiz_perfect', sourceId: input.blockId, amount: 0 })
  return events
}
export function sectionObjectivesEvents(input: {
  lessonId: string
  sectionId: string
  workspaceBlockId: string | null
  requiredPassed: boolean
  extraPassed: readonly string[]
}): AwardXpEventInput[] {
  const events: AwardXpEventInput[] = []
  if (input.requiredPassed && input.workspaceBlockId)
    events.push({
      sourceType: 'studio_passed',
      sourceId: input.workspaceBlockId,
      amount: quizPassedXp(100),
      coins: quizPassedCoins(100),
    })
  for (const id of input.extraPassed)
    events.push({
      sourceType: 'objective_extra',
      sourceId: objectiveExtraSourceId(input.lessonId, input.sectionId, id),
      amount: XP_VALUES.OBJECTIVE_EXTRA,
    })
  return events
}
export function studioSubmittedEvents(blockId: string): AwardXpEventInput[] {
  return [{ sourceType: 'studio_submitted', sourceId: blockId, amount: 0 }]
}

/** Mesmo prêmio de baú da unidade; execução/posse são conferidas pelo chamador. */
export function unitChestEvents(moduleId: string): AwardXpEventInput[] {
  return [
    {
      sourceType: 'unit_complete',
      sourceId: moduleId,
      amount: XP_VALUES.UNIT_COMPLETE,
      coins: COIN_VALUES.UNIT_COMPLETE,
    },
  ]
}

/**
 * Marco B (B5): o baú de uma unidade da trilha, aberto pela criança (sourceId = a unidade; na
 * "Unidade 1" implícita, a trilha). O prêmio a mais é o que a equipe pôs ou, na unidade sem curso,
 * o padrão da faixa (`bandTrackChestPrize` do core); pode ser zero (só marca o baú aberto). Um por
 * unidade e perfil (o índice único do ledger).
 */
export function trackChestEvents(
  trackId: string,
  prize: { xp: number; coins: number },
): AwardXpEventInput[] {
  return [
    {
      sourceType: 'track_chest',
      sourceId: trackId,
      amount: prize.xp,
      coins: prize.coins,
    },
  ]
}
