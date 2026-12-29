// O Parque das Descobertas: Computação do Explorador, avançado. A tela em volta vem da
// `computacao-comum/tela.js`; dados, imagens e o canal privado vêm do Kids.
const { games, words, msg, stories, edits, facts } = roteiro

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
  blue = '#2764ed',
  yellow = '#ffc02e',
  red = '#f45858',
  leaf = '#16aa72',
  navy = '#293d66',
  cyan = '#6cd9f3',
  gold = '#ffb623'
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
const shine = path('M0 -10Q1 -1 9 0Q1 1 0 10Q-1 1 -9 0Q-1 -1 0 -10', white)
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
function robot(acena) {
  return (
    shape(
      line('M37 72L35 90 M63 72L65 90', navy, 10) +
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
      line(acena ? 'M22 55L12 72M77 55L91 46L95 26' : 'M22 55L12 72M78 55L88 72', navy, 9) +
        ball(12, 72, 8, yellow) +
        ball(acena ? 95 : 88, acena ? 26 : 72, 8, yellow),
      3,
    )
  )
}
const badge = shape(
  path('M50 3Q64 16 91 17V47Q88 79 50 96Q12 79 9 47V17Q33 15 50 3Z', '#48d3ad') +
    path('M50 14Q66 25 80 26V48Q77 71 50 83Q23 71 20 48V26Q38 24 50 14Z', leaf) +
    line('M33 47L45 59L68 34', white, 9),
  4,
)
const bellArt =
  shape(
    ball(50, 83, 12, '#ed8053') +
      ball(50, 12, 8, '#e49717') +
      path('M10 74Q22 63 22 43C22 4 78 4 78 43Q78 63 90 74V81H10Z', yellow) +
      rect(6, 71, 88, 12, 6, '#ffdf63'),
    4,
  ) +
  line('M34 47Q34 31 47 28', '#fffbcc', 7) +
  line('M8 21L1 33M92 21L99 33', navy, 4)
const flagArt = shape(
  line('M21 92V9', navy, 7) +
    path('M21 12Q39 -1 58 11T96 12V53Q75 65 56 53T21 53Z', '#fb5471') +
    rect(4, 85, 38, 9, 4, '#a4d6fe'),
  3.6,
)
const lens =
  shape(
    line('M62 62L91 91', '#244670', 20) +
      line('M62 62L91 91', '#fb7462', 12) +
      ball(39, 39, 36, '#7a91ed') +
      ball(39, 39, 27, '#cefcff'),
    3.6,
  ) + line('M22 42Q20 25 37 23', white, 6)
const fruits = {
  apple:
    shape(
      path('M50 31C-18 -3 7 108 50 89C94 109 117 -1 50 31Z', '#ff5360') +
        line('M49 34L43 10', '#825338', 7) +
        path('M49 26Q51 0 84 8Q75 30 49 26', '#33c67e'),
      3.5,
    ) + line('M24 50L28 42', white, 5),
  banana:
    shape(path('M75 15Q86 77 11 63L7 70Q31 110 76 80Q103 57 84 12L83 5L71 7Z', '#ffd547'), 4) +
    line('M28 76Q67 86 81 45', '#ee9f21', 6),
  grape: shape(
    rep(3, (j) =>
      rep(3 - j, (i) =>
        ball(19 + 29 * i + j * 15, 34 + j * 24, 16, ['#9263ea', '#b58af4', '#7c51cf'][(i + j) % 3]),
      ),
    ) +
      path('M48 20Q53 -4 86 6Q72 29 48 20', '#44be77') +
      line('M48 20L40 5', '#756139', 4),
    3.3,
  ),
}
function bird(ara = false) {
  return (
    shape(
      path('M34 48L1 89L32 80Q71 90 68 54L64 25Z', ara ? blue : '#1d3455') +
        path('M32 73Q50 94 67 69L65 41L35 48Z', ara ? yellow : '#ffce59') +
        ball(44, 34, 27, ara ? '#239fe3' : '#203552') +
        el(51, 36, 19, 21, '#fff9e4') +
        path(
          ara ? 'M56 36Q87 26 81 59L65 49L55 55Z' : 'M55 30Q98 7 99 52Q88 45 55 49Z',
          ara ? '#26375d' : '#ff9d21',
        ) +
        (ara ? '' : path('M86 25Q99 30 99 52L86 47Z', ink)) +
        path('M9 70Q12 39 42 51Q39 75 9 70Z', ara ? '#2b60c9' : '#365581'),
      3,
    ) +
    ball(45, 32, 6, ink) +
    ball(47, 30, 2, white) +
    line('M39 82L36 89M54 83L52 89', '#c97512', 5)
  )
}
const photo =
  shape(
    rect(6, 10, 88, 79, 10, '#fdfaff') +
      rect(13, 18, 74, 54, 6, '#9ae3ff') +
      path('M14 62L33 39L47 56L59 48L86 71H14', '#3fb88a') +
      ball(66, 34, 8, yellow),
    3.5,
  ) + g(56, 56, 0.5, badge)
const festival =
  shape(
    path('M5 42L50 5L95 42V90H5Z', '#ff546b') +
      path('M23 42L50 5L77 42V90H23Z', '#fff4dc') +
      path('M39 42L50 5L61 42V90H39Z', '#a249be') +
      rect(1, 39, 98, 12, 6, yellow) +
      rect(2, 84, 96, 10, 5, '#dd5b7b'),
    3.5,
  ) + g(26, 40, 0.5, starArt)

// ── O que fica guardado ──
const data = {
  stars: [...initial.stars],
  last: initial.last,
  auto: initial.auto !== false,
  slow: initial.slow === true,
  drafts: {},
  // A fruta e a palavra que a criança escolheu na história voltam nas rodadas seguintes.
  fruit: 'apple',
  verb: '',
}
const frutas = ['apple', 'grape', 'banana'],
  arquivos = ['sound', 'picture', 'text'],
  // As missões que a criança divide em passos, na ordem certa.
  missao = ['turn', 'go', 'ring', 'home'],
  paradas = ['toflag', 'bluelight', 'tostar', 'pinklight'],
  tarefas = ['path', 'lights', 'song', 'snack', 'reading']
