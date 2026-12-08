import { z } from 'zod'

const sourceKey = z.string().trim().min(1).max(200)
const keys = (max: number) =>
  z
    .array(sourceKey)
    .max(max)
    .refine((items) => new Set(items).size === items.length)
    .readonly()

/** Editorial identity, never a household ID or an inferred learner diagnosis. */
export const ActivityStepLearningSchema = z
  .strictObject({
    skillKey: sourceKey,
    problemFamilyKey: sourceKey,
    purpose: z.enum(['discovery', 'guided-practice', 'independent-practice', 'assessment']),
    domain: z.enum(['common', 'olitef', 'canguru', 'obmep', 'mirim']),
    sourceItemId: sourceKey,
  })
  .readonly()
export type ActivityStepLearning = z.infer<typeof ActivityStepLearningSchema>

/** Retained through editing and manifest roundtrips; it does not grant access or publication. */
export const ActivityLearningSchema = z
  .strictObject({
    sourceNamespace: sourceKey,
    sourceKey,
    sourceKind: z
      .enum(['mission', 'recovery', 'assessment-bank', 'deep-challenge', 'lab', 'pieces'])
      .optional(),
    skillKeys: keys(58),
    prerequisiteKeys: keys(40),
    trackKeys: keys(40),
    stage: z.enum(['discover', 'practice', 'challenge', 'assessment']).optional(),
    gradeRange: z
      .strictObject({
        from: z.number().int().min(0).max(12),
        to: z.number().int().min(0).max(12),
      })
      .refine((range) => range.from <= range.to)
      .readonly()
      .optional(),
  })
  .readonly()
export type ActivityLearning = z.infer<typeof ActivityLearningSchema>

/** Absent preserves the original correct-answer policy and published bytes. */
export const ActivityInteractionPolicySchema = z
  .strictObject({
    mode: z.enum(['mastery', 'practice', 'assessment']),
  })
  .readonly()
export type ActivityInteractionPolicy = z.infer<typeof ActivityInteractionPolicySchema>
