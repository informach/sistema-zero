import type { Montagem } from './montagem'
import { azul, coral, cores, grupo, mar, mel, neve, volta } from './primitivas'

const { cos, sin } = Math
export function montarRoda({ parque, encaixar, pontos, formas }: Montagem) {
  const { caixa, disco, bola, anel, assento, haste } = formas
  // Roda vertical. A rotação oposta de cada cabine mantém o piso horizontal.
  const base = grupo(parque, 57, 0, 4),
    roda = grupo(base, 0, 12)
  disco(base, 0, 0.15, 0, 4, 0.3, azul)
  for (const s of [-1, 1]) {
    for (const k of [-1, 1])
      haste(base, [s * 5, 0, k * 1.05 - 2.82], [0, 12, k * 0.44 - 1.7], 0.32, mar)
    anel(roda, 0, 0, s * 0.88, 10, 0.22, azul)
    anel(roda, 0, 0, s * 0.88, 8.6, 0.14, mel)
    for (let i = 0; i < 12; i++) {
      const a = (i * volta) / 12
      haste(roda, [0, 0, s * 0.88], [10 * sin(a), -10 * cos(a), s * 0.88], 0.105, neve)
      bola(roda, 8.6 * sin(a), -8.6 * cos(a), s * 0.88, 0.31, coral)
    }
  }
  haste(base, [0, 12, -2.17], [0, 12, 2.17], 1.18, mel)
  bola(base, 0, 12, 2.26, 0.75, coral)
  const cabines = Array.from({ length: 12 }, (_, i) => {
    const a = (i * volta) / 12,
      c = cores[i % 6]!,
      p = grupo(roda, 10 * sin(a), -10 * cos(a), 2.42)
    haste(p, [0, 0, -3.32], [0, 0, -0.98], 0.14, mar)
    disco(p, 0, -1, 0, 1.04, 0.68, c, 1.31, 12)
    disco(p, 0, 1.57, 0, 1.34, 0.36, c, 0.92, 12)
    disco(p, 0, 1.38, 0, 1.36, 0.09, neve)
    for (const k of [-1, 1])
      for (const j of [-1, 1]) caixa(p, k * 0.86, 0.29, j * 0.83, 0.095, 2.26, 0.095, mar)
    assento(grupo(p, 0, -1.05, 0), mar)
    return p
  })

  const cabine = encaixar(cabines[0]!, 0, -0.83, 0.1)
  pontos.roda = (f: number) => {
    const a = f * volta
    roda.rotation.z = a
    for (const p of cabines) p.rotation.z = -a
    return cabine()
  }
}
