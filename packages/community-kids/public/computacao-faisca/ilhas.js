// Carregado uma vez por mapa, no documento isolado, antes de jogos.js.
// Cada nível fornece as cenas, as respostas e a frase de conclusão da rodada.
const icon = (k, cl = '') =>
  '<svg class="ic ' +
  cl +
  '" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">' +
  (icons[k] || '') +
  '</svg>'
icons.beacon =
  '<path d="M4 22h16M8 22 10 10h4l2 12M7 10h10M9 10V5l3-3 3 3v5M2 4l3 2m14 0 3-2M9 16l6 2"/>'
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
  '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')" ' + extra + '>' + body + '</g>'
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
  leaf = '#16aa72',
  navy = '#293d66'
// As pessoas das cenas, com o desenho oficial: Dedé, Debinha (n = 1) e Helena (n = 2), a adulta
// de confiança. `friend` é a cabeça e os ombros, para cartões e janelas.
const PESSOAS = [
  ['dede', 114],
  ['debinha', 158],
  ['helena', 131],
]
function friend(x, y, s, n = 0) {
  const [nome, largura] = PESSOAS[n]
  return g(
    x,
    y,
    s,
    `<image href="${images[nome]}" x="${-largura / 2}" y="-83" width="${largura}" height="160"/>`,
  )
}
/** Dedé ou Debinha (n = 1) de corpo inteiro, com os pés em (x, y). */
function inteira(x, y, altura, n = 0) {
  const largura = altura * (n ? 247 / 640 : 192 / 640)
  return `<image href="${images[n ? 'debinhaInteira' : 'dedeInteiro']}" x="${x - largura / 2}" y="${y - altura}" width="${largura}" height="${altura}"/>`
}
function pine(x, y, s = 1, c = 0) {
  const b = ['#0c875e', '#009388', '#347dcc'][c],
    h = ['#58ce83', '#45c79b', '#58c6d9'][c]
  return g(
    x,
    y,
    s,
    el(0, 0, 22, 6, '#17365b20') +
      rect(-4, -24, 8, 24, 3, '#925b46') +
      path(
        'M0 -70 Q-4 -70 -9 -60 L-24 -23 Q-28 -13 -17 -12 L17 -12 Q28 -13 24 -23 L9 -60 Q4 -70 0 -70',
        b,
      ) +
      path('M0 -70 Q-4 -70 -9 -60 L-22 -29 Q6 -31 7 -64 Q3 -70 0 -70', h),
  )
}
function bush(x, y, s = 1) {
  return g(
    x,
    y,
    s,
    el(0, 0, 30, 6, '#152f4a20') +
      path('M-28 -1C-34 -17 -19 -22 -14 -16C-12 -40 15 -35 16 -15C32 -26 37 -4 26 -1Z', '#1cab7b') +
      path('M-28 -1Q-30 -15 -14 -15Q3 -5 9 -1Z', '#8dd758') +
      ball(0, -22, 4, '#fff494') +
      ball(20, -11, 4, white),
  )
}
function beacon(x, y, s, light = true) {
  return g(
    x,
    y,
    s,
    el(0, 1, 54, 10, '#193e6930') +
      path('M-33 0L-20 -93H20L33 0Z', '#fffbed') +
      path('M-30 -23L-27 -43H27L30 -23ZM-24 -64L-21 -84H21L24 -64Z', red) +
      path('M10 -93H20L33 0H16Z', '#3c42751f') +
      rect(-10, -21, 20, 21, 8, navy) +
      rect(-10, -11, 20, 12, 1, navy) +
      rect(-6, -60, 12, 15, 6, navy) +
      rect(-23, -125, 46, 38, 5, navy) +
      rect(-16, -120, 32, 28, 4, light ? '#ffd854' : '#b0d0eb') +
      (light ? ball(0, -106, 10, '#fffad1') : '') +
      rect(-34, -94, 68, 9, 4, '#284675') +
      rect(-27, -88, 54, 6, 2, '#52719e') +
      rect(-4, -157, 8, 18, 3, navy) +
      ball(0, -155, 6, yellow) +
      path('M-31 -124Q0 -165 31 -124Z', '#f95453') +
      rect(-33, -129, 66, 8, 4, '#cf3b49'),
  )
}
function hut(x, y, s) {
  return g(
    x,
    y,
    s,
    el(0, 1, 76, 12, '#193e6930') +
      rect(-55, -73, 110, 72, 5, '#ffe7a5') +
      rect(-49, -105, 16, 41, 4, '#bd6052') +
      path('M-69 -60L-28 -114L32 -114L68 -60Z', '#ec5257') +
      path('M-24 -60L28 -109L63 -60Z', '#fff5d1') +
      line('M-24 -60L27 -112L69 -60', '#a33645', 10) +
      line('M-24 -64L27 -116L69 -64', '#ff7060', 9) +
      rect(-65, -66, 44, 8, 4, '#c53a4b') +
      rect(-39, -47, 26, 47, 5, '#12837d') +
      ball(-20, -22, 3, yellow) +
      rect(9, -50, 33, 32, 5, white) +
      rect(13, -46, 25, 24, 3, '#4d9fdd') +
      line('M25 -44V-23M14 -34H37', white, 3) +
      ball(25, -75, 10, '#ffbb33') +
      line('M25 -75V-81M25 -75L30 -74', navy, 3),
  )
}
function tent(x, y, s) {
  return g(
    x,
    y,
    s,
    el(0, 1, 71, 11, '#193e6930') +
      rect(-49, -54, 98, 53, 4, '#ffe7a5') +
      path('M-30 0L0 -49 31 0Z', '#703594') +
      rect(-3, -120, 6, 55, 2, navy) +
      path('M0 -119L40 -109L0 -97Z', '#f64e71') +
      path('M-63 -52Q-17 -78 0 -94Q17 -78 63 -52Z', '#fb6c76') +
      path('M-39 -52L0 -94L-14 -52ZM39 -52L0 -94L14 -52Z', '#fff2cd') +
      Array.from({ length: 5 }, (_, i) =>
        rect(-62 + i * 25, -54, 25, 16, 7, i % 2 ? '#ffcf52' : '#db3860'),
      ).join('') +
      ball(0, -94, 6, yellow),
  )
}
function boat(x, y, s) {
  return g(
    x,
    y,
    s,
    el(0, 3, 56, 7, '#288dbe42') +
      rect(-3, -83, 5, 78, 2, '#835648') +
      path('M4 -76Q33 -52 35 -27H4Z', white) +
      path('M-8 -66L-38 -26H-8Z', '#ffce54') +
      path('M2 -83L24 -77L2 -71Z', red) +
      path('M-50 -19H49Q41 0 28 0H-29Q-42 0 -50 -19Z', '#ce4e51') +
      rect(-52, -22, 103, 8, 4, '#ff875b') +
      line('M-38 -10H38', '#fff2de', 3),
  )
}
function clouds(x, y, s) {
  return g(
    x,
    y,
    s,
    path('M0 0C-6 -19 15 -28 26 -19C26 -55 79 -53 82 -19C102 -31 118 -14 116 0Z', '#ffffffda'),
  )
}
function waves(w, h, n = 24) {
  return Array.from({ length: n }, (_, i) =>
    g(
      (i * 107 + 12) % w,
      (i * 231 + 24) % h,
      0.45 + (i % 4) * 0.16,
      line('M0 0 q10 7 20 0 q10 7 20 0 q10 7 20 0', '#ffffff91', 5),
    ),
  ).join('')
}
function ground(x, y, sx, sy, c) {
  const shore = ['#94bdee', '#72ccad', '#b59ee6'][c],
    land = ['#dbeaff', '#d5f6df', '#eae2ff'][c]
  const d =
    'M-219 18C-221 -42 -195 -91 -123 -113Q-73 -147 7 -135C66 -138 125 -139 168 -91Q225 -59 219 12C232 78 186 108 126 121Q52 151 -22 138C-85 145 -146 121 -170 104Q-226 78 -219 18Z'
  return (
    '<g transform="translate(' +
    x +
    ' ' +
    y +
    ') scale(' +
    sx +
    ' ' +
    sy +
    ')">' +
    path(d, '#a3dfea', '#dffaff', 27) +
    '<g transform="translate(0 12)">' +
    path(d, shore, shore, 7) +
    '</g>' +
    path(d, land, white, 5) +
    line('M-189 43l5 -4 6 6 5 -6M101 -72l5 -5 6 5 7 -5M-35 107l5 -5 6 5 6 -5', shore, 4) +
    '</g>'
  )
}
function flowers(x, y) {
  return [
    [-7, 0],
    [15, -10],
    [0, 15],
    [19, 13],
  ]
    .map(
      ([a, b], i) =>
        ball(x + a, y + b, 6, i % 2 ? '#ff8aac' : '#fff') + ball(x + a, y + b, 2.7, '#ffb324'),
    )
    .join('')
}

