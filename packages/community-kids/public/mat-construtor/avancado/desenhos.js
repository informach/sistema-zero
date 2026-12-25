function fit() {
  const panel = document.querySelector('article'),
    content = get('inside')
  const cs = getComputedStyle(panel)
  const h = panel.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)
  const w = panel.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
  if (h < 10 || w < 10) return
  function fits(z) {
    content.style.zoom = z
    const box = content.getBoundingClientRect()
    return box.height <= h + 1 && content.scrollWidth * z <= w + 1
  }
  panel.classList.remove('room')
  if (fits(1)) return
  let lo = 0.25,
    hi = 1
  for (let k = 0; k < 6; k++) {
    const test = (lo + hi) / 2
    if (fits(test)) lo = test
    else hi = test
  }
  if (lo < 0.83) {
    content.style.zoom = 0.83
    panel.classList.add('room')
  } else content.style.zoom = lo
}
new ResizeObserver(fit).observe(document.querySelector('article'))
document.fonts.ready.then(fit)
function stats() {
  solved = games[game].slice(1, 4).map((ids) => ids.some(complete))
  get('no').innerText = game + 1
  progress.innerHTML =
    '<div class=stars>' +
    range(3)
      .map(
        (j) =>
          (j ? '<i class="' + (j <= round ? 'done' : '') + '"></i>' : '') +
          '<button aria-label="Rodada ' +
          (j + 1) +
          '" class="' +
          (solved[j] ? 'won ' : '') +
          (j === round ? 'current' : '') +
          '" aria-current="' +
          (j === round ? 'step' : 'false') +
          '" onclick="jump(' +
          j +
          ')"><svg viewBox="0 0 24 24"><path d="m12 2 3.1 6.6 7.2 1-5.2 5.1 1.3 7.1-6.4-3.4-6.4 3.4 1.3-7.1-5.2-5.1 7.2-1Z"/></svg></button>',
      )
      .join('') +
    '</div>'
}
const svg = (w, h, inside) =>
    '<svg class=art viewBox="0 0 ' +
    w +
    ' ' +
    h +
    '" fill="none" stroke="#172541" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    inside +
    '</svg>',
  rep = (n, f) => range(n).map(f).join(''),
  rect = (x, y, w, h, c, r = 5) =>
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
    '"/>',
  pt = (x, y, r, c) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/>',
  tx = (x, y, t, size = 18, c = '#172541') =>
    '<text x="' +
    x +
    '" y="' +
    y +
    '" fill="' +
    c +
    '" stroke="none" text-anchor="middle" font-family="Baloo" font-weight="800" font-size="' +
    size +
    '">' +
    t +
    '</text>',
  path = (d, c = 'none') => '<path d="' + d + '" fill="' + c + '"/>',
  gold = '#ffc02e',
  blue = '#5e9bff',
  red = '#ff8469',
  mint = '#44d4b1'
const cards = (h) => '<div class=cards>' + h + '</div>',
  cap = (t) => '<div class=caption>' + t + '</div>',
  note = (t) => '<div class=hintline>' + t + '</div>',
  mat = (h) => '<div class=mat>' + h + '</div>',
  num = (t, on = false) => '<span class="tileNum ' + (on ? 'hot' : '') + '">' + t + '</span>',
  grid = (x, h, w = 52) =>
    '<div class=cells style="grid-template-columns:repeat(' +
    x +
    ',minmax(0,' +
    w +
    'px));width:100%">' +
    h +
    '</div>'
const tap = (t, action, on = false, extra = '') => btn(t, action + ';change()', on, extra)
function counter(label, key, max = 30, step = 1, min = 0) {
  return cards(
    tap(
      '−',
      's.' + key + '=Math.max(' + min + ',s.' + key + '-' + step + ')',
      false,
      'aria-label="Diminuir ' + label + '"',
    ) +
      num(s[key] + ' ' + label) +
      tap(
        '+',
        's.' + key + '=Math.min(' + max + ',s.' + key + '+' + step + ')',
        false,
        'aria-label="Aumentar ' + label + '"',
      ),
  )
}
const paint = (x, y, c) =>
  grid(
    x,
    rep(x * y, (j) =>
      btn(
        s.a.includes(j) ? '✓' : '·',
        'toggle(' + j + ')',
        s.a.includes(j),
        'aria-label="Casa ' + (j + 1) + '"',
      ),
    ),
    c,
  )
