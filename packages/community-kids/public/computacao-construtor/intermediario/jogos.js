// Oficina da Feira · Construtor · Intermediário
const { games, asks, msg } = roteiro
for (const [i, game] of games.entries()) game.ask = asks[i]
const svg = (v, stuff, cl = '') =>
  '<svg aria-hidden="true" viewBox="' +
  v +
  '" class="' +
  cl +
  '" xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round">' +
  stuff +
  '</svg>'
const g = (x, y, s, body, extra = '') =>
  '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ') ' + extra + '">' + body + '</g>'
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
const shape = (v, w = 3, c = '#153461') =>
  '<g stroke="' + c + '" stroke-width="' + w + '">' + v + '</g>'
const pic = (v, c = 'pic') => svg('-6 -6 112 112', v, c)
const fruit =
  shape(
    path(
      'M51 31 Q20 10 13 42 C7 65 30 99 48 87 Q55 84 62 88 C82 93 100 53 85 35 Q74 19 51 31Z',
      '#ff5262',
    ) +
      path('M49 27Q45 2 79 6Q75 28 49 27', '#63d795') +
      line('M50 32L41 14', ink, 5),
    4,
  ) + line('M25 53Q22 45 32 40', white, 7)
const flower = shape(
  rep(6, (i) =>
    ball(
      50 + 28 * Math.cos((i * Math.PI) / 3),
      48 + 28 * Math.sin((i * Math.PI) / 3),
      17,
      '#ff9dd6',
    ),
  ) + ball(50, 48, 19, yellow),
)
const lens =
  shape(
    rect(33, 9, 34, 21, 5, '#3893fa') +
      rect(12, 18, 14, 12, 3, red) +
      rect(4, 24, 92, 61, 10, yellow) +
      rect(4, 41, 92, 28, 2, '#ffa921') +
      ball(54, 55, 26, '#f7ffff') +
      ball(54, 55, 19, '#366bcc') +
      ball(54, 55, 12, navy) +
      rect(76, 30, 12, 6, 2, white),
    3.7,
  ) +
  ball(48, 49, 6, white) +
  ball(61, 61, 3, '#66f3ec')
const paisagem =
  rect(0, 0, 100, 72, 4, '#93e8ff') +
  ball(78, 17, 11, '#fff282') +
  path('M0 57L28 14L66 72H0Z', '#469bd7') +
  path('M25 72L59 27L100 67V72Z', '#308d92') +
  path('M0 55Q43 34 100 57V72H0Z', '#58c784')
const screen =
  shape(
    rect(43, 66, 14, 24, 2, '#86b1fc') +
      rect(27, 86, 46, 7, 3, '#b5d3fc') +
      rect(3, 9, 94, 66, 7, '#1d57aa') +
      rect(9, 15, 82, 49, 3, white),
    3.6,
  ) +
  g(11.5, 16, 0.765, paisagem) +
  ball(50, 69, 2.7, '#9fffbc')
const chip = shape(
  rep(
    5,
    (i) => rect(18 + i * 14, 5, 7, 90, 2, '#ffbd55') + rect(5, 18 + i * 14, 90, 7, 2, '#ffbd55'),
  ) +
    rect(13, 13, 74, 74, 7, '#11b7a7') +
    rect(24, 24, 52, 52, 5, '#168079') +
    path('M52 28L32 53H48L44 72L68 45H53Z', yellow),
  3.2,
)
const disk = shape(
  rect(12, 7, 76, 86, 8, '#5792f9') +
    rect(22, 7, 51, 30, 2, '#e7f4ff') +
    rect(48, 8, 13, 21, 1, navy) +
    rect(24, 49, 52, 44, 3, white) +
    line('M32 61h35M32 72h27', blue, 4),
  3.8,
)
const caderneta =
  shape(
    rect(12, 9, 75, 86, 8, '#9974ff') +
      rect(18, 4, 70, 83, 6, white) +
      rep(5, (i) => line('M9 ' + (14 + i * 15) + 'h15', navy, 4)) +
      rect(32, 15, 45, 31, 3, '#a4e9ff') +
      line('M34 57h40M34 68h30', '#9566ef', 4),
  ) + g(34, 16, 0.41, paisagem)
const parcel = (heavy, open) =>
  shape(
    path('M12 32L50 15L88 32V79L50 96L12 79Z', heavy ? '#b59aef' : '#ffc45e') +
      path('M50 50L88 32V79L50 96Z', heavy ? '#8f6fc9' : '#f09935') +
      path('M12 32L50 15L88 32L50 50Z', open ? '#955333' : heavy ? '#e5d6ff' : '#ffe1a3') +
      (open
        ? path('M12 32L2 12L40 0L50 15L88 32L98 14L60 0L50 15Z', heavy ? '#b59aef' : '#ffb236') +
          path('M12 32L50 50L34 63L0 46Z M50 50L88 32L100 49L66 65Z', heavy ? '#d5bafa' : '#ffd577')
        : path('M26 26L39 20L75 38V56L64 61V44Z', '#fff2c3')) +
      rect(19, open ? 65 : 54, 21, 13, 2, white),
    3,
  )
const printer =
  shape(
    rect(20, 4, 60, 48, 3, white) +
      line('M30 16H68 M30 26H56', '#5387d6', 4) +
      rect(4, 33, 92, 46, 10, '#599fff') +
      rect(15, 55, 70, 12, 3, navy) +
      ball(82, 44, 4, '#4dffa4') +
      path('M24 61H76L83 95H17Z', white),
    3.5,
  ) + line('M31 72H64M29 82H55', '#3578d7', 4)
const ticket = shape(
  path('M6 21H94V38Q72 50 94 62V79H6V62Q28 50 6 38Z', '#ffc239') +
    path('M50 31L56 44L70 46L59 56L62 69L50 62L38 69L41 55L30 46L44 44Z', white),
  4,
)
const band =
  shape(
    path('M6 41C6 8 94 8 94 41V65C94 94 6 94 6 65Z', '#3bc8ad') +
      el(50, 39, 44, 20, '#99f1d7') +
      el(50, 43, 31, 12, white) +
      rect(37, 51, 26, 32, 6, '#ff9fa4'),
    4,
  ) + ball(50, 67, 5, white)
const noteArt = shape(
  path('M38 70V20L87 8V62H77V29L48 37V70Z', '#9c81ff') +
    el(31, 75, 17, 14, '#ac92ff') +
    el(70, 64, 17, 14, '#f888bc'),
  4,
)
const paint = shape(
  path('M53 94C-8 94 -9 7 48 5C94 3 109 51 81 57C53 56 92 92 53 94Z', '#ffe2a4') +
    ball(52, 70, 8, white) +
    ball(21, 45, 8, '#ff7184') +
    ball(39, 24, 8, '#f5b500') +
    ball(62, 24, 8, '#36d39a') +
    ball(80, 41, 8, '#3987fc'),
  3,
)
const emblem = shape(path('M50 3L64 34L98 38L72 61L80 95L50 77L20 95L28 61L2 38L36 34Z', yellow), 4)
const cloud =
  shape(path('M21 79C-4 77 -4 39 21 39C25 4 73 1 78 39C106 40 103 79 80 79Z', '#85d9ff'), 4) +
  line('M50 68V35M36 49L50 35L64 49', white, 7)
const poster = (v) =>
  shape(rect(13, 3, 74, 94, 6, '#fff6d8'), 3) +
  g(23, 25, 0.55, flower) +
  line('M25 16H73M30 85H70', blue, 5) +
  (v === 2 ? g(56, 48, 0.39, emblem) : '')
const bells = shape(
  ball(50, 80, 10, '#ff9442') +
    ball(50, 18, 8, '#ffb650') +
    path('M15 76 Q13 71 21 64 Q27 60 27 41 A23 23 0 0 1 73 41 Q73 60 79 64 Q87 71 85 76Z', yellow) +
    line('M39 42 Q39 34 47 31', white, 5) +
    line('M13 30 Q8 38 10 48 M87 30 Q92 38 90 48', blue, 4),
  4,
)