function restore() {
  const { fruit, verb } = initial.parque
  if (frutas.includes(fruit)) data.fruit = fruit
  if (Object.hasOwn(edits, verb)) data.verb = verb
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
  for (const k of ['found', 'opened', 'covered']) aceita(k, [true, false])
  aceita('step', ['look', 'walk'])
  aceita('direction', ['left', 'right'])
  aceita('target', ['bell', 'star', 'flag', 'two', 'road'])
  aceita('when', ['before', 'last', 'each'])
  aceita('som', ['songlast', 'songeach'])
  aceita('fruit', frutas)
  aceita('file', arquivos)
  aceita('verb', Object.keys(edits))
  aceita('animal', ['toucan', 'macaw', 'avesim', 'avenao'])
  aceita('topic', ['food', 'nest', 'frutasim', 'frutanao'])
  aceita('aud', ['me', 'classroom', 'all', 'family'])
  aceita('stage', [0, 1])
  aceita('choice', i === 3 && v.stage === 1 ? ['hollow', 'branch'] : Object.keys(words))
  for (const [k, valores] of [
    ['files', arquivos],
    ['order', i === 5 ? paradas : missao],
    ['partes', tarefas],
  ])
    if (Array.isArray(v[k])) out[k] = [...new Set(v[k].filter((x) => valores.includes(x)))]
  out.passed = v.passed === true && out.direction === (d.r === 1 ? 'right' : 'left')
  return { r: d.r, s: out }
}
function save() {
  const { last, drafts, auto, slow } = data
  port.postMessage({ type: 'draft', last, drafts, auto, slow })
}

// ── A rodada ──
/** O que só o teste mostra: onde o robô está, para onde ele anda e o que já tocou ou acendeu. */
const parado = () => ({ pos: null, ticks: 0, bells: 0, rumo: '', luz: '' })
function fresh() {
  const conserto = id === 5 && r === 2
  return {
    step: '',
    direction: '',
    target: conserto ? 'star' : '',
    when: conserto ? 'before' : '',
    som: 'songlast',
    order: [],
    partes: [],
    passed: false,
    fruit: id === 2 && r === 2 ? data.fruit : '',
    file: '',
    files: [],
    verb: '',
    stage: 0,
    animal: '',
    topic: '',
    found: false,
    opened: false,
    choice: '',
    aud: id === 4 && r === 1 ? 'classroom' : '',
    covered: false,
    ...parado(),
  }
}
/** Os jogos em que o robô mostra o plano. */
const programa = () => id === 0 || id === 1 || id === 5
/** Em "Caminho e som", primeiro se testa só o caminho. */
const soCaminho = () => id === 1 && r > 0 && !s.passed
/** O plano de quatro passos. */
const emPassos = () => !r && (id === 1 || id === 5)
/** "Busca no acervo" troca de navegador: do que procura por palavras para o guia de aves. */
const noGuia = () => r === 1 || s.stage === 1
const paginaCerta = () =>
  s.animal === (r === 2 ? 'macaw' : 'toucan') && s.topic === (r === 2 ? 'nest' : 'food')
const trecho = () =>
  facts[(noGuia() ? 2 : 0) + (s.animal === 'macaw' ? 1 : 0)][s.topic === 'nest' ? 1 : 0]
const frase = (fruta, verbo) =>
  stories[fruta || 'apple'].replace('encontrou', edits[verbo] || 'encontrou')

function ready() {
  const { step, target, direction, when, passed, order, partes, files, file, verb, stage } = s
  if (id === 0) return !!(r === 2 ? step : target)
  if (emPassos()) return order.length === 4
  if (id === 1) return !!direction && (!passed || !!when)
  if (id === 2) return r === 1 ? files.length === 3 : stage && file === 'text' ? !!verb : !!file
  if (id === 3) return s.opened && paginaCerta() && !!s.choice
  if (id === 4) return !!(stage ? s.choice : s.aud)
  if (id === 5) return r === 2 || partes.length > 0
  return r === 1 || stage ? !!s.choice : !!(s.animal && (r ? s.fruit : s.topic))
}
/** O que falta fazer antes de testar ou conferir. */
function falta() {
  if (id === 0)
    return r === 2 ? 'Falta escolher a primeira ação.' : 'Falta escolher onde o robô para.'
  if (emPassos()) return s.order.length ? msg.second : 'Falta escolher o primeiro passo.'
  if (id === 1)
    return s.direction ? 'Falta escolher quando o sino toca.' : 'Falta escolher uma seta.'
  if (id === 2) {
    if (r === 1 && !s.fruit) return 'Falta escolher a fruta.'
    if (r === 1) return s.files.length === 2 ? msg.one : msg.save
    return s.stage && s.file ? 'Falta escolher a nova palavra.' : 'Falta abrir um arquivo.'
  }
  if (id === 3) {
    if (s.opened) return paginaCerta() ? 'Falta marcar a resposta da página.' : msg.badSearch
    if (s.found) return 'Falta abrir a página que a busca encontrou.'
    if (!s.animal) return 'Falta escolher a ave.'
    return s.topic ? 'Falta tocar em Buscar.' : 'Falta escolher o assunto.'
  }
  if (id === 4)
    return s.stage ? 'Falta escolher o que ainda aparece.' : 'Falta escolher quem pode ver a foto.'
  if (id === 5) return 'Falta marcar uma parte do show.'
  if (s.stage) return 'Falta marcar se a figura serve.'
  if (r === 1) return 'Falta escolher uma figura.'
  if (!s.animal) return r ? 'Falta escolher a ave.' : 'Falta responder sobre a ave.'
  return r ? 'Falta escolher a fruta.' : 'Falta responder sobre a fruta.'
}
/** O próximo passo, enquanto a criança monta. */
function guia() {
  const { stage, file } = s
  if (id === 1 && r && s.direction) return s.passed ? (s.when ? msg.readyPair : msg.turn) : msg.pair
  if (id === 2) {
    if (r === 1) {
      if (s.fruit) return s.files.length === 3 ? msg.readyFiles : falta()
    } else if (stage) return file === 'text' ? (s.verb ? msg.changed : msg.change) : msg.edit
    else if (file) return msg.verifyChoice
  }
  if (id === 3) {
    if (s.choice) return msg.verifyChoice
    if (s.opened) return paginaCerta() ? (stage ? msg.compare : msg.choose) : msg.badSearch
    if (s.found) return msg.read
    if (stage) return msg.againSearch
  }
  if (id === 4) {
    if (stage) return s.choice ? msg.verifyChoice : msg.forward
    if (r === 2 && s.covered) return s.aud === 'family' ? msg.verifyChoice : msg.hidden
    if (r === 2 && s.aud) return msg.coverFirst
  }
  if (id === 5 && r < 2 && ready()) return msg.readyShow
  if (id === 6) return ready() ? msg.verifyChoice : stage ? msg.sugeriu : row()[1]
  return row()[1]
}

