// Mostra em Movimento · Arquiteto · Avançado
const { title, label, games, evidence, msg, voiceCase, diagnostics } = roteiro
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

const tile = (x, y, w, h, c) => rect(x, y, w, h, 10, dark) + rect(x + 4, y + 4, w - 8, h - 8, 7, c)
const ticket =
  tile(0, 0, 114, 62, gold) +
  line('M80 6v7m0 11v7m0 11v7', dark, 4) +
  path('M41 9L48 23L64 25L52 36L55 52L41 44L27 52L30 36L18 25L34 23Z', white, dark, 3) +
  rep(4, (i) => line('M90 ' + (17 + i * 9) + 'h12', dark, 3))
const card =
  tile(0, 0, 117, 76, white) +
  rect(5, 5, 107, 14, 4, '#15cca2') +
  dot(29, 39, 11, purple) +
  path('M12 64Q29 33 46 64Z', purple) +
  line('M56 36h45M56 49h24M56 62h39', dark, 5)
const lock =
  line('M26 48V29a23 23 0 0 1 46 0v19', dark, 14) +
  line('M26 48V29a23 23 0 0 1 46 0v19', '#99b3e4', 6) +
  tile(6, 35, 86, 61, '#ff9740') +
  dot(49, 60, 10, dark) +
  rect(44, 58, 10, 22, 3, dark)
const laptop =
  tile(0, 0, 116, 77, '#8adeff') +
  path('M-8 75H124L115 86H2Z', '#788cc9', dark, 4) +
  path('M57 10L91 64H23Z', gold, dark, 4) +
  line('M57 30v13', dark, 6) +
  dot(57, 53, 3.6, dark)
const talk = (c) =>
  path('M10 0H77Q88 0 88 12V45Q88 57 77 57H32L11 73L14 57Q0 57 0 45V12Q0 0 10 0', c, dark, 4) +
  rep(3, (i) => dot(22 + 22 * i, 29, 5, dark))
const teal = '#00c59a'
const pack =
  path('M0 27L51 1L105 26V77L54 104L0 77Z', gold, dark, 4) +
  path('M54 53L105 26V77L54 104Z', '#ff8d42', dark, 4) +
  path('M0 27L51 1L105 26L54 53Z', '#ffeda5', dark, 4) +
  path('M22 16l54 26v23l12 -6V35L34 10Z', white, dark, 3) +
  line('M12 56l22 11M12 65l14 7', dark, 4)
const box =
  path('M0 15H45L58 30H119V98H0Z', orange, dark, 4) +
  g(21, 13, 0.8, card, -7) +
  path('M0 46H126L114 100H0Z', gold, dark, 4) +
  line('M47 65H78M47 79H65', dark, 6)
const network =
  line('M20 65L65 20L112 68ZM65 20V68', dark, 6) +
  tile(-2, 44, 44, 44, icy) +
  tile(43, -2, 44, 44, gold) +
  tile(90, 46, 44, 44, teal) +
  dot(20, 66, 8, white) +
  dot(65, 20, 8, white) +
  dot(112, 68, 8, white)
const chart =
  tile(1, 4, 113, 88, white) +
  rect(15, 49, 19, 29, 3, teal) +
  rect(45, 34, 19, 44, 3, purple) +
  rect(75, 18, 19, 60, 3, orange)
const folded =
  path('M0 15L37 2L77 14L119 1V88L77 101L37 89L0 103Z', icy, dark, 5) +
  path('M37 5L77 17V98L37 86Z', teal) +
  line('M2 60L39 40L78 65L115 45', white, 9)
const pin = path('M0 34Q-49 -18 0 -22Q49 -18 0 34Z', orange, dark, 4) + dot(0, 0, 9, gold)
const sunface =
  dot(43, 42, 34, dark) +
  dot(43, 42, 30, gold) +
  path('M20 82Q-8 53 32 51Q55 7 88 46Q125 44 114 82Z', icy, dark, 5) +
  line('M29 96H96M48 107H75', dark, 5)
const puzzle = rep(
  4,
  (i) =>
    tile((i % 2) * 51, Math.floor(i / 2) * 48, 48, 45, [purple, icy, teal, gold][i]) +
    dot((i % 2) * 51 + 24, Math.floor(i / 2) * 48 + 22, 9, white),
)
const arts = [
  g(24, 15, 1, network),
  g(27, 7, 1, box, -3),
  g(38, 10, 1, puzzle, -3),
  g(40, 7, 1, ticket, 10) + g(12, 45, 1, ticket, -11),
  g(28, 2, 1, sunface),
  g(29, 7, 1, folded) + g(102, 32, 1, pin),
  g(32, 9, 1, chart, -4),
  g(25, 13, 0.94, chart) + g(131, 56, 1.45, pin, 9),
  g(19, 9, 1, talk(gold), -5) + g(77, 32, 1, talk('#ff729e'), 5),
  g(28, 15, 1, laptop, 4) + g(113, 48, 0.55, pack),
  g(22, 15, 1, network) +
    g(143, 26, 1, dot(0, 0, 24, dark) + dot(0, 0, 19, white) + line('M0 -11V1L9 7', dark, 5)),
  g(14, 4, 0.8, talk(gold), -5) +
    g(
      104,
      42,
      1,
      line('M22 14L4 46M22 14L44 46', dark, 6) +
        dot(22, 12, 14, dark) +
        dot(22, 12, 10, teal) +
        dot(4, 46, 12, dark) +
        dot(4, 46, 8, icy) +
        dot(44, 46, 12, dark) +
        dot(44, 46, 8, orange),
    ),
  g(
    34,
    3,
    1,
    tile(0, 0, 116, 25, purple) +
      tile(18, 28, 98, 25, teal) +
      tile(36, 56, 80, 25, gold) +
      tile(0, 84, 116, 25, icy) +
      rep(4, (i) => rect([14, 30, 48, 14][i], 9 + i * 28, 42, 6, 3, white)),
  ),
]
// O tablet e o que entra nele: a peça, a caixa e o minério, sem ordem (a ordem é a pergunta).
const ore =
  path('M0 30L9 8L28 0L48 11L55 30L42 44H12Z', '#a9b4d6', dark, 5) +
  path('M9 8L28 0L48 11L30 21Z', '#d5dcf0', dark, 4) +
  dot(20, 33, 4.5, gold) +
  dot(38, 31, 4.5, orange)
const chip =
  line('M13 -7V51M31 -7V51M-7 13H51M-7 31H51', dark, 5) +
  tile(0, 0, 44, 44, teal) +
  rect(14, 14, 16, 16, 3, white)
const tabletArt =
  rect(24, 2, 136, 110, 14, dark) +
  rect(33, 11, 118, 92, 7, '#8adeff') +
  g(76, 19, 0.72, chip) +
  g(42, 52, 0.42, pack) +
  g(99, 58, 0.78, ore)
const badge = (i, art = arts[i]) =>
  svg(
    '-4 -3 190 120',
    art + spark(12, 30, 0.86) + spark(168, 88, 0.72) + spark(162, 9, 0.62, purple),
  )

