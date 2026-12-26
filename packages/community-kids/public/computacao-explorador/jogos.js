// A Vila dos Comandos: Computação do Explorador, básico. A tela em volta vem da
// `computacao-comum/tela.js`; dados, imagens e o canal privado vêm do Kids.
const { done, games, missions, stampNames, words, msg } = roteiro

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
  navy = '#293d66'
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
const pink = '#a81959',
  violet = '#8454d8',
  cyan = '#6cd9f3',
  gold = '#ffb623',
  cream = '#ffefbc'

function bell() {
  return shape(
    ball(50, 24, 6, gold) +
      ball(50, 73, 10, '#ff941f') +
      path(
        'M20 69Q18 65 26 57L28 43C30 17 70 17 72 43L74 57Q82 65 80 69Q78 74 73 74H27Q22 74 20 69Z',
        yellow,
      ) +
      line('M39 48Q39 39 46 37', white, 6) +
      line('M26 61H74', '#f88b24', 4),
    5,
  )
}
function flower(c = red) {
  return (
    rep(6, (i) => ball(13 * Math.cos(i * 1.047), 13 * Math.sin(i * 1.047), 10, c)) +
    ball(0, 0, 9, '#ffdf43')
  )
}
function house(c = red, b = false, f = false) {
  return (
    el(50, 94, 49, 6, '#4968472b') +
    shape(
      rect(14, 34, 72, 59, 4, '#fff5d0') +
        rect(40, 61, 21, 32, 4, '#995338') +
        ball(54, 78, 2, yellow) +
        [20, 66].map((x) => rect(x, 60, 14, 17, 2, cyan)).join('') +
        path('M4 40L25 12Q27 9 32 9H69Q72 9 75 12L96 40Q99 47 91 47H9Q1 47 4 40Z', c) +
        line('M17 35L27 21', '#ffffffad', 4),
      3.4,
    ) +
    (b ? g(6, -10, 0.88, bell()) : '') +
    (f ? g(16, 85, 0.44, flower('#ff6ca6')) + g(83, 84, 0.43, flower('#995aea')) : '')
  )
}
const shine = path('M0 -10Q1 -1 9 0Q1 1 0 10Q-1 1 -9 0Q-1 -1 0 -10', white)
const letter = shape(
  rect(5, 18, 90, 66, 9, '#fffaf4') +
    path('M10 76L49 45L90 76', '#ffeace') +
    path('M7 25L43 54Q50 60 57 54L93 25', '#fff') +
    ball(50, 54, 12, red) +
    ball(50, 54, 5, yellow),
  4,
)
const starArt = shape(
  path('M50 8L64 34L94 39L72 61L76 91L50 77L24 91L28 61L6 39L36 34Z', yellow),
  4,
)
const mailbox =
  shape(
    rect(44, 55, 14, 40, 3, '#b46a4f') +
      path('M7 65V34C7 -2 51 -2 51 34V65Z', '#933354') +
      path('M27 7H71Q94 7 94 34V65H51V34Q51 8 27 7Z', '#fe5963') +
      path('M68 42V1H91V17H69', yellow) +
      ball(68, 43, 5, '#ffd38d') +
      line('M57 26V35', '#ffaca9', 4),
    3.5,
  ) + g(-6, 30, 0.65, letter)
