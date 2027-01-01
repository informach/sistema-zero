import type { Lado, Suporte } from '@sistemazero/arquipelago-contracts/recanto'
import type { Ponto } from '../contratos'

// O índice 16 pertence ao Pátio. A posição do recanto nunca depende do seu carregamento.
export const pontoDoRecanto = 17
export const nomeDoRecanto = 'Recanto do Mirante'
export const encontro = { x: -147.65, z: -85.7 } as const
export const chegada = { x: -149.7, z: -86.1 } as const
export const alcanceDaConversa = 3.5

// Os dois encontros com a estrada acompanham a curva Mirante–Moinho.
// O caminho secundário abre dois acessos e mantém a estrada original de passagem.
export const ramalDoRecanto = {
  largura: 4.15,
  pontos: [
    [-158, -94],
    [-154.7, -94],
    [-151.1, -91],
    [-149.65, -86],
    [-151.1, -81.5],
    [-156, -77.1],
    [-162.9, -75],
  ],
} as const
export const recuo = {
  largura: 3.55,
  pontos: [
    [-149.65, -86],
    [-147.2, -85.9],
    [-145.4, -86.3],
  ],
} as const

const x0 = -168,
  x1 = -138,
  z0 = -100,
  z1 = -69
export function reservaDoRecanto(x: number, z: number, raio = 0) {
  return x > x0 - raio && x < x1 + raio && z > z0 - raio && z < z1 + raio
}

export const ganchos = {
  curva: { x: -153.5, z: -92.25, rumo: 0.88, rotulo: 'Estrela da curva', icone: 'star' },
  retorno: { x: -155.9, z: -79.55, rumo: -0.8, rotulo: 'Seta de volta', icone: 'undo-2' },
  recuo: { x: -146.2, z: -88.2, rumo: 0.1, rotulo: 'Círculo do encontro', icone: 'circle' },
  sombra: { x: -142.8, z: -82.85, rumo: 0.63, rotulo: 'Folha da sombra', icone: 'leaf' },
} as const satisfies Record<Suporte, Ponto & { rumo: number; rotulo: string; icone: string }>

export const vistasDoRecanto = {
  mirante: { x: -157.3, z: -97.1, icone: 'mountain', rotulo: 'Chegada do Mirante' },
  moinho: { x: -163.8, z: -71.9, icone: 'wind', rotulo: 'Chegada do Moinho' },
} as const satisfies Record<Lado, Ponto & { icone: string; rotulo: string }>

export const patrulha = [encontro, { x: -146.9, z: -84.15 }, { x: -145.25, z: -84.7 }] as const
