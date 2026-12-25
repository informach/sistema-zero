// Missão Órbita · Inventor · Intermediário
const { title, label, games, evidence, msg, voicesChat, voiceCase } = roteiro
const rep = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
const icon = (k, cl = '') =>
  '<svg class="ic ' +
  cl +
  '" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.45" stroke-linecap="round" stroke-linejoin="round">' +
  icons[k] +
  '</svg>'
const svg = (box, v, cl = 'art') =>
  '<svg xmlns="http://www.w3.org/2000/svg" class="' +
  cl +
  '" viewBox="' +
  box +
  '" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">' +
  v +
  '</svg>'
const g = (x, y, z, v, a = 0) =>
  '<g transform="translate(' + x + ' ' + y + ') rotate(' + a + ') scale(' + z + ')">' + v + '</g>'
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
const dot = (x, y, r, c) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/>'
const path = (d, c = 'none', s = 'none', w = 0) =>
  '<path d="' + d + '" fill="' + c + '" stroke="' + s + '" stroke-width="' + w + '"/>'
const line = (d, c, w) => path(d, 'none', c, w)
const dark = '#1e2052',
  gold = '#ffc537',
  orange = '#ff643d',
  icy = '#7cefff',
  purple = '#8058fc',
  white = '#fff'
const text = (x, y, t, size = 22, c = white) =>
  '<text x="' +
  x +
  '" y="' +
  y +
  '" fill="' +
  c +
  '" font-size="' +
  size +
  '" font-weight="1000" font-family="Nunito, sans-serif">' +
  t +
  '</text>'
const spark = (x, y, z, c = gold) =>
  g(x, y, z, path('M0 -12 Q1 -2 10 0 Q2 0 0 12 Q-1 1 -10 0 Q-1 -2 0 -12', c))
const planet =
  dot(0, 0, 27, '#ff9655') +
  path('M-26 -6Q4 -2 19 -19A27 27 0 0 0 -26 -6', gold) +
  path('M-20 18Q13 16 27 -5A27 27 0 0 1 -20 18', '#ee5e6a') +
  line('M-25 1C-83 44 83 -4 24 -11', '#ffe290', 5)
const flag =
  line('M0 0V65', white, 4) +
  rep(12, (i) =>
    rect(
      (i % 4) * 9,
      Math.floor(i / 4) * 9,
      9.3,
      9.3,
      0,
      (i + Math.floor(i / 4)) % 2 ? white : dark,
    ),
  )
const wheel =
  dot(0, 0, 18, '#12183d') +
  dot(0, 0, 13, '#434873') +
  dot(0, 0, 9, white) +
  dot(0, 0, 5, '#6644d7') +
  rep(8, (i) => g(0, 0, 1, line('M0 -17V-15', '#707898', 2.8), 45 * i))
const car =
  path('M0 39L-31 37L-18 44L-42 48L-23 54L-28 59L7 56Z', gold) +
  path('M4 44L-19 47L-6 50L-17 52H3', orange) +
  line('M18 30L11 8', dark, 3) +
  dot(10, 7, 5, '#ffbd29') +
  path('M21 33Q27 -3 59 4Q74 6 89 34', icy, dark, 4) +
  path('M48 4L40 32M53 14L61 8M62 21L69 16', undefined, white, 4) +
  rect(0, 34, 18, 27, 5, dark) +
  path('M6 32L27 26H84L113 34L122 51L115 62H8Z', orange, dark, 4) +
  path('M8 35L32 29H82L107 36L83 39H9', gold) +
  path('M56 33L45 52H59L54 62L78 41H63L69 33', white) +
  rect(107, 40, 13, 8, 3, white) +
  g(26, 58, 1, wheel) +
  g(94, 58, 1, wheel)
const pad =
  path(
    'M4 25Q6 5 22 5H73Q87 4 90 25L97 57Q95 76 77 68L63 52H31L16 68Q-5 77 -3 54Z',
    purple,
    dark,
    4,
  ) +
  line('M16 28H36M26 18V38', white, 7) +
  dot(68, 32, 6, gold) +
  dot(80, 21, 6, '#ff80a5')
const talk = (body, c, other) =>
  path(
    other
      ? 'M5 5H88Q96 5 96 14V49Q96 57 88 57H80L87 76L58 57H5Q-2 57 -2 50V14Q-2 5 5 5Z'
      : 'M5 5H88Q96 5 96 14V49Q96 57 88 57H30L6 74L12 57H5Q-2 57 -2 50V14Q-2 5 5 5Z',
    c,
    dark,
    3,
  ) + body
const photo =
  rect(0, 0, 104, 80, 9, dark) +
  rect(4, 4, 96, 72, 7, white) +
  rect(10, 10, 84, 56, 3, '#6850bd') +
  dot(75, 26, 10, gold) +
  path('M10 55L37 28L61 52L73 42L94 61V66H10Z', icy) +
  path('M10 65L42 47L65 62L94 49V66H10Z', '#17b890')
const coin =
  dot(0, 0, 31, dark) +
  dot(0, 0, 27, '#ed8a00') +
  dot(-1, -3, 24, '#ffcb30') +
  dot(-1, -3, 19, '#f49402') +
  dot(-1, -1, 18, '#ffb616') +
  path('M-2 -17L3 -6L15 -4L6 4L8 15L-2 9L-12 15L-10 4L-18 -4L-6 -6Z', '#fff3a9') +
  line('M-23 -12Q-18 -23 -8 -24', white, 4)
const cell =
  rect(0, 0, 89, 47, 9, dark) +
  rect(4, 4, 81, 39, 5, white) +
  rect(87, 12, 9, 22, 3, dark) +
  rep(3, (i) => rect(9 + 25 * i, 9, 21, 29, 3, ['#22c19b', '#42d4a4', '#88e4bd'][i])) +
  path('M52 -6L23 24H43L34 52L65 19H45Z', gold, dark, 3)
const web =
  line('M8 30L50 5L99 35L64 70L8 30L50 5L64 70', dark, 6) +
  [
    [8, 30],
    [50, 5],
    [99, 35],
    [64, 70],
  ]
    .map(
      ([x, y], i) =>
        dot(x, y, 16, dark) +
        dot(x, y, 12, [icy, '#8197ff', gold, '#a484ff'][i]) +
        dot(x - 3, y - 4, 4, white),
    )
    .join('')
const folder =
  path('M0 74V9Q0 3 8 3H40L53 16H98Q106 16 106 25V79H0Z', '#ff9137', dark, 4) +
  g(16, 11, 0.7, photo, -9) +
  path('M0 80L10 40Q11 35 20 35H110Q117 35 114 44L108 73Q107 80 101 80Z', gold, dark, 4) +
  line('M26 47H53', white, 6)
const shield =
  path('M0 18Q28 15 44 1Q62 15 88 18Q91 74 44 91Q-2 72 0 18Z', '#16c7ab', dark, 4) +
  path('M44 9Q62 21 80 23Q78 66 44 82Z', '#009783') +
  line('M23 45L38 59L65 31', white, 9)
const emblems = [
  g(35, 32, 0.94, car, -6) + g(140, 39, 1, coin),
  g(
    20,
    31,
    0.92,
    rect(0, 0, 86, 61, 8, '#4775f6') +
      rect(5, 5, 76, 51, 6, white) +
      line('M17 18H68M17 32H50', '#7789d8', 6),
    -16,
  ) + g(70, 34, 0.97, cell, 8),
  g(32, 17, 1.12, web, -6),
  g(29, 18, 1.12, folder, -5),
  g(45, 6, 1.08, shield, 6) +
    g(
      119,
      64,
      0.82,
      rect(1, 0, 54, 43, 8, dark) +
        rect(4, 3, 48, 37, 8, gold) +
        dot(28, 18, 6, dark) +
        line('M28 18V30', dark, 6),
    ),
  g(15, 13, 0.95, talk(line('M15 21H74M15 34H46', white, 6), '#4299fc')) +
    g(79, 32, 0.94, talk(path('M48 47C8 26 39 4 48 23C58 4 89 26 48 47Z', white), '#fc477b', true)),
  g(
    92,
    56,
    1,
    dot(0, 0, 47, dark) +
      dot(0, 0, 43, '#4299fc') +
      line('M-43 0H43M0 -43V43M0 -43Q-34 0 0 43M0 -43Q34 0 0 43', icy, 5) +
      dot(-24, -22, 9, gold) +
      dot(27, 21, 9, gold),
  ),
  g(18, 20, 0.86, photo, -7) + g(92, 33, 0.86, photo, 7) + g(92, 88, 0.8, coin),
]
const badge = (i) =>
  svg(
    '-8 -1 200 114',
    emblems[i] + spark(14, 20, 0.88) + spark(172, 74, 0.95) + spark(167, 15, 0.58, '#d386ff'),
  )
function lunar({
  x = 132,
  ice = false,
  score = 0,
  clock = false,
  overlap = false,
  effect = -1,
  name = 'LUA',
  box = '0 0 480 240',
  plain = false,
} = {}) {
  const sky =
    rect(0, 0, 480, 240, 0, ice ? '#13477c' : '#29225f') +
    rep(50, (i) => dot((i * 137) % 478, (i * 53) % 148, i % 3 === 0 ? 1.6 : 0.75, '#dbcffb')) +
    g(350, 83, 1.13, planet, -6) +
    spark(135, 75, 1, white) +
    spark(284, 48, 0.7) +
    spark(51, 94, 0.7, white)
  const ground =
    path(
      'M0 151L52 101L114 148L204 88L278 146L320 129L375 149L439 94L480 119V240H0Z',
      ice ? '#60b4db' : '#6853b2',
    ) +
    path(
      'M0 155L77 126L134 162L212 122L304 149L401 126L480 151V240H0Z',
      ice ? '#2989bb' : '#51409e',
    ) +
    path('M0 170Q103 143 223 167T480 162V240H0Z', ice ? '#c3f4ff' : '#c4b6ff') +
    rect(0, 183, 480, 28, 0, ice ? '#56bed2' : '#8874d9') +
    line('M0 184H480M0 211H480', white, 3) +
    rep(13, (i) => rect(40 * i, 196, 21, 3, 1, white)) +
    rep(9, (i) =>
      rect(
        (i * 57 + 26) % 480,
        222 + (i % 3) * 4,
        10 + (i % 4) * 6,
        5,
        3,
        ice ? '#80cbde' : '#9d8ee2',
      ),
    ) +
    g(417, 100, 1.19, flag)
  const hud =
    rect(15, 14, 173, 49, 13, '#161746') +
    text(28, 45, name, 19, icy) +
    text(99, 46, score + ' pts', 23) +
    (clock
      ? g(
          overlap ? 83 : 355,
          14,
          1,
          rect(0, 0, 105, 49, 12, '#ffce42') + text(20, 33, '00:42', 24, dark),
        )
      : '')
  const fx =
    effect === 0
      ? rect(6, 6, 472, 71, 13, gold) + text(109, 55, 'CHEGADA!', 43, dark)
      : effect === 1
        ? rect(100, 75, 280, 37, 9, gold) + text(171, 102, 'CHEGADA!', 24, dark)
        : effect === 2
          ? rep(12, (i) =>
              spark(
                i % 2 === 0 ? 24 + ((i * 7) % 48) : 395 + ((i * 7) % 68),
                77 + ((i * 17) % 92),
                1.15,
                i % 3 === 0 ? icy : gold,
              ),
            )
          : ''
  return svg(box, sky + ground + g(x, 124, 1.06, car) + (plain ? '' : hud) + fx, 'race')
}
const face = (i) =>
  svg(
    '0 0 64 64',
    dot(32, 32, 32, ['#ffdbab', '#dfd3ff', '#b6eef3', '#ffdfed', '#d6f5e6', '#fff0bc'][i]) +
      dot(32, 65, 21, ['#f06548', '#6847c7', '#119aa7', '#cf3471', '#158456', '#ba541a'][i]) +
      (i === 3
        ? dot(13, 16, 10, dark) + dot(51, 16, 10, dark)
        : i === 4
          ? rect(7, 7, 50, 49, 17, '#833a24')
          : '') +
      rect(10, 7, 44, 43, 18, i === 4 ? '#833a24' : dark) +
      rect(
        14,
        16,
        36,
        36,
        16,
        ['#bf734b', '#e49759', '#ffc793', '#a96142', '#ffc492', '#ce8c58'][i],
      ) +
      path('M13 29Q19 32 26 18Q40 28 51 23Q50 8 30 8Q12 8 13 29', i === 4 ? '#833a24' : dark) +
      (i === 5
        ? path('M7 23Q13 1 32 4Q51 4 54 23Z', '#1b5dc9') + rect(24, 20, 36, 5, 2, '#143f9a')
        : '') +
      dot(24, 32, 2.3, dark) +
      dot(40, 32, 2.3, dark) +
      line('M27 41Q32 46 37 41', dark, 2.5) +
      (i === 1 ? line('M17 30H29V37H17ZM34 30H47V37H34ZM29 32H34', dark, 2) : ''),
    'face',
  )

const root = document.querySelector('main'),
  modal = document.querySelector('dialog')