const root = document.querySelector('main'),
  modal = document.querySelector('dialog')
// `roteiro.label` é a etiqueta do mapa ("Computação · 1 de 3"); os nomes das figuras são `figuras`.
const { games, figuras: label, names, profile, themes, allDone, prompts, mapVoice, cues } = roteiro
const data = {
  stars: [...initial.stars],
  last: initial.last,
  drafts: initial.drafts,
  invite: initial.invite,
}
let storage = initial.storage
const save = () => port.postMessage({ type: 'draft', last: data.last, drafts: data.drafts })
let id = 0,
  r = 0,
  view = 'map',
  state = {},
  say = '',
  tone = '',
  seq = 0,
  busy = false,
  auto = true,
  playing = 0
let keyboard = false,
  phrases = [],
  aoCalar = null
const game = () => games[id],
  row = () => game().rounds[r],
  current = () => (data.stars[data.last] < 3 ? data.last : data.stars.findIndex((a) => a < 3))
const total = () => data.stars.reduce((a, b) => a + b, 0)
function highlight(m) {
  document.querySelectorAll('.spoken').forEach((el) => {
    el.classList.remove('spoken')
  })
  if (!m) return
  const focus = Array.from(
    document.querySelectorAll(
      '.pickable,.cards .piece,.basket,.node,.actions .big,.doit,.intro .big',
    ),
  ).find(
    (b) => b.getAttribute('aria-label') === m || b.querySelector('.spotName')?.textContent === m,
  )
  focus?.classList.add('spoken')
}
function stopVoice() {
  if (phrases.length) port.postMessage({ type: 'stopNarration' })
  playing++
  phrases = []
  highlight()
  showVoice(false)
  aoCalar?.()
}
function speak(...msg) {
  stopVoice()
  if (!initial.narracao) return
  phrases = msg.filter(Boolean)
  showVoice(true)
  port.postMessage({ type: 'narrate', id: playing, texts: phrases })
}
const btn = (go, name, inner, cls = '', attrs = '') =>
  `<button type="button" class="${cls}" data-go="${go}" aria-label="${name}" ${attrs}>${inner}</button>`
