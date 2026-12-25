// Horta em Rede · Inventor · Avançado
const { title, label, games, evidence, msg, articles, themes, alts, voiceCase } = roteiro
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
const blue = '#3699ff',
  green = '#10bd87',
  mint = '#84e59c'
const drop =
  path('M0 -19 Q-24 8 -10 15 Q0 22 10 15 Q24 8 0 -19', blue, dark, 3) +
  line('M-7 4Q-9 10 -4 11', white, 3)
const cloud =
  path('M14 54C-10 51 -4 21 14 21Q19 -2 44 4Q62 6 67 23C91 12 105 52 79 54Z', '#fafbff', dark, 4) +
  path('M4 37Q16 56 43 42Q68 57 91 34Q94 54 76 52H17Q5 51 4 37', '#a0dbfc')
const sprout =
  line('M1 6L-3 -27', dark, 5) +
  path('M-1 -11Q-35 -6 -35 -37Q-8 -37 -1 -11', green, dark, 3) +
  path('M-1 -20Q-5 -54 32 -55Q32 -23 -1 -20', mint, dark, 3) +
  line('M-1 -19L16 -39M-2 -11L-22 -26', '#147c54', 3)
const sensor =
  rect(-8, 28, 16, 58, 3, dark) +
  rect(-35, -8, 70, 55, 12, dark) +
  rect(-31, -4, 62, 47, 9, '#2e7acf') +
  rect(-26, 1, 52, 28, 4, '#aff8e7') +
  line('M-19 16H-9L-3 7L3 22L8 14H19', dark, 3.5) +
  dot(17, 36, 3, gold) +
  dot(7, 36, 3, mint)
const env =
  rect(0, 0, 100, 67, 11, dark) +
  rect(4, 4, 92, 59, 8, '#ffbe33') +
  path('M4 10Q4 4 10 4H90Q96 4 96 10L53 42Q50 45 45 41Z', '#fff09f') +
  line('M3 10L46 41Q50 45 54 41L97 10M4 60L35 33M96 60L66 33', dark, 4)
const battery =
  rect(6, -8, 20, 11, 3, dark) +
  rect(-2, 0, 36, 71, 6, dark) +
  rect(2, 4, 28, 63, 3, '#00bc97') +
  rect(2, 4, 28, 17, 2, '#ffbe40') +
  line('M10 12H22M16 6V18M10 58H22', dark, 3) +
  path('M17 26L8 42H15L13 53L25 35H18Z', white)
const paper =
  rect(0, 0, 90, 88, 8, dark) +
  rect(4, 4, 82, 80, 5, white) +
  rect(10, 10, 70, 14, 3, '#f34980') +
  rect(10, 31, 34, 45, 3, '#c3f5f7') +
  g(27, 70, 0.47, sprout) +
  rep(4, (i) => line('M51 ' + (35 + i * 11) + 'h25', '#5943bc', 5))
const spanner =
  path('M5 1L20 17L34 12L34 -5Q54 8 40 31L42 88Q23 104 19 88L18 36Q-5 31 5 1', '#b2c8fa', dark, 4) +
  dot(30, 84, 6, dark)
const bin =
  path('M5 13H79L71 85H13Z', '#1dbcac', dark, 4) +
  rect(0, 5, 84, 13, 4, '#76ecba') +
  line('M0 5H84V18H0ZM31 4V-3H53V4', dark, 4) +
  path(
    'M42 28L54 46H48L41 36L34 48L26 45ZM24 50L34 54L28 63H41V70H16L13 65ZM51 52L60 47L70 65L68 70H47L49 62H57Z',
    white,
  )
const emblems = [
  g(30, 5, 1.24, cloud) +
    [0, 1, 2].map((i) => g(56 + 37 * i, 83 + 7 * (i % 2), 0.64, drop)).join(''),
  g(60, 88, 1.38, sprout, -6) + g(119, 17, 0.99, sensor, 9),
  g(30, 26, 1.16, env, -6) +
    g(135, 31, 1, dot(0, 0, 22, dark) + dot(0, 0, 18, green) + line('M-10 0L-2 8L11 -8', white, 5)),
  g(70, 25, 1.1, sensor, -13) + g(119, -2, 0.99, spanner, 26),
  g(38, 13, 1.04, bin, -3) + g(137, 34, 0.94, battery, 15),
  g(32, 18, 1.02, paper, -6) +
    g(
      134,
      25,
      0.86,
      rect(0, 0, 18, 72, 3, dark) +
        rect(4, 4, 10, 66, 2, gold) +
        path('M1 71L9 92L17 71Z', '#ffccaa', dark, 3),
      18,
    ),
  g(
    46,
    8,
    1,
    path('M-8 44L46 4L100 44Z', '#f34980', dark, 4) +
      rect(4, 42, 84, 50, 4, dark) +
      rect(8, 46, 76, 42, 3, '#fff09f') +
      rep(
        2,
        (i) => rect(16 + i * 34, 53, 26, 26, 3, dark) + rect(19 + i * 34, 56, 20, 20, 2, blue),
      ),
  ),
  g(
    56,
    6,
    1,
    rect(-4, 0, 24, 74, 12, dark) +
      dot(8, 80, 19, dark) +
      rect(0, 4, 16, 70, 8, white) +
      dot(8, 80, 14, '#f34980') +
      rect(4, 30, 8, 46, 4, '#f34980') +
      rep(3, (i) => rect(44 + i * 24, 66 - i * 18, 18, 30 + i * 18, 4, dark)) +
      rep(3, (i) => rect(47 + i * 24, 69 - i * 18, 12, 24 + i * 18, 2, [green, gold, blue][i])),
  ),
  g(
    52,
    6,
    1,
    line('M20 44V26Q20 4 42 4T64 26V44', dark, 12) +
      rect(4, 40, 76, 54, 11, dark) +
      rect(8, 44, 68, 46, 8, gold) +
      dot(42, 62, 8, dark) +
      line('M42 64V78', dark, 7),
  ),
]
const badge = (i) =>
  svg(
    '-8 -1 200 114',
    emblems[i] + spark(14, 20, 0.88) + spark(172, 74, 0.95) + spark(167, 15, 0.58, '#d386ff'),
  )
const beds = ['A', 'B', 'C'],
  moist = [20, 40, 30]
function garden(
  count,
  wet = [],
  raining = [],
  amount = [],
  scan = -1,
  showSoil = false,
  names = beds,
) {
  const W = 480 / count
  return svg(
    '0 0 480 210',
    rect(0, 0, 480, 210, 20, '#d8f1ff') +
      dot(435, 33, 21, '#ffcf45') +
      path('M0 130Q86 44 211 112T480 91V201H0Z', '#89dcc1') +
      path('M0 140Q60 100 198 127T480 115V210H0Z', '#55bc91') +
      rep(count, (i) => {
        const x = i * W + W / 2,
          show = raining[i],
          n = amount[i] || 0
        return (
          (scan === i
            ? rect(W * i + 2, 2, W - 4, 206, 15, '#ffffff59') +
              rect(W * i + 4, 4, W - 8, 202, 13, 'none').replace(
                'fill="none"',
                'fill="none" stroke="#633ad9" stroke-width="5"',
              )
            : '') +
          g(x - 46, 9, 0.95, cloud) +
          (Array.isArray(show)
            ? show.map((y) => g(x + (y === 1 ? -9 : 9), y === 1 ? 72 : 103, 0.62, drop)).join('')
            : show
              ? rep(3, (j) => g(x - 33 + j * 32, 72 + 12 * ((j + show) % 3), 0.42, drop))
              : '') +
          g(x, 149, 0.91, sprout) +
          g(x - 41, 151, 0.55, sprout, -10) +
          g(x + 45, 151, 0.65, sprout, 12) +
          rect(x - 71, 146, 142, 54, 12, dark) +
          rect(x - 67, 150, 134, 46, 9, wet[i] ? '#255d9f' : '#7e4235') +
          text(
            x - 55,
            181,
            names[i] +
              '  ' +
              ((showSoil || id === 1) && count === 3
                ? moist[i] + '%'
                : n + ' gota' + (n === 1 ? '' : 's')),
            22,
          ) +
          (wet[i] ? g(x + 47, 171, 0.63, drop) : '')
        )
      }),
    'garden',
  )
}

const root = document.querySelector('main'),
  modal = document.querySelector('dialog')
const notebook = initial.drafts.notebook ?? {}
let persistent = initial.storage
const clip = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '')
const pages = (value, n) => games.map((_, i) => clip(value?.[i], n))
const integer = (n, min, max) => Number.isInteger(n) && n >= min && n <= max
const historyOf = (value) => (Array.isArray(value) ? value.slice(-24).map((x) => clip(x, 160)) : [])
const editionOf = (x) =>
  integer(x?.topic, 0, 1) && x.topic === x.image && clip(x.head, 48).trim()
    ? { topic: x.topic, image: x.image, head: clip(x.head, 48), caption: clip(x.caption, 180) }
    : null