const paperMap = shape(
  path('M3 20L32 6L65 18L96 6V79L65 94L32 81L3 94Z', '#f9ffe5') +
    path('M32 6L65 18V94L32 81Z', '#c7ec95') +
    path('M6 38L32 51L65 37L93 24V37L65 50L32 64L6 51Z', '#7bcefa', 'none') +
    path('M59 71Q27 32 43 15C61 -4 90 12 81 36Q74 53 59 71Z', red) +
    ball(60, 29, 9, white),
  3.5,
)
function printer(p = 0) {
  return (
    shape(
      rect(23, 6, 54, 40, 3, p ? white : '#97a7be') +
        rect(4, 29, 92, 47, 9, '#8098c7') +
        rect(4, 29, 92, 28, 8, '#cbdcf9') +
        ball(80, 43, 4, '#42ce91') +
        rect(15, 53, 70, 14, 4, navy) +
        (p === 2 ? rect(22, 60, 56, 36, 3, white) : ''),
      3.6,
    ) + (p === 2 ? g(33, 61, 0.34, starArt) : '')
  )
}
const car = shape(
  path('M7 55L14 27Q15 22 23 22H54Q61 22 66 32L76 49L91 53Q96 55 96 63V75H4V61Z', '#ff674d') +
    path('M19 47L24 31H39V47ZM48 31H56L66 47H48Z', '#bde8ff') +
    ball(25, 76, 13, navy) +
    ball(74, 76, 13, navy) +
    ball(25, 76, 6, white) +
    ball(74, 76, 6, white) +
    ball(88, 61, 4, yellow),
)
const school = shape(
  rect(4, 46, 92, 46, 3, cream) +
    rect(30, 34, 40, 58, 2, yellow) +
    rect(40, 66, 20, 26, 2, '#a0593a') +
    path('M3 46L14 32H86L97 46Z', red) +
    line('M50 24V2', ink, 3) +
    path('M51 2H73L66 8L73 15H51Z', red) +
    path('M19 45L50 18L81 45Z', red) +
    ball(50, 46, 11, white) +
    line('M50 40V46H55', ink, 2.5) +
    rect(11, 56, 12, 19, 2, cyan) +
    rect(77, 56, 12, 19, 2, cyan),
)
const temp = shape(
  path('M37 60V18C37 1 63 1 63 18V60A20 20 0 1 1 37 60Z', white) +
    line('M50 74V37', red, 10) +
    ball(50, 74, 13, red) +
    rep(4, (i) => rect(70, 16 + i * 11, i % 2 ? 6 : 12, 1, 1, navy)),
  4,
)
const bird = shape(
  path('M25 58L1 50L14 74Q44 100 71 73Q91 52 78 31Q56 5 36 34Z', '#2ba8ff') +
    path('M81 35L98 44L81 49Z', gold) +
    ball(65, 36, 4, ink) +
    path('M16 65Q39 31 54 57Q44 81 16 65Z', '#7decff') +
    line('M43 83L39 93M55 82L54 93', ink, 4),
)
const art = (stuff, cl = 'pic') => svg('-9 -9 118 116', stuff, cl)
function roundTree(x, y, s, b = 0) {
  return g(
    x,
    y,
    s,
    el(0, 0, 36, 10, '#266e5929') +
      line('M0 -55L0 -4', '#9a6640', 11) +
      el(0, -62, 34, 45, b ? '#098778' : '#2aa567') +
      el(-4, -71, 30, 37, b ? '#25bf98' : '#6dcc52') +
      el(-9, -88, 15, 9, b ? '#65dca9' : '#aff072') +
      line('M0 -21V-56M0 -38L-12 -49M0 -31L12 -44', '#865b46', 5) +
      (b ? '' : ball(18, -69, 5, red) + ball(-21, -61, 5, red)),
  )
}
function partyNumber(n) {
  const top = shape(rect(25, 4, 50, 43, 10, '#fff4cd') + line('M37 39V46M63 39V46', ink, 4), 3.5)
  const base = shape(
    rect(7, 53, 86, 38, 6, '#f5b56f') +
      rect(7, 70, 86, 9, 3, '#fff5ca') +
      path(
        'M5 53Q5 44 15 44H85Q95 44 95 53V61Q84 76 74 61Q62 76 51 61Q40 76 29 61Q19 76 5 61Z',
        '#ff87b2',
      ) +
      rect(2, 89, 96, 6, 3, cyan),
    3,
  )
  return (
    top +
    base +
    '<text x="50" y="35" font-size="35" text-anchor="middle" font-weight="800" fill="' +
    pink +
    '">' +
    n +
    '</text>' +
    g(9, 28, 0.6, shine.replace(white, gold)) +
    g(88, 12, 0.62, shine.replace(white, blue))
  )
}
function measure(n) {
  return (
    temp.replace('M50 74V37', 'M50 74V' + (n === 12 ? 28 : 40)) +
    shape(rect(1, 7, 37, 32, 8, '#dfedff'), 2.5) +
    '<text x="19" y="31" font-size="25" text-anchor="middle" font-weight="800" fill="' +
    navy +
    '">' +
    n +
    '</text>'
  )
}

const stampOK = (n) => integer(n, 0, 2)
const data = {
  stars: [...initial.stars],
  last: initial.last,
  auto: initial.auto !== false,
  drafts: {},
  // O que a criança escolheu numa rodada e volta na seguinte: o caminho da carta e o carimbo.
  plan: ['R', 'R', 'U'],
  stamp: 0,
}
const goodPlan = (a) => Array.isArray(a) && a.length === 3 && [...a].sort().join('') === 'RRU'
const aparelhos = ['desktop', 'tabletd', 'printer']
function restore() {
  const { plan, stamp } = initial.vila
  if (goodPlan(plan)) data.plan = plan
  if (stampOK(stamp)) data.stamp = stamp
  for (const i of games.keys()) {
    const d = guardado(i, initial.drafts[i])
    if (d) data.drafts[i] = d
  }
}
/** O rascunho deste navegador, se ainda servir. Os antigos vinham sem o `s`. */
function guardado(i, d) {
  if (!integer(d?.r, 0, 2) || d.r > data.stars[i]) return
  const n = d.r
  if (d.s === null) return { r: n, s: null }
  const v = d.s ?? d
  const choices = [
    ['U', 'D', 'L', 'R'],
    n < 2 ? [true, false] : [null, 0, 1, 2],
    ['paper', 'print', 'go', 'stop'],
    [
      ['keyboard', 'screen'],
      ['write', 'app'],
      ['screen', 'keyboard', 'app'],
    ][n],
    i === 4 && n === 2 && v.wrote !== true ? aparelhos : ['mic', 'pen', 'camera'],
    ['years', 'degrees', 'items', ''],
  ][i]
  const limit = [
    n ? 3 : 1,
    n < 2 ? 3 : 2,
    n === 1 ? 3 : 2,
    !n && v.wrote === true ? 2 : 1,
    n === 2 && v.wrote === true ? 2 : 1,
    n === 2 ? 2 : 1,
  ][i]
  const { arr } = v
  if (!Array.isArray(arr) || arr.length > limit || !arr.every((k) => choices.includes(k))) return
  if (((i === 1 && n < 2) || (i === 5 && n === 2)) && arr.length !== limit) return
  return {
    r: n,
    s: {
      arr: [...arr],
      selected:
        i === 5 && n === 2
          ? +(v.selected === 1)
          : (i === 0 || i === 2) && integer(v.selected, 0, arr.length - 1)
            ? v.selected
            : -1,
      target: [2, 5].includes(v.target) ? v.target : -1,
      stamp: stampOK(v.stamp) ? v.stamp : -1,
      wrote: v.wrote === true && (i === 4 ? n === 2 : i === 3 && !n && arr[0] === 'keyboard'),
      helped: v.helped === true,
    },
  }
}
function save() {
  port.postMessage({ type: 'draft', last: data.last, drafts: data.drafts, auto: data.auto })
}

