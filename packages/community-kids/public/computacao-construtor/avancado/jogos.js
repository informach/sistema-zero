// Feira em Cena. O Kids fornece os recursos e a porta privada.
const { title, label, games, groups, lanes, marks, evidence, asks, msg, sources } = roteiro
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
  '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ') ' + extra + '">' + body + '</g>'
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
const repeat = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
const shape = (v, w = 3, c = '#153461') =>
  '<g stroke="' + c + '" stroke-width="' + w + '">' + v + '</g>'
const pic = (v, c = 'pic') => svg('-6 -6 112 112', v, c)
const fruit =
  shape(
    path(
      'M51 31 Q20 10 13 42 C7 65 30 99 48 87 Q55 84 62 88 C82 93 100 53 85 35 Q74 19 51 31Z',
      '#ff5262',
    ) +
      path('M49 27Q45 2 79 6Q75 28 49 27', '#63d795') +
      line('M50 32L41 14', ink, 5),
    4,
  ) + line('M25 53Q22 45 32 40', white, 7)
const book = shape(
  rect(14, 13, 72, 80, 8, '#fbfcf3') +
    rect(14, 8, 72, 72, 6, '#3282ff') +
    rect(14, 8, 15, 72, 4, '#1455c7') +
    rect(39, 24, 36, 20, 3, white) +
    line('M46 32h22M46 38h13', blue, 3),
  4,
)
const flower = shape(
  repeat(6, (i) =>
    ball(
      50 + 28 * Math.cos((i * Math.PI) / 3),
      48 + 28 * Math.sin((i * Math.PI) / 3),
      17,
      '#ff9dd6',
    ),
  ) + ball(50, 48, 19, yellow),
)
const stand = (type = fruit, color = '#ff5868') =>
  shape(
    rect(12, 27, 7, 60, 1, '#c6804d') +
      rect(81, 27, 7, 60, 1, '#c6804d') +
      rect(10, 68, 80, 26, 3, '#ffbd56') +
      rect(5, 62, 90, 10, 4, '#ffdf8b') +
      repeat(5, (i) =>
        path(
          'M' + (13 + i * 14.8) + ' 8 h14.8 L' + (23 + i * 18) + ' 30 v4 q-9 15 -18 0 v-4 Z',
          i % 2 ? white : color,
          navy,
          1.6,
        ),
      ) +
      line('M18 81H78 M18 88H52', '#db8b46', 3),
    2.7,
  ) +
  g(30, 27, 0.37, type) +
  g(59, 37, 0.27, type) +
  g(13, 40, 0.25, type)
const lens =
  shape(
    rect(33, 9, 34, 21, 5, '#3893fa') +
      rect(12, 18, 14, 12, 3, red) +
      rect(4, 24, 92, 61, 10, yellow) +
      rect(4, 41, 92, 28, 2, '#ffa921') +
      ball(54, 55, 26, '#f7ffff') +
      ball(54, 55, 19, '#366bcc') +
      ball(54, 55, 12, navy) +
      rect(76, 30, 12, 6, 2, white),
    3.7,
  ) +
  ball(48, 49, 6, white) +
  ball(61, 61, 3, '#66f3ec')
const scene =
  rect(0, 0, 100, 72, 4, '#93e8ff') +
  ball(78, 17, 11, '#fff282') +
  path('M0 57L28 14L66 72H0Z', '#469bd7') +
  path('M25 72L59 27L100 67V72Z', '#308d92') +
  path('M0 55Q43 34 100 57V72H0Z', '#58c784')
const screen =
  shape(
    rect(43, 66, 14, 24, 2, '#86b1fc') +
      rect(27, 86, 46, 7, 3, '#b5d3fc') +
      rect(3, 9, 94, 66, 7, '#1d57aa') +
      rect(9, 15, 82, 49, 3, white),
    3.6,
  ) +
  g(11.5, 16, 0.765, scene) +
  ball(50, 69, 2.7, '#9fffbc')
const chip = shape(
  repeat(
    5,
    (i) => rect(18 + i * 14, 5, 7, 90, 2, '#ffbd55') + rect(5, 18 + i * 14, 90, 7, 2, '#ffbd55'),
  ) +
    rect(13, 13, 74, 74, 7, '#11b7a7') +
    rect(24, 24, 52, 52, 5, '#168079') +
    path('M52 28L32 53H48L44 72L68 45H53Z', yellow),
  3.2,
)
const disk = shape(
  rect(12, 7, 76, 86, 8, '#5792f9') +
    rect(22, 7, 51, 30, 2, '#e7f4ff') +
    rect(48, 8, 13, 21, 1, navy) +
    rect(24, 49, 52, 44, 3, white) +
    line('M32 61h35M32 72h27', blue, 4),
  3.8,
)
const buttonPic = shape(
  rect(8, 29, 84, 53, 14, '#d62e63') +
    rect(8, 20, 84, 53, 14, '#ff5077') +
    path('M48 44L86 63L71 68L77 86L66 91L59 74L49 85Z', white) +
    line('M39 43H24M46 36L41 25M42 51L31 59', white, 5),
)
const partsArt = [lens, chip, disk, screen],
  guideArt = [lens, buttonPic, screen, disk]
const stuff = [
  shape(
    rect(9, 25, 69, 68, 5, '#a0c6ff') +
      rect(20, 15, 69, 69, 4, '#ffad64') +
      rect(13, 6, 64, 70, 3, '#fffdf1') +
      line('M25 25h40M25 39h32M25 53h36', blue, 4),
  ),
  shape(
    path('M53 33H95V71H42Z', '#ffdf80') +
      ball(40, 49, 34, yellow) +
      ball(40, 49, 18, '#fcffe7') +
      line('M80 34V70', '#e09336', 4),
  ),
  shape(
    rect(16, 24, 68, 66, 12, '#badcff') +
      rect(12, 19, 76, 13, 4, '#6395cf') +
      path('M17 33V56Q29 76 36 48Q44 39 51 56V75Q63 91 68 57V49Q74 40 84 54V33Z', '#8e67fb'),
  ),
  shape(
    repeat(
      3,
      (i) =>
        rect(13 + i * 25, 9, 21, 65, 3, [red, yellow, '#38cd99'][i]) +
        path('M' + (13 + i * 25) + ' 74l10 20 11 -20Z', '#ffdfa6'),
    ),
  ),
]
const notebook =
  shape(
    rect(12, 9, 75, 86, 8, '#9974ff') +
      rect(18, 4, 70, 83, 6, white) +
      repeat(5, (i) => line('M9 ' + (14 + i * 15) + 'h15', navy, 4)) +
      rect(32, 15, 45, 31, 3, '#a4e9ff') +
      line('M34 57h40M34 68h30', '#9566ef', 4),
  ) + g(34, 16, 0.41, scene)
const pencil = shape(
  rect(30, 8, 26, 65, 3, yellow) +
    rect(30, 3, 26, 17, 4, '#ff7d94') +
    path('M30 73H56L43 98Z', '#ffde96') +
    line('M43 25V66', '#ec862f', 4) +
    path('M39 91H47L43 98Z', navy),
)
const parcel = (heavy, open) =>
  shape(
    path('M12 32L50 15L88 32V79L50 96L12 79Z', heavy ? '#b59aef' : '#ffc45e') +
      path('M50 50L88 32V79L50 96Z', heavy ? '#8f6fc9' : '#f09935') +
      path('M12 32L50 15L88 32L50 50Z', open ? '#955333' : heavy ? '#e5d6ff' : '#ffe1a3') +
      (open
        ? path('M12 32L2 12L40 0L50 15L88 32L98 14L60 0L50 15Z', heavy ? '#b59aef' : '#ffb236') +
          path('M12 32L50 50L34 63L0 46Z M50 50L88 32L100 49L66 65Z', heavy ? '#d5bafa' : '#ffd577')
        : path('M26 26L39 20L75 38V56L64 61V44Z', '#fff2c3')) +
      rect(19, open ? 65 : 54, 21, 13, 2, white),
    3,
  )
const belt = shape(
  rect(3, 78, 94, 15, 7, navy) + repeat(5, (i) => ball(13 + 18 * i, 85, 5, '#b6c7e8')),
  2,
)
const printer =
  shape(
    rect(20, 4, 60, 48, 3, white) +
      line('M30 16H68 M30 26H56', '#5387d6', 4) +
      rect(4, 33, 92, 46, 10, '#599fff') +
      rect(15, 55, 70, 12, 3, navy) +
      ball(82, 44, 4, '#4dffa4') +
      path('M24 61H76L83 95H17Z', white),
    3.5,
  ) + line('M31 72H64M29 82H55', '#3578d7', 4)
const ticket = shape(
  path('M6 21H94V38Q72 50 94 62V79H6V62Q28 50 6 38Z', '#ffc239') +
    path('M50 31L56 44L70 46L59 56L62 69L50 62L38 69L41 55L30 46L44 44Z', white),
  4,
)
const band =
  shape(
    path('M6 41C6 8 94 8 94 41V65C94 94 6 94 6 65Z', '#3bc8ad') +
      el(50, 39, 44, 20, '#99f1d7') +
      el(50, 43, 31, 12, white) +
      rect(37, 51, 26, 32, 6, '#ff9fa4'),
    4,
  ) + ball(50, 67, 5, white)
const noteArt = shape(
  path('M38 70V20L87 8V62H77V29L48 37V70Z', '#9c81ff') +
    el(31, 75, 17, 14, '#ac92ff') +
    el(70, 64, 17, 14, '#f888bc'),
  4,
)
const paint = shape(
  path('M53 94C-8 94 -9 7 48 5C94 3 109 51 81 57C53 56 92 92 53 94Z', '#ffe2a4') +
    ball(52, 70, 8, white) +
    ball(21, 45, 8, '#ff7184') +
    ball(39, 24, 8, '#f5b500') +
    ball(62, 24, 8, '#36d39a') +
    ball(80, 41, 8, '#3987fc'),
  3,
)
const emblem = shape(path('M50 3L64 34L98 38L72 61L80 95L50 77L20 95L28 61L2 38L36 34Z', yellow), 4)
const cloud =
  shape(path('M21 79C-4 77 -4 39 21 39C25 4 73 1 78 39C106 40 103 79 80 79Z', '#85d9ff'), 4) +
  line('M50 68V35M36 49L50 35L64 49', white, 7)
const poster = (v) =>
  shape(rect(13, 3, 74, 94, 6, '#fff6d8'), 3) +
  g(23, 25, 0.55, flower) +
  line('M25 16H73M30 85H70', blue, 5) +
  (v === 2 ? g(56, 48, 0.39, emblem) : '')
const glint = (x, y, z = 1) =>
  g(x, y, z, path('M0 -11Q1 -1 10 0Q1 1 0 11Q-1 1 -10 0Q-1 -1 0 -11Z', yellow))
const tile = (c = blue, b = '#b9edff') =>
  shape(rect(4, 4, 92, 92, 12, c) + path('M50 7L93 50L50 93L7 50Z', b) + ball(50, 50, 17, white), 3)
const bot =
  shape(
    rect(12, 22, 76, 57, 17, '#57c6ff') +
      rect(20, 29, 60, 37, 13, navy) +
      rect(3, 42, 9, 21, 4, yellow) +
      rect(88, 42, 9, 21, 4, yellow) +
      line('M50 22V12', ink, 5) +
      ball(50, 9, 6, yellow) +
      rect(19, 77, 20, 14, 6, navy) +
      rect(61, 77, 20, 14, 6, navy),
    4,
  ) +
  ball(35, 45, 5, white) +
  ball(65, 45, 5, white) +
  line('M43 54Q50 60 57 54', white, 3)
const compass = shape(
  ball(50, 50, 43, '#47c7b4') +
    ball(50, 50, 35, white) +
    path('M25 74L44 43L75 23L56 56Z', '#f26954') +
    path('M25 74L44 43L56 56Z', '#88bcff') +
    ball(50, 50, 5, yellow),
  4,
)
const magnifier =
  shape(
    path('M59 63L70 55L96 81Q102 92 88 96Z', yellow) +
      ball(40, 40, 34, blue) +
      ball(40, 40, 26, '#c4eeff'),
    4,
  ) + line('M23 40Q24 29 35 24', white, 5)
