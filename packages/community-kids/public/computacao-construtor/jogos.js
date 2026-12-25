// Documento isolado da Feira. O Kids fornece os recursos e a porta privada.
const {
  title,
  label,
  games,
  evidence,
  asks,
  msg,
  steps,
  parts,
  tasks,
  materials,
  predictions,
  readings,
} = roteiro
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
function banner(j) {
  let v = el(104, 109, 91, 10, '#22479617')
  const sprout = (x, y) =>
    g(
      x,
      y,
      1,
      shape(path('M0 0Q-29 -34 -10 -32Q1 -29 1 -15Q14 -40 20 -19Q22 -8 0 0', '#50ca8d'), 2.1),
    )
  v += sprout(36, 106) + sprout(181, 105)
  if (!j)
    v +=
      g(73, 18, 0.99, stand(flower, '#3987ff')) +
      g(24, 1, 1.15, stand()) +
      g(125, 74, 0.38, fruit) +
      g(148, 79, 0.31, fruit)
  if (j === 1)
    v +=
      g(74, 1, 1.15, screen) +
      shape(line('M56 66L35 106M56 66L79 106M56 66V108', navy, 6)) +
      g(10, 10, 0.89, lens) +
      g(108, 58, 0.53, chip)
  if (j === 2)
    v +=
      g(28, 11, 0.92, book, 'rotate(-14 50 50)') +
      g(68, 3, 1.16, notebook, 'rotate(8 50 50)') +
      g(121, 29, 0.9, pencil, 'rotate(31 50 50)')
  v += repeat(3, (i) =>
    g(
      [19, 172, 195][i],
      [47, 9, 42][i],
      i === 1 ? 0.83 : 0.5,
      shape(path('M0 -12Q1 -1 11 0Q1 1 0 12Q-1 1 -11 0Q-1 -1 0 -12', yellow), 2),
    ),
  )
  return svg('0 -6 212 130', v, 'banner')
}
const shoots = (n) =>
  svg(
    '0 0 408 105',
    repeat(10, (i) =>
      g(
        i * 40 + 5,
        0,
        1,
        shape(rect(1, 70, 35, 31, 6, '#e29a63') + rect(0, 64, 38, 9, 3, '#ffbd8c'), 2) +
          (i < n
            ? shape(
                line('M19 64q2 -20 0 -29', '#259260', 4) +
                  path('M19 41Q-2 41 0 21Q18 21 19 41M19 33Q18 8 39 9Q40 31 19 33', '#56d47c'),
                1.8,
              )
            : path('M10 64 Q17 52 25 64', '#6b3e2d')),
      ),
    ),
    'plants',
  )

const root = document.querySelector('main'),
  modal = document.querySelector('dialog'),
  scheme = ['#1959ef', '#07835d', '#7141d9'],
  groups = ['Organize a feira', 'Monte a cabine', 'Prepare o guia'],
  marks = ['layout-grid', 'list-ordered', 'cpu', 'scan-line', 'file-search', 'notebook-pen']
