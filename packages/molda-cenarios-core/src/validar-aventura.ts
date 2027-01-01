import base from './base-aventura.generated.json'
import { Ativa, assinar, type Composicao } from './composicao'

export function compativel(c: Composicao) {
  if (c.base !== base.digest) return false
  const alteracoes = new Map(c.pecas.map((p) => [p.id, p]))
  for (const delta of c.pecas) {
    const p = base.pecas.find((p) => p.id === delta.id)
    if (!p) return false
    const x = p.x + delta.x,
      z = p.z + delta.z
    for (const v of base.protegidos) {
      const dx = x - v[0]!,
        dz = z - v[1]!,
        a = v[4]!
      if (
        Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) < v[2]! / 2 + 0.18 &&
        Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) < v[3]! / 2 + 0.18
      )
        return false
    }
    for (const q of base.pecas) {
      if (q === p) continue
      const d = alteracoes.get(q.id)
      if (
        Math.hypot(x - q.x - (d?.x ?? 0), z - q.z - (d?.z ?? 0)) <
        Math.min(0.4, Math.hypot(p.x - q.x, p.z - q.z) - 0.00001)
      )
        return false
    }
  }
  return true
}
export async function validarAtiva(valor: unknown) {
  const a = Ativa.parse(valor)
  if (!compativel(a.conteudo) || a.digest !== (await assinar(a.conteudo)))
    throw Error('Composição incompatível com esta versão da Aventura.')
  return a
}