// Os rascunhos ficam no aparelho.
const data = {
  stars: [...initial.stars],
  last: initial.last,
  drafts: {},
  auto: initial.auto,
  /** A ficha do mural já foi publicada: dá para baixar de novo pela janela do adulto. */
  manual: initial.stars[6] === 3,
}
/** Põe de volta os rascunhos que ainda servem para a rodada deles. */
function restore() {
  for (const i of games.keys()) {
    const salvo = initial.drafts[i]
    if (!salvo || !integer(salvo.r, 0, Math.min(2, data.stars[i]))) continue
    id = i
    r = salvo.r
    const estado = conferido(salvo.s)
    if (estado) data.drafts[i] = { r, s: estado }
  }
  id = -1
}
function conferido(d) {
  if (!d || typeof d !== 'object') return
  const v = fresh()
  for (const key of ['cut', 'opened', 'tested', 'net', 'access', 'copy', 'paper', 'helped'])
    v[key] = d[key] === true
  for (const [key, min, max] of [
    ['focus', -1, id === 9 ? (r ? 2 : 1) : id === 2 ? 3 : 8],
    ['media', -1, 3],
    ['left', 0, 2],
    ['remote', 0, 2],
    ['guess', -1, 3],
  ]) {
    if (!integer(d[key], min, max)) return
    v[key] = d[key]
  }
  const listMax = id === 8 && r === 1 ? 2 : 3
  for (const [key, n, max] of [
    ['sel', 4, 3],
    ['list', listMax, listMax - 1],
    ['order', v.order.length, 3],
  ]) {
    const xs = d[key]
    if (
      !Array.isArray(xs) ||
      xs.length > n ||
      !xs.every((x) => integer(x, 0, max)) ||
      new Set(xs).size !== xs.length
    )
      return
    if (key === 'order' && (xs.length !== n || xs.some((x) => !v.order.includes(x)))) return
    v[key] = xs.slice()
  }
  const lista = (xs, n, serve) => Array.isArray(xs) && xs.length <= n && xs.every(serve)
  const { links, picks, rgb, bits, letras } = d
  if (!lista(links, 6, (x) => ['AB', 'AC', 'AD', 'BC', 'BD', 'CD'].includes(x))) return
  if (!lista(picks, 3, (x) => integer(x, -1, 1)) || picks.length !== 3) return
  if (!lista(rgb, 3, (x) => [0, 128, 255].includes(x)) || rgb.length !== 3) return
  if (!lista(letras, 4, (x) => integer(x, 65, 68))) return
  if (typeof bits !== 'string' || !/^[01]{9}$/.test(bits)) return
  if (id === 6 && r < 2 && v.tested && !(r ? [2, 3] : [0, 1]).includes(v.media)) return
  return { ...v, links, picks, rgb, bits, letras }
}
function save() {
  port.postMessage({ type: 'draft', drafts: data.drafts, auto: data.auto, last: data.last })
}
const fresh = () => ({
  letras: [],
  sel: [],
  list: [],
  picks: [-1, -1, -1],
  phase: 0,
  focus: -1,
  cut: false,
  links: ['AB'],
  bits: id === 3 && r === 1 ? digits : id === 3 && r === 0 ? '100000000' : '000000000',
  opened: false,
  rgb: id === 4 && r === 2 ? [255, 255, 0] : [0, 0, 0],
  guess: -1,
  tested: false,
  media: -1,
  net: r !== 2,
  left: r === 2 ? 2 : r,
  remote: r ? 1 : 0,
  access: false,
  copy: false,
  paper: false,
  order: r === 2 ? [1, 3, 0, 2] : [0, 2],
  ...(id === 10 && r === 2 ? { picks: [0, 0, 1], feito: [0, 0, 1] } : { feito: null }),
})

// ── O palco ──
/** `choice` com o corpo antes do estado, do jeito que as peças da Oficina são escritas. */
const peca = (cmd, nome, corpo, on, cl = '', off = false) => choice(cmd, nome, on, cl, off, corpo)
const opcao = (cmd, t, on, desenho) =>
  peca(cmd, t, icon(desenho) + '<span>' + t + '</span>', on, 'opt')
const comandoDoPalco = (cmd, t, desenho, off = false) => tool(cmd, t, desenho, 'opt', off)
const nota = (desenho, t) => '<div class="note">' + icon(desenho) + '<span>' + t + '</span></div>'
const titulo = (t) => '<div class="sub"><b>' + t + '</b></div>'
const figura = (desenho, cl = '') => '<div class="figura ' + cl + '">' + pic(desenho) + '</div>'
const duasCartas = (brinquedo, t, plano) =>
  '<div class="board">' + brinquedo + '</div><div class="controls">' + titulo(t) + plano + '</div>'
/** Duas respostas para a pergunta `k`. */
const pergunta = (k, t, nomes) =>
  '<div class="question" role="group" aria-label="' +
  t +
  '"><b>' +
  t +
  '</b><div class="pair">' +
  nomes.map((v, i) => choice('pick:' + k + ':' + i, v, s.picks[k] === i)).join('') +
  '</div></div>'
const selo = (deu, t) =>
  '<span class="selo ' + (deu ? 'deu' : 'faltou') + '">' + icon(deu ? 'check' : 'x') + t + '</span>'
const resumo = (t) => '<div class="resumo">' + t + '</div>'
const iguais = (a, b) => a.join(',') === b.join(',')
const troca = (a, i) => (a.includes(i) ? a.filter((v) => v !== i) : [...a, i])
const letra = 'ABCD'
const digits = '101000101',
  sent = '101010101',
  palavra = 'CABA',
  pixel = '010111010'

/** As caixas: 0 e 1 são leves, 2 e 3 pesadas; as ímpares estão abertas. */
function tiles() {
  const [op, loop, out] = s.picks
  const surpresa = r === 2
  const caixas = s.order
    .map((v, i) => {
      const heavy = v > 1,
        open = v % 2,
        on = surpresa ? s.guess === v : s.sel.includes(v)
      const [passa] = r ? passaNaEsteira(v, op, loop, out) : [on]
      const lida = i < s.phase && !(r === 1 && loop === 0 && i > 0)
      const peso = heavy ? 'Pesada' : 'Leve',
        tampa = open ? 'Aberta' : 'Fechada'
      return peca(
        'box:' + v,
        letra[v] + ', ' + peso + ' e ' + tampa,
        '<i class="marca">' +
          letra[v] +
          '</i>' +
          pic(parcel(heavy, open)) +
          '<b>' +
          peso +
          '</b><span>' +
          tampa +
          '</span>' +
          (lida
            ? selo(passa, passa ? 'Segue' : 'Rever')
            : r
              ? ''
              : '<small>' + (on ? 'Segue' : 'Rever') + '</small>'),
        on,
        'crate filled' + (busy && s.phase === i + 1 ? ' agora' : ''),
        r === 1,
      )
    })
    .join('')
  const esteira =
    titulo(surpresa ? (s.won ? 'Resultado da fila' : 'Qual delas passa?') : 'Fila de caixas') +
    '<div class="esteira"><div class="cargo">' +
    caixas +
    '</div><div class="rollers' +
    (busy ? ' anda' : '') +
    '"></div></div>'
  if (!r)
    return duasCartas(
      esteira,
      'Para seguir',
      nota('package-check', 'Leve e fechada') +
        '<div class="pair">' +
        selo(true, 'Segue · ' + s.sel.length) +
        selo(false, 'Rever · ' + (2 - s.sel.length)) +
        '</div>',
    )
  if (r === 1)
    return duasCartas(
      esteira,
      'Meu programa',
      pergunta(1, 'Repetir para', ['Só a primeira', 'Cada caixa']) +
        pergunta(0, 'Se for leve … fechada', ['E', 'OU']) +
        pergunta(2, 'Se a condição valer', ['Seguir', 'Revisar']) +
        '<small>Senão, usar a outra saída.</small>',
    )
  return duasCartas(
    esteira +
      (s.won
        ? resumo('Previsão · ' + letra[s.guess])
        : comandoDoPalco('shuffle', 'Misturar a fila', 'shuffle')),
    'Meu programa',
    pergunta(1, 'O segundo sensor lê', ['Aberta', 'NÃO aberta']) +
      pergunta(0, 'Leve … ' + (loop === 1 ? 'NÃO aberta' : 'aberta'), ['E', 'OU']) +
      nota('repeat-2', 'Para cada caixa, se a regra valer, seguir. Senão, revisar.'),
  )
}
/** O que o programa faz com a caixa `v` e o que a feira pediu. */
function passaNaEsteira(v, op, loop, out) {
  const leve = v < 2,
    fechada = !(v % 2),
    sensor = r === 2 && loop === 0 ? !fechada : fechada
  const vale = op === 0 ? leve && sensor : leve || sensor
  return [r === 1 && out === 1 ? !vale : vale, leve && fechada]
}
const entry = [
  [1, 1],
  [1, 0],
  [0, 1],
  [0, 0],
]
function gates() {
  const fichas = entry
    .map(([a, b], i) => {
      const vencida = r === 2 && !i,
        validade = r === 2 ? (vencida ? msg.cardLate : msg.cardOk) : ''
      const t =
        [a ? 'Ingresso' : '', b ? 'Pulseira' : ''].filter(Boolean).join(' e ') || msg.noTicket
      return peca(
        'ticket:' + i,
        letra[i] + ', ' + t + (validade && ', ' + validade.toLowerCase()),
        '<i class="marca">' +
          letra[i] +
          '</i><span class="tem">' +
          (a ? pic(ticket) : '') +
          (b ? pic(band) : '') +
          (a || b ? '' : icon('circle-x')) +
          '</span><span>' +
          t +
          '</span>' +
          (validade &&
            '<small' + (vencida ? ' class="vencida"' : '') + '>' + validade + '</small>'),
        s.sel.includes(i),
        'ficha filled',
      )
    })
    .join('')
  return duasCartas(
    titulo('Toque em quem entra') + '<div class="fichas">' + fichas + '</div>',
    r ? 'Pátio' : 'Oficina',
    pergunta(0, 'Ingresso … pulseira', ['E', 'OU']) +
      (r === 2
        ? pergunta(1, 'E também', ['Vencida', 'NÃO vencida'])
        : nota('ticket', [msg.gateAnd, msg.gateOr][s.picks[0]] || msg.gateAsk)) +
      resumo('Entrada · ' + (s.sel.map((i) => letra[i]).join(' + ') || 'Ninguém')),
  )
}
const nodes = ['Escola', 'Biblioteca', 'Parque', 'Feira'],
  roads = ['AB', 'AC', 'BD', 'CD'],
  points = [
    [18, 21],
    [82, 21],
    [18, 79],
    [82, 79],
  ]
