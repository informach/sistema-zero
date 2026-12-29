// Feira das Invenções · Construtor · Básico
const { games, evidence, asks, msg, steps, parts, tasks, materials, predictions, readings } =
  roteiro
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
const book = shape(
  rect(14, 13, 72, 80, 8, '#fbfcf3') +
    rect(14, 8, 72, 72, 6, '#3282ff') +
    rect(14, 8, 15, 72, 4, '#1455c7') +
    rect(39, 24, 36, 20, 3, white) +
    line('M46 32h22M46 38h13', blue, 3),
  4,
)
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
const stand = (type = fruit, color = '#ff5868') =>
  shape(
    rect(12, 27, 7, 60, 1, '#c6804d') +
      rect(81, 27, 7, 60, 1, '#c6804d') +
      rect(10, 68, 80, 26, 3, '#ffbd56') +
      rect(5, 62, 90, 10, 4, '#ffdf8b') +
      rep(5, (i) =>
        path(
          'M' + (13 + i * 14.8) + ' 8 h14.8 L' + (23 + i * 18) + ' 30 v4 q-9 15 -18 0 v-4 Z',
          i % 2 ? white : color,
          navy,
          1.6,
        ),
      ) +
      line('M18 81H78 M18 88H52', '#db8b46', 3),
    2.7,
  ) +
  g(30, 27, 0.37, type) +
  g(59, 37, 0.27, type) +
  g(13, 40, 0.25, type)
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
const buttonPic = shape(
  rect(8, 29, 84, 53, 14, '#d62e63') +
    rect(8, 20, 84, 53, 14, '#ff5077') +
    path('M48 44L86 63L71 68L77 86L66 91L59 74L49 85Z', white) +
    line('M39 43H24M46 36L41 25M42 51L31 59', white, 5),
)
const partsArt = [lens, chip, disk, screen],
  guideArt = [lens, buttonPic, screen, disk]
const stuff = [
  shape(
    rect(9, 25, 69, 68, 5, '#a0c6ff') +
      rect(20, 15, 69, 69, 4, '#ffad64') +
      rect(13, 6, 64, 70, 3, '#fffdf1') +
      line('M25 25h40M25 39h32M25 53h36', blue, 4),
  ),
  shape(
    path('M53 33H95V71H42Z', '#ffdf80') +
      ball(40, 49, 34, yellow) +
      ball(40, 49, 18, '#fcffe7') +
      line('M80 34V70', '#e09336', 4),
  ),
  shape(
    rect(16, 24, 68, 66, 12, '#badcff') +
      rect(12, 19, 76, 13, 4, '#6395cf') +
      path('M17 33V56Q29 76 36 48Q44 39 51 56V75Q63 91 68 57V49Q74 40 84 54V33Z', '#8e67fb'),
  ),
  shape(
    rep(
      3,
      (i) =>
        rect(13 + i * 25, 9, 21, 65, 3, [red, yellow, '#38cd99'][i]) +
        path('M' + (13 + i * 25) + ' 74l10 20 11 -20Z', '#ffdfa6'),
    ),
  ),
]
const shoots = (n) =>
  svg(
    '0 0 408 105',
    rep(10, (i) =>
      g(
        i * 40 + 5,
        0,
        1,
        shape(rect(1, 70, 35, 31, 6, '#e29a63') + rect(0, 64, 38, 9, 3, '#ffbd8c'), 2) +
          (i < n
            ? shape(
                line('M19 64q2 -20 0 -29', '#259260', 4) +
                  path('M19 41Q-2 41 0 21Q18 21 19 41M19 33Q18 8 39 9Q40 31 19 33', '#56d47c'),
                1.8,
              )
            : path('M10 64 Q17 52 25 64', '#6b3e2d')),
      ),
    ),
    'plants',
  )

// Os rascunhos e a capa ficam no aparelho.
const localCover = initial.drafts.cover || {}
const themeIndex = (v) => ([0, 1, 2].includes(v) ? v : 0)
const scheme = ['#1959ef', '#07835d', '#7141d9']
const data = {
  stars: [...initial.stars],
  last: initial.last,
  drafts: {},
  auto: initial.auto,
  manual: initial.stars[5] === 3,
  heading: localCover.heading,
  theme: themeIndex(localCover.theme),
  savedTheme: themeIndex(localCover.savedTheme),
  badge: localCover.badge,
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
  const value = fresh()
  for (const key of ['changed', 'helped']) value[key] = d[key] === true
  for (const [key, min, max] of [
    ['focus', -1, id === 0 ? 15 : 3],
    ['from', -1, 3],
    ['line', 1, 4],
    ['col', 1, 4],
    ['pos', 0, 15],
    ['guess', -1, 3],
    ['off', -1, 3],
    ['which', -1, 1],
    ['why', -1, 1],
    ['edit', 0, 3],
    ['theme', 0, 2],
    ['tab', 0, 1],
  ])
    if (integer(d[key], min, max)) value[key] = d[key]
  if ([7, 11, 12].includes(value.pos)) return
  for (const [key, min, max, low, high] of [
    ['list', 3, 4, 0, 3],
    ['path', 0, 3, 0, 3],
    ['links', 4, 4, -1, 3],
    ['stamp', 4, 4, -1, 3],
    ['lines', 0, 4, 0, 4],
    ['proof', 0, 2, 0, 2],
  ]) {
    const v = d[key]
    if (
      !Array.isArray(v) ||
      v.length < min ||
      v.length > max ||
      !v.every((x) => integer(x, low, high))
    )
      return
    value[key] = v.slice()
  }
  return value
}
function save() {
  const { heading, theme, savedTheme, badge } = data
  port.postMessage({
    type: 'draft',
    drafts: { ...data.drafts, cover: { heading, theme, savedTheme, badge } },
    auto: data.auto,
    last: data.last,
  })
}
function fresh() {
  return {
    focus: -1,
    from: -1,
    pos: 1,
    line: [2, 1, 1][r],
    col: [3, 2, 2][r],
    list: [
      [0, 2, 3],
      [0, 3, 3, 2],
      [1, 3, 0, 2],
    ][r],
    changed: false,
    links: [-1, -1, -1, -1],
    path: [],
    off: -1,
    guess: -1,
    ran: false,
    phase: 0,
    proof: [],
    which: -1,
    why: -1,
    stamp: [-1, -1, -1, -1],
    lines: r ? [0, 1, 2] : [],
    edit: r === 2 ? 3 : 0,
    theme: data.theme,
    tab: r === 1 ? 1 : 0,
  }
}

