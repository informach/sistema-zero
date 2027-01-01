import type { objetosDaIlha } from '../ilhas/objetos'
import { liberarDecoracao } from '../ilhas/reserva'
import type { Colisao, Espaco } from './tipos'
export const piso = 9.25,
  largura = 1.204,
  fundo = 1.454,
  alto = 0.634
export const trilha = [
  [-92, -76],
  [-92, -101],
  [-84, -120],
  [-87.05, -139.3],
] as const
export function nivelar(x: number, z: number, h: number) {
  const t = Math.max(0, Math.abs(x + 86) - 24, Math.abs(z + 161) - 27) / 7
  return t >= 1 ? h : piso + (h - piso) * t * t * (3 - 2 * t)
}
export function reservado(x: number, z: number, r: number) {
  if (Math.hypot(Math.max(0, Math.abs(x + 86) - 24), Math.max(0, Math.abs(z + 161) - 27)) <= r)
    return true
  for (let i = 1; i < trilha.length; i++) {
    const [a, b] = trilha[i - 1]!,
      [c, d] = trilha[i]!,
      dx = c - a,
      dz = d - b
    const t = Math.min(1, Math.max(0, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)))
    if (Math.hypot(x - a - t * dx, z - b - t * dz) <= 3.2 + r) return true
  }
  return false
}
// Só depois do sorteio da ilha inteira. Não modificar a sequência de candidatos.
export function reservar(
  { batch, shadows, put }: Pick<ReturnType<typeof objetosDaIlha>, 'batch' | 'shadows' | 'put'>,
  { world, solids }: Pick<Colisao, 'world' | 'solids'>,
  navegante: Espaco['navegante'],
) {
  // As fileiras fixas do Pomar permanecem ao lado do acesso ao Pátio.
  liberarDecoracao(
    { batch, shadows },
    { world, solids },
    navegante,
    reservado,
    (id, x, z) => id === 'orchard' && z >= -97 && z <= -76 && x >= -113 && x <= -89,
  )

  // Bordas do ramal e da bifurcação. As mesmas espécies da Faísca, em
  // lotes já existentes e sem novos obstáculos ou sorteios da ilha.
  for (const [x, z, lado] of [
    [-96, -99, -1],
    [-87.7, -101, 1],
    [-84, -110, 1],
    [-91.5, -112, -1],
    [-80.3, -119, 1],
    [-87.8, -122, -1],
    [-81.6, -128, 1],
    [-90, -131, -1],
    [-91, -137, -1],
    [-82, -137, 1],
    [-77, -131, 1],
    [-70, -136, -1],
    [-62, -132, 1],
  ] as const) {
    put('bush', x + lado * 0.7, z, 1.05, x)
    put('daisy', x, z + 0.54, 0.6, z)
    put('tulip', x + lado * 0.5, z + 1.1, 0.65, x)
    put('grass', x, z - 0.74, 0.43, z)
  }
}