const building =
  shape(
    rect(14, 31, 72, 60, 3, '#ffe1a5') +
      rect(25, 53, 23, 38, 2, '#9566cb') +
      rect(59, 53, 19, 20, 2, white) +
      path('M6 31L22 9H78L94 31V38Q83 50 72 38Q61 50 50 38Q39 50 28 38Q17 50 6 38Z', '#ff736b'),
    3,
  ) + path('M32 11H43L39 32H20Z M57 11H68L80 32H61Z', white)
const pass = (color, shirt) =>
  shape(
    path('M14 90Q15 55 50 55Q85 55 86 90Z', shirt) +
      rect(19, 11, 62, 58, 26, color) +
      path('M18 39Q9 2 44 6Q86 0 82 44L60 25Q48 38 18 39Z', '#493454'),
    3,
  ) +
  ball(37, 47, 3, ink) +
  ball(62, 47, 3, ink) +
  line('M43 56Q50 61 57 56', ink, 3)
const faces = [pass('#d79268', '#f4b532'), pass('#ffceaa', '#57bfdb'), pass('#ae7055', '#aa88fb')]
const strip =
  shape(
    rect(5, 8, 90, 84, 9, '#ffe8a7') +
      rect(12, 16, 33, 68, 5, '#badeff') +
      rect(53, 16, 35, 68, 5, '#fbafc1'),
    3,
  ) +
  g(12, 30, 0.33, faces[0]) +
  g(54, 30, 0.33, lens)
function banner(j) {
  const stuff = [
    g(7, 45, 0.56, tile('#ffd763', '#ff9476')) +
      g(66, 45, 0.56, tile()) +
      g(34, -9, 0.56, tile('#7456d5', '#d2c5ff')) +
      g(93, -9, 0.56, tile('#23b091', '#98f6ce')) +
      g(111, 8, 1, bot),
    g(4, 5, 1.05, strip, 'rotate(-9 50 50)') + g(104, 39, 0.68, lens) + g(122, -5, 0.85, magnifier),
    g(0, 2, 1.04, building) + g(84, 6, 1.02, book, 'rotate(10 50 50)') + g(138, 34, 0.78, compass),
  ]
  return svg(
    '0 -16 220 143',
    el(110, 109, 100, 9, '#d6e2f5') +
      stuff[j] +
      glint(189, 5) +
      glint(9, 17, 0.65) +
      glint(208, 79, 0.65),
    'banner',
  )
}
const filmArt =
  shape(
    rect(6, 26, 86, 52, 5, '#adbacf') +
      rect(36, 34, 48, 35, 3, navy) +
      rect(5, 14, 36, 74, 9, '#ffbe34') +
      rect(5, 32, 36, 28, 1, white) +
      rect(13, 6, 20, 9, 3, ink),
    3,
  ) + repeat(4, (i) => rect(45 + i * 12, 42, 7, 18, 1, '#a2c4ff'))
const rampArt = shape(
  rect(51, 24, 42, 63, 3, '#ffdd8c') +
    rect(60, 32, 24, 40, 3, '#9bd7fa') +
    rect(45, 8, 53, 18, 4, '#346af3') +
    line('M70 12h4a2.5 2.5 0 0 1 0 5h-4h4a2.5 2.5 0 0 1 0 5h-4Z', white, 2.4) +
    ball(78, 49, 2, blue) +
    path('M4 85L67 63H95V91H4Z', '#63d7af', ink, 3) +
    line('M9 82V65L65 45V63M34 56V74', navy, 3) +
    line('M4 85L67 63H95', ink, 6) +
    line('M4 85L67 63H95', yellow, 3) +
    line('M10 36h26l-9-9m9 9-9 9', blue, 6),
)

function safeTitle(t) {
  return typeof t === 'string'
    ? t
        .normalize('NFC')
        .replace(/[^\p{L}\p{M}\d !?.,…–-]/gu, '')
        .trim()
        .slice(0, 22)
    : ''
}
const root = document.querySelector('main'),
  modal = document.querySelector('dialog')
// A pontuação é da conta. Restauramos somente escolhas validadas e criações locais.
const data = {
  stars: [...initial.stars],
  last: initial.last,
  drafts: {},
  auto: initial.auto,
  theme: 0,
}
let id = -1,
  r = 0,
  s = {},
  say = '',
  tone = '',
  error = -1,
  busy = false,
  gen = 0,
  stored = initial.storage,
  keyboard = false
const works = initial.drafts.works || {}
if (data.stars[8] === 3 && works.theme === 1) data.theme = 1
if (data.stars[9] === 3) data.approved = works.approved === 1 ? 1 : 0
if (data.stars[6] === 3 && Array.isArray(works.strip)) {
  const [end, name, title] = works.strip
  data.strip = [end === 1 ? 1 : 0, name === 1 ? 1 : 0, safeTitle(title)]
}
function restore(d) {
  if (!d || typeof d !== 'object') return
  const v = fresh()
  const int = (n, min, max) => Number.isInteger(n) && n >= min && n <= max
  const valid = (xs, n, max, min = 0) =>
    Array.isArray(xs) && xs.length <= n && xs.every((x) => int(x, min, max))
  if (
    !int(d.rows, 1, 4) ||
    !int(d.cols, 1, 4) ||
    !int(d.page, -1, 2) ||
    !int(d.focus, -1, id === 1 && r === 2 ? 3 : 2)
  )
    return
  if (!valid(d.picks, 3, 2, -1) || d.picks.length !== 3) return
  if (
    !valid(d.seen, 3, 2) ||
    new Set(d.seen).size !== d.seen.length ||
    !valid(d.tests, 2, 2, -1) ||
    d.tests.length !== 2
  )
    return
  if (typeof d.bits !== 'string' || !/^[01]{9}$/.test(d.bits)) return
  if (id === 4) {
    if (
      !valid(d.list, 4, r === 2 ? 8 : 3) ||
      (r === 2 && !d.list.every((x, i) => x === route[i + 1]))
    )
      return
  } else {
    const n = id === 10 ? 4 : 3
    if (!valid(d.list, n, n - 1) || new Set(d.list).size !== d.list.length) return
  }
  for (const key of ['rows', 'cols', 'page', 'focus', 'picks', 'seen', 'tests', 'bits', 'list'])
    v[key] = d[key]
  for (const key of ['helped', 'net', 'current', 'sound', 'achou']) v[key] = d[key] === true
  if ((id === 6 || id === 10) && r === 2) v.custom = safeTitle(d.custom)
  return v
}
for (const i of games.keys()) {
  const draft = initial.drafts[i]
  if (
    draft &&
    Number.isInteger(draft.r) &&
    draft.r >= 0 &&
    draft.r < 3 &&
    (draft.r === data.stars[i] || data.stars[i] === 3) &&
    draft.s
  )
    data.drafts[i] = draft
}
function save() {
  const works = { strip: data.strip, theme: data.theme, approved: data.approved }
  port.postMessage({
    type: 'draft',
    drafts: { ...data.drafts, works },
    auto: data.auto,
    last: data.last,
  })
}

/** A tela nova usa as medidas da tela irmã: a tirinha, a consulta com duas perguntas ou as três fichas. */
const medida = () => {
  const [a, b] =
    (id === 7 && r === 2) || (id === 10 && r === 1) || (id === 12 && r === 2)
      ? [3, 0]
      : id === 10
        ? r
          ? [6, 2]
          : [3, 2]
        : id > 10
          ? [6, 1]
          : [id, r]
  return 'adv' + a + ' round' + b
}
const total = () => data.stars.reduce((a, b) => a + b, 0),
  row = () => games[id].rounds[r],
  after = (i) =>
    games.map((_, j) => (i + j + 1) % games.length).find((k) => data.stars[k] < 3) ?? -1,
  curr = () => (data.drafts[data.last] || data.stars[data.last] < 3 ? data.last : after(data.last))
const btn = (cmd, txt, inner, cl = '', off = false, extra = '') =>
  '<button type="button" data-go="' +
  cmd +
  '" aria-label="' +
  txt +
  '" class="' +
  cl +
  '" ' +
  (off ? 'disabled ' : '') +
  extra +
  '>' +
  inner +
  '</button>'
const choice = (cmd, t, v, on = false, cl = '', off = false) =>
  btn(cmd, t, v, cl + (on ? ' on' : ''), off, 'aria-pressed="' + on + '"')
const tool = (cmd, t, k, cl = '', off = false) =>
  btn(cmd, t, icon(k) + '<span>' + t + '</span>', 'tool ' + cl, off)
const counter = (v, stage = false) =>
  '<div class="stars" role="img" aria-label="' +
  v +
  ' de 3 estrelas">' +
  repeat(3, (i) => '<i class="' + (stage && v === i ? 'now' : '') + '">' + star(i < v) + '</i>') +
  '</div>'

let queue = 0,
  speaking = false
function voiceUI(on) {
  speaking = on
  const b = document.querySelector(modal.open ? 'dialog .listen' : 'main .listen')
  if (b) {
    const text = on ? 'Parar' : 'Ouvir'
    b.setAttribute('aria-label', text)
    b.innerHTML = icon(on ? 'pause' : 'volume-2') + '<span>' + text + '</span>'
  }
}
function silence() {
  queue++
  if (speaking) port.postMessage({ type: 'stopNarration' })
  voiceUI(false)
}
function speak(...texts) {
  if (!initial.narracao) return
  silence()
  voiceUI(true)
  port.postMessage({ type: 'narrate', id: queue, texts })
}
function listen() {
  if (speaking) return silence()
  if (modal.open) return speak(asks[id])
  if (id < 0)
    return speak(
      title,
      total() === games.length * 3 ? msg.end : total() ? msg.resume : msg.intro,
      ...groups,
    )
  if (s.won) return speak(...fala.ler(ask(), say))
  speak(
    ...fala.ler(
      row()[0],
      ask(),
      sources[id]?.[r]?.[s.page]?.slice(2),
      fala.opcoes(root.querySelector('.arena')),
      say,
    ),
  )
}
const listenBtn = () =>
  !initial.narracao ? '' : tool('listen', 'Ouvir', 'volume-2', 'sunny listen', busy)
