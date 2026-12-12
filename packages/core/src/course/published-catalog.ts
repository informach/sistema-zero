import { z } from 'zod'
import { InstantSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'

export const COURSE_LEVELS = [
  'primeiros-passos',
  'iniciante',
  'intermediario',
  'avancado',
  'lenda',
] as const
export const COURSE_TRACKS = ['2d', '3d'] as const
export type CourseLevelSlug = (typeof COURSE_LEVELS)[number]
export type CourseTrack = (typeof COURSE_TRACKS)[number]

/** Somente descrições publicadas; acesso, progresso e marcos pertencem à leitura de estudo. */
export const PublishedCourseMetadataSchema = z
  .strictObject({
    courseId: IdentityUuidSchema,
    courseSlug: z.string().min(1),
    title: z.string(),
    subtitle: z.string().nullable(),
    coverImageUrl: z.string().nullable(),
    audience: z.enum(['adult', 'kids']),
    level: z.enum(COURSE_LEVELS),
    track: z.enum(COURSE_TRACKS),
    salesPageUrl: z.string().nullable(),
    salesOfferRef: z.string().nullable(),
    description: z.string().nullable(),
    createdAt: InstantSchema,
  })
  .readonly()
export type PublishedCourseMetadata = z.infer<typeof PublishedCourseMetadataSchema>
export const PublishedCourseCatalogSchema = z
  .strictObject({
    courses: z
      .array(PublishedCourseMetadataSchema)
      .refine(
        (courses) =>
          new Set(courses.map((course) => course.courseId.toLowerCase())).size === courses.length,
        'Curso repetido no catálogo.',
      )
      .readonly(),
  })
  .readonly()
