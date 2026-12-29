// A Estação dos Comandos: Computação do Explorador, intermediário. A tela em volta vem da
// `computacao-comum/tela.js`; dados, imagens e o canal privado vêm do Kids.
const { games, words, notes, statements, invites, msg, recados } = roteiro

// ── Os desenhos ──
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
  yellow = '#ffc02e',
  red = '#f45858',
  leaf = '#16aa72',
  navy = '#293d66',
  cyan = '#6cd9f3',
  gold = '#ffb623',
  violet = '#8054d8'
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
function clouds(x, y, s) {
  return g(
    x,
    y,
    s,
    path('M0 0C-6 -19 15 -28 26 -19C26 -55 79 -53 82 -19C102 -31 118 -14 116 0Z', '#ffffffda'),
  )
}
const shape = (body, w = 3, c = ink) =>
  '<g stroke="' + c + '" stroke-width="' + w + '">' + body + '</g>'
const starArt = shape(
  path('M50 8L64 34L94 39L72 61L76 91L50 77L24 91L28 61L6 39L36 34Z', yellow),
  4,
)
const computer = shape(
  rect(43, 67, 15, 23, 2, '#92a6dc') +
    rect(25, 87, 50, 7, 3, '#a0b4e4') +
    rect(3, 9, 94, 66, 9, '#494484') +
    rect(10, 16, 80, 49, 4, '#85e1ff') +
    line('M39 31L29 41L39 51M61 31L71 41L61 51M55 27L45 55', navy, 5),
  3.7,
)
const art = (stuff, cl = 'pic') => svg('-9 -9 118 116', stuff, cl)
const moon = shape(
  path('M56 7C-7 11 -1 103 61 93Q85 89 95 65C45 79 25 31 56 7Z', '#ffd454') +
    path('M77 12L82 24L96 26L86 36L88 50L76 42L63 49L66 35L56 25L70 24Z', '#fff3bd'),
  3.8,
)
const wheel = (x) => shape(ball(x, 80, 14, '#385273') + ball(x, 80, 7, cyan), 3.7)
const engine =
  shape(
    rect(8, 18, 42, 52, 6, red) +
      rect(16, 26, 23, 20, 4, '#dff8ff') +
      rect(2, 10, 55, 12, 5, yellow) +
      rect(67, 22, 12, 29, 2, navy) +
      rect(61, 17, 24, 9, 3, red) +
      rect(46, 41, 44, 29, 8, '#209be9') +
      rect(4, 63, 90, 11, 4, yellow) +
      rect(80, 39, 12, 27, 4, '#63d8ed') +
      ball(92, 46, 7, '#ffe173') +
      line('M55 47V59', white, 3),
    3.6,
  ) +
  wheel(24) +
  wheel(62) +
  line('M24 80H62', '#f5ac3a', 5)
const toyBall = shape(
  ball(50, 50, 40, red) +
    path('M13 34Q44 20 79 78Q61 94 36 87Q42 51 13 34', yellow) +
    path('M41 11Q85 7 90 49Q75 36 41 11', cyan) +
    ball(43, 34, 8, white),
)
function box(bolas) {
  const lugares = [
    [21, -12],
    [-3, -8],
    [44, -8],
  ]
  return (
    shape(
      path('M9 36L23 14H77L91 36L76 71H24Z', '#9d503a') +
        path('M9 36H91V86H9Z', '#f6aa55') +
        rect(3, 34, 94, 11, 3, '#ffda83') +
        rect(37, 56, 26, 10, 4, '#fff5d2'),
      3.5,
    ) + rep(bolas, (i) => g(...lugares[i], bolas > 1 ? 0.5 : 0.58, toyBall))
  )
}
function robot(pose) {
  const wave = pose === 'wave',
    clap = pose === 'clap',
    jump = pose === 'jump'
  return g(
    0,
    jump ? -12 : 0,
    1,
    shape(
      line(
        'M37 72L' + (jump ? '21 83' : '35 90') + ' M63 72L' + (jump ? '79 83' : '65 90'),
        navy,
        10,
      ) +
        rect(24, 43, 52, 36, 11, '#8565eb') +
        rect(36, 55, 28, 14, 5, white) +
        ball(50, 62, 4, red) +
        line('M50 17V7', navy, 4) +
        ball(50, 5, 5, gold) +
        rect(11, 17, 78, 26, 9, cyan) +
        rect(17, 12, 66, 37, 12, '#ac9af9') +
        rect(23, 18, 54, 25, 10, ink) +
        ball(38, 29, 4, '#65f4f3') +
        ball(62, 29, 4, '#65f4f3') +
        line('M46 34Q50 38 54 34', white, 2),
      3.3,
    ) +
      shape(
        line(
          clap
            ? 'M23 55L19 67L42 62M77 55L81 67L58 62'
            : wave
              ? 'M22 55L12 72M77 55L91 46L95 26'
              : jump
                ? 'M22 56L7 38M78 56L93 38'
                : 'M22 55L12 72M78 55L88 72',
          navy,
          9,
        ) +
          ball(clap ? 42 : jump ? 7 : 12, clap ? 62 : jump ? 38 : 72, 8, yellow) +
          ball(
            clap ? 58 : jump ? 93 : wave ? 95 : 88,
            clap ? 62 : jump ? 38 : wave ? 26 : 72,
            8,
            yellow,
          ),
        3,
      ),
  )
}
function speaker(on = true) {
  return (
    shape(
      rect(15, 4, 70, 92, 12, '#586fa4') +
        rect(23, 10, 54, 80, 9, '#2f3f6e') +
        ball(50, 26, 10, cyan) +
        ball(50, 62, 22, on ? yellow : '#8696b8') +
        ball(50, 62, 10, navy) +
        ball(50, 62, 4, white),
      3.5,
    ) +
    (on
      ? line('M90 44Q105 62 90 79M10 44Q-5 62 10 79', '#178dd0', 5)
      : line('M21 13L79 88', '#ef4651', 8))
  )
}
const tablet = (capa) =>
  shape(
    (capa ? rect(8, 14, 84, 72, 12, violet) : '') +
      rect(14, 20, 72, 60, 8, '#293858') +
      rect(21, 27, 58, 46, 4, '#8fdcf5') +
      path('M21 62L42 45L56 58L66 50L79 62V73H21Z', '#58ce83'),
  )
