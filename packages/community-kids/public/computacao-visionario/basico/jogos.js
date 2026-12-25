// Festival em Dados · Visionário · Básico
const { title, label, games, evidence, msg, more, why, answers, marks, sequences } = roteiro
const rep = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
const icon = (k, cl = '') =>
  '<svg class="ic ' +
  cl +
  '" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.45" stroke-linecap="round" stroke-linejoin="round">' +
  icons[k] +
  '</svg>'
const root = document.querySelector('main'),
  modal = document.querySelector('dialog')
const fresh = () => ({
  picks: [-1, -1, -1, -1],
  list: [],
  marked: [],
  view: 0,
  seen: 1,
  step: 0,
  feedback: null,
})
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
  theme: integer(notebook.theme, 0, 2) ? notebook.theme : 0,
  headline: clip(notebook.headline, 32),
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
  const limits = [
    [],
    [9, 12],
    [3, 2],
    [2, 2],
    [14],
    [1, 6],
    [],
    [],
    [3, 3, 3],
    [],
    [1, 1, 1],
    [1, 1],
    [8, 1],
    [2],
    [1, 1, 1, 1],
    [],
    [],
    [1, 2],
    [],
    [1, 1],
    [2, 2],
    [1, 1],
    [],
    [1, 1],
  ]
  const distinct = (arr, count) =>
    Array.isArray(arr) &&
    arr.every((n) => integer(n, 0, count - 1)) &&
    new Set(arr).size === arr.length
  for (const i of games.keys()) {
    const draft = initial.drafts[i]
    if (
      !integer(draft?.r, 0, 2) ||
      draft.r > data.stars[i] ||
      (data.stars[i] < 3 && draft.r !== data.stars[i])
    )
      continue
    const v = draft.s,
      j = draft.r,
      m = i * 3 + j
    if (v === null) {
      data.drafts[i] = { r: j, s: null }
      continue
    }
    if (
      !v ||
      !Array.isArray(v.picks) ||
      v.picks.length !== 4 ||
      !v.picks.every((n, k) => integer(n, -1, limits[m][k] ?? -1))
    )
      continue
    if (
      !distinct(v.list, sequences[m]?.length ?? 0) ||
      v.list.length > answers[m].length ||
      !distinct(v.marked, { 4: 4, 9: 3, 16: 4, 22: 5 }[m] ?? 0)
    )
      continue
    const views = m === 15 ? 3 : [5, 9, 11].includes(m) ? 2 : 1
    if (!integer(v.view, 0, views - 1) || !integer(v.seen, 1, (1 << views) - 1)) continue
    const clean = {
      ...fresh(),
      list: v.list,
      picks: v.picks,
      marked: v.marked,
      view: v.view,
      seen: v.seen,
      helped: v.helped === true,
    }
    if (v.feedback === true && (!sequences[m] || v.list.length === answers[m].length)) {
      clean.feedback = true
      if (integer(v.step, 1, 4)) clean.step = v.step
    }
    data.drafts[i] = { r: j, s: clean }
  }
}
function save() {
  const { last, auto, drafts, log, notes, answers, experiments, theme, headline } = data
  port.postMessage({
    type: 'draft',
    last,
    auto,
    drafts: { ...drafts, notebook: { log, notes, answers, experiments, theme, headline } },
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
function restoreFeedback() {
  say = s.feedback ? feedback() : row()[1]
  tone = s.feedback ? 'oops' : ''
  bad = ''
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
      total() === 24 ? msg.finish : msg.intro,
      games[pendingGame() < 0 ? 0 : pendingGame()].title,
    ]
  if (s.won) return fala.ler(row()[1], say)
  return fala.ler(
    row()[0],
    row()[1],
    more[mode()],
    completa && fala.opcoes(root.querySelector('.arena')),
    say,
  )
}
const listen = () =>
  !initial.narracao ? '' : tool('listen', 'Ouvir', 'volume-2', 'sun listen', busy)
const diaryBtn = () => tool('journal', 'Diário de testes', 'notebook-pen', 'journal', busy)
const tracks = [
  ['Modelos e dados', 'chart-no-axes-column', [0, 1, 2]],
  ['Tecnologia e sociedade', 'shield-check', [3, 4, 5]],
  ['Comunicação e saúde', 'panels-top-left', [6, 7]],
]
const color = (i) => (i < 3 ? 0 : i < 6 ? 1 : 2)
const heading = (k, t, aside = '') =>
  '<div class="cap">' + icon(k) + '<b>' + t + '</b><small>' + aside + '</small></div>'
const pad = (n) => String(n).padStart(2, '0')
function map() {
  gen++
  busy = false
  resetUndo = null
  review = false
  id = -1
  bad = ''
  s = {}
  hush()
  const pick = pendingGame(),
    all = pick < 0,
    a = all ? 0 : pick,
    round = data.drafts[a]?.r ?? data.stars[a] % 3,
    v = all ? 'Jogar de novo' : data.drafts[a] || data.stars[a] % 3 ? 'Continuar' : 'Começar'
  root.className = 'map'
  root.innerHTML =
    '<header><div class="heading">' +
    btn('exit', 'Voltar à trilha', icon('arrow-left'), 'back') +
    '<div class="title"><small>' +
    label +
    '</small><h1>' +
    title +
    '</h1></div></div>' +
    btn(
      'open:' + a,
      v + ' ' + games[a].title,
      zap() +
        '<div><small>' +
        v +
        ' · ' +
        (round ? 'Rodada ' + (round + 1) + ' de 3' : pad(a + 1)) +
        '</small><strong>' +
        games[a].title +
        '</strong></div>' +
        icon('arrow-right'),
      'jump',
    ) +
    '<div class="tools"><b class="total">' +
    star(true) +
    total() +
    ' / 24</b>' +
    diaryBtn() +
    tool('adult', 'Sobre esta biblioteca', 'users', 'adult') +
    listen() +
    '</div></header><section class="lanes">' +
    tracks
      .map(
        ([name, k, ids], j) =>
          '<div class="track c' +
          j +
          '"><div class="topic"><small>Trilha ' +
          pad(j + 1) +
          '</small><h2>' +
          name +
          '</h2><span>' +
          ids.reduce((n, x) => n + data.stars[x], 0) +
          ' de ' +
          ids.length * 3 +
          ' estrelas</span><div class="progress" aria-hidden="true">' +
          ids
            .map((x) =>
              rep(3, (i) => '<i class="' + (i < data.stars[x] ? 'complete' : '') + '"></i>'),
            )
            .join('') +
          '</div></div><div class="road"><svg aria-hidden="true" class="trail" viewBox="0 0 600 90" preserveAspectRatio="none"><path d="M12 47 Q87 14 183 44 T364 44 T588 47" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="5 9" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>' +
          ids
            .map((i) => {
              const g = games[i],
                n = data.stars[i],
                done = n === 3 && !data.drafts[i]
              return btn(
                (done ? 'review:' : 'open:') + i,
                i +
                  1 +
                  '. ' +
                  g.title +
                  ', ' +
                  n +
                  ' de 3 estrelas.' +
                  (done ? ' Ver conquista.' : ''),
                '<div class="pin">' +
                  icon(g.icon) +
                  '<em>' +
                  pad(i + 1) +
                  '</em></div>' +
                  stars(n) +
                  '<div class="name"><strong>' +
                  g.title +
                  '</strong><small>' +
                  g.area +
                  '</small></div>',
                'lane lane' + i + (a === i && !all ? ' active' : ''),
              )
            })
            .join('') +
          '</div></div>',
      )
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
  s = { ...fresh(), ...state }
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
    g = games[id],
    m = mode()
  root.className = 'play c' + color(id) + ' g' + id + ' m' + m + (win ? ' won' : '')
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
    '<div class="actions reviewActions">' +
    (runMode() && (win || s.feedback) && !busy
      ? tool('inspect', 'Passo a passo', 'step-forward', 'traceBtn')
      : '') +
    tool('lab', 'Simular', 'flask-conical', 'traceBtn', busy) +
    '</div>' +
    '</div><div class="arena">' +
    scene() +
    '</div></section><footer>' +
    (pending
      ? tool('retry', saving ? 'Guardando…' : 'Tentar de novo', 'rotate-ccw', 'main', saving)
      : (win
          ? m === 20
            ? tool('download', 'Infográfico', 'download')
            : tool('journal', 'Meu diário', 'notebook-pen')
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
        (win
          ? tool('next', r === 2 ? 'Ver conquista' : 'Continuar', 'arrow-right', 'main')
          : tool(
              'check',
              busy ? 'Executando…' : clue() || (runMode() ? 'Executar' : 'Conferir'),
              busy ? 'clock' : clue() ? 'info' : runMode() ? 'play' : 'check',
              'main',
              busy,
            ))) +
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
    const el = win
      ? root.querySelector('.main')
      : prev?.startsWith('add:')
        ? root.querySelector('.supply button:enabled') ||
          root.querySelector('.main:enabled') ||
          root.querySelector('.tabs button:enabled')
        : root.querySelector('[data-go="' + prev + '"]:enabled') ||
          root.querySelector('.arena button:enabled') ||
          root.querySelector('.main:enabled')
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
  data.log = data.log.slice(-80)
  save()
}
function fail() {
  s.feedback = true
  persist()
  const info = feedback()
  log(false, info)
  tell(engano(info), 'oops')
}
// A ordem das marcações não importa. Ganho dentro da faixa e paleta são escolhas livres.
function answer(i, j, state) {
  const m = i * 3 + j
  if (sequences[m])
    return m === 6 ? 'plano-' + state.list.join('-') : state.list.map((n) => 'bloco-' + n)
  const values = state.picks.slice(0, answers[m].length)
  if (m === 12 && values[0] >= 2 && values[0] <= 4) values[0] = 3
  if (m === 20) values.shift()
  return 'plano-' + [...state.marked].sort().concat(values).join('-')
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
      .replace('<html lang="pt-BR">', '<html lang="pt-BR" data-faixa="dados">')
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
  if (mode() === 20) data.theme = s.picks[0]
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
  if (['journal', 'adult', 'lab', 'inspect'].includes(k)) return show(k)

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
  if (b && !b.disabled) return act(b.dataset.go)
  const group = e.target.closest('[data-route]')
  if (group && id === 4 && r === 1 && !pending && !s.won && !busy && !modal.open)
    act('pick:0:' + group.dataset.route)
})
modal.oncancel = (e) => {
  e.preventDefault()
  act('close')
}
function fit() {
  const a = root.querySelector('.arena')
  if (!a) return
  a.style.removeProperty('--fit')
  let z = 1
  for (let i = 0; i < 4; i++) {
    if (a.scrollHeight <= a.clientHeight + 1 || z <= 0.8) break
    z = Math.max(0.8, (z * a.clientHeight) / (a.scrollHeight + 2))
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
      '</h2><p>15 a 17 anos · 8 atividades · 24 rodadas</p>' +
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
      '<p>Todo o percurso é individual. Os registros do festival são fictícios. Nenhuma postagem, denúncia ou mensagem sai do simulador. A opção de download salva um arquivo no dispositivo.</p><p>' +
      (persistent
        ? 'As estrelas ficam na conta. Rascunhos e diário ficam neste navegador.'
        : 'As estrelas ficam na conta. Baixe o diário antes de sair.') +
      '</p>' +
      tool('lab', 'Simular a fila', 'flask-conical', 'extra') +
      tool('journal', 'Diário de testes', 'notebook-pen', 'extra') +
      tool('close', 'Voltar', 'arrow-left', 'main')
  }
  if (mode === 'inspect') {
    name = 'Passo a passo'
    studio ??= { index: 0 }
    html = showTrace()
  }
  if (mode === 'lab') {
    studio ??= setupLab()
    name = labNames[studio.owner]
    html = labBody(studio)
  }
  if (mode === 'prize') {
    const n = review && total() < 24 ? pendingGame() : after(id)
    name = review
      ? 'Sua conquista'
      : total() === 24
        ? 'Festival concluído!'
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
      ' de 24 estrelas</p><div class="ask"><b>' +
      (id === 6 ? 'Meu infográfico' : 'Desafio para explicar') +
      '</b>' +
      (id === 6 ? '<p>Seu título e sua frase vão aparecer no arquivo.</p>' : '') +
      '<p>' +
      games[id].ask +
      '</p>' +
      listen() +
      '<label>Minha explicação · opcional<textarea class="response" rows="2" maxlength="' +
      (id === 6 ? 180 : 420) +
      '" placeholder="' +
      (id === 6 ? 'Uma leitura possível…' : 'Minha hipótese…') +
      '">' +
      esc(data.answers[id] || '') +
      '</textarea></label><small>Evite nomes e informações pessoais.</small></div>' +
      (id === 6 ? tool('download', downloadName(), 'download', 'extra') : '') +
      (review
        ? tool('open:' + id, 'Jogar de novo', 'rotate-ccw', 'extra')
        : id !== 6
          ? tool('lab', 'Testar outro caso', 'flask-conical', 'extra')
          : id === 6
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
      ' de 24 estrelas</small><h2>' +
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
    if (id === 6) {
      const group = document.createElement('div')
      group.className = 'artTitle'
      modal.querySelector('h2').before(group)
      for (const item of modal.querySelectorAll(
        ':scope > .zap,:scope > h2,:scope > .stars,:scope > p:not(.nextLabel)',
      ))
        group.append(item)
      const ask = modal.querySelector('.ask')
      ask.insertAdjacentHTML(
        'afterbegin',
        '<label>Título do infográfico<input class="headline" maxlength="32" placeholder="Fila do festival" value="' +
          esc(data.headline || '') +
          '"></label><div class="previewArt" aria-label="Prévia do infográfico"></div>',
      )
      const frame = ask.querySelector('.previewArt')
      frame.tabIndex = 0
      frame.setAttribute('role', 'region')
      const zoom = document.createElement('button')
      zoom.className = 'magnify'
      zoom.textContent = 'Ampliar prévia'
      zoom.setAttribute('aria-expanded', 'false')
      frame.after(zoom)
      zoom.onclick = () => {
        const big = frame.classList.toggle('large')
        zoom.textContent = big ? 'Reduzir prévia' : 'Ampliar prévia'
        zoom.setAttribute('aria-expanded', String(big))
        if (big) {
          frame.focus()
          frame.scrollIntoView({ block: 'nearest' })
        }
      }
      ask.querySelector('.headline').oninput = (e) => {
        data.headline = e.target.value.replace(/\p{Cc}/gu, '')
        save()
        updatePreview()
      }
      updatePreview()
    }
    modal.querySelector('.response').oninput = (e) => {
      data.answers[id] = e.target.value
      save()
      if (id === 6) updatePreview()
    }
    if (data.auto && !review && returnTo === '') speak(games[id].ask)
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
        (i === 6 ? 'Meu infográfico' : 'Minha explicação') +
        '</summary><label>' +
        games[i].ask +
        '<textarea class="answer" maxlength="' +
        (i === 6 ? 180 : 420) +
        '" rows="2">' +
        esc(data.answers[i] || '') +
        '</textarea></label>' +
        (i === 6 ? tool('download', downloadName(), 'download', 'extra') : '') +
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
  const lines = [label, title, total() + ' de 24 estrelas']
  games.forEach((v, i) => {
    lines.push('', v.title)
    if (data.notes[i]) lines.push('Anotações', data.notes[i])
    if (i === 6 && data.headline) lines.push('Infográfico · ' + data.headline)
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
  if (k === 'download') return downloadWork()
  if (k === 'export') return saveJournal()
  if (['lab', 'journal'].includes(k)) {
    returnTo = prev

    if (k !== 'journal')
      studio = prev === 'adult' ? { owner: 0, q: 3, guess: '', last: '' } : setupLab()
    return show(k === 'journal' ? 'journal' : 'lab')
  }
  if (['home', 'close', 'open'].includes(k)) {
    modal.close()
    studio = null
    if (returnTo) {
      const prev = returnTo
      returnTo = ''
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
    studio.index += k === 'forward' ? 1 : -1
    show('inspect')
    if (keyboard)
      (
        modal.querySelector('[data-go="' + k + '"]:enabled') ||
        modal.querySelector('.actions button:enabled')
      ).focus()
    return
  }
  if (prev === 'lab') labMove(k, a)
}

const mode = () => 3 * id + r,
  runMode = () => [0, 1, 2, 3, 6, 7, 8].includes(mode())
const block = (view, pad) =>
  '<div class="board">' + view + '</div><div class="controls">' + pad + '</div>'
const note = (str, k = '') => '<div class="note ' + k + '">' + str + '</div>'
const card = (ic, t, body) =>
  '<div class="brief">' +
  icon(ic) +
  '<div><strong>' +
  t +
  '</strong><span>' +
  body +
  '</span></div></div>'
const table = (labels, rows, active = -1) =>
  '<table><thead><tr>' +
  labels.map((t) => '<th>' + t + '</th>').join('') +
  '</tr></thead><tbody>' +
  rows
    .map(
      (line, i) =>
        '<tr class="' +
        (i === active ? 'hot' : '') +
        '">' +
        line.map((v) => '<td>' + v + '</td>').join('') +
        '</tr>',
    )
    .join('') +
  '</tbody></table>'
const group = (q, html, cls = '') =>
  '<section class="field ' + cls + '"><b>' + q + '</b><div>' + html + '</div></section>'
const option = (n, q, labels, cls = '') =>
  group(q, labels.map((v, k) => choice('pick:' + n + ':' + k, v, s.picks[n] === k)).join(''), cls)
const checks = (q, items, cls = '') => group(q, items.map((v, k) => mark(k, v)).join(''), cls)
const mark = (k, v, body = v) =>
  choice(
    'mark:' + k,
    v,
    s.marked.includes(k),
    'tick',
    false,
    icon(s.marked.includes(k) ? 'circle-check' : 'circle') + body,
  )
const toggle = (n, v) => {
  const i = n.indexOf(v)
  if (i < 0) n.push(v)
  else n.splice(i, 1)
}
const withSign = (x) => (x > 0 ? '+' + x : String(x)),
  eq = (a, b) => a.join(',') === b.join(',')

const order = (q, max = 3) => {
  const names = sequences[mode()]
  return (
    '<b>' +
    q +
    '</b>' +
    rearrange() +
    '<div class="supply">' +
    names
      .map((v, i) =>
        s.list.includes(i) ? '' : btn('add:' + i, v, icon('plus') + v, '', s.list.length === max),
      )
      .join('') +
    '</div>'
  )
}
const number = (n, q, base, max, unit = '', min = 0) => {
  const raw = s.picks[n],
    v = raw === -1 ? base : raw
  return group(
    q,
    tool('delta:' + n + ':-1', 'Diminuir', 'minus', 'stepper', v <= min) +
      '<output aria-label="' +
      q +
      ' · ' +
      v +
      unit +
      '">' +
      v +
      unit +
      '</output>' +
      tool('delta:' + n + ':1', 'Aumentar', 'plus', 'stepper', v >= max),
    'number',
  )
}

const startVals = { 1: [5, 0], 4: [0], 12: [0] }
function ready() {
  const m = mode(),
    a = answers[m]
  if (sequences[m]) return s.list.length === a.length && (m !== 15 || s.seen === 7)
  if (marks[m] && s.marked.length !== marks[m].length) return false
  if (m === 5 && s.view !== 1) return false
  if (m === 9 && s.seen !== 3) return false
  return a.every((_, i) => s.picks[i] >= 0)
}
function correct() {
  const m = mode(),
    a = answers[m]
  if (sequences[m]) return eq(s.list, a)
  if (marks[m] && !eq([...s.marked].sort(), marks[m])) return false
  if (m === 12) return s.picks[0] >= 2 && s.picks[0] <= 4 && s.picks[1] === 1
  return a.every((v, i) => v === -2 || v === s.picks[i])
}
function move(k, a, b) {
  const m = mode()
  if (k === 'pick') s.picks[a] = b
  if (k === 'tab') {
    s.view = a
    s.seen |= 1 << a
    if (m === 5) s.picks[0] = a
  }
  if (k === 'delta') s.picks[a] = (s.picks[a] === -1 ? startVals[m][a] : s.picks[a]) + b
  if (k === 'mark') toggle(s.marked, a)
  if (k === 'add') s.list.push(a)
  if (k === 'drop') s.list.splice(a, 1)
  if (k === 'swap') {
    const j = a === 0 ? 1 : a - 1
    ;[s.list[j], s.list[a]] = [s.list[a], s.list[j]]
  }
  if (k === 'ping') {
    s.picks[a] = s.picks[a] === 0 ? 1 : 0
  }
  if (k === 'report') s.picks[0] = a
  if (k === 'help') s.picks[1] = a
  if (k === 'menu') s.view = 1
  s.step = 0
  s.last = ''
  s.feedback = null
}

function describe() {
  const m = mode()
  if (sequences[m]) {
    const flow = s.list.map((k) => sequences[m][k]).join(' → ')
    if (m === 0)
      return (
        flow +
        ' / Saldos anotados · ' +
        currentRun()
          .map((x) => x.recorded)
          .join(' → ')
      )
    if (m === 6 || m === 7)
      return flow + ' / Saída · ' + listText(pipeline(batch(), s.list).at(-1).out)
    return flow
  }
  const move =
    [
      ...root.querySelectorAll(
        '.controls [aria-pressed=true],.board .tick[aria-pressed=true],.tabs [aria-pressed=true],.arena output',
      ),
    ]
      .map((b) => {
        const q = b.tagName === 'OUTPUT' ? '' : b.closest('.field')?.querySelector('b')?.textContent
        return (q ? q + ' · ' : '') + (b.getAttribute('aria-label') || b.textContent)
      })
      .join(' / ') +
    (m === 11
      ? ' · ' +
        (s.picks[0] ? 'Denúncia registrada' : 'Resposta ao remetente') +
        ' / ' +
        (s.picks[1] ? 'Suporte oficial' : 'Contato da mensagem')
      : '')
  const mtr = s.picks
  if (m === 1 || m === 2)
    return (
      move +
      ' / Saldo por turno · ' +
      queue(m === 1 ? mtr[0] : 5, m === 2 ? mtr[0] : -1)
        .map((row) => row[3])
        .join(' → ')
    )
  if (m === 3) return move + ' / ' + root.querySelector('.result').textContent
  if (m === 16 || m === 17) return move + ' / ' + root.querySelector('.compare').textContent
  if (m === 12 || m === 22 || m === 23)
    return move + ' / ' + root.querySelector('.result').textContent
  return move
}
// O que falta para o botão principal agir, com o nome que está na tela.
function falta() {
  const m = mode(),
    n = marks[m] ? marks[m].length - s.marked.length : 0
  if (sequences[m] && s.list.length < answers[m].length) return fala.lugar(s.list.length)
  if (m === 15) return 'Falta abrir as três fontes.'
  if (n)
    return {
      4: [
        'Falta marcar os registros do Norte. São três.',
        'Você marcou registros demais. São três.',
      ],
      9: ['Falta marcar as permissões. São duas.', 'Você marcou permissões demais. São duas.'],
      16: ['Falta marcar as medições. São duas.', 'Você marcou medições demais. São duas.'],
      22: ['Falta marcar as pausas. São duas.', 'Você marcou pausas demais. São duas.'],
    }[m][n > 0 ? 0 : 1]
  if (m === 9) return 'Falta comparar as versões. Abra Antes e Depois.'
  if (m === 5 && s.picks[1] >= 0) return 'Falta abrir a vista Barras.'
  if (m === 11)
    return s.picks[0] < 0 ? 'Falta denunciar a mensagem.' : 'Falta pedir ajuda pelo canal oficial.'
  return fala.grupo(root.querySelector('.arena'), (n) => s.picks[n] >= 0)
}
function clue() {
  const m = mode()
  if (marks[m] && s.marked.length > marks[m].length)
    return 'Retire ' + (s.marked.length - marks[m].length) + ' da seleção'
  if (m === 5 && s.picks[1] !== -1 && !s.view) return 'Abra as barras'
  if (m === 15 && s.list.length === 3 && s.seen !== 7) return 'Abra as fontes'
  if (m === 9 && s.marked.length === 2 && s.seen !== 3) return 'Compare versões'
  return ''
}
function check() {
  const m = mode(),
    ok = correct(),
    done = () => (ok ? win() : fail())
  if (runMode()) {
    const n = m <= 2 ? 4 : m === 3 ? 1 : m === 8 ? 3 : pipeline(batch(), s.list).length
    animate((j) => (s.step = j + 1), n, done, 520)
  } else done()
}
const tabs = (names) =>
  '<div class="tabs">' +
  names
    .map((n, i) =>
      choice('tab:' + i, n, s.view === i, '', false, (s.seen & (1 << i) ? icon('check') : '') + n),
    )
    .join('') +
  '</div>'
const chart = (values, names, active = -1, max = Math.max(1, ...values), suffix = '') =>
  '<div class="chart">' +
  values
    .map(
      (v, i) =>
        '<div class="bar ' +
        (active === i ? 'hot' : '') +
        '"><i style="height:' +
        (100 * v) / max +
        '%"><b>' +
        v +
        suffix +
        '</b></i><span>' +
        names[i] +
        '</span></div>',
    )
    .join('') +
  '</div>'
const turns = ['T1', 'T2', 'T3', 'T4']
function scene() {
  const m = mode(),
    [a, b, c] = s.picks,
    n = s.step
  if (id === 0) {
    const computed = currentRun(),
      observed = [3, 5, 7, 5],
      wrong = !r && n && !correct()
    const rowsView = computed.map((v, i) => [
      turns[i],
      v.arrival,
      r === 2 ? observed[i] : i < n ? v.served : '—',
      i < n ? v.recorded : '?',
    ])
    const head =
      heading('users', 'Portaria do festival', '5 min por turno') +
      '<div class="stats"><div><b>2</b> na fila inicial</div><div><b>3</b> vagas por turno</div></div>'
    const dataView = table(
      ['Turno', 'Chegam', r === 2 ? 'Observado' : 'Atendidos', 'Saldo'],
      rowsView,
      n - 1,
    )
    const turn = computed[n - 1]
    const text = wrong
      ? 'T' +
        n +
        ' · anotado ' +
        turn.recorded +
        ' · fila real ' +
        turn.remaining +
        ' · reveja a ordem.'
      : n
        ? 'T' +
          n +
          ' · ' +
          turn.initial +
          ' na fila + ' +
          turn.arrival +
          ' chegadas − ' +
          turn.served +
          ' atendidos = ' +
          turn.recorded
        : r === 2
          ? 'Chegam = pessoas contadas na entrada. Observado = fila medida. Saldo = fila prevista.'
          : 'O saldo é o total de pessoas que ainda esperam.'
    const control = !r
      ? order('Sequência do programa')
      : r === 1
        ? number(0, 'Chegadas no terceiro turno', 5, 9) +
          number(1, 'Sua previsão para a fila final', 0, 12) +
          note(
            n === 4
              ? 'Sua previsão · ' + b + '   /   Fila final · ' + turn.remaining
              : 'Sem chuva · 5 chegadas no T3 e saldo final de 2.',
          )
        : option(0, 'Em que turno a diferença começou?', turns) +
          option(
            1,
            'O que pode explicar a diferença?',
            [
              'Chegou mais gente do que o previsto',
              'Ninguém foi atendido nesse turno',
              'A equipe atendeu mais rápido',
            ],
            'vertical',
          )
    return block(
      head + dataView + note(text, wrong || tone === 'oops' ? 'warning' : n ? 'result' : ''),
      control,
    )
  }
  if (id === 1) {
    const codes = ['N1', 'N2', 'N3', 'N4', 'S1', 'S2', 'S3'],
      wait = [5, 8, null, 11, 3, 9, 6]
    const records = codes.map((v, i) => [v, i < 4 ? 'Norte' : 'Sul', wait[i] ?? '—'])
    const filtered = records.filter(
      ([k, place, v]) =>
        (a <= 0 || place === (a === 1 ? 'Norte' : 'Sul')) &&
        (b <= 0 || (v !== '—' && (b === 1 ? v >= 5 : v > 5))),
    )
    const source = heading('ticket', 'Senhas da portaria', 'Espera em minutos')
    const end = note('Da emissão à chamada · dados simulados. O traço indica falta de registro.')
    if (!r)
      return block(
        source + table(['Senha', 'Entrada', 'Minutos'], filtered) + end,
        option(0, 'Entrada', ['Todas', 'Norte', 'Sul']) +
          option(1, 'Espera em minutos', ['Todas', '≥ 5', '> 5']) +
          note(
            filtered.length +
              (filtered.length === 1 ? ' registro · ' : ' registros · ') +
              filtered.map((x) => x[0]).join(', '),
            'result',
          ),
      )
    if (r === 1) {
      const sum = s.marked.reduce((z, k) => z + (wait[k] ?? 0), 0)
      return block(
        source +
          checks(
            'Entrada Norte · selecione 3 registros',
            records.slice(0, 4).map((v) => v[0] + ' · ' + v[2]),
            'grid2',
          ) +
          end,
        heading('filter', 'Sua seleção', s.marked.length + ' de 3') +
          (s.marked.includes(2)
            ? note('Sem tempo registrado em N3. Revise a seleção.', 'warning')
            : note('Soma · ' + sum + ' min   /   Divisor · ' + s.marked.length, 'result')) +
          number(0, 'Média da espera', 0, 14, ' min'),
      )
    }
    return block(
      source +
        tabs(['Tabela', 'Barras']) +
        (s.view === 0
          ? table(['Senha', 'Entrada', 'Minutos'], records)
          : queryBars(codes, wait, b)) +
        end,
      option(1, 'Qual senha teve a maior espera?', codes, 'grid4') +
        note('Abra a vista que compara comprimentos e deixe-a selecionada.'),
    )
  }
  if (id === 2) {
    const items = batch()
    if (r === 2)
      return block(
        heading('blocks', 'Contador atualizado', '3 testes') +
          table(
            ['Lote', 'Leituras'],
            [
              ['1', 'Lista vazia'],
              ['2', 'A · A · B×'],
              ['3', 'A · B× · B · A'],
            ],
            n - 1,
          ) +
          note(
            n
              ? 'Lote ' +
                  n +
                  ' · previsão ' +
                  s.picks[n - 1] +
                  ' · saída ' +
                  pipeline(samples[n - 1], [1, 2, 0]).at(-1).out
              : '× indica cancelamento. Conte pessoas diferentes.',
          ),
        rep(3, (i) =>
          option(i, ['Lote 1 · saída', 'Lote 2 · saída', 'Lote 3 · saída'][i], [
            '0',
            '1',
            '2',
            '3',
          ]),
        ),
      )
    const counter = m === 6 && n === 2 && eq(s.list, [2, 0])
    const out = n ? pipeline(items, s.list)[n - 1]?.out : items
    return block(
      heading('blocks', 'Leitor de ingressos', 'Lista de entrada') +
        '<div class="tokens">' +
        items
          .map((x) => '<b class="' + (x.includes('×') ? 'cross' : '') + '">' + x + '</b>')
          .join('') +
        '</div>' +
        note('× indica cancelamento. Tirar repetições mantém a primeira leitura de cada código.') +
        card(
          'cpu',
          n ? 'Etapa ' + n + ' · ' + sequences[m][s.list[n - 1]] : 'Módulo existente',
          counter
            ? 'Saída 4 por coincidência. Veja o teste de reentrada em Passo a passo.'
            : n
              ? Array.isArray(out)
                ? out.join(' · ')
                : out
              : 'Contar itens recebe uma lista e devolve um número.',
        ),
      order('Programa · ' + (r ? 3 : 2) + ' blocos', r ? 3 : 2),
    )
  }
  if (id === 3) {
    if (!r)
      return block(
        heading('smartphone', 'Aplicativo de fotos', 'Versões simuladas') +
          tabs(['Antes', 'Depois']) +
          table(
            ['Permissão', 'Configuração'],
            [
              ['Público', s.view ? 'Quem tem o link' : 'Convidados'],
              ['Localização', s.view ? 'Anexada' : 'Oculta'],
              ['Legenda', 'Visível'],
            ],
          ) +
          note('Abra as duas versões para comparar.'),
        checks('Selecione as duas mudanças', ['Público', 'Localização', 'Legenda'], 'vertical'),
      )
    if (r === 1)
      return block(
        heading('eye', 'O que o destinatário vê', 'Prévia') +
          posterArt() +
          note(
            [
              ['Qualquer pessoa com o link', 'Só convidados'][a] || 'Público indefinido',
              b === 0 ? 'Sem localização' : b === 1 ? 'Localização anexada' : 'Local indefinido',
              c === 0 ? 'Leitura' : c === 1 ? 'Edição' : 'Acesso indefinido',
            ].join(' · '),
          ),
        option(0, 'Público', ['Qualquer pessoa', 'Convidados']) +
          option(1, 'Localização', ['Ocultar', 'Anexar']) +
          option(2, 'Permissão', ['Só ver', 'Editar']),
      )
    return block(
      heading('message-square-text', 'Caixa de entrada', 'Simulação') +
        card(
          'user-round',
          'Conta desconhecida',
          '“Ganhe acesso aos bastidores. Mande seu código de entrada agora!”',
        ) +
        note('Nenhuma mensagem ou denúncia será enviada.'),
      (!s.view
        ? tool('menu', 'Opções da mensagem', 'shield-alert', 'wide')
        : group(
            'Como agir?',
            choice('report:1', 'Denunciar mensagem', a === 1) +
              choice('report:0', 'Responder ao pedido', a === 0),
          )) +
        group(
          'Onde buscar ajuda?',
          choice('help:0', 'Contato enviado', b === 0) +
            choice('help:1', 'Suporte do app', b === 1),
        ),
    )
  }
  return later(m, a, b, c)
}
const posterArt = () =>
  '<div class="photo"><svg viewBox="0 0 360 110" role="img" aria-label="Palco do festival iluminado"><rect width="360" height="110" rx="10" fill="#241c62"/><path d="M38 0L95 108H155L55 0M300 0L210 108H250L321 0" fill="#5944c1"/><circle cx="181" cy="55" r="41" fill="#ffa927"/><path d="M0 89L44 76L93 87L144 55L222 88L303 58L360 79V110H0Z" fill="#9274fa"/><path d="M0 94L96 79L207 102L360 81V110H0Z" fill="#00ad9c"/><text x="180" y="65" fill="#fff" stroke="#201248" paint-order="stroke" stroke-width="5" font-size="33" text-anchor="middle" font-weight="1000">FESTIVAL</text></svg></div>'
function meter(gain) {
  return (
    '<div class="sound"><div class="gauge"><div style="width:' +
    Math.max(1, ((gain + 16) / 18) * 100) +
    '%"></div><i></i></div><div class="range"><span>−16</span><b>−6 a −4</b><span>+2</span></div></div>' +
    note('Pico após ajuste · ' + gain + ' dB', 'result')
  )
}
const mapRoute = (pick) =>
  '<div class="route"><svg role="img" aria-label="Rotas em estudo. A ponte está interditada." viewBox="0 0 360 154"><rect width="360" height="154" rx="10" fill="#eef4f9"/><path d="M165 -20Q220 65 161 170" fill="none" stroke="#abdafa" stroke-width="33"/>' +
  ['M30 78H330', 'M30 78L75 24H286L330 78', 'M30 78L75 132H286L330 78']
    .map(
      (d, i) =>
        '<g data-route="' +
        i +
        '"><path d="' +
        d +
        '" fill="none" stroke="' +
        (i === pick ? '#4428b8' : '#8296ae') +
        '" stroke-linejoin="round" stroke-width="' +
        (i === pick ? 7 : 4) +
        '"/><rect x="114" y="' +
        [63, 9, 117][i] +
        '" width="132" height="29" rx="8" fill="' +
        (i === pick ? '#4428b8' : '#fff') +
        '"/><text x="180" y="' +
        [83, 29, 137][i] +
        '" font-size="15" font-weight="900" text-anchor="middle" fill="' +
        (i === pick ? '#fff' : '#182952') +
        '">' +
        ['Ponte · 12 min', 'Parque · 18 min', 'Centro · 23 min'][i] +
        '</text></g>',
    )
    .join('') +
  '<circle cx="30" cy="78" r="11" fill="#008167"/><circle cx="330" cy="78" r="11" fill="#30255f"/><circle cx="262" cy="78" r="10" fill="#c01e57"/><path d="M258 74l8 8m0-8l-8 8" stroke="#fff" stroke-width="3"/></svg></div>'
const press = [
  [
    'Canal Giro',
    '19h10 · Informativo',
    '“Aplicativo corta a fila pela metade.” Reproduz o anúncio da Veloz.',
  ],
  [
    'Portaria',
    '18h30 · Registro de operação',
    'A equipe mediu a espera média às 14 h e às 18 h nos dois dias.',
  ],
  [
    'Marca Veloz',
    '18h50 · Publicidade',
    '“De 10 para 5 minutos com nosso app!” Fonte citada · relatório da portaria.',
  ],
]
const points = [
  'Sex · 14 h · 6 min',
  'Sex · 18 h · 10 min',
  'Sáb · 14 h · 5 min',
  'Sáb · 18 h · 9 min',
]
const themes = ['Violeta', 'Verde', 'Azul']
const captions = [
  'A pausa não altera a fila.',
  'Uma pausa pode aumentar a espera.',
  'A fila sempre termina em duas pessoas.',
]
const strip = (social, sos) =>
  '<div class="timeline">' +
  rep(6, (i) => {
    const alarm = i === 3,
      active = alarm ? sos : social,
      when = i * 10 + 5 + ' min'
    return (
      '<div><span>' +
      when +
      '</span>' +
      choice(
        'ping:' + (alarm ? 1 : 0),
        when +
          ' · ' +
          (alarm ? 'Urgências' : 'Rede social') +
          ' · ' +
          (active ? 'receber' : 'adiar'),
        active,
        active ? (alarm ? 'urgent' : 'network') : '',
        false,
        active ? (alarm ? '◆' : '●') : '–',
      ) +
      '</div>'
    )
  }) +
  '</div>'
function poster(theme = 0, legend = 'Pessoas na fila', unit = '5 min', limit = '') {
  return (
    '<div class="poster c' +
    theme +
    '"><strong>Fila do festival</strong><small>' +
    legend +
    ' · cada turno dura ' +
    unit +
    '</small>' +
    chart([3, 2, 4, 2], turns, -1, 4) +
    '<div class="flow"><b>2 na fila + 4 chegam</b><span>→</span><b>3 atendidas</b><span>→</span><b>3 na fila</b></div>' +
    (limit ? note(limit) : '') +
    '</div>'
  )
}
const pauses = (marks) => [0, ...marks.map((i) => (i + 1) * 10).sort((a, b) => a - b), 60]
const longest = (marks) => {
  const t = pauses(marks)
  return Math.max(...t.slice(1).map((v, j) => v - t[j]))
}
function later(m, a, b, c) {
  switch (m) {
    case 12:
      return block(
        heading('sliders-horizontal', 'Ensaio · canal de voz', 'Pico inicial −8 dB') +
          meter(-8 + Math.max(a, 0)) +
          note('Meta do ensaio · entre −6 e −4 dB. O ganho é somado ao pico.'),
        number(0, 'Ajuste de ganho', 0, 8, ' dB') +
          option(1, 'Antes de aprovar', ['Confiar só no medidor', 'Ouvir o ensaio'], 'vertical'),
      )
    case 13:
      return block(
        heading('route', 'Depósito → palco', 'Prazo de 20 min') +
          mapRoute(a) +
          card(
            'triangle-alert',
            '14 h · Ponte interditada',
            a < 0
              ? 'O mapa foi atualizado às 13 h.'
              : a === 0
                ? 'Caminho fechado desde as 14 h.'
                : a === 1
                  ? 'Chegada com 2 min de folga.'
                  : 'Chegada 3 min depois do prazo.',
          ),
        option(0, 'Enviar a equipe por qual caminho?', ['Ponte', 'Parque', 'Centro'], 'vertical'),
      )
    case 14:
      return block(
        heading('users', 'Operação do festival', '2 rotinas') +
          card('sliders-horizontal', 'Som', 'O medidor lê o sinal, mas não ouve o ensaio.') +
          card(
            'map-pinned',
            'Logística',
            'O aplicativo calcula rotas a partir dos avisos que recebeu.',
          ),
        ['Medir o pico', 'Aprovar o som', 'Estimar a viagem', 'Autorizar a rota']
          .map((t, i) => option(i, t, ['Ferramenta', 'Pessoa'], 'inline'))
          .join(''),
      )
    case 15:
      return block(
        heading('newspaper', 'Arquivo de publicações', 'Abra as três fontes') +
          tabs(['Giro', 'Portaria', 'Veloz']) +
          card('file-text', press[s.view][0] + ' · ' + press[s.view][1], press[s.view][2]) +
          note('Fontes abertas · ' + (s.seen.toString(2).split('1').length - 1) + ' de 3'),
        order('Da origem à republicação'),
      )
    case 16:
      return block(
        heading('megaphone', 'Marca Veloz', 'Publicidade') +
          card(
            'smartphone',
            '“De 10 para 5 minutos com o nosso app!”',
            'Aplicativo lançado no sábado. A marca vende o serviço.',
          ) +
          contrast(16),
        checks('Selecione os 2 registros do anúncio', points, 'vertical'),
      )
    case 17:
      return block(
        heading('chart-no-axes-column', 'Espera média', 'Minutos') +
          table(
            ['Dia', '14 h', '18 h'],
            [
              ['Sexta', 6, 10],
              ['Sábado', 5, 9],
            ],
          ) +
          contrast(17),
        option(0, 'Qual horário comparar?', ['14 h', '18 h']) +
          option(
            1,
            'Manchete',
            [
              'Aplicativo reduz a espera pela metade',
              'No pico, a espera caiu um minuto',
              'Aplicativo causou a queda de um minuto',
            ],
            'vertical',
          ),
      )
    case 18:
      return block(
        heading('panels-top-left', 'Infográfico · turno 1', 'Prévia') +
          '<div class="diagram">' +
          [0, 1, 2]
            .map(
              (k, i) =>
                '<div><b>' +
                (i + 1) +
                '</b><strong>' +
                (['3 na fila', '2 na fila + 4 chegadas', '3 atendidas'][s.list[i]] || '…') +
                '</strong></div>',
            )
            .join('<span>→</span>') +
          '</div>' +
          note('A fila começa com 2 pessoas. Chegam 4 e a equipe atende 3.'),
        order('Monte o fluxo de leitura'),
      )
    case 19:
      return block(
        poster(
          0,
          ['Pessoas atendidas', 'Pessoas na fila'][a] || 'Escolha o título',
          ['5 min', '15 min'][b] || '? min',
        ),
        note('A fila restante foi de 3, 2, 4 e 2 pessoas. T1 começou às 14h e T2, às 14h05.') +
          option(0, 'Título das barras', ['Pessoas atendidas', 'Pessoas na fila']) +
          option(1, 'Duração de um turno', ['5 min', '15 min']),
      )
    case 20:
      return block(
        poster(Math.max(a, 0), 'Pessoas na fila', '5 min', captions[b]),
        option(0, 'Cor do infográfico', themes) +
          option(1, 'Ressalva para os visitantes', captions, 'vertical'),
      )
    case 21:
      return block(
        heading('bell', 'Uma hora de estudo', 'Simulação') +
          strip(a !== 0, b !== 0) +
          note('● Rede social   ·   ◆ Alerta urgente') +
          card(
            'clock',
            'Avisos durante o estudo',
            (a !== 0 ? 5 : 0) + ' sociais e ' + (b !== 0 ? 1 : 0) + ' urgente.',
          ),
        option(0, 'Redes sociais', ['Adiar', 'Receber']) +
          option(1, 'Urgências da organização', ['Adiar', 'Receber']),
      )
    case 22:
      return block(
        heading('clock', 'Ensaio de 60 min', 'Blocos de tela') +
          '<div class="tracktime">' +
          pauses(s.marked)
            .slice(1)
            .map(
              (v, i) =>
                '<b style="flex:' +
                (v - pauses(s.marked)[i]) +
                '">' +
                (v - pauses(s.marked)[i]) +
                '</b>',
            )
            .join('') +
          '</div>' +
          note('Maior bloco contínuo · ' + longest(s.marked) + ' minutos', 'result') +
          note('As pausas marcam o fim de um bloco. Os números mostram os minutos de cada bloco.'),
        checks(
          'Escolha dois horários de pausa',
          ['10 min', '20 min', '30 min', '40 min', '50 min'],
          'grid3',
        ),
      )
    case 23:
      return block(
        heading('smartphone', 'Depois do festival', 'Cenário fictício') +
          card(
            'circle-play',
            '22h30 · vídeo de 15 minutos',
            'Há mais dois vídeos de 15 minutos na fila.',
          ) +
          '<div class="film">' +
          rep(
            3,
            (i) =>
              '<b class="' + (a !== 0 || !i ? 'show' : '') + '">' + icon('play') + '15 min</b>',
          ) +
          '</div>' +
          note(
            a === 0 ? 'Sem o vídeo automático, acabaria às 22h45' : 'Fim da sessão · 23h15',
            'result',
          ),
        option(
          0,
          'Levou a sessão até 23h15',
          ['Vídeo que começa sozinho', 'Contagem de curtidas', 'Aviso vermelho no ícone'],
          'vertical',
        ) +
          option(
            1,
            'Faz a pessoa se comparar',
            ['Vídeo que começa sozinho', 'Contagem de curtidas', 'Aviso vermelho no ícone'],
            'vertical',
          ),
      )
  }
}
function downloadName() {
  return 'Baixar infográfico'
}
function posterSVG() {
  const lines =
    (data.answers[6] || '')
      .trim()
      .replace(/\s+/g, ' ')
      .replace(/\p{Cc}/gu, '')
      .match(/.{1,60}(?:\s|$)|.{1,60}/gu) || []
  const ink = ['#6739cf', '#00795b', '#225ce5'][data.theme] || '#6739cf'
  const height = 890 + Math.max(0, lines.length - 3) * 31
  const body =
    '<svg xmlns="http://www.w3.org/2000/svg" width="1120" height="' +
    height +
    '" viewBox="0 0 1120 ' +
    height +
    '"><rect width="1120" height="' +
    height +
    '" fill="#f4f6fb"/><rect x="36" y="36" width="1048" height="' +
    (height - 72) +
    '" fill="#fff" rx="32"/><g fill="#142449" font-family="Arial, sans-serif"><text x="92" y="103" font-size="22" font-weight="bold" fill="' +
    ink +
    '">FESTIVAL EM DADOS   /   MODELO DE ATENDIMENTO</text><text x="90" y="174" font-size="' +
    Math.min(55, Math.floor(975 / (data.headline?.trim().length || 16))) +
    '" font-weight="bold" >' +
    esc(data.headline?.trim() || 'Fila do festival') +
    '</text><text x="92" y="222" font-size="25">Pessoas na fila após cada turno de 5 minutos · dados simulados</text>' +
    [3, 2, 4, 2]
      .map(
        (v, k) =>
          '<g transform="translate(' +
          (138 + 222 * k) +
          ',0)"><rect x="0" y="' +
          (505 - v * 54) +
          '" width="152" height="' +
          54 * v +
          '" rx="8" fill="' +
          ink +
          '"/><text x="76" y="' +
          (493 - v * 54) +
          '" font-weight="bold" font-size="31" text-anchor="middle">' +
          v +
          '</text><text x="76" y="540" font-size="25" text-anchor="middle">Turno ' +
          (k + 1) +
          '</text></g>',
      )
      .join('') +
    '<path d="M90 505H1030" stroke="#172a4d" stroke-width="2"/><rect x="88" y="570" width="940" height="64" rx="15" fill="' +
    ink +
    '"/><text x="558" y="611" text-anchor="middle" font-weight="bold" font-size="25" fill="white">Turno 1      ·      2 na fila + 4 chegadas   →   3 atendimentos   →   3 na fila</text><text x="91" y="686" font-weight="bold" font-size="25">Uma pausa pode aumentar a espera.</text><text x="91" y="724" font-size="23">A previsão considera até três atendimentos por turno, sem interrupções.</text>' +
    lines
      .map(
        (v, i) =>
          '<text x="91" y="' +
          (763 + i * 31) +
          '" font-size="21" textLength="' +
          Math.min(918, v.length * 11.5) +
          '" lengthAdjust="spacingAndGlyphs">' +
          esc(v) +
          '</text>',
      )
      .join('') +
    '</g></svg>'
  return body
}
function updatePreview() {
  const preview = modal.querySelector('.previewArt')
  if (preview) preview.innerHTML = posterSVG()
}
async function downloadWork() {
  const image = new Image()
  const url = URL.createObjectURL(new Blob([posterSVG()], { type: 'image/svg+xml;charset=utf-8' }))
  try {
    image.src = url
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = image.naturalWidth
    canvas.height = image.naturalHeight
    canvas.getContext('2d').drawImage(image, 0, 0)
    const png = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
    if (!png) throw Error()
    port.postMessage({ type: 'manual', png })
  } catch {
    const area = modal.open
      ? modal.querySelector('[data-go=download]')
      : root.querySelector('[data-go=download]')
    if (area) area.querySelector('span').textContent = 'Tentar baixar de novo'
  } finally {
    URL.revokeObjectURL(url)
  }
}
function feedback() {
  const m = mode(),
    [a, b, c] = s.picks,
    go = answers[m]
  const first = go.findIndex((v, i) => v !== s.picks[i])
  let k = 0
  switch (m) {
    case 0:
      k = s.list[0] === 1 ? 0 : 1
      break
    case 2:
      k = a === 0 ? 0 : a > 1 ? 1 : b ? 3 : 2
      break
    case 1:
    case 3:
    case 8:
    case 10:
    case 11:
    case 14:
    case 19:
    case 21:
      k = first
      break
    case 4:
      k = +!s.marked.includes(2)
      break
    case 6:
      k = s.list[0] === 0 ? 0 : 1
      break
    case 7:
      k = s.list[0] === 2 ? 0 : 1
      break
    case 12:
      k = a < 2 ? 0 : a > 4 ? 1 : 2
      break
    case 13:
      k = a === 0 ? 0 : 1
      break
    case 15:
    case 18:
      k = +(s.list[0] === 1)
      break
    case 16:
      k = +!s.marked.includes(1)
      break
    case 17:
      k = a !== 1 ? 0 : b === 0 ? 1 : 2
      break
    case 20:
      k = +(b === 2)
      break
    case 22: {
      const t = pauses(s.marked)
      k = t.slice(1).findIndex((x, i) => x - t[i] > 20)
      break
    }
    case 23:
      k = a !== 0 ? 0 : b === 0 ? 1 : 2
  }
  return why[m][k] || row()[4]
}
function simulation(third = 5, stop = -1, capacity = 3, program = [2, 1, 0]) {
  let remaining = 2
  return [4, 2, third, 1].map((arrival, i) => {
    let served = 0,
      recorded,
      initial = remaining
    const steps = program.map((op) => {
      if (op === 2) remaining += arrival
      if (op === 1) {
        served = Math.min(remaining, i === stop ? 0 : capacity)
        remaining -= served
      }
      if (op === 0) recorded = remaining
      return [
        sequences[0][op],
        remaining,
        op === 0 ? 'Anotado ' + recorded : op === 1 ? 'Saíram ' + served : 'Entraram ' + arrival,
      ]
    })
    return { initial, arrival, served, recorded, remaining, steps }
  })
}
function currentRun() {
  return simulation(
    mode() === 1 && s.picks[0] >= 0 ? s.picks[0] : 5,
    mode() === 2 ? s.picks[0] : -1,
    3,
    mode() === 0 && s.list.length === 3 ? s.list : undefined,
  )
}
const queue = (...args) =>
  simulation(...args).map((v, i) => [turns[i], v.arrival, v.served, v.recorded])
const samples = [[], ['A', 'A', 'B×'], ['A', 'B×', 'B', 'A']]
const batch = () => (r === 0 ? ['A', 'B×', 'A', 'C', 'D'] : ['A', 'B×', 'B', 'A', 'C'])
const listText = (v) => (Array.isArray(v) ? v.join(' · ') || 'Lista vazia' : String(v))
function pipeline(items, program) {
  let out = items,
    steps = []
  for (const k of program) {
    const input = out
    out = !Array.isArray(out)
      ? 'O bloco precisa de uma lista.'
      : k === 0
        ? input.length
        : k === 1
          ? input.filter((v) => !v.includes('×'))
          : input.filter((v, i, all) => all.findIndex((x) => x[0] === v[0]) === i)
    steps.push({ input, out, k })
    if (typeof out === 'string') break
  }
  return steps
}
function trace() {
  const m = mode()
  if (m < 3)
    return currentRun().map(
      ({ steps, initial, recorded, remaining }, i) =>
        heading('users', 'Turno ' + (i + 1), 'Fila inicial · ' + initial) +
        table(['Operação', 'Na fila', 'Efeito'], steps) +
        note(
          'Anotado · ' + recorded + '   /   Fila real · ' + remaining,
          recorded === remaining ? 'result' : 'warning',
        ) +
        (m === 1 && i === 3
          ? note('Você previu ' + s.picks[1] + ' e a simulação terminou com ' + remaining + '.')
          : m === 2
            ? note('A portaria observou ' + [3, 5, 7, 5][i] + ' no fim deste turno.')
            : ''),
    )
  if (m === 3)
    return [
      ['N1', 5],
      ['N2', 8],
      ['N3', null],
      ['N4', 11],
      ['S1', 3],
      ['S2', 9],
      ['S3', 6],
    ].map(([code, v]) => {
      const [a, b] = s.picks,
        loc = a === 0 || code[0] === (a === 1 ? 'N' : 'S'),
        time = b === 0 || (v !== null && (b === 1 ? v >= 5 : v > 5))
      return (
        heading('filter', code, (v ?? '—') + ' min') +
        table(
          ['Critério', 'Resultado'],
          [
            ['Entrada', loc ? 'Passa' : 'Fora'],
            ['Tempo', time ? 'Passa' : 'Fora'],
          ],
        ) +
        note(
          loc && time ? 'Entra na consulta.' : 'Fica de fora da consulta.',
          loc && time ? 'result' : '',
        )
      )
    })
  if (m === 8)
    return samples.map(
      (items, i) =>
        heading('blocks', 'Lote ' + (i + 1), 'Sua previsão · ' + s.picks[i]) +
        table(
          ['Operação', 'Saída'],
          pipeline(items, [1, 2, 0]).map((v) => [sequences[7][v.k], listText(v.out)]),
        ),
    )
  const frames = pipeline(batch(), s.list).map(
    ({ input, out, k }) =>
      heading('blocks', sequences[m][k]) +
      card('list-ordered', 'Entrada', listText(input)) +
      note('Saída · ' + listText(out), typeof out === 'string' ? 'warning' : 'result'),
  )
  if (m === 6 && s.list.at(-1) === 0) {
    const tests = [batch(), ['A', 'A', 'C']]
    frames.push(
      heading('blocks', 'Teste de reentrada') +
        table(
          ['Leituras', 'Programa', 'Válidas'],
          tests.map((t) => [
            listText(t),
            pipeline(t, s.list).at(-1).out,
            t.filter((x) => !x.includes('×')).length,
          ]),
        ) +
        note(
          'No segundo lote, A entrou duas vezes com ingresso válido. Cada entrada deve contar.',
          s.list[0] === 2 ? 'warning' : 'result',
        ),
    )
  }
  return frames
}
function showTrace() {
  const steps = trace(),
    i = studio.index
  return (
    '<small>' +
    games[id].title +
    '</small><h2>Passo a passo</h2><div class="trace" aria-live="polite">' +
    steps[i] +
    '</div><div class="actions">' +
    tool('prev', 'Anterior', 'arrow-left', '', !i) +
    '<strong>' +
    (i + 1) +
    ' / ' +
    steps.length +
    '</strong>' +
    tool('forward', 'Próximo', 'arrow-right', 'main', i === steps.length - 1) +
    '</div>' +
    tool('close', 'Voltar à atividade', 'undo-2', 'extra')
  )
}
function rearrange() {
  const m = mode(),
    items = sequences[m],
    max = answers[m].length
  return (
    '<div class="lineup">' +
    rep(max, (i) => {
      const k = s.list[i],
        v = items[k]
      return (
        '<div class="lineItem">' +
        btn(
          'drop:' + i,
          v ? 'Retirar ' + v : 'Posição ' + (i + 1),
          '<i>' + (i + 1) + '</i>' + (v || 'Escolha abaixo') + (v ? icon('x') : ''),
          'slot ' +
            (v ? 'filled' : '') +
            (s.step === i + 1 && [6, 7].includes(m) ? ' highlight' : ''),
          !v,
        ) +
        (v && s.list.length > 1
          ? btn(
              'swap:' + i,
              'Mover ' + v + (i ? ' para cima' : ' para baixo'),
              icon(i ? 'arrow-up' : 'arrow-down'),
              'swap',
            )
          : '') +
        '</div>'
      )
    }) +
    '</div>'
  )
}
function queryBars(codes, wait, selected) {
  return (
    '<div class="chart graphPick">' +
    wait
      .map((v, i) =>
        choice(
          'pick:1:' + i,
          codes[i] + ' · ' + (v === null ? 'sem registro' : v + ' min'),
          selected === i,
          'bar ' + (selected === i ? 'hot' : ''),
          false,
          '<i style="height:' +
            (100 * (v || 0)) / 12 +
            '%"><b>' +
            (v ?? '—') +
            '</b></i><span>' +
            codes[i] +
            '</span>',
        ),
      )
      .join('') +
    '</div>'
  )
}
function contrast(m) {
  const a = s.picks[0]
  const keys = m === 16 ? [...s.marked].sort() : a === -1 ? [] : [a, a + 2]
  const values = [6, 10, 5, 9],
    names = ['Sex · 14 h', 'Sex · 18 h', 'Sáb · 14 h', 'Sáb · 18 h']
  let words =
    m === 16
      ? 'Escolha duas medições para comparar.'
      : 'O pico foi às 18 h nos dois dias. O aplicativo estreou no sábado.'
  if (keys.length === 2) {
    const [j, k] = keys,
      diff = values[k] - values[j]
    words = names[j] + ' → ' + names[k] + ' · ' + (diff > 0 ? '+' : '') + diff + ' min'
    if (m === 16) words += j % 2 === k % 2 ? ' · mesmo horário' : ' · horários diferentes'
    else words += ' · o pico foi às 18 h'
  }
  return (
    '<div class="compare">' +
    (keys.length === 2
      ? keys
          .map(
            (i) =>
              '<div class="compareBar"><span>' +
              names[i] +
              '</span><div><i style="width:' +
              10 * values[i] +
              '%"></i></div><b>' +
              values[i] +
              ' min</b></div>',
          )
          .join('')
      : '') +
    note(words) +
    '</div>'
  )
}

const labNames = [
  'Limite de atendimento',
  'A leitura que faltou',
  'Reentradas',
  'Alcance do link',
  'Ganho da mesa',
  'Troca de horário',
  'Escala do gráfico',
  'Tempo de tela',
]
function setupLab() {
  const owner = Math.max(0, id)
  return { owner, q: [3, 5, 2, 2, 0, 0, 0, 2][owner], guess: '', last: '' }
}
function labBody(x) {
  const i = x.owner,
    n = x.q,
    prev = experiments(i).at(-1)
  const [name, min, max, q] = [
    [
      'Vagas por turno',
      0,
      6,
      'Quanto muda o saldo se a equipe atender uma pessoa a mais por turno? Mantenha as chegadas do dia sem chuva.',
    ],
    [
      'Tempo da senha N3 · min',
      0,
      16,
      'Se a leitura perdida do Norte reaparecesse, como mudaria a média de 8 min?',
    ],
    [
      'Leituras extras de A',
      0,
      6,
      'A, B e C têm ingressos válidos. A mesma pessoa passa pelo leitor várias vezes. O contador de pessoas muda?',
    ],
    [
      'Repasses do link',
      0,
      6,
      'Duas pessoas receberam o convite. Cada repasse alcança outra pessoa. Compare um link aberto com uma lista restrita.',
    ],
    [
      'Ajuste de ganho · dB',
      0,
      10,
      'O pico do sinal começa em −8 dB. Em que ponto ele ultrapassa a meta do ensaio?',
    ],
    [
      'Horário de sábado',
      0,
      1,
      'A sexta está fixa às 18 h. Experimente trocar o horário do outro dia.',
    ],
    [
      'Início do eixo',
      0,
      2,
      'As quantidades são 3, 2, 4 e 2. O que a altura das barras sugere quando o eixo deixa de começar em zero?',
    ],
    [
      'Vídeos extras',
      0,
      4,
      'A sessão começa às 22h30 e cada vídeo dura 15 minutos. Observe o horário de término.',
    ],
  ][i]
  let body = '',
    v = n
  if (i === 0) {
    const rows = queue(5, -1, n)
    body = table(['Turno', 'Chegam', 'Atendidos', 'Saldo'], rows)
    x.outcome = 'Capacidade ' + n + ' · fila final de ' + rows.at(-1)[3]
  }
  if (i === 1) {
    body = chart([5, 8, n, 11], ['N1', 'N2', 'N3', 'N4'], 2, 16)
    x.outcome =
      'N3 em ' +
      n +
      ' min · média ' +
      ((24 + n) / 4).toLocaleString('pt-BR') +
      ' min com 4 registros'
  }
  if (i === 2) {
    body = table(
      ['Programa', 'Resultado'],
      [
        ['Todas as leituras', 3 + n],
        ['Pessoas diferentes', 3],
      ],
    )
    x.outcome = n + ' repetições · ' + (3 + n) + ' leituras e 3 pessoas'
  }
  if (i === 3) {
    body = table(
      ['Acesso', 'Quem vê a imagem'],
      [
        ['Aberto', n + 2 + ' pessoas'],
        ['Restrito', '2 convidados'],
      ],
    )
    x.outcome = n + ' repasses · ' + (n + 2) + ' pessoas com link aberto e 2 com acesso restrito'
  }
  if (i === 4) {
    body = meter(n - 8)
    x.outcome =
      'Ganho +' +
      n +
      ' dB · pico ' +
      (n - 8) +
      ' dB · ' +
      (n < 2 ? 'abaixo da meta' : n <= 4 ? 'na meta' : 'acima da meta')
  }
  if (i === 5) {
    v = n ? '18 h' : '14 h'
    body = chart([10, n ? 9 : 5], ['Sex · 18 h', 'Sáb · ' + v], 1, 10)
    x.outcome =
      'Sábado às ' +
      v +
      ' · queda de ' +
      (n ? '10% no mesmo horário' : '50% comparando horários diferentes')
  }
  if (i === 6) {
    body = chart(
      [3, 2, 4, 2].map((k) => k - n),
      turns,
      -1,
      4 - n,
    )
    x.outcome =
      'Base ' +
      n +
      ' · alturas visíveis de ' +
      [3, 2, 4, 2].map((k) => k - n).join(', ') +
      ' unidades'
  }
  if (i === 7) {
    const end = 22 * 60 + 45 + 15 * n
    body = card('clock', 'Sessão de ' + (n + 1) * 15 + ' minutos', 'Sem intervalo entre vídeos.')
    x.outcome = n + ' vídeos extras · término às ' + Math.floor(end / 60) + 'h' + pad(end % 60)
  }
  const same = prev === x.outcome || x.last === x.outcome
  return (
    '<small>Teste livre · sem estrelas</small><h2>' +
    labNames[i] +
    '</h2><p>' +
    q +
    '</p><label>Minha previsão · opcional<textarea rows="1" class="guess" maxlength="180" placeholder="Se eu mudar…">' +
    esc(x.guess) +
    '</textarea></label><div class="labstage">' +
    body +
    '</div>' +
    group(
      name,
      tool('decrease', 'Diminuir', 'minus', 'stepper', n === min) +
        '<output>' +
        v +
        '</output>' +
        tool('increase', 'Aumentar', 'plus', 'stepper', n === max),
      'number',
    ) +
    '<div aria-live="polite">' +
    note(x.outcome, 'result') +
    '</div>' +
    (prev && prev !== x.outcome
      ? '<p class="previous"><b>Último registro</b><br>' + esc(prev) + '</p>'
      : '') +
    '<div class="actions">' +
    tool(
      'capture',
      same ? 'Registrado' : 'Anotar no diário',
      'notebook-pen',
      '',
      same && !x.guess,
    ) +
    tool('close', 'Voltar', 'arrow-left', 'main') +
    '</div>'
  )
}
function labMove(k) {
  const x = studio
  if (k === 'capture') {
    data.experiments = data.experiments.slice(-99)
    data.experiments.push({
      id: x.owner,
      text: (x.guess.trim() ? 'Previsão · ' + x.guess.trim() + ' / Resultado · ' : '') + x.outcome,
    })
    x.last = x.outcome
    x.guess = ''
    save()
  } else {
    x.q += k === 'increase' ? 1 : -1
    x.last = ''
  }
  show('lab')
  if (keyboard)
    (
      modal.querySelector('[data-go="' + k + '"]:enabled') ||
      modal.querySelector('.stepper:enabled')
    ).focus()
}
restore()
map()