// Somente as tentativas confirmadas pela plataforma concedem estrelas.
const notebook = initial.drafts.notebook ?? {}
let persistent = initial.storage
const clip = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '')
const pages = (value, n) => games.map((_, i) => clip(value?.[i], n))
const integer = (n, min, max) => Number.isInteger(n) && n >= min && n <= max
const historyOf = (value) => (Array.isArray(value) ? value.slice(-15).map((x) => clip(x, 160)) : [])
const data = {
  stars: [...initial.stars],
  last: initial.last,
  auto: initial.auto,
  drafts: {},
  notes: pages(notebook.notes, 500),
  answers: pages(notebook.answers, 420),
  method: notebook.method === 1 ? 1 : 0,
  experiments: historyOf(notebook.experiments),
  lookups: historyOf(notebook.lookups),
  log: Array.isArray(notebook.log)
    ? notebook.log
        .slice(-90)
        .filter((x) => integer(x?.id, 0, games.length - 1) && integer(x.r, 0, 2))
        .map((x) => ({
          id: x.id,
          r: x.r,
          ok: x.ok === true,
          t: clip(x.t, 230),
          move: clip(x.move, 350),
        }))
    : [],
}
function restore() {
  const valid = (xs, max, n, min = 0) =>
    Array.isArray(xs) && xs.length <= n && xs.every((x) => integer(x, min, max))
  for (const i of games.keys()) {
    const draft = initial.drafts[i]
    if (!integer(draft?.r, 0, 2) || (data.stars[i] !== 3 && data.stars[i] !== draft.r)) continue
    if (novas.tem(i)) {
      const guardado = novas.retomar(i, draft)
      if (guardado) data.drafts[i] = guardado
      continue
    }
    const v = draft.s
    if (v === null) {
      data.drafts[i] = { r: draft.r, s: null }
      continue
    }
    if (
      !v ||
      !valid(v.picks, 3, 3, -1) ||
      v.picks.length !== 3 ||
      !valid(v.seen, 2, 3) ||
      !valid(v.loads, 8, 3) ||
      v.loads.length !== 3
    )
      continue
    if (
      !Array.isArray(v.sessions) ||
      v.sessions.length !== 2 ||
      !v.sessions.every((x) => typeof x === 'boolean')
    )
      continue
    if (
      !integer(v.sel, -1, [2, 2, 6, 2, -1, -1][i]) ||
      !integer(v.step, 0, 3) ||
      !valid(v.edge, 5, 2) ||
      v.edge.length === 1
    )
      continue
    if (!Array.isArray(v.list) || v.list.length > 6) continue
    const builder = i < 2 && draft.r === 1,
      list = builder ? v.list.filter((x) => x !== null) : v.list
    if (
      !valid(list, [4, 3, 5, 2, 3, 3][i], i === 2 ? 6 : 3) ||
      new Set(list).size !== list.length ||
      (builder && v.list.length > 3)
    )
      continue
    if (
      i === 2 &&
      draft.r === 1 &&
      list.length &&
      (list[0] !== 0 ||
        list.some((n, j) => j && !links.some((e) => same([list[j - 1], n].sort(), e))))
    )
      continue
    const clean = fresh()
    for (const key of ['list', 'picks', 'loads', 'seen', 'edge', 'sessions', 'sel', 'step'])
      clean[key] = v[key]
    for (const key of ['added', 'tested', 'packed', 'factor', 'helped'])
      clean[key] = v[key] === true
    data.drafts[i] = { r: draft.r, s: clean }
  }
}
function save() {
  const { last, auto, drafts, log, notes, answers, experiments, method, lookups } = data
  port.postMessage({
    type: 'draft',
    last,
    auto,
    drafts: { ...drafts, notebook: { log, notes, answers, experiments, method, lookups } },
  })
}

let id = -1,
  r = 0,
  s = {},
  tone = '',
  say = '',
  busy = false,
  gen = 0,
  bad = '',
  keyboard = false,
  studio = null,
  voice = 0
const total = () => data.stars.reduce((a, b) => a + b, 0),
  row = () => games[id].rounds[r]
const teto = games.length * 3
const after = (i) =>
  games.map((_, j) => (i + 1 + j) % games.length).find((n) => data.stars[n] < 3) ?? -1
const esc = (t) =>
  String(t)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const btn = (k, label, html, cls = '', dis = false, extra = '') =>
  '<button type="button" class="' +
  cls +
  '" data-go="' +
  k +
  '" aria-label="' +
  esc(label) +
  '" ' +
  (dis ? 'disabled ' : '') +
  extra +
  '>' +
  html +
  '</button>'
const tool = (k, l, ic, cl = '', off = false) =>
  btn(k, l, icon(ic) + '<span>' + l + '</span>', cl, off)
const choice = (k, l, on, cls = '', off = false, body = l) =>
  btn(
    k,
    l,
    body,
    cls + (on ? ' on' : '') + (bad === k ? ' bad' : ''),
    off,
    'aria-pressed="' + !!on + '"',
  )
const star = (on) => icon('star', on ? 'gold' : '')
const stars = (n, play = false) =>
  '<div class="stars" role="img" aria-label="' +
  n +
  ' de 3 estrelas">' +
  rep(3, (i) => '<i class="' + (play && i === n ? 'now' : '') + '">' + star(i < n) + '</i>') +
  '</div>'
const zap = (m = 'happy') => '<img class="zap" alt="Zappy" src="' + images[m] + '">'
let resetUndo = null
let speaking = false

function voiceUI(v) {
  speaking = v
  document.querySelectorAll('.listen').forEach((b) => {
    b.innerHTML = icon(v ? 'pause' : 'volume-2') + '<span>' + (v ? 'Parar' : 'Ouvir') + '</span>'
    b.setAttribute('aria-label', v ? 'Parar narração' : 'Ouvir')
  })
}
function hush() {
  voice++
  if (speaking) port.postMessage({ type: 'stopNarration' })
  voiceUI(false)
}
function speak(...texts) {
  if (!initial.narracao) return
  hush()
  voiceUI(true)
  port.postMessage({ type: 'narrate', id: voice, texts })
}
// Ao abrir a rodada, a fala é curta. O botão Ouvir lê também as alternativas.
function narration(completa = true) {
  if (modal.open) return [games[id].ask]
  if (id < 0)
    return [title, total() === teto ? msg.finish : msg.intro, ...games.map((g) => g.title)]
  if (s.won) return fala.ler(row()[1], say)
  return fala.ler(
    row()[0],
    row()[1],
    voiceCase[id * 3 + r],
    completa && fala.opcoes(root.querySelector('.arena')),
    say,
  )
}
const listen = () =>
  !initial.narracao ? '' : tool('listen', 'Ouvir', 'volume-2', 'sun listen', busy)
