// Documento isolado do Parque das Descobertas. Dados e canal privado vêm do Kids.
const { intro, done, games, missions, words, msg, stories, edits, facts, evidence } = roteiro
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
const badge = shape(
  path('M50 3Q64 16 91 17V47Q88 79 50 96Q12 79 9 47V17Q33 15 50 3Z', '#48d3ad') +
    path('M50 14Q66 25 80 26V48Q77 71 50 83Q23 71 20 48V26Q38 24 50 14Z', leaf) +
    line('M33 47L45 59L68 34', white, 9),
  4,
)
const bellArt =
  shape(
    ball(50, 83, 12, '#ed8053') +
      ball(50, 12, 8, '#e49717') +
      path('M10 74Q22 63 22 43C22 4 78 4 78 43Q78 63 90 74V81H10Z', yellow) +
      rect(6, 71, 88, 12, 6, '#ffdf63'),
    4,
  ) +
  line('M34 47Q34 31 47 28', '#fffbcc', 7) +
  line('M8 21L1 33M92 21L99 33', navy, 4)
const flagArt = shape(
  line('M21 92V9', navy, 7) +
    path('M21 12Q39 -1 58 11T96 12V53Q75 65 56 53T21 53Z', '#fb5471') +
    rect(4, 85, 38, 9, 4, '#a4d6fe'),
  3.6,
)
const lens =
  shape(
    line('M62 62L91 91', '#244670', 20) +
      line('M62 62L91 91', '#fb7462', 12) +
      ball(39, 39, 36, '#7a91ed') +
      ball(39, 39, 27, '#cefcff'),
    3.6,
  ) + line('M22 42Q20 25 37 23', white, 6)
const fruits = {
  apple:
    shape(
      path('M50 31C-18 -3 7 108 50 89C94 109 117 -1 50 31Z', '#ff5360') +
        line('M49 34L43 10', '#825338', 7) +
        path('M49 26Q51 0 84 8Q75 30 49 26', '#33c67e'),
      3.5,
    ) + line('M24 50L28 42', white, 5),
  banana:
    shape(path('M75 15Q86 77 11 63L7 70Q31 110 76 80Q103 57 84 12L83 5L71 7Z', '#ffd547'), 4) +
    line('M28 76Q67 86 81 45', '#ee9f21', 6),
  grape: shape(
    loop(3, (j) =>
      loop(3 - j, (i) =>
        ball(19 + 29 * i + j * 15, 34 + j * 24, 16, ['#9263ea', '#b58af4', '#7c51cf'][(i + j) % 3]),
      ),
    ) +
      path('M48 20Q53 -4 86 6Q72 29 48 20', '#44be77') +
      line('M48 20L40 5', '#756139', 4),
    3.3,
  ),
}
function bird(ara = false) {
  return (
    shape(
      path('M34 48L1 89L32 80Q71 90 68 54L64 25Z', ara ? blue : '#1d3455') +
        path('M32 73Q50 94 67 69L65 41L35 48Z', ara ? yellow : '#ffce59') +
        ball(44, 34, 27, ara ? '#239fe3' : '#203552') +
        el(51, 36, 19, 21, '#fff9e4') +
        path(
          ara ? 'M56 36Q87 26 81 59L65 49L55 55Z' : 'M55 30Q98 7 99 52Q88 45 55 49Z',
          ara ? '#26375d' : '#ff9d21',
        ) +
        (ara ? '' : path('M86 25Q99 30 99 52L86 47Z', ink)) +
        path('M9 70Q12 39 42 51Q39 75 9 70Z', ara ? '#2b60c9' : '#365581'),
      3,
    ) +
    ball(45, 32, 6, ink) +
    ball(47, 30, 2, white) +
    line('M39 82L36 89M54 83L52 89', '#c97512', 5)
  )
}
const photo =
  shape(
    rect(6, 10, 88, 79, 10, '#fdfaff') +
      rect(13, 18, 74, 54, 6, '#9ae3ff') +
      path('M14 62L33 39L47 56L59 48L86 71H14', '#3fb88a') +
      ball(66, 34, 8, yellow),
    3.5,
  ) + g(56, 56, 0.5, badge)
const festival =
  shape(
    path('M5 42L50 5L95 42V90H5Z', '#ff546b') +
      path('M23 42L50 5L77 42V90H23Z', '#fff4dc') +
      path('M39 42L50 5L61 42V90H39Z', '#a249be') +
      rect(1, 39, 98, 12, 6, yellow) +
      rect(2, 84, 96, 10, 5, '#dd5b7b'),
    3.5,
  ) + g(26, 40, 0.5, starArt)
