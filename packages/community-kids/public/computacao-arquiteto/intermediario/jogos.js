// Estúdio em Rede · Arquiteto · Intermediário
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
const gate =
  tile(0, 0, 110, 87, '#5598ff') +
  rect(25, 28, 60, 64, 6, dark) +
  rect(30, 33, 50, 60, 3, '#e6f3ff') +
  rect(19, 9, 72, 12, 4, white) +
  rep(3, (i) => dot(12, 38 + i * 17, 4, gold) + dot(98, 38 + i * 17, 4, gold)) +
  g(55, 58, 1, line('M-11 0h22M2 -10l10 10L2 10', '#2855ce', 6))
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
const camera =
  tile(0, 24, 94, 61, purple) +
  dot(24, 13, 18, dark) +
  dot(24, 13, 13, icy) +
  dot(68, 10, 22, dark) +
  dot(68, 10, 17, gold) +
  path('M92 45l33 -17v53L92 66Z', orange, dark, 4) +
  path('M38 38l23 16 -23 16Z', white)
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
const mountains =
  rect(0, 0, 120, 84, 0, '#7de9f9') +
  dot(80, 22, 14, gold) +
  path('M0 64L36 16L98 84H0Z', '#6e55db') +
  path('M29 84L92 34L120 66V84Z', '#27768d') +
  path('M21 36L36 16L54 36L45 32L36 39L28 32Z', white)
const keycard =
  tile(0, 0, 67, 49, gold) + rect(5, 10, 57, 11, 1, dark) + rect(10, 28, 19, 11, 3, white)
const arts = [
  g(27, 12, 1, gate) + g(108, 71, 0.9, keycard, -13),
  g(22, 18, 1.1, card, -5) +
    g(123, 80, 1, dot(0, 0, 23, dark) + dot(0, 0, 19, teal) + line('M-10 1L-2 9L11 -9', white, 5)),
  g(40, 7, 1, ticket, 10) + g(12, 45, 1, ticket, -11),
  g(24, 15, 1, network),
  g(39, 6, 1, pack),
  g(27, 7, 1, box, -3),
  g(39, 14, 1, lock, -7),
  g(19, 9, 1, talk('#ffc44d'), -5) + g(77, 32, 1, talk('#ff729e'), 5),
  g(22, 17, 1.04, camera, -4),
  g(22, 21, 1.07, rect(-5, -5, 130, 94, 8, dark) + mountains, -6) + spark(138, 75, 1.8, gold),
  g(
    52,
    2,
    1,
    tile(0, 0, 78, 108, icy) +
      rep(3, (i) => tile(9, 10 + i * 31, 60, 27, [gold, white, white][i])) +
      rep(3, (i) => rect(18, 21 + i * 31, 40 - i * 11, 6, 3, dark)),
  ),
  g(22, 12, 0.98, lock, -7) +
    g(
      112,
      14,
      1,
      tile(0, 0, 52, 88, '#8adeff') + tile(8, 24, 36, 24, white) + dot(26, 73, 6, dark),
    ),
  g(
    34,
    8,
    1,
    tile(0, 0, 116, 29, purple) +
      tile(20, 33, 96, 29, teal) +
      tile(20, 66, 96, 29, gold) +
      rep(3, (i) => rect(i ? 34 : 14, 11 + i * 33, 46, 7, 3, white)),
  ),
]
const badge = (i) =>
  svg(
    '-4 -3 190 120',
    arts[i] + spark(12, 30, 0.86) + spark(168, 88, 0.72) + spark(162, 9, 0.62, purple),
  )
function doorArt(n) {
  const lit = [orange, gold, teal][n]
  return svg(
    '0 0 330 140',
    rect(0, 0, 330, 140, 17, '#eeebff') +
      rect(0, 116, 330, 24, 4, '#dbd2fb') +
      rect(39, 19, 84, 102, 7, dark) +
      rect(45, 25, 72, 92, 4, n === 2 ? '#a3f5dd' : '#7383fc') +
      rect(48, 5, 66, 11, 5, dark) +
      rect(51, 8, 60, 5, 2, lit) +
      (n === 2
        ? path('M45 25L7 13V129L45 117Z', '#5861cc', dark, 3) +
          dot(18, 72, 4, gold) +
          line('M62 70h38M85 54l15 16 -15 16', dark, 5)
        : rect(54, 36, 54, 26, 4, '#bceaff') +
          line('M65 55l12 -12M77 55l12 -12', white, 3) +
          dot(103, 78, 6, dark) +
          dot(103, 78, 4, gold)) +
      rect(130, 49, 24, 39, 5, dark) +
      dot(142, 60, 6, lit) +
      line('M137 76h10', white, 3) +
      text(175, 41, 'ESTÚDIO 01', 14, '#7654bb') +
      text(175, 72, ['Trancada', 'Liberada', 'Aberta'][n], 24, dark) +
      rect(175, 91, 128, 10, 5, '#c5bbee') +
      rect(175, 91, 42 * (n + 1), 10, 5, lit),
    'door',
  )
}

const root = document.querySelector('main'),
  modal = document.querySelector('dialog')
const notebook = initial.drafts.notebook ?? {}
let persistent = initial.storage
const clip = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '')
const pages = (value, n) => games.map((_, i) => clip(value?.[i], n))
const integer = (n, min, max) => Number.isInteger(n) && n >= min && n <= max
const validArt = (x) =>
  integer(x?.art, 1, 2) && integer(x.copy, 0, 1) && integer(x.palette, 0, 2)
    ? { art: x.art, copy: x.copy, palette: x.palette }
    : undefined