// ── A rodada ──
const temPlano = () => id === 0 || id === 2
const lengthOfPlan = () => (id === 0 ? (r === 0 ? 1 : 3) : r === 1 ? 3 : 2)
/** Onde a carta sai, a casa com sino e a outra casa. */
const pos = () => (r === 0 ? [4, 5, 0] : [6, 5, 2])
/** O que só o teste mostra: por onde a carta andou, o papel na impressora, o passo aceso. */
const parado = () => ({ step: -1, loc: null, trail: [], anda: null, distance: 0, sheet: 0 })
function fresh() {
  const arr =
    id === 0 && r === 2
      ? [...data.plan]
      : id === 1 && r < 2
        ? [true, true, r === 0]
        : id === 2 && r === 2
          ? ['go', 'print']
          : id === 5 && r === 2
            ? ['', '']
            : []
  return {
    arr,
    stamp: -1,
    selected: id === 5 && r === 2 ? 0 : -1,
    target: -1,
    wrote: false,
    ...parado(),
  }
}
function ready() {
  const { arr, selected, target, stamp, wrote } = s
  if (temPlano())
    return arr.length === lengthOfPlan() && (id !== 0 || r !== 2 || target >= 0) && selected < 0
  if (id === 3 && r === 1 && arr[0] === 'app') return stampOK(stamp)
  if (id === 1)
    return r === 2 ? arr[0] != null && arr[1] != null : !(arr[0] && arr[1] && arr[2] === (r === 0))
  if (id === 5 && r === 2) return arr.every(Boolean)
  return arr.length === (wrote ? 2 : 1)
}
/** O que falta fazer antes de testar ou conferir. */
function falta() {
  const { arr, selected } = s
  if (temPlano()) {
    if (selected >= 0) return msg.swap
    if (arr.length < lengthOfPlan())
      return id ? 'Falta colocar um comando no plano.' : 'Falta colocar uma seta no plano.'
    return msg.target
  }
  if (id === 1)
    return r < 2
      ? 'Falta desligar um detalhe do mapa.'
      : arr[0] == null
        ? 'Falta tocar em uma casa do mapa um.'
        : 'Falta tocar em uma casa do mapa dois.'
  if (id === 3) {
    if (r === 1)
      return arr[0] === 'app' ? 'Falta escolher um carimbo.' : 'Falta escolher um programa.'
    if (r === 2) return 'Falta escolher o que trocar.'
    return s.wrote ? 'Falta tocar na peça onde dá para ler Oi!' : 'Falta tocar em uma das peças.'
  }
  if (id === 4)
    return r === 2 && !s.wrote
      ? 'Falta escolher o aparelho.'
      : r < 2
        ? 'Falta escolher uma ferramenta do tablet.'
        : arr.length
          ? msg.pairFirst
          : 'Falta escolher os dois registros.'
  return r < 2
    ? 'Falta escolher a legenda do cartão.'
    : arr[0]
      ? 'Falta escolher a legenda do cartão da festa.'
      : 'Falta escolher a legenda do cartão do termômetro.'
}

// ── As peças ──
const symbols = {
  L: 'arrow-big-left',
  R: 'arrow-big-right',
  U: 'arrow-big-up',
  D: 'arrow-big-down',
  stop: 'circle-stop',
  print: 'printer',
  paper: 'file-plus-2',
  paint: 'paint-bucket',
  flower: 'flower-2',
  bell: 'bell',
  app: 'paintbrush',
  keyboard: 'keyboard',
  screen: 'monitor',
  write: 'pencil',
  camera: 'camera',
  mic: 'mic',
  pen: 'pencil',
  years: 'cake',
  degrees: 'thermometer',
  items: 'book',
}
const legendas = { years: 'anos', degrees: '°C', items: 'livros' }
const detalhes = ['bell', 'paint', 'flower']
const ico = (k) => (k === 'go' ? art(car) : icon(symbols[k]))
const carta = (cls, html, nome) =>
  '<div class="' +
  cls +
  '"' +
  (nome ? ' role="group" aria-label="' + nome + '"' : '') +
  '>' +
  html +
  '</div>'
