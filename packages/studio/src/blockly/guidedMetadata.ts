/** Marcas que existem nos blocos e não têm representação reversível em JavaScript. */
export function hasGuidedBlocklyMetadata(state: unknown): boolean {
  const pending: unknown[] = [state]
  const seen = new WeakSet<object>()
  while (pending.length) {
    const value = pending.pop()
    if (!value || typeof value !== 'object' || seen.has(value)) continue
    seen.add(value)
    if ('type' in value && typeof value.type === 'string') {
      if (value.type === 'sz_gap') return true
      if (
        ('movable' in value && value.movable === false) ||
        ('deletable' in value && value.deletable === false) ||
        ('editable' in value && value.editable === false)
      )
        return true
      if ('data' in value && typeof value.data === 'string') {
        let data: unknown
        try {
          data = JSON.parse(value.data)
        } catch {
          data = null
        }
        if (
          data &&
          typeof data === 'object' &&
          'szAssembler' in data &&
          Array.isArray(data.szAssembler) &&
          data.szAssembler.some((name) => typeof name === 'string')
        )
          return true
      }
    }
    pending.push(...Object.values(value))
  }
  return false
}