// ── As peças ──
const simbolos = {
  avesim: 'check',
  avenao: 'x',
  frutasim: 'check',
  frutanao: 'x',
  serve: 'check',
  outraave: 'x',
  outrafruta: 'x',
  two: 'footprints',
  walk: 'footprints',
  look: 'eye',
  turn: 'arrow-right-left',
  back: 'arrow-right-left',
  left: 'arrow-left',
  right: 'arrow-right',
  road: 'arrow-right',
  before: 'arrow-left',
  last: 'flag',
  songlast: 'flag',
  each: 'repeat-2',
  songeach: 'repeat-2',
  lights: 'lightbulb',
  song: 'audio-lines',
  sound: 'audio-lines',
  reading: 'book-open',
  text: 'file-text',
  picture: 'image',
  food: 'apple',
  nest: 'house',
  find: 'search',
  more: 'rotate-ccw',
  fish: 'fish',
  me: 'lock-keyhole',
  classroom: 'users',
  family: 'house',
  all: 'globe',
  crop: 'scan-face',
  restore: 'user-round',
  cover: 'shield-check',
  uncover: 'eye',
}
// As figuras do ajudante: a ave e a fruta que ele desenhou.
const sugestoes = {
    figa: ['toucan', 'banana'],
    figb: ['toucan', 'apple'],
    figc: ['macaw', 'apple'],
  },
  figura = ([ave, fruta]) => bird(ave === 'macaw') + g(52, 54, 0.48, fruits[fruta])
const desenhos = {
  ...fruits,
  figa: figura(sugestoes.figa),
  figb: figura(sugestoes.figb),
  figc: figura(sugestoes.figc),
  drawing: bird(),
  toucan: bird(),
  macaw: bird(true),
  address: shape(
    rect(6, 20, 88, 62, 10, '#ffeeb9') + line('M22 38H74M22 52H56M22 66H70', '#905332', 6),
  ),
  hollow: shape(
    path('M22 6Q27 48 12 94H88Q72 45 82 6Z', '#db9557') +
      el(48, 49, 22, 31, '#a3542f') +
      el(48, 50, 15, 25, '#432336') +
      path('M66 18Q85 -4 97 4Q92 29 66 18', '#4ec272'),
  ),
  branch: shape(
    path('M10 34Q31 55 63 49L86 27L94 37L74 60L91 79L78 85L58 62Q29 63 5 47Z', '#b46b3f') +
      path('M59 46Q21 37 29 9Q57 12 59 46', '#5ec477'),
  ),
  tree:
    line('M50 40V94', '#9a6640', 12) +
    el(50, 32, 38, 34, '#2aa567') +
    el(46, 25, 33, 26, '#6dcc52') +
    ball(66, 27, 5, red) +
    ball(29, 34, 5, red),
  sand: path('M1 77Q32 18 61 63Q81 53 99 77Z', '#eeb859', navy, 3),
  bell: bellArt,
  ring: bellArt,
  flag: flagArt,
  home: flagArt,
  toflag: flagArt,
  star: starArt,
  tostar: starArt,
  path: starArt,
  go: robot(true),
  fruit: fruits.apple,
  snack: fruits.apple,
}
const luzes = { pinklight: '#ef4b8a', bluelight: '#258ce8' }
for (const [k, cor] of Object.entries(luzes)) desenhos[k] = ball(50, 50, 34, cor)
const fig = (k) => (desenhos[k] ? art(desenhos[k]) : icon(simbolos[k]))
const peca = (k, on = false, cls = '', nome = words[k]) =>
  choice(
    'pick:' + k,
    nome,
    on,
    'pickable ' + k + ' ' + cls,
    false,
    fig(k) + '<span>' + nome + '</span>',
  )
const pecas = (keys, escolhida, cls = '') =>
  '<div class="choices">' +
  keys.map((k) => peca(k, [].concat(escolhida).includes(k), cls)).join('') +
  '</div>'
/** As peças de nome comprido, em duas colunas. */
const emDuas = (keys, escolhidas) =>
  '<div class="duas">' +
  keys.map((k) => peca(k, escolhidas.includes(k), 'deitada')).join('') +
  '</div>'
const titulo = (texto) => '<b class="cap">' + texto + '</b>'
/** Um nome e as peças dele. */
const grupo = (nome, html) =>
  '<div class="grupo" role="group" aria-label="' + nome + '">' + titulo(nome) + html + '</div>'
const recado = (html) => '<div class="note">' + html + '</div>'

// ── O caminho do robô ──
const inicio = () => (r === 2 ? (id ? 4 : 2) : id === 1 && !r ? 1 : 0)
const destino = () =>
  [
    [2, 4, 2],
    [4, 4, 1],
  ][id]?.[r] ?? [3, 4, 0][r]