const edge = (i, j) => [letra[i], letra[j]].sort().join('')
/** As pontes que existem agora no bairro. */
const pontes = () =>
  !r
    ? s.links
    : roads.filter((u) => (r === 1 ? u !== 'BD' || !s.cut : u !== 'BD' && (u !== 'CD' || !s.cut)))
function bridges() {
  const deHoje = pontes()
  const desenho = deHoje
    .map((u) => {
      const d = 'M' + [...u].map((x) => points[letra.indexOf(x)].join(' ')).join('L')
      const andada = r === 1 && s.sel.slice(1).some((v, i) => edge(v, s.sel[i]) === u)
      const [borda, chao, faixa] = andada
        ? ['#093e9f', '#4084ff', '#fff']
        : bad === u
          ? ['#b53611', '#ff9961', '#ad6815']
          : ['#274877', '#ffcf74', '#ad6815']
      return (
        line(d, borda, 6.5) +
        line(d, chao, 4.7) +
        line(d, faixa, 1).replace('<path', '<path stroke-dasharray="2 4"')
      )
    })
    .join('')
  const bairro =
    '<div class="town">' +
    svg(
      '0 0 100 100',
      path('M-4 41Q27 31 52 47T108 52V66Q78 78 46 61T-4 55Z', '#94d9ff') + desenho,
      'roads',
    ).replace('<svg ', '<svg preserveAspectRatio="none" ') +
    nodes
      .map((n, i) =>
        peca(
          'town:' + i,
          letra[i] + ' ' + n,
          icon(['school', 'library', 'tree-pine', 'store'][i]) +
            '<b>' +
            letra[i] +
            ' · ' +
            n +
            '</b>',
          s.focus === i || s.sel.includes(i),
          'place filled p' + i + (/^[A-D]{2}$/.test(bad) && bad.includes(letra[i]) ? ' bad' : ''),
          r === 2 && !i,
        ),
      )
      .join('') +
    '</div>'
  if (!r)
    return duasCartas(
      bairro,
      'Pontes do plano',
      '<div class="plan">' +
        roads
          .map((u) => {
            const feita = deHoje.includes(u)
            return (
              '<b class="' +
              (bad === u ? 'faltou' : feita ? 'deu' : '') +
              '">' +
              (feita ? icon('check') : '') +
              u[0] +
              '–' +
              u[1] +
              '</b>'
            )
          })
          .join('') +
        '</div>' +
        nota('waypoints', 'Toque nos dois pontos de novo para retirar uma ponte.'),
    )
  return duasCartas(
    bairro,
    r === 1 ? 'Obras em B–D' : 'Obras em C–D',
    comandoDoPalco(
      'cut',
      s.cut ? 'Ponte retirada' : r === 1 ? 'Retirar B–D' : 'Retirar C–D',
      s.cut ? 'check' : 'scissors',
      s.cut,
    ) +
      resumo(
        (r === 1 ? 'Rota · ' : 'Destinos · ') +
          (s.sel.map((v) => letra[v]).join(r === 1 ? ' → ' : ' + ') || '…'),
      ) +
      (r === 1 ? '' : nota('map-pin', 'A escola é o ponto de partida.')),
  )
}
/** Um quadro de nove pixels, com a linha à esquerda e a coluna no alto. */
function quadro(casas) {
  return (
    '<div class="pixels"><i></i><i>1</i><i>2</i><i>3</i>' +
    casas.map((casa, i) => (i % 3 ? '' : '<i>' + (1 + i / 3) + '</i>') + casa).join('') +
    '</div>'
  )
}
const ondeFicaO = (i) => 'Linha ' + (1 + Math.floor(i / 3)) + ', coluna ' + (1 + (i % 3)) + ', '
const lido = (nome, corpo, cl) =>
  '<div role="img" aria-label="' + nome + '" class="pixel ' + cl + '">' + corpo + '</div>'
