import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'

/** Published outline and the child's qualified progress; no lesson content or access grant. */
export const ParentCourseProgressSchema = z
  .strictObject({
    profileId: IdentityUuidSchema,
    courseId: IdentityUuidSchema,
    title: z.string().min(1),
    totalLessons: z.number().int().nonnegative(),
    completedLessons: z.number().int().nonnegative(),
    lastCompletedAt: z.iso.datetime().nullable(),
    lastAccess: z.strictObject({ lessonId: IdentityUuidSchema, at: z.iso.datetime() }).nullable(),
    lessons: z.array(
      z.strictObject({ id: IdentityUuidSchema, title: z.string().min(1), completed: z.boolean() }),
    ),
  })
  .superRefine((view, ctx) => {
    const ids = new Set(view.lessons.map((lesson) => lesson.id))
    if (
      ids.size !== view.lessons.length ||
      view.totalLessons !== view.lessons.length ||
      view.completedLessons !== view.lessons.filter((lesson) => lesson.completed).length ||
      (view.lastAccess !== null && !ids.has(view.lastAccess.lessonId))
    )
      ctx.addIssue({ code: 'custom', message: 'O progresso não corresponde às aulas publicadas.' })
  })
  .readonly()
export type ParentCourseProgress = z.infer<typeof ParentCourseProgressSchema>
