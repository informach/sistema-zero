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
  const top = panel.scrollTop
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
    panel.scrollTop = top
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
function lineGrid(x, y, robot = false) {
  let [px, py] = i === 145 ? [1, 1] : i === 148 || i === 151 ? [2, 0] : i === 84 ? [7, 2] : [0, 0],
    trace = [[px, py]]
  let blocks = i === 55 ? ['0,1'] : i === 280 ? ['1,0', '1,1'] : [],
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
  // No tabuleiro do robô a casa é o quadradinho, e ele fica dentro dela. Nos outros mapas a ficha
  // anda pelas linhas, de cruzamento em cruzamento.
  const casas = game === 9 && i !== 46,
    [inicioX, inicioY] = trace[0]
  let unit = casas ? Math.min(56, 338 / (x + 1), 205 / (y + 1)) : Math.min(64, 338 / x, 195 / y),
    X = (u) => 24 + (u + (casas ? 0.5 : 0)) * unit,
    Y = (v) => 24 + (y - v + (casas ? 0.5 : 0)) * unit
  let h = casas
    ? rep(x + 1, (k) =>
        rep(y + 1, (j) =>
          rect(
            24 + k * unit,
            24 + (y - j) * unit,
            unit,
            unit,
            i !== 150 && k === inicioX && j === inicioY
              ? '#ffe6a3'
              : (k + j) % 2
                ? 'white'
                : '#e3ecfb',
            0,
          ),
        ),
      )
    : rep(x + 1, (k) => path('M' + X(k) + ' 24V' + Y(0))) +
      rep(y + 1, (k) => path('M24 ' + Y(k) + 'H' + X(x))) +
      rep(x + 1, (k) =>
        rep(y + 1, (j) =>
          pt(
            X(k),
            Y(j),
            blocks.includes(k + ',' + j) ? 13 : 4,
            blocks.includes(k + ',' + j) ? '#24324b' : 'white',
          ),
        ),
      )
  if (i === 50) h += pt(X(1), Y(1), 10, '#eb447f')
  if (robot || i === 43)
    h +=
      rep(x + 1, (k) => tx(X(k), Y(0) + (casas ? unit / 2 + 20 : 28), 'ABCDEFGHIJ'[k], 16)) +
      rep(y + 1, (k) => tx(casas ? 8 : 1, Y(k) + 5, k + 1, 15))
  h +=
    '<polyline points="' +
    trace.map(([u, v]) => X(u) + ',' + Y(v)).join(' ') +
    '" stroke="#1b63ee" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>'
  if (!robot || i === 46 || i === 81) h += tx(X(x), Y(y) + (casas ? 8 : -8), '★', 23, '#cf8200')
  if (i === 84) h += tx(X(0), Y(0) + 7, 'B', 21, '#b3231f')
  h +=
    pt(X(px), Y(py), 13, gold) +
    pt(X(px) - 5, Y(py) - 2, 1.5, '#12284b') +
    pt(X(px) + 5, Y(py) - 2, 1.5, '#12284b')
  let controls =
    dirs
      .map(([u, v], j) =>
        tap(
          '→↑←↓'[j],
          's.a.push(' + j + ')',
          false,
          px + u < 0 ||
            px + u > x ||
            py + v < 0 ||
            py + v > y ||
            blocks.includes(px + u + ',' + (py + v)) ||
            (!robot && game === 6 && j > 1)
            ? 'disabled'
            : '',
        ),
      )
      .join('') + tap('↶', 's.a.pop()')
  let end = px === x && py === y,
    route = s.a.join('')
  if (game === 6) {
    controls += tap(
      'Guardar',
      "s.b.push(s.a.join(''));s.a=[]",
      false,
      end && (i !== 50 || trace.some(([u, v]) => u === 1 && v === 1)) && !s.b.includes(route)
        ? ''
        : 'disabled',
    )
  } else if (i >= 278 && i <= 281) {
    if (!end)
      need =
        'Leve ' +
        (i === 279 ? 'o robô' : 'a ficha') +
        ' até a estrela. Desfaça um passo se precisar.'
    correct =
      i === 278 ? s.a.length * 2 : i === 281 ? s.a.reduce((a, j) => a + 1 + (j % 2), 0) : s.a.length
    why =
      i === 281
        ? 'Some 1 por passo horizontal e 2 por passo vertical.'
        : 'Você registrou ' + s.a.length + ' passos' + (i === 278 ? ' de 2 m cada.' : '.')
  }
  if (i === 150) return svg(X(x) + unit / 2 + 24, Y(0) + unit / 2 + 30, h)
  return (
    svg(X(x) + (casas ? unit / 2 : 0) + 24, Y(0) + (casas ? unit / 2 + 28 : 36), h) +
    cards(controls) +
    note(
      game === 6
        ? 'Rotas guardadas · ' +
            s.b.length +
            (s.b.length
              ? '　' +
                s.b
                  .slice(-3)
                  .map((t) => [...t].map((j) => '→↑'[j]).join(''))
                  .join(' / ')
              : '')
        : 'Passos · ' +
            s.a.length +
            '　' +
            s.a
              .slice(-12)
              .map((j) => '→↑←↓'[j])
              .join(''),
    )
  )
}
// Peça do desenho que a criança toca. Pelo teclado, o foco volta a ela depois do toque.
const alvo = (id, nome, acao, dentro, marcado = false) =>
  '<g id="' +
  id +
  '" role="button" tabindex="0" style="cursor:pointer" aria-label="' +
  nome +
  '" aria-pressed="' +
  marcado +
  '" onclick="' +
  acao +
  "\" onkeydown=\"if(event.key==='Enter'||event.key===' '){event.preventDefault();" +
  acao +
  ";get('" +
  id +
  '\')?.focus()}">' +
  dentro +
  '</g>'