function map() {
  silence()
  gen++
  busy = false
  id = -1
  s = {}
  const n = curr(),
    a = n < 0 ? 0 : n
  root.className = 'map'
  const resume = data.drafts[a] || data.stars[a] || (total() && n >= 0)
  root.innerHTML =
    '<header>' +
    btn('exit', 'Voltar à trilha', icon('arrow-left'), 'back') +
    '<div class="heading"><small>' +
    label +
    '</small><h1>' +
    title +
    '</h1></div>' +
    btn(
      'open:' + a,
      (n < 0 ? 'Jogar de novo' : resume ? 'Continuar' : 'Começar') + ' ' + games[a].title,
      zappy('happy') +
        '<div><small>' +
        (n < 0 ? 'Jogar de novo' : resume ? 'Continuar' : 'Começar') +
        ' · ' +
        (a + 1) +
        '</small><strong>' +
        games[a].title +
        '</strong></div>' +
        icon('arrow-right'),
      'jump',
    ) +
    '<div class="tools"><div class="meter">' +
    star(true) +
    total() +
    ' / ' +
    games.length * 3 +
    '</div>' +
    tool('adult', 'Para o adulto', 'users', 'adult') +
    listenBtn() +
    '</div></header><div class="lanes" aria-label="Mapa da Feira em Cena">' +
    groups
      .map(
        (t, j) =>
          '<section class="lane t' +
          j +
          '">' +
          banner(j) +
          '<div class="laneTitle"><small>PARTE 0' +
          (j + 1) +
          '<span class="partScore">' +
          lanes[j].filter((i) => data.stars[i] === 3).length +
          ' de ' +
          lanes[j].length +
          '</span></small><h2>' +
          t +
          '</h2></div><div class="trail">' +
          svg(
            '0 0 600 100',
            line('M0 49Q77 12 150 45T300 50T450 45T600 50', 'currentColor', 5),
            'road',
          ).replace('<svg ', '<svg preserveAspectRatio="none" ') +
          lanes[j]
            .map((i) => {
              const v = data.stars[i],
                t = games[i].title
              return btn(
                'open:' + i,
                i + 1 + '. ' + t + ', ' + v + ' de 3 estrelas',
                '<span class="medal">' +
                  icon(marks[i]) +
                  '<b>' +
                  (i + 1) +
                  '</b>' +
                  (v === 3 ? '<i>' + icon('check') + '</i>' : '') +
                  '</span>' +
                  counter(v) +
                  '<strong>' +
                  t +
                  '</strong>',
                'node ' + (n === i ? 'here' : ''),
              )
            })
            .join('') +
          '</div></section>',
      )
      .join('') +
    '</div>'
}
function draft() {
  if (!s.won) {
    data.last = id
    data.drafts[id] = { r, at: Date.now(), s: { ...s, phase: 0 } }
    save()
  }
}
function enter(i) {
  id = i
  r = data.stars[i] % 3
  const d = data.drafts[id]
  if (data.stars[i] === 3 && [0, 1, 2].includes(d?.r)) r = d.r
  start(restore(d?.s))
}
function start(d) {
  gen++
  busy = false
  silence()
  s = { ...fresh(), ...d }
  say = row()[1]
  tone = ''
  error = -1
  draft()
  render()
  if (keyboard) root.querySelector('h2').focus({ preventScroll: true })
  if (data.auto) speak(row()[0], say)
}
function render() {
  const prev = document.activeElement?.dataset.go
  const game = games[id],
    done = s.won,
    again = done && animated()
  const action = pending
    ? tool('retry', saving ? 'Guardando…' : 'Tentar de novo', 'rotate-ccw', 'main', saving)
    : done
      ? btn(
          'next',
          r === 2 ? 'Ver conquista' : 'Continuar',
          (r === 2 ? 'Ver conquista' : 'Continuar') + icon('arrow-right'),
          'main',
          busy,
        )
      : btn('check', actionText(), icon(actionIcon()) + actionText(), 'main', busy)
  root.className = 'play ' + medida() + (done ? ' won' : '')
  root.innerHTML =
    '<header>' +
    btn('map', 'Voltar ao mapa', icon('arrow-left'), 'back', saving) +
    '<b class="number">' +
    (id + 1) +
    '</b><div class="heading"><small>' +
    label +
    '</small><h1>' +
    game.title +
    '</h1></div>' +
    counter(r + (done ? 1 : 0), !done) +
    '<div class="tools">' +
    tool('hint', 'Dica', 'lightbulb', 'hint', busy || done || !!pending) +
    tool('exemplo', 'Ver exemplo', 'play', 'hint', busy || done || !!pending) +
    listenBtn() +
    '</div></header><section class="stage"><h2 tabindex="-1">' +
    row()[0] +
    '</h2><div class="arena">' +
    challenge() +
    '</div></section><footer>' +
    zappy(done ? 'celebrating' : tone ? 'thinking' : 'speaking') +
    '<p class="bubble ' +
    tone +
    '">' +
    fala.balao(ask(), say, tone) +
    '</p><div class="actions">' +
    (again ? tool('again', 'Rever', 'rotate-ccw', '', busy) : '') +
    (done && (id === 6 || id === 9) && r === 2 ? tool('file:' + id, 'Baixar', 'download') : '') +
    action +
    '</div></footer>'
  if (done || busy || pending)
    for (const b of root.querySelectorAll('.stage button')) b.disabled = true
  if (error === 'sound') root.querySelector('.soundTest')?.classList.add('bad')
  if (!busy && keyboard && !prev && (done || tone === 'oops')) {
    const dest = done
      ? root.querySelector('.main')
      : root.querySelector('.stage button.bad:enabled,.stage .bad button:enabled') ||
        root.querySelector('.stage button:enabled')
    dest?.focus({ preventScroll: true })
  }
  if (keyboard && !busy && prev) {
    const focus = done
      ? root.querySelector('.main')
      : (tone === 'oops' &&
          root.querySelector('.stage button.bad:enabled,.stage .bad button:enabled')) ||
        root.querySelector('[data-go="' + prev + '"]:enabled') ||
        root.querySelector('.stage button:enabled')
    focus?.focus({ preventScroll: true })
  }
}
function feedback(t, kind = 'tip', read = true) {
  say = t
  tone = kind
  render()
  if (read && data.auto) speak(...[].concat(t))
}
const exemplo = () => games[id].exemplos[r]
function fail(t, e = -1) {
  error = e
  feedback(fala.engano(id + '.' + r + '.' + s.achou, t, dica(), exemplo()), 'oops')
}
// Os títulos e as ilustrações são locais. A tentativa registra somente a decisão pedagógica.
function answer(i, j, state) {
  const { rows, cols, picks: p, focus, list, bits, net, current, tests, sound, seen } = state
  const pair = p.slice(0, 2).join('')
  switch (i) {
    case 0:
      return !j
        ? 'cols-' + cols
        : j === 1
          ? 'floor-' + rows + '-' + cols + '-' + p[0]
          : 'edge-' + rows + '-' + p[0]
    case 1:
      return !j
        ? 'record-' + p.join('')
        : j === 1
          ? list.map((n) => ['music', 'art', 'books'][n])
          : 'route-' + focus + '-' + p[0]
    case 2:
      return !j ? list.map((n) => ['guide', 'read', 'date'][n]) : 'rule-' + pair
    case 3:
      return !j
        ? 'teams-' + p.join('')
        : j === 1
          ? (sound ? 'tested-' : 'waiting-') + pair
          : list.map((n) => ['sound', 'notice', 'stage'][n])
    case 4:
      return !j
        ? 'luzes-' + bits.slice(0, 4)
        : j === 1
          ? 'arrows-' + list.join('')
          : 'cells-' + list.join('')
    case 5:
      return seen.length < 2 ? 'unread' : 'news-' + (j === 2 ? pair : p[0])
    case 6:
      return j === 2
        ? p[0] >= 0 && (p[1] >= 0 || state.custom)
          ? 'story'
          : 'incomplete'
        : seen.length < 2
          ? 'unread'
          : 'photo-' + (j ? pair : p[0])
    case 7:
      if (j === 2) return 'ferramenta-' + p.join('')
      return (
        (net ? 'online-' : 'offline-') +
        (j ? (current && tests[1] === 2 ? 'updated' : 'old') : tests.join('')) +
        '-' +
        p[0]
      )
    case 8:
      return j === 2
        ? p[2] < 0
          ? 'incomplete'
          : 'guide-' + pair
        : seen.length < 2
          ? 'unread'
          : 'visit-' + (j ? pair : p[0])
    case 9:
      return !j && seen.length < 2
        ? 'unread'
        : 'rights-' + (!j ? p[0] : j === 1 ? pair : p.join(''))
    case 10:
      return !j
        ? list.map((n) => ['problema', 'capa', 'fim', 'solucao'][n])
        : j === 1
          ? 'quadros-' + p.join('')
          : state.custom
            ? 'video-' + pair
            : 'sem-titulo'
    case 11:
      return seen.length < 2 ? 'unread' : 'ajuda-' + pair
    case 12:
      return j === 2 ? 'mudou-' + p.join('') : seen.length < 2 ? 'unread' : 'visita-' + pair
    default:
      throw Error('Atividade desconhecida')
  }
}

let pending = null,
  saving = false
function win() {
  if (data.stars[id] > r) return award()
  pending = { type: 'submit', game: id, round: r, answer: answer(id, r, s), helped: !!s.helped }
  submit()
}
function submit() {
  saving = true
  busy = true
  feedback('Guardando a estrela…', '', false)
  port.postMessage(pending)
}
port.onmessage = ({ data: reply }) => {
  if (reply.type === 'voice') {
    if (reply.id === queue && reply.done) voiceUI(false)
    return
  }
  if (reply.type === 'storage') {
    stored = false
    return
  }
  if (reply.type === 'bncc') {
    if (!modal.open || !modal.classList.contains('matrix')) return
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
      .replace(
        '<html lang="pt-BR">',
        '<html lang="pt-BR" data-faixa="construtor" data-nivel="avancado">',
      )
    message.replaceWith(frame)
    return
  }
  if (!saving || reply.game !== id || reply.round !== r) return
  busy = saving = false
  if (reply.saved) {
    pending = null
    award()
  } else if (reply.invalid) {
    pending = null
    start({ helped: s.helped })
    feedback('O jogo mudou. Vamos refazer esta rodada?', 'oops')
  } else {
    feedback('Não consegui guardar a estrela. Vamos tentar de novo?', 'oops')
    if (keyboard) root.querySelector('[data-go=retry]').focus()
  }
}
window.addEventListener('message', (event) => {
  if (!modal.open || event.source !== modal.querySelector('iframe')?.contentWindow) return
  if (event.data?.type === 'observacoes')
    port.postMessage({ type: 'observacoes', text: event.data.text })
})
function coverage() {
  modal.className = 'matrix'
  modal.setAttribute('aria-label', 'Conferência da BNCC')
  modal.innerHTML =
    btn('adult', 'Voltar para o adulto', icon('arrow-left') + 'Para o adulto', 'backAdult') +
    '<p>Abrindo a conferência…</p>'
  modal.showModal()
  port.postMessage({ type: 'bncc' })
}