const options = (keys) =>
  '<div class="choices">' +
  keys
    .map((k) => {
      const on =
        id === 1
          ? s.arr[detalhes.indexOf(k)]
          : id === 5 && r === 2
            ? s.arr[s.selected] === k
            : id > 2 && s.arr.includes(k)
      const dentro =
        ico(k) +
        '<span>' +
        (legendas[k] ?? words[k]) +
        '</span>' +
        (id === 1 ? '<i class="olho">' + icon(on ? 'eye' : 'eye-off') + '</i>' : '')
      return temPlano()
        ? btn('pick:' + k, words[k], dentro, 'pickable')
        : choice('pick:' + k, words[k], on, 'pickable', false, dentro)
    })
    .join('') +
  '</div>'
const plano = () =>
  '<div class="alto-do-plano"><b class="cap">Meu plano</b>' +
  tool('back', 'Desfazer', 'undo-2', 'step', !!s.won || !passos.length) +
  '</div><div class="slots">' +
  rep(lengthOfPlan(), (i) => {
    const k = s.arr[i]
    return btn(
      'edit:' + i,
      'Passo ' + (i + 1) + (k ? ', ' + words[k] + ', trocar' : ', vazio'),
      k
        ? '<b>' + (i + 1) + '</b>' + ico(k) + (id === 2 ? '<span>' + words[k] + '</span>' : '')
        : i + 1,
      'slot ' +
        (k ? 'filled' : 'empty') +
        (s.selected === i ? ' escolhido' : '') +
        (s.step === i ? ' aceso' : '') +
        (bad === 'edit:' + i ? ' bad' : ''),
      !k,
    )
  }) +
  '</div>' +
  options(
    id === 0
      ? ['L', 'U', 'D', 'R']
      : r === 0
        ? ['print', 'paper', 'go']
        : r === 1
          ? ['go', 'print', 'stop']
          : ['paper', 'go', 'print'],
  )
