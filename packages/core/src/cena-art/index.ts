/**
 * Artes prontas da Cena Viva e do quadro da Faísca no Pensa: os personagens e cenários do palco
 * desenhado na proposta (prancha P1; a floresta e a noite com as duas cores das miniaturas da
 * fileira de cenas), para a criança montar a primeira cena antes de ter desenhos próprios.
 *
 * Ficam UMA vez aqui (desde 15/12/2026, proposta "Pensa Faísca"): o Estúdio
 * (`studio/src/official-extensions/cena-viva/art.ts` reexporta) e o Pensa (a figura posta num
 * lugar do quadro) desenham a mesma figura, e o plano da criança vira cena com o mesmo
 * `pronta:<id>`. O projeto e o quadro guardam só o id. Os desenhos da criança vêm do Pinta.
 * O desenho é esquemático de propósito: o mesmo traço do protótipo fotografado.
 *
 * Módulo puro, sem dependências: o catálogo do servidor, o motor do palco e o navegador importam.
 */

export { characterPlacement } from './characterPlacement'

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

// Nos dois desenhos, o grupo "cara" contém só os traços que o palco 2D substitui.
const INK = '#0f1a33'

// Os personagens olham para a DIREITA (16/12/2026, pedido dela: "olhos para o lado"): o olhar, o
// focinho e a boca puxados para um lado, o peixe virado e o foguete inclinado. Assim o bloco Virar
// (o espelho do palco) faz cada um olhar para o outro lado; de frente e simétricos, nada mudava.

const CAT =
  '<circle cx="0" cy="6" r="30" fill="#ffb347"/><path d="M-26-10l6-26 16 16M26-10l-6-26-16 16" fill="#ffb347"/><g id="cara"><circle cx="-3" cy="2" r="5" fill="#0f1a33"/><circle cx="16" cy="2" r="5" fill="#0f1a33"/><path d="M2 16q6 6 12 0" stroke="#0f1a33" stroke-width="3" fill="none"/></g>'
const FISH =
  '<g transform="scale(-0.9 0.9)"><path d="M-34 0c12-18 40-18 50 0-10 18-38 18-50 0z" fill="#4fc3f7"/><path d="M16 0l16-14v28z" fill="#4fc3f7"/><g id="cara"><circle cx="-18" cy="-3" r="4" fill="#0f1a33"/></g></g>'
const STAR =
  '<g transform="scale(0.9)"><path d="M0-30l8.7 17.6 19.5 2.8-14.1 13.7 3.3 19.4L0 14.4l-17.4 9.1 3.3-19.4L-28.2-9.6l19.5-2.8z" fill="#ffd34d" stroke="#e0a800" stroke-width="2"/><g id="cara"><circle cx="1" cy="-1" r="3" fill="#0f1a33"/><circle cx="10" cy="-1" r="3" fill="#0f1a33"/></g></g>'
const LAMP =
  '<path d="M-14 8a20 20 0 1 1 28 0v10h-28z" fill="#ffe680" stroke="#e0a800" stroke-width="2"/><rect x="-12" y="20" width="24" height="12" rx="3" fill="#8a97ab"/><g id="cara"><circle cx="1" cy="-8" r="3.5" fill="#0f1a33"/><circle cx="11" cy="-8" r="3.5" fill="#0f1a33"/></g>'

// O desenho 2 de cada personagem pronto: o gato pisca, o peixe vira a cauda, a estrela gira e a
// lâmpada brilha.
const CAT_2 =
  '<circle cx="0" cy="6" r="30" fill="#ffb347"/><path d="M-26-10l6-26 16 16M26-10l-6-26-16 16" fill="#ffb347"/><g id="cara"><path d="M-8 2h10M11 2h10" stroke="#0f1a33" stroke-width="3" stroke-linecap="round"/><path d="M2 16q6 6 12 0" stroke="#0f1a33" stroke-width="3" fill="none"/></g>'
const FISH_2 =
  '<g transform="scale(-0.9 0.9)"><path d="M-34 0c12-18 40-18 50 0-10 18-38 18-50 0z" fill="#4fc3f7"/><path d="M16 0l18-4-6 22z" fill="#4fc3f7"/><g id="cara"><circle cx="-18" cy="-3" r="4" fill="#0f1a33"/></g></g>'
const STAR_2 = `<g transform="rotate(36)">${STAR}</g>`
const LAMP_2 = `${LAMP}<path d="M-30-6h-8M30-6h8M0-34v-6M-22-26l-6-6M22-26l6-6" stroke="#ffd34d" stroke-width="4" stroke-linecap="round"/>`

