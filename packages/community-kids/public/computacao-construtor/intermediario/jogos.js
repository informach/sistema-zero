// Oficina da Feira. O Kids fornece os recursos e a porta privada.
const { title, label, games, groups, lanes, marks, evidence, asks, msg } = roteiro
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
function banner(j) {
  const stuff = [
    g(7, 4, 1.08, belt) +
      g(98, 4, 1.08, belt) +
      g(22, 3, 0.87, parcel(0, 1)) +
      g(110, 11, 0.77, parcel(1, 0)),
    g(21, 4, 1.1, poster(2), 'rotate(-10 50 50)') +
      g(94, 21, 0.96, paint, 'rotate(12 50 50)') +
      g(137, 4, 0.66, pencil, 'rotate(34 50 50)'),
    g(21, 2, 1.06, screen) + g(101, 15, 0.97, printer) + g(66, 32, 0.8, chip),
  ]
  return svg(
    '0 -9 215 135',
    el(105, 110, 96, 8, '#d6e2f5') +
      stuff[j] +
      glint(181, 6) +
      glint(17, 30, 0.68) +
      glint(205, 77, 0.65),
    'banner',
  )
}
const bells = shape(
  ball(50, 80, 10, '#ff9442') +
    ball(50, 18, 8, '#ffb650') +
    path('M15 76 Q13 71 21 64 Q27 60 27 41 A23 23 0 0 1 73 41 Q73 60 79 64 Q87 71 85 76Z', yellow) +
    line('M39 42 Q39 34 47 31', white, 5) +
    line('M13 30 Q8 38 10 48 M87 30 Q92 38 90 48', blue, 4),
  4,
)

const root = document.querySelector('main'),
  modal = document.querySelector('dialog')
// Estrelas vêm da API. Rascunhos não podem indicar conclusão nem conter marcação livre.
const data = {
  stars: [...initial.stars],
  last: initial.last,
  drafts: {},
  auto: initial.auto,
  manual: initial.stars[6] === 3,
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
  const v = fresh()
  const int = (n, min, max) => Number.isInteger(n) && n >= min && n <= max
  for (const key of ['cut', 'opened', 'tested', 'net', 'access', 'copy', 'paper', 'helped'])
    v[key] = d[key] === true
  for (const [key, min, max] of [
    ['focus', -1, id === 9 ? (r ? 2 : 1) : id === 2 ? 3 : 8],
    ['media', -1, 3],
    ['left', 0, 2],
    ['remote', 0, 2],
    ['guess', -1, 3],
  ]) {
    if (!int(d[key], min, max)) return
    v[key] = d[key]
  }
  const listMax = id === 8 && r === 1 ? 2 : 3
  for (const [key, n, max] of [
    ['sel', 4, 3],
    ['list', listMax, listMax - 1],
    ['order', v.order.length, 3],
  ]) {
    const xs = d[key]
    if (
      !Array.isArray(xs) ||
      xs.length > n ||
      !xs.every((x) => int(x, 0, max)) ||
      new Set(xs).size !== xs.length
    )
      return
    if (key === 'order' && (xs.length !== n || xs.some((x) => !v.order.includes(x)))) return
    v[key] = xs.slice()
  }
  if (
    !Array.isArray(d.links) ||
    d.links.length > 6 ||
    !d.links.every((x) => ['AB', 'AC', 'AD', 'BC', 'BD', 'CD'].includes(x))
  )
    return
  if (!Array.isArray(d.picks) || d.picks.length !== 3 || !d.picks.every((x) => int(x, -1, 1)))
    return
  if (!Array.isArray(d.rgb) || d.rgb.length !== 3 || !d.rgb.every((x) => [0, 128, 255].includes(x)))
    return
  if (typeof d.bits !== 'string' || !/^[01]{9}$/.test(d.bits)) return
  if (id === 6 && r < 2 && v.tested && !(r ? [2, 3] : [0, 1]).includes(v.media)) return
  // Os números que a criança já pôs no lugar das letras.
  const letras = d.letras ?? []
  if (!Array.isArray(letras) || letras.length > 4 || !letras.every((x) => int(x, 65, 68))) return
  return { ...v, letras, picks: d.picks, rgb: d.rgb, links: d.links, bits: d.bits }
}
for (const i of games.keys()) {
  const draft = initial.drafts[i]
  if (draft && draft.r === data.stars[i] && draft.r < 3 && draft.s) data.drafts[i] = draft
}
function save() {
  port.postMessage({ type: 'draft', drafts: data.drafts, auto: data.auto, last: data.last })
}

