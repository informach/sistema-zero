import { z } from 'zod'

export const PINTA_LESSON_MODEL_PROTOCOL = 'pinta-lesson-model-v1' as const
const sha256 = z.string().regex(/^[a-f0-9]{64}$/)
const bytes = z
  .number()
  .int()
  .positive()
  .max(40 * 1024 * 1024)
const fingerprint = z.string().regex(/^v[12]:[a-f0-9]{64}$/)
const root = z.strictObject({
  id: z.string().min(1).max(100),
  name: z.string().min(1).max(120),
  kind: z.enum([
    'pixel-sprite',
    'pixel-background',
    'tileset',
    'tilemap',
    'vector-sprite',
    'vector-background',
    'vector-tileset',
    'map-set',
  ]),
})

/** Didactic storage only. No account creation or arbitrary private object can be a model. */
export function pintaLessonModelKey(hash: string) {
  return 'admin/pinta-lesson-models/' + sha256.parse(hash) + '.pinta-lesson.gz'
}
export function pintaLessonModelUploadKey(userId: string, lessonId: string, requestId: string) {
  const ids = [userId, lessonId, requestId].map((value) => z.uuid().parse(value))
  return 'admin/pinta-lesson-model-uploads/' + ids.join('/') + '/document.gz'
}
export const PintaLessonModelSchema = z
  .strictObject({
    kind: z.literal('pinta-lesson-model'),
    version: z.literal(1),
    formatVersion: z.literal(8),
    sha256,
    bytes,
    root,
    contentFingerprint: fingerprint,
    storageRef: z.string().max(300),
  })
  .refine(
    (value) =>
      value.storageRef === 'r2priv:admin/pinta-lesson-models/' + value.sha256 + '.pinta-lesson.gz',
    { message: 'O modelo precisa de um arquivo didático imutável.' },
  )
export type PintaLessonModel = z.infer<typeof PintaLessonModelSchema>
export const PintaLessonModelUploadSchema = z.strictObject({
  protocol: z.literal(PINTA_LESSON_MODEL_PROTOCOL),
  userId: z.uuid(),
  lessonId: z.uuid(),
  requestId: z.uuid(),
  sha256,
  bytes,
  root,
  contentFingerprint: fingerprint,
})
export type PintaLessonModelUpload = z.infer<typeof PintaLessonModelUploadSchema>
