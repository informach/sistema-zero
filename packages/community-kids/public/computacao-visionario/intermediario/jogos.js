// Cidade em Movimento · Visionário · Intermediário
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
  walk: [0, 0],
  tried: 0,
  feedback: null,
})
const notebook = initial.drafts.notebook ?? {}
let persistent = initial.storage
const clip = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '')
const pages = (value, n) => games.map((_, i) => clip(value?.[i], n))
const integer = (n, min, max) => Number.isInteger(n) && n >= min && n <= max
const data = {
  labDrafts: {},
  format: notebook.format === 1 ? 1 : 0,
  stars: [...initial.stars],
  last: initial.last,
  auto: initial.auto,
  drafts: {},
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
    [],
    [1, 1],
    [2],
    [1, 1],
    [8, 1],
    [],
    [2],
    [2],
    [2],
    [4],
    [1, 1],
    [1, 2],
    [],
    [3, 2],
    [2],
    [2, 1],
    [1],
    [1, 2],
    [1, 1],
    [2, 1],
    [1, 1],
    [1, 1],
    [1, 1],
    [2],
    [1, 3],
    [1, 1],
    [1, 1],
    [1, 1],
    [1, 1],
  ]
  const distinct = (arr, count) =>
    Array.isArray(arr) &&
    arr.every((n) => integer(n, 0, count - 1)) &&
    new Set(arr).size === arr.length
  for (const i of games.keys()) {
    const trial = notebook.labDrafts?.[i]
    if (
      trial &&
      labConfig[i] &&
      integer(trial.q, labConfig[i][1], labConfig[i][2]) &&
      [26, 30, 35].includes(trial.query)
    ) {
      data.labDrafts[i] = {
        q: trial.q,
        query: trial.query,
        updates: trial.updates === true,
        guess: clip(trial.guess, 180),
      }
    }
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
      !distinct(v.marked, { 0: 3, 9: 4, 13: 5, 24: 6 }[m] ?? 0)
    )
      continue
    const views =
      m === 17 && v.picks[0] === 1 ? 3 : [2, 11, 15, 17, 19, 21, 25, 28].includes(m) ? 2 : 1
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
    if (m === 3 && integer(v.walk?.[0], 0, 6) && integer(v.walk?.[1], 0, 2))
      clean.walk = [v.walk[0], v.walk[1]]
    if (m === 12 && v.picks[0] === 0 && v.tried === 1) clean.tried = 1
    if (m === 15 || m === 17) {
      clean.cycled = v.cycled === true
      if (integer(v.tried, 0, 3)) clean.tried = v.tried
    }
    if (m === 16) clean.sample = v.sample ? 1 : 0
    if (m === 18) clean.audience = v.audience === 1 ? 1 : 0
    if (m === 22) clean.format = v.format === 1 ? 1 : 0
    if (v.feedback === true && (!sequences[m] || v.list.length === answers[m].length)) {
      clean.feedback = true
      if (integer(v.step, 1, 4)) clean.step = v.step
    }
    data.drafts[i] = { r: j, s: clean }
  }
}
function save() {
  const { last, auto, drafts, log, notes, answers, experiments, labDrafts, format, headline } = data
  port.postMessage({
    type: 'draft',
    last,
    auto,
    drafts: {
      ...drafts,
      notebook: { log, notes, answers, experiments, labDrafts, format, headline },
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
      total() === teto ? msg.finish : msg.intro,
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
  ['Sistemas e custo', 'chart-no-axes-column', [0, 1, 2, 10]],
  ['Dados e experiência', 'shield-check', [3, 4, 5, 11]],
  ['Comunidades digitais', 'panels-top-left', [6, 7, 8, 9]],
]
const color = (i) => tracks.findIndex(([, , ids]) => ids.includes(i))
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
    ' / ' +
    teto +
    '</b>' +
    diaryBtn() +
    tool('adult', 'Sobre esta biblioteca', 'users', 'adult') +
    listen() +
    '</div></header><section class="lanes">' +
    tracks
      .map(
        ([name, , ids], j) =>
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
    (labNames[id] ? tool('lab', 'Simular', 'flask-conical', 'traceBtn', busy) : '') +
    '</div>' +
    '</div><div class="arena">' +
    scene() +
    '</div></section><footer>' +
    (pending
      ? tool('retry', saving ? 'Guardando…' : 'Tentar de novo', 'rotate-ccw', 'main', saving)
      : (win
          ? m === 14
            ? tool('download', 'Gráfico', 'download')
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
              busy
                ? 'Executando…'
                : clue() ||
                    (novas.tem(id) && novas.acao()) ||
                    (m === 22
                      ? 'Publicar aqui'
                      : m === 23
                        ? 'Atualizar mural'
                        : m === 29
                          ? 'Concluir relato'
                          : m === 28
                            ? 'Aplicar ações'
                            : runMode()
                              ? 'Executar'
                              : 'Conferir'),
              busy
                ? 'clock'
                : clue()
                  ? 'info'
                  : novas.tem(id)
                    ? novas.icone()
                    : m === 22
                      ? 'send'
                      : m === 23
                        ? 'refresh-cw'
                        : runMode()
                          ? 'play'
                          : 'check',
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
  root
    .querySelectorAll('.board table,.stats,.ribbon,.demo,.target,.tiles,.receipt,.plot,.wire,.mail')
    .forEach((el) => {
      el.setAttribute('aria-live', 'polite')
    })
  if (keyboard && !busy) {
    const el = win
      ? root.querySelector('.main')
      : prev?.startsWith('add:')
        ? root.querySelector('.supply button:enabled') ||
          root.querySelector('.main:enabled') ||
          root.querySelector('.tabs button:enabled')
        : root.querySelector('[data-go="' + prev + '"]:enabled') ||
          root.querySelector('.main:enabled') ||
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
  data.log = data.log.slice(-80)
  save()
}
function fail(texto, marca) {
  s.feedback = true
  persist()
  const info = texto ?? feedback()
  log(false, info)
  tell(engano(info), 'oops', marca)
}
// As duas cópias da leitura das 17 h são idênticas. Remover qualquer uma
// delas produz a mesma série. Títulos, anotações e previsões ficam locais.
function answer(i, j, state) {
  if (novas.tem(i)) return novas.responder(i, j, state)
  const m = i * 3 + j
  if (sequences[m]) return state.list.map((n) => 'bloco-' + n)
  const selected = state.marked.map((k) => (m === 13 && k === 3 ? 2 : k)).sort()
  return 'plano-' + selected.concat(state.picks.slice(0, answers[m].length)).join('-')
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
      .replace('<html lang="pt-BR">', '<html lang="pt-BR" data-faixa="cidade">')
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
  if (mode() === 22) data.format = s.format || 0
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
  if (k === 'fonte') return port.postMessage({ type: 'fonte' })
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

let returnTo = ''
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
      '</h2><p>15 a 17 anos · ' +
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
      '<p>Todo o percurso é individual. O recorte de mobilidade vem da prefeitura de Seattle. As demais situações e os perfis são fictícios. Nenhuma postagem, denúncia ou mensagem sai do simulador. A opção de download salva um arquivo no dispositivo.</p><p>' +
      (persistent
        ? 'As estrelas ficam na conta. Rascunhos e diário ficam neste navegador.'
        : 'As estrelas ficam na conta. Baixe o diário antes de sair.') +
      '</p>' +
      tool('lab', 'Simular empréstimos', 'flask-conical', 'extra') +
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
    const n = review && total() < teto ? pendingGame() : after(id)
    name = review
      ? 'Sua conquista'
      : total() === teto
        ? 'Cidade em Movimento concluída!'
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
      (id === 4 ? 'Meu gráfico' : 'Desafio para explicar') +
      '</b>' +
      (id === 4 ? '<p>Seu título e sua frase vão aparecer no arquivo.</p>' : '') +
      '<p>' +
      games[id].ask +
      '</p>' +
      listen() +
      '<label>Minha explicação · opcional<textarea class="response" rows="2" maxlength="' +
      (id === 4 ? 160 : 420) +
      '" placeholder="' +
      (id === 4 ? 'Uma leitura possível…' : 'Minha hipótese…') +
      '">' +
      esc(data.answers[id] || '') +
      '</textarea></label><small>Evite nomes e informações pessoais.</small></div>' +
      (id === 4
        ? tool('download', downloadName(), 'download', 'extra') +
          tool('csv', 'Dados em CSV', 'file-down', 'extra')
        : '') +
      (review
        ? tool('open:' + id, 'Jogar de novo', 'rotate-ccw', 'extra')
        : labNames[id] && id !== 4
          ? tool('lab', 'Testar outro caso', 'flask-conical', 'extra')
          : id === 4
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
    if (id === 4) {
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
        '<label>Título do gráfico<input class="headline" maxlength="32" placeholder="Passagens na ponte Fremont" value="' +
          esc(data.headline || '') +
          '"></label><div class="previewArt" aria-label="Prévia do gráfico"></div>',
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
      if (id === 4) updatePreview()
    }
    if (data.auto && !review && returnTo === '') speak(games[id].ask)
  }
  if (mode === 'lab') {
    const el = modal.querySelector('.guess')
    el.oninput = () => {
      studio.guess = el.value
      keepTrial(studio)
      const add = modal.querySelector('[data-go="capture"]')
      add.disabled =
        !el.value.trim() &&
        (experiments(studio.owner).at(-1) === studio.outcome || studio.last === studio.outcome)
      add.querySelector('span').textContent = add.disabled ? 'Registrado' : 'Anotar no diário'
    }
    if (studio.owner === 1) {
      const stage = modal.querySelector('.labstage')
      stage.children[1].after(modal.querySelector('.number'))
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
        (i === 4 ? 'Meu gráfico' : 'Minha explicação') +
        '</summary><label>' +
        games[i].ask +
        '<textarea class="answer" maxlength="' +
        (i === 4 ? 160 : 420) +
        '" rows="2">' +
        esc(data.answers[i] || '') +
        '</textarea></label>' +
        (i === 4
          ? tool('download', downloadName(), 'download', 'extra') +
            tool('csv', 'Dados em CSV', 'file-down', 'extra')
          : '') +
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
    if (i === 4 && data.headline) lines.push('Gráfico · ' + data.headline)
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
  if (k === 'csv') return csvFile()
  if (k === 'fonte') return port.postMessage({ type: 'fonte' })
  if (k === 'download') return downloadWork()
  if (k === 'export') return saveJournal()
  if (['lab', 'journal'].includes(k)) {
    returnTo = prev

    if (k !== 'journal') studio = setupLab(prev === 'adult' ? 0 : id)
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
const eq = (a, b) => a.join(',') === b.join(',')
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
          'slot ' + (v ? 'filled' : '') + (s.step === i + 1 && m === 6 ? ' highlight' : ''),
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
const mode = () => id * 3 + r

const bases = { 5: 1, 10: 0 }
const runMode = () => [1, 2, 3, 4, 5, 6, 7, 8, 10, 13, 25].includes(mode())
// O que falta para o botão principal agir, com o nome que está na tela.
function falta() {
  if (novas.tem(id)) return novas.falta()
  const m = mode(),
    n = marks[m] ? marks[m].length - s.marked.length : 0
  if (sequences[m]) return fala.lugar(s.list.length)
  if (n)
    return {
      0: ['Falta marcar os dados. São dois.', 'Você marcou dados demais. São dois.'],
      9: ['Falta marcar os exemplos de terra. São três.', 'Você marcou exemplos demais. São três.'],
      13: ['Falta marcar a linha que deve sair.', 'Você marcou linhas demais. Só uma deve sair.'],
      24: [
        'Falta marcar publicações de quem mais escreveu.',
        'Você marcou publicações demais. Todas são da mesma pessoa?',
      ],
    }[m][n > 0 ? 0 : 1]
  if (m === 14 && s.picks[0] < 0) return 'Falta tocar na barra de maior fluxo.'
  if (m === 2 && s.seen !== 3)
    return 'Falta comparar as duas versões. Abra a que você ainda não viu.'
  if (m === 21 && s.seen !== 3) return 'Falta ler as duas fontes. Abra a que você ainda não leu.'
  if (m === 25 && s.seen !== 3)
    return 'Falta comparar as duas regras. Abra a que você ainda não viu.'
  if (m === 3 && s.walk[0] < 6) return 'Falta avançar a busca direta até achar o 34.'
  if (m === 3 && s.walk[1] < 2) return 'Falta avançar a busca por metades até achar o 34.'
  if (m === 11 && !s.view) return 'Falta abrir o aviso de hoje.'
  if (m === 12 && !s.tried)
    return s.picks[0] < 0
      ? 'Falta escolher a fonte para importar.'
      : s.picks[0]
        ? 'A enquete não mede passagens por hora. Falta trocar a fonte.'
        : 'Falta importar o recorte.'
  if (m === 15 && !s.cycled) return 'Falta avançar o foco até voltar a Ajuda.'
  if (m === 15 && s.tried !== 3) return 'Falta tocar em Ativar uma vez.'
  if (m === 17 && s.picks[0] !== 1) return 'Falta incluir Reservar na ordem de foco.'
  if (m === 17 && s.tried !== 3)
    return s.tried & 1
      ? 'Falta fazer uma reserva pelo botão da prévia.'
      : 'Falta fazer uma reserva com o teclado simulado.'
  if (m === 19 && !s.view) return 'Falta ler a revisão de Debinha.'
  if (m === 28 && !s.view) return 'Falta abrir as opções da mensagem.'
  return fala.grupo(root.querySelector('.arena'), (n) => s.picks[n] >= 0)
}
function clue() {
  const m = mode()
  if (marks[m] && s.marked.length > marks[m].length)
    return 'Retire ' + (s.marked.length - marks[m].length)
  if ([2, 21, 25].includes(m) && s.seen !== 3)
    return m === 21 ? 'Leia as fontes' : 'Compare as duas'
  if (m === 3 && (s.walk[0] < 6 || s.walk[1] < 2)) return 'Avance as buscas'
  if (m === 11 && !s.view) return 'Abra o aviso'
  if (m === 12 && !s.tried) return s.picks[0] === 1 ? 'Troque a fonte' : 'Importe a tabela'
  if (m === 15 && !s.cycled) return 'Avance o foco até voltar a Ajuda'
  if (m === 15 && s.tried !== 3) return 'Agora toque em Ativar'
  if (m === 17 && s.tried !== 3) return 'Teste os dois'
  if (m === 19 && !s.view) return 'Leia a revisão'
  if (m === 28 && !s.view) return 'Abra o menu'
  return ''
}
function ready() {
  if (novas.tem(id)) return novas.pronta()
  const m = mode()
  if (clue()) return false
  if (sequences[m]) return s.list.length === 3
  return (
    (!marks[m] || s.marked.length === marks[m].length) &&
    answers[m].every((_, i) => s.picks[i] >= 0)
  )
}
function correct() {
  const m = mode()
  if (m === 1) return cases.every((_, i) => bench(i).ok)
  if (sequences[m]) return eq(s.list, answers[m])
  if (
    marks[m] &&
    !(m === 13
      ? s.marked.length === 1 && [2, 3].includes(s.marked[0])
      : eq([...s.marked].sort(), marks[m]))
  )
    return false
  return answers[m].every((v, i) => s.picks[i] === v)
}
function move(k, a, b) {
  if (novas.tem(id)) return novas.mover(k, a, b)
  const m = mode()
  if (k === 'pick') {
    if (m === 17 && a === 0 && s.picks[0] !== b) {
      s.tried = 0
      s.view = 0
      s.flash = ''
    }
    if (m === 12 && a === 0 && s.picks[0] !== b) {
      s.tried = 0
      s.picks[1] = -1
    }
    s.picks[a] = b
  }
  if (k === 'delta') s.picks[a] = (s.picks[a] < 0 ? bases[m] : s.picks[a]) + b
  if (k === 'tab') {
    s.view = a
    s.seen |= 1 << a
  }
  if (k === 'add') s.list.push(a)
  if (k === 'mark') toggle(s.marked, a)
  if (k === 'drop') s.list.splice(a, 1)
  if (k === 'swap') {
    const j = a ? a - 1 : 1
    ;[s.list[j], s.list[a]] = [s.list[a], s.list[j]]
  }
  if (k === 'walk') s.walk[a]++
  // Os botões do quadro também dizem o que falta antes deles.
  if ((k === 'import' && s.picks[0] !== 0) || (k === 'tap' && s.picks[0] !== 1)) {
    tell(falta(), 'info')
    return true
  }
  if (k === 'import') s.tried = 1
  if (k === 'nextFocus') {
    s.view = (s.view + 1) % (m === 17 && s.picks[0] === 1 ? 3 : 2)
    if (m === 15) {
      s.tried |= 1
      if (!s.view) s.cycled = true
    }
    s.flash = ''
  }
  if (k === 'activate') {
    s.flash = ['Ajuda aberta', 'Rota exibida', 'Reserva por teclado concluída'][s.view]
    if (m === 15) s.tried |= 2
    if (m === 17 && s.view === 2) s.tried |= 1
  }
  if (k === 'tap') {
    s.tried |= 2
    s.flash = 'Reserva pelo botão concluída'
  }
  if (k === 'saveDemo') {
    s.sample = (s.sample || 0) + 1
  }
  if (k === 'pick' && m === 16) s.sample = 0
  if (k === 'audience') s.audience = a
  if (k === 'format') s.format = a
  s.step = 0
}
const ordered = [14, 18, 22, 26, 30, 34, 38],
  original = [30, 14, 38, 22, 18, 34, 26]
function searchRecord(arr, x, half) {
  let l = 0,
    h = arr.length - 1,
    path = []
  while (l <= h) {
    const mid = half ? Math.floor((l + h) / 2) : l,
      v = arr[mid]
    path.push(v)
    if (v === x) break
    if (!half || v < x) l = mid + 1
    else h = mid - 1
  }
  return path
}
const paths = [false, true].map((h) => searchRecord(ordered, 34, h))
function sortSteps() {
  let list = original.slice(),
    steps = [],
    count = 0
  for (let j = 1; j < list.length; j++) {
    let i = j
    while (i > 0) {
      count++
      if (list[i] >= list[i - 1]) break
      ;[list[i], list[i - 1]] = [list[i - 1], list[i]]
      i--
    }
    steps.push([list.join(' · '), count])
  }
  return steps
}
function costs(n, pre = true) {
  const l = searchRecord(original, 35, false).length * n,
    h = searchRecord(ordered, 35, true).length * n + (pre ? sortSteps().at(-1)[1] : 0)
  return [l, h, 2 * l, 2 * h + 7]
}
const tabs = (names) =>
  '<div class="tabs">' +
  names
    .map((n, i) =>
      choice('tab:' + i, n, s.view === i, '', false, (s.seen & (1 << i) ? icon('check') : '') + n),
    )
    .join('') +
  '</div>'
const stats = (...arr) =>
  '<div class="stats">' + arr.map((v) => '<div>' + v + '</div>').join('') + '</div>'
const strip = (items, sel = -1) =>
  '<div class="wire">' +
  items
    .map(
      ([k, n], i) =>
        '<div class="' + (sel === i ? 'lit' : '') + '">' + icon(k) + '<b>' + n + '</b></div>',
    )
    .join(icon('arrow-right')) +
  '</div>'
const ribbon = (label, n, max, color = 0) =>
  '<div class="ribbon c' +
  color +
  '"><b>' +
  label +
  '</b><span><i style="width:' +
  (100 * n) / max +
  '%"></i></span><strong>' +
  n +
  '</strong></div>'

const readings = [
    [71, 81],
    [111, 167],
    [170, 393],
    [145, 236],
  ],
  counts = readings.map(([north, south]) => north + south),
  names = ['Debinha', 'Debinha', 'Debinha', 'Debinha', 'Dedé', 'Helena'],
  rotation = ['Debinha', 'Dedé', 'Helena', 'Debinha', 'Debinha', 'Debinha']
function bikes(n = 1) {
  return (
    '<div class="cycle"><svg viewBox="0 0 340 98" aria-hidden="true"><path fill="#dbe4ff" d="M0 86V40H25V20H56V67H90V49H140V70H180V26H208V55H230V12H260V47H290V30H325V66H340V86Z"/><path stroke="#9caedb" stroke-width="3" d="M0 87H340"/>' +
    rep(
      Math.min(n, 3),
      (i) =>
        '<g transform="translate(' +
        (n === 1 ? 128 : 20 + i * 105) +
        ',0)" stroke="#202b53" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><g fill="#fff"><circle cx="15" cy="67" r="18"/><circle cx="70" cy="67" r="18"/></g><path fill="none" stroke="var(--col)" d="M15 67L31 43L58 43L40 67H15M40 67L28 35M70 67L55 30H65"/><path d="M21 35H35M38 72L45 62"/><circle cx="40" cy="67" r="3"/></g>',
    ) +
    '</svg></div>'
  )
}
function fees(n) {
  const [l, h, e, f] = costs(n)
  return (
    ribbon('Direta', l, Math.max(l, h), 0) +
    ribbon('Metades', h, Math.max(l, h), 1) +
    table(
      ['Método', 'Espaço extra', 'Energia*'],
      [
        ['Direta', '0', e],
        ['Metades', '7', f],
      ],
    ) +
    note('* Modelo · 2 unidades por comparação + 1 por posição extra reservada uma vez.')
  )
}
function walkLine(i) {
  const route = paths[i],
    n = s.walk[i],
    visited = route.slice(0, n)
  return (
    '<div class="walking"><b>' +
    (i ? 'Por metades' : 'Direta') +
    ' · ' +
    n +
    (n === 1 ? ' comparação' : ' comparações') +
    '</b><div class="tiles">' +
    ordered
      .map(
        (x) =>
          '<span class="' +
          (visited.at(-1) === x
            ? 'now'
            : visited.includes(x)
              ? 'past'
              : i === 1 && n > 0 && (x < 26 || (n === 2 && x !== 34))
                ? 'cut'
                : '') +
          '">' +
          x +
          '</span>',
      )
      .join('') +
    '</div>' +
    note(
      n === route.length
        ? '34 encontrado'
        : n
          ? i
            ? '26 é menor que 34. Siga à direita.'
            : 'Último teste · ' + visited.at(-1)
          : 'Nenhuma leitura',
      n === route.length ? 'result' : '',
    ) +
    '</div>'
  )
}
// Os desenhos das rodadas descritas no roteiro (`telas`, em `computacao-comum/rodadas.js`).
const listas = ['lineup', 'supply', 'field', 'vertical']
const criterios = [
  ['Rapidez', 10, 5],
  ['Teclado', 2, 9],
  ['Privacidade', 5, 8],
]
const achados = [
  'Mapa da cidade: 4 km',
  'Boletim 12: começou em junho',
  'Estudo Rota Viva: não existe',
  'Boletim 12: sem data para terminar',
]
const desenhos = {
  comentarios(s) {
    return (
      heading('smartphone', 'Dois apps de avisos') +
      table(
        ['', 'App A', 'App B'],
        s.won
          ? [
              ['Tempo para abrir', '2 s', '4 s'],
              ['Só com o teclado', 'não envia', 'envia'],
              ['Lista de contatos', 'pede', 'não pede'],
            ]
          : [['Comentários', '5', 'nenhum']],
      ) +
      note(
        s.won
          ? 'Os mesmos três testes, feitos nos dois apps.'
          : 'Cinco alunos usaram só o app A. Falta decidir o que medir nos dois.',
        s.won ? 'result' : '',
      )
    )
  },
  pesos(s) {
    const peso = (i) => (i === s.sel ? 3 : 1)
    const soma = (k) => criterios.reduce((n, c, i) => n + peso(i) * c[k], 0)
    return (
      heading('scale', 'Notas de 0 a 10') +
      table(
        ['Critério', 'Peso', 'App A', 'App B'],
        [
          ...criterios.map(([nome, a, b], i) => [nome, '× ' + peso(i), a, b]),
          ['<b>Soma</b>', '', '<b>' + soma(1) + '</b>', '<b>' + soma(2) + '</b>'],
        ],
        s.sel,
      ) +
      note('Soma = cada nota vezes o seu peso')
    )
  },
  conexao(s) {
    const [a, b] = s.won ? ['14 s', '6 s'] : ['?', '?']
    return (
      heading('clock', 'Tempo para abrir') +
      table(
        ['Onde', 'App A', 'App B'],
        [
          ['Laboratório · rápida', '2 s', '4 s'],
          ['Salas · fraca', a, b],
        ],
        s.won ? 1 : -1,
      ) +
      note(
        s.won ? 'Média de cinco medidas no mesmo celular.' : 'Nas salas, ninguém mediu ainda.',
        s.won ? 'result' : '',
      )
    )
  },
  fontes(s) {
    const { itens } = games[id].telas[r]
    return (
      heading('search-code', 'A frase e a fonte') +
      table(
        ['A IA escreveu', 'A equipe achou'],
        itens.map((t, i) => [t, achados[i]]),
        s.won ? -1 : s.sel,
      )
    )
  },
  sotaques(s) {
    return (
      heading('volume-2', 'Teste do programa de voz') +
      table(
        ['Sotaque', 'Testes', 'Acertos', ...(s.won ? ['Erros em 100'] : [])],
        [
          ['Capital', 100, 90, ...(s.won ? [10] : [])],
          ['Interior', 20, 14, ...(s.won ? [30] : [])],
        ],
        s.won ? 1 : -1,
      ) +
      note('Erros = testes − acertos')
    )
  },
  avisos(s) {
    return (
      heading('megaphone', 'Avisos sobre as ruas') +
      stats('<b>5.000</b> avisos por dia') +
      card('bot', 'O que a IA já viu', 'Os avisos do ano passado, separados por assunto.') +
      card(
        'user-round',
        'O que a equipe tem',
        'Pessoas que andam pela cidade e falam com os moradores.',
      )
    )
  },
}
function scene() {
  if (novas.tem(id)) return novas.cena()
  const m = mode(),
    [a, b] = s.picks,
    v = s.view,
    sel = s.marked,
    N = a < 0 ? bases[m] : a,
    h = heading,
    o = option
  switch (m) {
    case 0:
      return block(
        h('ticket', 'Estação do parque', 'Reserva') +
          bikes(3) +
          stats('Passe válido', '3 livres', 'Cor roxa') +
          note(
            sel.length
              ? 'Seu modelo · ' + sel.map((i) => ['passe', 'cor', 'estoque'][i]).join(' + ')
              : 'Selecione as entradas para o modelo de reserva.',
          ),
        checks(
          'Dados para decidir · ' + sel.length + ' de 2',
          ['Validade do passe', 'Cor da bicicleta', 'Bicicletas livres'],
          'vertical',
        ),
      )
    case 1:
      return block(showChecks(), order('Etapas da reserva'))
    case 2:
      return block(
        h('layers', 'Teste · uma bicicleta') +
          tabs(['Versão A', 'Versão B']) +
          table(
            ['Ação', 'Pedido 1', 'Pedido 2'],
            [
              ['Estoque lido', 1, v ? 0 : 1],
              ['Resposta', 'Sim', v ? 'Não' : 'Sim'],
            ],
          ) +
          note(v ? 'Baixa após cada reserva.' : 'Baixa ao fim do lote.'),
        o(0, 'Qual versão aprovar?', ['A', 'B']) +
          o(
            1,
            'Que regra aplicar?',
            ['Atualizar a cada reserva', 'Atualizar no fim do lote'],
            'vertical',
          ),
      )
    case 3:
      return block(
        h('search-code', 'Busca pelo 34', 'Mesma lista') + walkLine(0) + walkLine(1),
        group(
          'Avance uma comparação',
          paths
            .map((x, i) =>
              tool(
                'walk:' + i,
                i ? 'Metades' : 'Direta',
                'step-forward',
                '',
                s.walk[i] >= x.length,
              ),
            )
            .join(''),
        ) +
          o(0, 'Quem leu menos códigos?', ['Direta', 'Metades', 'Empate']) +
          note('Direta lê em sequência. Metades testa o meio e descarta um lado.'),
      )
    case 4:
      return block(
        searchCard(a),
        o(
          0,
          'Como tratar a ordenação?',
          ['Somar 15 à busca por metades', 'Ignorar a preparação'],
          'vertical',
        ) + o(1, 'Menor custo total', ['Direta', 'Metades']),
      )
    case 5:
      return block(
        h('chart-no-axes-column', 'Comparações totais', 'Código 35') + fees(N),
        number(0, 'Consultas ao 35', 1, 8, '', 1) +
          o(
            1,
            'E a cópia ordenada?',
            ['Nunca exige revisão', 'Ocupa espaço e requer revisão'],
            'vertical',
          ) +
          note('Direta · 7 por busca. Metades · 15 + 3 por busca.'),
      )
    case 6:
      return block(walkOrder(), order('Do aparelho ao serviço'))
    case 7: {
      const net = flow(90, a === 0 ? 240 : 120, a === 1 ? 2 : 1)
      return block(
        h('network', 'Capacidade por segundo') +
          net.diagram +
          note('Roteador · 120 por segundo. Cada servidor · 50 por segundo.'),
        o(
          0,
          'Escolha um reforço',
          ['Duplicar o roteador', 'Ligar outro servidor', 'Adicionar um ponto Wi-Fi'],
          'vertical',
        ),
      )
    }
    case 8:
      return block(
        h('wifi-off', 'Quatro conexões', 'Nomes novos') +
          table(
            ['Teste', 'DNS', 'Mapa'],
            [1, 2, 3, 4].map((t) => [
              t,
              t === 3 ? (a === 2 ? 'Reserva' : 'Falha') : 'OK',
              t === 3 && a !== 2 ? 'Fora' : 'OK',
            ]),
          ) +
          note('Disponibilidade observada · ' + (a === 2 ? '100%' : '75%')),
        o(0, 'Adicionar uma reserva', ['Roteador', 'Servidor do mapa', 'Serviço DNS'], 'vertical'),
      )
    case 9:
      return block(
        h('sparkles', 'Exemplos do modelo') +
          checks(
            'Selecione os casos de terra',
            ['Terra · trilha', 'Terra · urbana', 'Asfalto · urbana', 'Terra · trilha'],
            'grid2',
          ) +
          stats(
            'Urbanas · ' + sel.filter((i) => i === 1 || i === 2).length,
            'Trilha · ' + sel.filter((i) => i === 0 || i === 3).length,
          ),
        o(0, 'Previsão para terra', ['Urbana', 'Trilha', 'Empate']) +
          note('O modelo conta os exemplos de cada classe no mesmo piso. A maioria decide.'),
      )
    case 10:
      return block(
        h('sparkles', 'Treino · terra') +
          bikes() +
          ribbon('Urbana', N + 1, 5, 1) +
          ribbon('Trilha', 2, 5, 0) +
          note('Resultado · ' + (N === 1 ? 'revisão humana' : N > 1 ? 'urbana' : 'trilha')),
        number(0, 'Novas urbanas em terra', 0, 4) +
          note(
            N === 1
              ? 'Empate · nenhuma classe tem maioria.'
              : 'Cada novo registro conta como um voto urbano.',
          ),
      )
    case 11:
      return block(
        h('sparkles', 'Nos exemplos: “A ponte está…”') +
          ribbon('aberta', 6, 9, 1) +
          ribbon('fechada', 3, 9, 0) +
          tool(
            'tab:1',
            v ? 'Hoje a ponte está fechada para obra' : 'Abrir o aviso de hoje',
            'triangle-alert',
            'wide',
            !!v,
          ),
        o(0, 'A IA escreve', ['fechada', 'aberta', 'nada, ela não sabe']) +
          o(
            1,
            'Antes de publicar',
            [
              'Perguntar à IA se ela tem certeza',
              'Conferir no aviso e corrigir a frase',
              'Nada, a frase está bem escrita',
            ],
            'vertical',
          ),
      )
    case 12:
      return block(
        h('library-big', 'Ponte Fremont · Seattle') +
          (a === 1
            ? card(
                'message-square-text',
                'Enquete de opinião',
                'Sem medição por hora. Troque a fonte.',
              )
            : card(
                'file-text',
                'Contador da prefeitura',
                '02/10/2012 · 15 h a 18 h · hora local',
              )) +
          (s.tried
            ? table(
                ['Hora', 'Norte', 'Sul', 'Total'],
                counts.map((n, i) => [15 + i, readings[i][0], readings[i][1], n]),
              )
            : note(
                a === 1
                  ? 'Pergunta · você costuma passar pela ponte?'
                  : 'Recorte offline · quatro horários, uma medição por hora.',
              )) +
          '<button type="button" class="source" data-go="fonte">Fonte do contador oficial ' +
          icon('external-link') +
          '</button>',
        o(0, 'Fonte para importar', ['Contador oficial', 'Enquete local']) +
          tool(
            'import',
            s.tried ? 'Tabela importada' : 'Importar recorte',
            'arrow-down-to-line',
            'wide',
            s.tried > 0,
          ) +
          o(1, 'Coluna do gráfico', ['Norte', 'Sul', 'Total']),
      )
    case 13: {
      const vals = [...counts.slice(0, 3), ...counts.slice(2)]
      return block(
        h('filter', 'Cópia de treino', 'Passagens') +
          checks(
            'Marque a linha a retirar',
            vals.map(
              (n, i) =>
                ['A', 'B', 'C', 'D', 'E'][i] + ' · ' + [15, 16, 17, 17, 18][i] + ' h · ' + n,
            ),
            'grid2',
          ),
        card(
          'layers',
          'Soma após limpeza',
          vals.reduce((v, x, i) => v + (sel.includes(i) ? 0 : x), 0).toLocaleString('pt-BR') +
            ' passagens',
        ) + note('Mesma ponte e mesmo dia. Uma medição por hora.'),
      )
    }
    case 14:
      return block(
        h('chart-no-axes-column', 'Passagens por hora') +
          curve(a) +
          note('Seattle · ponte Fremont · 02/10/2012'),
        o(
          1,
          'Legenda para o boletim',
          [
            '563 pessoas diferentes',
            'Pico do recorte · 563 passagens',
            'Sempre há um pico às 17 h',
          ],
          'vertical',
        ),
      )
    default:
      return social(m, a, b, v)
  }
}
const cases = [
  ['Passe vencido', false, 1],
  ['Sem bicicleta', true, 0],
  ['Retirada válida', true, 1],
]
function bench(index, list = s.list) {
  const [name, valid, start] = cases[index]
  let stop = false,
    qty = start,
    denied = false,
    changed = false
  const steps = list.map((op) => {
    let action = 'Ignorada'
    if (!stop) {
      if (op === 2) {
        stop = !valid
        action = valid ? 'Válido' : 'Interromper'
      }
      if (op === 0) {
        stop = qty <= 0
        denied = !valid
        action = stop ? 'Sem saldo' : 'Disponível'
      }
      if (op === 1) {
        qty--
        changed = true
        action = 'Baixa'
      }
    }
    return [sequences[1][op], action, qty]
  })
  const expected = start - Number(valid && start > 0),
    ok = !denied && expected === qty && changed === (valid && start > 0)
  const text = denied
    ? 'O estoque foi consultado com o passe vencido.'
    : qty < 0
      ? 'Uma baixa sem bicicleta deixou o saldo negativo.'
      : qty !== expected
        ? 'A baixa aconteceu sem autorização.'
        : changed
          ? 'Uma unidade emprestada.'
          : 'Empréstimo interrompido antes da baixa.'
  return { name, start, qty, steps, ok, text }
}
function showChecks() {
  const num = s.step
  const tests = cases.map((_, i) => bench(i))
  const result = tests.slice(0, num).find((x) => !x.ok)
  return (
    heading('workflow', 'Bancada de testes', num + ' / 3') +
    table(
      ['Cenário', 'Antes', 'Depois', 'Teste'],
      tests.map(({ name, start, qty, ok }, i) => [
        name,
        start,
        i >= num ? '—' : qty,
        i >= num ? '…' : ok ? '<b class="ok">Passou</b>' : '<b class="no">Falhou</b>',
      ]),
      busy ? num - 1 : -1,
    ) +
    note(
      result
        ? result.text
        : num === 3
          ? 'Os três cenários passaram.'
          : 'Só o terceiro caso deve reduzir o estoque.',
      result ? 'warning' : num === 3 ? 'result' : '',
    )
  )
}
function walkOrder() {
  const steps = trace(),
    i = s.step - 1
  const names = ['HTTPS', 'Roteador', 'DNS'],
    ics = ['shield-check', 'router', 'search-code']
  const selected = s.list.map((j) => [ics[j], names[j]])
  while (selected.length < 3) selected.push(['circle-help', '…'])
  return (
    heading('router', 'Caminho do pedido') +
    strip(selected, i) +
    note(
      s.step ? steps[i][1] : 'O DNS localiza o serviço pelo nome. O HTTPS protege a comunicação.',
      s.step && s.list.slice(0, s.step).some((x, j) => x !== answers[6][j]) ? 'warning' : '',
    )
  )
}
function flow(raw, capacity, servers) {
  const router = Math.min(raw, capacity),
    served = Math.min(router, servers * 50)
  return {
    served,
    diagram:
      strip(
        [
          ['smartphone', raw + ' pedidos'],
          ['router', capacity + ' vagas'],
          ['monitor', servers * 50 + ' vagas'],
        ],
        servers * 50 < capacity ? 2 : 1,
      ) +
      ribbon('Atendidos', served, raw, 1) +
      ribbon('Em espera', raw - served, raw, 0),
  }
}
function tokens(arr, muted = false) {
  return (
    '<div class="tiles ' +
    (muted ? 'soft' : '') +
    '">' +
    arr.map((x) => '<span>' + x + '</span>').join('') +
    '</div>'
  )
}
function searchCard(a) {
  const prep = sortSteps().at(-1)[1],
    l = searchRecord(original, 35, false).length,
    h = searchRecord(ordered, 35, true).length
  return (
    heading('list-ordered', 'Buscar o 35', 'Código ausente') +
    tokens(original) +
    (a === 0 ? tokens(ordered, true) : '') +
    table(
      ['Comparações', 'Direta', 'Metades'],
      [
        ['Preparar', 0, prep],
        ['Consultar', l, h],
        ['Total do seu plano', a < 0 ? '?' : l, a < 0 ? '?' : a === 0 ? prep + h : h],
      ],
    ) +
    note(
      a === 1
        ? 'Seu cálculo deixou de fora a criação da cópia.'
        : a === 0
          ? 'A cópia ordenada fica disponível para novas buscas.'
          : 'O método por metades precisa de uma cópia em ordem.',
      a === 1 ? 'warning' : '',
    )
  )
}
function measure(query, n, updates) {
  const left = searchRecord(original, query, false),
    right = searchRecord(ordered, query, true)
  const runs = updates ? n : 1,
    prep = runs * sortSteps().at(-1)[1]
  const d = n * left.length,
    half = prep + n * right.length
  return { left, right, prep, d, half, dl: d * 2, hl: half * 2 + 7, found: left.at(-1) === query }
}
function searchLab(x) {
  const { q: n, query, updates } = x,
    calc = measure(query, n, updates)
  const { left, right, d, half, dl, hl, found, prep } = calc
  const shorter = (l, r) => (l === r ? 'empate' : l < r ? 'direta' : 'metades')
  x.outcome =
    'Código ' +
    query +
    ' · ' +
    (found ? 'encontrado' : 'ausente') +
    ' · ' +
    n +
    (n === 1 ? ' consulta · ' : ' consultas · ') +
    (updates ? 'recriar a cada busca' : 'cópia estável') +
    ' · Direta e metades · ' +
    d +
    ' e ' +
    half +
    ' comparações · ' +
    dl +
    ' e ' +
    hl +
    ' unidades de energia.'
  return (
    group(
      'Código procurado',
      [30, 26, 35].map((q) => choice('query:' + q, String(q), q === query)).join(''),
    ) +
    group(
      'Cópia ordenada',
      choice('rebuild:0', 'Manter', !updates) +
        choice('rebuild:1', 'Refazer a cada busca', updates),
    ) +
    '<b class="labstatus">' +
    (found ? 'Código ' + query + ' encontrado' : 'Código ' + query + ' ausente') +
    ' · percurso de uma busca</b>' +
    '<div class="paths"><b>Direta</b><span>' +
    left.join(' → ') +
    '</span><b>Metades</b><span>' +
    right.join(' → ') +
    '</span></div>' +
    table(
      ['Método', 'Preparar', 'Buscar', 'Total', 'Energia'],
      [
        ['Direta', 0, d, d, dl],
        ['Metades', prep, half - prep, half, hl],
      ],
    ) +
    '<div role="status">' +
    note('Menos comparações · ' + shorter(d, half) + '. Menos energia · ' + shorter(dl, hl) + '.') +
    '</div>' +
    '<small>Energia simulada · 2 por comparação + 7 pela reserva de memória. Refazer a cópia repete a ordenação no mesmo espaço.</small>'
  )
}

function curve(a) {
  return (
    '<div class="plot">' +
    counts
      .map((n, i) =>
        choice(
          'pick:0:' + i,
          15 + i + ' horas · ' + n + ' passagens',
          a === i,
          'column',
          false,
          '<span style="height:' +
            n / 6.5 +
            '%"><b>' +
            n +
            '</b></span><small>' +
            (15 + i) +
            ' h</small>',
        ),
      )
      .join('') +
    '</div>'
  )
}
const post = (name, content) =>
  '<div class="mail"><i>' +
  name.charAt(0) +
  '</i><div><b>' +
  name +
  '</b><p>' +
  content +
  '</p></div></div>'
const receipt = (items) =>
  '<div class="receipt">' +
  items.map((x) => '<div>' + icon(x[0]) + '<b>' + x[1] + '</b></div>').join('') +
  '</div>'
const feed = (arr, pick) =>
  '<div class="feed">' +
  arr
    .map((n, i) =>
      pick
        ? choice(
            'mark:' + i,
            i + 1 + ' · ' + n,
            s.marked.includes(i),
            '',
            false,
            '<i class="avatar' + n[0] + '">' + n[0] + '</i>' + n,
          )
        : '<div><i class="avatar' + n[0] + '">' + n[0] + '</i>' + n + '</div>',
    )
    .join('') +
  '</div>'
const headlines = ['Obra na rota Sul', 'Desvio no Sul']
function social(m, a, b, v) {
  const o = option,
    h = heading,
    t = s.tried
  switch (m) {
    case 15:
    case 17: {
      const first = m === 15,
        active = !first && a === 1
      return block(
        h('mouse-pointer-click', first ? 'Portal de estudos' : 'Passeio de domingo') +
          '<div class="demo">' +
          ['Ajuda', 'Ver rota', first ? 'Enviar' : 'Reservar']
            .map((l, i) =>
              i === 2 && !first
                ? btn('tap', 'Reservar por toque', l, v === 2 ? 'lit' : '')
                : '<span class="' + (v === i ? 'lit' : '') + '">' + l + '</span>',
            )
            .join('') +
          '</div>' +
          group(
            'Teclado simulado',
            tool('nextFocus', 'Avançar foco', 'arrow-right') + tool('activate', 'Ativar', 'check'),
          ) +
          note(
            first
              ? (s.cycled
                  ? 'Ajuda → Ver rota → Ajuda'
                  : v === 1
                    ? 'Ajuda → Ver rota'
                    : 'Foco em Ajuda') + (s.flash ? ' · ' + s.flash : '')
              : s.flash || 'Contorno roxo · posição do foco',
          ),
        first
          ? o(
              0,
              'Barreira observada',
              ['Texto pouco legível', 'O foco pula Enviar', 'A página está sem rede'],
              'vertical',
            )
          : o(0, 'Ordem de foco', ['Pular reserva', 'Incluir reserva']) +
              stats(t & 1 ? 'Teclado ✓' : 'Falta teclado', t & 2 ? 'Botão ✓' : 'Falta botão') +
              note(
                active
                  ? 'Avance até Reservar e use Ativar. Teste também o botão Reservar.'
                  : 'Inclua a reserva antes de testar os dois caminhos.',
              ),
      )
    }
    case 16:
      return block(
        h('smartphone', 'Vistoria · prévia') +
          '<div class="target">' +
          btn(
            'saveDemo',
            b === 0 ? 'Salvar vistoria' : 'OK',
            b === 0 ? 'Salvar vistoria' : 'OK',
            'sampleBtn',
            false,
            'style="height:' + ([24, 32, 48][a] || 24) + 'px"',
          ) +
          '</div>' +
          note(
            s.sample
              ? 'Teste local · vistoria salva em um toque.'
              : 'Antes · OK com 24 px. Teste o botão acima.',
          ),
        o(0, 'Altura do botão', ['24 px', '32 px', '48 px']) +
          o(1, 'Texto do botão', ['Salvar vistoria', 'OK']),
      )
    case 18: {
      const who = s.audience || 0,
        can = a === 0 || who === 0
      const effect =
        a < 0 || b < 0
          ? 'Escolha o acesso e o papel para testar.'
          : !can
            ? 'Sem convite · entrada bloqueada.'
            : who
              ? 'Sem convite · consegue ler o mapa.'
              : [
                  'Debinha altera o arquivo original.',
                  'Debinha sugere sem alterar o original.',
                  'Debinha lê, mas não pode sugerir.',
                ][b]
      return block(
        h('network', 'Teste de acesso', 'Sala simulada') +
          strip([
            ['user-round', 'Você'],
            [a === 1 ? 'lock-keyhole' : 'users', 'Sala'],
            ['messages-square', who ? 'Visitante' : 'Debinha'],
          ]) +
          group(
            'Testar como',
            choice('audience:0', 'Debinha', !who) + choice('audience:1', 'Visitante', !!who),
          ) +
          note(effect),
        o(0, 'Acesso à sala', ['Link aberto', 'Convite']) +
          o(1, 'Papel de Debinha', ['Editar', 'Comentar', 'Ler']),
      )
    }
    case 19:
      return block(
        h('image', 'Mapa · versão 1') +
          tool(
            'tab:1',
            v ? 'Sugestão recebida' : 'Abrir revisão de Debinha',
            'messages-square',
            'wide',
            !!v,
          ) +
          (v
            ? post(
                'Debinha · revisão simulada',
                'A foto é de Helena. Posso incluir a lista de telefones?',
              )
            : note('Há uma sugestão para revisar.')) +
          note(
            'Prévia · ' +
              (a === 0 ? 'Foto de Helena' : a === 1 ? 'Foto sem crédito' : 'crédito a definir') +
              ' · ' +
              (b === 1 ? 'sem contatos' : b === 0 ? 'com telefones' : 'contatos a definir'),
          ),
        o(0, 'Foto com atribuição', ['Creditar Helena', 'Sem crédito']) +
          o(1, 'Lista de telefones', ['Anexar', 'Omitir']),
      )
    case 20:
      return block(
        h('lock-keyhole', 'Sala · fim do prazo') +
          table(
            ['Perfil', 'Permissão atual'],
            [
              ['Equipe', 'Edição'],
              ['Debinha', ['Sem acesso', 'Edição'][a] || 'Comentário'],
            ],
          ) +
          note('Histórico · ' + (b === 0 ? 'excluído' : 'versão 1 e revisão de Debinha')),
        o(0, 'Acesso de Debinha', ['Retirar', 'Trocar por edição', 'Deixar assim']) +
          o(1, 'Comentários dela', ['Apagar', 'Preservar']),
      )
    case 21:
      return block(
        h('newspaper', 'Painel da rota') +
          tabs(['Repasse', 'Estação']) +
          (v
            ? post(
                'Estação Sul · hoje, 9 h',
                'Obra no trecho Sul até as 18 h. Desvio sinalizado pela praça.',
              )
            : post('Sem autoria · ontem', '“A rede toda vai fechar.” Recebido 820 vezes.')) +
          note(v ? 'Boletim 12 · assinatura verificada' : 'Sem data da obra ou fonte original.'),
        o(0, 'Fonte a usar', ['Repasse', 'Estação']) +
          o(1, 'O que está confirmado?', ['Obra no Sul', 'Rede fechada']),
      )
    case 22: {
      const format = s.format || 0
      return block(
        h('megaphone', s.won ? 'Mural simulado · 9 h' : 'Prévia do aviso') +
          group(
            'Escolha o título',
            choice('format:0', 'Obra na rota Sul', !format) +
              choice('format:1', 'Desvio no Sul', !!format),
          ) +
          post(
            headlines[format],
            a === 0
              ? 'Siga pela praça. Fonte · boletim 12.'
              : a === 1
                ? 'Siga pela ponte. Fonte · boletim 12.'
                : 'Escolha o desvio para compor o aviso.',
          ) +
          note(
            s.won
              ? 'Publicado para 18 inscritos.'
              : s.feedback
                ? 'Rascunho retido. Ninguém recebeu.'
                : b === 0
                  ? 'Público · acesso sem limite'
                  : b === 1
                    ? 'Privado · 18 inscritos'
                    : 'Selecione o canal.',
          ),
        o(0, 'Desvio', ['Praça', 'Ponte']) +
          o(1, 'Canal de publicação', ['Mural aberto', 'Grupo Sul']) +
          note('Boletim 12 · obra no Sul. Desvio pela praça.'),
      )
    }
    case 23:
      return block(
        h('refresh-cw', 'Boletim 13 · 16 h') +
          note('A obra terminou. A passagem está livre.') +
          post('9 h · ' + headlines[data.format === 1 ? 1 : 0], 'Siga pela praça · 18 inscritos') +
          post(
            '16 h · ' + (s.won ? 'Publicado' : 'Prévia'),
            a === 1 ? 'Correção · trecho Sul reaberto.' : 'Mural ainda indica o desvio.',
          ) +
          ribbon(s.won ? 'Avisados' : 'Alcance', b === 0 ? 18 : 0, 18, 2),
        o(0, 'Texto no mural', ['Manter', 'Corrigir']) +
          o(1, 'Alerta de correção', ['Grupo Sul', 'Sem alerta']),
      )
    case 24:
      return block(
        h('messages-square', 'Mural · ordem de chegada') +
          feed(names, true) +
          note(s.marked.length + ' de 6 mensagens selecionadas.'),
        o(0, 'Quantas pessoas falaram?', ['2', '3', '6']) +
          note('Marque os cartões de quem publicou mais vezes.'),
      )
    case 25: {
      const order = (v ? rotation : names).slice(0, 4)
      return block(
        h('users', 'Primeiras quatro posições') +
          tabs(['Chegada', 'Rodízio']) +
          feed(order, false) +
          note(
            v
              ? 'Cada autor tem uma vez antes da repetição.'
              : 'As mensagens entram pela hora do envio.',
          ),
        o(0, 'Mais vozes nas quatro posições', ['Chegada', 'Rodízio']) +
          o(1, 'Quantas vozes na melhor regra?', ['1', '2', '3', '4']),
      )
    }
    case 26:
      return block(
        h('map-pinned', 'Participação por bairro') +
          ribbon('Centro', 12, 12, 2) +
          ribbon('Sul', 8, 12, 1) +
          ribbon('Norte', 0, 12, 0) +
          note('Pessoas que contribuíram · conexão instável no Norte.'),
        o(0, 'Novo canal', ['Ponto presencial', 'Outra sala online']) +
          o(1, 'Indicador de inclusão', ['Cliques totais', 'Participantes do Norte'], 'vertical'),
      )
    case 27:
      return block(
        h('message-square-text', 'Fórum de trajetos') +
          post(
            'Júlio · perfil simulado',
            'Nesse horário tenho um compromisso da minha tradição familiar. Posso participar de outro jeito?',
          ) +
          post(
            'Sua resposta',
            [
              a === 1 ? 'Obrigado por avisar.' : a === 0 ? 'Explique sua tradição.' : '…',
              b === 0
                ? 'Pode enviar sua ideia antes?'
                : b === 1
                  ? 'Depois mandamos a gravação.'
                  : '',
            ].join(' '),
          ),
        o(0, 'Como começar?', ['Pedir detalhes', 'Agradecer']) +
          o(1, 'Como continuar?', ['Aceitar ideia antes', 'Mandar a gravação depois'], 'vertical'),
      )
    case 28:
      return block(
        h('shield-alert', 'Fórum · mensagem 42') +
          card(
            'eye',
            a === 1 ? 'Oculta para você' : 'Conteúdo encoberto',
            'Alerta de ofensa pessoal. A mensagem não será reproduzida.',
          ) +
          tool('tab:1', v ? 'Menu aberto' : 'Opções da mensagem', 'shield-check', 'wide', !!v),
        v
          ? o(0, 'Na sua tela', ['Manter', 'Ocultar']) +
              o(1, 'Encaminhar o caso', ['Ao grupo', 'Denunciar à moderação'], 'vertical')
          : note(
              'Abra as opções da mensagem sinalizada. Nada é enviado para fora desta simulação.',
            ),
      )
    case 29:
      return block(
        h('heart-handshake', s.won ? 'Relato concluído' : 'Revisar relato', 'Simulação') +
          receipt([
            [
              'shield-check',
              a === 0
                ? 'Relato · mensagem 42'
                : a === 1
                  ? 'Relato · conversa inteira'
                  : 'Escolha a evidência',
            ],
            [
              'users',
              b === 0 ? 'Apoio público' : b === 1 ? 'Apoio em particular' : 'Defina o alcance',
            ],
          ]) +
          note(
            s.won
              ? 'Moderação avisada · apoio privado entregue.'
              : s.feedback
                ? 'Revise a prévia. Nada foi enviado.'
                : 'A equipe localiza a mensagem pelo número.',
          ),
        o(0, 'Evidência mínima', ['Número da mensagem', 'Foto da conversa inteira']) +
          o(
            1,
            'Apoio à pessoa',
            ['Defender em público', 'Oferecer ajuda em particular'],
            'vertical',
          ),
      )
  }
}
function trace() {
  const m = mode(),
    [a] = s.picks
  if (m === 1)
    return cases.map((_, i) => {
      const out = bench(i)
      return [
        out.name + ' · ' + (out.ok ? 'passou' : 'falhou'),
        out.text,
        table(['Etapa', 'Efeito', 'Saldo'], out.steps),
      ]
    })
  if (m === 2)
    return [
      ['Versão A', 'Os dois pedidos leem 1 antes de atualizar. Duas confirmações.'],
      ['Versão B', 'O primeiro lê 1 e baixa para 0. O segundo lê 0 e para.'],
    ]
  if (m === 3)
    return paths.map((p, i) => [
      i ? 'Metades' : 'Direta',
      p.join(' → ') + ' · ' + p.length + ' comparações',
    ])
  if (m === 4 || m === 5) {
    const [l, h, e, f] = costs(m === 4 ? 1 : a)
    return [
      [
        'Preparar a cópia',
        'Ordenação por inserção. Cada linha mostra a lista após inserir um código e a contagem acumulada.',
        table(['Lista', 'Testes'], sortSteps()),
      ],
      [
        'Procurar o 35',
        'Direta · ' + original.join(' → ') + '. Metades · 26 → 34 → 38. Ambas informam ausência.',
      ],
      [
        'Comparar totais',
        l +
          ' comparações na direta e ' +
          h +
          ' por metades. Energia estimada de ' +
          e +
          ' e ' +
          f +
          ' unidades, respectivamente.',
      ],
    ]
  }
  if (m === 6)
    return s.list.map((k, i) => [
      sequences[6][k],
      s.list.slice(0, i + 1).every((x, j) => answers[m][j] === x)
        ? [
            'Acesso à rede estabelecido.',
            'Endereço do serviço encontrado.',
            'Mapa recebido com conexão protegida.',
          ][i]
        : 'Sequência interrompida. Uma dependência ainda não estava disponível.',
    ])
  if (m === 7)
    return [
      ['Entrada', '90 pedidos chegam ao roteador.'],
      [
        'Limite dos servidores',
        a === 1
          ? '100 vagas de atendimento. Sobram 10.'
          : '50 vagas de atendimento. Ficam 40 pedidos sem atendimento.',
      ],
    ]
  if (m === 8)
    return [
      ['Teste 3', 'O DNS principal saiu do ar.'],
      [
        'Resposta',
        a === 2 ? 'A reserva encontrou o endereço.' : 'O celular não conseguiu resolver o nome.',
      ],
    ]
  if (m === 10)
    return [
      ['Antes', 'Trilha · 2. Urbana · 1.'],
      ['Depois', 'Trilha · 2. Urbana · ' + (1 + a) + '. A regra usa a classe mais frequente.'],
    ]
  if (m === 13)
    return [
      ['Arquivo', '15 h, 16 h, 17 h, 18 h. Uma linha por hora.'],
      [
        'Verificação',
        'A cópia de treino repetiu as 17 h. As outras três medições precisam ser mantidas.',
      ],
    ]
  return [
    ['Chegada', 'Debinha, Debinha, Debinha e Debinha. Uma voz.'],
    ['Rodízio', 'Debinha, Dedé, Helena e Debinha. Três vozes.'],
  ]
}
function feedback() {
  const [a, b] = s.picks
  switch (mode()) {
    case 0:
      if (s.marked.includes(2)) return why[0][1]
      break
    case 2:
      if (a === 1) return why[2][1]
      break
    case 3:
      if (a === 2) return why[3][1]
      break
    case 6:
      if (s.list[0] === 2) return why[6][1]
      break
    case 7:
      if (a === 2) return why[7][1]
      break
    case 11:
      return why[11][a === 1 ? 1 : 0]
    case 12:
      if (a === 1) return why[12][1]
      break
    case 14:
      if (a !== 2) return why[14][1]
      break
    case 16:
      if (a === 2) return why[16][2]
      if (b === 0) return why[16][1]
      break
    case 19:
      if (a === 1) return why[19][1]
      break
    case 20:
      if (a === 0) return why[20][1]
      break
    case 21:
      if (a === 0) return why[21][1]
      break
    case 23:
      if (a === 1) return why[23][1]
      break
    case 25:
      if (a === 1) return why[25][1]
      break
    case 26:
      if (a === 0) return why[26][1]
      break
    case 27:
      if (a === 1) return why[27][1]
      break
    case 29:
      if (a === 0) return why[29][1]
      break
    case 1:
      if (s.list[0] === 0) return why[1][1]
      break
    case 4:
      if (a === 0) return why[4][1]
      break
    case 5:
      if (a === 4) return why[5][1]
      if (a > 4) return why[5][2]
      break
    case 9:
      if (!s.marked.includes(2)) return why[9][1]
      break
    case 10:
      if (a > 2) return why[10][1]
      break
    case 18:
      if (a === 0) return why[18][1]
      break
    case 22:
      if (a === 0) return why[22][1]
      break
    case 24:
      if (s.marked.includes(4) || s.marked.includes(5)) return why[24][1]
      break
    case 28:
      if (b === 1) return why[28][1]
      break
  }
  return row()[4]
}
function describe() {
  if (novas.tem(id)) return row()[0] + ' · ' + novas.descrever()
  const m = mode()
  let v = sequences[m]
    ? s.list.map((k) => sequences[m][k]).join(' → ')
    : [...root.querySelectorAll('.arena button.on,.arena output')]
        .map((x) => x.getAttribute('aria-label') || x.textContent)
        .join(' / ')
  if (m === 5 || m === 4) v += ' / ' + trace().at(-1)[1]
  if (m === 3) v += ' / ' + paths.map((p) => p.join(' → ')).join(' e ')
  if (m === 1) v += ' / ' + cases.map((_, i) => bench(i).name + ' · ' + bench(i).text).join(' / ')
  if (m === 15) v += ' / Ajuda → Ver rota → Ajuda. Enviar ficou fora da ordem.'
  if (m === 17) v += ' / Testes pelo botão e pelo teclado concluídos.'
  if (m === 22 || m === 23)
    v += ' / ' + (correct() ? 'Registrado no mural simulado' : 'Prévia, sem envio')
  if ([7, 8, 10, 13, 14, 16, 18, 19, 20, 22, 23, 25, 27, 28, 29].includes(m))
    v += ' / ' + root.querySelector('.board').innerText.replaceAll('\n', ' ')
  return row()[0] + ' · ' + v
}
function check() {
  if (novas.tem(id)) return novas.conferir()
  const done = () => (correct() ? win() : fail())
  if ([1, 6].includes(mode())) animate((i) => (s.step = i + 1), 3, done, 560)
  else done()
}
function showTrace() {
  const steps = trace(),
    i = studio.index,
    [label, body, extra] = steps[i]
  return (
    '<small>' +
    games[id].title +
    '</small><h2>Passo a passo</h2><div class="trace" aria-live="polite">' +
    heading('list-ordered', label) +
    note(body) +
    (extra || '') +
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
function downloadName() {
  return 'Baixar gráfico'
}
function posterSVG() {
  const head = data.headline?.trim() || 'Passagens na ponte Fremont'
  const words =
    (data.answers[4] || '')
      .trim()
      .replace(/\s+/g, ' ')
      .replace(/\p{Cc}/gu, '')
      .match(/.{1,57}(?:\s|$)|.{1,57}/gu) || []
  const h = 805 + words.length * 32
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="' +
    h +
    '" viewBox="0 0 1100 ' +
    h +
    '"><rect width="1100" height="' +
    h +
    '" fill="#fff"/><g fill="#172846" font-family="Arial,sans-serif"><text x="64" y="70" fill="#007860" font-size="24" font-weight="bold">CIDADE EM MOVIMENTO   /   MOBILIDADE</text><text x="64" y="139" font-size="' +
    Math.min(48, Math.floor(960 / head.length)) +
    '" font-weight="bold">' +
    esc(head) +
    '</text><text x="64" y="192" font-size="25">Passagens por hora · Seattle · 02/10/2012 · hora local</text>' +
    counts
      .map(
        (v, i) =>
          '<g transform="translate(' +
          (100 + i * 240) +
          ' 0)"><rect y="' +
          (540 - v * 0.51) +
          '" height="' +
          v * 0.51 +
          '" width="156" rx="10" fill="' +
          (i === 2 ? '#6739cf' : '#00795b') +
          '"/><g text-anchor="middle" font-weight="bold" font-size="28"><text x="78" y="' +
          (526 - v * 0.51) +
          '">' +
          v +
          '</text><text x="78" y="580">' +
          (15 + i) +
          ' h</text></g></g>',
      )
      .join('') +
    '<path d="M65 540H1030" stroke="#152745" stroke-width="3"/><text x="64" y="650" font-size="25" font-weight="bold">1.374 passagens nos dois sentidos. Uma pessoa pode passar mais de uma vez.</text><text x="64" y="696" font-size="21">Uma linha por hora após remover a cópia de treino das 17 h. Recorte de um único dia.</text><text x="64" y="737" font-size="20">Fonte · Seattle DOT · Fremont Bridge Bicycle Counter · data.seattle.gov/d/65db-xm6k</text>' +
    words
      .map(
        (s, i) =>
          '<text x="64" y="' +
          (788 + i * 32) +
          '" font-size="22" textLength="' +
          Math.min(935, s.length * 12) +
          '" lengthAdjust="spacingAndGlyphs">' +
          esc(s) +
          '</text>',
      )
      .join('') +
    '</g></svg>'
  )
}
function updatePreview() {
  const el = modal.querySelector('.previewArt')
  if (el) el.innerHTML = posterSVG()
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
function csvFile() {
  port.postMessage({ type: 'csv' })
}
const labNames = [
  'Estoque disponível',
  'Custo das buscas',
  'Limite da rede',
  'Treino do modelo',
  'Janela de observação',
  'Área de toque',
  'Rede de convites',
  'Alcance da correção',
  'Rodízio de mensagens',
  'Canal de apoio',
]
const labConfig = [
  ['Bicicletas', 0, 3, 1, 'Chegam três pedidos com passe válido. Quantos podem ser atendidos?'],
  [
    'Consultas na mesma lista',
    1,
    10,
    1,
    'Quando vale a pena ordenar a lista? Compare as duas buscas.',
  ],
  [
    'Servidores ativos',
    0,
    5,
    1,
    'Chegam 180 pedidos por segundo. Quando o roteador de 120 passa a limitar o serviço?',
  ],
  [
    'Exemplos urbanos em terra',
    0,
    6,
    1,
    'Deixe dois exemplos de trilha fixos. O que muda na previsão?',
  ],
  ['Horas a partir das 15 h', 1, 4, 2, 'Como muda o pico ao ampliar a janela de observação?'],
  [
    'Lado do alvo · pixels',
    24,
    60,
    40,
    'O alvo é quadrado. Como muda a área quando você dobra o lado?',
  ],
  [
    'Repasses do convite',
    0,
    6,
    1,
    'Cada repasse vai a uma nova pessoa. O que acontece com um convite nominal?',
  ],
  [
    'Inscritos que viram a correção',
    0,
    18,
    10,
    'O grupo tem 18 inscritos. Quantos ainda precisam ser alcançados?',
  ],
  [
    'Vagas na primeira tela',
    1,
    6,
    3,
    'Como a janela muda a quantidade de autores visíveis com as mesmas mensagens?',
  ],
  [
    'Pessoas no grupo',
    2,
    20,
    5,
    'Compare o alcance de um apoio privado com o de uma publicação no grupo.',
  ],
]

function setupLab(owner = id) {
  return {
    owner,
    query: 35,
    updates: false,
    q: labConfig[owner][3],
    guess: '',
    last: '',
    ...data.labDrafts[owner],
  }
}
function keepTrial(x) {
  const { owner, query, updates, q, guess } = x
  if (guess.trim()) data.labDrafts[owner] = { query, updates, q, guess }
  else delete data.labDrafts[owner]
  save()
}
function labBody(x) {
  const i = x.owner,
    n = x.q,
    prev = experiments(i).at(-1)
  const [name, min, max, , q] = labConfig[i]
  let body = '',
    v = n
  switch (i) {
    case 0:
      body = bikes(n)
      x.outcome = n + ' disponíveis · ' + n + ' reservas e ' + (3 - n) + ' em espera'
      break
    case 1:
      body = searchLab(x)
      break
    case 2:
      body = flow(180, 120, n).diagram
      x.outcome = n + ' servidores · ' + Math.min(120, n * 50) + ' de 180 pedidos atendidos'
      break
    case 3:
      body = ribbon('Urbana', n, 6, 1) + ribbon('Trilha', 2, 6)
      x.outcome =
        n + ' urbanas e 2 de trilha · ' + (n === 2 ? 'empate' : n > 2 ? 'urbana' : 'trilha')
      break
    case 4:
      body = counts
        .slice(0, n)
        .map((z, j) => ribbon(15 + j + ' h', z, 563, 1))
        .join('')
      x.outcome = n + ' medições · pico de ' + Math.max(...counts.slice(0, n)) + ' passagens'
      break
    case 5:
      body =
        '<div class="target"><span style="height:' +
        n +
        'px;width:' +
        n +
        'px;padding:0">' +
        icon('check') +
        '</span></div>'
      x.outcome = n + ' px de lado · ' + n * n + ' pixels quadrados'
      break
    case 6:
      body = ribbon('Aberto', n + 1, 7, 2) + ribbon('Nominal', 1, 7, 1)
      x.outcome =
        n + ' repasses · acesso para ' + (n + 1) + ' com link aberto e 1 com convite nominal'
      break
    case 7:
      body = ribbon('Leram', n, 18, 1) + ribbon('Faltam', 18 - n, 18)
      x.outcome = n + ' leram · ' + (18 - n) + ' sem confirmação'
      break
    case 8:
      body =
        note('Chegada') + feed(names.slice(0, n)) + note('Rodízio') + feed(rotation.slice(0, n))
      x.outcome =
        n +
        ' vagas · ' +
        [names, rotation].map((arr) => new Set(arr.slice(0, n)).size).join(' contra ') +
        ' autores'
      break
    case 9:
      body = ribbon('Grupo', n, 20, 2) + ribbon('Privado', 1, 20, 1)
      x.outcome = n + ' pessoas no grupo · só uma recebe o apoio no canal privado'
  }
  const same = !x.guess.trim() && (prev === x.outcome || x.last === x.outcome)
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
    (i === 1 ? '' : '<div aria-live="polite">' + note(x.outcome, 'result') + '</div>') +
    (prev && prev !== x.outcome
      ? '<p class="previous"><b>Último registro</b><br>' + esc(prev) + '</p>'
      : '') +
    '<div class="actions">' +
    tool('capture', same ? 'Registrado' : 'Anotar no diário', 'notebook-pen', '', same) +
    tool('close', 'Voltar', 'arrow-left', 'main') +
    '</div>'
  )
}
function labMove(k, a) {
  const x = studio
  if (k === 'capture') {
    data.experiments = data.experiments.slice(-99)
    data.experiments.push({
      id: x.owner,
      text: (x.guess.trim() ? 'Previsão · ' + x.guess.trim() + ' / Resultado · ' : '') + x.outcome,
    })
    x.last = x.outcome
    x.guess = ''
  } else if (k === 'query') {
    x.query = a
    x.last = ''
  } else if (k === 'rebuild') {
    x.updates = !!a
    x.last = ''
  } else {
    x.q += k === 'increase' ? 1 : -1
    x.last = ''
  }
  keepTrial(x)
  show('lab')
  if (keyboard)
    (
      modal.querySelector(
        '[data-go="' + k + (['query', 'rebuild'].includes(k) ? ':' + a : '') + '"]:enabled',
      ) || modal.querySelector('.stepper:enabled')
    ).focus()
}
restore()
map()
