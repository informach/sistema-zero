import * as T from 'three'
import { proxima, sequencia, tem } from '../autoria'
import { atracoes } from '../passeios'
import { arquibancada } from '../vida'
import type { Animacao, Cena, Marca, Molde, PontoDeLuz } from './pecas'

import { cor, lista, segmento } from './pecas'

const { sin, cos, PI } = Math
// Cada instalação é montada uma vez. Os marcadores são visuais e não entram
// na física da canoa nem nas rotas dos brinquedos.
export function espetaculo(
  { grupo, bloco, luz, material, x, y, z, obj, parque }: Cena,
  marca: Marca,
) {
  const publico = arquibancada(obj, bloco, marca)
  const cabines = lista(3, (i) => marca(0, 0, 0, i, 1.24))
  const brilhos = lista(9, () => lista(15, () => luz(grupo, 0, 0, 0, 0.48)))
  const cauda: [number, number, number][] = []
  const convidados = ['sheep', 'bunny', 'capi'].map((k) => obj(k, 0, 0, 0, 1.9))
  const sombra = lista(3, (i) => marca(0, 0, 0, i, 1.9))
  const onda = lista(6, () => bloco(0, 0, 0, 1.4, 0.52, 0.62, 0x3cbcff))
  const fitas = lista(3, (i) => bloco(0, 0, 0, 1, 5, 0.24, cor[i]!))
  const trilho = bloco(0, 0, 0, 1, 0.33, 1, 0xff5793)
  let inicio = -1
  return (d: Molde<10>, t: number, a?: Animacao | null) => {
    const escala = [0.72, 1, 1.48][d.pulso] ?? 1
    const tt = t * escala
    const atos = sequencia(d)
    const individual = a?.solo !== undefined && a.solo >= 0 ? (proxima(d)[a.solo] ?? -1) : -1
    const intervalo = [3, 4, 6][d.intervalo] ?? 4,
      final = tt % (3 * intervalo) > 2.5 * intervalo
    const ato = individual >= 0 ? individual : atos[Math.floor(tt / intervalo) % 3]!
    const tocando = !a || !!a.rodar
    publico(d, tt, tocando, a?.reduzir, atos.indexOf(ato), individual < 0 && final)
    fitas.forEach((m) => {
      m.visible = false
    })
    sombra.forEach((m) => {
      m.visible = false
    })
    convidados.forEach((m) => {
      m.visible = false
    })
    onda.forEach((m) => {
      m.visible = false
    })
    trilho.visible = false
    brilhos.forEach((r) => {
      r.forEach((m) => {
        m.visible = false
      })
    })
    if (t < inicio) cauda.length = 0
    inicio = t
    atos.forEach((n, i) => {
      const k = atracoes[n]!.id
      const tempo = tt / atracoes[n]!.segundos
      const f = tempo - Math.floor(tempo)
      const [cx, cy, cz] = parque.ensaiar(k, f)
      const px = cx - x,
        py = cy - y + 2,
        pz = cz - z
      const foco = tem(d.fontes, proxima(d).indexOf(n))
      const aceso =
        tocando && (individual === n || (individual < 0 && (a?.reduzir || ato === n || final)))
      const cabine = cabines[i]!
      cabine.position.set(px, py + 1, pz)
      cabine.visible = foco
      if (!aceso) return
      if (n === 2) {
        cauda.unshift([px, py, pz])
        if (cauda.length > 15) cauda.pop()
      }
      if (n === 8)
        fitas.forEach((o, j) => {
          o.visible = true
          o.position.set(px + j * 1.1 - 1, py - 2, pz)
          o.rotation.z = sin(tt + j) * 0.68
        })
      if (n === 1)
        sombra.forEach((o, j) => {
          o.visible = j === Math.floor(tt * 2) % 3
          o.position.set(px, py + 4, pz)
        })
      if (n === 3)
        convidados.forEach((o, j) => {
          o.visible = true
          o.position.set(px + (j - 1) * 1.14, py - 1, pz)
          o.rotation.y = tt
        })
      if (n === 5) {
        trilho.visible = true
        segmento(trilho, px, py, pz, 93 - x, 1, 35 - z)
      }
      if (n === 7)
        onda.forEach((m, j) => {
          m.visible = true
          m.position.set(px + 1.25 * j, py + sin(tt * 4 + j), pz)
        })
      const r = n === 6 ? 1 + 7 * ((tt * 2) % 1) : n === 4 ? 3 + 1.8 * sin(tt * 5) : 4
      brilhos[n]!.forEach((m, j) => {
        const v = (2 * PI * j) / 15
        m.visible = foco
        m.material = material(d.dia ? 0xfff5ad : cor[i]!)
        if (n === 2) {
          m.position.set(...(cauda[j] ?? [px, py, pz]))
          return
        }
        const estrela = n === 0 ? r * (j % 3 === 0 ? 1.65 : 0.72) : r
        m.position.set(
          px + estrela * cos(v),
          py + (n === 6 ? 0.1 : estrela * sin(v)),
          pz + (n === 6 ? sin(v) * r : cos(v) * 0.8),
        )
      })
    })
  }
}
