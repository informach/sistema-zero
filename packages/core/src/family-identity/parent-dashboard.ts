import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'
import { CreatorJourneyViewSchema, JOURNEY_LEVEL_SLUGS } from '../journey'
import { SKILL_IDS } from '../skills'

const Count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER)
const Skills = z
  .array(z.strictObject({ skill: z.enum(SKILL_IDS), count: Count.positive() }))
  .max(SKILL_IDS.length)
  .refine(
    (items) => new Set(items.map((item) => item.skill)).size === items.length,
    'Habilidade repetida.',
  )
  .readonly()
/** Local read_progress projection. Absence/limits are explicit; no source IDs, account or authority. */
export const ParentDashboardSchema = z
  .strictObject({
    schemaVersion: z.literal(1),
    profileId: IdentityUuidSchema,
    journey: z.strictObject({
      policyVersion: Count.positive(),
      mode: z.enum(['active', 'paused']),
      level: z.enum(JOURNEY_LEVEL_SLUGS),
      nextLevel: z.enum(JOURNEY_LEVEL_SLUGS).nullable(),
      curriculum: CreatorJourneyViewSchema.nullable(),
    }),
    gamification: z.discriminatedUnion('state', [
      z.strictObject({
        state: z.literal('recorded'),
        xp: Count,
        streak: z.strictObject({ current: Count, best: Count }),
      }),
      z.strictObject({ state: z.literal('not_recorded') }),
    ]),
    counts: z.strictObject({
      badges: Count,
      coursesInProgress: Count,
      coursesCompleted: Count,
      submissions: Count,
    }),
    week: z.strictObject({
      xpEarned: Count,
      lessonsCompleted: Count,
      quizzesPassed: Count,
      badgesUnlocked: Count,
      submissionsSubmitted: Count,
    }),
    skills: z.strictObject({
      week: Skills,
      month: Skills,
      highlight: z
        .discriminatedUnion('kind', [
          z.strictObject({
            kind: z.literal('objective'),
            skill: z.enum(SKILL_IDS),
            label: z.string(),
            attempts: Count.positive(),
            lessonTitle: z.string(),
          }),
          z.strictObject({
            kind: z.literal('sections'),
            skill: z.enum(SKILL_IDS),
            count: Count.positive(),
            lessonTitle: z.string(),
          }),
        ])
        .nullable(),
    }),
    learningTopics: z
      .array(
        z.strictObject({
          lessonId: IdentityUuidSchema,
          lessonTitle: z.string(),
          topics: z.array(z.string()).readonly(),
        }),
      )
      .max(500)
      .readonly(),
    limits: z.strictObject({ skills: z.boolean(), topics: z.boolean() }),
  })
  .superRefine((view, ctx) => {
    const curriculum = view.journey.curriculum
    if (
      curriculum &&
      (curriculum.level !== view.journey.level ||
        curriculum.nextLevel !== view.journey.nextLevel ||
        curriculum.paused !== (view.journey.mode === 'paused'))
    )
      ctx.addIssue({
        code: 'custom',
        path: ['journey'],
        message: 'O resumo não corresponde ao currículo projetado.',
      })
    if (
      new Set(view.learningTopics.map((topic) => topic.lessonId)).size !==
      view.learningTopics.length
    )
      ctx.addIssue({
        code: 'custom',
        path: ['learningTopics'],
        message: 'Aula repetida no resumo.',
      })
  })
  .readonly()
export type ParentDashboard = z.infer<typeof ParentDashboardSchema>
