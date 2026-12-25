// Documento isolado da Vila dos Comandos. Dados, imagens e canal privado vêm do Kids.
const { intro, done, games, missions, stampNames, words, msg } = roteiro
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
function boat(x, y, s) {
  return g(
    x,
    y,
    s,
    el(0, 3, 56, 7, '#288dbe42') +
      rect(-3, -83, 5, 78, 2, '#835648') +
      path('M4 -76Q33 -52 35 -27H4Z', white) +
      path('M-8 -66L-38 -26H-8Z', '#ffce54') +
      path('M2 -83L24 -77L2 -71Z', red) +
      path('M-50 -19H49Q41 0 28 0H-29Q-42 0 -50 -19Z', '#ce4e51') +
      rect(-52, -22, 103, 8, 4, '#ff875b') +
      line('M-38 -10H38', '#fff2de', 3),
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

function bell() {
  return shape(
    ball(50, 24, 6, gold) +
      ball(50, 73, 10, '#ff941f') +
      path(
        'M20 69Q18 65 26 57L28 43C30 17 70 17 72 43L74 57Q82 65 80 69Q78 74 73 74H27Q22 74 20 69Z',
        yellow,
      ) +
      line('M39 48Q39 39 46 37', white, 6) +
      line('M26 61H74', '#f88b24', 4),
    5,
  )
}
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
const mailbox =
  shape(
    rect(44, 55, 14, 40, 3, '#b46a4f') +
      path('M7 65V34C7 -2 51 -2 51 34V65Z', '#933354') +
      path('M27 7H71Q94 7 94 34V65H51V34Q51 8 27 7Z', '#fe5963') +
      path('M68 42V1H91V17H69', yellow) +
      ball(68, 43, 5, '#ffd38d') +
      line('M57 26V35', '#ffaca9', 4),
    3.5,
  ) + g(-6, 30, 0.65, letter)
const paperMap = shape(
  path('M3 20L32 6L65 18L96 6V79L65 94L32 81L3 94Z', '#f9ffe5') +
    path('M32 6L65 18V94L32 81Z', '#c7ec95') +
    path('M6 38L32 51L65 37L93 24V37L65 50L32 64L6 51Z', '#7bcefa', 'none') +
    path('M59 71Q27 32 43 15C61 -4 90 12 81 36Q74 53 59 71Z', red) +
    ball(60, 29, 9, white),
  3.5,
)
function printer(p = 0) {
  return (
    shape(
      rect(23, 6, 54, 40, 3, p ? white : '#97a7be') +
        rect(4, 29, 92, 47, 9, '#8098c7') +
        rect(4, 29, 92, 28, 8, '#cbdcf9') +
        ball(80, 43, 4, '#42ce91') +
        rect(15, 53, 70, 14, 4, navy) +
        (p === 2 ? rect(22, 60, 56, 36, 3, white) : ''),
      3.6,
    ) + (p === 2 ? g(33, 61, 0.34, starArt) : '')
  )
}
const car = shape(
  path('M7 55L14 27Q15 22 23 22H54Q61 22 66 32L76 49L91 53Q96 55 96 63V75H4V61Z', '#ff674d') +
    path('M19 47L24 31H39V47ZM48 31H56L66 47H48Z', '#bde8ff') +
    ball(25, 76, 13, navy) +
    ball(74, 76, 13, navy) +
    ball(25, 76, 6, white) +
    ball(74, 76, 6, white) +
    ball(88, 61, 4, yellow),
)
const computer = shape(
  rect(43, 67, 15, 23, 2, '#92a6dc') +
    rect(25, 87, 50, 7, 3, '#a0b4e4') +
    rect(3, 9, 94, 66, 9, '#494484') +
    rect(10, 16, 80, 49, 4, '#85e1ff') +
    line('M39 31L29 41L39 51M61 31L71 41L61 51M55 27L45 55', navy, 5),
  3.7,
)
const school = shape(
  rect(4, 46, 92, 46, 3, cream) +
    rect(30, 34, 40, 58, 2, yellow) +
    rect(40, 66, 20, 26, 2, '#a0593a') +
    path('M3 46L14 32H86L97 46Z', red) +
    line('M50 24V2', ink, 3) +
    path('M51 2H73L66 8L73 15H51Z', red) +
    path('M19 45L50 18L81 45Z', red) +
    ball(50, 46, 11, white) +
    line('M50 40V46H55', ink, 2.5) +
    rect(11, 56, 12, 19, 2, cyan) +
    rect(77, 56, 12, 19, 2, cyan),
)
const cake = shape(
  rect(7, 53, 86, 38, 6, '#e9a05c') +
    rect(6, 69, 88, 9, 3, '#ffe4ad') +
    loop(
      3,
      (i) =>
        rect(24 + i * 22, 24, 8, 26, 2, cyan) +
        path('M' + (28 + i * 22) + ' 2q-15 21 0 21q15 0 0 -21', yellow),
    ) +
    path(
      'M5 53Q5 44 15 44H85Q95 44 95 53V61Q84 76 74 61Q62 76 51 61Q40 76 29 61Q19 76 5 61Z',
      '#ff87b2',
    ),
)
const temp = shape(
  path('M37 60V18C37 1 63 1 63 18V60A20 20 0 1 1 37 60Z', white) +
    line('M50 74V37', red, 10) +
    ball(50, 74, 13, red) +
    loop(4, (i) => rect(70, 16 + i * 11, i % 2 ? 6 : 12, 1, 1, navy)),
  4,
)
const bird = shape(
  path('M25 58L1 50L14 74Q44 100 71 73Q91 52 78 31Q56 5 36 34Z', '#2ba8ff') +
    path('M81 35L98 44L81 49Z', gold) +
    ball(65, 36, 4, ink) +
    path('M16 65Q39 31 54 57Q44 81 16 65Z', '#7decff') +
    line('M43 83L39 93M55 82L54 93', ink, 4),
)
const cam = shape(
  path(
    'M4 37Q4 27 13 27H27L34 15H66L73 27H87Q96 27 96 37V78Q96 87 87 87H13Q4 87 4 78Z',
    '#a995fb',
  ) +
    ball(50, 56, 23, white) +
    ball(50, 56, 15, blue) +
    ball(45, 50, 5, white) +
    ball(82, 40, 4, yellow),
  4,
)
const landmarks = [
  mailbox,
  paperMap,
  printer(2) + g(53, 53, 0.59, car),
  computer,
  school + g(54, 50, 0.57, bird),
  cake + g(64, 17, 0.82, temp),
]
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
function village(m) {
  const w = m ? 400 : 1200,
    h = m ? 800 : 560
  const road = m
    ? 'M95 167Q200 110 305 167C420 255 345 323 201 330S13 363 95 418Q190 455 305 418C420 510 330 570 200 573S-22 650 95 670Q195 710 305 670'
    : 'M222 178C341 167 425 248 600 174S865 182 978 178C1150 169 1150 423 979 416S726 355 600 419S322 404 222 416'
  let ground =
    rect(0, 0, w, h, 0, '#afe6ff') +
    clouds(35, 48, 0.84) +
    clouds(w - 154, 56, 1.2) +
    clouds(w * 0.44, 38, 0.69) +
    ball(w * 0.73, 47, 33, '#fff7ae') +
    path(
      'M0 91Q' + w * 0.18 + ' 5 ' + w * 0.39 + ' 92 Q' + w * 0.67 + ' 4 ' + w + ' 89V' + h + 'H0Z',
      '#81ccaf',
    ) +
    rect(0, 93, w, h, 0, '#b9e98c')
  ground += loop(m ? 11 : 28, (i) => bush(i * 44, 102, 1.1 + (i % 3) / 3))
  ground += path('M0 85 Q' + w * 0.49 + ' 123 ' + w + ' 90V' + h + 'H0Z', '#b9e98c')
  ground += loop(53, (i) =>
    g(
      (i * 159) % w,
      119 + ((i * 79) % (h - 128)),
      0.6 + (i % 4) * 0.14,
      line('M0 0l-4 -6M6 0l2 -5', '#86cf71', 4) +
        (i % 3 ? '' : g(14, 3, 0.33, flower(i % 2 ? white : '#ff89ac'))),
    ),
  )
  const stream = m
    ? 'M-10 623Q121 468 256 535T440 506'
    : 'M-50 497Q95 536 268 565T472 457Q495 296 375 303T-50 286'
  ground += line(stream, '#97d88a', 77) + line(stream, '#dff9db', 65) + line(stream, '#79dafe', 54)
  if (!m)
    ground +=
      g(
        461,
        420,
        0.96,
        loop(
          6,
          (i) =>
            rect(i * 17 - 51, -29, 16, 63, 4, '#b97a48') +
            rect(i * 17 - 51, -32, 16, 59, 4, '#ffbd77'),
        ) + line('M-52 -27H50M-52 25H50', '#b76538', 5),
      ) +
      boat(77, 307, 0.55) +
      boat(248, 339, 0.38)
  ground +=
    line(road, '#a4d781', 50) +
    line(road, '#ffe6a8', 41) +
    '<path d="' +
    road +
    '" stroke="#d59a51" stroke-width="6" stroke-dasharray="6 16" fill="none"/>'
  if (!m) {
    ground +=
      g(23, 87, 0.86, house('#fc966c')) +
      g(1100, 86, 0.77, house(blue)) +
      g(788, 61, 0.8, school) +
      g(350, 76, 0.72, house(violet)) +
      kite(1073, 84, 0.8)
    ground += [
      [30, 224, 1.2],
      [98, 204, 0.78],
      [404, 137, 0.78],
      [462, 147, 1.03],
      [731, 139, 0.7],
      [875, 150, 0.86],
      [1154, 247, 0.98],
      [1174, 371, 0.91],
      [56, 447, 1.19],
      [123, 389, 0.7],
      [330, 539, 1.04],
      [522, 352, 0.7],
      [745, 522, 1.1],
      [798, 510, 0.71],
      [872, 335, 0.75],
      [1135, 507, 1.2],
    ]
      .map(([x, y, s], i) => roundTree(x, y, s, i % 2))
      .join('')
    ground +=
      loop(13, (i) => bush(36 + i * 98, 550 + (i % 3) * 14, 1.7)) +
      bush(73, 454) +
      bush(1097, 530, 1.6) +
      bush(427, 157, 1.2)
  } else {
    ground +=
      kite(349, 58, 0.55) +
      g(176, 47, 0.52, school) +
      roundTree(23, 94, 0.62) +
      roundTree(379, 323, 0.68) +
      roundTree(36, 556, 0.77) +
      bush(370, 786) +
      boat(243, 545, 0.48) +
      roundTree(184, 319, 0.72, 1) +
      bush(145, 325)
  }
  return svg('0 0 ' + w + ' ' + h, ground, m ? 'village tall' : 'village wide').replace(
    '<svg ',
    '<svg preserveAspectRatio="none" ',
  )
}
function partyNumber(n) {
  const top = shape(rect(25, 4, 50, 43, 10, '#fff4cd') + line('M37 39V46M63 39V46', ink, 4), 3.5)
  const base = shape(
    rect(7, 53, 86, 38, 6, '#f5b56f') +
      rect(7, 70, 86, 9, 3, '#fff5ca') +
      path(
        'M5 53Q5 44 15 44H85Q95 44 95 53V61Q84 76 74 61Q62 76 51 61Q40 76 29 61Q19 76 5 61Z',
        '#ff87b2',
      ) +
      rect(2, 89, 96, 6, 3, cyan),
    3,
  )
  return (
    top +
    base +
    '<text x="50" y="35" font-family="Baloo" font-size="35" text-anchor="middle" font-weight="800" fill="' +
    pink +
    '">' +
    n +
    '</text>' +
    g(9, 28, 0.6, shine.replace(white, gold)) +
    g(88, 12, 0.62, shine.replace(white, blue))
  )
}
function measure(n) {
  return (
    temp.replace('M50 74V37', 'M50 74V' + (n === 12 ? 28 : 40)) +
    shape(rect(1, 7, 37, 32, 8, '#dfedff'), 2.5) +
    '<text x="19" y="31" font-family="Baloo" font-size="25" text-anchor="middle" font-weight="800" fill="' +
    navy +
    '">' +
    n +
    '</text>'
  )
}

const root = document.querySelector('main'),
  modal = document.querySelector('dialog')
let phrases = [],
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
  timer,
  ctx,
  osc
const data = { stars: [...initial.stars], drafts: {}, last: initial.last, plan: ['R', 'R', 'U'] }
const goodPlan = (a) => Array.isArray(a) && a.length === 3 && [...a].sort().join('') === 'RRU'
const stampOK = (n) => Number.isInteger(n) && n >= 0 && n < 3
const aparelhos = ['desktop', 'tabletd', 'printer']
function cleanDraft(i, d) {
  if (!d || !Number.isInteger(d.r) || d.r < 0 || d.r > 2 || !Array.isArray(d.arr)) return
  const n = d.r,
    choices = [
      ['U', 'D', 'L', 'R'],
      n < 2 ? [true, false] : [null, 0, 1, 2],
      ['paper', 'print', 'go', 'stop'],
      [
        ['keyboard', 'screen'],
        ['write', 'app'],
        ['screen', 'keyboard', 'app'],
      ][n],
      i === 4 && n === 2 && d.wrote !== true ? aparelhos : ['mic', 'pen', 'camera'],
      ['years', 'degrees', 'items', ''],
    ][i]
  const limit = [n ? 3 : 1, n < 2 ? 3 : 2, n === 1 ? 3 : 2, 1, n === 2 ? 2 : 1, n === 2 ? 2 : 1][i]
  const valid = (a) => Array.isArray(a) && a.length <= limit && a.every((k) => choices.includes(k))
  if (!valid(d.arr) || (((i === 1 && n < 2) || (i === 5 && n === 2)) && d.arr.length !== limit))
    return
  const selected =
    i === 5 && n === 2
      ? d.selected === 1
        ? 1
        : 0
      : (i === 0 || i === 2) &&
          Number.isInteger(d.selected) &&
          d.selected >= 0 &&
          d.selected < d.arr.length
        ? d.selected
        : -1
  const history = Array.isArray(d.history) ? d.history.filter(valid).slice(-24) : []
  return {
    helped: d.helped === true,
    r: n,
    wrote: i === 4 && n === 2 && d.wrote === true,
    arr: d.arr.slice(),
    selected,
    target: [2, 5].includes(d.target) ? d.target : -1,
    stamp: stampOK(d.stamp) ? d.stamp : -1,
    history,
  }
}
if (goodPlan(initial.vila.plan)) data.plan = initial.vila.plan
if (stampOK(initial.vila.stamp)) data.stamp = initial.vila.stamp
games.forEach((_, i) => {
  const d = cleanDraft(i, initial.drafts[i])
  if (d && d.r === data.stars[i]) data.drafts[i] = d
})
function save() {
  port.postMessage({ type: 'draft', last: data.last, drafts: data.drafts, auto })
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
  const focus = Array.from(
    document.querySelectorAll('.pickable,.node,.big,.stampTap,.desk button,.model strong'),
  ).find(
    (b) =>
      b.dataset.voice === m ||
      b.getAttribute('aria-label') === m ||
      b.querySelector('.spotName')?.textContent === m,
  )
  focus?.classList.add('spoken')
}
function stopVoice() {
  if (phrases.length) port.postMessage({ type: 'stopNarration' })
  playing++
  phrases = []
  highlight()
  showVoice(false)
}
function speak(...messages) {
  stopVoice()
  if (!initial.narracao) return
  phrases = messages.filter(Boolean)
  showVoice(true)
  port.postMessage({ type: 'narrate', id: playing, texts: phrases })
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
  if (state.won) return speak(...fala.ler(ask(), say, r === 2 ? words.end : words.next))
  const opts = Array.from(
    root.querySelectorAll('.pickable:not(:disabled),.stampTap,.desk button,.model strong'),
  ).map((x) => x.dataset.voice || x.getAttribute('aria-label'))
  speak(...fala.ler(row()[0], ask(), say, opts, id === 0 || id === 2 ? words.test : words.check))
}
function map() {
  stop()
  view = 'map'
  port.postMessage({ type: 'tela', jogo: false })
  const n = current(),
    j = n < 0 ? 0 : n,
    resume = data.drafts[j] || data.stars[j] > 0
  say = n < 0 ? done : resume ? msg.resume : intro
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
    ' <small>/ 18</small></div>' +
    btn('adult', 'Para o adulto', icon('users') + '<span>Para o adulto</span>', 'btn adult') +
    sound() +
    '</header><section class="atlas" aria-label="Mapa das missões">' +
    village(false) +
    village(true) +
    '<ol>' +
    games
      .map((a, i) => {
        const s = data.stars[i],
          here = n === i,
          paused = !!data.drafts[i]
        return (
          '<li class="' +
          (here ? 'here' : paused ? 'paused' : '') +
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
              (paused ? '<span class="pausedMark">' + icon('pause') + '</span>' : '') +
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
        (n < 0 ? 'Vila completa!' : 'Missão cumprida!') +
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
      : '<h2>Para o adulto</h2><p>Computação · Explorador · Básico<br>7 e 8 anos · 6 missões · 18 rodadas</p>' +
        (initial.narracao
          ? '<label class="auto"><input id="voicePref" type="checkbox" ' +
            (auto ? 'checked' : '') +
            '>Narração automática</label><p>O botão Ouvir continua disponível com a narração automática desligada.</p>'
          : '') +
        '<p>Antes de testar, convide a criança a apontar o que vai acontecer. Depois, peça que mostre uma mudança. Vale responder com gestos, fala ou desenho.</p>' +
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
              '</p><p>' +
              missions[i][1] +
              '</p></details>',
          )
          .join('') +
        '<p>EF02CO02 aparece aqui como introdução às sequências. A repetição contada fica para o intermediário.</p><p>' +
        (stored
          ? 'As estrelas ficam na conta. As jogadas em andamento ficam neste navegador.'
          : 'As estrelas ficam na conta. O navegador não permitiu guardar os rascunhos.') +
        ' O tablet é uma simulação, sem acesso à câmera ou ao microfone.</p>' +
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
  }
})
function prize() {
  return [mailbox, paperMap, printer(2), stampArt(data.stamp ?? 0), bird, temp][id]
}
// "Escreva na tela" pergunta uma coisa por vez: onde se escreve e, depois, onde aparece.
// O passeio na praça também: primeiro o aparelho e, depois, os registros.
const ask = () =>
  state.wrote ? [fala.feita(row()[1]), id === 4 ? msg.registros : msg.where] : [row()[1]]
const hint = () =>
  id === 3 && r === 1 && state.arr[0] === 'app'
    ? msg.stampHint
    : state.selected >= 0 && (id === 0 || id === 2)
      ? msg.same
      : state.wrote
        ? id === 4
          ? msg.registrosHint
          : msg.whereHint
        : row()[2]
/** O que falta fazer antes de testar ou conferir. */
function falta() {
  const { arr, selected } = state
  if (id === 0 || id === 2) {
    if (selected >= 0) return msg.swap
    if (arr.length < lengthOfPlan())
      return id ? 'Falta colocar um comando no plano.' : 'Falta colocar uma seta no plano.'
    return msg.target
  }
  if (id === 1)
    return r < 2
      ? 'Falta desligar um detalhe do mapa.'
      : arr[0] == null
        ? 'Falta tocar em uma casa do mapa um.'
        : 'Falta tocar em uma casa do mapa dois.'
  if (id === 3) {
    if (r === 1)
      return arr[0] === 'app' ? 'Falta escolher um carimbo.' : 'Falta escolher um programa.'
    if (r === 2) return 'Falta escolher o que trocar.'
    return state.wrote
      ? 'Falta tocar na peça onde dá para ler Oi!'
      : 'Falta tocar em uma das peças.'
  }
  if (id === 4)
    return r === 2 && !state.wrote
      ? 'Falta escolher o aparelho.'
      : r < 2
        ? 'Falta escolher uma ferramenta do tablet.'
        : arr.length
          ? msg.pairFirst
          : 'Falta escolher os dois registros.'
  return r < 2
    ? 'Falta escolher a legenda do cartão.'
    : arr[0]
      ? 'Falta escolher a legenda do cartão da festa.'
      : 'Falta escolher a legenda do cartão do termômetro.'
}
function draft() {
  if (!state.won && data.stars[id] < 3) {
    data.drafts[id] = {
      r,
      helped: !!state.helped,
      arr: state.arr.slice(),
      selected: state.selected,
      target: state.target,
      stamp: state.stamp,
      wrote: !!state.wrote,
      history: state.history.slice(),
    }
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
  start(d?.r === r && Array.isArray(d.arr) ? d : null)
}
function start(d) {
  stop()
  const arr =
    id === 0 && r === 2
      ? data.plan.slice()
      : id === 1 && r < 2
        ? [true, true, r === 0]
        : id === 2 && r === 2
          ? ['go', 'print']
          : id === 5 && r === 2
            ? ['', '']
            : []
  state = {
    arr,
    history: [],
    stamp: -1,
    selected: id === 5 && r === 2 ? 0 : -1,
    target: -1,
    step: -1,
    err: -1,
    ...(d ? structuredClone(d) : {}),
  }
  // A segunda pergunta de "Escreva na tela" só existe depois do teclado.
  if (!(id === 4 && r === 2) && (id !== 3 || r || state.arr[0] !== 'keyboard')) state.wrote = false
  say =
    d && state.selected >= 0 && (id === 0 || id === 2)
      ? msg.swap
      : id === 3 && r === 1 && state.arr[0] === 'app'
        ? state.stamp < 0
          ? msg.stamp
          : msg.stampOk
        : ''
  tone = ''
  render()
  if (auto) speak(...fala.ler(row()[0], ask(), say))
  if (keyboard) root.querySelector('.stage h2')?.focus({ preventScroll: true })
}
function render() {
  const { won } = state,
    plan = id === 0 || id === 2
  root.className = 'play g' + id + ' r' + r
  const focus = document.activeElement?.dataset?.go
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
    (pending
      ? cta('retry', saving ? 'Guardando…' : words.again, 'rotate-ccw', saving)
      : won
        ? cta('next', r === 2 ? words.end : words.next)
        : cta('check', plan ? words.test : words.check, plan ? 'play' : 'check', busy)) +
    '</footer>'
  if (busy && initial.narracao) root.querySelector('.listen').disabled = true
  if (saving) root.querySelector('.back').disabled = true
  if (won || busy || pending)
    root.querySelectorAll('.stage button:not(.mini)').forEach((b) => {
      b.disabled = true
    })
  if (keyboard && won) {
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
// O núcleo valida a rota, a ordem ou a escolha concreta, inclusive nos planos alternativos.
function answer(game, round, arr, stamp) {
  if (game === 0) return arr.map((dir) => ({ U: 'N', R: 'E', D: 'S', L: 'W' })[dir])
  if (game === 1)
    return round === 2 ? 'houses-' + arr.join('-') : 'layers-' + arr.map(Number).join('')
  if (game === 2) return round === 1 ? arr.map((cmd, i) => (cmd === 'go' ? 'go-' + i : cmd)) : arr
  if (game === 3 && round === 1) {
    const choices = ['house', 'bird', 'star']
    return [choices[stamp], ...choices.filter((_, i) => i !== stamp), 'stamp']
  }
  if (game === 4 && round === 2) return ['tablet', ...[...arr].sort()].join('-')
  if (game === 5 && round === 2) return arr.join('-')
  return arr[0]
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
  if (reply.type === 'voice') {
    if (reply.id !== playing) return
    highlight(phrases[reply.index])
    if (reply.done) {
      phrases = []
      showVoice(false)
    }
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
    award(reply.vila)
  } else if (reply.invalid) {
    pending = null
    startFresh()
    feedback(msg.changed, 'oops')
  } else feedback(msg.retry, 'oops')
}
function result(err = '') {
  busy = false
  if (err) {
    feedback(fala.engano(id + '.' + r + '.' + !!state.wrote, err, hint(), exemplo()), 'oops')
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
    answer: answer(id, r, state.arr, state.stamp),
    helped: !!state.helped,
  }
  submit()
}
function award(saved) {
  state.won = true
  state.selected = -1
  if (id === 0 && r === 1) data.plan = goodPlan(saved?.plan) ? saved.plan : state.arr.slice()
  if (id === 3 && r === 1) data.stamp = stampOK(saved?.stamp) ? saved.stamp : state.stamp
  data.stars[id] = Math.max(data.stars[id], r + 1)
  delete data.drafts[id]
  save()
  chirp()
  feedback(
    id === 0 && r === 2 && state.arr.join('') !== data.plan.join('') ? msg.alternate : row()[3],
    'yes',
  )
}
let keyboard = false
document.addEventListener('keydown', (e) => {
  keyboard = true
  if (modal.open) return
  if (saving || pending) return
  if (e.key === 'Escape' && view === 'play') {
    map()
    return
  }
  if (id === 0 && view === 'play' && !busy && !state.won && /^Arrow/.test(e.key)) {
    e.preventDefault()
    handle('pick:' + e.key[5])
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
  if (cmd === 'close') return
  if (cmd === 'open') return enter(+a)
  if (cmd === 'shelf') return port.postMessage({ type: 'exit' })
  if (cmd === 'adult') return info(cmd)
  if (saving) return
  if (cmd === 'map') {
    pending = null
    return map()
  }
  if (pending) {
    if (cmd === 'retry') submit()
    return
  }
  if (view !== 'play' || busy) return
  if (cmd === 'next' && state.won) {
    if (r === 2) return info('won')
    r++
    return start()
  }
  if (cmd === 'review') return move(cmd, a, b)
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
  if (cmd === 'reset') return startFresh()
  move(cmd, a, b)
}
function startFresh() {
  const history = [...state.history, state.arr.slice()].slice(-24)
  const helped = state.helped
  start()
  state.history = history
  state.helped = helped
  draft()
}

const symbols = {
  L: 'arrow-big-left',
  R: 'arrow-big-right',
  U: 'arrow-big-up',
  D: 'arrow-big-down',
  go: 'car',
  stop: 'circle-stop',
  print: 'printer',
  paper: 'file-plus-2',
  paint: 'paint-bucket',
  flower: 'flower-2',
  bell: 'bell',
  app: 'paintbrush',
  keyboard: 'keyboard',
  screen: 'monitor',
  write: 'pencil',
  camera: 'camera',
  mic: 'mic',
  pen: 'pencil',
  years: 'cake',
  degrees: 'thermometer',
  items: 'book',
}
const ico = (k) => (k === 'go' ? art(car) : icon(symbols[k]))
const options = (keys) =>
  '<div class="choices">' +
  keys
    .map((k) => {
      const on =
        id === 1
          ? state.arr[['bell', 'paint', 'flower'].indexOf(k)]
          : id === 5 && r === 2
            ? state.arr[state.selected] === k
            : state.arr.includes(k) && id > 2
      return btn(
        'pick:' + k,
        words[k],
        ico(k) +
          '<span>' +
          (k === 'degrees' ? '°C' : k === 'years' ? 'anos' : k === 'items' ? 'livros' : words[k]) +
          '</span>' +
          (id === 1 ? icon(on ? 'eye' : 'eye-off') : ' '),
        'btn pickable ' + (on ? 'on ' : '') + 'opt-' + k,
        id === 0 || id === 2 ? '' : 'aria-pressed="' + !!on + '"',
      )
    })
    .join('') +
  '</div>'
const lengthOfPlan = () => (id === 0 ? (r === 0 ? 1 : 3) : r === 1 ? 3 : 2)
function ready() {
  const s = state
  if (id === 0 || id === 2)
    return (
      s.arr.length === lengthOfPlan() && (id !== 0 || r !== 2 || s.target >= 0) && s.selected < 0
    )
  if (id === 3 && r === 1 && s.arr[0] === 'app') return stampOK(s.stamp)
  if (id === 1)
    return r === 2
      ? s.arr[0] != null && s.arr[1] != null
      : !(s.arr[0] && s.arr[1] && s.arr[2] === (r === 0))
  if (id === 5 && r === 2) return s.arr.every(Boolean)
  return s.arr.length === (s.wrote ? 2 : 1)
}
function queue() {
  const s = state,
    a = s.arr
  return (
    '<div class="plan"><div class="label"><strong>Meu plano</strong>' +
    btn('undo', 'Desfazer', icon('undo-2'), 'btn', s.history.length ? '' : 'disabled') +
    btn('reset', 'Recomeçar', icon('rotate-ccw'), 'btn') +
    '</div><div class="slots">' +
    loop(lengthOfPlan(), (i) =>
      btn(
        'edit:' + i,
        'Passo ' + (i + 1) + (a[i] ? ', ' + words[a[i]] + ', trocar' : ', vazio'),
        a[i]
          ? '<i class="stepNum">' +
              (i + 1) +
              '</i>' +
              ico(a[i]) +
              (id === 2 ? '<span>' + words[a[i]] + '</span>' : '')
          : i + 1,
        'slot ' +
          (a[i] ? 'filled ' : '') +
          (s.selected === i ? 'selected ' : '') +
          (s.step === i ? 'running ' : '') +
          (s.err === i ? 'bad' : ''),
        a[i] ? '' : 'disabled',
      ),
    ) +
    '</div>' +
    options(
      id === 0
        ? ['L', 'U', 'D', 'R']
        : r === 0
          ? ['print', 'paper', 'go']
          : r === 1
            ? ['go', 'print', 'stop']
            : ['paper', 'go', 'print'],
    ) +
    '</div>'
  )
}
const pos = () => (r === 0 ? [4, 5, 0] : [6, 5, 2])
const names = ['da esquerda', 'do meio', 'da direita']
function street() {
  const s = state,
    [start, goal, other] = pos(),
    loc = s.loc ?? start
  return (
    '<div class="street" role="group" aria-label="Rua com três linhas e três colunas. Carta na linha ' +
    (Math.floor(loc / 3) + 1) +
    ', coluna ' +
    ((loc % 3) + 1) +
    '. Sino na segunda linha, terceira coluna.">' +
    loop(9, (i) => {
      const home = i === goal || i === other
      let content = home
        ? art(house(r === 2 ? (i === goal ? blue : violet) : red, i === goal, true))
        : i === 0 || (i === 8 && r === 0)
          ? art(roundTree(50, 96, 0.88, 1))
          : i === 7 && r === 0
            ? art(bush(50, 68, 1.4))
            : ''
      if (s.trail?.includes(i) && !home) content += ballMarker()
      if (r === 0 && i === start && !s.arr.length)
        content += '<span class="demo">' + icon('arrow-right') + '</span>'
      const cl = 'tile ' + (s.target === i ? 'picked ' : '') + (home ? 'home ' : '')
      if (home && r === 2)
        return btn(
          'home:' + i,
          i === goal ? 'Casa com sino' : 'Casa sem sino',
          content,
          cl,
          'aria-pressed="' + (s.target === i) + '"',
        )
      return '<div class="' + cl + '">' + content + '</div>'
    }) +
    '<div class="post ' +
    (loc === goal ? 'arrived' : '') +
    '" style="--left:' +
    (loc % 3) +
    ';--top:' +
    Math.floor(loc / 3) +
    '">' +
    art(letter) +
    '</div></div>' +
    queue()
  )
}
const ballMarker = () => '<span class="trail"></span>'
function models() {
  const s = state
  const one = (i, flags, goal, caption, live) =>
    '<div class="model"><strong data-voice="' +
    (r === 2 ? (i === 0 ? msg.mapOne : msg.mapTwo) : '') +
    '">' +
    caption +
    '</strong><div class="houses">' +
    loop(3, (j) => {
      const body = art(
        house(flags[1] ? [red, blue, red][j] : '#c6d1dd', flags[0] && j === goal, flags[2]),
      )
      return live
        ? btn(
            'model:' + i + ':' + j,
            'Mapa ' + (i + 1) + ', casa ' + names[j] + (j === goal ? ' com sino' : ''),
            body,
            'home ' + (s.arr[i] === j ? 'picked' : ''),
            'aria-pressed="' + (s.arr[i] === j) + '"',
          )
        : '<div>' + body + '</div>'
    }) +
    '</div></div>'
  return (
    '<div class="models">' +
    (r === 2
      ? one(0, [1, 1, 0], 2, 'Mapa 1', true) + one(1, [1, 0, 0], 2, 'Mapa 2', true)
      : one(0, [1, 1, 1], 0, 'A rua', false) + one(1, s.arr, 0, 'Meu mapa', false)) +
    '</div>' +
    (r === 2 ? '' : options(['bell', 'paint', 'flower']))
  )
}
function machine() {
  const s = state,
    n = s.distance || 0
  const carStage =
    '<div class="track" role="img" aria-label="Carrinho na posição ' +
    (n + 1) +
    ' de quatro. Bandeira na terceira posição.">' +
    loop(
      4,
      (i) =>
        '<div class="' +
        (i === n ? 'roadNow' : '') +
        '">' +
        (i === 2 ? icon('flag') : '') +
        '<i></i></div>',
    ) +
    '<span style="--at:' +
    n +
    '">' +
    art(car) +
    '</span></div>'
  const sheet = s.sheet || 0,
    txt = [msg.noSheet, msg.loading, msg.printed][sheet]
  return (
    '<div class="machine ' +
    (r === 1 ? 'race' : 'printBox') +
    '"><strong>' +
    (r === 1 ? 'Carrinho' : 'Impressora') +
    '</strong>' +
    (r === 1
      ? carStage
      : art(printer(sheet)) +
        '<span class="paperState" role="status">' +
        icon(sheet === 0 ? 'file-plus-2' : sheet === 1 ? 'file-text' : 'star') +
        txt +
        '</span>') +
    '</div>' +
    queue()
  )
}
function stampArt(n) {
  return [house(violet, true, true), bird, starArt][n]
}
function desk() {
  const s = state,
    k = s.arr[0],
    chosen = s.wrote ? s.arr[1] : k,
    fixed = r !== 2 || k === 'screen',
    painting = r === 1 && k === 'app',
    seal = r === 2 ? (data.stamp ?? 0) : s.stamp
  const text =
    '<span class="docText">' +
    ((k === 'keyboard' && r === 0) || r === 1 ? 'Oi!' : '') +
    '<i></i></span>'
  const display =
    r === 2 && k === 'app'
      ? '<span class="blank">' + icon('paintbrush') + '</span>'
      : r === 0 || (r === 1 && !painting)
        ? text
        : seal >= 0
          ? art(stampArt(seal))
          : '<span class="blank">' + icon('paintbrush') + '</span>'
  const crack = svg(
    '0 0 200 100',
    line('M81 0L65 33L102 50L43 71L31 100M200 28L150 46L102 50L125 78L111 100M0 13L65 33', ink, 4) +
      line(
        'M81 0L65 33L102 50L43 71L31 100M200 28L150 46L102 50L125 78L111 100M0 13L65 33',
        white,
        2,
      ),
    'crack',
  )
  const palette =
    '<div class="palette">' +
    stampNames
      .map((name, i) =>
        btn(
          'stamp:' + i,
          name,
          art(stampArt(i)),
          'stampTap ' + (i === s.stamp ? 'on' : ''),
          'aria-pressed="' + (i === s.stamp) + '"',
        ),
      )
      .join('') +
    '</div>'
  const controls = (part, inside) =>
    r
      ? '<div class="' + part + '">' + inside + '</div>'
      : btn(
          'pick:' + part,
          words[part],
          inside,
          part + ' ' + (chosen === part ? 'chosen' : ''),
          'aria-pressed="' + (chosen === part) + '"',
        )
  const keys = [
    'Q',
    'W',
    'E',
    'R',
    'T',
    'Y',
    'U',
    'I',
    'O',
    'P',
    'A',
    'S',
    'D',
    'F',
    'G',
    'H',
    'J',
    'K',
    'L',
    'Ç',
    'Z',
    'X',
    'C',
    'V',
    'B',
    'N',
    'M',
    ',',
    '.',
    '!',
  ]
  return (
    '<div class="desk">' +
    controls(
      'screen',
      '<div class="canvas" role="img" aria-label="' +
        (r === 2 && !fixed
          ? 'Tela rachada'
          : r === 0 && k !== 'keyboard'
            ? 'Área de texto'
            : painting || r === 2
              ? stampNames[seal] || 'Escolha um carimbo'
              : 'Oi!') +
        '">' +
        display +
        '</div>' +
        (r === 1 ? (painting ? palette : options(['write', 'app'])) : '') +
        (fixed ? '' : crack),
    ) +
    '<div class="stand"></div>' +
    controls(
      'keyboard',
      keys
        .map(
          (a) =>
            '<i class="' +
            (r === 0 && k === 'keyboard' && 'OI!'.includes(a)
              ? 'pressedKey'
              : r === 2 && k === 'keyboard'
                ? 'newKeys'
                : '') +
            '">' +
            a +
            '</i>',
        )
        .join(''),
    ) +
    '</div>' +
    (r === 2 ? options(['app', 'keyboard', 'screen']) : '')
  )
}
function landscape(park, still = false) {
  const things = park
    ? roundTree(67, 189, 1.43) +
      roundTree(352, 163, 1.3, 1) +
      line('M350 155Q280 146 190 135', '#96513b', 13) +
      g(149, 43, 1.05, bird) +
      (still ? '' : g(261, 55, 2.3, line('M0 2q7 7 0 13M5 -2q11 11 0 21', navy, 2)))
    : g(24, 47, 1.36, school) +
      loop(5, (i) =>
        g(
          183 + i * 44,
          134 + (i % 2) * 26,
          0.9,
          line('M0 4V44', '#008655', 6) + flower([red, '#8c46de', '#fc5495', white, red][i]),
        ),
      )
  return svg(
    '0 0 400 206',
    rect(0, 0, 400, 206, 0, '#a7e3ff') +
      clouds(13, 45, 0.9) +
      clouds(274, 55, 0.7) +
      path('M0 125Q140 100 400 130V206H0Z', '#97df76') +
      things,
    'land',
  )
}
const computador =
  rect(8, 8, 84, 58, 6, ink) +
  rect(14, 14, 72, 46, 3, '#cbe9fd') +
  rect(43, 66, 14, 12, 1, '#7a8fb8') +
  rect(22, 78, 56, 12, 4, ink)
const tabletArt =
  rect(20, 2, 60, 96, 9, ink) + rect(26, 10, 48, 76, 4, '#cbe9fd') + ball(50, 92, 3, white)
function tablet() {
  const item = (k) =>
    btn(
      'review:' + k,
      k === 'mic' ? 'Ouvir gravação' : k === 'camera' ? 'Ver foto' : 'Ver anotação',
      k === 'camera'
        ? landscape(r > 0, true)
        : icon(k === 'mic' ? 'volume-2' : 'pencil') + (k === 'pen' ? 'ABC' : icon('audio-lines')),
      'mini ' + k,
    )
  if (r === 2 && !state.wrote)
    return (
      '<div class="cards">' +
      aparelhos
        .map((k) =>
          btn(
            'pick:' + k,
            words[k],
            '<span class="source">' +
              words[k] +
              '</span>' +
              art(k === 'desktop' ? computador : k === 'printer' ? printer(0) : tabletArt),
            'card ' + (state.arr[0] === k ? 'chosen' : ''),
            'aria-pressed="' + (state.arr[0] === k) + '"',
          ),
        )
        .join('') +
      '</div>'
    )
  return (
    '<div class="tablet"><div class="lens" role="img" aria-label="' +
    (r > 0
      ? 'Pássaro azul cantando na praça'
      : 'Flores vermelhas, roxas, rosas e brancas na escola') +
    '">' +
    landscape(r > 0) +
    '<div class="playingNow">' +
    icon('audio-lines') +
    (r === 0 ? msg.soundSchool : msg.soundPark) +
    '</div></div><div class="record">' +
    loop(r === 2 ? 2 : 1, (i) =>
      state.arr[i]
        ? item(state.arr[i])
        : '<span class="mini emptyRec">' + icon('image') + '</span>',
    ) +
    '</div></div>' +
    options(r === 0 ? ['mic', 'camera', 'pen'] : ['camera', 'pen', 'mic'])
  )
}
function labels() {
  const s = state
  return (
    '<div class="cards">' +
    loop(r === 2 ? 2 : 1, (i) => {
      const hot = r === 1 || (r === 2 && i === 0),
        a = s.arr[i]
      const text = a ? { years: 'anos', degrees: '°C', items: 'livros' }[a] : '?'
      const content =
        '<span class="source">' +
        (hot ? 'Termômetro' : 'Festa da Debinha') +
        '</span>' +
        art(hot ? measure(r === 2 ? 12 : 8) : partyNumber(r === 2 ? 12 : 8)) +
        '<div class="unit"><b>' +
        (r === 2 ? 12 : 8) +
        '</b><span>' +
        text +
        '</span></div>'
      return r === 2
        ? btn(
            'unit:' + i,
            (hot ? 'Termômetro' : 'Bolo') + ', doze ' + (words[a] || 'sem legenda'),
            content,
            'card ' + (s.selected === i ? 'chosen' : ''),
          )
        : '<div class="card" role="group" aria-label="' +
            (hot ? 'Termômetro' : 'Bolo') +
            ', oito ' +
            (words[a] || 'sem legenda') +
            '">' +
            content +
            '</div>'
    }) +
    '</div>' +
    options(
      r === 0
        ? ['degrees', 'years', 'items']
        : r === 1
          ? ['items', 'years', 'degrees']
          : ['years', 'degrees'],
    )
  )
}
function challenge() {
  return [street, models, machine, desk, tablet, labels][id]()
}
function move(cmd, a, b) {
  const s = state,
    A = s.arr
  let t = '',
    voice = ''
  if (cmd === 'review') {
    if (a === 'mic') {
      chirp(true)
      return
    }
    modal.dataset.kind = 'record'
    modal.setAttribute('aria-label', a === 'pen' ? 'Anotação' : 'Foto')
    modal.innerHTML =
      (a === 'pen' ? '<h2>ABC</h2><p>Anotação</p>' : landscape(r > 0, true)) +
      btn('close', 'Fechar', icon('x') + 'Fechar', 'btn')
    modal.showModal()
    return
  }
  if (cmd === 'edit') {
    s.selected = s.selected === +a ? -1 : +a
    if (s.selected >= 0) t = msg.swap
  }
  if (cmd === 'undo') {
    if (!s.history.length) return
    s.arr = s.history.pop()
    s.selected = -1
  }
  if (cmd === 'home') {
    s.target = +a
    if (ready()) t = msg.ready
  }
  if (cmd === 'model') {
    A[+a] = +b
    t = ready() ? msg.correct : msg.other
  }
  if (cmd === 'unit') {
    s.selected = +a
    t = msg.fill
  }
  if (cmd === 'stamp') {
    s.stamp = +a
    t = msg.stampOk
    voice = stampNames[+a]
  }
  if (cmd === 'pick') {
    voice = words[a]
    if (id === 0 || id === 2) {
      if (s.selected < 0 && A.length >= lengthOfPlan()) return feedback(msg.slot)
      s.history.push(A.slice())
      if (s.history.length > 24) s.history.shift()
      if (s.selected >= 0) {
        A[s.selected] = a
        s.selected = -1
      } else A.push(a)
      if (ready()) t = msg.ready
      else if (id === 0 && r === 2 && s.target < 0) t = msg.target
    } else if (id === 1) {
      const i = ['bell', 'paint', 'flower'].indexOf(a)
      A[i] = !A[i]
    } else if (id === 4 && (r < 2 || s.wrote)) {
      if (A.includes(a)) {
        A.splice(A.indexOf(a), 1)
        voice = ''
      } else {
        if (A.length === 2) return feedback(msg.room)
        if (r !== 2) A.length = 0
        A.push(a)
      }
      t = r === 2 && A.length === 1 ? msg.pairFirst : ''
    } else if (id === 5 && r === 2) {
      A[s.selected] = a
      if (!A[1 - s.selected]) {
        s.selected = 1 - s.selected
        t = msg.otherTag
      } else t = msg.readyTwo
    } else {
      s.arr = s.wrote ? [A[0], a] : [a]
      if (id === 3 && r === 1 && a === 'app') {
        t = msg.stamp
      }
    }
  }
  Object.assign(s, { step: -1, err: -1, trail: [], loc: null, distance: 0, sheet: 0 })
  draft()
  say = t
  tone = ''
  render()
  if (id === 4 && cmd === 'pick' && a === 'mic' && A.includes('mic')) {
    chirp(true)
    return
  }
  if (keyboard && id === 3 && a === 'app' && r === 1) root.querySelector('.stampTap')?.focus()
  if (auto && (voice || t)) speak(...[voice, t].filter(Boolean))
}
async function check() {
  const s = state,
    A = s.arr,
    k = A[0],
    v = seq
  if (id === 1)
    return result(
      r === 2
        ? A[0] === 2 && A[1] === 2
          ? ''
          : msg.both
        : !A[0]
          ? msg.nobell
          : r === 0 && !A[1]
            ? msg.first
            : A[2] || (r === 1 && A[1])
              ? msg.extra
              : '',
    )
  if (id === 3 && !r && k === 'keyboard') {
    if (s.wrote) return result(A[1] === 'screen' ? '' : msg.whereWrong)
    s.wrote = true
    draft()
    return feedback(msg.where, 'yes')
  }
  if (id === 3)
    return result(
      k === ['keyboard', 'app', 'screen'][r]
        ? ''
        : [msg.type, msg.soft, k === 'keyboard' ? msg.wrongKeyboard : msg.wrongScreen][r],
    )
  if (id === 4 && r === 2 && !s.wrote) {
    if (k !== 'tabletd') return result(msg[k])
    s.wrote = true
    s.arr = []
    draft()
    return feedback(msg.registros, 'yes')
  }
  if (id === 4)
    return result(
      (r === 0 ? k === 'camera' : r === 1 ? k === 'mic' : A.includes('camera') && A.includes('mic'))
        ? ''
        : [msg.pic, msg.song, msg.pair][r],
    )
  if (id === 5) {
    if (r === 2) {
      const wrong = k !== 'degrees' ? 0 : A[1] !== 'years' ? 1 : -1
      s.selected = wrong
      return result(wrong === 0 ? msg.ageUnit : wrong === 1 ? msg.rightUnit : '')
    }
    return result(k === (r ? 'degrees' : 'years') ? '' : r ? msg.temp : msg.cake)
  }
  if (id === 0 && r === 2 && s.target !== pos()[1]) return result(msg.wrong)
  busy = true
  tone = ''
  say = id === 0 ? msg.testRoute : msg.testMachine
  Object.assign(s, { err: -1, loc: pos()[0], trail: [], sheet: 0, distance: 0, step: -1 })
  const pause = () => new Promise((res) => setTimeout(res, 560))
  render()
  await pause()
  for (let i = 0; i < A.length; i++) {
    if (seq !== v) return
    let a = A[i],
      err = ''
    s.step = i
    const before = s.loc,
      prior = s.distance
    if (id === 0) {
      const old = s.loc,
        next = old + { L: -1, R: 1, U: -3, D: 3 }[a]
      if (next < 0 || next > 8 || Math.abs((next % 3) - (old % 3)) > 1) err = msg.edge
      else {
        s.trail.push(old)
        s.loc = next
      }
      if (i === A.length - 1 && s.loc !== pos()[1] && !err) err = msg.miss
    } else if (r === 1) {
      if (a === 'go') {
        s.distance++
        if (s.distance > 2) err = msg.late
      } else if (a !== 'stop') err = msg.printer
      else if (s.distance !== 2) err = msg.early
    } else {
      if (a === 'paper') {
        if (s.sheet) err = msg.full
        else s.sheet = 1
      } else if (a === 'print') {
        if (!s.sheet) err = msg.empty
        else s.sheet = 2
      } else err = msg.truck
    }
    if (err && err !== msg.miss) s.err = i
    render()
    if (!matchMedia('(prefers-reduced-motion:reduce)').matches) {
      if (id === 0 && s.loc !== before) {
        const post = root.querySelector('.post'),
          size = root.querySelector('.street').clientWidth / 3
        post.animate(
          [
            {
              transform:
                'translate(' +
                ((before % 3) - (s.loc % 3)) * size +
                'px,' +
                (Math.floor(before / 3) - Math.floor(s.loc / 3)) * size +
                'px)',
            },
            { transform: 'translate(0,0)' },
          ],
          { duration: 340, easing: 'ease-in-out' },
        )
      }
      if (id === 2 && prior !== s.distance)
        root
          .querySelector('.track span')
          ?.animate([{ transform: 'translateX(-100%)' }, { transform: 'translateX(0)' }], {
            duration: 345,
            easing: 'ease-out',
          })
    }
    await pause()
    if (seq !== v) return
    if (err) {
      s.step = -1
      return result(err)
    }
  }
  s.step = -1
  result()
}
map()