/** Nove casas em sinais ou em tinta. Com `toca`, a criança muda cada uma. */
function sinais(codigo, tinta, toca) {
  return quadro(
    [...codigo].map((bit, i) => {
      const cmd = 'bit:' + i,
        cheio = bit === '1',
        nome = ondeFicaO(i) + (tinta ? (cheio ? 'pintado' : 'vazio') : bit),
        corpo = tinta ? '<b' + (cheio ? ' class="cheio"' : '') + '></b>' : bit
      const par = s.focus === i && !bad && !s.won ? ' par' : ''
      return toca
        ? peca(cmd, nome, corpo, cheio, 'pixel filled' + par)
        : lido(nome, corpo, (cheio && !tinta ? 'alto' : '') + par + (bad === cmd ? ' bad' : ''))
    }),
  )
}
const legenda = (corpo) => '<div class="legenda">' + corpo + '</div>'
function codes() {
  const envio = r === 1
  if (envio && !s.opened)
    return duasCartas(
      figura(disk) + titulo('desenho · versão 1'),
      'Arquivo guardado',
      comandoDoPalco('openFile', 'Abrir arquivo', 'folder-open'),
    )
  const pinta = r === 2
  return duasCartas(
    titulo(['Desenho original', 'Prévia do envio', 'Sinais recebidos'][r]) +
      sinais([digits, s.bits, sent][r], !pinta) +
      legenda('<b>0</b> vazio <b>1</b> pintado'),
    pinta ? 'Desenhe aqui' : 'Edite os sinais',
    sinais(s.bits, pinta, true) +
      (envio
        ? '<small>Alterações · ' +
          [...digits].filter((v, i) => v !== s.bits[i]).length +
          ' de 9 sinais</small>'
        : ''),
  )
}
/** A tabela das letras, a palavra e o número que a criança põe no lugar de cada letra. */
function palavraEmNumeros() {
  return duasCartas(
    titulo('Tabela das letras') +
      legenda(
        [...'ABCD'].map((l, i) => '<span>' + l + ' <b>' + (65 + i) + '</b></span>').join(''),
      ) +
      '<div class="track">' +
      [...palavra]
        .map((l, i) => {
          const n = s.letras[i],
            cmd = 'tirar:' + i
          return btn(
            cmd,
            'Letra ' + l + (n ? ', número ' + n + '. Tocar para tirar' : ', sem número'),
            '<span>' + l + '</span><b>' + (n || '?') + '</b>',
            'passo letra slot' + (n ? '' : ' empty') + (bad === cmd ? ' bad' : ''),
            !n,
          )
        })
        .join('') +
      '</div>',
    palavra + ' em números',
    '<div class="numeros">' +
      [66, 68, 65, 67].map((n) => btn('letra:' + n, 'Número ' + n, String(n))).join('') +
      '</div>' +
      nota('mouse-pointer-click', 'Toque em um número já colocado para tirar.'),
  )
}
function colors() {
  const alvo = r === 1 ? [255, 255, 0] : [255, 128, 0],
    casa = r === 1 ? 1 : 4
  const cor = (rgb) => '<i class="cor" style="background:rgb(' + rgb + ')"></i>'
  // No lugar errado, a linha e a coluna pedidas acendem.
  const guia = bad.startsWith('bit:') && s.focus !== casa
  const icone = quadro(
    [...pixel].map((bit, i) => {
      const aqui = s.focus === i,
        amarelo = r === 2 && i === 1
      return peca(
        'bit:' + i,
        ondeFicaO(i) +
          (aqui
            ? 'RGB ' + s.rgb.join(', ')
            : amarelo
              ? 'amarelo'
              : bit === '1'
                ? 'pintado'
                : 'vazio'),
        '<b' +
          (aqui
            ? ' style="background:rgb(' + s.rgb + ')"'
            : amarelo
              ? ' style="background:#ff0"'
              : bit === '1'
                ? ' class="cheio"'
                : '') +
          '></b>',
        aqui,
        'pixel filled' + (guia && (i % 3 === 1 || Math.floor(i / 3) === r - 1) ? ' guia' : ''),
      )
    }),
  )
  return duasCartas(
    '<div class="icone">' +
      titulo('Meu ícone') +
      icone +
      legenda(
        s.focus < 0
          ? 'Escolha um pixel'
          : 'Linha ' + (1 + Math.floor(s.focus / 3)) + ' · coluna ' + (1 + (s.focus % 3)),
      ) +
      '</div>',
    'Misture as luzes',
    '<div class="resumo">' +
      cor(alvo) +
      (r === 1 ? 'Amarelo' : 'Laranja') +
      icon('arrow-left') +
      cor(s.rgb) +
      s.rgb.join(' · ') +
      '</div>' +
      rep(3, (i) => {
        const nome = ['Vermelho', 'Verde', 'Azul'][i]
        return (
          '<div class="canal"><b>' +
          'RGB'[i] +
          '</b>' +
          [0, 128, 255]
            .map((v) => peca('rgb:' + i + ':' + v, nome + ' ' + v, String(v), s.rgb[i] === v))
            .join('') +
          '</div>'
        )
      }) +
      '<small>R vermelho · G verde · B azul</small>',
  )
}
const pesquisa = [
  {
    nome: 'Cédula de votação',
    desenho: () => caderneta,
    perguntas: ['O que perguntar?', 'Como participar?'],
    opcoes: [
      ['Nome e oficina', 'Só a oficina'],
      ['Por escolha', 'É obrigatório'],
    ],
    linhas: ['Pergunta', 'Participação'],
    efeitos: [
      ['Nome + voto', 'Só o voto'],
      ['Pode recusar', 'Tem de votar'],
    ],
    icones: [
      ['user-round', 'clipboard-check'],
      ['hand', 'lock'],
    ],
  },
  {
    nome: 'Pasta de votos',
    desenho: () => chip,
    perguntas: ['Onde guardar?', 'Para quem enviar?'],
    opcoes: [
      ['Pasta protegida', 'Link público'],
      ['Escola toda', 'Só a equipe'],
    ],
    linhas: ['Pasta', 'Acesso'],
    efeitos: [
      ['Com proteção', 'Exposta na rede'],
      ['Todos da escola', 'Só quem conta'],
    ],
    icones: [
      ['folder-lock', 'globe'],
      ['users', 'user-check'],
    ],
  },
  {
    nome: 'Aviso da turma',
    desenho: () => poster(2),
    perguntas: ['O que mostrar?', 'Quando apagar?'],
    opcoes: [
      ['Totais por oficina', 'Lista de votos'],
      ['Nunca', 'Após conferir'],
    ],
    linhas: ['Resultado', 'Descarte'],
    efeitos: [
      ['Arte 8 · Música 6', '14 votos separados'],
      ['Guarda para sempre', 'Apaga após conferir'],
    ],
    icones: [
      ['list-ordered', 'file-text'],
      ['lock', 'trash-2'],
    ],
  },
]
const barras = () =>
  '<div class="chart">' +
  [
    ['Arte', 8],
    ['Música', 6],
  ]
    .map(
      ([n, votos]) =>
        '<span>' + n + '</span><i style="width:' + votos * 12.5 + '%"></i><b>' + votos + '</b>',
    )
    .join('') +
  '</div>'