const fruit = (type, x, y, r = 1) =>
  '<g transform="translate(' +
  x +
  ' ' +
  y +
  ') scale(' +
  r +
  ')" stroke-width="2.4">' +
  path('M0 -12Q-2 -26 6 -29') +
  path('M0 -22Q-13 -34 -19 -26Q-13 -15 0 -22', '#51b562') +
  (type === 0
    ? path(
        'M-10 -12Q-9 -23 0 -22Q10 -21 11 -9C10 -2 25 5 19 17C14 30 -15 30 -20 14Q-22 6 -15 -1Z',
        '#c4de47',
      )
    : type === 1
      ? path('M0 -13C-20 -24 -30 -6 -17 16Q-10 28 0 23Q15 30 21 6C27 -12 13 -22 0 -13', '#ff6560')
      : type === 2
        ? '<ellipse cy="3" rx="17" ry="21" fill="#9056c4"/>'
        : pt(0, 3, 19, '#ffa626')) +
  '<ellipse cx="-8" cy="3" rx="4" ry="7" fill="white" opacity=".6" stroke="none"/></g>'
function beam(l, r, text, fill) {
  const dy = Math.max(-25, Math.min(25, (r - l) * 7))
  return svg(
    390,
    180,
    rect(139, 159, 112, 13, '#8ea5cb') +
      path('M166 159L195 70L224 159Z', gold) +
      path('M62 ' + (74 - dy) + ' L328 ' + (74 + dy)) +
      pt(195, 74, 10, '#ffad28') +
      [0, 1]
        .map((j) => {
          const y = 74 + (j ? dy : -dy)
          return (
            '<g transform="translate(' +
            (j ? 328 : 62) +
            ' ' +
            y +
            ')">' +
            path('M-57 4Q-52 25 0 25Q52 25 57 4Z', j ? '#c7dbff' : '#85dbc6') +
            path('M-58 4H58') +
            (j ? (String(fill).startsWith('<') ? fill : tx(0, -12, fill, 22)) : text) +
            '</g>'
          )
        })
        .join(''),
  )
}
function route(x, y) {
  let [px, py] = [0, 0],
    trace = [[px, py]],
    record = [11, 13].includes(game),
    focus = game === 13 || i === 42
  let blocks = i === 76 ? ['1,0', '1,1'] : [],
    dirs = [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ]
  for (let j of s.a) {
    px += dirs[j][0]
    py += dirs[j][1]
    trace.push([px, py])
  }
  const unit = Math.min(78, 326 / x, 190 / y),
    X = (u) => 26 + u * unit,
    Y = (v) => 28 + (y - v) * unit
  const point = i === 42 ? 1 + s.m : x - 1,
    through = (t) => t.slice(0, point + 1).split('1').length === 2
  let h =
    rep(x + 1, (k) => path('M' + X(k) + ' 28V' + Y(0))) +
    rep(y + 1, (k) => path('M26 ' + Y(k) + 'H' + X(x)))
  h += rep(x + 1, (k) =>
    rep(y + 1, (j) =>
      pt(
        X(k),
        Y(j),
        blocks.includes(k + ',' + j) ? 13 : 4,
        blocks.includes(k + ',' + j) ? '#24324b' : 'white',
      ),
    ),
  )
  h += pt(X(0), Y(0), 8, '#46cdad')
  if (i !== 58) h += tx(X(x), Y(y) - 7, '★', 24, '#bb7100')
  if (i === 58) h += tx(25, 16, 'N ↑', 16)
  h +=
    '<polyline points="' +
    trace.map(([u, v]) => X(u) + ',' + Y(v)).join(' ') +
    '" stroke="#1b63ee" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>'
  if (focus) h += pt(X(point), Y(1), 10, '#eb447f')
  h +=
    pt(X(px), Y(py), 13, gold) +
    pt(X(px) - 5, Y(py) - 2, 1.5, '#12284b') +
    pt(X(px) + 5, Y(py) - 2, 1.5, '#12284b')
  let controls =
    dirs
      .map(([u, v], j) =>
        record && j > 1
          ? ''
          : tap(
              '<span class=arrow>' + '→↑←↓'[j] + '</span>',
              's.a.push(' + j + ')',
              false,
              'aria-label="' +
                ['Direita', 'Cima', 'Esquerda', 'Baixo'][j] +
                '" ' +
                (px + u < 0 ||
                px + u > x ||
                py + v < 0 ||
                py + v > y ||
                blocks.includes(px + u + ',' + (py + v))
                  ? 'disabled'
                  : ''),
            ),
      )
      .join('') +
    tap('↶', 's.a.pop()', false, 'aria-label="Desfazer passo" ' + (!s.a.length ? 'disabled' : ''))
  let end = px === x && py === y,
    route = s.a.join(''),
    image = svg(X(x) + 26, Y(0) + 26, h)
  if (record) {
    let seen = s.b.includes(route)
    controls += tap(
      seen ? 'Já guardei' : 'Guardar',
      "s.b.push(s.a.join(''));s.a=[]",
      false,
      end && !seen ? '' : 'disabled',
    )
    let pass = s.b.filter(through).length
    if (!s.b.length) need = 'Chegue à estrela e guarde um caminho.'
    if (game === 13 && (!pass || pass === s.b.length))
      need = 'Guarde ao menos um caminho pelo ponto rosa e um por fora.'
    let label = focus
      ? 'Pelo ponto · ' + pass + '　Por fora · ' + (s.b.length - pass)
      : 'Rotas guardadas · ' + s.b.length
    window.routesList = () => {
      library.className = 'adult explain'
      library.innerHTML =
        '<div class=panelHead><h2>Rotas guardadas</h2>' +
        btn('×', 'library.close()', false, 'aria-label="Fechar"') +
        '</div><section><p>' +
        label +
        '</p><div class=caseList>' +
        s.b
          .map((t, j) =>
            btn(
              j +
                1 +
                ' · ' +
                [...t].map((z) => 'DC'[z]).join(' ') +
                (focus ? (through(t) ? ' · pelo ponto' : ' · por fora') : ''),
              'library.close();s.a=[...s.b[' + j + ']].map(Number);change()',
            ),
          )
          .join('') +
        '</div><p>D é direita e C é cima. Toque em uma rota para ver o traçado.</p></section>'
      library.showModal()
      library.scrollTop = 0
    }
    return (
      image +
      cards(controls) +
      cards(
        (i === 42 ? tap('Mudar ponto', 's.m=1-s.m') : '') +
          (s.b.length ? btn('Ver rotas (' + s.b.length + ')', 'routesList()') : '') +
          (s.a.length ? tap('Início', 's.a=[]') : ''),
      ) +
      note(label)
    )
  }
  return (
    image +
    cards(controls) +
    note(
      'Passos · ' +
        s.a.length +
        '　' +
        s.a
          .slice(-12)
          .map((j) => '→↑←↓'[j])
          .join(''),
    )
  )
}
function tape(parts, total) {
  return (
    '<div class=tape>' +
    parts
      .map(
        ([w, col, t]) =>
          '<span style="width:' + (100 * w) / total + '%;background:' + col + '">' + t + '</span>',
      )
      .join('') +
    '</div>'
  )
}
function clockAt(t) {
  let c = 112,
    hand = (v, r) => 'M112 112L' + (c + r * Math.sin(v)) + ' ' + (c - r * Math.cos(v))
  return svg(
    224,
    224,
    pt(c, c, 107, '#fff') +
      rep(60, (j) =>
        pt(
          c + Math.sin((j * Math.PI) / 30) * 96,
          c - Math.cos((j * Math.PI) / 30) * 96,
          j % 5 ? 0.6 : 2,
          j % 5 ? 'white' : blue,
        ),
      ) +
      rep(12, (j) =>
        tx(
          c + Math.sin((j * Math.PI) / 6) * 78,
          c - Math.cos((j * Math.PI) / 6) * 78 + 6,
          j || 12,
          18,
        ),
      ) +
      '<g stroke-width="6" stroke-linecap="round">' +
      path(hand((t * Math.PI) / 360, 49)) +
      '<path d="' +
      hand((t * Math.PI) / 30, 71) +
      '" stroke="#1b5cf3"/></g>' +
      pt(c, c, 7, gold),
  )
}
function cubes(heights) {
  let out = ''
  heights.forEach((n, k) => {
    for (let j = 0; j < n; j++)
      out +=
        '<g transform="translate(' +
        (36 + k * 60) +
        ' ' +
        (180 - j * 31) +
        ')">' +
        rect(0, -30, 40, 31, blue, 1) +
        path('M0 -30l15 -11h40l-15 11Z', '#bde5ff') +
        path('M40 -30l15 -11v31l-15 11Z', '#3073d5') +
        '</g>'
  })
  let extra = Math.max(0, Math.max(...heights) - 5) * 31
  return svg(
    72 + heights.length * 60,
    200 + extra,
    '<g transform="translate(0 ' + extra + ')">' + out + '</g>',
  )
}
// Peça do desenho que a criança toca. Pelo teclado, o foco volta a ela depois do toque.
const alvo = (id, nome, acao, dentro) =>
  `<g id="${id}" role="button" tabindex="0" style="cursor:pointer" aria-label="${nome}" onclick="${acao}" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();${acao};get('${id}')?.focus()}">${dentro}</g>`