const diaryBtn = () => tool('journal', 'Diário de testes', 'notebook-pen', 'journal', busy)
function map() {
  gen++
  busy = false
  resetUndo = null
  id = -1
  bad = ''
  s = {}
  hush()
  const n = data.last,
    all = total() === teto && !data.drafts[n],
    a = all ? 0 : data.stars[n] < 3 || data.drafts[n] ? n : after(n),
    nextRound = data.drafts[a]?.r ?? data.stars[a] % 3,
    v = all ? 'Jogar de novo' : total() || data.drafts[n] ? 'Continuar' : 'Começar'
  root.className = 'map'
  root.innerHTML =
    '<header><div class="heading">' +
    btn('exit', 'Voltar à trilha', icon('arrow-left'), 'back') +
    '<div class="title"><small>' +
    label +
    '</small><h1>Mapa de atividades</h1></div></div>' +
    btn(
      'open:' + a,
      v + ' ' + games[a].title + ', rodada ' + (nextRound + 1),
      zap() +
        '<div><small>' +
        v +
        ' · ' +
        (data.drafts[a] || data.stars[a] % 3 ? 'Rodada ' + (nextRound + 1) : 'Missão Órbita') +
        '</small><strong>' +
        games[a].title +
        '</strong></div>' +
        icon('arrow-right'),
      'jump',
    ) +
    '<div class="tools"><b class="total">' +
    star(true) +
    total() +
    ' / ' +
    teto +
    '</b>' +
    diaryBtn() +
    tool('adult', 'Para o adulto', 'users', 'adult') +
    listen() +
    '</div></header><section class="lanes">' +
    games
      .map((game, i) => {
        const n = data.stars[i],
          here = data.drafts[i]?.r ?? n % 3
        return btn(
          'open:' + i,
          i + 1 + '. ' + game.title + ', ' + n + ' de 3 estrelas. ' + game.stops.join(', '),
          badge(i) +
            '<div class="name"><small>' +
            game.area +
            '</small><strong>' +
            game.title +
            '</strong></div><div class="trail">' +
            game.stops
              .map(
                (t, j) =>
                  '<div class="stop ' +
                  (j === here && a === i && !all ? 'here' : n > j ? 'passed' : '') +
                  '"><i>' +
                  icon(n > j && !(j === here && a === i && !all) ? 'check' : game.icons[j]) +
                  '<b>' +
                  (j + 1) +
                  '</b></i><span>' +
                  t +
                  '</span></div>',
              )
              .join('') +
            '</div>' +
            stars(n) +
            icon('chevron-right', 'nextIcon'),
          'lane lane' + i + (a === i && !all ? ' active' : ''),
        )
      })
      .join('') +
    '</section>'
}
function persist() {
  if (!s.won) {
    data.last = id
    data.drafts[id] = { r, s: { ...s } }
    save()
  }
}
function enter(n) {
  id = n
  const d = data.drafts[n]
  r = data.stars[n] % 3
  if (data.stars[n] === 3 && d && [0, 1, 2].includes(d.r)) r = d.r
  start(d?.r === r ? d.s : null)
}
function start(state, silent = false) {
  gen++
  busy = false
  hush()
  resetUndo = null
  bad = tone = ''
  say = row()[1]
  s = { ...(novas.tem(id) ? novas.estado() : fresh()), ...state }
  if (id === 1 && r === 2 && s.loads[1] !== 0) {
    s.loads[1] = 0
    s.step = 0
    s.tested = false
  }
  persist()
  render()
  if (keyboard) {
    const h = root.querySelector('h2')
    ;(h.offsetHeight ? h : root.querySelector('.back')).focus()
  }
  if (!silent && data.auto) speak(...narration(false))
}
function render() {
  const prev = document.activeElement?.dataset.go,
    win = s.won,
    g = games[id]
  const canInspect = !busy && !pending && s.tested && (id === 0 || (id === 1 && r > 0))
  const instructions = win ? (r === 2 ? 'Ver conquista' : 'Continuar') : action()
  root.className = 'play mission m' + id + ' r' + r + (win ? ' won' : '')
  root.innerHTML =
    '<header>' +
    btn('map', 'Voltar ao mapa', icon('arrow-left'), 'back', saving) +
    '<div class="tag"><b>' +
    (id + 1) +
    '</b><div><small>' +
    label +
    '</small><h1>' +
    g.title +
    '</h1></div></div>' +
    stars(r + (win ? 1 : 0), !win) +
    '<div class="tools">' +
    diaryBtn() +
    tool('adult', 'Para o adulto', 'users', 'adult') +
    listen() +
    '</div></header><div class="say">' +
    zap(win ? 'celebrating' : tone ? 'thinking' : 'speaking') +
    '<div class="bubble ' +
    tone +
    '">' +
    fala.balao(row()[1], say, tone) +
    '</div></div><section class="stage"><div class="stageTitle"><h2 tabindex="-1">' +
    row()[0] +
    '</h2>' +
    (canInspect ? tool('inspect', 'Passo a passo', 'step-forward', 'traceBtn') : '') +
    '</div><div class="arena">' +
    scene() +
    '</div></section><footer>' +
    (pending
      ? tool('retry', saving ? 'Guardando…' : 'Tentar de novo', 'rotate-ccw', 'main', saving)
      : (win
          ? id === 0 && r === 2
            ? tool('lab', 'Laboratório', 'flask-conical')
            : id === 3 && r === 2
              ? tool('files', 'Baixar', 'download')
              : ''
          : tool('hint', 'Dica', 'lightbulb', 'sun', busy) +
            tool('exemplo', 'Ver exemplo', 'play', 'recover', busy) +
            (resetUndo
              ? tool('recover', 'Desfazer', 'undo-2', 'recover')
              : btn(
                  'reset',
                  'Reiniciar rodada',
                  icon('rotate-ccw'),
                  'reset',
                  busy,
                  'title="Reiniciar rodada"',
                ))) +
        tool(
          win ? 'next' : 'check',
          instructions,
          win ? 'arrow-right' : actionIcon(),
          'main',
          busy,
        )) +
    '</footer>'
  if (pending)
    for (const b of root.querySelectorAll(
      'button:not([data-go=retry]):not([data-go=map]):not([data-go=listen])',
    ))
      b.disabled = true
  if (win || busy || pending)
    for (const b of root.querySelectorAll('.arena button')) b.disabled = true
  if (speaking) voiceUI(true)
  fit()
  if (keyboard && !busy) {
    const target = prev?.startsWith('add:')
      ? !fullProgram()
        ? '.library button:enabled'
        : '.main:enabled'
      : prev === 'simulate' && s.tested
        ? '.line:enabled'
        : null
    const el =
      root.querySelector(win ? '.main' : '.bad:enabled') ||
      (target && root.querySelector(target)) ||
      root.querySelector('[data-go="' + prev + '"]:enabled') ||
      root.querySelector('.arena button:enabled')
    el?.focus({ preventScroll: true })
    if (el?.closest('.arena')) el.scrollIntoView({ block: 'nearest' })
  }
}
function tell(t, kind = 'tip', mark = '') {
  say = t
  tone = kind
  bad = mark
  render()
  if (data.auto && t !== msg.run) speak(...[].concat(t))
}
const exemplo = () => games[id].exemplos[r]
const engano = (t) => fala.engano(id + '.' + r, t, row()[2], exemplo())
function log(ok, t) {
  data.log.push({ id, r, ok, t, move: describe() })
  data.log = data.log.slice(-90)
  save()
}
function fail(t, k = '') {
  log(false, t)
  tell(engano(t), 'oops', k)
}
// Converte as ações em respostas do manifesto sem transmitir os textos do aluno.
const passwords = ['rex2015', 'nave-tambor-verde-82', 'A mesma do outro jogo']
function answer(i, j, state) {
  if (novas.tem(i)) return novas.responder(i, j, state)
  const {
    list,
    picks: [a, b, c],
    sel,
  } = state
  const pair = () => [...list].sort().join('') === '12'
  switch (i) {
    case 0:
      if (!j) return sel !== 1 ? 'instant' : a === 1 ? 'contact' : 'new'
      if (j === 1) {
        if (list[0] !== 2 || list[1] !== 0) return 'sequence'
        if (list[2] === 4) return 'loop'
        return list[2] === [1, 3][a] ? 'once' : 'mismatch'
      }
      return ['one', 'two', 'three'][a]
    case 1:
      if (!j) return state.loads.join() === '6,3,6' ? 'b2' : 'other'
      if (j === 1) return list.join() === '2,3,0' ? 'by-code' : list[1] === 1 ? 'by-name' : 'order'
      return ['early', 'missing', 'zero'][a]
    case 2:
      if (!j) return state.edge.join() !== '2,3' ? 'edge' : a === 2 ? 'degree' : 'neighbors'
      if (j === 1) return list.join() === '0,2,3,4' ? 'shortest' : 'detour'
      return sel !== 3 ? 'linked' : a === 1 ? 'bridge' : 'prediction'
    case 3:
      if (!j) return !pair() ? 'version' : state.seen.includes(0) ? 'recent' : 'dates'
      if (j === 1) return state.packed && a === 1 ? 'zip' : 'partial'
      return state.tested && state.seen.includes(1) && a === 1 && b === 1 ? 'restored' : 'wrong'
    case 4:
      if (!j) return !pair() ? 'risk' : a === 1 ? 'official' : 'sender'
      if (j === 1)
        return !state.sessions[0] || state.sessions[1]
          ? 'session'
          : state.factor
            ? a === 1
              ? 'secured'
              : 'password'
            : 'password'
      return !state.tested || a !== 1 ? 'approve' : b === 1 ? 'deny' : 'share'
    case 5:
      if (!j) return pair() ? 'repeated' : 'other'
      if (j === 1) return !state.tested || a !== 0 ? 'public' : b === 0 ? 'support' : 'blame'
      return c !== 0 ? 'spread' : b === a ? 'protect' : 'reason'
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
  say = 'Guardando a estrela…'
  tone = bad = ''
  render()
  port.postMessage(pending)
}
port.onmessage = ({ data: reply }) => {
  if (reply.type === 'voice') {
    if (reply.id === voice && reply.done) voiceUI(false)
    return
  }
  if (reply.type === 'storage') {
    persistent = false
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
      .replace('<html lang="pt-BR">', '<html lang="pt-BR" data-faixa="orbita">')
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
    start({ helped: s.helped }, true)
    tell('O jogo mudou. Vamos refazer esta rodada?', 'oops')
  } else {
    tell('Não consegui guardar a estrela. Vamos tentar de novo?', 'oops')
    if (keyboard) root.querySelector('[data-go=retry]').focus()
  }
}
function coverage() {
  modal.className = 'matrix'
  modal.setAttribute('aria-label', 'Conferência da BNCC')
  modal.innerHTML =
    btn('adult', 'Voltar para o adulto', icon('arrow-left') + 'Para o adulto', 'backAdult') +
    '<p>Abrindo a conferência…</p>'
  modal.scrollTop = 0
  port.postMessage({ type: 'bncc' })
}
window.addEventListener('message', (event) => {
  if (
    modal.open &&
    modal.className === 'matrix' &&
    event.source === modal.querySelector('iframe')?.contentWindow &&
    event.data?.type === 'observacoes'
  )
    port.postMessage({ type: 'observacoes', text: event.data.text })
})
function award() {
  s.won = true
  data.stars[id] = Math.max(data.stars[id], r + 1)
  if (!id && r === 1) data.method = s.picks[0]
  delete data.drafts[id]
  if (data.stars[id] === 3 && r < 2) data.drafts[id] = { r: r + 1, s: null }
  log(true, row()[3])
  tell(row()[3], 'yes')
}
async function animate(fn, count, done, ms = 430) {
  const tag = ++gen
  busy = true
  bad = ''
  tone = ''
  say = msg.run
  render()
  for (let i = 0; i < count; i++) {
    await new Promise((resolve) =>
      setTimeout(resolve, matchMedia('(prefers-reduced-motion: reduce)').matches ? 65 : ms),
    )
    if (tag !== gen) return
    fn(i)
    render()
  }
  busy = false
  persist()
  done()
}
function act(cmd) {
  const [k, a, b] = cmd.split(':')
  if (saving) return
  if (pending) {
    if (k === 'retry') return submit()
    if (k !== 'map' && k !== 'listen') return
    if (k === 'map') pending = null
  }
  if (k === 'exit') return port.postMessage({ type: 'exit' })
  if (k === 'listen') return speaking ? hush() : speak(...narration())
  hush()
  if (modal.open) return dialogAction(k, +a, +b)
  if (k === 'map') {
    const n = id
    map()
    if (keyboard) root.querySelector('.lane' + n).focus()
    return
  }
  if (busy) return
  if (k === 'open') return enter(+a)
  if (k === 'journal' || k === 'adult' || k === 'lab' || k === 'inspect' || k === 'records')
    return show(k)
  if (k === 'files') return getZip()
  if (id < 0) return
  if (s.won) {
    if (k === 'next') {
      if (r === 2) return show('prize')
      r++
      start()
    }
    return
  }
  if (k === 'recover' && resetUndo)
    return start({ ...resetUndo, helped: s.helped || resetUndo.helped })
  if (k === 'reset') {
    const old = s
    start({ helped: s.helped }, true)
    resetUndo = old
    tell(msg.restart, 'info')
    return
  }
  if (k === 'hint') {
    s.helped = true
    persist()
    return tell(row()[2], 'tip', bad)
  }
  if (k === 'exemplo') {
    s.helped = true
    persist()
    return tell(exemplo(), 'tip', bad)
  }
  if (k === 'check') {
    if (!ready()) return tell(falta(), 'info')
    resetUndo = null
    check()
    return
  }
  resetUndo = null
  tone = bad = ''
  say = row()[1]
  if (move(k, +a, +b)) return
  persist()
  render()
  if (data.auto && say !== row()[1]) speak(say)
}
document.addEventListener('pointerdown', () => (keyboard = false))
document.addEventListener('keydown', (e) => {
  keyboard = true
  if (e.key === 'Escape' && !modal.open && id >= 0) act('map')
})
document.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-go]')
  if (b && !b.disabled) act(b.dataset.go)
})
modal.oncancel = (e) => {
  e.preventDefault()
  act('close')
}
function fit() {
  const a = root.querySelector('.arena')
  if (!a) return
  let z = 1
  a.style.removeProperty('--fit')
  for (let i = 0; i < 5; i++) {
    const excess = a.scrollHeight - a.clientHeight
    if (excess < 2 || z <= 0.77) break
    z = Math.max(0.77, (z * a.clientHeight) / (a.scrollHeight + 3))
    a.style.setProperty('--fit', z)
  }
}
window.addEventListener('resize', fit)
document.fonts.ready.then(fit)

let returnTo = ''
function show(mode) {
  hush()
  const back = btn('close', 'Fechar', icon('x'), 'close')
  let html = '',
    name = ''
  if (mode === 'inspect') {
    name = 'Passo a passo'
    if (!studio) studio = { pos: 0, frames: traceFrames() }
    html = inspectBody()
  }
  if (mode === 'records') {
    name = 'Minha própria busca'
    if (!studio)
      studio = {
        item: 'Sensor',
        val: 2,
        key: 'D4',
        rows: codes.map((code, i) => ({ code, name: names[i], val: [6, 0, 6][i] })),
      }
    html = labRecords()
  }
  if (mode === 'prize') {
    const n = after(id)
    name = total() === teto ? 'Missão completa!' : 'Atividade concluída!'
    html =
      zap('celebrating') +
      '<h2>' +
      name +
      '</h2>' +
      stars(3) +
      '<p>' +
      games[id].title +
      ' · ' +
      total() +
      ' de ' +
      teto +
      ' estrelas</p><div class="ask"><b>Desafio para explicar</b><p>' +
      games[id].ask +
      '</p>' +
      listen() +
      '<label>Minha explicação <span>· opcional</span><textarea class="response" rows="2" maxlength="420" placeholder="Eu testaria…">' +
      esc(data.answers[id] ?? '') +
      '</textarea></label><small>' +
      (persistent ? 'Fica no diário deste navegador.' : 'Disponível nesta sessão.') +
      '</small></div>' +
      (id === 0
        ? tool('lab', 'Testar outro percurso', 'flask-conical', 'extra')
        : id === 3
          ? tool('files', 'Baixar o pacote', 'download', 'extra')
          : id === 1
            ? tool('records', 'Criar e buscar fichas', 'search-code', 'extra')
            : '') +
      '<div class="actions">' +
      tool('home', 'Mapa', 'layout-grid') +
      tool(
        n < 0 ? 'journal' : 'open:' + n,
        n < 0 ? 'Meu diário' : 'Próxima atividade',
        n < 0 ? 'notebook-pen' : 'arrow-right',
        'main',
      ) +
      '</div>'
  }
  if (mode === 'adult') {
    name = 'Missão Órbita'
    html =
      '<small>' +
      label +
      '</small><h2>' +
      name +
      '</h2><p>11 e 12 anos · ' +
      games.length +
      ' atividades · ' +
      teto +
      ' rodadas</p>' +
      (initial.narracao
        ? '<label><input type="checkbox" ' +
          (data.auto ? 'checked' : '') +
          '> Narrar as rodadas automaticamente</label>'
        : '') +
      '<p>Antes de testar, peça uma previsão. Depois comparem o que aconteceu com o esperado e identifiquem o primeiro ponto de diferença. Usem o diário para explicar a mudança.</p>' +
      tool('bncc', 'Conferir as habilidades da BNCC', 'book-open') +
      games
        .map(
          (v, i) =>
            '<details><summary>' +
            (i + 1) +
            '. ' +
            v.title +
            ' · ' +
            data.stars[i] +
            '/3</summary><b>' +
            v.bncc +
            '</b><p>' +
            v.adult +
            '</p><ol>' +
            evidence[i].map((t) => '<li>' + t + '</li>').join('') +
            '</ol><p>' +
            v.ask +
            '</p></details>',
        )
        .join('') +
      '<p>Os arquivos são fictícios. A compactação é feita no aparelho. A nuvem, a conta e o grupo são simulados. Na última atividade, converse sobre o caso com a criança sem pedir relatos pessoais.</p><p>' +
      (persistent
        ? 'As estrelas ficam na conta. Rascunhos e diário ficam neste navegador.'
        : 'As estrelas ficam na conta. Baixe o diário antes de sair.') +
      '</p>' +
      tool('lab', 'Laboratório de moedas', 'flask-conical', 'extra') +
      tool('records', 'Criar e buscar fichas', 'search-code', 'extra') +
      tool('journal', 'Diário de testes', 'notebook-pen', 'extra') +
      (data.stars[3] === 3 ? tool('files', 'Baixar o pacote', 'download', 'extra') : '') +
      tool('close', 'Voltar', 'arrow-left', 'main')
  }
  if (mode === 'journal') {
    name = 'Diário de testes'
    const idx = id < 0 ? data.last : id
    html =
      '<small>Missão Órbita · ' +
      total() +
      ' de ' +
      teto +
      ' estrelas</small><h2>' +
      name +
      '</h2><p>Anote sua hipótese e compare com o resultado. Evite dados pessoais. ' +
      (persistent
        ? 'O diário fica neste navegador.'
        : 'Baixe o diário antes de fechar esta página.') +
      '</p><label>Atividade<select>' +
      games
        .map(
          (v, i) =>
            '<option value="' +
            i +
            '" ' +
            (i === idx ? 'selected' : '') +
            '>' +
            v.title +
            '</option>',
        )
        .join('') +
      '</select></label><div id="pages"></div><div class="actions">' +
      tool('export', 'Baixar diário', 'download') +
      tool('close', 'Voltar', 'arrow-left', 'main') +
      '</div>'
  }
  if (mode === 'lab') {
    name = 'Laboratório de moedas'
    if (!studio) studio = { list: [], rule: data.method, guess: '', ran: false }
    html = labBody(studio)
  }
  const scroll = modal.open && modal.className === mode ? modal.scrollTop : 0
  modal.className = mode
  modal.setAttribute('aria-label', name)
  modal.innerHTML = back + html
  if (!modal.open) modal.showModal()
  modal.scrollTop = scroll
  if (keyboard && !['lab', 'inspect', 'records'].includes(mode))
    modal.querySelector('.close').focus({ preventScroll: true })
  if (mode === 'adult' && initial.narracao)
    modal.querySelector('input').onchange = (e) => {
      data.auto = e.target.checked
      save()
    }
  if (mode === 'prize') {
    modal.querySelector('.response').oninput = (e) => {
      data.answers[id] = e.target.value
      save()
    }
    if (data.auto) speak(games[id].ask)
  }
  if (mode === 'journal') {
    const select = modal.querySelector('select')
    select.onchange = () => pageOf(+select.value)
    pageOf(+select.value)
  }
  if (mode === 'records')
    modal.querySelector('#request').onchange = () => {
      modal.querySelector('.note').textContent = 'Toque em Buscar para consultar este código.'
      modal.querySelector('.note').classList.remove('signal')
      modal.querySelector('.found')?.classList.remove('found')
    }
  if (mode === 'lab')
    modal.querySelector('input').oninput = (e) => {
      studio.guess = e.target.value = e.target.value.replace(/[^0-9]/g, '')
    }
}
function pageOf(i) {
  const items = data.log.filter((v) => v.id === i).reverse()
  modal.querySelector('#pages').innerHTML =
    (data.stars[i] === 3
      ? '<details class="reflection"><summary>Minha explicação</summary><label>' +
        games[i].ask +
        '<textarea class="answer" maxlength="420" rows="2">' +
        esc(data.answers[i] || '') +
        '</textarea></label></details>'
      : '') +
    (i === 1 && data.lookups?.length
      ? '<details><summary>Laboratório · ' +
        data.lookups.length +
        ' buscas</summary>' +
        data.lookups
          .slice()
          .reverse()
          .map((x) => '<p>' + esc(x) + '</p>')
          .join('') +
        '</details>'
      : '') +
    (i === 0 && data.experiments.length
      ? '<details><summary>Laboratório · ' +
        data.experiments.length +
        ' testes</summary>' +
        data.experiments
          .slice()
          .reverse()
          .map((x) => '<p>' + esc(x) + '</p>')
          .join('') +
        '</details>'
      : '') +
    '<label>O que testei? O que mudaria?<textarea rows="3" maxlength="500" placeholder="Achei que… Quando testei…">' +
    esc(data.notes[i] || '') +
    '</textarea></label><div class="entries">' +
    (items
      .map(
        (v) =>
          '<article class="' +
          (v.ok ? 'good' : '') +
          '"><b>Rodada ' +
          (v.r + 1) +
          ' · ' +
          (v.ok ? 'Concluída' : 'Rever') +
          '</b><p>' +
          esc(v.move) +
          '</p><span>' +
          esc(v.t) +
          '</span></article>',
      )
      .join('') || '<p>As tentativas desta atividade vão aparecer aqui.</p>') +
    '</div>'
  if (modal.querySelector('.answer'))
    modal.querySelector('.answer').oninput = (e) => {
      data.answers[i] = e.target.value
      save()
    }
  modal.querySelector('textarea:not(.answer)').oninput = (e) => {
    data.notes[i] = e.target.value
    save()
  }
}