function survey() {
  const { nome, desenho, perguntas, opcoes, linhas, efeitos, icones } = pesquisa[r]
  return duasCartas(
    (r === 2 && s.picks[0] === 0 ? barras() : figura(desenho())) +
      titulo(nome) +
      '<div class="record">' +
      linhas
        .map((t, i) => {
          const v = s.picks[i]
          return (
            '<div>' +
            icon(v < 0 ? 'circle-help' : icones[i][v]) +
            t +
            '<b>' +
            (v < 0 ? '…' : efeitos[i][v]) +
            '</b></div>'
          )
        })
        .join('') +
      '</div>',
    'Meu plano',
    pergunta(0, perguntas[0], opcoes[0]) + pergunta(1, perguntas[1], opcoes[1]),
  )
}
const works = [
  ['Flor', 'Debinha', 'Recorte e exibição com crédito', flower],
  ['Maçã', 'Helena', 'Exibir sem recortar', fruit],
  ['Sinos', 'Júlio', 'Somente em casa', bells],
  ['Batida', 'Dedé', 'Tocar na feira com crédito', noteArt],
]
function mural() {
  const obras = [
    [1, 0],
    [2, 3],
    [0, 3],
  ][r]
    .map((i) => {
      const [name, author, permission, v] = works[i]
      const corpo =
        pic(v) +
        '<span><strong>' +
        name +
        ' · ' +
        author +
        '</strong><span>' +
        permission +
        '</span></span>'
      return r === 2
        ? '<div class="obra">' + corpo + '</div>'
        : peca(
            'work:' + i,
            name + ' por ' + author + '. ' + permission,
            corpo,
            s.media === i,
            'obra',
          )
    })
    .join('')
  if (r === 2)
    return duasCartas(
      titulo('Fichas das obras') + obras,
      'Créditos',
      pergunta(0, 'Flor · imagem recortada', ['Helena', 'Debinha']) +
        pergunta(1, 'Batida · som da feira', ['Dedé', 'Júlio']),
    )
  return duasCartas(
    titulo('Acervo da feira') + obras,
    r ? 'Teste de som' : 'Recorte do mural',
    '<div class="amostra' +
      (s.tested ? (r ? ' som' : ' corte') : '') +
      '">' +
      (s.media < 0 ? icon(r ? 'music' : 'image') : pic(works[s.media][3])) +
      (r && s.tested ? '<b>♪ ♫ ♪</b>' : '') +
      '</div>' +
      comandoDoPalco('sample', r ? 'Ouvir faixa' : 'Simular recorte', r ? 'volume-2' : 'scissors'),
  )
}
function storageView() {
  const copia = (i, v) => {
    const fora = i && !s.net
    return (
      '<div class="copia">' +
      titulo(i ? 'Servidor' : 'Computador') +
      (fora ? figura(cloud, 'apagada') : v ? figura(poster(v)) : figura(poster(1), 'apagada')) +
      '<b class="versao' +
      (fora || !v ? '' : ' v' + v) +
      '">' +
      (fora ? 'Sem acesso' : v ? 'Versão ' + v : i ? 'Sem cópia' : 'Rascunho') +
      '</b></div>'
    )
  }
  const acoes = [
    () =>
      comandoDoPalco('store', 'Salvar aqui', 'save', s.left > 0) +
      comandoDoPalco('upload', 'Copiar para o servidor', 'cloud-upload', !!s.remote),
    () =>
      s.access
        ? comandoDoPalco('edit', 'Adicionar estrela', 'star', s.left === 2)
        : '<div class="pair">' +
          comandoDoPalco('access:0', 'Abrir local', 'monitor') +
          comandoDoPalco('access:1', 'Abrir remota', 'cloud') +
          '</div>',
    () =>
      comandoDoPalco(
        'copy:0',
        s.copy ? 'Cópia atualizada' : 'Computador → servidor',
        s.copy ? 'check' : 'cloud-upload',
        s.copy,
      ) + comandoDoPalco('copy:1', 'Servidor → computador', 'cloud-download', s.copy),
  ][r]()
  const rede = s.net ? 'Rede ligada' : 'Rede desligada'
  return duasCartas(
    titulo('Cartaz da feira') +
      '<div class="copias">' +
      copia(0, s.left) +
      copia(1, s.remote) +
      '</div>',
    'Meus arquivos',
    peca(
      'net',
      rede,
      icon(s.net ? 'wifi' : 'wifi-off') + '<span>' + rede + '</span>',
      s.net,
      'opt',
      !r || (r === 1 && s.left === 2) || (r === 2 && s.copy),
    ) + acoes,
  )
}
/** Os passos que se põem em ordem: o pedido, a fila e a troca da câmera. */
const ordens = {
  80: {
    nome: 'Monte o caminho',
    passos: ['Aplicativo', 'Sistema operacional', 'Impressora'],
    icones: ['palette', 'cpu', 'printer'],
    cenas: [printer, paint, chip, printer],
    falas: ['Pedido de impressão', 'Aplicativo pede', 'Sistema organiza', 'Impressora recebe'],
  },
  81: {
    nome: 'Fila de impressão',
    passos: ['Cartaz', 'Convite'],
    icones: ['file-image', 'file-text'],
    cenas: [printer, poster(2), caderneta],
    falas: ['1º Desenho · 2º Texto', 'Imprimindo o cartaz', 'Imprimindo o convite'],
  },
  91: {
    nome: 'Ordene a troca',
    passos: ['Aguardar a vez', 'Foto libera', 'Vídeo usa'],
    icones: ['clock-3', 'camera', 'play'],
    cenas: [lens, lens, lens, screen],
    falas: ['Foto usa a câmera', 'Vídeo em espera', 'Câmera livre', 'Vídeo usa a câmera'],
  },
}
function sequence() {
  const { nome, passos: nomes, icones, cenas, falas } = ordens[id * 10 + r]
  return duasCartas(
    figura(cenas[s.phase], busy ? 'agora' : '') +
      titulo(falas[s.phase]) +
      '<div class="track">' +
      nomes
        .map((_, i) => {
          const v = s.list[i],
            cmd = 'remove:' + i
          return btn(
            cmd,
            v == null
              ? 'Passo ' + (i + 1) + ' vazio'
              : 'Remover passo ' + (i + 1) + ', ' + nomes[v],
            v == null
              ? '<b>' + (i + 1) + '</b>'
              : icon(icones[v]) + '<span>' + nomes[v] + '</span>',
            'passo slot' +
              (v == null ? ' empty' : '') +
              (i < s.phase ? ' used' : '') +
              (bad === cmd ? ' bad' : ''),
            v == null,
          )
        })
        .join('') +
      '</div>',
    nome,
    (nomes.length === 3 ? [2, 0, 1] : [1, 0])
      .map((i) => opcao('add:' + i, nomes[i], s.list.includes(i), icones[i]))
      .join('') + nota('mouse-pointer-click', 'Toque para colocar ou retirar um passo.'),
  )
}
function jam() {
  const imprimiu = s.tested && s.paper && !s.copy
  return duasCartas(
    figura(printer) +
      titulo(imprimiu ? 'Convite impresso' : 'Fila do sistema') +
      '<div class="pair">' +
      selo(s.paper, s.paper ? 'Com papel' : 'Sem papel') +
      selo(!s.copy, s.copy ? '2 pedidos' : imprimiu ? 'Fila vazia' : '1 pedido') +
      '</div>',
    'Impressora',
    comandoDoPalco('paper', 'Repor papel', 'file-text', s.paper) +
      comandoDoPalco('resend', s.copy ? 'Cancelar cópia extra' : 'Pedir outra cópia', 'copy') +
      comandoDoPalco('resume', 'Retomar', 'play', s.tested),
  )
}
const ligacoes = [
  {
    nome: 'Pedidos ao sistema',
    linhas: ['Foto', 'Gravador'],
    icones: ['camera', 'audio-lines'],
    destino: 'Equipamentos',
    destinos: ['Microfone', 'Câmera'],
    desenhos: ['mic', 'camera'],
  },
  null,
  {
    nome: 'Tarefas da cabine',
    linhas: ['Criar a moldura', 'Permitir a câmera', 'Organizar a fila'],
    icones: ['palette', 'camera', 'printer'],
    destino: 'Quem faz?',
    destinos: ['Aplicativo', 'Sistema operacional'],
    desenhos: ['panel-top', 'cpu'],
  },
]
function connect() {
  const { nome, linhas, icones, destino, destinos, desenhos } = ligacoes[r]
  return duasCartas(
    titulo(nome) +
      linhas
        .map((v, i) => {
          const para = destinos[s.picks[i]]
          return peca(
            'select:' + i,
            v + (para ? ', ' + para : ''),
            icon(icones[i]) +
              '<span>' +
              v +
              '</span><b class="' +
              (para ? 'cheio' : '') +
              '">' +
              (para || icon('plus')) +
              '</b>',
            s.focus === i,
            'liga' + (para ? ' filled' : ''),
          )
        })
        .join(''),
    destino,
    destinos.map((t, i) => comandoDoPalco('to:' + i, t, desenhos[i])).join('') +
      nota('link', 'Escolha uma linha e depois o destino.'),
  )
}
// Bordado do robô: uma repetição dentro da outra. Cada ordem fica dentro (0) ou fora (1) da pequena.
const pontosDaFita = ['6 pontos', '7 pontos', '8 pontos', '12 pontos']
const voltas = [
  ['Repetir 2 vezes', 'Repetir 3 vezes'],
  ['Repetir 3 vezes', 'Repetir 2 vezes'],
  ['Repetir 3 vezes', 'Repetir 4 vezes'],
]
const ordensDoBordado = [
  [],
  [
    ['Bolinha', 'circle-dot'],
    ['Triângulo', 'triangle'],
    ['Nova fileira', 'corner-down-left'],
  ],
  [
    ['Ponto', 'circle-dot'],
    ['Descer', 'arrow-down'],
    ['Voltar ao começo', 'arrow-left'],
  ],
]
/** Os pontos do bordado, na ordem em que a agulha passa: [coluna, fileira, desenho]. */
function bordar(rodada, lugar) {
  if (!rodada) return Array.from({ length: 8 }, (_, i) => [i, 0, i % 4 === 3 ? 'flor' : 'cruz'])
  const pontos = []
  let x = 0,
    y = 0
  const faz = (parte) =>
    lugar.forEach((onde, i) => {
      if (onde !== parte) return
      if (!i || (rodada === 1 && i === 1)) pontos.push([x++, y, i ? 'ponta' : 'bola'])
      else {
        if (rodada === 1 || i === 1) y++
        if (rodada === 1 || i === 2) x = 0
      }
    })
  rep(3, () => {
    rep(rodada === 1 ? 2 : 4, () => faz(0))
    faz(1)
  })
  return pontos
}
const agulha = {
  cruz: line('M7 7L17 17M17 7L7 17', red, 4),
  bola: ball(12, 12, 6.5, blue),
  ponta: path('M12 5L20 19H4Z', yellow, '#ec862f', 1.5),
  flor: ball(12, 7, 4, '#9566ef') + ball(7, 14, 4, '#9566ef') + ball(17, 14, 4, '#9566ef'),
}
function pano(pontos, colunas, fileiras) {
  const c = Math.max(colunas, ...pontos.map(([x]) => x + 1)),
    f = Math.max(fileiras, ...pontos.map(([, y]) => y + 1))
  return svg(
    '-3 -3 ' + (c * 24 + 6) + ' ' + (f * 24 + 6),
    rect(-2, -2, c * 24 + 4, f * 24 + 4, 5, '#c9b28a') +
      rep(c * f, (i) => rect((i % c) * 24 + 1, Math.floor(i / c) * 24 + 1, 22, 22, 3, '#fff7e4')) +
      pontos.map(([x, y, t]) => g(x * 24, y * 24, 1, agulha[t])).join(''),
    'pano',
  )
}
function embroidery() {
  const [fora, dentro] = voltas[r]
  const feitos = !r ? (s.won || busy ? bordar(0) : []) : s.feito ? bordar(r, s.feito) : []
  const mostra = busy ? feitos.slice(0, s.phase) : feitos
  const chip = (nome, k) => '<span class="ordem">' + icon(k) + nome + '</span>'
  const bloco = (nome, conteudo) =>
    '<div class="bloco question"><b>' + nome + '</b>' + conteudo + '</div>'
  if (!r)
    return duasCartas(
      titulo('Fita do robô') +
        '<div class="fita">' +
        pano(mostra, 14, 1) +
        '</div>' +
        bloco(fora, bloco(dentro, chip('1 cruz', 'x')) + chip('1 flor', 'flower-2')),
      'Sua previsão',
      '<div class="numeros">' +
        pontosDaFita.map((n, i) => choice('guess:' + i, n, s.guess === i)).join('') +
        '</div>' +
        nota('info', 'Cada cruz é um ponto. Cada flor também.'),
    )
  // Um toque leva a ordem solta para dentro. Os outros trocam entre dentro e fora.
  const parte = (n) =>
    '<div class="ordens">' +
    (ordensDoBordado[r]
      .map(([nome, k], i) => {
        const cmd = 'pick:' + i + ':' + (n ? 0 : 1)
        return s.picks[i] !== n
          ? ''
          : btn(
              cmd,
              nome + ', ' + (['dentro', 'fora'][n] ?? 'ainda sem lugar no programa'),
              icon(k) + '<span>' + nome + '</span>',
              'filled' + (bad === cmd ? ' bad' : ''),
            )
      })
      .join('') || chip('…', 'repeat-2')) +
    '</div>'
  const bordado = (t, pontos, colunas, total) =>
    '<div class="copia">' +
    titulo(t) +
    '<div class="figura">' +
    pano(pontos, colunas, 3) +
    '</div><b class="versao">' +
    total +
    '</b></div>'
  const pedido = bordar(r, [0, 1, 1]),
    soltas = s.picks.includes(-1)
  return duasCartas(
    '<div class="copias">' +
      bordado('Pedido', pedido, 3, pedido.length + ' pontos') +
      bordado(
        'O robô fez',
        mostra,
        r + 2,
        !mostra.length ? 'Pano vazio' : mostra.length + (mostra.length > 1 ? ' pontos' : ' ponto'),
      ) +
      '</div>',
    'Programa',
    (soltas ? bloco('Toque para pôr no programa', parte(-1)) : '') +
      bloco(fora, bloco(dentro, parte(0)) + parte(1)) +
      (soltas ? '' : nota('info', 'Toque em uma ordem para mudar de lugar.')),
  )
}
const scene = () =>
  [
    tiles,
    gates,
    bridges,
    codes,
    r ? colors : palavraEmNumeros,
    survey,
    mural,
    storageView,
    r === 2 ? jam : sequence,
    r === 1 ? sequence : connect,
    embroidery,
  ][id]()
