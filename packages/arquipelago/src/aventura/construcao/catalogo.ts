import type { Estado } from '../contratos'
export type Casa = Estado['houses'][number]
export type Movel = Casa['decor'][number][0]
export const furniture = {
  bed: [1.56, 'Cama'],
  desk: [1.38, 'Mesa'],
  sofa: [1.47, 'Sofá'],
  chair: [1.3, 'Poltrona'],
  bear: [0.86, 'Ursinho'],
  stool: [0.74, 'Banco'],
  floorlamp: [2.04, 'Luminária'],
  pot: [0.94, 'Vaso'],
  flowers: [0.65, 'Floreira'],
  bush: [1.16, 'Arbusto'],
  bench: [1.05, 'Banco'],
  sakura: [6, 'Cerejeira'],
  orchard: [4, 'Laranjeira'],
  post: [2.86, 'Luz'],
  parasol: [3.4, 'Guarda-sol'],
  tent: [2.7, 'Barraca'],
  mush: [1.1, 'Cogumelo'],
  rodaVento: [2.8, 'Cata-vento do Moinho'],
} as const satisfies Record<Movel, readonly [number, string]>
const ids = Object.keys(furniture) as Movel[]
export const roofs: [string, string, string][] = [
  ['#ef5338', '#ae3223', '#ffe29b'],
  ['#129d99', '#086672', '#fff2c2'],
  ['#9262df', '#653ca1', '#ffe8dd'],
  ['#196bd7', '#10479f', '#f6faff'],
]
export const ehMovel = (id: string): id is Movel => Object.hasOwn(furniture, id)
export const catalogue: [string, string, string][][] = [
  [
    ['room', 'Cômodo', 'square-plus'],
    ['oficinaLote', 'Oficina 8 × 12', 'hammer'],
    ['estufaLote', 'Estufa 8 × 12', 'sprout'],
    ['wall', 'Parede', 'panel-top'],
    ['porta', 'Porta', 'door-open'],
    ['janela-grande', 'Janela', 'grid-3x3'],
    ['erase', 'Apagar', 'trash-2'],
  ],
  [
    ['paint', 'Cor da casa', 'palette'],
    ['tabua', 'Madeira', 'panels-top-left'],
    ['ladrilho', 'Ladrilho', 'grid-3x3'],
    ['azulejo', 'Azulejo', 'grid-3x3'],
  ],
  ids
    .slice(0, 8)
    .map((id, j): [string, string, string] => [
      id,
      furniture[id][1],
      ['bed', 'table', 'sofa', 'armchair', 'rabbit', 'armchair', 'lightbulb', 'flower-2'][j]!,
    ]),
  [
    ['fence', 'Cerca', 'fence'],
    ['path', 'Caminho', 'route'],
    ...ids
      .slice(8)
      .map((id, j): [string, string, string] => [
        id,
        furniture[id][1],
        [
          'flower-2',
          'leaf',
          'armchair',
          'flower-2',
          'apple',
          'lightbulb',
          'umbrella',
          'tent',
          'sprout',
          'wind',
        ][j]!,
      ]),
  ],
]