const total = () => data.stars.reduce((a, b) => a + b, 0),
  row = () => games[id].rounds[r],
  after = (i) =>
    games.map((_, j) => (i + j + 1) % games.length).find((k) => data.stars[k] < 3) ?? -1,
  curr = () => (data.stars[data.last] < 3 ? data.last : after(data.last))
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
  if (s.won) return speak(...fala.ler(row()[1], say))
  speak(...fala.ler(row()[0], row()[1], fala.opcoes(root.querySelector('.arena')), say))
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
    '</div></header><div class="lanes" aria-label="Mapa da Oficina da Feira">' +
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
  if (!s.won && data.stars[id] < 3) {
    data.last = id
    data.drafts[id] = { r, at: Date.now(), s: { ...s, phase: 0 } }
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
    row()[0] +
    '</h2><div class="arena">' +
    challenge() +
    '</div></section><footer>' +
    zappy(done ? 'celebrating' : tone ? 'thinking' : 'speaking') +
    '<p class="bubble ' +
    tone +
    '">' +
    fala.balao(row()[1], say, tone) +
    '</p><div class="actions">' +
    (again
      ? tool(
          'again',
          id === 0 && r === 2 ? 'Outra fila' : 'Rever',
          id === 0 && r === 2 ? 'shuffle' : 'rotate-ccw',
          '',
          busy,
        )
      : '') +
    (done && id === 6 && r === 2 ? tool('file', 'Baixar ficha', 'download') : '') +
    action +
    '</div></footer>'
  if (done || busy || pending)
    root.querySelectorAll('.stage button').forEach((b) => {
      b.disabled = true
    })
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
  feedback(fala.engano(id + '.' + r, t, row()[2], exemplo()), 'oops')
}
// Os identificadores representam a montagem que o aluno testou, conforme o manifesto.
function answer(i, j, state) {
  const {
    sel,
    picks,
    links,
    bits,
    focus,
    rgb,
    media,
    left,
    remote,
    net,
    list,
    guess,
    cut,
    copy,
    paper,
    tested,
    letras,
  } = state
  const selected = () =>
    [...sel]
      .sort()
      .map((n) => 'abcd'[n])
      .join('')
  const rule = picks.slice(0, 2).join('')
  switch (i) {
    case 0:
      return !j
        ? 'box-' + selected()
        : j === 1
          ? 'run-' + picks.join('')
          : 'sensor-' + rule + '-' + guess
    case 1:
      return 'gate-' + (j === 2 ? rule : picks[0]) + '-' + selected()
    case 2:
      return !j
        ? 'roads-' + [...links].sort().join('').toLowerCase()
        : j === 1
          ? sel.map((n) => 'abcd'[n])
          : (cut ? 'cut-' : 'all-') + selected()
    case 3:
      return 'bits-' + bits
    case 4:
      return !j ? 'letras-' + letras.join('-') : 'pixel-' + focus + '-' + rgb.join('-')
    case 5:
      return 'plan-' + rule
    case 6:
      return j === 2 ? 'credit-' + rule : 'work-' + media
    case 7:
      return (net ? 'online-' : 'offline-') + left + '-' + remote
    case 8:
      if (j === 2) return !paper ? 'empty' : copy ? 'duplicate' : tested ? 'resume' : 'paused'
      return list.map((n) => (j ? ['poster', 'invite'] : ['app', 'os', 'printer'])[n])
    case 9:
      return j === 1
        ? list.map((n) => ['wait', 'release', 'record'][n])
        : 'match-' + (j ? picks.join('') : rule)
    case 10:
      return j ? 'bordado-' + picks.join('') : 'pontos-' + [6, 7, 8, 12][guess]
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
    start({ helped: s.helped })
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
  error = -1
  s.won = true
  data.stars[id] = Math.max(data.stars[id], r + 1)
  if (id === 6 && r === 2) data.manual = true
  delete data.drafts[id]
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
        '</small><h2>Oficina da Feira</h2><p>9 e 10 anos · ' +
        games.length +
        ' atividades · ' +
        games.length * 3 +
        ' rodadas</p>' +
        (initial.narracao
          ? '<label><input type="checkbox" id="voicePref" ' +
            (data.auto ? 'checked' : '') +
            '> Narrar cada rodada automaticamente</label>'
          : '') +
        '<p>As estrelas registram rodadas concluídas. Peça uma explicação para observar o que a criança compreendeu. A atividade 4 tem um desafio extra para duas pessoas no mesmo aparelho.</p>' +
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
        tool('duet', 'Desenho em código', 'users', 'duetLink') +
        '<p>' +
        (stored
          ? 'As estrelas ficam na conta. Os rascunhos e as preferências ficam neste navegador.'
          : 'As estrelas ficam na conta. Os rascunhos duram até fechar a página.') +
        ' A rede, a pesquisa e as permissões são simuladas. Os votos e desenhos ficam na atividade. Na esteira, a criança pode imaginar uma nova fila e prever a saída.</p>' +
        (data.manual ? tool('file', 'Baixar ficha do mural', 'download') : '') +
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
        (id === 3 ? tool('duet', 'Desenho em código', 'users', 'duetLink') : '') +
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
  if (studio) return duetAction(k, +a)
  if (k === 'duet') return beginStudio()
  if (k === 'listen') return listen()
  if (k === 'file') return download()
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
    if (id === 0 && r === 2) move('shuffle')
    return simulate(true)
  }
  if (s.won) return
  if (k === 'reset') return start({ helped: s.helped })
  if (k === 'hint') {
    s.helped = true
    draft()
    error = -1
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
  error = -1
  tone = ''
  say = row()[1]
  s.phase = 0
  move(k, +a, +b)
  draft()
  render()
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

let studio = null
const blank = '000000000'
function beginStudio() {
  const back = studio?.back ?? (modal.classList.contains('adults') ? 'adult' : 'prize')
  silence()
  studio = { back, step: 0, source: blank, copy: blank, checked: false }
  modal.className = 'duet'
  modal.setAttribute('aria-label', 'Desenho em código')
  if (!modal.open) modal.showModal()
  showDuet(true)
}
function showDuet(read = false) {
  const { step, source, copy, checked } = studio
  const prev = document.activeElement?.dataset.go
  const done = step === 2
  const text = done ? msg.pairWin : checked ? msg.pairAgain : step ? msg.pairRead : msg.pairMake
  const board = (code, isBits, edit) =>
    '<div class="miniPaper">' +
    join(
      [...code].map((bit, i) => {
        const paint = bit === '1' && !isBits
        const where = 'Linha ' + (1 + Math.floor(i / 3)) + ', coluna ' + ((i % 3) + 1)
        const bad = edit && checked && source[i] !== bit
        if (edit)
          return choice(
            'duetBit:' + i,
            where + (paint ? ', pintado' : ', vazio') + (bad ? ', conferir' : ''),
            '',
            paint,
            'miniCell' + (bad ? ' mismatch' : ''),
          )
        return (
          '<span role="img" aria-label="' +
          where +
          ', ' +
          (isBits ? bit : paint ? 'pintado' : 'vazio') +
          '" class="miniCell ' +
          (paint ? 'painted' : '') +
          '">' +
          (isBits ? bit : '') +
          '</span>'
        )
      }),
    ) +
    '</div>'
  modal.innerHTML =
    btn('duetBack', 'Voltar', icon('x'), 'close') +
    '<small>Oficina da Feira · Código</small><h2 tabindex="-1">' +
    ['Crie uma mensagem', 'Decifre o código', 'Mensagem recebida!'][step] +
    '</h2><p role="status">' +
    text +
    '</p><div class="workshop"><div><strong>' +
    (done ? 'Original' : step ? 'Sinais recebidos' : 'Seu desenho') +
    '</strong>' +
    (done
      ? board(source, false, false)
      : step
        ? board(source, true, false)
        : board(source, false, true)) +
    '</div><div><strong>' +
    (step ? 'Sua cópia' : 'Código gerado') +
    '</strong>' +
    (step ? board(copy, false, !done) : board(source, true, false)) +
    '</div></div><div class="duetKey">0 · vazio &nbsp;&nbsp; 1 · pintado</div><div class="actions">' +
    listenBtn() +
    tool(
      'duetNext',
      done ? 'Novo desenho' : step ? 'Conferir' : 'Esconder desenho',
      done ? 'repeat-2' : step ? 'check' : 'send',
      'main',
      !step && source === blank,
    ) +
    '</div>' +
    btn('duetBack', 'Voltar', 'Voltar', 'duetExit')
  if (read) {
    modal.scrollTop = 0
    if (data.auto) speak(text)
  }
  if (keyboard)
    (read ? modal.querySelector('h2') : modal.querySelector('[data-go="' + prev + '"]'))?.focus({
      preventScroll: true,
    })
}
function duetAction(k, a) {
  if (k === 'listen') {
    if (speaking) return silence()
    return speak(modal.querySelector('p').textContent)
  }
  silence()
  if (k === 'duetBack' || k === 'close') {
    const adult = studio.back === 'adult'
    studio = null
    modal.close()
    info(adult)
    if (adult) modal.querySelector('[data-go="duet"]')?.focus()
    return
  }
  if (k === 'duetBit') {
    const field = studio.step ? 'copy' : 'source',
      str = studio[field]
    studio[field] = str.slice(0, a) + (str[a] === '1' ? '0' : '1') + str.slice(a + 1)
    studio.checked = false
    showDuet()
  } else if (k === 'duetNext') {
    if (studio.step === 2) return beginStudio()
    if (!studio.step) studio.step = 1
    else if (studio.copy === studio.source) studio.step = 2
    else studio.checked = true
    showDuet(true)
  }
}

const join = (a) => a.join('')
const head = (k, t) => '<strong class="capx">' + icon(k) + t + '</strong>'
const note = (t, k = 'info') => '<div class="hintx">' + icon(k) + t + '</div>'
const art = (a, c = '') => '<div class="illustr ' + c + '">' + pic(a) + '</div>'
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
const pair = (k, t, labels) =>
  '<div class="question' +
  ((id === 5 || id === 6) && error === k ? ' bad' : '') +
  '">' +
  (t ? '<b>' + t + '</b>' : '') +
  '<div class="duo">' +
  join(labels.map((v, i) => choice('pick:' + k + ':' + i, v, v, s.picks[k] === i))) +
  '</div></div>'
const control = (cmd, txt, k, off = false) => tool(cmd, txt, k, 'work', off)
const lit = (arr, i) => arr.includes(i)
const eq = (a, b) => a.join(',') === b.join(',')
const toggle = (a, i) => (lit(a, i) ? a.filter((v) => v !== i) : [...a, i])
const labels = 'ABCD'
const digits = '101000101',
  sent = '101010101',
  palavra = 'CABA',
  pixel = '010111010'
const fresh = () => ({
  letras: [],
  sel: [],
  list: [],
  picks: [-1, -1, -1],
  phase: 0,
  focus: -1,
  cut: false,
  links: ['AB'],
  bits: id === 3 && r === 1 ? digits : id === 3 && r === 0 ? '100000000' : '000000000',
  opened: false,
  rgb: id === 4 && r === 2 ? [255, 255, 0] : [0, 0, 0],
  guess: -1,
  chosen: -1,
  tested: false,
  media: -1,
  net: r !== 2,
  left: r === 2 ? 2 : r,
  remote: r ? 1 : 0,
  access: false,
  copy: false,
  paper: false,
  order: r === 2 ? [1, 3, 0, 2] : [0, 2],
  ...(id === 10 && r === 2 ? { picks: [0, 0, 1], feito: [0, 0, 1] } : { feito: null }),
})
function take(i) {
  s.sel = toggle(s.sel, i)
}
function tell(v, kind = 'tip') {
  tone = kind
  say = v
}
function yesno(q, txt) {
  return (
    '<span class="flag ' + (q ? 'ok' : 'halt') + '">' + icon(q ? 'check' : 'x') + txt + '</span>'
  )
}
function tiles() {
  const [op, loop, out] = s.picks
  const needNot = r === 2
  const items = join(
    s.order.map((v, i) => {
      const heavy = v > 1,
        open = v % 2,
        on = needNot ? s.guess === v : lit(s.sel, v),
        active = s.phase === i + 1
      const follow =
        op === 0
          ? !heavy && (needNot && loop === 0 ? open : !open)
          : !heavy || (needNot && loop === 0 ? open : !open)
      const pass = r ? (r === 1 && out === 1 ? !follow : follow) : on
      const read = i < s.phase && !(r === 1 && loop === 0 && i > 0)
      const a = heavy ? 'Pesada' : 'Leve',
        b = open ? 'Aberta' : 'Fechada'
      return choice(
        'box:' + v,
        labels[v] + ', ' + a + ' e ' + b,
        '<i>' +
          labels[v] +
          '</i>' +
          pic(parcel(heavy, open)) +
          '<b>' +
          a +
          '</b><span>' +
          b +
          '</span>' +
          (read
            ? yesno(pass, pass ? 'Segue' : 'Rever')
            : !r
              ? '<small>' + (on ? 'Segue' : 'Rever') + '</small>'
              : ''),
        on,
        'crate ' + (active && busy ? 'pulse ' : '') + (v === error ? 'bad' : ''),
        r === 1,
      )
    }),
  )
  const scene =
    head(
      'package-check',
      needNot ? (s.won ? 'Resultado da fila' : 'Qual delas passa?') : 'Fila de caixas',
    ) +
    '<div class="beltPanel"><div class="cargo">' +
    items +
    '</div><div class="rollers ' +
    (busy ? 'running' : '') +
    '"></div></div>'
  if (!r)
    return layout(
      scene,
      'Para seguir',
      note('Leve e fechada', 'package-check') +
        '<div class="totals">' +
        yesno(true, 'Segue · ' + s.sel.length) +
        yesno(false, 'Rever · ' + (2 - s.sel.length)) +
        '</div>',
    )
  return layout(
    scene +
      (needNot
        ? s.won
          ? '<div class="stampLine confirmed">' +
            icon('check') +
            'Previsão · ' +
            labels[s.guess] +
            '</div>'
          : control('shuffle', 'Misturar a fila', 'shuffle')
        : ''),
    'Meu programa',
    r === 1
      ? pair(1, 'Repetir para', ['Só a primeira', 'Cada caixa']) +
          pair(0, 'Se for leve … fechada', ['E', 'OU']) +
          pair(2, 'Se a condição valer', ['Seguir', 'Revisar']) +
          '<small>Senão, usar a outra saída.</small>'
      : pair(1, 'O segundo sensor lê', ['Aberta', 'NÃO aberta']) +
          pair(0, 'Leve … ' + (loop === 1 ? 'NÃO aberta' : 'aberta'), ['E', 'OU']) +
          note('Para cada caixa, se a regra valer, seguir. Senão, revisar.', 'repeat-2'),
  )
}
const entry = [
  [1, 1],
  [1, 0],
  [0, 1],
  [0, 0],
]
function gates() {
  const cards = join(
    entry.map(([a, b], i) => {
      const expired = r === 2 && i === 0
      const t =
        [a ? 'Ingresso' : '', b ? 'Pulseira' : ''].filter(Boolean).join(' e ') || msg.noTicket
      return choice(
        'ticket:' + i,
        labels[i] +
          ', ' +
          t +
          (r === 2 ? ', ' + (expired ? msg.cardLate : msg.cardOk).toLowerCase() : ''),
        '<i>' +
          labels[i] +
          '</i><div>' +
          (a ? pic(ticket) : '') +
          (b ? pic(band) : '') +
          (!a && !b ? icon('circle-x') : '') +
          '</div><span>' +
          t +
          '</span>' +
          (r === 2
            ? '<small class="' +
              (expired ? 'red' : '') +
              '">' +
              (expired ? msg.cardLate : msg.cardOk) +
              '</small>'
            : ''),
        lit(s.sel, i),
        'passCard ' + (error === i ? 'bad' : ''),
      )
    }),
  )
  return layout(
    head('ticket', 'Toque em quem entra') + '<div class="tickets">' + cards + '</div>',
    r === 0 ? 'Oficina' : 'Pátio',
    pair(0, 'Ingresso … pulseira', ['E', 'OU']) +
      (r === 2
        ? pair(1, 'E também', ['Vencida', 'NÃO vencida'])
        : note([msg.gateAnd, msg.gateOr][s.picks[0]] || msg.gateAsk, 'ticket')) +
      '<div class="stampLine">Entrada · ' +
      (s.sel.map((i) => labels[i]).join(' + ') || 'Ninguém') +
      '</div>',
  )
}
const nodes = ['Escola', 'Biblioteca', 'Parque', 'Feira'],
  roads = ['AB', 'AC', 'BD', 'CD'],
  points = [
    [18, 21],
    [82, 21],
    [18, 79],
    [82, 79],
  ]
const edge = (i, j) => [labels[i], labels[j]].sort().join('')
function bridges() {
  const active = r
    ? roads.filter((u) => (r === 1 ? u !== 'BD' || !s.cut : u !== 'BD' && (u !== 'CD' || !s.cut)))
    : s.links
  const lines = active
    .map((u) => {
      const [a, b] = [...u].map((x) => points[labels.indexOf(x)]),
        d = 'M' + a.join(' ') + 'L' + b.join(' ')
      const walked = r === 1 && s.sel.slice(1).some((v, i) => edge(v, s.sel[i]) === u)
      if (walked)
        return (
          line(d, '#093e9f', 7) +
          line(d, '#4084ff', 5) +
          line(d, '#fff', 1.2).replace('<path', '<path stroke-dasharray="2 3"')
        )
      return (
        line(d, error === u ? '#b53611' : '#274877', 6) +
        line(d, error === u ? '#ff9961' : '#ffcf74', 4.5) +
        line(d, '#ad6815', 1).replace('<path', '<path stroke-dasharray="2 4"')
      )
    })
    .join('')
  const body =
    '<div class="town">' +
    svg(
      '0 0 100 100',
      path('M-4 41Q27 31 52 47T108 52V66Q78 78 46 61T-4 55Z', '#94d9ff') + lines,
      'roads',
    ).replace('<svg ', '<svg preserveAspectRatio="none" ') +
    join(
      nodes.map((n, i) =>
        choice(
          'town:' + i,
          labels[i] + ' ' + n,
          icon(['school', 'library', 'tree-pine', 'store'][i]) +
            '<b>' +
            labels[i] +
            ' · ' +
            n +
            '</b>',
          s.focus === i || lit(s.sel, i),
          'place p' + i + (typeof error === 'string' && error.includes(labels[i]) ? ' bad' : ''),
          r === 2 && !i,
        ),
      ),
    ) +
    '</div>'
  const marked = join(
    roads.map(
      (u) =>
        '<b class="' +
        (error === u ? 'bad' : active.includes(u) ? 'built' : '') +
        '">' +
        (active.includes(u) ? icon('check') : '') +
        u[0] +
        '–' +
        u[1] +
        '</b>',
    ),
  )
  return layout(
    body,
    !r ? 'Pontes do plano' : r === 1 ? 'Obras em B–D' : 'Obras em C–D',
    !r
      ? '<div class="plan">' +
          marked +
          '</div>' +
          note('Toque nos dois pontos de novo para retirar uma ponte.', 'waypoints')
      : control(
          'cut',
          s.cut ? 'Ponte retirada' : 'Retirar ' + (r === 1 ? 'B–D' : 'C–D'),
          'scissors',
          s.cut,
        ) +
          '<div class="stampLine">' +
          (r === 1 ? 'Rota · ' : 'Destinos · ') +
          (s.sel.map((v) => labels[v]).join(r === 1 ? ' → ' : ' + ') || '…') +
          '</div>' +
          (r === 1
            ? control('undo', 'Voltar um passo', 'undo-2', !s.sel.length)
            : note('A escola é o ponto de partida.', 'map-pin')),
  )
}
function matrix(str, mode, edit = false) {
  const mix = id === 4 && r > 0
  const circles = repeat(9, (i) => {
    const on = str[i] === '1',
      bit = mode === 'bit',
      color =
        mix && s.focus === i
          ? 'rgb(' + s.rgb + ')'
          : mix && r === 2 && i === 1
            ? '#ffff00'
            : on
              ? '#315de7'
              : '#fff'
    const a =
      'Linha ' +
      (1 + Math.floor(i / 3)) +
      ', coluna ' +
      ((i % 3) + 1) +
      ', ' +
      (bit
        ? str[i]
        : mix && s.focus === i
          ? 'RGB ' + s.rgb.join(', ')
          : mix && r === 2 && i === 1
            ? 'amarelo'
            : on
              ? 'pintado'
              : 'vazio')
    const inner = bit ? str[i] : '<b style="background:' + color + '"></b>'
    const axis =
      mix &&
      error >= 0 &&
      s.focus !== (r === 1 ? 1 : 4) &&
      (i % 3 === 1 || Math.floor(i / 3) === r - 1)
    const cl =
      'pixel ' +
      (!mix && s.focus === i && error === -1 && !s.won ? 'paired ' : '') +
      (axis ? 'guidePixel ' : '') +
      (bit && on ? 'high ' : '') +
      (error === i ? 'bad ' : '') +
      (mix && s.focus === i ? 'selected' : '')
    return (
      (i % 3 ? '' : '<i>' + (1 + i / 3) + '</i>') +
      (edit
        ? choice('bit:' + i, a, inner, mix ? s.focus === i : on, cl)
        : '<div role="img" aria-label="' + a + '" class="' + cl + '">' + inner + '</div>')
    )
  })
  return (
    '<div class="pixels">' +
    ['', '1', '2', '3'].map((t) => '<i>' + t + '</i>').join('') +
    circles +
    '</div>'
  )
}
function codes() {
  const transmit = id === 3 && r === 1
  if (transmit && !s.opened)
    return layout(
      art(disk) + head('file-image', 'desenho · versão 1'),
      'Arquivo guardado',
      control('openFile', 'Abrir arquivo', 'folder-open'),
    )
  const drawing = id === 3 && r < 2,
    grid = transmit ? s.bits : drawing ? digits : sent
  return layout(
    head(
      drawing ? 'image' : 'binary',
      drawing ? (transmit ? 'Prévia do envio' : 'Desenho original') : 'Sinais recebidos',
    ) +
      matrix(grid, drawing ? 'paint' : 'bit') +
      '<div class="legend"><b>0</b> vazio <b>1</b> pintado</div>',
    drawing ? 'Edite os sinais' : 'Desenhe aqui',
    matrix(s.bits, drawing ? 'bit' : 'paint', true) +
      (transmit
        ? '<small>Alterações · ' +
          [...digits].filter((v, i) => v !== s.bits[i]).length +
          ' de 9 sinais</small>'
        : ''),
  )
}
/** A tabela das letras, a palavra e o número que a criança põe no lugar de cada letra. */
function letras() {
  return layout(
    head('image', 'Tabela das letras').replace(icon('image'), icon('binary')) +
      '<div class="legend">' +
      join([...'ABCD'].map((l, i) => l + ' <b>' + (65 + i) + '</b> ')) +
      '</div><div class="track">' +
      join(
        [...palavra].map((l, i) =>
          btn(
            'tirar:' + i,
            'Letra ' +
              l +
              (s.letras[i] ? ', número ' + s.letras[i] + '. Tocar para tirar' : ', sem número'),
            l + '<b>' + (s.letras[i] || '?') + '</b>',
            'trackItem ' + (error === i ? 'bad' : ''),
            s.letras[i] == null,
          ),
        ),
      ) +
      '</div>',
    palavra + ' em números',
    join(
      [
        [66, 68],
        [65, 67],
      ].map(
        (dois) =>
          '<div class="duo">' +
          join(dois.map((n) => btn('letra:' + n, 'Número ' + n, String(n), 'work'))) +
          '</div>',
      ),
    ) + note('Toque em um número já colocado para tirar.', 'mouse-pointer-click'),
  )
}
function colors() {
  const target = r === 1 ? [255, 255, 0] : [255, 128, 0],
    hue = r === 1 ? 'Amarelo' : 'Laranja'
  return layout(
    head('palette', 'Meu ícone') +
      matrix(pixel, 'paint', true) +
      '<div class="legend">' +
      (s.focus < 0
        ? 'Escolha um pixel'
        : 'Linha ' + (1 + Math.floor(s.focus / 3)) + ' · coluna ' + (1 + (s.focus % 3))) +
      '</div>',
    'Misture as luzes',
    '<div class="recipe"><span style="background:rgb(' +
      target +
      ')"></span>' +
      hue +
      icon('arrow-left') +
      '<span style="background:rgb(' +
      s.rgb +
      ')"></span>' +
      s.rgb.join(' · ') +
      '</div>' +
      repeat(
        3,
        (i) =>
          '<div class="channel"><b>' +
          ['R', 'G', 'B'][i] +
          '</b>' +
          [0, 128, 255]
            .map((v) =>
              choice(
                'rgb:' + i + ':' + v,
                ['Vermelho', 'Verde', 'Azul'][i] + ' ' + v,
                String(v),
                s.rgb[i] === v,
              ),
            )
            .join('') +
          '</div>',
      ) +
      '<small>R vermelho · G verde · B azul</small>',
  )
}
function survey() {
  const [a, b] = s.picks
  const qs = [
    [
      'O que perguntar?',
      ['Nome e oficina', 'Só a oficina'],
      'Como participar?',
      ['Por escolha', 'É obrigatório'],
    ],
    [
      'Onde guardar?',
      ['Pasta protegida', 'Link público'],
      'Para quem enviar?',
      ['Escola toda', 'Só a equipe'],
    ],
    [
      'O que mostrar?',
      ['Totais por oficina', 'Lista de votos'],
      'Quando apagar?',
      ['Nunca', 'Após conferir'],
    ],
  ][r]
  const live = [
    ['Pergunta', 'Participação'],
    ['Pasta', 'Acesso'],
    ['Resultado', 'Descarte'],
  ][r]
  const effect = [
    [
      ['Nome + voto', 'Só o voto'],
      ['Pode recusar', 'Tem de votar'],
    ],
    [
      ['Com proteção', 'Exposta na rede'],
      ['Todos da escola', 'Só quem conta'],
    ],
    [
      ['Arte 8 · Música 6', '14 votos separados'],
      ['Guarda para sempre', 'Apaga após conferir'],
    ],
  ][r]
  const view =
    r === 2 && a === 0
      ? '<div class="chart">' +
        ['Arte', 'Música']
          .map((n, i) => '<div>' + n + '<i></i><b>' + (i ? 6 : 8) + '</b></div>')
          .join('') +
        '</div>'
      : art([notebook, chip, poster(2)][r])
  return layout(
    view +
      head(
        ['clipboard-check', 'folder-lock', 'users'][r],
        ['Cédula de votação', 'Pasta de votos', 'Aviso da turma'][r],
      ) +
      '<div class="record">' +
      [a, b]
        .map(
          (v, i) =>
            '<div>' +
            icon(
              v < 0
                ? 'circle-help'
                : [
                    [
                      ['user-round', 'clipboard-check'],
                      ['hand', 'lock'],
                    ],
                    [
                      ['folder-lock', 'globe'],
                      ['users', 'user-check'],
                    ],
                    [
                      ['list-ordered', 'file-text'],
                      ['lock', 'trash-2'],
                    ],
                  ][r][i][v],
            ) +
            live[i] +
            '<b>' +
            (v < 0 ? '…' : effect[i][v]) +
            '</b></div>',
        )
        .join('') +
      '</div>',
    'Meu plano',
    pair(0, qs[0], qs[1]) + pair(1, qs[2], qs[3]),
  )
}
const works = [
  ['Flor', 'Debinha', 'Recorte e exibição com crédito', flower],
  ['Maçã', 'Helena', 'Exibir sem recortar', fruit],
  ['Sinos', 'Júlio', 'Somente em casa', bells],
  ['Batida', 'Dedé', 'Tocar na feira com crédito', noteArt],
]
function mural() {
  const ids = r === 0 ? [1, 0] : r === 1 ? [2, 3] : [0, 3]
  const cards = ids
    .map((i) => {
      const [name, author, permission, v] = works[i]
      const content =
        pic(v) +
        '<div><strong>' +
        name +
        ' · ' +
        author +
        '</strong><span>' +
        permission +
        '</span></div>'
      return r === 2
        ? '<div class="license">' + content + '</div>'
        : choice(
            'work:' + i,
            name + ' por ' + author + '. ' + permission,
            content,
            s.media === i,
            'license ' + (error === i ? 'bad' : ''),
          )
    })
    .join('')
  return layout(
    head('badge-check', r === 2 ? 'Fichas das obras' : 'Acervo da feira') + cards,
    r === 2 ? 'Créditos' : r ? 'Teste de som' : 'Recorte do mural',
    r === 2
      ? pair(0, 'Flor · imagem recortada', ['Helena', 'Debinha']) +
          pair(1, 'Batida · som da feira', ['Dedé', 'Júlio'])
      : '<div class="samplebox ' +
          (s.tested ? (!r ? 'cropx' : 'soundx') : '') +
          '">' +
          (s.media < 0 ? icon(r ? 'music' : 'image') : pic(works[s.media][3])) +
          (r && s.tested ? '<b>♪ ♫ ♪</b>' : '') +
          '</div>' +
          control('sample', r ? 'Ouvir faixa' : 'Simular recorte', r ? 'volume-2' : 'scissors'),
  )
}
function storageView() {
  const side = (i, v) =>
    '<div class="copybox">' +
    head(i ? 'cloud' : 'monitor', i ? 'Servidor' : 'Computador') +
    (i && !s.net ? art(cloud, 'offline') : v ? art(poster(v)) : art(poster(1), 'pale')) +
    '<b class="version v' +
    (i && !s.net ? 0 : v) +
    '">' +
    (i && !s.net ? 'Sem acesso' : v ? 'Versão ' + v : i ? 'Sem cópia' : 'Rascunho') +
    '</b></div>'
  const action = !r
    ? control('store', 'Salvar aqui', 'save', s.left > 0) +
      control('upload', 'Copiar para o servidor', 'cloud-upload', !!s.remote)
    : r === 1
      ? !s.access
        ? '<div class="duo">' +
          control('access:0', 'Abrir local', 'monitor') +
          control('access:1', 'Abrir remota', 'cloud') +
          '</div>'
        : control('edit', 'Adicionar estrela', 'star', s.left === 2)
      : control(
          'copy:0',
          s.copy ? 'Cópia atualizada' : 'Computador → servidor',
          s.copy ? 'check' : 'cloud-upload',
          s.copy,
        ) + control('copy:1', 'Servidor → computador', 'cloud-download', s.copy)
  return layout(
    head('file-image', 'Cartaz da feira') +
      '<div class="copies">' +
      side(0, s.left) +
      side(1, s.remote) +
      '</div>',
    'Meus arquivos',
    choice(
      'net',
      'Rede ' + (s.net ? 'ligada' : 'desligada'),
      icon(s.net ? 'wifi' : 'wifi-off') + (s.net ? 'Rede ligada' : 'Rede desligada'),
      s.net,
      'network',
      !r || (r === 1 && s.left === 2) || (r === 2 && s.copy),
    ) + action,
  )
}
function sequence() {
  const v =
    id === 9
      ? ['Aguardar a vez', 'Foto libera', 'Vídeo usa']
      : !r
        ? ['Aplicativo', 'Sistema operacional', 'Impressora']
        : ['Cartaz', 'Convite']
  const icons =
    id === 9
      ? ['clock-3', 'camera', 'play']
      : !r
        ? ['palette', 'cpu', 'printer']
        : ['file-image', 'file-text']
  const order = v.length === 3 ? [2, 0, 1] : [1, 0]
  const stage =
    id === 9
      ? [lens, lens, lens, screen][s.phase]
      : !r
        ? [printer, paint, chip, printer][s.phase]
        : [printer, poster(2), notebook][s.phase]
  const text =
    id === 9
      ? ['Foto usa a câmera', 'Vídeo em espera', 'Câmera livre', 'Vídeo usa a câmera'][s.phase]
      : !r
        ? ['Pedido de impressão', 'Aplicativo pede', 'Sistema organiza', 'Impressora recebe'][
            s.phase
          ]
        : ['1º Desenho · 2º Texto', 'Imprimindo o cartaz', 'Imprimindo o convite'][s.phase]
  return layout(
    art(stage, busy ? 'pulse' : '') +
      head(id === 9 ? 'camera' : 'printer', text) +
      '<div class="track">' +
      v
        .map((_, i) =>
          btn(
            'remove:' + i,
            s.list[i] == null
              ? 'Passo ' + (i + 1) + ' vazio'
              : 'Remover passo ' + (i + 1) + ', ' + v[s.list[i]],
            s.list[i] == null
              ? String(i + 1)
              : icon(icons[s.list[i]]) + '<b>' + v[s.list[i]] + '</b>',
            'trackItem ' + (i < s.phase ? 'played ' : '') + (error === i ? 'bad' : ''),
            s.list[i] == null,
          ),
        )
        .join('') +
      '</div>',
    id === 9 ? 'Ordene a troca' : !r ? 'Monte o caminho' : 'Fila de impressão',
    join(
      order.map((i) =>
        choice('add:' + i, v[i], icon(icons[i]) + v[i], s.list.includes(i), 'stepBtn'),
      ),
    ) + note('Toque para colocar ou retirar um passo.', 'mouse-pointer-click'),
  )
}
function jam() {
  return layout(
    art(printer) +
      head('printer', s.tested && s.paper && !s.copy ? 'Convite impresso' : 'Fila do sistema') +
      '<div class="totals">' +
      yesno(s.paper, s.paper ? 'Com papel' : 'Sem papel') +
      yesno(!s.copy, s.copy ? '2 pedidos' : s.tested && s.paper ? 'Fila vazia' : '1 pedido') +
      '</div>',
    'Impressora',
    control('paper', 'Repor papel', 'file-text', s.paper) +
      control('resend', s.copy ? 'Cancelar cópia extra' : 'Pedir outra cópia', 'copy') +
      control('resume', 'Retomar', 'play', s.tested),
  )
}
function connect() {
  const arr =
    r === 0 ? ['Foto', 'Gravador'] : ['Criar a moldura', 'Permitir a câmera', 'Organizar a fila']
  const target = r === 0 ? ['Microfone', 'Câmera'] : ['Aplicativo', 'Sistema operacional']
  const chars = r === 0 ? ['camera', 'audio-lines'] : ['palette', 'camera', 'printer']
  return layout(
    head('cpu', !r ? 'Pedidos ao sistema' : 'Tarefas da cabine') +
      join(
        arr.map((v, i) =>
          choice(
            'select:' + i,
            v + (s.picks[i] >= 0 ? ', ' + target[s.picks[i]] : ''),
            icon(chars[i]) + '<span>' + v + '</span><b>' + (target[s.picks[i]] || '＋') + '</b>',
            s.focus === i,
            'wire ' + (error === i ? 'bad' : ''),
          ),
        ),
      ),
    !r ? 'Equipamentos' : 'Quem faz?',
    join(
      target.map((t, i) =>
        control('to:' + i, t, (!r ? ['mic', 'camera'] : ['panel-top', 'cpu'])[i]),
      ),
    ) + note('Escolha uma linha e depois o destino.', 'link'),
  )
}
// Bordado do robô: uma repetição dentro da outra. Cada ordem fica dentro (0) ou fora (1) da pequena.
const pontosDaFita = ['6 pontos', '7 pontos', '8 pontos', '12 pontos']
const voltas = [
  ['Repetir 2 vezes', 'Repetir 3 vezes'],
  ['Repetir 3 vezes', 'Repetir 2 vezes'],
  ['Repetir 3 vezes', 'Repetir 4 vezes'],
]
const ordens = [
  [],
  [
    ['Bolinha', 'circle-dot'],
    ['Triângulo', 'triangle'],
    ['Nova fileira', 'corner-down-left'],
  ],
  [
    ['Ponto', 'circle-dot'],
    ['Descer', 'arrow-down'],
    ['Voltar ao começo', 'arrow-left'],
  ],
]
/** Os pontos do bordado, na ordem em que a agulha passa: [coluna, fileira, desenho]. */
function bordar(rodada, lugar) {
  if (!rodada) return Array.from({ length: 8 }, (_, i) => [i, 0, i % 4 === 3 ? 'flor' : 'cruz'])
  const pontos = []
  let x = 0,
    y = 0
  const faz = (parte) =>
    lugar.forEach((onde, i) => {
      if (onde !== parte) return
      if (!i || (rodada === 1 && i === 1)) pontos.push([x++, y, i ? 'ponta' : 'bola'])
      else {
        if (rodada === 1 || i === 1) y++
        if (rodada === 1 || i === 2) x = 0
      }
    })
  repeat(3, () => {
    repeat(rodada === 1 ? 2 : 4, () => faz(0))
    faz(1)
  })
  return pontos
}
const agulha = {
  cruz: line('M7 7L17 17M17 7L7 17', red, 4),
  bola: ball(12, 12, 6.5, blue),
  ponta: path('M12 5L20 19H4Z', yellow, '#ec862f', 1.5),
  flor: ball(12, 7, 4, '#9566ef') + ball(7, 14, 4, '#9566ef') + ball(17, 14, 4, '#9566ef'),
}
function pano(pontos, colunas, fileiras) {
  const c = Math.max(colunas, ...pontos.map(([x]) => x + 1)),
    f = Math.max(fileiras, ...pontos.map(([, y]) => y + 1))
  return svg(
    '-3 -3 ' + (c * 24 + 6) + ' ' + (f * 24 + 6),
    rect(-2, -2, c * 24 + 4, f * 24 + 4, 5, '#c9b28a') +
      repeat(c * f, (i) =>
        rect((i % c) * 24 + 1, Math.floor(i / c) * 24 + 1, 22, 22, 3, '#fff7e4'),
      ) +
      join(pontos.map(([x, y, t]) => g(x * 24, y * 24, 1, agulha[t]))),
    'pic',
  )
}
function embroidery() {
  const [fora, dentro] = voltas[r]
  const feitos = !r ? (s.won || busy ? bordar(0) : []) : s.feito ? bordar(r, s.feito) : []
  const mostra = busy ? feitos.slice(0, s.phase) : feitos
  const tecido = (pontos, c, f) => '<div class="illustr">' + pano(pontos, c, f) + '</div>'
  const chip = (nome, k) => '<div class="legend">' + icon(k) + nome + '</div>'
  const bloco = (nome, conteudo) =>
    '<div class="question"><b>' + nome + '</b>' + conteudo + '</div>'
  // Um toque leva a ordem solta para dentro. Os outros trocam entre dentro e fora.
  const parte = (n) =>
    '<div class="duo">' +
    (join(
      ordens[r].map(([nome, k], i) =>
        s.picks[i] !== n
          ? ''
          : btn(
              'pick:' + i + ':' + (n ? 0 : 1),
              nome + ', ' + (['dentro', 'fora'][n] ?? 'ainda sem lugar no programa'),
              icon(k) + nome,
              error === i ? 'bad' : '',
            ),
      ),
    ) || chip('…', 'repeat-2')) +
    '</div>'
  if (!r)
    return layout(
      head('scissors', 'Fita do robô') +
        tecido(mostra, 14, 1) +
        bloco(fora, bloco(dentro, chip('1 cruz', 'x')) + chip('1 flor', 'flower-2')),
      'Sua previsão',
      '<div class="duo">' +
        join(
          pontosDaFita.map((n, i) =>
            choice('guess:' + i, n, n, s.guess === i, 'stepBtn ' + (error === i ? 'bad' : '')),
          ),
        ) +
        '</div>' +
        note('Cada cruz é um ponto. Cada flor também.', 'info'),
    )
  const quadro = (k, t, pontos, c, total) =>
    '<div class="copybox">' +
    head(k, t) +
    tecido(pontos, c, 3) +
    '<b class="version">' +
    total +
    '</b></div>'
  return layout(
    '<div class="copies">' +
      quadro('image', 'Pedido', bordar(r, [0, 1, 1]), 3, bordar(r, [0, 1, 1]).length + ' pontos') +
      quadro(
        'cpu',
        'O robô fez',
        mostra,
        r + 2,
        !mostra.length ? 'Pano vazio' : mostra.length + (mostra.length > 1 ? ' pontos' : ' ponto'),
      ) +
      '</div>',
    'Programa',
    (s.picks.includes(-1) ? bloco('Toque para pôr no programa', parte(-1)) : '') +
      bloco(fora, bloco(dentro, parte(0)) + parte(1)) +
      (s.picks.includes(-1) ? '' : note('Toque em uma ordem para mudar de lugar.', 'info')),
  )
}
function challenge() {
  return [
    tiles,
    gates,
    bridges,
    codes,
    r ? colors : letras,
    survey,
    mural,
    storageView,
    idlePrint,
    r === 1 ? sequence : connect,
    embroidery,
  ][id]()
}
function idlePrint() {
  return r === 2 ? jam() : sequence()
}
function animated() {
  return id === 0 || (id === 8 && r < 2) || (id === 9 && r === 1) || id === 10
}
function actionText() {
  return animated()
    ? 'Testar'
    : id === 3 && r === 0
      ? 'Guardar'
      : id === 3 && r === 1
        ? 'Enviar'
        : id === 6 && r === 2
          ? 'Publicar'
          : 'Conferir'
}
function actionIcon() {
  return animated() ? 'play' : id === 3 && r < 2 ? (r ? 'send' : 'save') : 'check'
}
/** O que ainda falta fazer antes de conferir, com o nome da coisa. */
function falta() {
  const vazia = (textos) => textos[s.picks.findIndex((v, i) => v < 0 && textos[i])]
  switch (id) {
    case 0:
      if (!r) return 'Falta tocar nas caixas que seguem.'
      if (s.picks[1] < 0)
        return r === 1
          ? 'Falta escolher quantas caixas testar.'
          : 'Falta escolher o que o segundo sensor lê.'
      if (s.picks[0] < 0) return 'Falta escolher entre E e OU.'
      return r === 1
        ? 'Falta escolher o que fazer com a caixa que combina.'
        : 'Falta tocar na caixa que você acha que passa.'
    case 1:
      if (s.picks[0] < 0) return 'Falta escolher entre E e OU.'
      if (r === 2 && s.picks[1] < 0) return 'Falta escolher se a ficha pode estar vencida.'
      return 'Falta marcar quem entra.'
    case 2:
      if (!r) return 'Falta criar uma ponte da lista.'
      if (!s.cut) return 'Falta retirar a ponte.'
      return r === 1 ? 'Falta traçar o caminho até a feira.' : 'Falta marcar um lugar do mapa.'
    case 3:
      return [
        'Falta completar os sinais do desenho.',
        'Falta abrir o arquivo.',
        'Falta pintar o desenho recebido.',
      ][r]
    case 4:
      return r ? 'Falta escolher um quadrado do ícone.' : msg.faltaLetra
    case 5:
      return vazia(
        [
          ['Falta escolher o que perguntar.', 'Falta escolher como a turma participa.'],
          ['Falta escolher onde guardar.', 'Falta escolher para quem enviar.'],
          ['Falta escolher o que mostrar.', 'Falta escolher quando apagar.'],
        ][r],
      )
    case 6:
      if (r === 2)
        return vazia(['Falta escolher quem fez a flor.', 'Falta escolher quem fez a batida.'])
      if (s.media < 0) return r ? 'Falta escolher uma faixa.' : 'Falta escolher uma figura.'
      return r ? 'Falta ouvir a faixa.' : 'Falta simular o recorte.'
    case 7:
      if (!r) return s.left ? 'Falta copiar para o servidor.' : 'Falta salvar no computador.'
      if (r === 2) return s.net ? 'Falta copiar a versão mais nova.' : 'Falta ligar a rede.'
      if (s.net) return 'Falta desligar a rede.'
      return s.access ? 'Falta acrescentar a estrela.' : 'Falta abrir uma das cópias.'
    case 8:
      if (r < 2)
        return r ? 'Falta colocar um pedido na fila.' : 'Falta colocar um passo no caminho.'
      if (!s.paper) return 'Falta repor o papel.'
      return s.copy ? 'Falta resolver o pedido repetido.' : 'Falta retomar o pedido.'
    case 9:
      if (r === 1) return 'Falta colocar um passo na troca.'
      return r
        ? [
            'Falta escolher quem faz:',
            ['Criar a moldura', 'Permitir a câmera', 'Organizar a fila'][s.picks.indexOf(-1)],
          ]
        : ['Falta ligar o aplicativo:', ['Foto', 'Gravador'][s.picks.indexOf(-1)]]
    case 10:
      return msg.bordadoFalta[r ? s.picks.indexOf(-1) + 1 : 0]
  }
}
function ready() {
  const [a, b, c] = s.picks,
    first = a >= 0,
    pair = first && b >= 0
  switch (id) {
    case 0:
      return !r ? s.sel.length > 0 : pair && (r === 2 ? s.guess >= 0 : c >= 0)
    case 1:
      return first && (r !== 2 || b >= 0) && s.sel.length > 0
    case 2:
      return !r ? s.links.length >= 2 : s.cut && s.sel.length > 0
    case 3:
      return r === 1 ? s.opened : s.bits !== (r ? '000000000' : '100000000')
    case 4:
      return !r ? s.letras.length === 4 : s.focus >= 0
    case 5:
      return pair
    case 6:
      return r === 2 ? pair : s.tested
    case 7:
      return !r ? !!s.remote : r === 1 ? s.left === 2 : s.copy
    case 8:
      return r === 2 ? s.tested && s.paper && !s.copy : s.list.length === (!r ? 3 : 2)
    case 9:
      return r === 1 ? s.list.length === 3 : pair && (!r || c >= 0)
    case 10:
      return r ? pair && c >= 0 : s.guess >= 0
  }
}
function move(k, a, b) {
  switch (k) {
    case 'pick':
      s.picks[a] = b
      break
    case 'box':
      if (r === 2) s.guess = s.guess === a ? -1 : a
      else take(a)
      break
    case 'guess':
      s.guess = a
      break
    case 'ticket':
      take(a)
      break
    case 'shuffle': {
      const prev = s.order.join()
      do {
        s.order = [...s.order]
        for (let i = 3; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1))
          ;[s.order[i], s.order[j]] = [s.order[j], s.order[i]]
        }
      } while (s.order.join() === prev)
      break
    }
    case 'town':
      if (r && !s.cut) return tell(falta(), 'info')
      if (!r) {
        if (s.focus < 0) {
          s.focus = a
          tell(msg.next)
        } else {
          if (s.focus !== a) s.links = toggle(s.links, edge(s.focus, a))
          s.focus = -1
        }
      } else if (r === 1) {
        const last = s.sel.at(-1)
        if (last === a) s.sel.pop()
        else if (last == null && a !== 0) tell(msg.start, 'oops')
        else if (last != null && !['AB', 'AC', 'CD'].includes(edge(last, a))) tell(msg.path, 'oops')
        else if (s.sel.includes(a)) s.sel = s.sel.slice(0, s.sel.indexOf(a) + 1)
        else s.sel.push(a)
      } else take(a)
      break
    case 'undo':
      s.sel.pop()
      break
    case 'cut':
      s.cut = true
      break
    case 'openFile':
      s.opened = true
      tell(msg.open)
      break
    case 'bit':
      s.focus = a
      if (!(id === 4 && r))
        s.bits = s.bits.slice(0, a) + (s.bits[a] === '1' ? '0' : '1') + s.bits.slice(a + 1)
      break
    case 'letra':
      if (s.letras.length === 4) return tell('Tire um número antes de colocar outro.', 'info')
      s.letras.push(a)
      break
    case 'tirar':
      s.letras.splice(a, 1)
      break
    case 'rgb':
      s.rgb[a] = b
      break
    case 'work':
      s.media = a
      s.tested = false
      break
    case 'sample':
      if (s.media < 0) return tell(falta(), 'info')
      s.tested = true
      if (r === 1) melody(s.media)
      break
    case 'store':
      s.left = 1
      break
    case 'upload':
      if (s.left) s.remote = 1
      else tell(msg.save, 'oops')
      break
    case 'net':
      s.net = !s.net
      s.access = false
      break
    case 'access':
      if (s.net) tell(msg.offline, 'oops')
      else if (a) tell(msg.net, 'oops')
      else s.access = true
      break
    case 'edit':
      s.left = 2
      tell(msg.edited)
      break
    case 'copy':
      if (!s.net) tell(msg.net, 'oops')
      else if (a) tell(msg.newest, 'oops')
      else {
        s.remote = 2
        s.copy = true
        tell(msg.local)
      }
      break
    case 'add':
      s.list = toggle(s.list, a)
      break
    case 'remove':
      s.list.splice(a, 1)
      break
    case 'paper':
      s.paper = true
      s.tested = false
      break
    case 'resend':
      s.copy = !s.copy
      s.tested = false
      break
    case 'resume':
      s.tested = true
      if (!s.paper || s.copy) {
        s.tested = false
        tell(s.copy ? msg.dupe : msg.print, 'oops')
      }
      break
    case 'select':
      s.focus = a
      break
    case 'to':
      if (s.focus < 0)
        return tell(r ? 'Falta tocar em uma tarefa.' : 'Falta tocar em um aplicativo.', 'info')
      s.picks[s.focus] = a
      s.focus = -1
      break
  }
}
function check() {
  if (animated()) return simulate()
  const [a, b] = s.picks
  let bad
  switch (id) {
    case 1:
      if (a !== Number(r !== 0)) return fail(msg.logic)
      if (r === 2 && b !== 1) return fail(msg.expiry)
      bad = entry.findIndex(
        (_, i) => s.sel.includes(i) !== (!r ? i === 0 : r === 1 ? i !== 3 : i === 1 || i === 2),
      )
      if (bad >= 0) return fail(r === 2 && bad === 0 ? msg.valid : msg.gate, bad)
      break
    case 2:
      if (!r) {
        const missing = roads.find((v) => !s.links.includes(v)),
          extra = s.links.find((v) => !roads.includes(v))
        if (missing || extra) return fail(extra ? msg.edge : msg.missing, extra || missing)
      } else if (r === 1 && !eq(s.sel, [0, 2, 3])) return fail(msg.endRoute)
      else if (r === 2 && !eq([...s.sel].sort(), [1, 2])) return fail(msg.isolated)
      break
    case 3:
    case 4:
      if (id === 4 && r) {
        if (s.focus !== (r === 1 ? 1 : 4)) return fail(msg.coord, s.focus)
        if (!eq(s.rgb, r === 1 ? [255, 255, 0] : [255, 128, 0])) return fail(msg.rgb)
      } else if (id === 4) {
        bad = [...palavra].findIndex((l, i) => l.charCodeAt(0) !== s.letras[i])
        if (bad >= 0) return fail(msg.letra[String.fromCharCode(s.letras[bad]) + palavra[bad]], bad)
      } else {
        bad = [...(r ? sent : digits)].findIndex((v, i) => s.bits[i] !== v)
        if (bad >= 0) return fail(r === 1 ? msg.old : msg.bits, bad)
      }
      break
    case 5:
      bad = [
        [1, 0],
        [0, 1],
        [0, 1],
      ][r].findIndex((v, i) => v !== s.picks[i])
      if (bad >= 0)
        return fail(
          [
            [msg.ident, msg.opt],
            [msg.privacy, msg.share],
            [msg.keep, msg.limits],
          ][r][bad],
          bad,
        )
      break
    case 6:
      if (r < 2 && s.media !== (r ? 3 : 0)) return fail(r ? msg.music : msg.license, s.media)
      if (r === 2 && (a !== 1 || b !== 0)) return fail(msg.credit, a !== 1 ? 0 : 1)
      break
    case 8:
      if (!s.paper || s.copy) return fail(s.copy ? msg.dupe : msg.print)
      break
    case 9:
      bad = (r ? [0, 1, 1] : [1, 0]).findIndex((v, i) => v !== s.picks[i])
      if (bad >= 0) return fail(msg.os, bad)
  }
  win()
}
async function bordadora(replay) {
  // A previsão errada não borda: o recado compara o número com o programa, sem mostrar o total.
  if (!r && s.guess !== 2) return fail(msg.bordado[0][s.guess], s.guess)
  const token = ++gen
  busy = true
  error = -1
  s.phase = 0
  s.feito = s.picks.slice()
  feedback(msg.test, '', false)
  const total = bordar(r, s.feito).length
  for (let i = 0; i < total; i++) {
    await new Promise((resolve) => setTimeout(resolve, 260))
    if (token !== gen) return
    s.phase = i + 1
    render()
  }
  busy = false
  const erro = r ? [0, 1, 1].findIndex((v, i) => v !== s.feito[i]) : -1
  if (erro >= 0) return fail(msg.bordado[r][erro], erro)
  if (replay) return feedback(row()[3], 'yes', false)
  win()
}
async function simulate(replay = false) {
  if (id === 10) return bordadora(replay)
  const token = ++gen
  busy = true
  s.phase = 0
  error = -1
  feedback(id === 0 ? msg.running : msg.test, '', false)
  const set = id === 0 ? s.order : s.list
  const [op, loop, out] = s.picks
  let fault = null
  for (let i = 0; i < set.length; i++) {
    await new Promise((resolve) => setTimeout(resolve, 540))
    if (token !== gen) return
    const v = set[i]
    if (id === 0) {
      if (r === 1 && loop === 0 && i > 0) {
        fault = [msg.one, v]
        break
      }
      const light = v < 2,
        closed = !(v % 2),
        second = r === 2 && !loop ? !closed : closed
      const rule = op === 0 ? light && second : light || second
      const pass = r ? (r === 1 && out === 1 ? !rule : rule) : s.sel.includes(v)
      if (pass !== (light && closed) && !fault)
        fault = [
          r === 1 && out === 1
            ? msg.route
            : r === 2 && !loop
              ? msg.not
              : r === 1
                ? msg.or
                : r === 2
                  ? s.guess === 0
                    ? msg.orOnly
                    : msg.orToo
                  : msg.rule,
          v,
        ]
    } else if (v !== i) {
      fault = [id === 9 ? msg.busy : r ? msg.ordered : msg.first[i][v], i]
      break
    }
    s.phase = i + 1
    render()
  }
  busy = false
  if (fault) return fail(...fault)
  if (id === 0 && r === 2 && s.guess !== 0) return fail(msg.guess, s.guess)
  if (replay) return feedback(row()[3], 'yes', false)
  win()
}
let ac
function melody(t) {
  try {
    ac = ac || new AudioContext()
    ac.resume()
    ;(t === 2 ? [660, 830, 988, 830] : [392, 294, 392, 523]).forEach((v, i) => {
      const o = ac.createOscillator(),
        g = ac.createGain(),
        time = ac.currentTime + i * 0.21
      o.type = t === 2 ? 'sine' : 'triangle'
      o.frequency.value = v
      g.gain.setValueAtTime(0.001, time)
      g.gain.exponentialRampToValueAtTime(0.11, time + 0.02)
      g.gain.exponentialRampToValueAtTime(0.001, time + 0.21)
      o.connect(g)
      g.connect(ac.destination)
      o.start(time)
      o.stop(time + 0.22)
    })
  } catch {}
}
async function download() {
  const txt = (x, y, t, size, color = ink) =>
    '<text x="' +
    x +
    '" y="' +
    y +
    '" font-family="sans-serif" font-weight="bold" font-size="' +
    size +
    '" fill="' +
    color +
    '">' +
    t +
    '</text>'
  const paint = svg(
    '0 0 800 860',
    rect(0, 0, 800, 860, 0, '#e9f2ff') +
      rect(38, 38, 724, 784, 36, white) +
      rect(58, 58, 684, 142, 25, blue) +
      txt(100, 114, 'OFICINA DA FEIRA', 24, white) +
      txt(100, 168, 'Créditos do mural', 46, white) +
      [0, 3]
        .map((v, i) =>
          g(
            70,
            233 + 222 * i,
            1,
            rect(0, 0, 660, 196, 22, '#edf6ff') +
              g(19, 30, 1.3, works[v][3]) +
              txt(162, 66, works[v][0] + ' · ' + works[v][1], 32) +
              txt(162, 112, i ? 'Som para a feira' : 'Imagem com recorte', 25) +
              txt(162, 150, works[v][2], 23),
          ),
        )
        .join('') +
      txt(90, 737, 'Fonte · Acervo da feira', 26) +
      txt(90, 778, 'Obras e permissões de uma atividade simulada.', 23),
  ).replace('<svg ', '<svg width="1600" height="1720" ')
  const im = new Image(),
    c = document.createElement('canvas')
  try {
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(paint)
    await im.decode()
    c.width = 1600
    c.height = 1720
    c.getContext('2d').drawImage(im, 0, 0)
    const png = await new Promise((done) => c.toBlob(done, 'image/png'))
    if (!png) throw Error()
    port.postMessage({ type: 'manual', png })
  } catch {
    const message = document.createElement('p')
    message.role = 'alert'
    message.textContent = 'Não foi possível criar a ficha. Tente novamente.'
    if (modal.open) modal.append(message)
    else if (id === 6) feedback(message.textContent, 'oops', false)
  }
}
map()