function saveJournal() {
  const lines = [label, title, total() + ' de ' + teto + ' estrelas']
  games.forEach((v, i) => {
    lines.push('', v.title, data.notes[i] || '')
    if (data.answers[i]) lines.push(v.ask, data.answers[i])
    if (i === 1 && data.lookups?.length) lines.push('Buscas de fichas', ...data.lookups)
    if (i === 0 && data.experiments.length) lines.push('Laboratório de moedas', ...data.experiments)
    for (const t of data.log.filter((t) => t.id === i))
      lines.push('Rodada ' + (t.r + 1) + ' · ' + (t.ok ? 'Concluída' : 'Rever'), t.move, t.t)
  })
  port.postMessage({ type: 'diario', text: lines.join('\n') })
}
function dialogAction(k, a) {
  const prev = modal.className
  if (k === 'bncc') return coverage()
  if (prev === 'matrix') return show('adult')
  if (k === 'export') return saveJournal()
  if (k === 'files') return getZip()
  if (k === 'lab' || k === 'journal' || k === 'records') {
    returnTo = prev
    return show(k)
  }
  if (k === 'home' || k === 'close' || k === 'open') {
    modal.close()
    studio = null
    if (returnTo) {
      const prev = returnTo
      returnTo = ''
      return show(prev)
    }
    if (k === 'open') return enter(a)
    if (prev === 'prize') return map()
    return
  }
  if (prev === 'inspect' || prev === 'records') {
    if (prev === 'inspect') {
      studio.pos += k === 'nextFrame' ? 1 : -1
      show('inspect')
    } else recordMove(k)
    if (keyboard)
      (
        modal.querySelector('[data-go="' + k + '"]:enabled') ||
        modal.querySelector('[data-go="prevFrame"]:enabled') ||
        modal.querySelector('.close')
      ).focus()
    return
  }
  if (studio) labMove(k, a)
}

function traceFrames() {
  if (!id) {
    const rule = !r ? 2 : r === 2 ? data.method : s.list[2] === 1 ? 0 : s.list[2] === 3 ? 1 : 2
    const path = r === 2 ? ['A', 'B', 'A'] : ['A', 'A', 'A']
    return collect(path, rule).map(({ v, score, delta, expect }, i) => {
      const seen = [...new Set(path.slice(0, i + 1))]
      return (
        pista(path, rule, i + 1) +
        readout(
          'Moeda ' + v,
          rule === 2
            ? 'Sempre disponível'
            : (rule ? 'Códigos salvos' : 'Ocultas') + ' · ' + seen.join(', '),
          '+' + delta + ' → ' + score,
        ) +
        note(
          score !== expect
            ? 'Esperado ' + expect + ' · A mesma moeda pontuou outra vez.'
            : delta
              ? 'Primeiro contato com ' + v + '. O placar sobe um ponto.'
              : 'O código ' + v + ' já pontuou. O placar fica igual.',
          score === expect ? 'signal' : 'risk',
        )
      )
    })
  }
  const byName = r === 1 && s.list[1] === 1,
    rule = r === 1 ? 1 : s.picks[0]
  return (r === 1 ? ['B2'] : requests).flatMap((key) => {
    const result = lookup(key, rule, byName)
    return result.scan.map((n, i) => {
      const end = i === result.scan.length - 1,
        ok = end && codes[n] === key,
        valid = !end || (result.found === lookup(key).found && result.output === lookup(key).output)
      const visual =
        '<div class="scanstrip">' +
        codes
          .map(
            (code, j) =>
              '<div class="' +
              (n === j ? 'lit' : '') +
              '"><b>' +
              code +
              '</b><span>' +
              names[j] +
              '</span>' +
              battery(s.loads[j]) +
              '<b>' +
              s.loads[j] +
              '</b></div>',
          )
          .join('') +
        '</div>'
      const why = !end
        ? 'O código não confere. Passe para a próxima ficha.'
        : ok
          ? 'Código encontrado. Devolva a carga, mesmo quando ela for zero.'
          : byName
            ? 'O nome confere, mas o código é A1. A busca parou na bateria errada.'
            : rule === 0
              ? 'Parou cedo. Ainda há fichas para comparar.'
              : rule === 2
                ? 'O zero também pode ser a carga de uma ficha que existe.'
                : 'Fim do vetor. Nenhuma ficha tem o código pedido.'
      return (
        visual +
        readout(
          key,
          byName ? 'Bateria = Bateria' : codes[n] + (ok ? ' = ' : ' ≠ ') + key,
          end ? result.output : 'Continuar',
        ) +
        note(why, !valid ? 'risk' : end ? 'signal' : '')
      )
    })
  })
}
function readout(a, b, c) {
  return (
    '<div class="readout">' +
    ['Entrada', 'Estado', 'Saída']
      .map((t, i) => '<div><small>' + t + '</small><b>' + [a, b, c][i] + '</b></div>')
      .join('') +
    '</div>'
  )
}
function inspectBody() {
  const { frames, pos } = studio
  return (
    '<small>' +
    games[id].title +
    '</small><h2>Passo a passo</h2><div aria-live="polite">' +
    frames[pos] +
    '</div><div class="actions">' +
    tool('prevFrame', 'Anterior', 'arrow-left', '', !pos) +
    '<strong>' +
    (pos + 1) +
    ' / ' +
    frames.length +
    '</strong>' +
    tool('nextFrame', 'Próximo', 'arrow-right', 'main', pos === frames.length - 1) +
    '</div>' +
    tool('close', 'Voltar à rodada', 'undo-2', 'extra')
  )
}
function labRecords() {
  const x = studio
  const cards = x.rows
    .map(
      (v, i) =>
        '<div class="labrow ' +
        (x.result?.index === i ? 'found' : '') +
        '"><b>' +
        (i + 1) +
        '</b><b>' +
        v.code +
        '</b><span>' +
        v.name +
        '</span>' +
        battery(v.val) +
        '<b>' +
        v.val +
        '</b></div>',
    )
    .join('')
  return (
    '<small>Fichas de missão</small><h2>Minha própria busca</h2><p>Crie uma ficha D4, mude a ordem e veja onde o programa encontra o código.</p><div class="labrow head"><b>Nº</b><b>Cód.</b><b>Item</b><b>Carga</b><b></b></div>' +
    cards +
    '<div class="recordform"><label>Item de D4<select id="newItem">' +
    ['Bateria', 'Rádio', 'Sensor']
      .map((n) => '<option ' + (x.item === n ? 'selected' : '') + '>' + n + '</option>')
      .join('') +
    '</select></label><label>Carga<select id="newLoad">' +
    rep(9, (n) => '<option ' + (x.val === n ? 'selected' : '') + '>' + n + '</option>') +
    '</select></label>' +
    tool('saveRecord', x.rows.length === 4 ? 'Atualizar' : 'Criar D4', 'plus') +
    '</div><div class="actions">' +
    tool('mix', 'Mudar ordem', 'arrow-right-left') +
    '<select aria-label="Código a procurar" id="request">' +
    ['D4', 'A1', 'C3', 'B2', 'Z9']
      .map((k) => '<option ' + (k === x.key ? 'selected' : '') + '>' + k + '</option>')
      .join('') +
    '</select>' +
    tool('trySearch', 'Buscar', 'search', 'main') +
    '</div><div role="status">' +
    note(
      x.result
        ? x.result.text
        : x.rows.length === 4
          ? 'Ficha salva. Busque pelo código ou mude a ordem.'
          : 'Experimente buscar D4 antes e depois de criar a ficha.',
      x.result?.index >= 0 ? 'signal' : '',
    ) +
    '</div>' +
    tool('close', 'Voltar', 'arrow-left')
  )
}
function recordMove(k) {
  const x = studio
  x.item = modal.querySelector('#newItem').value
  x.val = +modal.querySelector('#newLoad').value
  x.key = modal.querySelector('#request').value
  x.result = null
  if (k === 'mix') x.rows.unshift(x.rows.pop())
  if (k === 'saveRecord') {
    const idx = x.rows.findIndex((v) => v.code === 'D4')
    x.rows[idx < 0 ? x.rows.length : idx] = { code: 'D4', name: x.item, val: x.val }
  }
  if (k === 'trySearch') {
    const visited = []
    const index = x.rows.findIndex((v) => {
      visited.push(v.code)
      return v.code === x.key
    })
    const text =
      'Busca por ' +
      x.key +
      ' · ' +
      visited.join(' → ') +
      ' · ' +
      (index < 0
        ? 'Ausente'
        : 'Posição ' + (index + 1) + ' · ' + x.rows[index].name + ' · carga ' + x.rows[index].val)
    x.result = { index, text }
    data.lookups = [...(data.lookups || []), text].slice(-15)
    save()
  }
  show('records')
}

const fresh = () => ({
  list: [],
  picks: [-1, -1, -1],
  seen: [],
  sel: -1,
  step: 0,
  added: false,
  tested: false,
  loads: id === 1 && r > 0 ? [6, r === 2 ? 0 : 3, 6] : [6, 3, 4],
  edge: [],
  sent: false,
  packed: false,
  sessions: [true, true],
  factor: false,
  packing: false,
})
const join = (xs) => xs.join(''),
  same = (a, b) => a.join() === b.join()
const block = (a, b) => '<div class="board">' + a + '</div><div class="controls">' + b + '</div>'
const cap = (k, t) => '<strong class="cap">' + icon(k) + t + '</strong>'
const note = (t, cls = '') => '<div class="note ' + cls + '">' + t + '</div>'
const sub = (a, b) => '<div class="sub"><b>' + a + '</b><span>' + b + '</span></div>'
const group = (n, t, names, cls = '', off = false) =>
  '<div role="group" aria-label="' +
  esc(t) +
  '" class="group ' +
  cls +
  '"><b>' +
  t +
  '</b><div>' +
  join(names.map((v, i) => choice('pick:' + n + ':' + i, v, s.picks[n] === i, '', off))) +
  '</div></div>'