// ── O palco ──
/** `choice` com o corpo antes do estado, do jeito que as peças da Feira são escritas. */
const peca = (cmd, nome, corpo, on, cl = '', off = false) => choice(cmd, nome, on, cl, off, corpo)
const opcao = (cmd, t, on, desenho) =>
  peca(cmd, t, icon(desenho) + '<span>' + t + '</span>', on, 'opt')
const nota = (desenho, t) => '<div class="note">' + icon(desenho) + '<span>' + t + '</span></div>'
const titulo = (t, lado = '') =>
  '<div class="sub"><b>' + t + '</b>' + (lado && '<span>' + lado + '</span>') + '</div>'
const plano = (t, corpo) => '<div class="controls">' + titulo(t) + corpo + '</div>'
const pos = (i) => [Math.floor(i / 4) + 1, (i % 4) + 1]
const booth = {
  F1: [fruit, 'Frutas'],
  F2: [fruit, 'Frutas'],
  L1: [book, 'Livros'],
  V1: [flower, 'Flores'],
}
function market() {
  const m =
    r === 0
      ? { 6: 'F1', 9: 'L1', 3: 'V1' }
      : r === 1
        ? { 2: 'F1', 14: 'L1', 8: 'V1' }
        : { 1: 'F2', 11: 'L1', 12: 'F1', 7: 'V1' }
  if (r === 2 && s.pos !== 1) {
    delete m[1]
    m[s.pos] = 'F2'
  }
  return m
}
function plant() {
  const m = market(),
    key = ['F1', 'L1', 'F2'][r],
    sel = r ? (s.focus >= 0 ? s.focus : r === 2 ? s.pos : -1) : s.focus
  const guide = tone === 'oops' && (!r || r === 1 || s.pos === 9),
    target = guide ? [6, 14, 9][r] : sel
  const [ln, cl] = pos(target)
  const head = (t, on) => '<b class="' + (on ? 'lit' : '') + '">' + t + '</b>'
  const grid =
    rep(4, (i) => head(i + 1, cl === i + 1 && target >= 0)) +
    rep(
      4,
      (i) =>
        head(i + 1, ln === i + 1) +
        rep(4, (j) => {
          const n = i * 4 + j,
            k = m[n],
            cmd = 'cell:' + n
          return btn(
            cmd,
            'Linha ' +
              (i + 1) +
              ', coluna ' +
              (j + 1) +
              (k ? ', ' + booth[k][1] + ' ' + k : ' livre'),
            k ? pic(booth[k][0]) + '<b>' + k + '</b>' : '<i></i>',
            'cell filled' +
              (sel === n ? ' on' : '') +
              (bad === cmd ? ' bad' : '') +
              ((ln === i + 1 || cl === j + 1) && sel >= 0
                ? guide
                  ? ' guideCell'
                  : ' across'
                : ''),
            false,
            // As setas do teclado andam pela planta; o Tab entra nela uma vez só.
            'aria-pressed="' +
              (sel === n) +
              '" tabindex="' +
              (n === Math.max(0, s.focus) ? 0 : -1) +
              '"',
          )
        }),
    )
  const field = (v, t, k) =>
    '<div class="coord' +
    (guide && r && v !== pos(target)[k] ? ' fixField' : '') +
    '"><b>' +
    t +
    '</b><div>' +
    (r
      ? btn('shift:' + k + ':-1', 'Diminuir ' + t + ', valor ' + v, icon('minus'), '', v === 1)
      : '') +
    '<strong>' +
    v +
    '</strong>' +
    (r
      ? btn('shift:' + k + ':1', 'Aumentar ' + t + ', valor ' + v, icon('plus'), '', v === 4)
      : '') +
    '</div></div>'
  return (
    '<div class="board"><div class="gridMap"><b class="cross">' +
    icon('map-pin') +
    '</b>' +
    grid +
    '</div><p class="axes">Linhas à esquerda &nbsp; · &nbsp; Colunas no alto</p></div>' +
    plano(
      'Ficha da banca',
      '<div class="ficha"><div class="identity">' +
        pic(stand(booth[key][0], key === 'L1' ? blue : red)) +
        '<strong>' +
        booth[key][1] +
        '</strong><b>' +
        key +
        '</b></div><div class="coords">' +
        field(s.line, 'Linha', 0) +
        field(s.col, 'Coluna', 1) +
        '</div></div>' +
        nota(
          'map-pin',
          !r
            ? 'V1 fica na linha 1 e na coluna 4.'
            : r === 1
              ? s.focus === 14
                ? 'L1 · Confira os números em azul.'
                : 'Procure o código L1 na planta.'
              : 'Destino da F2 · Linha 3, coluna 2',
        ),
    )
  )
}
const codes = ['P1', 'F2', 'T3', 'L4']
function queueView() {
  const parada = !r || (r === 1 && s.changed)
  const fila = s.list
    .map((v, i) =>
      peca(
        'item:' + i,
        'Posição ' + (i + 1) + ', ' + materials[v],
        '<b>' +
          (i + 1) +
          '</b>' +
          pic(stuff[v]) +
          '<span>' +
          materials[v] +
          '<small>' +
          codes[v] +
          '</small></span>' +
          (r ? icon(r === 1 ? 'trash-2' : 'arrow-up-down') : ''),
        s.focus === i,
        'item' +
          (parada ? ' filled' : '') +
          (r === 1 && s.changed && tone === 'oops' && s.list.indexOf(v) !== s.list.lastIndexOf(v)
            ? ' bad'
            : ''),
        parada,
      ),
    )
    .join('')
  return (
    '<div class="board">' +
    titulo('Fila de materiais', s.list.length + ' materiais') +
    '<div class="queue">' +
    fila +
    '</div></div>' +
    plano(
      r === 2 ? 'Encomenda' : r ? 'Retirar uma cópia' : 'Inserir a fita',
      !r
        ? '<div class="identity">' +
            pic(stuff[1]) +
            '<strong>Fita</strong><b>F2</b></div><div class="options">' +
            ['Antes do papel', 'Depois do papel', 'Depois da tinta', 'No fim']
              .map((t, i) => opcao('insert:' + i, t, s.focus === i, 'plus'))
              .join('') +
            '</div>'
        : r === 1
          ? nota('search', 'Códigos iguais indicam a mesma caixa.')
          : '<ol class="order">' +
            [2, 0, 3, 1]
              .map((v, i) => '<li><b>' + (i + 1) + '</b>' + pic(stuff[v]) + materials[v] + '</li>')
              .join('') +
            '</ol><div class="pair">' +
            tool('lift:-1', 'Subir', 'arrow-up', '', s.focus === 0) +
            tool('lift:1', 'Descer', 'arrow-down', '', s.focus === 3) +
            '</div>',
    )
  )
}
const selectedParts = () =>
  [
    [0, 3],
    [1, 2],
    [0, 1, 2, 3],
  ][r]
