import type { CommerceOrigin } from '@sistemazero/core/commerce'

/** O prefixo da chave da inscrição pelo código (lote 14): `institution-enrollment:<uuid>`. */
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

const ENROLLMENT_KEY =
  /^institution-enrollment:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i

/** Os ids das inscrições nas chaves de origem de um checkout, sem repetir (minúsculos). */
export function institutionEnrollmentIdsFromKeys(keys: readonly string[]): string[] {
  const ids: string[] = []
  for (const key of keys) {
    const id = ENROLLMENT_KEY.exec(key)?.[1]?.toLowerCase()
    if (id && !ids.includes(id)) ids.push(id)
  }
  return ids
}