const pill = (k, l, ic, off = false) => tool(k, l, ic, 'step', off)
const chat = (i, name, t) =>
  '<div class="chat">' + face(i) + '<div><b>' + name + '</b><p>' + t + '</p></div></div>'
const toggle = (arr, n) => {
  const j = arr.indexOf(n)
  if (j >= 0) arr.splice(j, 1)
  else arr.push(n)
}
function grid(headers, rows) {
  return (
    '<div class="table" style="--cols:' +
    headers.length +
    '">' +
    headers.map((x) => '<b>' + x + '</b>').join('') +
    rows.join('') +
    '</div>'
  )
}
const programs = [
  [
    'Somar 1',
    'Ocultar a moeda',
    'Se tocar em moeda disponível',
    'Marcar código como coletado',
    'Manter disponível',
  ],
  [
    'Mostrar carga e parar',
    'Se o nome for Bateria',
    'Para cada ficha do vetor',
    'Se o código for o pedido',
  ],
]
const fullProgram = () => s.list.length === 3 && s.list.every((n) => n != null)
const hypotheses = ['Uma moeda nova a cada instante', 'O jogo soma a cada instante de contato']
const requests = ['Z9', 'C3', 'B2']
function builder(i) {
  const labels = programs[i]
  return (
    sub('Meu programa', s.list.filter((v) => v != null).length + ' de 3 blocos') +
    '<div class="stack">' +
    rep(3, (j) => {
      const n = s.list[j],
        b = n != null,
        k = 'drop:' + j
      return btn(
        k,
        b ? 'Retirar bloco ' + (j + 1) + ' · ' + labels[n] : 'Bloco ' + (j + 1),
        '<b>' +
          (j + 1) +
          '</b>' +
          (b ? labels[n] : ['Início', 'Então', 'Depois'][j]) +
          (b ? icon('x') : ''),
        'slot ' + (b ? 'filled' : 'empty') + (bad === k ? ' bad' : ''),
        !b,
      )
    }) +
    '</div>' +
    (fullProgram()
      ? '<small class="reorder">Toque em um bloco para substituí-lo.</small>'
      : '<div class="library">' +
        labels
          .map((v, n) => (s.list.includes(n) ? '' : btn('add:' + n, v, icon('plus') + v)))
          .join('') +
        '</div>')
  )
}
const methods = ['Ocultar ao coletar', 'Guardar o código', 'Somar a cada toque']
function collect(route, m) {
  const bag = new Set()
  return route.map((v, i) => {
    const first = !bag.has(v)
    bag.add(v)
    return {
      v,
      expect: bag.size,
      score: m === 2 ? i + 1 : bag.size,
      delta: m === 2 || first ? 1 : 0,
    }
  })
}
function pista(route, m, step) {
  const last = route[step - 1],
    two = route.includes('B'),
    bag = route.slice(0, step)
  const base = lunar({ plain: true, x: last === 'B' ? 289 : 60 })
  const shapes = ['A', ...(two ? ['B'] : [])]
    .map((l, i) => {
      const done = m !== 2 && bag.includes(l)
      return (
        g(
          i ? 330 : 106,
          82,
          0.87,
          done && m === 0
            ? dot(0, 0, 22, '#29225f') + line('M-10 0L-2 9L11 -10', icy, 6)
            : coin + (done ? dot(22, 15, 14, '#008265') + line('M16 15L22 21L30 9', white, 4) : ''),
        ) + text(i ? 322 : 98, 38, l, 23)
      )
    })
    .join('')
  return (
    '<div class="orbit">' +
    base.replace(
      '</svg>',
      shapes +
        rect(190, 14, 97, 39, 12, dark) +
        text(207, 41, (collect(route, m)[step - 1]?.score || 0) + ' pts', 24) +
        '</svg>',
    ) +
    '</div>'
  )
}
function coins() {
  const a = s.picks[0],
    route = r === 2 && s.added ? ['A', 'B', 'A'] : ['A', 'A', 'A'],
    mode = !r ? 2 : r === 2 ? data.method : s.list[2] === 1 ? 0 : s.list[2] === 3 ? 1 : 2
  const rows = collect(route, mode),
    visible = r !== 2 || s.added
  const trace = grid(
    !r ? ['Instante', 'Moeda', 'Esperado', 'Jogo'] : ['Instante', 'Moeda', 'Ganho', 'Total'],
    rows.map(({ v, expect, score, delta }, i) => {
      const done = i < s.step,
        vals = [
          i + 1,
          visible ? v : '—',
          !r ? expect : done ? '+' + delta : '—',
          done ? score : '—',
        ],
        body = vals.map((n) => '<b>' + n + '</b>').join('')
      return r
        ? '<div class="line ' + (s.step === i + 1 ? 'current' : '') + '">' + body + '</div>'
        : choice(
            'diff:' + i,
            'Instante ' + vals.join(' · '),
            s.sel === i,
            'line' + (s.step === i + 1 ? ' current' : ''),
            !s.tested,
            body,
          )
    }),
  )
  const left = pista(route, mode, s.step) + trace
  if (!r)
    return block(
      left,
      (s.tested
        ? group(0, 'O que explica o placar?', hypotheses, 'hyp')
        : cap('bug', 'Investigação') +
          note(
            'Regra do jogo · Cada moeda vale um ponto, mesmo que o carro continue encostado nela.',
          )) +
        pill('simulate', s.tested ? 'Rodar novamente' : 'Rodar teste', 'play') +
        note(
          s.tested ? 'Compare os códigos das moedas.' : 'Observe o placar a cada instante.',
          'minor',
        ),
    )
  if (r === 1) return block(left + group(0, 'Minha regra', methods, 'rules'), builder(0))
  return block(
    left,
    cap('code-xml', 'Regra em teste') +
      note(methods[data.method]) +
      pill('second', s.added ? 'A → B → A' : 'Adicionar moeda B', 'plus', s.added) +
      group(0, 'Minha previsão', ['1 ponto', '2 pontos', '3 pontos'], '', !s.added),
  )
}
const codes = ['A1', 'C3', 'B2'],
  names = ['Bateria', 'Rádio', 'Bateria']
const battery = (n, i) =>
  '<div class="meter">' + rep(8, (j) => '<i class="' + (j < n ? 'power' : '') + '"></i>') + '</div>'
function lookup(key, rule = 1, byName = false) {
  const scan = []
  for (let i = 0; i < codes.length; i++) {
    scan.push(i)
    if (byName ? names[i] === 'Bateria' : codes[i] === key)
      return { scan, output: s.loads[i], found: i }
    if (rule === 0) break
  }
  return { scan, output: rule === 2 ? 0 : 'Ausente', found: -1 }
}
function records() {
  const selected = s.sel,
    step = s.step
  const rows = rep(3, (i) => {
    const content =
      '<b class="position">' +
      (i + 1) +
      '</b><b class="idtag">' +
      codes[i] +
      '</b><span>' +
      names[i] +
      '</span>' +
      battery(s.loads[i]) +
      '<b>' +
      s.loads[i] +
      '</b>'
    return !r
      ? choice(
          'record:' + i,
          codes[i] + ' ' + names[i] + ', carga ' + s.loads[i],
          selected === i,
          'record',
          false,
          content,
        )
      : '<div class="record ' + (step === i + 1 ? 'active' : '') + '">' + content + '</div>'
  })
  const sheet =
    sub('Vetor de fichas', '3 registros') +
    '<div class="records"><div class="record hd"><b>Nº</b><b>Cód.</b><b>Item</b><b>Carga</b></div>' +
    rows +
    '</div>'
  if (!r)
    return block(
      sheet,
      cap('square-pen', 'Editar ficha') +
        note(
          selected < 0 ? 'Escolha uma ficha do vetor.' : codes[selected] + ' · ' + names[selected],
        ) +
        '<div class="adjust">' +
        tool('less', 'Diminuir', 'minus', '', selected < 0 || s.loads[selected] === 0) +
        '<strong>' +
        (s.loads[selected] ?? '—') +
        '</strong>' +
        tool('more', 'Aumentar', 'plus', '', selected < 0 || s.loads[selected] === 8) +
        '</div>' +
        note('Pedido · B2 ganha 2 de carga', 'minor'),
    )
  if (r === 1)
    return block(
      sheet +
        note(
          'Busca por B2 · ' +
            (s.step
              ? s.tested
                ? 'Encontrou ' + codes[s.step - 1] + ' · carga ' + s.loads[s.step - 1]
                : 'Lendo ' + codes[s.step - 1]
              : 'Aguardando execução'),
          !s.tested ? '' : codes[s.step - 1] === 'B2' ? 'signal' : 'risk',
        ),
      builder(1),
    )
  const a = s.picks[0]
  const tests = requests.map((key, i) => {
    const result = lookup(key, a)
    const show = s.tested || (busy && i < s.query)
    return (
      '<div class="line ' +
      (busy && s.query === i
        ? 'scanning'
        : show && result.output !== lookup(key).output
          ? 'miss'
          : '') +
      '"><b>' +
      key +
      '</b><span>' +
      lookup(key).output +
      '</span><b>' +
      (show ? result.output : busy && s.query === i ? '…' : '—') +
      '</b></div>'
    )
  })
  return block(
    sheet + grid(['Pedido', 'Esperado', 'Saída'], tests),
    cap('search-code', 'Regra de busca') +
      note('Código igual ao pedido? Mostre a carga e pare.', 'queryRule') +
      group(
        0,
        'Se o código for diferente…',
        [
          'Avisar na primeira diferença',
          'Avisar no fim, se não achar',
          'Retornar zero se não achar',
        ],
        'wide',
      ),
  )
}
// Zappy e o robô também têm lugar na rede.
const nodeFace = (i) =>
  i === 4
    ? '<img class="face" alt="" src="' + images.happy + '">'
    : i === 5
      ? svg(
          '0 0 64 64',
          dot(32, 32, 32, '#fff0bc') +
            rect(30, 6, 4, 10, 2, dark) +
            dot(32, 6, 4, '#ba541a') +
            rect(12, 16, 40, 32, 9, '#8fb4d9') +
            rect(18, 23, 28, 14, 6, dark) +
            dot(25, 30, 3, '#fff0bc') +
            dot(39, 30, 3, '#fff0bc') +
            rect(24, 41, 16, 3, 1, dark),
          'face',
        )
      : face([3, 0, 4, 1][i])
const people = ['Debinha', 'Dedé', 'Helena', 'Júlio', 'Zappy', 'Robô'],
  links = [
    [0, 1],
    [0, 2],
    [1, 2],
    [2, 3],
    [3, 4],
    [3, 5],
    [4, 5],
  ],
  pts = [
    [13, 24],
    [13, 79],
    [38, 50],
    [62, 50],
    [87, 24],
    [87, 79],
  ]
