// Documento isolado da Estação dos Comandos. Dados e canal privado vêm do Kids.
const { intro, done, games, missions, words, notes, statements, invites, msg, recados, evidence } =
  roteiro
const icon = (k, cl = '') =>
  '<svg class="ic ' +
  cl +
  '" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">' +
  (icons[k] || '') +
  '</svg>'

const star = (yes) => icon('star', yes ? 'gold' : 'empty')
const zappy = (s = 'happy') =>
  '<img class="zappy" alt="Zappy" draggable="false" src="' + images[s] + '">'
const svg = (v, stuff, cl = '') =>
  '<svg aria-hidden="true" viewBox="' +
  v +
  '" class="' +
  cl +
  '" xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round">' +
  stuff +
  '</svg>'
const g = (x, y, s, body, extra = '') =>
  '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')" ' + extra + '>' + body + '</g>'
const el = (x, y, w, h, c) =>
  '<ellipse cx="' + x + '" cy="' + y + '" rx="' + w + '" ry="' + h + '" fill="' + c + '"/>'
const ball = (x, y, r, c) => el(x, y, r, r, c)
const rect = (x, y, w, h, r, c) =>
  '<rect x="' +
  x +
  '" y="' +
  y +
  '" width="' +
  w +
  '" height="' +
  h +
  '" rx="' +
  r +
  '" fill="' +
  c +
  '"/>'
const path = (d, c, s = 'none', w = 0) =>
  '<path d="' + d + '" fill="' + c + '" stroke="' + s + '" stroke-width="' + w + '"/>'
const line = (d, s, w) => path(d, 'none', s, w)
const white = '#fff',
  ink = '#172845',
  blue = '#2764ed',
  yellow = '#ffc02e',
  red = '#f45858',
  leaf = '#16aa72',
  navy = '#293d66'
function pine(x, y, s = 1, c = 0) {
  const b = ['#0c875e', '#009388', '#347dcc'][c],
    h = ['#58ce83', '#45c79b', '#58c6d9'][c]
  return g(
    x,
    y,
    s,
    el(0, 0, 22, 6, '#17365b20') +
      rect(-4, -24, 8, 24, 3, '#925b46') +
      path(
        'M0 -70 Q-4 -70 -9 -60 L-24 -23 Q-28 -13 -17 -12 L17 -12 Q28 -13 24 -23 L9 -60 Q4 -70 0 -70',
        b,
      ) +
      path('M0 -70 Q-4 -70 -9 -60 L-22 -29 Q6 -31 7 -64 Q3 -70 0 -70', h),
  )
}
function bush(x, y, s = 1) {
  return g(
    x,
    y,
    s,
    el(0, 0, 30, 6, '#152f4a20') +
      path('M-28 -1C-34 -17 -19 -22 -14 -16C-12 -40 15 -35 16 -15C32 -26 37 -4 26 -1Z', '#1cab7b') +
      path('M-28 -1Q-30 -15 -14 -15Q3 -5 9 -1Z', '#8dd758') +
      ball(0, -22, 4, '#fff494') +
      ball(20, -11, 4, white),
  )
}
function clouds(x, y, s) {
  return g(
    x,
    y,
    s,
    path('M0 0C-6 -19 15 -28 26 -19C26 -55 79 -53 82 -19C102 -31 118 -14 116 0Z', '#ffffffda'),
  )
}
const loop = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
const shape = (body, w = 3, c = ink) =>
  '<g stroke="' + c + '" stroke-width="' + w + '">' + body + '</g>'
const pink = '#a81959',
  violet = '#8454d8',
  cyan = '#6cd9f3',
  gold = '#ffb623',
  cream = '#ffefbc'
function flower(c = red) {
  return (
    loop(6, (i) => ball(13 * Math.cos(i * 1.047), 13 * Math.sin(i * 1.047), 10, c)) +
    ball(0, 0, 9, '#ffdf43')
  )
}
function house(c = red, b = false, f = false) {
  return (
    el(50, 94, 49, 6, '#4968472b') +
    shape(
      rect(14, 34, 72, 59, 4, '#fff5d0') +
        rect(40, 61, 21, 32, 4, '#995338') +
        ball(54, 78, 2, yellow) +
        [20, 66].map((x) => rect(x, 60, 14, 17, 2, cyan)).join('') +
        path('M4 40L25 12Q27 9 32 9H69Q72 9 75 12L96 40Q99 47 91 47H9Q1 47 4 40Z', c) +
        line('M17 35L27 21', '#ffffffad', 4),
      3.4,
    ) +
    (b ? g(6, -10, 0.88, bell()) : '') +
    (f ? g(16, 85, 0.44, flower('#ff6ca6')) + g(83, 84, 0.43, flower('#995aea')) : '')
  )
}
const shine = path('M0 -10Q1 -1 9 0Q1 1 0 10Q-1 1 -9 0Q-1 -1 0 -10', white)
const letter = shape(
  rect(5, 18, 90, 66, 9, '#fffaf4') +
    path('M10 76L49 45L90 76', '#ffeace') +
    path('M7 25L43 54Q50 60 57 54L93 25', '#fff') +
    ball(50, 54, 12, red) +
    ball(50, 54, 5, yellow),
  4,
)
const starArt = shape(
  path('M50 8L64 34L94 39L72 61L76 91L50 77L24 91L28 61L6 39L36 34Z', yellow),
  4,
)
const computer = shape(
  rect(43, 67, 15, 23, 2, '#92a6dc') +
    rect(25, 87, 50, 7, 3, '#a0b4e4') +
    rect(3, 9, 94, 66, 9, '#494484') +
    rect(10, 16, 80, 49, 4, '#85e1ff') +
    line('M39 31L29 41L39 51M61 31L71 41L61 51M55 27L45 55', navy, 5),
  3.7,
)
const art = (stuff, cl = 'pic') => svg('-9 -9 118 116', stuff, cl)
function roundTree(x, y, s, b = 0) {
  return g(
    x,
    y,
    s,
    el(0, 0, 36, 10, '#266e5929') +
      line('M0 -55L0 -4', '#9a6640', 11) +
      el(0, -62, 34, 45, b ? '#098778' : '#2aa567') +
      el(-4, -71, 30, 37, b ? '#25bf98' : '#6dcc52') +
      el(-9, -88, 15, 9, b ? '#65dca9' : '#aff072') +
      line('M0 -21V-56M0 -38L-12 -49M0 -31L12 -44', '#865b46', 5) +
      (b ? '' : ball(18, -69, 5, red) + ball(-21, -61, 5, red)),
  )
}
function kite(x, y, s) {
  return g(
    x,
    y,
    s,
    line('M0 0q21 27 -2 48t1 44', '#6b627e', 2) +
      path('M0 0L-25 -45L0 -68L24 -45Z', '#ffbf27') +
      path('M0 0V-45H-25ZM0 -68L24 -45H0Z', '#f05568') +
      path('M0 57l-10 -9v14l21 -5v14Z', violet),
  )
}
const moon = shape(
  path('M56 7C-7 11 -1 103 61 93Q85 89 95 65C45 79 25 31 56 7Z', '#ffd454') +
    path('M77 12L82 24L96 26L86 36L88 50L76 42L63 49L66 35L56 25L70 24Z', '#fff3bd'),
  3.8,
)
const wheel = (x) => shape(ball(x, 80, 14, '#385273') + ball(x, 80, 7, cyan), 3.7)
const engine =
  shape(
    rect(8, 18, 42, 52, 6, red) +
      rect(16, 26, 23, 20, 4, '#dff8ff') +
      rect(2, 10, 55, 12, 5, yellow) +
      rect(67, 22, 12, 29, 2, navy) +
      rect(61, 17, 24, 9, 3, red) +
      rect(46, 41, 44, 29, 8, '#209be9') +
      rect(4, 63, 90, 11, 4, yellow) +
      rect(80, 39, 12, 27, 4, '#63d8ed') +
      ball(92, 46, 7, '#ffe173') +
      line('M55 47V59', white, 3),
    3.6,
  ) +
  wheel(24) +
  wheel(62) +
  line('M24 80H62', '#f5ac3a', 5)