const copo = shape(path('M26 14H74L66 90H34Z', '#e9f8ff') + path('M29 40H71L66 90H34Z', '#5cc0ef'))
const fio = (rasgado) =>
  shape(
    rect(6, 30, 30, 42, 7, '#ffffff') +
      rect(0, 38, 7, 7, 2, '#a0bdcc') +
      rect(0, 57, 7, 7, 2, '#a0bdcc') +
      (rasgado
        ? line('M36 51Q50 74 60 52', navy, 7) +
          line('M74 46Q84 30 98 46', navy, 7) +
          line('M60 52L67 44M60 52L70 56M74 46L66 60M74 46L68 38', '#e9a119', 3)
        : line('M36 51Q52 78 66 50T98 46', navy, 7)),
  )
const livro = shape(
  path('M10 22Q30 12 50 24Q70 12 90 22V82Q70 72 50 84Q30 72 10 82Z', '#f45858') +
    line('M50 24V84', navy, 3),
)
const microphone = shape(
  rect(30, 5, 40, 61, 19, '#ff8eae') +
    line('M19 43Q19 77 50 77Q81 77 81 43M50 77V93M30 94H70', navy, 6) +
    line('M32 25H44M32 37H44M68 25H56M68 37H56', navy, 3),
  4,
)
const piano = shape(
  rect(2, 22, 96, 60, 7, white) +
    rep(6, (i) => line('M' + (16 + 14 * i) + ' 25v54', navy, 2)) +
    [10, 24, 52, 66, 80].map((x) => rect(x, 23, 10, 32, 2, ink)).join(''),
  4,
)
const badge = shape(
  path('M50 3Q64 16 91 17V47Q88 79 50 96Q12 79 9 47V17Q33 15 50 3Z', '#48d3ad') +
    path('M50 14Q66 25 80 26V48Q77 71 50 83Q23 71 20 48V26Q38 24 50 14Z', leaf) +
    line('M33 47L45 59L68 34', white, 9),
  4,
)
const invite =
  shape(
    rect(16, 4, 68, 75, 7, '#fff0c5') +
      rect(6, 36, 88, 54, 6, '#ffbd41') +
      path('M7 41L50 73L93 41V87H7Z', '#ff797d'),
    3.7,
  ) + g(26, 3, 0.48, starArt)

// ── O que fica guardado ──
const data = {
  stars: [...initial.stars],
  last: initial.last,
  auto: initial.auto !== false,
  slow: initial.slow === true,
  drafts: {},
  // O que a criança escolheu para o convite numa rodada e volta nas seguintes.
  event: 'ride',
  theme: 'sky',
}
const festas = ['ride', 'dance'],
  enfeites = ['sky', 'garden', 'space'],
  cuidados = ['cup', 'edge', 'cable', 'cover', 'book'],
  acoes = ['hide', 'exit', 'pass', 'prize', 'half', 'adult']
// Quantas figuras cabem no grupo que se repete.
const tamanho = (i, n) => ((i === 0 && n) || (i === 1 && n === 2) ? 3 : 2)
function restore() {
  const { event, theme } = initial.estacao
  if (festas.includes(event)) data.event = event
  if (enfeites.includes(theme)) data.theme = theme
  for (const i of games.keys()) {
    const d = guardado(i, initial.drafts[i])
    if (d) data.drafts[i] = d
  }
}
/** O rascunho deste navegador, se ainda servir. Os antigos vinham sem o `s`. */
function guardado(i, d) {
  if (!integer(d?.r, 0, 2) || d.r > data.stars[i]) return
  if (d.s === null) return { r: d.r, s: null }
  const v = d.s ?? d,
    out = { helped: v.helped === true }
  const aceita = (k, valores) => {
    if (valores.includes(v[k])) out[k] = v[k]
  }
  const lista = (k, valores, max) => {
    if (Array.isArray(v[k]) && v[k].length <= max && v[k].every((x) => valores.includes(x)))
      out[k] = [...v[k]]
  }
  for (const k of ['neg', 'inside', 'output', 'power']) aceita(k, [true, false])
  aceita('count', [1, 2, 3, 4, 5])
  aceita('fim', ['fim-star', 'fim-moon'])
  aceita('input', ['key', 'mic'])
  aceita('choice', [...festas, ...acoes])
  aceita('mark', ['drawTrain', 'drawBot'])
  aceita('theme', enfeites)
  lista('pair', i ? ['clap', 'jump', 'wave'] : ['star', 'moon'], tamanho(i, d.r))
  lista('heard', festas, 2)
  lista('cuidar', cuidados, 5)
  if (v.truth?.length === 2) lista('truth', ['', 'yes', 'no'], 2)
  return { r: d.r, s: out }
}
function save() {
  const { last, drafts, auto, slow } = data
  port.postMessage({ type: 'draft', last, drafts, auto, slow })
}