const colunas = 'ABCDEF',
  quadrado = ([c, l]) => colunas[c] + l,
  // Quantas quadras vão de um quadrado ao outro, com a direção: "3 quadras ao norte e 2 a leste".
  distancia = (de, para) => {
    const c = para[0] - de[0],
      l = para[1] - de[1],
      partes = []
    if (l) partes.push([Math.abs(l), l > 0 ? 'ao norte' : 'ao sul'])
    if (c) partes.push([Math.abs(c), c > 0 ? 'a leste' : 'a oeste'])
    return partes
      .map(([n, t], j) => n + (j ? ' ' : n > 1 ? ' quadras ' : ' quadra ') + t)
      .join(' e ')
  }
// O robô segue os cartões: um número são quadras para a frente; 'direita' e 'esquerda' viram.
function andar(cartoes, [c, l] = [2, 1], olha = 0) {
  const trilha = [[c, l]]
  for (const cartao of cartoes) {
    if (cartao === 'direita') olha = (olha + 1) % 4
    else if (cartao === 'esquerda') olha = (olha + 3) % 4
    else
      for (let k = 0; k < cartao; k++) {
        c += [0, 1, 0, -1][olha]
        l += [1, 0, -1, 0][olha]
        if (c < 0 || c > 5 || l < 1 || l > 5) return { trilha, olha, fora: true }
        trilha.push([c, l])
      }
  }
  return { trilha, olha, fora: false }
}
const lugares = {
  casa: () =>
    rect(-11, -5, 22, 17, '#ffe2b0', 2) +
    path('M-16 -4L0 -18L16 -4Z', red) +
    rect(-4, 2, 8, 10, blue, 1),
  escola: () =>
    path('M0 -8V-21') +
    path('M0 -21h11l-3 4l3 4h-11Z', red) +
    rect(-17, -8, 34, 20, gold, 2) +
    rect(-4, 1, 8, 11, blue, 1) +
    rect(-13, -3, 6, 6, 'white', 1) +
    rect(7, -3, 6, 6, 'white', 1),
  padaria: () =>
    path('M-15 11V-3C-24 -14 -9 -20 0 -18C9 -20 24 -14 15 -3V11Z', '#f0b565') +
    path('M-7 -8l3 6M2 -8l3 6'),
  praca: () =>
    rect(-3, -1, 6, 13, '#b98552', 1) +
    pt(-7, -6, 8, '#51b562') +
    pt(7, -6, 8, '#51b562') +
    pt(0, -12, 9, '#51b562'),
}
const desenhoDoLugar = (tipo) =>
  `<svg viewBox="-24 -25 48 42" fill="none" stroke="#172541" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${lugares[tipo]()}</svg>`
