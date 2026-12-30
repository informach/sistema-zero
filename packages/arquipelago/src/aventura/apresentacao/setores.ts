// A divisão só elimina candidatos distantes. O frustum, o LOD e a
// ocultação das copas ainda são avaliados para cada instância restante.
interface Item {
  x: number
  z: number
  dist: number
}
export function agrupar<T extends Item>(itens: T[], detalheMaximo: number) {
  const lado = 48
  const grupos = new Map<string, { x: number; z: number; margem: number; itens: T[] }>()
  for (const a of itens) {
    const x = (Math.floor(a.x / lado) + 0.5) * lado,
      z = (Math.floor(a.z / lado) + 0.5) * lado
    const chave = x + '/' + z
    let g = grupos.get(chave)
    if (!g) {
      g = { x, z, margem: lado / 2 + Math.sqrt(3900), itens: [] }
      grupos.set(chave, g)
    }
    g.margem = Math.max(g.margem, lado / 2 + a.dist * Math.max(1, detalheMaximo) + 2)
    g.itens.push(a)
  }
  return Array.from(grupos.values())
}
