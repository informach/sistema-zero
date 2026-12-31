export function isDocumentNavigation(h: Pick<Headers, 'get' | 'has'>) {
  return (
    h.get('sec-fetch-dest') === 'document' &&
    h.get('sec-fetch-mode') === 'navigate' &&
    !h.has('rsc') &&
    !h.has('next-router-prefetch') &&
    !h.has('next-router-state-tree') &&
    !h.has('next-router-segment-prefetch') &&
    !['purpose', 'sec-purpose'].some((k) => /prefetch|prerender/i.test(h.get(k) ?? ''))
  )
}
