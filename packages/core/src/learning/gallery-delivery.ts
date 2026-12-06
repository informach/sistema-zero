import { z } from 'zod'

export const GalleryCopyGenerationSchema = z.uuid()

export interface GalleryDeliveryConfig {
  minItems: number
  maxItems: number
}
/** Standalone drawings include their pixels/vectors/palettes. Maps reference a separate tileset. */
export const GALLERY_DRAWING_KINDS: readonly string[] = [
  'pixel-sprite',
  'pixel-background',
  'tileset',
  'vector-sprite',
  'vector-background',
  'vector-tileset',
]
export interface GallerySelection {
  itemId: string
  revision: number
  /**
   * Perfil com o Pinta causal (23/11/2026): o hash da revisão CONFIRMADA que o seletor mostrou.
   * O members copia exatamente esses bytes e recusa se o desenho mudou depois da lista.
   */
  causalSha256?: string
}
const SHA256 = /^[0-9a-f]{64}$/
export interface GallerySubmissionItem extends GallerySelection {
  name: string
  kind: string
  storageKey: string
  parts: { hash: string; storageKey: string }[]
}
export interface GallerySubmission {
  kind: 'gallery-delivery'
  version: 1
  requestId: string
  /** Absent only in historical snapshots. New copies are isolated by server-issued generation. */
  copyGeneration?: string
  tool: 'studio' | 'pinta'
  items: GallerySubmissionItem[]
}
export interface GalleryDeliveryInput {
  requestId: string
  revision: string
  items: GallerySelection[]
  message?: string
}

const galleryUuid = z.uuid()
const galleryRevision = z.number().int().positive().max(Number.MAX_SAFE_INTEGER)

/**
 * D3 (Sistema Zero Escola): o pedido da galeria da aula no tablet da escola e em casa do perfil que
 * veio da escola. Cada escolha é um bloco DESTA aula (o editor do Estúdio ou do Pinta; `itemId` é o
 * id do bloco) na revisão confirmada do rascunho canônico dele (C1/C3b). Nunca uma criação da
 * ferramenta livre: o servidor confere a aula, o bloco, o perfil e a revisão.
 */
export const SchoolLessonGalleryDeliveryInputSchema = z.strictObject({
  requestId: galleryUuid,
  revision: z.string().min(1).max(32),
  items: z
    .array(z.strictObject({ itemId: galleryUuid, revision: galleryRevision }))
    .min(1)
    .max(12),
  message: z.string().max(1000).optional(),
  messageSpoken: z.boolean().optional(),
})
export type SchoolLessonGalleryDeliveryInput = z.infer<
  typeof SchoolLessonGalleryDeliveryInputSchema
>

/**
 * D3: o que o BFF conferiu nos bytes copiados de cada trabalho (a impressão do rascunho canônico
 * confirmado). O Members só grava a entrega se a lista é a do plano dele, na mesma ordem.
 */
export const SchoolLessonGalleryVerifiedSchema = z
  .array(
    z.strictObject({
      itemId: galleryUuid,
      revision: galleryRevision,
      contentFingerprint: z.string().regex(/^v[12]:[0-9a-f]{64}$/),
    }),
  )
  .min(1)
  .max(12)
export type SchoolLessonGalleryVerified = z.infer<typeof SchoolLessonGalleryVerifiedSchema>

/**
 * A pasta da cópia de um trabalho escolhido na entrega da galeria: a mesma régua da galeria da conta
 * (`creations/<dono>/lesson-submissions/<bloco>/<pedido>/<geração>/<item>-<revisão>`). O arquivo
 * principal é `<pasta>/project.gz` e cada parte `<pasta>/parts/<hash>.gz`.
 */
export function galleryCopyItemPrefix(input: {
  userId: string
  blockId: string
  requestId: string
  generation: string
  itemId: string
  revision: number
}): string {
  if (
    ![input.userId, input.blockId, input.requestId, input.generation].every(
      (value) => galleryUuid.safeParse(value).success,
    ) ||
    !/^[A-Za-z0-9_-]{1,64}$/.test(input.itemId) ||
    !galleryRevision.safeParse(input.revision).success
  )
    throw new TypeError('A referência da cópia da galeria é inválida.')
  return [
    'creations',
    input.userId,
    'lesson-submissions',
    input.blockId,
    input.requestId,
    input.generation,
    `${input.itemId}-${input.revision}`,
  ].join('/')
}

export type GalleryDeliveryPlan =
  | { completed: true; result: { submittedAt: string; passed?: boolean; score?: number } }
  | {
      completed: false
      copyGeneration: string
      snapshot: GallerySubmission
      copies: { source: string; destination: string }[]
    }
const record = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
export function isGalleryDeliveryConfig(v: unknown, kind: string): v is GalleryDeliveryConfig {
  return (
    record(v) &&
    typeof v.minItems === 'number' &&
    Number.isInteger(v.minItems) &&
    typeof v.maxItems === 'number' &&
    Number.isInteger(v.maxItems) &&
    v.minItems >= 1 &&
    v.maxItems >= v.minItems &&
    v.maxItems <= (kind === 'studio' ? 1 : 12)
  )
}
export function isGalleryBlock(
  content: unknown,
): content is { kind: 'studio' | 'pinta'; gallery: GalleryDeliveryConfig } {
  return (
    record(content) &&
    (content.kind === 'studio' || content.kind === 'pinta') &&
    isGalleryDeliveryConfig(content.gallery, content.kind)
  )
}
export function isGallerySubmission(v: unknown): v is GallerySubmission {
  return (
    record(v) &&
    v.kind === 'gallery-delivery' &&
    v.version === 1 &&
    typeof v.requestId === 'string' &&
    (v.copyGeneration === undefined ||
      GalleryCopyGenerationSchema.safeParse(v.copyGeneration).success) &&
    (v.tool === 'studio' || v.tool === 'pinta') &&
    Array.isArray(v.items) &&
    v.items.length > 0 &&
    v.items.length <= 12 &&
    v.items.every(
      (i) =>
        record(i) &&
        typeof i.itemId === 'string' &&
        typeof i.name === 'string' &&
        typeof i.kind === 'string' &&
        typeof i.revision === 'number' &&
        (i.causalSha256 === undefined ||
          (typeof i.causalSha256 === 'string' && SHA256.test(i.causalSha256))) &&
        typeof i.storageKey === 'string' &&
        Array.isArray(i.parts) &&
        i.parts.every(
          (p) => record(p) && typeof p.hash === 'string' && typeof p.storageKey === 'string',
        ),
    )
  )
}