const sound = () =>
  !initial.narracao
    ? ''
    : btn('listen', 'Ouvir', icon('volume-2') + '<span>Ouvir</span>', 'btn sunny listen')
function showVoice(on) {
  const b = document.querySelector('.listen')
  if (!b) return
  const caption = on ? 'Parar' : 'Ouvir'
  b.setAttribute('aria-label', caption)
  b.innerHTML = icon(on ? 'pause' : 'volume-2') + '<span>' + caption + '</span>'
  b.classList.toggle('voicing', on)
}
const back = () =>
  btn(
    view === 'map' ? 'exit' : 'map',
    view === 'map' ? 'Voltar' : 'Voltar ao mapa',
    icon('arrow-left'),
    'btn back',
  )
const adult = () =>
  btn('adult', 'Para o adulto', icon('users') + '<span>Para o adulto</span>', 'btn adult')
const stars = (n, now = false) =>
  `<span class="stars" role="img" aria-label="${n} de 3 estrelas">${[0, 1, 2].map((i) => star(i < n).replace('class="ic', 'class="ic ' + (now && i === n ? 'activeStar' : ''))).join('')}</span>`
function theme(c) {
  themes[c].forEach((v, i) => {
    document.body.style.setProperty(['--color', '--deep', '--pale', '--edge'][i], v)
  })
}
function logo() {
  return frame(
    rect(6, 12, 88, 64, 13, '#683bf4') +
      rect(14, 20, 72, 47, 6, '#dfeaff') +
      rect(42, 74, 16, 11, 2, '#683bf4') +
      rect(28, 82, 44, 8, 4, '#683bf4') +
      line('M35 35L25 45L35 55M65 35L75 45L65 55', blue, 6) +
      line('M54 31L46 57', '#ee649b', 5),
  )
}