function components() {
  const keys = selectedParts()
  return (
    '<div class="board">' +
    titulo('A cabine') +
    '<div class="device">' +
    keys
      .map((i, n) => {
        const posta = s.links[i]
        return peca(
          'slot:' + i,
          tasks[i] + (posta >= 0 ? ', ' + parts[posta] : ', sem peça'),
          '<b>' +
            (n + 1) +
            '</b><span>' +
            tasks[i] +
            '</span><span class="socket' +
            (posta >= 0 ? ' cheio' : '') +
            '">' +
            (posta >= 0 ? pic(partsArt[posta]) + parts[posta] : icon('plus')) +
            '</span>',
          s.from === i,
          'function' + (posta >= 0 ? ' filled' : ''),
        )
      })
      .join('') +
    '</div></div>' +
    plano(
      'Escolha uma peça',
      '<div class="pieces">' +
        [3, 2, 0, 1]
          .filter((i) => keys.includes(i))
          .map((i) =>
            peca(
              'part:' + i,
              parts[i],
              pic(partsArt[i]) +
                '<span>' +
                parts[i] +
                '</span>' +
                (s.links.includes(i) ? '<em>' + icon('check') + '</em>' : ''),
              i === s.focus,
              'part',
            ),
          )
          .join('') +
        '</div>' +
        nota(
          'mouse-pointer-click',
          s.from >= 0
            ? 'Qual peça faz esse trabalho?'
            : s.focus >= 0
              ? 'Onde colocar a peça?'
              : ready()
                ? 'Confira ou troque duas peças.'
                : 'Toque na peça e na função.',
        ),
    )
  )
}
/** A tela da cabine: com a foto quando ela chegou, apagada quando não. */
const monitorArt = (comFoto) =>
  comFoto
    ? screen + shape(rect(10, 16, 80, 48, 3, 'none'), 4, yellow)
    : screen + rect(9, 15, 82, 49, 3, navy) + line('M41 39H59', '#79b0d8', 4)
/** Os dois caminhos da foto, no jogo e no laboratório. `presas` são as que ali não se desligam. */
function circuito({ off, phase }, presas = []) {
  const view = off !== 0 && off !== 1 && off !== 3,
    stored = off !== 0 && off !== 1 && off !== 2,
    show = phase >= 3
  const chave = (i) => {
    const estado = (off === i ? 'Desligad' : 'Ligad') + (i ? 'o' : 'a')
    const passou = phase >= [1, 2, 3, 3][i] && off !== i && off !== 0 && (i < 2 || off !== 1)
    return peca(
      'off:' + i,
      parts[i] +
        ' ' +
        estado.toLowerCase() +
        (i === 3 && show ? (view ? ', com foto' : ', sem foto') : ''),
      pic(i === 3 ? monitorArt(show && view) : partsArt[i]) +
        '<span>' +
        parts[i] +
        '</span><small>' +
        estado +
        '</small>',
      off === i,
      'switch filled' + (passou ? ' used' : ''),
      presas.includes(i),
    )
  }
  return (
    '<div class="circuit">' +
    chave(0) +
    icon('arrow-right') +
    chave(1) +
    svg(
      '0 0 38 120',
      line('M0 60H15V8H34M15 60V112H34M28 2L34 8L28 14M28 106L34 112L28 118', blue, 4),
      'branch',
    ) +
    '<div>' +
    chave(3) +
    chave(2) +
    '</div></div><div class="report">' +
    [view, stored]
      .map(
        (ok, i) =>
          '<div class="' +
          (show ? (ok ? 'deu' : 'faltou') : '') +
          '">' +
          icon(i ? 'hard-drive' : 'monitor') +
          (i ? 'Disco' : 'Tela') +
          '<b>' +
          (show ? (ok ? (i ? 'Salvou' : 'Exibiu') : i ? 'Não salvou' : 'Sem foto') : '?') +
          '</b></div>',
      )
      .join('') +
    '</div>'
  )
}
const caminhoDaFoto = () =>
  '<div class="pipe">' +
  rep(3, (i) => {
    const p = s.path[i],
      cmd = 'remove:' + i
    return (
      (i ? icon('arrow-right') : '') +
      btn(
        cmd,
        p != null ? 'Retirar ' + parts[p] : 'Passo ' + (i + 1),
        p != null
          ? pic(p === 3 ? monitorArt(s.phase >= 3) : partsArt[p]) + '<span>' + parts[p] + '</span>'
          : '<b>' + (i + 1) + '</b>',
        'step slot' +
          (p == null ? ' empty' : '') +
          (s.phase > i ? ' used' : '') +
          (bad === cmd ? ' bad' : ''),
        p == null,
      )
    )
  }) +
  '</div>' +
  nota(
    'camera',
    s.ran
      ? s.won
        ? 'A imagem chegou à tela.'
        : 'Confira o caminho da foto.'
      : 'Toque em uma peça para colocar. Toque de novo para tirar.',
  )
