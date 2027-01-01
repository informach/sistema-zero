import { montarLona } from '../pulaPula'
import type { Montagem } from './montagem'
import { cores, mar, roxo, volta } from './primitivas'

const { cos, sin } = Math
export function montarTrampolim({ parque, volume, pontos, formas }: Montagem) {
  const { disco, bola } = formas
  disco(parque, 49, 0.24, 41, 4, 0.46, roxo)
  disco(parque, 49, 0.48, 41, 3.61, 0.035, mar)
  for (let i = 2; i <= 22; i++) {
    volume(
      49 + 3.8 * cos((i * volta) / 24),
      41 + 3.8 * sin((i * volta) / 24),
      1.1,
      1.1,
      1.58,
      0.42,
      0,
      true,
    )
    bola(
      parque,
      49 + 3.8 * cos((i * volta) / 24),
      1,
      41 + 3.8 * sin((i * volta) / 24),
      0.58,
      cores[i % 6]!,
    )
  }
  pontos.pulo = montarLona(parque)
}