function award() {
  error = -1
  s.won = true
  data.stars[id] = Math.max(data.stars[id], r + 1)
  if (r === 2 && id === 6) data.strip = [s.picks[0], s.picks[1], safeTitle(s.custom)]
  if (r === 2 && id === 9) data.approved = data.theme || 0
  if (r === 2 && id === 8) data.theme = s.picks[2]
  if (data.stars[id] === 3 && r < 2) data.drafts[id] = { r: r + 1, s: fresh(r + 1) }
  else delete data.drafts[id]
  save()
  feedback(row()[3], 'yes')
}
function info(adult) {
  silence()
  const n = adult ? curr() : after(id)
  modal.className = adult ? 'adults' : 'prize'
  modal.innerHTML =
    btn('close', 'Fechar', icon('x'), 'close') +
    (adult
      ? '<small>' +
        label +
        '</small><h2>Feira em Cena</h2><p>9 e 10 anos · ' +
        games.length +
        ' atividades · ' +
        games.length * 3 +
        ' rodadas</p>' +
        (initial.narracao
          ? '<label><input type="checkbox" id="voicePref" ' +
            (data.auto ? 'checked' : '') +
            '> Narrar cada rodada automaticamente</label>'
          : '') +
        '<p>As estrelas registram rodadas concluídas. Ao jogar outra vez, as estrelas conquistadas ficam no mapa. Peça uma explicação para observar o que a criança compreendeu. A criança pode prever o resultado antes de programar. O laboratório permite mudar as dimensões do piso.</p>' +
        tool('bncc', 'Conferir habilidades e evidências da BNCC', 'book-open') +
        games
          .map(
            (a, i) =>
              '<details><summary>' +
              (i + 1) +
              '. ' +
              a.title +
              ' <span class="levelCount">' +
              data.stars[i] +
              ' de 3</span></summary><b>' +
              a.bncc +
              '</b><p>' +
              a.adult +
              '</p><ol>' +
              evidence[i].map((v) => '<li>' + v + '</li>').join('') +
              '</ol><p>' +
              asks[i] +
              '</p></details>',
          )
          .join('') +
        tool('lab', 'Laboratório de pisos', 'palette', 'duetLink') +
        '<p>' +
        (stored
          ? 'As estrelas ficam na conta. Os rascunhos e as preferências ficam neste navegador.'
          : 'As estrelas ficam na conta. Os rascunhos duram até fechar a página.') +
        ' A entrevista, a pesquisa e a rede são simuladas. Na internet, acompanhe a criança na consulta de um evento real e comparem duas fontes independentes. Nenhum dado pessoal é solicitado.</p>' +
        (data.stars[6] === 3 ? tool('file:6', 'Baixar tirinha', 'download') : '') +
        (data.stars[9] === 3 ? tool('file:9', 'Baixar último guia revisado', 'download') : '') +
        btn('close', 'Voltar ao mapa', 'Voltar ao mapa', 'main')
      : zappy('celebrating') +
        '<h2>' +
        (n === -1 ? 'Oficina completa!' : 'Atividade concluída!') +
        '</h2>' +
        counter(3) +
        '<p>' +
        games[id].title +
        ' · ' +
        total() +
        ' de ' +
        games.length * 3 +
        ' estrelas</p><div class="ask"><strong>Desafio para explicar</strong><p>' +
        asks[id] +
        '</p>' +
        listenBtn() +
        '</div>' +
        (id === 0 ? tool('lab', 'Criar outro piso', 'palette', 'duetLink') : '') +
        '<div class="actions">' +
        tool('close', 'Mapa', 'layout-grid') +
        btn(
          'open:' + (n < 0 ? id : n),
          n < 0 ? 'Jogar de novo' : 'Próxima atividade',
          (n < 0 ? 'Jogar de novo' : 'Próxima atividade') + icon('arrow-right'),
          'main',
        ) +
        '</div>')
  modal.setAttribute('aria-label', adult ? 'Para o adulto' : 'Atividade concluída')
  modal.showModal()
  modal.scrollTop = 0
  if (!adult && data.auto) speak(asks[id])
}
function act(cmd) {
  const [k, a, b] = cmd.split(':')
  if (saving) return
  if (pending) {
    if (k === 'retry') return submit()
    if (k !== 'map' && k !== 'listen') return
    if (k === 'map') pending = null
  }
  if (studio) return labAction(k, +a)
  if (k === 'compare' || k === 'compose') return showPanel(k)
  if (modal.open && modal.classList.contains('editor')) return panelAction(k, +a)
  if (k === 'lab') return openLab()
  if (k === 'listen') return listen()
  if (k === 'file') return download(+a)
  silence()
  if (modal.open) {
    modal.close()
    if (k === 'close') {
      if (id >= 0) act('map')
      else if (keyboard) root.querySelector('.adult')?.focus()
      return
    }
  }
  if (k === 'exit') return port.postMessage({ type: 'exit' })
  if (k === 'bncc') return coverage()
  if (k === 'open') return enter(+a)
  if (k === 'adult') return info(true)
  if (k === 'map') {
    const i = id
    map()
    if (keyboard) root.querySelector('.node[data-go="open:' + i + '"]')?.focus()
    return
  }
  if (id < 0 || busy) return
  if (k === 'next' && s.won) {
    if (r === 2) return info(false)
    r++
    return start()
  }
  if (k === 'again' && s.won) {
    return simulate(true)
  }
  if (s.won) return
  if (k === 'reset') return start({ helped: s.helped })
  if (k === 'hint') {
    s.helped = true
    draft()
    error = -1
    return feedback(dica())
  }
  if (k === 'exemplo') {
    s.helped = true
    draft()
    error = -1
    return feedback(exemplo())
  }
  if (k === 'check') {
    if (!ready()) return feedback(falta(), 'info')
    check()
    return
  }
  error = -1
  tone = ''
  say = row()[1]
  s.phase = 0
  move(k, +a, +b)
  draft()
  render()
  if (speaking) voiceUI(true)
  if (data.auto && tone) speak(...[].concat(say))
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-go]')
  if (b && !b.disabled) act(b.dataset.go)
})
document.addEventListener('keydown', (e) => {
  keyboard = true
  if (modal.open) return
  if (e.key === 'Escape' && id >= 0) return act('map')
})
document.addEventListener('pointerdown', () => (keyboard = false))
modal.oncancel = (e) => {
  e.preventDefault()
  act('close')
}
modal.onchange = (e) => {
  if (e.target.id === 'voicePref') {
    data.auto = e.target.checked
    save()
  }
}
function showPanel(mode) {
  silence()
  const talk = id === 6 && mode !== 'compose',
    writing = mode === 'compose'
  const heading = writing
    ? id === 10
      ? 'Dê um título ao vídeo'
      : 'Dê um título à tirinha'
    : talk
      ? 'Duas respostas da Helena'
      : id === 9
        ? 'Quem pode usar?'
        : id === 12
          ? 'Compare as respostas'
          : 'Compare as fontes'
  modal.className = 'editor ' + mode + 'Panel'
  modal.setAttribute('aria-label', heading)
  modal.innerHTML =
    btn('close', 'Voltar', icon('x'), 'close') +
    '<small>' +
    games[id].title +
    '</small><h2>' +
    heading +
    '</h2>' +
    (writing
      ? '<form><p>' +
        (id === 10 ? 'Diga do que o vídeo fala.' : 'Resuma o que mudou.') +
        ' Guarde nomes e dados pessoais para você.</p><label>Seu título · até 22 caracteres<input type="text" maxlength="22" autocomplete="off" placeholder="' +
        (id === 10 ? 'Ex. Sede no pátio' : 'Ex. Uma foto em segundos') +
        '"></label><p class="limit" role="status"></p><div class="actions">' +
        tool('close', 'Cancelar', 'x') +
        tool('use', 'Usar título', 'check', 'main', true) +
        '</div></form>'
      : '<div class="both">' +
        sources[id][r]
          .map(
            ([tab, k, name, t], i) =>
              '<article><strong>' +
              icon(k) +
              tab +
              '</strong><small>' +
              name +
              '</small><p>' +
              t +
              '</p>' +
              (initial.narracao ? tool('read:' + i, 'Ouvir', 'volume-2') : '') +
              '</article>',
          )
          .join('') +
        '</div>' +
        tool('close', 'Voltar à atividade', 'arrow-left', 'main'))
  modal.showModal()
  modal.scrollTop = 0
  if (writing) {
    const inp = modal.querySelector('input'),
      f = modal.querySelector('form')
    inp.value = safeTitle(s.custom)
    f.onsubmit = (e) => {
      e.preventDefault()
      panelAction('use')
    }
    inp.oninput = () => {
      const ok = safeTitle(inp.value)
      modal.querySelector('[data-go=use]').disabled = !ok
      modal.querySelector('.limit').textContent =
        ok !== inp.value.trim()
          ? 'Use letras, números e pontuação simples.'
          : inp.value.length + ' de 22'
    }
    inp.oninput()
    inp.focus()
  }
}
function panelAction(k, i) {
  if (k === 'read') {
    const b = modal.querySelectorAll('[data-go^="read:"]')[i],
      stop = speaking && b.classList.contains('listen')
    silence()
    for (const x of modal.querySelectorAll('.listen')) x.classList.remove('listen')
    if (!stop) {
      b.classList.add('listen')
      speak(...sources[id][r][i].slice(2))
    }
    return
  }
  if (k === 'use') {
    const text = safeTitle(modal.querySelector('input').value)
    if (!text) return
    s.custom = text
    if (id === 6) s.picks[1] = -1
    error = -1
    say = row()[1]
    tone = ''
    draft()
  }
  const which = modal.classList.contains('composePanel') ? 'compose' : 'compare'
  silence()
  modal.close()
  render()
  if (keyboard) root.querySelector('[data-go="' + which + '"]')?.focus({ preventScroll: true })
}

let studio = null
function openLab() {
  silence()
  studio = {
    rows: 3,
    cols: 4,
    pattern: 0,
    phase: 0,
    guess: 0,
    adult: modal.classList.contains('adults'),
  }
  modal.className = 'duet lab'
  modal.setAttribute('aria-label', 'Laboratório de pisos')
  showLab()
}
function showLab() {
  const x = studio,
    n = x.rows * x.cols,
    done = x.phase === n
  const left = n > 2 ? n - 2 : 1,
    options = [left, left + 1, left + 2]
  if (n % 3 === 0) options.reverse()
  if (n % 3 === 1 && n > 2) options.push(options.shift())
  const result = done
    ? x.rows +
      ' × ' +
      x.cols +
      ' = ' +
      n +
      ' peças. ' +
      (x.guess
        ? x.guess === n
          ? msg.guessOK
          : 'Você previu ' + x.guess + '. Compare com o piso.'
        : 'Conte as peças de cada fileira.')
    : x.phase
      ? 'Já foram ' + x.phase + ' peças. Quantas faltam?'
      : 'Quantas peças vão caber?'
  modal.innerHTML =
    btn('close', 'Voltar', icon('x'), 'close') +
    '<small>Feira em Cena · Criação livre</small><h2>Laboratório de pisos</h2><p>Escolha o tamanho, faça uma previsão e teste uma fileira de cada vez. Mude uma medida e compare.</p><div class="workshop">' +
    mosaic(x.rows, x.cols, x.phase, x.pattern, true) +
    '<div>' +
    stepper('rows', 'Fileiras', x.rows, true) +
    stepper('cols', 'Colunas', x.cols, true) +
    tool('pattern', 'Trocar cores', 'palette', 'work') +
    '</div></div><p role="status">' +
    result +
    '</p><div class="labGuess">' +
    (!x.phase
      ? options
          .map((v) => choice('guess:' + v, 'Prevejo ' + v + ' peças', String(v), x.guess === v))
          .join('')
      : '') +
    '</div><div class="actions">' +
    (done
      ? tool('clear', 'Refazer', 'rotate-ccw') + tool('export', 'Baixar', 'download', 'main')
      : tool('step', 'Uma fileira', 'arrow-right') + tool('run', 'Montar piso', 'play', 'main')) +
    '</div>'
}
function labAction(k, a) {
  if (k === 'close') {
    const adult = studio.adult
    studio = null
    modal.close()
    return info(adult)
  }
  if (k === 'export') return download(0)
  if (k === 'run') studio.phase = studio.rows * studio.cols
  if (k === 'step') studio.phase = Math.min(studio.phase + studio.cols, studio.rows * studio.cols)
  if (k === 'guess') studio.guess = a
  if (k === 'pattern') studio.pattern = (studio.pattern + 1) % 4
  if (k === 'rows' || k === 'cols' || k === 'clear') {
    if (k !== 'clear') studio[k] += a
    studio.phase = studio.guess = 0
  }
  showLab()
  if (keyboard)
    (
      modal.querySelector('[data-go="' + k + (isNaN(a) ? '' : ':' + a) + '"]:enabled') ||
      modal.querySelector('.main')
    )?.focus()
}
async function download(i) {
  const text = (x, y, t, z = 28, c = ink) =>
    '<text x="' +
    x +
    '" y="' +
    y +
    '" fill="' +
    c +
    '" font-size="' +
    z +
    '" font-family="sans-serif" font-weight="bold">' +
    t +
    '</text>'
  const guide = i === 9,
    comic = i === 6
  const [end, name, custom] = data.strip || [0, 0],
    heading = guide
      ? 'Guia do visitante'
      : comic
        ? safeTitle(custom) || stripNames[name] || stripNames[0]
        : 'Meu piso de azulejos'
  let body =
    rect(0, 0, 840, 870, 0, '#ebf2ff') +
    rect(34, 34, 772, 802, 28, white) +
    rect(60, 60, 720, 135, 24, blue) +
    text(92, 108, 'FEIRA EM CENA', 23, white) +
    text(92, 162, heading, heading.length > 16 ? 30 : 42, white)
  if (comic) {
    const rows = [
      ['Antes', 'Helena esperava a revelação do filme.', filmArt],
      ['Hoje', 'Vê na hora. Sem cópia, pode perder a foto.', lens],
      ['E depois?', endText[end], end === 1 ? disk : faces[1]],
    ]
    rows.forEach(([title, story, v], j) => {
      const y = 224 + 181 * j
      body +=
        rect(62, y, 716, 164, 18, ['#ffecc6', '#e3f5ff', '#dcf6e9'][j]) +
        g(81, y + 16, 1.3, v) +
        text(235, y + 69, title, 32) +
        text(235, y + 116, story, story.length > 35 ? 21 : 23)
    })
    body += text(80, 800, 'Entrevista fictícia · Computação · Construtor', 23)
  } else if (guide) {
    body +=
      text(91, 271, 'Oficina de Arte', 42) +
      g(535, 215, 1.85, rampArt) +
      text(92, 328, 'Sábado, 18 de maio · 10h', 30) +
      text(92, 371, 'Acesso sem escadas', 27, blue)
    const rows = ['Entre pelo portão B.', 'Suba a rampa.', 'Siga até a sala de Arte.']
    if ((data.approved ?? data.theme) !== 1) {
      body +=
        rect(63, 413, 713, 245, 22, '#eaf2ff') +
        line('M178 512H399V561H644V500', white, 33) +
        line('M178 512H399V561H644V500', blue, 6) +
        line('M270 503l12 9-12 9M511 552l12 9-12 9', blue, 5) +
        g(122, 448, 0.95, building) +
        g(340, 461, 1.12, rampArt) +
        g(584, 432, 1.1, paint) +
        text(109, 615, 'Portão B', 28) +
        text(345, 615, 'Rampa', 28) +
        text(570, 615, 'Sala de Arte', 28)
    } else
      rows.forEach((v, j) => {
        const y = 420 + j * 82
        body +=
          rect(63, y, 713, 70, 12, data.theme === 1 ? '#fff0c9' : '#e5eeff') +
          ball(108, y + 35, 23, blue) +
          text(101, y + 43, '' + (j + 1), 23, white) +
          text(161, y + 45, v, 28)
      })
    body +=
      text(84, 711, 'Fontes · Mapa de acesso e agenda de 15 de maio', 23) +
      text(84, 752, 'Ilustração · Debinha, com uso público autorizado', 23) +
      text(84, 800, 'Feira e permissões fictícias · Atividade educativa', 21, navy)
  } else {
    const { rows, cols, pattern } = studio,
      w = Math.min(625 / cols, 535 / rows)
    body +=
      repeat(rows * cols, (j) =>
        g(
          420 - (cols * w) / 2 + (j % cols) * w,
          215 + (535 - rows * w) / 2 + Math.floor(j / cols) * w,
          w / 100,
          tileSet[((j % cols) + Math.floor(j / cols) + pattern) % 4],
        ),
      ) + text(98, 802, rows + ' × ' + cols + ' = ' + rows * cols + ' peças', 28)
  }
  try {
    const im = new Image(),
      canvas = document.createElement('canvas')
    im.src =
      'data:image/svg+xml;charset=utf-8,' +
      encodeURIComponent(
        svg('0 0 840 870', body).replace('<svg ', '<svg width="1680" height="1740" '),
      )
    await im.decode()
    canvas.width = 1680
    canvas.height = 1740
    canvas.getContext('2d').drawImage(im, 0, 0)
    const png = await new Promise((done) => canvas.toBlob(done, 'image/png'))
    if (!png) throw Error()
    port.postMessage({ type: 'manual', game: i, png })
  } catch {
    const message = document.createElement('p')
    message.role = 'alert'
    message.textContent = 'Não foi possível criar a imagem. Tente novamente.'
    if (modal.open) modal.append(message)
    else if (id === i) feedback(message.textContent, 'oops', false)
  }
}