// Mapa da cidade visto de cima: colunas de A a F, linhas de 1 a 5, com a rosa dos ventos.
// `marcas`: [desenho, nome, quadrado]. `robo`: [quadrado, para onde olha]; sem quadrado, ele espera fora.
function mapaDaCidade({ marcas, trilha = [], robo, tocar }) {
  const lado = 50,
    X = (c) => 30 + lado * c + lado / 2,
    Y = (l) => 6 + lado * (5 - l) + lado / 2
  const casas = rep(30, (j) => {
    const q = [j % 6, 5 - Math.floor(j / 6)],
      aqui = marcas.find((m) => quadrado(m[2]) === quadrado(q)),
      chao = rect(X(q[0]) - 25, Y(q[1]) - 25, lado, lado, aqui ? '#fff1c9' : '#f4f8ff', 0)
    return tocar
      ? alvo(
          'casa' + quadrado(q),
          quadrado(q) + (aqui ? ', ' + aqui[1] : ''),
          `porNoMapa(${q})`,
          chao,
        )
      : chao
  })
  const letras =
    rep(6, (c) => tx(X(c), Y(1) + 45, colunas[c], 16)) +
    rep(5, (j) => tx(15, Y(j + 1) + 6, j + 1, 16))
  const pecas = marcas
    .map(
      ([tipo, nome, [c, l]]) =>
        `<g pointer-events="none"><g transform="translate(${X(c)} ${Y(l) - 3}) scale(.88)">${lugares[tipo]()}</g>${tx(X(c), Y(l) + 21, nome, 14)}</g>`,
    )
    .join('')
  const caminho =
    trilha.length > 1
      ? `<polyline pointer-events="none" points="${trilha.map(([c, l]) => X(c) + ',' + (Y(l) - 4)).join(' ')}" stroke="#1b63ee" stroke-width="6" opacity=".85"/>`
      : ''
  const [onde, olha] = robo || [],
    boneco = robo
      ? `<g pointer-events="none" transform="translate(${onde ? X(onde[0]) : 406} ${onde ? Y(onde[1]) - 4 : 216}) rotate(${olha * 90})">${path('M-8 -13L0 -24L8 -13Z', '#1b63ee')}${pt(0, 0, 14, gold)}${pt(-5, -3, 1.6, '#172541')}${pt(5, -3, 1.6, '#172541')}</g>${onde ? '' : tx(406, 250, 'Robô', 14)}`
      : ''
  const rosa =
    pt(406, 80, 29, '#d5e5ff') +
    path('M406 57L413 80H399Z', red) +
    path('M406 103L413 80H399Z', 'white') +
    tx(406, 44, 'Norte', 14) +
    tx(406, 128, 'Sul', 14) +
    tx(458, 85, 'Leste', 14) +
    tx(354, 85, 'Oeste', 14)
  return svg(482, 286, casas + letras + rosa + caminho + pecas + boneco)
}
// Gráfico de barras da semana, de quadradinho em quadradinho.
// `valores`: altura de cada barra em quadradinhos. `tocar`: os dias que a criança monta.
const semana = [
  ['Seg', 'segunda'],
  ['Ter', 'terça'],
  ['Qua', 'quarta'],
  ['Qui', 'quinta'],
  ['Sex', 'sexta'],
  ['Sáb', 'sábado'],
  ['Dom', 'domingo'],
]
const tabelaDaSemana = (valores, nome) =>
  grid(
    8,
    '<b></b>' +
      semana.map(([t]) => '<b>' + t + '</b>').join('') +
      '<b>' +
      nome +
      '</b>' +
      valores.map((t) => '<b>' + t + '</b>').join(''),
    56,
  )