function topBar(n) {
  return `<header>${back()}<h1 class="subject"><i>${id + 1}</i><span><small>${profile}</small>${game().t}</span></h1><div class="space"></div>${n == null ? '' : stars(n, !state.correct)}${adult()}${sound()}</header>`
}
function enter(i) {
  stopVoice()
  seq++
  busy = false
  id = i
  view = 'intro'
  r = data.stars[id] % 3
  theme(game().c)
  const a = game()
  say = a.home
  root.className = 'inside'
  const vamos =
    data.stars[i] === 3 ? 'Jogar de novo' : r || data.drafts[i] ? 'Continuar o jogo' : 'Vamos!'
  root.innerHTML = `${topBar(null)}<section class="intro panel" style="position:relative"><div class="poster">${poster(i)}<div class="speech">${zappy('speaking')}<p>${say}</p></div></div>
 <div class="plan"><h2>Veja como joga</h2><div class="roundList" inert><div class="cards"></div><div></div></div>
 <div class="actions">${btn('demo', 'Ver de novo', icon('rotate-ccw') + 'Ver de novo', 'btn')}</div>${btn('play', vamos, icon('play') + vamos, 'btn primary big')}</div></section>${adult()}`
  window.scrollTo(0, 0)
  demonstrar([a.t, say], vamos)
}
// "Veja como joga": a mão toca nas peças e a cena responde, como na rodada. Não há lista para ler,
// e o exemplo mostra o gesto com outra peça, nunca a resposta da criança.
const MAO =
  '<svg viewBox="0 0 24 24" width="56" height="56" stroke="#0f1a33" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path fill="#ffce88" d="M6 14V4a2 2 0 0 1 4 0v5a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L6 14Z"/><path fill="none" d="M10 9v2M14 10v1M18 11v1"/></svg>'
