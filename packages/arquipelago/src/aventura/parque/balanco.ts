import type { Montagem } from './montagem'
import { coral, grupo, mar, mel, verde, volta } from './primitivas'

const { PI, sin } = Math
export function montarBalanco({ parque, encaixar, pontos, formas }: Montagem) {
  const { assento, haste } = formas
  for (const k of [-1, 1])
    for (const j of [-1, 1])
      haste(parque, [78 + 2.6 * k, 0, 37 + 2 * j], [78 + 2.6 * k, 5, 37], 0.16, verde)
  haste(parque, [75, 5, 37], [81, 5, 37], 0.18, mel)
  const balanco = grupo(parque, 78, 5, 37)
  for (const k of [-1, 1]) haste(balanco, [0.72 * k, 0, 0], [0.72 * k, -3.92, 0], 0.055, mar)
  assento(grupo(balanco, 0, -4.45, 0), coral, 1.55)
  const assentoBalanco = encaixar(balanco, 0, -4.23, 0.1)
  pontos.balanco = (f: number) => {
    const a = 0.88 * sin(volta * 4 * f) * sin(PI * f) ** 0.5
    balanco.rotation.x = -a
    return assentoBalanco()
  }
}