const root = document.querySelector('main'),
  modal = document.querySelector('dialog')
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
  experiments: Array.isArray(notebook.experiments)
    ? notebook.experiments
        .slice(-100)
        .filter((x) => integer(x?.id, 0, games.length - 1))
        .map((x) => ({ id: x.id, text: clip(x.text, 420) }))
    : [],
  log: Array.isArray(notebook.log)
    ? notebook.log
        .slice(-80)
        .filter((x) => integer(x?.id, 0, games.length - 1) && integer(x.r, 0, 2))
        .map((x) => ({
          id: x.id,
          r: x.r,
          ok: x.ok === true,
          t: clip(x.t, 230),
          move: clip(x.move, 700),
        }))
    : [],
}
function restore() {
  for (const i of games.keys()) {
    const draft = initial.drafts[i]
    if (
      !integer(draft?.r, 0, 2) ||
      draft.r > data.stars[i] ||
      (data.stars[i] < 3 && draft.r !== data.stars[i])
    )
      continue
    if (novas.tem(i)) {
      const guardado = novas.retomar(i, draft)
      if (guardado) data.drafts[i] = guardado
      continue
    }
    const v = draft.s,
      j = draft.r,
      task = tasks[i * 3 + j]
    if (v === null) {
      data.drafts[i] = { r: j, s: null }
      continue
    }
    if (
      !v ||
      !Array.isArray(v.picks) ||
      v.picks.length !== 3 ||
      !v.picks.every((n, k) =>
        integer(n, -1, (task.opts?.length ?? task.groups?.[k]?.[1].length ?? 0) - 1),
      )
    )
      continue
    if (
      !integer(v.sel, 0, task.goal.length - 1) ||
      !Array.isArray(v.list) ||
      v.list.length > (task.cards?.length ?? 0) ||
      !v.list.every((n) => integer(n, 0, 2)) ||
      new Set(v.list).size !== v.list.length
    )
      continue
    const clean = {
      ...fresh(),
      list: v.list,
      picks: v.picks,
      sel: v.sel,
      helped: v.helped === true,
    }
    if (v.tested === true && integer(v.step, 1, 8)) {
      clean.tested = true
      clean.step = v.step
    }
    if (typeof v.feedback?.text === 'string' && typeof v.feedback.mark === 'string')
      clean.feedback = { text: clip(v.feedback.text, 230), mark: clip(v.feedback.mark, 20) }
    data.drafts[i] = { r: j, s: clean }
  }
}
function save() {
  const { last, auto, drafts, log, notes, answers, experiments } = data
  port.postMessage({
    type: 'draft',
    last,
    auto,
    drafts: { ...drafts, notebook: { log, notes, answers, experiments } },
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
const teto = games.length * 3
const total = () => data.stars.reduce((a, b) => a + b, 0),
  row = () => games[id].rounds[r]
const after = (i) =>
  games.map((_, j) => (i + j + 1) % games.length).find((n) => data.stars[n] < 3) ?? -1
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
let resetUndo = null,
  review = false
function pendingGame() {
  const i = data.last
  if (data.drafts[i] || data.stars[i] < 3) return i
  const drafts = Object.keys(data.drafts)
    .map(Number)
    .filter((n) => games[n])
  return drafts.at(-1) ?? after(i)
}
function nextAction() {
  if (s.won) return tool('next', r === 2 ? 'Ver conquista' : 'Continuar', 'arrow-right', 'main')
  const [filled, count] = completion(),
    blocked = !ready()
  const progress =
    blocked && count > 1 ? '<small aria-hidden="true">' + filled + '/' + count + '</small>' : ''
  const label = busy ? 'Executando…' : action()
  return btn(
    'check',
    label + (progress ? ', ' + filled + ' de ' + count + ' escolhas feitas' : ''),
    icon(busy ? 'clock' : actionIcon()) + '<span>' + label + '</span>' + progress,
    'main' + (progress ? ' waiting' : ''),
    busy,
  )
}
function restoreFeedback() {
  const saved = s.feedback
  if (
    saved &&
    (row()[4] === saved.text || diagnostics[mode()]?.includes(saved.text)) &&
    /^(drop|pick|field):[0-9](:[0-9])?$/.test(saved.mark)
  ) {
    say = saved.text
    tone = 'oops'
    bad = saved.mark
  } else {
    say = row()[1]
    tone = bad = ''
  }
}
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
    return [
      title,
      total() === teto ? msg.finish : msg.intro,
      games[pendingGame() < 0 ? 0 : pendingGame()].title,
    ]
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
  review = false
  id = -1
  bad = ''
  s = {}
  hush()
  const n = data.last,
    pick = pendingGame(),
    all = pick < 0,
    a = all ? 0 : pick,
    nextRound = data.drafts[a]?.r ?? data.stars[a] % 3,
    v = all ? 'Jogar de novo' : data.drafts[a] || data.stars[a] % 3 ? 'Continuar' : 'Começar'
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
        (data.drafts[a] || data.stars[a] % 3
          ? 'Rodada ' + (nextRound + 1) + ' de 3'
          : all
            ? teto + ' de ' + teto
            : total()
              ? games[a].stops[0]
              : 'Mostra em Movimento') +
        '</small><strong>' +
        games[a].title +
        '</strong></div>' +
        icon('arrow-right'),
      'jump',
    ) +
    diaryBtn().replace('class="journal"', 'class="mapDiary"') +
    '<div class="tools"><b class="total">' +
    star(true) +
    total() +
    ' / ' +
    teto +
    '</b>' +
    diaryBtn() +
    tool('adult', 'Sobre esta biblioteca', 'users', 'adult', busy) +
    listen() +
    '</div></header><section class="lanes">' +
    games
      .map((game, i) => {
        const n = data.stars[i],
          here = data.drafts[i]?.r ?? n % 3
        const done = n === 3 && !data.drafts[i]
        return btn(
          (done ? 'review:' : 'open:') + i,
          i +
            1 +
            '. ' +
            game.title +
            (done ? ', ver conquista' : '') +
            ', ' +
            n +
            ' de 3 estrelas. ' +
            game.stops.join(', '),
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
            icon(done ? 'badge-check' : 'chevron-right', 'nextIcon'),
          'lane lane' + i + (i > 9 ? ' lane' + (i % 10) : '') + (a === i && !all ? ' active' : ''),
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
  review = false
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
  restoreFeedback()
  persist()
  render()
  if (keyboard) {
    const h = root.querySelector('h2')
    ;(
      root.querySelector('.bad:enabled') || (h.offsetHeight ? h : root.querySelector('.back'))
    ).focus()
  }
  if (!silent && data.auto) speak(...narration(false))
}
function render() {
  const prev = document.activeElement?.dataset.go,
    win = s.won,
    g = games[id]
  const canInspect = !novas.tem(id) && !busy && !pending && s.tested && frames().length > 0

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
    stars(r + (win ? 1 : 0), !win).replace(
      'aria-label="',
      'aria-label="Rodada ' + (r + 1) + ' de 3. ',
    ) +
    '<div class="tools">' +
    diaryBtn() +
    tool('adult', 'Sobre esta biblioteca', 'users', 'adult', busy) +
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
      : !busy && labNames[id]
        ? tool('lab', 'Simular', 'flask-conical', 'traceBtn')
        : '') +
    '</div><div class="arena">' +
    scene() +
    '</div></section><footer>' +
    (pending
      ? tool('retry', saving ? 'Guardando…' : 'Tentar de novo', 'rotate-ccw', 'main', saving)
      : (win
          ? extraAction()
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
                ))) + nextAction()) +
    '</footer>'
  if (pending)
    for (const b of root.querySelectorAll(
      'button:not([data-go=retry]):not([data-go=map]):not([data-go=listen])',
    ))
      b.disabled = true
  if (win || busy || pending)
    for (const b of root.querySelectorAll('.arena button:not(.source)')) b.disabled = true
  if (speaking) voiceUI(true)
  fit()
  if (keyboard && !busy) {
    const target = prev?.startsWith('drop:')
      ? '.library button:enabled'
      : prev?.startsWith('set:')
        ? ready()
          ? '.main:enabled'
          : '.options button:enabled'
        : prev?.startsWith('add:')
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
  const steps = novas.tem(id) ? [] : frames().map((f) => f.caption)
  data.log.push({
    id,
    r,
    ok,
    t,
    move: describe() + (steps.length ? ' · ' + steps.join(' / ') : ''),
  })
  data.log = data.log.slice(-80)
  save()
}
function fail(t, k = '') {
  s.feedback = { text: t, mark: k }
  s.errou = true
  persist()
  log(false, t)
  tell(engano(t), 'oops', k)
}
// Registra os blocos na ordem escolhida. Planos diferentes podem produzir o mesmo resultado.
function answer(i, j, state) {
  if (novas.tem(i)) return novas.responder(i, j, state)
  const { cards, fields, goal } = tasks[i * 3 + j]
  if (cards) return state.list.map((n) => 'bloco-' + n)
  const picks = state.picks.slice(0, goal.length)
  if (i === 0 && j) {
    const last = routes(picks, j === 2).at(-1)
    if (!last.error) return 'chegada'
    return last.edges.includes('GH') && j === 2 ? 'fechado' : 'conflito'
  }
  if (fields || (i === 1 && !j)) {
    const diff = picks.findIndex((x, k) => x !== goal[k])
    return diff < 0 ? 'valores-' + picks.join('-') : 'rever-' + diff
  }
  return 'plano-' + picks.join('-')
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
      .replace('<html lang="pt-BR">', '<html lang="pt-BR" data-faixa="mostra">')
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
    btn(
      'adult',
      'Voltar para Sobre esta biblioteca',
      icon('arrow-left') + 'Sobre esta biblioteca',
      'backAdult',
    ) + '<p>Abrindo a conferência…</p>'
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
  say = msg.veja[mode()] ?? (id > 5 ? msg.efeito : msg.run)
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
  if (k === 'map' && id >= 0) {
    const n = id
    map()
    if (keyboard) root.querySelector('.lane' + n).focus()
    return
  }
  if (busy) return
  if (k === 'review') {
    review = true
    id = +a
    r = 2
    s = {}
    return show('prize')
  }
  if (k === 'open') return enter(+a)
  if (k === 'fonte') return port.postMessage({ type: 'fonte' })
  if (k === 'download') return downloadWork()
  if (['journal', 'adult', 'lab', 'inspect', 'design'].includes(k)) {
    return show(k)
  }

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
    delete s.feedback
    check()
    return
  }

  resetUndo = null
  tone = bad = ''
  say = row()[1]
  delete s.feedback
  if (move(k, +a, +b)) return
  persist()
  render()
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

let returnTo = '',
  previousFrame = 0
function show(mode) {
  hush()
  let name = '',
    html = ''
  if (mode === 'adult') {
    name = title
    html =
      '<small>' +
      label +
      '</small><h2>' +
      title +
      '</h2><p>13 e 14 anos · ' +
      games.length +
      ' atividades · ' +
      teto +
      ' rodadas</p>' +
      (initial.narracao
        ? '<label><input type="checkbox" ' +
          (data.auto ? 'checked' : '') +
          '> Narrar as rodadas automaticamente</label>'
        : '') +
      '<p>Peça uma previsão antes de executar. Em Simular, mude uma condição por vez. Use Anotar no diário para comparar os testes. As simulações são opcionais e não valem estrelas.</p>' +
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
      '<p>O estudante controla todos os módulos e as equipes simuladas. Em EF08CO04 e EF09CO02, o diário registra o trabalho individual. Para observar colaboração real, proponha uma troca opcional de soluções com mediação, sem dados pessoais. Isso não altera a pontuação.</p><p>' +
      (persistent
        ? 'As estrelas ficam na conta. Rascunhos e diário ficam neste navegador.'
        : 'As estrelas ficam na conta. Baixe o diário antes de sair.') +
      '</p>' +
      tool('lab', 'Simular a rede', 'flask-conical', 'extra') +
      tool('journal', 'Diário de testes', 'notebook-pen', 'extra') +
      tool('close', 'Voltar', 'arrow-left', 'main')
  }
  if (mode === 'inspect') {
    name = 'Passo a passo'
    studio ??= { pos: 0, frames: traceFrames() }
    html = inspectBody()
  }
  if (mode === 'lab') {
    studio ??= setupLab()
    name = labNames[studio.owner]
    html = labBody(studio)
  }
  if (mode === 'prize') {
    const n = review && total() < teto ? pendingGame() : after(id)
    name = review
      ? 'Sua conquista'
      : total() === teto
        ? 'Mostra concluída!'
        : 'Atividade concluída!'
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
      ' estrelas</p><div class="ask"><b>' +
      (id === 7 ? 'Minha proposta de intervenção' : 'Desafio para explicar') +
      '</b>' +
      (id === 7
        ? '<p>Escola Sul · 3 de 5 travessias sem rampa. Compare a contagem antes e depois da obra.</p>'
        : '') +
      '<p>' +
      games[id].ask +
      '</p>' +
      listen() +
      '<label>Minha explicação · opcional<textarea class="response" rows="2" maxlength="420" placeholder="' +
      (id === 7 ? 'Proponho… Isso ajudaria…' : 'Minha hipótese…') +
      '">' +
      esc(data.answers[id] || '') +
      '</textarea></label><small>Evite nomes e informações pessoais.</small></div>' +
      (id === 7 ? tool('download', downloadName(), 'download', 'extra') : '') +
      (review
        ? tool('open:' + id, 'Jogar de novo', 'rotate-ccw', 'extra')
        : id === 0
          ? tool('lab', 'Testar outro caso', 'flask-conical', 'extra')
          : id === 7
            ? ''
            : tool('journal', 'Abrir meu diário', 'notebook-pen', 'extra')) +
      (n >= 0 ? '<p class="nextLabel">A seguir · ' + games[n].title + '</p>' : '') +
      '<div class="actions">' +
      tool('home', 'Mapa', 'layout-grid') +
      tool(
        n < 0 ? 'export' : 'open:' + n,
        n < 0 ? 'Baixar diário' : review && data.drafts[n] ? 'Continuar' : 'Próxima atividade',
        n < 0 ? 'download' : 'arrow-right',
        'main',
      ) +
      '</div>'
  }
  if (mode === 'journal') {
    name = 'Diário de testes'
    const idx = id < 0 ? data.last : id
    html =
      '<small>' +
      title +
      ' · ' +
      total() +
      ' de ' +
      teto +
      ' estrelas</small><h2>' +
      name +
      '</h2><p>Compare seus testes e anote o que mudou. Evite dados pessoais.</p><label>Atividade<select>' +
      games
        .map(
          (v, i) =>
            '<option value="' +
            i +
            '" ' +
            (idx === i ? 'selected' : '') +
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
  const scroll = modal.open && modal.className === mode ? modal.scrollTop : 0
  modal.className = mode
  modal.setAttribute('aria-label', name)
  modal.innerHTML = btn('close', 'Fechar', icon('x'), 'close') + html
  if (!modal.open) modal.showModal()
  else if (keyboard) modal.querySelector('.close').focus({ preventScroll: true })
  modal.scrollTop = scroll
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
    if (data.auto && !review) speak(games[id].ask)
  }
  if (mode === 'lab') {
    const el = modal.querySelector('.guess')
    el.oninput = () => {
      studio.guess = el.value
      const add = modal.querySelector('[data-go="capture"]')
      if (add.disabled && el.value.trim()) {
        add.disabled = false
        add.querySelector('span').textContent = 'Anotar no diário'
      }
    }
  }
  if (mode === 'journal') {
    const sel = modal.querySelector('select')
    sel.onchange = () => pageOf(+sel.value)
    pageOf(+sel.value)
  }
}
const experiments = (i) => data.experiments.filter((x) => x.id === i).map((x) => x.text)
function pageOf(i) {
  const items = data.log.filter((v) => v.id === i).reverse()
  modal.querySelector('#pages').innerHTML =
    (data.stars[i] === 3
      ? '<details class="reflection"><summary>' +
        (i === 7 ? 'Minha proposta de intervenção' : 'Minha explicação') +
        '</summary><label>' +
        games[i].ask +
        '<textarea class="answer" maxlength="420" rows="2">' +
        esc(data.answers[i] || '') +
        '</textarea></label>' +
        (i === 7 ? tool('download', downloadName(), 'download', 'extra') : '') +
        '</details>'
      : '') +
    (experiments(i).length
      ? '<details><summary>Laboratório · ' +
        experiments(i).length +
        ' testes</summary>' +
        experiments(i)
          .reverse()
          .map((x) => '<p>' + esc(x) + '</p>')
          .join('') +
        '</details>'
      : '') +
    '<label>Notas de teste<textarea class="notes" rows="3" maxlength="500" placeholder="' +
    'Minha hipótese… O que testei… O que mudou…' +
    '">' +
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
      .join('') || '<p>Suas tentativas vão aparecer aqui.</p>') +
    '</div>'
  if (modal.querySelector('.answer'))
    modal.querySelector('.answer').oninput = (e) => {
      data.answers[i] = e.target.value
      save()
    }

  modal.querySelector('textarea.notes').oninput = (e) => {
    data.notes[i] = e.target.value
    save()
  }
}
function saveJournal() {
  const lines = [label, title, total() + ' de ' + teto + ' estrelas']
  games.forEach((v, i) => {
    lines.push('', v.title)
    if (data.notes[i]) lines.push('Anotações', data.notes[i])
    if (data.answers[i]) lines.push(v.ask, data.answers[i])
    if (experiments(i).length) lines.push('Laboratório', ...experiments(i))
    for (const t of data.log.filter((t) => t.id === i))
      lines.push('Rodada ' + (t.r + 1) + ' · ' + (t.ok ? 'Concluída' : 'Rever'), t.move, t.t)
  })
  port.postMessage({ type: 'diario', text: lines.join('\n') })
}
function dialogAction(k, a) {
  const prev = modal.className
  if (k === 'bncc') return coverage()
  if (prev === 'matrix') return show('adult')
  if (k === 'fonte') return port.postMessage({ type: 'fonte' })
  if (k === 'download') return downloadWork()
  if (k === 'export') return saveJournal()
  if (['lab', 'journal'].includes(k)) {
    returnTo = prev
    if (prev === 'inspect') previousFrame = studio.pos
    if (k !== 'journal') studio = prev === 'adult' ? { ...setupLab(), owner: 0 } : setupLab()
    return show(k === 'journal' ? 'journal' : 'lab')
  }
  if (['home', 'close', 'open'].includes(k)) {
    modal.close()
    studio = null
    if (returnTo) {
      const prev = returnTo
      returnTo = ''
      if (prev === 'inspect') studio = { pos: previousFrame, frames: traceFrames() }
      return show(prev)
    }
    if (k === 'open') return enter(a)
    if (prev === 'prize') {
      const n = id
      map()
      if (keyboard) root.querySelector('.lane' + n).focus()
      return
    }
    return
  }
  if (prev === 'inspect') {
    studio.pos += k === 'nextFrame' ? 1 : -1
    show('inspect')
    if (keyboard)
      (
        modal.querySelector('[data-go="' + k + '"]:enabled') ||
        modal.querySelector('.actions button:enabled') ||
        modal.querySelector('.close')
      ).focus()
    return
  }
  if (prev === 'lab') labMove(k, a)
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
    (labNames[id] ? tool('lab', 'Simular outro caso', 'flask-conical', 'extra') : '') +
    tool('close', 'Voltar à rodada', 'undo-2', 'extra')
  )
}
function traceFrames() {
  return frames().map((f) => '<div class="stepView">' + f.html + note(f.caption) + '</div>')
}

const fresh = () => ({
  picks: [-1, -1, -1],
  list: [],
  step: 0,
  tested: false,
  sel: 0,
  errou: false,
})
const block = (a, b) => '<div class="board">' + a + '</div><div class="controls">' + b + '</div>'
const note = (t, cls = '') => '<div class="note ' + cls + '">' + t + '</div>'
const sub = (a, b) => '<div class="sub"><b>' + a + '</b><span>' + b + '</span></div>'
const table = (headers, rows, hi = -1) =>
  '<table><thead><tr>' +
  headers.map((x) => '<th>' + x + '</th>').join('') +
  '</tr></thead><tbody>' +
  rows
    .map(
      (row, i) =>
        '<tr class="' +
        (i === hi ? 'selected' : '') +
        '">' +
        row.map((x) => '<td>' + x + '</td>').join('') +
        '</tr>',
    )
    .join('') +
  '</tbody></table>'
const mode = () => id * 3 + r
const { tasks } = roteiro
const task = () => tasks[mode()]
const fullProgram = () => (novas.tem(id) ? novas.cheia() : s.list.length === 3)
const slotField = (v, j) =>
  choice(
    'field:' + j,
    v + ' · ' + (task().opts[s.picks[j]] || 'Escolher'),
    j === s.sel,
    '',
    false,
    '<b>' +
      v +
      '</b><span>' +
      (task().opts[s.picks[j]] || 'Escolher') +
      '</span>' +
      icon('chevron-right'),
  )
function controls() {
  const t = task()
  if (t.fields)
    return (
      '<div class="assignment">' +
      t.fields.map(slotField).join('') +
      '</div>' +
      sub('Definir', t.fields[s.sel]) +
      '<div class="options">' +
      t.opts.map((v, i) => choice('set:' + i, v, s.picks[s.sel] === i)).join('') +
      '</div>'
    )
  if (t.cards)
    return (
      sub('Ordem dos blocos', s.list.length + ' de 3') +
      '<div class="stack">' +
      rep(3, (j) => {
        const v = t.cards[s.list[j]]
        return (
          '<div class="slotRow">' +
          btn(
            'drop:' + j,
            v ? 'Retirar ' + v : 'Posição ' + (j + 1),
            '<b>' + (j + 1) + '</b>' + (v || 'Escolha um bloco') + (v ? icon('x') : ''),
            'slot ' + (v ? 'filled' : 'empty') + (bad === 'drop:' + j ? ' bad' : ''),
            !v,
          ) +
          (v && s.list.length > 1
            ? btn(
                'swap:' + j,
                'Mover ' + v + (j ? ' para cima' : ' para baixo'),
                icon(j ? 'arrow-up' : 'arrow-down'),
                'moveRow',
              )
            : '') +
          '</div>'
        )
      }) +
      '</div><div class="library">' +
      t.cards
        .map((v, i) => (s.list.includes(i) ? '' : btn('add:' + i, v, icon('plus') + v)))
        .join('') +
      '</div>'
    )
  return t.groups
    .map(
      ([q, opts], n) =>
        '<div class="group" role="group" aria-label="' +
        q +
        '"><b>' +
        q +
        '</b><div>' +
        opts.map((v, j) => choice('pick:' + n + ':' + j, v, s.picks[n] === j)).join('') +
        '</div></div>',
    )
    .join('')
}
const flow = (icons, labels, focus = -1) =>
  '<div class="nodes">' +
  labels
    .map(
      (n, i) =>
        '<div class="' +
        (i === focus ? 'lit' : '') +
        '">' +
        icon(icons[i]) +
        '<b>' +
        n +
        '</b></div>',
    )
    .join('') +
  '</div>'
const desk = (k, head, detail) =>
  '<div class="desk">' + icon(k) + '<div><b>' + head + '</b><span>' + detail + '</span></div></div>'
const pos = {
    A: [30, 32],
    B: [30, 120],
    G: [116, 76],
    P: [200, 28],
    H: [280, 76],
    X: [368, 32],
    Y: [368, 120],
  },
  links = ['AG', 'BG', 'GH', 'GP', 'PH', 'HX', 'HY']
function search(closed = [], order = [1, 2, 0]) {
  let q = [],
    tree = [],
    seen = [],
    rows = [],
    v
  const record = (caption) =>
    rows.push({ caption, tree: [...tree], v, queue: q.join(' · ') || 'vazia' })
  if (order[0] !== 1) {
    record('A fila ainda não existe.')
    return rows
  }
  q.push('A')
  seen.push('A')
  record('A entrou na fila.')
  if (order[1] !== 2) {
    record('Retire uma sala antes de procurar vizinhos.')
    return rows
  }
  while (q.length) {
    v = q.shift()
    for (const link of links.filter((x) => x.includes(v) && !closed.includes(x))) {
      const n = link.replace(v, '')
      if (!seen.includes(n)) {
        q.push(n)
        seen.push(n)
        tree.push(link)
      }
    }
    record('Visita a ' + v + ' · ' + seen.length + ' salas encontradas')
  }
  return rows
}
function pathOf(i, j) {
  return [
    ...(j % 2 ? [i ? 'B' : 'A'] : []),
    i ? 'B' : 'A',
    'G',
    ...(j > 1 ? ['P'] : []),
    'H',
    i ? 'Y' : 'X',
  ]
}
function routes(p, shut) {
  const paths = [pathOf(0, p[0]), pathOf(1, p[1])],
    rows = []
  for (let t = 1; t < Math.max(...paths.map((x) => x.length)); t++) {
    const edges = paths.map((path) =>
      path[t] && path[t] !== path[t - 1] ? path[t - 1] + path[t] : '',
    )
    const error =
      shut && edges.includes('GH')
        ? 'G–H está fechado'
        : edges[0] && edges[0] === edges[1]
          ? 'Conflito em ' + edges[0].split('').join('–')
          : ''
    rows.push({
      edges,
      at: paths.map((x) => x[Math.min(t - (error ? 1 : 0), x.length - 1)]),
      error,
      caption:
        'Turno ' +
        t +
        ' · ' +
        (error ||
          edges
            .map((e, i) => (e ? e.split('').join(' → ') : paths[i][t] ? 'espera' : 'chegou'))
            .join(' / ')),
    })
    if (error) break
  }
  return rows
}
function graph(f = {}, closed = []) {
  let body = ''
  for (const k of links) {
    const [x, y] = pos[k[0]],
      [u, v] = pos[k[1]],
      a = closed.includes(k),
      idx = f.edges?.indexOf(k) ?? -1
    body += line(
      'M' + x + ' ' + y + 'L' + u + ' ' + v,
      a
        ? '#ef536c'
        : idx >= 0
          ? [purple, '#008d73'][idx]
          : f.tree?.includes(k)
            ? purple
            : '#bcbada',
      idx >= 0 ? 9 : 5,
    )
    const paint = f.used?.[k]
    if (!a && paint)
      paint.forEach((team, t) => {
        const dy = paint.length === 2 ? (t ? 4 : -4) : 0
        body += line(
          'M' + x + ' ' + (y + dy) + 'L' + u + ' ' + (v + dy),
          team ? '#008366' : purple,
          7,
        )
      })
    if (f.error && idx >= 0 && !a && f.edges[0] === f.edges[1])
      body += line('M' + x + ' ' + y + 'L' + u + ' ' + v, '#c12443', 10)
    if (a)
      body +=
        dot((x + u) / 2, (y + v) / 2, 14, '#c52a48') +
        text((x + u) / 2 - 8, (y + v) / 2 + 7, '×', 22)
  }
  for (const [k, [x, y]] of Object.entries(pos)) {
    body +=
      dot(x, y, 22, dark) +
      dot(
        x,
        y,
        18,
        f.v === k
          ? gold
          : ['B', 'Y'].includes(k)
            ? '#83f8da'
            : ['A', 'X'].includes(k)
              ? '#dad1ff'
              : white,
      ) +
      text(x - 8, y + 8, k, 22, dark)
    f.at?.forEach((v, i) => {
      if (k === v)
        body +=
          dot(x + (i ? 18 : -18), y - 14, 11, i ? '#008366' : purple) +
          text(x + (i ? 13 : -23), y - 9, i ? 'B' : 'A', 14)
    })
  }
  return (
    '<div class="graph" role="img" aria-label="Corredores abertos · ' +
    links
      .filter((k) => !closed.includes(k))
      .map((k) => k.split('').join(' até '))
      .join(', ') +
    '.">' +
    svg('0 0 400 154', body) +
    '</div>'
  )
}
const dirs = ['Palco', ['foto.jpg', ['Som', ['trilha.mp3', ['Voz', ['fala.wav']], ['Vazia', []]]]]]
function folders(a, highlight = '', depth = 0, counts = {}) {
  const folder = Array.isArray(a),
    name = folder ? a[0] : a
  return (
    '<div class="folder ' +
    (name === highlight ? 'lit' : '') +
    '" style="margin-left:' +
    depth * 1.4 +
    'em">' +
    icon(folder ? 'folder-open' : 'file') +
    name +
    (folder && !a[1].length ? ' · vazia' : '') +
    (name in counts ? '<b>→ ' + counts[name] + '</b>' : '') +
    '</div>' +
    (folder ? a[1].map((x) => folders(x, highlight, depth + 1, counts)).join('') : '')
  )
}
function count(a, log, accumulate = true) {
  let total = 0,
    file = !Array.isArray(a)
  if (file) total = 1
  else
    for (const child of a[1]) {
      const n = count(child, log, accumulate)
      total = accumulate ? total + n : n
    }
  log.push([file ? a : a[0], total])
  return total
}
// As chamadas de soma(4) até soma(0). Os resultados aparecem de baixo para cima.
const escada = (prontos = 0) =>
  table(
    ['Chamada', 'Conta', 'Devolve'],
    [4, 3, 2, 1, 0].map((n) => [
      'soma(' + n + ')',
      n ? n + ' + soma(' + (n - 1) + ')' : 'parada',
      n < prontos ? (n * (n + 1)) / 2 : '?',
    ]),
    prontos ? 5 - prontos : -1,
  )
const fileCase = () => (r === 2 ? dirs : ['Palco', ['foto.jpg', ['Som', ['trilha.mp3']]]])
const halls = [
  ['Sol', 2, 1, 3],
  ['Mar', 4, 2, 2],
  ['Lua', 3, 1, 0],
]
function admitted(limit, used, line, rule = 1, increment = 0) {
  let yes = 0
  for (let i = 0; i < line; i++) {
    const ok = [used <= limit, used < limit, used < 2][rule]
    if (ok) yes++
    if (ok || increment) used++
  }
  return yes
}
const airRows = [
  ['08 h', 'Pátio', 12],
  ['09 h', 'Pátio', '—'],
  ['10 h', 'Pátio', 18],
]
const samples = ['A', 'B', 'C'].map((v, i) => ({
  route: v,
  distance: [60, 85, 105][i],
  step: i === 0,
  width: [155, 120, 135][i],
}))
const routeTable = (rev, hi = -1) =>
  table(
    ['Rota', 'Percurso', 'Degraus', 'Largura'],
    samples.map((v, i) => [
      v.route,
      v.distance + ' m',
      v.step ? 'Sim' : 'Não',
      (rev && i === 1 ? 95 : v.width) + ' cm',
    ]),
    hi,
  )
function bars(base = 90, heading = '“O público dobrou!”') {
  return (
    sub(heading, 'Entradas') +
    svg(
      '0 0 380 162',
      line('M54 8V130H363', dark, 3) +
        text(10, 136, base, 17, dark) +
        rep(2, (i) => {
          const value = 100 + 10 * i,
            h = ((value - base) * 100) / (110 - base),
            x = 94 + i * 134
          return (
            rect(x, 130 - h, 78, h, 5, i ? teal : purple) +
            text(x + 21, 123 - h, value, 18, dark) +
            text(x + 6, 154, i ? 'Sábado' : 'Sexta', 17, dark)
          )
        }),
    )
  )
}
const ibge = () =>
  sub('Censo 2022 · SP', 'IBGE · 9587') +
  table(
    ['Moradores', 'Com rampa', 'Sem', 'Sem info.'],
    [
      ['Capital', '16,60%', '73,31%', '10,09%'],
      ['Estado', '14,77%', '76,84%', '8,39%'],
    ],
  ) +
  note(
    'Entorno de domicílios particulares permanentes ocupados nos setores pesquisados. Percentuais de moradores, não de ruas.',
  )
const hallTable = (d = halls, hi = -1) => table(['Sala', 'Limite', 'Ocupadas', 'Pedidos'], d, hi)
const showCard = (art, h, t) =>
  '<div class="casefile">' +
  badge(0, art) +
  '<div><b>' +
  h +
  '</b><span>' +
  t +
  '</span></div></div>'
function context() {
  const [a, b] = s.picks,
    m = mode()
  switch (id) {
    case 0:
      return r
        ? pathPreview(a, b)
        : sub('Busca em largura', 'Comece em A') +
            graph() +
            note('Uma fila segue a ordem de chegada. Repita os dois últimos blocos até esvaziá-la.')
    case 1:
      if (!r)
        return (
          sub('soma(n)', 'Se n for 0, devolve 0') +
          escada() +
          note('Cada chamada espera a resposta da seguinte para fazer a sua soma.')
        )
      return (
        sub('Contar arquivos', r === 1 ? 'Comece com zero' : 'De dentro para fora') +
        folders(fileCase()) +
        note(
          r === 1
            ? 'Cada item dentro de Palco é uma parte menor do problema.'
            : 'Cada pasta soma os arquivos de todas as suas subpastas e os seus.',
        )
      )
    case 2:
      return r
        ? sub('Inscrição por sala', '') +
            hallTable(r === 1 ? halls.slice(0, 2) : halls) +
            note('Cada pedido é de uma pessoa. A fila é lida uma vez.')
        : blocks(6) +
            desk('user-round', 'Pedido de Debinha · sala Sol', '2 vagas no total · 1 ocupada')
    case 3:
      return r === 2
        ? sub('Reserva já feita no Norte', 'Sem rede no Sul') +
            table(
              ['Cópia', 'Versão', 'Livres'],
              [
                ['Servidor', '8', '0'],
                ['Norte', '8', '0'],
                ['Sul', '7', '1'],
              ],
            )
        : sub('Sessão das 15 h', 'Última vaga') +
            (r
              ? blocks(10)
              : flow(['monitor', 'ticket', 'smartphone'], ['Norte · A', '1 lugar', 'Sul · B'])) +
            note(
              r
                ? 'Dois pedidos para a mesma vaga. A operação começa com a vaga livre.'
                : 'Os dois terminais têm leitores próprios e usam o mesmo estoque.',
            )
    case 4:
      return (
        sub('Partículas finas · PM2,5', 'µg/m³') +
        table(
          ['Hora', 'Sensor', 'Valor'],
          r ? airRows : [airRows[0], ['08 h', 'Sala', 15], airRows[2]],
        ) +
        note(
          r
            ? '— indica uma falha de leitura. Dados simulados.'
            : 'O painel precisa comparar lugares e horários.',
        )
      )
    case 5:
      return r === 0
        ? sub('Mapa e vistoria', 'Entrada → Mostra') +
            table(
              ['Rota', 'Distância', 'Vistoria', 'Acesso'],
              [
                ['A', '60 m', 'B', 'Rampa'],
                ['B', '85 m', 'C', 'Plano'],
                ['C', '105 m', 'A', 'Escada'],
              ],
            ) +
            note('Duas listas lado a lado. As fichas da vistoria estão fora de ordem.')
        : sub(r === 2 ? 'Atualização · obra em B' : 'Vistoria local', 'Sem degraus · ≥ 120 cm') +
            lanes(r === 2, r === 2 ? a : -1)
    case 6:
      return r === 1
        ? desk(
            'megaphone',
            'Anúncio da produtora · sábado',
            '150 inscrições! Garanta já sua vaga na próxima edição.',
          ) +
            desk(
              'clipboard-check',
              'Relatório da portaria · sábado',
              '110 entradas únicas verificadas na catraca.',
            )
        : bars(
            r === 2 ? ([0, 90, 100][a] ?? 90) : 90,
            r === 2 ? (b < 0 ? 'Sua publicação' : task().groups[1][1][b]) : undefined,
          ) + note('Portaria da mostra · dados fictícios')
    case 7:
      return r === 2
        ? sub('Vistoria local fictícia', 'Travessias') +
            crossings(a) +
            note('Cada quadrado representa uma travessia. O sinal ✓ indica uma rampa.')
        : ibge()
    case 8:
      return r === 0
        ? sub('Orçamento mensal', 'Pacote · R$ 48') +
            budget(48, a) +
            note('A marca vertical indica o preço do pacote nas duas regiões fictícias.')
        : r === 1
          ? desk(
              'globe',
              'Plataforma global',
              'Só o fornecedor pode rever recusas. O algoritmo prioriza o idioma dominante.',
            ) +
            desk(
              'users',
              'Oficinas locais',
              'As recusas afetam a renda dos instrutores. Três línguas são usadas na região.',
            )
          : devicePlan(a, b)
    case 9:
      return !r
        ? s.list.length
          ? blocks(27)
          : showCard(
              tabletArt,
              'Um tablet, muitas etapas',
              'Minérios, energia e transporte entram na conta antes de o tablet chegar à escola.',
            )
        : r === 1
          ? sub('Custo e vida útil', 'Com suporte') +
            table(
              ['Plano', 'Gasto', 'Uso previsto'],
              [
                ['Reparo', 'R$ 180', '3 anos'],
                ['Novo', 'R$ 450', '5 anos'],
              ],
            ) +
            note('Compare o custo médio de um ano de uso.')
          : desk(
              'tablet',
              'Tablet 1 · com suporte',
              'Funciona bem. Ainda contém dados do evento.',
            ) +
            desk(
              'triangle-alert',
              'Tablet 2 · danificado',
              'A bateria está estufada. Não toque, não ligue nem tente abrir.',
            )
  }
}

const stepIcons = {
  6: ['filter', 'bell', 'file'],
  10: ['lock-keyhole-open', 'clipboard-check', 'lock'],
  27: ['factory', 'globe', 'tablet'],
}
function blocks(m, i = -1) {
  const order = rep(3, (j) => s.list[j] ?? 'x').split('')
  return flow(
    order.map((x) => stepIcons[m][x] || 'plus'),
    order.map((x, i) => task().cards[x] || 'Etapa ' + (i + 1)),
    i,
  )
}
function pathPreview(a, b) {
  const choices = [a, b],
    used = {}
  const badges = choices.map((c, i) => {
    const code = i ? 'B' : 'A',
      seq = pathOf(i, c)
    if (c >= 0)
      seq.slice(1).forEach((x, t) => {
        if (x === seq[t]) return
        const edge = seq[t] + x
        used[edge] ??= []
        used[edge].push(i)
      })
    return (
      '<span>' + code + ' · ' + (c < 0 ? 'escolha a rota' : seq.length - 1 + ' turnos') + '</span>'
    )
  })
  return (
    sub('G → H · ' + (r === 2 ? 'fechado' : 'aberto'), '1 trecho por turno') +
    graph({ used }, r === 2 ? ['GH'] : []) +
    (a < 0 && b < 0
      ? note(
          'O desvio passa por P. A espera dura um turno na saída. As equipes podem dividir uma sala.',
        )
      : '<div class="planKeys">' + badges.join('') + '</div>')
  )
}
function lanes(rev, active, custom) {
  return (
    '<div class="itinerary">' +
    samples
      .map(({ route, distance, width, step }, i) => {
        const w = i === 1 ? (custom ?? (rev ? 95 : 120)) : width,
          kind = ['Escada', 'Rampa', 'Plano'][i]
        const info = route + ' · ' + distance + ' m · ' + kind + ' · ' + w + ' cm'
        const body =
          '<strong>' +
          route +
          '</strong><div><div><b>' +
          distance +
          ' m</b><span>' +
          kind +
          ' · ' +
          w +
          ' cm</span></div><div class="meter"><i style="width:' +
          (distance / 105) * 100 +
          '%"></i></div></div>'
        return mode() === 17 && custom == null && !modal.open && !s.step && !s.won && !busy
          ? choice('pick:0:' + i, info, active === i, 'lanePick', false, body)
          : '<div class="lanePick ' + (active === i ? 'on' : '') + '">' + body + '</div>'
      })
      .join('') +
    '</div>'
  )
}
function crossings(picked, repairs = 0) {
  return (
    '<div class="crossings">' +
    [4, 5]
      .map((n, i) => {
        const ramps = i ? 2 + repairs : 3,
          left = n - ramps
        return (
          '<div class="' +
          (picked === i ? 'lit' : '') +
          '"><b>' +
          (i ? 'Sul' : 'Norte') +
          '</b><div aria-hidden="true">' +
          rep(
            n,
            (j) =>
              '<i class="' + (j < ramps ? 'built' : '') + '">' + (j < ramps ? '✓' : '–') + '</i>',
          ) +
          '</div><strong>' +
          left +
          ' de ' +
          n +
          ' sem rampa</strong></div>'
        )
      })
      .join('') +
    '</div>'
  )
}
function budget(v, chosen = -1) {
  return (
    '<div class="cost">' +
    [32, 90]
      .map(
        (limit, i) =>
          '<div class="' +
          (chosen === i ? 'lit' : '') +
          '"><b>' +
          (i ? 'Serra · estável' : 'Vale · instável') +
          '</b><span>R$ ' +
          limit +
          '</span><div class="meter"><i style="width:' +
          limit +
          '%"></i><u style="left:' +
          v +
          '%"></u></div></div>',
      )
      .join('') +
    '</div>'
  )
}
function devicePlan(a, b) {
  const cost = (a < 0 ? 0 : a ? 320 : 520) + (b < 0 ? 0 : b ? 240 : 120)
  return (
    sub('Orçamento · R$ 600', a < 0 && b < 0 ? 'Plano em aberto' : 'Plano · R$ ' + cost) +
    '<div class="meter"><i style="width:' +
    Math.min(100, cost / 6) +
    '%;background:' +
    (cost > 600 ? '#c12143' : '#00876c') +
    '"></i></div>' +
    desk(
      'users',
      'Conselho local',
      'Os tablets ainda têm suporte. Precisamos conservar os aparelhos e ensinar a equipe a cuidar deles.',
    )
  )
}
function axisNote(v) {
  const n = 110 - v,
    d = 100 - v
  return (
    'Alturas visíveis · ' +
    d +
    ' e ' +
    n +
    ' unidades. ' +
    (v === 0
      ? 'As barras mantêm a proporção dos dados.'
      : v === 100
        ? 'A barra de sexta desaparece.'
        : v === 90
          ? 'A segunda barra parece ter o dobro da altura.'
          : 'Os dados continuam iguais.')
  )
}
function panelFrames(m, a, b) {
  switch (m) {
    case 18:
    case 20:
      return [
        exam(bars(90), axisNote(90)),
        exam(
          bars(
            m === 18 ? 0 : [0, 90, 100][a],
            m === 18 ? 'Entradas verificadas' : task().groups[1][1][b],
          ),
          m === 18 ? '110 − 100 = 10 · 10 em 100 = 10%' : axisNote([0, 90, 100][a]),
        ),
      ]
    case 19:
      return [
        exam(
          context(),
          a ? 'A catraca contou 110 pessoas.' : 'A propaganda só informa as inscrições.',
        ),
        exam(
          context(),
          'Não sabemos se os inscritos que faltaram foram substituídos por outras pessoas.',
        ),
      ]
    case 21:
      return [
        exam(ibge(), 'Capital · 16,60%   >   Estado · 14,77%'),
        exam(ibge(), s.aberta ? '16,60 − 14,77 = 1,83 ponto percentual' : '16,60 − 14,77 = ?'),
      ]
    case 22:
      return [
        exam(ibge(), 'A unidade é o morador. A tabela não enumera travessias.'),
        exam(
          ibge(),
          b
            ? 'A média repete a informação regional.'
            : 'Uma vistoria registra a condição da travessia.',
        ),
      ]
    case 23:
      return [
        exam(context(), a ? 'Sul · 3 de 5 sem rampa' : 'Norte · 1 de 4 sem rampa'),
        exam(
          context(),
          b
            ? 'Esse número mede o esforço, não o acesso.'
            : 'Use a mesma contagem antes e depois da intervenção.',
        ),
      ]
    case 24:
      return [
        exam(context(), a ? 'Serra · sobram R$ 42.' : 'Vale · faltam R$ 16.'),
        exam(
          context(),
          b
            ? 'Com a cópia já instalada, a oficina abre sem rede.'
            : 'Ao vivo, o vídeo para se a rede cair.',
        ),
      ]
    case 25:
      return [
        exam(
          context(),
          a
            ? 'O instrutor pode pedir que uma pessoa reveja a decisão.'
            : 'O placar mostra a nota, mas não aceita recursos.',
        ),
        exam(
          context(),
          b
            ? 'Só as oficinas populares no exterior ganham tradução.'
            : 'Representantes locais podem incluir oficinas nas três línguas.',
        ),
      ]
    case 26:
      return [
        exam(
          devicePlan(a, b),
          a ? 'Reparo · tablets em uso.' : 'Troca · aparelhos úteis saem de circulação.',
        ),
        exam(
          devicePlan(a, b),
          b
            ? 'Formação · a equipe aprende a fazer a manutenção.'
            : 'O manual não inclui a capacitação pedida.',
        ),
      ]
    case 27:
      return s.list.map((x, j) =>
        exam(
          blocks(m, j),
          [
            'Peças · gasto de água e energia.',
            'Extração · uso de minérios.',
            'Distribuição · combustível e embalagens.',
          ][x],
        ),
      )
    case 29:
      return [
        exam(
          context(),
          a
            ? 'O aparelho seguiria com os dados de quem o usou antes.'
            : 'Uma pessoa autorizada apaga os dados antes do reuso.',
        ),
        exam(
          context(),
          b
            ? 'Bateria danificada · afaste-se e avise um adulto. A assistência orienta o descarte adequado.'
            : 'Guardada na gaveta, a bateria estufada continua com risco de fogo.',
        ),
      ]
  }
  return []
}

const action = () => (novas.tem(id) ? novas.acao() : id < 6 ? 'Executar' : 'Conferir'),
  actionIcon = () => (novas.tem(id) ? novas.icone() : id < 6 ? 'play' : 'check')
const completion = () =>
  novas.tem(id)
    ? novas.contar()
    : [task().cards ? s.list.length : s.picks.filter((x) => x >= 0).length, task().goal.length]
const ready = () => {
  if (novas.tem(id)) return novas.pronta()
  const [a, b] = completion()
  return a === b
}
// O que falta para o botão principal agir, com o nome que está na tela.
function falta() {
  if (novas.tem(id)) return novas.falta()
  const t = task()
  if (t.cards) return fala.lugar(s.list.length)
  if (t.fields) return ['Falta definir:', t.fields[s.picks.findIndex((v) => v < 0)]]
  return fala.grupo(root.querySelector('.controls'), (n) => s.picks[n] >= 0)
}
const testValue = (v, i) =>
  Array.isArray(task().goal[i]) ? task().goal[i].includes(v) : v === task().goal[i]
function move(k, a, b) {
  if (novas.tem(id)) return novas.mover(k, a, b)
  if (k === 'pick') s.picks[a] = b
  if (k === 'field') s.sel = a
  if (k === 'set') {
    s.picks[s.sel] = a
    const n = s.picks.slice(0, task().goal.length).indexOf(-1)
    if (n >= 0) s.sel = n
  }
  if (k === 'add') s.list.push(a)
  if (k === 'drop') s.list.splice(a, 1)
  if (k === 'swap') {
    const j = a ? a - 1 : 1
    ;[s.list[a], s.list[j]] = [s.list[j], s.list[a]]
  }
  s.step = 0
  s.tested = false
}
function describe() {
  if (novas.tem(id)) return novas.descrever()
  const t = task()
  if (t.cards) return s.list.map((v) => t.cards[v]).join(' → ')
  return t.goal
    .map((_, i) =>
      t.fields
        ? t.fields[i] + ' → ' + t.opts[s.picks[i]]
        : t.groups[i][0] + ' · ' + t.groups[i][1][s.picks[i]],
    )
    .join(' / ')
}

const exam = (html, caption) => ({ html, caption })
function frames() {
  if (!ready()) return []
  const m = mode(),
    [a, b] = s.picks
  if (!id) {
    if (!r) return search([], s.list).map((f) => exam(sub('Fila', f.queue) + graph(f), f.caption))
    return routes(s.picks, r === 2).map((f) => exam(graph(f, r === 2 ? ['GH'] : []), f.caption))
  }
  if (m === 3)
    // Para no degrau do engano, sem mostrar o resultado que a pessoa ainda vai calcular.
    return [1, 2, 3, 4, 5]
      .slice(0, a !== 1 ? 1 : b !== 2 ? 4 : 5)
      .map((k) =>
        exam(
          escada(k),
          k === 1
            ? 'soma(0) devolve 0 e a descida para.'
            : 'soma(' + (k - 1) + ') = ' + (k - 1) + ' + ' + ((k - 1) * (k - 2)) / 2,
        ),
      )
  if (m === 4 && a === 1)
    return [
      exam(
        folders(fileCase(), 'Palco'),
        'Palco → Palco · repetição sem fim, execução interrompida.',
      ),
    ]
  if (m === 4 || m === 5) {
    const log = []
    count(fileCase(), log, m === 5 || b === 1)
    return log.map(([name, n], i) =>
      exam(
        folders(fileCase(), name, 0, Object.fromEntries(log.slice(0, i + 1))),
        name + ' devolve ' + n,
      ),
    )
  }
  if (m === 6 || m === 10) {
    const titles =
      m === 6
        ? ['Decisão calculada', 'Aviso enviado', 'Pedido lido']
        : ['Acesso liberado', 'Saldo atualizado', 'Acesso bloqueado']
    const n = task().goal.findIndex((x, i) => x !== s.list[i])
    return s.list
      .slice(0, n < 0 ? 3 : n + 1)
      .map((x, i) =>
        exam(blocks(m, i), n === i ? 'A etapa anterior necessária ainda não ocorreu.' : titles[x]),
      )
  }
  if (m === 7 || m === 8) {
    const set = halls.slice(0, r === 1 ? 2 : 3)
    return set.map(([name, l, o, p], i) => {
      const accepted = admitted(l, o, p, r === 1 ? a : 1, r === 1 ? b : 0)
      const used = o + (m === 7 && b ? p : accepted)
      return exam(
        hallTable(set, i),
        name + ' · ' + accepted + ' de ' + p + ' pedidos aceitos · contador ' + used + '/' + l,
      )
    })
  }
  if (m === 9)
    return [
      exam(
        context(),
        a ? 'As leituras foram enfileiradas.' : 'As leituras ocorreram ao mesmo tempo.',
      ),
      exam(
        context(),
        b
          ? 'A primeira reserva ocupou a vaga. A segunda aguardou.'
          : 'Os dois terminais prometeram a mesma vaga.',
      ),
    ]
  if (m === 11)
    return [
      exam(
        context(),
        a ? 'Solicitação em espera.' : 'Confirmação indevida. A vaga já foi vendida.',
      ),
      exam(
        table(
          ['Cópia', 'Versão', 'Vagas'],
          [
            ['Servidor', 8, 0],
            ['Sul', b ? 7 : 8, b ? 1 : 0],
          ],
        ),
        b ? 'A cópia local continua atrasada.' : 'Versões sincronizadas.',
      ),
    ]
  if (m === 12)
    return [
      exam(
        context(),
        !a
          ? 'Um total não guarda o horário.'
          : b
            ? 'Não dá para identificar o sensor.'
            : 'Consulta · Pátio às 8 h → 12 µg/m³',
      ),
    ]
  if (m === 14)
    return [
      exam(
        context(),
        (a ? '2 de 3' : '3 de 3') + ' · ' + (b ? 'Pátio' : 'Toda a cidade') + ' · 15 µg/m³',
      ),
    ]
  if (m === 13)
    return [
      exam(context(), 'Soma do seu programa · ' + (a ? 42 : 30)),
      exam(
        context(),
        (a ? 42 : 30) +
          ' ÷ ' +
          (b ? 2 : 3) +
          ' = ' +
          ((a ? 42 : 30) / (b ? 2 : 3)).toLocaleString('pt-BR') +
          ' µg/m³',
      ),
    ]
  if (m === 15)
    return [
      exam(
        routeTable(false, b),
        a
          ? 'A ordem das fichas não coincide.'
          : b === 0
            ? 'A rota A tem escadas.'
            : 'Trajeto ' + samples[b].route + ' · ' + samples[b].distance + ' metros',
      ),
    ]
  if (m === 17)
    return [
      exam(
        lanes(true, a),
        ['A tem escadas.', 'B agora mede só 95 cm.', 'C mantém 135 cm livres.'][a],
      ),
    ]
  if (m === 16)
    return samples.map((v, i) => {
      const ok = [v.width >= 120, v.width > 120, v.width < 120][b]
      return exam(
        lanes(false, i),
        v.route +
          ' · ' +
          ((a ? !v.step && ok : !v.step || ok) ? 'passa no seu filtro' : 'fora do seu filtro'),
      )
    })
  if (m === 28)
    return [
      exam(context(), 'Reparo · 180 ÷ 3 = R$ 60 por ano'),
      exam(context(), 'Novo · 450 ÷ 5 = R$ 90 por ano'),
    ]
  return panelFrames(m, a, b)
}
// Os desenhos das rodadas descritas no roteiro (`telas`, em `computacao-comum/rodadas.js`).
const listas = ['stack', 'library']
const { meio, cartao } = traco
const quadro = (alt, corpo, altura = 220) => traco.imagem(alt, corpo, altura, white, 'race')
const lilas = '#f7f5ff',
  verde = '#dcfbef',
  laranja = '#ffe3d2'
const folha = (x, y, w, h, c = lilas) => cartao(x, y, w, h, c, '#ad93ee')
/** Um programa desenhado: cada linha é [texto, recuo, cor]. O recuo mostra o que fica dentro do quê. */
const escrito = (linhas, alto, y = 4) =>
  linhas
    .map(([t, recuo, c = recuo ? white : '#ede5ff'], i) => {
      const x = 6 + recuo * 32
      return (
        folha(x, y + i * alto, 468 - recuo * 32, alto - 4, c) +
        text(x + 14, y + i * alto + alto / 2 + 4, t, 18, dark)
      )
    })
    .join('')
/** Quantos blocos do começo já estão no lugar certo, até onde o teste andou. */
const certos = (s) => {
  const { certa } = games[id].telas[r].ordem
  const erro = certa.findIndex((v, i) => s.list[i] !== v)
  return s.won ? certa.length : Math.min(s.step, erro < 0 ? certa.length : erro)
}
const salas = {
  A: [34, 146],
  G: [138, 96],
  P: [244, 48],
  H: [350, 96],
  X: [444, 146],
  B: [240, 214],
}
const minutos = { AG: 2, GH: 7, GP: 2, PH: 3, HX: 1, AB: 5, BX: 4 }
const tempoAte = { A: 0, G: 2, P: 4, B: 5, H: 7, X: 8 }
const blocosDasVagas = [
  ['VAGAS começa em 10', 0],
  ['Repita para cada pedido:', 0],
  ['Leia o tamanho do grupo', 1],
  ['Se cabe em VAGAS:', 1],
  ['Tire o pedido de VAGAS', 2],
  ['Senão, avise que não cabe', 1],
  ['Mostre VAGAS', 0],
]
/** VAGAS depois de cada pedido. Quem não cabe inteiro não muda o número. */
const sobras = (pedidos) => {
  let vagas = 10
  return pedidos.map((n) => (vagas -= n <= vagas ? n : 0))
}
/** O programa com os dois blocos novos no lugar escolhido. */
function comRecusados([comeco, soma]) {
  const linhas = blocosDasVagas.map(([t, recuo], i) => [
    [i === 6 ? 'Mostre VAGAS e RECUSADOS' : t, recuo],
  ])
  if (soma >= 0) linhas[[2, 4, 5][soma]].push(['Some 1 em RECUSADOS', [1, 2, 2][soma], gold])
  if (comeco >= 0)
    linhas[[0, 1, 6][comeco]].push(['RECUSADOS começa em 0', [0, 1, 0][comeco], gold])
  return linhas.flat()
}
const galho = (x, y, u, v, t, c = '#ad93ee', w = 5) =>
  line('M' + x + ' ' + y + 'L' + u + ' ' + v, c, w) +
  dot((x + u) / 2, (y + v) / 2, 15, white) +
  meio((x + u) / 2, (y + v) / 2 + 5, t, 16, '#4c3871')
const dizer = (cx, y, w, linhas, c = lilas) =>
  folha(cx - w / 2, y, w, linhas.length > 1 ? 58 : 44, c) +
  linhas.map((t, i) => meio(cx, y + (linhas.length > 1 ? 25 : 28) + i * 20, t, 17, dark)).join('')
const partida = (t) => {
  const p = t.split(' '),
    m = Math.ceil(p.length / 2)
  return p.length < 2 ? [t] : [p.slice(0, m).join(' '), p.slice(m).join(' ')]
}
const desenhos = {
  tempos(s) {
    const { grupos } = games[id].telas[r],
      fechado = r === 2 ? 'PH' : '',
      testou = s.won || s.step > 0
    const caminho = grupos && testou ? (grupos[0].opcoes[s.picks[0]] ?? '').split(', ') : []
    const achadas = grupos
      ? []
      : ['A', ...s.list.slice(0, certos(s)).map((n) => games[id].telas[r].ordem.fichas[n].at(-1))]
    const usa = (k) =>
      caminho.some((v, i) => i && (caminho[i - 1] + v === k || v + caminho[i - 1] === k))
    return quadro(
      'Corredores, em minutos: ' +
        Object.entries(minutos)
          .map(([k, n]) => k[0] + ' até ' + k[1] + ', ' + (k === fechado ? 'fechado' : n))
          .join('. ') +
        (achadas.length > 1 ? '. Salas achadas: ' + achadas.slice(1).join(', ') : ''),
      Object.entries(minutos)
        .map(([k, n]) => {
          const [x, y] = salas[k[0]],
            [u, v] = salas[k[1]],
            mx = (x + u) / 2,
            my = (y + v) / 2,
            preso = k === fechado
          return (
            line(
              'M' + x + ' ' + y + 'L' + u + ' ' + v,
              preso ? '#ef536c' : usa(k) ? purple : '#bcbada',
              usa(k) ? 10 : 6,
            ) +
            dot(mx, my, 17, preso ? '#c52a48' : usa(k) ? purple : '#ad93ee') +
            dot(mx, my, 14, preso ? '#c52a48' : white) +
            meio(mx, my + 7, preso ? '×' : n, 20, preso ? white : dark)
          )
        })
        .join('') +
        Object.entries(salas)
          .map(([k, [x, y]]) => {
            const achada = achadas.includes(k) || caminho.includes(k)
            return (
              dot(x, y, 23, dark) +
              dot(x, y, 19, achada ? gold : 'AX'.includes(k) ? '#dad1ff' : white) +
              meio(x, y + 8, k, 22, dark) +
              (!grupos && achada && k !== 'A'
                ? meio(x, y + ('PB'.includes(k) ? -31 : 43), tempoAte[k] + ' min', 17, '#5232a7')
                : '')
            )
          })
          .join(''),
      242,
    )
  },
  conversa(s) {
    const { grupos } = games[id].telas[r],
      escolhida = (n) => grupos[n].opcoes[s.picks[n]] ?? '?'
    const [um, dois] = r ? ['Ele está no prazo?', 'Quer comprar um?'] : [escolhida(0), escolhida(1)]
    const finais = [
      'Boa mostra!',
      r ? 'Troque ali no balcão' : escolhida(2),
      'Compre ali',
      'Até a próxima!',
    ]
    const falta = r === 1 && !s.won
    // O caminho testado: 0 e 1 passam pela primeira pergunta, 2 e 3 pela segunda.
    const teste = r === 1 && !s.won ? s.sel : -1,
      aceso = purple
    return quadro(
      'Tem ingresso? Sim: ' +
        um +
        ' Não: ' +
        dois +
        ' Finais: ' +
        finais.join(', ') +
        (falta ? '. A última fala não tem ligação.' : '') +
        (teste === 3 ? ' O guarda ficou sem fala.' : ''),
      galho(240, 46, 124, 84, 'sim', ...(teste >= 0 && teste < 2 ? [aceso, 9] : [])) +
        galho(240, 46, 358, 84, 'não', ...(teste > 1 ? [aceso, 9] : [])) +
        finais
          .map((_, i) => {
            const x = 62 + i * 119,
              liga = teste === i ? [aceso, 9] : []
            // Sem a ligação, o ramo para no meio do caminho.
            return i === 3 && falta
              ? line('M358 126L386 147', liga[0] ?? '#ad93ee', liga[1] ?? 5) +
                  meio(412, 154, 'não', 16, '#4c3871')
              : galho(i < 2 ? 124 : 358, 126, x, 172, i % 2 ? 'não' : 'sim', ...liga)
          })
          .join('') +
        dizer(240, 4, 190, ['Tem ingresso?'], teste >= 0 ? gold : '#ede5ff') +
        dizer(124, 84, 216, [um], teste >= 0 && teste < 2 ? gold : '#ede5ff') +
        dizer(358, 84, 216, [dois], teste > 1 ? gold : '#ede5ff') +
        finais
          .map((t, i) =>
            dizer(62 + i * 119, 172, 112, partida(t), teste === i && i < 3 ? gold : lilas),
          )
          .join(''),
      236,
    )
  },
  finais(s) {
    const niveis = s.won ? 3 : s.step || s.tested ? 2 : 1
    const ponto = (n, i) => [40 + ((i + 0.5) * 400) / 2 ** n, 26 + n * 56]
    let galhos = '',
      bolas = ''
    for (let n = 0; n <= niveis; n++)
      for (let i = 0; i < 2 ** n; i++) {
        const [x, y] = ponto(n, i),
          fim = n === 3
        if (n) {
          const [u, v] = ponto(n - 1, i >> 1)
          galhos += line('M' + u + ' ' + v + 'L' + x + ' ' + y, i % 2 ? '#ad93ee' : purple, 5)
        }
        bolas += fim
          ? rect(x - 17, y - 15, 34, 30, 8, dark) + rect(x - 14, y - 12, 28, 24, 6, gold)
          : dot(x, y, 19, dark) + dot(x, y, 15, white) + meio(x, y + 7, '?', 20, dark)
      }
    return (
      quadro(
        [
          '',
          'Depois da primeira pergunta há 2 ramos.',
          'Depois da segunda pergunta há 4 ramos.',
          'Depois da terceira pergunta há 8 finais.',
        ][niveis],
        galhos + bolas,
        216,
      ) + note('Roxo escuro: sim · Roxo claro: não')
    )
  },
  vagas(s) {
    const ok = certos(s),
      pedidos = [4, 7, 3],
      depois = sobras(pedidos),
      vistos = Math.max(0, ok - 4)
    const agora = !ok ? null : vistos ? depois[vistos - 1] : 10
    return quadro(
      'Pedidos de 4, 7 e 3 lugares. VAGAS: ' + (agora ?? 'sem número'),
      pedidos
        .map((n, i) => {
          const c = i >= vistos ? lilas : i === 1 ? laranja : verde
          return (
            folha(6 + i * 92, 6, 86, 76, c) +
            meio(49 + i * 92, 40, n, 28, dark) +
            meio(
              49 + i * 92,
              66,
              i >= vistos ? 'lugares' : i === 1 ? 'não cabe' : 'entrou',
              16,
              dark,
            )
          )
        })
        .join('') +
        folha(290, 6, 184, 76, '#ede5ff') +
        meio(382, 34, 'VAGAS', 19, dark) +
        meio(382, 66, agora ?? 'sem número', agora == null ? 19 : 28, '#5232a7'),
      88,
    )
  },
  previsao(s) {
    return quadro(
      'Programa: ' + blocosDasVagas.map(([t]) => t).join('. '),
      escrito(blocosDasVagas, 32) +
        (s.won
          ? [
              [5, 5, 1],
              [8, 3, 1],
            ]
              .map((fila, i) =>
                text(
                  12 + i * 236,
                  254,
                  'VAGAS: ' + [10, ...sobras(fila)].join(', '),
                  18,
                  '#5232a7',
                ),
              )
              .join('')
          : text(12, 254, 'VAGAS começa em 10 a cada teste.', 18, '#5232a7')),
      266,
    )
  },
  recusados(s) {
    const linhas = comRecusados(s.picks),
      testou = s.won || s.step > 0
    // Com os blocos no lugar escolhido, o que a contagem mostra depois de 4, 7 e 3.
    const conta = s.picks[0] !== 0 ? null : [3, 2, 1][s.picks[1]]
    return quadro(
      'Programa: ' + linhas.map(([t]) => t).join('. ') + (testou ? '. Resultado: ' + conta : ''),
      escrito(linhas, 28) +
        text(
          12,
          276,
          testou && conta != null
            ? 'Com 4, 7 e 3: VAGAS 3 · RECUSADOS ' + conta
            : 'Pedidos: 4, 7 e 3',
          18,
          '#5232a7',
        ),
      286,
    )
  },
}
function scene() {
  if (novas.tem(id)) return novas.cena()
  const f = s.step && frames()[s.step - 1]
  const extra =
    id === 7 && r < 2
      ? '<button type="button" data-go="fonte" class="source">Consultar fonte no IBGE ' +
        icon('arrow-right') +
        '</button>'
      : ''
  return block(
    (f ? f.html + note(f.caption, 'result' + (tone === 'oops' ? ' revise' : '')) : context()) +
      extra,
    controls(),
  )
}
function check() {
  if (novas.tem(id)) return novas.conferir()
  let t = task(),
    p = t.cards ? s.list : s.picks,
    i = t.goal.findIndex((_, j) => !testValue(p[j], j))
  if (!id && r) {
    const x = routes(p, r === 2).at(-1)
    i = x.error ? (r === 2 && x.edges[0] === 'GH' ? 0 : 1) : -1
  }
  function finish() {
    if (i < 0) return win()
    if (t.fields) s.sel = i
    let reason = diagnostics[mode()]?.[i] || row()[4]
    if (mode() === 2 && p[0] >= 2 && p[1] >= 2) reason = diagnostics[2][2]
    fail(reason, t.fields ? 'field:' + i : t.cards ? 'drop:' + i : 'pick:' + i + ':' + p[i])
  }
  const n = frames().length
  if (!n) return finish()
  s.step = 0
  s.tested = false
  // A conta só mostra o resultado no acerto ou depois do primeiro erro.
  s.aberta = i < 0 || s.errou
  animate(
    (j) => (s.step = j + 1),
    n,
    () => {
      s.tested = true
      finish()
    },
    id < 6 ? 600 : 380,
  )
}

function downloadName() {
  return 'Baixar proposta'
}
function draft() {
  return [
    'Proposta de intervenção · simulação',
    'IBGE · Censo 2022 · SIDRA 9587',
    'https://sidra.ibge.gov.br/tabela/9587',
    'Moradores com rampa no entorno nos setores pesquisados de São Paulo · capital 16,60% e estado 14,77%. A diferença é de 1,83 ponto percentual. Esses valores não identificam uma travessia específica.',
    '',
    'Vistoria fictícia · Escola Sul',
    'Três das cinco travessias estão sem rampa.',
    'Indicador escolhido · número de travessias sem rampa no mesmo entorno antes e depois da obra.',
  ]
}
function downloadWork() {
  port.postMessage({
    type: 'proposta',
    text: [
      title,
      ...draft(),
      '',
      'Minha ação e quem se beneficia',
      data.answers[7] || '_________________________________',
      '',
      ...experiments(7),
      data.notes[7] || '',
    ].join('\n'),
  })
}
const extraAction = () =>
  id === 7 && r === 2
    ? tool('download', 'Proposta', 'download')
    : labNames[id]
      ? tool('lab', 'Simular', 'flask-conical')
      : ''
const labNames = [
  'Laboratório de rotas',
  'Pastas e arquivos',
  'Teste de lotação',
  'Disputa pela vaga',
  'Média do sensor',
  'Vistoria de rotas',
  'Escala do gráfico',
  'Obras na Escola Sul',
  'Preço do acesso',
  'Reparo ou compra',
]
function setupLab() {
  return {
    owner: Math.max(id, 0),
    q: 0,
    value: [0, 2, 3, 0, 0, 120, 90, 0, 48, 3][Math.max(id, 0)],
    output: '',
  }
}
function labBody(x) {
  const i = x.owner,
    v = x.value,
    n = Number(v)
  const dict = {
    1: ['Arquivos dentro de Voz', 0, 8],
    2: ['Capacidade da sala', 1, 8],
    4: ['Leitura das 9 h · µg/m³', 0, 60],
    5: ['Largura de B · cm', 80, 150],
    6: ['Início do eixo', 0, 100],
    7: ['Rampas instaladas', 0, 3],
    8: ['Pacote mensal · R$', 0, 100],
    9: ['Anos de uso após reparo', 1, 6],
  }
  let html
  if (!i) {
    const locks = ['GH', 'GP', 'PH', 'HX'],
      closed = locks.filter((_, j) => x.q & (1 << j)),
      last = search(closed).at(-1)
    html =
      '<p>Quais corredores você fecharia para isolar X? A linha roxa marca a árvore de busca a partir de A.</p>' +
      graph(last, closed) +
      '<div class="simrow">' +
      locks
        .map((k, j) =>
          choice(
            'toggle:' + j,
            k.split('').join('–') + (closed.includes(k) ? ' fechado' : ' livre'),
            closed.includes(k),
          ),
        )
        .join('') +
      '</div>'
    x.outcome =
      (closed.length ? 'Sem ' + closed.join(', ') : 'Tudo aberto') +
      ' · ' +
      (last.tree.includes('HX') ? 'X alcançável' : 'X inacessível') +
      ' · ' +
      (last.tree.length + 1) +
      ' de 7 salas'
  } else if (i === 3) {
    const serial = x.q & 1,
      south = x.q & 2
    const first = south ? 'Sul' : 'Norte',
      second = south ? 'Norte' : 'Sul'
    html =
      '<p>Só resta uma vaga. O que acontece se o segundo terminal ler o saldo antes de o primeiro gravar a venda?</p>' +
      table(
        ['Terminal', 'Vagas lidas', 'Resposta'],
        [
          [first, '1', 'Confirmado'],
          [second, serial ? '0' : '1', serial ? 'Em espera' : 'Confirmado'],
        ],
      ) +
      '<small>Toque para trocar a regra ou a ordem</small><div class="simrow">' +
      choice('toggle:0', serial ? 'Com bloqueio' : 'Sem bloqueio', !!serial) +
      choice('toggle:1', first + ' primeiro', !!south) +
      '</div>'
    x.outcome =
      first +
      ' primeiro · ' +
      (serial
        ? 'Com bloqueio, uma confirmação e um pedido em espera.'
        : 'Sem bloqueio, duas confirmações para uma vaga.')
  } else {
    const [name, min, max] = dict[i]
    const detail = [
      '',
      'Palco tem uma foto. Som contém uma trilha e a pasta Voz. O que acontece se Voz ficar vazia?',
      'A sala começa com uma pessoa. Altere a capacidade ou o tamanho da fila.',
      '',
      'O pátio registrou 12 e 18. Compare uma falha com uma medição igual a zero.',
      'Sem degraus e com pelo menos 120 cm, qual é o menor trajeto?',
      'Altere o eixo sem mudar o público. Quando a barra de sábado parece ter o dobro da altura?',
      'Vistoria fictícia. Que parte das cinco travessias ficará sem rampa?',
      'Qual preço cabe nos dois orçamentos? Lembre que o sinal do Vale continua instável.',
      'Reparo por R$ 180 ou compra por R$ 450 com cinco anos de uso. Há suporte nos dois planos.',
    ][i]
    const line = x.q ? 1 : 4,
      yes = admitted(n, 1, line)
    const graphic = [
      null,
      () =>
        flow(
          ['folder-open', 'folder-open', 'folder-open'],
          ['Voz · ' + n, 'Som · ' + (n + 1), 'Palco · ' + (n + 2)],
        ),
      () =>
        table(['Pedidos', 'Aceitos', 'Ocupadas'], [[line, yes, 1 + yes]]) +
        '<div class="simrow">' +
        choice('toggle:0', 'Fila de ' + line + ' · trocar', !!x.q) +
        '</div>',
      null,
      () =>
        table(['8 h', '9 h', '10 h'], [[12, x.q ? '—' : n, 18]]) +
        '<div class="simrow">' +
        choice('toggle:0', 'Falha às 9 h', !!x.q) +
        '</div>',
      () => lanes(false, 1, v),
      () => bars(n, 'Entradas por dia'),
      () => crossings(1, n),
      () => budget(n),
      () =>
        table(
          ['Plano', 'Custo', 'Duração'],
          [
            ['Reparo', 'R$ 180', n + ' ano' + (n === 1 ? '' : 's')],
            ['Compra', 'R$ 450', '5 anos'],
          ],
        ),
    ][i]()
    html =
      '<p>' +
      detail +
      '</p>' +
      graphic +
      (i === 4 && x.q
        ? ''
        : '<strong class="labname">' +
          name +
          '</strong><div class="simrow">' +
          tool('decrease', 'Menos', 'minus', '', n <= min) +
          '<strong>' +
          v +
          '</strong>' +
          tool('increase', 'Mais', 'plus', '', n >= max) +
          '</div>')
    const sum = (30 + n) / 3
    x.outcome =
      i === 4 && x.q
        ? 'Falha às 9 h · 30 ÷ 2 = 15 µg/m³'
        : name +
          ' · ' +
          v +
          ' → ' +
          {
            1: 2 + n + ' arquivos ao todo',
            2: yes + ' de ' + line + ' pedidos aceitos',
            4: 'média de ' + sum.toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + ' µg/m³',
            5: 'rota ' + (n >= 120 ? 'B, 85 m' : 'C, 105 m'),
            6: axisNote(n),
            7: 3 - n + ' de 5 sem rampa · ' + (3 - n) * 20 + '%',
            8:
              n <= 32
                ? 'Cabe nos dois orçamentos.'
                : n <= 90
                  ? 'Só cabe no orçamento da Serra.'
                  : 'Ultrapassa os dois orçamentos.',
            9:
              'reparo por R$ ' +
              (180 / n).toFixed(2).replace('.', ',') +
              ' ao ano, compra por R$ 90 ao ano',
          }[i]
  }
  const prev = experiments(i).at(-1)
  const same = (prev === x.outcome || x.output === x.outcome) && !x.guess
  return (
    '<small>Teste livre · sem estrelas</small><h2>' +
    labNames[i] +
    '</h2>' +
    html +
    '<div aria-live="polite">' +
    note(x.outcome) +
    '</div>' +
    (prev && prev !== x.outcome
      ? '<p class="previous"><b>Último registro</b><br>' + esc(prev) + '</p>'
      : '') +
    '<label class="prediction">Previsão para o teste · opcional<textarea class="guess" maxlength="180" rows="1" placeholder="Se eu mudar…">' +
    esc(x.guess || '') +
    '</textarea></label><div class="actions">' +
    tool('capture', same ? 'Registrado' : 'Anotar no diário', 'notebook-pen', '', same) +
    tool('close', 'Voltar', 'arrow-left', 'main') +
    '</div>'
  )
}
function labMove(k, a) {
  const x = studio
  x.output = ''
  if (k === 'capture') {
    data.experiments = data.experiments.slice(-99)
    data.experiments.push({
      id: x.owner,
      text: (x.guess?.trim() ? 'Previsão · ' + x.guess.trim() + ' / Resultado · ' : '') + x.outcome,
    })
    x.guess = ''
    x.output = x.outcome
    save()
  } else if (k === 'toggle') x.q ^= 1 << a
  else x.value += (k === 'increase' ? 1 : -1) * ({ 5: 5, 6: 10, 8: 4 }[x.owner] || 1)
  show('lab')
  if (keyboard)
    (
      modal.querySelector('[data-go="' + k + (k === 'toggle' ? ':' + a : '') + '"]:enabled') ||
      modal.querySelector('.simrow button:enabled') ||
      modal.querySelector('.main')
    ).focus()
}
restore()
map()
