import { CatmullRomCurve3, Vector3 } from 'three'
import { sorteio } from './sementes'

export interface Ramal {
  pontos: readonly (readonly [number, number])[]
  largura?: number
}

export function amostrar({ pontos }: Ramal) {
  const curva = new CatmullRomCurve3(pontos.map(([x, z]) => new Vector3(x, 0, z)))
  let comprimento = 0
  for (let j = 1; j < pontos.length; j++) {
    const [x, z] = pontos[j]!
    const [a, b] = pontos[j - 1]!
    comprimento += Math.hypot(x - a, z - b)
  }
  return curva.getSpacedPoints(Math.max(8, Math.round(comprimento / 1.6)))
}

// Pintar as três camadas de todas as vias em conjunto para unir as
// bifurcações sem uma borda cruzando o caminho principal.
export function pintarCaminhos(
  q: CanvasRenderingContext2D,
  vias: { pontos: Vector3[]; largura: number }[],
  originais: number,
  ilha: ReturnType<typeof sorteio>,
) {
  q.lineCap = q.lineJoin = 'round'
  for (const [j, cor] of ['#d2d759', '#e9b75e', '#ffd98d'].entries()) {
    q.strokeStyle = cor
    for (const { pontos, largura } of vias) {
      q.beginPath()
      for (const a of pontos) q.lineTo(a.x, a.z)
      q.lineWidth = largura - j * (largura < 4 ? 0.26 : 0.52)
      q.stroke()
    }
  }
  // O sorteio da vegetação original depende da sequência da areia.
  const extra = sorteio('faisca')
  for (const [indice, { pontos, largura }] of vias.entries()) {
    const { between, pick } = indice < originais ? ilha : extra
    const raio = largura < 4 ? largura * 0.3 : 1.9
    for (const a of pontos)
      for (let j = 0; j < 5; j++) {
        const x = a.x + between(-raio, raio)
        const z = a.z + between(-raio, raio)
        q.beginPath()
        q.ellipse(x, z, between(0.06, 0.19), between(0.04, 0.14), 0, 0, Math.PI * 2)
        q.fillStyle = pick(['#fff1b2', '#edbd72'])
        q.fill()
      }
  }
}
