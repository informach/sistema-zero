/** A frozen lesson drawing. This reference is server-built, never an authorization by itself. */
import { z } from 'zod'
import { type GallerySubmission, isGallerySubmission } from './gallery-delivery'

const uuid = z.uuid()
const source = z.strictObject({
  /** lesson-pinta uses the block ID, not a personal-gallery drawing ID. */
  itemId: uuid,
  revision: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  formatVersion: z.literal(8),
  storageKey: z.string().min(1).max(512),
})

export function pintaLessonDeliveryKey(
  userId: string,
  blockId: string,
  requestId: string,
  generation: string,
): string {
  if (![userId, blockId, requestId, generation].every((value) => uuid.safeParse(value).success))
    throw new TypeError('A referência da cópia do desenho é inválida.')
  return [
    'creations',
    userId,
    'lesson-submissions',
    blockId,
    requestId,
    generation,
    'pinta',
    'document.gz',
  ].join('/')
}

export const PintaLessonDeliverySchema = z
  .strictObject({
    kind: z.literal('pinta-lesson-delivery'),
    version: z.literal(1),
    requestId: uuid,
    copyGeneration: uuid,
    blockRevision: z.string().min(1).max(32),
    source,
  })
  .superRefine((value, context) => {
    const parts = value.source.storageKey.split('/')
    const owner = parts[1]
    const validIds = [owner, value.source.itemId, value.requestId, value.copyGeneration].every(
      (value) => uuid.safeParse(value).success,
    )
    if (
      !owner ||
      !validIds ||
      value.source.storageKey !==
        pintaLessonDeliveryKey(owner, value.source.itemId, value.requestId, value.copyGeneration)
    )
      context.addIssue({
        code: 'custom',
        path: ['source', 'storageKey'],
        message: 'A chave não corresponde à geração da entrega.',
      })
  })

export type PintaLessonDelivery = z.infer<typeof PintaLessonDeliverySchema>
export interface PintaLessonDeliveryReadView {
  asset: PintaLessonDelivery
  document: { snapshot: PintaLessonDelivery; downloadUrl: string }
}

export function isPintaLessonDelivery(raw: unknown): raw is PintaLessonDelivery {
  return PintaLessonDeliverySchema.safeParse(raw).success
}

/** The caller must first authorize the containing lesson/submission for this owner and block. */
export function pintaLessonDeliveryForOwner(
  raw: unknown,
  owner: { userId: string; blockId: string },
): PintaLessonDelivery | null {
  if (!uuid.safeParse(owner.userId).success || !uuid.safeParse(owner.blockId).success) return null
  const parsed = PintaLessonDeliverySchema.safeParse(raw)
  if (!parsed.success || parsed.data.source.itemId !== owner.blockId) return null
  return parsed.data.source.storageKey ===
    pintaLessonDeliveryKey(
      owner.userId,
      owner.blockId,
      parsed.data.requestId,
      parsed.data.copyGeneration,
    )
    ? parsed.data
    : null
}

/** One retention/idempotency protocol; a document lesson is still not a gallery-selection block. */
export type LessonCopySnapshot = GallerySubmission | PintaLessonDelivery
export function isLessonCopySnapshot(raw: unknown): raw is LessonCopySnapshot {
  return isGallerySubmission(raw) || isPintaLessonDelivery(raw)
}

/** Only small user choices cross the public delivery route. */
export const PintaLessonDeliveryInputSchema = z.strictObject({
  requestId: uuid,
  revision: z.string().min(1).max(32),
  sourceRevision: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  message: z.string().max(1000).optional(),
  messageSpoken: z.boolean().optional(),
})
export type PintaLessonDeliveryInput = z.infer<typeof PintaLessonDeliveryInputSchema>
export type PintaLessonDeliveryPlan =
  | { completed: true; result: { submittedAt: string; passed?: boolean; score?: number } }
  | {
      completed: false
      copyGeneration: string
      snapshot: PintaLessonDelivery
      copies: { source: string; destination: string }[]
    }
