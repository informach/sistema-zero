/**
 * O traço do mapa das bibliotecas: as peças de SVG com que se desenham as ilhas, as árvores e os
 * lugares. Tudo é texto, porque o mesmo mapa aparece numa página do app e dentro da tela de um jogo.
 */

/** Um `<svg>` com a janela `v`. */
export const quadro = (v: string, dentro: string, classe = '') =>
  `<svg aria-hidden="true" viewBox="${v}" class="${classe}" xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round">${dentro}</svg>`
export const grupo = (x: number, y: number, s: number, dentro: string) =>
  `<g transform="translate(${x} ${y}) scale(${s})">${dentro}</g>`
export const elipse = (x: number, y: number, w: number, h: number, c: string) =>
  `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${c}"/>`
export const bola = (x: number, y: number, r: number, c: string) => elipse(x, y, r, r, c)
export const ret = (x: number, y: number, w: number, h: number, r: number, c: string) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
export const forma = (d: string, c: string, s = 'none', w = 0) =>
  `<path d="${d}" fill="${c}" stroke="${s}" stroke-width="${w}"/>`
export const traco = (d: string, s: string, w: number) => forma(d, 'none', s, w)

const PINHEIRO = [
  ['#0c875e', '#58ce83'],
  ['#009388', '#45c79b'],
  ['#347dcc', '#58c6d9'],
] as const
export function pinheiro(x: number, y: number, s = 1, c = 0) {
  const [b, h] = PINHEIRO[c] ?? PINHEIRO[0]
  return grupo(
    x,
    y,
    s,
    elipse(0, 0, 22, 6, '#17365b20') +
      ret(-4, -24, 8, 24, 3, '#925b46') +
      forma(
        'M0 -70 Q-4 -70 -9 -60 L-24 -23 Q-28 -13 -17 -12 L17 -12 Q28 -13 24 -23 L9 -60 Q4 -70 0 -70',
        b,
      ) +
      forma('M0 -70 Q-4 -70 -9 -60 L-22 -29 Q6 -31 7 -64 Q3 -70 0 -70', h),
  )
}
export function moita(x: number, y: number, s = 1) {
  return grupo(
    x,
    y,
    s,
    elipse(0, 0, 30, 6, '#152f4a20') +
      forma(
        'M-28 -1C-34 -17 -19 -22 -14 -16C-12 -40 15 -35 16 -15C32 -26 37 -4 26 -1Z',
        '#1cab7b',
      ) +
      forma('M-28 -1Q-30 -15 -14 -15Q3 -5 9 -1Z', '#8dd758') +
      bola(0, -22, 4, '#fff494') +
      bola(20, -11, 4, '#fff'),
  )
}
export function farol(x: number, y: number, s: number) {
  return grupo(
    x,
    y,
    s,
    elipse(0, 1, 54, 10, '#193e6930') +
      forma('M-33 0L-20 -93H20L33 0Z', '#fffbed') +
      forma('M-30 -23L-27 -43H27L30 -23ZM-24 -64L-21 -84H21L24 -64Z', '#f45858') +
      forma('M10 -93H20L33 0H16Z', '#3c42751f') +
      ret(-10, -21, 20, 21, 8, '#293d66') +
      ret(-10, -11, 20, 12, 1, '#293d66') +
      ret(-6, -60, 12, 15, 6, '#293d66') +
      ret(-23, -125, 46, 38, 5, '#293d66') +
      ret(-16, -120, 32, 28, 4, '#ffd854') +
      bola(0, -106, 10, '#fffad1') +
      ret(-34, -94, 68, 9, 4, '#284675') +
      ret(-27, -88, 54, 6, 2, '#52719e') +
      ret(-4, -157, 8, 18, 3, '#293d66') +
      bola(0, -155, 6, '#ffc02e') +
      forma('M-31 -124Q0 -165 31 -124Z', '#f95453') +
      ret(-33, -129, 66, 8, 4, '#cf3b49'),
  )
}
export function cabana(x: number, y: number, s: number) {
  return grupo(
    x,
    y,
    s,
    elipse(0, 1, 76, 12, '#193e6930') +
      ret(-55, -73, 110, 72, 5, '#ffe7a5') +
      ret(-49, -105, 16, 41, 4, '#bd6052') +
      forma('M-69 -60L-28 -114L32 -114L68 -60Z', '#ec5257') +
      forma('M-24 -60L28 -109L63 -60Z', '#fff5d1') +
      traco('M-24 -60L27 -112L69 -60', '#a33645', 10) +
      traco('M-24 -64L27 -116L69 -64', '#ff7060', 9) +
      ret(-65, -66, 44, 8, 4, '#c53a4b') +
      ret(-39, -47, 26, 47, 5, '#12837d') +
      bola(-20, -22, 3, '#ffc02e') +
      ret(9, -50, 33, 32, 5, '#fff') +
      ret(13, -46, 25, 24, 3, '#4d9fdd') +
      traco('M25 -44V-23M14 -34H37', '#fff', 3) +
      bola(25, -75, 10, '#ffbb33') +
      traco('M25 -75V-81M25 -75L30 -74', '#293d66', 3),
  )
}
export function tenda(x: number, y: number, s: number) {
  return grupo(
    x,
    y,
    s,
    elipse(0, 1, 71, 11, '#193e6930') +
      ret(-49, -54, 98, 53, 4, '#ffe7a5') +
      forma('M-30 0L0 -49 31 0Z', '#703594') +
      ret(-3, -120, 6, 55, 2, '#293d66') +
      forma('M0 -119L40 -109L0 -97Z', '#f64e71') +
      forma('M-63 -52Q-17 -78 0 -94Q17 -78 63 -52Z', '#fb6c76') +
      forma('M-39 -52L0 -94L-14 -52ZM39 -52L0 -94L14 -52Z', '#fff2cd') +
      Array.from({ length: 5 }, (_, i) =>
        ret(-62 + i * 25, -54, 25, 16, 7, i % 2 ? '#ffcf52' : '#db3860'),
      ).join('') +
      bola(0, -94, 6, '#ffc02e'),
  )
}
export function barco(x: number, y: number, s: number) {
  return grupo(
    x,
    y,
    s,
    elipse(0, 3, 56, 7, '#288dbe42') +
      ret(-3, -83, 5, 78, 2, '#835648') +
      forma('M4 -76Q33 -52 35 -27H4Z', '#fff') +
      forma('M-8 -66L-38 -26H-8Z', '#ffce54') +
      forma('M2 -83L24 -77L2 -71Z', '#f45858') +
      forma('M-50 -19H49Q41 0 28 0H-29Q-42 0 -50 -19Z', '#ce4e51') +
      ret(-52, -22, 103, 8, 4, '#ff875b') +
      traco('M-38 -10H38', '#fff2de', 3),
  )
}
export function nuvem(x: number, y: number, s: number) {
  return grupo(
    x,
    y,
    s,
    forma('M0 0C-6 -19 15 -28 26 -19C26 -55 79 -53 82 -19C102 -31 118 -14 116 0Z', '#ffffffda'),
  )
}
export function ondas(w: number, h: number, n = 24) {
  return Array.from({ length: n }, (_, i) =>
    grupo(
      (i * 107 + 12) % w,
      (i * 231 + 24) % h,
      0.45 + (i % 4) * 0.16,
      traco('M0 0 q10 7 20 0 q10 7 20 0 q10 7 20 0', '#ffffff91', 5),
    ),
  ).join('')
}
const FLORES = [
  [-7, 0],
  [15, -10],
  [0, 15],
  [19, 13],
] as const
export function flores(x: number, y: number) {
  return FLORES.map(
    ([a, b], i) =>
      bola(x + a, y + b, 6, i % 2 ? '#ff8aac' : '#fff') + bola(x + a, y + b, 2.7, '#ffb324'),
  ).join('')
}
