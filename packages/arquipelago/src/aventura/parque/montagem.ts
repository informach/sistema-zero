import * as T from 'three'
import type * as C from '../contratos'
import { RECUO_OBSTACULO } from '../motor'
import type { Brinquedo } from '../passeios'
import { atracoes } from '../passeios'
import { montarAcessos } from './acessos'
import { azul, cores, grupo, mel, neve, primitivas } from './primitivas'
import { apoioLocal } from './referencial'

const V = T.Vector3
export type Apoio = [number, number, number, number, number?, T.Quaternion?]
type Amostrar = (fracao: number, indice?: number) => Apoio

export function prepararParque(
  scene: T.Scene,
  solid: C.Solido,
  land: C.Terreno,
  origem: C.Ponto & { angulo: number },
) {
  const { cos, sin } = Math
  const formas = primitivas()
  const { disco, caixa, haste } = formas
  const c = cos(origem.angulo),
    s = sin(origem.angulo)
  const eixoX = (x: number, z: number) => origem.x + x * c + z * s
  const eixoZ = (x: number, z: number) => origem.z - x * s + z * c
  const solo = land(eixoX(62, 24), eixoZ(62, 24))
  const parque = grupo(scene, origem.x, solo, origem.z)
  parque.rotation.y = origem.angulo
  function volume(
    x: number,
    z: number,
    w: number,
    d: number,
    topo: number,
    base = 0,
    giro = 0,
    circular = false,
    inclinacao = 0,
  ) {
    const hit = solid(
      eixoX(x, z),
      eixoZ(x, z),
      w,
      d,
      giro + origem.angulo,
      false,
      solo + base,
      topo - base + RECUO_OBSTACULO,
      circular,
    )
    if (hit) hit.funcao = 'atração'
    if (inclinacao) {
      const rotacao = new T.Quaternion().setFromEuler(
        new T.Euler(inclinacao, giro + origem.angulo, 0, 'YXZ'),
      )
      hit?.setRotation?.(rotacao)
    }
  }
  montarAcessos(volume, (x, z, w, d, topo, base, alternar, redondo) => {
    const cor = alternar ? azul : mel,
      y = (base + topo) / 2,
      h = topo - base
    if (redondo) disco(parque, x, y, z, w / 2, h, cor, w / 2, 48)
    else caixa(parque, x, y, z, w, h, d, cor)
  })
  function aplicarOrigem(obj: C.Objeto) {
    obj.position.applyQuaternion(parque.quaternion).add(parque.position)
    obj.quaternion.premultiply(parque.quaternion)
  }
  const centro = new V()
  const pontos: Partial<Record<Brinquedo, Amostrar>> = {}
  function encaixar(
    pai: C.Objeto,
    x: number,
    y: number,
    z: number,
    giro = 0,
    nome = 'apoio-do-passageiro',
  ) {
    const p = grupo(pai, x, y, z)
    p.rotation.y = giro
    p.name = nome
    const pos = new V(),
      rot = new T.Quaternion(),
      dir = new V()
    return (): Apoio => {
      apoioLocal(parque, p, pos, rot)
      dir.set(0, 0, 1).applyQuaternion(rot)
      return [pos.x, pos.y, pos.z, Math.atan2(dir.x, dir.z), 0, rot]
    }
  }
  for (const [i, a] of atracoes.entries()) {
    disco(parque, a.x, 0.047, a.z, 1.42, 0.09, neve)
    disco(parque, a.x, 0.1, a.z, 1.23, 0.025, cores[i % 6]!)
    for (const s of [-1, 1])
      haste(parque, [a.x + s * 0.53, 0.13, a.z + 0.25], [a.x, 0.13, a.z - 0.32], 0.1, neve)
  }

  return { parque, volume, formas, encaixar, pontos, aplicarOrigem, centro }
}
export type Montagem = ReturnType<typeof prepararParque>
