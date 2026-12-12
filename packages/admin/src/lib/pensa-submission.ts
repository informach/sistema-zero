/** Recognize future versions too, so a preserved board never goes through the Studio parser. */
export function isPensaBoardLike(value: unknown): boolean {
  return Boolean(
    value &&
      typeof value === 'object' &&
      'version' in value &&
      'nodes' in value &&
      'links' in value &&
      'title' in value,
  )
}
export function downloadPensaBoard(value: unknown): void {
  if (!isPensaBoardLike(value)) return
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' }),
  )
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = 'quadro.pensa.json'
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}
