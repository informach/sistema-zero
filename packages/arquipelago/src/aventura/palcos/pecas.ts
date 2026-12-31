import * as T from 'three'
import type { Oficina, Projeto } from '../autoria'
import type { Pagina, Posicao, Solido, Terreno } from '../contratos'
import type { Livro } from '../jornada'
export const cor = [0x1980ff, 0xffbf24, 0xff497e, 0x21ccb1]
export const lista = <V>(q: number, fn: (i: number) => V) =>
  Array.from({ length: q }, (_, i) => fn(i))
export const avanco = (
  a: { rodar?: boolean; reduzir?: boolean; tempo?: number } | undefined,
  duracao = 5,
) => (a && !a.rodar ? 0 : a?.reduzir ? 1 : Math.min(1, (a?.tempo ?? 0) / duracao))
const direcao = new T.Vector3(),
  eixoZ = new T.Vector3(0, 0, 1)
export function segmento(
  o: T.Object3D,
  x: number,
  y: number,
  z: number,
  x1: number,
  y1: number,
  z1: number,
) {
  const v = direcao.set(x1 - x, y1 - y, z1 - z)
  o.position.set((x + x1) / 2, (y + y1) / 2, (z + z1) / 2)
  o.scale.z = v.length()
  o.quaternion.setFromUnitVectors(eixoZ, v.normalize())
}

export interface Ferramentas {
  obj(id: string, x: number, y: number, z: number, h: number, angulo?: number): T.Object3D
  bloco(x: number, y: number, z: number, w: number, h: number, d: number, cor: number): T.Mesh
}
export type Molde<I extends number> = Projeto<I>['d'] & { visitasCampo?: number; protecao?: number }
export type Marca = (x: number, y: number, z: number, j: number, r: number) => T.Group
export type PontoDeLuz = (x: number, y: number, z: number, r: number, k: number) => T.Mesh
export interface Cena extends Ferramentas, Posicao {
  id: number
  grupo: T.Group
  land: Terreno
  solid: Solido
  parque: ReturnType<typeof import('../brinquedos').construirParque>
  livro: Livro
  porId: (Pagina | undefined)[]
  luz(p: T.Object3D, x: number, y: number, z: number, r?: number): T.Mesh
  bola(p: T.Object3D, x: number, y: number, z: number, r: number, cor: number): T.Mesh
  emblema(p: T.Object3D, x: number, y: number, z: number, k: number, r?: number): T.Group
  material(cor: number): T.MeshBasicMaterial
}
export interface Animacao
  extends Partial<
    Pick<
      Oficina,
      | 'rastro'
      | 'campo'
      | 'selecionado'
      | 'comparar'
      | 'travessia'
      | 'concluido'
      | 'parada'
      | 'solo'
    >
  > {
  passo?: number
  rodar?: boolean
  reduzir?: boolean
  tempo?: number
}
