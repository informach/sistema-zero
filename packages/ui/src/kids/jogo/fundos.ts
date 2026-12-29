/**
 * Os lugares do palco dos jogos, em flat 2D: a feira, a praça, o ateliê. Enfeites ficam na faixa de
 * cima e nos cantos, para não encostar nas peças do jogo.
 */

const R = (x: number, y: number, w: number, h: number, r: number, c: string) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
const C = (x: number, y: number, r: number, c: string) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const P = (d: string, c: string) => `<path d="${d}" fill="${c}"/>`
const L = (d: string, c: string, w = 4) =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const G = (x: number, y: number, s: number, dentro: string) =>
  `<g transform="translate(${x} ${y}) scale(${s})">${dentro}</g>`
const vez = (n: number, desenho: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => desenho(i)).join('')

const LIVROS = [
  [58, '#4c8dff'],
  [70, '#ff7a6b'],
  [52, '#ffc02e'],
  [66, '#2fbf71'],
  [60, '#a37bff'],
  [48, '#f59ac0'],
] as const
const BANDEIRAS = ['#ff6b5e', '#ffc02e', '#4c8dff', '#2fbf71', '#a37bff']
const LUZES = ['#ffd86b', '#ff9bc4', '#8fd3ff']

const nuvem = (x: number, y: number, s = 1) =>
  G(
    x,
    y,
    s,
    C(0, 0, 24, '#fff') +
      C(32, -14, 32, '#fff') +
      C(68, 0, 24, '#fff') +
      R(-14, 0, 96, 24, 12, '#fff'),
  )
const arvore = (x: number, y: number, s = 1, c = '#3f9e5b', e = '#56b970') =>
  G(
    x,
    y,
    s,
    R(-7, -34, 14, 36, 5, '#8a5a33') + C(-20, -52, 26, c) + C(20, -52, 26, c) + C(0, -76, 32, e),
  )
const sol = (x: number, y: number) => C(x, y, 44, '#ffe08a') + C(x, y, 32, '#ffc93d')
const bandeirolas = (y: number, w = 1160) =>
  L(`M-10 ${y}Q${w / 4} ${y + 46} ${w / 2} ${y + 8}T${w + 10} ${y}`, '#7c6a4d', 4) +
  vez(15, (i) => {
    const x = 36 + i * 78
    const t = x / w
    const dy = Math.sin(t * 2 * Math.PI) * 18 + 16 * Math.sin(Math.PI * t)
    return P(`M${x} ${y + dy}h40l-20 36z`, BANDEIRAS[i % 5] ?? '')
  })
const planta = (x: number, y: number, s = 1) =>
  G(
    x,
    y,
    s,
    P(
      'M0 -40C-34 -50 -40 -84 -34 -100C-8 -92 2 -70 0 -40C2 -76 18 -98 42 -104C46 -76 30 -48 0 -40',
      '#3f9e5b',
    ) +
      P('M-26 -44h52l-7 44h-38z', '#d9784a') +
      R(-30, -50, 60, 14, 5, '#e88d5e'),
  )
const livros = (x: number, y: number) =>
  LIVROS.map(([h, c], i) => R(x + i * 20, y - h, 17, h, 3, c)).join('')
const estante = (x: number, y: number, c = '#c98d57') =>
  R(x, y, 250, 12, 5, c) + G(x + 14, y, 0.86, livros(0, 0)) + planta(x + 214, y, 0.56)
const quadros = (x: number, y: number, m = '#fff') =>
  ['#bfe4fb', '#ffe08a', '#e0d4ff']
    .map((c, i) => R(x + i * 92, y, 78, 62, 8, m) + R(x + 7 + i * 92, y + 7, 64, 48, 4, c))
    .join('') +
  P(`M${x + 7} ${y + 46}q32 -24 64 0v9h-64z`, '#8fcf7c') +
  C(x + 132, y + 31, 13, '#ff9f45') +
  P(`M${x + 200} ${y + 50}l22 -32 22 32z`, '#8c63ff')
