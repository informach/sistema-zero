import type { AssetPickerBuiltin } from '../../blockly/fields/assetPickerBuiltins'

/**
 * Artes prontas do Jogo de Treino: a criança começa um jogo sem depender do Pinta. Guardadas
 * UMA vez, aqui; o bloco guarda só `pronta:<id>`. O desenho é esquemático de propósito (visual
 * simples ajuda a aprender). Um nome sem `pronta:` é um desenho do projeto, vindo do Pinta.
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

const sceneSvg = (top: string, bottom: string, extra = '') =>
  svg(
    `<rect width="40" height="30" fill="${top}"/><rect y="17" width="40" height="13" fill="${bottom}"/>${extra}`,
    '0 0 40 30',
  )

export const READY_ART: readonly ReadyArt[] = [
  {
    id: 'feira',
    label: 'Feira',
    kind: 'scene',
    background: 'linear-gradient(#cfe8ff 0 58%, #f7e7c6 58%)',
    svg: sceneSvg(
      '#cfe8ff',
      '#f7e7c6',
      '<path d="M0 0h8v5H0zM16 0h8v5h-8zM32 0h8v5h-8z" fill="#e4572e"/>',
    ),
  },
  {
    id: 'fazenda',
    label: 'Fazenda',
    kind: 'scene',
    background: 'linear-gradient(#bfe3ff 0 55%, #8fd17a 55%)',
    svg: sceneSvg('#bfe3ff', '#8fd17a', '<circle cx="32" cy="7" r="4" fill="#ffd34d"/>'),
  },
  {
    id: 'espaco',
    label: 'Espaço',
    kind: 'scene',
    dark: true,
    background:
      'radial-gradient(circle at 80% 20%, #ffffff 0 2px, transparent 3px), radial-gradient(circle at 20% 35%, #ffffff 0 1px, transparent 2px), linear-gradient(#1d2b52, #0f1733)',
    svg: sceneSvg(
      '#1d2b52',
      '#0f1733',
      '<circle cx="8" cy="6" r="1" fill="#fff"/><circle cx="30" cy="10" r="1.4" fill="#fff"/><circle cx="20" cy="4" r="0.8" fill="#fff"/>',
    ),
  },
  {
    id: 'mar',
    label: 'Fundo do mar',
    kind: 'scene',
    background: 'linear-gradient(#bde6ff 0 30%, #3aa0d8 30%, #1d5f9e)',
    svg: sceneSvg('#3aa0d8', '#1d5f9e', '<rect width="40" height="8" fill="#bde6ff"/>'),
  },
  {
    id: 'sala',
    label: 'Sala de aula',
    kind: 'scene',
    background: 'linear-gradient(#f4efe3 0 62%, #c79a6b 62%)',
    svg: sceneSvg(
      '#f4efe3',
      '#c79a6b',
      '<rect x="8" y="4" width="24" height="10" fill="#2f5d50"/>',
    ),
  },
  {
    id: 'floresta',
    label: 'Floresta',
    kind: 'scene',
    background: 'linear-gradient(#d9f2d0 0 50%, #4f9d5d 50%, #2f6b3c)',
    svg: sceneSvg(
      '#d9f2d0',
      '#4f9d5d',
      '<path d="M8 17l5-10 5 10zM24 17l5-12 5 12z" fill="#2f6b3c"/>',
    ),
  },
  {
    id: 'zappy',
    label: 'Zappy',
    kind: 'character',
    svg: svg(
      '<circle cx="20" cy="20" r="20" fill="#4f46e5"/><text x="20" y="27" font-size="20" text-anchor="middle" font-weight="800" font-family="sans-serif" fill="#fff">Z</text>',
    ),
  },
  {
    id: 'robo',
    label: 'Robô',
    kind: 'character',
    svg: svg(
      '<rect x="6" y="9" width="28" height="24" rx="7" fill="#55607f"/><circle cx="15" cy="20" r="3.5" fill="#fff"/><circle cx="25" cy="20" r="3.5" fill="#fff"/><path d="M20 3v6" stroke="#55607f" stroke-width="3"/>',
    ),
  },
  {
    id: 'gata',
    label: 'Gata',
    kind: 'character',
    svg: svg(
      '<path d="M8 14l4-10 6 7h4l6-7 4 10v12a12 12 0 0 1-24 0z" fill="#f4b400"/><circle cx="15" cy="21" r="2.5" fill="#1b2340"/><circle cx="25" cy="21" r="2.5" fill="#1b2340"/>',
    ),
  },
  {
    id: 'coruja',
    label: 'Coruja',
    kind: 'character',
    svg: svg(
      '<ellipse cx="20" cy="22" rx="15" ry="16" fill="#8d5a2b"/><circle cx="14" cy="18" r="6" fill="#fff"/><circle cx="26" cy="18" r="6" fill="#fff"/><circle cx="14" cy="18" r="2.5" fill="#1b2340"/><circle cx="26" cy="18" r="2.5" fill="#1b2340"/>',
    ),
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

/** As artes prontas de um tipo, no formato do seletor de imagem. */
export function readyArtBuiltins(kind: ReadyArtKind): AssetPickerBuiltin[] {
  return READY_ART.filter((art) => art.kind === kind).map((art) => ({
    value: readyArtValue(art),
    label: art.label,
    svg: art.svg,
  }))
}