// ── A rodada ──
const modelo = () => (id ? ['clap', 'jump'] : r ? ['star', 'moon', 'moon'] : ['star', 'moon'])
/** O grupo já vem montado: a criança só muda as voltas, a ordem ou o último vagão. */
const montado = () => (id === 0 && r === 2) || (id === 1 && r === 1)
/** O que só o teste mostra: as figuras já feitas, o passo aceso e até onde o som chegou. */
const parado = () => ({ trace: [], tick: -1, phase: 0 })
function fresh() {
  return {
    pair: !montado() ? [] : id ? ['jump', 'clap'] : ['star', 'moon', 'moon'],
    count: !montado() ? 1 : id ? 2 : 4,
    fim: '',
    selected: -1,
    neg: false,
    inside: id === 2 && r === 1,
    truth: ['', ''],
    input: id === 3 && r === 2 ? 'key' : '',
    output: id === 3 && r === 0,
    power: r !== 2,
    choice: '',
    mark: '',
    theme: '',
    heard: [],
    cuidar: [],
    ...parado(),
  }
}
function ready() {
  const { pair, selected, fim: ultimo, truth, inside, input, choice: k, mark, theme, heard } = s
  if (id < 2) return pair.length === tamanho(id, r) && selected < 0 && (id > 0 || r < 2 || !!ultimo)
  if (id === 2) return !!truth[0] && (r < 2 || (!!truth[1] && inside))
  if (id === 3) return !!input
  if (id === 4) return !!k && (r === 0 ? !!mark : r === 1 ? !!theme : heard.length === 2)
  return r === 2 ? s.cuidar.length > 0 : !!k
}
/** O que falta fazer antes de testar ou conferir. */
function falta() {
  if (id < 2) {
    if (s.selected >= 0) return msg.choose
    if (s.pair.length === tamanho(id, r)) return 'Falta escolher o último vagão.'
    if (s.pair.length) return id ? msg.step : msg.waiting
    return id ? 'Falta escolher o primeiro movimento.' : 'Falta escolher a primeira figura.'
  }
  if (id === 2)
    return r < 2
      ? 'Falta marcar verdadeiro ou falso.'
      : s.truth.some(Boolean)
        ? msg.oneMore
        : s.inside
          ? 'Falta marcar as duas frases.'
          : msg.incomplete
  if (id === 3) return 'Falta escolher a peça por onde o som entra.'
  if (id === 4) {
    if (!r) return s.choice ? 'Falta escolher o carimbo.' : 'Falta escolher a festa.'
    if (r === 1)
      return s.choice ? 'Falta escolher o enfeite.' : 'Falta escolher a palavra do convite.'
    return s.heard.length < 2 ? msg.listenBoth : 'Falta marcar um dos recados.'
  }
  return r === 2 ? 'Falta marcar o que precisa mudar na mesa.' : 'Falta escolher uma ação.'
}
/** O próximo passo, enquanto a criança monta. */
function guia() {
  const { pair, truth, inside, choice: k, theme, mark, heard } = s
  if (id < 2) {
    if (pair.length && pair.length < tamanho(id, r)) return id ? msg.step : msg.waiting
    if (id === 0 && r === 1 && ready()) return msg.clock
  }
  if (id === 2 && r === 2) {
    const marcadas = truth.filter(Boolean).length
    if (marcadas === 1) return msg.oneMore
    if (marcadas && !inside) return truth.join() === 'no,yes' ? msg.put : msg.before
    if (!marcadas && inside) return msg.changed
  }
  if (id === 4) {
    if (r === 0 && k && !mark) return msg.pick
    if (r === 1 && !k !== !theme) return k ? msg.theme : msg.text
    if (r === 2 && heard.length) return heard.length === 2 ? msg.chooseAudio : msg.compare
  }
  return row()[1]
}

// ── As peças ──
const simbolos = {
  sky: 'cloud-sun',
  garden: 'flower-2',
  space: 'star',
  half: 'message-circle',
  swap: 'arrow-right-left',
  book: 'book-open',
  yes: 'circle-check',
  no: 'circle-x',
  power: 'power',
  off: 'power',
  exit: 'log-out',
  hide: 'monitor-off',
  prize: 'lock-keyhole',
  pass: 'user-round',
  adult: 'users',
}
const desenhos = {
  clap: robot('clap'),
  jump: robot('jump'),
  wave: robot('wave'),
  star: starArt,
  moon,
  'fim-star': starArt,
  'fim-moon': moon,
  cup: copo,
  edge: tablet(),
  cable: fio(true),
  cover: tablet(true),
  key: piano,
  mic: microphone,
  out: speaker(),
  ride: engine,
  dance: robot('wave'),
  drawBot: robot('wave'),
  drawTrain: engine,
}
const fig = (k) => (desenhos[k] ? art(desenhos[k]) : icon(simbolos[k]))
const legenda = (k) => fig(k) + '<span>' + words[k] + '</span>'
const peca = (k, on, cls = '') =>
  choice('pick:' + k, words[k], on, 'pickable ' + k + ' ' + cls, false, legenda(k))
const pecas = (keys, escolhida, cls = '') =>
  '<div class="choices">' +
  keys.map((k) => peca(k, [].concat(escolhida).includes(k), cls)).join('') +
  '</div>'