const FUNDOS = {
  feira: () =>
    R(0, 0, 1160, 600, 0, '#d3edfd') +
    sol(1050, 96) +
    nuvem(150, 130) +
    nuvem(720, 96, 0.8) +
    P('M0 420Q260 330 560 400T1160 370V600H0z', '#a9dc93') +
    P('M0 490Q400 430 760 480T1160 460V600H0z', '#8fcf7c') +
    arvore(60, 462, 1.3) +
    arvore(1096, 448, 1.4) +
    bandeirolas(18),
  praca: () =>
    R(0, 0, 1160, 600, 0, '#d9effe') +
    nuvem(110, 110, 0.9) +
    nuvem(930, 90) +
    [60, 110, 30, 90, 50, 120, 40, 100, 70]
      .map(
        (h, i) =>
          R(i * 136 - 10, 300 - h, 112, 300, 8, i % 2 ? '#c3dcf6' : '#b4d1f1') +
          vez(6, (k) =>
            R(i * 136 + 10 + (k % 2) * 42, 322 - h + Math.floor(k / 2) * 44, 24, 24, 4, '#e9f4fd'),
          ),
      )
      .join('') +
    P('M0 470Q560 420 1160 470V600H0z', '#a5d98f') +
    arvore(50, 500, 1.3) +
    arvore(1110, 500, 1.3),
  atelie: () =>
    R(0, 0, 1160, 600, 0, '#fdeed6') +
    quadros(44, 24) +
    estante(866, 82) +
    P('M0 500h1160v100H0z', '#e2b98a') +
    R(0, 496, 1160, 10, 0, '#cf9f6b'),
  oficina: () =>
    R(0, 0, 1160, 600, 0, '#e2e9f8') +
    R(40, 20, 330, 8, 4, '#8ea2cc') +
    L('M70 28v34M70 62l-11 18M70 62l11 18', '#ff7a6b', 10) +
    R(118, 28, 14, 36, 5, '#ffc02e') +
    R(112, 58, 26, 26, 6, '#5b6785') +
    L('M184 28v52', '#8a5a33', 9) +
    R(166, 26, 38, 18, 5, '#5b6785') +
    C(252, 52, 22, '#6e9bff') +
    C(252, 52, 9, '#e2e9f8') +
    L('M320 28v24', '#5b6785', 8) +
    R(300, 50, 40, 30, 6, '#62cf98') +
    R(870, 82, 246, 12, 5, '#8ea2cc') +
    R(886, 40, 52, 42, 5, '#ffb65c') +
    R(948, 24, 62, 58, 5, '#f2a34a') +
    R(1020, 50, 36, 32, 4, '#ffd08a') +
    R(1066, 34, 38, 48, 5, '#ffb65c') +
    P('M0 506h1160v94H0z', '#b9c7e4') +
    R(0, 502, 1160, 8, 0, '#9fb0d4'),
  festival: () =>
    R(0, 0, 1160, 600, 0, '#3a2f7d') +
    P('M0 0h1160v60Q870 130 580 74T0 60z', '#5a48b8') +
    P('M170 0L20 600h330L230 0z', '#ffffff14') +
    P('M990 0L1140 600H810L930 0z', '#ffffff14') +
    L('M0 92Q290 150 580 100T1160 92', '#8c7be0', 3) +
    vez(16, (i) =>
      C(
        36 + i * 73,
        106 + Math.sin((i / 16) * 2 * Math.PI) * 14 + 14 * Math.sin((Math.PI * i) / 16),
        9,
        LUZES[i % 3] ?? '',
      ),
    ) +
    P('M0 520h1160v80H0z', '#2a2160') +
    R(0, 512, 1160, 12, 0, '#6b58cf'),
  horta: () =>
    R(0, 0, 1160, 600, 0, '#dff2fb') +
    sol(100, 92) +
    nuvem(820, 100) +
    nuvem(330, 80, 0.7) +
    P('M0 380Q300 310 640 370T1160 340V600H0z', '#b7e2a0') +
    vez(8, (i) => R(i * 150 + 14, 372, 18, 74, 4, '#e8d3ae')) +
    R(0, 392, 1160, 14, 4, '#f3e2c3') +
    P('M0 440h1160v160H0z', '#a6713f') +
    vez(3, (k) =>
      P(
        `M0 ${474 + k * 44}Q290 ${460 + k * 44} 580 ${474 + k * 44}T1160 ${474 + k * 44}v16Q870 ${504 + k * 44} 580 ${490 + k * 44}T0 ${490 + k * 44}z`,
        '#8f5d31',
      ),
    ) +
    vez(9, (i) =>
      G(
        60 + i * 130,
        474,
        0.8,
        P(
          'M0 0C-20 -8 -26 -28 -20 -38C-4 -32 2 -18 0 0C2 -20 10 -34 26 -38C28 -20 18 -6 0 0',
          '#4cb857',
        ),
      ),
    ),
  sala: () =>
    R(0, 0, 1160, 600, 0, '#e6f4ee') +
    `<g class="kz-palco__estante">${estante(44, 82, '#9ec7b3')}</g>` +
    quadros(842, 24) +
    P('M0 506h1160v94H0z', '#cfe5da') +
    R(0, 502, 1160, 8, 0, '#b3d4c4'),
  cinema: () =>
    R(0, 0, 1160, 600, 0, '#2b2350') +
    R(250, 30, 660, 260, 14, '#463b86') +
    R(266, 46, 628, 228, 8, '#5b4da8') +
    P('M0 0h150Q120 300 160 600H0z', '#a8324a') +
    P('M1160 0h-150Q1040 300 1000 600h160z', '#a8324a') +
    vez(4, (i) =>
      L(
        `M${30 + i * 32} 0Q${20 + i * 32} 300 ${32 + i * 34} 600M${1130 - i * 32} 0Q${1140 - i * 32} 300 ${1128 - i * 34} 600`,
        '#8a2239',
        6,
      ),
    ) +
    vez(
      9,
      (i) =>
        R(150 + i * 98, 516, 84, 110, 20, '#7d2338') + R(158 + i * 98, 508, 68, 60, 18, '#c2405a'),
    ),
  lab: () =>
    R(0, 0, 1160, 600, 0, '#e3ecfb') +
    vez(12, (i) => L(`M${i * 104 + 6} 0V600`, '#d5e1f6', 3)) +
    vez(6, (i) => L(`M0 ${i * 104 + 20}H1160`, '#d5e1f6', 3)) +
    R(40, 84, 270, 12, 5, '#8ea2cc') +
    G(
      86,
      80,
      0.56,
      P('M-22 -120h44M-14 -120v50L-46 -8q-8 20 16 20h60q24 0 16 -20L14 -70v-50z', '#cfe0fb') +
        P('M-30 -36h60L46 -8q8 20 -16 20h-60q-24 0 -16 -20z', '#6e9bff') +
        R(-24, -128, 48, 12, 6, '#8ea2cc'),
    ) +
    G(
      168,
      82,
      0.62,
      R(-30, -96, 60, 100, 12, '#ffd08a') +
        R(-30, -46, 60, 50, 12, '#ff9f45') +
        R(-36, -104, 72, 14, 7, '#8ea2cc'),
    ) +
    G(
      248,
      80,
      0.5,
      C(0, -40, 46, '#cfe0fb') +
        P('M-44 -30a46 46 0 0 0 88 0z', '#62cf98') +
        R(-14, -118, 28, 46, 6, '#cfe0fb') +
        R(-20, -124, 40, 12, 6, '#8ea2cc'),
    ) +
    quadros(852, 24) +
    P('M0 512h1160v88H0z', '#c3d2ee') +
    R(0, 508, 1160, 8, 0, '#a9bce2'),
}

export type LugarDoPalco = keyof typeof FUNDOS

/**
 * O desenho do lugar, que cobre o palco inteiro. Num palco mais largo que o desenho sobra altura: com
 * gente apoiada no chão some um pouco do teto; nos outros, some um pouco do chão, e a prateleira e os
 * quadros aparecem inteiros.
 */
export const fundoDoPalco = (lugar: LugarDoPalco, noChao = false) =>
  `<svg class="kz-palco__fundo" viewBox="0 0 1160 600" preserveAspectRatio="xMidYM${noChao ? 'ax' : 'in'} slice" aria-hidden="true">${FUNDOS[lugar]()}</svg>`
