import { bola, cabana, elipse, farol, forma, grupo, ret, tenda, traco } from './traco'

/**
 * Os lugares desenhados do mapa das bibliotecas. A base fica no chão (y = 0), o meio em x = 0 e a
 * altura é de uns 120. Quem liga o nome de um grupo de atividades ao desenho é o `lugares.ts`.
 */
const SOMBRA = '#193e6930'
const MARINHO = '#293d66'
const BRANCO = '#fff'
const AMARELO = '#ffc02e'
const VERMELHO = '#f45858'
const VERDE = '#16aa72'
const ROXO = '#7c4dff'
const MADEIRA = '#925b46'
/** O chão: a sombra do lugar e o que fica em cima dela. */
const lugar = (sombra: number, dentro: string) => elipse(0, 1, sombra, 11, SOMBRA) + dentro

type Ponto = readonly [number, number]
/** Em cada ponto, uma bola por anel, da maior para a menor. */
const alvos = (pontos: readonly Ponto[], ...aneis: (readonly [raio: number, cor: string])[]) =>
  pontos.map(([a, b]) => aneis.map(([r, c]) => bola(a, b, r, c)).join('')).join('')

const jan = (x: number, y: number, w = 11, h = 12, c = '#bfe3ff') => ret(x, y, w, h, 2, c)
/** Duas janelas por andar, da base para cima. */
const janelas = (x: number, andares: number, c: string) =>
  Array.from(
    { length: andares },
    (_, i) => jan(x + 5, -16 - i * 16, 7, 9, c) + jan(x + 16, -16 - i * 16, 7, 9, c),
  ).join('')
/** Um armário de servidores, com quatro gavetas e uma luz em cada. */
const armario = (x: number, c: string, luz: string) =>
  ret(x, -92, 48, 92, 6, c) +
  [0, 1, 2, 3]
    .map(
      (i) =>
        ret(x + 7, -84 + i * 20, 34, 13, 3, '#5b6785') +
        bola(x + 14, -77.5 + i * 20, 3, i % 2 ? '#7fd0ff' : luz) +
        traco(`M${x + 22} ${-77.5 + i * 20}H${x + 35}`, '#aab6ca', 3),
    )
    .join('')
const roda = (x: number, y: number, r: number, c: string, c2: string) =>
  Array.from(
    { length: 8 },
    (_, i) =>
      `<g transform="translate(${x} ${y}) rotate(${i * 45})">${ret(-r * 0.2, -r * 1.24, r * 0.4, r * 0.5, 2, c)}</g>`,
  ).join('') +
  bola(x, y, r, c) +
  bola(x, y, r * 0.55, c2) +
  bola(x, y, r * 0.22, MARINHO)
const livro = (y: number, w: number, c: string, c2: string) =>
  ret(-w / 2, y, w, 22, 5, c) +
  ret(-w / 2 + 6, y + 5, w - 6, 12, 2, '#fff8e4') +
  ret(-w / 2, y, 13, 22, 4, c2)

const cubo = (a: number, b: number, t: string, l: string, r: string) =>
  grupo(
    a,
    b,
    1,
    forma('M0 -40L30 -25L0 -10L-30 -25Z', t) +
      forma('M-30 -25L0 -10V24L-30 9Z', l) +
      forma('M30 -25L0 -10V24L30 9Z', r),
  )

