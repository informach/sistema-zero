/**
 * Artes prontas da Cena Viva: os personagens e cenários do palco desenhado na proposta (prancha
 * P1; a floresta e a noite com as duas cores das miniaturas da fileira de cenas), para a criança montar a primeira cena antes de ter desenhos próprios. Ficam UMA vez aqui;
 * o projeto guarda só `pronta:<id>`. Os desenhos da criança vêm do Pinta (personagens) e do Pinta
 * Cenários (cenários) pelo "Trazer do Pinta", como no resto do Estúdio. O desenho é esquemático de
 * propósito: o mesmo traço do protótipo fotografado.
 *
 * Módulo puro: o catálogo do servidor e o motor do palco importam sem o editor.
 */

export type CenaReadyKind = 'character' | 'scene'

export interface CenaReadyArt {
  id: string
  /** O valor gravado nos blocos e nos dados do palco. */
  value: `pronta:${string}`
  /** O nome que o adulto lê e que a voz diz. */
  label: string
  kind: CenaReadyKind
  /** O desenho completo (miniatura e figura do palco). */
  svg: string
  /**
   * O desenho 2 de um personagem (o bloco "trocar desenho"): quase igual ao 1, com uma mudança
   * pequena que dá ideia de movimento, como o guia pede ("imagens quase iguais").
   */
  svg2?: string
}

const character = (body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="-40 -40 80 80">${body}</svg>`

const scene = (sky: string, ground: string, extra = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="1180" height="600" viewBox="0 0 1180 600"><rect width="1180" height="600" fill="${sky}"/><rect y="400" width="1180" height="200" fill="${ground}"/>${extra}</svg>`

const CAT =
  '<circle cx="0" cy="6" r="30" fill="#ffb347"/><path d="M-26-10l6-26 16 16M26-10l-6-26-16 16" fill="#ffb347"/><circle cx="-10" cy="2" r="5" fill="#0f1a33"/><circle cx="10" cy="2" r="5" fill="#0f1a33"/><path d="M-6 16q6 6 12 0" stroke="#0f1a33" stroke-width="3" fill="none"/>'
const FISH =
  '<g transform="scale(0.9)"><path d="M-34 0c12-18 40-18 50 0-10 18-38 18-50 0z" fill="#4fc3f7"/><path d="M16 0l16-14v28z" fill="#4fc3f7"/><circle cx="-18" cy="-3" r="4" fill="#0f1a33"/></g>'
const STAR =
  '<g transform="scale(0.9)"><path d="M0-30l8.7 17.6 19.5 2.8-14.1 13.7 3.3 19.4L0 14.4l-17.4 9.1 3.3-19.4L-28.2-9.6l19.5-2.8z" fill="#ffd34d" stroke="#e0a800" stroke-width="2"/></g>'
const LAMP =
  '<path d="M-14 8a20 20 0 1 1 28 0v10h-28z" fill="#ffe680" stroke="#e0a800" stroke-width="2"/><rect x="-12" y="20" width="24" height="12" rx="3" fill="#8a97ab"/>'

// O desenho 2 de cada personagem pronto: o gato pisca, o peixe vira a cauda, a estrela gira e a
// lâmpada brilha.
const CAT_2 =
  '<circle cx="0" cy="6" r="30" fill="#ffb347"/><path d="M-26-10l6-26 16 16M26-10l-6-26-16 16" fill="#ffb347"/><path d="M-15 2h10M5 2h10" stroke="#0f1a33" stroke-width="3" stroke-linecap="round"/><path d="M-6 16q6 6 12 0" stroke="#0f1a33" stroke-width="3" fill="none"/>'
const FISH_2 =
  '<g transform="scale(0.9)"><path d="M-34 0c12-18 40-18 50 0-10 18-38 18-50 0z" fill="#4fc3f7"/><path d="M16 0l18-4-6 22z" fill="#4fc3f7"/><circle cx="-18" cy="-3" r="4" fill="#0f1a33"/></g>'
const STAR_2 = `<g transform="rotate(36)">${STAR}</g>`
const LAMP_2 = `${LAMP}<path d="M-30-6h-8M30-6h8M0-34v-6M-22-26l-6-6M22-26l6-6" stroke="#ffd34d" stroke-width="4" stroke-linecap="round"/>`

export const CENA_READY_ART: readonly CenaReadyArt[] = [
  {
    id: 'gato',
    value: 'pronta:gato',
    label: 'gato',
    kind: 'character',
    svg: character(CAT),
    svg2: character(CAT_2),
  },
  {
    id: 'peixe',
    value: 'pronta:peixe',
    label: 'peixe',
    kind: 'character',
    svg: character(FISH),
    svg2: character(FISH_2),
  },
  {
    id: 'estrela',
    value: 'pronta:estrela',
    label: 'estrela',
    kind: 'character',
    svg: character(STAR),
    svg2: character(STAR_2),
  },
  {
    id: 'lampada',
    value: 'pronta:lampada',
    label: 'lâmpada',
    kind: 'character',
    svg: character(LAMP),
    svg2: character(LAMP_2),
  },
  {
    id: 'praia',
    value: 'pronta:praia',
    label: 'praia',
    kind: 'scene',
    svg: scene(
      '#9fdcff',
      '#f4d58d',
      '<circle cx="1040" cy="90" r="46" fill="#ffd34d"/><path d="M0 400q150-30 300 0t300 0 300 0 280 0v20H0z" fill="#4fb3e8" opacity=".6"/>',
    ),
  },
  {
    id: 'floresta',
    value: 'pronta:floresta',
    label: 'floresta',
    kind: 'scene',
    svg: scene('#bde5a8', '#3f8f4a'),
  },
  {
    id: 'noite',
    value: 'pronta:noite',
    label: 'noite',
    kind: 'scene',
    svg: scene('#253a73', '#3b4d7a'),
  },
]

const BY_VALUE = new Map(CENA_READY_ART.map((art) => [art.value, art]))

export function cenaReadyArt(value: string): CenaReadyArt | undefined {
  return BY_VALUE.get(value as CenaReadyArt['value'])
}

export function cenaReadyArtOfKind(kind: CenaReadyKind): readonly CenaReadyArt[] {
  return CENA_READY_ART.filter((art) => art.kind === kind)
}

export function svgDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}