// Um lugar do mapa das ruas: o desenho e o nome embaixo.
function lugar([tipo, nome, x, y]) {
  const desenho = {
    casa: () =>
      rect(x - 15, y - 6, 30, 23, '#ffe2b0', 2) +
      path(
        'M' +
          (x - 21) +
          ' ' +
          (y - 5) +
          'L' +
          x +
          ' ' +
          (y - 24) +
          'L' +
          (x + 21) +
          ' ' +
          (y - 5) +
          'Z',
        red,
      ) +
      rect(x - 5, y + 3, 10, 14, blue, 1),
    escola: () =>
      rect(x - 22, y - 10, 44, 27, gold, 2) +
      path('M' + x + ' ' + (y - 10) + 'V' + (y - 29)) +
      path('M' + x + ' ' + (y - 29) + 'h14l-4 5l4 5h-14Z', red) +
      rect(x - 6, y + 2, 12, 15, blue, 1) +
      rect(x - 17, y - 3, 7, 7, 'white', 1) +
      rect(x + 10, y - 3, 7, 7, 'white', 1),
    praca: () =>
      rect(x - 3, y, 6, 17, '#b98552', 1) +
      pt(x - 9, y - 6, 10, '#51b562') +
      pt(x + 9, y - 6, 10, '#51b562') +
      pt(x, y - 15, 11, '#51b562'),
    predio: () =>
      rect(x - 18, y - 22, 36, 39, '#bcc9ff', 2) +
      rect(x - 11, y - 15, 8, 8, 'white', 1) +
      rect(x + 3, y - 15, 8, 8, 'white', 1) +
      rect(x - 5, y + 2, 10, 15, blue, 1),
    porta: () => rect(x - 13, y - 23, 26, 40, '#d9a066', 2) + pt(x + 6, y - 2, 2.5, gold),
    carta: () =>
      rect(x - 21, y - 13, 42, 28, 'white', 2) +
      path(
        'M' + (x - 21) + ' ' + (y - 12) + 'L' + x + ' ' + (y + 4) + 'L' + (x + 21) + ' ' + (y - 12),
      ),
    bandeira: () =>
      path('M' + (x - 9) + ' ' + (y + 17) + 'V' + (y - 24)) +
      path('M' + (x - 9) + ' ' + (y - 24) + 'h26l-7 9l7 9h-26Z', mint),
    pedra: () =>
      path('M' + (x - 22) + ' ' + (y + 15) + 'q-3 -20 13 -26q18 -8 28 9q6 9 3 17Z', '#aeb9ca'),
    galho: () =>
      '<path d="M' +
      (x - 24) +
      ' ' +
      (y + 9) +
      'Q' +
      x +
      ' ' +
      (y - 8) +
      ' ' +
      (x + 24) +
      ' ' +
      (y - 6) +
      '" stroke="#8a5a34" stroke-width="8"/>' +
      path('M' + (x + 2) + ' ' + (y - 5) + 'q-2 -17 13 -19q4 14 -13 19Z', '#51b562'),
    folha: () =>
      path('M' + (x - 21) + ' ' + (y + 12) + 'q-3 -34 38 -34q3 37 -38 34Z', '#7bd06a') +
      path('M' + (x - 21) + ' ' + (y + 12) + 'L' + (x + 7) + ' ' + (y - 13)),
    flor: () =>
      path('M' + x + ' ' + y + 'V' + (y + 18)) +
      rep(5, (j) =>
        pt(
          x + 11 * Math.sin((j * 2 * Math.PI) / 5),
          y - 8 - 11 * Math.cos((j * 2 * Math.PI) / 5),
          7,
          '#ff9ecb',
        ),
      ) +
      pt(x, y - 8, 6, gold),
  }[tipo]
  return desenho
    ? desenho() +
        '<rect x="' +
        (x - nome.length * 4.4 - 5) +
        '" y="' +
        (y + 21) +
        '" width="' +
        (nome.length * 8.8 + 10) +
        '" height="18" rx="7" fill="white" stroke="none"/>' +
        tx(x, y + 35, nome, 15)
    : pt(x, y, 19, 'white') + tx(x, y + 7, nome, 20)
}
const coresDasRuas = [
  ['rosa', '#eb447f'],
  ['azul', '#1b63ee'],
  ['verde', '#0f9d6b'],
  ['laranja', '#f08a00'],
  ['roxo', '#9056c4'],
]
// Mapa com lugares e caminhos. `trechos`: [de, para, quantos, fechados]. `rotas`: que trechos, em
// ordem, levam do começo ao fim. Um caminho de cada trecho acende a rota, que vai para a lista.
function mapaDasRuas(lugares, trechos, rotas, tipos) {
  const simples = trechos.length === 1
  window.rua = (t, j) => {
    if (trechos[t][3]?.includes(j)) {
      pose(1)
      return msg('Essa rua está fechada. Toque em outra.')
    }
    if (simples) return toggle(j)
    const rota = rotas.find((r) => r.includes(t))
    s.p = trechos.map((_, k) => (k === t ? j : rota.includes(k) ? (s.p[k] ?? null) : null))
    if (rota.every((k) => s.p[k] != null)) {
      const feita = rota.map((k) => k + '.' + s.p[k]).join(' ')
      if (!s.b.includes(feita)) s.b.push(feita)
    }
    change()
  }
  const altura = Math.max(...lugares.map((l) => l[3])) + 62
  const ruas = trechos
    .map(([de, para, quantos, fechados = []], t) => {
      const [, , x1, y1] = lugares[de],
        [, , x2, y2] = lugares[para],
        folga = quantos > 4 ? 28 : rotas.length > 1 ? 30 : quantos > 3 ? 33 : 38,
        nome = tipos?.[t] || 'Rua'
      return rep(quantos, (j) => {
        const desvio = (j - (quantos - 1) / 2) * folga,
          tam = Math.hypot(x2 - x1, y2 - y1),
          nx = -(y2 - y1) / tam,
          ny = (x2 - x1) / tam,
          mx = (x1 + x2) / 2 + nx * desvio,
          my = (y1 + y2) / 2 + ny * desvio,
          d =
            'M' +
            x1 +
            ' ' +
            y1 +
            'Q' +
            (mx * 2 - (x1 + x2) / 2) +
            ' ' +
            (my * 2 - (y1 + y2) / 2) +
            ' ' +
            x2 +
            ' ' +
            y2,
          fechado = fechados.includes(j),
          aceso = simples ? s.a.includes(j) : s.p[t] === j,
          [cor, tinta] = coresDasRuas[j],
          traco = (c, w, extra = '') =>
            '<path d="' + d + '" stroke="' + c + '" stroke-width="' + w + '" ' + extra + '/>'
        return alvo(
          'rua' + t + '-' + j,
          nome + ' ' + (j + 1) + ', ' + cor + (fechado ? ', fechado' : ''),
          'rua(' + t + ',' + j + ')',
          traco('transparent', 26) +
            traco('#172541', 15) +
            traco(aceso ? tinta : '#dfe7f3', 11) +
            (aceso || fechado ? '' : traco(tinta, 4)) +
            (fechado
              ? rect(mx - 34, my - 11, 68, 22, 'white', 4) +
                '<path d="M' +
                (mx - 34) +
                ' ' +
                (my + 7) +
                'h68" stroke="#d3332f" stroke-width="5"/>' +
                tx(mx, my + 3, 'Fechada', 14, '#b3231f')
              : ''),
          aceso,
        )
      })
    })
    .join('')
  const lista = s.b
    .map((r) => {
      const partes = r.split(' ').map((p) => coresDasRuas[p.split('.')[1]])
      return (
        '<span class=tileNum role=img aria-label="' +
        partes.map(([n]) => n).join(' e ') +
        '">' +
        // Com dois jeitos de ir, o lugar do meio diz por onde a rota passou.
        (rotas.length > 1 ? lugares[trechos[r.split('.')[0]][1]][1] + ' ' : '') +
        partes.map(([, c]) => '<span style="color:' + c + '">●</span>').join('') +
        '</span>'
      )
    })
    .join('')
  return (
    svg(380, altura, ruas + lugares.map(lugar).join('')) +
    (cardMode || simples
      ? ''
      : note(s.b.length ? 'Caminhos que você já achou' : 'Os caminhos que você achar ficam aqui.') +
        (lista ? cards(lista + tap('Limpar', 's.b=[];s.p=[]')) : ''))
  )
}
// Borda de uma figura feita de quadradinhos: cada pedacinho de fora pode ser tocado e somado.
function bordaTocavel(casas, lado, unidade) {
  const T = 44,
    tem = (x, y) => casas.some(([u, v]) => u === x && v === y),
    w = Math.max(...casas.map(([x]) => x)) + 1,
    h = Math.max(...casas.map(([, y]) => y)) + 1,
    fora = [],
    dentro = []
  for (const [x, y] of casas) {
    // cima, direita, baixo, esquerda
    for (const [u, v, a, b, c, d] of [
      [x, y - 1, x, y, x + 1, y],
      [x + 1, y, x + 1, y, x + 1, y + 1],
      [x, y + 1, x + 1, y + 1, x, y + 1],
      [x - 1, y, x, y + 1, x, y],
    ]) {
      if (!tem(u, v)) fora.push([a, b, c, d])
      else if (u > x || v > y) dentro.push([a, b, c, d])
    }
  }
  window.borda = (j) => toggle(j)
  window.lado = () => {
    pose(1)
    msg('Esse lado ficou por dentro. Ele não faz parte da borda.')
  }
  const M = lado > 1 ? 52 : 30,
    linha = ([a, b, c, d], cor, grossura, extra = '') =>
      '<path d="M' +
      (M + a * T) +
      ' ' +
      (M + b * T) +
      'L' +
      (M + c * T) +
      ' ' +
      (M + d * T) +
      '" stroke="' +
      cor +
      '" stroke-width="' +
      grossura +
      '" ' +
      extra +
      '/>'
  const marcados = s.a.filter((j) => j < fora.length).length
  return (
    svg(
      w * T + 2 * M,
      h * T + 2 * M,
      casas.map(([x, y]) => rect(M + x * T, M + y * T, T, T, '#b7d3ff', 0)).join('') +
        dentro
          .map((l, j) =>
            alvo(
              'dentro' + j,
              'Lado de dentro ' + (j + 1),
              'lado()',
              linha(l, 'transparent', 18) + linha(l, '#5b78a8', 2, 'stroke-dasharray="5 5"'),
            ),
          )
          .join('') +
        fora
          .map((l, j) =>
            alvo(
              'borda' + j,
              'Pedacinho da borda ' + (j + 1),
              'borda(' + j + ')',
              linha(l, 'transparent', 30) +
                linha(l, s.a.includes(j) ? '#eb447f' : '#172541', s.a.includes(j) ? 8 : 4),
              s.a.includes(j),
            ),
          )
          .join('') +
        (lado > 1
          ? fora
              .map(([a, b, c, d]) => {
                const x = M + ((a + c) / 2) * T,
                  y = M + ((b + d) / 2) * T
                return b === d
                  ? tx(x, y + (a < c ? -10 : 22), lado + unidade, 13)
                  : tx(x + (b < d ? 26 : -26), y + 5, lado + unidade, 13)
              })
              .join('')
          : ''),
    ) +
    (cardMode
      ? ''
      : cap(
          marcados
            ? 'Você já marcou ' + marcados * lado + unidade
            : 'Toque nos pedacinhos da borda.',
        ))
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
