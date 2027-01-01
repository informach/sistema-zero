import zappyArt from './art.generated.json' with { type: 'json' }
import { illustrations as V } from './visual/illustrations.mjs'

/**
 * Artes prontas do Jogo de Treino: a criança começa um jogo sem depender do Pinta. Guardadas
 * UMA vez, aqui; o bloco guarda só `pronta:<id>`. Um nome sem `pronta:` é um desenho do projeto, vindo do Pinta.
 */
export type ReadyArtKind = 'scene' | 'character' | 'object'

export interface ReadyArt {
  id: string
  label: string
  kind: ReadyArtKind
  /** O desenho (miniatura no seletor, peça no jogo, cópia para mudar no Pinta). */
  svg: string
  /** Cenário: o fundo que o motor pinta na tela inteira. */
  background?: string
  /** Cenário escuro: o texto do jogo fica claro. */
  dark?: boolean
}

const svg = (body: string, view = '0 0 40 40') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}">${body}</svg>`

export function adultCat() {
  return svg(
    V.gato({
      cara: 'calma',
      num: '',
      cor: '#B4C0D8',
      som: '#8393B6',
      roupa: '#3F78E8',
      short: '#4A5578',
      tenis: '#FF9150',
      grande: 1,
    }),
    '0 0 300 452',
  )
}

function scene(id: string): ReadyArt {
  const location = V.LUGAR[id]
  const draw = V.CENARIO[id]
  if (!location || !draw) throw new Error('Cenário incompleto no seletor de treino: ' + id)
  const [label, , , background, , floor, dark] = location
  return {
    id,
    label,
    kind: 'scene',
    background,
    dark: !!dark,
    get svg() {
      return svg(draw(1013, 720, floor), '0 0 1013 720')
    },
  }
}
const first = ['feira', 'fazenda', 'espaco', 'mar', 'sala', 'floresta']
export const READY_ART: readonly ReadyArt[] = [
  ...[...first, ...Object.keys(V.LUGAR).filter((key) => !first.includes(key))].map(scene),
  {
    id: 'zappy',
    label: 'Zappy',
    kind: 'character',
    svg: svg(
      `<image href="${zappyArt.dataUrl}" width="40" height="40" preserveAspectRatio="xMidYMid meet"/>`,
    ),
  },
  {
    id: 'robo',
    label: 'Robô',
    kind: 'character',
    svg: svg(V.em(25, 10, 1, V.robo('normal')), '0 0 180 184'),
  },
  {
    id: 'gata',
    label: 'Gata',
    kind: 'character',
    svg: svg(V.gato({ cara: 'alegre', num: '' }), '0 0 300 452'),
  },
  {
    id: 'coruja',
    label: 'Coruja',
    kind: 'character',
    svg: svg(V.em(20, 0, 1, V.coruja('normal')), '0 0 280 314'),
  },
  {
    id: 'maca',
    label: 'Maçã',
    kind: 'object',
    svg: svg(
      '<circle cx="20" cy="23" r="14" fill="#e23b3b"/><circle cx="14" cy="18" r="4" fill="#ff8a8a"/><path d="M20 9c1-4 4-6 8-6-1 4-4 6-8 6z" fill="#2f9e44"/>',
    ),
  },
  {
    id: 'estrela',
    label: 'Estrela',
    kind: 'object',
    svg: svg(
      '<path d="M20 3l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#f4b400" stroke="#b07d00" stroke-width="1.5"/>',
    ),
  },
  {
    id: 'bola',
    label: 'Bola',
    kind: 'object',
    svg: svg(
      '<circle cx="20" cy="20" r="16" fill="#2f6fde"/><path d="M4 20h32M20 4c6 5 6 27 0 32" stroke="#fff" stroke-width="2.5" fill="none"/>',
    ),
  },
  {
    id: 'flor',
    label: 'Flor',
    kind: 'object',
    svg: svg(
      '<circle cx="20" cy="11" r="7" fill="#f472b6"/><circle cx="29" cy="20" r="7" fill="#f472b6"/><circle cx="20" cy="29" r="7" fill="#f472b6"/><circle cx="11" cy="20" r="7" fill="#f472b6"/><circle cx="20" cy="20" r="5" fill="#f4b400"/>',
    ),
  },
  {
    id: 'peixe',
    label: 'Peixe',
    kind: 'object',
    svg: svg(
      '<ellipse cx="18" cy="20" rx="13" ry="9" fill="#f97316"/><path d="M30 20l8-7v14z" fill="#f97316"/><circle cx="12" cy="18" r="2" fill="#1b2340"/>',
    ),
  },
  {
    id: 'moeda',
    label: 'Moeda',
    kind: 'object',
    svg: svg(
      '<circle cx="20" cy="20" r="16" fill="#f4c542" stroke="#a67c00" stroke-width="3"/><text x="20" y="25" font-size="13" text-anchor="middle" font-weight="800" font-family="sans-serif" fill="#5a4200">R$</text>',
    ),
  },
  {
    id: 'bloco',
    label: 'Bloco',
    kind: 'object',
    svg: svg('<rect x="5" y="5" width="30" height="30" rx="5" fill="#4f46e5"/>'),
  },
]

export const readyArtValue = (art: Pick<ReadyArt, 'id'>): string => `pronta:${art.id}`

export function pickup(value: string) {
  return READY_ART.find((art) => readyArtValue(art) === value)?.svg ?? ''
}
