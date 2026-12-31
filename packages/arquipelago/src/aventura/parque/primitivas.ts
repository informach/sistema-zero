import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type * as C from '../contratos'

const { PI } = Math
export const volta = 2 * PI
const V = T.Vector3
export const azul = 0x185df6,
  mar = 0x123563,
  mel = 0xffbb19,
  coral = 0xf34e65,
  neve = 0xfff4cf,
  verde = 0x00b59b,
  roxo = 0x7846df
export const cores = [coral, mel, verde, azul, roxo, 0xff7997]
export function grupo(pai: C.Objeto, x = 0, y = 0, z = 0) {
  const o = new T.Group()
  pai.add(o)
  o.position.set(x, y, z)
  return o
}

export function primitivas() {
  const tinta = new T.MeshLambertMaterial({ vertexColors: true })
  const partes = new Map<T.Group, T.BufferGeometry[]>()
  function peca(
    pai: T.Group,
    g: T.BufferGeometry,
    c: number,
    x: number,
    y: number,
    z: number,
    q?: T.Quaternion,
  ) {
    if (!partes.has(pai)) partes.set(pai, [])
    const geo = g.index ? g.toNonIndexed() : g
    if (g !== geo) g.dispose()
    geo.deleteAttribute('uv')
    if (q) geo.applyQuaternion(q)
    geo.translate(x, y, z)
    const rgb = new Float32Array(geo.getAttribute('position').count * 3),
      cor = new T.Color(c)
    for (let i = 0; i < rgb.length; i += 3) cor.toArray(rgb, i)
    geo.setAttribute('color', new T.BufferAttribute(rgb, 3))
    partes.get(pai)!.push(geo)
  }
  function caixa(
    p: T.Group,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
  ) {
    peca(p, new T.BoxGeometry(w, h, d), c, x, y, z)
  }
  function disco(
    p: T.Group,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    c: number,
    topo = r,
    n = 24,
  ) {
    peca(p, new T.CylinderGeometry(topo, r, h, n), c, x, y, z)
  }
  function bola(p: T.Group, x: number, y: number, z: number, r: number, c: number) {
    peca(p, new T.SphereGeometry(r, 10, 7), c, x, y, z)
  }
  function haste(p: T.Group, a: number[], b: number[], r: number, c: number) {
    const u = new V(...a),
      v = new V(...b),
      dir = v.clone().sub(u)
    const q = new T.Quaternion().setFromUnitVectors(new V(0, 1, 0), dir.clone().normalize())
    peca(p, new T.CylinderGeometry(r, r, dir.length(), 8), c, ...u.lerp(v, 0.5).toArray(), q)
  }
  function anel(p: T.Group, x: number, y: number, z: number, r: number, e: number, c: number) {
    peca(p, new T.TorusGeometry(r, e, 7, 48), c, x, y, z)
  }
  function assento(p: T.Group, c: number, w = 1.35) {
    caixa(p, 0, 0.47, 0, w, 0.2, 0.75, c)
    caixa(p, 0, 0.83, -0.4, w, 0.8, 0.14, c)
    caixa(p, 0, 0.59, 0, w - 0.08, 0.07, 0.65, neve)
  }

  function* unir() {
    for (const [pai, geos] of partes) {
      const malha = new T.Mesh(mergeGeometries(geos), tinta)
      malha.castShadow = malha.receiveShadow = true
      pai.add(malha)
      for (const geo of geos) geo.dispose()
      yield 'unir-geometrias'
    }
    partes.clear()
  }
  return { peca, tinta, caixa, disco, bola, anel, assento, haste, unir }
}