const bandeira = () => (r === 2 ? 3 : 1)
/** A paisagem estica até as bordas do quadro. */
function campo(noite = false) {
  return svg(
    '0 0 600 290',
    rect(0, 0, 600, 290, 0, noite ? '#384786' : '#ace5ff') +
      (noite
        ? rep(14, (i) => g(17 + i * 43, 12 + ((i * 17) % 65), 0.46 + (i % 3) * 0.22, shine))
        : ball(511, 48, 31, '#ffdc77') + clouds(20, 61, 1.05) + clouds(362, 52, 0.82)) +
      path('M0 122Q91 29 213 107Q398 22 600 96V290H0Z', noite ? '#5561a1' : '#6ec5a7') +
      rect(0, 127, 600, 163, 0, noite ? '#454674' : '#b4e88e') +
      rep(9, (i) => pine(75 * i, 144, 0.89 + (i % 3) * 0.18, noite ? 2 : i % 2)) +
      rep(14, (i) => bush(i * 48, 297, 0.87 + (i % 2) * 0.31)),
    'fundo',
  ).replace('<svg ', '<svg preserveAspectRatio="none" ')
}
function caminho() {
  const show = id === 5,
    { ticks, bells, luz } = s,
    de = inicio(),
    ate = destino(),
    agora = s.pos ?? (id === 1 && s.passed && !s.when ? ate : de),
    // Só em "Caminho e som" importa para que lado o robô olha. Antes da escolha, ninguém sabe.
    olha = s.rumo || (id === 1 && (r ? s.direction : 'left')),
    seta = olha ? icon('arrow-' + olha, 'rumo ' + olha) : ''
  const casa = (i) =>
    '<div class="casa' +
    (i === agora ? ' aqui' : '') +
    (i === ate ? ' alvo' : '') +
    (ticks && i !== agora && i >= Math.min(agora, de) && i <= Math.max(agora, de)
      ? ' pisada'
      : '') +
    '">' +
    (i === ate || i === bandeira()
      ? '<span class="marco' +
        (bells && i === agora && i === ate ? ' toca' : '') +
        '">' +
        fig(i !== ate ? 'flag' : show ? 'star' : 'bell') +
        '</span>'
      : '') +
    (i === agora ? art(robot(bells && i === ate), 'andador') + (id === 1 ? seta : '') : seta) +
    '<b>' +
    (i + 1) +
    '</b></div>'
  const conta = (nome, desenho, valor) =>
    '<span>' + icon(desenho) + nome + ' <b>' + valor + '</b></span>'
  return (
    '<div class="quadro" style="--luz:' +
    (luzes[luz] ?? '#fff') +
    '">' +
    campo(show) +
    (show
      ? '<div class="varal">' +
        rep(
          11,
          (i) =>
            '<i class="' +
            (bells ? 'acesa' : '') +
            '" style="top:' +
            (25 - (i - 5) ** 2) +
            '%"></i>',
        ) +
        '</div>'
      : '') +
    '<div class="trilha" role="img" aria-label="Robô na casa ' +
    (agora + 1) +
    ', ' +
    (show ? 'estrela' : 'sino') +
    ' na casa ' +
    (ate + 1) +
    '">' +
    rep(5, casa) +
    '</div></div><div class="note contas" role="status">' +
    conta('Passos', 'footprints', ticks) +
    conta(show ? 'Acendeu' : 'Toques', show ? 'lightbulb' : 'bell', show ? bells + '×' : bells) +
    '</div>'
  )
}
function passoAPassoDoPlano(nome, chaves) {
  const { order } = s
  return (
    '<div class="alto-do-plano">' +
    titulo(nome) +
    tool('back', 'Desfazer', 'undo-2', 'step', !!s.won || !passos.length) +
    '</div><div class="slots">' +
    rep(4, (i) =>
      btn(
        'slot',
        'Passo ' + (i + 1) + ', ' + (words[order[i]] ?? 'vazio'),
        order[i] ? '<b>' + (i + 1) + '</b>' + fig(order[i]) : i + 1,
        'slot ' + (order[i] ? 'filled' : 'empty'),
        true,
      ),
    ) +
    '</div>' +
    emDuas(chaves, order)
  )
}
function plano() {
  if (id === 0)
    return (
      titulo('Meu plano') +
      (r === 2
        ? grupo('1 · Antes de andar', pecas(['walk', 'look'], s.step))
        : grupo(
            '1 · Andar até…',
            pecas(r ? ['two', 'bell'] : ['bell', 'flag', 'road'], s.target),
          )) +
      recado(
        (r === 2 ? icon('repeat-2') + 'Até o sino ' + icon('arrow-right') : '') +
          fig('ring') +
          'Tocar uma vez',
      )
    )
  if (id === 1) {
    if (!r) return passoAPassoDoPlano('Meu plano', ['ring', 'home', 'go', 'turn'])
    if (!s.passed)
      return (
        titulo('1 · Escolha o caminho') +
        grupo('Andar até o sino', pecas(['left', 'right'], s.direction)) +
        recado(icon('users') + 'Depois, escolha o som')
      )
    return (
      '<div class="alto-do-plano">' +
      titulo('2 · Programe o som') +
      tool('pick:back', words.back, 'arrow-right-left', 'step', !!s.won) +
      '</div>' +
      recado(fig(s.direction) + 'Até o sino') +
      grupo('Quando tocar?', pecas(['each', 'last', 'before'], s.when))
    )
  }
  if (!r) return passoAPassoDoPlano('Meu show', ['tostar', 'pinklight', 'bluelight', 'toflag'])
  if (r === 1)
    return (
      titulo('Partes do show') + emDuas(['snack', 'lights', 'path', 'reading', 'song'], s.partes)
    )
  return (
    titulo('Meu show') +
    grupo('Caminho: andar até…', pecas(['star', 'flag'], s.target, 'deitada')) +
    grupo('Luz: acender…', pecas(['before', 'last'], s.when, 'deitada')) +
    grupo('Som: tocar a música…', pecas(['songeach', 'songlast'], s.som, 'deitada'))
  )
}

// ── A história do tucano ──
const extensao = { sound: 'MP3', picture: 'PNG', text: 'TXT' }
const papel = (desenho, texto, resto = '') =>
  '<div class="quadro papel">' + desenho + '<strong>' + texto + '</strong>' + resto + '</div>'
const cena2d = (nome, ave, fruta) =>
  '<div class="quadro" role="img" aria-label="' +
  nome +
  '">' +
  campo() +
  (ave ? art(bird(ave === 'macaw'), 'ave') : '') +
  (fruta ? art(fruits[fruta], 'fruta') : '<b class="fruta">?</b>') +
  '</div>'
function historia() {
  const { file, stage, verb } = s,
    fruta = r ? s.fruit : 'apple',
    original = stories[fruta || 'apple']
  if (r === 2 && !stage && !file) return papel(icon('file-text'), 'Escolha um arquivo para abrir')
  if (file === 'sound')
    return (
      '<div class="quadro fita">' +
      icon('audio-lines') +
      svg(
        '0 0 230 45',
        rep(29, (i) => {
          const h = 5 + Math.abs(Math.sin(i * 0.69)) * 33
          return rect(i * 8, 23 - h / 2, 5, h, 3, i % 3 ? '#9c3b78' : '#d9608e')
        }),
        'onda',
      ) +
      (initial.narracao
        ? tool('hear', words.play, 'play', 'step source')
        : '<strong>' + original + '</strong>') +
      '</div>'
    )
  if (file !== 'text')
    return cena2d('Tucano' + (fruta ? ' com ' + words[fruta] : ' sem fruta'), 'toucan', fruta)
  if (!stage) return papel(icon('file-text'), frase(fruta))
  const palavra = edits[verb] || 'encontrou'
  return papel(
    '',
    frase(fruta, verb).replace(palavra, '<mark>' + palavra + '</mark>'),
    initial.narracao
      ? tool('hear', words.original, 'volume-2', 'step source')
      : '<span>' + original + '</span>',
  )
}
function mesaDosArquivos() {
  const { file, files, stage, verb } = s
  const arquivo = (k) =>
    choice(
      'pick:' + k,
      words[k],
      file === k,
      'pickable arquivo' + (r === 1 && files.includes(k) ? ' used' : ''),
      false,
      fig(k) +
        '<span>' +
        words[k] +
        '</span><small>' +
        extensao[k] +
        '</small>' +
        (r === 1 && files.includes(k) ? icon('check', 'feito') : ''),
    )
  const lista = (keys) => '<div class="choices">' + keys.map(arquivo).join('') + '</div>'
  if (r === 0) return titulo('Abra um arquivo') + lista(['picture', 'text', 'sound'])
  if (r === 1)
    return (
      grupo('1 · Escolha a fruta', pecas(frutas, s.fruit)) +
      grupo('2 · Guardar como', lista(['picture', 'text', 'sound']))
    )
  if (!stage) return titulo('1 · Ver a cor') + lista(['text', 'sound', 'picture'])
  return (
    titulo('2 · Editar palavras') +
    (file === 'text'
      ? grupo(
          verb ? 'Nova palavra' : 'Troque “encontrou”',
          '<div class="choices">' +
            Object.keys(edits)
              .map((k) => choice('pick:' + k, words[k], verb === k, 'pickable deitada'))
              .join('') +
            '</div>',
        )
      : lista(['text', 'sound', 'picture']))
  )
}