/** Nestas rodadas a montagem anda à vista antes da resposta. */
const anda = () => id === 0 || (id === 8 && r < 2) || (id === 9 && r === 1) || id === 10
const action = () =>
  anda()
    ? 'Testar'
    : id === 3 && r < 2
      ? ['Guardar', 'Enviar'][r]
      : id === 6 && r === 2
        ? 'Publicar'
        : 'Conferir'
const actionIcon = () => (anda() ? 'play' : id === 3 && r < 2 ? ['save', 'send'][r] : 'check')

/** O que ainda falta fazer antes de conferir, com o nome da coisa. */
function falta() {
  const vazia = (textos) => textos[s.picks.findIndex((v, i) => v < 0 && textos[i])]
  switch (id) {
    case 0:
      if (!r) return 'Falta tocar nas caixas que seguem.'
      if (s.picks[1] < 0)
        return r === 1
          ? 'Falta escolher quantas caixas testar.'
          : 'Falta escolher o que o segundo sensor lê.'
      if (s.picks[0] < 0) return 'Falta escolher entre E e OU.'
      return r === 1
        ? 'Falta escolher o que fazer com a caixa que combina.'
        : 'Falta tocar na caixa que você acha que passa.'
    case 1:
      if (s.picks[0] < 0) return 'Falta escolher entre E e OU.'
      if (r === 2 && s.picks[1] < 0) return 'Falta escolher se a ficha pode estar vencida.'
      return 'Falta marcar quem entra.'
    case 2:
      if (!r) return 'Falta criar uma ponte da lista.'
      if (!s.cut) return 'Falta retirar a ponte.'
      return r === 1 ? 'Falta traçar o caminho até a feira.' : 'Falta marcar um lugar do mapa.'
    case 3:
      return [
        'Falta completar os sinais do desenho.',
        'Falta abrir o arquivo.',
        'Falta pintar o desenho recebido.',
      ][r]
    case 4:
      return r ? 'Falta escolher um quadrado do ícone.' : msg.faltaLetra
    case 5:
      return vazia(
        [
          ['Falta escolher o que perguntar.', 'Falta escolher como a turma participa.'],
          ['Falta escolher onde guardar.', 'Falta escolher para quem enviar.'],
          ['Falta escolher o que mostrar.', 'Falta escolher quando apagar.'],
        ][r],
      )
    case 6:
      if (r === 2)
        return vazia(['Falta escolher quem fez a flor.', 'Falta escolher quem fez a batida.'])
      if (s.media < 0) return r ? 'Falta escolher uma faixa.' : 'Falta escolher uma figura.'
      return r ? 'Falta ouvir a faixa.' : 'Falta simular o recorte.'
    case 7:
      if (!r) return s.left ? 'Falta copiar para o servidor.' : 'Falta salvar no computador.'
      if (r === 2) return s.net ? 'Falta copiar a versão mais nova.' : 'Falta ligar a rede.'
      if (s.net) return 'Falta desligar a rede.'
      return s.access ? 'Falta acrescentar a estrela.' : 'Falta abrir uma das cópias.'
    case 8:
      if (r < 2)
        return r ? 'Falta colocar um pedido na fila.' : 'Falta colocar um passo no caminho.'
      if (!s.paper) return 'Falta repor o papel.'
      return s.copy ? 'Falta resolver o pedido repetido.' : 'Falta retomar o pedido.'
    case 9:
      if (r === 1) return 'Falta colocar um passo na troca.'
      return r
        ? [
            'Falta escolher quem faz:',
            ['Criar a moldura', 'Permitir a câmera', 'Organizar a fila'][s.picks.indexOf(-1)],
          ]
        : ['Falta ligar o aplicativo:', ['Foto', 'Gravador'][s.picks.indexOf(-1)]]
    case 10:
      return msg.bordadoFalta[r ? s.picks.indexOf(-1) + 1 : 0]
  }
}
function ready() {
  const [a, b, c] = s.picks,
    first = a >= 0,
    pair = first && b >= 0
  switch (id) {
    case 0:
      return !r ? s.sel.length > 0 : pair && (r === 2 ? s.guess >= 0 : c >= 0)
    case 1:
      return first && (r !== 2 || b >= 0) && s.sel.length > 0
    case 2:
      return !r ? s.links.length >= 2 : s.cut && s.sel.length > 0
    case 3:
      return r === 1 ? s.opened : s.bits !== (r ? '000000000' : '100000000')
    case 4:
      return !r ? s.letras.length === 4 : s.focus >= 0
    case 5:
      return pair
    case 6:
      return r === 2 ? pair : s.tested
    case 7:
      return !r ? !!s.remote : r === 1 ? s.left === 2 : s.copy
    case 8:
      return r === 2 ? s.tested && s.paper && !s.copy : s.list.length === (!r ? 3 : 2)
    case 9:
      return r === 1 ? s.list.length === 3 : pair && (!r || c >= 0)
    case 10:
      return r ? pair && c >= 0 : s.guess >= 0
  }
}