function graficoDaSemana({ valores, linhas, unidade, rotulos, tocar = [], marcados = [] }) {
  const altura = 184 / linhas,
    Y = (v) => 200 - v * altura,
    X = (d) => 38 + d * 46
  const fundo =
    rep(linhas + 1, (j) => {
      const mostra = linhas < 9 || j % 2 === 0
      return `<path d="M34 ${Y(j)}H362" stroke="#c2cfe4" stroke-width="1.5"/>${mostra ? tx(18, Y(j) + 5, j * unidade, 14) : ''}`
    }) + path('M34 14V200H362')
  const barras = valores
    .map((v, d) => {
      const cor = marcados.includes(d) ? gold : mint,
        inteiras = Math.floor(v),
        cheias = rep(inteiras, (j) => rect(X(d), Y(j + 1), 40, altura, cor, 0)),
        resto = v > inteiras ? rect(X(d), Y(v), 40, (v - inteiras) * altura, cor, 0) : ''
      return (
        cheias +
        resto +
        (rotulos[d] === '' ? '' : tx(X(d) + 20, Y(v) - 5, rotulos[d], 15)) +
        tx(X(d) + 20, 220, semana[d][0], 15)
      )
    })
    .join('')
  const toques = tocar
    .map((d) =>
      rep(linhas, (j) =>
        alvo(
          'barra' + d + '-' + (j + 1),
          semana[d][1] + ', ' + (j + 1),
          `barra(${d},${j + 1})`,
          `<rect x="${X(d) - 3}" y="${Y(j + 1)}" width="46" height="${altura}" fill="transparent" stroke="none"/>`,
        ),
      ),
    )
    .join('')
  return svg(368, 228, fundo + barras + toques)
}
// As peças que sobraram da divisão: bolinhas, figurinhas, canetas ou botões, em fila.
function pecasDeFora(caso, quantas) {
  const peca = {
    125: (x) => pt(x, 26, 14, blue),
    126: (x) => rect(x - 13, 8, 26, 36, gold, 3) + pt(x, 24, 7, 'white'),
    127: (x) =>
      rect(x - 6, 14, 12, 34, mint, 2) +
      path('M' + (x - 6) + ' 14L' + x + ' 3L' + (x + 6) + ' 14Z', 'white'),
    128: (x) => pt(x, 26, 15, red) + pt(x - 4, 26, 2, 'white') + pt(x + 4, 26, 2, 'white'),
  }[caso]
  return svg(
    240,
    54,
    rep(quantas, (j) => peca(120 + (j - (quantas - 1) / 2) * 38)),
  )
}
function chooseSteps(labels) {
  return (
    '<div class=notes>' +
    labels
      .map((t, j) =>
        btn(
          (s.a.includes(j) ? s.a.indexOf(j) + 1 + ' · ' : '') + t,
          'toggle(' + j + ')',
          s.a.includes(j),
        ),
      )
      .join('') +
    '</div>'
  )
}
function selectMark(values) {
  return cards(values.map((t, j) => btn(t, 'toggle(' + j + ')', s.a.includes(j))).join(''))
}
function table(labels, rows) {
  return grid(
    labels.length,
    labels.map((x) => '<b>' + x + '</b>').join('') +
      rows
        .map(
          (r, j) =>
            '<b>' +
            r[0] +
            '</b>' +
            r
              .slice(1)
              .map((v, k) => btn(v, 'toggle(' + (j * 10 + k) + ')', s.a.includes(j * 10 + k)))
              .join(''),
        )
        .join(''),
    106,
  )
}
function chooseCase() {
  const ids = games[game][round + 1]
  library.className = 'adult'
  library.innerHTML =
    '<div class=panelHead><div><small>Rodada ' +
    (round + 1) +
    ' · ' +
    ids.filter(complete).length +
    ' de ' +
    ids.length +
    ' concluídos</small><h2>' +
    games[game][0] +
    '</h2></div>' +
    btn('×', 'library.close()', false, 'aria-label="Fechar"') +
    '</div><section><h3>Escolha um caso</h3><div class=caseList>' +
    ids
      .map((id, j) =>
        btn(
          '<small>' +
            (complete(id) ? '✓ ' : '') +
            'Caso ' +
            (j + 1) +
            (id === i ? ' · atual' : book.cases[id] && !complete(id) ? ' · em andamento' : '') +
            '</small>' +
            data[id][0].split('\n\n').at(-1),
          'library.close();enter(game,round,' + j + ',false,true)',
          id === i,
        ),
      )
      .join('') +
    '</div></section><div class=panelFoot>' +
    btn('Voltar', 'library.close()') +
    btn('Para o adulto', 'library.close();adult()') +
    '</div>'
  library.showModal()
  library.scrollTop = 0
}
function rimCount(a, w) {
  return (
    4 * a.length -
    2 *
      a.reduce(
        (sum, j) => sum + Number(j % w !== 0 && a.includes(j - 1)) + Number(a.includes(j - w)),
        0,
      )
  )
}
function saveShape(size) {
  let a = s.a
  if (a.length !== size) return msg('Escolha exatamente ' + size + ' casas.')
  let seen = new Set([a[0]])
  for (let j of seen)
    for (let v of a)
      if (Math.abs((v % 4) - (j % 4)) + Math.abs((v >> 2) - (j >> 2)) === 1) seen.add(v)
  if (seen.size < size) return msg('As casas precisam se tocar por um lado.')
  let ids = range(8)
    .map((r) => {
      let coords = a.map((j) => {
        let x = j % 4,
          y = j >> 2
        return [(r & 1 ? y : x) * (r & 2 ? -1 : 1), (r & 1 ? x : y) * (r & 4 ? -1 : 1)]
      })
      let u = Math.min(...coords.map((c) => c[0])),
        v = Math.min(...coords.map((c) => c[1]))
      return coords
        .map(([x, y]) => x - u + 4 * (y - v))
        .sort()
        .join(',')
    })
    .sort()[0]
  if (s.b.includes(ids)) return msg('Você já guardou essa forma. Tente mudar o encaixe.')
  s.b.push(ids)
  s.a = []
  change()
}
function connected(a) {
  let found = new Set([a[0]])
  for (let j of found)
    for (let v of a)
      if (Math.abs((v % 4) - (j % 4)) + Math.abs((v >> 2) - (j >> 2)) === 1) found.add(v)
  return found.size === a.length
}
function evidence() {
  const { a, b, n, m, k } = s,
    nums = (data[i][0].match(/\d+/g) || []).map(Number),
    [x, y, z, w] = nums
  if (game === 2)
    return (
      'Antes · ' +
      3 * (n + 1) +
      ' e ' +
      (n + 1) +
      ' peças. Depois · ' +
      (3 * (n + 1) - m) +
      ' e ' +
      (n + 1 + m) +
      '.'
    )
  if (game === 4)
    return (
      'Você distribuiu ' +
      a.length +
      ' peças. Por caixa · ' +
      range(y)
        .map((j) => a.filter((t) => t === j).length)
        .join(' + ') +
      '.'
    )
  if (i === 45) {
    let d = s.pieces[2].filter((t) => t % 2 === 0).length
    return 'Na peça T · ' + d + ' escuras e ' + (4 - d) + ' claras.'
  }
  if (i === 43 || i === 44)
    return (
      b.length +
      ' formas guardadas.' +
      (a.length ? ' Contorno da montagem · ' + rimCount(a, 4) + '.' : '')
    )
  if (i === 19) return 'Duas dobras e um furo. Ao abrir, você viu quatro marcas.'
  if (i === 131) return n + ' veículos · ' + 7 * n + ' lugares para 1.234 passageiros.'
  if (i === 29) return a.length + ' dominós cobriram ' + 2 * a.length + ' das 9 casas.'
  if (i === 108)
    return [b, a].map((seq) => seq.map((j) => (j ? 'Espelho' : 'Giro')).join(' → ')).join('　/　')
  if (i === 107 || i === 142)
    return (
      'Cubos na primeira montagem · ' +
      b.reduce((p, v) => p + v, 0) +
      '. Na segunda · ' +
      s.stack.slice(0, 4).reduce((p, v) => p + v, 0) +
      '.'
    )
  if (i === 41 || i === 40) return b.length + ' de 10 caminhos guardados.'
  if (game === 13 || i === 42) {
    const point = i === 42 ? 1 + m : nums[2] - 1,
      through = b.filter((t) => t.slice(0, point + 1).split('1').length === 2).length
    return (
      'Nas rotas que você guardou, ' +
      through +
      ' pelo ponto e ' +
      (b.length - through) +
      ' por fora. Confira se sua lista está completa.'
    )
  }
  if (i >= 91 && i <= 94) return n + 1 + ' toques · ' + n + ' intervalos de ' + y + ' segundos.'
  if (i === 74) return 'Você avançou ' + n + ' vezes a partir de 5.'
  if (i >= 86 && i <= 89)
    return (
      'Posições marcadas · ' +
      a
        .map((j) => j + x)
        .sort((a, b) => a - b)
        .join(' e ') +
      '.'
    )
  if (i >= 49 && i <= 51)
    return (
      'Seu bloco · ' +
      a.map((j) => '★●■▲'[j]).join(' ') +
      '　Posição ' +
      (n + 1) +
      ' · ' +
      '★●■▲'[a[n % a.length]]
    )
  if (game === 17) return 'Sua lista · ' + b.join(', ') + '.'
  if (game === 18)
    return (
      'Pares que você marcou · ' +
      (m ? b.length : a.length) +
      ' com ordem e ' +
      (m ? a.length : b.length) +
      ' sem ordem.'
    )
  if (i >= 121 && i <= 124) return 'Você incluiu ' + w + ' no grupo ' + [x, y, z].join(', ') + '.'
  if (i === 90)
    return 'Na sua fila, a estrela ocupa a 5ª posição de um lado e a ' + (n + 1) + 'ª do outro.'
  if (game === 20)
    return (
      'Só A · ' +
      (y - n) +
      '　Nos dois · ' +
      n +
      '　Só B · ' +
      (z - n) +
      '　Fora · ' +
      (x - y - z + n)
    )
  if (i === 95 || i === 132) return n + ' blocos pequenos e ' + m + ' grandes.'
  if (game === 21) {
    let total = i === 134 ? 12 : x
    return b.map((t) => t + ' × ' + total / t + ' → ' + 2 * (t + total / t)).join('　')
  }
  if (i === 100) return 'Seu percurso · 100 → 120 → 96'
  if (game === 23) return 'Restaram ' + x / 3 + ' com A e ' + x / 3 + ' com B.'
  return board.innerText.replace(/\n+/g, ' · ').slice(0, 145)
}
function compareIdea() {
  library.className = 'adult explain'
  const close = btn('Voltar à montagem', 'library.close()')
  let steps = ['Mostrei um exemplo', 'Expliquei a regra', 'Comparei duas ideias']
  if (i >= 40 && i <= 54)
    steps = ['Fiz a experiência', 'Revisei meu registro', 'Expliquei o resultado']
  library.innerHTML =
    '<div class=panelHead><h2>Como você pensou?</h2>' +
    btn('×', 'library.close()', false, 'aria-label="Fechar"') +
    '</div><section><p>' +
    normal.innerText +
    '</p><div class=proof>' +
    evidence() +
    '</div><p>Mostre ou conte como resolveu. Depois escolha o que fez.</p><div class=caseList>' +
    steps.map((t, j) => btn(t, 'reviewIdea(' + j + ')')).join('') +
    '</div></section><div class=panelFoot>' +
    close +
    '</div>'
  library.showModal()
  library.scrollTop = 0
}
function reviewIdea(j) {
  s.strategy = j
  library.innerHTML =
    '<div class=panelHead><h2>Compare sua ideia</h2>' +
    (narracao ? btn('Ouvir', 'readReview()') : '') +
    '</div><section><h3>Sua experiência</h3><div class=proof>' +
    evidence() +
    '</div><h3>' +
    (i >= 40 && i <= 54 ? 'Confira seu registro' : 'Uma resposta possível') +
    '</h3><p>' +
    why +
    '</p><p>' +
    [
      'Seu exemplo mostra por que isso acontece?',
      'Sua regra vale se os números mudarem?',
      'O que as duas maneiras têm em comum?',
    ][j] +
    '</p></section><div class=panelFoot>' +
    btn('Rever montagem', 'library.close()') +
    btn('Revisei minha ideia', 'library.close();submitCase()') +
    '</div>'
  library.scrollTop = 0
}
function readReview() {
  if (narracao) send({ type: 'narrate', text: (evidence() + '. ' + why).slice(0, 2000) })
}
library.addEventListener('close', () => {
  if (narracao) send({ type: 'stopNarration' })
})