function street() {
  const [start, goal, other] = pos(),
    loc = s.loc ?? start
  const quadro = rep(9, (i) => {
    const home = i === goal || i === other
    const dentro = home
      ? art(house(r === 2 ? (i === goal ? blue : violet) : red, i === goal, true))
      : i === 0 || (i === 8 && r === 0)
        ? art(roundTree(50, 96, 0.88, 1))
        : i === 7 && r === 0
          ? art(bush(50, 68, 1.4))
          : (s.trail.includes(i) ? '<i class="rastro"></i>' : '') +
            (r === 0 && i === start && !s.arr.length
              ? '<i class="aponta">' + icon('arrow-right') + '</i>'
              : '')
    return home && r === 2 && !s.won
      ? choice(
          'home:' + i,
          i === goal ? 'Casa com sino' : 'Casa sem sino',
          s.target === i,
          'tile desenho',
          false,
          dentro,
        )
      : '<div class="tile' + (s.target === i ? ' on' : '') + '">' + dentro + '</div>'
  })
  return carta(
    'street',
    quadro +
      '<div class="post' +
      (s.anda ? ' anda' : '') +
      (s.won ? ' chegou' : '') +
      '" style="--x:' +
      (loc % 3) +
      ';--y:' +
      Math.floor(loc / 3) +
      (s.anda ? ';--dx:' + s.anda[0] + ';--dy:' + s.anda[1] : '') +
      '">' +
      art(letter) +
      '</div>',
    'Rua com três linhas e três colunas. Carta na linha ' +
      (Math.floor(loc / 3) + 1) +
      ', coluna ' +
      ((loc % 3) + 1) +
      '. Sino na segunda linha, terceira coluna.',
  )
}
const names = ['da esquerda', 'do meio', 'da direita']
function models() {
  const one = (i, flags, goal, nome, live) =>
    carta(
      'model',
      '<b class="cap">' +
        nome +
        '</b><div class="houses">' +
        rep(3, (j) => {
          const dentro = art(
            house(flags[1] ? [red, blue, red][j] : '#c6d1dd', flags[0] && j === goal, flags[2]),
          )
          return live && !s.won
            ? choice(
                'model:' + i + ':' + j,
                'Mapa ' + (i + 1) + ', casa ' + names[j] + (j === goal ? ' com sino' : ''),
                s.arr[i] === j,
                'casa desenho',
                false,
                dentro,
              )
            : '<div class="casa' + (live && s.arr[i] === j ? ' on' : '') + '">' + dentro + '</div>'
        }) +
        '</div>',
      nome,
    )
  return r === 2
    ? one(0, [1, 1, 0], 2, 'Mapa 1', true) + one(1, [1, 0, 0], 2, 'Mapa 2', true)
    : one(0, [1, 1, 1], 0, 'A rua', false) + one(1, s.arr, 0, 'Meu mapa', false)
}
function machine() {
  const { distance, sheet } = s
  if (r === 1)
    return (
      '<b class="cap">Carrinho</b><div class="track" role="img" aria-label="Carrinho na posição ' +
      (distance + 1) +
      ' de quatro. Bandeira na terceira posição.">' +
      rep(4, (i) => '<div>' + (i === 2 ? icon('flag') : '') + '</div>') +
      '<i class="carro' +
      (s.anda ? ' anda' : '') +
      '" style="--at:' +
      distance +
      '">' +
      art(car) +
      '</i></div>'
    )
  return (
    '<b class="cap">Impressora</b>' +
    art(printer(sheet)) +
    '<span class="note" role="status">' +
    icon(['file-plus-2', 'file-text', 'star'][sheet]) +
    [msg.noSheet, msg.loading, msg.printed][sheet] +
    '</span>'
  )
}
const stampArt = (n) => [house(violet, true, true), bird, starArt][n]
const teclas = [...'QWERTYUIOPASDFGHJKLÇZXCVBNM,.!']
const rachadura = svg(
  '0 0 200 100',
  line('M81 0L65 33L102 50L43 71L31 100M200 28L150 46L102 50L125 78L111 100M0 13L65 33', ink, 4) +
    line(
      'M81 0L65 33L102 50L43 71L31 100M200 28L150 46L102 50L125 78L111 100M0 13L65 33',
      white,
      2,
    ),
  'crack',
)
function desk() {
  const k = s.arr[0],
    escolhida = s.wrote ? s.arr[1] : k,
    desenhando = r === 1 && k === 'app',
    seal = r === 2 ? data.stamp : s.stamp
  const pincel = '<span class="blank">' + icon('paintbrush') + '</span>'
  const display =
    r === 2 && k === 'app'
      ? pincel
      : r === 0 || (r === 1 && !desenhando)
        ? '<span class="docText">' +
          ((k === 'keyboard' && r === 0) || r === 1 ? 'Oi!' : '') +
          '<i></i></span>'
        : seal >= 0
          ? art(stampArt(seal))
          : pincel
  const nome =
    r === 2 && k !== 'screen'
      ? 'Tela rachada'
      : r === 0 && k !== 'keyboard'
        ? 'Área de texto'
        : desenhando || r === 2
          ? stampNames[seal] || 'Escolha um carimbo'
          : 'Oi!'
  const palette =
    '<div class="choices">' +
    stampNames
      .map((name, i) =>
        choice('stamp:' + i, name, i === s.stamp, 'pickable stampTap', false, art(stampArt(i))),
      )
      .join('') +
    '</div>'
  const parte = (part, inside) =>
    r
      ? '<div class="' + part + '">' + inside + '</div>'
      : btn(
          'pick:' + part,
          words[part],
          inside,
          part +
            ' desenho' +
            (escolhida === part ? ' escolhida' : '') +
            (bad === part ? ' bad' : ''),
          false,
          'aria-pressed="' + (escolhida === part) + '"',
        )
  return (
    parte(
      'screen',
      '<div class="canvas" role="img" aria-label="' +
        nome +
        '">' +
        display +
        '</div>' +
        (r === 1 ? (desenhando ? palette : options(['write', 'app'])) : '') +
        (r === 2 && k !== 'screen' ? rachadura : ''),
    ) +
    '<div class="stand"></div>' +
    parte(
      'keyboard',
      teclas
        .map(
          (a) =>
            '<i class="' +
            (k !== 'keyboard'
              ? ''
              : r === 0 && 'OI!'.includes(a)
                ? 'aceso'
                : r === 2
                  ? 'nova'
                  : '') +
            '">' +
            a +
            '</i>',
        )
        .join(''),
    )
  )
}
function landscape(park, still = false) {
  const things = park
    ? roundTree(67, 189, 1.43) +
      roundTree(352, 163, 1.3, 1) +
      line('M350 155Q280 146 190 135', '#96513b', 13) +
      g(149, 43, 1.05, bird) +
      (still ? '' : g(261, 55, 2.3, line('M0 2q7 7 0 13M5 -2q11 11 0 21', navy, 2)))
    : g(24, 47, 1.36, school) +
      rep(5, (i) =>
        g(
          183 + i * 44,
          134 + (i % 2) * 26,
          0.9,
          line('M0 4V44', '#008655', 6) + flower([red, '#8c46de', '#fc5495', white, red][i]),
        ),
      )
  return svg(
    '0 0 400 206',
    rect(0, 0, 400, 206, 0, '#a7e3ff') +
      clouds(13, 45, 0.9) +
      clouds(274, 55, 0.7) +
      path('M0 125Q140 100 400 130V206H0Z', '#97df76') +
      things,
    'land',
  )
}
const computador =
  rect(8, 8, 84, 58, 6, ink) +
  rect(14, 14, 72, 46, 3, '#cbe9fd') +
  rect(43, 66, 14, 12, 1, '#7a8fb8') +
  rect(22, 78, 56, 12, 4, ink)
const tabletArt =
  rect(20, 2, 60, 96, 9, ink) + rect(26, 10, 48, 76, 4, '#cbe9fd') + ball(50, 92, 3, white)
const registros = {
  mic: ['Ouvir gravação', () => icon('volume-2') + icon('audio-lines')],
  camera: ['Ver foto', () => landscape(r > 0, true)],
  pen: ['Ver anotação', () => icon('pencil') + 'ABC'],
}
const devices = () =>
  '<div class="cards">' +
  aparelhos
    .map((k) =>
      choice(
        'pick:' + k,
        words[k],
        s.arr[0] === k,
        'cartao',
        false,
        '<span>' +
          words[k] +
          '</span>' +
          art(k === 'desktop' ? computador : k === 'printer' ? printer(0) : tabletArt),
      ),
    )
    .join('') +
  '</div>'
