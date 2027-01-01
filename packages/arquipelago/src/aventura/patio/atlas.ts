import { catalogar } from '../ilhas/distritos'
import { sites } from '../ilhas/geografia'
import { x as mx, z as mz, pe, pouso } from './mirante'
import { trilha } from './terreno'

// Acrescentar no fim, sem mudar os índices usados pelas missões nem a
// distribuição de objetos sorteados no terreno original.
const [x, z] = trilha[trilha.length - 1]!
const locais: typeof sites = [[...sites[0]!, ['Pátio do Sol', x, z + 3, 'sun']], sites[1]!]
export const atlas = { locais, destino: catalogar(locais) }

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
