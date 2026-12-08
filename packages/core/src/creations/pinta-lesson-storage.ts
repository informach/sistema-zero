import { z } from 'zod'
import { creationStorageKey } from './storage-keys'

export const PINTA_LESSON_STORAGE_PROTOCOL = 'pinta-lesson-sealed-v1' as const
const id = z.uuid()
const revision = z.number().int().positive().max(Number.MAX_SAFE_INTEGER)

export function pintaLessonDraftSealedKey(
  userId: string,
  blockId: string,
  value: number,
  audience: 'kids' | 'adult',
) {
  if (
    !id.safeParse(userId).success ||
    !id.safeParse(blockId).success ||
    !revision.safeParse(value).success ||
    (audience !== 'kids' && audience !== 'adult')
  )
    throw new TypeError('A revisão do desenho é inválida.')
  return creationStorageKey(userId, 'lesson-pinta', blockId, value, audience).replace(
    /\.json\.gz$/,
    '.pinta-lesson.json.gz',
  )
}

/** Server-derived pending reservation. A browser claim never substitutes for the private proof. */
export const PintaLessonDraftTicketSchema = z
  .strictObject({
    protocol: z.literal(PINTA_LESSON_STORAGE_PROTOCOL),
    userId: id,
    accountId: id,
    blockId: id,
    audience: z.enum(['kids', 'adult']),
    revision,
    formatVersion: z.literal(8),
    bytes: z
      .number()
      .int()
      .positive()
      .max(40 * 1024 * 1024),
    name: z.string().min(1).max(120),
    kind: z.string().min(1).max(40),
    contentFingerprint: z.string().regex(/^v[12]:[a-f0-9]{64}$/),
  })
  .superRefine((value, context) => {
    if (value.audience === 'adult' && value.userId !== value.accountId)
      context.addIssue({
        code: 'custom',
        path: ['accountId'],
        message: 'A biblioteca adulta pertence à própria conta.',
      })
  })
export type PintaLessonDraftTicket = z.infer<typeof PintaLessonDraftTicketSchema>
export const PintaLessonDraftSealProofSchema = z.strictObject({
  ticket: PintaLessonDraftTicketSchema,
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
})
export type PintaLessonDraftSealProof = z.infer<typeof PintaLessonDraftSealProofSchema>

/**
 * Virada, lote V6: o endereço do desenho completo do bloco que a entrega aceita, do próprio dono:
 * o selado do V1 de sempre ou, com a fonte em `canonical`, o objeto canônico da aula do sujeito
 * (`subject-lesson-creations/v1/<tipo>/...`), que termina no endereço V1 do desenho (o importado pela
 * V4 mantém o selado; o gravado no canônico, o numerado). O Members e o BFF usam a mesma régua.
 */
export function pintaLessonSourceKey(
  storageRef: string,
  userId: string,
  blockId: string,
  revision: number,
  audience: 'kids' | 'adult',
): boolean {
  const sealed = pintaLessonDraftSealedKey(userId, blockId, revision, audience)
  if (storageRef === sealed) return true
  const kind = audience === 'adult' ? 'adult_account' : 'learner_profile'
  return (
    storageRef.startsWith(`subject-lesson-creations/v1/${kind}/`) &&
    (storageRef.endsWith(`/${sealed}`) ||
      storageRef.endsWith(
        `/${creationStorageKey(userId, 'lesson-pinta', blockId, revision, audience)}`,
      ))
  )
}
