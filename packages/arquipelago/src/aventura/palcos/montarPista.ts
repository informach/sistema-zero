import * as T from 'three'
import { percurso } from '../autoria'
import { codigoDaPista } from '../fisica/pisos'
import type { Animacao, Cena, Marca, Molde, PontoDeLuz } from './pecas'

import { cor, lista } from './pecas'

const { sin, PI } = Math
// Cada instalação é montada uma vez. Os marcadores são visuais e não entram
// na física da canoa nem nas rotas dos brinquedos.
export function montarPista({ id, x, y, z, bloco, obj, land, grupo }: Cena, ponto: PontoDeLuz) {
  const folhas = id === 21
  const pads = lista(7, (i) => {
    const m = bloco(0, 0, 0, 3.5, 0.26, 2.7, folhas ? 0x8e523c : 0x215fda)
    const fita = bloco(0, 0, 0, 1.17, 0.23, 0.05, cor[i % 4]!)
    const poste = bloco(0, 0, 0, 0.08, 1.41, 0.08, 0xaa6536)
    const disco = ponto(0, 0, 0, 0.62, 0xfffaf4)
    const foco = ponto(0, 0, 0, 0.96, 0xffbd16)
    const lateral = ponto(0, 0, 0, 0.79, folhas ? 0x5bcaeb : 0xf49532)
    const tronco = folhas ? obj('tronco', 0, 0, 0, 0.65, PI / 2) : null
    return { m, fita, poste, disco, foco, lateral, tronco }
  })
  const catavento = obj(folhas ? 'cipo' : 'rodaVento', 0, 0, -12, 3.15)
  const linha = new T.Line(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0xff5088 }))
  const vao = new T.Line(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0xffffff }))
  grupo.add(linha, vao)
  const rastro = new T.Float32BufferAttribute(new Float32Array(90 * 3), 3)
  linha.geometry.setAttribute('position', rastro)
  linha.frustumCulled = false
  let anterior: ReturnType<typeof codigoDaPista> | undefined,
    ultimaAmostra: import('../contratos').Posicao | undefined
  return (d: Molde<4 | 21>, t: number, a?: Animacao | null) => {
    const atual = codigoDaPista(d)
    pads.forEach(({ fita, foco }, j) => {
      foco.visible = (a?.passo !== undefined && a.passo >= 0 ? a.passo : a?.selecionado) === j
      fita.rotation.z = 0.14 * sin(4 * t + j) + (folhas ? 0.05 : (d.vento - 1) * 0.23)
    })
    const caminho = a?.rastro
    const tamanho = caminho?.length ?? 0
    linha.visible = tamanho > 1
    // A fila troca a última amostra mesmo quando já atingiu o limite de 90.
    const amostra = caminho?.[tamanho - 1]
    if (ultimaAmostra !== amostra) {
      ultimaAmostra = amostra
      for (let j = 0; j < tamanho; j++) {
        const p = caminho![j]!
        rastro.setXYZ(j, p.x - x, p.y - y + 0.11, p.z - z)
      }
      linha.geometry.setDrawRange(0, tamanho)
      if (tamanho) rastro.needsUpdate = true
    }
    if (atual === anterior) return
    anterior = atual
    const pontos = percurso(id, d)
    vao.geometry.setFromPoints(
      pontos.map((p) => new T.Vector3(p.x - x, land(p.x, p.z) - y + p.h + 0.05, p.z - z)),
    )
    vao.geometry.computeBoundingSphere()
    pontos.forEach(({ x: a, z: b, h }, j) => {
      const p = pads[j]!,
        topo = land(a, b) + h,
        dx = a - x,
        dz = b - z,
        dy = topo - y
      p.m.position.set(dx, dy - 0.13, dz)
      p.disco.position.set(dx, dy + 0.02, dz)
      p.foco.position.set(dx, dy + 0.03, dz)
      const dir = d.vento - 1
      p.poste.position.set(dx - 1.56, dy + 0.7, dz)
      p.fita.position.set(dx - 1.56 + 0.57 * dir, dy + 1.26, dz)
      p.fita.scale.x = dir === 0 ? 0.32 : 1.17
      p.lateral.position.set(7 + dx * 0.45, land(x + 7 + dx * 0.45, b) - y + 0.07, dz)
      if (p.tronco) p.tronco.position.set(dx, dy - 0.7, dz)
    })
    catavento.position.z = pontos[6]!.z - z
    catavento.position.x = pontos[6]!.x - x + 2.6
    catavento.rotation.y = (d.vento - 1) * 1.2
  }
}