const data = {
  stars: [...initial.stars],
  last: initial.last,
  auto: initial.auto,
  drafts: {},
  notes: pages(notebook.notes, 500),
  answers: pages(notebook.answers, 420),
  artwork: validArt(notebook.artwork) ?? validArt(initial.cartaz),
  shared:
    validArt(notebook.shared) ?? (initial.stars[9] === 3 ? validArt(initial.cartaz) : undefined),
  experiments: Array.isArray(notebook.experiments)
    ? notebook.experiments
        .slice(-100)
        .filter((x) => integer(x?.id, 0, games.length - 1))
        .map((x) => ({ id: x.id, text: clip(x.text, 250) }))
    : [],
  log: Array.isArray(notebook.log)
    ? notebook.log
        .slice(-160)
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
    if (i === 8 && integer(v.view, 0, j) && integer(v.seen, 0, 7)) {
      clean.view = v.view
      clean.seen = v.seen
      clean.ended = !!(v.seen & 1) && j !== 1
    }
    if (i === 9 && integer(v.palette, 0, 2)) clean.palette = v.palette
    if (v.tested === true && integer(v.step, 1, 5)) {
      clean.tested = true
      clean.step = v.step
    }
    if (typeof v.feedback?.text === 'string' && typeof v.feedback.mark === 'string')
      clean.feedback = { text: clip(v.feedback.text, 230), mark: clip(v.feedback.mark, 20) }
    data.drafts[i] = { r: j, s: clean }
  }
}
function save() {
  const { last, auto, drafts, log, notes, answers, experiments, artwork, shared } = data
  port.postMessage({
    type: 'draft',
    last,
    auto,
    drafts: { ...drafts, notebook: { log, notes, answers, experiments, artwork, shared } },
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
  if (id === 8 && blocked && s.picks[0] >= 0 && s.picks[1] >= 0) {
    const missing = [0, 1, 2].find((n) => !(s.seen & (1 << n)))
    const same = s.view === missing
    return tool(
      same ? 'play' : 'tab:' + missing,
      (r === 1 ? ['Ver boletim', 'Ver gráfico'] : ['Ver vídeo', 'Ver boletim', 'Ver gráfico'])[
        missing
      ],
      same ? 'play' : 'arrow-right',
      'main',
    )
  }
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
              : 'Estúdio em Rede') +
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
    data.drafts[id] = { r, s: { ...s, playing: false } }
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
    (id === 9
      ? openDesign()
      : canInspect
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
    for (const b of root.querySelectorAll('.arena button')) b.disabled = true
  if (speaking) voiceUI(true)
  fit()
  if (keyboard && !busy) {
    const target = prev?.startsWith('set:')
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
  data.log.push({ id, r, ok, t, move: describe() })
  data.log = data.log.slice(-160)
  save()
}
function fail(t, k = '') {
  s.feedback = { text: t, mark: k }
  persist()
  log(false, t)
  tell(engano(t), 'oops', k)
}
// A API recebe a ordem dos blocos ou a alternativa correspondente à combinação montada.
function answer(i, j, state, art = 1) {
  if (novas.tem(i)) return novas.responder(i, j, state)
  const {
    list,
    picks: [a, b, c],
  } = state
  switch (i * 3 + j) {
    case 0:
      return a === 2 ? 'abre' : a === 1 && b === 2 && c === 0 ? 'libera' : 'outra'
    case 1:
      return a === 0 && b === 1 && c === 2 ? 'ciclo' : 'outra'
    case 2:
      return a === 0 ? 'abrir' : a === 1 && b === 0 ? 'manter' : 'outra'
    case 3:
    case 9:
    case 14:
      return list.map((n) => 'bloco-' + n)
    case 4:
      return a === 0 ? 'uma' : b === 0 ? 'consumir' : 'repetir'
    case 5:
      return a === 1 ? 'ou' : b === 1 ? 'ambas' : 'outra'
    case 6:
      return a === 0 ? 'maior' : a === 1 && b === 1 ? 'igual' : 'outra'
    case 7:
      return a === 1 ? 'inverter' : b === 1 ? 'dois' : 'contagem'
    case 8:
      return a === 0 ? 'sequencial' : b === 0 ? 'lado' : c === 0 ? 'metades' : 'pior-caso'
    case 10:
      return a === 0 ? 'falha' : a === 1 && b === 0 ? 'rota' : 'outra'
    case 11:
      return a === 0 && b === 1 && c === 0 ? 'local' : 'outra'
    case 12:
      return a !== 1 ? 'quantidade' : b === 0 ? 'posicao' : 'chegada'
    case 13:
      return a !== 1 ? 'repetir' : b === 1 ? 'reenviar' : 'falha'
    case 15:
      return a !== 1 ? 'nome' : b === 0 ? 'autor' : 'copia'
    case 16:
      return a !== 0 ? 'perda' : b === 1 ? 'copia' : 'apagar'
    case 17:
      return a !== 1 ? 'outra' : b === 0 ? 'extrair' : 'nome'
    case 18:
      return a === 2 && b === 1 ? 'vdod' : b === 2 ? 'para-tras' : 'outra'
    case 19:
      return a !== 2 ? 'chave' : b === 1 ? 'todas' : 'quantas'
    case 20:
      return a === 0 && b === 2 && c === 1 ? 'camadas' : 'outra'
    case 21:
      return a !== 1 ? 'anuncio' : b === 0 ? 'turma' : 'outra'
    case 22:
      return a === 1 && b === 0 ? 'papeis' : 'outra'
    case 23:
      return a === 0 ? 'recusar' : b === 1 ? 'convite' : 'outra'
    case 24:
      return a === 1 ? 'fonte' : b === 1 ? 'promover' : 'contar'
    case 25:
      return a === 0 ? 'publico' : b === 1 ? 'inscricoes' : 'outra'
    case 26:
      return a === 0 ? 'dobro' : b === 0 ? 'entradas' : 'outra'
    case 27: {
      // O primeiro item de cada grupo registra a escolha. O retrato sem licença fica por último entre as imagens.
      const images =
        a === 1
          ? ['serra', 'orbita', 'retrato']
          : a === 2
            ? ['orbita', 'serra', 'retrato']
            : ['retrato', 'serra', 'orbita']
      const calls = b === 0 ? ['luz', 'sessao'] : ['sessao', 'luz']
      const colors = ['festival', 'sol', 'floresta']
      const first = colors[state.palette ?? 0]
      return [...images, ...calls, first, ...colors.filter((color) => color !== first)]
    }
    case 28:
      return a !== (art === 1 ? 1 : 0) ? 'autor' : b === 0 ? 'credito' : 'canal'
    case 29:
      return a === 0 ? 'repasse' : b === 1 ? 'agenda' : 'aberto'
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
    answer: answer(id, r, s, artwork().art),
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
      .replace('<html lang="pt-BR">', '<html lang="pt-BR" data-faixa="estudio">')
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
  archive()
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
  say = msg.veja[mode()] ?? msg.run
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
  if (k === 'download') return downloadWork()
  if (['journal', 'adult', 'lab', 'inspect', 'design'].includes(k)) {
    root.querySelector('video')?.pause()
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
  if (mode === 'design') {
    name = 'Cartaz'
    html = designBody()
  }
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
      '<p>Peça uma previsão antes de executar. Em Simular, mudem uma condição por vez. Os testes livres ficam registrados no diário e não valem estrelas.</p>' +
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
      '<p>O mural é local. O estudante resolve a simulação sozinho. Uma troca real é opcional e exige rede fechada, mediação e autorização. Não use dados pessoais.</p><p>' +
      (persistent
        ? 'As estrelas ficam na conta. Rascunhos e diário ficam neste navegador.'
        : 'As estrelas ficam na conta. Baixe o diário antes de sair.') +
      '</p>' +
      tool('lab', 'Simular a porta', 'flask-conical', 'extra') +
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
        ? 'Estúdio concluído!'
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
      ' estrelas</p><div class="ask"><b>Desafio para explicar</b><p>' +
      games[id].ask +
      '</p>' +
      listen() +
      '<label>Minha explicação · opcional<textarea class="response" rows="2" maxlength="420" placeholder="Minha hipótese…">' +
      esc(data.answers[id] || '') +
      '</textarea></label><small>Evite nomes e informações pessoais.</small></div>' +
      (review
        ? tool('open:' + id, 'Jogar de novo', 'rotate-ccw', 'extra')
        : id === 0
          ? tool('lab', 'Testar outro caso', 'flask-conical', 'extra')
          : [1, 5, 9].includes(id)
            ? tool('download', downloadName(), 'download', 'extra')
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
      ? '<details class="reflection"><summary>Minha explicação</summary><label>' +
        games[i].ask +
        '<textarea class="answer" maxlength="420" rows="2">' +
        esc(data.answers[i] || '') +
        '</textarea></label></details>'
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
  if (prev === 'cinema') {
    if (k === 'close') modal.close()
    return
  }
  if (k === 'paint') {
    s.palette = a
    persist()
    render()
    show('design')
    if (keyboard) modal.querySelector('[data-go="paint:' + a + '"]').focus()
    return
  }
  if (k === 'download') return downloadWork()
  if (k === 'export') return saveJournal()
  if (['lab', 'journal'].includes(k)) {
    returnTo = prev
    if (prev === 'inspect') previousFrame = studio.pos
    if (k !== 'journal')
      studio =
        prev === 'adult'
          ? { ...setupLab(), owner: 0, mine: false, rules: [0, 1, 2], repeat: 1 }
          : setupLab()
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
    if (keyboard && prev === 'design') root.querySelector('[data-go=design]')?.focus()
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
        modal.querySelector('[data-go="prevFrame"]:enabled') ||
        modal.querySelector('.close')
      ).focus()
    return
  }
  if (prev === 'lab') labMove(k, a)
}

const states = ['Trancada', 'Liberada', 'Aberta'],
  events = ['Cartão', 'Empurrar', 'Fechar']
const transition = (n, event, rules = [0, 1, 2], repeat = 1) =>
  n === 1 && event === 0 && rules[1] !== 0 ? repeat : rules[n] === event ? (n + 1) % 3 : n
function doorDiagram(n, rules = [0, 1, 2]) {
  return (
    doorArt(n) +
    '<div class="nodes">' +
    states
      .map(
        (v, i) =>
          '<div class="' +
          (i === n ? 'lit' : '') +
          '">' +
          icon(['lock', 'lock-keyhole-open', 'door-open'][i]) +
          '<b>' +
          v +
          '</b><small>' +
          (events[rules[i]] || '?') +
          ' → ' +
          states[(i + 1) % 3] +
          '</small></div>',
      )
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
    (labNames[id] ? tool('lab', 'Simular outro caso', 'flask-conical', 'extra') : '') +
    tool('close', 'Voltar à rodada', 'undo-2', 'extra')
  )
}
function traceFrames() {
  return frames().map((f) => f.html + note(f.caption))
}

const labNames = [
  'Simulador da porta',
  'Banco de ingressos',
  'Busca na fila',
  'Teste de conexão',
  null,
  null,
  'Camadas de proteção',
]
function setupLab() {
  const owner = id < 0 ? 0 : id
  const draft = owner === id && !review
  const mine =
    draft && owner === 0 && r > 0 && (r === 1 ? s.picks.some((n) => n >= 0) : s.picks[0] >= 0)
  return {
    owner,
    door: 0,
    model: 0,
    history: [],
    mine,
    rules: mine && r === 1 ? s.picks : [0, 1, 2],
    repeat: mine && r === 2 ? [2, 1, 0][s.picks[0]] : 1,
    queue: [],
    rule: draft && r === 2 && s.picks[1] >= 0 ? s.picks[1] : 1,
    order: false,
    key: 23,
    links: [false, true],
    layers: [false, false, false],
    answer: '',
  }
}
function recordTest(i, line) {
  data.experiments.push({ id: i, text: line })
  data.experiments = data.experiments.slice(-100)
  save()
}
function labBody(x) {
  const heading = '<small>Teste livre · sem estrelas</small><h2>' + labNames[x.owner] + '</h2>'
  const buttons = (k, labels, chosen) =>
    '<div class="labopts">' +
    labels.map((v, i) => choice(k + ':' + i, v, chosen === i)).join('') +
    '</div>'
  const result = (t) =>
    '<div role="status" class="outcome">' + (t || x.answer || 'Pronto para testar.') + '</div>'
  const bottom =
    '<div class="actions">' +
    tool('clearLab', 'Recomeçar', 'rotate-ccw') +
    tool('close', 'Voltar', 'arrow-left', 'main') +
    '</div>'
  let body = ''
  if (x.owner === 0) {
    body =
      doorDiagram(x.door, x.rules) +
      '<p>' +
      (x.mine
        ? r === 1
          ? 'Compare suas regras com o modelo. “?” indica uma seta ainda sem evento.'
          : 'Compare sua regra com o modelo. Passe o cartão duas vezes seguidas.'
        : 'Cada quadro mostra um estado. Use os eventos em qualquer ordem. Sem seta para o evento, nada muda.') +
      '</p><div class="labopts">' +
      events
        .map((e, i) => tool('event:' + i, e, ['ticket', 'arrow-right', 'door-open'][i]))
        .join('') +
      '</div>' +
      result(x.history.at(-1) || 'A porta começa trancada.') +
      (x.mine
        ? '<div class="comparison ' +
          (x.model !== x.door ? 'diff' : '') +
          '">Seu programa · ' +
          states[x.door] +
          '<br>Modelo · ' +
          states[x.model] +
          '</div>'
        : '')
    if (x.history.length > 1)
      body +=
        '<details><summary>Ver sequência · ' +
        x.history.length +
        '</summary>' +
        x.history.map((t) => '<p>' + t + '</p>').join('') +
        '</details>'
  } else if (x.owner === 1) {
    body =
      '<p>Monte uma fila com até quatro passes. Compare cada teste com o contrato de aceitar só passes válidos e novos.</p>' +
      sub('Regra de entrada', 'Escolha uma') +
      buttons('rule', ['Válido OU novo', 'Válido E novo', 'Só válido'], x.rule) +
      sub('Adicionar passe', x.queue.length + ' de 4') +
      buttons('pass', ['Válido novo', 'Válido usado', 'Vencido novo', 'Vencido usado'], -1) +
      (x.queue.length
        ? table(
            ['Fila', 'Prazo', 'Uso'],
            x.queue.map((v, i) => [i + 1, v < 2 ? 'Válido' : 'Vencido', v % 2 ? 'Usado' : 'Novo']),
          )
        : note('Fila vazia · teste a condição de parada.')) +
      '<div class="labopts">' +
      tool('removePass', 'Retirar último', 'undo-2', '', !x.queue.length) +
      tool('run', 'Executar', 'play', 'main') +
      '</div>' +
      result()
  } else if (x.owner === 2) {
    const list = x.order ? [17, 23, 31, 42] : incoming
    body =
      '<p>Procure o mesmo código nas duas filas. Em uma busca sequencial, quantas comparações serão necessárias?</p>' +
      buttons('order', ['Como chegou', 'Em ordem'], +x.order) +
      nums(list, x.answer ? (list.indexOf(x.key) < 0 ? 3 : list.indexOf(x.key)) : -1) +
      buttons('query', [17, 23, 31, 42, 99], [17, 23, 31, 42, 99].indexOf(x.key)) +
      sub('Sua previsão', 'Comparações') +
      buttons('count', [1, 2, 3, 4], x.count) +
      result()
  } else if (x.owner === 3) {
    body =
      '<p>Desligue as duas ligações externas e depois religue uma. Compare os dois serviços.</p>' +
      routeGraphic(x.links) +
      buttons(
        'link',
        x.links.map((v, i) => 'Link ' + (i ? 'B' : 'A') + (v ? ' · ligado' : ' · desligado')),
        -1,
      ) +
      sub('Pedir na escola', 'Escolha o destino') +
      buttons('request', ['Imprimir aqui', 'Emitir ingresso'], -1) +
      result()
  } else if (x.owner === 6) {
    body =
      '<p>Altere uma proteção de cada vez. Veja qual situação muda e qual continua igual.</p><div class="labopts">' +
      ['Disco cifrado', 'Conexão TLS', 'Só edição']
        .map((v, i) =>
          choice('layer:' + i, v, x.layers[i], '', false, icon(x.layers[i] ? 'check' : 'plus') + v),
        )
        .join('') +
      '</div>' +
      table(
        ['Situação', 'Resultado neste modelo'],
        [
          ['Disco desligado', x.layers[0] ? 'Leitura exige chave' : 'Sem proteção de disco'],
          ['Envio ao servidor', x.layers[1] ? 'Conexão protegida' : 'Conexão sem TLS'],
          ['Arquivo aberto', x.layers[2] ? 'Só a edição tem acesso' : 'A turma toda tem acesso'],
        ],
      ) +
      result(x.answer || 'Qual medida limita o acesso após o envio?')
  }
  return heading + body + bottom
}
function labMove(k, i) {
  let x = studio,
    log = ''
  x.answer = ''
  if (k === 'event') {
    const next = transition(x.door, i, x.rules, x.repeat)
    x.model = transition(x.model, i)
    const line = states[x.door] + ' + ' + events[i] + ' → ' + states[next]
    x.history.push(line)
    x.door = next
    log = x.mine ? 'Meu programa · ' + line + ' / Modelo · ' + states[x.model] : line
  } else if (k === 'clearLab') studio = setupLab()
  else if (k === 'rule') x.rule = i
  else if (k === 'pass') {
    if (x.queue.length < 4) x.queue.push(i)
    else x.answer = 'Fila cheia. Retire um passe antes de incluir outro.'
  } else if (k === 'removePass') x.queue.pop()
  else if (k === 'run') {
    const desc = x.queue.map((v, n) => {
      const yes = x.rule === 0 ? v !== 3 : x.rule === 1 ? v === 0 : v < 2
      return (
        n +
        1 +
        ' · ' +
        (yes ? 'Entra' : 'Recusado') +
        (yes !== (v === 0) ? ' (diverge do contrato)' : '')
      )
    })
    x.answer = desc.length
      ? desc.join(' / ') + ' · Fim da fila.'
      : 'Zero decisões. A fila já estava vazia e o laço não começou.'
    log =
      ['OU', 'E', 'Só válido'][x.rule] +
      ' · ' +
      x.queue
        .map((v) => ['válido novo', 'válido usado', 'vencido novo', 'vencido usado'][v])
        .join(', ') +
      ' → ' +
      x.answer
  } else if (k === 'order' || k === 'query') {
    if (k === 'order') x.order = !!i
    else x.key = [17, 23, 31, 42, 99][i]
    x.count = -1
  } else if (k === 'count') {
    x.count = i
    const list = x.order ? [17, 23, 31, 42] : incoming,
      p = list.indexOf(x.key),
      n = p < 0 ? list.length : p + 1
    x.answer =
      (n === i + 1 ? 'Previsão confirmada. ' : 'Revise a previsão. ') +
      list.slice(0, n).join(' → ') +
      ' · ' +
      n +
      (n === 1 ? ' comparação' : ' comparações') +
      (p < 0 ? ' · Ausente' : ' · Encontrado')
    log = 'Busca de ' + x.key + ' · Previsão ' + (i + 1) + ' · ' + x.answer
  } else if (k === 'link') x.links[i] = !x.links[i]
  else if (k === 'request') {
    x.answer = !i
      ? 'Impressão concluída na rede local.'
      : x.links.some(Boolean)
        ? 'Ingresso recebido pelo link ' + (x.links[0] ? 'A' : 'B') + '.'
        : 'Sem saída para a internet. O servidor ficou inacessível.'
    log =
      'Links ativos · ' +
      (['A', 'B'].filter((_, n) => x.links[n]).join(' e ') || 'nenhum') +
      ' · ' +
      x.answer
  } else if (k === 'layer') {
    x.layers[i] = !x.layers[i]
    x.answer = [
      'A cifra de disco atua sobre a cópia guardada.',
      'TLS protege o caminho entre os dois pontos.',
      'A permissão limita quem abre a cópia recebida.',
    ][i]
    log =
      'Medidas ativas · ' +
      (['Disco', 'TLS', 'Só edição'].filter((_, n) => x.layers[n]).join(', ') || 'nenhuma')
  }
  if (log) recordTest(x.owner, log)
  show('lab')
  if (keyboard)
    (
      modal.querySelector('[data-go="' + k + ':' + i + '"]:enabled') ||
      modal.querySelector('[data-go="' + k + '"]:enabled') ||
      modal.querySelector('.close')
    ).focus()
}
function routeGraphic(links, a = -1, b = -1) {
  const wire = (i, y) => {
    const active = links[i],
      selected = a === i || b === 1 - i
    const col = active ? (selected ? '#008266' : '#7452ce') : '#c34528'
    const cross = active
      ? dot(171, y, 8, col)
      : line('M163 ' + (y - 8) + 'l16 16m0 -16l-16 16', col, 5)
    const head = (x, sign) => path('M' + x + ' ' + y + 'l' + -sign * 12 + ' -8v16Z', col)
    return (
      line('M50 70L106 ' + y + 'H155 M187 ' + y + 'H236L294 70', col, selected ? 6 : 4) +
      cross +
      (a === i ? head(146, 1) : '') +
      (b === 1 - i ? head(196, -1) : '') +
      text(
        113,
        i ? 100 : 54,
        (i ? 'B' : 'A') + ' · ' + (active ? 'disponível' : 'interrompido'),
        15,
        col,
      )
    )
  }
  return svg(
    '0 0 340 145',
    wire(0, 17) +
      wire(1, 126) +
      rect(0, 49, 86, 41, 11, dark) +
      rect(254, 49, 86, 41, 11, dark) +
      text(13, 75, 'Escola', 17) +
      text(265, 75, 'Estúdio', 17),
    'diagramNet',
  )
}

const clipSrc = estudo.video
function printArt(art, copy, credit = '', palette = 0) {
  return estudo.modelos[art > 0 ? art : 0][copy === 1 ? 1 : 0][palette].replaceAll(
    'CREDITO',
    esc(credit || 'Prévia da campanha'),
  )
}
const moods = ['Festival', 'Pôr do sol', 'Floresta']
function poster(art, copy, credit = '') {
  return (
    '<div class="poster">' +
    printArt(art, copy, credit, r === 0 ? s.palette : artwork().palette) +
    '</div>'
  )
}
function designBody() {
  const edit = !r && !s.won
  const art = r === 0 ? { art: s.picks[0], copy: s.picks[1], palette: s.palette } : artwork()
  const name =
    art.art === 1 ? 'Equipe Mar' : art.art === 2 ? 'Equipe Sol' : 'Retrato sem autorização'
  return (
    '<small>Estúdio em Rede</small><h2>' +
    (edit ? 'Cores do cartaz' : 'Prévia ampliada') +
    '</h2>' +
    printArt(
      art.art,
      art.copy,
      art.art > 0 ? name + ' · uso exclusivo da turma' : name,
      art.palette,
    ) +
    '<p>' +
    (art.art > 0
      ? name + ' · Uso restrito à turma.'
      : 'Substitua o retrato por uma ilustração autorizada.') +
    '</p>' +
    (edit
      ? '<div class="palettes">' +
        moods
          .map((t, i) =>
            choice(
              'paint:' + i,
              t,
              s.palette === i,
              '',
              false,
              '<i class="ink ink' + i + '"></i>' + t,
            ),
          )
          .join('') +
        '</div>'
      : '') +
    tool('close', edit ? 'Usar estas cores' : 'Voltar', 'arrow-left', 'main')
  )
}
const openDesign = () =>
  tool(
    'design',
    !r && !s.won ? 'Cores' : 'Ampliar',
    !r && !s.won ? 'paintbrush' : 'image',
    'traceBtn',
  )
function movieStart() {
  const video = root.querySelector('video')
  if (!video) return
  const home = video.parentElement
  modal.className = 'cinema'
  modal.setAttribute('aria-label', 'Chamada da campanha')
  modal.innerHTML =
    btn('close', 'Voltar à atividade', icon('x'), 'close') +
    '<h2>Chamada da campanha</h2><div class="screening"></div><div class="actions">' +
    tool('pauseFilm', 'Pausar', 'pause', 'main') +
    tool('close', 'Voltar', 'arrow-left') +
    '</div>'
  const back = () => {
    modal.removeEventListener('close', back)
    video.pause()
    home.prepend(video)
    const b = home.querySelector('button')
    if (b) {
      b.outerHTML = tool('play', s.ended ? 'Rever' : 'Reproduzir', 'play', 'videoControl')
      if (keyboard) home.querySelector('button').focus()
    }
  }
  modal.addEventListener('close', back)
  modal.querySelector('.screening').append(video)
  modal.showModal()
  const resume = () =>
    video.play().catch(() => {
      modal.close()
      const tr = root.querySelector('.transcript')
      if (tr) tr.open = true
    })
  const control = modal.querySelector('[data-go=pauseFilm]')
  control.onclick = () => {
    if (video.paused) {
      resume()
      control.innerHTML = icon('pause') + 'Pausar'
      control.setAttribute('aria-label', 'Pausar')
    } else {
      video.pause()
      control.innerHTML = icon('play') + 'Continuar'
      control.setAttribute('aria-label', 'Continuar')
    }
  }
  video.onended = () => {
    mediaSeen()
    modal.close()
  }
  video.currentTime = 0
  resume()
}

const fresh = () => ({
  palette: 0,
  picks: [-1, -1, -1],
  list: [],
  step: 0,
  tested: false,
  view: 0,
  seen: 0,
  sel: 0,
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
const pairs = (goal, ...groups) => ({ goal, groups })
const sequence = (goal, ...cards) => ({ goal, cards })
const matrix = (goal, fields, opts) => ({ goal, fields, opts })
const mode = () => id * 3 + r
const artwork = () => data.artwork ?? { art: 1, copy: 0 }
const tasks = [
  matrix([1, 2, 0], ['1 · Cartão válido', '2 · Empurrar', '3 · Fechar'], states),
  matrix([0, 1, 2], ['Trancada → Liberada', 'Liberada → Aberta', 'Aberta → Trancada'], events),
  pairs(
    [1, 0],
    ['Liberada + cartão', ['Abrir', 'Manter', 'Trancar']],
    ['Após fechar e empurrar', ['Trancada', 'Aberta', 'Liberada']],
  ),
  sequence([1, 2, 0], 'Registrar decisão', 'Ler o ingresso', 'Testar a validade'),
  pairs(
    [1, 0],
    ['Repetir', ['Só uma vez', 'Enquanto houver ficha']],
    ['Após registrar', ['Retirar a primeira', 'Deixar na fila']],
  ),
  pairs(
    [0, 1],
    ['Contrato · entra se…', ['Válido e sem uso', 'Válido ou sem uso']],
    ['Se… então admitir', ['válido OU novo', 'válido E novo', 'válido']],
  ),
  pairs(
    [1, 1],
    ['Percorrer a lista até…', ['código maior', 'código igual', 'fim da lista']],
    ['Comparações até parar', ['1', '3', '4']],
  ),
  pairs(
    [0, 1],
    ['Para abrir espaço, mover os…', ['maiores', 'menores']],
    ['Quando o 23 entra, andam…', ['1 cartão', '2 cartões', '3 cartões']],
  ),
  pairs(
    [1, 1, 0],
    ['Abrir primeiro', ['O primeiro', 'O do meio']],
    ['O do meio é 42. Seguir para…', ['os de antes', 'os de depois']],
    ['No pior caso, abrir…', ['3 cartões', '4 cartões', '7 cartões']],
  ),
  sequence([2, 0, 1], 'Provedor', 'Servidor do estúdio', 'Roteador da escola'),
  pairs([1, 0], ['Pedido', ['Link A', 'Link B', 'Impressora']], ['Resposta', ['Link B', 'Link A']]),
  matrix(
    [0, 1, 0],
    ['Imprimir na escola', 'Abrir festival.exemplo', 'Abrir agenda.exemplo'],
    ['Funciona', 'Sem acesso'],
  ),
  pairs(
    [1, 0],
    ['Número de pacotes', ['2', '3', '4']],
    ['Identificar por…', ['posição original', 'hora de chegada']],
  ),
  pairs(
    [1, 1],
    ['Reenviar pacote', ['1', '2', '3']],
    ['Escolher caminho', ['Roteador A', 'Roteador B']],
  ),
  sequence([2, 0, 1], 'Posição 2', 'Posição 3', 'Posição 1'),
  pairs(
    [1, 0],
    ['Nome do arquivo', ['final.svg', 'cartaz-v2.svg', 'cartaz-v1.svg']],
    ['Autoria', ['Equipe Luz', 'Quem copiou']],
  ),
  pairs(
    [0, 1],
    ['Como enviar?', ['Compactar', 'Sem compactar', 'Cortar a imagem']],
    ['Original', ['Excluir agora', 'Manter uma cópia']],
  ),
  pairs(
    [1, 0],
    ['Pacote de origem', ['Versão 1', 'Versão 2', 'Versão 3']],
    ['Recuperar', ['Descompactar', 'Trocar extensão']],
  ),
  pairs(
    [2, 1],
    ['A letra S vira…', ['P', 'T', 'V']],
    ['A palavra SALA vira…', ['TBMB', 'VDOD', 'PXIX']],
  ),
  pairs(
    [2, 1],
    ['Testar a chave', ['1', '2', '3']],
    ['Chaves que mudam o texto', ['3', '25', '100']],
  ),
  matrix(
    [0, 2, 1],
    ['Cópia salva', 'Dados em trânsito', 'Quem pode abrir'],
    ['Disco cifrado', 'Só edição', 'Conexão TLS'],
  ),
  pairs(
    [1, 0],
    ['Pedem demais', ['1, 2 e 3', '2, 3 e 5', '3, 4 e 5']],
    [
      'Antes de aceitar',
      ['Negar os três pedidos', 'Aceitar, todo app pede isso', 'Aceitar com outro e-mail'],
    ],
  ),
  matrix(
    [1, 0],
    ['Equipe de edição', 'Público da sessão'],
    ['Só obra final', 'Editar originais', 'Ver arquivos brutos'],
  ),
  pairs(
    [1, 1],
    ['Como responder?', ['Recusar a revisão', 'Aceitar comentários']],
    ['Convite para…', ['Editar originais', 'Comentar prévia', 'Acesso público']],
  ),
  pairs(
    [0, 1],
    ['Quem publicou?', ['Produção', 'Bilheteria']],
    ['Objetivo', ['Contar entradas', 'Divulgar a sessão']],
  ),
  pairs(
    [1, 1],
    ['O que dobrou?', ['Presenças', 'Inscrições']],
    ['Presentes na sexta', ['18', '24', '40']],
  ),
  pairs(
    [1, 0],
    ['Manchete', ['Público dobra', 'Mais 6 presentes']],
    ['Fonte da presença', ['Lista de entrada', 'Vídeo', 'Reservas']],
  ),
  pairs(
    [
      [1, 2],
      [0, 1],
    ],
    ['Escolha uma imagem', ['Retrato', 'Serra', 'Órbita']],
    ['Chamada', ['Luz às 15h', 'Sessão das 15h']],
  ),
  pairs(
    [1, 0],
    ['Crédito', ['Equipe Sol', 'Equipe Mar']],
    ['Uso autorizado', ['Sala da turma', 'Qualquer canal']],
  ),
  pairs(
    [1, 1],
    ['Fonte do horário', ['Repasse', 'Agenda oficial']],
    ['Pessoas novas no 3º repasse', ['9', '27', '39']],
  ),
]
function task() {
  const t = tasks[mode()]
  return mode() === 28 ? { ...t, goal: [artwork().art === 1 ? 1 : 0, 0] } : t
}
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
      sub(
        id === 1 ? 'Meus blocos' : id === 3 ? 'Do tablet até…' : 'Ordem de montagem',
        s.list.length + ' de 3',
      ) +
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
            ? btn('swap:' + j, 'Mover ' + v, icon(j ? 'arrow-up' : 'arrow-down'), 'moveRow')
            : '') +
          '</div>'
        )
      }) +
      '</div><div class="library">' +
      t.cards
        .map((v, i) =>
          s.list.includes(i)
            ? ''
            : btn(
                'add:' + i,
                v,
                (mode() === 14
                  ? svg([40, 80, 0][i] + ' 0 40 84', mountains, 'sample')
                  : icon('plus')) + v,
              ),
        )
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
const nums = (xs, pos = -1, done = 0) =>
  '<div class="numbers">' +
  xs
    .map(
      (n, i) =>
        '<b class="' + (i === pos ? 'current' : i < done ? 'sorted' : '') + '">' + n + '</b>',
    )
    .join('') +
  '</div>'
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
const incoming = [31, 17, 23, 42],
  emOrdem = [17, 23, 31, 42, 57, 63, 78]
// Os desenhos das rodadas descritas no roteiro (`telas`, em `computacao-comum/rodadas.js`).
const listas = ['stack', 'library']
const { meio, seta, cartao, simbolo } = traco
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
const posts = [
  ['Aviso do ensaio', 0, 10, 2],
  ['Boato da festa', 8, 20, 15],
  ['Foto do palco', 2, 30, 1],
]
/** Os pontos de um post na conta do feed: curtida 1 e comentário 2, com ou sem o ajuste escolhido. */
const pontosDo = ([, dias, curtidas, comentarios], ajuste = -1) =>
  curtidas * (ajuste === 1 ? 2 : 1) +
  comentarios * (ajuste === 0 ? 4 : 2) -
  (ajuste === 2 ? 5 * dias : 0)
const plural = (n, t) => n + ' ' + t + (n === 1 ? '' : 's')
const mural = (pontos, lider = -1) =>
  posts
    .map((p, i) => {
      const [nome, dias, curtidas, comentarios] = p,
        y = 4 + i * 72
      return (
        folha(6, y, 468, 66, i === lider ? verde : lilas) +
        text(22, y + 28, nome, 21, dark) +
        text(
          22,
          y + 53,
          (dias ? 'Há ' + plural(dias, 'dia') : 'Hoje') +
            ' · ' +
            plural(curtidas, 'curtida') +
            ' · ' +
            plural(comentarios, 'comentário'),
          17,
          '#4c3871',
        ) +
        text(362, y + 28, pontos[i] == null ? '? pontos' : pontos[i] + ' pontos', 20, '#5232a7')
      )
    })
    .join('')
const lidoNoMural = (pontos) =>
  posts.map(([nome], i) => nome + ': ' + (pontos[i] ?? '?') + ' pontos').join('. ')
const prazos = [
  [17, true],
  [42, false],
  [57, true],
]
const filaDeCinco = [
  [8, false],
  [23, true],
  [31, true],
  [40, false],
  [77, true],
]
const ficha = (x, y, w, [n, vale], c = lilas) =>
  folha(x, y, w, 62, c) +
  meio(x + w / 2, y + 28, n, 24, dark) +
  meio(x + w / 2, y + 51, vale ? 'no prazo' : 'vencida', 16, vale ? '#005f46' : '#a03a2a')
const blocosDaPortaria = [
  ['ENTRARAM começa em 0', 0],
  ['Repita para cada ficha:', 0],
  ['Se está no prazo, some 1 em ENTRARAM', 1],
  ['Senão, recuse a ficha', 1],
  ['Mostre ENTRARAM', 0],
]
const rastros = [
  ['E-mail aberto', 'send'],
  ['Foto do documento', 'file-text'],
  ['Senha salva', 'key-round'],
  ['Papel de parede', 'image'],
]
const desenhos = {
  feed(s) {
    const vistos = s.won ? s.list : s.list.slice(0, s.step)
    const pontos = posts.map((p, i) => (vistos.includes(i) ? pontosDo(p) : null))
    return (
      quadro(lidoNoMural(pontos), mural(pontos)) +
      note('Pontos = curtidas + 2 vezes os comentários')
    )
  },
  ajuste(s) {
    const ajuste = s.won || s.step ? s.picks[0] : -1
    const pontos = posts.map((p) => pontosDo(p, ajuste))
    return (
      quadro(lidoNoMural(pontos), mural(pontos, pontos.indexOf(Math.max(...pontos)))) +
      note(
        ajuste < 0
          ? 'Hoje: curtida vale 1 e comentário vale 2'
          : games[id].telas[r].grupos[0].opcoes[ajuste],
      )
    )
  },
  correcao(s) {
    const chegou = !!s.won
    return (
      quadro(
        'Três pessoas repassaram o boato. Cada uma mandou para 8 pessoas. ' +
          (chegou ? 'Agora as 24 receberam a correção.' : 'Cinco delas seguem Dedé.'),
        rep(
          3,
          (i) =>
            dot(34, 34 + i * 62, 25, dark) +
            dot(34, 34 + i * 62, 21, purple) +
            simbolo(34, 34 + i * 62, 'users', white, 1.2) +
            seta(74, 34 + i * 62, '#ad93ee') +
            rep(8, (k) => {
              const x = 132 + k * 45,
                y = 34 + i * 62,
                segue = [0, 5, 10, 12, 21].includes(i * 8 + k)
              return (
                dot(x, y, 18, segue ? '#5232a7' : '#ad93ee') +
                dot(x, y, segue ? 13 : 15, chegou ? '#17b890' : '#ffb27a')
              )
            }),
        ),
        192,
      ) +
      note(
        chegou
          ? 'Verde: recebeu a correção'
          : 'Laranja: recebeu o boato · Contorno roxo: segue Dedé',
      )
    )
  },
  cofre(s) {
    const testou = s.won || s.step,
      entregou = testou && s.picks[1] === 0
    return quadro(
      'Outro celular digitou a senha certa. Falta o código que chega no celular de Debinha. ' +
        (s.won ? 'A conta continuou fechada.' : entregou ? 'Com o código, a conta abriu.' : ''),
      folha(6, 50, 130, 118) +
        simbolo(71, 94, 'smartphone', '#5232a7', 2.3) +
        meio(71, 150, 'Outro celular', 17, dark) +
        seta(144, 109, '#ad93ee') +
        folha(180, 14, 176, 92, laranja) +
        simbolo(210, 60, 'key-round', '#a03a2a', 1.6) +
        text(238, 54, '1 · Senha', 20, dark) +
        text(238, 80, 'descoberta', 17, '#a03a2a') +
        folha(180, 114, 176, 92, s.won ? verde : lilas) +
        simbolo(210, 160, 'smartphone', '#5232a7', 1.6) +
        text(238, 154, '2 · Código', 20, dark) +
        text(238, 180, entregou ? 'entregue' : 'não tem', 17, '#4c3871') +
        seta(364, 109, '#ad93ee') +
        folha(400, 62, 74, 94, s.won ? verde : entregou ? laranja : lilas) +
        simbolo(437, 98, entregou ? 'lock-keyhole-open' : 'lock', '#5232a7', 1.7) +
        meio(437, 145, 'Conta', 17, dark),
    )
  },
  tentativas(s) {
    const linhas = [
      ['4 algarismos', '10.000 senhas', '10 segundos'],
      ['5 algarismos', '100.000 senhas', '100 segundos'],
      ['6 algarismos', '1.000.000 de senhas', '1.000 segundos'],
    ]
    const visto = (i) => s.won || s.seen.includes(i)
    return (
      quadro(
        linhas.map((l, i) => l[0] + ': ' + (visto(i) ? l[1] + ', ' + l[2] : '?')).join('. '),
        linhas
          .map(
            ([a, b, c], i) =>
              folha(6, 4 + i * 58, 468, 52, visto(i) ? verde : lilas) +
              text(20, 37 + i * 58, a, 18, dark) +
              text(150, 37 + i * 58, visto(i) ? b : '?', 16, '#4c3871') +
              text(330, 37 + i * 58, visto(i) ? c : '?', 17, '#5232a7'),
          )
          .join(''),
        178,
      ) + note('O programa testa 1.000 senhas por segundo')
    )
  },
  rastros(s) {
    const { destinos } = games[id].telas[r]
    return quadro(
      rastros.map(([t], i) => t + ': ' + (destinos[s.itens[i]] ?? '?')).join('. '),
      rastros
        .map(([t, k], i) => {
          const x = 6 + (i % 2) * 238,
            y = 6 + Math.floor(i / 2) * 106
          return (
            folha(x, y, 230, 98, s.won ? verde : i === s.sel ? '#ede5ff' : lilas) +
            simbolo(x + 34, y + 49, k, '#5232a7', 1.8) +
            text(x + 62, y + 43, t, 16, dark) +
            text(x + 62, y + 71, destinos[s.itens[i]] ?? '…', 17, '#5232a7')
          )
        })
        .join(''),
      212,
    )
  },
  portaria(s) {
    const ok = certos(s)
    const total = ok ? prazos.filter(([, vale], i) => vale && ok > i + 2).length : null
    return quadro(
      'Fichas 17, no prazo, 42, vencida, e 57, no prazo. ENTRARAM: ' + (total ?? 'sem número'),
      prazos
        .map((f, i) => ficha(6 + i * 158, 8, 152, f, ok > i + 2 ? (f[1] ? verde : laranja) : lilas))
        .join('') +
        folha(6, 88, 468, 60, '#ede5ff') +
        text(24, 126, 'ENTRARAM', 22, dark) +
        text(
          300,
          126,
          total == null ? 'sem número' : ok > 4 ? 'mostrou ' + total : String(total),
          22,
          '#5232a7',
        ),
      156,
    )
  },
  filas(s) {
    return quadro(
      'Programa: ' +
        blocosDaPortaria.map(([t]) => t).join('. ') +
        '. Fila de cinco fichas: 8 vencida, 23 no prazo, 31 no prazo, 40 vencida, 77 no prazo.',
      escrito(blocosDaPortaria, 38) +
        filaDeCinco
          .map((f, i) => ficha(6 + i * 95, 200, 89, f, s.won ? (f[1] ? verde : laranja) : lilas))
          .join(''),
      268,
    )
  },
  painel(s) {
    const testou = s.step > 2 || s.tested,
      [bloco, lugar] = s.picks
    const saiu = s.won ? [2] : testou && bloco === 2 ? [[0], [1, 2], [2]][lugar] : [1, 1, 2]
    const blocos = blocosDaPortaria.map((l, i) =>
      i === 4 && !s.won ? [l[0], 1] : i === 4 ? [l[0], 0, verde] : l,
    )
    return quadro(
      'Programa: ' +
        blocos.map(([t, recuo]) => t + (recuo ? ', dentro da repetição' : '')).join('. ') +
        '. O painel mostrou ' +
        saiu.join(', '),
      escrito(blocos, 38) +
        folha(6, 200, 468, 60, dark) +
        text(24, 238, 'Painel', 20, icy) +
        saiu.map((n, i) => text(230 + i * 66, 241, n, 32, gold)).join(''),
      268,
    )
  },
}
function scene() {
  if (novas.tem(id)) return novas.cena()
  const tape = frames(),
    f = tape[s.step - 1]
  if (id === 8 && r === 1) s.seen |= 1
  const stage = f ? f.html + note(f.caption, 'signal') : view()
  return block(stage, controls())
}
function frames() {
  const [a, b] = s.picks,
    out = []
  const add = (html, caption) => out.push({ html, caption })
  if (!id) {
    let n = 0
    for (const e of r === 2 ? [0, 0, 1, 2, 1] : [0, 1, 2]) {
      const prev = n
      n = transition(n, e, r === 1 ? s.picks : [0, 1, 2], r === 2 ? ([2, 1, 0][a] ?? 1) : 1)
      add(
        doorDiagram(n, r === 1 ? s.picks : undefined),
        states[prev] + ' + ' + events[e] + ' → ' + states[n],
      )
    }
  } else if (id === 1) {
    if (!r)
      for (const [i, v] of s.list.entries()) {
        const ok = v === [1, 2, 0][i]
        add(
          desk('ticket', 'Passe 17 · válido', task().cards[v]),
          ok
            ? ['Prazo lido', 'Prazo válido · admitir', 'Entrada registrada'][i]
            : v === 0
              ? 'Sem decisão para registrar.'
              : 'Sem ingresso para testar.',
        )
        if (!ok) break
      }
    if (r === 1) {
      const q = ['17 · válido', '42 · vencido', '57 · válido']
      for (let i = 0; i < (a === 1 ? 3 : 1); i++) {
        const item = q[0]
        if (!b) q.shift()
        add(
          desk('scan-line', item, item.includes('vencido') ? 'Recusar' : 'Admitir') +
            note('Fila · ' + (q.join(' / ') || 'vazia')),
          b && a === 1
            ? 'A ficha seria repetida · teste interrompido'
            : a === 0
              ? 'Programa encerrado'
              : q.length
                ? 'Próxima ficha'
                : 'Fim da fila',
        )
        if (b) break
      }
    }
    if (r === 2)
      for (let i = 0; i < 3; i++) {
        const admit = b === 0 || (b === 1 && i === 0) || (b === 2 && i !== 2)
        add(
          entrance(i),
          'Contrato · ' +
            (a === 1 || i === 0 ? 'admitir' : 'recusar') +
            ' / Programa · ' +
            (admit ? 'admitir' : 'recusar'),
        )
      }
  } else if (id === 2) {
    if (!r)
      for (let i = 0; i < incoming.length; i++) {
        const v = incoming[i],
          stop = a === 0 ? v > 23 : a === 1 ? v === 23 : i === 3
        add(
          nums(incoming, i),
          [i + 1] +
            'ª comparação · ' +
            v +
            (v === 23 ? ' = ' : ' ≠ ') +
            '23' +
            (stop ? ' · parar' : ''),
        )
        if (stop) break
      }
    if (r === 1) {
      const x = [42, 17, 31, 23]
      for (let j = 1; j < 4; j++) {
        let n = j
        const v = x[j]
        while (n > 0 && (a === 0 ? x[n - 1] > v : x[n - 1] < v)) {
          x[n] = x[n - 1]
          n--
        }
        x[n] = v
        add(
          nums(x, n, j + 1),
          'Entrou o ' +
            v +
            ' · ' +
            (j - n) +
            (j - n === 1 ? ' cartão andou' : ' cartões andaram') +
            (a ? ' · ordem decrescente' : ''),
        )
      }
    }
    if (r === 2) {
      // Abrindo do começo, um cartão por vez. Abrindo no meio, metade da fila sai a cada vez.
      let de = 0,
        ate = emOrdem.length - 1,
        aberturas = 0
      while (de <= ate) {
        const meio = a === 0 ? de : (de + ate) >> 1,
          v = emOrdem[meio]
        aberturas++
        const sobra = emOrdem.slice(de, ate + 1)
        if (v === 57) de = ate + 1
        else if (a === 0 || (aberturas === 1 ? b === 1 : v < 57)) de = meio + 1
        else ate = meio - 1
        const restam = v === 57 ? 0 : ate - de + 1
        add(
          nums(sobra, sobra.indexOf(v)),
          aberturas +
            'ª abertura · ' +
            v +
            (v === 57
              ? ' · achou!'
              : restam
                ? ' · restam ' + restam
                : ' · o 57 não está desse lado'),
        )
      }
    }
  } else if (id === 3 && !r) {
    const seq = [0, ...s.list.map((x) => [2, 3, 1][x])]
    for (const [i, n] of seq.entries()) {
      const ok = n === i
      add(
        routeMap(n),
        ok
          ? ['Pedido criado', 'Rede da escola', 'Provedor', 'Rede do estúdio'][i]
          : 'Não há ligação direta.',
      )
      if (!ok) break
    }
  } else if (mode() === 13) {
    for (let i = 0; i < 3; i++) {
      add(
        flow(
          ['tablet', 'router', 'hard-drive'],
          ['Origem', 'Roteador ' + (b ? 'B' : 'A'), 'Destino'],
          i,
        ) + picture(i === 2 ? [2, 0, a] : [2, 0]),
        [
          'Pacote ' + (a + 1) + ' enviado',
          'Roteador ' + (b ? 'B' : 'A · indisponível'),
          a === 1 ? 'Trecho recebido no destino' : 'Duplicado · ainda falta um trecho',
        ][i],
      )
      if (!b && i === 1) break
    }
  }
  return out
}
const entrance = (j = -1) =>
  table(
    ['Passe', 'Uso', 'Programa'],
    ['Válido', 'Válido', 'Vencido'].map((n, i) => [
      n,
      i === 1 ? 'Usado' : 'Novo',
      s.picks[1] < 0
        ? '?'
        : s.picks[1] === 0 || (s.picks[1] === 1 && i === 0) || (s.picks[1] === 2 && i !== 2)
          ? 'Entra'
          : 'Recusar',
    ]),
    j,
  )
function routeMap(n) {
  return flow(
    ['tablet', 'router', 'network', 'hard-drive'],
    ['Tablet', 'Roteador', 'Provedor', 'Servidor'],
    n,
  )
}
function picture(xs) {
  return (
    '<div class="strips">' +
    rep(
      3,
      (i) =>
        '<div>' +
        (xs[i] != null ? svg(xs[i] * 40 + ' 0 40 84', mountains, 'piece') : '<em>?</em>') +
        '<b>' +
        (xs[i] != null ? '#' + (xs[i] + 1) : 'Falta') +
        '</b></div>',
    ) +
    '</div>'
  )
}

const tshirt = () => (artwork().art === 1 ? 'Equipe Mar' : 'Equipe Sol')
const tabs = (labels) =>
  '<div class="tabs">' +
  labels
    .map((v, i) =>
      choice('tab:' + i, v, s.view === i, '', false, (s.seen & (1 << i) ? icon('check') : '') + v),
    )
    .join('') +
  '</div>'
function media() {
  s.playing = false
  const clip = () =>
    '<div class="video"><div class="still"><strong>O público dobrou!</strong></div><video playsinline muted preload="auto" aria-label="Vídeo da campanha" src="' +
    clipSrc +
    '#t=0.8"></video>' +
    tool(
      'play',
      s.playing ? 'Pausar' : s.ended ? 'Rever' : 'Assistir',
      s.playing ? 'pause' : 'play',
      'videoControl',
    ) +
    '</div>'
  const report =
    desk(
      'newspaper',
      'Boletim da escola',
      'Segunda · 20 inscrições, 18 presentes. Sexta · 40 inscrições, 24 presentes.',
    ) + note('Fonte · listas de inscrição e entrada da bilheteria.')
  const chart =
    '<div class="chart">' +
    sub('Inscrições e presença', 'Bilheteria') +
    ['Segunda', 'Sexta']
      .map(
        (v, i) =>
          '<div><b>' +
          v +
          '</b>' +
          [i ? 40 : 20, i ? 24 : 18]
            .map(
              (n, j) =>
                '<div class="bar bar' +
                j +
                '" style="width:' +
                n * 2.5 +
                '%" aria-label="' +
                (j ? 'Presenças' : 'Inscrições') +
                ' · ' +
                n +
                '">' +
                n +
                '</div>',
            )
            .join('') +
          '</div>',
      )
      .join('') +
    '<small>● Inscrições　 <b>● Presenças</b></small></div>'
  return (
    (r === 0
      ? sub('Chamada · 6 s', s.seen & 1 ? 'Consultada ✓' : 'Ficção')
      : tabs(r === 1 ? ['Boletim', 'Gráfico'] : ['Vídeo', 'Boletim', 'Gráfico'])) +
    [clip(), report, chart][r === 1 ? s.view + 1 : s.view] +
    (r === 0 || (r === 2 && !s.view)
      ? '<details class="transcript"><summary>Ler transcrição</summary><p>“O público dobrou! Venha à sessão!” · Equipe de produção.</p></details>'
      : '')
  )
}
function view() {
  const [a, b, c] = s.picks
  switch (mode()) {
    case 0:
    case 1:
    case 2:
      return (
        doorDiagram(0, r === 1 ? s.picks : undefined) +
        note(
          [
            'Estado inicial · trancada',
            'Leia cada seta como um evento.',
            'Cartão → cartão → empurrar → fechar → empurrar',
          ][r],
        )
      )
    case 3:
      return (
        desk('ticket', 'Ingresso 17', 'Prazo válido · ainda sem uso') +
        note(
          s.list.map((n) => ['Registrar', 'Ler', 'Testar'][n]).join(' → ') ||
            'Monte o programa em três blocos.',
        )
      )
    case 4:
      return (
        sub('Fila de entrada', '3 fichas') +
        nums([17, 42, 57]) +
        table(
          ['Ficha', 'Prazo'],
          [
            ['17', 'Válido'],
            ['42', 'Vencido'],
            ['57', 'Válido'],
          ],
        ) +
        note('Se válido → admitir. Senão → recusar.')
      )
    case 5:
      return (
        sub('Contrato de entrada', '3 casos') + entrance() + note('Novo = ainda não utilizado.')
      )
    case 6:
      return (
        sub('Buscar o 23', 'Início → fim') + nums(incoming) + note('Compare um código de cada vez.')
      )
    case 7:
      return (
        sub('Fila recebida', '4 reservas') +
        nums([42, 17, 31, 23], 1, 1) +
        note('O 42 já está no lugar. Entram, nesta ordem, 17, 31 e 23.')
      )
    case 8:
      return (
        sub('Fila em ordem', '7 reservas') +
        nums(emOrdem) +
        note('O programa abre um cartão de cada vez para comparar com o 57.')
      )
    case 9:
      return (
        sub('Escola → estúdio', 'Pedido web') +
        flow(['tablet', 'router', 'network', 'hard-drive'], ['Tablet', ...repNames(s.list)]) +
        note('O servidor atende pedidos que chegam pelo provedor.')
      )
    case 10:
      return (
        sub('Escola ↔ estúdio', 'Ida e volta') +
        routeGraphic([false, true], a, b) +
        note(
          a < 0
            ? 'Escolha a rota do pedido.'
            : a === 1
              ? b < 0
                ? 'Pedido recebido. Falta a resposta.'
                : b === 0
                  ? 'Confirmação recebida pela escola.'
                  : 'Resposta interrompida no link A.'
              : a === 2
                ? 'A impressora é um destino local.'
                : 'O pedido parou no link A.',
        )
      )
    case 11:
      return (
        sub('Endereços guardados', 'DNS sem resposta') +
        table(
          ['Nome', 'Endereço'],
          [
            ['festival.exemplo', 'falta perguntar'],
            ['agenda.exemplo', '203.0.113.20'],
          ],
        ) +
        flow(['tablet', 'router', 'printer'], ['Tablet', 'Roteador', 'Impressora'])
      )
    case 12:
      return (
        sub('Cartaz · 12 blocos', 'Até 4 por pacote') +
        '<div class="mosaic">' +
        svg(
          '0 0 120 84',
          mountains + line('M40 0v84M80 0v84M0 21H120M0 42H120M0 63H120', white, 1.6),
          'painting',
        ) +
        '</div>' +
        note(
          a < 0
            ? 'Prepare a divisão em partes.'
            : a + 2 + ' pacotes · ' + 12 / (a + 2) + ' blocos por pacote',
        )
      )
    case 13:
      return (
        sub('Na chegada', '2 de 3 pacotes') +
        picture([2, 0]) +
        note('A · parado　 /　 B · disponível')
      )
    case 14:
      return (
        sub('Montagem', s.won ? 'Imagem recuperada' : 'Chegaram 2 → 3 → 1') +
        (s.won
          ? svg('0 0 120 84', mountains, 'painting')
          : picture(s.list.map((n) => [1, 2, 0][n])))
      )
    case 15:
      return (
        desk('image', 'Cartaz · versão 2', 'Criação da equipe Luz') +
        note(
          (['final.svg', 'cartaz-v2.svg', 'cartaz-v1.svg'][a] || 'Sem nome') +
            ' · ' +
            (['Equipe Luz', 'Quem copiou'][b] || 'Sem crédito'),
        )
      )
    case 16:
      return sizeBoard(a, b)
    case 17:
      return (
        sub('Arquivos da cabine', 'Pacotes .gz') +
        table(
          ['Versão', 'Criação', 'Situação'],
          [
            ['1', 'Equipe Luz', 'Ensaio'],
            ['2', 'Equipe Luz', 'Aprovada'],
            ['3', 'Equipe Sol', 'Rascunho'],
          ],
          a,
        ) +
        (s.won
          ? note('cartaz-v2.svg · Equipe Luz · ' + estudo.original + ' bytes verificados', 'signal')
          : note('Recupere a obra aprovada.'))
      )
    case 18:
    case 19:
    case 20:
      return r === 2 ? protectBoard() : cipherBoard(a, b)
    case 21:
      return (
        sub('Termos do app', 'Só edita fotos') +
        table(
          ['', 'Cláusula'],
          [
            ['1', 'Guardamos seu e-mail para o login.'],
            ['2', 'Lemos sua lista de contatos para sugerir amigos.'],
            ['3', 'Suas fotos podem ser usadas em anúncios.'],
            ['4', 'Você pode apagar a conta quando quiser.'],
            ['5', 'A localização fica ligada com o app fechado.'],
          ],
        )
      )
    case 22:
      return (
        sub('Sala de edição', '2 perfis') +
        desk('pencil', 'Edição', 'Ajusta o material bruto.') +
        desk('users', 'Público', 'Assiste à versão aprovada.')
      )
    case 23:
      return (
        '<div class="thread"><div><b>Revisão</b>Precisamos comentar antes da estreia. Só ver a obra pronta não resolve.</div><div class="reply"><b>Você</b>' +
        (a < 0
          ? 'Escolha uma resposta.'
          : !a
            ? 'Vamos manter a regra atual.'
            : b < 0
              ? 'Vamos abrir espaço para comentários.'
              : [
                  'Podem editar os originais.',
                  'Vou enviar um convite para comentar a prévia.',
                  'Vou liberar o link para todos.',
                ][b]) +
        '</div></div>' +
        note(
          a < 0
            ? 'Aguardando proposta…'
            : !a
              ? 'Revisão · Ainda não podemos comentar.'
              : b < 0
                ? 'Escolha o acesso da revisão.'
                : [
                    'Edição · Nossos arquivos ficam expostos.',
                    'Revisão · Podemos comentar sem editar.',
                    'Edição · Quem mais poderá entrar?',
                  ][b],
        )
      )
    case 24:
    case 25:
    case 26:
      return media()
    case 27:
      return (
        poster(a, b) +
        note(
          a < 0
            ? 'Retrato · sem autorização'
            : a === 0
              ? 'Retrato · sem autorização'
              : (a === 1 ? 'Serra · Equipe Mar' : 'Órbita · Equipe Sol') + ' · só para a turma',
        )
      )
    case 28:
      return (
        poster(
          artwork().art,
          artwork().copy,
          a < 0 ? 'Crédito pendente' : a ? 'Equipe Mar' : 'Equipe Sol',
        ) + note('Ficha original · ' + tshirt() + ' · sessão da turma')
      )
    case 29:
      return (
        poster(artwork().art, artwork().copy, tshirt() + ' · uso na turma') +
        (s.won
          ? note('Mural da turma · cartaz compartilhado localmente', 'signal')
          : note(
              (a < 0
                ? 'Confira o horário'
                : a
                  ? 'Coordenação · sessão às 15h'
                  : 'Anônimo · “mudou para 16h”') +
                ' · boato: 1 → 3 → ? → ' +
                (b < 0 ? '?' : ['9', '27', '39'][b]),
            ))
      )
  }
}
function repNames(ls) {
  return [0, 1, 2].map((i) => ['Provedor', 'Servidor', 'Roteador'][ls[i]] || '…')
}
function sizeBoard(a, b) {
  const meter = (label, n) =>
    '<div class="meter">' +
    sub(label, n.toLocaleString('pt-BR') + ' bytes') +
    '<div style="--limit:' +
    200000 / estudo.original +
    '%"><i class="' +
    (n > 2000 ? 'high' : '') +
    '" style="width:' +
    (100 * n) / estudo.original +
    '%"></i></div></div>'
  return (
    sub('cartaz-v2.svg', 'Limite · 2.000 bytes') +
    '<div class="scale">' +
    meter('Original', estudo.original) +
    (a < 0
      ? '<p>A marca indica o limite da cabine.</p>'
      : a === 2
        ? '<p>O corte descarta parte da imagem.</p>'
        : meter(a ? 'Na transferência' : 'Pacote .gz', a ? estudo.original : estudo.pacote)) +
    '</div>' +
    note(
      s.won
        ? 'Cabine · arquivo recebido e original preservado'
        : b < 0
          ? 'Escolha o que fazer com o original.'
          : b
            ? 'Original preservado no disco.'
            : 'O original será descartado.',
    )
  )
}
function protectBoard() {
  const keys = ['Disco', 'Conexão', 'Pasta'],
    names = ['Disco cifrado', 'Só edição', 'Conexão TLS']
  const layers =
    '<div class="layers">' +
    keys
      .map(
        (lab, i) =>
          '<div class="' +
          (s.sel === i ? 'focus' : '') +
          '">' +
          icon(['hard-drive', 'network', 'folder-lock'][i]) +
          '<b>' +
          lab +
          '</b><small>' +
          (names[s.picks[i]] || '—') +
          '</small></div>',
      )
      .join('') +
    '</div>'
  const legend = [
    'O arquivo está salvo no computador desligado.',
    'TLS é o cadeado do navegador. Ele cifra os dados no caminho.',
    'A equipe de edição precisa ler a cópia.',
  ]
  return sub('Projeto da edição', 'Três riscos') + layers + note(legend[s.sel])
}
// A cifra de deslocamento: cada letra anda o mesmo número de casas no alfabeto.
const alfabeto = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']
const deslocar = (palavra, casas) =>
  [...palavra].map((l) => alfabeto[(alfabeto.indexOf(l) + casas + 26) % 26])
function cipherBoard(a, b) {
  if (!r)
    return (
      sub('Alfabeto', '26 letras') +
      nums(alfabeto.slice(0, 13)) +
      nums(alfabeto.slice(13), 5) +
      desk('lock', 'SALA → ' + (task().groups[1][1][b] || '?'), 'Chave · 3 casas para a frente')
    )
  return (
    sub('Recado interceptado', 'FDVD') +
    nums(deslocar('FDVD', -(a + 1))) +
    desk(
      'search',
      a < 0 ? 'Nenhuma chave testada' : 'Chave ' + (a + 1),
      a < 0
        ? 'Escolha uma chave para ver o recado.'
        : 'Cada letra voltou ' + (a + 1) + (a ? ' casas.' : ' casa.'),
    )
  )
}

const action = () =>
  (novas.tem(id) && novas.acao()) ||
  { 16: 'Transferir', 17: 'Restaurar', 13: 'Reenviar', 27: 'Criar', 29: 'Compartilhar' }[mode()] ||
  (id < 3 || mode() === 9 ? 'Executar' : 'Conferir')
const actionIcon = () =>
  ({
    Transferir: 'send',
    Restaurar: 'folder-open',
    Reenviar: 'send',
    Criar: 'paintbrush',
    Compartilhar: 'send',
    Executar: 'play',
    Conferir: 'check',
  })[action()]
function completion() {
  if (novas.tem(id)) return novas.contar()
  const t = task(),
    n = t.goal.length,
    x = t.cards ? s.list : s.picks.slice(0, n).filter((i) => i >= 0)
  const req = id === 8 ? [1, 2, 3][r] : 0
  return [
    x.length + Array.from({ length: req }, (_, i) => (s.seen >> i) & 1).reduce((x, y) => x + y, 0),
    n + req,
  ]
}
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
  if (k === 'play') {
    movieStart()
    return true
  }
  if (k === 'tab') {
    s.view = a
    if (r === 1 || a > 0) s.seen |= 1 << a
  }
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
  s.playing = false
}
function mediaSeen() {
  if (id !== 8 || r === 1 || s.view !== 0 || s.won) return
  s.seen |= 1
  s.ended = true
  persist()
  const button = root.querySelector('footer .main')
  if (button) button.outerHTML = nextAction()
  if (!r) {
    const label = root.querySelector('.board .sub span')
    if (label) label.textContent = 'Consultada ✓'
  }
  const first = root.querySelector('[data-go="tab:0"]')
  if (first && !first.querySelector('svg')) first.insertAdjacentHTML('afterbegin', icon('check'))
}
document.addEventListener(
  'toggle',
  (e) => {
    if (e.target.matches?.('details.transcript') && e.target.open) {
      root.querySelector('video')?.pause()
      mediaSeen()
    }
  },
  true,
)
function describe() {
  if (novas.tem(id)) return novas.descrever()
  const t = task()
  if (mode() === 27)
    return (
      t.groups[0][1][s.picks[0]] + ' · ' + t.groups[1][1][s.picks[1]] + ' · ' + moods[s.palette]
    )
  if (t.cards) return s.list.map((v) => t.cards[v]).join(' → ')
  return t.goal
    .map((_, i) =>
      t.fields
        ? t.fields[i] + ' → ' + t.opts[s.picks[i]]
        : t.groups[i][0] + ' · ' + t.groups[i][1][s.picks[i]],
    )
    .join(' / ')
}
function check() {
  if (novas.tem(id)) return novas.conferir()
  const t = task(),
    p = t.cards ? s.list : s.picks,
    i = t.goal.findIndex((_, j) => !testValue(p[j], j))
  function finish() {
    if (i < 0) return win()
    if (t.fields) s.sel = i
    fail(
      diagnostics[mode()]?.[i] || row()[4],
      t.fields ? 'field:' + i : t.cards ? 'drop:' + i : 'pick:' + i + ':' + p[i],
    )
  }
  if (i < 0 && mode() === 17 && !estudo.confere)
    return tell('A cópia não confere com o original.', 'oops')
  const n = frames().length
  if (!n) return finish()
  s.step = 0
  s.tested = false
  animate(
    (j) => (s.step = j + 1),
    n,
    () => {
      s.tested = true
      finish()
    },
    620,
  )
}
function archive() {
  if (mode() === 27) data.artwork = { art: s.picks[0], copy: s.picks[1], palette: s.palette || 0 }
  if (mode() === 29) data.shared = { ...artwork() }
}
function downloadName() {
  return id === 1 ? 'Baixar contrato' : id === 5 ? 'Baixar original' : 'Baixar cartaz'
}
function downloadWork() {
  if (id === 1) return port.postMessage({ type: 'material', kind: 'contrato' })
  if (id === 5)
    return port.postMessage({
      type: 'material',
      kind: r === 1 && !modal.open ? 'pacote' : 'original',
    })
  if (id === 9)
    port.postMessage({ type: 'material', kind: 'cartaz', ...(data.shared || artwork()) })
}
const extraAction = () =>
  mode() === 16
    ? tool('download', 'Pacote', 'package')
    : r === 2 && [1, 5, 9].includes(id)
      ? tool('download', 'Baixar', 'download')
      : labNames[id] && frames().length
        ? tool('lab', 'Simular', 'flask-conical')
        : ''
restore()
map()
