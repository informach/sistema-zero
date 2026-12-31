import * as T from 'three'
import { cestos } from './exploracao'
import type { Montagem } from './montagem'
import { grupo, volta } from './primitivas'
export function montarBaloes(
  { parque, encaixar, pontos, formas }: Montagem,
  baloes: T.BufferGeometry,
) {
  const { tinta } = formas
  // O modelo do pacote traz uma malha única. Separamos a plataforma dos
  // balões e do eixo acima dela, preservando as cores originais dos vértices.
  const pedestal = grupo(parque, 49, 0, 23)
  const giratorio = grupo(pedestal)
  const baixo: number[] = [],
    alto: number[] = []
  const xyz = baloes.getAttribute('position')
  if (!baloes.index) throw Error('Malha de balões sem índices')
  const indices = baloes.index.array
  for (let j = 0; j < indices.length; j += 3) {
    const tri = indices.subarray(j, j + 3)
    const cesta = tri.every((k) => xyz.getY(k) > 0.6 && Math.hypot(xyz.getX(k), xyz.getZ(k)) < 5.8)
    ;(cesta ? alto : baixo).push(...tri)
  }
  for (const [pai, index] of [
    [pedestal, baixo],
    [giratorio, alto],
  ] as const) {
    const geo = baloes.clone()
    // As cestas e o eixo permanecem na altura de origem. Alongar somente
    // as cordas deixa espaço para o cabelo e os acessórios na parte de cima.
    if (pai === giratorio) {
      const pos = geo.getAttribute('position')
      for (let j = 0; j < pos.count; j++) {
        const y = pos.getY(j)
        pos.setY(j, y + 0.27 * T.MathUtils.smoothstep(y, 1.68, 2.45))
      }
    }
    geo.setIndex(index)
    const obj = new T.Mesh(geo, tinta)
    obj.castShadow = obj.receiveShadow = true
    pai.add(obj)
  }
  const cestosLocais = cestos.map(({ x, z, a }, i) =>
    encaixar(
      giratorio,
      x - 49,
      0.86,
      z - 23,
      a,
      i === 0 ? 'apoio-do-passageiro' : 'apoio-do-cesto',
    ),
  )
  pontos.baloes = (f: number, indice = 0) => {
    const a = f * volta
    giratorio.rotation.y = a
    return cestosLocais[indice]!()
  }
}
