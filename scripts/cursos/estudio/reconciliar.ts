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
    // As camadas novas pertencem ao intervalo anterior à próxima camada comum.
    // Concatenar as duas listas jogava as inserções da segunda para a frente da cena.
    const left = [...b.keys()].filter((k) => c.has(k))
    const right = [...c.keys()].filter((k) => b.has(k))
    const original = [...a.keys()].filter((k) => b.has(k) && c.has(k))
    const rearranged = !same(left, original)
    if (rearranged && !same(right, original) && !same(left, right))
      conflicts.push(path + ' (ordem)')
    const gaps = new Map<string | undefined, string[]>()
    function collect(rows: Map<string, any>, other: Map<string, any>) {
      let anchor: string | undefined
      // Percorrer de trás para frente associa cada inserção à próxima âncora em tempo linear.
      for (const k of [...rows.keys()].reverse()) {
        if (other.has(k)) anchor = k
        else {
          const gap = gaps.get(anchor) ?? []
          gap.push(k)
          gaps.set(anchor, gap)
        }
      }
    }
    collect(b, c)
    collect(c, b)
    for (const gap of gaps.values()) gap.reverse()
    const ids = (rearranged ? left : right)
      .flatMap((k) => [...(gaps.get(k) ?? []), k])
      .concat(gaps.get(undefined) ?? [])
    const result = ids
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
  const mouths = (p: any) => JSON.stringify(p.artboards[0].production.overrides)
  if (changedVoice && mouths(edit) !== mouths(base))
    conflicts.push('Voz alterada. Rever intervalos de boca.')
  const project = merge(base, edit, next, 'projeto', conflicts)
  if (conflicts.length)
    throw Error('Conflito. Edição preservada em ' + conflicts.slice(0, 6).join(', '))
  return project
}