export const MARCOS = {
  bau:
    elipse(0, 1, 56, 10, SOMBRA) +
    ret(-46, -42, 92, 42, 6, ROXO) +
    forma('M-46 -40V-52Q-46 -76 -22 -76H22Q46 -76 46 -52V-40Z', '#a98bff') +
    ret(-46, -46, 92, 8, 2, '#4b22c9') +
    ret(-34, -76, 9, 76, 2, AMARELO) +
    ret(25, -76, 9, 76, 2, AMARELO) +
    ret(-11, -52, 22, 22, 6, AMARELO) +
    bola(0, -42, 4, MARINHO),
  arvore:
    elipse(0, 1, 56, 10, SOMBRA) +
    forma('M-9 0Q-4 -30 -10 -62H10Q5 -30 11 0Z', '#925b46') +
    traco('M4 -46Q26 -54 34 -66', '#925b46', 9) +
    forma(
      'M-60 -84C-66 -112 -34 -128 -20 -122C-10 -148 32 -146 36 -120C64 -118 70 -84 46 -72Q0 -54 -44 -66Q-58 -70 -60 -84Z',
      '#1cab7b',
    ) +
    forma(
      'M-52 -88C-56 -108 -32 -120 -18 -112C-8 -136 22 -132 24 -112Q-10 -104 -52 -88Z',
      '#8dd758',
    ) +
    forma('M16 -66H60Q58 -44 38 -44T16 -66Z', '#b5713f') +
    traco('M20 -60H56M24 -52H52', '#7d4a2a', 3) +
    bola(38, -76, 13, '#36a3ee') +
    bola(33, -79, 3, MARINHO) +
    forma('M26 -76l-10 3 10 4Z', '#ffb324') +
    bola(-28, -94, 6, '#f45858') +
    bola(4, -84, 6, '#f45858'),
  castelo:
    elipse(0, 1, 74, 12, SOMBRA) +
    ret(-58, -62, 44, 62, 5, '#4d9fdd') +
    ret(14, -62, 44, 62, 5, '#ffc02e') +
    ret(-18, -44, 36, 44, 3, '#f45858') +
    forma('M-9 0V-14A9 9 0 0 1 9 -14V0Z', MARINHO) +
    forma('M-62 -62L-36 -102L-10 -62Z', '#f45858') +
    forma('M10 -62L36 -102L62 -62Z', '#16aa72') +
    forma('M-36 -102L-62 -62H-49Z', '#ff8a80') +
    forma('M36 -102L10 -62H23Z', '#58ce83') +
    bola(0, -60, 17, '#7c4dff') +
    bola(-5, -65, 5, '#a98bff') +
    ret(-44, -46, 16, 16, 3, '#fff') +
    bola(36, -38, 9, '#fff') +
    ret(-2, -108, 4, 32, 2, MARINHO) +
    forma('M2 -108L26 -100L2 -91Z', '#f64e71'),
  relogio:
    elipse(0, 1, 50, 10, SOMBRA) +
    forma('M-28 0L-24 -92H24L28 0Z', '#fff1cf') +
    forma('M8 -92H24L28 0H12Z', '#3c42751a') +
    forma('M-34 -90L0 -136L34 -90Z', '#7c4dff') +
    forma('M0 -136L-34 -90H-18Z', '#a98bff') +
    ret(-36, -94, 72, 9, 4, '#4b22c9') +
    bola(0, -62, 21, MARINHO) +
    bola(0, -62, 16, '#fff') +
    traco('M0 -62V-72M0 -62L7 -58', MARINHO, 4) +
    forma('M-10 0V-18A10 10 0 0 1 10 -18V0Z', MARINHO) +
    bola(0, -140, 5, '#ffc02e'),
  cubos:
    elipse(0, 0, 66, 11, SOMBRA) +
    cubo(-30, -22, '#ffd766', '#ffb324', '#e39300') +
    cubo(30, -22, '#7fd0ff', '#36a3ee', '#1c7fc9') +
    cubo(0, -60, '#ff9d95', '#f45858', '#cf3b49'),
  feira:
    elipse(0, 1, 76, 12, SOMBRA) +
    ret(-56, -84, 7, 84, 3, '#925b46') +
    ret(49, -84, 7, 84, 3, '#925b46') +
    ret(-60, -40, 120, 40, 6, '#c98a54') +
    ret(-60, -40, 120, 9, 4, '#e0a972') +
    [-38, -18, 2].map((a) => bola(a, -46, 10, '#f45858')).join('') +
    [24, 42].map((a) => bola(a, -46, 10, '#ffb324')).join('') +
    forma('M-68 -84L-54 -112H54L68 -84Z', '#db3860') +
    [0, 2, 4]
      .map((i) =>
        forma(
          `M${-68 + i * 27.2} -84L${-54 + i * 21.6} -112H${-32.4 + i * 21.6}L${-40.8 + i * 27.2} -84Z`,
          '#fff2cd',
        ),
      )
      .join('') +
    [0, 1, 2, 3, 4]
      .map((i) =>
        forma(
          `M${-68 + i * 27.2} -85H${-40.8 + i * 27.2}V-78A13.6 12 0 0 1 ${-68 + i * 27.2} -78Z`,
          i % 2 ? '#db3860' : '#fff2cd',
        ),
      )
      .join('') +
    bola(0, -16, 12, '#ffc02e') +
    bola(0, -16, 7, '#ffe08a'),
  placas:
    elipse(0, 1, 44, 9, SOMBRA) +
    ret(-5, -112, 10, 112, 4, '#925b46') +
    forma('M-8 -104H44L60 -88L44 -72H-8Z', '#16aa72') +
    forma('M8 -64H-44L-60 -48L-44 -32H8Z', '#ffb324') +
    traco('M10 -88H38M30 -96L38 -88L30 -80', '#fff', 6) +
    traco('M-10 -48H-38M-30 -56L-38 -48L-30 -40', '#fff', 6),
  cofrinho:
    elipse(0, 1, 66, 11, SOMBRA) +
    ret(-34, -20, 16, 20, 5, '#d9517f') +
    ret(20, -20, 16, 20, 5, '#d9517f') +
    elipse(0, -44, 56, 36, '#ff8aac') +
    forma('M-50 -56Q-34 -84 8 -80Q-20 -70 -50 -56Z', '#ffb3c8') +
    forma('M26 -76L46 -92L48 -64Z', '#d9517f') +
    elipse(52, -42, 13, 15, '#d9517f') +
    bola(48, -42, 3, '#8f1a50') +
    bola(56, -42, 3, '#8f1a50') +
    bola(32, -54, 5, MARINHO) +
    traco('M-54 -46Q-70 -50 -64 -62', '#d9517f', 6) +
    ret(-16, -82, 30, 7, 3, '#8f1a50') +
    bola(-1, -100, 15, '#ffc02e') +
    bola(-1, -100, 9, '#ffe08a'),
  agenda:
    elipse(0, 1, 60, 10, SOMBRA) +
    ret(-34, -16, 8, 16, 3, '#925b46') +
    ret(26, -16, 8, 16, 3, '#925b46') +
    ret(-50, -100, 100, 88, 10, '#fff') +
    forma('M-50 -76V-90Q-50 -100 -40 -100H40Q50 -100 50 -90V-76Z', '#e3701f') +
    ret(-30, -110, 8, 20, 4, MARINHO) +
    ret(22, -110, 8, 20, 4, MARINHO) +
    [0, 1, 2, 3].map((i) => ret(-38 + i * 21, -68, 13, 13, 3, '#ffe0c2')).join('') +
    [0, 1].map((i) => ret(-38 + i * 21, -46, 13, 13, 3, '#ffe0c2')).join('') +
    bola(24, -36, 17, '#16aa72') +
    traco('M16 -36L22 -30L33 -42', '#fff', 5),
  farol: farol(0, 0, 1),
  cabana: cabana(0, 0, 1),
  tenda: tenda(0, 0, 1),
  balanca: lugar(
    64,
    ret(-30, -8, 60, 9, 4, '#3d4763') +
      forma('M-6 -8L-4 -96H4L6 -8Z', '#5b6785') +
      `<g transform="rotate(-6 0 -94)">${ret(-58, -98, 116, 8, 4, MARINHO)}</g>` +
      bola(0, -98, 9, AMARELO) +
      traco('M-56 -86L-72 -52M-56 -86L-40 -52M56 -100L40 -64M56 -100L72 -64', MARINHO, 3) +
      forma('M-80 -52H-32Q-36 -36 -56 -36T-80 -52Z', '#36a3ee') +
      forma('M32 -64H80Q76 -48 56 -48T32 -64Z', VERDE) +
      ret(-70, -70, 16, 18, 3, VERMELHO) +
      ret(-54, -66, 14, 14, 3, AMARELO) +
      bola(56, -76, 12, ROXO) +
      bola(52, -80, 3.5, '#b79bff'),
  ),
  regua: lugar(
    52,
    forma('M-34 0V-124L-20 -138H10V0Z', AMARELO) +
      forma('M-34 0V-124L-20 -138V0Z', '#ffd766') +
      [0, 1, 2, 3, 4, 5, 6]
        .map((i) => traco(`M10 ${-14 - i * 17}H${i % 2 ? -2 : -10}`, '#7a5200', 4))
        .join('') +
      forma('M22 0V-86H42V0Z', VERMELHO) +
      forma('M22 -86L32 -112L42 -86Z', '#ffe8c4') +
      forma('M28 -102L32 -112L36 -102Z', MARINHO) +
      ret(29, -86, 6, 86, 0, '#ff8a80') +
      ret(22, -8, 20, 9, 3, '#ff9bc4'),
  ),
  barras: lugar(
    70,
    ret(-62, -46, 28, 46, 4, '#36a3ee') +
      ret(-28, -74, 28, 74, 4, VERDE) +
      ret(6, -60, 28, 60, 4, AMARELO) +
      ret(40, -104, 28, 104, 4, ROXO) +
      janelas(-62, 2, '#a8dcff') +
      janelas(-28, 4, '#a9ecc9') +
      janelas(6, 3, '#fff1c4') +
      janelas(40, 6, '#d9c9ff') +
      traco('M-50 -66L-14 -94L20 -82L56 -124', MARINHO, 5) +
      alvos(
        [
          [-50, -66],
          [-14, -94],
          [20, -82],
          [56, -124],
        ],
        [6, BRANCO],
        [3.4, VERMELHO],
      ),
  ),
  domo: lugar(
    78,
    forma('M-66 0V-14A66 72 0 0 1 66 -14V0Z', '#bfe3ff') +
      forma(
        'M-66 -14L-40 -58L-24 -14ZM-40 -58L0 -86L-24 -14ZM40 -58L66 -14H24ZM0 -86L40 -58L24 -14Z',
        '#e8f6ff',
      ) +
      forma('M-40 -58L0 -86L-6 -52ZM40 -58L24 -14L6 -52Z', '#8ccbf7') +
      traco(
        'M-66 -14L-40 -58L0 -86L40 -58L66 -14M-40 -58L-24 -14L0 -86L24 -14L40 -58M-66 -14H66M-40 -58H40',
        BRANCO,
        4,
      ) +
      ret(-70, -14, 140, 14, 4, '#5b6785') +
      forma('M-13 0V-20A13 13 0 0 1 13 -20V0Z', MARINHO) +
      ret(-2, -112, 4, 28, 1, MARINHO) +
      forma('M2 -112L26 -104L2 -95Z', AMARELO),
  ),
  observatorio: lugar(
    62,
    ret(-40, -56, 80, 56, 4, '#fff8e8') +
      ret(14, -56, 26, 56, 4, '#e9dcc0') +
      ret(-46, -64, 92, 11, 4, '#5b6785') +
      forma('M-42 -64A42 44 0 0 1 42 -64Z', ROXO) +
      forma('M-42 -64A42 44 0 0 1 -6 -107L-16 -64Z', '#a98bff') +
      forma('M0 -110L18 -103L22 -64H0Z', MARINHO) +
      `<g transform="rotate(38 10 -84)">${ret(2, -128, 17, 48, 4, '#d6deea') + ret(-1, -136, 23, 12, 4, AMARELO)}</g>` +
      ret(-11, -30, 22, 30, 9, MARINHO) +
      jan(-32, -42) +
      jan(22, -42),
  ),
  laboratorio: lugar(
    66,
    ret(-60, -52, 56, 52, 5, '#fff8e8') +
      ret(-66, -60, 68, 11, 4, '#0e7c86') +
      jan(-50, -42, 14, 14) +
      ret(-30, -34, 18, 34, 4, MARINHO) +
      forma('M14 -112H46V-104H42V-70L68 -14Q72 0 58 0H2Q-12 0 -8 -14L18 -70V-104H14Z', '#e4f6ff') +
      forma('M4 -40H56L68 -14Q72 0 58 0H2Q-12 0 -8 -14Z', '#36d0a4') +
      forma('M4 -40H56L60 -31Q44 -24 30 -32T0 -31Z', '#8ff0cf') +
      bola(20, -14, 6, '#c9ffe9') +
      bola(40, -20, 4, '#c9ffe9') +
      bola(30, -54, 4, '#36d0a4') +
      bola(34, -80, 5, ROXO) +
      bola(27, -128, 6, '#ffb3d4') +
      bola(42, -140, 4, AMARELO) +
      traco('M22 -70V-104', BRANCO, 4),
  ),
  fabrica: lugar(
    74,
    ret(-68, -44, 92, 44, 4, '#f0d6b8') +
      forma('M-68 -44V-70L-38 -44V-70L-8 -44V-70L24 -44Z', '#c65b4e') +
      ret(-60, -100, 13, 40, 3, '#5b6785') +
      bola(-46, -112, 9, '#ffffffd0') +
      bola(-34, -122, 6, '#ffffffb0') +
      jan(-58, -30, 15, 13) +
      jan(-34, -30, 15, 13) +
      ret(-8, -28, 20, 28, 3, MARINHO) +
      roda(46, -34, 28, AMARELO, '#fff1c4') +
      roda(28, -80, 18, '#36a3ee', '#d8f0ff'),
  ),
  ponte: lugar(
    84,
    forma('M-84 -6V-30H84V-6H58A24 22 0 0 0 14 -6H-14A24 22 0 0 0 -58 -6Z', '#c98a54') +
      ret(-88, -38, 176, 11, 4, '#e0a972') +
      ret(-42, -100, 12, 66, 3, '#cf3b49') +
      ret(30, -100, 12, 66, 3, '#cf3b49') +
      ret(-46, -106, 20, 9, 4, VERMELHO) +
      ret(26, -106, 20, 9, 4, VERMELHO) +
      traco('M-84 -40Q-60 -52 -36 -98Q0 -34 36 -98Q60 -52 84 -40', MARINHO, 4) +
      traco('M-62 -40V-56M-18 -40V-68M0 -40V-62M18 -40V-68M62 -40V-56', MARINHO, 3),
  ),
  banco: lugar(
    76,
    ret(-66, -10, 132, 11, 3, '#c9d3e4') +
      ret(-58, -20, 116, 11, 3, '#dfe6f1') +
      [-48, -20, 8, 36]
        .map((x) => ret(x, -66, 13, 46, 3, BRANCO) + ret(x + 8, -66, 5, 46, 2, '#d6deea'))
        .join('') +
      ret(-60, -76, 120, 12, 3, '#dfe6f1') +
      forma('M-70 -76L0 -118L70 -76Z', VERDE) +
      forma('M-70 -76L0 -118V-76Z', '#3fc68f') +
      bola(0, -90, 11, AMARELO) +
      bola(0, -90, 6.5, '#ffe08a') +
      ret(-2, -138, 4, 22, 1, MARINHO) +
      forma('M2 -138L24 -131L2 -123Z', VERMELHO),
  ),
  bolsa: lugar(
    66,
    ret(-54, -78, 40, 78, 4, '#4d9fdd') +
      ret(-20, -112, 74, 112, 5, MARINHO) +
      ret(-13, -104, 60, 44, 4, '#101a33') +
      traco('M-7 -70L8 -82L20 -74L40 -96', '#58e6a9', 5) +
      forma('M30 -98H43V-85Z', '#58e6a9') +
      [0, 1, 2, 3]
        .map(
          (i) =>
            jan(-47, -68 + i * 16, 10, 9, '#cfeaff') + jan(-32, -68 + i * 16, 10, 9, '#cfeaff'),
        )
        .join('') +
      [0, 1, 2].map((i) => jan(-10 + i * 20, -50, 13, 11, '#ffd766')).join('') +
      ret(8, -30, 18, 30, 3, AMARELO),
  ),
  escudo: lugar(
    56,
    ret(-44, -14, 88, 15, 4, '#aab6ca') +
      ret(-32, -28, 64, 16, 4, '#c9d3e4') +
      forma(
        'M0 -126Q26 -112 46 -112V-78Q44 -44 0 -26Q-44 -44 -46 -78V-112Q-26 -112 0 -126Z',
        '#1b5cf3',
      ) +
      forma('M0 -126Q-26 -112 -46 -112V-78Q-44 -44 0 -26Z', '#5d8cff') +
      forma(
        'M0 -112Q18 -102 34 -101V-78Q32 -54 0 -40Q-32 -54 -34 -78V-101Q-18 -102 0 -112Z',
        BRANCO,
      ) +
      traco('M-16 -78L-4 -65L18 -90', VERDE, 9),
  ),
  estufa: lugar(
    76,
    forma('M-66 0V-52Q-66 -100 0 -100T66 -52V0Z', '#d3f6ea') +
      forma('M-66 0V-52Q-66 -100 0 -100V0Z', '#e9fdf5') +
      [-44, -20, 26, 50]
        .map(
          (x, i) =>
            traco(`M${x} 0V${i % 2 ? -34 : -24}`, '#0b7a54', 4) +
            forma(
              `M${x} ${i % 2 ? -28 : -18}Q${x - 18} ${i % 2 ? -36 : -26} ${x - 14} ${i % 2 ? -50 : -40}Q${x} ${i % 2 ? -46 : -36} ${x} ${i % 2 ? -28 : -18}Z`,
              VERDE,
            ) +
            forma(
              `M${x} ${i % 2 ? -34 : -24}Q${x + 18} ${i % 2 ? -42 : -32} ${x + 14} ${i % 2 ? -56 : -46}Q${x} ${i % 2 ? -52 : -42} ${x} ${i % 2 ? -34 : -24}Z`,
              '#58ce83',
            ),
        )
        .join('') +
      traco('M-66 0V-52Q-66 -100 0 -100T66 -52V0M-34 -90V0M34 -90V0M-66 -52H66', BRANCO, 5) +
      ret(-12, -46, 24, 46, 3, '#0e7c86') +
      bola(6, -22, 3, AMARELO) +
      ret(-70, -7, 140, 8, 3, '#b5713f'),
  ),
  antena: lugar(
    48,
    forma('M-30 0L-5 -104H5L30 0H21L0 -86L-21 0Z', '#5b6785') +
      traco('M-22 -30H22M-16 -56H16M-22 -30L16 -56M22 -30L-16 -56', '#8b97b3', 4) +
      bola(0, -108, 9, VERMELHO) +
      traco('M16 -124A24 24 0 0 1 16 -92M-16 -124A24 24 0 0 0 -16 -92', '#1b5cf3', 5) +
      traco('M30 -134A40 40 0 0 1 30 -82M-30 -134A40 40 0 0 0 -30 -82', '#6e9bff', 5) +
      ret(26, -28, 30, 28, 4, '#fff1cf') +
      ret(22, -36, 38, 10, 4, AMARELO) +
      jan(35, -20, 12, 11),
  ),
  servidor: lugar(
    66,
    armario(-54, '#3d4763', '#58e6a9') +
      armario(6, '#293d66', AMARELO) +
      forma(
        'M-34 -98C-44 -110 -28 -124 -16 -117C-10 -138 28 -138 30 -116C48 -118 50 -98 34 -98Z',
        BRANCO,
      ) +
      forma('M-34 -98C-38 -104 -34 -112 -28 -114Q0 -100 40 -100Q37 -98 34 -98Z', '#d6e6fb') +
      traco('M0 -98V-88', MARINHO, 4),
  ),
  foguete: lugar(
    54,
    ret(-48, -8, 96, 9, 4, '#aab6ca') +
      ret(30, -96, 9, 90, 3, '#5b6785') +
      traco('M30 -74H18M30 -40H18', '#5b6785', 5) +
      forma('M-20 -14Q-30 -96 -2 -136Q26 -96 16 -14Z', BRANCO) +
      forma('M-2 -136Q26 -96 16 -14H4Q14 -92 -2 -136Z', '#d6deea') +
      forma('M-17 -104Q-12 -122 -2 -136Q8 -122 13 -104Z', VERMELHO) +
      forma('M-22 -44L-40 -12V-4L-20 -14ZM18 -44L36 -12V-4L16 -14Z', '#1b5cf3') +
      bola(-2, -78, 11, MARINHO) +
      bola(-2, -78, 7, '#7fd0ff') +
      forma('M-14 -14H10L6 -4H-10Z', '#5b6785'),
  ),
  palco: lugar(
    80,
    ret(-74, -18, 148, 19, 4, '#7d4a2a') +
      ret(-74, -24, 148, 9, 3, '#c98a54') +
      ret(-66, -104, 132, 82, 5, '#4a1fc4') +
      forma('M-66 -104H-22Q-30 -56 -66 -36ZM66 -104H22Q30 -56 66 -36Z', '#cf3b49') +
      forma('M-66 -104H-44Q-48 -66 -66 -52ZM66 -104H44Q48 -66 66 -52Z', '#ff7060') +
      ret(-74, -112, 148, 11, 4, MARINHO) +
      alvos([[-46, -98]], [7, '#58e6a9']) +
      alvos([[0, -98]], [7, AMARELO]) +
      alvos([[46, -98]], [7, '#7fd0ff']) +
      forma('M0 -92L-24 -26H24Z', '#ffffff40') +
      bola(0, -58, 9, AMARELO) +
      ret(-3, -52, 6, 28, 2, '#d6deea'),
  ),
  trofeu: lugar(
    62,
    ret(-54, -18, 36, 19, 3, '#aab6ca') +
      ret(18, -12, 36, 13, 3, '#aab6ca') +
      ret(-20, -34, 40, 35, 3, '#c9d3e4') +
      forma('M-24 -110H24V-88Q22 -62 0 -60Q-22 -62 -24 -88Z', AMARELO) +
      forma('M8 -110H24V-88Q22 -62 0 -60Q10 -76 8 -110Z', '#e39d00') +
      traco('M-24 -102H-38Q-38 -80 -20 -78M24 -102H38Q38 -80 20 -78', '#e39d00', 6) +
      ret(-5, -62, 10, 16, 2, '#e39d00') +
      ret(-16, -48, 32, 15, 4, '#7a5200') +
      forma('M0 -101l4 8.500 9 1 -7 6.500 2 9 -8 -4.500 -8 4.500 2 -9 -7 -6.500 9 -1Z', BRANCO),
  ),
  biblioteca: lugar(
    64,
    livro(-22, 116, '#1b5cf3', '#1343b8') +
      livro(-44, 98, VERMELHO, '#cf3b49') +
      livro(-66, 108, VERDE, '#0b7a54') +
      forma(
        'M0 -74Q-24 -92 -52 -84V-116Q-24 -124 0 -106Q24 -124 52 -116V-84Q24 -92 0 -74Z',
        BRANCO,
      ) +
      forma('M0 -74Q24 -92 52 -84V-116Q24 -124 0 -106Z', '#e6ecf6') +
      traco(
        'M-42 -104Q-26 -108 -12 -99M-42 -94Q-26 -98 -12 -89M42 -104Q26 -108 12 -99',
        '#aab6ca',
        4,
      ) +
      ret(14, -114, 8, 20, 1, AMARELO),
  ),
  turbina: lugar(
    34,
    forma('M-5 0L-3 -96H3L5 0Z', '#dfe6f1') +
      [18, 138, 258]
        .map(
          (a) =>
            `<g transform="translate(0 -98) rotate(${a})">${forma('M-4 0Q-9 -26 0 -58Q7 -26 4 0Z', BRANCO) + forma('M0 -58Q7 -26 4 0H0Z', '#cdd7e6')}</g>`,
        )
        .join('') +
      bola(0, -98, 7, '#5b6785'),
  ),
  mercado: lugar(
    74,
    ret(-60, -72, 120, 72, 5, '#fff1cf') +
      ret(-48, -34, 46, 26, 3, '#bfe3ff') +
      ret(12, -44, 32, 44, 3, '#0b7a54') +
      bola(20, -22, 3, AMARELO) +
      ret(-66, -86, 132, 16, 5, '#0b7a54') +
      [0, 1, 2, 3, 4, 5]
        .map((i) =>
          forma(
            `M${-66 + i * 22} -70H${-44 + i * 22}V-60A11 10 0 0 1 ${-66 + i * 22} -60Z`,
            i % 2 ? '#fff' : '#16aa72',
          ),
        )
        .join('') +
      bola(-34, -22, 7, VERMELHO) +
      bola(-20, -20, 7, AMARELO) +
      bola(0, -106, 19, AMARELO) +
      bola(0, -106, 13, '#ffe08a') +
      traco('M0 -113V-99M4 -110Q-6 -112 -4 -107T4 -101Q-2 -100 -5 -102', '#7a5200', 2.6),
  ),
  planta: lugar(
    50,
    forma('M-34 -34H34L26 0H-26Z', '#c65b4e') +
      ret(-39, -42, 78, 12, 4, '#e27a66') +
      traco('M0 -42V-104M0 -64Q-22 -66 -28 -84M0 -78Q22 -80 28 -98', '#0b7a54', 6) +
      alvos(
        [
          [-30, -90],
          [30, -104],
          [0, -120],
        ],
        [15, AMARELO],
        [9, '#ffe08a'],
      ) +
      forma('M0 -56Q18 -48 30 -60Q18 -74 0 -56Z', '#58ce83') +
      forma('M0 -70Q-20 -100 -34 -58Q-14 -50 0 -70Z', VERDE),
  ),
  cesta: lugar(
    62,
    forma('M-50 -44H50L40 0H-40Z', '#c98a54') +
      traco('M-46 -28H46M-42 -13H42M-24 -44L-20 0M0 -44V0M24 -44L20 0', '#e0a972', 4) +
      ret(-56, -52, 112, 11, 5, '#925b46') +
      traco('M-40 -50Q-36 -112 0 -112T40 -50', '#925b46', 7) +
      bola(-22, -62, 14, VERMELHO) +
      bola(6, -66, 15, VERDE) +
      bola(30, -60, 11, AMARELO) +
      `<g transform="rotate(14 58 -84)">${forma('M42 -100H66L78 -84L66 -68H42Z', BRANCO) + bola(68, -84, 3.6, MARINHO) + traco('M48 -88H60M48 -79H57', VERDE, 4)}</g>`,
  ),
  escola: lugar(
    76,
    ret(-66, -54, 132, 54, 4, '#ffe7a5') +
      ret(-24, -80, 48, 80, 4, '#fff5d1') +
      forma('M-74 -54L-62 -72H-24V-54ZM74 -54L62 -72H24V-54Z', '#cf3b49') +
      forma('M-32 -78L0 -106L32 -78Z', VERMELHO) +
      bola(0, -76, 9, BRANCO) +
      traco('M0 -76V-82M0 -76L4 -74', MARINHO, 3) +
      [-56, -40, 30, 46].map((x) => jan(x, -40, 11, 16)).join('') +
      forma('M-12 0V-28A12 12 0 0 1 12 -28V0Z', MARINHO) +
      ret(-2, -128, 4, 24, 1, MARINHO) +
      forma('M2 -128L24 -121L2 -113Z', '#1b5cf3'),
  ),
  mural: lugar(
    66,
    traco('M-40 0L-30 -40M40 0L30 -40', MADEIRA, 8) +
      ret(-62, -110, 124, 78, 7, MADEIRA) +
      ret(-54, -102, 108, 62, 4, '#fff8e8') +
      ret(-46, -94, 30, 26, 3, '#36a3ee') +
      bola(-31, -81, 7, AMARELO) +
      ret(-10, -94, 26, 20, 3, '#ff9bc4') +
      ret(22, -94, 24, 34, 3, '#58ce83') +
      forma('M-46 -60H-16V-48H-46Z', AMARELO) +
      ret(-10, -68, 26, 20, 3, ROXO) +
      traco('M24 -52H44', MARINHO, 4) +
      bola(-31, -96, 3, VERMELHO) +
      bola(3, -96, 3, VERMELHO) +
      bola(34, -96, 3, VERMELHO),
  ),
  robo: lugar(
    52,
    ret(-34, -56, 68, 48, 10, '#36a3ee') +
      ret(-20, -46, 40, 22, 5, '#d8f0ff') +
      bola(-9, -35, 5, VERDE) +
      bola(9, -35, 5, AMARELO) +
      ret(-26, -10, 16, 11, 4, MARINHO) +
      ret(10, -10, 16, 11, 4, MARINHO) +
      ret(-30, -104, 60, 42, 12, '#7fd0ff') +
      ret(-21, -95, 42, 24, 8, MARINHO) +
      bola(-9, -83, 5, '#58e6a9') +
      bola(9, -83, 5, '#58e6a9') +
      traco('M0 -104V-118', MARINHO, 4) +
      bola(0, -121, 6, VERMELHO) +
      traco('M-34 -44L-52 -58M34 -44L52 -30', '#36a3ee', 9) +
      bola(-54, -60, 7, MARINHO) +
      bola(54, -28, 7, MARINHO),
  ),
  fatias: lugar(
    60,
    ret(-5, -34, 10, 34, 3, MADEIRA) +
      bola(0, -74, 46, '#c98a54') +
      bola(0, -74, 40, '#ffd766') +
      forma('M0 -74V-114A40 40 0 0 1 34.600 -54Z', VERMELHO) +
      forma('M0 -74L34.600 -54A40 40 0 0 1 -34.600 -54Z', '#58ce83') +
      traco('M0 -74V-114M0 -74L34.600 -54M0 -74L-34.600 -54', BRANCO, 4) +
      bola(0, -74, 5, BRANCO) +
      ret(-26, -8, 52, 9, 4, '#7d4a2a'),
  ),
  tendaPistas:
    tenda(0, 0, 0.96) +
    bola(46, -36, 21, MARINHO) +
    bola(46, -36, 15, '#d8f0ff') +
    forma('M36 -44A14 14 0 0 1 48 -50', 'none', BRANCO, 4) +
    traco('M60 -20L74 -4', MADEIRA, 9),
  dados: lugar(
    60,
    `<g transform="rotate(-8 -24 -28)">${
      ret(-54, -56, 56, 56, 11, BRANCO) +
      ret(-54, -8, 56, 9, 5, '#cdd7e6') +
      alvos(
        [
          [-40, -42],
          [-12, -42],
          [-26, -28],
          [-40, -14],
          [-12, -14],
        ],
        [5, VERMELHO],
      )
    }</g><g transform="rotate(12 30 -60)">${
      ret(2, -92, 48, 48, 10, ROXO) +
      alvos(
        [
          [14, -80],
          [26, -68],
          [38, -56],
        ],
        [4.6, BRANCO],
      )
    }</g>` +
      ret(8, -34, 48, 34, 5, '#ffd766') +
      ret(8, -34, 48, 8, 4, AMARELO),
  ),
  cabine: lugar(
    58,
    ret(-46, -104, 92, 104, 8, '#1b5cf3') +
      ret(-46, -104, 20, 104, 8, '#5d8cff') +
      ret(-36, -92, 72, 46, 5, MARINHO) +
      traco('M-24 -78L-14 -70L-24 -62M-6 -62H12', '#58e6a9', 5) +
      ret(-54, -38, 108, 11, 4, '#fff1cf') +
      ret(-26, -48, 52, 10, 3, '#d6deea') +
      ret(-32, -22, 64, 16, 3, '#1343b8') +
      ret(-30, -122, 60, 17, 5, AMARELO) +
      traco('M-16 -113.500H16', MARINHO, 4),
  ),
  placar: lugar(
    66,
    ret(-48, -34, 9, 34, 2, '#5b6785') +
      ret(39, -34, 9, 34, 2, '#5b6785') +
      ret(-62, -112, 124, 80, 8, MARINHO) +
      ret(-54, -88, 50, 46, 4, '#101a33') +
      ret(4, -88, 50, 46, 4, '#101a33') +
      traco('M-36 -78H-22V-66H-36V-53H-22', AMARELO, 5) +
      traco('M22 -78H36V-53M22 -66H36', '#58e6a9', 5) +
      ret(-28, -106, 56, 11, 3, VERMELHO) +
      bola(-46, -100, 4, AMARELO) +
      bola(46, -100, 4, AMARELO),
  ),
  portal: lugar(
    64,
    forma('M-52 0V-60A52 50 0 0 1 52 -60V0H30V-56A30 30 0 0 0 -30 -56V0Z', '#0e7c86') +
      forma('M-52 0V-60A52 50 0 0 1 0 -110V-86A30 30 0 0 0 -30 -56V0Z', '#2fb3bd') +
      ret(-58, -8, 34, 9, 3, '#5b6785') +
      ret(24, -8, 34, 9, 3, '#5b6785') +
      bola(0, -118, 13, AMARELO) +
      forma(
        'M0 -125l2.200 4.600 5 .6 -3.700 3.500 1 5 -4.500 -2.500 -4.500 2.500 1 -5 -3.700 -3.500 5 -.6Z',
        BRANCO,
      ) +
      [-41, 41].map((x) => bola(x, -34, 4, BRANCO) + bola(x, -54, 4, BRANCO)).join(''),
  ),
}
export type NomeDoMarco = keyof typeof MARCOS