function testRoom() {
  return (
    '<div class="board">' +
    titulo('A cabine') +
    (r ? circuito(s, [0, 3]) : caminhoDaFoto()) +
    '</div>' +
    plano(
      !r ? 'Peças da cabine' : 'Sua previsão',
      !r
        ? '<div class="pieces">' +
            [2, 3, 0, 1]
              .map((i) =>
                peca(
                  'push:' + i,
                  parts[i],
                  pic(partsArt[i]) + '<span>' + parts[i] + '</span>',
                  s.path.includes(i),
                  'part',
                  s.path.length === 3 && !s.path.includes(i),
                ),
              )
              .join('') +
            '</div>'
        : '<div class="options">' +
            predictions
              .map((t, i) => opcao('guess:' + i, t, s.guess === i, 'circle-help'))
              .join('') +
            '</div>',
    )
  )
}
const pistas = [
  ['Equipe Sementinha', 'users'],
  ['12 de maio', 'calendar-days'],
  ['18 curtidas', 'star'],
]
/** Uma página da pesquisa: 0 é o Diário da horta, 1 é o Mural da feira. */
const umaPagina = (i) =>
  '<article class="page page' +
  i +
  '"><header>' +
  icon('globe') +
  (i ? 'Mural da feira' : 'Diário da horta') +
  '<small>Simulação</small></header><div class="paperbody">' +
  (i
    ? '<strong>Todo feijão brota em dois dias!</strong>' +
      shoots(10) +
      '<p>“É sempre assim. Espalhe!”</p><small>Sem autor ou data · 920 curtidas</small>'
    : '<strong>Como brotaram os feijões?</strong>' +
      shoots(4) +
      '<p>Plantamos 10 feijões. Em dois dias, 4 brotaram.</p>' +
      (r
        ? '<small>Equipe Sementinha · 12 de maio</small>'
        : '<div class="evidence">' +
          [2, 1, 0]
            .map((n) => {
              const [t, desenho] = pistas[n]
              return peca('proof:' + n, t, icon(desenho) + t, s.proof.includes(n))
            })
            .join('') +
          '</div>')) +
  '</div></article>'
function sources() {
  if (!r)
    return (
      '<div class="board">' +
      umaPagina(0) +
      '</div>' +
      plano(
        'Marque na página',
        '<div class="tags">' +
          ['Autoria', 'Data']
            .map((t, i) => '<b>' + icon(['user-round', 'calendar-days'][i]) + t + '</b>')
            .join('') +
          '</div>' +
          nota('scan-search', s.proof.length + ' de 2 pistas marcadas'),
      )
    )
  if (r === 1)
    return (
      '<div class="board"><div class="dual">' +
      umaPagina(0) +
      umaPagina(1) +
      '</div></div>' +
      plano(
        'Qual relata o teste?',
        '<div class="options">' +
          opcao('which:1', 'Mural da feira', s.which === 1, 'newspaper') +
          opcao('which:0', 'Diário da horta', s.which === 0, 'book-open') +
          '</div>',
      )
    )
  return (
    '<div class="board">' +
    titulo('Qual fonte ajuda a conferir?') +
    ['Blog da vila', 'Turma do Ipê']
      .map((t, i) =>
        peca(
          'which:' + i,
          readings[2 + i],
          '<span><b>' +
            icon(i ? 'book-open' : 'newspaper') +
            t +
            '</b><small>Simulação</small></span><span>' +
            (i
              ? 'Plantamos 10 feijões. No segundo dia, só 3 tinham brotado.'
              : 'Segundo o mural da feira, todo feijão brota em dois dias.') +
            '</span>',
          s.which === i,
          'fonte',
        ),
      )
      .join('') +
    '</div>' +
    plano(
      'Por que consultar?',
      '<div class="options">' +
        opcao('why:1', msg.proofB, s.why === 1, 'newspaper') +
        opcao('why:0', msg.proofA, s.why === 0, 'search') +
        '</div>',
    )
  )
}
const nomesDaFigura = ['Câmera', 'Botão', 'Monitor', 'Disco']
function manual() {
  const im = !s.won && s.tab === 1
  const rows = rep(r === 2 ? 4 : 3, (i) => {
    const t = s.lines[i],
      p = r === 1 || i > 2 ? s.stamp[i] : i
    return peca(
      'line:' + i,
      'Passo ' + (i + 1) + (t != null ? ' ' + steps[t] : ''),
      '<b>' +
        (i + 1) +
        '</b>' +
        (r ? (p >= 0 ? pic(guideArt[p]) : icon('image', 'pic')) : '') +
        '<span>' +
        (t != null ? steps[t] : 'Adicionar frase') +
        '</span>' +
        (!r && t != null ? icon('x') : ''),
      im && s.edit === i,
      'slot line' + (t == null ? ' empty' : ''),
      (r === 2 && i < 3) || (r === 0 && t == null),
    )
  })
  const guia =
    '<div class="board guia" style="--theme:' +
    scheme[s.theme] +
    '">' +
    coverHeading() +
    rows +
    '</div>'
  if (s.won && r === 2)
    return (
      guia +
      plano(
        'Guia da feira pronto!',
        tool('cover', 'Personalizar capa', 'pencil-line', 'livre') +
          nota(
            'book-open',
            'Você pode abrir o guia em “Meu guia”, no alto do jogo, e seguir as instruções sem olhar o modelo.',
          ),
      )
    )
  const abas =
    r === 2
      ? '<div class="pair">' +
        ['Texto', 'Imagem']
          .map((t, i) => peca('tab:' + i, t, icon(i ? 'image' : 'file-text') + t, s.tab === i))
          .join('') +
        '</div>'
      : ''
  const frases =
    '<div class="options">' +
    (r ? [4, 3] : [2, 0, 1])
      .map((i) => opcao('write:' + i, steps[i], s.lines.includes(i), 'plus'))
      .join('') +
    '</div>'
  const figuras =
    '<div class="stickers">' +
    [3, 1, 0, 2]
      .map((i) =>
        peca(
          'stamp:' + i,
          nomesDaFigura[i] + ', passo ' + (s.edit + 1),
          pic(guideArt[i]),
          s.stamp[s.edit] === i,
        ),
      )
      .join('') +
    '</div>' +
    cores('theme', s.theme)
  return (
    guia +
    plano(
      r === 2 ? 'Editar o guia' : r ? 'Editor de imagens' : 'Editor de texto',
      abas +
        (im ? figuras : frases) +
        (r === 1 ? nota('image', 'Escolha a figura do passo ' + (s.edit + 1) + '.') : ''),
    )
  )
}
/** As três cores da capa, no jogo (`theme`) e na janela (`dye`). */
const cores = (cmd, qual) =>
  '<div class="palette" role="group" aria-label="Cor da capa"><b>Cor</b>' +
  scheme
    .map((c, i) =>
      peca(
        cmd + ':' + i,
        ['Azul', 'Verde', 'Roxo'][i],
        '<i style="background:' + c + '">' + (qual === i ? icon('check') : '') + '</i>',
        qual === i,
      ),
    )
    .join('') +
  '</div>'
