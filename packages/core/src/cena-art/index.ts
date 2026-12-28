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
// O centro de cada pose e o grupo cara ficam no mesmo lugar para Virar e Carinha.
const fish = (tail: string) =>
  `<g transform="scale(-0.98 0.98)"><g stroke="#153c70" stroke-width="2.5" stroke-linejoin="round"><path d="${tail}" fill="#ffaf32"/><path d="M-12-14Q-5-29 12-23L7-11" fill="#ffaf32"/><path d="M-34 0C-32-19-7-27 16-5Q21 0 16 5C-6 26-32 19-34 0Z" fill="#47c3fa"/></g><path d="M-31 3Q-11 12 12 5Q-14 26-31 3" fill="#c9f4ff"/><path d="M-6-15Q2-7-4 0L9-3Q5-10-6-15" fill="#1378c1"/><path d="M-7 3Q1-2 6 2Q3 14-7 3" fill="#ffb437" stroke="#153c70" stroke-width="2"/><g id="cara"><circle cx="-19" cy="-5" r="7" fill="#fff"/><circle cx="-21" cy="-5" r="4.8" fill="#0f1a33"/><circle cx="-22" cy="-7" r="1.6" fill="#fff"/><path d="M-30 3Q-26 9-21 4" fill="none" stroke="#0f1a33" stroke-width="2" stroke-linecap="round"/></g></g>`
const FISH = fish('M10 0Q38-31 34-11L31 0Q41 30 10 0Z')
const STAR =
  '<g transform="scale(0.9)"><path d="M0-30l8.7 17.6 19.5 2.8-14.1 13.7 3.3 19.4L0 14.4l-17.4 9.1 3.3-19.4L-28.2-9.6l19.5-2.8z" fill="#ffd34d" stroke="#e0a800" stroke-width="2"/><g id="cara"><circle cx="1" cy="-1" r="3" fill="#0f1a33"/><circle cx="10" cy="-1" r="3" fill="#0f1a33"/></g></g>'
const LAMP =
  '<path d="M-14 8a20 20 0 1 1 28 0v10h-28z" fill="#ffe680" stroke="#e0a800" stroke-width="2"/><rect x="-12" y="20" width="24" height="12" rx="3" fill="#8a97ab"/><g id="cara"><circle cx="1" cy="-8" r="3.5" fill="#0f1a33"/><circle cx="11" cy="-8" r="3.5" fill="#0f1a33"/></g>'

// O desenho 2 de cada personagem pronto: o gato pisca, o peixe vira a cauda, a estrela gira e a
// lâmpada brilha.
const CAT_2 =
  '<circle cx="0" cy="6" r="30" fill="#ffb347"/><path d="M-26-10l6-26 16 16M26-10l-6-26-16 16" fill="#ffb347"/><g id="cara"><path d="M-8 2h10M11 2h10" stroke="#0f1a33" stroke-width="3" stroke-linecap="round"/><path d="M2 16q6 6 12 0" stroke="#0f1a33" stroke-width="3" fill="none"/></g>'
const FISH_2 = fish('M10 0Q22-11 35-7L31 5Q31 29 10 0Z')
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
    svg: scene(
      '#d1f2c5',
      '#75b957',
      '<path fill="#a3d9a2" d="M0 300Q115 151 265 276Q441 96 554 228Q735 102 888 261Q1039 125 1180 264V408H0Z"/>' +
        '<path fill="#429468" d="M0 319Q60 207 163 327Q276 234 387 326Q505 252 620 316Q757 231 912 309Q980 174 1180 312V410H0Z"/>' +
        '<path fill="#965a40" d="M45 455L63 50H131L151 387L189 444L104 425ZM993 427L1024 51H1098L1116 400L1155 444L1056 423Z"/>' +
        '<path fill="#216c56" d="M0 225Q142 307 226 192Q370 217 407 83Q548 141 592 0H0ZM1180 214Q1062 272 989 177Q850 225 806 123Q694 160 655 0H1180Z"/>' +
        '<path fill="#4dae61" d="M0 171Q119 236 174 123Q355 190 377 0H0ZM1180 112Q1111 187 1048 108Q867 168 830 0H1180Z"/>' +
        '<path fill="#a9d96b" d="M0 441Q322 389 710 447T1180 451V600H0Z"/>' +
        '<path fill="#489454" d="M0 551Q88 462 158 536Q219 500 266 600H0ZM850 600Q927 494 983 551Q1086 402 1180 536V600Z"/>' +
        '<path stroke="#ffdb69" stroke-width="22" stroke-linecap="round" d="M77 550h1m64 18h1m899-35h1m65 13h1"/>',
    ),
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
      '#d0efff',
      '#76cb80',
      // A terceira fileira inteira precisa de água para o peixe nadar entre as casas.
      '<path d="M0 225Q142 70 375 183Q561 67 850 180Q1080 76 1180 172V265H0Z" fill="#93d6b8"/>' +
        '<path d="M0 170Q184 222 435 198T887 211Q1055 151 1180 216V310H0Z" fill="#71bd68"/>' +
        '<path d="M0 278Q167 226 470 249T955 249Q1094 229 1180 280V527Q1028 583 790 562T313 568Q99 589 0 538Z" fill="#9beade" stroke="#d9fbdc" stroke-width="10"/>' +
        '<path d="M0 313Q254 265 572 295T1180 320V476Q942 533 542 504T0 510Z" fill="#67d7d3"/>' +
        '<path d="M135 318h58m71 137h52m148-128h58m319 154h76m78-169h61m-535 214h103" fill="none" stroke="#d6fff5" stroke-width="8" stroke-linecap="round"/>' +
        '<path d="M32 481C32 456 168 456 168 481C168 503 61 507 36 488L89 480Z M1020 268C1020 244 1154 244 1154 268C1154 282 1094 294 1038 280L1084 270Z" fill="#399f63"/>' +
        '<path d="M110 475Q83 475 81 449L97 454Q96 438 110 430Q124 440 123 454L139 449Q137 475 110 475" fill="#fa7795"/>' +
        '<path d="M68 238V152M96 242V183M1090 207V122M1121 210V146" stroke="#468c53" stroke-width="8"/>' +
        '<path d="M68 170V130M96 182V163M1090 132V95M1121 157V127" stroke="#99613d" stroke-width="18" stroke-linecap="round"/>',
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