/** Fala e espera a voz calar. Sem voz, espera só o tempo de ver. */
function dizer(textos, minimo) {
  const ver = wait(minimo)
  if (!auto || !initial.narracao) return ver
  speak(...textos)
  const fim = new Promise((ok) => {
    aoCalar = ok
  })
  return Promise.all([ver, Promise.race([fim, wait(9000)])])
}
async function demonstrar(antes, depois) {
  const vez = ++seq,
    { pecas, cenas, passos } = demos[id],
    parou = () => vez !== seq || view !== 'intro'
  const intro = root.querySelector('.intro'),
    [cartas, legenda] = intro.querySelector('.roundList').children
  intro.querySelector('.mao')?.remove()
  cartas.innerHTML = pecas.map(pecaDaDemo).join('')
  const mostrar = (n) => {
    const caixa = document.createElement('div')
    caixa.innerHTML = cenas[n]()
    intro.querySelector('.poster').firstElementChild.replaceWith(caixa.firstElementChild)
  }
  mostrar(0)
  legenda.textContent = passos[0][1]
  await dizer(antes, 700)
  if (parou()) return
  const mao = document.createElement('span')
  mao.className = 'mao'
  mao.setAttribute('aria-hidden', 'true')
  mao.style.cssText = 'position:absolute;left:0;top:0;z-index:2;pointer-events:none'
  mao.innerHTML = MAO
  const andar = (x, y, tamanho = 1) => {
    mao.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + tamanho + ')'
  }
  intro.append(mao)
  andar(intro.clientWidth - 70, intro.clientHeight - 70)
  const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches
  await wait(60)
  if (!calmo) mao.style.transition = 'transform .8s ease-in-out'
  for (const [n, texto, cena] of passos) {
    if (parou()) return
    const peca = cartas.children[n],
      a = intro.getBoundingClientRect(),
      b = peca.getBoundingClientRect(),
      x = b.left - a.left + b.width / 2 - 10,
      y = b.top - a.top + b.height / 2 - 4
    legenda.textContent = texto
    andar(x, y)
    const voz = dizer([texto], 0)
    await wait(950)
    if (parou()) return
    if (!calmo) mao.style.transition = 'transform .15s'
    andar(x, y, 0.8)
    await wait(260)
    if (parou()) return
    andar(x, y)
    if (!calmo) mao.style.transition = 'transform .8s ease-in-out'
    peca.classList.add('on')
    mostrar(cena)
    await Promise.all([voz, wait(1500)])
  }
  if (parou()) return
  mao.remove()
  if (auto) speak(depois)
}

function chime(ok) {
  try {
    window.audioCtx ??= new AudioContext()
    const z = window.audioCtx
    z.resume()
    const t = z.currentTime
    ;(ok ? [523, 659, 784] : [360, 300]).forEach((hz, i) => {
      const osc = z.createOscillator(),
        v = z.createGain()
      osc.frequency.value = hz
      osc.type = 'sine'
      osc.connect(v)
      v.connect(z.destination)
      v.gain.setValueAtTime(0.045, t + i * 0.1)
      v.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.1 + 0.23)
      osc.start(t + i * 0.1)
      osc.stop(t + i * 0.1 + 0.26)
    })
  } catch {}
}
function tell(m, style = '', voice = true) {
  say = m
  tone = style
  render()
  if (auto && voice) speak(...[].concat(m))
}
/** Um balão só: a pergunta da rodada na primeira linha e o recado embaixo. */
const balao = () => '<div class="bubble ' + tone + '">' + fala.balao(ask(), say, tone) + '</div>'
const RESPOSTAS = /^(pick|sort|device|pair|pause|keys|tablet):/
const alternativas = () => fala.opcoes(root.querySelector('.inner'), RESPOSTAS)

let saving = false,
  pending = null
function success() {
  if (data.stars[id] > r) return award()
  pending = { type: 'submit', game: id, round: r, answer: answer(), helped: !!state.helped }
  submit()
}
function submit() {
  saving = true
  busy = true
  render()
  port.postMessage(pending)
}
port.onmessage = ({ data: msg }) => {
  if (msg.type === 'voice') {
    if (msg.id !== playing) return
    highlight(phrases[msg.index])
    if (msg.done) {
      phrases = []
      showVoice(false)
      aoCalar?.()
    }
    return
  }
  if (msg.type === 'storage') {
    storage = false
    return
  }
  if (!saving || !pending || msg.game !== id || msg.round !== r) return
  saving = false
  busy = false
  if (msg.saved) {
    if (msg.signs) Object.assign(data, msg.signs)
    pending = null
    award()
  } else if (msg.invalid) {
    pending = null
    start()
    tell('O jogo mudou. Vamos refazer esta rodada?', 'error', false)
  } else tell('Não consegui guardar a estrela. Vamos tentar de novo?', 'error', false)
}
function award() {
  delete data.drafts[id]
  busy = false
  state.correct = true
  data.stars[id] = Math.max(r + 1, data.stars[id])
  save()
  chime(true)
  tell(resultLine(), 'pass')
}
function fail(m) {
  busy = false
  chime(false)
  tell(fala.engano(id + '.' + r + '.' + ask().length, m, tip()), 'error')
}
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms))