const toyBall = shape(
  ball(50, 50, 40, red) +
    path('M13 34Q44 20 79 78Q61 94 36 87Q42 51 13 34', yellow) +
    path('M41 11Q85 7 90 49Q75 36 41 11', cyan) +
    ball(43, 34, 8, white),
)
function box(bolas) {
  const lugares = [
    [21, -12],
    [-3, -8],
    [44, -8],
  ]
  return (
    shape(
      path('M9 36L23 14H77L91 36L76 71H24Z', '#9d503a') +
        path('M9 36H91V86H9Z', '#f6aa55') +
        rect(3, 34, 94, 11, 3, '#ffda83') +
        rect(37, 56, 26, 10, 4, '#fff5d2'),
      3.5,
    ) + loop(bolas, (i) => g(...lugares[i], bolas > 1 ? 0.5 : 0.58, toyBall))
  )
}
function robot(pose) {
  const wave = pose === 'wave',
    clap = pose === 'clap',
    jump = pose === 'jump'
  return g(
    0,
    jump ? -12 : 0,
    1,
    shape(
      line(
        'M37 72L' + (jump ? '21 83' : '35 90') + ' M63 72L' + (jump ? '79 83' : '65 90'),
        navy,
        10,
      ) +
        rect(24, 43, 52, 36, 11, '#8565eb') +
        rect(36, 55, 28, 14, 5, white) +
        ball(50, 62, 4, red) +
        line('M50 17V7', navy, 4) +
        ball(50, 5, 5, gold) +
        rect(11, 17, 78, 26, 9, cyan) +
        rect(17, 12, 66, 37, 12, '#ac9af9') +
        rect(23, 18, 54, 25, 10, ink) +
        ball(38, 29, 4, '#65f4f3') +
        ball(62, 29, 4, '#65f4f3') +
        line('M46 34Q50 38 54 34', white, 2),
      3.3,
    ) +
      shape(
        line(
          clap
            ? 'M23 55L19 67L42 62M77 55L81 67L58 62'
            : wave
              ? 'M22 55L12 72M77 55L91 46L95 26'
              : jump
                ? 'M22 56L7 38M78 56L93 38'
                : 'M22 55L12 72M78 55L88 72',
          navy,
          9,
        ) +
          ball(clap ? 42 : jump ? 7 : 12, clap ? 62 : jump ? 38 : 72, 8, yellow) +
          ball(
            clap ? 58 : jump ? 93 : wave ? 95 : 88,
            clap ? 62 : jump ? 38 : wave ? 26 : 72,
            8,
            yellow,
          ),
        3,
      ),
  )
}
function speaker(on = true) {
  return (
    shape(
      rect(15, 4, 70, 92, 12, '#586fa4') +
        rect(23, 10, 54, 80, 9, '#2f3f6e') +
        ball(50, 26, 10, cyan) +
        ball(50, 62, 22, on ? yellow : '#8696b8') +
        ball(50, 62, 10, navy) +
        ball(50, 62, 4, white),
      3.5,
    ) +
    (on
      ? line('M90 44Q105 62 90 79M10 44Q-5 62 10 79', '#178dd0', 5)
      : line('M21 13L79 88', '#ef4651', 8))
  )
}
const tablet = (capa) =>
  shape(
    (capa ? rect(8, 14, 84, 72, 12, '#8054d8') : '') +
      rect(14, 20, 72, 60, 8, '#293858') +
      rect(21, 27, 58, 46, 4, '#8fdcf5') +
      path('M21 62L42 45L56 58L66 50L79 62V73H21Z', '#58ce83'),
  )
const copo = () =>
  shape(path('M26 14H74L66 90H34Z', '#e9f8ff') + path('M29 40H71L66 90H34Z', '#5cc0ef'))
const fio = (rasgado) =>
  shape(
    rect(6, 30, 30, 42, 7, '#ffffff') +
      rect(0, 38, 7, 7, 2, '#a0bdcc') +
      rect(0, 57, 7, 7, 2, '#a0bdcc') +
      (rasgado
        ? line('M36 51Q50 74 60 52', navy, 7) +
          line('M74 46Q84 30 98 46', navy, 7) +
          line('M60 52L67 44M60 52L70 56M74 46L66 60M74 46L68 38', '#e9a119', 3)
        : line('M36 51Q52 78 66 50T98 46', navy, 7)),
  )
const livro = shape(
  path('M10 22Q30 12 50 24Q70 12 90 22V82Q70 72 50 84Q30 72 10 82Z', '#f45858') +
    line('M50 24V84', navy, 3),
)
const microphone = shape(
  rect(30, 5, 40, 61, 19, '#ff8eae') +
    line('M19 43Q19 77 50 77Q81 77 81 43M50 77V93M30 94H70', navy, 6) +
    line('M32 25H44M32 37H44M68 25H56M68 37H56', navy, 3),
  4,
)
const piano = shape(
  rect(2, 22, 96, 60, 7, white) +
    loop(6, (i) => line('M' + (16 + 14 * i) + ' 25v54', navy, 2)) +
    [10, 24, 52, 66, 80].map((x) => rect(x, 23, 10, 32, 2, ink)).join(''),
  4,
)
const badge = shape(
  path('M50 3Q64 16 91 17V47Q88 79 50 96Q12 79 9 47V17Q33 15 50 3Z', '#48d3ad') +
    path('M50 14Q66 25 80 26V48Q77 71 50 83Q23 71 20 48V26Q38 24 50 14Z', leaf) +
    line('M33 47L45 59L68 34', white, 9),
  4,
)
const invite =
  shape(
    rect(16, 4, 68, 75, 7, '#fff0c5') +
      rect(6, 36, 88, 54, 6, '#ffbd41') +
      path('M7 41L50 73L93 41V87H7Z', '#ff797d'),
    3.7,
  ) + g(26, 3, 0.48, starArt)
const station = shape(
  rect(9, 32, 82, 55, 3, cream) +
    path('M0 42L12 18H89L100 42Z', red) +
    rect(36, 45, 28, 44, 6, '#985f5a') +
    rect(15, 51, 13, 20, 1, cyan) +
    rect(72, 51, 13, 20, 1, cyan) +
    ball(50, 27, 20, white) +
    line('M50 14V27L61 32', navy, 3),
)
const landmarks = [
  engine,
  robot('wave'),
  box(true),
  speaker() + g(-10, 37, 0.66, microphone),
  invite,
  badge,
]
function rail(d, w) {
  return (
    line(d, '#fff1bc', w + 21) +
    '<path d="' +
    d +
    '" stroke="#ac7753" stroke-width="' +
    (w + 9) +
    '" fill="none" stroke-dasharray="5 10" stroke-linecap="butt"/>' +
    line(d, '#57617a', w) +
    line(d, '#f6d797', w - 7)
  )
}
function village(m) {
  const w = m ? 400 : 1200,
    h = m ? 800 : 560
  let v =
    rect(0, 0, w, h, 0, '#a7e4ff') +
    ball(w * 0.7, 50, 35, '#ffe390') +
    clouds(26, 47, 0.8) +
    clouds(w * 0.64, 66, 0.84) +
    clouds(w * 0.36, 37, 0.6)
  for (let i = 0; i < (m ? 3 : 9); i++)
    v += g(
      i * 160 + 10,
      128,
      1,
      path('M-120 0L-16 -89Q-3 -101 13 -86L101 0Z', i % 2 ? '#6cbbc0' : '#74c9b7') +
        path('M-41 -66L-16 -89Q-4 -101 13 -86L34 -65L5 -74L-8 -62L-22 -73Z', '#fff9e5'),
    )
  v += rect(0, 105, w, h - 105, 0, '#b6e492') + loop(m ? 10 : 26, (i) => bush(48 * i, 119, 1.36))
  v += loop(53, (i) =>
    g(
      (i * 159) % w,
      127 + ((i * 79) % (h - 136)),
      0.6 + (i % 4) * 0.14,
      line('M0 0l-4 -6M6 0l2 -5', '#81c370', 4) +
        (i % 3 ? '' : g(14, 3, 0.33, flower(i % 2 ? white : '#ff83ae'))),
    ),
  )
  const river = m ? 'M-20 462Q170 570 424 505' : 'M-40 278Q177 344 413 278T815 285Q919 332 888 591'
  v += line(river, '#dff9d2', 76) + line(river, '#72d6f8', 64)
  v += rail(
    m
      ? 'M-10 181Q191 83 303 149T311 386Q218 437 105 403T105 646Q238 683 410 622'
      : 'M-30 181C210 220 264 138 449 195S716 150 974 180C1162 204 1130 423 966 411S751 466 576 415S190 409 -30 447',
    m ? 13 : 18,
  )
  if (!m) {
    v +=
      g(353, 30, 1.04, station) +
      g(758, 51, 0.77, house('#7d64dd')) +
      g(827, 66, 0.6, house('#f18564')) +
      kite(1110, 86, 0.9)
    v += g(393, 153, 0.37, engine)
    v += [
      [25, 159, 1],
      [92, 152, 0.7],
      [475, 151, 0.9],
      [709, 124, 0.57],
      [1168, 179, 1.1],
      [1137, 298, 0.86],
      [100, 397, 0.82],
      [46, 410, 0.87],
      [374, 490, 1.01],
      [461, 384, 0.8],
      [807, 515, 0.96],
      [1143, 456, 1.16],
      [713, 327, 0.72],
    ]
      .map(([x, y, s], i) => (i % 3 === 1 ? pine(x, y, s * 1.45) : roundTree(x, y, s, i % 2)))
      .join('')
    v +=
      loop(14, (i) => bush(93 * i, 548 + (i % 2) * 13, 1.76)) +
      g(61, 279, 0.48, boat(0, 0, 1)) +
      boat(840, 323, 0.39)
  } else
    v +=
      g(160, 33, 0.8, station) +
      roundTree(21, 98, 0.67) +
      roundTree(376, 97, 0.86, 1) +
      pine(197, 325, 1.11) +
      bush(20, 320) +
      boat(210, 532, 0.39) +
      pine(370, 743, 1.26) +
      kite(331, 63, 0.51) +
      loop(7, (i) => bush(58 * i, 808, 1.6))
  return svg('0 0 ' + w + ' ' + h, v, m ? 'village tall' : 'village wide').replace(
    '<svg ',
    '<svg preserveAspectRatio="none" ',
  )
}
function boat(x, y, s) {
  return g(
    x,
    y,
    s,
    shape(
      path('M3 48H87L71 69H20Z', '#e66342') +
        path('M40 3L7 42H40Z', '#fff') +
        path('M48 9V42H80Z', '#ffdb53'),
      3,
    ),
  )
}