const join = (a) => a.join(''),
  eq = (a, b) => a.join() === b.join(),
  toggle = (a, n) => (a.includes(n) ? a.filter((x) => x !== n) : [...a, n])
const head = (k, t) => '<strong class="capx">' + icon(k) + t + '</strong>'
const note = (t, k = 'info') => '<div class="hintx">' + icon(k) + t + '</div>'
const layout = (l, t, b) =>
  '<section class="board">' +
  l +
  '</section><section class="toolsx"><div class="toolHead"><strong>' +
  t +
  '</strong>' +
  btn('reset', 'Recomeçar esta rodada', icon('rotate-ccw'), 'reset') +
  '</div>' +
  b +
  '</section>'
const pair = (i, t, labels) =>
  '<div class="question ' +
  (error === 'p' + i ? 'bad' : '') +
  '">' +
  (t ? '<b>' + t + '</b>' : '') +
  // Três respostas ficam lado a lado, com a mesma peça das abas. Assim as duas perguntas cabem na tela.
  '<div class="' +
  (labels.length > 2 ? 'docTabs' : 'duo') +
  '">' +
  join(labels.map((x, j) => choice('pick:' + i + ':' + j, t + ', ' + x, x, s.picks[i] === j))) +
  '</div></div>'
const panel = (what, name, info) =>
  '<div class="panelPic">' +
  pic(what) +
  '<div><strong>' +
  name +
  '</strong><span>' +
  info +
  '</span></div></div>'
const art = (v) => '<div class="illustr">' + pic(v) + '</div>'
const fresh = (round = r) => ({
  picks: [-1, -1, -1],
  list: [],
  sel: [],
  focus: -1,
  phase: 0,
  rows: round === 2 ? 2 : 1,
  cols: round ? 3 : 2,
  bits: '000000000',
  page: -1,
  seen: [],
  net: true,
  current: false,
  tests: [-1, -1],
  sound: false,
  achou: false,
  custom: '',
})
const tileSet = [
  tile(),
  tile('#f99a60', '#ffe479'),
  tile('#21ac97', '#81f2dc'),
  tile('#8766ec', '#d3c1ff'),
]
function mosaic(h, w, count, pattern = 0, robot = false) {
  return (
    '<div class="pavement" style="--cols:' +
    w +
    ';--rows:' +
    h +
    '">' +
    repeat(
      w * h,
      (i) =>
        '<div class="slab ' +
        (count > i ? 'laid' : '') +
        '">' +
        (count > i
          ? pic(tileSet[((i % w) + Math.floor(i / w) + pattern) % 4])
          : i === count && robot
            ? pic(bot)
            : '<span>' + (i + 1) + '</span>') +
        '</div>',
    ) +
    '</div>'
  )
}
function stepper(k, t, n, lab = false) {
  return (
    '<div class="spin ' +
    (error === k ? 'bad' : '') +
    '"><b>' +
    t +
    '</b>' +
    btn(k + ':-1', 'Diminuir ' + t, icon('minus'), '', n <= 1) +
    '<strong>' +
    n +
    '</strong>' +
    btn(k + ':1', 'Aumentar ' + t, icon('plus'), '', n >= (lab ? 5 : 4)) +
    '</div>'
  )
}
function paving() {
  const w = r === 2 ? 4 : 3,
    h = r + 1
  return layout(
    head(
      'grid-3x3',
      s.phase
        ? 'Fileira ' +
            Math.ceil(s.phase / w) +
            ' de ' +
            h +
            ' · ' +
            s.phase +
            (s.phase === 1 ? ' peça' : ' peças')
        : h + ' × ' + w + ' · ' + h * w + ' casas',
    ) +
      mosaic(h, w, s.phase, 0, true) +
      '<div class="edgeLabel">' +
      (s.phase
        ? 'Peça ' + (((s.phase - 1) % w) + 1) + ' de ' + w + ' na fileira'
        : 'Borda direita ' + icon('arrow-right')) +
      '</div>',
    r ? 'Programa do robô' : 'Passos do robô',
    !r
      ? stepper('cols', 'Peças', s.cols) + note('Coloque uma peça e avance.', 'repeat-2')
      : stepper('rows', 'Fileiras', s.rows) +
          '<div class="nest"><b>' +
          icon('repeat-2') +
          'Em cada fileira</b>' +
          (r === 1
            ? stepper('cols', 'Peças', s.cols) +
              pair(0, 'Depois de preencher', ['Ficar no fim', 'Voltar ao início'])
            : pair(0, 'Colocar peças', ['Até a borda', 'Só três vezes']) +
              note('Voltar ao início da próxima fileira.', 'corner-down-left')) +
          '</div>',
  )
}
const fichas = {
  1: ['Dados soltos', 'Ficha da banca', 'Falta tocar em um dado.'],
  3: ['Tarefas da feira', 'Quem faz?', 'Falta tocar em uma tarefa.'],
  7: ['Tarefas da turma', 'Qual ferramenta?', 'Falta tocar em uma tarefa.'],
  10: ['O que a turma tem', 'Quadros', 'Falta tocar na foto, no som ou no texto.'],
  12: ['Mudanças', 'Onde aconteceu?', 'Falta tocar em uma mudança.'],
}
function assign(values, fields, ics) {
  return layout(
    head('list-checks', fichas[id][0]) +
      join(
        values.map((v, i) =>
          choice(
            'select:' + i,
            v,
            icon(ics[i]) + v + (s.picks.includes(i) ? icon('check') : ''),
            s.focus === i,
            'tagBtn',
          ),
        ),
      ),
    fichas[id][1],
    join(
      fields.map((t, i) =>
        btn(
          'field:' + i,
          t + ', ' + (values[s.picks[i]] || 'sem resposta'),
          '<b>' + t + '</b><span>' + (values[s.picks[i]] || '＋') + '</span>',
          'target ' + (error === 'p' + i ? 'bad' : ''),
        ),
      ),
    ),
  )
}
const orders = [
  [
    ['Música · 10h', 'Arte · 8h', 'Livros · 9h'],
    [1, 2, 0],
    ['music', 'palette', 'book-open'],
  ],
  [
    ['Indicar caminho', 'Ler ingresso', 'Verificar data'],
    [1, 2, 0],
    ['route', 'ticket', 'calendar-days'],
  ],
  [
    ['Testar o som', 'Enviar aviso', 'Montar palco'],
    [2, 0, 1],
    ['mic', 'megaphone', 'drama'],
  ],
  [
    [
      'Faltava água no calor',
      'Bebedouro dos pássaros',
      'Obrigado por ouvir!',
      'Fizemos um bebedouro',
    ],
    [1, 0, 3, 2],
    ['thermometer', 'panel-top', 'hand-heart', 'wrench'],
  ],
]
const ordem = () => orders[id === 10 ? 3 : id - 1]
function sequence() {
  const [names, , images] = ordem()
  return layout(
    head(
      'list-ordered',
      id === 10 ? 'Apresentação' : ['Lista de abertura', 'Recepção', 'Palco na sala 2'][id - 1],
    ) +
      repeat(names.length, (i) => {
        const x = s.list[i]
        return btn(
          'remove:' + i,
          x == null ? 'Passo ' + (i + 1) : 'Retirar ' + names[x],
          '<b>' +
            (i + 1) +
            '</b>' +
            (x == null
              ? id === 10
                ? 'Escolha um quadro'
                : 'Escolha uma ação'
              : icon(images[x]) + names[x]),
          'slot ' +
            (x == null ? 'vacant ' : s.phase > i ? 'passed ' : '') +
            (error === i ? 'bad' : ''),
          x == null,
        )
      }),
    id === 1 ? 'Bancas' : id === 10 ? 'Quadros' : 'Ações',
    (id === 10 ? '<div class="duo">' : '') +
      join(
        names.map((t, i) =>
          choice('add:' + i, t, icon(images[i]) + t, s.list.includes(i), 'stepBtn'),
        ),
      ) +
      (id === 10 ? '</div>' : '') +
      note('Toque para colocar ou retirar.', 'mouse-pointer-click'),
  )
}
function views() {
  if (!r)
    return assign(
      ['Sim', 'Arte', '8'],
      ['Número', 'Nome', 'Aberta?'],
      ['circle-check', 'palette', 'hash'],
    )
  if (r === 1) return sequence()
  const grid = [
    ['Entrada', 'flag'],
    ['Livros', 'book-open'],
    ['Jardim', 'tree-pine'],
    ['Arte', 'palette'],
  ]
  return layout(
    head('layout-grid', 'Grade das bancas') +
      '<div class="miniGrid"><span></span><b>A</b><b>B</b>' +
      join(
        grid.map(
          ([t, k], i) =>
            (i % 2 === 0 ? '<b>' + (i / 2 + 1) + '</b>' : '') +
            choice(
              'cell:' + i,
              (i % 2 ? 'B' : 'A') + (1 + Math.floor(i / 2)) + ', ' + t,
              icon(k) +
                t +
                (s.focus === i ? ' · ' + (i % 2 ? 'B' : 'A') + (1 + Math.floor(i / 2)) : ''),
              s.focus === i,
              error === i ? 'bad' : '',
              s.achou,
            ),
        ),
      ) +
      '</div>',
    'Rede de caminhos',
    !s.achou
      ? note('Primeiro, ache Arte na grade.', 'layout-grid')
      : '<div class="graph"><b>Entrada</b>' +
          icon('arrow-right') +
          '<div class="branches">' +
          ['Jardim', 'Livros']
            .map(
              (t, i) =>
                '<span class="' +
                (s.picks[0] === i ? 'chosenStop' : '') +
                '"><b>' +
                t +
                '</b>' +
                icon('arrow-right') +
                '<b>' +
                (i ? 'Saída' : 'Arte') +
                '</b></span>',
            )
            .join('') +
          '</div>' +
          '</div>' +
          pair(0, 'Parada entre Entrada e Arte', ['Jardim', 'Livros', 'Nenhuma']),
  )
}
const visitors = ['Dedé', 'Debinha', 'Helena']
function reception() {
  if (!r) return sequence()
  return layout(
    head('ticket', 'Fila de visitantes') +
      '<div class="queueBox">' +
      join(
        visitors.map((v, i) => {
          const a = r === 1 ? [1, 0, 1][i] : [2, 1, 0][i],
            active = r === 1 && s.picks[0] === 2 ? i === 2 && s.phase > 0 : i < s.phase
          return (
            '<div class="guest ' +
            (error === i ? 'bad' : '') +
            '">' +
            pic(faces[i]) +
            '<strong>' +
            v +
            '</strong><span>' +
            ['Sem ingresso', 'Válido', 'Vencido'][a] +
            '</span><b class="' +
            (active ? (admit(i) ? 'ok' : 'halt') : '') +
            '">' +
            (!active
              ? '…'
              : admit(i)
                ? 'Entra'
                : r === 1 && s.picks[1] === 2 && i !== 1
                  ? 'Espera'
                  : 'Balcão') +
            '</b></div>'
          )
        }),
      ) +
      '</div>',
    'Minha regra',
    r === 1
      ? pair(0, 'Verificar', ['Cada pessoa', 'Só a primeira', 'Só a última']) +
          pair(1, 'Com ingresso', ['Balcão', 'Entra', 'Espera na fila']) +
          note('Sem ingresso, use a outra saída.', 'ticket')
      : pair(0, 'Deixar entrar quem tem', ['Ingresso', 'Ingresso válido']) +
          pair(1, 'Quem entra?', ['Só Debinha', 'Dedé e Debinha', 'Todos da fila']) +
          note('Repita para cada visitante.', 'repeat-2'),
  )
}
const admit = (i) =>
  r === 1
    ? s.picks[1] !== 2 && (i !== 1) === (s.picks[1] === 1)
    : i === 1 || (i === 0 && s.picks[0] === 0)
