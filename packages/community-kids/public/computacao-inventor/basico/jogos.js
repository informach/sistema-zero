// Rali Lunar · Inventor · Básico
const { title, label, games, evidence, msg, chats } = roteiro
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
const emblems = [
  g(25, 27, 1.13, car, -7) + spark(27, 28, 0.83) + spark(155, 19, 1.07),
  g(29, 28, 0.82, photo, -14) +
    g(75, 12, 0.88, photo, 10) +
    spark(19, 70, 0.85) +
    spark(171, 38, 0.8),
  g(18, 15, 0.99, talk(line('M15 21H74M15 34H46', white, 6), '#4299fc')) +
    g(82, 40, 0.89, talk(line('M24 31L41 46L70 16', white, 7), '#15b387', true)) +
    spark(147, 18, 1),
  g(37, 22, 1.19, pad, -9) +
    spark(17, 37, 1.25) +
    spark(156, 78, 1.2) +
    spark(161, 17, 0.8, '#ec587b'),
  g(
    34,
    8,
    1,
    rect(28, 14, 76, 66, 13, dark) +
      rect(32, 18, 68, 58, 10, purple) +
      dot(66, 47, 17, dark) +
      dot(66, 47, 12, gold) +
      line('M-6 32H22M12 22L22 32L12 42M110 47H136M126 37L136 47L126 57', dark, 8),
  ) +
    spark(21, 77, 1.1) +
    spark(172, 20, 0.9, '#ec587b'),
  g(
    44,
    2,
    1,
    rect(0, 0, 92, 96, 11, dark) +
      rect(4, 4, 84, 88, 8, white) +
      rep(
        3,
        (i) =>
          dot(20, 22 + i * 26, 9, [purple, orange, '#15b387'][i]) +
          line('M36 ' + (22 + i * 26) + 'H76', '#b9aee6', 6),
      ),
  ) +
    spark(22, 30, 1.1) +
    spark(162, 78, 1.2),
]
const badge = (i) => svg('-8 -1 200 114', emblems[i])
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
    dot(32, 32, 32, ['#ffdbab', '#dfd3ff', '#b6eef3'][i]) +
      dot(32, 65, 21, ['#f06548', '#6847c7', '#119aa7'][i]) +
      rect(10, 7, 44, 43, 18, dark) +
      rect(14, 16, 36, 36, 16, ['#bf734b', '#e49759', '#ffc793'][i]) +
      path('M13 29Q19 32 26 18Q40 28 51 23Q50 8 30 8Q12 8 13 29', dark) +
      dot(24, 32, 2.3, dark) +
      dot(40, 32, 2.3, dark) +
      line('M27 41Q32 46 37 41', dark, 2.5) +
      (i === 1 ? line('M17 30H29V37H17ZM34 30H47V37H34ZM29 32H34', dark, 2) : ''),
    'face',
  )

const root = document.querySelector('main'),
  modal = document.querySelector('dialog')