// ── A busca ──
function navegador() {
  const { animal, topic, found, opened } = s,
    guiaDeAves = noGuia(),
    ave = words[animal],
    assunto = words[topic]
  let pagina
  if (opened)
    pagina =
      '<div class="folha"><div class="ficha">' +
      fig(animal) +
      '<strong>' +
      ave +
      ' · ' +
      assunto +
      '</strong>' +
      '</div><p>' +
      trecho() +
      '</p></div>'
  else if (found)
    pagina =
      '<div class="folha">' +
      '<strong>' +
      ave +
      ' + ' +
      assunto +
      '</strong>' +
      btn(
        'pick:open',
        words.open,
        fig(animal) + '<span>' + ave + ' · ' + assunto + '</span>' + icon('chevron-right'),
        'achado',
      ) +
      '</div>'
  else if (guiaDeAves)
    pagina = animal
      ? '<div class="ficha">' +
        fig(animal) +
        '<strong>' +
        ave +
        '</strong></div>' +
        pecas(['food', 'nest'])
      : grupo('Escolha a ave', pecas(['macaw', 'toucan']))
  else
    pagina =
      '<div class="folha procura">' +
      icon('search') +
      '<span>' +
      (ave ?? '…') +
      '</span> + <span>' +
      (assunto ?? '…') +
      '</span>' +
      btn('pick:find', words.find, words.find, 'step') +
      '</div><div class="palavras">' +
      grupo('Ave', pecas(['toucan', 'macaw'], animal, 'deitada')) +
      grupo('Assunto', pecas(['food', 'nest'], topic, 'deitada')) +
      '</div>'
  return (
    '<div class="navegador' +
    (guiaDeAves ? ' verde' : '') +
    '"><div class="topo">' +
    icon(guiaDeAves ? 'book-open' : 'search') +
    '<b>' +
    (guiaDeAves ? 'Navegador Verde · Guia de aves' : 'Navegador Azul · Busca do parque') +
    '</b></div>' +
    pagina +
    '</div>'
  )
}
function busca() {
  const { opened, found, animal, stage, choice: k } = s,
    certa = opened && paginaCerta(),
    duas = certa && !!stage
  const etapas =
    r === 2 && !duas
      ? '<div class="etapas">' +
        ['Palavras', 'Guia']
          .map(
            (nome, i) =>
              '<span class="' +
              (i === +noGuia() ? 'agora' : i ? '' : 'feita') +
              '">' +
              icon(i ? 'book-open' : stage ? 'check' : 'search') +
              nome +
              '</span>',
          )
          .join('') +
        '</div>'
      : ''
  const outra = found || animal ? peca('more', false, 'deitada') : ''
  if (!opened) return mesa(etapas + navegador() + (found || noGuia() ? outra : ''))
  const pista = (desenho, nome, texto) =>
    '<div class="pista ' +
    desenho +
    '">' +
    icon(desenho) +
    '<p><b>' +
    nome +
    '</b>' +
    texto +
    '</p></div>'
  return (
    mesa(
      duas
        ? pista('search', 'Busca do parque', facts[1][1]) +
            pista('book-open', 'Guia de aves', trecho())
        : navegador(),
    ) +
    lado(
      etapas +
        '<strong class="questao">' +
        fig(r === 2 ? 'macaw' : 'toucan') +
        '<span>' +
        (duas
          ? 'Em que parte da árvore?'
          : r === 2
            ? 'Onde fica o ninho da arara?'
            : 'O que o tucano come?') +
        '</span></strong>' +
        (certa
          ? pecas(duas ? ['hollow', 'branch'] : r === 2 ? ['sand', 'tree'] : ['fruit', 'fish'], k)
          : '') +
        (duas ? '' : outra),
    )
  )
}

// ── O álbum da Debinha ──
/** Uma pessoa que não é da família não tem rosto: qualquer um pode estar ali. */
const alguem = '<i>' + icon('user-round') + '</i>',
  plateia = {
    me: rosto('Debinha', ''),
    classroom: rosto('Debinha', '') + rosto('Dedé', '') + alguem,
    family: rosto('Debinha', '') + rosto('Helena', ''),
    all: rosto('Debinha', '') + rosto('Dedé', '') + rosto('Helena', '') + alguem + '<i>+?</i>',
  }
function foto() {
  const { covered, stage, aud } = s,
    comDede = r === 1 && !covered
  return (
    '<div class="quadro retrato' +
    (comDede ? ' dupla' : '') +
    '" role="img" aria-label="Foto da Debinha com um desenho de tucano' +
    (comDede
      ? ' e o Dedé'
      : r < 2
        ? ''
        : covered
          ? ', placa coberta'
          : ', placa com o endereço da Debinha') +
    '">' +
    campo() +
    rosto('Debinha', 'pessoa') +
    (comDede ? rosto('Dedé', 'pessoa dede') : '') +
    '<div class="papelzinho">' +
    art(bird()) +
    '</div>' +
    (r === 2
      ? '<div class="placa' +
        (covered ? ' coberta">' + icon('lock-keyhole') + 'Coberto' : '">Rua Sol, 8') +
        '</div>'
      : '') +
    '</div>' +
    recado(
      stage
        ? '<b>Família</b>' +
            rosto('Helena', '') +
            icon('arrow-right') +
            alguem +
            '<b>Outra pessoa</b>'
        : '<b>Quem vê</b>' + (plateia[aud] ?? '<span>Escolha o público</span>'),
    )
  )
}
function mesaDoAlbum() {
  const { covered, stage, aud, choice: k } = s
  if (stage)
    return (
      titulo('Se a foto for repassada…') +
      grupo('O que ainda aparece?', pecas(['address', 'drawing'], k))
    )
  const proteger = r === 1 ? (covered ? 'restore' : 'crop') : covered ? 'uncover' : 'cover'
  return (
    titulo('Álbum da Debinha') +
    (r === 1 ? '<div class="note pedido">Dedé pediu “Não mostre minha foto.”</div>' : '') +
    (r ? peca(proteger, covered, 'deitada proteger') : '') +
    grupo(
      'Quem pode ver?',
      pecas(r === 2 ? ['family', 'all', 'classroom'] : ['me', 'classroom', 'all'], aud),
    )
  )
}

