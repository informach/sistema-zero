import * as T from 'three'
import { percorrerEscorregador, rampa } from '../escorregador'
import type { Montagem } from './montagem'
import { azul, coral, mel, verde } from './primitivas'

const V = T.Vector3
export function montarToboga({ parque, volume, pontos, formas }: Montagem) {
  const { peca, caixa, haste } = formas
  // A escada lateral tem vãos livres entre os apoios. O corrimão acaba
  // antes do patamar para deixar a curva à direita totalmente aberta.
  for (const lado of [-1, 1]) {
    const x = 90.8 + lado * 0.81
    for (let i = 0; i <= 30; i += 5) {
      const z = 33.25 - 0.35 * i
      const y = 4.125 * Math.min(1, (i + 1) / 30)
      haste(parque, [x, 0, z], [x, y + 0.87, z], 0.077, verde)
      volume(x, z, 0.154, 0.154, y + 0.87)
      if (i < 30) {
        const fim = 4.125 * Math.min(1, (i + 6) / 30)
        haste(parque, [x, y + 0.87, z], [x, fim + 0.87, z - 1.75], 0.078, verde)
        volume(x, z - 0.875, 0.156, 1.75, fim + 0.94, y + 0.78)
      }
    }
  }
  caixa(parque, 93, 4, 22, 2.6, 0.25, 2.7, mel)
  for (let i = 1; i < 12; i++)
    caixa(parque, 93, (i * 4.125) / 12 - 0.08, 19.86 + i * 0.105, 2, 0.16, 0.38, azul)
  for (const k of [-1, 1]) {
    haste(parque, [93 + k, 0, 19.75], [93 + k, 5, 21], 0.12, verde)
    haste(parque, [93 + k, 0, 23], [93 + k, 5, 23], 0.12, verde)
    if (k > 0) haste(parque, [93 + k, 5, 21], [93 + k, 5, 23], 0.12, verde)
  }
  for (let i = 0; i < 28; i++) {
    const a = rampa(i / 28),
      b = rampa((i + 1) / 28)
    const y = (a[1] + b[1]) / 2
    volume(93, (a[2] + b[2]) / 2, 2, b[2] - a[2], y + 0.07, y - 0.07)
    for (const k of [-1, 1]) volume(93 + k, (a[2] + b[2]) / 2, 0.3, b[2] - a[2], y + 0.3, y - 0.05)
    const q = new T.Quaternion().setFromAxisAngle(
      new V(1, 0, 0),
      Math.atan2(a[1] - b[1], b[2] - a[2]),
    )
    peca(
      parque,
      new T.BoxGeometry(2, 0.14, Math.hypot(a[1] - b[1], b[2] - a[2]) + 0.04),
      mel,
      93,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      q,
    )
    for (const k of [-1, 1])
      haste(parque, [93 + k, a[1] + 0.12, a[2]], [93 + k, b[1] + 0.12, b[2]], 0.18, coral)
  }
  pontos.toboga = percorrerEscorregador
}