function clusters(edges) {
  const cs = people.map((_, i) => i)
  for (const [a, b] of edges) {
    const from = cs[b],
      to = cs[a]
    cs.forEach((c, j) => {
      if (c === from) cs[j] = to
    })
  }
  return cs
}
const linkName = (i) => links[i].map((n) => people[n]).join(' – ')
function shortest(edges, start, goal) {
  const paths = [[start]],
    seen = new Set([start])
  for (const path of paths) {
    const at = path.at(-1)
    if (at === goal) return path
    for (const edge of edges)
      if (edge.includes(at)) {
        const next = edge.find((v) => v !== at)
        if (!seen.has(next)) {
          paths.push([...path, next])
          seen.add(next)
        }
      }
  }
  return []
}
function graph() {
  const edges =
      r === 0
        ? links.filter((_, j) => j !== 3).concat(s.edge.length ? [s.edge] : [])
        : links.filter((_, j) => r !== 2 || !s.tested || j !== s.sel),
    cs = clusters(edges)
  const detour = r === 2 && s.tested && links[s.sel] ? shortest(edges, ...links[s.sel]) : []
  const route = r === 2 ? detour : s.list
  const drawing = edges
    .map(([a, b]) => {
      const used = route.some(
        (v, i) => i && [v, route[i - 1]].sort().join() === [a, b].sort().join(),
      )
      const selected = r === 2 && links.findIndex((x) => x[0] === a && x[1] === b) === s.sel
      return line(
        'M' + pts[a][0] + ' ' + pts[a][1] + 'L' + pts[b][0] + ' ' + pts[b][1],
        used ? '#00805a' : selected ? '#db4a11' : '#a490e6',
        used || selected ? 2.15 : 1.33,
      )
    })
    .join('')
  const board =
    '<div class="graph"><svg viewBox="0 0 100 100" preserveAspectRatio="none">' +
    drawing +
    '</svg>' +
    pts
      .map(([x, y], i) => {
        const n = route.indexOf(i)
        return btn(
          'node:' + i,
          people[i] +
            ', ligações com ' +
            edges
              .filter((e) => e.includes(i))
              .map((e) => people[e.find((v) => v !== i)])
              .join(', '),
          nodeFace(i) +
            '<b>' +
            people[i] +
            '</b>' +
            (r > 0 && n >= 0 ? '<em>' + (n + 1) + '</em>' : ''),
          'node ' +
            ((r > 0 && n >= 0) || (!r && s.sel === i) ? 'chosen ' : '') +
            (cs[i] !== cs[0] ? 'other' : ''),
          r === 2,
        ).replace('<button', '<button style="left:' + x + '%;top:' + y + '%"')
      })
      .join('') +
    '</div>'

  if (!r)
    return block(
      board,
      cap('network', 'Monte a rede') +
        note(
          s.sel >= 0
            ? people[s.sel] + ' · Escolha a outra ponta'
            : s.edge.length
              ? s.edge.map((n) => people[n]).join(' ↔ ')
              : 'Escolha o primeiro nome.',
        ) +
        group(0, 'Grau da Helena', ['1', '2', '3', '4']) +
        pill('clearEdge', 'Refazer ligação', 'undo-2', s.sel < 0 && !s.edge.length),
    )
  if (r === 1)
    return block(
      board,
      cap('route', 'Caminho da mensagem') +
        note(s.list.map((i) => people[i]).join(' → ') || 'Comece pela Debinha.') +
        note(s.list.length === 2 ? '1 ligação' : Math.max(0, s.list.length - 1) + ' ligações') +
        pill('undo', 'Desfazer', 'undo-2', !s.list.length),
    )
  return block(
    board +
      note(
        s.tested
          ? new Set(cs).size === 2
            ? '2 grupos · separados'
            : '1 grupo · ' + detour.map((i) => people[i]).join(' → ')
          : s.sel < 0
            ? 'Selecione a linha que vai sair.'
            : 'Retirar ' + linkName(s.sel),
        !s.tested ? '' : new Set(cs).size === 2 ? 'signal' : 'risk',
      ),
    sub('Ligação a retirar', 'Escolha uma') +
      '<div class="edgeList">' +
      links.map((_, j) => choice('edge:' + j, linkName(j), s.sel === j)).join('') +
      '</div>' +
      group(0, 'Minha previsão', ['1 grupo', '2 grupos', '3 grupos']),
  )
}
const { files, docs: restored } = arquivo
const mapFile = restored[0][3]
function getZip() {
  port.postMessage({ type: 'pacote' })
}
function boxfile(x) {
  if (!x) return note('Toque em um arquivo para ver os detalhes.')
  return (
    '<div class="fileDetails">' +
    sub(x[0], 'Por ' + x[2] + ' · ' + x[1]) +
    (x[0] === 'mapa.svg' ? (r === 2 ? x[3] : mapFile) : '<p>' + x[3] + '</p>') +
    '</div>'
  )
}
function directory() {
  const ix = s.sel
  const tab = (a, i) =>
    choice(
      'file:' + i,
      a[0] + ' · item ' + (i + 1) + (!r && s.list.includes(i) ? ' na pasta' : ''),
      ix === i,
      'fileTab' + (!r && s.list.includes(i) ? ' moved' : ''),
      false,
      icon(
        !r && s.list.includes(i) ? 'file-check-2' : a[0] === 'mapa.svg' ? 'image' : 'file-text',
      ) +
        a[0] +
        (!r ? '<b>' + (i + 1) + '</b>' : ''),
    )
  if (!r)
    return block(
      sub('Arquivos', s.list.length + ' de 3 na pasta') +
        '<div class="fileGrid">' +
        files.map(tab).join('') +
        '</div>' +
        boxfile(files[ix]),
      cap('folder-open', 'Pasta da missão') +
        '<div class="folderArea">' +
        (s.list
          .map((i) => '<div>' + icon('file-check-2') + files[i][0] + ' · ' + files[i][1] + '</div>')
          .join('') || 'Pasta vazia') +
        '</div>' +
        pill(
          'moveFile',
          s.list.includes(ix) ? 'Devolver ao aparelho' : 'Mover para a pasta',
          'arrow-right-left',
        ) +
        note('Confira as duas datas antes de escolher.', 'minor'),
    )
  const pkg = arquivo
  if (r === 1)
    return block(
      sub('Pasta da missão', 'No aparelho') +
        note('rota.txt  +  mapa.svg  +  metadados') +
        '<div class="sizes"><b>Originais · ' +
        pkg.raw +
        ' bytes</b><i></i>' +
        (s.packed
          ? '<b>missao.zip · ' +
            pkg.size +
            ' bytes</b><i style="width:' +
            (pkg.size * 100) / pkg.raw +
            '%"></i>'
          : '') +
        '</div>' +
        pill(
          'pack',
          s.packed
            ? 'Economia de ' + Math.round((1 - pkg.size / pkg.raw) * 100) + '%'
            : 'Compactar pasta',
          'package',
          s.packed,
        ),
      cap('cloud-upload', 'Nuvem simulada') +
        group(
          0,
          'O que guardar?',
          ['Somente a lista de nomes', 'O pacote missao.zip', 'Apenas mapa.svg'],
          'wide',
          !s.packed,
        ) +
        note(s.won ? 'Cópia guardada na nuvem' : 'Os originais ficam no aparelho.', 'minor'),
    )
  const docs = s.tested ? restored : []
  return block(
    pill(
      'extract',
      s.tested ? 'Dois arquivos restaurados' : 'Extrair missao.zip',
      'package-open',
      s.tested,
    ) +
      (s.tested
        ? '<div class="fileGrid">' + docs.map(tab).join('') + '</div>' + boxfile(docs[ix])
        : cap('cloud-download', 'Nuvem simulada') +
          note('missao.zip · ' + pkg.size + ' bytes') +
          note('Pasta local vazia')),
    cap('file-search', 'Conferência da rota') +
      group(0, 'Quem escreveu?', ['Dedé', 'Debinha', 'Helena'], '', !s.seen.includes(1)) +
      group(1, 'Qual é a cratera?', ['Verde', 'Azul'], '', !s.seen.includes(1)),
  )
}
const warning = [
  'Símbolo de um planeta',
  'Resgate em 1 minuto!',
  'Envie seu código de acesso.',
  'Tema espacial',
]
function advert() {
  const planetArt = svg(
    '0 0 200 80',
    g(98, 38, 1.08, planet) + spark(35, 20, 1.2) + spark(157, 67, 1) + spark(174, 14, 0.7, white),
    'planet',
  )
  const mark = (n, t = warning[n]) =>
    choice(
      'tick:' + n,
      warning[n],
      s.list.includes(n),
      'mark spot' + n,
      false,
      icon(s.list.includes(n) ? 'circle-check' : 'circle-dot') + t,
    )
  return (
    '<div class="alertbox ad">' +
    mark(0, planetArt) +
    '<b>Você ganhou um item raro!</b>' +
    mark(1) +
    mark(2) +
    mark(3, 'Tema espacial') +
    '<small>Aviso fictício · Sem links</small></div>'
  )
}
const events = [
  'Segunda · Dedé sugere aumentar o título do mapa.',
  'Terça · O grupo espalha uma montagem para ridicularizar a Debinha.',
  'Quarta · Mesmo após a Debinha pedir que parem, a montagem volta com novas piadas.',
  'Quinta · A professora abre um canal reservado de apoio.',
]
const checkSet = (items) =>
  '<div class="ticks">' +
  items
    .map((x, i) =>
      choice(
        'tick:' + i,
        x,
        s.list.includes(i),
        '',
        false,
        icon(s.list.includes(i) ? 'circle-check' : 'circle-dot') + '<span>' + x + '</span>',
      ),
    )
    .join('') +
  '</div>'
function safety() {
  const [a, b] = s.picks
  if (!r)
    return block(
      advert(),
      sub('Sinais de risco', s.list.length + ' de 2') +
        note(
          s.list.length
            ? s.list.map((i) => warning[i]).join(' · ')
            : 'Toque em dois trechos do aviso.',
          'chosenRisks',
        ) +
        group(0, 'Onde confirmar?', ['No contato do aviso', 'Na ajuda do jogo']),
    )
  if (r === 1)
    return block(
      sub(
        'Sessões simuladas',
        s.sessions.filter(Boolean).length === 1
          ? '1 ativa'
          : s.sessions.filter(Boolean).length + ' ativas',
      ) +
        '<div class="devices">' +
        ['Tablet da equipe', 'Aparelho desconhecido']
          .map((x, i) =>
            btn(
              'device:' + i,
              x + (s.sessions[i] ? ' · Encerrar' : ' · Desfazer'),
              icon(i ? 'smartphone' : 'tablet-smartphone') +
                '<span>' +
                x +
                '<small>' +
                (s.sessions[i] ? 'Conectado' : 'Sessão encerrada') +
                '</small></span><b>' +
                (s.sessions[i] ? 'Encerrar' : 'Desfazer') +
                '</b>',
              s.sessions[i] ? '' : 'off',
            ),
          )
          .join('') +
        '</div>' +
        note('Perfil público · “Meu cachorro é o Rex. Nasci em 2015.”'),
      cap('lock-keyhole', 'Próximas entradas') +
        choice(
          'factor',
          'Verificação em duas etapas',
          s.factor,
          'switcher',
          false,
          icon('shield-check') + 'Duas etapas <b>' + (s.factor ? 'Ativas' : 'Ativar') + '</b>',
        ) +
        note(
          s.factor
            ? 'Depois da senha, será preciso confirmar a entrada no tablet.'
            : 'Só a senha protege a próxima entrada.',
        ) +
        group(0, 'Nova senha', passwords, 'vertical'),
    )
  return block(
    cap('shield-check', 'Teste de entrada') +
      pill(
        'login',
        s.tested ? 'Solicitação recebida' : 'Simular nova entrada',
        'smartphone',
        s.tested,
      ) +
      (s.tested
        ? '<div class="alertbox compact"><b>Foi você?</b><p>Outro aparelho pediu acesso.</p><small>Tablet da equipe · Simulação</small></div>'
        : note('A segunda etapa está ativa. Ninguém da equipe pediu para entrar.')),
    group(0, 'Resposta no tablet', ['Aprovar', 'Recusar'], '', !s.tested) +
      group(
        1,
        'Próximo passo',
        ['Não contar a ninguém', 'Avisar um adulto e usar a ajuda oficial'],
        'wide',
        !s.tested,
      ) +
      (a !== -1
        ? note(a ? 'Acesso bloqueado' : 'Outro aparelho entrou na conta', a ? 'signal' : 'risk')
        : ''),
  )
}
function social() {
  const [a, b, c] = s.picks
  if (!r)
    return block(
      cap('messages-square', 'Grupo da missão') +
        note('Caso fictício · Debinha ficou constrangida e parou de participar do grupo.') +
        note('Se algo assim acontecer, procure um adulto de confiança.', 'minor'),
      sub('Histórico', s.list.length + ' de 2') + checkSet(events),
    )
  if (r === 1)
    return block(
      '<div class="audience ' +
        (a === 1 ? 'public' : '') +
        '">' +
        (a === -1
          ? icon('message-square-text')
          : a === 0
            ? face(3)
            : [3, 0, 4, 5].map(face).join('')) +
        '<b>' +
        (['Debinha · particular', 'Grupo da missão'][a] || 'Prévia do recado') +
        '</b></div>' +
        chat(
          1,
          'Você',
          [
            'Vi o que houve. Quer que eu vá com você pedir ajuda?',
            'Por que você não saiu do grupo antes?',
          ][b] || 'Escolha o que dizer à Debinha.',
        ) +
        note(
          s.tested
            ? a
              ? 'Grupo · Todos veriam o recado.'
              : 'Privado · Só a Debinha veria o recado.'
            : 'Simulação · Nenhum envio real.',
          !s.tested ? '' : a || b ? 'risk' : 'signal',
        ),
      group(0, 'Para quem?', ['Só para a Debinha', 'Para o grupo']) +
        group(
          1,
          'O que dizer?',
          ['Oferecer companhia para pedir ajuda', 'Dizer para a Debinha deixar isso para lá'],
          'wide',
        ) +
        pill('preview', s.tested ? 'Simulação concluída' : 'Simular envio', 'send', s.tested),
    )
  return block(
    cap('users', 'Conversa mediada') +
      chat(1, 'Dedé', voicesChat[0]) +
      chat(2, 'Outra pessoa da turma', voicesChat[1]),
    group(0, 'Primeiro eu vou…', ['Acolher a Debinha', 'Procurar ajuda']) +
      group(
        1,
        'Meu motivo',
        a === 1
          ? ['garantir que todos vejam', 'interromper a exposição']
          : ['evitar que ela fique sozinha', 'resolver tudo sem ajuda'],
        '',
        a < 0,
      ) +
      group(
        2,
        'Depois vou…',
        [
          a === 1 ? 'Apoiar a Debinha em particular' : 'Denunciar com um adulto',
          'Repassar para a turma',
        ],
        '',
        a < 0,
      ),
  )
}
function labBody(x) {
  const rows = collect(x.list, x.rule),
    last = rows.at(-1)?.score
  return (
    '<small>' +
    title +
    '</small><h2>Laboratório de moedas</h2><p>Monte um percurso com até seis contatos. Repita letras para passar na mesma moeda. Preveja o total antes de testar.</p><div class="actions">' +
    ['A', 'B', 'C'].map((l, i) => tool('insert:' + i, l, 'plus', '', x.list.length >= 6)).join('') +
    tool('undo', 'Desfazer', 'undo-2', '', !x.list.length) +
    '</div>' +
    note(x.list.join(' → ') || 'Adicione uma moeda.') +
    '<div class="actions">' +
    methods.map((v, i) => choice('rule:' + i, v, x.rule === i)).join('') +
    '</div><label class="predict">Previsão <input inputmode="numeric" maxlength="1" value="' +
    esc(x.guess) +
    '" ' +
    (x.ran ? 'readonly' : '') +
    '></label>' +
    (x.ran
      ? note(
          'Totais · ' +
            rows.map((z) => z.score).join(' → ') +
            '<br>' +
            (+x.guess === last
              ? 'Sua previsão bateu!'
              : 'Compare com a previsão de ' + esc(x.guess) + '.'),
          'signal',
        )
      : '') +
    '<div class="actions">' +
    tool('close', 'Voltar', 'arrow-left') +
    tool('runLab', x.ran ? 'Novo teste' : 'Testar', 'play', 'main', !x.list.length) +
    '</div>'
  )
}
function labMove(k, a) {
  const x = studio
  if (k === 'runLab' && x.ran) {
    x.guess = ''
    x.ran = false
  } else if (k === 'runLab') {
    if (!x.guess) {
      modal.querySelector('input').focus()
      return
    }
    x.ran = true
    data.experiments.push(
      x.list.join(' → ') +
        ' · ' +
        methods[x.rule] +
        ' · Previsão ' +
        x.guess +
        ' · Total ' +
        collect(x.list, x.rule).at(-1).score,
    )
    data.experiments = data.experiments.slice(-15)
    save()
  } else {
    if (x.ran) x.guess = ''
    x.ran = false
    if (k === 'insert') x.list.push('ABC'[a])
    if (k === 'undo') x.list.pop()
    if (k === 'rule') x.rule = a
  }
  show('lab')
  if (keyboard)
    (
      modal.querySelector('[data-go="' + k + (Number.isNaN(a) ? '' : ':' + a) + '"]:enabled') ||
      modal.querySelector('input')
    ).focus()
}

