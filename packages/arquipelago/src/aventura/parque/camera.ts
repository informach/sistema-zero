import type * as T from 'three'
import type { Brinquedo } from '../passeios'

const { cos, sin } = Math
export function enquadrarPasseio(
  id: Brinquedo,
  cam: T.PerspectiveCamera,
  fixa: boolean,
  x: number,
  y: number,
  z: number,
  a: number,
  giro: number,
  altura: number,
) {
  // Na vista fixa, a distância precisa acomodar os dois eixos do trajeto.
  // A margem vertical mantém o passageiro entre a barra superior e os controles.
  if (fixa) {
    const [cx, cy, cz, dx, dy, dz] = vistas[id]
    const escala = Math.min(2.12, Math.max(1, 0.92 / cam.aspect))
    cam.position.set(cx + dx * escala, cy + dy * escala, cz + dz * escala)
    cam.lookAt(cx, cy, cz)
  } else {
    const [dx, dy, dz] = cameraDoVeiculo(id, a)
    if (id === 'pulo') {
      cam.position.set(
        x + 2.5 * cos(giro) + 8.7 * sin(giro),
        4.9 + altura,
        z + 8.7 * cos(giro) - 2.5 * sin(giro),
      )
      cam.lookAt(x, 2.35 + 0.28 * y, z)
      return
    }
    const trilho = id === 'trem' || id === 'montanha'
    const adiante = trilho ? Math.min(2.7, cam.aspect * 2.6) : 0
    cam.position.set(
      x + dx * cos(giro) + dz * sin(giro),
      y + Math.max(1.35, dy + altura + (id === 'trem' ? Math.max(0, 1 - cam.aspect) * 3 : 0)),
      z + dz * cos(giro) - dx * sin(giro),
    )
    cam.lookAt(x + adiante * sin(a + giro), y + 0.94, z + adiante * cos(a + giro))
  }
}

const vistas: Record<Brinquedo, [number, number, number, number, number, number]> = {
  roda: [57, 12, 6.42, 0, 0, 44],
  baloes: [49, 3, 23, 0, 5, 18],
  carrossel: [76, 2.6, 17, 0, 14, 14],
  montanha: [89, 5, -4, 0, 25, 38],
  trem: [72, 1, 19, 0, 172, 1],
  balanco: [78, 2, 37, 0, 5, 14],
  toboga: [93, 2, 26, 23, 7, -6],
  pulo: [49, 3, 41, 0, 6, 14],
  barco: [94, 1, 43, 0, 12, 17],
}

function cameraDoVeiculo(id: Brinquedo, a: number): [number, number, number] {
  switch (id) {
    case 'roda':
      return [1.3, 2, 6.8]
    case 'balanco':
      return [1.6, 3.4, 8.2]
    case 'toboga':
      return [-6.4, 2.5, -3.2]
    case 'baloes':
      return [6 * sin(a), 1.48, 6 * cos(a)]
    case 'carrossel':
    case 'barco':
      return [-7.2 * cos(a), 3.4, 7.2 * sin(a)]
    case 'montanha':
      return [-5.6 * sin(a), 3.9, -5.6 * cos(a)]
    case 'trem':
      return [-7 * sin(a), 5.1, -7 * cos(a)]
    default:
      return [0, 3.4, 7.2]
  }
}
