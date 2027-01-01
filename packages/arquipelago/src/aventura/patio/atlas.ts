import { catalogarAventura } from '../ilhas/distritos'
import { locaisDaAventura } from '../ilhas/geografia'
import { x as mx, z as mz, pe, pouso } from './mirante'
import { trilha } from './terreno'

// Acrescentar no fim, sem mudar os índices usados pelas missões nem a
// distribuição de objetos sorteados no terreno original.
const [x, z] = trilha[trilha.length - 1]!
const locais = [locaisDaAventura[0]!.slice(), locaisDaAventura[1]!]
locais[0]![16] = ['Pátio do Sol', x, z + 3, 'sun']
export const atlas = { locais, destino: catalogarAventura(locais) }

// O retorno acompanha a lateral das salas e se junta à trilha antes do arco.
const lateral = pouso.x
export const ramais = [
  { pontos: trilha },
  {
    largura: 2.3,
    pontos: [
      [mx, pe + 1],
      [lateral, pe + 1],
    ],
  },
  {
    largura: 2.9,
    pontos: [
      [lateral, mz],
      [lateral, pe + 1],
      [lateral, -144],
      [lateral - 0.5, -138],
      [lateral - 3, -135],
      [lateral - 9, -134],
      [x, -135.5],
    ],
  },
] as const