// Os desenhos das rodadas descritas no roteiro (`telas`, em `computacao-comum/rodadas.js`).
const listas = ['phrases', 'library']
const { meio, seta, cartao, simbolo } = traco
const quadro = (alt, corpo, altura = 240) =>
  '<div class="orbit">' + traco.imagem(alt, corpo, altura, '#29225f', 'race') + '</div>'
const lilas = '#51409e',
  verde = '#15795e',
  tijolo = '#a03a2a'
const partesDoCaminho = [
  ['Provedor', 'network'],
  ['Impressora', 'printer'],
  ['Tablet', 'tablet'],
  ['Servidor', 'server'],
  ['Roteador', 'router'],
]
const sites = [
  ['jogos.exemplo', 'Servidor A'],
  ['filmes.exemplo', 'Servidor B'],
  ['jogo.exemplo', 'Servidor C'],
]
const testesDaFalha = [
  ['Outro site', 'no tablet', true],
  ['Site de jogos', 'no celular', false],
  ['Outro site', 'no celular', true],
]
// Quem fez cada parte do vídeo: [parte, com filtro].
const partesDoVideo = [
  [3, true],
  [1, true],
  [2, false],
  [4, true],
  [2, true],
]
/** Um pedaço do vídeo do foguete. Sem o filtro, as cores ficam apagadas. */
const pedaco = (x, y, [parte, filtro]) =>
  rect(x, y, 104, 96, 8, filtro ? '#13477c' : '#8a8a99') +
  (parte > 2 ? spark(x + 22, y + 24, 0.8, white) + spark(x + 82, y + 40, 0.6, white) : '') +
  (parte < 3 ? rect(x, y + 78, 104, 18, 4, filtro ? '#17b890' : '#6d6d7a') : '') +
  g(
    x + 52,
    y + [0, 56, 42, 46, 32][parte],
    1,
    (parte > 1 ? path('M-8 20L0 40L8 20Z', filtro ? orange : '#b9b9c4') : '') +
      path('M-13 20V-6Q0 -36 13 -6V20Z', filtro ? white : '#d5d5dc', dark, 3) +
      dot(0, -4, 5, filtro ? '#4299fc' : '#8a8a99') +
      path('M-13 8L-22 22H-13ZM13 8L22 22H13Z', filtro ? purple : '#a5a5b2', dark, 2),
  )
const desenhos = {
  caminho(s) {
    const feitas = s.won ? 4 : s.step,
      certa = [2, 4, 0, 3]
    const nomes = s.list.slice(0, feitas).map((n) => partesDoCaminho[n][0])
    return quadro(
      feitas ? 'O pedido passou por: ' + nomes.join(', ') : 'Quatro paradas ainda sem nome.',
      line('M66 104H414', '#8874d9', 7) +
        rep(4, (i) => {
          const [nome, k] = partesDoCaminho[s.list[i]] ?? [],
            visto = i < feitas
          return (
            cartao(
              14 + i * 116,
              60,
              104,
              88,
              !visto ? lilas : s.list[i] === certa[i] ? verde : tijolo,
            ) +
            (visto ? simbolo(66 + i * 116, 104, k, white, 2.3) : meio(66 + i * 116, 118, '?', 40)) +
            meio(66 + i * 116, 178, visto ? nome : 'Parada ' + (i + 1), 18, icy)
          )
        }) +
        meio(240, 38, 'Pedido: abrir o site de jogos', 21) +
        meio(240, 220, s.won ? 'O site abriu' : '', 22, gold),
    )
  },
  enderecos(s) {
    const corrigiu = s.won || (s.step > 1 && s.picks[1] === 1),
      foi = s.won || s.step ? (corrigiu ? 0 : 2) : -1
    return quadro(
      'Lista: jogos.exemplo, servidor A. filmes.exemplo, servidor B. jogo.exemplo, servidor C. ' +
        (foi < 0 ? 'Endereço digitado: jogo.exemplo.' : 'O pedido foi para o ' + sites[foi][1]),
      cartao(16, 14, 448, 54, white) +
        simbolo(44, 41, 'globe', dark, 1.35) +
        text(74, 50, corrigiu ? 'jogos.exemplo' : 'jogo.exemplo', 26, dark) +
        text(20, 94, 'Endereço', 18, icy) +
        text(284, 94, 'Quem responde', 18, icy) +
        sites
          .map(
            ([nome, quem], i) =>
              cartao(16, 104 + i * 44, 448, 40, i === foi ? (foi ? tijolo : verde) : lilas) +
              text(32, 131 + i * 44, nome, 21) +
              text(284, 131 + i * 44, quem, 21),
          )
          .join(''),
    )
  },
  falha(s) {
    const aberto = s.won ? null : testesDaFalha[s.sel]
    const cor = !aberto ? '#8874d9' : aberto[2] ? '#17b890' : orange
    const tablet = !aberto || aberto[1] === 'no tablet',
      outro = !aberto || aberto[0] === 'Outro site'
    const no = (x, y, nome, k, c = lilas) =>
      cartao(x - 56, y - 32, 112, 64, c) +
      simbolo(x, y - 10, k, white, 1.5) +
      meio(x, y + 23, nome, 16)
    return quadro(
      'Tablet e celular, roteador, provedor e dois servidores. ' +
        testesDaFalha
          .filter((_, i) => s.seen.includes(i))
          .map(([a, b, ok]) => a + ' ' + b + ': ' + (ok ? 'abriu' : 'não abriu'))
          .join('. '),
      line(
        (tablet ? 'M70 42L182 90' : '') +
          (tablet && aberto ? '' : 'M70 138L182 90') +
          'M182 90H300' +
          (outro ? 'M300 90L416 138' : '') +
          (outro && aberto ? '' : 'M300 90L416 42'),
        cor,
        7,
      ) +
        no(64, 40, 'Tablet', 'tablet') +
        no(64, 140, 'Celular', 'smartphone') +
        no(182, 90, 'Roteador', 'router') +
        no(300, 90, 'Provedor', 'network') +
        no(416, 40, 'Site de jogos', 'server', s.won ? tijolo : lilas) +
        no(416, 140, 'Outro site', 'server') +
        testesDaFalha
          .map(([a, b, ok], i) => {
            const visto = s.seen.includes(i)
            return (
              cartao(12 + i * 154, 184, 148, 76, !visto ? '#3b2f86' : ok ? verde : tijolo) +
              meio(86 + i * 154, 206, a, 16, icy) +
              meio(86 + i * 154, 225, b, 16, icy) +
              meio(86 + i * 154, 249, !visto ? '?' : ok ? 'Abriu' : 'Não abriu', 19)
            )
          })
          .join(''),
      272,
    )
  },
  fotos(s) {
    const t = s.won ? 6 : s.step
    const fila = (y, quantas, nome) =>
      text(14, y + 25, nome, 17, icy) +
      rep(quantas, (i) => cartao(70 + i * 64, y, 62, 38, i < t ? verde : '#3b2f86')) +
      rep(Math.min(t, quantas), (i) => meio(101 + i * 64, y + 26, 'foto', 16))
    return quadro(
      'Uma máquina: ' +
        t * 2 +
        ' segundos, ' +
        t +
        ' fotos prontas. Duas máquinas: ' +
        Math.min(t, 3) * 2 +
        ' segundos, ' +
        Math.min(t, 3) * 2 +
        ' fotos prontas.',
      text(14, 32, 'Uma máquina', 20) +
        text(296, 32, t === 6 ? 'acabou: 12 s' : t ? t * 2 + ' s' : '6 fotos', 20, gold) +
        fila(42, 6, 'A') +
        text(14, 122, 'Duas máquinas juntas', 20) +
        text(296, 122, t > 2 ? 'acabaram: 6 s' : t ? t * 2 + ' s' : '3 fotos cada', 20, gold) +
        fila(132, 3, 'A') +
        fila(176, 3, 'B') +
        text(274, 185, 'Cada foto: 2 s', 19, icy),
      226,
    )
  },
  impressora(s) {
    const t = s.won ? 2 : s.step
    const maquina = (y, nome, pronta) =>
      cartao(16, y, 118, 76, pronta ? verde : lilas) +
      simbolo(48, y + 38, 'tablet', white, 1.7) +
      meio(100, y + 48, nome, 28)
    return quadro(
      'O pedido de B chegou primeiro à impressora. ' +
        (t ? 'De 0 a 4 segundos, imprime B. ' : '') +
        (t > 1 ? 'De 4 a 8 segundos, imprime A.' : ''),
      maquina(18, 'A', t > 1) +
        maquina(108, 'B', t > 0) +
        seta(146, 56) +
        seta(146, 146) +
        text(180, 62, '2º pedido', 18, icy) +
        text(180, 152, '1º pedido', 18, icy) +
        cartao(284, 46, 180, 110, '#3b2f86') +
        simbolo(374, 90, 'printer', white, 2.7) +
        meio(374, 146, t === 0 ? 'Uma por vez' : t === 1 ? 'Imprime B' : 'Imprime A', 19, gold) +
        cartao(16, 194, 220, 36, t > 0 ? verde : '#3b2f86') +
        cartao(244, 194, 220, 36, t > 1 ? verde : '#3b2f86') +
        meio(126, 219, t > 0 ? 'B · de 0 a 4 s' : '4 segundos', 18) +
        meio(354, 219, t > 1 ? 'A · de 4 a 8 s' : 'mais 4 segundos', 18),
    )
  },
  video(s) {
    const feitas = s.won ? 4 : s.step
    return quadro(
      'As partes ficaram prontas na ordem 3, 1, 4, 2. ' +
        (feitas
          ? 'O vídeo mostrou: ' +
            s.list
              .slice(0, feitas)
              .map(
                (n) => 'parte ' + partesDoVideo[n][0] + (partesDoVideo[n][1] ? '' : ' sem filtro'),
              )
              .join(', ')
          : 'O vídeo ainda está vazio.'),
      rect(0, 34, 480, 150, 0, '#161746') +
        rep(
          16,
          (i) =>
            rect(8 + i * 30, 40, 16, 9, 2, '#8874d9') + rect(8 + i * 30, 169, 16, 9, 2, '#8874d9'),
        ) +
        rep(4, (i) => {
          const x = 10 + i * 119
          return i < feitas && s.list[i] != null
            ? pedaco(x, 60, partesDoVideo[s.list[i]])
            : rect(x, 60, 104, 96, 8, lilas) + meio(x + 52, 122, i + 1, 40, '#c4b6ff')
        }) +
        text(14, 24, 'Vídeo do foguete', 19) +
        meio(240, 212, 'Prontas nesta ordem: 3, 1, 4, 2', 20, icy),
      228,
    )
  },
}
const scene = () =>
  novas.tem(id) ? novas.cena() : [coins, records, graph, directory, safety, social][id]()