/** Um nome e as peças dele. */
const grupo = (titulo, html, nome) =>
  '<div class="grupo"' +
  (nome ? ' role="group" aria-label="' + nome + '"' : '') +
  '><b class="cap">' +
  titulo +
  '</b>' +
  html +
  '</div>'
const quadro = (cls, nome, html) =>
  '<div class="' + cls + '" role="img" aria-label="' + nome + '">' + html + '</div>'

function voltas() {
  const { count } = s,
    fixa = id === 1 && r === 1
  const numero =
    '<b aria-live="polite">' +
    count +
    '×<span class="pips" aria-hidden="true">' +
    rep(count, () => '<i></i>') +
    '</span></b>'
  return (
    '<div class="voltas">' +
    icon('repeat-2') +
    '<span>Repetir</span>' +
    (fixa
      ? numero
      : btn('minus', 'Uma volta a menos', icon('minus'), 'step', count === 1) +
        numero +
        btn('plus', 'Uma volta a mais', icon('plus'), 'step', count === 5)) +
    '</div>'
  )
}
function plano() {
  const { pair, selected, tick, fim: ultimo } = s
  const casas =
    '<div class="slots">' +
    rep(tamanho(id, r), (i) => {
      const k = pair[i]
      return btn(
        'edit:' + i,
        'Passo ' + (i + 1) + (k ? ', ' + words[k] : ', vazio'),
        k ? '<b>' + (i + 1) + '</b>' + legenda(k) : i + 1,
        'slot ' +
          (k ? 'filled' : 'empty') +
          (selected === i ? ' escolhido' : '') +
          (tick === i ? ' aceso' : ''),
        !k || montado(),
      )
    }) +
    '</div>'
  return (
    '<div class="alto-do-plano"><b class="cap">Meu plano</b>' +
    tool('back', 'Desfazer', 'undo-2', 'step', !!s.won || !passos.length) +
    '</div>' +
    (r ? '<div class="repete">' + voltas() + casas + '</div>' : casas) +
    (id === 0
      ? r === 2
        ? grupo('Depois, no último vagão', pecas(['fim-star', 'fim-moon'], ultimo))
        : pecas(['star', 'moon'])
      : r === 1
        ? btn('pick:swap', words.swap, legenda('swap'), 'pickable deitada')
        : pecas(['clap', 'jump', 'wave']))
  )
}
/** O que o plano já fez, volta por volta: certo, errado ou ainda por fazer. */
const marca = (cheio, certo, desenho) =>
  '<i class="' +
  (cheio ? (certo ? 'certo' : 'quase') : '') +
  '">' +
  (cheio ? icon(desenho ?? (certo ? 'check' : 'x')) : '') +
  '</i>'