// Estrelas vêm exclusivamente das tentativas da conta. O diário é local.
const notebook = initial.drafts.notebook ?? {}
let persistent = initial.storage
const clip = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '')
const pages = (value, n) => games.map((_, i) => clip(value?.[i], n))
const integer = (n, min, max) => Number.isInteger(n) && n >= min && n <= max
const data = {
  stars: [...initial.stars],
  last: initial.last,
  auto: initial.auto,
  drafts: {},
  notes: pages(notebook.notes, 500),
  answers: pages(notebook.answers, 420),
  poster: [1, 2].includes(notebook.poster) ? notebook.poster : -1,
  experiments: Array.isArray(notebook.experiments)
    ? notebook.experiments.slice(-12).map((x) => clip(x, 160))
    : [],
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
      !valid(v.picks, 5, 3, -1) ||
      v.picks.length !== 3 ||
      !valid(v.items, 2, 6, -1) ||
      v.items.length !== 6
    )
      continue
    if (
      !valid(v.list, i === 1 ? 3 : 4, i === 2 ? 3 : 4) ||
      new Set(v.list).size !== v.list.length ||
      !valid(v.seen, 3, 4) ||
      !valid(v.sent, 1, 2) ||
      new Set(v.sent).size !== v.sent.length
    )
      continue
    if (
      !integer(v.sel, -1, 5) ||
      !integer(v.step, 0, i === 0 && draft.r === 2 ? 6 : 3) ||
      !integer(v.path, -1, 1) ||
      ![-1, 4].includes(v.called)
    )
      continue
    // A maioria das escolhas é binária. Só três rodadas têm opções adicionais.
    const limits = [1, 1, 1]
    if (draft.r === 2) {
      if (i === 0) limits[1] = 2
      if (i === 1) limits[0] = 5
      if (i === 3) limits[0] = 3
    }
    if (v.picks.some((n, z) => n > limits[z])) continue
    const clean = fresh()
    for (const key of ['list', 'picks', 'items', 'seen', 'sent', 'sel', 'step', 'path', 'called'])
      clean[key] = v[key]
    for (const key of ['split', 'tested', 'trial', 'helped']) clean[key] = v[key] === true
    data.drafts[i] = { r: draft.r, s: clean }
  }
}
function save() {
  const { last, auto, drafts, log, notes, answers, experiments, poster } = data
  port.postMessage({
    type: 'draft',
    last,
    auto,
    drafts: { ...drafts, notebook: { log, notes, answers, experiments, poster } },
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
    id === 2 && r === 0
      ? chats[0]
      : id === 2 && r === 2
        ? chats[1]
        : id === 3 && r !== 2
          ? chats.slice(2)
          : '',
    completa && fala.opcoes(root.querySelector('.arena')),
    say,
  )
}
const listen = () =>
  !initial.narracao ? '' : tool('listen', 'Ouvir', 'volume-2', 'sun listen', busy)
const diaryBtn = () =>
  tool('journal', 'Diário de testes', 'notebook-pen', 'journal', busy || !!pending)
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
        (data.drafts[a] || data.stars[a] % 3 ? 'Rodada ' + (nextRound + 1) : 'Rali Lunar') +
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
    tool('adult', 'Para o adulto', 'users', 'adult', busy || !!pending) +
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
  if (id === 2 && !r && s.picks[0] >= 0 && s.picks[1] >= 0) {
    const v = s.picks[1] * 2 + s.picks[0]
    if (!s.seen.includes(v)) s.seen.push(v)
  }
  if (s.trial && !s.won && id === 0 && r === 2 && s.picks[1] === 1 && s.picks[0] === 1)
    s.trial = false
  persist()
  render()
  if (keyboard) root.querySelector('h2').focus()
  if (!silent && data.auto) speak(...narration(false))
}
function render() {
  const prev = document.activeElement?.dataset.go,
    win = s.won,
    g = games[id]
  const instructions = win ? (r === 2 ? 'Ver conquista' : 'Continuar') : action()
  root.className = 'play g' + id + ' r' + r + (win ? ' won' : '')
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
    tool('adult', 'Para o adulto', 'users', 'adult', busy || !!pending) +
    listen() +
    '</div></header><div class="say">' +
    zap(win ? 'celebrating' : tone ? 'thinking' : 'speaking') +
    '<div class="bubble ' +
    tone +
    '">' +
    fala.balao(row()[1], say, tone) +
    '</div></div><section class="stage"><h2 tabindex="-1">' +
    row()[0] +
    '</h2><div class="arena">' +
    scene() +
    '</div></section><footer>' +
    (pending
      ? tool('retry', saving ? 'Guardando…' : 'Tentar de novo', 'rotate-ccw', 'main', saving)
      : (win
          ? id === 0 && r === 2
            ? tool('lab', 'Laboratório', 'flask-conical')
            : id === 3 && r === 2
              ? tool('poster', 'Baixar', 'download')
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
  if (win || busy || pending)
    for (const b of root.querySelectorAll('.arena button')) b.disabled = true
  if (speaking) voiceUI(true)
  fit()
  if (keyboard && !busy) {
    const target =
      prev?.startsWith('select:') && s.sel >= 0
        ? '.bucket'
        : prev?.startsWith('bucket:')
          ? '.token:not(.used),.group button'
          : prev?.startsWith('add:') && id === 0
            ? s.list.length === 4
              ? '.group button'
              : '.bank button'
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
// A conta recebe somente comandos do manifesto, sem o texto livre do diário.
function answer(i, j, state) {
  if (novas.tem(i)) return novas.responder(i, j, state)
  const [a, b, c] = state.picks,
    list = state.list
  switch (i) {
    case 0:
      if (!j) return state.items.join('') === '012021' ? 'types-012021-' + a : 'mixed'
      if (j === 1) {
        if (list[0] !== 1 || list[1] !== 3) return 'sequence'
        return list.includes(4) ? 'replace' : 'loop-' + [6, 8, 12][a]
      }
      return state.sel !== 3 ? 'other' : a === 0 ? 'nickname' : 'line3-points-' + b
    case 1:
      if (!j) return [...state.sent.map((n) => (n ? 'b' : 'a')), 'base']
      if (j === 1) return list.map((n) => 'p' + (n + 1))
      return 'packet-' + (a + 1)
    case 2:
      if (!j)
        return a !== 1 || b !== 1
          ? 'other'
          : state.seen.includes(2) && state.seen.includes(3)
            ? 'ice-mobile'
            : 'single'
      if (j === 1)
        return list.includes(1) || list.includes(4)
          ? 'attack'
          : list.join('') === '230'
            ? 'report-230'
            : 'sequence'
      return state.tested ? 'reply-' + a + b : 'untested'
    case 3:
      if (!j) return 'reasons-' + a + b
      if (j === 1) return b !== a ? 'distort' : c !== a ? 'attack' : 'respect'
      return !state.tested || b === 0 ? 'vote' : a === 0 ? 'cover' : a === 3 ? 'absent' : 'readable'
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
      .replace('<html lang="pt-BR">', '<html lang="pt-BR" data-faixa="inventor">')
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
  if (id === 3 && r === 2) data.poster = s.picks[0]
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
  say = id === 1 ? msg.pacote : msg.run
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
  if (k === 'journal' || k === 'adult' || k === 'lab') return show(k)
  if (k === 'poster') return savePoster()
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
  if (data.auto && say !== row()[1] && !['select', 'diff'].includes(k)) speak(say)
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
  if (mode === 'prize') {
    const n = after(id)
    name = total() === teto ? 'Rali completo!' : 'Atividade concluída!'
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
        ? tool('lab', 'Experimentar outro placar', 'flask-conical', 'extra')
        : id === 3
          ? tool('poster', 'Baixar minha chegada', 'download', 'extra')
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
    name = 'Rali Lunar'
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
        ? '<label class="switch"><input type="checkbox" ' +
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
      '<p>A rede e as conversas são simuladas. Nenhuma mensagem é enviada. A revisão é individual. Uma troca real com mediação é opcional.</p><p>' +
      (persistent
        ? 'As estrelas ficam na conta. Rascunhos e diário ficam neste navegador.'
        : 'As estrelas ficam na conta. Baixe o diário antes de sair.') +
      '</p>' +
      tool('lab', 'Laboratório do placar', 'flask-conical', 'extra') +
      tool('journal', 'Diário de testes', 'notebook-pen', 'extra') +
      (data.poster >= 0 ? tool('poster', 'Baixar minha chegada', 'download', 'extra') : '') +
      tool('close', 'Voltar', 'arrow-left', 'main')
  }
  if (mode === 'journal') {
    name = 'Diário de testes'
    const idx = id < 0 ? data.last : id
    html =
      '<small>Rali Lunar · ' +
      total() +
      ' de 12 estrelas</small><h2>' +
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
    name = 'Laboratório do placar'
    if (!studio) studio = { pts: [2, 3, 1], bonus: [false, true, false], step: 0, guess: '' }
    const x = studio,
      rows = trace(
        [1, 3, 2, 0],
        x.pts.map((p, i) => [p, x.bonus[i]]),
      ),
      end = rows[2][3]
    html =
      '<small>Rali Lunar · Teste livre</small><h2>' +
      name +
      '</h2><p>Mude um lance ou uma estrela e faça uma previsão antes de avançar. Cada estrela soma dois pontos.</p>' +
      '<div class="screen">' +
      lunar({ x: 65 + 73 * x.step, score: x.step ? rows[x.step - 1][3] : 0 }) +
      '</div>' +
      rows
        .map(
          ([old, pts, bonus, total], i) =>
            '<div class="labline"><b>Lance ' +
            (i + 1) +
            '</b>' +
            btn('minus:' + i, 'Diminuir lance ' + (i + 1), icon('minus'), '', pts === 0) +
            '<b>' +
            pts +
            '</b>' +
            btn('plus:' + i, 'Aumentar lance ' + (i + 1), icon('plus'), '', pts === 9) +
            choice(
              'bonus:' + i,
              'Bônus no lance ' + (i + 1),
              bonus,
              '',
              false,
              star(bonus) + ' +2',
            ) +
            '<b>' +
            (i < x.step ? total + ' pts' : '—') +
            '</b></div>',
        )
        .join('') +
      '<label class="predict">Previsão <input inputmode="numeric" maxlength="2" value="' +
      x.guess +
      '" ' +
      (x.step ? 'readonly' : '') +
      ' placeholder="0 a 33"></label><p role="status">' +
      (x.step === 3
        ? 'Total de ' +
          end +
          ' pontos. ' +
          (x.guess === ''
            ? 'Que lance mudaria o resultado?'
            : Number(x.guess) === end
              ? 'Sua previsão bateu!'
              : 'Compare os bônus com a sua previsão.')
        : x.step
          ? 'Total parcial de ' + rows[x.step - 1][3] + ' pontos.'
          : 'Qual será o total?') +
      '</p>' +
      (data.experiments.length > (x.step === 3 ? 1 : 0)
        ? '<p class="labcompare"><b>Teste anterior</b><br>' +
          esc(data.experiments.at(x.step === 3 ? -2 : -1)) +
          '</p>'
        : '') +
      '<div class="actions">' +
      tool('close', 'Voltar', 'arrow-left') +
      tool('step', x.step === 3 ? 'Recomeçar' : 'Passo', 'step-forward', 'main') +
      '</div>'
  }
  const scroll = modal.open && modal.className === mode ? modal.scrollTop : 0
  modal.className = mode
  modal.setAttribute('aria-label', name)
  modal.innerHTML = back + html
  if (!modal.open) modal.showModal()
  modal.scrollTop = scroll
  if (keyboard && mode !== 'lab') modal.querySelector('.close').focus({ preventScroll: true })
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
  if (mode === 'lab')
    modal.querySelector('input').oninput = (e) => {
      e.target.value = e.target.value.replace(/[^0-9]/g, '')
      studio.guess = e.target.value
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
    if (i === 0 && data.experiments.length) lines.push('Laboratório do placar', ...data.experiments)
    for (const t of data.log.filter((t) => t.id === i))
      lines.push('Rodada ' + (t.r + 1) + ' · ' + (t.ok ? 'Concluída' : 'Rever'), t.move, t.t)
  })
  port.postMessage({ type: 'diario', text: lines.join('\n') })
}
async function savePoster() {
  try {
    const im = new Image(),
      cv = document.createElement('canvas')
    im.src =
      'data:image/svg+xml;charset=utf-8,' +
      encodeURIComponent(
        lunar({ x: 295, score: 8, effect: data.poster }).replace(
          '<svg ',
          '<svg width="1440" height="720" ',
        ),
      )
    await im.decode()
    cv.width = 1440
    cv.height = 720
    cv.getContext('2d').drawImage(im, 0, 0)
    const png = await new Promise((done) => cv.toBlob(done, 'image/png'))
    if (!png) throw Error()
    port.postMessage({ type: 'manual', png })
  } catch {
    if (modal.open)
      modal.insertAdjacentHTML('beforeend', '<p>Não consegui salvar a imagem. Tente novamente.</p>')
    else tell('Não consegui salvar a imagem. Tente novamente.', 'oops')
  }
}
function dialogAction(k, a) {
  const prev = modal.className
  if (k === 'bncc') return coverage()
  if (prev === 'matrix') return show('adult')
  if (k === 'export') return saveJournal()
  if (k === 'poster') return savePoster()
  if (k === 'lab' || k === 'journal') {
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
  if (studio) {
    const x = studio
    if (k === 'step') {
      x.step = (x.step + 1) % 4
      if (x.step === 0) x.guess = ''
      if (x.step === 3) {
        const line =
          x.pts.map((v, i) => v + (x.bonus[i] ? ' + 2 ★' : '')).join('  |  ') +
          ' · Previsão ' +
          (x.guess || 'sem palpite') +
          ' · Total ' +
          x.pts.reduce((a, v, i) => a + v + (x.bonus[i] ? 2 : 0), 0)
        data.experiments.push(line)
        data.experiments = data.experiments.slice(-12)
        save()
      }
    } else {
      if (x.step) x.guess = ''
      if (k === 'bonus') x.bonus[a] = !x.bonus[a]
      else x.pts[a] += k === 'plus' ? 1 : -1
      x.step = 0
    }
    show('lab')
    if (keyboard)
      (
        modal.querySelector('[data-go="' + k + (isNaN(a) ? '' : ':' + a) + '"]:enabled') ||
        modal.querySelector('.main')
      ).focus()
  }
}

const fresh = () => ({
  list: [],
  picks: [-1, -1, -1],
  items: [-1, -1, -1, -1, -1, -1],
  sel: -1,
  step: 0,
  split: false,
  sent: [],
  path: -1,
  tested: false,
  called: -1,
  phase: 0,
  seen: [],
  trial: false,
})
const join = (xs) => xs.join('')
const block = (left, right) =>
  '<div class="board">' + left + '</div><div class="controls">' + right + '</div>'
const cap = (k, t) => '<strong class="cap">' + icon(k) + t + '</strong>'
const note = (t) => '<div class="note">' + t + '</div>'
const group = (n, t, names, wide = false) =>
  '<div role="group" aria-label="' +
  esc(t) +
  '" class="group ' +
  (wide ? 'wide' : '') +
  '"><b>' +
  t +
  '</b><div>' +
  join(
    names.map((v, i) =>
      choice(
        'pick:' + n + ':' + i,
        v,
        s.picks[n] === i,
        '',
        (id === 3 && r === 1 && n > 0 && s.picks[0] < 0) ||
          (id === 1 && ((!r && (!s.split || s.sent.length === 2)) || (r === 2 && s.called === 4))),
      ),
    ),
  ) +
  '</div></div>'
const showTitle = (a, b) => '<div class="sub"><b>' + a + '</b><span>' + b + '</span></div>'
const entries = ['“07”', '+ 5', 'Sim', '“LUA”', 'Não', '+ 3'],
  types = [0, 1, 2, 0, 2, 1],
  kinds = ['Texto', 'Número', 'Sim ou não'],
  outputs = ['O apelido', 'O total de pontos', 'Se houve bônus']
const blocks = [
  'Se há estrela, somar 2',
  'Zerar pontos',
  'Somar pontos do lance',
  'Repetir para cada lance',
  'Trocar total pelo lance',
]
const input = [
  [2, false],
  [3, true],
  [1, false],
]
function trace(list, rows = input) {
  let n = 0
  return rows.map(([pts, bonus]) => {
    const old = n
    for (const k of list.slice(2)) {
      if (k === 2) n += pts
      if (k === 4) n = pts
      if (k === 0 && bonus) n += 2
    }
    return [old, pts, bonus, n]
  })
}
function problem() {
  return s.list[0] !== 1 ? 0 : s.list[1] !== 3 ? 1 : s.list.includes(4) ? s.list.indexOf(4) : -1
}
function sortGame() {
  return block(
    '<div class="screen">' +
      lunar({ score: 5 }) +
      '</div>' +
      showTitle('Entradas do placar', s.items.filter((n) => n >= 0).length + ' de 6') +
      '<div class="tokens">' +
      join(
        entries.map((v, i) =>
          choice(
            'select:' + i,
            v,
            s.sel === i,
            'token ' + (s.items[i] === -1 ? '' : 'used'),
            false,
            v + (s.items[i] === -1 ? '' : icon('check')),
          ),
        ),
      ) +
      '</div>' +
      (s.items.every((n) => n >= 0) ? group(0, 'Saída do programa', outputs) : ''),
    cap('layers', 'Agrupe pelo uso') +
      join(
        kinds.map((name, i) =>
          btn(
            'bucket:' + i,
            name + ' · ' + (entries.filter((v, k) => s.items[k] === i).join(', ') || 'vazio'),
            [
              '<b>' +
                icon(['case-sensitive', 'hash', 'toggle-left'][i]) +
                name +
                '</b><small>' +
                ['Exibir o apelido', 'Somar pontos', 'Decidir o bônus'][i] +
                '</small>',
            ]
              .map((x) => '<div>' + x + '</div>')
              .join('') +
              '<div class="chips">' +
              (join(entries.map((v, k) => (s.items[k] === i ? '<em>' + v + '</em>' : ''))) ||
                icon('plus')) +
              '</div>',
            'bucket',
            false,
            'data-voice="' + name + '"',
          ),
        ),
      ),
  )
}
function table(headers, body, fn) {
  return (
    '<div class="table" style="--cols:' +
    headers.length +
    '">' +
    headers.map((x) => '<b>' + x + '</b>').join('') +
    body.map(fn).join('') +
    '</div>'
  )
}
function program() {
  const t = trace(s.list),
    n = s.step ? t[s.step - 1][3] : 0
  const running = s.step > 0,
    current = t[s.step - 1]
  const expr = running
    ? current[0] +
      s.list
        .slice(2)
        .map((k) =>
          k === 2 ? ' + ' + current[1] : k === 4 ? ' → ' + current[1] : current[2] ? ' + 2' : '',
        )
        .join('') +
      ' = ' +
      n
    : ''
  const calc = running
    ? '<div class="calc" role="status"><b>Lance ' +
      s.step +
      '</b><strong>' +
      expr +
      '</strong></div>'
    : ''
  return block(
    '<div class="screen">' +
      lunar({ score: n, x: 66 + 73 * s.step }) +
      '</div>' +
      table(
        ['Lance', 'Antes', 'Pontos', 'Estrela', 'Total'],
        t,
        ([old, pts, bonus, value], i) =>
          '<div class="line ' +
          (s.step === i + 1 ? 'current' : '') +
          '"><b>' +
          (i + 1) +
          '</b><span>' +
          (s.step > i ? old : '—') +
          '</span><span>+' +
          pts +
          '</span><span>' +
          (bonus ? 'Sim' : 'Não') +
          '</span><b>' +
          (s.step > i ? value : '—') +
          '</b></div>',
      ) +
      group(0, 'Sua previsão', ['6 pts', '8 pts', '12 pts']),
    (calc || showTitle('Meu programa', s.list.length + ' de 4 blocos')) +
      '<div class="program">' +
      rep(4, (i) => {
        const k = s.list[i]
        return btn(
          'drop:' + i,
          k == null ? 'Posição ' + (i + 1) : 'Retirar ' + blocks[k],
          '<b>' +
            (i + 1) +
            '</b>' +
            (k == null
              ? ['Início', 'Repetição', 'Dentro do laço', 'Dentro do laço'][i]
              : blocks[k]) +
            (k == null ? '' : icon('x')),
          'slot ' +
            (k == null ? 'empty' : 'filled') +
            (bad === 'drop:' + i ? ' bad' : '') +
            (running && i >= 2 && (k !== 0 || current[2]) ? ' executed' : ''),
          k == null,
        )
      }) +
      '</div><div class="bank">' +
      join(
        blocks.map((v, i) =>
          s.list.includes(i) || s.list.length === 4
            ? ''
            : btn('add:' + i, v, icon('plus') + v, '', s.list.length === 4),
        ),
      ) +
      '</div>' +
      (s.list.length === 4 && !s.won
        ? '<small class="editHelp">Toque num bloco para retirá-lo.</small>'
        : '') +
      tool(
        'step',
        s.step === 3 ? 'Rever lances' : s.step ? 'Próximo lance' : 'Passo',
        'step-forward',
        'step',
      ),
  )
}
const matches = ['Início 1', '+2', '+1 e ★', 'Início 2', '+3', '+1'],
  goal = [0, 2, 5, 0, 3, 4]
function second() {
  let n = 0
  return [0, 2, 3, 0, 3, 1].map((a, i) => {
    if (i === 0 || (s.picks[0] === 1 && ((s.picks[1] === 1 && i === 3) || s.picks[1] === 2))) n = 0
    n += a
    return n
  })
}
function debug() {
  const trial = !!(s.trial || s.won),
    actual = trial ? second() : [0, 2, 5, 5, 8, 9]
  const err = actual.findIndex((v, i) => goal[i] !== v)
  return block(
    showTitle(trial ? 'Novo teste' : 'Duas partidas', 'LUA · ★ vale 2') +
      table(['Etapa', 'Esperado', trial ? 'Novo total' : 'Obtido'], matches, (t, i) => {
        const shown = i < s.step,
          kind = trial && shown ? (actual[i] === goal[i] ? ' okrow' : ' wrongrow') : ''
        const val = shown ? actual[i] : '—'
        return btn(
          'diff:' + i,
          t + '. Esperado ' + goal[i] + ', obtido ' + val,
          '<b>' +
            t +
            '</b><span>' +
            goal[i] +
            '</span><b>' +
            val +
            (trial && shown ? icon(actual[i] === goal[i] ? 'check' : 'x') : '') +
            '</b>',
          'line' +
            kind +
            (s.sel === i && !trial ? ' on' : '') +
            (bad === 'diff:' + i ? ' bad' : ''),
          !s.tested || trial,
        )
      }) +
      note(
        s.won
          ? 'Todas as linhas conferem.'
          : trial && s.step > err && err >= 0
            ? 'A primeira diferença agora está na linha ' + (err + 1) + '.'
            : s.tested
              ? 'Marque a primeira diferença na tabela.'
              : 'Compare os dois totais a cada etapa.',
      ),
    cap('bug', 'Investigue a falha') +
      '<div class="codecase">' +
      icon('code-xml') +
      '<span>' +
      (trial
        ? 'Regra testada<br><b>Zerar ' +
          (s.picks[0] ? 'pontos' : 'apelido') +
          ' ' +
          ['ao abrir', 'por partida', 'por lance'][s.picks[1]]
        : 'Regra atual<br><b>Zerar só ao abrir o jogo') +
      '</b></span></div>' +
      tool('simulate', s.tested ? 'Rever teste inicial' : 'Rodar teste inicial', 'play', 'step') +
      (s.tested
        ? group(0, 'O que deve voltar a zero?', ['Apelido', 'Pontos']) +
          group(1, 'Quando?', ['Ao abrir', 'Por partida', 'Por lance'])
        : note('Hipótese · O total da primeira partida passou para a segunda.')),
  )
}
const mixedPackets = [3, 1, 0, 2]
function piece(i, n = 4) {
  const w = n === 4 ? 240 : 160
  return lunar({
    box: (i % (n / 2)) * w + ' ' + (i < n / 2 ? 0 : 120) + ' ' + w + ' 120',
    plain: true,
    ice: n === 6,
    x: n === 6 ? 265 : 134,
  })
}
function mosaic(arr, n) {
  return (
    '<div class="photoGrid" style="--n:' +
    n / 2 +
    '">' +
    rep(
      n,
      (i) =>
        '<div class="' +
        (bad === 'undo' && i === arr.findIndex((v, z) => v !== z) ? 'misplaced' : '') +
        '">' +
        (arr[i] != null ? piece(arr[i], n) : '') +
        '<b>' +
        (arr[i] == null ? (n === 6 ? '?' : i + 1) : arr[i] + 1) +
        '</b></div>',
    ) +
    '</div>'
  )
}
function network() {
  const v = s.sent.length * 2,
    done = v === 4
  function route(i) {
    const via = 'Via ' + (i ? 'B' : 'A'),
      j = s.sent.indexOf(i),
      used = j >= 0,
      active = s.path === i
    const state = used
      ? j * 2 + 1 + ' e ' + (j * 2 + 2) + ' na base'
      : active
        ? 'Selecionada'
        : 'Disponível'
    const rail =
      '<div class="rail">' +
      rep(
        3,
        (k) =>
          '<i class="' +
          (active && s.phase === k + 1 ? 'going' : '') +
          '">' +
          icon(['camera', 'router', 'monitor'][k]) +
          '<small>' +
          ['Câmera', 'Roteador ' + (i ? 'B' : 'A'), 'Base'][k] +
          '</small></i>',
      ) +
      '</div>'
    return choice(
      'pick:0:' + i,
      via + ' · ' + state,
      active,
      'pathway ' + (used ? 'arrived' : ''),
      !s.split || done,
      '<b>' +
        via +
        (used ? icon('check') : '') +
        '</b>' +
        rail +
        '<strong>' +
        (used ? state : active ? 'Par ' + (v + 1) + ' e ' + (v + 2) : '') +
        '</strong>',
    )
  }
  return block(
    showTitle('Câmera da pista', 'Foto 01') +
      (s.split
        ? mosaic([0, 1, 2, 3], 4)
        : '<div class="screen">' + lunar({ plain: true }) + '</div>') +
      tool('split', s.split ? '4 pacotes numerados' : 'Dividir a foto', 'split', 'step', s.split),
    showTitle('Rede simulada', v + ' de 4 na base') +
      route(0) +
      route(1) +
      tool(
        'send',
        done ? 'Foto recebida' : 'Enviar ' + (v + 1) + ' e ' + (v + 2),
        'send',
        'step',
        done,
      ),
  )
}
function assemble() {
  if (r === 1)
    return block(
      showTitle('Pacotes na base', '4 pacotes') +
        '<div class="packets">' +
        mixedPackets
          .map((i) =>
            choice(
              'part:' + i,
              'Pacote ' + (i + 1),
              s.list.includes(i),
              '',
              s.list.includes(i),
              piece(i) + '<b>' + (i + 1) + '</b>',
            ),
          )
          .join('') +
        '</div>',
      showTitle('Reconstrução', s.list.length + ' de 4') +
        mosaic(s.list, 4) +
        tool('undo', 'Desfazer', 'undo-2', 'step', !s.list.length),
    )
  const arr = [0, 1, 2, 3, s.called === 4 ? 4 : null, 5]
  return block(
    showTitle('Foto 02 · Pista de gelo', s.called === 4 ? '6 de 6' : '5 de 6') +
      mosaic(arr, 6) +
      note('Na chegada · 3, 6, 1, 4, 2' + (s.called === 4 ? ', 5' : '')),
    cap('package-search', 'Central de entrega') +
      group(0, 'Qual pacote falta?', ['1', '2', '3', '4', '5', '6']) +
      tool(
        'request',
        s.called === 4 ? 'Foto completa' : 'Pedir reenvio',
        'send',
        'step',
        s.called === 4,
      ),
  )
}
const chat = (i, t) =>
  '<div class="chat">' +
  face(i) +
  '<div><b>' +
  ['Debinha', 'Dedé', 'Júlio'][i] +
  '</b><p>' +
  t +
  '</p></div></div>'
const pieces = [
  'Vamos afastar o relógio?',
  'Você não testou direito.',
  'No celular, na pista de gelo,',
  'o relógio cobre os pontos.',
  'Muda isso logo.',
]
function revision() {
  const [a, b] = s.picks
  if (!r) {
    const status = (k) => (!s.seen.includes(k) ? '—' : k === 3 ? 'Cobertos' : 'Visíveis')
    const tableTests = table(
      ['Pontos', 'Computador', 'Celular'],
      ['Lua', 'Gelo'],
      (t, i) =>
        '<div class="line"><b>' +
        t +
        '</b>' +
        rep(
          2,
          (j) =>
            '<span class="' +
            (i === b && j === a ? 'chosen ' : '') +
            (s.seen.includes(i * 2 + j) ? (i * 2 + j === 3 ? 'hiddenScore' : 'reads') : '') +
            '">' +
            status(i * 2 + j) +
            '</span>',
        ) +
        '</div>',
    )
    return block(
      chat(0, chats[0]) +
        '<div class="screen ' +
        (a === 1 ? 'smallScreen' : '') +
        '">' +
        lunar({ score: 8, ice: b === 1, clock: true, overlap: a === 1 && b === 1 }) +
        '</div>',
      cap('search', 'Testes de leitura') +
        tableTests +
        group(1, 'Pista', ['Lua', 'Gelo']) +
        group(0, 'Tela', ['Computador', 'Celular']),
    )
  }
  if (r === 1)
    return block(
      cap('message-square-text', 'Meu recado') +
        '<div class="reply">' +
        rep(3, (i) =>
          btn(
            'drop:' + i,
            'Trecho ' + (i + 1) + (s.list[i] != null ? ', retirar ' + pieces[s.list[i]] : ''),
            '<b>' +
              (i + 1) +
              '</b>' +
              (pieces[s.list[i]] || ['Onde testei', 'O que observei', 'O que proponho'][i]),
            'slot ' +
              (s.list[i] == null ? 'empty' : 'filled') +
              (bad === 'drop:' + i ? ' bad' : ''),
            s.list[i] == null,
          ),
        ) +
        '</div>' +
        note('Toque no trecho para retirar.'),
      showTitle('Trechos disponíveis', s.list.length + ' de 3') +
        '<div class="phrases">' +
        join(
          pieces.map((v, i) =>
            choice(
              'add:' + i,
              v,
              s.list.includes(i),
              '',
              s.list.length === 3 && !s.list.includes(i),
            ),
          ),
        ) +
        '</div>',
    )
  return block(
    chat(0, chats[1]) +
      '<div class="screen smallScreen">' +
      lunar({ score: 8, clock: true, overlap: !s.tested, ice: true }) +
      '</div>' +
      tool(
        'update',
        s.tested ? 'Voltar à original' : 'Testar nova versão',
        s.tested ? 'undo-2' : 'play',
        'step',
      ),
    cap('messages-square', 'Minha resposta') +
      group(
        0,
        'Resultado',
        ['Valeu! Vejo os dois números no celular.', 'Tudo certo em qualquer aparelho.'],
        true,
      ) +
      group(
        1,
        'Próximo passo',
        ['Agora resolve o resto.', 'Vamos testar também no computador?'],
        true,
      ),
  )
}
const reasons = ['Perceber o fim', 'Ler os pontos']
function opinions() {
  const [a, b, c] = s.picks
  if (!r)
    return block(
      cap('users', 'Sala mediada') + chat(1, chats[2]) + chat(2, chats[3]),
      cap('ear', 'O motivo de cada um') + group(0, 'Dedé', reasons) + group(1, 'Júlio', reasons),
    )
  if (r === 1)
    return block(
      (a < 0
        ? cap('users', 'Qual efeito você prefere?')
        : chat(a === 1 ? 1 : 2, chats[a === 1 ? 2 : 3])) +
        '<div class="screen">' +
        lunar({ score: 8, x: 300, effect: a }) +
        '</div>',
      group(0, 'Minha preferência', ['Luz forte', 'Faixa discreta']) +
        group(
          1,
          'Entendo que você quer…',
          a === 1
            ? ['mudar a pontuação.', 'perceber a chegada.']
            : ['ler os pontos.', 'terminar logo a corrida.'],
        ) +
        group(
          2,
          'Minha razão',
          a === 1
            ? ['A faixa é melhor e pronto.', 'A faixa deixa os números livres.']
            : ['A luz destaca o fim da prova.', 'A luz é melhor e pronto.'],
          true,
        ),
    )
  return block(
    showTitle('Prévia da chegada', '8 pontos') +
      '<div class="screen">' +
      lunar({ score: 8, effect: a, x: 295 }) +
      '</div>' +
      (s.tested
        ? '<div class="outcome">' +
          chat(
            1,
            b === 0
              ? a === 0
                ? 'Adorei a luz!'
                : 'Prefiro a luz.'
              : a === 3
                ? 'Não percebi o fim.'
                : 'Percebi o fim!',
          ) +
          chat(
            2,
            b === 0
              ? a === 1
                ? 'Gostei da faixa!'
                : 'Prefiro a faixa.'
              : a === 0
                ? 'Os pontos sumiram.'
                : 'Li os oito pontos.',
          ) +
          '</div>'
        : note('Sala simulada · Teste sua proposta com Dedé e Júlio.')),
    cap('gamepad-2', 'Estúdio de efeitos') +
      group(0, 'Sinal de chegada', ['Flash central', 'Faixa', 'Faíscas laterais', 'Sem efeito']) +
      group(1, 'Como avaliar?', ['Votar no mais bonito', 'Checar o fim e a leitura']) +
      tool('preview', 'Simular com a turma', 'play', 'step'),
  )
}
// Os desenhos das rodadas descritas no roteiro (`telas`, em `computacao-comum/rodadas.js`).
const listas = ['phrases', 'bank']
const { meio, seta, cartao } = traco
const quadro = (alt, corpo, altura = 240) =>
  '<div class="screen">' + traco.imagem(alt, corpo, altura, '#29225f', 'race') + '</div>'
const pessoa = (x, y, c) => g(x, y, 1, dot(0, 0, 7, '#ffc793') + rect(-9, 9, 18, 17, 7, c))
const testesDaMaquina = [
  [3, 4, 12],
  [1, 6, 6],
  [0, 8, 0],
]
const rodadasDoDede = [4, 6, 5],
  rodadasDaEstrela = [3, 4, 2],
  placares = [12, 30, 18, 45, 27]
/** Segue a explicação do Dedé até o passo `n`: o total e o que apareceu na tela. */
function somar(list, n) {
  let conta = null,
    mostrado = null,
    feitas = 0
  for (const k of list.slice(0, n)) {
    if (k === 2) conta = 0
    if (k === 3 && conta !== null) conta += rodadasDoDede[feitas++]
    if (k === 0 && conta !== null && feitas)
      while (feitas < rodadasDoDede.length) conta += rodadasDoDede[feitas++]
    if (k === 1) mostrado = conta
  }
  return { conta, mostrado, feitas }
}
/** Os totais das três rodadas, com o passo da estrela e o lugar escolhidos. */
function comEstrela([passo, lugar]) {
  let conta = 0
  return rodadasDaEstrela.map((pontos, i) => {
    conta += pontos
    if (lugar === 1) {
      if (passo === 0 || (passo === 1 && i === 1)) conta += 2
      if (passo === 2 && i === 1) conta = 0
    }
    return conta
  })
}
const desenhos = {
  passeio(s) {
    return quadro(
      'Um ônibus azul com 42 lugares, 84 pessoas para levar e a pergunta: quantos ônibus?',
      rect(0, 186, 480, 54, 0, '#51409e') +
        rep(12, (i) => rect(12 + i * 40, 210, 22, 4, 2, '#c4b6ff')) +
        g(
          210,
          72,
          1,
          rect(0, 0, 232, 112, 18, dark) +
            rect(4, 4, 224, 104, 15, '#4299fc') +
            rep(4, (i) => rect(16 + i * 45, 18, 38, 34, 6, icy)) +
            rect(196, 18, 24, 80, 6, dark) +
            rect(199, 21, 18, 74, 5, icy) +
            text(24, 88, '42 lugares', 24) +
            dot(52, 112, 19, dark) +
            dot(52, 112, 9, white) +
            dot(176, 112, 19, dark) +
            dot(176, 112, 9, white),
        ) +
        rep(18, (i) =>
          pessoa(
            28 + (i % 6) * 27,
            88 + Math.floor(i / 6) * 34,
            ['#ff643d', '#15b387', gold, '#ff80a5'][i % 4],
          ),
        ) +
        meio(95, 66, '84 pessoas', 22, gold) +
        meio(326, 46, s.won ? '2 ônibus' : 'Quantos ônibus?', 24),
    )
  },
  maquina(s) {
    const [a, b, sai] = s.won ? [5, 2, 10] : (testesDaMaquina[s.sel] ?? ['?', '?', '?'])
    return quadro(
      'Uma máquina recebe dois números e devolve um. ' +
        (s.sel < 0 && !s.won ? 'Ainda sem teste.' : `Entraram ${a} e ${b}. Saiu ${sai}.`),
      cartao(22, 22, 72, 58) +
        cartao(22, 98, 72, 58) +
        meio(58, 63, a, 34, gold) +
        meio(58, 139, b, 34, gold) +
        seta(104, 51) +
        seta(104, 127) +
        rect(146, 16, 178, 146, 22, dark) +
        rect(151, 21, 168, 136, 18, purple) +
        dot(235, 76, 34, dark) +
        dot(235, 76, 27, gold) +
        rep(8, (i) => g(235, 76, 1, rect(-5, -40, 10, 13, 3, dark), i * 45)) +
        meio(235, 143, 'Máquina', 22) +
        seta(336, 89) +
        cartao(376, 56, 84, 66, '#15795e') +
        meio(418, 102, sai, 36) +
        testesDaMaquina
          .map(([x, y, z], i) => {
            const visto = s.seen.includes(i)
            return (
              cartao(22 + i * 150, 178, 138, 46, i === s.sel && !s.won ? '#6850bd' : '#3b2f86') +
              meio(91 + i * 150, 208, visto ? `${x} e ${y} → ${z}` : `${x} e ${y} → ?`, 20)
            )
          })
          .join(''),
    )
  },
  lanches(s) {
    const digitado = ['7 pessoas', 'SETE', '7'][s.picks[1]]
    const entrada = s.won || s.step ? digitado : 'sete',
      saida =
        s.won || s.step > 1 ? (s.picks[1] === 2 ? '14 lanches' : 'Parou') : s.step ? '…' : 'Parou'
    return quadro(
      `Entrou ${entrada}. O programa respondeu: ${saida}.`,
      cartao(20, 20, 440, 88, '#3b2f86') +
        text(40, 52, 'Quantas pessoas vão?', 21, icy) +
        rect(40, 62, 400, 34, 8, white) +
        text(52, 87, entrada, 23, dark) +
        cartao(20, 118, 440, 48, '#51409e') +
        meio(240, 150, 'lanches = pessoas × 2', 23) +
        cartao(20, 176, 440, 48, saida === 'Parou' ? '#a03a2a' : '#15795e') +
        meio(240, 208, saida, 25),
    )
  },
  soma(s) {
    const { conta, mostrado, feitas } = somar(s.list, s.won ? 4 : s.step)
    return quadro(
      `Pontos das rodadas: 4, 6 e 5. Total: ${conta ?? 'sem valor'}. Na tela: ${mostrado ?? 'nada'}.`,
      rodadasDoDede
        .map(
          (n, i) =>
            cartao(22 + i * 150, 20, 136, 78, i < feitas ? '#15795e' : '#51409e') +
            meio(90 + i * 150, 48, 'Rodada ' + (i + 1), 18, icy) +
            meio(90 + i * 150, 84, n, 32),
        )
        .join('') +
        cartao(22, 116, 210, 104, '#3b2f86') +
        meio(127, 148, 'Total guardado', 20, icy) +
        meio(127, 200, conta ?? '?', 44, gold) +
        cartao(248, 116, 210, 104, '#161746') +
        meio(353, 148, 'Na tela', 20, icy) +
        meio(353, 200, mostrado ?? '—', 44),
    )
  },
  estrela(s) {
    const teste = s.won || s.step > 0,
      feitas = s.won ? 3 : s.step || 3,
      totais = teste ? comEstrela(s.picks) : [3, 7, 9]
    return (
      quadro(
        'Totais depois de cada rodada: ' + totais.slice(0, feitas).join(', '),
        rodadasDaEstrela
          .map(
            (n, i) =>
              cartao(18 + i * 150, 14, 144, 104, i < feitas ? '#51409e' : '#3b2f86') +
              text(32 + i * 150, 44, 'Rodada ' + (i + 1), 20, icy) +
              text(32 + i * 150, 76, '+ ' + n, 27) +
              (i === 1 ? spark(98 + i * 150, 66, 1.45) : '') +
              text(32 + i * 150, 106, 'Total ' + (i < feitas ? totais[i] : '…'), 22, gold),
          )
          .join(''),
        132,
      ) +
      note('1 · Comece com o total em 0') +
      note('2 · Some os pontos da rodada') +
      note('3 · Se ainda houver rodada, volte ao passo 2') +
      note('4 · Mostre o total')
    )
  },
  placares(s) {
    const passo = s.won ? 5 : s.step,
      modo = s.won ? 2 : s.picks[0]
    const olhados = modo === 2 ? passo : modo === 0 ? Math.min(passo, 2) : 0
    const maior = Math.max(...placares.slice(0, olhados), 0)
    const recado = !passo
      ? 'Maior guardado: ?'
      : modo === 1
        ? 'Como comparar?'
        : 'Maior guardado: ' + maior
    return quadro(
      'Placares: jogador 1, 12. Jogador 2, 30. Jogador 3, 18. Jogador 4, 45. Jogador 5, 27. ' +
        recado,
      placares
        .map(
          (n, i) =>
            rect(
              34 + i * 88,
              180 - n * 2.7,
              60,
              n * 2.7 + 6,
              8,
              i < olhados ? (n === maior ? gold : '#8874d9') : '#51409e',
            ) +
            meio(64 + i * 88, 172 - n * 2.7, n, 22, i < olhados && n === maior ? gold : white) +
            meio(64 + i * 88, 208, 'Jogador ' + (i + 1), 16, icy),
        )
        .join('') + text(28, 32, recado, 22),
      220,
    )
  },
}
function scene() {
  if (novas.tem(id)) return novas.cena()
  return [!r ? sortGame : r === 1 ? program : debug, !r ? network : assemble, revision, opinions][
    id
  ]()
}
function ready() {
  if (novas.tem(id)) return novas.pronta()
  const [a, b, c] = s.picks,
    both = a >= 0 && b >= 0
  return [
    [
      s.items.every((n) => n >= 0) && a >= 0,
      s.list.length === 4 && a >= 0,
      s.tested && s.sel >= 0 && both,
    ],
    [s.sent.length === 2, s.list.length === 4, s.called === 4],
    [both, s.list.length === 3, both && s.tested],
    [both, both && c >= 0, both && s.tested],
  ][id][r]
}
// O que falta para o botão da ação, com o nome que está na tela.
function falta() {
  if (novas.tem(id)) return novas.falta()
  const [a, b] = s.picks
  if (!id) {
    if (!r && s.items.some((n) => n < 0))
      return s.sel < 0 ? 'Falta separar os dados. Toque em um deles e depois no grupo.' : msg.select
    if (r === 1 && s.list.length < 4) return fala.lugar(s.list.length)
    if (r === 2 && !s.tested) return 'Falta rodar o teste inicial.'
    if (r === 2 && s.sel < 0) return 'Falta tocar na primeira linha em que os totais diferem.'
  }
  if (id === 1) {
    if (!r)
      return !s.split
        ? 'Falta dividir a foto.'
        : s.path < 0
          ? 'Falta escolher a via que vai levar os pacotes.'
          : 'Falta enviar os pacotes pela via escolhida.'
    if (r === 1)
      return s.list.length
        ? 'Ainda falta colocar pacote na foto.'
        : 'Falta colocar os quatro pacotes na foto.'
    if (a >= 0) return 'Falta pedir o reenvio do pacote.'
  }
  if (id === 2 && r === 1)
    return [
      'Falta escolher o trecho que diz onde testou.',
      'Falta escolher o trecho que diz o que viu.',
      'Falta escolher o trecho que diz o que sugere.',
    ][s.list.length]
  if (id === 3 && !r)
    return a < 0 ? 'Falta escolher o motivo do Dedé.' : 'Falta escolher o motivo do Júlio.'
  if (a >= 0 && b >= 0 && !s.tested) {
    if (id === 2 && r === 2) return 'Falta testar a nova versão.'
    if (id === 3 && r === 2) return 'Falta simular com a turma.'
  }
  return fala.grupo(root.querySelector('.arena'), (n) => s.picks[n] >= 0)
}
function action() {
  if (novas.tem(id)) return novas.acao()
  return id === 0 && r
    ? 'Executar'
    : id === 2 && r
      ? 'Responder'
      : id === 3 && r === 1
        ? 'Responder'
        : 'Conferir'
}
function actionIcon() {
  if (novas.tem(id)) return novas.icone()
  return action() === 'Executar' ? 'play' : action() === 'Responder' ? 'send' : 'check'
}
function move(k, a, b) {
  if (novas.tem(id)) return novas.mover(k, a, b)
  if (k === 'pick') {
    if (id === 3 && r === 1 && a === 0 && s.picks[0] !== b) s.picks = [-1, -1, -1]
    if (id === 3 && r === 2) s.tested = false
    if (!id && r === 2) s.trial = false
    s.picks[a] = b
    if (id === 1 && !r) s.path = b
    if (id === 2 && !r && s.picks[0] >= 0 && s.picks[1] >= 0) {
      const current = s.picks[1] * 2 + s.picks[0]
      if (!s.seen.includes(current)) s.seen.push(current)
      if (current === 3 && !s.seen.includes(2)) say = msg.compare
      if (current === 2 && s.seen.includes(3)) say = msg.verify
    }
  }
  if (k === 'select') {
    s.sel = s.sel === a ? -1 : a
    if (s.sel >= 0) say = msg.select
  }
  // Os botões do quadro também dizem o que falta antes deles.
  if (
    (k === 'bucket' && s.sel < 0) ||
    (k === 'step' && s.list.length < 4) ||
    (k === 'send' && s.path < 0) ||
    (k === 'request' && s.picks[0] < 0) ||
    (k === 'preview' && s.picks.slice(0, 2).includes(-1))
  ) {
    tell(falta(), 'info')
    return true
  }
  if (k === 'bucket') {
    s.items[s.sel] = a
    s.sel = -1
    if (s.items.every((v) => v >= 0) && s.picks[0] === -1) say = msg.outputPrompt
  }
  if (k === 'add') {
    const n = s.list.indexOf(a)
    if (n < 0) s.list.push(a)
    else s.list.splice(n, 1)
    s.step = 0
    if (!id && s.list.length === 4 && s.picks[0] < 0) say = msg.ready
  }
  if (k === 'drop') {
    s.list.splice(a, 1)
    s.step = 0
  }
  if (k === 'step') {
    const x = problem()
    if (x === 0 || x === 1) {
      fail(x === 0 ? msg.start : msg.loop, 'drop:' + x)
      return true
    }
    s.step = (s.step % 3) + 1
  }
  if (k === 'simulate') {
    s.picks = [-1, -1, -1]
    s.sel = -1
    s.trial = false
    s.tested = false
    s.step = 0
    persist()
    animate(
      (i) => (s.step = i + 1),
      6,
      () => {
        s.tested = true
        persist()
        tell(msg.inspect, 'info')
      },
      300,
    )
    return true
  }
  if (k === 'diff') {
    s.sel = a
    say = msg.checkpoint
  }
  if (k === 'split') s.split = true
  if (k === 'send') {
    if (s.sent.includes(s.path)) {
      fail(msg.route, 'pick:0:' + s.path)
      return true
    }
    animate(
      (i) => (s.phase = i + 1),
      3,
      () => {
        s.sent.push(s.path)
        s.path = -1
        s.picks[0] = -1
        s.phase = 0
        persist()
        tell(s.sent.length === 2 ? msg.arrived : msg.sent, 'info')
      },
      360,
    )
    return true
  }
  if (k === 'part') s.list.push(a)
  if (k === 'undo') s.list.pop()
  if (k === 'request') {
    if (s.picks[0] !== 4) {
      fail(msg.missing, 'pick:0:' + s.picks[0])
      return true
    }
    animate(
      () => (s.called = 4),
      1,
      () => tell(msg.delivered, 'info'),
      520,
    )
    return true
  }
  if (k === 'update') s.tested = !s.tested
  if (k === 'preview') {
    s.tested = true
    if (s.picks[1] === 0) say = msg.agreed
  }
}
function check() {
  if (novas.tem(id)) return novas.conferir()
  const [a, b, c] = s.picks
  const wrong = (i, t) => fail(t, 'pick:' + i + ':' + s.picks[i])
  if (id === 0) {
    if (!r) {
      const n = s.items.findIndex((x, i) => x !== types[i])
      return n < 0 ? (a === 1 ? win() : wrong(0, msg.output)) : fail(msg.types, 'select:' + n)
    }
    if (r === 1) {
      const x = problem()
      if (x === 0 || x === 1) return fail(x ? msg.loop : msg.start, 'drop:' + x)
      s.step = 0
      return animate(
        (i) => (s.step = i + 1),
        3,
        () =>
          x >= 0
            ? fail(!s.list.includes(2) ? msg.add : msg.bonus, 'drop:' + x)
            : a !== 1
              ? wrong(0, msg.guess)
              : win(),
        600,
      )
    }
    if (s.sel !== 3) return fail(msg.diff, 'diff:' + s.sel)
    s.trial = true
    s.step = 0
    return animate(
      (i) => (s.step = i + 1),
      6,
      () =>
        a !== 1 ? wrong(0, msg.name) : b !== 1 ? wrong(1, b === 2 ? msg.rerun : msg.reset) : win(),
      400,
    )
  }
  if (id === 1) {
    if (r === 1) {
      const x = s.list.findIndex((v, i) => v !== i)
      if (x !== -1) return fail(msg.pack, 'undo')
    }
    return win()
  }
  if (id === 2) {
    if (!r)
      return a === 1 && b === 1
        ? s.seen.includes(2)
          ? win()
          : fail(msg.compare)
        : fail(s.seen.includes(3) && s.seen.includes(2) ? msg.verify : msg.repro)
    if (r === 1) {
      const x = s.list.findIndex((v, i) => v !== [2, 3, 0][i])
      return x === -1 ? win() : fail([msg.context, msg.fact, msg.request][x], 'drop:' + x)
    }
    if (a !== 0) return wrong(0, msg.reply)
    return b === 1 ? win() : wrong(1, msg.follow)
  }
  if (!r) return a === 0 && b === 1 ? win() : wrong(a !== 0 ? 0 : 1, msg.views)
  if (r === 1) return b !== a ? wrong(1, msg.other) : c !== a ? wrong(2, msg.respect) : win()
  if (b === 0) return wrong(1, msg.poll)
  if (a === 0 || a === 3) return wrong(0, a === 0 ? msg.covered : msg.invisible)
  return win()
}
function describe() {
  if (novas.tem(id)) return novas.descrever()
  if (!id && r === 1)
    return (
      s.list.map((n) => blocks[n]).join(' → ') +
      ' · Previsão ' +
      ([6, 8, 12][s.picks[0]] ?? 'pendente') +
      (s.step === 3
        ? ' · Totais ' +
          trace(s.list)
            .map((x) => x[3])
            .join(' → ')
        : '')
    )
  if (!id && r === 2)
    return (
      'Primeira diferença na linha ' +
      (s.sel + 1) +
      ' · Zerar ' +
      ['apelido', 'pontos'][s.picks[0]] +
      ' ' +
      ['ao abrir', 'por partida', 'por lance'][s.picks[1]] +
      (s.trial ? ' · Totais obtidos ' + second().join(' → ') : '')
    )
  if (!id)
    return (
      entries.map((v, i) => v + ' → ' + kinds[s.items[i]]).join(' · ') +
      ' · Saída → ' +
      outputs[s.picks[0]]
    )
  if (id === 1)
    return r === 0
      ? (s.path < 0 ? s.sent : [...s.sent, s.path]).map((n) => 'Via ' + (n ? 'B' : 'A')).join(' → ')
      : r === 1
        ? 'Ordem escolhida · ' + s.list.map((n) => n + 1).join(' → ')
        : 'Reenvio do pacote ' + (s.picks[0] + 1)
  if (id === 2 && !r)
    return (
      'Testes · ' +
      s.seen
        .map(
          (k) =>
            ['Lua no computador', 'Lua no celular', 'Gelo no computador', 'Gelo no celular'][k] +
            (k === 3 ? ' (pontos cobertos)' : ' (pontos visíveis)'),
        )
        .join(' → ') +
      ' · Escolha ' +
      (s.picks[1] ? 'Gelo' : 'Lua') +
      ' no ' +
      (s.picks[0] ? 'celular' : 'computador')
    )
  if (id === 2 && r === 1) return s.list.map((n) => pieces[n]).join(' ')
  return (
    Array.from(root.querySelectorAll('.group .on'))
      .map((b) => b.textContent)
      .join(' · ') +
    (id === 3 && r === 2
      ? ' · ' +
        Array.from(root.querySelectorAll('.outcome p'))
          .map((t) => t.textContent)
          .join(' / ')
      : '')
  )
}
restore()
map()