// ── O ajudante do computador ──
function sugestao() {
  const { stage, choice: k } = s,
    vista = r === 1 ? sugestoes[k] : ['macaw', r ? 'apple' : 'banana']
  if (r === 2 && !stage) return papel(icon('book-open'), stories.pedido)
  return (
    cena2d(
      vista ? words[vista[0]] + ' com ' + words[vista[1]] : 'Nenhuma figura escolhida',
      vista?.[0],
      vista?.[1],
    ) + recado(r === 1 ? (words[k] ?? 'Toque em uma figura') : 'Figura do ajudante')
  )
}
function mesaDoPedido() {
  const { stage, choice: k, animal, topic, fruit } = s
  if (r === 2 && !stage)
    return (
      titulo('Seu pedido') +
      grupo('Qual ave?', pecas(['toucan', 'macaw'], animal, 'deitada')) +
      grupo('Qual fruta?', pecas(frutas, fruit))
    )
  const pedido = [
    ['toucan', 'banana'],
    ['toucan', 'apple'],
    ['macaw', 'grape'],
  ][r]
  return (
    '<div class="note pedido" role="img" aria-label="Pedido: ' +
    pedido.map((k) => words[k]).join(' com ') +
    '">' +
    titulo('Pedido') +
    pedido.map((k) => fig(k) + '<strong>' + words[k] + '</strong>').join('') +
    '</div>' +
    (r === 1
      ? grupo('Qual figura serve?', pecas(Object.keys(sugestoes), k))
      : r
        ? grupo(
            'A figura serve?',
            '<div class="empilhadas">' +
              pecas(['serve', 'outraave', 'outrafruta'], k, 'deitada') +
              '</div>',
          )
        : grupo('A ave é um tucano?', pecas(['avesim', 'avenao'], animal, 'deitada')) +
          grupo('A fruta é uma banana?', pecas(['frutasim', 'frutanao'], topic, 'deitada')))
  )
}
const mesa = (html) => '<div class="board">' + html + '</div>'
const lado = (html) => '<div class="controls">' + html + '</div>'
function scene() {
  if (programa()) return mesa(caminho()) + lado(plano())
  if (id === 2) return mesa(historia()) + lado(mesaDosArquivos())
  if (id === 3) return busca()
  if (id === 4) return mesa(foto()) + lado(mesaDoAlbum())
  return mesa(sugestao()) + lado(mesaDoPedido())
}

// ── O som ──
let audio, tocando
/** Uma nota atrás da outra. Sem som no aparelho, o desenho conta a mesma coisa. */
function notas(frequencias, passo) {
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
      volume.gain.setTargetAtTime(0.07, u, 0.009)
      volume.gain.setTargetAtTime(0, u + passo * 0.6, 0.03)
    })
    o.start()
    o.stop(t + frequencias.length * passo + 0.3)
  } catch {}
}

// ── O jogo ──
function move(k, a) {
  if (k !== 'pick') return
  const semFruta = id === 2 && r === 1 && !s.fruit && !frutas.includes(a)
  if (semFruta || (a === 'find' && !(s.animal && s.topic))) {
    tell(falta(), 'info')
    return true
  }
  Object.assign(s, parado())
  if (id === 0) s[r === 2 ? 'step' : 'target'] = a
  else if (emPassos()) {
    s.order = [...s.order.filter((x) => x !== a), a]
    if (s.order.length < 4) say = msg.second
  } else if (id === 1) {
    if (a === 'back') s.passed = false
    else s[a === 'left' || a === 'right' ? 'direction' : 'when'] = a
  } else if (id === 2) mexerNosArquivos(a)
  else if (id === 3) procurar(a)
  else if (id === 4) {
    if (s.stage) s.choice = a
    else if (['crop', 'cover', 'restore', 'uncover'].includes(a))
      s.covered = a === 'crop' || a === 'cover'
    else s.aud = a
    if (a === 'uncover') say = msg.exposed
  } else if (id === 5) {
    if (r === 1) s.partes = tarefas.filter((x) => s.partes.includes(x) !== (x === a))
    else s[/^song/.test(a) ? 'som' : a === 'before' || a === 'last' ? 'when' : 'target'] = a
  } else if (['toucan', 'macaw', 'avesim', 'avenao'].includes(a)) s.animal = a
  else if (/^fruta/.test(a)) s.topic = a
  else s[frutas.includes(a) ? 'fruit' : 'choice'] = a
  if (say === row()[1]) say = guia()
}
function mexerNosArquivos(a) {
  if (Object.hasOwn(edits, a)) s.verb = a
  else if (!frutas.includes(a)) {
    s.file = a
    if (!s.files.includes(a)) s.files.push(a)
  } else if (a !== s.fruit) Object.assign(s, { fruit: a, files: [], file: '' })
}
const semBusca = { animal: '', topic: '', found: false, opened: false, choice: '' }
function procurar(a) {
  if (a === 'more') Object.assign(s, semBusca)
  else if (a === 'toucan' || a === 'macaw') s.animal = a
  else if (a === 'food' || a === 'nest') {
    s.topic = a
    // No guia, a parte da ficha já é a página.
    if (noGuia()) s.found = s.opened = true
  } else if (a === 'find') s.found = true
  else if (a === 'open') s.opened = true
  else s.choice = a
}
const conferir = (erro, k) => (erro ? fail(erro, k && 'pick:' + k) : win())
/** A rodada segue com a segunda pergunta, embaixo da primeira. */
function seguir(muda, t) {
  Object.assign(s, muda)
  passos = []
  persist()
  tell(t, 'yes')
}
function check() {
  const { stage, file, choice: k, covered, aud, animal, topic, fruit } = s
  if (programa()) return rodar()
  if (id === 2) {
    if (!r) return conferir(file !== 'sound' && msg.wrongFile, file)
    if (r === 1) return conferir()
    if (stage) return conferir(file !== 'text' && msg.needText, file)
    if (file !== 'picture') return conferir(msg.color, file)
    return seguir({ stage: 1, file: '' }, msg.edit)
  }
  if (id === 3) {
    if (k !== (r < 2 ? 'fruit' : stage ? 'hollow' : 'tree'))
      return conferir(stage ? msg.same : msg.wrongFact, k)
    if (r === 2 && !stage) return seguir({ ...semBusca, stage: 1 }, msg.againSearch)
    return conferir()
  }
  if (id === 4) {
    if (stage) return conferir(k !== 'drawing' && msg.forwardOops, k)
    if (r && !covered) return conferir(r === 1 ? msg.leo : msg.address, r === 1 ? 'crop' : 'cover')
    if (aud !== (r === 2 ? 'family' : 'classroom'))
      return conferir({ all: msg.public, me: msg.only }[aud] ?? msg.who, aud)
    return r === 2 ? seguir({ stage: 1, choice: '' }, msg.forward) : conferir()
  }
  if (!r) {
    if (animal === 'avesim') return conferir(msg.pedidoAve, animal)
    return conferir(topic === 'frutanao' && msg.pedidoFruta, topic)
  }
  if (r === 1) return conferir({ figa: msg.figuraFruta, figc: msg.figuraAve }[k], k)
  if (stage) return conferir({ serve: msg.sugeriuServe, outraave: msg.sugeriuAve }[k], k)
  if (animal !== 'macaw') return conferir(msg.historiaAve, animal)
  if (fruit !== 'grape') return conferir(msg.historiaFruta, fruit)
  seguir({ stage: 1, choice: '' }, msg.sugeriu)
}

