import * as T from 'three'
export const cor = [0x1980ff, 0xffbf24, 0xff497e, 0x21ccb1]
export const lista = (q, fn) => Array.from({ length: q }, (_, i) => fn(i))
export const avanco = (a, duracao = 5) =>
  a && !a.rodar ? 0 : a?.reduzir ? 1 : Math.min(1, (a?.tempo ?? 0) / duracao)
const direcao = new T.Vector3(),
  eixoZ = new T.Vector3(0, 0, 1)
export function segmento(o, x, y, z, x1, y1, z1) {
  const v = direcao.set(x1 - x, y1 - y, z1 - z)
  o.position.set((x + x1) / 2, (y + y1) / 2, (z + z1) / 2)
  o.scale.z = v.length()
  o.quaternion.setFromUnitVectors(eixoZ, v.normalize())
}