const paisagem = svg(
  '0 0 600 220',
  rect(0, 0, 600, 220, 0, '#abe3fe') +
    ball(483, 55, 35, '#ffda6c') +
    clouds(16, 60, 1) +
    clouds(336, 52, 0.84) +
    path('M0 124Q170 30 345 109Q530 39 600 117V220H0Z', '#8ad39b') +
    rect(0, 130, 600, 90, 0, '#c4e995') +
    rep(12, (i) => pine(i * 58, 144, 0.8 + (i % 3) * 0.22, i % 2)) +
    line('M0 189H600', navy, 7),
  'fundo',
).replace('<svg ', '<svg preserveAspectRatio="none" ')
function trem() {
  const { trace, tick } = s,
    n = [1, 3, 4][r],
    t = modelo().length,
    vagoes = [...Array(n).keys()],
    sobra = Math.max(0, Math.floor(trace.length / t) - n)
  const cheio = (i) => trace.length >= t * i + t
  const certo = (i) =>
    trace.slice(i * t, i * t + t).join() ===
    (r === 2 && i === 3 ? ['star', 'star', 'star'] : modelo()).join()
  const andando = tick < 0 ? -1 : Math.floor((trace.length - 1) / t)
  return (
    '<div class="modelo"><b class="cap">Modelo</b>' +
    modelo().map(fig).join(icon('arrow-right')) +
    (r === 2 ? '<b class="cap">Último</b>' + rep(3, () => fig('star')) : '') +
    '</div><div class="trilhos v' +
    n +
    '">' +
    paisagem +
    '<div class="trem">' +
    art(engine, 'loco') +
    vagoes
      .map(
        (i) =>
          '<div class="vagao' +
          (i === andando ? ' andando' : cheio(i) && !certo(i) ? ' quase' : '') +
          '"><b>' +
          (i + 1) +
          '</b>' +
          rep(t, (j) => {
            const k = trace[i * t + j]
            return '<i>' + (k ? fig(k) : '') + '</i>'
          }) +
          '</div>',
      )
      .join('') +
    '</div></div><div class="note feito" role="status">' +
    vagoes.map((i) => marca(cheio(i), certo(i))).join('') +
    '<span>' +
    vagoes.filter(certo).length +
    ' / ' +
    n +
    (n === 1 ? ' vagão' : ' vagões') +
    (sobra ? ' · +' + sobra : '') +
    '</span></div>'
  )
}
const passosDaDanca = { clap: 'hand', jump: 'footprints', wave: 'hand-heart' }
function danca() {
  const { pair, trace, tick } = s,
    n = r ? 2 : 1,
    t = tamanho(1, r)
  const certo = (i, j) =>
    i < n && (r < 2 ? trace[i * t + j] === modelo()[j] : pair.indexOf(pair[j]) === j)
  return (
    '<div class="modelo"><b class="cap">' +
    (r === 2 ? 'Minha dança' : 'Modelo') +
    '</b>' +
    (r === 2
      ? ''
      : modelo()
          .map((k) => icon(passosDaDanca[k]) + '<span>' + words[k] + '</span>')
          .join(icon('arrow-right'))) +
    '<b>' +
    n +
    '×</b></div><div class="salao">' +
    art(robot(tick < 0 ? '' : pair[tick]), 'dancarino' + (tick < 0 ? '' : ' danca')) +
    icon('music') +
    icon('music') +
    '</div><div class="note feito">' +
    rep(
      Math.max(n, Math.ceil(trace.length / t)),
      (i) =>
        '<span class="' +
        (i < n ? '' : 'sobra') +
        '">' +
        rep(t, (j) => {
          const k = trace[i * t + j]
          return marca(!!k, certo(i, j), passosDaDanca[k])
        }) +
        '</span>',
    ) +
    '</div>'
  )
}
function caixa() {
  const bolas = r === 2 ? (s.inside ? 3 : 2) : s.inside ? 1 : 0
  return (
    quadro(
      'caixa',
      [
        'Caixa vazia',
        'Bola dentro da caixa',
        'Duas bolas dentro da caixa',
        'Três bolas dentro da caixa',
      ][bolas],
      art(box(bolas)) + (r === 2 && !s.inside ? art(toyBall, 'fora') : ''),
    ) +
    (r === 2
      ? '<div class="note">' +
        icon(s.inside ? 'check' : 'arrow-right') +
        (s.inside ? 'Mais uma bola dentro' : 'Uma bola fora') +
        '</div>'
      : '')
  )
}
function frases() {
  return (r === 2 ? [2, 3] : [+s.neg])
    .map((n, i) => {
      const nome = s.neg ? 'Retirar o não' : 'Colocar o não'
      const nao = r === 1 && choice('neg', nome, s.neg, 'negar', false, s.neg ? 'não' : '+ não')
      return (
        '<div class="frase" role="group" aria-label="' +
        statements[n] +
        '"><strong>' +
        (r === 1
          ? 'A caixa ' + nao + ' está vazia.'
          : statements[n].replace(/^Não/, '<em>Não</em>')) +
        '</strong><div class="choices">' +
        ['yes', 'no']
          .map((k) =>
            choice(
              'truth:' + i + ':' + k,
              words[k],
              s.truth[i] === k,
              'pickable deitada ' + k,
              false,
              legenda(k),
            ),
          )
          .join('') +
        '</div></div>'
      )
    })
    .join('')
}
function som() {
  const { input, output, power, phase } = s,
    ligado = output && power
  const onda = svg(
    '0 0 144 44',
    rep(18, (i) => {
      const h = phase === 2 ? 4 + Math.abs(Math.sin(i * (r === 1 ? 0.45 : 1.2))) * 34 : 5
      return rect(i * 8 + 1, 22 - h / 2, 5, h, 2.5, phase === 2 ? '#037957' : '#8a9bbd')
    }),
    'onda',
  )
  const posto = (nome, aceso, html) =>
    '<div class="posto' +
    (aceso ? ' recebe' : '') +
    '"><b class="cap">' +
    nome +
    '</b>' +
    html +
    '</div>'
  const seta = (liga, passa, parou) =>
    '<div class="seta' +
    (liga ? ' ligada' : '') +
    (passa ? ' passa' : '') +
    (parou ? ' parou' : '') +
    '">' +
    icon(parou ? 'circle-x' : 'arrow-right') +
    '</div>'
  const parou = phase === 1 && !ligado
  return (
    '<div class="circuito">' +
    posto('Entrada', false, pecas(['key', 'mic'], input)) +
    seta(input, phase > 0) +
    posto(
      'Computador',
      phase > 0,
      art(computer) + '<span>' + (phase ? msg.hear : 'Sem sinal') + '</span>',
    ) +
    seta(ligado, phase === 2, parou) +
    posto(
      'Saída',
      phase === 2,
      r === 1
        ? pecas(['out'], output && 'out')
        : art(speaker(power)) +
            (r ? peca(power ? 'off' : 'power', power, 'deitada') : '<span>Alto-falante</span>'),
    ) +
    '</div><div class="note' +
    (phase === 2 ? ' tocou' : '') +
    '" role="status">' +
    onda +
    '<span>' +
    (phase === 2 ? msg.listen : parou ? 'Sem saída' : r === 1 ? 'Assobio' : 'Nota musical') +
    '</span>' +
    onda +
    '</div>'
  )
}
const daFesta = (k) => (k === 'ride' ? engine : robot('wave'))
function convite() {
  const festa = r ? data.event : s.choice,
    enfeite = r === 2 ? data.theme : s.theme,
    figura = r ? daFesta(festa) : desenhos[s.mark]
  const frase = r === 2 ? invites[festa] : r ? invites[s.choice] : 'Você é meu convidado!'
  return (
    '<div class="convite ' +
    enfeite +
    '"><b class="laco">' +
    ((r !== 1 && words[festa]) || 'Seu convite') +
    '</b>' +
    (enfeite ? '<div class="enfeites">' + rep(4, () => icon(simbolos[enfeite])) + '</div>' : '') +
    (figura ? art(figura) : icon('palette')) +
    '<strong>' +
    (frase ?? 'Venha para…') +
    '</strong></div>'
  )
}
const deOuvir = ['Ouvir recado 1', 'Ouvir recado 2'],
  deLer = ['Ler recado 1', 'Ler recado 2']
