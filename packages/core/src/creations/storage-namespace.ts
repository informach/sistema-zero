/** Browser storage namespace only. It never establishes a server learning identity. */
export function creatorStorageNamespace(
  viewerId: string | null,
  audience: 'adult' | 'kids',
): string {
  if (!viewerId) return ''
  return audience === 'adult' ? `adult:${viewerId}` : viewerId
}
