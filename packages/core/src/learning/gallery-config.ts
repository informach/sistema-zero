/**
 * A configuração do bloco da galeria (quantos trabalhos ele recebe), sem zod e sem nada de servidor:
 * a mesma régua serve ao Members (que recusa a entrega de um bloco fora dela), ao player e à conta
 * de concluir no tablet da escola (`schoolTabletCompletion`, que roda no navegador).
 */
export interface GalleryDeliveryConfig {
  minItems: number
  maxItems: number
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