const root = document.querySelector('main'),
  modal = document.querySelector('dialog')
let phrases = [],
  finishVoice,
  playing = 0,
  view = 'map',
  id = 0,
  r = 0,
  state = {},
  seq = 0,
  busy = false,
  auto = initial.auto !== false,
  say = '',
  tone = '',
  stored = initial.storage,
  slow = initial.slow,
  timer,
  ctx,
  osc
const data = {
  stars: [...initial.stars],
  drafts: {},
  last: initial.last,
  event: initial.estacao.event,
  theme: initial.estacao.theme || 'sky',
}
// Quantas figuras cabem no grupo que se repete.
const tamanho = (i, j) => ((i === 0 && j) || (i === 1 && j === 2) ? 3 : 2)
const modelo = () => (id ? ['clap', 'jump'] : r ? ['star', 'moon', 'moon'] : ['star', 'moon'])
const cuidados = ['cup', 'edge', 'cable', 'cover', 'book']
function newState(i, j) {
  const pair =
    i === 0 && j === 2 ? ['star', 'moon', 'moon'] : i === 1 && j === 1 ? ['jump', 'clap'] : []
  return {
    pair,
    repeat: i !== 0 || j > 0,
    count: i === 0 && j === 2 ? 4 : i === 1 && j === 1 ? 2 : 1,
    fim: '',
    cuidar: [],
    selected: -1,
    neg: false,
    inside: i === 2 && j === 1,
    truth: ['', ''],
    input: i === 3 && j === 2 ? 'key' : '',
    output: i === 3 && j === 0,
    power: j !== 2,
    choice: '',
    mark: '',
    heard: [],
    theme: '',
    trace: [],
    tick: -1,
    phase: 0,
  }
}
function restore(i, d) {
  if (!d || d.r !== data.stars[i] || d.r === 3) return
  const out = newState(i, d.r)
  for (const k of ['repeat', 'neg', 'inside', 'output', 'power'])
    if (typeof d[k] === 'boolean') out[k] = d[k]
  if (
    Array.isArray(d.pair) &&
    d.pair.length <= tamanho(i, d.r) &&
    d.pair.every((x) => (i === 0 ? ['star', 'moon'] : ['jump', 'clap', 'wave']).includes(x))
  )
    out.pair = d.pair
  if (
    Array.isArray(d.truth) &&
    d.truth.length === 2 &&
    d.truth.every((x) => ['', 'yes', 'no'].includes(x))
  )
    out.truth = d.truth
  if (Array.isArray(d.heard))
    out.heard = [...new Set(d.heard.filter((x) => ['ride', 'dance'].includes(x)))]
  if (['sky', 'garden', 'space'].includes(d.theme)) out.theme = d.theme
  if ([1, 2, 3, 4, 5].includes(d.count)) out.count = d.count
  if (['key', 'mic'].includes(d.input)) out.input = d.input
  if (['ride', 'dance', 'hide', 'exit', 'adult', 'prize', 'half', 'pass'].includes(d.choice))
    out.choice = d.choice
  if (['fim-star', 'fim-moon'].includes(d.fim)) out.fim = d.fim
  if (Array.isArray(d.cuidar)) out.cuidar = cuidados.filter((k) => d.cuidar.includes(k))
  if (['drawTrain', 'drawBot'].includes(d.mark)) out.mark = d.mark
  out.helped = d.helped === true
  out.r = d.r
  return out
}
games.forEach((_, i) => {
  const d = restore(i, initial.drafts[i])
  if (d) data.drafts[i] = d
})
function save() {
  port.postMessage({ type: 'draft', last: data.last, drafts: data.drafts, auto, slow })
}
const total = () => data.stars.reduce((a, b) => a + b, 0),
  current = () =>
    data.stars[data.last] !== 3
      ? data.last
      : data.stars.findIndex((v, i) => data.drafts[i]) >= 0
        ? data.stars.findIndex((v, i) => data.drafts[i])
        : data.stars.findIndex((v) => v < 3),
  game = () => games[id],
  row = () => game().rounds[r]
function highlight(m) {
  document.querySelectorAll('.spoken').forEach((b) => {
    b.classList.remove('spoken')
  })
  if (!m) return
  const focus =
    (view === 'play' && id === 4 && r === 2 && Object.values(recados).includes(m)
      ? root.querySelector('[data-go="hear:' + (m === recados.ride ? 'ride' : 'dance') + '"]')
      : null) ||
    Array.from(document.querySelectorAll('button[data-go],.statement')).find(
      (b) =>
        b.dataset.voice === m ||
        b.getAttribute('aria-label') === m ||
        b.querySelector('.spotName')?.textContent === m,
    )
  focus?.classList.add('spoken')
}
function endVoice(completed) {
  if (finishVoice) finishVoice(completed)
  finishVoice = null
  phrases = []
  highlight()
  showVoice(false)
}
function stopVoice() {
  if (phrases.length) port.postMessage({ type: 'stopNarration' })
  playing++
  endVoice(false)
}
function speak(...messages) {
  stopVoice()
  if (!initial.narracao) return false
  phrases = messages.filter(Boolean)
  if (!phrases.length) return false
  showVoice(true)
  port.postMessage({ type: 'narrate', id: playing, texts: phrases })
  return new Promise((resolve) => {
    finishVoice = resolve
  })
}
const btn = (go, name, inner, cls = '', attrs = '') =>
  `<button type="button" class="${cls}" data-go="${go}" aria-label="${name}" ${attrs}>${inner}</button>`
const sound = () =>
  !initial.narracao
    ? ''
    : btn('listen', 'Ouvir', icon('volume-2') + '<span>Ouvir</span>', 'btn sunny listen')
function showVoice(on) {
  const b = modal.open ? modal.querySelector('.listen') : root.querySelector('.listen')
  if (!b) return
  const caption = on ? 'Parar' : 'Ouvir'
  b.setAttribute('aria-label', caption)
  b.innerHTML = icon(on ? 'pause' : 'volume-2') + '<span>' + caption + '</span>'
  b.classList.toggle('voicing', on)
}
const back = () =>
  btn(
    view === 'map' ? 'shelf' : 'map',
    view === 'map' ? 'Voltar à trilha' : 'Voltar ao mapa',
    icon('arrow-left'),
    'btn back',
  )
const stars = (n, play = false) =>
  '<span class="stars" role="img" aria-label="' +
  n +
  ' de 3 estrelas">' +
  loop(3, (i) => '<i class="' + (play && i === n ? 'now' : '') + '">' + star(i < n) + '</i>') +
  '</span>'
const cta = (cmd, label, ic = 'arrow-right', off = false) =>
  btn(
    cmd,
    label,
    (ic === 'check' ? '<i>' + icon(ic) + '</i>' : '') + label + (ic === 'check' ? '' : icon(ic)),
    'btn mainbtn big',
    off ? 'disabled' : '',
  )