const scene = () => [plant, queueView, components, testRoom, sources, manual][id]()
const action = () => (id === 3 ? 'Testar' : 'Conferir')
const actionIcon = () => (id === 3 ? 'play' : 'check')

/** O que ainda falta fazer antes de conferir, com o nome da coisa. */
function falta() {
  switch (id) {
    case 0:
      return [
        'Falta tocar na casa da planta.',
        'Falta ajustar a ficha da banca.',
        'Falta mover a banca F2.',
      ][r]
    case 1:
      return [
        'Falta escolher o lugar da fita.',
        'Falta retirar uma das cópias.',
        'Falta mudar um material de lugar.',
      ][r]
    case 2:
      return ['Falta escolher a peça para:', tasks[selectedParts().find((i) => s.links[i] < 0)]]
    case 3:
      return !r
        ? 'Falta colocar uma peça no caminho da foto.'
        : s.off < 0
          ? 'Falta desligar uma peça.'
          : 'Falta escolher a sua previsão.'
    case 4:
      return !r
        ? s.proof.length
          ? 'Falta marcar mais uma pista na página.'
          : 'Falta marcar duas pistas na página.'
        : s.which < 0
          ? 'Falta escolher uma das páginas.'
          : 'Falta escolher o motivo.'
    case 5:
      return !r
        ? 'Falta escolher uma frase para o guia.'
        : r === 1
          ? ['Falta escolher a figura para:', steps[s.stamp.indexOf(-1)]]
          : s.lines.length < 4
            ? 'Falta escolher a frase do último passo.'
            : 'Falta escolher a figura do último passo.'
  }
}
function ready() {
  switch (id) {
    case 0:
      return !r ? s.focus >= 0 : r === 1 ? s.changed : s.pos !== 1
    case 1:
      return s.changed
    case 2:
      return selectedParts().every((i) => s.links[i] >= 0)
    case 3:
      return r ? s.off >= 0 && s.guess >= 0 : s.path.length === 3
    case 4:
      return !r ? s.proof.length === 2 : r === 1 ? s.which >= 0 : s.which >= 0 && s.why >= 0
    case 5:
      return !r
        ? s.lines.length === 3
        : r === 1
          ? s.stamp.slice(0, 3).every((v) => v >= 0)
          : s.lines.length === 4 && s.stamp[3] >= 0
  }
}