// A contagem vem exclusivamente da API. Rascunhos e capa ficam no dispositivo.
const localCover = initial.drafts.cover || {}
const themeIndex = (v) => ([0, 1, 2].includes(v) ? v : 0)
const data = {
  stars: [...initial.stars],
  last: initial.last,
  drafts: {},
  auto: initial.auto,
  manual: initial.stars[5] === 3,
  heading: localCover.heading,
  theme: themeIndex(localCover.theme),
  savedTheme: themeIndex(localCover.savedTheme),
  badge: localCover.badge,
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
function restore(d) {
  if (!d || typeof d !== 'object') return
  const value = fresh()
  for (const key of ['changed', 'helped']) value[key] = d[key] === true
  for (const [key, min, max] of [
    ['focus', -1, id === 0 ? 15 : 3],
    ['from', -1, 3],
    ['line', 1, 4],
    ['col', 1, 4],
    ['pos', 0, 15],
    ['guess', -1, 3],
    ['off', -1, 3],
    ['which', -1, 1],
    ['why', -1, 1],
    ['edit', 0, 3],
    ['theme', 0, 2],
    ['tab', 0, 1],
  ]) {
    if (Number.isInteger(d[key]) && d[key] >= min && d[key] <= max) value[key] = d[key]
  }
  if ([7, 11, 12].includes(value.pos)) return
  for (const [key, min, max, low, high] of [
    ['list', 3, 4, 0, 3],
    ['path', 0, 3, 0, 3],
    ['links', 4, 4, -1, 3],
    ['stamp', 4, 4, -1, 3],
    ['lines', 0, 4, 0, 4],
    ['proof', 0, 2, 0, 2],
  ]) {
    const v = d[key]
    if (
      !Array.isArray(v) ||
      v.length < min ||
      v.length > max ||
      !v.every((x) => Number.isInteger(x) && x >= low && x <= high)
    )
      return
    value[key] = v.slice()
  }
  return value
}
for (let i = 0; i < 6; i++) {
  const draft = initial.drafts[i]
  if (draft && draft.r === data.stars[i] && draft.r < 3 && draft.s) data.drafts[i] = draft
}
function save() {
  const { heading, theme, savedTheme, badge } = data
  port.postMessage({
    type: 'draft',
    drafts: { ...data.drafts, cover: { heading, theme, savedTheme, badge } },
    auto: data.auto,
    last: data.last,
  })
}

const total = () => data.stars.reduce((a, b) => a + b, 0),
  row = () => games[id].rounds[r],
  curr = () =>
    data.stars[data.last] < 3
      ? data.last
      : ([0, 1, 2, 3, 4, 5]
          .filter((i) => data.stars[i] < 3)
          .sort((a, b) => (data.drafts[b]?.at || 0) - (data.drafts[a]?.at || 0))[0] ?? -1)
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
  if (s.lab) return speak(say)
  if (id < 0)
    return speak(
      title,
      total() === 18 ? msg.end : total() ? msg.resume : msg.start,
      ...games.map((g) => g.title),
    )
  const options =
    id === 0 && r === 0
      ? [msg.firstCard]
      : id === 1
        ? !r && !s.changed
          ? [msg.seqA]
          : r === 1 && !s.changed
            ? [msg.seqB]
            : r === 2
              ? [msg.seqC]
              : s.list.map((i) => materials[i])
        : id === 4
          ? [
              ...(r === 0
                ? [readings[0]]
                : r === 1
                  ? readings.slice(0, 2)
                  : [...readings.slice(2), msg.proofB, msg.proofA]),
            ]
          : id === 3 && r
            ? predictions
            : id === 5
              ? steps.slice(r === 2 ? 3 : 0, r === 2 ? 5 : 3)
              : id === 2
                ? selectedParts().map((i) => tasks[i])
                : []
  if (s.won) return speak(...fala.ler(row()[1], say))
  speak(...fala.ler(row()[0], row()[1], options, fala.opcoes(root.querySelector('.arena')), say))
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
  root.className = 'map' + (data.manual ? ' hasGuide' : '')
  const resume = data.drafts[a] || data.stars[a]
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
    (data.manual ? tool('myGuide', 'Meu guia', 'book-open', 'myGuide') : '') +
    '<div class="tools"><div class="meter">' +
    star(true) +
    total() +
    ' / 18</div>' +
    tool('adult', 'Para o adulto', 'users', 'adult') +
    listenBtn() +
    '</div></header><div class="lanes" aria-label="Mapa da Feira das Invenções">' +
    groups
      .map(
        (t, j) =>
          '<section class="lane t' +
          j +
          '">' +
          banner(j) +
          '<div class="laneTitle"><small>PARTE 0' +
          (j + 1) +
          '</small><h2>' +
          t +
          '</h2></div><div class="trail">' +
          svg(
            '0 0 600 100',
            line('M0 49Q77 12 150 45T300 50T450 45T600 50', 'currentColor', 5),
            'road',
          ).replace('<svg ', '<svg preserveAspectRatio="none" ') +
          [2 * j, 2 * j + 1]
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
function fresh() {
  return {
    focus: -1,
    from: -1,
    pos: 1,
    line: [2, 1, 1][r],
    col: [3, 2, 2][r],
    list: [
      [0, 2, 3],
      [0, 3, 3, 2],
      [1, 3, 0, 2],
    ][r],
    changed: false,
    links: [-1, -1, -1, -1],
    path: [],
    off: -1,
    guess: -1,
    ran: false,
    phase: 0,
    proof: [],
    which: -1,
    why: -1,
    stamp: [-1, -1, -1, -1],
    lines: r ? [0, 1, 2] : [],
    edit: r === 2 ? 3 : 0,
    theme: data.theme,
    tab: r === 1 ? 1 : 0,
  }
}
function draft() {
  if (!s.won && data.stars[id] < 3) {
    data.last = id
    data.drafts[id] = { r, at: Date.now(), s: { ...s, ran: false, phase: 0 } }
    save()
  }
}
function enter(i) {
  id = i
  r = data.stars[i] % 3
  const d = data.drafts[id]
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
  if (keyboard) root.querySelector('h2').focus()
  if (data.auto) speak(row()[0], say)
}
function render() {
  const prev = document.activeElement?.dataset.go
  const game = games[id],
    done = s.won,
    again = done && id === 3 && !s.lab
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
      : btn(
          'check',
          id === 3 ? 'Testar' : 'Conferir',
          icon(id === 3 ? 'play' : 'check') + (id === 3 ? 'Testar' : 'Conferir'),
          'main',
          busy,
        )
  root.className = 'play game' + id + ' round' + r + (done ? ' won' : '')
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
    (s.lab ? 'Laboratório da cabine' : row()[0]) +
    '</h2><div class="arena">' +
    challenge() +
    '</div></section><footer>' +
    zappy(done ? 'celebrating' : tone ? 'thinking' : 'speaking') +
    '<p class="bubble ' +
    tone +
    '">' +
    fala.balao(s.lab ? msg.experiment : row()[1], say, tone) +
    '</p><div class="actions">' +
    (again
      ? r === 2
        ? tool('explore', 'Explorar', 'cpu', '', busy)
        : tool('again', 'Rever', 'rotate-ccw', '', busy)
      : '') +
    (done && id === 5 && r === 2 ? tool('file', 'Baixar guia', 'download') : '') +
    action +
    '</div></footer>'
  if (done || busy || pending)
    root.querySelectorAll('.stage button').forEach((b) => {
      if (busy || pending || (!b.matches('.coverHeading,.editDone') && !s.lab)) b.disabled = true
    })
  root.querySelectorAll('.cell').forEach((b, i) => {
    b.tabIndex = i === (s.focus < 0 ? 0 : s.focus) ? 0 : -1
  })
  if (!busy && keyboard && !prev && (done || tone === 'oops')) {
    const dest = s.lab
      ? root.querySelector('[data-go="off:' + Math.max(0, s.off) + '"]')
      : done
        ? root.querySelector('.main')
        : root.querySelector('.stage button:enabled')
    dest?.focus({ preventScroll: true })
  }
  if (keyboard && !busy && prev) {
    const focus =
      done && !s.lab
        ? root.querySelector('.main')
        : root.querySelector('[data-go="' + prev + '"]:enabled') ||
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
  feedback(fala.engano(id + '.' + r, t, row()[2], exemplo()), 'oops')
}
// Cada resposta deriva da jogada. O serviço valida o resultado com o manifesto.
function answer(i, j, state) {
  const parts = ['camera', 'cpu', 'disk', 'monitor']
  switch (i) {
    case 0:
      return !j
        ? 'cell-' + state.focus
        : (j === 2 ? 'cell' + state.pos + '-' : '') + 'row' + state.line + '-col' + state.col
    case 1:
      return state.list.map((n) => ['paper', 'tape', 'ink', 'pencils'][n])
    case 2:
      return state.links.filter((n) => n >= 0).map((n) => parts[n])
    case 3:
      return !j ? state.path.map((n) => parts[n]) : parts[state.off] + '-' + state.guess
    case 4:
      return !j
        ? 'proof' + [...state.proof].sort().join('')
        : 'source' + state.which + (j === 2 ? '-why' + state.why : '')
    case 5:
      return !j
        ? state.lines.map((n) => ['look', 'click', 'show'][n])
        : j === 1
          ? state.stamp.slice(0, 3).map((n) => ['camera', 'button', 'monitor'][n])
          : 'line' + state.lines[3] + '-' + ['camera', 'button', 'monitor', 'disk'][state.stamp[3]]
    default:
      throw Error('Jogo desconhecido')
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
      .replace('<html lang="pt-BR">', '<html lang="pt-BR" data-faixa="construtor">')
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
    start()
    feedback('O jogo mudou. Vamos refazer esta rodada?', 'oops')
  } else {
    feedback('Não consegui guardar a estrela. Vamos tentar de novo?', 'oops')
    if (keyboard) root.querySelector('[data-go=retry]').focus()
  }
}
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
  s.won = true
  data.stars[id] = Math.max(data.stars[id], r + 1)
  if (id === 5) {
    data.theme = s.theme
    if (r === 2) {
      data.manual = true
      data.savedTheme = s.theme
    }
  }
  delete data.drafts[id]
  save()
  feedback(row()[3], 'yes')
}
function info(adult) {
  silence()
  const n = curr()
  modal.className = adult ? 'adults' : 'prize'
  modal.innerHTML =
    btn('close', 'Fechar', icon('x'), 'close') +
    (adult
      ? '<small>' +
        label +
        '</small><h2>Feira das Invenções</h2><p>9 e 10 anos · 6 atividades · 18 rodadas</p>' +
        (initial.narracao
          ? '<label><input type="checkbox" id="voicePref" ' +
            (data.auto ? 'checked' : '') +
            '> Narrar cada rodada automaticamente</label><p>A criança pode consultar a dica e refazer a montagem. O botão Ouvir continua disponível.</p>'
          : '<p>As instruções e as dicas estão disponíveis em texto.</p>') +
        tool('bncc', 'Conferir habilidades e evidências da BNCC', 'book-open') +
        games
          .map(
            (a, i) =>
              '<details><summary>' +
              (i + 1) +
              '. ' +
              a.title +
              '</summary><b>' +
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
        '<p>' +
        (stored
          ? 'As estrelas ficam na conta. A capa do manual, os rascunhos e as preferências ficam neste navegador.'
          : 'As estrelas ficam na conta. A capa e os rascunhos duram até fechar a página.') +
        ' As páginas de pesquisa são fictícias. A cabine usa desenhos e não acessa a câmera.</p>' +
        (data.manual ? tool('file', 'Baixar manual', 'download') : '') +
        btn('close', 'Voltar ao mapa', 'Voltar ao mapa', 'main')
      : zappy('celebrating') +
        '<h2>' +
        (n === -1 ? 'Feira completa!' : 'Atividade concluída!') +
        '</h2>' +
        counter(3) +
        '<p>' +
        games[id].title +
        ' · ' +
        total() +
        ' de 18 estrelas</p><div class="ask"><strong>Desafio para explicar</strong><p>' +
        asks[id] +
        '</p>' +
        listenBtn() +
        '</div><div class="actions">' +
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
  if (k === 'listen') return listen()
  if (pending) {
    if (k === 'retry') return submit()
    if (k !== 'map') return
    pending = null
  }
  if (k === 'file') return download()
  if (k === 'cover' || k === 'myGuide') return editCover(k === 'myGuide')
  if (modal.open && modal.classList.contains('artEditor')) return editCommand(k, +a)
  silence()
  if (modal.open) {
    modal.close()
    if (k === 'close') {
      if (id >= 0) act('map')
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
  if (k === 'again' && s.won) return simulate(true)
  if (k === 'explore' && id === 3 && s.won && r === 2) {
    s.lab = true
    s.phase = 0
    s.off = -1
    s.ran = false
    feedback(msg.experiment)
    if (keyboard) root.querySelector('.switch').focus()
    return
  }
  if (s.lab && (k === 'off' || k === 'power')) {
    s.off = k === 'power' || s.off === +a ? -1 : +a
    return simulate(true)
  }
  if (s.won) return
  if (k === 'reset') return start({ helped: s.helped })
  if (k === 'hint') {
    s.helped = true
    draft()
    return feedback(row()[2])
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
  const prevList =
    id === 1 && ['insert', 'item', 'lift', 'undo'].includes(k)
      ? [...root.querySelectorAll('.item')].map((b, i) => [
          s.list[i],
          b.getBoundingClientRect().top,
        ])
      : null
  error = -1
  tone = ''
  say = row()[1]
  s.ran = false
  s.phase = 0
  move(k, +a, +b)
  draft()
  render()
  if (prevList && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
    const before = new Map(prevList)
    root.querySelectorAll('.item').forEach((el, i) => {
      const y = before.get(s.list[i])
      el.animate(
        [
          {
            transform:
              y == null
                ? 'scale(.89)'
                : 'translateY(' + (y - el.getBoundingClientRect().top) + 'px)',
            opacity: y == null ? 0.3 : 0.88,
          },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 210, easing: 'ease-out' },
      )
    })
  }
  if (data.auto && tone) speak(say)
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-go]')
  if (b && !b.disabled) act(b.dataset.go)
})
document.addEventListener('keydown', (e) => {
  keyboard = true
  if (modal.open) return
  if (e.key === 'Escape' && id >= 0) return act('map')
  if (e.target.matches('.cell') && e.key.startsWith('Arrow')) {
    const i = +e.target.dataset.go.split(':')[1],
      d = {
        ArrowRight: i % 4 === 3 ? 0 : 1,
        ArrowLeft: i % 4 === 0 ? 0 : -1,
        ArrowDown: i < 12 ? 4 : 0,
        ArrowUp: i > 3 ? -4 : 0,
      }[e.key]
    e.preventDefault()
    e.target.tabIndex = -1
    const b = root.querySelector('[data-go="cell:' + (i + d) + '"]')
    b.tabIndex = 0
    b.focus()
  }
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

const task = (t, body, cls = '') =>
  '<div class="controls ' +
  cls +
  '"><div class="toolHead"><strong>' +
  t +
  '</strong>' +
  btn('reset', 'Recomeçar a rodada', icon('rotate-ccw'), 'reset') +
  '</div>' +
  body +
  '</div>'
const note = (k, t) => '<div class="note">' + icon(k) + t + '</div>'
const cap = (k, t) => '<strong class="caption">' + icon(k) + t + '</strong>'
const option = (cmd, t, selected, k = '', top = '') =>
  choice(cmd, t, (top || icon(k || 'circle-check')) + '<span>' + t + '</span>', selected, 'opt')
const pos = (i) => [Math.floor(i / 4) + 1, (i % 4) + 1]
const booth = {
  F1: [fruit, 'Frutas'],
  F2: [fruit, 'Frutas'],
  L1: [book, 'Livros'],
  V1: [flower, 'Flores'],
}
function market() {
  const m =
    r === 0
      ? { 6: 'F1', 9: 'L1', 3: 'V1' }
      : r === 1
        ? { 2: 'F1', 14: 'L1', 8: 'V1' }
        : { 1: 'F2', 11: 'L1', 12: 'F1', 7: 'V1' }
  if (r === 2 && s.pos !== 1) {
    delete m[1]
    m[s.pos] = 'F2'
  }
  return m
}
function plant() {
  const m = market(),
    key = ['F1', 'L1', 'F2'][r],
    sel = r ? (s.focus >= 0 ? s.focus : r === 2 ? s.pos : -1) : s.focus
  const guide = tone === 'oops' && (!r || r === 1 || s.pos === 9),
    target = guide ? [6, 14, 9][r] : sel
  const [ln, cl] = pos(target)
  const head = (t, on) => '<b class="' + (on ? 'lit' : '') + '">' + t + '</b>'
  const grid =
    repeat(4, (i) => head(i + 1, cl === i + 1 && target >= 0)) +
    repeat(
      4,
      (i) =>
        head(i + 1, ln === i + 1) +
        repeat(4, (j) => {
          const n = i * 4 + j,
            k = m[n],
            t =
              'Linha ' +
              (i + 1) +
              ', coluna ' +
              (j + 1) +
              (k ? ', ' + booth[k][1] + ' ' + k : ' livre')
          return choice(
            'cell:' + n,
            t,
            k ? pic(booth[k][0]) + '<b>' + k + '</b>' : '<span></span>',
            sel === n,
            'cell ' +
              (error === n ? 'bad ' : '') +
              ((ln === i + 1 || cl === j + 1) && sel >= 0
                ? guide
                  ? 'guideCell '
                  : 'across '
                : '') +
              (k ? 'filled' : ''),
          )
        }),
    )
  function field(v, t, k) {
    const wrong = guide && r && v !== pos(target)[k]
    return (
      '<div class="coord' +
      (wrong ? ' fixField' : '') +
      '"><b>' +
      t +
      '</b><div>' +
      (r
        ? btn(
            'shift:' + k + ':-1',
            'Diminuir ' + t + ', valor ' + v,
            icon('minus'),
            'tiny',
            v === 1,
          )
        : '') +
      '<strong>' +
      v +
      '</strong>' +
      (r
        ? btn('shift:' + k + ':1', 'Aumentar ' + t + ', valor ' + v, icon('plus'), 'tiny', v === 4)
        : '') +
      '</div></div>'
    )
  }
  return (
    '<div class="area plant"><div class="gridMap"><b class="cross">' +
    icon('map-pin') +
    '</b>' +
    grid +
    '</div><div class="axes">Linhas à esquerda &nbsp; · &nbsp; Colunas no alto</div></div>' +
    task(
      'Ficha da banca',
      '<div class="identity">' +
        pic(stand(booth[key][0], key === 'L1' ? blue : red)) +
        '<strong>' +
        booth[key][1] +
        '</strong><b>' +
        key +
        '</b></div><div class="coords">' +
        field(s.line, 'Linha', 0) +
        field(s.col, 'Coluna', 1) +
        '</div>' +
        note(
          'map-pin',
          !r
            ? 'V1 fica na linha 1 e na coluna 4.'
            : r === 1
              ? s.focus === 14
                ? 'L1 · Confira os números em azul.'
                : 'Procure o código L1 na planta.'
              : 'Destino da F2 · Linha 3, coluna 2',
        ),
    )
  )
}
function queueView() {
  const codes = ['P1', 'F2', 'T3', 'L4']
  const rowList = s.list
    .map((v, i) =>
      choice(
        'item:' + i,
        'Posição ' + (i + 1) + ', ' + materials[v],
        '<b>' +
          (i + 1) +
          '</b>' +
          pic(stuff[v]) +
          '<span>' +
          materials[v] +
          '</span><small>' +
          codes[v] +
          '</small>' +
          (r === 1 ? icon('trash-2') : r ? icon('arrow-up-down') : ''),
        s.focus === i,
        'item material' +
          v +
          ' ' +
          (error === i ? 'bad' : '') +
          (r === 1 && s.changed && s.list.indexOf(v) !== s.list.lastIndexOf(v) && tone === 'oops'
            ? ' bad'
            : ''),
        !r || (r === 1 && s.changed),
      ),
    )
    .join('')
  return (
    '<section class="area order">' +
    cap('list-ordered', 'Fila de materiais · ' + s.list.length) +
    '<div class="queue">' +
    rowList +
    '</div></section>' +
    task(
      r === 2 ? 'Encomenda' : r ? 'Retirar uma cópia' : 'Inserir a fita',
      !r
        ? '<div class="material">' +
            pic(stuff[1]) +
            'Fita · F2</div><div class="positions">' +
            ['Antes do papel', 'Depois do papel', 'Depois da tinta', 'No fim']
              .map((t, i) => option('insert:' + i, t, s.focus === i, 'plus'))
              .join('') +
            '</div>'
        : r === 1
          ? note('search', 'Códigos iguais indicam a mesma caixa.') +
            tool('undo', 'Desfazer retirada', 'undo-2', '', !s.changed)
          : '<div class="sequence">' +
            [2, 0, 3, 1]
              .map((v) => '<span>' + pic(stuff[v]) + materials[v] + '</span>')
              .join(icon('chevron-right')) +
            '</div><div class="pair">' +
            tool('lift:-1', 'Subir', 'arrow-up', '', s.focus === 0) +
            tool('lift:1', 'Descer', 'arrow-down', '', s.focus === 3) +
            '</div>',
    )
  )
}
const selectedParts = () =>
  [
    [0, 3],
    [1, 2],
    [0, 1, 2, 3],
  ][r]
function components() {
  const keys = selectedParts()
  return (
    '<div class="area parts"><div class="device">' +
    keys
      .map((i, n) =>
        choice(
          'slot:' + i,
          tasks[i] + (s.links[i] >= 0 ? ', ' + parts[s.links[i]] : ', sem peça'),
          '<span class="num">' +
            (n + 1) +
            '</span><span>' +
            tasks[i] +
            '</span><span class="socket">' +
            (s.links[i] >= 0
              ? pic(partsArt[s.links[i]]) + '<b>' + parts[s.links[i]] + '</b>'
              : icon('plus')) +
            '</span>',
          s.from === i,
          'function ' + (error === i ? 'bad' : ''),
        ),
      )
      .join('') +
    '</div></div>' +
    task(
      'Escolha uma peça',
      '<div class="pieces">' +
        [3, 2, 0, 1]
          .filter((i) => keys.includes(i))
          .map((i) =>
            choice(
              'part:' + i,
              parts[i],
              pic(partsArt[i]) +
                '<span>' +
                parts[i] +
                '</span>' +
                (s.links.includes(i) ? '<small>' + icon('check') + '</small>' : ''),
              i === s.focus,
              'part',
            ),
          )
          .join('') +
        '</div>' +
        note(
          'mouse-pointer-click',
          s.from >= 0
            ? 'Qual peça faz esse trabalho?'
            : s.focus >= 0
              ? 'Onde colocar a peça?'
              : ready()
                ? 'Confira ou troque duas peças.'
                : 'Toque na peça e na função.',
        ),
    )
  )
}
const smallPart = (i, k = 'pic') => pic(partsArt[i], k)
function testRoom() {
  const view = s.off !== 0 && s.off !== 1 && s.off !== 3,
    stored = s.off !== 0 && s.off !== 1 && s.off !== 2,
    show = s.phase >= 3
  const screenArt =
    show && view
      ? screen + shape(rect(10, 16, 80, 48, 3, 'none'), 4, yellow)
      : screen + rect(9, 15, 82, 49, 3, navy) + line('M41 39H59', '#79b0d8', 4)
  const deviceArt = (i) => (i === 3 ? pic(screenArt) : smallPart(i))
  const switcher = (i) =>
    choice(
      'off:' + i,
      parts[i] +
        (s.off === i ? (!i ? ' desligada' : ' desligado') : !i ? ' ligada' : ' ligado') +
        (i === 3 && show ? (view ? ', com foto' : ', sem foto') : ''),
      deviceArt(i) +
        '<span>' +
        parts[i] +
        '</span><small>' +
        (s.off === i ? (!i ? 'Desligada' : 'Desligado') : !i ? 'Ligada' : 'Ligado') +
        '</small>',
      s.off === i,
      'switch ' +
        (s.phase >= [1, 2, 3, 3][i] && s.off !== i && s.off !== 0 && (i < 2 || s.off !== 1)
          ? 'active'
          : ''),
      !s.lab && (i === 0 || i === 3),
    )
  const path = !r
    ? '<div class="pipe">' +
      repeat(
        3,
        (i) =>
          (i ? icon('arrow-right') : '') +
          btn(
            'remove:' + i,
            s.path[i] != null ? 'Retirar ' + parts[s.path[i]] : 'Passo ' + (i + 1),
            s.path[i] != null
              ? deviceArt(s.path[i]) + '<span>' + parts[s.path[i]] + '</span>'
              : String(i + 1),
            'step ' + (s.phase > i ? 'active' : '') + (i === error ? ' bad' : ''),
            s.path[i] == null,
          ),
      ) +
      '</div>'
    : '<div class="circuit">' +
      switcher(0) +
      icon('arrow-right') +
      switcher(1) +
      svg(
        '0 0 38 120',
        line('M0 60H15V8H34M15 60V112H34M28 2L34 8L28 14M28 106L34 112L28 118', blue, 4),
        'branch',
      ) +
      '<div>' +
      switcher(3) +
      switcher(2) +
      '</div></div>'
  const report = !r
    ? note(
        'camera',
        s.ran
          ? s.won
            ? 'A imagem chegou à tela.'
            : 'Confira o caminho da foto.'
          : 'Toque em uma peça para colocar. Toque de novo para tirar.',
      )
    : '<div class="report">' +
      [view, stored]
        .map(
          (ok, i) =>
            '<div class="' +
            (show ? (ok ? 'yes' : 'oops') : '') +
            '">' +
            icon(i ? 'hard-drive' : 'monitor') +
            (i ? 'Disco' : 'Tela') +
            '<b>' +
            (show ? (ok ? (i ? 'Salvou' : 'Exibiu') : i ? 'Não salvou' : 'Sem foto') : '?') +
            '</b></div>',
        )
        .join('') +
      '</div>'
  const diagram = '<div class="area lab">' + path + report + '</div>'
  if (s.lab)
    return (
      diagram +
      '<div class="controls sand">' +
      cap('cpu', 'Teste livre') +
      note('hand', 'Desligue uma peça por vez. Veja o que muda na tela e no disco.') +
      tool('power', 'Ligar tudo', 'power', '', s.off < 0) +
      '</div>'
    )
  return (
    diagram +
    task(
      !r ? 'Peças da cabine' : 'Sua previsão',
      !r
        ? '<div class="pieces">' +
            [2, 3, 0, 1]
              .map((i) =>
                choice(
                  'push:' + i,
                  parts[i],
                  smallPart(i) + '<span>' + parts[i] + '</span>',
                  s.path.includes(i),
                  'part',
                  s.path.length === 3 && !s.path.includes(i),
                ),
              )
              .join('') +
            '</div>'
        : '<div class="predictions">' +
            predictions
              .map((t, i) => option('guess:' + i, t, s.guess === i, 'circle-help'))
              .join('') +
            '</div>',
    )
  )
}
function sources() {
  const source = (i) =>
    '<div class="page page' +
    i +
    '"><div class="url">' +
    icon('globe') +
    (i ? 'Mural da feira' : 'Diário da horta') +
    '<small>Simulação</small></div><div class="paperbody">' +
    (i
      ? '<strong>Todo feijão brota em dois dias!</strong>' +
        shoots(10) +
        '<p>“É sempre assim. Espalhe!”</p><small>Sem autor ou data · 920 curtidas</small>'
      : '<strong>Como brotaram os feijões?</strong>' +
        shoots(4) +
        '<p>Plantamos 10 feijões. Em dois dias, 4 brotaram.</p>' +
        (r
          ? '<small>Equipe Sementinha · 12 de maio</small>'
          : '<div class="evidence">' +
            [2, 1, 0]
              .map((n) => {
                const t = ['Equipe Sementinha', '12 de maio', '18 curtidas'][n]
                return choice(
                  'proof:' + n,
                  t,
                  icon(['users', 'calendar-days', 'star'][n]) + t,
                  s.proof.includes(n),
                  'proof' + (tone === 'oops' && n === 2 ? ' bad' : ''),
                )
              })
              .join('') +
            '</div>')) +
    '</div></div>'
  if (!r)
    return (
      '<div class="area">' +
      source(0) +
      '</div>' +
      task(
        'Marque na página',
        '<div class="tags">' +
          ['Autoria', 'Data']
            .map(
              (t, i) =>
                '<b class="' +
                (s.proof.includes(i) && tone === 'yes' ? 'yes' : '') +
                '">' +
                icon(['user-round', 'calendar-days'][i]) +
                t +
                '</b>',
            )
            .join('') +
          '</div>' +
          note('scan-search', s.proof.length + ' de 2 pistas marcadas'),
      )
    )
  if (r === 1)
    return (
      '<div class="area dual">' +
      source(0) +
      source(1) +
      '</div>' +
      task(
        'Qual relata o teste?',
        option('which:1', 'Mural da feira', s.which === 1, 'newspaper') +
          option('which:0', 'Diário da horta', s.which === 0, 'book-open'),
      )
    )
  return (
    '<div class="area compare">' +
    cap('file-search', 'Qual fonte ajuda a conferir?') +
    ['Blog da vila', 'Turma do Ipê']
      .map((t, i) =>
        choice(
          'which:' + i,
          readings[2 + i],
          '<div>' +
            icon(i ? 'book-open' : 'newspaper') +
            '<strong>' +
            t +
            '</strong><small>Simulação</small></div><p>' +
            (i
              ? 'Plantamos 10 feijões. No segundo dia, só 3 tinham brotado.'
              : 'Segundo o mural da feira, todo feijão brota em dois dias.') +
            '</p>',
          s.which === i,
          'source',
        ),
      )
      .join('') +
    '</div>' +
    task(
      'Por que consultar?',
      option('why:1', msg.proofB, s.why === 1, 'newspaper') +
        option('why:0', msg.proofA, s.why === 0, 'search'),
    )
  )
}
function manual() {
  const im = !s.won && s.tab === 1,
    items = r === 0 ? 3 : r === 1 ? 3 : 4
  const artFor = (i) => (r === 1 ? s.stamp[i] : i < 3 ? i : s.stamp[i])
  const rows = repeat(items, (i) => {
    const t = s.lines[i],
      p = artFor(i)
    return choice(
      'line:' + i,
      'Passo ' + (i + 1) + (t != null ? ' ' + steps[t] : ''),
      '<b>' +
        (i + 1) +
        '</b>' +
        (r
          ? '<span class="illustration">' + (p >= 0 ? pic(guideArt[p]) : icon('image')) + '</span>'
          : '') +
        '<span>' +
        (t != null ? steps[t] : 'Adicionar frase') +
        '</span>' +
        (!r && t != null ? icon('x') : ''),
      im && s.edit === i,
      'line ' + (error === i ? 'bad' : ''),
      (r === 2 && i < 3) || (r === 0 && t == null),
    )
  })
  const tabs =
    r === 2
      ? '<div class="pair">' +
        [0, 1]
          .map((i) =>
            choice(
              'tab:' + i,
              i ? 'Imagem' : 'Texto',
              icon(i ? 'image' : 'file-text') + (i ? 'Imagem' : 'Texto'),
              s.tab === i,
            ),
          )
          .join('') +
        '</div>'
      : ''
  const text =
    '<div class="sentences">' +
    (r ? [4, 3] : [2, 0, 1])
      .map((i) => option('write:' + i, steps[i], s.lines.includes(i), 'plus'))
      .join('') +
    '</div>'
  const images =
    '<div class="stickers">' +
    [3, 1, 0, 2]
      .map((i) =>
        choice(
          'stamp:' + i,
          ['Câmera', 'Botão', 'Monitor', 'Disco'][i] + ', passo ' + (s.edit + 1),
          pic(guideArt[i]),
          s.stamp[s.edit] === i,
          'sticker',
        ),
      )
      .join('') +
    '</div><div class="palette">Cor ' +
    scheme
      .map((c, i) =>
        choice(
          'theme:' + i,
          ['Azul', 'Verde', 'Roxo'][i],
          '<b style="background:' + c + '">' + (s.theme === i ? icon('check') : '') + '</b>',
          s.theme === i,
        ),
      )
      .join('') +
    '</div>'
  if (s.won && r === 2)
    return (
      '<div class="area paper" style="--theme:' +
      scheme[s.theme] +
      '">' +
      coverHeading() +
      rows +
      '</div><div class="controls finished">' +
      cap('badge-check', 'Guia da feira pronto!') +
      tool('cover', 'Personalizar capa', 'pencil-line', 'editDone') +
      note(
        'book-open',
        'Você pode abrir o guia pelo mapa e seguir as instruções sem olhar o modelo.',
      ) +
      '</div>'
    )
  return (
    '<div class="area paper" style="--theme:' +
    scheme[s.theme] +
    '">' +
    coverHeading() +
    rows +
    '</div>' +
    task(
      r === 2 ? 'Editar o guia' : r ? 'Editor de imagens' : 'Editor de texto',
      tabs +
        (im ? images : text) +
        (r === 1 ? note('image', 'Escolha a figura do passo ' + (s.edit + 1) + '.') : ''),
    )
  )
}
function challenge() {
  return [plant, queueView, components, testRoom, sources, manual][id]()
}
/** O que ainda falta fazer antes de conferir, com o nome da coisa. */
function falta() {
  switch (id) {
    case 0:
      return [
        'Falta tocar na casa da planta.',
        'Falta ajustar a ficha da banca.',
        'Falta mover a banca F2.',
      ][r]
    case 1:
      return [
        'Falta escolher o lugar da fita.',
        'Falta retirar uma das cópias.',
        'Falta mudar um material de lugar.',
      ][r]
    case 2:
      return ['Falta escolher a peça para:', tasks[selectedParts().find((i) => s.links[i] < 0)]]
    case 3:
      return !r
        ? 'Falta colocar uma peça no caminho da foto.'
        : s.off < 0
          ? 'Falta desligar uma peça.'
          : 'Falta escolher a sua previsão.'
    case 4:
      return !r
        ? s.proof.length
          ? 'Falta marcar mais uma pista na página.'
          : 'Falta marcar duas pistas na página.'
        : s.which < 0
          ? 'Falta escolher uma das páginas.'
          : 'Falta escolher o motivo.'
    case 5:
      return !r
        ? 'Falta escolher uma frase para o guia.'
        : r === 1
          ? ['Falta escolher a figura para:', steps[s.stamp.indexOf(-1)]]
          : s.lines.length < 4
            ? 'Falta escolher a frase do último passo.'
            : 'Falta escolher a figura do último passo.'
  }
}
function ready() {
  switch (id) {
    case 0:
      return !r ? s.focus >= 0 : r === 1 ? s.changed : s.pos !== 1
    case 1:
      return s.changed
    case 2:
      return selectedParts().every((i) => s.links[i] >= 0)
    case 3:
      return r ? s.off >= 0 && s.guess >= 0 : s.path.length === 3
    case 4:
      return !r ? s.proof.length === 2 : r === 1 ? s.which >= 0 : s.which >= 0 && s.why >= 0
    case 5:
      return !r
        ? s.lines.length === 3
        : r === 1
          ? s.stamp.slice(0, 3).every((v) => v >= 0)
          : s.lines.length === 4 && s.stamp[3] >= 0
  }
}
const infoText = (t, c = 'tip') => {
  say = t
  tone = c
}
function attach(i) {
  const old = s.links.indexOf(s.focus)
  if (old >= 0) s.links[old] = s.links[i]
  s.links[i] = s.focus
  s.focus = s.from = -1
}
function move(k, a, b) {
  if (k === 'cell') {
    if (r !== 2) {
      s.focus = a
      if (r === 1) infoText(a === 14 ? msg.locate : msg.find, a === 14 ? 'tip' : 'oops')
      return
    }
    const key = market()[a]
    if (key === 'F2') {
      s.focus = s.focus === a ? -1 : a
      if (s.focus >= 0) infoText(msg.dest)
      return
    }
    if (s.focus < 0) {
      infoText(msg.different, 'oops')
      return
    }
    if (key) {
      infoText(msg.occupied, 'oops')
      return
    }
    s.pos = a
    s.focus = -1
    infoText(msg.moved)
  }
  if (k === 'shift') {
    const field = a ? 'col' : 'line'
    s[field] += b
    s.changed = true
  }
  if (k === 'insert') {
    s.list = [0, 2, 3]
    s.list.splice(a, 0, 1)
    s.focus = a
    s.changed = true
  }
  if (k === 'item') {
    if (r === 1) {
      s.list.splice(a, 1)
      s.changed = true
    } else {
      s.focus = a
      infoText(msg.select)
    }
  }
  if (k === 'undo') {
    s.list = fresh().list
    s.changed = false
  }
  if (k === 'lift' && s.focus < 0) return infoText('Falta tocar no material que vai mudar.', 'info')
  if (k === 'lift') {
    const i = s.focus,
      j = i + a
    ;[s.list[i], s.list[j]] = [s.list[j], s.list[i]]
    s.focus = j
    s.changed = true
  }
  if (k === 'part') {
    s.focus = s.focus === a ? -1 : a
    if (s.from >= 0) attach(s.from)
    else if (s.focus >= 0) infoText(s.links.includes(a) && ready() ? msg.replace : msg.assign)
  }
  if (k === 'slot') {
    if (s.focus >= 0) attach(a)
    else {
      s.from = s.from === a ? -1 : a
      if (s.from >= 0 && ready()) infoText(msg.change)
    }
  }
  if (k === 'push') {
    if (s.path.includes(a)) s.path.splice(s.path.indexOf(a), 1)
    else s.path.push(a)
  }
  if (k === 'remove') s.path.splice(a, 1)
  if (k === 'off') {
    s.off = s.off === a ? -1 : a
    s.guess = -1
    if (s.off >= 0) infoText(msg.predict)
  }
  if (k === 'guess') s.guess = a
  if (k === 'proof') {
    if (s.proof.includes(a)) s.proof = s.proof.filter((n) => n !== a)
    else s.proof = [...s.proof.slice(-1), a]
  }
  if (k === 'which') s.which = a
  if (k === 'why') s.why = a
  if (k === 'line') {
    if (!r) s.lines.splice(a, 1)
    else {
      s.edit = a
      s.tab = 1
    }
  }
  if (k === 'tab') s.tab = a
  if (k === 'write') {
    if (!r) {
      if (s.lines.includes(a)) s.lines.splice(s.lines.indexOf(a), 1)
      else s.lines.push(a)
    } else {
      s.lines[3] = a
      s.tab = 1
      infoText(msg.picture)
    }
  }
  if (k === 'stamp') {
    s.stamp[s.edit] = a
    if (r === 1) {
      const n = s.stamp.slice(0, 3).indexOf(-1)
      if (n >= 0) s.edit = n
    }
  }
  if (k === 'theme') s.theme = a
}
function check() {
  switch (id) {
    case 0:
      if (!r) {
        if (s.focus !== 6) return fail(s.focus === 9 ? msg.swap : msg.cell, s.focus)
      } else {
        if (r === 2 && s.pos !== 9) return fail(msg.place, s.pos)
        const [line, col] = pos(r === 1 ? 14 : 9)
        if (s.line !== line || s.col !== col)
          return fail(
            s.line === col && s.col === line
              ? msg.swap
              : s.line === line
                ? msg.col
                : s.col === col
                  ? msg.line
                  : msg.record,
          )
      }
      break
    case 1: {
      const wanted = [
          [0, 1, 2, 3],
          [0, 3, 2],
          [2, 0, 3, 1],
        ][r],
        bad = s.list.findIndex((v, i) => v !== wanted[i])
      if (bad >= 0)
        return fail([msg.list, msg.duplicate, msg.priority][r], r === 1 ? -1 : r ? bad : s.focus)
      break
    }
    case 2: {
      const n = selectedParts().find((i) => s.links[i] !== i)
      if (n !== undefined) return fail(msg.piece, n)
      break
    }
    case 3:
      return simulate()
    case 4:
      if (!r && s.proof.includes(2)) return fail(msg.mark)
      if (r === 1 && s.which !== 0) return fail(msg.diary)
      if (r === 2 && s.which !== 1) return fail(msg.sourceCheck)
      if (r === 2 && s.why !== 0) return fail(msg.reason)
      break
    case 5:
      if (!r) {
        const n = s.lines.findIndex((x, i) => i !== x)
        if (n >= 0) return fail(msg.order, n)
      }
      if (r === 1) {
        const n = s.stamp.slice(0, 3).findIndex((x, i) => i !== x)
        if (n >= 0) {
          s.edit = n
          return fail(msg.match, n)
        }
      }
      if (r === 2 && s.lines[3] !== 3) {
        s.tab = 0
        return fail(msg.last, 3)
      }
      if (r === 2 && s.stamp[3] !== 3) {
        s.tab = 1
        return fail(msg.match, 3)
      }
  }
  win()
}
async function simulate(again = false) {
  if (!s.lab && r && s.off !== (r === 1 ? 2 : 1)) return fail(msg.unplug)
  const token = ++gen
  s.phase = 0
  s.ran = false
  busy = true
  feedback(msg.testing, '', false)
  for (let i = 1; i <= 3; i++) {
    await new Promise((done) => setTimeout(done, 490))
    if (token !== gen) return
    if (!r && s.path[i - 1] !== [0, 1, 3][i - 1]) {
      busy = false
      s.ran = true
      return fail(msg.route, i - 1)
    }
    s.phase = i
    render()
  }
  busy = false
  s.ran = true
  if (s.lab) {
    const result = [msg.noCam, msg.labCpu, msg.labDisk, msg.noScreen][s.off] || msg.allOn
    return feedback(result, 'yes')
  }
  if (again) return feedback(row()[3], 'yes', false)
  if (r && s.guess !== r) return fail(r === 1 ? msg.disk : msg.cpu)
  win()
}
const coverArt = [lens, flower, chip, fruit],
  defaultTitle = 'Como usar a cabine'
const cleanTitle = (v) =>
  String(v || '')
    .normalize('NFC')
    .replace(/[^\p{L}\p{N}\p{M} !?,.\-–&+()]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 24) || defaultTitle
const esc = (t) => t.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const coverNumber = (i) => (Number.isInteger(i) && i >= 0 && i < 4 ? i : 0)
const coverHeading = () =>
  btn(
    'cover',
    'Editar título e capa do guia',
    pic(coverArt[coverNumber(data.badge)]) +
      '<span>' +
      esc(cleanTitle(data.heading)) +
      '</span>' +
      icon('pencil-line'),
    'caption coverHeading',
  )
let coverDraft
function editCover(full) {
  silence()
  coverDraft = {
    full,
    heading: cleanTitle(data.heading),
    badge: coverNumber(data.badge),
    theme: full ? (data.savedTheme ?? data.theme) : s.theme,
  }
  modal.className = 'artEditor' + (full ? ' full' : '')
  modal.setAttribute('aria-label', 'Editar capa do manual')
  modal.innerHTML =
    btn('close', 'Fechar sem salvar', icon('x'), 'close') +
    '<h2>' +
    (full ? 'Meu guia da feira' : 'Crie a capa') +
    '</h2><div class="editGrid"><div class="sample"></div><div class="coverFields"><label for="headingInput">Título do guia</label><input id="headingInput" maxlength="24" autocomplete="off" placeholder="' +
    defaultTitle +
    '" aria-describedby="private"><small id="private">Use um título curto, sem dados pessoais.</small>' +
    '<strong>Ilustração</strong><div class="stickers">' +
    coverArt
      .map((a, i) =>
        choice(
          'badge:' + i,
          ['Câmera', 'Flor', 'Processador', 'Maçã'][i],
          pic(a),
          false,
          'sticker',
        ),
      )
      .join('') +
    '</div>' +
    '<strong>Cor da capa</strong><div class="palette">' +
    scheme
      .map((c, i) =>
        choice(
          'dye:' + i,
          ['Azul', 'Verde', 'Roxo'][i],
          '<b style="background:' + c + '">' + icon('check') + '</b>',
        ),
      )
      .join('') +
    '</div></div></div>' +
    '<div class="actions">' +
    (full ? tool('getCopy', 'Baixar guia', 'download') : '') +
    btn('apply', 'Salvar capa', icon('check') + 'Salvar capa', 'main') +
    '</div>'
  const input = modal.querySelector('input')
  input.value = coverDraft.heading
  input.oninput = () => {
    coverDraft.heading = cleanTitle(input.value)
    previewCover()
  }
  input.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing) editCommand('apply')
  }
  previewCover()
  modal.showModal()
  modal.scrollTop = 0
}
function previewCover() {
  const { full, heading, badge, theme } = coverDraft
  const c = scheme[theme]
  modal.querySelector('.sample').innerHTML = full
    ? makePoster(heading, badge, c)
    : '<div class="sampleHead" style="background:' +
      c +
      '"><span><small>FEIRA DAS INVENÇÕES</small><strong>' +
      esc(heading) +
      '</strong></span>' +
      pic(coverArt[badge]) +
      '</div>'
  for (const b of modal.querySelectorAll('.coverFields button')) {
    const active = ['badge:' + badge, 'dye:' + theme].includes(b.dataset.go)
    b.classList.toggle('on', active)
    b.setAttribute('aria-pressed', String(active))
  }
}
function editCommand(k, a) {
  if (k === 'close') {
    modal.close()
    return
  }
  if (k === 'badge' || k === 'dye') {
    coverDraft[k === 'badge' ? 'badge' : 'theme'] = a
    previewCover()
    return
  }
  if (k === 'getCopy') return download(coverDraft)
  if (k !== 'apply') return
  const { heading, badge, theme, full } = coverDraft
  data.heading = heading
  data.badge = badge
  data.theme = theme
  if (full || (s.won && r === 2)) data.savedTheme = theme
  modal.close()
  if (!full) {
    s.theme = theme
    draft()
    render()
    if (keyboard) root.querySelector('.coverHeading').focus()
  }
  save()
}
function makePoster(heading, badge, c) {
  const ctx = document.createElement('canvas').getContext('2d')
  ctx.font = 'bold 53px sans-serif'
  const size = Math.min(53, Math.floor((53 * 552) / Math.max(ctx.measureText(heading).width, 1)))
  const txt = (x, y, str, size, color = ink) =>
    '<text x="' +
    x +
    '" y="' +
    y +
    '" font-family="sans-serif" fill="' +
    color +
    '" font-size="' +
    size +
    '" font-weight="bold">' +
    str +
    '</text>'
  return svg(
    '0 0 900 1060',
    rect(0, 0, 900, 1060, 0, '#eef4ff') +
      rect(35, 35, 830, 990, 30, white) +
      rect(55, 55, 790, 174, 22, c) +
      txt(100, 115, 'FEIRA DAS INVENÇÕES', 25, white) +
      txt(100, 174, esc(heading), size, white) +
      g(679, 72, 1.4, coverArt[badge]) +
      steps
        .slice(0, 4)
        .map((t, i) =>
          g(
            55,
            249 + 186 * i,
            1,
            rect(0, 0, 790, 168, 22, '#eef4ff') +
              ball(62, 84, 34, c) +
              txt(51, 97, i + 1, 36, white) +
              g(120, 19, 1.29, guideArt[i]) +
              txt(273, 98, t, 35),
          ),
        )
        .join(''),
  )
}
async function download(custom) {
  const poster = makePoster(
    cleanTitle(custom?.heading ?? data.heading),
    coverNumber(custom?.badge ?? data.badge),
    scheme[custom?.theme ?? (id === 5 ? s.theme : (data.savedTheme ?? data.theme))],
  ).replace('<svg ', '<svg width="1800" height="2120" ')
  const img = new Image(),
    cn = document.createElement('canvas')
  try {
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(poster)
    await img.decode()
    cn.width = 1800
    cn.height = 2120
    cn.getContext('2d').drawImage(img, 0, 0)
    const png = await new Promise((done) => cn.toBlob(done, 'image/png'))
    if (!png) throw Error()
    port.postMessage({ type: 'manual', png })
  } catch {
    const message = document.createElement('p')
    message.role = 'alert'
    message.textContent = 'Não foi possível criar a imagem do guia. Tente novamente.'
    if (modal.open) modal.append(message)
    else if (id === 5) feedback(message.textContent, 'oops', false)
  }
}
map()