function stop() {
  stopVoice()
  seq++
  busy = false
  clearTimeout(timer)
  if (osc) {
    try {
      osc.stop()
    } catch {}
  }
}
function chirp(bird = false) {
  if (osc)
    try {
      osc.stop()
    } catch {}
  if (bird) {
    root.querySelector('.tablet')?.classList.add('listening')
    clearTimeout(timer)
    timer = setTimeout(() => root.querySelector('.tablet')?.classList.remove('listening'), 1250)
  }
  try {
    ctx ??= new AudioContext()
    ctx.resume()
    osc = ctx.createOscillator()
    const o = osc,
      a = ctx.createGain(),
      t = ctx.currentTime
    o.connect(a)
    a.connect(ctx.destination)
    a.gain.value = 0
    const notes = bird
      ? r === 0
        ? [659, 659, 494, 494]
        : [1660, 2520, 1450, 2010, 1600]
      : [587, 784, 988]
    notes.forEach((v, i) => {
      const u = t + i * 0.145
      o.frequency.setValueAtTime(v, u)
      o.frequency.linearRampToValueAtTime(v * (bird && r ? 1.24 : 1), u + 0.11)
      a.gain.setTargetAtTime(0.06, u, 0.009)
      a.gain.setTargetAtTime(0, u + 0.08, 0.017)
    })
    o.start()
    o.stop(t + 1)
  } catch {}
}
function listen() {
  if (phrases.length) {
    stopVoice()
    return
  }
  if (modal.open && modal.dataset.kind === 'won')
    return speak(missions[id][0], missions[id][1], ...(total() === 18 ? [done] : []))
  if (view === 'map') return speak(say, ...games.map((g) => g.title))
  if (state.won)
    return speak(
      ...(id === 4 && r === 2 ? [recados[data.event]] : []),
      ...fala.ler(ask(), say),
      r === 2 ? words.end : words.next,
    )
  const opts = Array.from(
    root.querySelectorAll('button[data-voice]:not(:disabled),.statement'),
  ).map((x) => x.dataset.voice || x.getAttribute('aria-label'))
  const extras =
    id === 5 && r > 0 && !state.help
      ? [r === 1 ? msg.alertText : msg.ask]
      : id === 2 && r === 2
        ? [state.inside ? msg.afterBox : msg.beforeBox]
        : id === 4 && r === 2
          ? [invites[data.event]]
          : []
  speak(
    ...fala.ler(
      row()[0],
      ask(),
      guide(),
      say,
      extras,
      opts,
      id === 2 && r === 2 && !state.inside
        ? words.put
        : id < 2 || id === 3
          ? words.test
          : words.check,
    ),
  )
}
function map() {
  stop()
  view = 'map'
  port.postMessage({ type: 'tela', jogo: false })
  const n = current(),
    j = n < 0 ? 0 : n,
    resume = data.drafts[j] || data.stars[j] > 0
  say = n < 0 ? done : resume ? msg.resume : total() ? msg.nextMap : intro
  root.className = 'world'
  root.innerHTML =
    '<header>' +
    back() +
    '<div class="brand">' +
    art(computer) +
    '<div><h1>Estação dos Comandos</h1><small>Computação · Explorador · Intermediário</small></div></div><div class="space"></div><div class="meter">' +
    star(true) +
    total() +
    ' <small>/ 18</small></div>' +
    btn('adult', 'Para o adulto', icon('users') + '<span>Para o adulto</span>', 'btn adult') +
    sound() +
    '</header><section class="atlas" aria-label="Mapa da estação">' +
    village(false) +
    village(true) +
    '<ol>' +
    games
      .map((a, i) => {
        const s = data.stars[i],
          here = n === i,
          paused = !!data.drafts[i] || (s > 0 && s < 3)
        return (
          '<li class="' +
          (here ? 'here' : paused ? 'paused' : s === 3 ? 'complete' : '') +
          '" style="--x:' +
          [18.5, 50, 81.5, 81.5, 50, 18.5][i] +
          '%;--y:' +
          (i < 3 ? 29 : 73) +
          '%;--mx:' +
          [26, 74, 74, 26, 26, 74][i] +
          '%;--my:' +
          [20, 20, 50, 50, 80, 80][i] +
          '%;--hue:' +
          ['#ad185a', '#2564c8', '#7841bd', '#137c81', '#146c43', '#a4470a'][i] +
          '">' +
          btn(
            'open:' + i,
            i + 1 + '. ' + a.title + ', ' + s + ' de 3 estrelas' + (paused ? ', continuar' : ''),
            '<span class="emblem">' +
              art(landmarks[i]) +
              '</span><div class="plate"><span class="num">' +
              (i + 1) +
              '</span><span class="spotName">' +
              a.title +
              '</span>' +
              (paused || s === 3
                ? '<span class="pausedMark">' + icon(s === 3 ? 'check' : 'pause') + '</span>'
                : '') +
              stars(s) +
              '</div>',
            'node',
          ) +
          '</li>'
        )
      })
      .join('') +
    '</ol></section><footer>' +
    zappy(n < 0 ? 'celebrating' : 'happy') +
    '<p role="status">' +
    say +
    '</p><div class="space"></div>' +
    cta(
      'open:' + j,
      n < 0 ? 'Jogar de novo' : resume ? 'Continuar' : total() ? 'Próxima missão' : 'Começar',
    ) +
    '</footer>'
}
function info(kind) {
  stopVoice()
  const won = kind === 'won',
    n = current()
  modal.dataset.kind = kind
  modal.innerHTML =
    btn('close', 'Fechar', icon('x'), 'close') +
    (won
      ? zappy('celebrating') +
        '<h2>' +
        (n < 0 ? 'Estação completa!' : 'Missão cumprida!') +
        '</h2>' +
        stars(3) +
        '<p>' +
        game().title +
        ' · ' +
        total() +
        ' de 18 estrelas</p><div class="reward">' +
        art(prize()) +
        '<strong>' +
        missions[id][0] +
        '</strong><p>' +
        missions[id][1] +
        '</p></div><div class="row">' +
        sound() +
        btn('close', 'Mapa', icon('map') + 'Mapa', 'btn') +
        cta('open:' + (n < 0 ? id : n), n < 0 ? 'Jogar de novo' : 'Próxima missão') +
        '</div>'
      : '<h2>Para o adulto</h2><p>Computação · Explorador · Intermediário<br>7 e 8 anos · 6 missões · 18 rodadas</p>' +
        (initial.narracao
          ? '<label class="auto"><input id="voicePref" type="checkbox" ' +
            (auto ? 'checked' : '') +
            '>Narração automática</label><p>O botão Ouvir continua disponível com a narração automática desligada.</p>'
          : '') +
        '<label class="auto"><input id="slowPref" type="checkbox" ' +
        (slow ? 'checked' : '') +
        '>Mostrar os passos devagar</label><p><button data-go="bncc" class="coverage">Ver a cobertura da BNCC por faixa</button></p><p>Antes de testar, convide a criança a apontar o que vai acontecer. Depois, peça que mostre uma mudança. Vale responder com gestos, fala ou desenho.</p>' +
        games
          .map(
            (a, i) =>
              '<details><summary>' +
              (i + 1) +
              '. ' +
              a.title +
              '</summary><p><strong>' +
              a.bncc +
              '</strong><br>' +
              a.adult +
              '</p><ol class="observations">' +
              evidence[i]
                .map((item, j) => '<li><b>' + (j + 1) + '</b><span>' + item + '</span></li>')
                .join('') +
              '</ol><p>' +
              missions[i][1] +
              '</p></details>',
          )
          .join('') +
        '<p>Neste nível a criança pratica cinco habilidades principais. O mapa da BNCC distingue o básico, o intermediário e o avançado.</p><p>' +
        (stored
          ? 'As estrelas ficam na conta. As jogadas em andamento ficam neste navegador.'
          : 'As estrelas ficam na conta. O navegador não permitiu guardar os rascunhos.') +
        ' A conta, o som e o convite são simulados. O jogo não acessa o microfone nem envia dados pessoais.</p>' +
        btn('close', 'Voltar ao mapa', icon('arrow-left') + 'Voltar ao mapa', 'btn mainbtn'))
  modal.showModal()
  modal.scrollTop = 0
  modal.setAttribute('aria-label', won ? 'Missão cumprida' : 'Para o adulto')
  if (won && auto) speak(missions[id][0], missions[id][1], ...(n < 0 ? [done] : []))
}
modal.addEventListener('change', (e) => {
  if (e.target.id === 'voicePref') {
    auto = e.target.checked
    save()
  } else if (e.target.id === 'slowPref') {
    slow = e.target.checked
    save()
  }
})
function prize() {
  return id === 4 ? eventPic(data.event) : landmarks[id]
}
function draft() {
  if (!state.won && data.stars[id] < 3) {
    data.drafts[id] = { ...state, r }
    data.last = id
    save()
  }
}
function enter(i) {
  stop()
  id = i
  view = 'play'
  // A página tira o menu enquanto o jogo está aberto, como nos jogos de Matemática.
  port.postMessage({ type: 'tela', jogo: true })
  r = data.stars[i] % 3
  const d = data.drafts[i]
  if (data.stars[i] < 3) {
    data.last = i
    save()
  }
  start(restore(i, d))
}
/** As perguntas da rodada: a segunda aparece junto da primeira. */
function ask() {
  if (id === 2 && r === 2 && state.inside) return [fala.feita(row()[1]), msg.changed]
  return [row()[1]]
}
function hint() {
  if (id === 3 && state.phase === 1) return msg.soundRetry
  if (id === 2 && r === 2 && state.inside) return msg.afterHint
  if (id === 1 && r === 2 && state.count > 2) return msg.turnDot
  if (id === 0 && r === 1 && state.pair.join() === modelo().join()) return msg.clock
  return row()[2]
}
/** O que falta fazer antes de testar ou conferir. */
function falta() {
  const s = state
  if (id < 2) {
    if (s.selected >= 0) return msg.choose
    if (s.pair.length === tamanho(id, r)) return 'Falta escolher o último vagão.'
    if (s.pair.length) return id ? msg.step : msg.waiting
    return id ? 'Falta escolher o primeiro movimento.' : 'Falta escolher a primeira figura.'
  }
  if (id === 2)
    return r < 2
      ? 'Falta marcar verdadeiro ou falso.'
      : s.truth.some(Boolean)
        ? msg.oneMore
        : s.inside
          ? 'Falta marcar as duas frases.'
          : msg.incomplete
  if (id === 3) return 'Falta escolher a peça por onde o som entra.'
  if (id === 4) {
    if (!r) return s.choice ? 'Falta escolher o carimbo.' : 'Falta escolher a festa.'
    if (r === 1)
      return s.choice ? 'Falta escolher o enfeite.' : 'Falta escolher a palavra do convite.'
    return s.heard.length < 2 ? msg.listenBoth : 'Falta marcar um dos recados.'
  }
  return r === 2 ? 'Falta marcar o que precisa mudar na mesa.' : 'Falta escolher uma ação.'
}
function guide() {
  const s = state
  if (id === 2 && r === 2) {
    if (!s.inside && s.truth.every(Boolean))
      return s.truth.join() === 'no,yes' ? msg.put : msg.before
    if (s.truth.filter(Boolean).length === 1) return msg.oneMore
    if (s.inside) return msg.changed
  }
  if (id < 2 && s.pair.length && s.pair.length < tamanho(id, r)) return id ? msg.step : msg.waiting
  if (id === 4 && r === 1 && s.choice && !s.theme) return msg.theme
  if (id === 4 && r === 1 && s.theme && !s.choice) return msg.text
  if (id === 4 && r === 2 && s.heard.length === 2) return msg.chooseAudio
  if (id === 4 && r === 0 && s.choice && !s.mark) return msg.pick
  if (id === 0 && r === 1 && ready()) return msg.clock
  return row()[1]
}
function start(d) {
  stop()
  state = d || newState(id, r)
  say = guide()
  tone = ''
  render()
  if (auto) speak(...fala.ler(row()[0], ask(), say))
  if (keyboard) root.querySelector('.stage h2')?.focus({ preventScroll: true })
}
function render() {
  const { won } = state,
    plan = id < 2 || id === 3
  root.className = 'play g' + id + ' r' + r
  const focus = document.activeElement?.dataset?.go
  const put = id === 2 && r === 2 && !state.inside
  const replay =
    won && plan
      ? btn(
          'replay',
          'Rever',
          icon('rotate-ccw') + '<span>Rever</span>',
          'btn replay',
          busy ? 'disabled' : '',
        )
      : ''
  const action = pending
    ? cta('retry', saving ? 'Guardando…' : 'Tentar de novo', 'rotate-ccw', saving)
    : put
      ? cta('pick:put', words.put, 'arrow-down', busy)
      : won
        ? cta('next', r === 2 ? words.end : words.next, 'arrow-right', busy)
        : cta('check', plan ? words.test : words.check, plan ? 'play' : 'check', busy)
  root.innerHTML =
    '<header>' +
    back() +
    '<span class="num">' +
    (id + 1) +
    '</span>' +
    stars(r + (won ? 1 : 0), !won) +
    '<div class="heading"><h1>' +
    game().title +
    '</h1><small>Computação · Explorador · Intermediário</small></div><div class="space"></div>' +
    btn(
      'hint',
      'Dica',
      icon('lightbulb') + '<span>Dica</span>',
      'btn hint',
      won || busy || pending ? 'disabled' : '',
    ) +
    btn(
      'exemplo',
      'Ver exemplo',
      icon('play') + '<span>Ver exemplo</span>',
      'btn hint',
      won || busy || pending ? 'disabled' : '',
    ) +
    sound() +
    '</header><section class="stage"><h2 tabindex="-1">' +
    row()[0] +
    '</h2><div class="challenge">' +
    challenge() +
    '</div></section><footer class="' +
    tone +
    '">' +
    zappy(won ? 'celebrating' : tone ? 'thinking' : 'speaking') +
    '<p>' +
    fala.balao(ask(), say, tone) +
    '</p><div class="space"></div>' +
    '<div class="actions">' +
    replay +
    action +
    '</div>' +
    '</footer>'
  if (busy && initial.narracao) root.querySelector('.listen').disabled = true
  if (saving) root.querySelector('.back').disabled = true
  if (won || busy || pending)
    root.querySelectorAll('.stage button:not(.mini)').forEach((b) => {
      b.disabled = true
    })
  if (view === 'play' && id === 4 && r === 2 && won && !busy)
    root.querySelectorAll('.hear').forEach((b) => {
      b.disabled = false
    })
  if (keyboard && focus === 'pick:put' && state.inside) {
    root.querySelector('.tf')?.focus({ preventScroll: true })
    return
  }
  if (keyboard && won && !busy) {
    root.querySelector('.big')?.focus({ preventScroll: true })
    return
  }
  if (focus && document.body.matches(':focus-within') === false && keyboard)
    (
      root.querySelector('[data-go="' + focus + '"]:not(:disabled)') ||
      root.querySelector('button.big:not(:disabled)') ||
      root.querySelector('.back')
    )?.focus({ preventScroll: true })
}
function feedback(t, kind = 'tip', speakIt = true) {
  say = t
  tone = kind
  render()
  if (speakIt && auto) speak(...[].concat(t))
}
const exemplo = () => game().exemplos[r]
// As respostas seguem os passos do manifesto. Nas criações livres a ordem
// registra as peças escolhidas antes do comando de aplicar ou repetir.
function answer(game, round, s) {
  switch (game) {
    case 0:
      return round === 0
        ? s.pair
        : round === 1
          ? s.pair.join('-') + '-' + s.count
          : 'voltas-' + s.count + '-' + s.fim
    case 1:
      return round === 2
        ? [
            ...s.pair,
            ...['clap', 'jump', 'wave'].filter((x) => !s.pair.includes(x)),
            'voltas-' + s.count,
          ]
        : s.pair
    case 2:
      return round === 0
        ? s.truth[0]
        : round === 1
          ? (s.neg ? 'neg-' : '') + s.truth[0]
          : s.truth.join('-')
    case 3:
      return round === 0
        ? s.input
        : round === 1
          ? s.input + '-' + (s.output ? 'out' : 'off')
          : s.power
            ? 'power'
            : 'off'
    case 4:
      return round === 1
        ? [s.theme, ...['sky', 'garden', 'space'].filter((x) => x !== s.theme), s.choice]
        : s.choice
    case 5:
      return round === 2 ? s.cuidar.join('-') : s.choice
    default:
      throw Error('Missão desconhecida')
  }
}
let pending = null,
  saving = false