const dizer = (t, tom = 'tip') => {
  say = t
  tone = tom
}
function attach(i) {
  const old = s.links.indexOf(s.focus)
  if (old >= 0) s.links[old] = s.links[i]
  s.links[i] = s.focus
  s.focus = s.from = -1
}
/** Na fila, quem muda de lugar desliza do ponto em que estava. */
function deslizar() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const antes = new Map(
    [...palco.querySelectorAll('.item')].map((b, i) => [s.list[i], b.getBoundingClientRect().top]),
  )
  queueMicrotask(() => {
    for (const [i, b] of palco.querySelectorAll('.item').entries()) {
      const y = antes.get(s.list[i])
      b.animate(
        [
          y == null
            ? { transform: 'scale(.89)', opacity: 0.3 }
            : { transform: 'translateY(' + (y - b.getBoundingClientRect().top) + 'px)' },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 210, easing: 'ease-out' },
      )
    }
  })
}
function move(k, a, b) {
  s.ran = false
  s.phase = 0
  if (id === 1) deslizar()
  if (k === 'cell') {
    if (r !== 2) {
      s.focus = a
      if (r === 1) dizer(a === 14 ? msg.locate : msg.find, a === 14 ? 'tip' : 'oops')
      return
    }
    const key = market()[a]
    if (key === 'F2') {
      s.focus = s.focus === a ? -1 : a
      if (s.focus >= 0) dizer(msg.dest)
      return
    }
    if (s.focus < 0) return dizer(msg.different, 'oops')
    if (key) return dizer(msg.occupied, 'oops')
    s.pos = a
    s.focus = -1
    dizer(msg.moved)
  }
  if (k === 'shift') {
    s[a ? 'col' : 'line'] += b
    s.changed = true
  }
  if (k === 'insert') {
    s.list = [0, 2, 3]
    s.list.splice(a, 0, 1)
    s.focus = a
    s.changed = true
  }
  if (k === 'item') {
    if (r === 1) {
      s.list.splice(a, 1)
      s.changed = true
    } else {
      s.focus = a
      dizer(msg.select)
    }
  }
  if (k === 'lift') {
    if (s.focus < 0) return dizer('Falta tocar no material que vai mudar.', 'info')
    const i = s.focus,
      j = i + a
    ;[s.list[i], s.list[j]] = [s.list[j], s.list[i]]
    s.focus = j
    s.changed = true
  }
  if (k === 'part') {
    s.focus = s.focus === a ? -1 : a
    if (s.from >= 0) attach(s.from)
    else if (s.focus >= 0) dizer(s.links.includes(a) && ready() ? msg.replace : msg.assign)
  }
  if (k === 'slot') {
    if (s.focus >= 0) attach(a)
    else {
      s.from = s.from === a ? -1 : a
      if (s.from >= 0 && ready()) dizer(msg.change)
    }
  }
  if (k === 'push') {
    if (s.path.includes(a)) s.path.splice(s.path.indexOf(a), 1)
    else s.path.push(a)
  }
  if (k === 'remove') s.path.splice(a, 1)
  if (k === 'off') {
    s.off = s.off === a ? -1 : a
    s.guess = -1
    if (s.off >= 0) dizer(msg.predict)
  }
  if (k === 'guess') s.guess = a
  if (k === 'proof') {
    if (s.proof.includes(a)) s.proof = s.proof.filter((n) => n !== a)
    else s.proof = [...s.proof.slice(-1), a]
  }
  if (k === 'which') s.which = a
  if (k === 'why') s.why = a
  if (k === 'line') {
    if (!r) s.lines.splice(a, 1)
    else {
      s.edit = a
      s.tab = 1
    }
  }
  if (k === 'tab') s.tab = a
  if (k === 'write') {
    if (!r) {
      if (s.lines.includes(a)) s.lines.splice(s.lines.indexOf(a), 1)
      else s.lines.push(a)
    } else {
      s.lines[3] = a
      s.tab = 1
      dizer(msg.picture)
    }
  }
  if (k === 'stamp') {
    s.stamp[s.edit] = a
    if (r === 1) {
      const n = s.stamp.slice(0, 3).indexOf(-1)
      if (n >= 0) s.edit = n
    }
  }
  if (k === 'theme') s.theme = a
}
function check() {
  switch (id) {
    case 0:
      if (!r) {
        if (s.focus !== 6) return fail(s.focus === 9 ? msg.swap : msg.cell, 'cell:' + s.focus)
      } else {
        if (r === 2 && s.pos !== 9) return fail(msg.place, 'cell:' + s.pos)
        const [line, col] = pos(r === 1 ? 14 : 9)
        if (s.line !== line || s.col !== col)
          return fail(
            s.line === col && s.col === line
              ? msg.swap
              : s.line === line
                ? msg.col
                : s.col === col
                  ? msg.line
                  : msg.record,
          )
      }
      break
    case 1: {
      const wanted = [
          [0, 1, 2, 3],
          [0, 3, 2],
          [2, 0, 3, 1],
        ][r],
        n = s.list.findIndex((v, i) => v !== wanted[i])
      if (n >= 0)
        return fail(
          [msg.list, msg.duplicate, msg.priority][r],
          r === 1 ? '' : 'item:' + (r ? n : s.focus),
        )
      break
    }
    case 2: {
      const n = selectedParts().find((i) => s.links[i] !== i)
      if (n !== undefined) return fail(msg.piece, 'slot:' + n)
      break
    }
    case 3:
      return s.off === [-1, 2, 1][r] ? testar() : fail(msg.unplug, 'off:' + s.off)
    case 4:
      if (!r && s.proof.includes(2)) return fail(msg.mark, 'proof:2')
      if (r === 1 && s.which !== 0) return fail(msg.diary, 'which:1')
      if (r === 2 && s.which !== 1) return fail(msg.sourceCheck, 'which:0')
      if (r === 2 && s.why !== 0) return fail(msg.reason, 'why:1')
      break
    case 5:
      if (!r) {
        const n = s.lines.findIndex((x, i) => i !== x)
        if (n >= 0) return fail(msg.order, 'line:' + n)
      }
      if (r === 1) {
        const n = s.stamp.slice(0, 3).findIndex((x, i) => i !== x)
        if (n >= 0) {
          s.edit = n
          return fail(msg.match, 'line:' + n)
        }
      }
      if (r === 2 && s.lines[3] !== 3) {
        s.tab = 0
        return fail(msg.last, 'line:3')
      }
      if (r === 2 && s.stamp[3] !== 3) {
        s.tab = 1
        return fail(msg.match, 'line:3')
      }
  }
  win()
}
/** A foto anda pela cabine, uma peça por vez, e para na primeira fora do lugar. */
function testar(deNovo = false) {
  const errada = r ? -1 : s.path.findIndex((p, i) => p !== [0, 1, 3][i])
  s.phase = 0
  s.ran = false
  animate(
    (i) => {
      if (i !== errada) s.phase = i + 1
    },
    errada < 0 ? 3 : errada + 1,
    () => {
      s.ran = true
      if (errada >= 0) return fail(msg.route, 'remove:' + errada)
      if (deNovo) return tell(row()[3], 'yes')
      if (r && s.guess !== r) return fail(r === 1 ? msg.disk : msg.cpu, 'guess:' + s.guess)
      win()
    },
    490,
  )
}

