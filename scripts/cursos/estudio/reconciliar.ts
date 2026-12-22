/** Reconciliação em três vias, com listas de camadas e trilhas identificadas. */
export function merge(
  base: any,
  edit: any,
  next: any,
  path = 'projeto',
  conflicts: string[] = [],
): any {
  const same = (a: any, b: any) => JSON.stringify(a) === JSON.stringify(b)
  if (same(base, edit) || same(edit, next)) return next
  if (same(base, next)) return edit
  const all = [base, edit, next]
  if (all.every((o) => o && typeof o === 'object' && !Array.isArray(o))) {
    const result: Record<string, unknown> = {}
    for (const k of new Set(all.flatMap((o) => Object.keys(o)))) {
      const v = merge(base[k], edit[k], next[k], path + '.' + k, conflicts)
      if (v !== undefined) result[k] = v
    }
    return result
  }
  if (all.every((a) => Array.isArray(a) && a.every((r) => typeof r?.id === 'string'))) {
    const key = (row: any) =>
      path.endsWith('.tracks') ? row.targetId + ':' + row.property : row.id
    const [a, b, c] = all.map(
      (list) => new Map<string, any>(list.map((v: any) => [key(v), v])),
    ) as [Map<string, any>, Map<string, any>, Map<string, any>]
    const common = (list: any[]) => list.map(key).filter((k) => a.has(k) && b.has(k) && c.has(k))
    const rearranged = !same(common(base), common(edit))
    if (rearranged && !same(common(next), common(base)) && !same(common(edit), common(next)))
      conflicts.push(path + ' (ordem)')
    const ids = rearranged ? [...b.keys(), ...c.keys()] : [...c.keys(), ...b.keys()]
    const result = [...new Set(ids)]
      .map((k) => merge(a.get(k), b.get(k), c.get(k), path + '[' + k + ']', conflicts))
      .filter((v) => v !== undefined)
    if (path.endsWith('.keys')) result.sort((a, b) => a.frame - b.frame)
    return result
  }
  conflicts.push(path)
  return edit
}
export function reconcile(base: any, edit: any, next: any) {
  const conflicts: string[] = []
  const changedVoice = base.artboards[0].production.source !== next.artboards[0].production.source
  if (changedVoice && edit.artboards[0].production.overrides.length)
    conflicts.push('Voz alterada. Rever intervalos de boca.')
  const project = merge(base, edit, next, 'projeto', conflicts)
  if (conflicts.length)
    throw Error('Conflito. Edição preservada em ' + conflicts.slice(0, 6).join(', '))
  return project
}