const dizer = (t, tom = 'tip') => {
  say = t
  tone = tom
}
function misturar() {
  const antes = s.order.join()
  while (s.order.join() === antes) {
    for (let i = 3; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[s.order[i], s.order[j]] = [s.order[j], s.order[i]]
    }
  }
}
function noBairro(a) {
  if (r && !s.cut) return dizer(falta(), 'info')
  if (r === 2) {
    s.sel = troca(s.sel, a)
  } else if (r === 1) {
    const last = s.sel.at(-1)
    if (last === a) s.sel.pop()
    else if (last == null && a !== 0) dizer(msg.start, 'oops')
    else if (last != null && !['AB', 'AC', 'CD'].includes(edge(last, a))) dizer(msg.path, 'oops')
    else if (s.sel.includes(a)) s.sel = s.sel.slice(0, s.sel.indexOf(a) + 1)
    else s.sel.push(a)
  } else if (s.focus < 0) {
    s.focus = a
    dizer(msg.next)
  } else {
    if (s.focus !== a) s.links = troca(s.links, edge(s.focus, a))
    s.focus = -1
  }
}
function move(k, a, b) {
  s.phase = 0
  switch (k) {
    case 'pick':
      s.picks[a] = b
      break
    case 'box':
      if (r === 2) s.guess = s.guess === a ? -1 : a
      else s.sel = troca(s.sel, a)
      break
    case 'guess':
      s.guess = a
      break
    case 'ticket':
      s.sel = troca(s.sel, a)
      break
    case 'shuffle':
      misturar()
      break
    case 'town':
      return noBairro(a)
    case 'cut':
      s.cut = true
      break
    case 'openFile':
      s.opened = true
      dizer(msg.open)
      break
    case 'bit':
      s.focus = a
      if (id === 3)
        s.bits = s.bits.slice(0, a) + (s.bits[a] === '1' ? '0' : '1') + s.bits.slice(a + 1)
      break
    case 'letra':
      if (s.letras.length === 4) dizer('Tire um número antes de colocar outro.', 'info')
      else s.letras.push(a)
      break
    case 'tirar':
      s.letras.splice(a, 1)
      break
    case 'rgb':
      s.rgb[a] = b
      break
    case 'work':
      s.media = a
      s.tested = false
      break
    case 'sample':
      if (s.media < 0) return dizer(falta(), 'info')
      s.tested = true
      if (r === 1) melody(s.media)
      break
    case 'store':
      s.left = 1
      break
    case 'upload':
      if (s.left) s.remote = 1
      else dizer(msg.save, 'oops')
      break
    case 'net':
      s.net = !s.net
      s.access = false
      break
    case 'access':
      if (s.net) dizer(msg.offline, 'oops')
      else if (a) dizer(msg.net, 'oops')
      else s.access = true
      break
    case 'edit':
      s.left = 2
      dizer(msg.edited)
      break
    case 'copy':
      if (!s.net) dizer(msg.net, 'oops')
      else if (a) dizer(msg.newest, 'oops')
      else {
        s.remote = 2
        s.copy = true
        dizer(msg.local)
      }
      break
    case 'add':
      s.list = troca(s.list, a)
      break
    case 'remove':
      s.list.splice(a, 1)
      break
    case 'paper':
      s.paper = true
      s.tested = false
      break
    case 'resend':
      s.copy = !s.copy
      s.tested = false
      break
    case 'resume':
      s.tested = s.paper && !s.copy
      if (!s.tested) dizer(s.copy ? msg.dupe : msg.print, 'oops')
      break
    case 'select':
      s.focus = a
      break
    case 'to':
      if (s.focus < 0)
        return dizer(r ? 'Falta tocar em uma tarefa.' : 'Falta tocar em um aplicativo.', 'info')
      s.picks[s.focus] = a
      s.focus = -1
  }
}
function check() {
  if (anda()) return testar()
  const [a, b] = s.picks
  /** O engano numa das duas perguntas: marca a resposta que a criança deu. */
  const naPergunta = (k, t) => fail(t, 'pick:' + k + ':' + s.picks[k])
  let n
  switch (id) {
    case 1:
      if (a !== Number(r !== 0)) return naPergunta(0, msg.logic)
      if (r === 2 && b !== 1) return naPergunta(1, msg.expiry)
      n = entry.findIndex(
        (_, i) => s.sel.includes(i) !== (!r ? i === 0 : r === 1 ? i !== 3 : i === 1 || i === 2),
      )
      if (n >= 0) return fail(r === 2 && n === 0 ? msg.valid : msg.gate, 'ticket:' + n)
      break
    case 2:
      if (!r) {
        const sobra = s.links.find((v) => !roads.includes(v)),
          faltou = roads.find((v) => !s.links.includes(v))
        if (sobra || faltou) return fail(sobra ? msg.edge : msg.missing, sobra || faltou)
      } else if (r === 1 && !iguais(s.sel, [0, 2, 3])) return fail(msg.endRoute)
      else if (r === 2 && !iguais([...s.sel].sort(), [1, 2])) return fail(msg.isolated)
      break
    case 3:
      n = [...(r ? sent : digits)].findIndex((v, i) => s.bits[i] !== v)
      if (n >= 0) return fail(r === 1 ? msg.old : msg.bits, 'bit:' + n)
      break
    case 4:
      if (r) {
        if (s.focus !== (r === 1 ? 1 : 4)) return fail(msg.coord, 'bit:' + s.focus)
        if (!iguais(s.rgb, r === 1 ? [255, 255, 0] : [255, 128, 0])) return fail(msg.rgb)
        break
      }
      n = [...palavra].findIndex((l, i) => l.charCodeAt(0) !== s.letras[i])
      if (n >= 0)
        return fail(msg.letra[String.fromCharCode(s.letras[n]) + palavra[n]], 'tirar:' + n)
      break
    case 5:
      n = [
        [1, 0],
        [0, 1],
        [0, 1],
      ][r].findIndex((v, i) => v !== s.picks[i])
      if (n >= 0)
        return naPergunta(
          n,
          [
            [msg.ident, msg.opt],
            [msg.privacy, msg.share],
            [msg.keep, msg.limits],
          ][r][n],
        )
      break
    case 6:
      if (r < 2 && s.media !== (r ? 3 : 0))
        return fail(r ? msg.music : msg.license, 'work:' + s.media)
      if (r === 2 && (a !== 1 || b !== 0)) return naPergunta(a !== 1 ? 0 : 1, msg.credit)
      break
    case 8:
      if (!s.paper || s.copy) return fail(s.copy ? msg.dupe : msg.print)
      break
    case 9:
      n = (r ? [0, 1, 1] : [1, 0]).findIndex((v, i) => v !== s.picks[i])
      if (n >= 0) return fail(msg.os, 'select:' + n)
  }
  win()
}
/** O primeiro engano da fila de caixas: `[recado, peça marcada, passo em que a esteira para]`. */
function enganoDaEsteira() {
  const [op, loop, out] = s.picks
  if (r === 1 && loop === 0) return [msg.one, 'box:' + s.order[1], 1]
  const v = s.order.find((v) => {
    const [passa, devia] = r ? passaNaEsteira(v, op, loop, out) : [s.sel.includes(v), v === 0]
    return passa !== devia
  })
  if (v === undefined) return
  const recado = !r
    ? msg.rule
    : r === 1
      ? out === 1
        ? msg.route
        : msg.or
      : !loop
        ? msg.not
        : s.guess === 0
          ? msg.orOnly
          : msg.orToo
  return [recado, 'box:' + v]
}
function enganoDaOrdem() {
  const n = s.list.findIndex((v, i) => v !== i)
  if (n >= 0)
    return [id === 9 ? msg.busy : r ? msg.ordered : msg.first[n][s.list[n]], 'remove:' + n, n]
}
/** A montagem anda, um passo por vez. `deNovo` é para rever o que já ganhou a estrela. */
function testar(deNovo = false) {
  s.phase = 0
  if (id === 10) return bordadora(deNovo)
  const fila = id ? s.list : s.order
  const [recado, marca, para = fila.length] = (id ? enganoDaOrdem() : enganoDaEsteira()) ?? []
  animate(
    (i) => {
      if (i < para) s.phase = i + 1
    },
    Math.min(para + 1, fila.length),
    () => {
      if (recado) return fail(recado, marca)
      if (!id && r === 2 && s.guess !== 0) return fail(msg.guess, 'box:' + s.guess)
      if (deNovo) return tell(row()[3], 'yes')
      win()
    },
    540,
  )
}
function bordadora(deNovo) {
  // A previsão errada não borda: o recado compara o número com o programa, sem mostrar o total.
  if (!r && s.guess !== 2) return fail(msg.bordado[0][s.guess], 'guess:' + s.guess)
  s.feito = s.picks.slice()
  animate(
    (i) => {
      s.phase = i + 1
    },
    bordar(r, s.feito).length,
    () => {
      const n = r ? [0, 1, 1].findIndex((v, i) => v !== s.feito[i]) : -1
      if (n >= 0) return fail(msg.bordado[r][n], 'pick:' + n + ':' + (s.feito[n] ? 0 : 1))
      if (deNovo) return tell(row()[3], 'yes')
      win()
    },
    260,
  )
}
let ac
function melody(t) {
  try {
    ac = ac || new AudioContext()
    ac.resume()
    ;(t === 2 ? [660, 830, 988, 830] : [392, 294, 392, 523]).forEach((v, i) => {
      const o = ac.createOscillator(),
        g = ac.createGain(),
        time = ac.currentTime + i * 0.21
      o.type = t === 2 ? 'sine' : 'triangle'
      o.frequency.value = v
      g.gain.setValueAtTime(0.001, time)
      g.gain.exponentialRampToValueAtTime(0.11, time + 0.02)
      g.gain.exponentialRampToValueAtTime(0.001, time + 0.21)
      o.connect(g)
      g.connect(ac.destination)
      o.start(time)
      o.stop(time + 0.22)
    })
  } catch {}
}