const tablet = () =>
  '<div class="tablet"><div class="lens" role="img" aria-label="' +
  (r > 0
    ? 'Pássaro azul cantando na praça'
    : 'Flores vermelhas, roxas, rosas e brancas na escola') +
  '">' +
  landscape(r > 0) +
  '<div class="tocando">' +
  icon('audio-lines') +
  (r === 0 ? msg.soundSchool : msg.soundPark) +
  '</div></div><div class="record">' +
  rep(r === 2 ? 2 : 1, (i) => {
    const [nome, desenho] = registros[s.arr[i]] ?? []
    // O registro pode ser visto de novo a qualquer hora, até depois do acerto.
    return nome
      ? btn('review:' + s.arr[i], nome, desenho(), 'mini desenho source')
      : '<span class="mini vazio">' + icon('image') + '</span>'
  }) +
  '</div></div>'
const labels = () =>
  '<div class="cards">' +
  rep(r === 2 ? 2 : 1, (i) => {
    const hot = r === 1 || (r === 2 && i === 0),
      a = s.arr[i],
      n = r === 2 ? 12 : 8
    const dentro =
      '<span>' +
      (hot ? 'Termômetro' : 'Festa da Debinha') +
      '</span>' +
      art(hot ? measure(n) : partyNumber(n)) +
      '<b class="unit">' +
      n +
      ' <i class="' +
      (a ? '' : 'vazio') +
      '">' +
      (a ? legendas[a] : '?') +
      '</i></b>'
    const nome =
      (hot ? 'Termômetro' : 'Bolo') +
      (r === 2 ? ', doze ' : ', oito ') +
      (words[a] || 'sem legenda')
    return r === 2
      ? choice('unit:' + i, nome, !s.won && s.selected === i, 'cartao', false, dentro)
      : carta('cartao', dentro, nome)
  }) +
  '</div>'
function scene() {
  const mesa = (html) => '<div class="board">' + html + '</div>'
  const lado = (html) => '<div class="controls">' + html + '</div>'
  if (id === 0) return mesa(street()) + lado(plano())
  if (id === 1) return mesa(models()) + (r === 2 ? '' : lado(options(detalhes)))
  if (id === 2) return mesa(machine()) + lado(plano())
  if (id === 3) return mesa(desk()) + (r === 2 ? lado(options(['app', 'keyboard', 'screen'])) : '')
  if (id === 4)
    return r === 2 && !s.wrote
      ? mesa(devices())
      : mesa(tablet()) +
          lado(options(r === 0 ? ['mic', 'camera', 'pen'] : ['camera', 'pen', 'mic']))
  return (
    mesa(labels()) +
    lado(
      options(
        r === 0
          ? ['degrees', 'years', 'items']
          : r === 1
            ? ['items', 'years', 'degrees']
            : ['years', 'degrees'],
      ),
    )
  )
}

// ── O som ──
let audio, tocando, relogio
/** O canto ou o sinal que o tablet gravou; sem `gravado`, a festa do acerto. */
function chirp(gravado = false) {
  clearTimeout(relogio)
  if (gravado) {
    const aparelho = palco.querySelector('.tablet')
    aparelho?.classList.add('ouvindo')
    relogio = setTimeout(() => aparelho?.classList.remove('ouvindo'), 1250)
  }
  // Sem som no aparelho, o desenho conta a mesma coisa.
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
    const notas = !gravado
      ? [587, 784, 988]
      : r === 0
        ? [659, 659, 494, 494]
        : [1660, 2520, 1450, 2010, 1600]
    notas.forEach((v, i) => {
      const u = t + i * 0.145
      o.frequency.setValueAtTime(v, u)
      o.frequency.linearRampToValueAtTime(v * (gravado && r ? 1.24 : 1), u + 0.11)
      volume.gain.setTargetAtTime(0.06, u, 0.009)
      volume.gain.setTargetAtTime(0, u + 0.08, 0.017)
    })
    o.start()
    o.stop(t + 1)
  } catch {}
}

