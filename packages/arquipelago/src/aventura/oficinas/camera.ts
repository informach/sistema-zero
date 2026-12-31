import * as T from 'three'
import { LAGO } from '../aguas'
import { pista as circuito } from '../autoria'
import type { Terreno } from '../contratos'
import { locais } from '../expedicoes'
import type { Ativo } from './sessao'
import { animal } from './sessao'

const { sin, cos } = Math
export function cameraDasOficinas(trilhas: HTMLElement, land: Terreno, parque: { piso: number }) {
  const cam = new T.PerspectiveCamera(50, 1, 0.12, 1200)
  const aerea = new T.OrthographicCamera(-320, 320, 320, -320, 0.1, 1400)
  function enquadrar(w: number, h: number, ativo: Ativo | null, area: number, visao: number) {
    if (area >= 0) {
      const dist = area ? 305 : 262,
        r = Math.max(dist, (dist * h) / w),
        a = visao * 1.57,
        alt = visao === 4 ? 1.5706 : 0.94
      Object.assign(aerea, { left: (-r * w) / h, right: (r * w) / h, top: r, bottom: -r })
      aerea.position.set(
        sin(a) * 640 * cos(alt),
        640 * sin(alt),
        -area * 700 + 640 * cos(a) * cos(alt),
      )
      aerea.lookAt(0, 0, -area * 700)
      aerea.updateProjectionMatrix()
      aerea.updateMatrixWorld()
      return aerea
    }
    if (!ativo || ativo.passo >= 0) return
    const { visor } = ativo
    const lateral = matchMedia('(max-height:520px) and (min-width:560px)').matches
    const util = lateral ? h : Math.max(95, h - trilhas.offsetHeight - 25)
    if (ativo.programa) {
      const a = [0, 0.48, 0][visor]!,
        e = [0.2, 0.49, 1.17][visor]!,
        r = Math.max((10 * h) / util, (13 * h) / (lateral ? w * 0.55 : w))
      cam.aspect = w / h
      const y = land(13, 32.8) + 1.91
      cam.position.set(13 + sin(a) * r * cos(e), y + r * sin(e), 32.8 + cos(a) * r * cos(e))
      cam.lookAt(13, y, 32.8)
      cam.setViewOffset(w, h, lateral ? w * 0.21 : 0, (h - util) / 2, w, h)
      cam.updateProjectionMatrix()
      cam.updateMatrixWorld()
      return cam
    }
    const id = ativo.id,
      l = locais[id]!
    const ang = [0, 0.79, -0.89][visor]!,
      elev = id === 10 ? 0.82 : visor === 1 ? 1.12 : circuito(id) ? 0.98 : 0.58
    const raio = circuito(id)
      ? 18
      : id === 10
        ? 34
        : id === 0
          ? 12
          : [3, 5, 9, 18, 19].includes(id)
            ? 9
            : 6.6
    const d = raio * 2.22 * Math.max(h / util, h / (lateral ? w * 0.55 : w))
    cam.aspect = w / h
    const y = (id === 0 || id === 2 ? 0 : land(l.x, l.z)) + raio * 0.28
    cam.position.set(
      l.x + sin(ang) * d * cos(elev),
      y + d * sin(elev),
      l.z + cos(ang) * d * cos(elev),
    )
    cam.lookAt(l.x, y, l.z)
    const etapa = 'etapa' in ativo.d ? ativo.d.etapa : 0,
      piso = parque.piso
    const olhar = (a: number, b: number, c: number, x: number, y: number, z: number) => {
      cam.position.set(a, b, c)
      cam.lookAt(x, y, z)
    }
    if (animal(id)) {
      const az = [0, 0.2, -0.43][visor]!,
        el = [0.34, 1.11, 0.19][visor]!
      const r = Math.max(
        ((id === 13 ? 9.3 : 7.8) * h) / util,
        (12.55 * h) / (lateral ? w * 0.55 : w),
      )
      const foco =
        id === 12 ? LAGO + 0.67 : land(l.x, l.z) + (id === 13 ? 1.37 + ativo.d.altura * 1.46 : 1.05)
      const centro = id === 12 ? l.z - 6.36 : l.z
      olhar(
        l.x + sin(az) * r * cos(el),
        foco + r * sin(el),
        centro + cos(az) * r * cos(el),
        l.x,
        foco,
        centro,
      )
    }
    if (id === 0 && visor === 2) olhar(-41, 2.36, 190, -52, 1, 186)
    if (id === 5 && ativo.chegou && visor === 2)
      olhar(
        l.x + 5,
        land(l.x, l.z) + ativo.d.altura * 1.82 + 5.7,
        l.z + 5,
        l.x + 4,
        land(l.x, l.z) + ativo.d.altura * 1.82 + 2,
        l.z - 1,
      )
    if (id === 9 || id === 22) {
      if (etapa === 1) olhar(112, piso + 10, -85, 112, piso + 5, -96)
      if (etapa === 2) olhar(104, piso + 6.5, -96, 102, piso + 2, -102)
      if (etapa === 3) olhar(102.46, piso + 11, -106, 57, land(57, 9) + 12, 6)
      if (etapa === 4) olhar(112, piso + 8, -68, 112, piso + 1, -80)
    }
    if (id === 10) {
      if (visor === 1) olhar(58, land(57, 9) + 26, 11, 82, land(76, 25) + 5, 31)
      if (visor === 2) olhar(101, piso + 16, -88, 70, land(70, 25) + 7, 20)
    }
    if (id === 11 && !ativo.bandeira && visor === 0)
      olhar(l.x, y + 1.5, l.z + d * 0.77, l.x, y, l.z)
    if (id === 11 && ativo.bandeira) {
      const pontos: [number, number][] = [
        [-13, 60],
        [10, -17],
        [13, 26],
      ]
      const p = pontos[ativo.bandeira - 1]!
      if (ativo.bandeira === 1) olhar(p[0], land(...p) + 5, p[1] + 16, p[0], land(...p) + 3, p[1])
      else olhar(p[0] + 20, land(...p) + 19, p[1] + 26, p[0], land(...p) + 7, p[1])
    }
    if (id === 19 && ativo.d.banco) olhar(l.x, y + 1, l.z + 9, l.x, y, l.z - 3)
    cam.setViewOffset(w, h, lateral ? w * 0.21 : 0, (h - util) / 2, w, h)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    return cam
  }
  return { cam, enquadrar }
}