// Os identificadores representam a montagem que o aluno testou, conforme o manifesto.
function answer(i, j, state) {
  const {
    sel,
    picks,
    links,
    bits,
    focus,
    rgb,
    media,
    left,
    remote,
    net,
    list,
    guess,
    cut,
    copy,
    paper,
    tested,
    letras,
  } = state
  const selected = () =>
    [...sel]
      .sort()
      .map((n) => 'abcd'[n])
      .join('')
  const rule = picks.slice(0, 2).join('')
  switch (i) {
    case 0:
      return !j
        ? 'box-' + selected()
        : j === 1
          ? 'run-' + picks.join('')
          : 'sensor-' + rule + '-' + guess
    case 1:
      return 'gate-' + (j === 2 ? rule : picks[0]) + '-' + selected()
    case 2:
      return !j
        ? 'roads-' + [...links].sort().join('').toLowerCase()
        : j === 1
          ? sel.map((n) => 'abcd'[n])
          : (cut ? 'cut-' : 'all-') + selected()
    case 3:
      return 'bits-' + bits
    case 4:
      return !j ? 'letras-' + letras.join('-') : 'pixel-' + focus + '-' + rgb.join('-')
    case 5:
      return 'plan-' + rule
    case 6:
      return j === 2 ? 'credit-' + rule : 'work-' + media
    case 7:
      return (net ? 'online-' : 'offline-') + left + '-' + remote
    case 8:
      if (j === 2) return !paper ? 'empty' : copy ? 'duplicate' : tested ? 'resume' : 'paused'
      return list.map((n) => (j ? ['poster', 'invite'] : ['app', 'os', 'printer'])[n])
    case 9:
      return j === 1
        ? list.map((n) => ['wait', 'release', 'record'][n])
        : 'match-' + (j ? picks.join('') : rule)
    case 10:
      return j ? 'bordado-' + picks.join('') : 'pontos-' + [6, 7, 8, 12][guess]
    default:
      throw Error('Atividade desconhecida')
  }
}

// O que este nível tem de seu na tela comum (`computacao-comum/tela.js`).
Object.assign(nivel, {
  lugar: () =>
    [
      'oficina',
      'feira',
      'praca',
      'atelie',
      'atelie',
      'sala',
      'feira',
      'lab',
      'lab',
      'festival',
      'oficina',
    ][id],
  diario: false,
  depois: () =>
    id === 0 && r === 2
      ? [botao('outraFila', 'Outra fila', 'shuffle')]
      : anda()
        ? [botao('rever', 'Rever', 'rotate-ccw')]
        : id === 6 && r === 2
          ? [botao('file', 'Baixar ficha', 'download')]
          : [],
  noFim: () => (id === 3 ? [botao('duet', 'Desenho em código', 'users')] : []),
  comando(k) {
    if (k === 'file') download()
    else if (!s.won || !['rever', 'outraFila'].includes(k)) return false
    else {
      if (k === 'outraFila') misturar()
      testar(true)
    }
    return true
  },
  naJanela: mexerNoCodigo,
  aoAbrir() {
    s.phase = 0
  },
  aoGanhar() {
    if (id === 6 && r === 2) data.manual = true
  },
  testando: () => (id ? msg.test : msg.running),
  adulto: {
    ...nivel.adulto,
    ajuda:
      'Peça uma explicação para observar o que a criança compreendeu. A parada 4 tem um desafio extra para duas pessoas no mesmo aparelho.',
    guarda: 'Os rascunhos e as preferências',
    notas: [
      'A rede, a pesquisa e as permissões são simuladas. Os votos e desenhos ficam na atividade. Na esteira, a criança pode imaginar uma nova fila e prever a saída.',
    ],
    botoes: () => [
      botao('duet', 'Desenho em código', 'users'),
      ...(data.manual ? [botao('file', 'Baixar ficha do mural', 'download')] : []),
    ],
  },
})

// ── Desenho em código: uma pessoa desenha, a outra refaz pelos sinais ──
const VAZIO = '000000000'
function desenhoEmCodigo() {
  studio ??= { passo: 0, original: VAZIO, copia: VAZIO, comparou: false }
  const { passo, original, copia, comparou } = studio
  const diz = [msg.pairMake, comparou ? msg.pairAgain : msg.pairRead, msg.pairWin][passo]
  const emSinais = quadro([...original].map((bit, i) => lido(ondeFicaO(i) + bit, bit, '')))
  const emTinta = (codigo) =>
    quadro(
      [...codigo].map((bit, i) =>
        lido(
          ondeFicaO(i) + (bit === '1' ? 'pintado' : 'vazio'),
          '<b' + (bit === '1' ? ' class="cheio"' : '') + '></b>',
          '',
        ),
      ),
    )
  const paraPintar = (codigo) =>
    quadro(
      [...codigo].map((bit, i) => {
        const conferir = comparou && original[i] !== bit
        return peca(
          'duetBit:' + i,
          ondeFicaO(i) + (bit === '1' ? 'pintado' : 'vazio') + (conferir ? ', conferir' : ''),
          '<b' + (bit === '1' ? ' class="cheio"' : '') + '></b>',
          bit === '1',
          'pixel' + (conferir ? ' bad' : ''),
        )
      }),
    )
  const lado = (t, corpo) => '<div><strong>' + t + '</strong>' + corpo + '</div>'
  return {
    largura: 'larga',
    titulo: ['Crie uma mensagem', 'Decifre o código', 'Mensagem recebida!'][passo],
    textos: [diz],
    cru:
      '<p class="note" role="status">' +
      diz +
      '</p><div class="dupla">' +
      [
        () => lado('Seu desenho', paraPintar(original)) + lado('Código gerado', emSinais),
        () => lado('Sinais recebidos', emSinais) + lado('Sua cópia', paraPintar(copia)),
        () => lado('Original', emTinta(original)) + lado('Sua cópia', emTinta(copia)),
      ][passo]() +
      '</div>' +
      legenda('<b>0</b> vazio <b>1</b> pintado'),
    acoes: [
      {
        nome: ['Esconder desenho', 'Conferir', 'Novo desenho'][passo],
        papel: 'terminar',
        icone: { corpo: icons[['send', 'check', 'repeat-2'][passo]] },
        desligado: !passo && original === VAZIO,
        liga: { 'data-go': 'duetNext' },
      },
    ],
  }
}
Object.assign(janelas, { duet: desenhoEmCodigo })
function mexerNoCodigo(k, a) {
  if (k === 'duetBit') {
    const lado = studio.passo ? 'copia' : 'original',
      codigo = studio[lado]
    studio[lado] = codigo.slice(0, a) + (codigo[a] === '1' ? '0' : '1') + codigo.slice(a + 1)
    studio.comparou = false
    show('duet')
  }
  if (k !== 'duetNext') return
  if (studio.passo === 2) studio = null
  else if (!studio.passo) studio.passo = 1
  else if (studio.copia === studio.original) studio.passo = 2
  else studio.comparou = true
  show('duet')
  if (data.auto) speak(...falada)
}

// ── A ficha do mural ──
async function download() {
  const txt = (x, y, t, size, color = ink) =>
    '<text x="' +
    x +
    '" y="' +
    y +
    '" font-family="sans-serif" font-weight="bold" font-size="' +
    size +
    '" fill="' +
    color +
    '">' +
    t +
    '</text>'
  const paint = svg(
    '0 0 800 860',
    rect(0, 0, 800, 860, 0, '#e9f2ff') +
      rect(38, 38, 724, 784, 36, white) +
      rect(58, 58, 684, 142, 25, blue) +
      txt(100, 114, 'OFICINA DA FEIRA', 24, white) +
      txt(100, 168, 'Créditos do mural', 46, white) +
      [0, 3]
        .map((v, i) =>
          g(
            70,
            233 + 222 * i,
            1,
            rect(0, 0, 660, 196, 22, '#edf6ff') +
              g(19, 30, 1.3, works[v][3]) +
              txt(162, 66, works[v][0] + ' · ' + works[v][1], 32) +
              txt(162, 112, i ? 'Som para a feira' : 'Imagem com recorte', 25) +
              txt(162, 150, works[v][2], 23),
          ),
        )
        .join('') +
      txt(90, 737, 'Fonte · Acervo da feira', 26) +
      txt(90, 778, 'Obras e permissões de uma atividade simulada.', 23),
  ).replace('<svg ', '<svg width="1600" height="1720" ')
  const im = new Image(),
    c = document.createElement('canvas')
  try {
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(paint)
    await im.decode()
    c.width = 1600
    c.height = 1720
    c.getContext('2d').drawImage(im, 0, 0)
    const png = await new Promise((done) => c.toBlob(done, 'image/png'))
    if (!png) throw Error()
    port.postMessage({ type: 'manual', png })
  } catch {
    const aviso = 'Não foi possível criar a ficha. Tente novamente.'
    if (modal.open)
      modal
        .querySelector('[data-go="file"]')
        ?.insertAdjacentHTML('afterend', '<p role="alert">' + aviso + '</p>')
    else if (id === 6) tell(aviso, 'oops')
  }
}
comecar()