function mesaDoConvite() {
  if (r === 0)
    return (
      grupo('1 · Festa', pecas(festas, s.choice), 'Festa') +
      grupo('2 · Carimbo', pecas(['drawBot', 'drawTrain'], s.mark), 'Carimbo')
    )
  const linha = (k, texto) => choice('pick:' + k, texto, s.choice === k, 'pickable frase-pronta')
  if (r === 1)
    return (
      grupo(
        '1 · Venha para…',
        '<div class="choices">' + festas.map((k) => linha(k, invites[k])).join('') + '</div>',
      ) + grupo('2 · Enfeite', pecas(enfeites, s.theme), 'Enfeite')
    )
  return ['dance', 'ride']
    .map((k, i) => {
      const ouvido = s.heard.includes(k)
      return (
        '<div class="recado">' +
        (initial.narracao ? btn('hear:' + k, deOuvir[i], icon('volume-2'), 'step source') : '') +
        btn('read:' + k, deLer[i], icon('book-open'), 'step' + (ouvido ? ' used' : '')) +
        (ouvido
          ? linha(k, recados[k])
          : choice(
              'pick:' + k,
              deLer[i],
              false,
              'pickable frase-pronta',
              false,
              'Recado ' + (i + 1),
            )) +
        '</div>'
      )
    })
    .join('')
}
// A mesa da turma. Depois do acerto, o que era perigoso já saiu do lugar.
function mesaDaTurma(pronta) {
  const chao = 104,
    na = (x, base, corpo) => g(x, chao - base, 0.9, corpo)
  return svg(
    '0 0 460 160',
    rect(0, 142, 460, 18, 0, '#c9dcec') +
      rect(20, chao, 400, 14, 7, '#c98a52') +
      rect(44, chao + 14, 14, 34, 4, '#a96d3c') +
      rect(382, chao + 14, 14, 34, 4, '#a96d3c') +
      na(130, 66, fio(!pronta)) +
      na(236, 76, livro) +
      na(pronta ? 330 : 372, 78, tablet(true)) +
      na(pronta ? 24 : 310, 81, copo),
    'turma',
  )
}
function aparelho() {
  const { choice: k, won } = s,
    saiu = r === 0 && k === 'exit'
  const dentro =
    r === 2
      ? quadro(
          'vidro',
          won
            ? 'Mesa com o tablet no meio, o copo longe e o fio novo'
            : 'Mesa com um copo de água perto do tablet, o tablet na beirada, um fio rasgado e um livro',
          mesaDaTurma(won),
        )
      : '<div class="vidro">' +
        (saiu
          ? art(badge) + '<strong>Tablet livre</strong>'
          : r === 1 && k !== 'adult'
            ? '<div class="alerta">' +
              icon('triangle-alert') +
              '<strong>Você ganhou!</strong><span>Escreva sua senha para receber</span></div>'
            : k === 'hide'
              ? icon('monitor-off') + '<strong>Janela fechada</strong>'
              : k === 'adult'
                ? icon('shield-check') + '<strong>Um adulto ajudou</strong>'
                : art(invite) + '<strong>Meus convites</strong>') +
        '</div>'
  return (
    '<div class="aparelho"><div class="topo' +
    (saiu ? ' seguro' : '') +
    '">' +
    (r === 2
      ? won
        ? 'Mesa arrumada'
        : 'Mesa da turma'
      : icon(saiu ? 'lock-keyhole' : 'user-round') +
        (saiu ? 'Conta encerrada' : 'Conta da Debinha · aberta')) +
    '</div>' +
    dentro +
    '</div>'
  )
}
function scene() {
  const mesa = (html) => '<div class="board">' + html + '</div>'
  const lado = (html) => '<div class="controls">' + html + '</div>'
  if (id === 0) return mesa(trem()) + lado(plano())
  if (id === 1) return mesa(danca()) + lado(plano())
  if (id === 2) return mesa(caixa()) + lado(frases())
  if (id === 3) return mesa(som())
  if (id === 4) return mesa(convite()) + lado(mesaDoConvite())
  return (
    mesa(aparelho()) +
    lado(
      r === 2
        ? pecas(cuidados, s.cuidar)
        : pecas(r ? ['prize', 'half', 'adult'] : ['hide', 'exit', 'pass'], s.choice),
    )
  )
}

// ── O som ──
let audio, tocando
/** Uma nota atrás da outra. Sem som no aparelho, o desenho conta a mesma coisa. */
function notas(frequencias, passo = 0.145, assobio = 1) {
  try {
    tocando?.stop()
    audio ??= new AudioContext()
    audio.resume()
    const o = audio.createOscillator(),
      volume = audio.createGain(),
      t = audio.currentTime
    tocando = o
    o.connect(volume)
    volume.connect(audio.destination)
    volume.gain.value = 0
    frequencias.forEach((v, i) => {
      const u = t + i * passo
      o.frequency.setValueAtTime(v, u)
      o.frequency.linearRampToValueAtTime(v * assobio, u + passo * 0.8)
      volume.gain.setTargetAtTime(0.07, u, 0.009)
      volume.gain.setTargetAtTime(0, u + passo * 0.6, 0.03)
    })
    o.start()
    o.stop(t + frequencias.length * passo + 0.3)
  } catch {}
}