// ── O jogo ──
function move(k, a, b) {
  const A = s.arr
  const espera = (t) => {
    tell(t)
    return true
  }
  if (k === 'pick' && temPlano() && s.selected < 0 && A.length >= lengthOfPlan())
    return espera(msg.slot)
  if (k === 'pick' && id === 4 && s.wrote && A.length === 2 && !A.includes(a))
    return espera(msg.room)
  Object.assign(s, parado())
  if (k === 'edit') {
    s.selected = s.selected === a ? -1 : a
    if (s.selected >= 0) say = msg.swap
  }
  if (k === 'home') {
    s.target = a
    if (ready()) say = msg.ready
  }
  if (k === 'model') {
    A[a] = b
    say = ready() ? msg.correct : msg.other
  }
  if (k === 'unit') {
    s.selected = a
    say = msg.fill
  }
  if (k === 'stamp') {
    s.stamp = a
    say = msg.stampOk
  }
  if (k !== 'pick') return
  if (temPlano()) {
    if (s.selected >= 0) {
      A[s.selected] = a
      s.selected = -1
    } else A.push(a)
    if (ready()) say = msg.ready
    else if (id === 0 && r === 2 && s.target < 0) say = msg.target
  } else if (id === 1) {
    const i = detalhes.indexOf(a)
    A[i] = !A[i]
  } else if (id === 4 && (r < 2 || s.wrote)) {
    const tirou = A.includes(a)
    if (tirou) A.splice(A.indexOf(a), 1)
    else {
      if (r !== 2) A.length = 0
      A.push(a)
    }
    if (r === 2 && A.length === 1) say = msg.pairFirst
    if (a === 'mic' && !tirou) {
      persist()
      render()
      chirp(true)
      return true
    }
  } else if (id === 5 && r === 2) {
    A[s.selected] = a
    if (A[1 - s.selected]) say = msg.readyTwo
    else {
      s.selected = 1 - s.selected
      say = msg.otherTag
    }
  } else {
    s.arr = s.wrote ? [A[0], a] : [a]
    if (id === 3 && r === 1 && a === 'app') say = msg.stamp
  }
}
/** A primeira das duas perguntas da rodada está certa: vem a segunda. */
function segunda(t, arr) {
  s.wrote = true
  s.arr = arr
  persist()
  tell(t, 'yes')
}
const conferir = (certo, t, k) => (certo ? win() : fail(t, k))
function check() {
  const A = s.arr,
    [k] = A
  if (id === 1) {
    if (r === 2) return conferir(A[0] === 2 && A[1] === 2, msg.both)
    if (!A[0]) return fail(msg.nobell, 'pick:bell')
    if (r === 0 && !A[1]) return fail(msg.first, 'pick:paint')
    if (A[2]) return fail(msg.extra, 'pick:flower')
    return conferir(r === 0 || !A[1], msg.extra, 'pick:paint')
  }
  if (id === 3) {
    if (r)
      return conferir(
        k === ['', 'app', 'screen'][r],
        r === 1 ? msg.soft : k === 'keyboard' ? msg.wrongKeyboard : msg.wrongScreen,
        'pick:' + k,
      )
    if (s.wrote) return conferir(A[1] === 'screen', msg.whereWrong, A[1])
    return k === 'keyboard' ? segunda(msg.where, A) : fail(msg.type, k)
  }
  if (id === 4) {
    if (r === 2 && !s.wrote)
      return k === 'tabletd' ? segunda(msg.registros, []) : fail(msg[k], 'pick:' + k)
    if (r === 2) return conferir(A.includes('camera') && A.includes('mic'), msg.pair)
    return conferir(k === ['camera', 'mic'][r], [msg.pic, msg.song][r], 'pick:' + k)
  }
  if (id === 5) {
    if (r < 2) return conferir(k === ['years', 'degrees'][r], [msg.cake, msg.temp][r], 'pick:' + k)
    s.selected = k !== 'degrees' ? 0 : A[1] !== 'years' ? 1 : -1
    return conferir(s.selected < 0, [msg.ageUnit, msg.rightUnit][s.selected], 'unit:' + s.selected)
  }
  if (id === 0 && r === 2 && s.target !== pos()[1]) return fail(msg.wrong, 'home:' + s.target)
  const quadros = testar(A)
  const { erro, marca } = quadros.at(-1)
  Object.assign(s, parado(), { loc: pos()[0] })
  // O último quadro fica um instante na tela antes da resposta.
  return animate(
    (i) => i < quadros.length && Object.assign(s, quadros[i].s),
    quadros.length + 1,
    () => {
      s.step = -1
      s.anda = null
      conferir(!erro, erro, marca)
    },
    560,
  )
}
/** O que acontece a cada passo do plano, até o fim ou até o passo que não dá certo. */
function testar(A) {
  const quadros = []
  let loc = pos()[0],
    trail = [],
    distance = 0,
    sheet = 0
  for (const [i, a] of A.entries()) {
    let erro = '',
      anda = null,
      chegou = true
    if (id === 0) {
      const next = loc + { L: -1, R: 1, U: -3, D: 3 }[a]
      if (next < 0 || next > 8 || Math.abs((next % 3) - (loc % 3)) > 1) erro = msg.edge
      else {
        anda = [(loc % 3) - (next % 3), Math.floor(loc / 3) - Math.floor(next / 3)]
        trail = [...trail, loc]
        loc = next
      }
      chegou = i < A.length - 1 || loc === pos()[1]
      if (!erro && !chegou) erro = msg.miss
    } else if (r === 1) {
      if (a === 'go') {
        distance++
        anda = [-1, 0]
        if (distance > 2) erro = msg.late
      } else if (a !== 'stop') erro = msg.printer
      else if (distance !== 2) erro = msg.early
    } else if (a === 'paper') {
      if (sheet) erro = msg.full
      sheet = 1
    } else if (a === 'print') {
      if (sheet) sheet = 2
      else erro = msg.empty
    } else erro = msg.truck
    quadros.push({
      s: { step: i, loc, trail, anda, distance, sheet },
      erro,
      marca: chegou ? 'edit:' + i : '',
    })
    if (erro) break
  }
  return quadros
}
// O núcleo valida a rota, a ordem ou a escolha concreta, inclusive nos planos alternativos.
function answer(game, round, { arr, stamp }) {
  if (game === 0) return arr.map((dir) => ({ U: 'N', R: 'E', D: 'S', L: 'W' })[dir])
  if (game === 1)
    return round === 2 ? 'houses-' + arr.join('-') : 'layers-' + arr.map(Number).join('')
  if (game === 2) return round === 1 ? arr.map((cmd, i) => (cmd === 'go' ? 'go-' + i : cmd)) : arr
  if (game === 3 && round === 1) {
    const choices = ['house', 'bird', 'star']
    return [choices[stamp], ...choices.filter((_, i) => i !== stamp), 'stamp']
  }
  if (game === 4 && round === 2) return ['tablet', ...[...arr].sort()].join('-')
  if (game === 5 && round === 2) return arr.join('-')
  return arr[0]
}