// Cada resposta deriva da jogada. O serviço valida o resultado com o manifesto.
function answer(i, j, state) {
  const parts = ['camera', 'cpu', 'disk', 'monitor']
  switch (i) {
    case 0:
      return !j
        ? 'cell-' + state.focus
        : (j === 2 ? 'cell' + state.pos + '-' : '') + 'row' + state.line + '-col' + state.col
    case 1:
      return state.list.map((n) => ['paper', 'tape', 'ink', 'pencils'][n])
    case 2:
      return state.links.filter((n) => n >= 0).map((n) => parts[n])
    case 3:
      return !j ? state.path.map((n) => parts[n]) : parts[state.off] + '-' + state.guess
    case 4:
      return !j
        ? 'proof' + [...state.proof].sort().join('')
        : 'source' + state.which + (j === 2 ? '-why' + state.why : '')
    case 5:
      return !j
        ? state.lines.map((n) => ['look', 'click', 'show'][n])
        : j === 1
          ? state.stamp.slice(0, 3).map((n) => ['camera', 'button', 'monitor'][n])
          : 'line' + state.lines[3] + '-' + ['camera', 'button', 'monitor', 'disk'][state.stamp[3]]
    default:
      throw Error('Jogo desconhecido')
  }
}

// O que este nível tem de seu na tela comum (`computacao-comum/tela.js`).
Object.assign(nivel, {
  lugar: () => ['feira', 'oficina', 'festival', 'festival', 'horta', 'atelie'][id],
  diario: false,
  noPalco: () => (id === 5 && data.manual ? [['myGuide', 'Meu guia', 'book-open']] : []),
  depois: () =>
    id === 3
      ? [r === 2 ? botao('lab', 'Explorar', 'cpu') : botao('rever', 'Rever', 'rotate-ccw')]
      : id === 5 && r === 2
        ? [botao('file', 'Baixar guia', 'download')]
        : [],
  noFim: () =>
    id === 3
      ? [botao('lab', 'Laboratório da cabine', 'cpu')]
      : id === 5
        ? [botao('myGuide', 'Meu guia', 'book-open')]
        : [],
  comando(k) {
    if (k === 'rever' && s.won) testar(true)
    else if (k === 'file') download()
    else return false
    return true
  },
  naJanela: (k, a) => (janela === 'lab' ? mexerNoLaboratorio(k, a) : mexerNaCapa(k, a)),
  aoAbrir() {
    s.phase = 0
    s.ran = false
  },
  aoGanhar() {
    if (id !== 5) return
    data.theme = s.theme
    if (r !== 2) return
    data.manual = true
    data.savedTheme = s.theme
  },
  testando: () => msg.testing,
  leitura: () =>
    [
      () => (r ? '' : msg.firstCard),
      () =>
        r === 2 ? msg.seqC : s.changed ? s.list.map((i) => materials[i]) : r ? msg.seqB : msg.seqA,
      () => selectedParts().map((i) => tasks[i]),
      () => (r ? predictions : ''),
      () => (r === 2 ? [...readings.slice(2), msg.proofB, msg.proofA] : readings.slice(0, r + 1)),
      () => (r === 2 ? steps.slice(3, 5) : steps.slice(0, 3)),
    ][id](),
  adulto: {
    ...nivel.adulto,
    ajuda:
      'A criança pode consultar a dica e refazer a montagem. As páginas de pesquisa são fictícias. A cabine usa desenhos e não acessa a câmera.',
    guarda: 'A capa do guia, os rascunhos e as preferências',
    botoes: () => (data.manual ? [botao('myGuide', 'Meu guia', 'book-open')] : []),
  },
})
document.addEventListener('keydown', (e) => {
  const cell = !modal.open && e.key.startsWith('Arrow') && e.target.closest('.cell')
  if (!cell) return
  e.preventDefault()
  const i = +cell.dataset.go.split(':')[1]
  const passo = {
    ArrowRight: i % 4 === 3 ? 0 : 1,
    ArrowLeft: i % 4 === 0 ? 0 : -1,
    ArrowDown: i < 12 ? 4 : 0,
    ArrowUp: i > 3 ? -4 : 0,
  }[e.key]
  const outra = palco.querySelector('[data-go="cell:' + (i + passo) + '"]')
  cell.tabIndex = -1
  outra.tabIndex = 0
  outra.focus()
})

// ── O laboratório da cabine ──
function laboratorio() {
  studio ??= { off: -1, phase: 0, diz: msg.experiment }
  return {
    largura: 'larga',
    titulo: 'Laboratório da cabine',
    frase: 'Desligue uma peça por vez. Veja o que muda na tela e no disco.',
    textos: [studio.diz],
    cru: circuito(studio) + '<p class="note" role="status">' + studio.diz + '</p>',
    acoes: [
      {
        nome: 'Ligar tudo',
        papel: 'outro',
        icone: { corpo: icons.power },
        desligado: studio.off < 0,
        liga: { 'data-go': 'power' },
      },
    ],
  }
}
/** Cada toque refaz o teste; um toque no meio deixa o anterior para trás. */
let testes = 0
async function mexerNoLaboratorio(k, a) {
  const x = studio,
    teste = ++testes
  const mostrar = () => {
    show('lab')
    if (keyboard) modal.querySelector('[data-go="off:' + Math.max(0, x.off) + '"]').focus()
  }
  x.off = k === 'power' || x.off === a ? -1 : a
  x.diz = msg.testing
  for (x.phase = 0; x.phase < 3; x.phase++) {
    mostrar()
    await new Promise((ok) => setTimeout(ok, 490))
    if (studio !== x || teste !== testes) return
  }
  x.diz = [msg.noCam, msg.labCpu, msg.labDisk, msg.noScreen][x.off] ?? msg.allOn
  mostrar()
  if (data.auto) speak(x.diz)
}

// ── A capa do guia ──
const coverArt = [lens, flower, chip, fruit],
  defaultTitle = 'Como usar a cabine'
const cleanTitle = (v) =>
  String(v || '')
    .normalize('NFC')
    .replace(/[^\p{L}\p{N}\p{M} !?,.\-–&+()]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 24) || defaultTitle