// As figuras da proposta do Pensa Faísca (15/12/2026), no mesmo traço. O desenho 2: o sapo estica
// as pernas (pulo), o cachorro põe a língua para fora, o pássaro levanta a asa, o robô acende a
// antena e o foguete solta o fogo.
const FROG_BODY = `<ellipse cx="0" cy="10" rx="32" ry="22" fill="#5cc35c"/><circle cx="-14" cy="-12" r="11" fill="#5cc35c"/><circle cx="14" cy="-12" r="11" fill="#5cc35c"/><g id="cara"><circle cx="-9" cy="-13" r="4.5" fill="${INK}"/><circle cx="19" cy="-13" r="4.5" fill="${INK}"/><path d="M-4 14q12 8 24 0" stroke="${INK}" stroke-width="3" fill="none"/></g>`
const FROG = FROG_BODY
const FROG_2 = `<path d="M-26 26l-8 10M26 26l8 10" stroke="#3f9f3f" stroke-width="6" stroke-linecap="round"/>${FROG_BODY}`
const DOG_HEAD = `<ellipse cx="-26" cy="0" rx="9" ry="18" fill="#8a5a2b"/><ellipse cx="26" cy="0" rx="9" ry="18" fill="#8a5a2b"/><circle cx="0" cy="4" r="26" fill="#c98b4f"/><ellipse cx="8" cy="12" rx="7" ry="5" fill="${INK}"/>`
const DOG_EYES = `<circle cx="-3" cy="-2" r="4.5" fill="${INK}"/><circle cx="15" cy="-2" r="4.5" fill="${INK}"/>`
const DOG = `${DOG_HEAD}<g id="cara">${DOG_EYES}<path d="M2 21q6 4 12 0" stroke="${INK}" stroke-width="3" fill="none"/></g>`
const DOG_2 = `${DOG_HEAD}<g id="cara">${DOG_EYES}<path d="M3 18q5 14 10 0z" fill="#ff7a8a"/></g>`
const BIRD_BODY = `<circle cx="0" cy="4" r="26" fill="#6fa8ff"/><g id="cara"><path d="M24 0l14 6-14 6z" fill="#ffb020"/><circle cx="10" cy="-4" r="4.5" fill="${INK}"/></g>`
const BIRD = `${BIRD_BODY}<path d="M-22 6q-10 14 8 18q6-10-8-18z" fill="#3f7fe0"/>`
const BIRD_2 = `${BIRD_BODY}<path d="M-22 6q-14-16 6-22q8 12-6 22z" fill="#3f7fe0"/>`
const robot = (light: string, eyes: string) =>
  `<path d="M0-18v-12" stroke="#6b7a90" stroke-width="3"/><circle cx="0" cy="-32" r="5" fill="${light}"/><rect x="-26" y="-18" width="52" height="44" rx="8" fill="#b8c4d6" stroke="#6b7a90" stroke-width="2"/><g id="cara"><rect x="-9" y="-6" width="10" height="10" rx="2" fill="${eyes}"/><rect x="11" y="-6" width="10" height="10" rx="2" fill="${eyes}"/><rect x="-6" y="12" width="24" height="5" rx="2" fill="#6b7a90"/></g>`
const ROBOT = robot('#ff5a5a', INK)
const ROBOT_2 = robot('#ffd34d', '#4fc3f7')
const ROCKET_BODY =
  '<path d="M-10 6l-12 14h12zM10 6l12 14h-12z" fill="#ff5a5a"/><path d="M0-36c14 12 16 34 10 52h-20c-6-18-4-40 10-52z" fill="#f2f4f8" stroke="#8a97ab" stroke-width="2"/><g id="cara"><circle cx="0" cy="-8" r="7" fill="#4fc3f7" stroke="#8a97ab" stroke-width="2"/></g>'
const ROCKET = `<g transform="rotate(25)">${ROCKET_BODY}</g>`
const ROCKET_2 = `<g transform="rotate(25)"><path d="M-8 16q8 24 16 0z" fill="#ffb020"/>${ROCKET_BODY}</g>`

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
    id: 'sapo',
    value: 'pronta:sapo',
    label: 'sapo',
    kind: 'character',
    svg: character(FROG),
    svg2: character(FROG_2),
  },
  {
    id: 'cachorro',
    value: 'pronta:cachorro',
    label: 'cachorro',
    kind: 'character',
    svg: character(DOG),
    svg2: character(DOG_2),
  },
  {
    id: 'passaro',
    value: 'pronta:passaro',
    label: 'pássaro',
    kind: 'character',
    svg: character(BIRD),
    svg2: character(BIRD_2),
  },
  {
    id: 'robo',
    value: 'pronta:robo',
    label: 'robô',
    kind: 'character',
    svg: character(ROBOT),
    svg2: character(ROBOT_2),
  },
  {
    id: 'foguete',
    value: 'pronta:foguete',
    label: 'foguete',
    kind: 'character',
    svg: character(ROCKET),
    svg2: character(ROCKET_2),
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
  {
    id: 'lagoa',
    value: 'pronta:lagoa',
    label: 'lagoa',
    kind: 'scene',
    svg: scene(
      '#bfe6ff',
      '#6cbf5a',
      '<ellipse cx="590" cy="480" rx="320" ry="70" fill="#4fb3e8"/><ellipse cx="470" cy="470" rx="38" ry="12" fill="#3f9f3f"/><ellipse cx="700" cy="492" rx="30" ry="10" fill="#3f9f3f"/>',
    ),
  },
]

const BY_VALUE = new Map(CENA_READY_ART.map((art) => [art.value, art]))
const BY_ID = new Map(CENA_READY_ART.map((art) => [art.id, art]))

export function cenaReadyArt(value: string): CenaReadyArt | undefined {
  return BY_VALUE.get(value as CenaReadyArt['value'])
}

/** A arte pelo id curto (`sapo`), como o quadro do Pensa guarda (`figura:sapo`). */
export function cenaReadyArtById(id: string): CenaReadyArt | undefined {
  return BY_ID.get(id)
}

export function cenaReadyArtOfKind(kind: CenaReadyKind): readonly CenaReadyArt[] {
  return CENA_READY_ART.filter((art) => art.kind === kind)
}

export function svgDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}