// ── O jogo ──
function move(k, a, b) {
  const { pair, selected } = s,
    trocar = k === 'pick' && id < 2 && a !== 'swap' && !/^fim-/.test(a)
  if (trocar && selected < 0 && pair.length === tamanho(id, r)) {
    tell(msg.empty)
    return true
  }
  Object.assign(s, parado())
  if (k === 'edit') {
    s.selected = selected === a ? -1 : a
    if (s.selected >= 0) say = msg.choose
  }
  if (k === 'minus' || k === 'plus')
    s.count = Math.max(1, Math.min(5, s.count + (k === 'plus' ? 1 : -1)))
  if (k === 'neg') {
    s.neg = !s.neg
    s.truth = ['', '']
    say = statements[+s.neg]
  }
  if (k === 'truth') s.truth[a] = b
  if (k === 'pick') {
    if (id < 2) {
      if (a === 'swap') pair.reverse()
      else if (!trocar) s.fim = a
      else {
        pair[selected < 0 ? pair.length : selected] = a
        s.selected = -1
      }
      if (ready() && a !== 'swap') say = r === 1 ? msg.clock : msg.full
    } else if (a === 'put') {
      if (!s.truth.every(Boolean)) {
        tell(falta(), 'info')
        return true
      }
      if (s.truth.join() !== 'no,yes') {
        fail(msg.before)
        return true
      }
      s.inside = true
      s.truth = ['', '']
    } else if (id === 3) {
      if (a === 'power' || a === 'off') {
        s.power = !s.power
        s.output = true
      } else if (a === 'out') s.output = !s.output
      else s.input = a
    } else if (enfeites.includes(a)) s.theme = a
    else if (/^draw/.test(a)) s.mark = a
    else if (cuidados.includes(a))
      s.cuidar = cuidados.filter((x) => s.cuidar.includes(x) !== (x === a))
    else s.choice = a
  }
  if (say === row()[1]) say = guia()
}
const conferir = (certo, t, k) => (certo ? win() : fail(t, k && 'pick:' + k))
function check() {
  const { truth, choice: k, mark, cuidar } = s
  if (id < 2 || id === 3) return rodar()
  if (id === 2) {
    if (r === 2) return conferir(truth.join() === 'yes,no', msg.after)
    if (r && !s.neg) return conferir(false, msg.opposite)
    return conferir(truth[0] === 'yes', r ? msg.negative : msg.true)
  }
  if (id === 4) {
    if (!r) return conferir(mark === (k === 'ride' ? 'drawTrain' : 'drawBot'), msg.draw, mark)
    return conferir(k === data.event, r === 1 ? msg.event : msg.audio, k)
  }
  if (r === 2) {
    const engano = cuidados.find((x) => cuidar.includes(x) !== ['cup', 'edge', 'cable'].includes(x))
    return conferir(!engano, msg[engano], engano)
  }
  if (r) return conferir(k === 'adult', k === 'half' ? msg.half : msg.alert, k)
  return conferir(k === 'exit', k === 'hide' ? msg.hidden : msg.safe, k)
}
/** "Rever", depois do acerto: o mesmo teste, sem conferir de novo. */
let revendo = false
function rodar(deNovo = false) {
  const { quadros, erro } = testar()
  revendo = deNovo
  Object.assign(s, parado())
  // O último quadro fica um instante na tela antes da resposta.
  return animate(
    (i) => {
      if (!quadros[i]) return
      Object.assign(s, quadros[i])
      const { trace, phase } = s
      if (id < 2)
        notas([{ star: 657, moon: 494, clap: 380, jump: 700, wave: 530 }[trace.at(-1)]], 0.3)
      else if (phase === 2) notas([r === 1 ? 795 : 440], 0.4, r === 1 ? 1.55 : 1)
    },
    quadros.length + 1,
    () => {
      s.tick = -1
      if (!deNovo) return conferir(!erro, erro)
      revendo = false
      say = nivel.acerto()
      tone = 'yes'
      render()
    },
    data.slow ? 950 : 545,
  )
}
/** O que acontece a cada passo do teste e, se não der certo, o que deu errado. */
function testar() {
  const { pair, count, fim: ultimo, input, output, power } = s
  if (id === 3) {
    if (input !== (r === 1 ? 'mic' : 'key'))
      return { quadros: [{ phase: 0 }], erro: r === 1 ? msg.mic : msg.source }
    if (!output || !power) return { quadros: [{ phase: 1 }], erro: r === 2 ? msg.power : msg.out }
    return { quadros: [{ phase: 1 }, { phase: 2 }], erro: '' }
  }
  const turnos = r ? count : 1,
    certos = id === 0 ? [1, 3, 3][r] : r ? 2 : 1,
    t = pair.length
  const feito = Array.from({ length: turnos }, () => pair).flat()
  const repetidos = feito.length
  if (id === 0 && r === 2) feito.push(...Array(3).fill(ultimo.slice(4)))
  const quadros = feito.map((_, i) => ({
    trace: feito.slice(0, i + 1),
    tick: i < repetidos ? i % t : t,
  }))
  const igual = pair.join() === modelo().join()
  const erro = id
    ? r < 2 && !igual
      ? r
        ? msg.invert
        : msg.dance
      : new Set(pair).size < t
        ? msg.same
        : turnos === certos
          ? ''
          : turnos > certos
            ? msg.tooMany
            : msg.turns
    : !igual
      ? r
        ? msg.trio
        : pair[0] === 'star'
          ? msg.second
          : msg.pair
      : turnos < certos
        ? r === 2
          ? msg.faltaVolta
          : msg.few
        : turnos > certos
          ? r === 2
            ? msg.sobraVolta
            : msg.many
          : r === 2 && ultimo === 'fim-moon'
            ? msg.fim
            : ''
  return { quadros, erro }
}
// As respostas seguem os passos do manifesto. Nas criações livres a ordem
// registra as peças escolhidas antes do comando de aplicar ou repetir.
function answer(game, round, s) {
  switch (game) {
    case 0:
      return round === 0
        ? s.pair
        : round === 1
          ? s.pair.join('-') + '-' + s.count
          : 'voltas-' + s.count + '-' + s.fim
    case 1:
      return round === 2
        ? [
            ...s.pair,
            ...['clap', 'jump', 'wave'].filter((x) => !s.pair.includes(x)),
            'voltas-' + s.count,
          ]
        : s.pair
    case 2:
      return round === 0
        ? s.truth[0]
        : round === 1
          ? (s.neg ? 'neg-' : '') + s.truth[0]
          : s.truth.join('-')
    case 3:
      return round === 0
        ? s.input
        : round === 1
          ? s.input + '-' + (s.output ? 'out' : 'off')
          : s.power
            ? 'power'
            : 'off'
    case 4:
      return round === 1
        ? [s.theme, ...['sky', 'garden', 'space'].filter((x) => x !== s.theme), s.choice]
        : s.choice
    case 5:
      return round === 2 ? s.cuidar.join('-') : s.choice
    default:
      throw Error('Missão desconhecida')
  }
}