function team() {
  if (!r)
    return assign(
      ['Enviar aviso', 'Montar palco', 'Testar som'],
      ['Montagem', 'Revisão', 'Comunicação'],
      ['megaphone', 'drama', 'mic'],
    )
  if (r === 2) return sequence()
  return layout(
    head('workflow', 'Plano das equipes') +
      '<div class="planSteps">' +
      [
        'Palco montado',
        s.picks[0] === 1 ? 'Cabo ligado' : 'Cabo solto',
        s.sound ? 'Som confirmado' : 'Aguardando teste',
      ]
        .map(
          (t, i) =>
            '<span class="' +
            (!i || (i === 1 && s.picks[0] === 1) || (i === 2 && s.sound) ? 'ok' : 'halt') +
            '">' +
            icon(['drama', 'cable', 'mic'][i]) +
            t +
            '</span>',
        )
        .join('') +
      '</div>',
    'Próximos passos',
    pair(0, 'Antes de testar', ['Enviar aviso', 'Ligar cabo', 'Abrir a feira']) +
      tool(
        'sound',
        s.sound ? 'Som testado' : 'Testar o som',
        s.sound ? 'circle-check' : 'volume-2',
        'soundTest',
        s.sound,
      ) +
      pair(1, 'Quando avisar?', ['Ao montar', 'Após o teste', 'Com a feira aberta']),
  )
}
const route = [0, 3, 4, 7, 8],
  dirs = ['arrow-down', 'arrow-right', 'arrow-up', 'arrow-left'],
  dirNames = ['Descer', 'Direita', 'Subir', 'Esquerda'],
  message = [0, 1, 0, 1]
function routeGrid() {
  const trace = r === 2 ? [0, ...s.list] : route
  return (
    '<div class="walkMap">' +
    repeat(9, (i) => {
      const n = trace.indexOf(i),
        on = n >= 0
      const body =
        i === 0
          ? icon('flag')
          : i === 8 && on
            ? star(true)
            : on
              ? r === 2
                ? n
                : icon(trace[n + 1] === i + 1 ? 'arrow-right' : 'arrow-down')
              : r === 1 && i === 1
                ? icon('circle-x')
                : ''
      return choice(
        'cell:' + i,
        'Linha ' +
          (1 + Math.floor(i / 3)) +
          ', coluna ' +
          ((i % 3) + 1) +
          (i === 0
            ? ', partida'
            : i === 8 && on
              ? ', destino'
              : on
                ? ', caminho ' + (n + 1)
                : r === 1 && i === 1
                  ? ', fechada'
                  : ''),
        body,
        on,
        'walk ' +
          (error === i ? 'bad ' : '') +
          (r === 1 && n === s.phase
            ? 'runningTile'
            : r === 2 && n === s.list.length
              ? 'lastTile'
              : ''),
        r !== 2,
      )
    }) +
    '</div>'
  )
}
/** O número em luzes: cada luz acesa soma o seu valor e vira 1 no código. */
const luzes = [8, 4, 2, 1]
const soma = () => luzes.reduce((t, v, i) => t + (s.bits[i] === '1' ? v : 0), 0)
function contar() {
  const acesas = luzes.filter((_, i) => s.bits[i] === '1')
  return layout(
    head('map-pinned', 'Mapa número 10') +
      '<div class="tape">' +
      repeat(4, (i) =>
        choice(
          'bit:' + i,
          'Luz de valor ' + luzes[i] + (s.bits[i] === '1' ? ', acesa' : ', apagada'),
          icon(s.bits[i] === '1' ? 'lightbulb' : 'circle-off') + luzes[i],
          s.bits[i] === '1',
          'arrow ' + (error === 'luz' ? 'bad' : ''),
        ),
      ) +
      '</div>' +
      note(acesas.length ? acesas.join(' + ') + ' = ' + soma() : 'Todas apagadas = 0', 'lightbulb'),
    'Como o computador guarda',
    '<div class="tape">' +
      repeat(
        4,
        (i) =>
          '<div class="arrow" role="img" aria-label="' + s.bits[i] + '">' + s.bits[i] + '</div>',
      ) +
      '</div>' +
      note('1 acesa · 0 apagada', 'binary'),
  )
}
function mapCode() {
  const tape = (a) =>
    '<div class="tape">' +
    repeat(4, (i) =>
      btn(
        'remove:' + i,
        'Passo ' +
          (i + 1) +
          (a[i] == null ? '' : ', ' + dirNames[a[i]] + (r === 1 ? ', retirar' : '')),
        a[i] == null ? '…' : icon(dirs[a[i]]),
        'arrow ' +
          (error === 'a' + i ? 'bad ' : '') +
          ((r === 1 ? s.phase : s.list.length) > i ? 'passed' : ''),
        r !== 1 || a[i] == null,
      ),
    ) +
    '</div>'
  return layout(
    head('route', r === 1 ? 'Novo caminho' : 'Mapa recebido') + routeGrid(),
    r === 1 ? 'Enviar setas' : 'Setas recebidas',
    r === 1
      ? tape(s.list) +
          '<div class="duo">' +
          join(
            dirs.map((v, i) =>
              btn('arrow:' + i, dirNames[i], icon(v) + dirNames[i], '', s.list.length >= 4),
            ),
          ) +
          '</div>'
      : tape(message) +
          tool('undo', 'Voltar um passo', 'undo-2', 'work', !s.list.length) +
          note('Siga uma seta de cada vez.', 'flag'),
  )
}
const sourcePrompt = {
  5: ['Quem confirma a data?', 'Quem investigou?', 'Feira e brindes'],
  6: ['Antes da câmera digital', 'A mudança'],
  8: ['Entrada sem escadas', 'Horário do guia'],
  9: ['Uso no guia público'],
  11: ['Que horas abre?', 'Resumo da feira', 'Preço dos livros'],
  12: ['Trabalho na plantação', 'Trabalho na biblioteca'],
}
/** As perguntas de cada consulta. */
const perguntas = {
  5: [
    () => pair(0, 'Fonte', ['Postagem', 'Agenda', 'Feira antiga']),
    () => pair(0, 'Fonte', ['Rádio', 'Blog', 'Vizinhos']),
    () =>
      pair(0, 'Dia', ['Domingo', 'Sábado', 'Falta confirmar']) +
      pair(1, 'Brindes', ['Falta confirmar', 'Garantidos', 'Cancelados']),
  ],
  6: [
    () => pair(0, 'Primeira cena', ['Revelar filme', 'Ver na tela', 'Repetir na hora']),
    () =>
      pair(0, 'Ganho', ['Dispensar a cópia', 'Refazer na hora', 'Revelar mais rápido']) +
      pair(1, 'Cuidado', ['Fazer cópias', 'Usar um só cartão', 'Deixar tudo na câmera']),
  ],
  8: [
    () => pair(0, 'Indicar', ['A · escada', 'B · rampa', 'A ou B']),
    () =>
      pair(0, 'Início', ['10h', '9h', 'Falta confirmar']) +
      pair(1, 'Fonte', ['Convite', 'Agenda', 'As duas']),
  ],
  9: [() => pair(0, 'Obra com crédito', ['Cartaz do Dedé', 'Rampa da Debinha', 'As duas'])],
  11: [
    () =>
      pair(0, 'A feira abre às', ['9h', '10h', 'Falta confirmar']) +
      pair(1, 'Confio nessa resposta porque', [
        'Veio mais rápido',
        'É de quem organiza',
        'Tem mais certeza',
      ]),
    () =>
      pair(0, 'Não está na página', ['12 bancas', 'Entrada de graça', 'Autor famoso']) +
      pair(1, 'O que fazer com a frase?', [
        'Tirar e perguntar',
        'Deixar no resumo',
        'Enfeitar a frase',
      ]),
    () =>
      pair(0, 'Total', ['24 reais', '21 reais', '11 reais']) +
      pair(1, 'Como você sabe?', [
        'O ajudante calculou',
        'O número parece bom',
        'Somei 8 três vezes',
      ]),
  ],
  12: [
    () =>
      pair(0, 'Ficou mais fácil', ['Ler as fotos', 'Achar plantas secas', 'Regar as plantas']) +
      pair(1, 'Precisou aprender', [
        'Andar pela plantação',
        'Plantar as mudas',
        'Ler as fotos do drone',
      ]),
    () =>
      pair(0, 'Ficou mais fácil', [
        'Achar um livro',
        'Cadastrar os livros',
        'Emprestar os livros',
      ]) +
      pair(1, 'Precisou aprender', [
        'Ler as fichas',
        'Cadastrar livros novos',
        'Arrumar as estantes',
      ]),
  ],
}
function documents() {
  const docs = sources[id][r],
    doc = docs[s.page],
    isTalk = id === 6 || id === 12
  const tabs =
    '<div class="docTabs">' +
    join(
      docs.map(([name, ic], i) =>
        choice(
          'page:' + i,
          name,
          icon(ic) + name + (s.seen.includes(i) ? icon('check') : ''),
          s.page === i,
        ),
      ),
    ) +
    '</div>'
  const stage =
    head(
      isTalk ? 'mic' : id === 9 ? 'shield-check' : 'search',
      isTalk ? 'Entrevista' : id === 9 ? 'Licenças' : 'Consulta simulada',
    ) +
    tabs +
    '<div class="sheet">' +
    (doc
      ? '<div class="sourceName">' +
        (id === 6 ? pic(faces[2]) : icon(doc[1])) +
        doc[2] +
        '</div><p>' +
        doc[3] +
        '</p>'
      : pic(id === 12 ? (r ? screen : lens) : isTalk ? lens : id === 9 ? paint : magnifier) +
        '<strong>' +
        (id === 12
          ? 'Faça as perguntas'
          : isTalk
            ? 'Pergunte à Helena'
            : id === 9
              ? 'Confira as permissões'
              : 'Abra os resultados') +
        '</strong>') +
    '</div>'
  // O cartão das fontes lado a lado fica embaixo da consulta: assim as perguntas cabem na tela.
  const comparar =
    s.seen.length === docs.length
      ? tool(
          'compare',
          isTalk ? 'Comparar respostas' : id === 9 ? 'Comparar permissões' : 'Comparar fontes',
          'panels-top-left',
          'compareSources',
        )
      : note(
          s.seen.length +
            ' de ' +
            docs.length +
            ' ' +
            (isTalk ? 'respostas' : 'fontes') +
            ' consultadas',
          'book-open',
        )
  return layout(stage + comparar, sourcePrompt[id][r], perguntas[id][r]())
}
const endText = ['A família recebe a foto mais cedo.', 'A equipe aprende a guardar cópias.'],
  stripNames = ['Do filme à tela', 'O clique da Helena']