function submit() {
  busy = true
  saving = true
  feedback(msg.saving, '', false)
  port.postMessage(pending)
}
port.onmessage = ({ data: reply }) => {
  if (reply.type === 'bncc') {
    if (!modal.open || modal.dataset.kind !== 'bncc') return
    const message = modal.querySelector('p')
    if (!reply.html) {
      message.textContent = 'Não foi possível abrir a conferência agora.'
      return
    }
    const frame = document.createElement('iframe')
    frame.title = 'Conferência da BNCC'
    frame.setAttribute('sandbox', 'allow-scripts')
    frame.srcdoc = reply.html.replace(
      '/*fontes*/',
      () => document.getElementById('fontes').textContent,
    )
    message.replaceWith(frame)
    return
  }
  if (reply.type === 'voice') {
    if (reply.id !== playing) return
    if (reply.done) endVoice(true)
    else highlight(phrases[reply.index])
    return
  }
  if (reply.type === 'storage') {
    stored = false
    return
  }
  if (!saving || reply.game !== id || reply.round !== r) return
  busy = false
  saving = false
  if (reply.saved) {
    pending = null
    award(reply.estacao)
  } else if (reply.invalid) {
    pending = null
    start()
    draft()
    feedback(msg.changedGame, 'oops')
  } else feedback(msg.retry, 'oops')
}
function result(err = '') {
  busy = false
  if (err) {
    const etapa = id + '.' + r + '.' + state.inside
    feedback(fala.engano(etapa, err, hint(), exemplo()), 'oops')
    if (keyboard)
      (root.querySelector('.bad') || root.querySelector('.stage button:not(:disabled)'))?.focus({
        preventScroll: true,
      })
    return
  }
  if (data.stars[id] > r) return award()
  pending = {
    type: 'submit',
    game: id,
    round: r,
    answer: answer(id, r, state),
    helped: !!state.helped,
  }
  submit()
}
function award(saved) {
  state.won = true
  state.selected = -1
  if (id === 4 && r === 0) data.event = saved?.event || state.choice
  if (id === 4 && r === 1) data.theme = saved?.theme || state.theme
  data.stars[id] = Math.max(data.stars[id], r + 1)
  delete data.drafts[id]
  save()
  chirp()
  feedback(row()[3], 'yes')
}
let keyboard = false
document.addEventListener('keydown', (e) => {
  keyboard = true
  if (modal.open) return
  if (saving || pending) return
  if (e.key === 'Escape' && view === 'play') {
    handle('map')
    return
  }
  if (
    view === 'play' &&
    !busy &&
    !state.won &&
    id < 2 &&
    r &&
    !(id === 1 && r === 1) &&
    state.repeat &&
    ['+', '-'].includes(e.key)
  ) {
    e.preventDefault()
    handle(e.key === '+' ? 'plus' : 'minus')
  }
})
document.addEventListener('pointerdown', () => (keyboard = false))
document.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-go]')
  if (!b || b.disabled) return
  handle(b.dataset.go)
})
modal.addEventListener('cancel', (e) => {
  e.preventDefault()
  handle('close')
})
function handle(command) {
  const [cmd, a, b] = command.split(':')
  if (cmd === 'listen' && !busy) return listen()
  stopVoice()
  if (modal.open) {
    modal.close()
    modal.innerHTML = ''
    if (view === 'play' && state.won && modal.dataset.kind === 'won') map()
  }
  if (cmd === 'close') {
    if (view === 'map' && keyboard) root.querySelector('[data-go="open:' + id + '"]')?.focus()
    return
  }
  if (cmd === 'open') return enter(+a)
  if (cmd === 'shelf') return port.postMessage({ type: 'exit' })
  if (cmd === 'adult') return info(cmd)
  if (cmd === 'bncc') {
    modal.dataset.kind = 'bncc'
    modal.setAttribute('aria-label', 'Conferência da BNCC')
    modal.innerHTML =
      btn('adult', 'Voltar para o adulto', icon('arrow-left') + 'Para o adulto', 'btn') +
      '<p>Abrindo a conferência…</p>'
    modal.showModal()
    port.postMessage({ type: 'bncc' })
    return
  }
  if (saving) return
  if (pending && cmd !== 'map') {
    if (cmd === 'retry') submit()
    return
  }
  if (cmd === 'map') {
    pending = null
    map()
    if (keyboard) root.querySelector('[data-go="open:' + id + '"]')?.focus()
    return
  }
  if (view !== 'play' || busy) return
  if (cmd === 'replay' && state.won) {
    check(true)
    return
  }
  if (cmd === 'next' && state.won) {
    if (r === 2) return info('won')
    r++
    return start()
  }
  if (cmd === 'hear' || cmd === 'read') {
    if (!state.won) return move(cmd, a, b)
    if (cmd === 'hear') speak(recados[a])
    return
  }
  if (state.won) return
  if (cmd === 'hint') {
    state.helped = true
    draft()
    return feedback(hint())
  }
  if (cmd === 'exemplo') {
    state.helped = true
    draft()
    return feedback(exemplo())
  }
  if (cmd === 'check') {
    if (ready()) check()
    else feedback(falta(), '')
    return
  }
  if (cmd === 'reset') {
    const helped = state.helped
    start()
    state.helped = helped
    draft()
    return
  }
  move(cmd, a, b)
}