function ready() {
  if (novas.tem(id)) return novas.pronta()
  const [a, b, c] = s.picks,
    both = a >= 0 && b >= 0
  return [
    [s.tested && s.sel >= 0 && a >= 0, fullProgram() && a >= 0, s.added && a >= 0],
    [s.sel >= 0, fullProgram(), a >= 0],
    [s.edge.length === 2 && s.sel < 0 && a >= 0, s.list.at(-1) === 4, s.sel >= 0 && a >= 0],
    [s.list.length > 0, s.packed && a >= 0, both && s.tested],
    [s.list.length === 2 && a >= 0, s.factor && a >= 0, s.tested && both],
    [s.list.length === 2, s.tested && both, both && c >= 0],
  ][id][r]
}
// O que falta para o botão da ação, com o nome que está na tela.
function falta() {
  if (novas.tem(id)) return novas.falta()
  const [a, b] = s.picks,
    vaga = s.list.indexOf(null)
  if (!id) {
    if (!r && !s.tested) return 'Falta rodar o teste.'
    if (!r && s.sel < 0) return 'Falta marcar a primeira diferença na tabela.'
    if (r === 1 && a >= 0) return fala.lugar(vaga < 0 ? s.list.length : vaga)
    if (r === 2 && !s.added) return 'Falta adicionar a moeda B.'
  }
  if (id === 1 && !r) return 'Falta escolher uma ficha do vetor.'
  if (id === 1 && r === 1) return fala.lugar(vaga < 0 ? s.list.length : vaga)
  if (id === 2) {
    if (!r && s.sel >= 0) return 'Falta escolher a outra ponta da ligação.'
    if (!r && s.edge.length < 2) return 'Falta criar a ligação. Toque nos dois nomes.'
    if (r === 1)
      return s.list.length
        ? 'O caminho ainda não chegou ao Zappy.'
        : 'Falta começar o caminho pela Debinha.'
    if (r === 2 && s.sel < 0) return 'Falta escolher a ligação que vai sair.'
  }
  if (id === 3) {
    if (!r) return 'Falta mover os arquivos para a pasta da missão.'
    if (r === 1 && !s.packed) return 'Falta compactar a pasta.'
    if (r === 2 && !s.tested) return 'Falta extrair o pacote missao.zip.'
    if (r === 2 && !s.seen.includes(1)) return 'Falta abrir a rota para ver os detalhes.'
  }
  if (id === 4) {
    if (!r && s.list.length < 2)
      return s.list.length
        ? 'Falta marcar mais um sinal de risco.'
        : 'Falta marcar dois sinais de risco.'
    if (r === 1) return s.factor ? 'Falta escolher a nova senha.' : 'Falta ativar as duas etapas.'
    if (r === 2 && !s.tested) return 'Falta simular a nova entrada.'
  }
  if (id === 5 && !r)
    return s.list.length
      ? 'Falta marcar mais um momento.'
      : 'Falta marcar dois momentos do histórico.'
  if (id === 5 && r === 1 && a >= 0 && b >= 0) return 'Falta simular o envio.'
  return fala.grupo(root.querySelector('.arena'), (n) => s.picks[n] >= 0)
}
const action = () =>
  novas.tem(id)
    ? novas.acao()
    : id < 2 && r
      ? 'Executar'
      : id === 2 && r === 2
        ? 'Retirar e conferir'
        : id === 3 && r === 1
          ? 'Guardar'
          : id === 5 && r === 2
            ? 'Combinar'
            : 'Conferir'
const actionIcon = () =>
  novas.tem(id)
    ? novas.icone()
    : action() === 'Executar'
      ? 'play'
      : id === 3 && r === 1
        ? 'cloud-upload'
        : 'check'
function move(k, a, b) {
  if (novas.tem(id)) return novas.mover(k, a, b)
  if (k === 'pick') {
    if (id === 5 && r === 2 && !a && s.picks[0] !== b) s.picks = [-1, -1, -1]
    s.picks[a] = b
    if ((id === 5 && r === 1) || (id === 2 && r === 2) || (id === 1 && r === 2)) s.tested = false
    if (!id && r) {
      s.step = 0
      s.tested = false
    }
    if (id === 1 && r === 2) s.step = 0
  }
  if (k === 'simulate') {
    s.step = 0
    s.tested = false
    s.sel = -1
    animate(
      (i) => (s.step = i + 1),
      3,
      () => {
        s.tested = true
        persist()
        tell(msg.inspect, 'info')
      },
      650,
    )
    return true
  }
  if (k === 'diff' || k === 'record') s.sel = a
  if (k === 'add' || k === 'drop') {
    if (k === 'add') {
      const pos = s.list.indexOf(null)
      if (pos < 0) s.list.push(a)
      else s.list[pos] = a
    } else {
      s.list[a] = null
      while (s.list.length && s.list.at(-1) == null) s.list.pop()
    }
    s.step = 0
    s.tested = false
  }
  if (k === 'second') s.added = true
  if (k === 'more' || k === 'less') s.loads[s.sel] += k === 'more' ? 1 : -1
  if (k === 'node') {
    if (!r) {
      if (s.sel < 0) s.sel = a
      else if (s.sel === a) s.sel = -1
      else {
        const edge = [s.sel, a].sort()
        if (links.some((e, i) => i !== 3 && same(e, edge))) {
          s.sel = -1
          persist()
          tell(msg.sameEdge, 'oops')
          return true
        }
        s.edge = same(s.edge, edge) ? [] : edge
        s.sel = -1
      }
    } else {
      if (!s.list.length && a !== 0) {
        tell(msg.connect, 'info')
        return true
      }
      if (s.list.at(-1) === a) {
        s.list.pop()
        return
      }
      if (s.list.includes(a)) {
        s.list = s.list.slice(0, s.list.indexOf(a) + 1)
        return
      }
      if (s.list.length && !links.some((e) => same([s.list.at(-1), a].sort(), e))) {
        tell(msg.jump, 'oops')
        return true
      }
      s.list.push(a)
    }
  }
  if (k === 'clearEdge') {
    s.edge = []
    s.sel = -1
  }
  if (k === 'undo') s.list.pop()
  if (k === 'edge') {
    s.sel = a
    s.tested = false
  }
  if (k === 'file') {
    s.sel = a
    if (!s.seen.includes(a)) s.seen.push(a)
  }
  // Os botões do quadro também dizem o que falta antes deles.
  if (k === 'moveFile' && s.sel < 0) {
    tell('Falta escolher um arquivo para mover.', 'info')
    return true
  }
  if (k === 'preview' && s.picks.slice(0, 2).includes(-1)) {
    tell(falta(), 'info')
    return true
  }
  if (k === 'moveFile') toggle(s.list, s.sel)
  if (k === 'pack') {
    s.packed = true
  }
  if (k === 'extract') {
    s.tested = true
  }
  if (k === 'tick') {
    if (s.list.length === 2 && !s.list.includes(a)) {
      tell(msg.pair, 'info')
      return true
    }
    toggle(s.list, a)
  }
  if (k === 'device') s.sessions[a] = !s.sessions[a]
  if (k === 'factor') s.factor = !s.factor
  if (k === 'login' || k === 'preview') s.tested = true
}
function check() {
  if (novas.tem(id)) return novas.conferir()
  const [a, b, c] = s.picks
  const wrong = (n, x) => fail(x, 'pick:' + n + ':' + s.picks[n])
  if (id === 0) {
    if (!r)
      return s.sel !== 1
        ? fail(msg.first, 'diff:' + s.sel)
        : a !== 1
          ? wrong(0, msg.hypothesis)
          : win()
    if (r === 1) {
      const j = s.list[0] !== 2 ? 0 : s.list[1] !== 0 ? 1 : -1
      if (j >= 0) return fail(j === 1 && s.list.includes(0) ? msg.reverse : msg.order, 'drop:' + j)
      const m = s.list[2] === 1 ? 0 : s.list[2] === 3 ? 1 : 2
      s.step = 0
      return animate(
        (i) => (s.step = i + 1),
        3,
        () => {
          s.tested = true
          persist()
          return m === 2 ? fail(msg.loop, 'drop:2') : a !== m ? wrong(0, msg.mismatch) : win()
        },
        620,
      )
    }
    s.step = 0
    return animate(
      (i) => (s.step = i + 1),
      3,
      () => {
        s.tested = true
        persist()
        return a === 1 ? win() : wrong(0, msg.predict)
      },
      670,
    )
  }
  if (id === 1) {
    if (!r) {
      const j = s.loads.findIndex((v, i) => v !== [6, 3, 6][i])
      return j < 0 ? win() : fail(msg.battery, 'record:' + j)
    }
    if (r === 1) {
      const j = s.list[0] !== 2 ? 0 : ![1, 3].includes(s.list[1]) ? 1 : s.list[2] !== 0 ? 2 : -1
      if (j >= 0) return fail(msg.code, 'drop:' + j)
      const result = lookup('B2', 1, s.list[1] === 1)
      s.tested = false
      s.step = 0
      return animate(
        (i) => (s.step = result.scan[i] + 1),
        result.scan.length,
        () => {
          s.tested = true
          persist()
          return codes[result.found] !== 'B2' ? fail(msg.lookup, 'drop:1') : win()
        },
        640,
      )
    }
    const steps = requests.flatMap((key, q) => lookup(key, a).scan.map((index) => ({ q, index })))
    s.tested = false
    s.step = s.query = 0
    return animate(
      (i) => {
        s.query = steps[i].q
        s.step = steps[i].index + 1
      },
      steps.length,
      () => {
        s.tested = true
        persist()
        return requests.every((key) => lookup(key, a).output === lookup(key).output)
          ? win()
          : wrong(0, a === 0 ? msg.nameOnly : msg.zero)
      },
      390,
    )
  }
  if (id === 2) {
    if (!r) return !same(s.edge, [2, 3]) ? fail(msg.edge) : a !== 2 ? wrong(0, msg.degree) : win()
    if (r === 1)
      return s.list.length === shortest(links, 0, 4).length ? win() : fail(msg.short, 'undo')
    s.tested = true
    persist()
    const n = new Set(clusters(links.filter((_, i) => i !== s.sel))).size
    return n !== a + 1 ? wrong(0, msg.forecast) : n !== 2 ? fail(msg.split, 'edge:' + s.sel) : win()
  }
  if (id === 3) {
    if (!r)
      return !same([...s.list].sort(), [1, 2])
        ? fail(msg.version)
        : s.seen.includes(0)
          ? win()
          : fail(msg.checkDates, 'file:0')
    if (r === 1) return a === 1 ? win() : wrong(0, msg.pack)
    return a === 1 && b === 1 ? win() : wrong(a === 1 ? 1 : 0, msg.file)
  }
  if (id === 4) {
    if (!r)
      return !same([...s.list].sort(), [1, 2])
        ? fail(msg.risk)
        : a === 1
          ? win()
          : wrong(0, msg.help)
    if (r === 1)
      return !s.sessions[0] || s.sessions[1]
        ? fail(msg.devices, 'device:' + (s.sessions[0] ? 1 : 0))
        : a !== 1
          ? wrong(0, a ? msg.repetida : msg.senha)
          : s.factor
            ? win()
            : fail(msg.factor, 'factor')
    return a !== 1 ? wrong(0, msg.deny) : b === 1 ? win() : wrong(1, msg.calado)
  }
  if (!r) return same([...s.list].sort(), [1, 2]) ? win() : fail(msg.pattern)
  if (r === 1) return a === 1 ? wrong(0, msg.private) : b === 1 ? wrong(1, msg.care) : win()
  return c !== 0 ? wrong(2, msg.safe) : b === a ? win() : wrong(1, msg.debate)
}
function describe() {
  if (novas.tem(id)) return novas.descrever()
  const selected = Array.from(root.querySelectorAll('.group button.on'))
    .map((b) => b.textContent)
    .join(' · ')
  if (!id)
    return !r
      ? 'Primeira diferença · instante ' + (s.sel + 1) + ' · ' + hypotheses[s.picks[0]]
      : r === 1
        ? methods[s.picks[0]] + ' · ' + s.list.map((i) => programs[0][i]).join(' → ')
        : 'A → B → A · previsão ' + selected + ' · resultado 2'
  if (id === 1)
    return !r
      ? codes.map((x, i) => x + ' = ' + s.loads[i]).join(' · ')
      : r === 1
        ? s.list.map((i) => programs[1][i]).join(' → ') +
          (s.tested ? ' · Encontrou ' + codes[s.step - 1] : '')
        : selected +
          ' · ' +
          requests.map((k) => k + ' → ' + lookup(k, s.picks[0]).output).join(' / ')
  if (id === 2)
    return !r
      ? s.edge.map((i) => people[i]).join(' – ') + ' · grau previsto ' + selected
      : r === 1
        ? s.list.map((i) => people[i]).join(' → ')
        : linkName(s.sel) +
          ' · previsão ' +
          selected +
          ' · grupos observados ' +
          new Set(clusters(links.filter((_, i) => i !== s.sel))).size
  if (id === 3)
    return !r ? s.list.map((i) => files[i][0] + ' de ' + files[i][1]).join(' · ') : selected
  if (id === 4 && r === 1)
    return (
      'Tablet ' +
      (s.sessions[0] ? 'ativo' : 'encerrado') +
      ' · desconhecido ' +
      (s.sessions[1] ? 'ativo' : 'encerrado') +
      ' · duas etapas ' +
      (s.factor ? 'sim' : 'não') +
      ' · senha ' +
      passwords[s.picks[0]]
    )
  return !r
    ? [...s.list.map((i) => (id === 4 ? warning : events)[i]), selected].filter(Boolean).join(' · ')
    : selected
}
restore()
map()
