import { IdentityUuidSchema } from '../identity'

/** Browser storage namespace only. It never establishes a server learning identity. */
export function creatorStorageNamespace(
  viewerId: string | null,
  audience: 'adult' | 'kids',
  selectedProfileId: string | null = null,
): string {
  if (selectedProfileId !== null) {
    if (audience !== 'adult' || !viewerId)
      throw new TypeError('Contexto local do titular inválido.')
    return `adult:${viewerId}:profile:${IdentityUuidSchema.parse(selectedProfileId)}`
  }
  if (!viewerId) return ''
  return audience === 'adult' ? `adult:${viewerId}` : viewerId
}
