import * as T from 'three'
import { cavalinhos } from './exploracao'
import type { Montagem } from './montagem'
import { coral, cores, grupo, mar, mel, neve, volta } from './primitivas'

const { PI, cos, sin } = Math
export function montarCarrossel({ parque, encaixar, pontos, formas }: Montagem) {
  const { peca, caixa, disco, bola, haste } = formas
  // Cavalinhos com selas, crina e rédeas.
  const carrossel = grupo(parque, 76, 0, 17)
  disco(carrossel, 0, 0.27, 0, 6, 0.52, coral)
  disco(carrossel, 0, 0.56, 0, 5.86, 0.09, neve)
  const cobertura = grupo(carrossel)
  disco(cobertura, 0, 3, 0, 0.75, 5, mel)
  for (let i = 0; i < 16; i++) {
    peca(
      cobertura,
      new T.CylinderGeometry(0.22, 6.4, 2.5, 4, 1, true, (i * volta) / 16, volta / 16),
      i % 2 ? coral : neve,
      0,
      6.36,
      0,
    )
    bola(cobertura, 6.1 * sin((i * volta) / 16), 5.02, 6.1 * cos((i * volta) / 16), 0.21, mel)
  }
  bola(cobertura, 0, 7.9, 0, 0.45, mel)
  const cavalos = cavalinhos.map(({ a, x, z }, i) => {
    const c = cores[i]!
    const p = grupo(carrossel, x - 76, 0, z - 17)
    p.rotation.y = a + PI / 2
    disco(
      cobertura,
      4.4 * sin(a) + 0.79 * cos(a),
      3.25,
      4.4 * cos(a) - 0.79 * sin(a),
      0.068,
      5.38,
      mel,
    )
    caixa(p, 0, 0.72, 0, 0.61, 0.64, 1.48, neve)
    caixa(p, 0, 1.08, 0, 0.64, 0.19, 0.81, c)
    caixa(p, 0, 1.21, 0.72, 0.52, 1, 0.48, neve)
    caixa(p, 0, 1.69, 0.94, 0.56, 0.54, 0.9, neve)
    // Rédeas abaixo do rosto. A peça antiga atravessava a cabeça durante a volta.
    for (const lado of [-1, 1])
      haste(p, [lado * 0.19, 1.46, 0.18], [lado * 0.24, 1.64, 0.82], 0.043, c)
    for (const s of [-1, 1]) {
      bola(p, s * 0.283, 1.76, 1.07, 0.07, mar)
      disco(p, s * 0.19, 2, 0.82, 0.105, 0.28, neve, 0.02, 6)
      for (const j of [-1, 1])
        haste(p, [s * 0.25, 0.58, 0.51 * j], [s * 0.28, 0.04, 0.74 * j], 0.105, neve)
    }
    return p
  })
  const selas = cavalos.map((c) => encaixar(c, 0, 1.15, -0.16))
  pontos.carrossel = (f: number, indice: number = 0) => {
    const a = f * volta * 2
    carrossel.rotation.y = a
    cavalos.forEach((o, i) => {
      o.position.y = 0.76 + 0.24 * (1 - cos(a * 3 + i * PI))
    })
    const sela = selas[indice]
    if (!sela) throw RangeError('Assento inválido no carrossel')
    return sela()
  }
  return cobertura
}