const coverNumber = (i) => (Number.isInteger(i) && i >= 0 && i < 4 ? i : 0)
const coverHeading = () =>
  btn(
    'cover',
    'Editar título e capa do guia',
    pic(coverArt[coverNumber(data.badge)]) +
      '<span>' +
      esc(cleanTitle(data.heading)) +
      '</span>' +
      icon('pencil-line'),
    'coverHeading livre',
  )
const amostra = ({ heading, badge, theme }) =>
  janela === 'myGuide'
    ? makePoster(cleanTitle(heading), badge, scheme[theme])
    : '<div class="sampleHead" style="background:' +
      scheme[theme] +
      '"><span><small>FEIRA DAS INVENÇÕES</small><strong>' +
      esc(cleanTitle(heading)) +
      '</strong></span>' +
      pic(coverArt[badge]) +
      '</div>'
/** A janela da capa. Depois de pronto, o guia inteiro aparece ao lado e pode ser baixado. */
function capa(pronto) {
  studio ??= {
    heading: cleanTitle(data.heading),
    badge: coverNumber(data.badge),
    theme: pronto ? data.savedTheme : s.theme,
  }
  return {
    largura: 'larga',
    titulo: pronto ? 'Meu guia da feira' : 'Crie a capa',
    cru:
      '<div class="capaEGuia' +
      (pronto ? ' lado' : '') +
      '"><div class="sample">' +
      amostra(studio) +
      '</div><div class="coverFields"><div class="kz-campo"><label for="titulo-do-guia">Título do guia</label><input id="titulo-do-guia" class="kz-campo__caixa" data-estudo="heading" maxlength="24" autocomplete="off" placeholder="' +
      defaultTitle +
      '" aria-describedby="sem-dados" value="' +
      esc(studio.heading) +
      '"><span id="sem-dados" class="kz-campo__ajuda">Use um título curto, sem dados pessoais.</span></div><b>Ilustração</b><div class="stickers">' +
      ['Câmera', 'Flor', 'Processador', 'Maçã']
        .map((nome, i) => peca('badge:' + i, nome, pic(coverArt[i]), studio.badge === i))
        .join('') +
      '</div>' +
      cores('dye', studio.theme) +
      '</div></div>',
    acoes: [
      ...(pronto ? [botao('getCopy', 'Baixar guia', 'download')] : []),
      {
        nome: 'Salvar capa',
        papel: 'terminar',
        icone: { corpo: icons.check },
        liga: { 'data-go': 'apply' },
      },
    ],
  }
}
Object.assign(janelas, {
  lab: laboratorio,
  cover: () => capa(false),
  myGuide: () => capa(true),
})
document.addEventListener('input', ({ target }) => {
  if (target.dataset.estudo === 'heading')
    modal.querySelector('.sample').innerHTML = amostra(studio)
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.isComposing && e.target.dataset?.estudo === 'heading') act('apply')
})
function mexerNaCapa(k, a) {
  if (k === 'badge') studio.badge = a
  if (k === 'dye') studio.theme = a
  if (k === 'badge' || k === 'dye') show(janela)
  if (k === 'getCopy') download(studio)
  if (k !== 'apply') return
  const { heading, badge, theme } = studio
  data.heading = cleanTitle(heading)
  data.badge = badge
  data.theme = theme
  if (janela === 'myGuide' || (s.won && r === 2)) data.savedTheme = theme
  fechar()
  if (id === 5 && !fim) {
    s.theme = theme
    persist()
    render()
    if (keyboard) palco.querySelector('.coverHeading').focus()
  }
  save()
  return true
}
function makePoster(heading, badge, c) {
  const ctx = document.createElement('canvas').getContext('2d')
  ctx.font = 'bold 53px sans-serif'
  const size = Math.min(53, Math.floor((53 * 552) / Math.max(ctx.measureText(heading).width, 1)))
  const txt = (x, y, str, size, color = ink) =>
    '<text x="' +
    x +
    '" y="' +
    y +
    '" font-family="sans-serif" fill="' +
    color +
    '" font-size="' +
    size +
    '" font-weight="bold">' +
    str +
    '</text>'
  return svg(
    '0 0 900 1060',
    rect(0, 0, 900, 1060, 0, '#eef4ff') +
      rect(35, 35, 830, 990, 30, white) +
      rect(55, 55, 790, 174, 22, c) +
      txt(100, 115, 'FEIRA DAS INVENÇÕES', 25, white) +
      txt(100, 174, esc(heading), size, white) +
      g(679, 72, 1.4, coverArt[badge]) +
      steps
        .slice(0, 4)
        .map((t, i) =>
          g(
            55,
            249 + 186 * i,
            1,
            rect(0, 0, 790, 168, 22, '#eef4ff') +
              ball(62, 84, 34, c) +
              txt(51, 97, i + 1, 36, white) +
              g(120, 19, 1.29, guideArt[i]) +
              txt(273, 98, t, 35),
          ),
        )
        .join(''),
  )
}
async function download(capa = { ...data, theme: id === 5 ? s.theme : data.savedTheme }) {
  const poster = makePoster(
    cleanTitle(capa.heading),
    coverNumber(capa.badge),
    scheme[capa.theme],
  ).replace('<svg ', '<svg width="1800" height="2120" ')
  const img = new Image(),
    cn = document.createElement('canvas')
  try {
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(poster)
    await img.decode()
    cn.width = 1800
    cn.height = 2120
    cn.getContext('2d').drawImage(img, 0, 0)
    const png = await new Promise((done) => cn.toBlob(done, 'image/png'))
    if (!png) throw Error()
    port.postMessage({ type: 'manual', png })
  } catch {
    const aviso = 'Não foi possível criar a imagem do guia. Tente novamente.'
    if (modal.open)
      modal
        .querySelector('.do-jogo')
        ?.insertAdjacentHTML('beforeend', '<p role="alert">' + aviso + '</p>')
    else if (id === 5) tell(aviso, 'oops')
  }
}
comecar()