function comics() {
  const [end, name] = s.picks
  return layout(
    head('panels-top-left', s.custom ? 'Minha tirinha' : stripNames[name] || 'Minha tirinha') +
      '<div class="comic">' +
      [
        ['Antes', filmArt, 'Helena esperava a revelação.'],
        ['Hoje', lens, 'Vê na hora. Sem cópia, pode perder a foto.'],
        [
          'E depois?',
          end === 0 ? faces[1] : end === 1 ? disk : emblem,
          endText[end] || 'Escolha o final.',
        ],
      ]
        .map(
          ([t, v, line]) =>
            '<div><strong>' + t + '</strong>' + pic(v) + '<span>' + line + '</span></div>',
        )
        .join('') +
      '</div>',
    'Roteiro',
    pair(0, 'Quem muda com a tecnologia?', ['Família', 'Equipe']) +
      pair(1, safeTitle(s.custom) || 'Título', ['Do filme à tela', 'O clique da Helena']) +
      tool('compose', s.custom ? 'Editar meu título' : 'Criar meu título', 'pencil', 'author'),
  )
}
function tools() {
  if (r === 2)
    return assign(
      ['Somar as medidas da horta', 'Ensinar a amarrar o cadarço', 'Escrever o convite da feira'],
      ['Editor de texto', 'Planilha', 'Vídeo'],
      ['hash', 'footprints', 'mail'],
    )
  const card = (i) => {
    const v = s.tests[i],
      state = ['Sem rede', 'A · ontem', 'B · hoje'][v]
    return btn(
      'test:' + i,
      (i ? 'Testar mapa salvo' : 'Testar mapa em rede') + (state ? ', ' + state : ''),
      '<strong>' +
        icon(i ? 'save' : 'globe') +
        (i ? 'Salvo' : 'Em rede') +
        '</strong>' +
        pic(v === 0 ? cloud : v < 0 ? (i ? disk : screen) : v === 2 ? rampArt : building) +
        '<b>' +
        (state || 'Testar') +
        '</b>',
      'deviceCard ' + (v === 0 ? 'broken' : '') + (v === 2 ? ' newCard' : ''),
    )
  }
  return layout(
    head('map-pin', 'Qual é o portão?') +
      '<div class="duo gadgets">' +
      card(0) +
      card(1) +
      '</div>',
    'Conexão',
    choice(
      'net',
      'Rede ' + (s.net ? 'ligada' : 'desligada'),
      icon(s.net ? 'wifi' : 'wifi-off') + 'Rede ' + (s.net ? 'ligada' : 'desligada'),
      s.net,
      'network',
      !r,
    ) +
      (r === 1
        ? tool(
            'update',
            s.current ? 'Cópia de hoje' : 'Atualizar cópia',
            'refresh-cw',
            'work',
            s.current,
          ) +
          pair(0, 'Por que usar a cópia?', ['Abre sem rede', 'Muda sozinha', 'Traz avisos na hora'])
        : pair(0, 'Recebe o aviso ao vivo', ['Em rede', 'Salvo'])) +
      (!r ? note('Ontem era A. Hoje é B.', 'calendar-days') : ''),
  )
}
const styles = ['Mapa ilustrado', 'Passo a passo']
function guide() {
  const [a, b, c] = s.picks
  const kind = id === 8 ? c : data.theme || 0
  const entrance = id === 8 ? ['A · escadas', 'B · rampa'][a] || 'Portão …' : 'B · rampa',
    hour = id === 8 ? ['10h', '9h'][b] || '…' : '10h'
  const portrait = id === 9 && (a === 0 || a === 2)
  const diagram =
    kind === 0 && !portrait && entrance === 'B · rampa'
      ? '<div class="diagram">' + pic(rampArt) + icon('arrow-right') + pic(paint) + '</div>'
      : pic(portrait ? faces[1] : id === 8 && a !== 1 ? building : rampArt)
  return (
    '<div class="flyer ' +
    (kind === 1 ? 'goldGuide' : '') +
    '"><div class="flyTitle">' +
    diagram +
    '<div><small>' +
    (kind === 0 ? 'MAPA DA FEIRA' : kind === 1 ? 'PASSO A PASSO' : 'GUIA DA FEIRA') +
    '</small><strong>Oficina de Arte</strong></div></div><div class="itinerary"><b>' +
    (kind === 1 ? '1. ' : icon('map-pin')) +
    entrance +
    '</b>' +
    icon('arrow-right') +
    '<b>' +
    (kind === 1 ? '2. ' : icon('clock')) +
    hour +
    '</b></div><div class="byline">' +
    (id === 8
      ? 'Mapa de acesso · Agenda de 15/5'
      : portrait
        ? a === 2
          ? 'Foto recortada · Uso interno'
          : 'Foto da turma · Uso interno'
        : r === 1
          ? 'Desenho da Debinha'
          : ({ 0: 'Desenho da Debinha', 2: 'Desenho do Dedé' }[b] || 'Crédito ausente') +
            (c === 1 ? ' · Feira aberta' : c === 0 ? ' · Só turma' : '')) +
    '</div></div>'
  )
}
function visitor() {
  if (r !== 2) return documents()
  return layout(
    guide(),
    'Criar o guia',
    pair(0, 'Entrada', ['A · escadas', 'B · rampa']) +
      pair(1, 'Oficina', ['10h', '9h']) +
      pair(2, 'Visual', styles),
  )
}
function audit() {
  if (!r) return documents()
  return layout(
    guide() + (r === 1 ? note('Foto · uso só na turma', 'lock-keyhole') : ''),
    'Versão do guia',
    pair(
      0,
      'Imagem',
      r === 1 ? ['Foto da turma', 'Desenho', 'Foto recortada'] : ['Foto da turma', 'Desenho'],
    ) +
      (r === 1
        ? pair(1, 'Por que trocar?', ['Falta permissão', 'Ficou escura', 'Falta cor'])
        : pair(1, 'Crédito', ['Debinha', 'Omitir', 'Dedé']) +
          pair(2, 'Público', ['Só turma', 'Feira aberta'])),
  )
}
const passaro =
  shape(
    path('M18 58L2 44L6 70Z', '#1f63d1') +
      el(46, 58, 32, 23, '#3f9bff') +
      ball(71, 38, 17, '#3f9bff') +
      path('M86 34L99 41L86 47Z', yellow) +
      path('M26 52Q44 42 58 57Q44 74 26 66Z', '#1f63d1') +
      line('M40 82V94M54 82V94', '#ee8a1b', 4),
    3,
  ) + ball(75, 35, 3, navy)
const bebedouro =
  shape(
    rect(26, 8, 28, 46, 8, '#a6e8ff') +
      rect(31, 2, 18, 9, 3, red) +
      rect(35, 52, 10, 12, 2, '#a6e8ff') +
      rect(6, 64, 88, 14, 6, '#2ba7ec') +
      line('M50 78V96M34 96H66', navy, 4),
    3,
  ) + g(48, 22, 0.44, passaro)
const calor =
  shape(ball(78, 20, 14, yellow) + rect(8, 74, 60, 14, 6, '#d8c3a0'), 3) + g(8, 24, 0.55, passaro)
const legendas = ['Faltava água', 'Fizemos um bebedouro', 'Obrigado por ver'],
  sons = ['Canto bem alto', 'Barulho de trânsito', 'Canto baixinho']
function present() {
  if (!r) return sequence()
  if (r === 1)
    return assign(
      ['Foto', 'Som de pássaro', 'Texto curto'],
      ['Ouça quem veio beber', 'Dia de trocar a água', 'Como ficou o bebedouro'],
      ['image', 'audio-lines', 'file-text'],
    )
  const cenas = [
    ['Cena 1', passaro, s.custom || 'Crie o título.'],
    ['Cena 2', calor, 'Faltava água.'],
    ['Cena 3', bebedouro, legendas[s.picks[0]] ? legendas[s.picks[0]] + '.' : 'Escolha a legenda.'],
  ]
  return layout(
    head('clapperboard', s.custom || 'Meu vídeo') +
      '<div class="comic">' +
      join(
        cenas.map(
          ([t, v, line], i) =>
            '<div class="' +
            (busy && s.phase && s.phase !== i + 1 ? 'pale' : '') +
            '"><strong>' +
            t +
            '</strong>' +
            pic(v) +
            '<span>' +
            line +
            '</span></div>',
        ),
      ) +
      '</div>' +
      tool('compose', s.custom ? 'Editar meu título' : 'Criar meu título', 'pencil', 'author'),
    'Edição',
    pair(0, 'Legenda da cena 3', legendas) + pair(1, 'Som do vídeo', sons),
  )
}
let audio
/** Três assobios curtos, bem baixos. Sem áudio no aparelho, o vídeo segue só com as imagens. */
function canto() {
  try {
    audio = audio || new AudioContext()
    audio.resume()
    ;[0, 0.22, 0.44].forEach((quando) => {
      const o = audio.createOscillator(),
        v = audio.createGain(),
        t = audio.currentTime + quando
      o.frequency.setValueAtTime(2100, t)
      o.frequency.exponentialRampToValueAtTime(3300, t + 0.12)
      v.gain.setValueAtTime(0.001, t)
      v.gain.exponentialRampToValueAtTime(0.05, t + 0.03)
      v.gain.exponentialRampToValueAtTime(0.001, t + 0.16)
      o.connect(v)
      v.connect(audio.destination)
      o.start(t)
      o.stop(t + 0.18)
    })
  } catch {}
}
async function assistir(replay) {
  const [a, b] = s.picks
  if (a !== 1) return fail(msg.video[0], 'p0')
  if (b !== 2) return fail(msg.video[1][b], 'p1')
  const token = ++gen
  busy = true
  error = -1
  s.phase = 0
  feedback(msg.assista, '', false)
  for (let i = 1; i <= 3; i++) {
    s.phase = i
    render()
    canto()
    await new Promise((res) => setTimeout(res, 1100))
    if (token !== gen) return
  }
  s.phase = 0
  busy = false
  if (replay) return feedback(row()[3], 'yes', false)
  win()
}
function visits() {
  return r === 2
    ? assign(
        ['Procurar ficou mais rápido', 'Fotos feitas do alto', 'Cadastro de livros'],
        ['Só na plantação', 'Só na biblioteca', 'Nos dois trabalhos'],
        ['search', 'camera', 'library'],
      )
    : documents()
}
function challenge() {
  return [
    paving,
    views,
    reception,
    team,
    !r ? contar : mapCode,
    documents,
    r === 2 ? comics : documents,
    tools,
    visitor,
    audit,
    present,
    documents,
    visits,
  ][id]()
}
/** As perguntas da rodada. Achar Arte na grade abre a segunda, sobre o caminho. */
const ask = () => (id === 1 && r === 2 && s.achou ? [fala.feita(row()[1]), msg.path] : [row()[1]])
const dica = () => (id === 1 && r === 2 ? (s.achou ? msg.pathTip : msg.gridTip) : row()[2])
const animated = () =>
  id === 0 ||
  id === 2 ||
  ((id === 1 || id === 4) && r === 1) ||
  (id === 3 && r === 2) ||
  (id === 10 && r !== 1)