/** "Rever", depois do acerto: o mesmo teste, sem conferir de novo. */
function rodar(deNovo = false) {
  const { quadros, erro } = testar()
  const rota = soCaminho()
  Object.assign(s, parado())
  // O último quadro fica um instante na tela antes da resposta.
  return animate(
    (i) => {
      if (!quadros[i]) return
      const { nota, ...agora } = quadros[i]
      Object.assign(s, agora)
      if (nota) notas([].concat(nota), nota.length ? 0.15 : 0.3)
    },
    quadros.length + 1,
    () => {
      if (deNovo) {
        say = nivel.acerto()
        tone = 'yes'
        render()
      } else if (rota && !erro) seguir({ passed: true }, msg.turn)
      else conferir(erro)
    },
    data.slow ? 850 : 480,
  )
}
/** O que acontece a cada passo do teste e, se não der certo, o que deu errado. */
function testar() {
  const quadros = []
  let agora = { ...parado(), pos: inicio() }
  const quadro = (muda, nota) => {
    agora = { ...agora, ...muda }
    quadros.push({ ...agora, nota })
  }
  const tocar = (nota, luz = '') => quadro({ bells: agora.bells + 1, luz }, nota)
  const andar = (fim, nota, toques = 0) => {
    const lado = Math.sign(fim - agora.pos)
    while (agora.pos !== fim) {
      const pos = agora.pos + lado
      quadro(
        {
          pos,
          ticks: agora.ticks + 1,
          bells: agora.bells + toques,
          rumo: lado < 0 ? 'left' : 'right',
        },
        nota || 304 + pos * 38,
      )
    }
  }
  const erro =
    id < 2 && !emPassos()
      ? ateOSino()
      : id === 1
        ? quatroPartes()
        : r
          ? showInteiro()
          : duasParadas()
  return { quadros, erro }

  function ateOSino() {
    const { target, step, when, direction } = s,
      rota = soCaminho(),
      antes = !rota && when === 'before',
      cada = !rota && when === 'each'
    if (rota) {
      if ((direction === 'left') === destino() < inicio()) andar(destino())
      return agora.pos === destino() ? '' : msg.other
    }
    if (antes) tocar(875)
    const passouReto = step === 'walk' || target === 'road'
    andar(
      passouReto ? 4 : ({ flag: bandeira(), two: 2 }[target] ?? destino()),
      cada && 810,
      cada ? 1 : 0,
    )
    if (!antes && !cada && step !== 'walk') tocar(880)
    if (agora.pos !== destino())
      return step === 'walk' ? msg.early : ({ two: msg.short, road: msg.past }[target] ?? msg.wrong)
    return antes ? msg.beforeRing : agora.bells === 1 ? '' : msg.too
  }
  /** Mostra as partes certas e, no primeiro engano, o passo que veio antes da hora. */
  function quatroPartes() {
    const fora = s.order.findIndex((k, i) => k !== missao[i]),
      certos = fora < 0 ? 4 : fora,
      k = s.order[certos]
    if (certos > 0) quadro({ rumo: 'right' })
    if (certos > 1) andar(destino())
    if (certos > 2) tocar(880)
    if (certos > 3) andar(inicio())
    if (k === 'go') andar(0)
    if (k === 'ring') tocar(880)
    if (k === 'home' && certos === 2) andar(inicio())
    return !k
      ? ''
      : k === 'go'
        ? msg.costas
        : k === 'ring'
          ? msg.order
          : certos === 2
            ? msg.semtocar
            : msg.cedo
  }
  function duasParadas() {
    let onde = '',
      acesas = 0
    for (const k of s.order) {
      let engano = ''
      if (k === 'toflag' || k === 'tostar') {
        if (onde && !acesas) engano = msg.duas
        andar(k === 'toflag' ? bandeira() : destino())
        if (!onde && k === 'tostar') engano = msg.pulou
        onde = k
      } else {
        tocar(k === 'bluelight' ? 620 : 880, k)
        acesas++
        if (!onde || (acesas === 2 && onde === 'toflag')) engano = msg.luzantes
        else if ((k === 'bluelight') !== (onde === 'toflag')) engano = msg.trocou
      }
      if (engano) return engano
    }
    return ''
  }
  function showInteiro() {
    const { target, when, som, partes } = s,
      tem = (k) => r === 2 || partes.includes(k),
      picada = som === 'songeach'
    if (when === 'before') tocar(520, 'pinklight')
    if (tem('path')) andar(target === 'flag' ? bandeira() : destino(), picada && 620)
    if (tem('lights') && when !== 'before') tocar(520, 'pinklight')
    if (tem('song') && !picada) quadro({}, [523, 659, 784])
    if (r === 2)
      return target === 'flag'
        ? msg.caminho
        : picada
          ? msg.som
          : when === 'before'
            ? msg.before
            : ''
    if (!tem('path')) return msg.semcaminho
    if (!tem('lights')) return msg.semluz
    if (!tem('song')) return msg.semsom
    return tem('snack') ? msg.lanche : tem('reading') ? msg.livro : ''
  }
}
// O manifesto registra a escolha autoral primeiro nas ordens livres.
// A fruta e a luz serão recuperadas pelo identificador da etapa.
function answer(game, round, s) {
  const prefer = (key, keys) => [key, ...keys.filter((k) => k !== key)]
  switch (game) {
    case 0:
      return round === 2 ? s.step : s.target
    case 1:
      return !round ? s.order : [s.direction, s.when].join('-')
    case 2:
      if (!round) return s.file
      if (round === 1) return [...prefer(s.fruit, ['apple', 'grape', 'banana']), ...s.files]
      return ['picture', s.file, ...prefer(s.verb, ['saw', 'picked'])]
    case 3:
      return [s.animal, s.topic, s.choice].join('-')
    case 4:
      if (!round) return s.aud
      if (round === 1) return [s.covered ? 'crop' : 'restore', s.aud].join('-')
      return [s.covered ? 'cover' : 'uncover', s.aud, s.choice].join('-')
    case 5:
      if (!round) return s.order
      if (round === 1)
        return ['path', 'lights', 'song', 'snack', 'reading']
          .filter((k) => s.partes.includes(k))
          .join('-')
      return [s.target, s.when, s.som].join('-')
    case 6:
      if (!round) return [s.animal, s.topic].join('-')
      return round === 1 ? s.choice : [s.animal, s.fruit, s.choice].join('-')
    default:
      throw Error('Missão desconhecida')
  }
}