// O que este nível tem de seu na tela comum (`computacao-comum/tela.js`).
const premio = () => [mailbox, paperMap, printer(2), stampArt(data.stamp), bird, temp][id]
/** O recado do fim: o prêmio, a pergunta para conversar e a festa das dezoito estrelas. */
const conquista = () => [...missions[id], ...(data.stars.every((n) => n === 3) ? [done] : [])]
let registro = 'camera'
Object.assign(nivel, {
  lugar: () => ['praca', 'praca', 'oficina', 'sala', 'praca', 'sala'][id],
  acao: () =>
    temPlano() ? { nome: words.test, icone: 'play' } : { nome: words.check, icone: 'check' },
  // "Escreva na tela" pergunta uma coisa por vez: onde se escreve e, depois, onde aparece.
  // O passeio na praça também: primeiro o aparelho e, depois, os registros.
  pergunta: () =>
    s.wrote ? [fala.feita(row()[1]), id === 4 ? msg.registros : msg.where] : row()[1],
  dica: () =>
    id === 3 && r === 1 && s.arr[0] === 'app'
      ? msg.stampHint
      : s.selected >= 0 && temPlano()
        ? msg.same
        : s.wrote
          ? id === 4
            ? msg.registrosHint
            : msg.whereHint
          : row()[2],
  acerto: () =>
    id === 0 && r === 2 && s.arr.join('') !== data.plan.join('') ? msg.alternate : row()[3],
  testando: () => (id === 0 ? msg.testRoute : msg.testMachine),
  tocou: (k, a) => (k === 'stamp' ? stampNames[a] : k === 'pick' && words[a]),
  aoAbrir() {
    Object.assign(s, parado())
    if (say !== row()[1]) return
    if (s.selected >= 0 && temPlano()) say = msg.swap
    else if (id === 3 && r === 1 && s.arr[0] === 'app') say = s.stamp < 0 ? msg.stamp : msg.stampOk
  },
  aoGanhar({ vila } = {}) {
    s.selected = -1
    if (id === 0 && r === 1) data.plan = goodPlan(vila?.plan) ? vila.plan : [...s.arr]
    if (id === 3 && r === 1) data.stamp = stampOK(vila?.stamp) ? vila.stamp : s.stamp
    chirp()
  },
  comando(k, a) {
    if (k !== 'review') return false
    if (a === 'mic') chirp(true)
    else {
      registro = a
      show('registro')
    }
    return true
  },
  foco: (antes) => (antes === 'pick:app' && id === 3 && r === 1 ? '.stampTap' : null),
  festa: conquista,
  carta() {
    const [titulo, ...textos] = conquista()
    return [
      { cru: '<div class="do-jogo premio">' + art(premio()) + '</div>' },
      { titulo },
      ...textos.map((texto) => ({ texto })),
    ]
  },
  paraPerguntar: (i) => missions[i][1],
  adulto: {
    ...nivel.adulto,
    ajuda:
      'Antes de testar, convide a criança a apontar o que vai acontecer. Depois, peça que mostre uma mudança. Vale responder com gestos, fala ou desenho.',
    guarda: 'As jogadas em andamento',
    bncc: false,
    notas: [
      ...(initial.narracao
        ? ['O botão Ouvir continua disponível com a narração automática desligada.']
        : []),
      'EF02CO02 aparece aqui como introdução às sequências. A repetição contada fica para o intermediário.',
      'O tablet é uma simulação, sem acesso à câmera ou ao microfone.',
    ],
  },
})
Object.assign(janelas, {
  registro: () => ({
    largura: 'comum',
    titulo: registro === 'pen' ? 'Anotação' : 'Foto',
    cru: registro === 'pen' ? '<b class="anotado">ABC</b>' : landscape(r > 0, true),
  }),
})
// Pelo teclado, a seta do teclado põe a seta no plano.
document.addEventListener('keydown', (e) => {
  if (id !== 0 || modal.open || busy || pending || fim || s.won || !/^Arrow/.test(e.key)) return
  e.preventDefault()
  act('pick:' + e.key[5])
})

comecar()