const landmarks = [
  bellArt,
  robot('wave') + g(55, 51, 0.54, bellArt),
  bird(),
  lens,
  photo,
  festival,
  computer + g(24, 14, 0.52, bird(true)),
]
function ferris(x, y, s) {
  return g(
    x,
    y,
    s,
    line('M-36 63L0 0L36 63M-46 63H46', '#584680', 9) +
      ball(0, 0, 52, 'none').replace('/>', ' stroke="#ac4d7a" stroke-width="5"/>') +
      loop(8, (i) => {
        const a = (i * Math.PI) / 4,
          X = 52 * Math.sin(a),
          Y = 52 * Math.cos(a)
        return (
          line('M0 0L' + X + ' ' + Y, '#b15c8c', 3) +
          g(
            X,
            Y,
            1,
            shape(
              rect(-11, -5, 22, 19, 7, [yellow, '#34cdbe', '#ff7888', '#9973fc'][i % 4]) +
                rect(-7, -2, 14, 6, 2, '#effdff'),
              1.8,
            ),
          )
        )
      }) +
      ball(0, 0, 12, '#b04777') +
      ball(0, 0, 7, yellow),
  )
}
function carnival(x, y, s) {
  return g(
    x,
    y,
    s,
    path('M0 0Q75 45 150 0', 'none', navy, 2) +
      loop(7, (i) =>
        g(
          13 + i * 20,
          22 - (3 - i) ** 2 * 1.7,
          1,
          path('M-9 0H9L0 19Z', [red, blue, yellow, '#04b485'][i % 4]),
        ),
      ),
  )
}
function village(m) {
  const w = m ? 400 : 1200,
    h = m ? 800 : 560
  let v =
    rect(0, 0, w, h, 0, '#99dfff') +
    ball(m ? 298 : 861, 46, 32, '#ffe170') +
    clouds(13, 49, 0.86) +
    clouds(w * 0.63, 69, 0.77) +
    clouds(w * 0.4, 48, 0.86)
  v += loop(m ? 4 : 10, (i) =>
    g(
      145 * i,
      122,
      1,
      path('M-110 0L-18 -63Q0 -83 22 -61L128 8H-115Z', i % 2 ? '#6bcbac' : '#70bcca'),
    ),
  )
  v += rect(0, 102, w, h - 102, 0, '#b8ea99') + loop(m ? 9 : 26, (i) => bush(i * 48, 111, 1.31))
  v += loop(68, (i) =>
    g(
      (i * 1367) % w,
      130 + ((i * 73) % (h - 135)),
      0.72,
      line('M-5 -5L0 0L7 -8', '#80c575', 4) +
        (i % 3 === 0 ? g(13, 1, 0.37, flower(i % 2 ? '#fff' : '#ff80ae')) : ''),
    ),
  )
  const lake = m ? 'M-34 222Q189 389 444 268' : 'M-20 289Q251 352 450 266T932 304Q1097 333 1254 242'
  v +=
    line(lake, '#f4ffd0', 70) +
    line(lake, '#60ccef', 57) +
    '<path d="' +
    lake +
    '" fill="none" stroke="#b6f4ff" stroke-dasharray="15 30 48 65" stroke-width="4"/>'
  const trail = m
    ? 'M-10 128Q140 168 291 128C450 100 391 290 300 312S180 300 100 312C-10 330 -10 480 100 496S220 480 300 496C420 520 400 670 291 680S120 690 -10 760'
    : 'M-18 201Q162 138 268 180T590 172T935 162C1205 142 1171 464 936 405S715 452 554 421S338 402 206 419T-20 472'
  v +=
    line(trail, '#e8b568', 39) +
    line(trail, '#ffe4a4', 32) +
    '<path d="' +
    trail +
    '" stroke="#fff9dd" stroke-width="4" stroke-dasharray="10 13" fill="none"/>'
  if (m)
    v +=
      ferris(194, 64, 0.83) +
      carnival(-7, 3, 0.88) +
      carnival(286, 8, 0.8) +
      pine(17, 363, 1.09) +
      roundTree(195, 558, 1) +
      roundTree(377, 766, 1) +
      pine(25, 738, 1) +
      g(178, 275, 0.42, bird()) +
      kite(362, 64, 0.6)
  else
    v +=
      ferris(402, 78, 1) +
      carnival(-12, 4, 1.23) +
      carnival(1024, 0, 1.25) +
      g(773, 44, 0.81, festival) +
      g(820, 65, 0.53, festival) +
      kite(712, 60, 0.73) +
      g(355, 269, 0.56, bird()) +
      loop(8, (i) => pine(50 + i * 159, 113, 0.71)) +
      [
        [31, 191],
        [87, 175],
        [508, 148],
        [700, 145],
        [1163, 167],
        [1180, 381],
        [1117, 439],
        [392, 449],
        [479, 493],
        [712, 360],
        [804, 509],
        [97, 368],
        [44, 399],
      ]
        .map(([x, y], i) =>
          i % 3 ? roundTree(x, y, 0.84 + (i % 4) * 0.1, i % 2) : pine(x, y, 1.54, 1),
        )
        .join('')
  v += loop(m ? 8 : 21, (i) => bush(i * 59, h - 6 + (i % 2) * 9, 1.84))
  return svg('0 0 ' + w + ' ' + h, v, m ? 'village tall' : 'village wide').replace(
    '<svg ',
    '<svg preserveAspectRatio="none" ',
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
  ctx,
  osc
const data = { stars: [...initial.stars], drafts: {}, last: initial.last, ...initial.parque }
const fruitKeys = ['apple', 'grape', 'banana'],
  // As missões que a criança divide em passos, na ordem certa.
  missao = ['turn', 'go', 'ring', 'home'],
  paradas = ['toflag', 'bluelight', 'tostar', 'pinklight'],
  tarefas = ['path', 'lights', 'song', 'snack', 'reading'],
  fileKeys = ['sound', 'picture', 'text']
function newState(i, j) {
  return {
    pos: null,
    ticks: 0,
    bells: 0,
    step: '',
    direction: (i === 5 && j === 2) || (i === 1 && !j) ? 'left' : '',
    target: i === 5 && j ? 'star' : '',
    when: i === 5 && j === 2 ? 'before' : '',
    order: [],
    verb: '',
    passed: false,
    fruit: j === 2 && i !== 6 ? data.fruit : '',
    light: j ? data.light : '',
    partes: [],
    som: 'songlast',
    files: [],
    file: '',
    stage: 0,
    animal: '',
    topic: '',
    found: false,
    opened: false,
    choice: '',
    aud: j === 1 ? 'classroom' : '',
    covered: false,
  }
}
function restore(i, d) {
  if (!d || d.r !== data.stars[i] || d.r === 3) return
  const s = newState(i, d.r)
  s.helped = d.helped === true
  s.r = d.r
  for (const k of [
    'step',
    'direction',
    'target',
    'when',
    'fruit',
    'file',
    'animal',
    'topic',
    'choice',
    'aud',
    'som',
  ])
    if (typeof d[k] === 'string' && Object.hasOwn(words, d[k])) s[k] = d[k]
  for (const k of ['passed', 'found', 'opened', 'covered'])
    if (typeof d[k] === 'boolean') s[k] = d[k]
  for (const [k, keys] of [
    ['files', fileKeys],
    ['order', i === 5 ? paradas : missao],
    ['partes', tarefas],
  ])
    if (Array.isArray(d[k])) s[k] = [...new Set(d[k].filter((x) => keys.includes(x)))]
  s.stage = d.stage === 1 ? 1 : 0
  if (Object.hasOwn(edits, d.verb)) s.verb = d.verb
  if (i === 1 && s.passed && d.r) {
    if (s.direction !== (d.r === 1 ? 'right' : 'left')) {
      s.passed = false
      s.when = ''
    } else if (!s.when) {
      s.pos = d.r === 1 ? 4 : 1
      s.ticks = d.r === 1 ? 4 : 3
    }
  }
  if (i === 3 && s.stage && !['branch', 'hollow'].includes(s.choice)) s.choice = ''
  return s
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
  for (const b of document.querySelectorAll('.spoken')) b.classList.remove('spoken')
  if (!m) return
  const focus = Array.from(document.querySelectorAll('button[data-go],[data-voice]')).find(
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
function playStory(fruit) {
  return speak(stories[fruit])
}
function stopVoice() {
  if (phrases.length) port.postMessage({ type: 'stopNarration' })
  playing++
  endVoice(false)
}
function speak(...messages) {
  stopVoice()
  if (!initial.narracao) return false
  phrases = messages.filter(Boolean).slice(0, 8)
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
  if (osc) {
    try {
      osc.stop()
    } catch {}
  }
}
function chirp() {
  if (osc)
    try {
      osc.stop()
    } catch {}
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
    const notes = [587, 784, 988]
    notes.forEach((v, i) => {
      const u = t + i * 0.145
      o.frequency.setValueAtTime(v, u)
      o.frequency.linearRampToValueAtTime(v, u + 0.11)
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
    return speak(missions[id][0], missions[id][1], ...(total() === games.length * 3 ? [done] : []))
  if (view === 'map') return speak(say, ...games.map((g) => g.title))
  if (state.won) return speak(...fala.ler(ask(), say, r === 2 ? words.end : words.next))
  const opts = Array.from(root.querySelectorAll('[data-voice]')).map((x) => x.dataset.voice)
  speak(...fala.ler(row()[0], ask(), guide(), say, opts, instruction()))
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
    '<div><h1>' +
    roteiro.title +
    '</h1><small>' +
    roteiro.label +
    '</small></div></div><div class="space"></div><div class="meter">' +
    star(true) +
    total() +
    ' <small>/ ' +
    games.length * 3 +
    '</small></div>' +
    btn('adult', 'Para o adulto', icon('users') + '<span>Para o adulto</span>', 'btn adult') +
    sound() +
    '</header><section class="atlas" aria-label="Mapa do parque">' +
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
          [13, 37.7, 62.3, 87, 81.5, 50, 18.5][i] +
          '%;--y:' +
          (i < 4 ? 29 : 73) +
          '%;--mx:' +
          [26, 74, 74, 26, 26, 74, 74][i] +
          '%;--my:' +
          [15, 15, 38, 38, 61, 61, 84][i] +
          '%;--hue:' +
          ['#ad185a', '#2564c8', '#7841bd', '#137c81', '#146c43', '#a4470a', '#ad185a'][i] +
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
        (n < 0 ? 'Parque completo!' : 'Missão cumprida!') +
        '</h2>' +
        stars(3) +
        '<p>' +
        game().title +
        ' · ' +
        total() +
        ' de ' +
        games.length * 3 +
        ' estrelas</p><div class="reward">' +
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
      : '<h2>Para o adulto</h2><p>Computação · Explorador · Avançado<br>7 e 8 anos · ' +
        games.length +
        ' missões · ' +
        games.length * 3 +
        ' rodadas</p>' +
        (initial.narracao
          ? '<label class="auto"><input id="voicePref" type="checkbox" ' +
            (auto ? 'checked' : '') +
            '>Narração automática</label><p>O botão Ouvir continua disponível com a narração automática desligada.</p>'
          : '') +
        '<label class="auto"><input id="slowPref" type="checkbox" ' +
        (slow ? 'checked' : '') +
        '>Mostrar os passos devagar</label><p><button data-go="bncc" class="coverage">Ver a cobertura da BNCC por faixa</button></p><p><button data-go="busca" class="coverage">Praticar em dois navegadores com a criança</button></p><p>Antes de testar, convide a criança a apontar o que vai acontecer. Depois, peça que mostre uma mudança. Vale responder com gestos, fala ou desenho.</p>' +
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
              '</p>' +
              (i === 2 ? compareFiles() : '') +
              '<ol class="observations">' +
              evidence[i]
                .map((item, j) => '<li><b>' + (j + 1) + '</b><span>' + item + '</span></li>')
                .join('') +
              '</ol><p>' +
              missions[i][1] +
              '</p></details>',
          )
          .join('') +
        '<p>O avançado trabalha cinco habilidades e retoma uma do intermediário. O acervo é local. A pesquisa em dois navegadores acontece dentro da página. O mapa da BNCC distingue o básico, o intermediário e o avançado.</p><p>' +
        (stored
          ? 'As estrelas ficam na conta. As jogadas em andamento ficam neste navegador.'
          : 'As estrelas ficam na conta. O navegador não permitiu guardar os rascunhos.') +
        ' O acervo é local. O jogo não usa microfone, câmera ou dados reais da criança.</p>' +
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
  return landmarks[id]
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
function routing() {
  return id === 1 && r > 0 && !state.passed
}
function instruction() {
  return routing() ? words.pass : program() ? words.test : words.check
}
function hint() {
  if (id === 4 && state.stage) return msg.forwardHint
  if (id === 6 && state.stage) return msg.sugeriuDica
  if (id === 2 && r === 2 && state.stage) return state.file === 'text' ? msg.wordHint : msg.textHint
  if (id === 3 && r === 2 && state.stage)
    return state.opened && targetPage() ? msg.compare : msg.sourceHint
  return row()[2]
}
/** As perguntas da rodada: a segunda aparece junto da primeira. */
function ask() {
  const s = state,
    q = row()[1]
  if (id === 1 && r > 0 && s.passed) return [q, msg.turn]
  if (id === 2 && r === 2 && s.stage) return [fala.feita(q), msg.edit]
  if (id === 3 && s.stage) return [q, s.opened && targetPage() ? msg.compare : msg.againSearch]
  if (id === 4 && s.stage) return [fala.feita(q), msg.forward]
  if (id === 6 && s.stage) return [fala.feita(q), msg.sugeriu]
  return [q]
}
/** O que falta fazer antes de testar ou conferir. */
function falta() {
  const s = state
  if (id === 0)
    return r === 2 ? 'Falta escolher a primeira ação.' : 'Falta escolher onde o robô para.'
  if (id === 1) {
    if (!r) return s.order.length ? msg.second : 'Falta escolher o primeiro passo.'
    return s.direction ? 'Falta escolher quando o sino toca.' : 'Falta escolher uma seta.'
  }
  if (id === 2) {
    if (r === 1 && !s.fruit) return 'Falta escolher a fruta.'
    if (r === 1) return s.files.length === 2 ? msg.one : msg.save
    return s.stage && s.file ? 'Falta escolher a nova palavra.' : 'Falta abrir um arquivo.'
  }
  if (id === 3) {
    if (s.opened) return targetPage() ? 'Falta marcar a resposta da página.' : msg.badSearch
    if (s.found) return 'Falta abrir a página que a busca encontrou.'
    if (!s.animal) return 'Falta escolher a ave.'
    if (!s.topic) return 'Falta escolher o assunto.'
    return 'Falta tocar em Buscar.'
  }
  if (id === 4)
    return s.stage ? 'Falta escolher o que ainda aparece.' : 'Falta escolher quem pode ver a foto.'
  if (id === 6) {
    if (s.stage) return 'Falta marcar se a figura serve.'
    if (r === 1) return 'Falta escolher uma figura.'
    if (!s.animal) return r ? 'Falta escolher a ave.' : 'Falta responder sobre a ave.'
    return r ? 'Falta escolher a fruta.' : 'Falta responder sobre a fruta.'
  }
  if (r) return 'Falta marcar uma parte do show.'
  return s.order.length ? msg.second : 'Falta escolher o primeiro passo.'
}
function program() {
  return id === 0 || id === 1 || id === 5
}
function guide() {
  const s = state
  if (id === 1 && r > 0 && s.direction)
    return s.passed ? (s.when ? msg.readyPair : msg.turn) : msg.pair
  if (id === 2 && r === 2 && s.stage && s.file === 'text') return s.verb ? msg.changed : msg.change
  if (id === 2 && r !== 1 && !s.stage && s.file) return msg.verifyChoice
  if (id === 2 && r === 1 && s.files.length === 3) return msg.readyFiles
  if (id === 3 && s.choice) return msg.verifyChoice
  if (id === 3 && s.stage && s.opened && targetPage()) return msg.compare
  if (id === 4 && s.stage) return s.choice ? msg.verifyChoice : msg.forward
  if (id === 4 && r === 2) {
    if (s.covered) return s.aud === 'family' ? msg.verifyChoice : msg.hidden
    if (s.aud) return msg.coverFirst
  }
  if (id === 5 && r < 2 && ready()) return msg.readyShow
  if (id === 6) return ready() ? msg.verifyChoice : s.stage ? msg.sugeriu : row()[1]
  if (id === 2 && r === 2 && s.stage) return msg.edit
  if (id === 2 && r === 1 && s.fruit && s.files.length < 3)
    return s.files.length === 2 ? msg.one : msg.save
  if (id === 3 && s.opened) return targetPage() ? msg.choose : msg.badSearch
  if (id === 3 && s.found) return msg.read
  if (id === 3 && r === 2 && s.stage) return msg.againSearch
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
    plan = program()
  // O ajudante usa as peças e as medidas da história do tucano.
  root.className = 'play g' + (id === 6 ? 2 : id) + ' r' + r + (busy ? ' running' : '')
  const focus = document.activeElement?.dataset?.go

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
    : won
      ? cta('next', r === 2 ? words.end : words.next, 'arrow-right', busy)
      : cta('check', instruction(), plan ? 'play' : 'check', busy)
  root.innerHTML =
    '<header>' +
    back() +
    '<span class="num">' +
    (id + 1) +
    '</span>' +
    stars(r + (won ? 1 : 0), !won) +
    '<div class="heading"><h1>' +
    game().title +
    '</h1><small>' +
    roteiro.title +
    '</small></div><div class="space"></div>' +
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
  if (tone === 'oops' && program()) root.querySelector('.board')?.classList.add('retry')
  if (won) root.querySelector('.board')?.classList.add('success')
  if (saving) root.querySelector('.back').disabled = true
  if (pending) root.querySelector('[data-go=hear]')?.setAttribute('disabled', '')
  if (won || busy || pending)
    root.querySelectorAll('.stage button:not(.mini):not([data-go=hear])').forEach((b) => {
      b.disabled = true
    })
  if (keyboard && won && !busy) {
    root.querySelector('.big')?.focus({ preventScroll: true })
    return
  }
  if (keyboard && !busy) {
    const same = focus && root.querySelector('[data-go="' + focus + '"]:not(:disabled)')
    const next = root.querySelector(
      '.stage .opt:not(:disabled),.stage .resultLink:not(:disabled),.stage .searchTools .sunny:not(:disabled)',
    )
    ;(same || next || root.querySelector('.back'))?.focus({ preventScroll: true })
  }
}
function feedback(t, kind = 'tip', speakIt = true) {
  say = t
  tone = kind
  render()
  if (speakIt && auto) speak(...[].concat(t))
}
const exemplo = () => game().exemplos[r]
// O manifesto registra a escolha autoral primeiro nas ordens livres.
// A fruta e a luz serão recuperadas pelo identificador da etapa.
function answer(game, round, s) {
  const prefer = (key, keys) => [key, ...keys.filter((k) => k !== key)]
  switch (game) {
    case 0:
      return round === 2 ? s.step : s.target
    case 1:
      return !round ? s.order : [s.direction, s.when].join('-')
    case 2:
      if (!round) return s.file
      if (round === 1) return [...prefer(s.fruit, ['apple', 'grape', 'banana']), ...s.files]
      return ['picture', s.file, ...prefer(s.verb, ['saw', 'picked'])]
    case 3:
      return [s.animal, s.topic, s.choice].join('-')
    case 4:
      if (!round) return s.aud
      if (round === 1) return [s.covered ? 'crop' : 'restore', s.aud].join('-')
      return [s.covered ? 'cover' : 'uncover', s.aud, s.choice].join('-')
    case 5:
      if (!round) return s.order
      if (round === 1)
        return ['path', 'lights', 'song', 'snack', 'reading']
          .filter((k) => s.partes.includes(k))
          .join('-')
      return [s.target, s.when, s.som].join('-')
    case 6:
      if (!round) return [s.animal, s.topic].join('-')
      return round === 1 ? s.choice : [s.animal, s.fruit, s.choice].join('-')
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
    frame.srcdoc = reply.html
      .replace('/*fontes*/', () => document.getElementById('fontes').textContent)
      .replace('/*pratica*/', modal.dataset.pratica === 'true' ? 'true' : 'false')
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
    award(reply.parque)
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
    const etapa = id + '.' + r + '.' + (state.stage || state.passed)
    feedback(fala.engano(etapa, err, hint(), exemplo()), 'oops')
    if (keyboard)
      (
        root.querySelector('.stage .opt:not(:disabled)') ||
        root.querySelector('.stage button:not(:disabled)')
      )?.focus({ preventScroll: true })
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
  if (id === 2 && r === 1) {
    data.fruit = saved?.fruit || state.fruit
    data.verb = ''
  }
  if (id === 2 && r === 2) data.verb = saved?.verb || state.verb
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
  if (cmd === 'export' && modal.open && fileKeys.includes(a)) return exportStory(a)
  if (cmd === 'listen' && !busy) return listen()
  stopVoice()
  if (modal.open) {
    modal.close()
    modal.innerHTML = ''
    if (view === 'play' && state.won && modal.dataset.kind === 'won') map()
  }
  if (cmd === 'close') {
    if (view === 'map' && keyboard)
      root
        .querySelector(
          modal.dataset.kind === 'adult'
            ? '[data-go=adult]'
            : modal.dataset.kind === 'shelf'
              ? '.back'
              : '[data-go="open:' + id + '"]',
        )
        ?.focus()
    return
  }
  if (cmd === 'open') return enter(+a)
  if (cmd === 'shelf') return port.postMessage({ type: 'exit' })
  if (cmd === 'adult') return info(cmd)
  if (cmd === 'bncc' || cmd === 'busca') {
    modal.dataset.pratica = String(cmd === 'busca')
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
  if (cmd === 'hear') return move(cmd)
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
function sentence(f, k) {
  return stories[f].replace('encontrou', edits[k] || 'encontrou')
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
// As figuras do ajudante: a ave e a fruta que ele desenhou.
const sugestoes = {
    figa: ['toucan', 'banana'],
    figb: ['toucan', 'apple'],
    figc: ['macaw', 'apple'],
  },
  figura = ([ave, fruta]) => bird(ave === 'macaw') + g(52, 54, 0.48, fruits[fruta])
const glyphs = {
  figa: figura(sugestoes.figa),
  figb: figura(sugestoes.figb),
  figc: figura(sugestoes.figc),
  drawing: bird(),
  address: shape(
    rect(6, 20, 88, 62, 10, '#ffeeb9') + line('M22 38H74M22 52H56M22 66H70', '#905332', 6),
  ),
  hollow: shape(
    path('M22 6Q27 48 12 94H88Q72 45 82 6Z', '#db9557') +
      el(48, 49, 22, 31, '#a3542f') +
      el(48, 50, 15, 25, '#432336') +
      path('M66 18Q85 -4 97 4Q92 29 66 18', '#4ec272'),
  ),
  branch: shape(
    path('M10 34Q31 55 63 49L86 27L94 37L74 60L91 79L78 85L58 62Q29 63 5 47Z', '#b46b3f') +
      path('M59 46Q21 37 29 9Q57 12 59 46', '#5ec477'),
  ),
  bell: bellArt,
  flag: flagArt,
  star: starArt,
  toucan: bird(),
  macaw: bird(true),
  ...fruits,
  go: robot('wave'),
  home: flagArt,
  toflag: flagArt,
  tostar: starArt,
  path: starArt,
  snack: fruits.apple,
  ring: bellArt,
  fruit: fruits.apple,
  tree: g(47, 96, 1.2, roundTree(0, 0, 1)),
  sand: path('M1 77Q32 18 61 63Q81 53 99 77Z', '#eeb859', navy, 3),
}
const marks = {
  avesim: 'check',
  avenao: 'x',
  frutasim: 'check',
  frutanao: 'x',
  serve: 'check',
  outraave: 'x',
  outrafruta: 'x',
  two: 'footprints',
  look: 'eye',
  turn: 'arrow-right-left',
  lights: 'lightbulb',
  song: 'audio-lines',
  reading: 'book-open',
  songlast: 'flag',
  songeach: 'repeat-2',
  walk: 'footprints',
  left: 'arrow-left',
  right: 'arrow-right',
  last: 'flag',
  before: 'arrow-left',
  road: 'arrow-right',
  each: 'repeat-2',
  pass: 'users',
  back: 'arrow-right-left',
  sound: 'audio-lines',
  text: 'file-text',
  picture: 'image',
  food: 'apple',
  nest: 'house',
  open: 'book-open',
  find: 'search',
  me: 'lock-keyhole',
  classroom: 'users',
  family: 'house',
  all: 'globe',
  crop: 'scan-face',
  restore: 'user-round',
  cover: 'shield-check',
  uncover: 'eye',
  fish: 'fish',
  more: 'rotate-ccw',
}
const colors = { pinklight: '#ef4b8a', bluelight: '#258ce8' }
const fig = (k) =>
  glyphs[k]
    ? art(glyphs[k])
    : colors[k]
      ? '<i class="color" style="background:' + colors[k] + '"></i>'
      : icon(marks[k] || 'sparkles')
const pick = (k, on = false, cls = '', text = words[k]) =>
  btn(
    'pick:' + k,
    text,
    fig(k) + '<span>' + text + '</span>',
    'opt btn ' + cls + (on ? ' on' : ''),
    'aria-pressed="' + on + '" data-voice="' + words[k] + '"',
  )
const options = (ks, value = '', cls = '') =>
  '<div class="opts ' + cls + '">' + ks.map((k) => pick(k, k === value)).join('') + '</div>'
const title = (t, reset = false) =>
  '<div class="bar"><strong>' +
  t +
  '</strong>' +
  (reset ? btn('reset', words.reset, icon('rotate-ccw'), 'btn reset') : '') +
  '</div>'
const block = (t, body) => '<div class="block">' + (t ? '<b>' + t + '</b>' : '') + body + '</div>'
const startPos = () => (id === 0 && r === 2 ? 2 : r === 2 ? 4 : id === 1 && !r ? 1 : 0)
const dest = () => (id === 0 ? [2, 4, 2][r] : id === 1 ? [4, 4, 1][r] : [3, 4, 0][r])
const flagPos = () => (r === 2 ? 3 : 1)
function meadow(night = false) {
  const sky = night ? '#384786' : '#ace5ff',
    bottom = night ? '#454674' : '#b4e88e'
  return svg(
    '0 0 600 290',
    rect(0, 0, 600, 290, 0, sky) +
      (night
        ? loop(14, (i) => g(17 + i * 43, 12 + ((i * 17) % 65), 0.46 + (i % 3) * 0.22, shine))
        : ball(511, 48, 31, '#ffdc77') + clouds(20, 61, 1.05) + clouds(362, 52, 0.82)) +
      path('M0 122Q91 29 213 107Q398 22 600 96V290H0Z', night ? '#5561a1' : '#6ec5a7') +
      rect(0, 127, 600, 163, 0, bottom) +
      loop(9, (i) => pine(75 * i, 144, 0.89 + (i % 3) * 0.18, night ? 2 : i % 2)) +
      loop(14, (i) => bush(i * 48, 297, 0.87 + (i % 2) * 0.31)),
    'scenery',
  ).replace('<svg ', '<svg preserveAspectRatio="none" ')
}
function field() {
  const s = state,
    now = s.pos ?? startPos(),
    goal = dest(),
    show = id === 5,
    lit = show && s.bells > 0
  const counter = (label, k, num) => '<span>' + icon(k) + label + ' <b>' + num + '</b></span>'
  return (
    '<section class="field"><div class="board" style="--light:' +
    (colors[s.light] || '#fff') +
    '">' +
    meadow(show) +
    (show
      ? '<div class="strand ' +
        (busy && s.when === 'each' ? 'repeated' : '') +
        '">' +
        loop(
          11,
          (i) =>
            '<i class="' +
            (lit ? 'lit' : '') +
            '" style="--drop:' +
            (25 - (i - 5) ** 2) +
            '%"></i>',
        ) +
        '</div>'
      : '') +
    '<div class="path" role="img" aria-label="Robô na casa ' +
    (now + 1) +
    ', ' +
    (show ? 'estrela' : 'sino') +
    ' na casa ' +
    (goal + 1) +
    '">' +
    loop(
      5,
      (i) =>
        '<div class="tile ' +
        (i === now ? 'here ' : '') +
        (i === goal ? 'goal ' : '') +
        (s.ticks && i >= Math.min(now, startPos()) && i <= Math.max(now, startPos()) && i !== now
          ? 'crossed'
          : '') +
        '">' +
        (i === goal || i === flagPos()
          ? '<span class="marker ' +
            (s.bells && i === now && i === goal ? 'ringing' : '') +
            '">' +
            fig(i === goal ? (show ? 'star' : 'bell') : 'flag') +
            '</span>'
          : '') +
        (i === now
          ? art(robot(s.bells && i === goal ? 'wave' : ''), 'walker')
          : icon(s.direction === 'left' ? 'arrow-left' : 'arrow-right', 'trail')) +
        '<b>' +
        (i + 1) +
        '</b></div>',
    ) +
    '</div></div>' +
    '<div class="stats" role="status">' +
    counter('Passos', 'footprints', s.ticks) +
    counter(
      show ? 'Acendeu' : 'Toques',
      show ? 'lightbulb' : 'bell',
      show ? s.bells + '×' : s.bells,
    ) +
    '</div></section>'
  )
}
/** O plano em quatro passos: os lugares em cima e os cartões embaixo. */
function passos(nome, chaves) {
  const s = state
  return (
    title(nome, true) +
    '<div class="slots">' +
    loop(
      4,
      (i) =>
        '<div class="slotNew"' +
        (s.order[i] ? ' role="img" aria-label="' + (i + 1) + ', ' + words[s.order[i]] + '"' : '') +
        '>' +
        (s.order[i] ? fig(s.order[i]) : '<b>' + (i + 1) + '</b>') +
        '</div>',
    ) +
    '</div>' +
    [chaves.slice(0, 2), chaves.slice(2)]
      .map(
        (fila) =>
          '<div class="opts inline">' +
          fila.map((k) => pick(k, s.order.includes(k))).join('') +
          '</div>',
      )
      .join('')
  )
}
function plans() {
  let s = state,
    out = ''
  if (id === 0)
    out =
      title('Meu plano', true) +
      (r === 2
        ? block('1 · Antes de andar', options(['walk', 'look'], s.step))
        : block(
            '1 · Andar até…',
            options(r ? ['two', 'bell'] : ['bell', 'flag', 'road'], s.target),
          )) +
      '<div class="fixed">' +
      (r === 2 ? icon('repeat-2') + 'Até o sino ' + icon('arrow-right') : '') +
      fig('ring') +
      'Tocar uma vez</div>'
  if (id === 1) {
    if (!r) out = passos('Meu plano', ['ring', 'home', 'go', 'turn'])
    else
      out =
        title(s.passed ? '2 · Programe o som' : '1 · Escolha o caminho', true) +
        (s.passed
          ? '<div class="handoff">' +
            fig(s.direction) +
            ' Até o sino ' +
            btn(
              'pick:back',
              words.back,
              icon('arrow-right-left') + words.back,
              'btn reset swapDir',
            ) +
            '</div>' +
            block('Quando tocar?', options(['each', 'last', 'before'], s.when))
          : block('Andar até o sino', options(['left', 'right'], s.direction)) +
            '<div class="fixed nextRole">' +
            icon('users') +
            ' Depois, escolha o som</div>')
  }
  if (id === 5 && !r) out = passos('Meu show', ['tostar', 'pinklight', 'bluelight', 'toflag'])
  if (id === 5 && r === 1)
    out =
      title('Partes do show', true) +
      [
        ['snack', 'lights'],
        ['path', 'reading', 'song'],
      ]
        .map(
          (fila) =>
            '<div class="opts">' +
            fila.map((k) => pick(k, s.partes.includes(k))).join('') +
            '</div>',
        )
        .join('')
  if (id === 5 && r === 2)
    out =
      title('Meu show', true) +
      block('Caminho: andar até…', options(['star', 'flag'], s.target, 'inline')) +
      block('Luz: acender…', options(['before', 'last'], s.when, 'inline')) +
      block('Som: tocar a música…', options(['songeach', 'songlast'], s.som, 'inline'))
  return field() + '<section class="work">' + out + '</section>'
}
const extension = { sound: 'MP3', picture: 'PNG', text: 'TXT' }
function story() {
  const s = state,
    fruit = r ? s.fruit : 'apple',
    file = s.file
  const edit = r === 2 && s.stage && file === 'text',
    sentenceText = sentence(fruit || 'apple', s.verb)
  const drawing =
    '<div class="drawing" role="img" aria-label="Tucano' +
    (fruit ? ' com ' + words[fruit] : ' sem fruta') +
    '">' +
    meadow() +
    art(bird(), 'storybird') +
    (fruit ? art(fruits[fruit], 'treat') : '<b>?</b>') +
    '</div>'
  const content =
    file === 'sound'
      ? '<div class="tape">' +
        icon('volume-2') +
        svg(
          '0 0 230 45',
          loop(29, (i) => {
            const h = 5 + Math.abs(Math.sin(i * 0.69)) * 33
            return rect(i * 8, 23 - h / 2, 5, h, 3, i % 3 ? '#9c3b78' : '#d9608e')
          }),
          'waveform',
        ) +
        (initial.narracao
          ? btn('hear', words.play, icon('play'), 'btn sunny reset')
          : '<strong>' + stories[fruit || 'apple'] + '</strong>') +
        '</div>'
      : file === 'text'
        ? '<div class="paper">' +
          (edit ? '' : icon('file-text')) +
          '<strong data-voice="' +
          sentenceText +
          '">' +
          (edit
            ? sentenceText.replace(
                edits[s.verb] || 'encontrou',
                '<mark>' + (edits[s.verb] || 'encontrou') + '</mark>',
              )
            : sentenceText) +
          '</strong>' +
          (edit
            ? initial.narracao
              ? btn('hear', words.original, icon('volume-2') + words.original, 'btn original')
              : '<span>' + stories[fruit || 'apple'] + '</span>'
            : '') +
          '</div>'
        : r === 2 && !s.stage && !file
          ? '<div class="paper">' +
            icon('file-text') +
            '<strong>Escolha um arquivo para abrir</strong></div>'
          : drawing
  return (
    '<section class="fileview">' +
    content +
    '<div class="notice">' +
    (file
      ? words[file] + ' · ' + extension[file]
      : r === 2
        ? 'Encontre a cor da fruta'
        : 'A história do tucano') +
    '</div></section><section class="work">' +
    title(
      r === 1
        ? '1 · Escolha a fruta'
        : r === 2
          ? s.stage
            ? '2 · Editar palavras'
            : '1 · Ver a cor'
          : 'Abra um arquivo',
      true,
    ) +
    (r === 1 ? options(fruitKeys, fruit, 'fruits') : '') +
    (edit
      ? block(
          s.verb ? 'Nova palavra' : 'Troque “encontrou”',
          '<div class="opts verbs">' +
            Object.keys(edits)
              .map((k) =>
                btn(
                  'pick:' + k,
                  words[k],
                  words[k],
                  'btn opt ' + (s.verb === k ? 'on' : ''),
                  'data-voice="' + words[k] + '" aria-pressed="' + (s.verb === k) + '"',
                ),
              )
              .join('') +
            '</div>',
        )
      : block(
          r === 1 ? '2 · Guardar como' : r === 2 && s.stage ? 'Imagem encontrada' : 'Arquivos',
          '<div class="opts media">' +
            (r === 2 ? ['text', 'sound', 'picture'] : ['picture', 'text', 'sound'])
              .map((k) =>
                btn(
                  'pick:' + k,
                  words[k] + ' ' + extension[k],
                  fig(k) +
                    '<span>' +
                    words[k] +
                    '</span><small>' +
                    extension[k] +
                    '</small>' +
                    (r === 1 && s.files.includes(k) ? '<i>' + icon('check') + '</i>' : ''),
                  'btn opt ' + (k === file ? 'on ' : '') + k,
                  'data-voice="' + words[k] + '" aria-pressed="' + (file === k) + '"',
                ),
              )
              .join('') +
            '</div>',
        )) +
    '</section>'
  )
}
function tool() {
  return r === 1 || state.stage === 1
}
function targetPage() {
  return (
    state.animal === (r === 2 ? 'macaw' : 'toucan') && state.topic === (r === 2 ? 'nest' : 'food')
  )
}
function fact() {
  return facts[(tool() ? 2 : 0) + (state.animal === 'macaw' ? 1 : 0)][
    state.topic === 'nest' ? 1 : 0
  ]
}
function search() {
  const s = state,
    guideMode = tool(),
    a = s.animal,
    k = s.topic
  const topic = k ? words[k] : 'Assunto',
    animal = a ? words[a] : 'Ave'
  const bar =
    '<div class="windowBar">' +
    icon(guideMode ? 'book-open' : 'search') +
    (guideMode ? 'Navegador Verde · Guia de aves' : 'Navegador Azul · Busca do parque') +
    '<div class="dots">● ● ●</div></div>'
  let body = ''
  const both = s.stage && s.opened && targetPage()
  if (both)
    body =
      '<div class="sources">' +
      [facts[1][1], fact()]
        .map(
          (v, i) =>
            '<div class="sourceClue">' +
            icon(i ? 'book-open' : 'search') +
            '<p data-voice="' +
            v +
            '"><b>' +
            (i ? 'Guia de aves' : 'Busca do parque') +
            '</b>' +
            v +
            '</p></div>',
        )
        .join('') +
      '</div>'
  else if (s.opened)
    body =
      '<div class="article"><div class="articleTitle">' +
      fig(a) +
      '<strong>' +
      animal +
      ' · ' +
      topic +
      '</strong></div><p data-voice="' +
      fact() +
      '">' +
      fact() +
      '</p></div>'
  else if (s.found)
    body =
      '<div class="results"><strong>' +
      animal +
      ' + ' +
      topic +
      '</strong>' +
      btn(
        'pick:open',
        words.open,
        fig(a) + '<span>' + animal + ' · ' + topic + '</span>' + icon('chevron-right'),
        'btn resultLink',
        'data-voice="Abrir página"',
      ) +
      '</div>'
  else if (guideMode)
    body =
      '<div class="collection">' +
      (a
        ? '<div class="articleTitle">' + fig(a) + '<strong>' + animal + '</strong></div>'
        : '<strong>Escolha a ave</strong>') +
      options(a ? ['food', 'nest'] : ['macaw', 'toucan']) +
      '</div>'
  else
    body =
      '<div class="query">' +
      icon('search') +
      '<span>' +
      (a ? animal : '…') +
      '</span> + <span>' +
      (k ? topic : '…') +
      '</span></div>' +
      options(['toucan', 'macaw'], a, 'inline') +
      options(['food', 'nest'], k, 'inline')
  let actions =
    '<div class="steps">' +
    ['Palavras', 'Guia']
      .map(
        (t, i) =>
          '<span class="' +
          (i === +guideMode ? 'current' : i === 0 && s.stage ? 'checked' : '') +
          '">' +
          icon(i === 0 && s.stage ? 'check' : i ? 'book-open' : 'search') +
          t +
          '</span>',
      )
      .join('') +
    '</div>'
  if (both) actions = ''
  const question = both
    ? 'Em que parte da árvore?'
    : r === 2
      ? 'Onde fica o ninho da arara?'
      : 'O que o tucano come?'
  return (
    '<section class="browser ' +
    (guideMode ? 'guideMode' : '') +
    '">' +
    (both ? '' : bar) +
    '<div class="browserBody">' +
    body +
    '</div></section><section class="work searchTools">' +
    (r === 2 ? actions : '') +
    '<strong class="question">' +
    fig(r === 2 ? 'macaw' : 'toucan') +
    question +
    '</strong>' +
    (s.opened && targetPage()
      ? options(
          r === 2 ? (both ? ['hollow', 'branch'] : ['sand', 'tree']) : ['fruit', 'fish'],
          s.choice,
        )
      : '') +
    (!s.found && !guideMode
      ? btn(
          'pick:find',
          words.find,
          icon('search') + words.find,
          'btn sunny',
          'data-voice="Buscar"',
        )
      : !both && (s.found || a)
        ? pick('more', false, 'againSearch')
        : '') +
    '</section>'
  )
}
function avatar(hair, skin, shirt, style = 0) {
  return shape(
    (style ? ball(21, 30, 14, hair) + ball(77, 30, 14, hair) : '') +
      path('M6 102Q10 63 50 64Q90 63 94 102Z', shirt) +
      rect(21, 13, 58, 60, 27, skin) +
      path(
        style
          ? 'M18 42Q10 3 50 5Q88 2 82 42Q64 33 55 20Q41 40 18 42Z'
          : 'M19 40Q7 21 24 21Q17 4 38 8Q56 -5 64 9Q92 9 81 40L64 26L25 34Z',
        hair,
      ) +
      ball(38, 45, 2, ink) +
      ball(62, 45, 2, ink) +
      line('M44 55Q50 60 56 55', ink, 2),
    3,
  )
}
const bia = avatar('#503242', '#c37d55', '#f95186', 1),
  leo = avatar('#683e34', '#ffcf90', '#4fa7e5'),
  friend = avatar('#31273f', '#995637', '#ffc632'),
  parentPic = avatar('#834c33', '#f0bb83', '#9372eb', 1)
function album() {
  const s = state,
    who =
      {
        me: [bia],
        classroom: [bia, leo, friend],
        all: [bia, leo, friend, parentPic, 'unknown'],
        family: [bia, parentPic],
      }[s.aud] || []
  const pic =
    '<div class="snap" role="img" aria-label="Foto da Debinha com um desenho de tucano' +
    (r === 1 && !s.covered
      ? ' e o Dedé'
      : r === 2
        ? s.covered
          ? ', placa coberta'
          : ', placa com o endereço da Debinha'
        : '') +
    '">' +
    meadow() +
    art(bia, 'person bia') +
    (r === 1 && !s.covered ? art(leo, 'person leo') : '') +
    '<div class="sketch">' +
    art(bird()) +
    '</div>' +
    (r === 2
      ? '<div class="address ' +
        (s.covered ? 'hiddenTag' : '') +
        '">' +
        (s.covered ? icon('lock-keyhole') + ' Coberto' : 'Rua Sol, 8') +
        '</div>'
      : '') +
    '</div>'
  if (s.stage)
    return (
      '<section class="album privacy">' +
      pic +
      '<div class="audience forwarded"><b>Família</b>' +
      art(parentPic) +
      icon('arrow-right') +
      art(friend) +
      '<b>Outra pessoa</b></div></section><section class="work forwardTask">' +
      title('Se a foto for repassada…', true) +
      block('O que ainda aparece?', options(['address', 'drawing'], s.choice)) +
      '</section>'
    )
  return (
    '<section class="album">' +
    pic +
    '<div class="audience"><b>Quem vê</b>' +
    (who.length
      ? who.map((pic) => (pic === 'unknown' ? '<i>+?</i>' : art(pic))).join('')
      : '<span>Escolha o público</span>') +
    '</div></section><section class="work">' +
    title('Álbum da Debinha', true) +
    (r === 1 ? '<div class="quote">Dedé pediu “Não mostre minha foto.”</div>' : '') +
    (r
      ? pick(
          r === 1 ? (s.covered ? 'restore' : 'crop') : s.covered ? 'uncover' : 'cover',
          s.covered,
          'protect',
        )
      : '') +
    block(
      'Quem pode ver?',
      options(r === 2 ? ['family', 'all', 'classroom'] : ['me', 'classroom', 'all'], s.aud),
    ) +
    '</section>'
  )
}
/** O pedido fica do lado das respostas, e a figura do ajudante, no quadro grande. */
function ajudante() {
  const s = state,
    pedido = [
      ['toucan', 'banana'],
      ['toucan', 'apple'],
      ['macaw', 'grape'],
    ][r],
    vista = r === 1 ? sugestoes[s.choice] : r ? ['macaw', 'apple'] : ['macaw', 'banana'],
    escreve = r === 2 && !s.stage
  const quadro = escreve
    ? '<div class="paper">' +
      icon('book-open') +
      '<strong data-voice="' +
      stories.pedido +
      '">' +
      stories.pedido +
      '</strong></div>'
    : '<div class="drawing" role="img" aria-label="' +
      (vista ? words[vista[0]] + ' com ' + words[vista[1]] : 'Nenhuma figura escolhida') +
      '">' +
      meadow() +
      (vista
        ? art(bird(vista[0] === 'macaw'), 'storybird') + art(fruits[vista[1]], 'treat')
        : '<b>?</b>') +
      '</div>'
  const ficha =
    '<div class="fixed" role="img" aria-label="Pedido: ' +
    pedido.map((k) => words[k]).join(' com ') +
    '">' +
    pedido.map((k) => fig(k) + '<strong>' + words[k] + '</strong>').join('') +
    '</div>'
  return (
    '<section class="fileview">' +
    quadro +
    '<div class="notice">' +
    (escreve
      ? 'A história'
      : r === 1
        ? s.choice
          ? words[s.choice]
          : 'Toque em uma figura'
        : 'Figura do ajudante') +
    '</div></section><section class="work">' +
    title(escreve ? 'Seu pedido' : 'Pedido', true) +
    (escreve
      ? block('Qual ave?', options(['toucan', 'macaw'], s.animal, 'inline')) +
        block('Qual fruta?', options(fruitKeys, s.fruit))
      : ficha +
        (r === 1
          ? block('Qual figura serve?', options(Object.keys(sugestoes), s.choice))
          : r
            ? block('A figura serve?', options(['serve', 'outraave', 'outrafruta'], s.choice))
            : block('A ave é um tucano?', options(['avesim', 'avenao'], s.animal, 'inline')) +
              block(
                'A fruta é uma banana?',
                options(['frutasim', 'frutanao'], s.topic, 'inline'),
              ))) +
    '</section>'
  )
}
function challenge() {
  return [plans, plans, story, search, album, plans, ajudante][id]()
}
function ready() {
  const s = state
  if (id === 0) return !!(r === 2 ? s.step : s.target)
  if (id === 1) return r ? !!(s.direction && (!s.passed || s.when)) : s.order.length === 4
  if (id === 2)
    return r === 1 ? s.files.length === 3 : s.stage && s.file === 'text' ? !!s.verb : !!s.file
  if (id === 3) return s.opened && targetPage() && !!s.choice
  if (id === 4) return s.stage ? !!s.choice : !!s.aud
  if (id === 6) return r === 1 || s.stage ? !!s.choice : !!(s.animal && (r ? s.fruit : s.topic))
  return r === 2 || (r ? s.partes.length > 0 : s.order.length === 4)
}
function clearRun() {
  // Na missão das quatro partes o robô começa de costas para o sino.
  if (id === 1 && !r) state.direction = 'left'
  Object.assign(state, { pos: null, ticks: 0, bells: 0 })
}
function clearLookup() {
  Object.assign(state, { animal: '', topic: '', found: false, opened: false, choice: '' })
}
function move(cmd, k) {
  const s = state
  if (cmd === 'hear') return playStory(s.fruit || 'apple')
  if (cmd !== 'pick') return
  if (k === 'find' && !(s.animal && s.topic)) return feedback(falta(), '')
  if (id === 2 && r === 1 && !s.fruit && !fruitKeys.includes(k)) return feedback(falta(), '')
  let talk = words[k],
    extra = ''
  clearRun()
  if (program()) {
    if (k === 'songlast' || k === 'songeach') s.som = k
    if (id === 5 && r === 1) s.partes = tarefas.filter((t) => s.partes.includes(t) !== (t === k))
    if (['left', 'right'].includes(k)) {
      s.direction = k
      if (id === 1) extra = msg.pair
    }
    if (['last', 'each', 'before'].includes(k)) s.when = k
    if (['bell', 'star', 'flag', 'two', 'road'].includes(k)) s.target = k
    if (['look', 'walk'].includes(k)) s.step = k
    if (!r && (id === 1 || id === 5)) {
      s.order = s.order.filter((v) => v !== k)
      s.order.push(k)
      if (s.order.length < 4) extra = msg.second
    }

    if (k === 'back') {
      s.passed = false
    }
  }
  if (id === 2) {
    if (Object.hasOwn(edits, k)) {
      s.verb = k
      talk = sentence(s.fruit, k)
      extra = msg.changed
    } else if (fruitKeys.includes(k)) {
      if (k !== s.fruit) {
        s.fruit = k
        s.files = []
        s.file = ''
      }
      extra = guide()
    } else {
      s.file = k
      if (!s.files.includes(k)) s.files.push(k)
      if (k === 'sound') talk = stories[s.fruit || 'apple']
      if (k === 'text') talk = sentence(s.fruit || 'apple', s.verb)
    }
  }
  if (id === 3) {
    if (k === 'more') clearLookup()
    if (['toucan', 'macaw'].includes(k)) s.animal = k
    if (['food', 'nest'].includes(k)) {
      s.topic = k
      if (tool()) s.found = s.opened = true
    }
    if (k === 'find') s.found = true
    if (k === 'open') s.opened = true
    if (['tree', 'sand', 'fish', 'fruit', 'hollow', 'branch'].includes(k)) s.choice = k
    if (s.opened && !s.choice) {
      talk = fact()
      extra = guide()
    }
  }
  if (id === 4) {
    if (k === 'uncover') extra = msg.exposed
    if (s.stage) s.choice = k
    else if (['crop', 'cover', 'restore', 'uncover'].includes(k))
      s.covered = k === 'crop' || k === 'cover'
    else s.aud = k
  }
  if (id === 6) {
    if (['toucan', 'macaw', 'avesim', 'avenao'].includes(k)) s.animal = k
    else if (['frutasim', 'frutanao'].includes(k)) s.topic = k
    else if (fruitKeys.includes(k)) s.fruit = k
    else s.choice = k
  }
  draft()
  tone = ''
  say = extra || guide()
  render()
  if (id === 3 && s.stage && s.opened && targetPage() && !s.choice && auto)
    speak(facts[1][1], talk, extra)
  else if (id === 2 && k === 'sound') playStory(s.fruit || 'apple')
  else if (auto)
    speak(
      talk,
      extra ||
        ((id === 4 && r === 2) ||
        (id === 3 && s.found && !s.opened) ||
        (id === 2 && r === 1 && ready())
          ? say
          : ''),
    )
}
/** Mostra no palco o plano que a criança montou, passo a passo, até o primeiro engano. */
async function ensaio(replay) {
  const s = state,
    token = seq,
    wait = (n) => new Promise((ok) => setTimeout(ok, n * (slow ? 1.7 : 1)))
  let erro = ''
  busy = true
  tone = ''
  say = msg.now
  clearRun()
  s.pos = startPos()
  render()
  await wait(420)
  if (token !== seq) return
  const tocar = async (som) => {
    s.bells++
    note(som)
    render()
    await wait(560)
    return token === seq
  }
  const andar = async (fim, aCadaPasso) => {
    while (s.pos !== fim) {
      s.pos += Math.sign(fim - s.pos)
      s.ticks++
      note(aCadaPasso ? 620 : 304 + s.pos * 38)
      render()
      await wait(400)
      if (token !== seq) return false
    }
    return true
  }
  if (id === 1) {
    // Primeiro engano: o passo que veio antes da hora.
    const fora = s.order.findIndex((k, i) => k !== missao[i])
    const certos = fora < 0 ? 4 : fora
    const k = s.order[certos]
    if (certos > 0) {
      s.direction = 'right'
      render()
      await wait(480)
      if (token !== seq) return
    }
    if (certos > 1 && !(await andar(dest()))) return
    if (certos > 2 && !(await tocar(880))) return
    if (certos > 3 && !(await andar(startPos()))) return
    if (k === 'go' && !(await andar(0))) return
    if (k === 'ring' && !(await tocar(880))) return
    if (k === 'home' && certos === 2 && !(await andar(startPos()))) return
    erro = !k
      ? ''
      : k === 'go'
        ? msg.costas
        : k === 'ring'
          ? msg.order
          : certos === 2
            ? msg.semtocar
            : msg.cedo
  } else if (!r) {
    let onde = '',
      acesas = 0
    for (const k of s.order) {
      if (k === 'toflag' || k === 'tostar') {
        if (onde && !acesas) erro = msg.duas
        if (!(await andar(k === 'toflag' ? flagPos() : dest()))) return
        if (!onde && k === 'tostar') erro = msg.pulou
        onde = k
      } else {
        s.light = k
        if (!(await tocar(k === 'bluelight' ? 620 : 880))) return
        acesas++
        erro ||= !onde
          ? msg.luzantes
          : acesas === 2 && onde === 'toflag'
            ? msg.luzantes
            : (k === 'bluelight') !== (onde === 'toflag')
              ? msg.trocou
              : ''
      }
      if (erro) break
    }
  } else {
    const tem = (k) => r === 2 || s.partes.includes(k)
    s.light = 'pinklight'
    if (r === 2 && s.when === 'before' && !(await tocar(520))) return
    if (
      tem('path') &&
      !(await andar(s.target === 'flag' ? flagPos() : dest(), s.som === 'songeach'))
    )
      return
    if (tem('lights') && s.when !== 'before' && !(await tocar(520))) return
    if (tem('song') && s.som === 'songlast')
      for (const som of [523, 659, 784]) {
        note(som)
        await wait(240)
        if (token !== seq) return
      }
    erro =
      r === 1
        ? !tem('path')
          ? msg.semcaminho
          : !tem('lights')
            ? msg.semluz
            : !tem('song')
              ? msg.semsom
              : tem('snack')
                ? msg.lanche
                : tem('reading')
                  ? msg.livro
                  : ''
        : s.target === 'flag'
          ? msg.caminho
          : s.som === 'songeach'
            ? msg.som
            : s.when === 'before'
              ? msg.before
              : ''
  }
  busy = false
  if (replay) return feedback(row()[3], 'yes', false)
  result(erro)
}
async function check(replay = false) {
  const s = state,
    token = seq,
    wait = (n) => new Promise((ok) => setTimeout(ok, n * (slow ? 1.7 : 1)))
  if (id === 2) {
    if (!r) return result(s.file === 'sound' ? '' : msg.wrongFile)
    if (r === 1) return result()
    if (!s.stage) {
      if (s.file !== 'picture') return result(msg.color)
      s.stage = 1
      s.file = ''
      draft()
      return feedback(msg.edit, 'yes')
    }
    return result(s.file === 'text' ? '' : msg.needText)
  }
  if (id === 3) {
    if (s.choice !== (r === 2 ? (s.stage ? 'hollow' : 'tree') : 'fruit'))
      return result(s.stage ? msg.same : msg.wrongFact)
    if (r === 2 && !s.stage) {
      clearLookup()
      s.stage = 1
      draft()
      return feedback(msg.againSearch, 'yes')
    }
    return result()
  }
  if (id === 4) {
    if (s.stage) return result(s.choice === 'drawing' ? '' : msg.forwardOops)
    if (r === 2 && s.covered && s.aud === 'family') {
      s.stage = 1
      s.choice = ''
      draft()
      return feedback(msg.forward, 'yes')
    }
    if (r && !s.covered) return result(r === 1 ? msg.leo : msg.address)
    return result(
      s.aud === (r === 2 ? 'family' : 'classroom')
        ? ''
        : s.aud === 'all'
          ? msg.public
          : s.aud === 'me'
            ? msg.only
            : msg.who,
    )
  }
  if (id === 6) {
    if (!r)
      return result(
        s.animal === 'avesim' ? msg.pedidoAve : s.topic === 'frutanao' ? msg.pedidoFruta : '',
      )
    if (r === 1) return result({ figa: msg.figuraFruta, figb: '', figc: msg.figuraAve }[s.choice])
    if (s.stage)
      return result({ serve: msg.sugeriuServe, outraave: msg.sugeriuAve, outrafruta: '' }[s.choice])
    if (s.animal !== 'macaw') return result(msg.historiaAve)
    if (s.fruit !== 'grape') return result(msg.historiaFruta)
    s.stage = 1
    s.choice = ''
    draft()
    return feedback(msg.sugeriu, 'yes')
  }
  if (id === 5 || (id === 1 && !r)) return ensaio(replay)
  const route = routing()
  busy = true
  tone = ''
  say = route ? msg.route : msg.now
  clearRun()
  s.pos = startPos()
  render()
  await wait(420)
  if (token !== seq) return
  const direction = s.direction === 'left' ? -1 : 1
  let goal = s.target === 'flag' ? flagPos() : s.target === 'two' ? 2 : dest()
  if (s.step === 'walk' || s.target === 'road') goal = 4
  const wrongSide = direction * (goal - s.pos) < 0
  const before = !route && s.when === 'before'
  if (before) {
    s.bells++
    note(875)
    render()
    await wait(580)
    if (token !== seq) return
  }
  for (let i = 0; i < 5 && s.pos !== goal; i++) {
    if (s.pos + direction < 0 || s.pos + direction > 4) break
    s.pos += direction
    s.ticks++
    if (!route && s.when === 'each') s.bells++
    note(!route && s.when === 'each' ? 810 : 304 + s.pos * 38)
    render()
    await wait(490)
    if (token !== seq) return
  }
  const stop = s.pos === dest()
  if (route && stop) {
    busy = false
    s.passed = true
    draft()
    feedback(msg.turn, 'yes')
    if (keyboard) root.querySelector('.opts .opt')?.focus({ preventScroll: true })
    return
  }
  if (!wrongSide && !before && s.when !== 'each' && s.step !== 'walk') {
    s.bells = 1
    note(880)
    render()
    await wait(530)
    if (token !== seq) return
  }
  busy = false
  if (replay) {
    feedback(row()[3], 'yes', false)
    return
  }
  if (wrongSide) return result(msg.other)
  if (!stop)
    return result(
      s.step === 'walk'
        ? msg.early
        : s.target === 'two'
          ? msg.short
          : s.target === 'road'
            ? msg.past
            : msg.wrong,
    )
  if (before) return result(msg.beforeRing)
  if (s.bells !== 1) return result(msg.too)
  result()
}
map()
function compareFiles() {
  const f = data.fruit
  return (
    '<div class="compare"><strong>Compare os arquivos da história</strong><p>' +
    (data.stars[2] >= 2
      ? 'Versão criada no jogo. '
      : 'Exemplo com maçã. Após a segunda rodada, a fruta será a escolhida pela criança. ') +
    stories[f] +
    (data.verb ? ' Texto alterado pela criança no jogo. ' + sentence(f, data.verb) : '') +
    '</p><div class="row">' +
    fileKeys
      .map((k) => btn('export:' + k, 'Baixar ' + words[k], fig(k) + extension[k], 'btn'))
      .join('') +
    '</div><p>Abra cada arquivo com a criança. Em qual dá para alterar a palavra “tucano”? Qual conserva a voz? Qual mostra as cores?</p></div>'
  )
}

function exportStory(k) {
  port.postMessage({
    type: 'storyFile',
    fruit: data.fruit,
    format: k,
    text: sentence(data.fruit, data.verb),
  })
}