// O que este nível tem de seu na tela comum (`computacao-comum/tela.js`).
Object.assign(nivel, {
  lugar: () => ['praca', 'praca', 'atelie', 'lab', 'sala', 'festival', 'lab'][id],
  acao: () =>
    programa()
      ? { nome: soCaminho() ? words.pass : words.test, icone: 'play' }
      : { nome: words.check, icone: 'check' },
  // Algumas rodadas fazem uma segunda pergunta, que entra embaixo da primeira.
  pergunta() {
    const q = row()[1],
      { stage } = s
    if (id === 1 && r && s.passed) return [q, msg.turn]
    if (id === 3 && stage) return [q, s.opened && paginaCerta() ? msg.compare : msg.againSearch]
    if (stage) return [fala.feita(q), { 2: msg.edit, 4: msg.forward, 6: msg.sugeriu }[id]]
    return q
  },
  dica() {
    if (!s.stage) return row()[2]
    if (id === 2) return s.file === 'text' ? msg.wordHint : msg.textHint
    if (id === 3) return s.opened && paginaCerta() ? msg.compare : msg.sourceHint
    return id === 4 ? msg.forwardHint : msg.sugeriuDica
  },
  testando: () => (soCaminho() ? msg.route : msg.now),
  tocou(k, a) {
    if (k !== 'pick') return ''
    if (id === 2 && Object.hasOwn(edits, a)) return frase(s.fruit, a)
    if (id === 2 && a === 'sound') return stories[s.fruit || 'apple']
    if (id === 2 && a === 'text') return frase(s.fruit, s.verb)
    if (id === 3 && s.opened && !s.choice)
      return [s.stage && paginaCerta() && facts[1][1], trecho()]
    return words[a]
  },
  leitura() {
    if (id === 2 && s.file === 'text') return frase(r ? s.fruit : 'apple', s.verb)
    if (id === 3 && s.opened) return [s.stage && paginaCerta() && facts[1][1], trecho()]
    return id === 6 && r === 2 && !s.stage && stories.pedido
  },
  aoAbrir() {
    Object.assign(s, parado())
    if (say === row()[1]) say = guia()
  },
  aoGanhar({ parque } = {}) {
    if (id === 2 && r === 1) {
      data.fruit = parque?.fruit || s.fruit
      data.verb = ''
    }
    if (id === 2 && r === 2) data.verb = parque?.verb || s.verb
    notas([587, 784, 988], 0.145)
  },
  depois: () => (programa() ? [botao('replay', 'Rever', 'rotate-ccw', { desligado: busy })] : []),
  comando(k) {
    if (k === 'replay') {
      if (s.won) rodar(true)
      return true
    }
    if (k !== 'hear') return false
    speak(stories[(r && s.fruit) || 'apple'])
    return true
  },
  naJanela(k, a) {
    if (k === 'slow') {
      data.slow = !data.slow
      save()
      show('adult')
    }
    if (k === 'baixar')
      port.postMessage({
        type: 'storyFile',
        fruit: data.fruit,
        format: a,
        text: frase(data.fruit, data.verb),
      })
    return false
  },
  foco: (antes) => (/^pick:(crop|restore|cover|uncover)$/.test(antes) ? '.proteger' : null),
  premio: () =>
    art(
      [
        bellArt,
        robot(true) + g(55, 51, 0.54, bellArt),
        bird(),
        lens,
        photo,
        festival,
        computer + g(24, 14, 0.52, bird(true)),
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
      { recolhido: 'Compare os arquivos da história', dentro: compararArquivos() },
    ],
    botoes: () => [botao('busca', 'Praticar em dois navegadores com a criança', 'search')],
    notas: [
      ...nivel.adulto.notas,
      'O avançado trabalha cinco habilidades e retoma uma do intermediário. O acervo é local. A pesquisa em dois navegadores acontece dentro da página. O mapa da BNCC distingue o básico, o intermediário e o avançado.',
      'O jogo não usa microfone, câmera ou dados reais da criança.',
    ],
  },
})
function compararArquivos() {
  const { fruit, verb, stars } = data
  return [
    {
      texto:
        (stars[2] >= 2
          ? 'Versão criada no jogo. '
          : 'Exemplo com maçã. Após a segunda rodada, a fruta será a escolhida pela criança. ') +
        stories[fruit] +
        (verb ? ' Texto alterado pela criança no jogo. ' + frase(fruit, verb) : ''),
    },
    {
      botoes: arquivos.map((k) =>
        botao('baixar:' + k, 'Baixar ' + words[k].toLowerCase(), simbolos[k]),
      ),
    },
    {
      texto:
        'Abra cada arquivo com a criança. Em qual dá para alterar a palavra “tucano”? Qual conserva a voz? Qual mostra as cores?',
    },
  ]
}
/** O documento da conferência também traz a prática de busca. */
janelas.busca = () => ({
  ...conferencia(),
  classe: 'matrix',
  titulo: 'Praticar em dois navegadores',
})

comecar()
