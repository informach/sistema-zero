import type { CommerceOrigin } from '@sistemazero/core/commerce'

/**
 * O prefixo da chave da inscrição pelo código (lote 14): `institution-enrollment:<uuid>`. E1
 * (04/12/2026): a inscrição pelo código saiu e a origem é recusada pela guarda; a chave fica para as
 * linhas antigas (o `recover` não confunde com a da Comunidade).
 */
export const INSTITUTION_ENROLLMENT_KEY_PREFIX = 'institution-enrollment:'

export function commerceOriginKey(origin: CommerceOrigin): string {
  if (origin.kind === 'lesson')
    return `lesson:${origin.courseSlug}:${origin.lessonId}:${origin.blockId}`
  if (origin.kind === 'promotion') return `promotion:${origin.offerRef}`
  if (origin.kind === 'offer') return `offer:${origin.offerRef}`
  // ⚠️ Antes do fallback: sem este ramo a compra do código recuperaria a da Comunidade.
  if (origin.kind === 'institution-enrollment')
    return `${INSTITUTION_ENROLLMENT_KEY_PREFIX}${origin.enrollmentId}`
  // Lote 15, também ANTES do fallback: a tela Planos (com o pedido guardado, a chave leva o id
  // dele) e a vaga do perfil extra.
  if (origin.kind === 'family-plan')
    return origin.changeId
      ? `family-plan:${origin.offerRef}:${origin.changeId}`
      : `family-plan:${origin.offerRef}`
  if (origin.kind === 'extra-profile') return `extra-profile:${origin.slot}`
  return 'community'
}