// O que este nível tem de seu na tela comum (`computacao-comum/tela.js`).
Object.assign(nivel, {
  lugar: () => ['praca', 'festival', 'sala', 'oficina', 'festival', 'sala'][id],
  acao: () =>
    id === 2 && r === 2 && !s.inside
      ? { nome: words.put, icone: 'arrow-down', comando: 'pick:put' }
      : id < 2 || id === 3
        ? { nome: words.test, icone: 'play' }
        : { nome: words.check, icone: 'check' },
  // "E se entrar mais uma bola?" pergunta de novo depois que a bola entra.
  pergunta: () =>
    id === 2 && r === 2 && s.inside ? [fala.feita(row()[1]), msg.changed] : row()[1],
  dica: () =>
    id === 3 && s.phase === 1
      ? msg.soundRetry
      : id === 2 && r === 2 && s.inside
        ? msg.afterHint
        : id === 1 && r === 2 && s.count > 2
          ? msg.turnDot
          : id === 0 && r === 1 && s.pair.join() === modelo().join()
            ? msg.clock
            : row()[2],
  testando: () =>
    id === 3 ? (revendo ? msg.againSound : msg.input) : revendo ? msg.again : msg.now,
  tocou: (k, a, b) =>
    k === 'plus' || k === 'minus'
      ? notes[s.count - 1]
      : k === 'truth'
        ? words[b]
        : k === 'pick' &&
          a !== 'put' &&
          ((id === 4 && r && (r === 1 ? invites : recados)[a]) || words[a]),
  leitura: () =>
    id === 5 && r === 1
      ? msg.alertText
      : id === 2 && r === 2
        ? s.inside
          ? msg.afterBox
          : msg.beforeBox
        : id === 4 && r === 2 && invites[data.event],
  aoAbrir() {
    revendo = false
    Object.assign(s, parado())
    if (say === row()[1]) say = guia()
  },
  aoGanhar({ estacao } = {}) {
    s.selected = -1
    if (id === 4 && r === 0) data.event = estacao?.event || s.choice
    if (id === 4 && r === 1) data.theme = estacao?.theme || s.theme
    notas([587, 784, 988])
  },
  depois: () =>
    id < 2 || id === 3 ? [botao('replay', 'Rever', 'rotate-ccw', { desligado: busy })] : [],
  comando(k, a) {
    if (k === 'replay') {
      if (s.won) rodar(true)
      return true
    }
    // Antes de marcar um recado, a criança ouve ou lê os dois.
    const espia = k === 'pick' && id === 4 && r === 2 && !s.heard.includes(a)
    if (k !== 'hear' && k !== 'read' && !espia) return false
    if (!s.won) {
      if (!s.heard.includes(a)) s.heard.push(a)
      tone = bad = ''
      say = guia()
      persist()
      render()
    }
    if (k === 'hear' || data.auto) speak(recados[a])
    return true
  },
  naJanela(k) {
    if (k === 'slow') {
      data.slow = !data.slow
      save()
      show('adult')
    }
    return false
  },
  foco: (antes) => (antes === 'pick:put' ? '.frase .pickable' : null),
  premio: () =>
    art(
      [
        engine,
        robot('wave'),
        box(1),
        speaker() + g(-10, 37, 0.66, microphone),
        daFesta(data.event),
        badge,
      ][id],
    ),
  adulto: {
    ...nivel.adulto,
    chaves: () => [
      {
        chave: {
          nome: 'devagar',
          rotulo: 'Mostrar os passos devagar',
          ligada: data.slow,
          liga: { 'data-go': 'slow' },
        },
      },
    ],
    notas: [
      ...nivel.adulto.notas,
      'Neste nível a criança pratica cinco habilidades principais. O mapa da BNCC distingue o básico, o intermediário e o avançado.',
      'A conta, o som e o convite são simulados. O jogo não acessa o microfone nem envia dados pessoais.',
    ],
  },
})
// Pelo teclado, + e - mudam as voltas.
document.addEventListener('keydown', (e) => {
  if (id < 0 || id > 1 || !r || (id === 1 && r === 1)) return
  if (modal.open || busy || pending || fim || s.won || !/^[+-]$/.test(e.key)) return
  e.preventDefault()
  act(e.key === '+' ? 'plus' : 'minus')
})

comecar()