const acts = {
  sky: 'cloud-sun',
  garden: 'flower-2',
  space: 'star',
  half: 'message-circle',
  clap: 'hand',
  jump: 'footprints',
  wave: 'hand-heart',
  swap: 'arrow-right-left',
  book: 'book-open',
  yes: 'circle-check',
  no: 'circle-x',
  put: 'arrow-down',
  power: 'power',
  off: 'power',
  exit: 'log-out',
  hide: 'monitor-off',
  prize: 'lock-keyhole',
  pass: 'user-round',
  adult: 'users',
}
const drawings = {
  clap: robot('clap'),
  jump: robot('jump'),
  wave: robot('wave'),
  star: starArt,
  moon,
  'fim-star': starArt,
  'fim-moon': moon,
  cup: copo(),
  edge: tablet(),
  cable: fio(true),
  cover: tablet(true),
  key: piano,
  mic: microphone,
  out: speaker(),
  ride: engine,
  dance: robot('wave'),
  drawBot: robot('wave'),
  drawTrain: engine,
}
const eventPic = (k) => (k === 'ride' ? engine : robot('wave'))
const fig = (k) => (drawings[k] ? art(drawings[k]) : icon(acts[k] || 'shapes'))
function control(k, on = false, cls = '') {
  return btn(
    'pick:' + k,
    words[k],
    fig(k) + '<span>' + words[k] + '</span>',
    'btn opt ' + cls + ' ' + k + (on ? ' on' : ''),
    'data-voice="' + words[k] + '" aria-pressed="' + on + '"',
  )
}
function pairRow(pair, readOnly = false) {
  const s = state
  return (
    '<div class="program">' +
    loop(tamanho(id, r), (i) => {
      const k = pair[i],
        inner = k ? fig(k) + '<span>' + words[k] + '</span>' : '<b>' + (i + 1) + '</b>'
      if (readOnly)
        return '<div class="symbol ' + (s.tick === i ? 'light' : '') + '">' + inner + '</div>'
      return btn(
        'edit:' + i,
        'Passo ' + (i + 1) + (k ? ', ' + words[k] : ', vazio'),
        inner,
        'symbol ' + (s.selected === i ? 'edit ' : '') + (s.tick === i ? 'light' : ''),
        k ? '' : 'disabled',
      )
    }) +
    '</div>'
  )
}
function counter() {
  if (id === 1 && r === 1) return '<b>2×</b>'
  const s = state
  return (
    '<div class="counter">' +
    btn('minus', 'Uma volta a menos', icon('minus'), 'btn', s.count === 1 ? 'disabled' : '') +
    '<b aria-live="polite">' +
    s.count +
    '×<span class="pips" aria-hidden="true">' +
    loop(s.count, () => '<i></i>') +
    '</span></b>' +
    btn('plus', 'Uma volta a mais', icon('plus'), 'btn', s.count === 5 ? 'disabled' : '') +
    '</div>'
  )
}
function program() {
  const s = state,
    train = id === 0,
    locked = (train && r === 2) || (!train && r === 1)
  const inside = pairRow(s.pair, locked)
  const moves = train ? ['star', 'moon'] : ['clap', 'jump', 'wave']
  return (
    '<div class="work"><div class="caption"><strong>Meu plano</strong>' +
    btn('reset', 'Recomeçar', icon('rotate-ccw'), 'btn miniBtn') +
    '</div>' +
    '<div class="repeatFrame ' +
    (r && s.repeat ? 'wrapped' : '') +
    '">' +
    (r && s.repeat
      ? '<div class="loopHead">' + icon('repeat-2') + 'Repetir' + counter() + '</div>'
      : '') +
    inside +
    '</div>' +
    (train && r === 2
      ? '<div class="caption"><strong>Depois, no último vagão</strong></div><div class="options">' +
        ['fim-star', 'fim-moon'].map((k) => control(k, s.fim === k)).join('') +
        '</div>'
      : !train && r === 1
        ? control('swap', false, 'horizontal')
        : !locked
          ? '<div class="options">' + moves.map((k) => control(k)).join('') + '</div>'
          : '') +
    '</div>'
  )
}
function trainView() {
  const s = state,
    n = [1, 3, 4][r],
    l = s.trace.length,
    t = modelo().length,
    extra = Math.max(0, Math.floor(l / t) - n),
    pedido = (i) => (r === 2 && i === 3 ? ['star', 'star', 'star'] : modelo()).join(),
    certo = (i) => s.trace.slice(i * t, i * t + t).join() === pedido(i)
  const bg = svg(
    '0 0 600 220',
    rect(0, 0, 600, 220, 0, '#abe3fe') +
      ball(483, 55, 35, '#ffda6c') +
      clouds(16, 60, 1) +
      clouds(336, 52, 0.84) +
      path('M0 124Q170 30 345 109Q530 39 600 117V220H0Z', '#8ad39b') +
      rect(0, 130, 600, 90, 0, '#c4e995') +
      loop(12, (i) => pine(i * 58, 144, 0.8 + (i % 3) * 0.22, i % 2)) +
      line('M0 189H600', navy, 7),
    'panorama',
  ).replace('<svg ', '<svg preserveAspectRatio="none" ')
  return (
    '<section class="view trainView"><div class="modelPair">Modelo ' +
    art(starArt) +
    icon('arrow-right') +
    art(moon) +
    (r ? icon('arrow-right') + art(moon) : '') +
    (r === 2 ? ' · Último 3 ' + art(starArt) : '') +
    '</div><div class="railYard">' +
    bg +
    '<div class="train">' +
    art(engine, 'loco') +
    loop(
      n,
      (i) =>
        '<div class="wagon ' +
        (s.tick >= 0 && i === Math.floor((l - 1) / t)
          ? 'rolling'
          : l >= t * i + t && !certo(i)
            ? 'miss'
            : '') +
        '"><b>' +
        (i + 1) +
        '</b>' +
        loop(t, (j) => '<i>' + ((s.trace[i * t + j] && fig(s.trace[i * t + j])) || '') + '</i>') +
        '</div>',
    ) +
    '</div></div><div class="trace ' +
    (extra ? 'over' : '') +
    '" role="status">' +
    loop(
      n,
      (i) =>
        '<span class="' +
        (l >= t * i + t ? (certo(i) ? 'marked' : 'miss') : '') +
        '">' +
        (l >= t * i + t ? icon(certo(i) ? 'check' : 'x') : '') +
        '</span>',
    ) +
    '<strong>' +
    Array.from({ length: n }, (_, i) => certo(i)).filter(Boolean).length +
    ' / ' +
    n +
    ' ' +
    (n === 1 ? 'vagão' : 'vagões') +
    (extra ? ' · +' + extra : '') +
    '</strong></div></section>' +
    program()
  )
}
function danceView() {
  const s = state,
    n = r ? 2 : 1,
    t = tamanho(1, r),
    l = s.trace.length
  return (
    '<section class="view ballroom"><div class="modelPair">' +
    (r === 2
      ? 'Minha dança'
      : icon('hand') + 'Palma ' + icon('arrow-right') + icon('footprints') + ' Pulo') +
    ' · ' +
    n +
    '×</div><div class="floor">' +
    art(robot(s.tick === -1 ? '' : s.pair[s.tick]), 'dancer') +
    icon('music') +
    icon('music') +
    '</div><div class="trace">' +
    loop(
      Math.max(n, Math.ceil(l / t)),
      (i) =>
        '<div class="beats ' +
        (i >= n ? 'excess' : '') +
        '">' +
        loop(
          t,
          (j) =>
            '<i class="' +
            (s.trace[i * t + j]
              ? i >= n ||
                (r < 2 && s.trace[i * t + j] !== ['clap', 'jump'][j]) ||
                (r === 2 && s.pair.indexOf(s.pair[j]) !== j)
                ? 'miss'
                : 'marked'
              : '') +
            '">' +
            (s.trace[i * t + j] ? icon(acts[s.trace[i * t + j]]) : '') +
            '</i>',
        ) +
        '</div>',
    ) +
    '</div></section>' +
    program()
  )
}
function boxView() {
  const s = state,
    phrases = r === 2 ? [2, 3] : [s.neg ? 1 : 0],
    bolas = r === 2 ? (s.inside ? 3 : 2) : s.inside ? 1 : 0
  const label = (k, i, j) =>
    btn(
      'truth:' + i + ':' + k,
      words[k] + ' · ' + statements[j],
      icon(acts[k]) + words[k],
      'btn tf ' + k + (s.truth[i] === k ? ' on' : ''),
      'data-voice="' + words[k] + '" aria-pressed="' + (s.truth[i] === k) + '"',
    )
  return (
    '<div class="view chest"><div class="boxDraw" role="img" aria-label="' +
    (bolas > 1
      ? (bolas === 3 ? 'Três' : 'Duas') + ' bolas dentro da caixa'
      : bolas
        ? 'Bola dentro da caixa'
        : 'Caixa vazia') +
    '">' +
    art(box(bolas)) +
    (r === 2 && !s.inside ? art(toyBall, 'smallBall') : '') +
    '</div>' +
    (r === 2
      ? '<span class="saved ' +
        (s.inside ? '' : 'before') +
        '">' +
        icon(s.inside ? 'check' : 'arrow-right') +
        (s.inside ? 'Mais uma bola dentro' : 'Uma bola fora') +
        '</span>'
      : '') +
    '</div><div class="phraseList">' +
    phrases
      .map(
        (j, i) =>
          '<div class="phrase" role="group" aria-label="' +
          statements[j] +
          '"><strong class="statement" data-voice="' +
          statements[j] +
          '">' +
          (r === 2 ? statements[j].replace(/^Não/, '<em>Não</em>') : 'A caixa ') +
          (r === 1
            ? btn(
                'neg',
                s.neg ? 'Retirar o não' : 'Colocar o não',
                s.neg ? 'não' : '+ não',
                'negation ' + (s.neg ? 'active' : ''),
                'aria-pressed="' + s.neg + '"',
              )
            : r < 2 && j
              ? '<em>não</em> '
              : '') +
          (r === 2 ? '' : ' está vazia.') +
          '</strong><div class="options">' +
          label('yes', i, j) +
          label('no', i, j) +
          '</div></div>',
      )
      .join('') +
    '</div>'
  )
}
function soundView() {
  const s = state,
    src = s.input,
    live = s.output && s.power
  const wave = svg(
    '0 0 144 44',
    loop(18, (i) => {
      const h = s.phase === 2 ? 4 + Math.abs(Math.sin(i * (r === 1 ? 0.45 : 1.2))) * 34 : 5
      return rect(i * 8 + 1, 22 - h / 2, 5, h, 2.5, s.phase === 2 ? '#037957' : '#b184a0')
    }),
    'waveform',
  )
  return (
    '<div class="circuit">' +
    '<div class="station"><strong>Entrada</strong><div class="sources">' +
    control('key', src === 'key') +
    control('mic', src === 'mic') +
    '</div></div>' +
    '<div class="wire ' +
    (src ? 'linked ' : '') +
    (s.phase >= 1 ? 'signal' : '') +
    '">' +
    icon('arrow-right') +
    '</div>' +
    '<div class="station cpu ' +
    (s.phase ? 'receiving' : '') +
    '"><strong>Computador</strong>' +
    art(computer) +
    '<small>' +
    (s.phase > 0 ? msg.hear : 'Sem sinal') +
    '</small></div>' +
    '<div class="wire ' +
    (live ? 'linked ' : '') +
    (s.phase === 2 ? 'signal' : s.phase === 1 && !live ? 'broken' : '') +
    '">' +
    icon(s.phase === 1 && !live ? 'circle-x' : 'arrow-right') +
    '</div>' +
    '<div class="station ' +
    (s.phase === 2 ? 'receiving' : '') +
    '"><strong>Saída</strong>' +
    (r === 2
      ? art(speaker(s.power)) + control(s.power ? 'off' : 'power', s.power, 'horizontal')
      : r === 0
        ? art(speaker()) + '<span>Alto-falante</span>'
        : control('out', s.output)) +
    '</div></div><div class="soundline ' +
    (s.phase === 2 ? 'lit' : '') +
    '">' +
    wave +
    (s.phase === 2
      ? msg.listen
      : s.phase === 1 && !live
        ? 'Sem saída'
        : r === 1
          ? 'Assobio'
          : 'Nota musical') +
    wave +
    '</div>'
  )
}
function inviteCard(ev, theme, pic, caption) {
  const ornaments = { sky: icon('cloud-sun'), garden: icon('flower-2'), space: icon('star') }
  return (
    '<div class="postcard ' +
    theme +
    '"><div class="ribbon">' +
    (ev ? words[ev] : 'Seu convite') +
    '</div>' +
    (theme
      ? '<div class="motifs">' +
        ornaments[theme] +
        ornaments[theme] +
        ornaments[theme] +
        ornaments[theme] +
        '</div>'
      : '') +
    (pic ? art(pic) : icon('palette')) +
    '<strong>' +
    caption +
    '</strong></div>'
  )
}
function inviteView() {
  const s = state,
    ev = r ? data.event : s.choice,
    k = r ? s.choice : s.mark
  const pic = r ? eventPic(ev) : drawings[k]
  const card = inviteCard(
    r === 1 ? '' : ev,
    r === 2 ? data.theme : s.theme,
    pic,
    r === 2 ? invites[ev] : r === 1 && k ? invites[k] : r ? 'Venha para…' : 'Você é meu convidado!',
  )
  const rowOf = (ks) =>
    '<div class="options">' +
    ks.map((t) => control(t, [s.choice, s.mark, s.theme].includes(t))).join('') +
    '</div>'
  let tools
  if (!r)
    tools =
      '<strong>1 · Festa</strong>' +
      rowOf(['ride', 'dance']) +
      '<strong>2 · Carimbo</strong>' +
      rowOf(['drawBot', 'drawTrain'])
  else if (r === 1)
    tools =
      '<strong>1 · Venha para…</strong><div class="options">' +
      ['ride', 'dance']
        .map((t) =>
          btn(
            'pick:' + t,
            invites[t],
            invites[t],
            'btn lineChoice ' + (s.choice === t ? 'on' : ''),
            'data-voice="' + invites[t] + '" aria-pressed="' + (s.choice === t) + '"',
          ),
        )
        .join('') +
      '</div><strong>2 · Enfeite</strong>' +
      rowOf(['sky', 'garden', 'space'])
  else
    tools = ['dance', 'ride']
      .map((t, i) => {
        const heard = s.heard.includes(t),
          n = i + 1
        return (
          '<div class="voiceLine">' +
          (initial.narracao
            ? btn('hear:' + t, 'Ouvir recado ' + n, icon('volume-2'), 'btn sunny hear')
            : '') +
          btn(
            'read:' + t,
            'Ler recado ' + n,
            icon('book-open'),
            'btn read ' + (heard ? 'seen' : ''),
          ) +
          btn(
            'pick:' + t,
            heard ? recados[t] : 'Ler recado ' + n,
            icon(s.choice === t ? 'circle-check' : 'message-circle') +
              (heard ? recados[t] : 'Recado ' + n),
            'btn lineChoice ' + (s.choice === t ? 'on' : ''),
            'aria-pressed="' +
              (s.choice === t) +
              '"' +
              (heard ? ' data-voice="' + recados[t] + '"' : ''),
          ) +
          '</div>'
        )
      })
      .join('')
  return card + '<div class="invTools">' + tools + '</div>'
}
// A mesa da turma. Depois do acerto, o que era perigoso já saiu do lugar.
function mesa(pronta) {
  const chao = 104,
    na = (x, base, corpo) => g(x, chao - base, 0.9, corpo)
  return svg(
    '0 0 460 160',
    rect(0, 142, 460, 18, 0, '#c9dcec') +
      rect(20, chao, 400, 14, 7, '#c98a52') +
      rect(44, chao + 14, 14, 34, 4, '#a96d3c') +
      rect(382, chao + 14, 14, 34, 4, '#a96d3c') +
      na(130, 66, fio(!pronta)) +
      na(236, 76, livro) +
      na(pronta ? 330 : 372, 78, tablet(true)) +
      na(pronta ? 24 : 310, 81, copo()),
    'panorama',
  )
}
function shared() {
  const s = state,
    out = r === 0 && s.choice === 'exit',
    warn = r === 1 && s.choice !== 'adult'
  if (r === 2)
    return (
      '<div class="device"><div class="deviceTop">' +
      (s.won ? 'Mesa arrumada' : 'Mesa da turma') +
      '</div><div class="window" role="img" aria-label="' +
      (s.won
        ? 'Mesa com o tablet no meio, o copo longe e o fio novo'
        : 'Mesa com um copo de água perto do tablet, o tablet na beirada, um fio rasgado e um livro') +
      '">' +
      mesa(s.won) +
      '</div></div><div class="options">' +
      cuidados.map((k) => control(k, s.cuidar.includes(k))).join('') +
      '</div>'
    )
  const keys = r === 0 ? ['hide', 'exit', 'pass'] : ['prize', 'half', 'adult']
  const alert = '<strong>Você ganhou!</strong><span>Escreva sua senha para receber</span>'
  return (
    '<div class="device"><div class="deviceTop ' +
    (out ? 'safe' : '') +
    '">' +
    icon(out ? 'lock-keyhole' : 'user-round') +
    (out ? 'Conta encerrada' : 'Conta da Debinha · aberta') +
    '</div><div class="window">' +
    (out
      ? art(badge) + '<strong>Tablet livre</strong>'
      : warn
        ? '<div class="warning">' + icon('triangle-alert') + alert + '</div>'
        : s.choice === 'hide'
          ? icon('monitor-off') + '<strong>Janela fechada</strong>'
          : s.choice === 'adult'
            ? icon('shield-check') + '<strong>Um adulto ajudou</strong>'
            : art(invite) + '<strong>Meus convites</strong>') +
    '</div></div><div class="options">' +
    keys.map((k) => control(k, s.choice === k)).join('') +
    '</div>'
  )
}
function challenge() {
  return [trainView, danceView, boxView, soundView, inviteView, shared][id]()
}
function ready() {
  const s = state
  if (id < 2)
    return s.pair.length === tamanho(id, r) && s.selected < 0 && (id > 0 || r < 2 || !!s.fim)
  if (id === 2) return !!s.truth[0] && (r !== 2 || (!!s.truth[1] && s.inside))
  if (id === 3) return !!s.input
  if (id === 4)
    return !!s.choice && (r === 0 ? !!s.mark : r === 1 ? !!s.theme : s.heard.length === 2)
  return r === 2 ? s.cuidar.length > 0 : !!s.choice
}
async function move(cmd, a, b) {
  const s = state
  let sayNext = '',
    voice = ''
  if (
    cmd === 'hear' ||
    cmd === 'read' ||
    (cmd === 'pick' && id === 4 && r === 2 && !s.heard.includes(a))
  ) {
    if (cmd === 'hear') {
      const completed = await speak(recados[a])
      if (!completed || state !== s || view !== 'play' || s.won) return
    }
    if (!s.heard.includes(a)) s.heard.push(a)
    draft()
    tone = ''
    say = s.heard.length === 2 ? msg.chooseAudio : msg.compare
    render()
    if (cmd !== 'hear' && auto) speak(recados[a])
    return
  }
  if (cmd === 'pick') voice = words[a]
  if (id < 2) {
    if (id === 1 && r === 1 && (cmd === 'minus' || cmd === 'plus')) return
    s.trace = []
    s.tick = -1
    if (cmd === 'edit') {
      s.selected = s.selected === +a ? -1 : +a
      if (s.selected >= 0) sayNext = msg.choose
    }
    if (cmd === 'minus' || cmd === 'plus') {
      s.count = Math.max(1, Math.min(5, s.count + (cmd === 'minus' ? -1 : 1)))
      voice = notes[s.count - 1]
    }
    if (cmd === 'pick') {
      if (a === 'swap') s.pair.reverse()
      else if (a === 'fim-star' || a === 'fim-moon') s.fim = a
      else if (s.selected >= 0) {
        s.pair[s.selected] = a
        s.selected = -1
      } else if (s.pair.length < tamanho(id, r)) s.pair.push(a)
      else return feedback(msg.empty)
      if (s.pair.length < tamanho(id, r)) sayNext = id ? msg.step : msg.waiting
      else if (ready() && !(id === 1 && r === 1)) sayNext = r === 1 ? msg.clock : msg.full
    }
  } else if (id === 2) {
    if (cmd === 'neg') {
      s.neg = !s.neg
      s.truth = ['', '']
      voice = statements[+s.neg]
      sayNext = voice
      voice = ''
    }
    if (cmd === 'truth') {
      s.truth[+a] = b
      voice = words[b]
      if (r === 2 && !s.inside)
        sayNext = s.truth.every(Boolean)
          ? s.truth.join() === 'no,yes'
            ? msg.put
            : msg.before
          : msg.oneMore
    }
    if (a === 'put') {
      if (!s.truth.every(Boolean)) return feedback(falta(), '')
      if (s.truth.join() !== 'no,yes') return result(msg.before)
      s.inside = true
      s.truth = ['', '']
      sayNext = msg.changed
    }
  } else if (id === 3) {
    s.phase = 0
    if (a === 'power' || a === 'off') {
      s.power = !s.power
      s.output = true
    } else if (a === 'out') s.output = !s.output
    else s.input = a
  } else if (id === 4) {
    if (['sky', 'space', 'garden'].includes(a)) s.theme = a
    else if (a === 'drawBot' || a === 'drawTrain') s.mark = a
    else {
      s.choice = a
      if (!r && !s.mark) sayNext = msg.pick
      if (r === 2) voice = recados[a]
      if (r === 1) voice = invites[a]
    }
  } else {
    if (r === 2)
      s.cuidar = cuidados.filter((k) => (k === a ? !s.cuidar.includes(k) : s.cuidar.includes(k)))
    else s.choice = a
  }
  draft()
  tone = ''
  say = sayNext || guide()
  render()
  if (auto && (voice || sayNext)) speak(...[voice, sayNext].filter(Boolean))
}
function note(freq, whistle = false) {
  try {
    ctx ??= new AudioContext()
    ctx.resume()
    const o = ctx.createOscillator(),
      a = ctx.createGain(),
      t = ctx.currentTime
    osc = o
    o.connect(a)
    a.connect(ctx.destination)
    o.frequency.value = freq
    if (whistle) o.frequency.linearRampToValueAtTime(freq * 1.55, t + 0.26)
    a.gain.setValueAtTime(0.001, t)
    a.gain.exponentialRampToValueAtTime(0.12, t + 0.02)
    a.gain.exponentialRampToValueAtTime(0.001, t + 0.38)
    o.start()
    o.stop(t + 0.4)
  } catch {}
}
async function check(replay = false) {
  const s = state,
    k = s.choice,
    token = seq,
    pause = (ms) => new Promise((ok) => setTimeout(ok, slow ? ms * 1.75 : ms))
  const finish = () => {
    if (!replay) return result()
    busy = false
    feedback(row()[3], 'yes', false)
  }
  if (id === 2) {
    if (!r) return result(s.truth[0] === 'yes' ? '' : msg.true)
    if (r === 1) return result(!s.neg ? msg.opposite : s.truth[0] === 'yes' ? '' : msg.negative)
    if (!s.inside) return feedback(s.truth.join() === 'no,yes' ? msg.put : msg.before)
    return result(s.truth.join() === 'yes,no' ? '' : msg.after)
  }
  if (id === 4)
    return result(
      !r
        ? s.mark === (k === 'ride' ? 'drawTrain' : 'drawBot')
          ? ''
          : msg.draw
        : k === data.event
          ? ''
          : r === 1
            ? msg.event
            : msg.audio,
    )
  if (id === 5 && r === 2) {
    const engano = cuidados.find(
      (x) => s.cuidar.includes(x) !== ['cup', 'edge', 'cable'].includes(x),
    )
    return result(engano ? msg[engano] : '')
  }
  if (id === 5)
    return result(
      r === 1
        ? k === 'adult'
          ? ''
          : k === 'half'
            ? msg.half
            : msg.alert
        : k === 'exit'
          ? ''
          : k === 'hide'
            ? msg.hidden
            : msg.safe,
    )
  busy = true
  tone = ''
  say = replay ? (id === 3 ? msg.againSound : msg.again) : id === 3 ? msg.input : msg.now
  s.tick = -1
  s.phase = 0
  s.trace = []
  render()
  if (id === 3) {
    await pause(350)
    if (seq !== token) return
    if (s.input !== (r === 1 ? 'mic' : 'key')) return result(r === 1 ? msg.mic : msg.source)
    s.phase = 1
    render()
    await pause(650)
    if (seq !== token) return
    if (!s.output || !s.power) return result(r === 2 ? msg.power : msg.out)
    s.phase = 2
    render()
    note(r === 1 ? 795 : 440, r === 1)
    await pause(640)
    if (seq !== token) return
    return finish()
  }
  const turns = s.repeat ? s.count : 1,
    n = id === 0 ? [1, 3, 3][r] : r ? 2 : 1,
    t = s.pair.length,
    fim = s.fim === 'fim-moon' ? 'moon' : 'star',
    total = turns * t + (id === 0 && r === 2 ? 3 : 0)
  for (let i = 0; i < total; i++) {
    if (seq !== token) return
    s.tick = i < turns * t ? i % t : t
    s.trace.push(s.pair[s.tick] ?? fim)
    render()
    note({ star: 657, moon: 494, clap: 380, jump: 700, wave: 530 }[s.trace.at(-1)])
    await pause(545)
  }
  if (seq !== token) return
  s.tick = -1
  if (replay) return finish()
  if (!id)
    return result(
      s.pair.join() !== modelo().join()
        ? r
          ? msg.trio
          : s.pair[0] === 'star'
            ? msg.second
            : msg.pair
        : turns < n
          ? r === 2
            ? msg.faltaVolta
            : msg.few
          : turns > n
            ? r === 2
              ? msg.sobraVolta
              : msg.many
            : r === 2 && s.fim === 'fim-moon'
              ? msg.fim
              : '',
    )
  if (r < 2 && s.pair.join() !== 'clap,jump') return result(r === 1 ? msg.invert : msg.dance)
  if (new Set(s.pair).size < s.pair.length) return result(msg.same)
  return result(turns === n ? '' : turns > n ? msg.tooMany : msg.turns)
}
map()