const data = {
  stars: [...initial.stars],
  last: initial.last,
  auto: initial.auto,
  drafts: {},
  notes: pages(notebook.notes, 500),
  answers: pages(notebook.answers, 420),
  experiments: historyOf(notebook.experiments),
  tests: historyOf(notebook.tests),
  fieldwork: clip(notebook.fieldwork, 440),
  edition: editionOf(notebook.edition),
  issues: Array.isArray(notebook.issues) ? notebook.issues.map(editionOf).filter(Boolean) : [],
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
    if (!integer(draft?.r, 0, 2) || draft.r > data.stars[i]) continue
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
      new Set(v.seen).size !== v.seen.length
    )
      continue
    if (
      !valid(v.targets, 3, 3, -1) ||
      v.targets.length !== 3 ||
      !valid(v.intervals, 6, 3, 1) ||
      v.intervals.length !== (draft.r === 1 ? 2 : 3)
    )
      continue
    if (
      !integer(v.sel, -1, 2) ||
      !integer(v.step, 0, !i && draft.r ? 12 : 3) ||
      !Array.isArray(v.list) ||
      v.list.length > (i === 3 ? 4 : 3)
    )
      continue
    const entries = v.list.filter((x) => x !== null)
    if (!valid(entries, 3, 4) || new Set(entries).size !== entries.length) continue
    if (i === 1 && !draft.r && (entries.length !== v.list.length || entries.length > 2)) continue
    if (i === 5 && !draft.r && v.picks.some((n) => n > 1)) continue
    const clean = fresh()
    for (const key of ['list', 'picks', 'targets', 'seen', 'intervals', 'sel', 'step'])
      clean[key] = v[key]
    clean.custom = clip(v.custom, 48)
    clean.caption = clip(v.caption, 180)
    clean.helped = v.helped === true
    clean.tested = v.tested === true
    data.drafts[i] = { r: draft.r, s: clean }
  }
  // Em outro aparelho, recompor a capa sem atribuir ao aluno uma edição fictícia.
  if (data.stars[5] > 0 && data.stars[5] < 3 && !data.edition && !data.drafts[5]?.s)
    data.drafts[5] = { r: 0, s: null }
}
function save() {
  const {
    last,
    auto,
    drafts,
    log,
    notes,
    answers,
    experiments,
    tests,
    fieldwork,
    edition,
    issues,
  } = data
  port.postMessage({
    type: 'draft',
    last,
    auto,
    drafts: {
      ...drafts,
      notebook: { log, notes, answers, experiments, tests, fieldwork, edition, issues },
    },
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
const diaryBtn = (className = 'journal') =>
  tool('journal', 'Diário de testes', 'notebook-pen', className, busy)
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
        (data.drafts[a] || data.stars[a] % 3 ? 'Rodada ' + (nextRound + 1) : 'Horta em Rede') +
        '</small><strong>' +
        games[a].title +
        '</strong></div>' +
        icon('arrow-right'),
      'jump',
    ) +
    diaryBtn('mapDiary') +
    '<div class="tools"><b class="total">' +
    star(true) +
    total() +
    ' / ' +
    teto +
    '</b>' +
    diaryBtn() +
    tool('adult', 'Para o adulto', 'users', 'adult', busy) +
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
  if (d && [0, 1, 2].includes(d.r) && d.r <= data.stars[n]) r = d.r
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
  root.className = 'play mission h' + id + ' r' + r + (win ? ' won' : '')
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
    tool('adult', 'Para o adulto', 'users', 'adult', busy) +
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
    (canInspect
      ? tool('inspect', 'Passo a passo', 'step-forward', 'traceBtn')
      : id === 0 && !r && !busy
        ? tool('probe', 'Testar blocos', 'flask-conical', 'traceBtn')
        : '') +
    '</div><div class="arena">' +
    scene() +
    '</div></section><footer>' +
    (pending
      ? tool('retry', saving ? 'Guardando…' : 'Tentar de novo', 'rotate-ccw', 'main', saving)
      : (win
          ? id === 0 && r === 2
            ? tool('lab', 'Laboratório', 'flask-conical')
            : id === 1 && r === 2
              ? tool('valves', 'Laboratório', 'flask-conical')
              : id === 5 && r === 2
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
// Somente identificadores de alternativas do manifesto passam à API.
function answer(i, j, state) {
  if (novas.tem(i)) return novas.responder(i, j, state)
  const {
    list,
    picks: [a, b, c],
    intervals,
    seen,
  } = state
  switch (i) {
    case 0:
      if (!j) return list.join() === '2,0,1' ? 'cycle' : 'other'
      if (j === 1) return intervals[0] === 2 && intervals[1] === 4 ? 'periods' : 'other'
      return intervals[2] !== 3 ? 'frequency' : a === 1 ? 'isolated' : 'erase'
    case 1:
      if (!j) return [...list].sort().join() === '1,2' ? 'record' : 'other'
      if (j === 1) return list.join() === '2,0,1' ? 'below' : list[1] === 3 ? 'limit' : 'order'
      return a !== 0 ? 'or' : b === 1 ? 'only-a' : 'other'
    case 2:
      if (!j) return list.join() === '3,0,2' ? 'h7' : 'other'
      if (j === 1) return ['other', 'duplicate', 'missing', 'none'][a]
      return a !== 1 ? 'again' : b === 1 ? 'ack' : 'silent'
    case 3:
      if (!j) return list.join() === '1,3,0,2' ? 'production' : 'other'
      if (j === 1) return a === 1 ? 'replace' : seen.length === 2 && b === 1 ? 'repair' : 'other'
      return a !== 1 ? 'connect' : b === 0 ? 'local' : 'trash'
    case 4:
      if (!j) return state.targets.join() === '0,1,2' ? 'separate' : 'other'
      if (j === 1) return seen.length === 3 && a === 1 ? 'shop' : 'other'
      return a !== 1 ? 'rumor' : b === 0 ? 'verify' : 'failure'
    case 5:
      if (!j)
        return (a === 0 || a === 1) && a === b && (c >= 0 || state.custom?.trim())
          ? 'cover'
          : 'other'
      if (j === 1) return a !== 0 ? 'school' : b === state.image ? 'credit' : 'other'
      return !state.tested ? 'skip' : a === 0 ? 'private' : 'open'
    default:
      throw Error('Atividade desconhecida')
  }
}
let pending = null,
  saving = false
function win() {
  if (data.stars[id] > r) return award()
  pending = {
    type: 'submit',
    game: id,
    round: r,
    answer: answer(id, r, { ...s, image: data.edition?.image }),
    helped: !!s.helped,
  }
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
  if (reply.type === 'boletimErro') {
    const error = 'Não foi possível baixar a edição. Tente novamente.'
    if (modal.open) {
      const info = document.createElement('p')
      info.textContent = error
      info.setAttribute('role', 'alert')
      modal.prepend(info)
      modal.scrollTop = 0
    } else if (id >= 0) tell(error, 'oops')
    return
  }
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
      .replace('<html lang="pt-BR">', '<html lang="pt-BR" data-faixa="horta">')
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
  if (id === 5 && !r) data.edition = draft()
  if (id === 5 && r === 2) data.issues.push({ ...draft() })
  s.won = true
  data.stars[id] = Math.max(data.stars[id], r + 1)

  delete data.drafts[id]
  if (data.stars[id] > r + 1 && r < 2) data.drafts[id] = { r: r + 1, s: null }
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
  if (
    k === 'journal' ||
    k === 'adult' ||
    k === 'valves' ||
    k === 'lab' ||
    k === 'inspect' ||
    k === 'probe' ||
    k === 'sources' ||
    k === 'wall'
  )
    return show(k)
  if (k === 'files') return downloadIssue()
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
  if (k === 'hear' || k === 'headline' || k === 'review') return move(k, +a, +b)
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
  if (mode === 'probe') {
    name = 'Testar blocos'
    if (!studio) studio = { n: 0, state: 'Sem gota' }
    html =
      '<h2>' +
      name +
      '</h2><p>Crie uma gota. Depois programe a queda e a retirada. Teste as etapas em sequência.</p><div aria-live="polite">' +
      cloudBoard(studio.n) +
      note(studio.state, 'signal') +
      '</div><div class="steps">' +
      [2, 0, 1]
        .map((i) => tool('probeRun:' + i, sets[0][i], ['arrow-right', 'check', 'plus'][i]))
        .join('') +
      '</div><p>Experimente retirar a gota ainda no alto. O que acontece?</p><div class="actions">' +
      tool('restartProbe', 'Recomeçar', 'rotate-ccw') +
      tool('close', 'Montar programa', 'arrow-right', 'main') +
      '</div>'
  }
  if (mode === 'inspect') {
    name = 'Passo a passo'
    if (!studio) studio = { pos: 0, frames: traceFrames() }
    html = inspectBody()
  }
  if (mode === 'sources') {
    name = 'Pesquisa extra'
    html =
      '<h2>' +
      name +
      '</h2><p>Pesquisa opcional. Os pontos do jogo são fictícios. Abra um localizador em nova aba e confira o tipo de material, o ponto e o horário. É preciso ter internet.</p>' +
      refs +
      '<p>Se fizer a pesquisa, anote o ponto público, a fonte e a data. Não escreva o endereço de casa nem mexa em pilha estufada ou vazando.</p><label>Minha pesquisa<textarea maxlength="440" rows="4" placeholder="Ponto público, materiais, fonte e data">' +
      esc(data.fieldwork || '') +
      '</textarea></label><small>O registro fica no diário da atividade 5.</small>' +
      tool('close', 'Voltar', 'arrow-left')
  }
  if (mode === 'headline') {
    name = 'Editar a capa'
    html =
      '<h2>' +
      name +
      '</h2><p>Escreva um título sobre ' +
      themes[s.picks[0]].toLowerCase() +
      '. Não inclua nomes ou informações pessoais.</p><label>Título da capa<input maxlength="48" id="headline" value="' +
      esc(s.custom || headlines[s.picks[0]][s.picks[2]] || '') +
      '"></label><label>Minha observação · opcional<textarea maxlength="180" rows="3" id="caption" placeholder="O que você descobriu ao testar?">' +
      esc(s.caption || '') +
      '</textarea></label><small>Confira sua observação no simulador. O áudio lê o texto do simulador.</small>' +
      tool('apply', 'Aplicar à capa', 'check', 'main')
  }
  if (mode === 'review') {
    name = 'Revisar edição'
    html =
      '<h2>' +
      name +
      '</h2>' +
      issue(draft(), true) +
      (initial.narracao ? tool('hear', 'Ouvir texto base', 'volume-2', 'extra') : '') +
      tool('rewrite', 'Voltar à capa', 'pencil', 'extra') +
      tool('approve', 'Revisei a edição', 'check', 'main')
  }
  if (mode === 'wall') {
    name = 'Mural local'
    html =
      '<h2>' +
      name +
      '</h2><p>As edições ficam neste aparelho. A turma só recebe a página se um adulto a compartilhar no canal autorizado.</p>' +
      data.issues
        .map(
          (v, i) =>
            '<details><summary>Edição ' +
            (i + 1) +
            ' · ' +
            esc(v.head) +
            '</summary>' +
            issue(v, true) +
            tool('files:' + i, 'Baixar página', 'download') +
            '</details>',
        )
        .reverse()
        .join('') +
      tool('close', 'Voltar', 'arrow-left')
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
        ? tool('lab', 'Testar outro intervalo', 'flask-conical', 'extra')
        : id === 1
          ? tool('valves', 'Testar outra leitura', 'flask-conical', 'extra')
          : id === 5
            ? tool('wall', 'Abrir mural local', 'newspaper', 'extra')
            : id === 4
              ? tool('sources', 'Pesquisa extra', 'book-open', 'extra')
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
    name = 'Horta em Rede'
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
      '<p>O mural e as medições são locais. A atividade é individual. A colaboração real, a consulta externa e a circulação autorizada são extensões opcionais com mediação.</p><p>' +
      (persistent
        ? 'As estrelas ficam na conta. Rascunhos e diário ficam neste navegador.'
        : 'As estrelas ficam na conta. Baixe o diário antes de sair.') +
      '</p>' +
      tool('lab', 'Laboratório da chuva', 'flask-conical', 'extra') +
      tool('valves', 'Laboratório da rega', 'flask-conical', 'extra') +
      tool('sources', 'Fontes para descarte', 'book-open', 'extra') +
      tool('journal', 'Diário de testes', 'notebook-pen', 'extra') +
      (data.issues.length ? tool('wall', 'Mural da turma', 'newspaper', 'extra') : '') +
      tool('close', 'Voltar', 'arrow-left', 'main')
  }
  if (mode === 'journal') {
    name = 'Diário de testes'
    const idx = id < 0 ? data.last : id
    html =
      '<small>Horta em Rede · ' +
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
  if (mode === 'valves') {
    name = 'Laboratório da rega'
    if (!studio) studio = { water: 40, sky: 0, guess: -1, ran: false }
    html = compareValves(studio)
  }
  if (mode === 'lab') {
    name = 'Laboratório da chuva'
    if (!studio) studio = { period: 3, guess: '', ran: false }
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
  if (mode === 'sources') {
    const src = modal.querySelector('textarea')
    src.oninput = () => {
      data.fieldwork = src.value
      save()
    }
  }
  if (mode === 'journal') {
    const select = modal.querySelector('select')
    select.onchange = () => pageOf(+select.value)
    pageOf(+select.value)
  }
  if (mode === 'headline') modal.querySelector('input').focus()
  if (mode === 'lab')
    modal.querySelector('input').oninput = (e) => {
      studio.guess = e.target.value = e.target.value.replace(/[^0-9]/g, '')
      if (studio.ran) {
        studio.ran = false
        modal.querySelector('.signal')?.remove()
        modal.querySelector('.pulses')?.remove()
      }
    }
}
function pageOf(i) {
  const items = data.log.filter((v) => v.id === i).reverse()
  modal.querySelector('#pages').innerHTML =
    (i === 4 && data.fieldwork
      ? '<details><summary>Pesquisa extra</summary><p>' + esc(data.fieldwork) + '</p></details>'
      : '') +
    (i === 1 && data.tests.length
      ? '<details><summary>Laboratório da rega · ' +
        data.tests.length +
        ' testes</summary>' +
        data.tests
          .slice()
          .reverse()
          .map((t) => '<p>' + esc(t) + '</p>')
          .join('') +
        '</details>'
      : '') +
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
    if (i === 1 && data.tests.length) lines.push('Laboratório da rega', ...data.tests)
    if (i === 4 && data.fieldwork) lines.push('Pesquisa extra', data.fieldwork)
    if (i === 0 && data.experiments.length) lines.push('Laboratório da chuva', ...data.experiments)
    for (const t of data.log.filter((t) => t.id === i))
      lines.push('Rodada ' + (t.r + 1) + ' · ' + (t.ok ? 'Concluída' : 'Rever'), t.move, t.t)
  })
  port.postMessage({ type: 'diario', text: lines.join('\n') })
}
function dialogAction(k, a) {
  const prev = modal.className
  if (k === 'bncc') return coverage()
  if (prev === 'matrix') return show('adult')
  if (k === 'probeRun' || k === 'restartProbe') {
    if (k === 'restartProbe') studio = null
    else {
      const n = studio.n
      if (a === 2 && n) studio.state = 'Já existe uma gota. Mova ou retire essa primeiro.'
      else if (a === 2) {
        studio.n = 1
        studio.state = 'Gota criada no alto.'
      } else if (!n) studio.state = 'Não há nenhuma gota. Crie uma no alto.'
      else if (a === 0 && n === 1) {
        studio.n = 2
        studio.state = 'A gota desceu uma linha e chegou ao chão.'
      } else if (a === 0) studio.state = 'A gota já está no chão. Agora é hora de retirá-la.'
      else if (n === 1) studio.state = 'A gota ficou no alto. Este bloco só retira gotas do chão.'
      else {
        studio.n = 0
        studio.state = 'A gota saiu do chão. A cena ficou limpa.'
      }
    }
    show('probe')
    if (keyboard)
      modal.querySelector('[data-go="' + (k === 'probeRun' ? k + ':' + a : k) + '"]').focus()
    return
  }
  if (prev === 'valves' && ['water', 'sky', 'guess', 'tryValve'].includes(k)) {
    if (k === 'tryValve') {
      if (studio.guess < 0) return
      studio.ran = true
      const { water, sky, guess } = studio
      data.tests.push(
        water +
          '% · ' +
          (sky ? 'Com' : 'Sem') +
          ' chuva · Previ ' +
          predictOptions[guess] +
          ' · Resultado ' +
          predictOptions[valveResult(studio)],
      )
      data.tests = data.tests.slice(-24)
      save()
    } else {
      studio[k] = a
      if (k !== 'guess') studio.guess = -1
      studio.ran = false
    }
    show('valves')
    if (keyboard)
      (
        modal.querySelector('[data-go="' + k + ':' + a + '"]') || modal.querySelector('.endTest')
      ).focus()
    if (k === 'tryValve') modal.querySelector('.verdict').scrollIntoView({ block: 'nearest' })
    return
  }
  if (k === 'export') return saveJournal()
  if (k === 'files') return downloadIssue(a)
  if (k === 'hear') return speak(articles[draft().topic])
  if (k === 'reference') return port.postMessage({ type: 'reference', index: a })
  if (k === 'rewrite') {
    modal.close()
    r = 0
    const ed = data.edition
    start({
      ...fresh(),
      picks: [ed.topic, ed.image, -1],
      custom: ed.head,
      caption: ed.caption || '',
    })
    return
  }
  if (k === 'apply' || k === 'approve') {
    if (k === 'approve') {
      s.tested = true
      tone = bad = ''
      say = row()[1]
    } else {
      tone = bad = ''
      say = row()[1]
      s.custom = modal.querySelector('#headline').value.trim()
      s.caption = modal.querySelector('#caption').value.trim()
      s.picks[2] = -1
    }
    modal.close()
    persist()
    render()
    return
  }
  if (k === 'valves' || k === 'lab' || k === 'journal' || k === 'wall' || k === 'sources') {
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
  if (prev === 'inspect') {
    studio.pos += k === 'nextFrame' ? 1 : -1
    show('inspect')

    if (keyboard)
      (
        modal.querySelector('[data-go="' + k + '"]:enabled') ||
        modal.querySelector('[data-go="prevFrame"]:enabled') ||
        modal.querySelector('.close')
      ).focus()
    return
  }
  if (prev === 'lab' && studio) labMove(k, a)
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
function traceFrames() {
  if (id === 1)
    return beds.map(
      (letter, i) =>
        gardenView(i + 1, rule()) +
        readout(
          letter + ' · ' + moist[i] + '%',
          r === 2 ? (i === 2 ? 'Com chuva' : 'Sem chuva') : s.list[1] === 3 ? '≤ 40%' : '< 40%',
          wetRule(i, rule()) ? 'Abrir' : 'Pular',
        ) +
        note(
          moist[i] === 40
            ? 'No limite · 40 não é menor do que 40.'
            : i === 2 && r === 2
              ? 'A chuva já fornece água ao solo.'
              : 'A medida está abaixo de 40%.',
        ),
    )
  if (!r)
    return firstRain(s.list).map(
      ({ n, state }, i) => cloudBoard(n) + readout('Passo ' + (i + 1), sets[0][s.list[i]], state),
    )
  const ids = [0, r === 1 ? 1 : 2]
  return repFrames(
    12,
    (i) =>
      '<div class="scanRows">' +
      ids
        .map((n) => {
          const v = rainRun(s.intervals[n])[i]
          return (
            '<h3>' +
            beds[n] +
            ' · intervalo ' +
            s.intervals[n] +
            '</h3>' +
            readout('Pulso ' + (i + 1), v.emit ? 'Criar gota' : 'Esperar', v.created + ' criadas') +
            note('Caindo · ' + v.falling.length + ' / Retiradas · ' + v.floor)
          )
        })
        .join('') +
      '</div>' +
      (r === 2 && i === 11
        ? note('Limpeza final · ' + ['A', 'C', 'A e C'][s.picks[0]], 'signal')
        : ''),
  )
}
function repFrames(n, f) {
  return Array.from({ length: n }, (_, i) => f(i))
}
function labBody(x) {
  const n = rainRun(x.period)[11].created
  return (
    '<small>Experimento livre</small><h2>Laboratório da chuva</h2>' +
    cloudBoard(x.ran ? 2 : 1) +
    '<p>Teste qualquer intervalo de 1 a 12. Quantas gotas vão surgir em 12 pulsos?</p><div class="actions">' +
    tool('minus', 'Menos', 'minus', '', x.period === 1) +
    '<b>A cada ' +
    x.period +
    '</b>' +
    tool('plus', 'Mais', 'plus', '', x.period === 12) +
    '</div><label>Minha previsão<input type="text" inputmode="numeric" maxlength="2" value="' +
    esc(x.guess) +
    '"></label>' +
    (x.ran
      ? '<div class="pulses">' +
        rainRun(x.period)
          .map((v, i) => '<b class="' + (v.emit ? 'lit' : '') + '">' + (i + 1) + '</b>')
          .join('') +
        '</div>' +
        note(
          (Number(x.guess) === n ? 'Previsão confirmada! ' : 'Compare com sua previsão. ') +
            n +
            ' gota(s) nos pulsos destacados.',
          'signal',
        )
      : '') +
    '<div class="actions">' +
    tool('close', 'Voltar', 'arrow-left') +
    tool('runLab', 'Testar', 'play', 'main') +
    '</div>'
  )
}
function labMove(k) {
  if (k === 'runLab') {
    if (!studio.guess) return modal.querySelector('input').focus()
    studio.ran = true
    data.experiments.push(
      'Intervalo ' +
        studio.period +
        ' · Previsão ' +
        studio.guess +
        ' · Resultado ' +
        rainRun(studio.period)[11].created,
    )
    data.experiments = data.experiments.slice(-24)
    save()
  } else {
    studio.period += k === 'plus' ? 1 : -1
    studio.guess = ''
    studio.ran = false
  }
  show('lab')
  if (keyboard) modal.querySelector('input').focus()
}
const predictOptions = ['Nenhuma', 'Só OU', 'As duas']
const valveResult = ({ water, sky }) => Number(valve(water, sky, 2)) + Number(valve(water, sky, 3))
function compareValves(x) {
  const { water, sky, guess, ran } = x
  const options = (cmd, labels, values) =>
    '<div class="testRow">' +
    labels.map((label, i) => choice(cmd + ':' + values[i], label, x[cmd] === values[i])).join('') +
    '</div>'
  const result = valveResult(x)
  const compare = [2, 3]
    .map((mode, i) => {
      const on = valve(water, sky, mode)
      return (
        '<div class="rulerow"><b>Abaixo de 40% ' +
        (i ? 'OU' : 'E') +
        ' sem chuva</b><span class="' +
        (on ? 'active' : '') +
        '">' +
        icon(on ? 'droplet' : 'minus') +
        (on ? 'Abre' : 'Pula') +
        '</span></div>'
      )
    })
    .join('')
  return (
    '<small>Experimento individual</small><h2>Laboratório da rega</h2><p>Mude a leitura do sensor, preveja quais regras abrem a válvula e teste.</p>' +
    '<fieldset><legend>Umidade do solo</legend>' +
    options('water', ['30%', '39%', '40%', '41%', '60%'], [30, 39, 40, 41, 60]) +
    '</fieldset><fieldset><legend>Tempo</legend>' +
    options('sky', ['Sem chuva', 'Com chuva'], [0, 1]) +
    '</fieldset>' +
    '<fieldset><legend>Qual regra vai abrir a válvula?</legend>' +
    options('guess', predictOptions, [0, 1, 2]) +
    '</fieldset>' +
    (ran
      ? '<div class="verdict" role="status">' +
        compare +
        note(
          (result === guess ? 'Sua previsão se confirmou. ' : 'Veja o que mudou. ') +
            (water === 40 ? '40% está no limite. ' : '') +
            [
              'Nenhuma condição vale.',
              'Só uma condição vale. Para E, as duas precisam valer.',
              'As duas condições valem. Por isso E e OU abrem a válvula.',
            ][result],
          'signal',
        ) +
        '<small>Teste registrado no diário.</small></div>'
      : note('Regra E · as duas condições devem valer.<br>Regra OU · basta uma delas.')) +
    '<div class="actions">' +
    tool('close', 'Voltar', 'arrow-left', 'endTest') +
    tool('tryValve', 'Testar', 'play', 'main', guess < 0 || ran) +
    '</div>'
  )
}

const accessible = (s, label) =>
  s.replace('aria-hidden="true"', 'role="img" aria-label="' + esc(label) + '"')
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
const toggle = (arr, n) => {
  const j = arr.indexOf(n)
  if (j >= 0) arr.splice(j, 1)
  else arr.push(n)
}
const fresh = () => ({
  list: [],
  picks: [-1, -1, -1],
  seen: [],
  sel: -1,
  step: 0,
  tested: false,
  intervals: r === 1 ? [3, 3] : [2, 4, 2],
  targets: [-1, -1, -1],
  tick: 0,
  probe: -1,
})
// O que chegou do envio H8, na ordem de chegada. O terceiro é de outro envio.
const chegada = [
    ['H8 · 5/5', 'e feche'],
    ['H8 · 1/5', 'Ligue'],
    ['H7 · 3/5', 'horta'],
    ['H8 · 2/5', 'a água'],
    ['H8 · 4/5', '2 min'],
  ],
  recado = ['Ligue', 'a água', 'por', '2 min', 'e feche']
const packNames = ['H7 · 2/3 · a', 'H4 · 1/3 · Parar', 'H7 · 3/3 · horta', 'H7 · 1/3 · Regar']
const sets = [
  ['Descer uma linha', 'Retirar no chão', 'Criar no alto', 'Apagar tudo'],
  ['Se umidade < 40%', 'Abrir a válvula', 'Para cada ficha', 'Se umidade ≤ 40%'],
  packNames,
  ['Montar o sensor', 'Extrair cobre', 'Medir na horta', 'Fabricar peças'],
]
const goal = [
  [2, 0, 1],
  [2, 0, 1],
  [3, 0, 2],
  [1, 3, 0, 2],
]
const fullProgram = () => goal[id]?.every((_, i) => s.list[i] != null)
function build() {
  const labels = sets[id],
    n = goal[id].length
  return (
    sub(
      id === 2 ? 'Mensagem H7' : id === 3 ? 'Ciclo do sensor' : 'Meu programa',
      s.list.includes(null)
        ? 'Vaga ' + (s.list.indexOf(null) + 1)
        : s.list.filter((x) => x != null).length + ' de ' + n,
    ) +
    '<div class="stack">' +
    rep(n, (j) => {
      const index = s.list[j],
        b = index != null,
        k = 'drop:' + j
      return btn(
        k,
        b ? 'Retirar ' + labels[index] : 'Posição ' + (j + 1),
        '<b>' +
          (j + 1) +
          '</b>' +
          (b
            ? labels[index]
            : id === 2
              ? 'Escolha um pacote'
              : id === 3
                ? 'Escolha uma etapa'
                : 'Escolha um bloco') +
          (b ? icon('x') : ''),
        'slot ' +
          (b ? 'filled' : 'empty') +
          (bad === k ? ' bad' : '') +
          (s.step === j + 1 && id !== 1 ? ' running' : ''),
        !b,
      )
    }) +
    '</div>' +
    (fullProgram()
      ? note('Toque no item que quiser trocar.', 'minor')
      : '<div class="library">' +
        labels
          .map((v, n) => (s.list.includes(n) ? '' : btn('add:' + n, v, icon('plus') + v)))
          .join('') +
        '</div>')
  )
}
const adjust = (i) =>
  '<div class="dial"><b>' +
  beds[i] +
  ' · a cada</b>' +
  tool(
    'change:' + i + ':0',
    'Diminuir intervalo de ' + beds[i],
    'minus',
    '',
    s.intervals[i] === 1,
  ) +
  '<strong>' +
  s.intervals[i] +
  '</strong>' +
  tool('change:' + i + ':1', 'Aumentar intervalo de ' + beds[i], 'plus', '', s.intervals[i] === 6) +
  '<b>pulsos</b></div>'
function rainRun(interval, ticks = 12) {
  let falling = [],
    created = 0,
    floor = 0
  return Array.from({ length: ticks }, (_, i) => {
    const emit = (i + 1) % interval === 0
    if (emit) {
      falling.push(0)
      created++
    }
    falling = falling.map((v) => v + 1)
    floor += falling.filter((v) => v === 3).length
    falling = falling.filter((v) => v < 3)
    return { created, floor, falling, emit }
  })
}
function firstRain(list) {
  let state = 'Sem gota',
    n = 0
  return list.map((v) => {
    if (v === 2) {
      n = 1
      state = 'Criada no alto'
    }
    if (v === 0) {
      if (n === 1) {
        n = 2
        state = 'Desceu ao chão'
      } else state = 'Nada para mover'
    }
    if (v === 1) {
      if (n === 2) {
        n = 0
        state = 'Retirada do chão'
      } else state = 'Nenhuma gota no chão'
    }
    if (v === 3) {
      n = 0
      state = 'Tudo apagado'
    }
    return { state, n }
  })
}
function cloudBoard(n) {
  return svg(
    '0 0 450 214',
    rect(0, 0, 450, 214, 22, '#dff4ff') +
      dot(375, 49, 28, '#ffca52') +
      path('M0 164Q89 82 192 150T450 130V214H0Z', '#8ce0b6') +
      rect(0, 179, 450, 35, 0, '#46b484') +
      g(76, 170, 1.18, sprout) +
      g(344, 185, 0.85, sprout, 18) +
      g(151, 11, 1.54, cloud) +
      line('M224 95V171', '#6cadd9', 3) +
      (n ? g(224, n === 1 ? 104 : 165, 0.96, drop) : '') +
      text(254, 110, 'Alto', 19, dark) +
      text(254, 169, 'Chão', 19, dark),
    'garden',
  )
}
function rain() {
  if (!r) {
    const info = firstRain(s.list)[s.step - 1]
    return block(
      cloudBoard(info?.n || 0) +
        note(info ? info.state : 'Uma gota · três rotinas', info ? 'signal' : '') +
        note('Crie a gota, mova e retire.', 'minor'),
      build(),
    )
  }
  const ids = r === 1 ? [0, 1] : [0, 2],
    values = ids.map((i) => rainRun(s.intervals[i])[s.step - 1]),
    done = r === 2 && s.tested
  const ns = values.map((v, j) =>
    done && (s.picks[0] === j || s.picks[0] === 2) ? 0 : v?.created || 0,
  )
  const names = ids.map((i) => beds[i])
  const board =
    accessible(
      garden(
        2,
        [],
        values.map((v, j) => (ns[j] ? v?.falling : [])),
        ns,
        -1,
        false,
        names,
      ),
      names.map((v, j) => v + ' · ' + ns[j] + ' gotas').join(', '),
    ) +
    '<div class="pulses">' +
    rep(12, (i) => '<b class="' + (i < s.step ? 'lit' : '') + '">' + (i + 1) + '</b>') +
    '</div>' +
    note(
      done
        ? 'Antes da limpeza · A fez ' +
            (values[0]?.created || 0) +
            ' e C fez ' +
            (values[1]?.created || 0)
        : 'Pulso ' + s.step + ' de 12 · gotas criadas',
      'track',
    )
  return block(
    board,
    cap('repeat-2', 'Mesma rotina') +
      note(r === 1 ? 'Metas · A = 6 gotas e B = 3 gotas' : 'A continua a cada 2 · meta de C = 4') +
      (r === 1
        ? adjust(0) + adjust(1)
        : adjust(2) + group(0, 'Depois, limpar', ['Só A', 'Só C', 'A e C'])) +
      note('Criar → descer → retirar no chão', 'minor'),
  )
}
function gardenView(p = 0, mode = 0) {
  const yes = moist.map((v, i) => wetRule(i, mode))
  return accessible(
    garden(
      3,
      yes.map((x, i) => i < p && x),
      r === 2 ? [0, 0, 1] : [],
      [],
      p - 1,
    ),
    beds
      .map((b, i) => b + ' · ' + moist[i] + '%' + (r === 2 && i === 2 ? ' com chuva' : ''))
      .join(', '),
  )
}
const fieldNames = ['Cor da placa', 'Canteiro', 'Umidade', 'Dia da semana']
const fields = ['Verde · Verde · Verde', 'A · B · C', '20% · 40% · 30%', 'Terça · Terça · Terça']
const valve = (n, rainy, mode) =>
  mode === 2 ? n < 40 && !rainy : mode === 3 ? n < 40 || !rainy : mode === 1 ? n <= 40 : n < 40
const wetRule = (i, mode) => valve(moist[i], i === 2, mode)
function rule() {
  return r === 1 ? (s.list[1] === 3 ? 1 : 0) : s.picks[0] === 0 ? 2 : 3
}
function sensorGame() {
  if (!r)
    return block(
      gardenView() +
        note('Terça · três placas verdes') +
        join(s.list.map((i) => note(fieldNames[i] + ' · ' + fields[i], 'signal'))),
      cap('list-ordered', 'Lista de fichas') +
        sub('Campos', s.list.length + ' de 2') +
        '<div class="library">' +
        fieldNames
          .map((x, i) =>
            choice(
              'field:' + i,
              x,
              s.list.includes(i),
              '',
              s.list.length === 2 && !s.list.includes(i),
            ),
          )
          .join('') +
        '</div>' +
        note('Toque de novo para retirar um campo.', 'minor'),
    )
  const board =
    gardenView(s.step, rule()) +
    '<div class="valves">' +
    beds
      .map(
        (x, i) =>
          '<b class="' +
          (i < s.step && wetRule(i, rule()) ? 'open' : '') +
          '">' +
          x +
          ' ' +
          moist[i] +
          '% · ' +
          (i < s.step ? (wetRule(i, rule()) ? 'Regar' : 'Pular') : '—') +
          '</b>',
      )
      .join('') +
    '</div>' +
    note(r === 2 ? 'Chuva prevista · só em C' : 'Teste da horta · limite de 40%')
  return block(
    board,
    r === 1
      ? build()
      : cap('users', 'Revisão da regra') +
          group(
            0,
            'Abrir a válvula se…',
            ['Abaixo de 40% E sem chuva', 'Abaixo de 40% OU sem chuva'],
            'vertical',
          ) +
          group(1, 'Minha previsão', ['A e C', 'Só A', 'A e B', 'A, B e C'], 'two') +
          note('Nova condição · pule onde vai chover.', 'minor'),
  )
}
function network() {
  const nodes = !r
    ? s.list.map((i) => (i == null ? '—' : packNames[i].split(' · ').at(-1)))
    : r === 1
      ? s.tested && s.picks[0] === 2
        ? recado
        : chegada.map((x) => x[1])
      : ['Abrir', 'uma', 'vez']
  const title = ['H7', 'H8', 'H9'][r],
    label = !r ? 'Receptor · ' + title : r === 1 ? 'H8 · pacotes que chegaram' : 'H9 · já executada'
  const status = !r
    ? s.list.includes(null)
      ? 'Preencha a posição ' + (s.list.indexOf(null) + 1) + ' para continuar.'
      : 'Código · posição/total · trecho'
    : r === 1
      ? s.tested
        ? s.picks[0] === 2
          ? 'H8 completa · pronta para confirmar'
          : s.picks[0] === 1
            ? '5/5 repetido · a lacuna continua'
            : s.picks[0] === 3
              ? 'A mensagem continua sem abrir'
              : 'H7 é outro envio · a lacuna continua'
        : busy
          ? s.step === 0
            ? 'Pedido enviado ao transmissor'
            : 'Resposta a caminho'
          : '5 pacotes · a mensagem não abre'
      : s.tested
        ? (s.picks[0] ? '1 rega' : '2 regas') +
          ' · ' +
          (s.picks[1] ? 'Envio encerrado' : 'H9 vai voltar')
        : busy
          ? s.step === 0
            ? 'H9 voltou ao receptor'
            : s.picks[0]
              ? 'Válvula fechada'
              : 'Válvula abriu outra vez'
          : '1 rega · sem confirmação'
  const strip =
    '<div class="channel ' +
    (busy ? 'sending' : '') +
    '"><b>Transmissor</b><i></i>' +
    icon(r === 2 ? 'mail' : 'package') +
    '<i></i><b>Receptor</b></div>'
  return block(
    sub(label, r === 1 ? '5 partes' : '3 partes') +
      strip +
      '<div class="wire">' +
      icon('radio') +
      rep(nodes.length, (i) => {
        const v = nodes[i],
          filled = v && v !== '…' && v !== '—',
          foreign = !r && s.list[i] === 1
        const tag =
          !r && filled
            ? packNames[s.list[i]].split(' · ').slice(0, 2).join(' · ')
            : r === 1
              ? nodes === recado
                ? 'H8 · ' + (i + 1) + '/5'
                : chegada[i][0]
              : i + 1 + '/3'
        return (
          '<span class="' +
          (filled ? 'arrived' : '') +
          (foreign ? ' foreign' : '') +
          '"><small>' +
          tag +
          '</small><b>' +
          (v || '—') +
          '</b></span>'
        )
      }) +
      icon('laptop') +
      '</div>' +
      note(status, s.tested && s.won ? 'signal' : '') +
      (r === 2
        ? note(
            s.tested
              ? s.picks[1]
                ? 'Receptor → confirmação H9'
                : 'Receptor → sem resposta'
              : 'O transmissor repetiu H9.',
            'minor',
          )
        : ''),
    !r
      ? build()
      : r === 1
        ? cap('rotate-ccw', 'Pedir novamente') +
          group(
            0,
            'Qual pacote deve voltar?',
            ['H7 · 3/5', 'H8 · 5/5', 'H8 · 3/5', 'Nada, já são 5 pacotes'],
            'vertical',
          )
        : group(0, 'Ao receber H9 outra vez', ['Abrir de novo', 'Manter fechada']) +
          group(1, 'Resposta ao transmissor', ['Ficar em silêncio', 'Confirmar H9']),
  )
}
function pipeline() {
  const pics = [
    g(0, -21, 0.76, sensor) + g(21, -29, 0.5, spanner, 18),
    path('M-43 15L-15 -27L3 -8L15 -19L44 15Z', '#fbaf64', dark, 3) +
      line('M-19 -19L-12 -10L-6 -12L3 1', white, 4) +
      dot(-17, 12, 10, '#db7029') +
      dot(-17, 12, 6, '#ffd1a9'),
    g(-17, 25, 0.8, sprout) + g(19, -20, 0.51, sensor, 8),
    rect(-25, -22, 48, 44, 5, dark) +
      rect(-21, -18, 40, 36, 3, green) +
      rect(-10, -9, 20, 18, 2, dark) +
      rep(3, (i) => line('M-32 ' + (i * 12 - 12) + 'h10 M22 ' + (i * 12 - 12) + 'h10', dark, 5)),
  ]
  return svg(
    '0 0 480 120',
    rect(0, 0, 480, 120, 18, '#f5f1ff') +
      rep(4, (i) => {
        const v = s.list[i],
          x = 61 + i * 119
        return g(
          x,
          57,
          1,
          rect(-48, -46, 96, 96, 12, v == null ? '#e7dfff' : white) +
            (v == null ? text(-9, 11, i + 1, 30, '#6952a7') : pics[v]) +
            (i === 3 ? '' : line('M50 0H66M59 -7L66 0L59 7', '#8566de', 4)),
        )
      }),
    'chain',
  )
}
function wiring() {
  const a = s.picks[0],
    b = s.picks[1],
    c = a < 0 ? '#71678d' : a ? '#08705a' : '#a23612'
  return svg(
    '0 0 480 166',
    rect(0, 0, 480, 166, 18, '#f1edff') +
      g(77, 30, 1.02, sensor) +
      line('M122 58H195M234 58H304', c, 5) +
      (a === 0 ? line('M194 58H235', c, 5) : line('M194 58L227 33', c, 5)) +
      dot(194, 58, 7, c) +
      dot(236, 58, 7, c) +
      g(300, 17, 0.85, cloud) +
      text(45, 147, 'Sensor', 18, dark) +
      text(165, 109, a === 0 ? 'Conectado' : a === 1 ? 'Desligado' : 'Conexão', 18, c) +
      text(318, 109, 'Rede', 18, dark) +
      (b < 0
        ? text(403, 75, '?', 32, dark)
        : b
          ? g(426, 37, 0.62, rect(-12, 0, 72, 78, 9, '#955026') + line('M-15 -2H62', dark, 8))
          : g(393, 33, 0.78, bin)) +
      text(392, 147, 'Peças', 18, dark),
    'chain',
  )
}
const years = ['Reparo', 'Troca']
function machine() {
  if (!r)
    return block(
      pipeline() +
        note(
          s.list.length
            ? join(s.list.map((v, i) => (i ? ' → ' : '') + (v == null ? '…' : sets[3][v])))
            : 'Da mina até a horta',
        ),
      build(),
    )
  if (r === 1)
    return block(
      sub('Sensor · 3 anos de uso', 'Mais 2 anos') +
        '<div class="scenarios">' +
        years
          .map((x, i) =>
            choice(
              'trial:' + i,
              'Simular ' +
                x +
                (s.seen.includes(i) ? (i ? ' · 600 g retirados' : ' · 50 g retirados') : ''),
              s.sel === i,
              '',
              false,
              icon(i ? 'cpu' : 'wrench') +
                '<b>' +
                x +
                '</b><small>' +
                (s.seen.includes(i) ? (i ? '600 g retirados' : '50 g retirados') : 'Simular') +
                '</small>',
            ),
          )
          .join('') +
        '</div>' +
        note(
          [
            'Só o módulo sai. O sensor chega a 5 anos de uso.',
            'Todo o sensor sai. O aparelho novo terá 2 anos de uso.',
          ][s.sel] || 'Toque nas duas opções para comparar.',
        ) +
        '<div class="bars">' +
        [50, 600]
          .map(
            (n, i) =>
              '<div><b>' +
              years[i] +
              '</b><i style="width:' +
              (s.seen.includes(i) ? n / 8 : 0) +
              '%"></i></div>',
          )
          .join('') +
        '</div>',
      group(0, 'Menos massa descartada', years, '', s.seen.length !== 2) +
        group(1, 'Quanto a menos?', ['50 g', '550 g', '650 g'], '', s.seen.length !== 2) +
        note('Valores fictícios deste caso.', 'minor'),
    )
  return block(
    wiring() +
      note('Sem atualizações · leitura local aprovada pela equipe técnica') +
      note(
        s.picks[0] < 0
          ? 'Modo a escolher'
          : s.picks[0]
            ? 'Rede desligada · leitura na tela'
            : 'Conectado · falha sem correção',
        s.picks[0] === 1 ? 'signal' : '',
      ),
    group(0, 'Como continuar usando?', ['Reconectar à rede', 'Usar só a tela local']) +
      group(1, 'Peças sem uso', ['Coleta de eletrônicos', 'Lixo comum']),
  )
}
const parts = ['Cabo bom', 'Pilha usada', 'Sensor quebrado'],
  places = ['Reuso', 'Coleta de pilhas', 'Coleta eletrônica', 'Lixo comum']
const points = [
  ['Mercado', '300 m', 'Todos os dias', 'Só pilhas'],
  ['Oficina', '900 m', 'Terça a sábado', 'Pilhas e sensores'],
  ['Cooperativa', '600 m', 'Segunda a sexta', 'Pilhas e sensores'],
]
const refs = [
  'ABREE · Pontos de recebimento',
  'Green Eletron · Onde descartar',
  'SINIR · Eletrônicos e componentes',
]
  .map((name, i) => tool('reference:' + i, name, 'external-link', 'extra'))
  .join('')
function disposal() {
  if (!r)
    return block(
      sub('Bancada', '3 itens') +
        '<div class="parts">' +
        parts
          .map((x, i) =>
            choice(
              'item:' + i,
              x + ' · ' + (places[s.targets[i]] || 'Escolher'),
              s.sel === i,
              '',
              false,
              icon(['cable', 'battery-charging', 'cpu'][i]) +
                '<b>' +
                x +
                '</b><small>' +
                (places[s.targets[i]] || 'Escolher') +
                '</small>',
            ),
          )
          .join('') +
        '</div>',
      cap('recycle', 'Triagem') +
        group(0, s.sel < 0 ? 'Selecione um item' : parts[s.sel], places, 'two', s.sel < 0) +
        note('Simulação · peça ajuda para o descarte real.', 'minor'),
    )
  if (r === 1) {
    const pt = points[s.sel]
    return block(
      sub('Guia fictício', s.seen.length + ' de 3') +
        '<div class="places">' +
        points
          .map(([n, d], i) =>
            choice(
              'trial:' + i,
              n + ' · ' + d,
              s.sel === i,
              '',
              false,
              icon('map-pin') +
                '<span>' +
                n +
                ' · ' +
                d +
                '</span>' +
                (s.seen.includes(i) ? icon('check') : ''),
            ),
          )
          .join('') +
        '</div>' +
        note(pt ? pt[2] + ' · ' + pt[3] : 'Abra uma ficha para consultar os horários.'),
      group(
        0,
        'Quem recebe os dois no sábado?',
        ['Mercado', 'Oficina', 'Cooperativa'],
        'vertical',
        s.seen.length !== 3,
      ) + note('A visita é só uma simulação.', 'minor'),
    )
  }
  return block(
    sub('Pesquisa', 'Duas fontes') +
      note('A · Página de uma loja, de dois anos atrás, com três endereços.') +
      note('B · Localizador de uma entidade de coleta, com busca por ponto e tipo de material.') +
      tool('sources', 'Pesquisa extra', 'book-open', 'links'),
    group(0, 'Onde conferir?', ['Fonte A', 'Fonte B']) +
      group(
        1,
        'Que risco pode diminuir?',
        ['Contaminação do solo e da água', 'O ponto de coleta ficar cheio'],
        'vertical',
      ),
  )
}
const headlines = [
  ['Uma nuvem, dois ritmos', 'Seis gotas aqui, três ali'],
  ['Quando abrir a válvula?', 'Só o canteiro A precisa de água'],
]
const source = 'Simulador Horta em Rede · dados fictícios'
function cover(k) {
  return k === 0
    ? garden(2, [], [[1], [1]], [6, 3])
    : garden(3, [true, false, false], [0, 0, 1], [], -1, true)
}
function draft() {
  const [a, b, c] = s.picks
  if (!r)
    return { topic: a, caption: s.caption, head: s.custom?.trim() || headlines[a]?.[c], image: b }
  return data.edition || { topic: 0, image: 0, head: headlines[0][0] }
}
function issue(ed, full = false) {
  const { topic, head, image } = ed
  const valid = topic >= 0,
    alt = alts[image] || ''
  return (
    '<article class="issue"><small>HORTA EM REDE · ' +
    (themes[topic] || 'NOVA EDIÇÃO') +
    '</small><h3>' +
    esc(head || 'Escolha um título') +
    '</h3>' +
    (image >= 0
      ? '<div role="img" aria-label="' + alt + '">' + cover(image) + '</div>'
      : '<div class="placeholder">' + icon('image') + 'Imagem da capa</div>') +
    (valid ? '<p>' + articles[topic] + '</p>' : '') +
    (full
      ? '<p class="credit"><b>Fonte</b> · ' +
        source +
        '</p><p class="credit"><b>Descrição</b> · ' +
        alt +
        '</p>'
      : '') +
    (full && ed.caption
      ? '<p class="own"><b>Minha observação</b> · ' + esc(ed.caption) + '</p>'
      : '') +
    '</article>'
  )
}
function bulletin() {
  const [a, b, c] = s.picks,
    ed = draft()
  if (!r)
    return block(
      issue(ed),
      group(0, 'Pauta', themes) +
        group(2, 'Título', headlines[a] || ['Título 1', 'Título 2'], '', a < 0) +
        tool(
          'headline',
          s.custom || s.caption ? 'Editar minha capa' : 'Escrever título e comentário',
          'pencil',
          'write',
          a < 0,
        ) +
        group(1, 'Imagem', ['Duas nuvens', 'Três canteiros']),
    )
  if (r === 1)
    return block(
      issue(ed) + (initial.narracao ? pill('hear', 'Ouvir o texto', 'volume-2') : ''),
      group(0, 'De onde vieram as medidas?', ['Simulador da horta', 'Pesquisa na escola']) +
        group(1, 'Descrição da imagem', alts, 'vertical'),
    )
  return block(
    issue({ ...ed, caption: '' }, true),
    s.won
      ? cap('newspaper', 'Mural local · edição ' + data.issues.length) +
          note(
            persistent ? 'Edição salva neste navegador.' : 'Edição disponível nesta sessão.',
            'signal',
          ) +
          note('Use Baixar para guardar uma cópia.')
      : cap('users', 'Mural de teste') +
          note('Autorização · turma da horta') +
          pill('review', s.tested ? 'Edição revisada' : 'Revisar a página', 'eye') +
          group(0, 'Público', ['Turma autorizada', 'Internet aberta'], '', !s.tested) +
          note('Simulação neste aparelho.', 'minor'),
  )
}
function downloadIssue(n = data.issues.length - 1) {
  const ed = data.issues[n]
  if (ed)
    port.postMessage({
      type: 'boletim',
      number: n + 1,
      topic: ed.topic,
      head: ed.head,
      caption: ed.caption || '',
    })
}
// Os desenhos das rodadas descritas no roteiro (`telas`, em `computacao-comum/rodadas.js`).
const listas = ['stack', 'library']
const { meio, cartao, simbolo } = traco
const quadro = (alt, corpo, altura = 220) => traco.imagem(alt, corpo, altura, '#d8f1ff', 'garden')
const folha = (x, y, w, h, c = white) => cartao(x, y, w, h, c, dark)
const vidros = [blue, gold, '#f34980', green]
/** Uma janela no traço da rotina; `s` diz o que já foi desenhado. */
const janela = (x, y, l, { quadrado = true, dividida = true, cores = true, redonda = false }) => {
  if (!quadrado) return ''
  const lado = l / 2,
    canto = redonda ? lado : l * 0.08
  const tinta = cores
    ? dividida
      ? vidros
      : [blue, blue, blue, blue]
    : [white, white, white, white]
  const fatia = (i) => {
    const px = x + (i % 2) * lado,
      py = y + (i > 1 ? lado : 0)
    if (!redonda) return rect(px, py, lado, lado, 0, tinta[i])
    const [cx, cy] = [x + lado, y + lado]
    const [ax, ay, bx, by] = [
      [x, cy, cx, y],
      [cx, y, x + l, cy],
      [cx, y + l, x, cy],
      [x + l, cy, cx, y + l],
    ][i]
    return path(`M${cx} ${cy}L${ax} ${ay}A${lado} ${lado} 0 0 1 ${bx} ${by}Z`, tinta[i])
  }
  const grosso = Math.max(3, l * 0.05)
  return (
    rep(4, fatia) +
    (dividida ? line(`M${x + lado} ${y}V${y + l}M${x} ${y + lado}H${x + l}`, dark, grosso) : '') +
    rect(x, y, l, l, canto, 'none').replace(
      'fill="none"',
      'fill="none" stroke="' + dark + '" stroke-width="' + grosso + '"',
    )
  )
}
const ruaDasCasas = [2, 3, 1]
/** A rua com três casas; `como(n)` diz como fica a janela n, ou nada para a vaga vazia. */
const rua = (como) => {
  let n = 0
  return (
    rect(0, 176, 480, 44, 0, '#55bc91') +
    ruaDasCasas
      .map((janelas, c) => {
        const x = 12 + c * 156
        return (
          path(
            `M${x - 4} 92L${x + 72} 48L${x + 148} 92Z`,
            ['#f34980', '#ff9137', '#8058fc'][c],
            dark,
            4,
          ) +
          folha(x + 4, 90, 136, 100, '#fff6d6') +
          rep(janelas, (i) => {
            const feita = como(n++, c),
              l = feita?.grande ? 58 : 34
            const cx = x + 72 + (i - (janelas - 1) / 2) * 43,
              cy = 140
            return feita
              ? janela(cx - l / 2, cy - l / 2, l, feita)
              : rect(cx - 17, cy - 17, 34, 34, 4, 'none').replace(
                  'fill="none"',
                  'fill="none" stroke="#a99b6d" stroke-width="3" stroke-dasharray="6 7"',
                )
          }) +
          meio(x + 72, 212, 'Casa ' + (c + 1), 18, dark)
        )
      })
      .join('')
  )
}
const temperaturas = [28, 31, 33, 29, 34]
const dias = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex']
/** Segue o programa da média até o passo `n`: a conta guardada e o que apareceu na tela. */
function fazerMedia(list, n) {
  let conta = null,
    mostrado = null
  for (const k of list.slice(0, n)) {
    if (k === 4) conta = 0
    if (k === 1 && conta !== null) conta += temperaturas.reduce((a, b) => a + b, 0)
    if (k === 0 && conta !== null) conta /= 5
    if (k === 3 && conta !== null) conta /= 2
    if (k === 2) mostrado = conta
  }
  return { conta, mostrado }
}
const semanas = [
  { nome: 'Esta semana', media: 31, maior: 34 },
  { nome: 'Outra semana', media: 30, maior: 33 },
]
const desenhos = {
  janela(s) {
    const feitos = s.won ? 3 : s.step,
      list = s.list.slice(0, feitos)
    const quadrado = list.includes(2),
      dividida = quadrado && list.indexOf(3) > list.indexOf(2),
      cores = quadrado && list.indexOf(0) > list.indexOf(2)
    return quadro(
      !feitos
        ? 'A folha ainda está vazia.'
        : [
            quadrado ? 'Quadrado desenhado' : 'Ainda sem quadrado',
            dividida ? 'dividido em quatro vidros' : 'sem divisão',
            cores ? 'colorido' : 'sem cor',
            list.includes(1) ? 'com um telhado' : '',
          ]
            .filter(Boolean)
            .join(', '),
      folha(110, 12, 260, 196) +
        (list.includes(1) ? path('M150 66L240 20L330 66Z', '#f34980', dark, 5) : '') +
        (quadrado
          ? janela(180, 74, 120, { dividida, cores })
          : meio(240, 126, feitos ? 'Nada para mudar' : 'Folha vazia', 20, '#5a6288')),
    )
  },
  rua(s) {
    const n = s.won ? 6 : s.step
    return quadro(
      'Três casas, com 2, 3 e 1 janelas. Janelas desenhadas: ' + n,
      rua((i) => i < n && {}) +
        meio(240, 30, n ? 'Chamadas da rotina: ' + n : 'Uma janela em cada vaga', 21, dark),
    )
  },
  reforma(s) {
    const n = s.won ? 6 : s.step,
      onde = s.picks[0],
      grande = s.picks[1] === 2
    const mudou = (i) => (n ? (onde === 1 ? true : onde === 2 ? i < Math.min(n, 2) : i < n) : false)
    const mudancas = !n ? 0 : onde === 1 ? 1 : onde === 2 ? 1 : n
    return quadro(
      'Janelas redondas: ' + [0, 1, 2, 3, 4, 5].filter(mudou).length + ' de 6.',
      rua((i, casa) => ({ redonda: mudou(i), grande: n > 0 && grande && casa === 2 })) +
        meio(240, 30, 'Mudanças no programa: ' + mudancas, 21, dark),
    )
  },
  medidas(s) {
    const modo = s.won ? 1 : s.picks[0]
    return quadro(
      temperaturas.map((t, i) => dias[i] + ' ' + t + ' graus').join(', ') +
        '. Guardado: ' +
        (['só 34', temperaturas.join(', '), 'só 155'][modo] ?? 'nada ainda'),
      temperaturas
        .map((t, i) => {
          const h = (t - 20) * 6
          return (
            rect(38 + i * 88, 116 - h, 52, h, 7, dark) +
            rect(42 + i * 88, 120 - h, 44, h - 4, 4, t > 30 ? '#ff9137' : gold) +
            meio(64 + i * 88, 108, t, 22, dark) +
            meio(64 + i * 88, 138, dias[i], 18, dark)
          )
        })
        .join('') +
        text(16, 164, 'O programa guardou:', 18, dark) +
        (modo === 1
          ? temperaturas
              .map(
                (t, i) =>
                  folha(16 + i * 90, 172, 86, 58) +
                  meio(59 + i * 90, 200, t, 24, dark) +
                  meio(59 + i * 90, 221, 'posição ' + (i + 1), 17, '#5a6288'),
              )
              .join('')
          : folha(16, 172, 448, 58) +
            meio(240, 210, ['34', '', '155'][modo] ?? 'Nada ainda', 26, dark)),
      240,
    )
  },
  media(s) {
    const { conta, mostrado } = fazerMedia(s.list, s.won ? 4 : s.step)
    return quadro(
      'Lista: ' +
        temperaturas.join(', ') +
        '. Conta: ' +
        (conta ?? 'sem valor') +
        '. Na tela: ' +
        (mostrado ?? 'nada') +
        '.',
      temperaturas
        .map((t, i) => folha(16 + i * 90, 14, 86, 54) + meio(59 + i * 90, 51, t, 28, dark))
        .join('') +
        folha(16, 86, 218, 118, '#fff6d6') +
        meio(125, 118, 'Conta do programa', 19, dark) +
        meio(125, 178, conta ?? '?', 48, '#633ad9') +
        folha(246, 86, 218, 118, '#255d9f') +
        meio(355, 118, 'Na tela', 19) +
        meio(355, 178, mostrado === null ? '—' : mostrado + ' graus', 34),
    )
  },
  aviso(s) {
    const vistas = s.won ? 2 : s.step
    const liga = ({ media, maior }) =>
      [media >= 30, maior > 30, media > 30][s.won ? 2 : s.picks[0]] ?? false
    return quadro(
      semanas
        .map(
          (v, i) =>
            v.nome +
            ', média ' +
            v.media +
            (i < vistas ? (liga(v) ? ', aviso ligado' : ', aviso desligado') : ''),
        )
        .join('. '),
      semanas
        .map((v, i) => {
          const aceso = i < vistas && liga(v),
            x = 14 + i * 232
          return (
            folha(x, 14, 220, 192, aceso ? '#fff09f' : white) +
            meio(x + 110, 46, v.nome, 21, dark) +
            meio(x + 110, 76, 'Média ' + v.media + ' graus', 21, '#633ad9') +
            simbolo(x + 110, 124, 'bell', aceso ? '#c2410c' : '#7d84a5', 2.7) +
            meio(
              x + 110,
              188,
              i < vistas ? (aceso ? 'Aviso ligado' : 'Aviso desligado') : 'Sem teste',
              20,
              dark,
            )
          )
        })
        .join(''),
    )
  },
  perfil() {
    return quadro(
      'Ficha pública do Dedé. Cachorro: Pipoca. Nasceu em 2014. Time: Falcões.',
      folha(16, 12, 448, 196) +
        rect(19, 15, 442, 44, 9, '#633ad9') +
        text(36, 46, 'Dedé · ficha pública', 24) +
        dot(82, 122, 42, dark) +
        dot(82, 122, 38, '#dfd3ff') +
        simbolo(82, 122, 'users', '#633ad9', 2.2) +
        text(144, 96, 'Cachorro: Pipoca', 23, dark) +
        text(144, 134, 'Nasceu em: 2014', 23, dark) +
        text(144, 172, 'Time: Falcões', 23, dark),
    )
  },
  contas(s) {
    const [quais, como] = s.picks,
      feito = s.won || s.step > 0
    const chave = (i) => {
      if (!feito || quais === 2 || (quais === 0 && i)) return ['Senha antiga', '#ff9137']
      return como === 0
        ? ['Antiga + 1', '#ff9137']
        : como === 1
          ? ['Nova, repetida', blue]
          : ['Nova e só dela', [green, blue, '#8058fc'][i]]
    }
    return quadro(
      ['Jogo', 'E-mail', 'Escola'].map((nome, i) => nome + ': ' + chave(i)[0]).join('. '),
      ['Jogo', 'E-mail', 'Escola']
        .map((nome, i) => {
          const [t, c] = chave(i),
            x = 12 + i * 156
          return (
            folha(x, 14, 146, 190) +
            meio(x + 73, 46, nome, 24, dark) +
            dot(x + 73, 102, 36, dark) +
            dot(x + 73, 102, 32, c) +
            simbolo(x + 73, 102, 'key-round', white, 1.9) +
            meio(x + 73, 166, t, 17, dark) +
            (i ? '' : meio(x + 73, 190, 'vazou', 18, '#c2410c'))
          )
        })
        .join(''),
    )
  },
  mensagem(s) {
    const a = s.won ? 1 : s.step ? s.picks[0] : -1
    const depois = [
      ['Na mesma conversa', '“Pode abrir, é seguro!”'],
      ['Debinha, por ligação', '“Eu não mandei nada!”'],
      ['No computador', 'O programa já começou a agir'],
    ][a]
    return quadro(
      'Mensagem da conta da Debinha: Kkk abre logo, é só hoje! Arquivo jogo_gratis.exe. ' +
        (depois?.join(': ') ?? ''),
      folha(16, 12, 448, 118) +
        text(34, 42, 'Conta da Debinha', 19, '#633ad9') +
        text(34, 72, 'Kkk abre logo, é só hoje!', 23, dark) +
        folha(30, 84, 250, 38, '#ffe3d2') +
        simbolo(52, 103, 'file-warning', '#a03a2a', 1.05) +
        text(74, 110, 'jogo_gratis.exe', 20, dark) +
        (depois
          ? folha(16, 142, 448, 68, a === 1 ? '#dcfbef' : '#ffe3d2') +
            text(34, 168, depois[0], 17, '#5a6288') +
            text(34, 196, depois[1], 22, dark)
          : folha(16, 142, 448, 68, '#f5f1ff') + meio(240, 183, 'O que Dedé faz agora?', 21, dark)),
    )
  },
}
const scene = () =>
  novas.tem(id) ? novas.cena() : [rain, sensorGame, network, machine, disposal, bulletin][id]()
const action = () =>
  novas.tem(id)
    ? novas.acao()
    : id === 5 && r === 2
      ? 'Publicar'
      : id === 2 && r === 1
        ? 'Pedir reenvio'
        : id < 2 && !(id === 1 && !r)
          ? 'Executar'
          : 'Conferir'
const actionIcon = () =>
  novas.tem(id)
    ? novas.icone()
    : action() === 'Executar'
      ? 'play'
      : action() === 'Publicar' || action() === 'Pedir reenvio'
        ? 'send'
        : 'check'
function ready() {
  if (novas.tem(id)) return novas.pronta()
  const [a, b, c] = s.picks,
    both = a >= 0 && b >= 0
  return [
    [fullProgram(), true, a >= 0],
    [s.list.length === 2, fullProgram(), both],
    [fullProgram(), a >= 0, both],
    [fullProgram(), both && s.seen.length === 2, both],
    [s.targets.every((x) => x >= 0), a >= 0 && s.seen.length === 3, both],
    [both && (c >= 0 || !!s.custom?.trim()), both, a >= 0 && s.tested],
  ][id][r]
}
// O que falta para o botão da ação, com o nome que está na tela.
function falta() {
  if (novas.tem(id)) return novas.falta()
  const [a, b] = s.picks,
    vaga = s.list.indexOf(null)
  if ((id < 4 && !r && id !== 1) || (id === 1 && r === 1))
    return fala.lugar(vaga < 0 ? s.list.length : vaga)
  if (!id) return msg.clearPick
  if (id === 1 && !r)
    return s.list.length
      ? 'Falta escolher mais um campo.'
      : 'Falta escolher os dois campos da ficha.'
  if (id === 3 && r === 1 && s.seen.length < 2)
    return s.seen.length
      ? 'Falta simular a outra opção.'
      : 'Falta simular as duas opções: reparo e troca.'
  if (id === 4 && !r)
    return [
      'Falta escolher o destino do cabo bom.',
      'Falta escolher o destino da pilha usada.',
      'Falta escolher o destino do sensor quebrado.',
    ][s.targets.findIndex((x) => x < 0)]
  if (id === 4 && r === 1 && s.seen.length < 3)
    return s.seen.length
      ? 'Falta abrir as outras fichas do guia.'
      : 'Falta abrir as três fichas do guia.'
  if (id === 5 && r === 2 && !s.tested) return 'Falta revisar a página.'
  return fala.grupo(root.querySelector('.arena'), (n) => s.picks[n] >= 0)
}
function move(k, a, b) {
  if (novas.tem(id)) return novas.mover(k, a, b)
  if (k === 'hear') {
    speak(articles[draft().topic])
    return true
  }
  if (k === 'review' || k === 'headline') {
    show(k)
    return true
  }
  if (k === 'pick') {
    if (id === 5 && !r && a === 0 && s.picks[0] !== b) {
      s.picks[2] = -1
      s.custom = ''
      s.caption = ''
    }
    if (id === 5 && !r && a === 2) s.custom = ''
    s.picks[a] = b
    if (id === 4 && !r) s.targets[s.sel] = b
  }
  if (k === 'add') {
    const at = s.list.indexOf(null)
    if (at === -1) s.list.push(a)
    else s.list[at] = a
  }
  if (k === 'drop') {
    s.list[a] = null
    while (s.list.length && s.list.at(-1) == null) s.list.pop()
  }
  if (k === 'field') {
    if (s.list.length === 2 && !s.list.includes(a)) return
    toggle(s.list, a)
  }
  if (k === 'trial' || k === 'item') {
    s.sel = a
    if (!s.seen.includes(a)) s.seen.push(a)
    if (k === 'item') s.picks[0] = s.targets[a]
  }
  if (k === 'change') s.intervals[a] += b ? 1 : -1
  if (id !== 5 || r !== 2) {
    s.step = 0
    s.tested = false
  }
}
function check() {
  if (novas.tem(id)) return novas.conferir()
  const [a, b, c] = s.picks
  const miss = (i, msg) => fail(msg, 'pick:' + i + ':' + s.picks[i])
  const play = (n, done, time = 400) => {
    s.step = 0
    s.tested = false
    animate(
      (i) => (s.step = i + 1),
      n,
      () => {
        s.tested = true
        persist()
        done()
      },
      time,
    )
  }
  if ((id <= 3 && !r && id !== 1) || (id === 1 && r === 1)) {
    const j = goal[id].findIndex((v, i) => s.list[i] !== v)
    if (id === 0)
      return play(
        3,
        () => (j < 0 ? win() : fail(s.list[j] === 3 ? msg.stopAll : msg.order, 'drop:' + j)),
        630,
      )
    if (id === 1 && s.list[0] === 2 && s.list[2] === 1)
      return play(3, () => (j < 0 ? win() : fail(msg.limit, 'drop:1')), 590)
    if (j >= 0)
      return fail(
        id === 2 ? (s.list[j] === 1 ? msg.packet : msg.pos) : id === 3 ? msg.mine : msg.flow,
        'drop:' + j,
      )
    return win()
  }
  if (id === 0) {
    return play(
      12,
      () => {
        const n = s.intervals.map((v) => rainRun(v).at(-1).created)
        if (r === 1) {
          if (n[0] !== 6) return fail(n[0] > 6 ? msg.moreA : msg.rainA)
          return n[1] === 3 ? win() : fail(n[1] > 3 ? msg.moreB : msg.rainB)
        }
        return n[2] !== 4
          ? fail(n[2] > 4 ? msg.moreC : msg.rainC)
          : a !== 1
            ? miss(0, msg.clear)
            : win()
      },
      235,
    )
  }
  if (id === 1) {
    if (!r) return same([...s.list].sort(), [1, 2]) ? win() : fail(msg.field)
    return play(
      3,
      () =>
        a !== 0
          ? miss(0, b === 3 ? msg.trigger : msg.wrongOr)
          : b !== 1
            ? miss(1, msg.equal)
            : win(),
      620,
    )
  }
  if (id === 2)
    return play(
      2,
      () =>
        r === 1
          ? a === 2
            ? win()
            : miss(0, a === 3 ? msg.none : a === 1 ? msg.duplicate : msg.packet)
          : a !== 1 || b !== 1
            ? miss(a !== 1 ? 0 : 1, a ? msg.confirm : b ? msg.repeat : msg.ack)
            : win(),
      450,
    )
  if (id === 3)
    return r === 1
      ? a === 0 && b === 1
        ? win()
        : miss(a ? 0 : 1, a ? msg.reverse : msg.compare)
      : a === 1 && !b
        ? win()
        : miss(a === 0 ? 0 : 1, a === 0 ? msg.offline : msg.wastePart)
  if (id === 4) {
    if (!r) {
      const n = s.targets.findIndex((v, i) => v !== i)
      if (n < 0) return win()
      s.sel = n
      s.picks[0] = s.targets[n]
      return fail(msg.waste, 'item:' + n)
    }
    return r === 1
      ? a === 1
        ? win()
        : miss(0, a === 0 ? msg.other : msg.closed)
      : a === 1 && !b
        ? win()
        : miss(a === 0 ? 0 : 1, a === 0 ? msg.source : msg.damage)
  }
  if (!r) {
    if (a !== b) return miss(1, msg.cover)
    return win()
  }
  if (r === 1)
    return a || b !== draft().image ? miss(a ? 0 : 1, a ? msg.credit : msg.creditAlt) : win()
  if (a !== 0) return miss(0, msg.audience)
  win()
}
function describe() {
  if (novas.tem(id)) return novas.descrever()
  const out = [...root.querySelectorAll('.group .on')].map((x) => x.textContent).join(' · ')
  if (!id && r)
    return (
      (r === 1 ? [0, 1] : [0, 2])
        .map(
          (i) =>
            beds[i] +
            ' a cada ' +
            s.intervals[i] +
            ' → ' +
            rainRun(s.intervals[i]).at(-1).created +
            ' gotas',
        )
        .join(' · ') + (r === 2 ? ' · limpar ' + out : '')
    )
  if (id === 1 && !r) return s.list.map((i) => fieldNames[i]).join(' · ')
  if (id <= 3 && (!r || (id === 1 && r === 1))) return s.list.map((i) => sets[id][i]).join(' → ')
  if (id === 1 && r === 2)
    return out + ' · Regou ' + beds.filter((_, i) => wetRule(i, rule())).join(', ')
  if (id === 2 && r === 2)
    return (
      out +
      ' · ' +
      (s.picks[0] ? '1 rega' : '2 regas') +
      ' · ' +
      (s.picks[1] ? 'Envio encerrado' : 'H9 volta')
    )
  if (id === 4 && !r) return parts.map((v, i) => v + ' → ' + places[s.targets[i]]).join(' · ')
  return out + (id === 5 ? ' · ' + (draft().head || '') : '')
}
restore()
map()
