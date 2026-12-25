// Mostra Sustentável · Visionário · Avançado
const { title, label, games, evidence, msg, more, why, answers, sequences } = roteiro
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
  labDrafts: {},
  cover: notebook.cover === 1 ? 1 : 0,
  stars: [...initial.stars],
  last: initial.last,
  auto: initial.auto,
  drafts: {},
  artTitle: clip(notebook.artTitle, 40),
  published:
    initial.stars[6] === 3 && notebook.published?.caption
      ? { art: notebook.published.art === 1 ? 1 : 0, caption: clip(notebook.published.caption, 40) }
      : null,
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
    [1, 1],
    [12],
    [12, 12],
    [2, 1],
    [1, 80],
    [1, 1],
    [1, 1],
    [40, 65],
    [1, 1],
    [],
    [1, 1],
    [2, 1],
    [60, 1],
    [1, 1],
    [3, 1, 1],
    [1, 1],
    [1, 1],
    [1, 1],
    [1, 1],
    [1, 1],
    [1],
  ]
  const ranges = {
    1: [[5]],
    2: [[1], [6]],
    4: [null, [0, 10]],
    7: [
      [20, 5],
      [45, 5],
    ],
    12: [[0, 10]],
    14: [[1]],
  }
  const distinct = (arr, count) =>
    Array.isArray(arr) &&
    arr.every((n) => integer(n, 0, count - 1)) &&
    new Set(arr).size === arr.length
  for (const i of games.keys()) {
    const trial = notebook.labDrafts?.[i]
    if (
      trial &&
      integer(trial.q, labConfig[i][1], labConfig[i][2]) &&
      (i !== 4 || trial.q % 5 === 0)
    ) {
      data.labDrafts[i] = {
        q: trial.q,
        signal: i === 2 && trial.signal === 1 ? 1 : 0,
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
      !v.picks.every((n, k) => {
        const [min, step = 1] = ranges[m]?.[k] ?? [0]
        return n === -1 || (n >= min && (n - min) % step === 0)
      })
    )
      continue
    if (!distinct(v.list, sequences[m]?.length ?? 0) || v.list.length > answers[m].length) continue
    const views = [4, 5, 10, 13, 17, 19, 20].includes(m) ? 2 : 1
    if (!integer(v.view, 0, views - 1) || !integer(v.seen, 1, (1 << views) - 1)) continue
    const clean = {
      ...fresh(),
      list: v.list,
      picks: v.picks,
      view: v.view,
      seen: v.seen,
      helped: v.helped === true,
    }
    if (m === 3 && integer(v.step, 0, 3)) clean.step = v.step
    if (m === 5) clean.appealed = v.appealed === true
    if (m === 14) clean.proposed = v.proposed === true
    if (m === 18 && integer(v.art, 0, 1)) clean.art = v.art
    if ((m === 7 || m === 8) && integer(v.frame, 0, 3)) clean.frame = v.frame
    if (v.feedback === true && (!sequences[m] || v.list.length === answers[m].length))
      clean.feedback = true
    data.drafts[i] = { r: j, s: clean }
  }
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
    labDrafts,
    cover,
    artTitle,
    published,
  } = data
  port.postMessage({
    type: 'draft',
    last,
    auto,
    drafts: {
      ...drafts,
      notebook: { log, notes, answers, experiments, labDrafts, cover, artTitle, published },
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
      total() === 21 ? msg.finish : msg.intro,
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
  ['Código e controle', 'cpu', [0, 1, 2]],
  ['Projeto e defesa', 'clipboard-list', [3, 4]],
  ['Direitos e publicação', 'shield-check', [5, 6]],
]
const color = (i) => (i < 3 ? 0 : i < 5 ? 1 : 2)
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
    all = pick < 0 && !!data.published,
    a = pick < 0 ? 6 : pick,
    round = data.drafts[a]?.r ?? data.stars[a] % 3,
    v = pick < 0 ? 'Refazer mostra' : data.drafts[a] || data.stars[a] % 3 ? 'Continuar' : 'Começar'
  root.className = 'map'
  root.innerHTML =
    '<header><div class="heading">' +
    btn('exit', 'Voltar à trilha', icon('arrow-left'), 'back') +
    '<div class="title"><small>' +
    label +
    '</small><h1>Mapa de atividades</h1></div></div>' +
    btn(
      all ? 'gallery' : 'open:' + a,
      all ? 'Ver mostra' : v + ' ' + games[a].title,
      zap() +
        (all
          ? '<div><small>Mostra publicada</small><strong>Ver exposição</strong></div>'
          : '<div><small>' +
            v +
            ' · ' +
            (round ? 'Rodada ' + (round + 1) + ' de 3' : pad(a + 1)) +
            '</small><strong>' +
            games[a].title +
            '</strong></div>') +
        icon('arrow-right'),
      'jump',
    ) +
    '<div class="tools"><b class="total">' +
    star(true) +
    total() +
    ' / 21</b>' +
    diaryBtn() +
    tool('adult', 'Para o adulto', 'users', 'adult') +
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
                done = n === 3 && !data.drafts[i] && (i !== 6 || !!data.published)
              return btn(
                (done ? 'review:' : 'open:') + i,
                i +
                  1 +
                  '. ' +
                  g.title +
                  ', ' +
                  n +
                  ' de 3 estrelas.' +
                  (done ? (i === 6 ? ' Ver mostra.' : ' Ver conquista.') : ''),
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
  if (mode() === 18 && s.art == null) s.art = data.cover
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
  root.className = 'play c' + color(id) + ' g' + id + ' m' + (m + 40) + (win ? ' won' : '')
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
            ? tool('gallery', 'Ver mostra', 'panels-top-left')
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
                    (m === 20
                      ? 'Publicar aqui'
                      : m === 14
                        ? 'Conferir acordo'
                        : runMode()
                          ? 'Executar'
                          : 'Conferir'),
              busy
                ? 'clock'
                : clue()
                  ? 'info'
                  : m === 20
                    ? 'panels-top-left'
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
    for (const b of root.querySelectorAll('.arena button,.arena input')) b.disabled = true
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
function fail() {
  s.feedback = true
  persist()
  const info = feedback()
  log(false, info)
  tell(engano(info), 'oops')
}
// Os campos numéricos podem manter o valor inicial. O serviço recebe a
// configuração efetivamente testada, sem notas, título ou relatos pessoais.
function answer(i, j, state) {
  const m = i * 3 + j
  if (sequences[m]) return state.list.map((n) => 'bloco-' + n)
  const values = answers[m].map((_, k) =>
    state.picks[k] < 0 ? numDefaults[m]?.[k] : state.picks[k],
  )
  return 'plano-' + values.join('-')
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
      .replace('<html lang="pt-BR">', '<html lang="pt-BR" data-faixa="sustentavel">')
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
  if (mode() === 18) data.cover = s.art ?? data.cover
  if (mode() === 20)
    data.published = { art: data.cover, caption: data.artTitle.trim() || 'O canteiro da mostra' }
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
  if (k === 'review' && +a === 6 && data.published) {
    galleryPage = 0
    return show('gallery')
  }
  if (k === 'review') {
    review = true
    id = +a
    r = 2
    s = {}
    return show('prize')
  }
  if (k === 'open') return enter(+a)
  if (k === 'gallery') {
    galleryPage = 0
    return show('gallery')
  }
  if (k === 'sound') return speak(more[19])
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
  if (k === 'frame') {
    s.frame = +a
    persist()
    return render()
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

let returnTo = [],
  journalPage = null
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
      '</h2><p>15 a 17 anos · 7 atividades · 21 rodadas</p>' +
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
      '<p>Todo o percurso é individual. Os dados, os perfis e as autorizações são fictícios. A exposição fica neste navegador. A revisão de Lia e o conselho simulam contribuições. Para observar colaboração real, registre essa evidência separadamente se houver oportunidade. A opção de download salva um arquivo no dispositivo.</p><p>' +
      (persistent
        ? 'As estrelas ficam na conta. Rascunhos e diário ficam neste navegador.'
        : 'As estrelas ficam na conta. Baixe o diário antes de sair.') +
      '</p>' +
      tool('lab', 'Simular validação', 'flask-conical', 'extra') +
      tool('journal', 'Diário de testes', 'notebook-pen', 'extra') +
      tool('close', 'Voltar', 'arrow-left', 'main')
  }
  if (mode === 'gallery') {
    name = 'Mostra Sustentável'
    html = gallery()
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
    const n = review && total() < 21 ? pendingGame() : after(id)
    name = review
      ? 'Sua conquista'
      : total() === 21
        ? 'Mostra Sustentável concluída!'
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
      ' de 21 estrelas</p><div class="ask"><b>' +
      'Desafio para explicar</b><p>' +
      games[id].ask +
      '</p>' +
      listen() +
      '<label>Minha explicação · opcional<textarea class="response" rows="2" maxlength="420" placeholder="Minha hipótese…">' +
      esc(data.answers[id] || '') +
      '</textarea></label><small>Evite nomes e informações pessoais.</small></div>' +
      (id === 6
        ? tool('gallery', 'Abrir exposição', 'panels-top-left', 'extra')
        : review
          ? tool('open:' + id, 'Jogar de novo', 'rotate-ccw', 'extra')
          : tool('lab', 'Testar outro caso', 'flask-conical', 'extra')) +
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
    const idx = journalPage ?? (id < 0 ? data.last : id)
    html =
      '<small>' +
      title +
      ' · ' +
      total() +
      ' de 21 estrelas</small><h2>' +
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
    if (data.auto && !review && !returnTo.length) speak(games[id].ask)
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
  }
  if (mode === 'journal') {
    const sel = modal.querySelector('select')
    sel.onchange = () => pageOf(+sel.value)
    pageOf(+sel.value)
  }
}
const experiments = (i) => data.experiments.filter((x) => x.id === i).map((x) => x.text)
function pageOf(i) {
  journalPage = i

  const items = data.log.filter((v) => v.id === i).reverse()
  modal.querySelector('#pages').innerHTML =
    (i === 6 && data.published
      ? tool('gallery', 'Ver publicação atual', 'panels-top-left', 'extra')
      : '') +
    (data.stars[i] === 3
      ? '<details class="reflection"><summary>' +
        'Minha explicação' +
        '</summary><label>' +
        games[i].ask +
        '<textarea class="answer" maxlength="' +
        420 +
        '" rows="2">' +
        esc(data.answers[i] || '') +
        '</textarea></label>' +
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
  const lines = [label, title, total() + ' de 21 estrelas']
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
  if (k === 'gallery') {
    returnTo.push(prev)
    galleryPage = 0
    return show('gallery')
  }
  if (k === 'page') {
    galleryPage = a
    show('gallery')
    modal.scrollTop = 0
    modal.querySelector('.turn').focus({ preventScroll: true })
    return
  }
  if (k === 'sound') return speak(more[19])
  if (k === 'replay') {
    returnTo = []
    journalPage = null
    galleryPage = 0
    modal.close()
    return enter(6)
  }
  if (k === 'poster' || k === 'png') return poster(k === 'png')
  if (k === 'export') return saveJournal()
  if (['lab', 'journal'].includes(k)) {
    returnTo.push(prev)

    if (k !== 'journal') studio = setupLab(prev === 'adult' ? 0 : id)
    return show(k === 'journal' ? 'journal' : 'lab')
  }
  if (['home', 'close', 'open'].includes(k)) {
    modal.close()
    studio = null
    galleryPage = 0
    if (prev === 'journal') journalPage = null
    if (returnTo.length) return show(returnTo.pop())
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
const steps = (k, q, v, lo, hi, unit = '', jump = 1) =>
  group(
    q,
    tool(k + ':' + -jump, 'Diminuir ' + q, 'minus', 'stepper', v <= lo) +
      '<output>' +
      v +
      unit +
      '</output>' +
      tool(k + ':' + jump, 'Aumentar ' + q, 'plus', 'stepper', v >= hi),
    'number',
  )
const modes = (cmd, items, current) =>
  '<div class="tabs">' +
  items.map((v, i) => choice(cmd + ':' + i, v, current === i)).join('') +
  '</div>'
const info = (t, txt, ic = 'message-square-text') =>
  '<div class="quote">' + icon(ic) + '<div><b>' + t + '</b><p>' + txt + '</p></div></div>'
const mode = () => id * 3 + r

const numDefaults = { 1: [6], 2: [5, 9], 4: [-1, 0], 7: [25, 45], 12: [0], 14: [2, -1, -1] }
const runMode = () => [0, 1, 2, 4, 7, 8, 9, 11, 12, 14].includes(mode())
const val = (n = 0) => (s.picks[n] < 0 ? (numDefaults[mode()]?.[n] ?? -1) : s.picks[n])
const adjust = (n, q, l, h, u = '', step = 1) => steps('adjust' + n, q, val(n), l, h, u, step)
// O que falta para o botão principal agir, com o nome que está na tela.
function falta() {
  const m = mode(),
    aberta = (n) => val(n) >= 0
  if (m === 9) return fala.lugar(s.list.length)
  if (m === 3 && s.step < 3) return 'Falta atender os três pedidos da fila.'
  if (m === 4 && s.seen !== 3)
    return 'Falta comparar as duas regras. Abra a que você ainda não viu.'
  if (m === 17 && s.seen !== 3)
    return 'Falta ler as duas permissões. Abra a que você ainda não leu.'
  if (m === 5 && !s.view) return 'Falta apagar o horário de Beto.'
  if (m === 5 && !s.appealed && aberta(0) && aberta(1)) return 'Falta testar a correção.'
  if (m === 14 && !s.proposed && aberta(1)) return 'Falta apresentar a proposta ao conselho.'
  if (m === 10 && !s.view) return 'Falta abrir a revisão de Lia.'
  if (m === 13 && !s.view) return 'Falta testar a falha do sensor.'
  if (m === 19 && !s.view) return 'Falta conhecer o relato. Ouça ou leia.'
  if (m === 20 && s.seen !== 3) return 'Falta visitar a tela Dados.'
  if (m === 20 && s.view) return 'Falta voltar à capa.'
  return fala.grupo(root.querySelector('.arena'), aberta)
}
function clue() {
  const m = mode()
  if (m === 3 && s.step < 3) return 'Percorra a fila'
  if (m === 4 && s.seen !== 3) return 'Compare as regras'
  if (m === 17 && s.seen !== 3) return 'Veja os termos'
  if (m === 5 && !s.view) return 'Apague o horário'
  if (m === 5 && !s.appealed) return 'Teste a correção'
  if (m === 14 && !s.proposed) return 'Apresente o custo'
  if (m === 10 && !s.view) return 'Leia a revisão'
  if (m === 13 && !s.view) return 'Teste a falha'
  if (m === 19 && !s.view) return 'Confira a fala'
  if (m === 20 && (s.seen !== 3 || s.view)) return s.view ? 'Volte à capa' : 'Abra os dados'
  return ''
}
function ready() {
  if (clue()) return false
  if (mode() === 14 && (val(1) === 0 || val() * 120 + 40 > 180)) return true
  return mode() === 9 ? s.list.length === 3 : answers[mode()].every((_, i) => val(i) >= 0)
}
function correct() {
  if (mode() === 7)
    return cycle([35, 34, 54, 55], 35, 55).every((x, i) => x.on === simulation()[i].on)
  if (mode() === 8) return simulation().every((x, i) => x.on === (i === 0))
  if (mode() === 4) return assign(val()).missed === 0 && val(1) === assign(1).avg - assign(0).avg
  if (mode() === 1) return [8, 9, 10].every((x) => compile(0, val()).run(x) === x <= 9)
  return answers[mode()].every((v, i) => (mode() === 9 ? s.list[i] : val(i)) === v)
}
function move(k, a, b) {
  if (k === 'pick') s.picks[a] = b
  // Os botões do quadro também dizem o que falta antes deles.
  if (
    (k === 'appeal' && (!s.view || val(0) < 0 || val(1) < 0)) ||
    (k === 'propose' && val(1) < 0)
  ) {
    tell(falta(), 'info')
    return true
  }
  if (k === 'appeal') s.appealed = true
  if (k === 'propose') s.proposed = true
  if (k === 'pick' && mode() === 5) s.appealed = false
  if (mode() === 14 && (k === 'adjust0' || (k === 'pick' && a === 1))) {
    s.proposed = false
    s.picks[2] = -1
  }
  if (k === 'swap') {
    const t = s.list[a]
    s.list[a] = s.list[a - 1]
    s.list[a - 1] = t
  }
  if (k.startsWith('adjust')) {
    const n = +k.at(-1)
    s.picks[n] = val(n) + a
  }
  if (k === 'tab') {
    s.view = a
    s.seen |= 1 << a
  }
  if (k === 'advance') s.step++
  if (k === 'add') s.list.push(a)
  if (k === 'drop') s.list.splice(a, 1)
  if (k === 'art') s.art = a
  if (k === 'playVoice') {
    s.view = 1
    speak(more[19])
  }
  if (k === 'preview') s.view = 1
  if (k === 'rewind') s.step = 0
  s.running = false
}
function check() {
  if (mode() === 7 || mode() === 8) {
    const seq = simulation()
    return animate(
      (i) => {
        s.frame = i
        s.running = true
      },
      seq.length,
      () => {
        s.running = false
        if (!correct()) {
          const expected =
            mode() === 7 ? cycle([35, 34, 54, 55], 35, 55) : cycle([29, null, null, 60], 35, 55)
          s.frame = Math.max(
            0,
            seq.findIndex((x, i) => x.on !== expected[i].on),
          )
          fail()
        } else win()
      },
      480,
    )
  }
  correct() ? win() : fail()
}
const code = (l) =>
  '<div class="snippet">' +
  l.map((x, i) => '<div><i>' + pad(i + 1) + '</i>' + x + '</div>').join('') +
  '</div>'
function compile(type, max) {
  if (type === 0)
    return { label: 'inteiro de 1 a ' + max, run: (x) => Number.isInteger(x) && x >= 1 && x <= max }
  if (type === 1) return { label: 'texto não vazio', run: (x) => String(x).trim().length > 0 }
  return { label: '?', run: () => null }
}
function verdict(v) {
  return v === null ? '—' : v ? '<b class="ok">Aceita</b>' : '<b class="no">Recusa</b>'
}
function testForm(max, n, other = 10) {
  const fn = compile(0, max)
  return (
    code(['gerar ( vagas, ' + max + ' )', 'validar grupo → ' + fn.label]) +
    table(
      ['Grupo', 'Resultado'],
      [n, other].map((x, i) => [(i ? 'B' : 'A') + ' · ' + x + ' pessoas', verdict(fn.run(x))]),
    )
  )
}
function assign(priority, flex = 2) {
  const slots = [[14, 15, 16].slice(0, flex + 1), [14], [15]],
    used = [],
    placed = [null, null, null]
  let delay = 0
  const order = [0, 1, 2]
  if (priority) order.sort((a, b) => slots[a].length - slots[b].length || a - b)
  for (const i of order) {
    const t = slots[i].find((t) => !used.includes(t))
    if (t) {
      used.push(t)
      placed[i] = t
      delay += (t - slots[i][0]) * 60
    }
  }
  return { order, placed, slots, delay, avg: delay / used.length, missed: 3 - used.length }
}
function schedule(priority, n = 3, flex = 2) {
  const x = assign(priority, flex)
  return table(
    ['Pedido', 'Pode vir às', 'Reserva'],
    x.order.map((i, j) => [
      ['Ana', 'Beto', 'Cris'][i],
      x.slots[i].join(', ') + ' h',
      j >= n ? '…' : x.placed[i] ? x.placed[i] + ' h' : '<b class="no">Sem vaga</b>',
    ]),
    n < 3 ? n - 1 : -1,
  )
}
const degrees = (x) => (x == null ? 'Sem sinal' : x + '%')
function cycle(readings, low, high, stop = true, valid = true) {
  let on = false
  return readings.map((v, i) => {
    const prior = on
    if (v == null) on = !valid && i > 0 && readings[i - 1] === null ? true : stop ? false : prior
    else if (v < low) on = true
    else if (v >= high) on = false
    return { v, on, prior }
  })
}
function simulation() {
  return mode() === 7
    ? cycle([35, 34, 54, 55], val(), val(1))
    : cycle([29, null, null, 60], 35, 55, val() === 1, val(1) === 0)
}
function garden(on = false, art = 0, moist = 35) {
  const soil = art ? '#e6a351' : '#c98457'
  return (
    '<svg class="garden" viewBox="0 0 440 132" role="img" aria-label="Canteiro com sonda e bomba ' +
    (on ? 'ligada' : 'desligada') +
    '"><rect width="440" height="132" rx="14" fill="' +
    (art ? '#fef0d7' : '#e3f6fa') +
    '"/><circle cx="381" cy="32" r="18" fill="#ffc04a"/><path d="M0 95 Q120 14 232 90 T440 59 V132 H0" fill="#abdcb9"/><path d="M0 86Q64 59 156 93T440 77V132H0" fill="#80c89e"/><path d="M50 93 H391 L380 124 H61 Z" fill="' +
    soil +
    '" stroke="#824631" stroke-width="3"/>' +
    rep(
      art ? 4 : 3,
      (i) =>
        '<g transform="translate(' +
        (140 + i * (art ? 65 : 88)) +
        ' 97)"><path d="M0 0 V-36" stroke="#126746" stroke-width="4"/><path d="M0 -12 Q-32 -10 -26 -36 Q-3 -33 0 -12" fill="#15966b"/><path d="M0 -25 Q6 -51 28 -47 Q26 -22 0 -25" fill="#087856"/>' +
        (art ? '<circle cx="-6" cy="-35" r="9" fill="#ea6541"/>' : '') +
        '</g>',
    ).replaceAll('</g>,', '</g>') +
    '<path d="M62 73V24H324" fill="none" stroke="#314768" stroke-width="8" stroke-linejoin="round"/>' +
    rep(
      3,
      (i) =>
        '<g transform="translate(' +
        (145 + 88 * i) +
        ' 24)"><path d="M-8 6H8" stroke="#213b63" stroke-width="7"/>' +
        (on
          ? '<path class="rain" d="M-6 12l-9 28m15-28v32m6-32 9 28" stroke="#1377e7" stroke-dasharray="5 5" stroke-width="3"/>'
          : '') +
        '</g>',
    ) +
    '<rect x="34" y="50" width="55" height="39" rx="9" fill="' +
    (on ? '#1760d9' : '#526688') +
    '"/><circle cx="61" cy="70" r="10" stroke="white" fill="none" stroke-width="4"/><path d="M360 68V105" stroke="#253652" stroke-width="5"/><rect x="335" y="53" width="55" height="26" rx="6" fill="#233352"/><text x="362" y="71" fill="white" text-anchor="middle" font-size="16" font-weight="bold">' +
    (moist == null ? '?' : moist + '%') +
    '</text></svg>'
  )
}
function programBench(max) {
  const prior = compile(0, 6),
    next = compile(0, max)
  const verdictShort = (pass) => (pass ? '<b class="ok">Cabe</b>' : '<b class="no">Excede</b>')
  return (
    code(['campo vagas · máximo ' + max, 'gerar → validar ' + next.label]) +
    table(
      ['Regra', '8 pessoas', '9 pessoas', '10 pessoas'],
      [prior, next].map((f, i) => [
        i ? 'Nova' : 'Anterior',
        ...[8, 9, 10].map((x) => verdictShort(f.run(x))),
      ]),
    )
  )
}
function calendarRow(order, n = 3) {
  const x = assign(order)
  return (
    '<div class="appointments">' +
    [14, 15, 16]
      .map((t) => {
        const u = x.placed.indexOf(t),
          name = u !== -1 && x.order.indexOf(u) < n ? ['Ana', 'Beto', 'Cris'][u] : 'Livre'
        return (
          '<div class="' +
          (name === 'Livre' ? 'empty' : '') +
          '">' +
          icon('clock') +
          ' ' +
          t +
          ' h<b>' +
          name +
          '</b></div>'
        )
      })
      .join('') +
    '</div>'
  )
}
function comparison() {
  const rule = s.view
  return block(
    modes('tab', ['Chegada', 'Menos opções'], rule) +
      calendarRow(rule) +
      table(
        ['Ordem', 'Atendidos', 'Espera total'],
        [0, 1].map((i) => {
          const t = assign(i)
          return [
            i ? 'Menos opções' : 'Chegada',
            i && s.seen !== 3 ? '…' : 3 - t.missed,
            i && s.seen !== 3 ? '…' : t.delay + ' min',
          ]
        }),
        rule,
      ) +
      note(
        rule
          ? 'Ana queria 14 h e ficou às 16 h. Os outros dois não esperaram.'
          : 'Ana e Cris não esperaram. Beto ficou sem vaga.',
      ),
    option(0, 'Regra recomendada', ['Chegada', 'Menos opções']) +
      adjust(1, 'Aumento da média', 0, 80, ' min', 10),
  )
}
function challenge(a, b) {
  const pending = s.view && !s.appealed
  const status = !s.view
    ? 'Só às 14 h'
    : pending
      ? 'Sem horário informado'
      : a === 0
        ? 'Pedido encerrado. A vaga das 14 h vai para Ana.'
        : b === 1
          ? 'Em revisão, sem canal para receber a correção.'
          : 'Beto confirmou 14 h. Aguardando validação humana.'
  const accepted = s.appealed && a === 1 && b === 0
  const body =
    info('Beto · ficha simulada', status, 'ticket') +
    (accepted ? calendarRow(true) : '') +
    (!s.view
      ? tool('tab:1', 'Apagar horário', 'trash-2', 'wide')
      : !s.appealed
        ? note('Beto quer corrigir o horário. Qual será o resultado?')
        : note(
            accepted ? 'Nova proposta · ainda sem confirmação.' : 'Correção não incorporada.',
            accepted ? 'result' : 'warning',
          ))
  return block(
    body,
    option(0, 'Sem horário', ['Recusar', 'Pedir revisão']) +
      option(1, 'Canal de contestação', ['Corrigir e reenviar', 'Bloquear pedido']) +
      tool(
        'appeal',
        s.appealed ? 'Correção testada' : 'Testar correção',
        'refresh-cw',
        'wide',
        !!s.appealed,
      ),
  )
}
function readReason(x, low, high, i, valid) {
  if (x.v == null)
    return x.on
      ? i === 2 && !valid
        ? 'O tempo passou, mas ainda não há leitura.'
        : 'Sem sinal, a bomba continuou ligada.'
      : 'Sinal ausente. Bomba em parada segura.'
  if (x.v < low) return x.v + '% abaixo de ' + low + '% · ligar.'
  if (x.v >= high) return x.v + '% atingiu ou superou ' + high + '% · desligar.'
  return x.v + '% entre os limites · manter ' + (x.prior ? 'ligada.' : 'desligada.')
}
function meter(seq, index) {
  return (
    '<div class="meter">' +
    seq
      .map(({ on, v }, i) =>
        choice(
          'frame:' + i,
          'Leitura ' + (i + 1) + ' · ' + degrees(v) + ' · bomba ' + (on ? 'ligada' : 'desligada'),
          i === index,
          'reading',
          false,
          '<b>' +
            degrees(v) +
            '</b><span class="' +
            (on ? 'ok' : '') +
            '">' +
            (on ? 'Ligada' : 'Desligada') +
            '</span>',
        ),
      )
      .join('') +
    '</div>'
  )
}
function robot() {
  const seq = simulation(),
    index = s.frame ?? 0,
    active = seq[index],
    limits = mode() === 7
  return (
    garden(active.on, 0, active.v) +
    meter(seq, index) +
    note(readReason(active, limits ? val() : 35, limits ? val(1) : 55, index, val(1) === 0))
  )
}
function budget(a, b) {
  const cost = 120 * a + (b === 1 ? 40 : 0),
    under = cost <= 180,
    ok = under && b === 1
  const reply = !s.proposed
    ? 'Precisamos de um piloto com vistoria. O que cabe no orçamento?'
    : !under
      ? 'O custo supera nosso limite. Envie um orçamento menor.'
      : b !== 1
        ? 'Falta a vistoria. Pode incluir essa etapa?'
        : s.won
          ? 'Acordo registrado. Vamos medir antes de ampliar.'
          : 'Aceitamos o piloto se houver nova medição antes de ampliar. Como seguimos?'
  return block(
    info('Conselho simulado · R$ 180', reply, 'messages-square') +
      table(
        ['Item', 'Valor'],
        [
          [a + ' × canteiro', 'R$ ' + a * 120],
          ['Vistoria', b === 1 ? 'R$ 40' : '—'],
          ['Total', 'R$ ' + cost],
        ],
      ) +
      note(
        under ? 'Saldo · R$ ' + (180 - cost) : 'Excesso · R$ ' + (cost - 180),
        under ? '' : 'warning',
      ),
    adjust(0, 'Canteiros', 1, 3) +
      option(1, 'Vistoria · R$ 40', ['Sem vistoria', 'Incluir']) +
      (s.proposed && ok
        ? option(2, 'Resposta ao conselho', ['Medir antes', 'Ampliar já'])
        : tool(
            'propose',
            s.proposed ? 'Revise os valores' : 'Apresentar proposta',
            'send',
            'wide',
            !!s.proposed,
          )),
  )
}

function scene() {
  const m = mode(),
    a = val(),
    b = val(1),
    v = s.view,
    o = option,
    h = heading
  switch (m) {
    case 0: {
      const f = compile(a, 6),
        g = compile(b, 6)
      return block(
        h('code-xml', 'Programa gerado') +
          code(['título → ' + f.label, 'vagas → ' + g.label]) +
          table(
            ['Teste', 'Validação'],
            [
              ['Título · Horta', verdict(f.run('Horta'))],
              ['Título vazio', verdict(f.run(''))],
              ['Vagas · 2,5', verdict(g.run(2.5))],
            ],
          ),
        o(0, 'Título · texto obrigatório', ['Inteiro de 1 a 6', 'Texto não vazio']) +
          o(1, 'Vagas · contagem de 1 a 6', ['Inteiro de 1 a 6', 'Texto não vazio']),
      )
    }
    case 1:
      return block(
        h('workflow', 'Código e saída') + programBench(a),
        note('Oficina · 9 lugares disponíveis') +
          adjust(0, 'Limite da descrição', 5, 12) +
          note('A linha nova é recalculada a cada ajuste.'),
      )
    case 2:
      return block(
        h('file-check-2', 'Validação', 'Antes · 1 a 9') + testForm(b, a),
        adjust(0, 'Grupo A · pessoas', 1, 12) + adjust(1, 'Limite na descrição', 6, 12),
      )
    case 3:
      return block(
        calendarRow(false, s.step) +
          schedule(false, s.step) +
          tool(
            s.step < 3 ? 'advance' : 'rewind',
            s.step < 3 ? 'Atender ' + ['Ana', 'Beto', 'Cris'][s.step] : 'Rever fila',
            s.step < 3 ? 'step-forward' : 'rotate-ccw',
            'wide',
          ),
        o(0, 'Quem ficou sem horário?', ['Ana', 'Beto', 'Cris']) +
          o(1, 'Motivo', ['Única vaga ocupada', 'Chegou fora do prazo']),
      )
    case 4:
      return comparison()
    case 5:
      return challenge(a, b)
    case 6:
      return block(
        h('circuit-board', 'Circuito de irrigação') +
          garden(a === 0 && b === 1, 0, a === 0 ? 24 : null) +
          pipe([['sonda', 'relógio'][a] || 'entrada', 'controle', ['luz', 'bomba'][b] || 'saída']),
        o(0, 'Entrada · umidade', ['Sonda', 'Relógio']) +
          o(1, 'Saída · irrigação', ['Lâmpada', 'Bomba']),
      )
    case 7:
      return block(
        h('cpu', 'Ciclo da bomba', 'Início · desligada') + robot(),
        adjust(0, 'Ligar abaixo de', 20, 40, '%', 5) +
          adjust(1, 'Desligar a partir de', 45, 65, '%', 5) +
          note('Entre os limites, mantenha o estado anterior.'),
      )
    case 8:
      return block(
        h('unplug', 'Teste de interrupção', '1 min por leitura') +
          (a >= 0 && b >= 0
            ? robot()
            : garden(true, 0, 29) + note('29% → sem sinal → sem sinal → 60%')),
        o(0, 'Ao perder o sinal', ['Manter estado', 'Desligar']) +
          o(1, 'Voltar a operar', ['Com leitura válida', 'Após 1 minuto']),
      )
    default:
      return project(m, a, b, v)
  }
}

const pipe = (items) =>
  '<div class="pipe">' +
  items.map((x) => '<span>' + x + '</span>').join(icon('arrow-right')) +
  '</div>'
function volumes(n = 90) {
  return (
    '<div class="volumes" role="img" aria-label="Manual, 120 litros. Robô, ' +
    n +
    ' litros.">' +
    [120, n]
      .map(
        (v, i) =>
          '<div><b>' +
          (i ? 'Robô' : 'Manual') +
          '</b><span><i style="width:' +
          (v / Math.max(n, 120)) * 100 +
          '%"></i></span><strong>' +
          v +
          ' L</strong></div>',
      )
      .join('') +
    '</div>'
  )
}
function orderPanel() {
  const list = sequences[9]
  return (
    '<b>Ordem no quadro</b><div class="slots">' +
    rep(
      3,
      (i) =>
        '<div class="placed">' +
        btn(
          'drop:' + i,
          list[s.list[i]] || 'Espaço ' + (i + 1),
          '<i>' +
            pad(i + 1) +
            '</i>' +
            (list[s.list[i]] || '…') +
            (s.list[i] != null ? icon('x') : ''),
          'slot ' + (s.list[i] != null ? 'filled' : ''),
          s.list[i] == null,
        ) +
        (i > 0 && s.list[i] != null
          ? btn('swap:' + i, 'Subir ' + list[s.list[i]], icon('arrow-up'), 'rise')
          : '') +
        '</div>',
    ) +
    '</div><div class="supply">' +
    list.map((t, i) => (s.list.includes(i) ? '' : tool('add:' + i, t, 'plus'))).join('') +
    '</div>'
  )
}
function boardDays(remove, days = 3) {
  const tasks = ['Teste', 'Teste', 'Análise', 'Animação'].filter((_, i) =>
    remove === 0 ? i >= 2 : remove === 1 ? i !== 2 : remove === 2 ? i !== 3 : true,
  )
  return (
    '<div class="days">' +
    tasks
      .map(
        (x, i) =>
          '<div class="' +
          (i >= days ? 'late' : '') +
          '">Dia ' +
          (i + 1) +
          '<b>' +
          x +
          '</b></div>',
      )
      .join('') +
    '</div>' +
    note(
      tasks.length + ' dias de trabalho · ' + days + ' disponíveis',
      tasks.length > days ? 'warning' : '',
    )
  )
}
const transcript = 'Na semana do teste, o robô usou trinta litros a menos no canteiro.'
const credit = 'Canteiro · Lia · Acervo local · CC BY 4.0 · cores adaptadas'
function exhibit(v, art, caption, final = false) {
  return (
    '<section class="exhibit"><small>' +
    (final ? 'Sala local' : 'Prévia') +
    ' · ' +
    (v ? 2 : 1) +
    ' / 2</small>' +
    (v
      ? '<h2>Uma semana de rega</h2>' +
        volumes() +
        (initial.narracao ? tool('sound', 'Ouvir o relato', 'volume-2', 'wide') : '') +
        '<p>' +
        transcript +
        '</p><small>Voz sintetizada · uso local</small>'
      : '<h2>' +
        esc(caption || 'O canteiro da mostra') +
        '</h2>' +
        garden(true, art, 34) +
        '<p>O piloto poupou 30 litros em uma semana.</p><small>' +
        credit +
        '</small>') +
    '</section>'
  )
}
function project(m, a, b, v) {
  const h = heading,
    o = option
  switch (m) {
    case 9:
      return block(
        h('clipboard-list', 'Entregas do projeto') +
          table(
            ['Área', 'Precisa de'],
            [
              ['Análise', 'Robô pronto'],
              ['Biologia', 'Requisitos da planta'],
              ['Programação', 'Faixa de umidade'],
            ],
          ),
        orderPanel(),
      )
    case 10:
      return block(
        h('history', 'Ficha do canteiro') +
          info('Versão 1 · Lia', 'Umidade registrada · 53%', 'file-text') +
          (v
            ? info('Lia · revisão simulada', 'Inverti os dígitos. A sonda marcou 35%.')
            : tool('preview', 'Abrir revisão', 'messages-square', 'wide')) +
          (v && a >= 0
            ? note(
                (a ? 'Versão 2' : 'Substitui versão 1') +
                  ' · 35% · ' +
                  (['Lia', 'você'][b] || 'autoria pendente'),
              )
            : ''),
        o(0, 'Atualizar ficha', ['Sobrescrever', 'Nova versão']) +
          o(1, 'Autoria da medição', ['Lia', 'Eu']),
      )
    case 11:
      return block(
        h('calendar-days', 'Plano revisado') +
          boardDays(a) +
          info(
            'Lia · revisão simulada',
            'Preciso mostrar que o robô é seguro e quanto ele economizou. Cabe tudo em três dias?',
          ) +
          (a >= 0 && b >= 0
            ? note(
                b
                  ? 'Resposta · A sonda atrasou. Vamos adiar ' +
                      ['o teste.', 'a análise.', 'a animação.'][a]
                  : 'Resposta · Vamos entregar tudo em três dias.',
              )
            : ''),
        o(0, 'Adiar', ['Teste', 'Análise', 'Animação']) +
          o(1, 'Resposta à revisão', ['Manter tudo', 'Explicar o corte']),
      )
    case 12:
      return block(
        h('chart-no-axes-column', 'Volume de água', '1 canteiro') +
          volumes() +
          note('Dois períodos de sete dias no mesmo canteiro, com condições comparáveis.'),
        adjust(0, 'Economia no piloto', 0, 60, ' L', 10) +
          o(1, 'Conclusão', ['Neste teste', 'Em toda estação']),
      )
    case 13:
      return block(
        info('Conselho simulado', 'E se a sonda falhar durante a rega?') +
          garden(!v, 0, v ? null : 31) +
          tool(
            'preview',
            v ? 'Sinal perdido · bomba parada' : 'Desconectar sonda',
            'unplug',
            'wide',
            !!v,
          ),
        o(0, 'Evidência para a resposta', ['Gráfico semanal', 'Teste de falha']) +
          o(1, 'O que afirmar?', ['Parou neste teste', 'Nunca vai falhar']),
      )
    case 14:
      return budget(a, b)
    case 15:
      return block(
        h('image', 'Acervo local') +
          garden(false, 1, 45) +
          note(
            'Canteiro · Lia · CC BY 4.0. Pode adaptar com crédito, referência à licença e aviso de mudança.',
          ) +
          (a >= 0
            ? info(
                'Crédito na peça',
                (a ? 'Canteiro · Lia · Acervo local · CC BY 4.0' : 'Lia') +
                  (b === 0 ? ' · cores adaptadas' : ''),
                'stamp',
              )
            : ''),
        o(0, 'Referência', ['Só autora', 'Obra, autora e licença']) +
          o(1, 'Mudança de cor', ['Registrar', 'Omitir']),
      )
    case 16:
      return block(
        h('shield-check', 'Alcance das permissões') +
          table(
            ['Item', 'Uso permitido'],
            [
              ['Retrato', 'Mural físico da sala'],
              ['Desenho', 'Mostra com crédito'],
              ['Telefone', 'Confirmar horário'],
            ],
          ) +
          note(
            'Prévia · ' +
              (['Desenho com crédito', 'Retrato'][a] || 'sem imagem') +
              ' · ' +
              (['com telefone', 'sem telefone'][b] || 'dados a decidir'),
          ),
        o(0, 'Ilustração digital', ['Desenho', 'Retrato']) +
          o(1, 'Telefone do participante', ['Exibir', 'Omitir']),
      )
    case 17:
      return block(
        modes('tab', ['Desenho', 'Áudio'], v) +
          info(
            v ? 'Voz · autorização local' : 'Canteiro · CC BY 4.0',
            v
              ? 'Somente na sala deste aparelho. A autorização prevê retirada mediante pedido.'
              : 'É permitido compartilhar e adaptar com os créditos e as condições da licença.',
            v ? 'volume-2' : 'image',
          ) +
          note(
            s.seen !== 3
              ? 'Confira o outro termo.'
              : a === 0
                ? 'Alcance · qualquer visitante da internet.'
                : a === 1
                  ? 'Alcance · acesso neste aparelho.'
                  : 'Dois termos lidos.',
          ),
        o(0, 'Publicar a montagem', ['Site aberto', 'Sala local']) +
          o(1, 'Se pedirem a retirada da voz', ['Retirar e registrar', 'Ignorar']),
      )
    case 18:
      return block(
        h('palette', 'Capa da exposição') +
          garden(true, s.art ?? data.cover, 34) +
          modes('art', ['Horta', 'Tomateiros'], s.art ?? data.cover) +
          '<label class="author">Título opcional<input maxlength="40" id="caption" placeholder="O canteiro da mostra" value="' +
          esc(data.artTitle) +
          '"></label>',
        o(0, 'Legenda', ['30 L a menos no piloto', 'Sempre poupa 30 L']) +
          o(1, 'Crédito da ilustração', ['Sem crédito', 'Lia e licença']) +
          note(b === 1 ? credit : 'Use um título sem dados pessoais.'),
      )
    case 19:
      return block(
        h('audio-lines', 'Trilha da mostra') +
          volumes() +
          '<div class="tabs">' +
          (initial.narracao ? tool('playVoice', 'Ouvir fala', 'volume-2') : '') +
          tool('preview', 'Ler roteiro', 'file-text') +
          '</div>' +
          (v ? note(transcript) : ''),
        o(0, 'Transcrição', [
          'Na semana do teste, o robô usou trinta litros no canteiro.',
          transcript,
        ]) +
          o(1, 'Descrição do gráfico', [
            'Manual 120 L, robô 90 L',
            'A barra verde é menor que a roxa',
          ]),
      )
    case 20:
      return block(
        exhibit(v, data.cover, data.artTitle) +
          tool(
            'tab:' + (1 - v),
            v ? 'Voltar à capa' : 'Ver dados',
            v ? 'arrow-left' : 'arrow-right',
            'wide',
          ),
        note(
          'Visita · ' +
            (s.seen !== 3 ? 'capa aberta' : v ? 'dados abertos' : 'ida e volta completas'),
        ) +
          o(0, 'Onde publicar?', ['Site aberto', 'Sala local']) +
          note('Áudio autorizado neste aparelho. A exposição fica neste navegador.'),
      )
  }
}
document.addEventListener('input', (e) => {
  if (e.target.id === 'caption') {
    data.artTitle = e.target.value.replace(/\p{Cc}/gu, '')
    save()
  }
})
function feedback() {
  const m = mode(),
    a = val(),
    b = val(1)
  const reason = [
    a !== 1 ? 0 : 1,
    a < 8 ? 0 : a === 8 ? 1 : 2,
    a === 7 ? 0 : b === 9 ? 1 : 2,
    a !== 1 ? 0 : 1,
    a !== 1 ? 0 : 1,
    a !== 1 ? 0 : 1,
    a !== 0 ? 0 : 1,
    a > 35 ? 0 : a < 35 ? 1 : b < 55 ? 2 : 3,
    a !== 1 ? 0 : 1,
    s.list[0] === 1 ? 0 : s.list[0] === 0 ? 1 : 2,
    a !== 1 ? 0 : 1,
    a === 0 ? 0 : a === 1 ? 1 : 2,
    a !== 30 ? 0 : 1,
    a !== 1 ? 0 : 1,
    a * 120 + (b === 1 ? 40 : 0) > 180 ? 0 : b !== 1 ? 1 : 2,
    a !== 1 ? 0 : 1,
    a !== 0 ? 0 : 1,
    a !== 1 ? 0 : 1,
    a !== 0 ? 0 : 1,
    a !== 1 ? 0 : 1,
    0,
  ][m]
  return why[m][reason] || row()[4]
}
function describe() {
  const m = mode(),
    a = val(),
    b = val(1)
  const chosen = [...root.querySelectorAll('.arena .field:not(.number)')]
    .map((f) => {
      const selected = f.querySelector('button.on')
      return selected
        ? f.querySelector('b').innerText.trim() + ' · ' + selected.innerText.trim()
        : ''
    })
    .filter(Boolean)
  root.querySelectorAll('.arena .number').forEach((f) => {
    chosen.push(f.querySelector('b').innerText + ' · ' + f.querySelector('output').innerText)
  })
  if (m === 1)
    chosen.push(
      [8, 9, 10]
        .map((x) => x + ' pessoas · ' + (compile(0, a).run(x) ? 'aceita' : 'recusa'))
        .join(', '),
    )
  if (m === 4)
    chosen.push('Sem vaga · ' + assign(a).missed + ' / Espera total · ' + assign(a).delay + ' min')
  if (m === 5) chosen.push(a === 1 && b === 0 ? 'Correção recebida · 14 h' : 'Correção bloqueada')
  if (m === 7 || m === 8)
    chosen.push(
      simulation()
        .map((z) => degrees(z.v) + ' · ' + (z.on ? 'ligada' : 'desligada'))
        .join(', '),
    )
  if (m === 9) chosen.push(s.list.map((x) => sequences[m][x]).join(' → '))
  if (m === 10) chosen.push('53% → 35%')
  if (m === 14) chosen.push('R$ ' + (a * 120 + (b === 1 ? 40 : 0)) + ' de R$ 180')
  if (m === 18)
    chosen.push(
      (s.art ?? data.cover) === 1 ? 'Tomateiros' : 'Horta',
      data.artTitle || 'O canteiro da mostra',
    )
  return row()[0] + ' — ' + chosen.join(' / ')
}

function trace() {
  const m = mode(),
    a = val(),
    b = val(1)
  if (m === 0)
    return ['Horta', '', 2.5].map((v, i) => {
      const f = compile(i === 2 ? b : a, 6)
      return [
        i === 2 ? 'Vagas · 2,5' : i ? 'Título vazio' : 'Título · Horta',
        f.label +
          ' → ' +
          (f.run(v) ? 'aceita' : 'recusa') +
          ' · esperado · ' +
          (i ? 'recusa' : 'aceita'),
      ]
    })
  if (m <= 2) {
    const fn = compile(0, m === 1 ? a : b)
    return (m === 1 ? [8, 9, 10] : [a, 10]).map((x) => [
      'Grupo com ' + x + ' pessoas',
      fn.label + ' → ' + (fn.run(x) ? 'aceita' : 'recusa'),
    ])
  }
  if (m === 4)
    return [0, 1].map((i) => [
      i ? 'Menos opções' : 'Chegada',
      schedule(i) +
        note(assign(i).avg + ' min de espera média · ' + assign(i).missed + ' sem vaga'),
    ])
  if (m === 7 || m === 8)
    return simulation().map((x, i) => [
      'Leitura ' + (i + 1) + ' · ' + degrees(x.v),
      'Bomba antes · ' +
        (x.prior ? 'ligada' : 'desligada') +
        ' → depois · ' +
        (x.on ? 'ligada' : 'desligada') +
        note(readReason(x, m === 7 ? a : 35, m === 7 ? b : 55, i, b === 0)),
    ])
  if (m === 9)
    return s.list.map((x) => [
      sequences[m][x],
      [
        'Requer a faixa de umidade.',
        'Requer o robô pronto.',
        'Pode começar com os requisitos da planta.',
      ][x],
    ])
  if (m === 11)
    return [
      ['Prazo', boardDays(a)],
      ['Essenciais', a === 2 ? 'Teste e análise mantidos.' : 'Falta uma etapa essencial.'],
    ]
  if (m === 12)
    return [
      ['Medição', volumes()],
      ['Diferença', '120 L − 90 L = 30 L. A comparação vale para este piloto.'],
    ]
  return [
    [
      'Orçamento',
      a + ' × R$ 120 + R$ ' + (b === 1 ? 40 : 0) + ' = R$ ' + (120 * a + (b === 1 ? 40 : 0)),
    ],
    ['Condição', 'O conselho só amplia se houver nova medição.'],
  ]
}
function showTrace() {
  const seq = trace(),
    i = studio.index
  return (
    '<small>Passo a passo · ' +
    (i + 1) +
    ' de ' +
    seq.length +
    '</small><h2>' +
    seq[i][0] +
    '</h2><div>' +
    seq[i][1] +
    '</div><div class="actions">' +
    tool('backward', 'Anterior', 'arrow-left', '', !i) +
    tool('forward', 'Próximo', 'arrow-right', 'main', i === seq.length - 1) +
    '</div>' +
    tool('close', 'Voltar à atividade', 'rotate-ccw')
  )
}
let galleryPage = 0
function gallery() {
  const pub = data.published
  return (
    '<small>Mostra Sustentável · Publicada neste aparelho</small>' +
    exhibit(galleryPage, pub.art, pub.caption, true) +
    tool(
      'page:' + (1 - galleryPage),
      galleryPage ? 'Voltar à capa' : 'Ver dados',
      galleryPage ? 'arrow-left' : 'arrow-right',
      'main turn',
    ) +
    '<div class="actions">' +
    tool('poster', 'Cartaz SVG', 'download') +
    tool('png', 'Cartaz PNG', 'image-down') +
    tool('replay', 'Revisar mostra', 'pencil') +
    '</div>' +
    tool('close', 'Voltar', 'arrow-left')
  )
}
async function poster(png = false) {
  const pub = data.published,
    svg = garden(true, pub.art, 34).replace(
      '<svg ',
      '<svg x="45" y="163" width="710" height="213" ',
    )
  const out =
    '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="760" viewBox="0 0 800 760"><rect width="800" height="760" fill="#fff"/><g font-family="sans-serif" font-weight="700" fill="#192946"><text x="45" y="62" font-size="18" fill="#007c5c">MOSTRA SUSTENTÁVEL · PROJETO SIMULADO</text><text x="45" y="128" font-size="' +
    Math.min(40, Math.floor(704 / pub.caption.length)) +
    '">' +
    esc(pub.caption) +
    '</text>' +
    svg +
    '<text x="45" y="440" font-size="27">Uma semana de rega</text><rect x="45" y="475" width="540" height="44" rx="10" fill="#6534cb"/><rect x="45" y="534" width="405" height="44" rx="10" fill="#00795d"/><g font-size="23" fill="white"><text x="62" y="505">Manual · 120 L</text><text x="62" y="564">Robô · 90 L</text></g><text x="45" y="634" font-size="23">O piloto poupou 30 litros em uma semana.</text><text x="45" y="707" font-size="18">' +
    credit +
    '</text></g></svg>'
  const src = URL.createObjectURL(new Blob([out], { type: 'image/svg+xml;charset=utf-8' }))
  let file = new Blob([out], { type: 'image/svg+xml' })
  try {
    if (png) {
      const image = new Image()
      image.src = src
      await image.decode()
      const cv = document.createElement('canvas')
      cv.width = 1600
      cv.height = 1520
      cv.getContext('2d').drawImage(image, 0, 0, 1600, 1520)
      const blob = await new Promise((resolve) => cv.toBlob(resolve, 'image/png'))
      if (!blob) throw Error()
      file = blob
    }
    port.postMessage(png ? { type: 'manual', png: file } : { type: 'cartaz', svg: file })
  } catch {
    const button = modal.querySelector('[data-go=png] span')
    if (button) button.textContent = 'Tente o SVG'
  } finally {
    setTimeout(() => {
      URL.revokeObjectURL(src)
    }, 5000)
  }
}

const labNames = [
  'Testar o gerador',
  'Horários de Ana',
  'Controle da rega',
  'Dias disponíveis',
  'Consumo do robô',
  'Condições de uso',
  'Acesso ao conteúdo',
]
const labConfig = [
  ['Capacidade', 5, 12, 7, 'Qual limite aceita grupos de 8 e 9 sem aceitar o de 10?'],
  [
    'Último horário possível para Ana',
    14,
    16,
    16,
    'Quando dar prioridade a quem tem menos opções deixa alguém sem vaga?',
  ],
  [
    'Umidade',
    25,
    60,
    35,
    'Compare os dois estados iniciais. O que acontece se a sonda perder o sinal?',
  ],
  ['Prazo em dias', 2, 5, 3, 'Qual é o menor prazo para manter as três entregas em sequência?'],
  ['Litros na semana', 85, 135, 90, 'A partir de qual volume deixa de haver economia?'],
  [
    'Permissão do áudio',
    0,
    2,
    1,
    'Mude a autorização da voz. O que isso permite fazer com a montagem?',
  ],
  [
    'Modo de visita',
    0,
    2,
    0,
    'O que o visitante consegue saber se não puder ver o gráfico ou ouvir o relato?',
  ],
]
function setupLab(owner = id) {
  return { owner, signal: 0, q: labConfig[owner][3], guess: '', last: '', ...data.labDrafts[owner] }
}
function keepTrial(x) {
  const { owner, q, guess, signal } = x
  if (guess.trim()) data.labDrafts[owner] = { q, guess, signal }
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
      body = programBench(n)
      x.outcome =
        'Limite ' +
        n +
        ' · grupos aceitos · ' +
        ([8, 9, 10].filter((z) => compile(0, n).run(z)).join(', ') || 'nenhum')
      break
    case 1: {
      const rows = [0, 1].map((j) => assign(j, n - 14)),
        missing = rows[1].placed.indexOf(null)
      v = n + ' h'
      body =
        table(
          ['Regra', 'Sem vaga', 'Espera média'],
          rows.map((z, j) => [j ? 'Menos opções' : 'Chegada', z.missed, z.avg + ' min']),
        ) +
        note('Menos opções · em caso de empate, vale a ordem de chegada.') +
        schedule(true, 3, n - 14)
      x.outcome =
        'Ana até ' +
        n +
        ' h · ' +
        (missing < 0
          ? 'Todos têm vaga. Ana fica com o último horário.'
          : ['Ana', 'Beto', 'Cris'][missing] +
            ' fica sem vaga. ' +
            (n === 14
              ? 'Ana chegou antes de Beto e ambos só podem vir às 14 h.'
              : 'As duas vagas possíveis para Ana já foram ocupadas.'))
      break
    }
    case 2: {
      const reading = x.signal ? null : n,
        off = cycle([reading], 35, 55)[0].on,
        on = cycle([28, reading], 35, 55)[1].on
      v = degrees(reading)
      body =
        group(
          'Sonda',
          choice('signal:0', 'Com sinal', !x.signal) + choice('signal:1', 'Sem sinal', !!x.signal),
        ) +
        garden(on, 0, reading) +
        table(
          ['Antes', 'Depois'],
          [
            ['Desligada', off ? 'Ligada' : 'Desligada'],
            ['Ligada', on ? 'Ligada' : 'Desligada'],
          ],
        )
      x.outcome =
        v +
        ' · ' +
        (x.signal
          ? 'Por segurança, a bomba fica desligada até uma nova leitura válida.'
          : off === on
            ? 'Nos dois casos, a bomba fica ' + (on ? 'ligada.' : 'desligada.')
            : 'De 35% até menos de 55%, vale o estado anterior.')
      break
    }
    case 3:
      body = boardDays(-1, n)
      x.outcome =
        n +
        ' dias · ' +
        (n < 3
          ? 'Nem as duas entregas essenciais cabem.'
          : n === 3
            ? 'Adie só a animação.'
            : 'O plano completo cabe no prazo.')
      break
    case 4:
      v = n + ' L'
      body = volumes(n)
      x.outcome =
        n +
        ' litros · ' +
        (n === 120
          ? 'consumo igual'
          : Math.abs(120 - n) + ' litros ' + (n > 120 ? 'a mais' : 'a menos'))
      break
    case 5:
      v = ['Negada', 'Local', 'Pública'][n]
      body =
        info('Desenho com atribuição', 'Uso permitido na sala e no site.', 'image') +
        info('Voz', v, 'mic')
      x.outcome =
        'Voz · ' +
        v +
        ' · ' +
        [
          'Remova a voz para exibir.',
          'Exiba a montagem apenas na sala.',
          'A montagem com créditos também pode ir ao site.',
        ][n]
      break
    case 6:
      v = ['Completo', 'Sem som', 'Só texto'][n]
      body =
        (n === 2 ? note('Manual · 120 litros. Robô · 90 litros.') : volumes()) +
        (n === 0 && initial.narracao ? tool('sound', 'Ouvir o relato', 'volume-2') : '') +
        note(transcript)
      x.outcome =
        v +
        ' · ' +
        [
          'Gráfico e texto disponíveis. O som depende da narração.',
          'A transcrição conserva a fala.',
          'Os dois volumes e a diferença continuam disponíveis.',
        ][n]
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
    (x.signal
      ? ''
      : group(
          name,
          tool('decrease', 'Diminuir', 'minus', 'stepper', n === min) +
            '<output>' +
            v +
            '</output>' +
            tool('increase', 'Aumentar', 'plus', 'stepper', n === max),
          'number',
        )) +
    ('<div aria-live="polite">' + note(x.outcome, 'result') + '</div>') +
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
  } else if (k === 'signal') {
    x.signal = a
    x.last = ''
  } else {
    x.q += (x.owner === 4 ? 5 : 1) * (k === 'increase' ? 1 : -1)
    x.last = ''
  }
  keepTrial(x)
  show('lab')
  if (keyboard)
    (
      modal.querySelector('[data-go="' + k + (k === 'signal' ? ':' + a : '') + '"]:enabled') ||
      modal.querySelector('.stepper:enabled') ||
      modal.querySelector('.labstage [aria-pressed="true"]') ||
      modal.querySelector('.close')
    )?.focus()
}
restore()
map()