function actionText() {
  return id === 4 && !r
    ? 'Guardar'
    : id === 4 && r === 1
      ? 'Enviar'
      : id === 10 && r === 2
        ? 'Assistir'
        : animated()
          ? 'Testar'
          : id === 9 && r === 2
            ? 'Liberar guia'
            : 'Conferir'
}
function actionIcon() {
  return id === 4 && !r ? 'save' : id === 4 && r === 1 ? 'send' : animated() ? 'play' : 'check'
}
/** O que ainda falta fazer antes de conferir, com o nome da coisa. */
function falta() {
  const vazia = (...textos) => textos[s.picks.findIndex((v, i) => v < 0 && textos[i])]
  switch (id) {
    case 0:
      return r === 1
        ? 'Falta escolher o que o robô faz no fim da fileira.'
        : 'Falta escolher até onde colocar as peças.'
    case 1:
      if (!r) return ['Falta preencher o campo:', vazia('Número', 'Nome', 'Aberta?')]
      if (r === 1) return 'Falta colocar uma banca na lista.'
      return !s.achou ? 'Falta tocar na casa de Arte na grade.' : 'Falta escolher a parada da rede.'
    case 2:
      if (!r) return 'Falta colocar um passo da recepção.'
      return r === 1
        ? vazia(
            'Falta escolher quem a regra verifica.',
            'Falta escolher para onde vai quem tem ingresso.',
          )
        : vazia('Falta escolher quem pode entrar.', 'Falta prever quem entra.')
    case 3:
      if (!r)
        return ['Falta escolher a tarefa da equipe:', vazia('Montagem', 'Revisão', 'Comunicação')]
      return r === 1
        ? vazia('Falta escolher o que fazer antes de testar.', 'Falta escolher quando avisar.')
        : 'Falta colocar um passo do plano.'
    case 4:
      return [
        'Falta acender uma luz.',
        'Falta colocar uma seta.',
        'Falta tocar na próxima casa do mapa.',
      ][r]
    case 5:
      return r === 2
        ? vazia('Falta escolher o dia.', 'Falta escolher o que sabemos dos brindes.')
        : 'Falta escolher a fonte.'
    case 6:
      if (!r) return 'Falta escolher a primeira cena.'
      return r === 1
        ? vazia('Falta escolher um ganho.', 'Falta escolher um cuidado.')
        : vazia('Falta escolher quem muda com a tecnologia.', 'Falta escolher ou criar um título.')
    case 7:
      if (r === 2)
        return ['Falta escolher a tarefa para:', vazia('Editor de texto', 'Planilha', 'Vídeo')]
      return r ? 'Falta escolher por que usar a cópia.' : 'Falta escolher um dos mapas.'
    case 8:
      return r === 1
        ? vazia('Falta escolher o horário.', 'Falta escolher a fonte.')
        : vazia(
            'Falta escolher a entrada.',
            'Falta escolher o horário da oficina.',
            'Falta escolher o visual do guia.',
          )
    case 9:
      if (!r) return 'Falta escolher a obra.'
      return vazia(
        'Falta escolher a imagem.',
        r === 1 ? 'Falta escolher o motivo da troca.' : 'Falta escolher o crédito.',
        'Falta escolher o público.',
      )
    case 10:
      if (!r) return 'Falta colocar um quadro na ordem.'
      if (r === 1)
        return [
          'Falta escolher o que vai no quadro:',
          vazia('Ouça quem veio beber', 'Dia de trocar a água', 'Como ficou o bebedouro'),
        ]
      return vazia('Falta escolher a legenda.', 'Falta escolher o som.') || 'Falta criar o título.'
    case 11:
      return vazia(
        ...[
          ['Falta escolher a hora.', 'Falta dizer por que confia.'],
          ['Falta achar a frase.', 'Falta decidir o que fazer com a frase.'],
          ['Falta escolher o total.', 'Falta dizer como você sabe.'],
        ][r],
      )
    case 12:
      return r === 2
        ? [
            'Falta escolher a mudança para:',
            vazia('Só na plantação', 'Só na biblioteca', 'Nos dois trabalhos'),
          ]
        : vazia(
            'Falta escolher o que ficou mais fácil.',
            'Falta escolher o que foi preciso aprender.',
          )
  }
}
function ready() {
  const [a, b, c] = s.picks,
    one = a >= 0,
    two = one && b >= 0,
    three = two && c >= 0
  if (id === 0) return !r || one
  if (id === 1) return [three, s.list.length === 3, s.achou ? one : s.focus >= 0][r]
  if (id === 2) return !r ? s.list.length === 3 : two
  if (id === 3) return [three, two, s.list.length === 3][r]
  if (id === 4) return !r ? s.bits.includes('1') : s.list.length === 4
  if (id === 6 && r === 2) return one && (two || !!s.custom)
  if (id === 7) return r === 2 ? three : one
  if (id === 10) return [s.list.length === 4, three, two && !!s.custom][r]
  if (id > 10) return id === 12 && r === 2 ? three : two
  if ((id === 8 && r === 2) || (id === 9 && r === 2)) return three
  return (id === 5 && r === 2) ||
    (id === 6 && r > 0) ||
    (id === 8 && r === 1) ||
    (id === 9 && r === 1)
    ? two
    : one
}
function tell(t, kind = 'tip') {
  tone = kind
  say = t
}
function move(k, a, b) {
  switch (k) {
    case 'cols':
    case 'rows':
      s[k] += a
      break
    case 'sound':
      s.sound = s.picks[0] === 1
      tell(s.sound ? msg.soundOk : msg.soundOff, s.sound ? 'tip' : 'oops')
      if (!s.sound) error = 'p0'
      break
    case 'pick':
      if (id === 3 && r === 1 && a === 0 && b !== 1) s.sound = false
      if (id === 6 && r === 2 && a === 1) s.custom = ''
      s.picks[a] = b
      break
    case 'select':
      s.focus = a
      break
    case 'field':
      if (s.focus < 0) return tell(fichas[id][2], 'info')
      s.picks = s.picks.map((n) => (n === s.focus ? -1 : n))
      s.picks[a] = s.focus
      s.focus = -1
      break
    case 'add':
      s.list = toggle(s.list, a)
      break
    case 'remove':
      s.list.splice(a, 1)
      break
    case 'cell':
      if (id === 1) s.focus = a
      else if (a === s.list.at(-1)) s.list.pop()
      else if (a === route[s.list.length + 1]) s.list.push(a)
      else {
        tell(msg.lost, 'oops')
        error = a
      }
      break
    case 'bit':
      s.bits = s.bits.slice(0, a) + (s.bits[a] === '1' ? '0' : '1') + s.bits.slice(a + 1)
      break
    case 'arrow':
      s.list.push(a)
      break
    case 'undo':
      s.list.pop()
      break
    case 'page':
      s.page = a
      if (!s.seen.includes(a)) s.seen.push(a)
      if (data.auto) speak(...sources[id][r][a].slice(2))
      break
    case 'net':
      s.net = !s.net
      s.tests = [-1, -1]
      break
    case 'test':
      s.tests[a] = a === 1 ? (s.current ? 2 : 1) : s.net ? 2 : 0
      break
    case 'update':
      if (!s.net) tell(msg.offline, 'oops')
      else {
        s.current = true
        s.tests[1] = -1
      }
      break
  }
}
function check() {
  if (animated()) return simulate()
  const [a, b, c] = s.picks
  const expect = (answers, hints) => {
    const x = answers.findIndex((v, i) => v !== s.picks[i])
    return x < 0 ? win() : fail(Array.isArray(hints) ? hints[x] : hints, 'p' + x)
  }
  if (s.seen.length < (sources[id]?.[r]?.length ?? 0)) return feedback(msg.read, 'info')
  switch (id) {
    case 1:
      if (!r) return expect([2, 1, 0], msg.record)
      if (s.focus !== 3) return fail(msg.matrix, s.focus)
      if (!s.achou) {
        s.achou = true
        error = -1
        feedback(msg.found, 'yes', false)
        if (data.auto) speak(msg.found, msg.path)
        return
      }
      return expect([0], a === 2 ? msg.direto : msg.graph)
    case 3:
      if (!r) return expect([1, 2, 0], msg.team)
      if (a !== 1) return fail(msg.before, 'p0')
      if (!s.sound) return fail(msg.testSound, 'sound')
      return expect([1, 1], [msg.before, b === 2 ? msg.tarde : msg.after])
    case 4:
      if (!r) {
        if (soma() !== 10) return fail(msg.bits[soma()], 'luz')
      }
      return win()
    case 5:
      return expect([[1], [0], [1, 0]][r], [msg.date, msg.independent, msg.unclear][r])
    case 6:
      if (r === 2) return win()
      return !r ? expect([0], msg.past) : expect([1, 0], msg.shift)
    case 7:
      if (r === 2) return expect([2, 0, 1], msg.ferramenta)
      if (r) {
        if (s.net) return feedback(msg.net, 'info')
        if (!s.current) return fail(msg.old)
        if (s.tests[0] !== 0) return feedback(msg.testBoth, 'info')
        if (s.tests[1] !== 2) return feedback(msg.testSaved, 'info')
        return expect([0], msg.why)
      }
      if (s.tests.includes(-1)) return feedback(msg.testBoth, 'info')
      return expect([0], msg.live)
    case 8:
      if (r !== 2) return r ? expect([0, 1], msg.time) : expect([1], msg.ramp)
      if (a !== 1) return fail(msg.guideEntry, 'p0')
      if (b !== 0) return fail(msg.guideTime, 'p1')
      return win()
    case 9:
      return !r
        ? expect([1], msg.law)
        : r === 1
          ? expect([1, 0], msg.image)
          : expect([1, 0, 1], [msg.guidePicture, msg.guideCredit, msg.guidePublic])
    case 10:
      return expect([1, 2, 0], msg.quadro)
    case 11: {
      const [erro, porque] = msg.ajuda[r]
      return expect(
        [
          [1, 1],
          [2, 0],
          [0, 2],
        ][r],
        [r === 1 ? erro : erro[a], porque],
      )
    }
    case 12:
      return expect(
        [
          [1, 2],
          [0, 1],
          [1, 2, 0],
        ][r],
        msg.visita[r],
      )
  }
}
async function simulate(replay = false) {
  if (id === 10 && r === 2) return assistir(replay)
  const token = ++gen
  busy = true
  s.phase = 0
  error = -1
  feedback(msg.veja[id] ?? msg.run, '', false)
  const [a, b] = s.picks
  let reason = null,
    mark = -1,
    count = 0
  if (!id) {
    const h = r + 1,
      w = r === 2 ? 4 : 3,
      width = r === 2 ? (a === 0 ? w : 3) : s.cols
    count = Math.min(w, width)
    if (width !== w) {
      reason = width > w ? msg.wide : r === 2 ? msg.edge : msg.short
      mark = r === 2 ? 'p0' : 'cols'
    } else if (r === 1 && a !== 1 && s.rows > 1) {
      reason = msg.back
      mark = 'p0'
    } else {
      count = w * Math.min(h, s.rows)
      if (s.rows !== h) {
        reason = msg.rows
        mark = 'rows'
      }
    }
  } else if (id === 2 && r) {
    count = r === 1 && a ? 1 : 3
    if (count === 1) {
      reason = msg.loop
      mark = 'p0'
    } else if ((r === 1 && b !== 1) || (r === 2 && a !== 1)) {
      reason = r === 1 ? (b === 2 ? msg.esperar : msg.tryGate) : msg.gate
      mark = r === 1 ? 'p1' : 'p0'
    } else if (r === 2 && b !== 0) {
      reason = msg.guess
      mark = 'p1'
    }
  } else {
    const expected = id === 4 ? message : ordem()[1]
    const n = s.list.findIndex((v, i) => v !== expected[i])
    count = n < 0 ? expected.length : n
    if (n >= 0) {
      reason = id === 4 ? msg.route : msg.ordem[id][n][s.list[n]]
      mark = id === 4 ? 'a' + n : n
    }
  }
  for (let i = 1; i <= count; i++) {
    await new Promise((res) =>
      setTimeout(
        res,
        matchMedia('(prefers-reduced-motion: reduce)').matches ? 55 : !id ? 220 : 435,
      ),
    )
    if (token !== gen) return
    s.phase = i
    render()
  }
  busy = false
  if (reason) return fail(reason, mark)
  if (replay) return feedback(row()[3], 'yes', false)
  win()
}
map()
