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
function bordaTocavel(casas, rotulo) {
  const T = rotulo ? 64 : 44,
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
  const M = rotulo ? 58 : 30,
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
        (rotulo
          ? fora
              .map(([a, b, c, d]) => {
                const x = M + ((a + c) / 2) * T,
                  y = M + ((b + d) / 2) * T
                return b === d
                  ? tx(x, y + (a < c ? -10 : 22), rotulo, 13)
                  : tx(x + (b < d ? 26 : -26), y + 5, rotulo, 13)
              })
              .join('')
          : ''),
    ) +
    (cardMode
      ? ''
      : cap(
          marcados === fora.length
            ? 'A borda está inteira. Quanto ela mede?'
            : marcados
              ? 'Ainda falta borda.'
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
// As coisas que vão para a balança e para os grupos. Cada uma cabe num quadrado de 40.
const rosto = (pelo, orelhas) =>
    orelhas +
    pt(0, 4, 15, pelo) +
    pt(-6, 1, 2, '#172541') +
    pt(6, 1, 2, '#172541') +
    path('M-4 9Q0 13 4 9'),
  laco = (x, y, w, h, cor) =>
    rect(x, y, w, h, cor, 3) +
    path('M0 ' + y + 'V' + (y + h) + 'M' + x + ' ' + (y + h / 2) + 'H' + (x + w)),
  COISAS = {
    pera: () => fruit(0, 0, 0, 0.8),
    maca: () => fruit(1, 0, 0, 0.8),
    ameixa: () => fruit(2, 0, 0, 0.8),
    laranja: () => fruit(3, 0, 0, 0.8),
    cubo: () => rect(-16, -12, 32, 32, mint, 3),
    bolinha: () => pt(0, 5, 14, blue),
    dado: () =>
      rect(-15, -10, 30, 30, 'white', 6) +
      [
        [-7, -2],
        [7, -2],
        [0, 5],
        [-7, 12],
        [7, 12],
      ]
        .map(([x, y]) => pt(x, y, 2, '#172541'))
        .join(''),
    botao: () => pt(0, 5, 14, red) + pt(-5, 5, 2.5, 'white') + pt(5, 5, 2.5, 'white'),
    bola: () =>
      pt(0, 3, 16, 'white') + path('M-16 3H16M0 -13V19M-11 -8Q0 3 -11 14M11 -8Q0 3 11 14'),
    melao: () => pt(0, 3, 16, '#d8e87a') + path('M0 -13V19M-9 -10Q-14 3 -9 16M9 -10Q14 3 9 16'),
    melancia: () =>
      pt(0, 1, 18, '#3f9b57') + path('M0 -17V19M-10 -14Q-16 1 -10 16M10 -14Q16 1 10 16'),
    abacaxi: () =>
      path('M0 -8L-9 -19L-2 -14L0 -22L2 -14L9 -19Z', '#51b562') +
      rect(-12, -8, 24, 28, gold, 11) +
      path('M-10 0L8 17M-3 -7L11 7M10 0L-8 17M3 -7L-11 7'),
    gato: () => rosto('#ffc98a', path('M-14 0L-13 -17L-3 -10ZM14 0L13 -17L3 -10Z', '#ffc98a')),
    coelho: () =>
      rosto('white', rect(-10, -21, 7, 20, 'white', 4) + rect(3, -21, 7, 20, 'white', 4)),
    hamster: () => rosto('#e8b98a', pt(-11, -8, 5, '#e8b98a') + pt(11, -8, 5, '#e8b98a')),
    cachorro: () =>
      rosto('#c99a6b', '') +
      path('M-13 -5Q-22 -2 -18 13Q-11 10 -11 -3ZM13 -5Q22 -2 18 13Q11 10 11 -3Z', '#8a5a34'),
    caixa: (cor = '#d9a066') => rect(-17, -12, 34, 32, cor, 3) + path('M-17 -4H17'),
    meia: () => path('M-8 -16H6V4L17 11Q19 20 9 20H-1Q-8 18 -8 9Z', '#a6c3ff') + path('M-8 -9H6'),
    lata: () => rect(-11, -12, 22, 32, '#bcc9ff', 5) + path('M-11 -5H11M-11 13H11'),
    grande: () => laco(-17, -14, 34, 34, red),
    pequeno: () => laco(-11, -2, 22, 22, gold),
    saco: () => path('M-8 -9Q-25 20 -13 20H13Q25 20 8 -9L12 -18H-12ZM-8 -9H8', '#e6cfa2'),
    pote: () => rect(-15, -8, 30, 28, '#bfe7ff', 6) + rect(-17, -16, 34, 9, blue, 3),
    cesta: () => path('M-14 0Q0 -30 14 0') + path('M-19 0H19L14 20H-14Z', '#d9a066'),
    lapis: () => path('M-13 20L-18 21L-17 14L10 -17L17 -11Z', gold) + path('M-13 20L-17 14'),
    moeda: () => pt(0, 5, 14, gold) + pt(0, 5, 9, '#ffdc85'),
    borracha: () => rect(-18, 0, 36, 19, '#ff9ecb', 5) + rect(-18, 0, 14, 19, 'white', 5),
    clipe: () => path('M-7 14V-8a7 7 0 0 1 14 0V11a4 4 0 0 1 -8 0V-5'),
    caderno: () => rect(-14, -16, 29, 36, blue, 3) + path('M-7 -16V20M-1 -7H10M-1 1H10'),
    peso: () => path('M-13 -9H13L19 20H-19Z', '#c3cfe4') + path('M-5 -9V-14H5V-9'),
    estrela: () => estrelinha(0, 3, 18, gold),
    cartao: () => rect(-15, -16, 30, 36, 'white', 5),
    figurinha: () => rect(-12, -15, 24, 34, 'white', 4) + estrelinha(0, 2, 9, gold),
    crianca: () =>
      rosto('#f2c49b', path('M-15 3Q-17 -16 0 -16Q17 -16 15 3Q8 -8 -15 3Z', '#6b4a2f')),
    bala: () => path('M-10 5L-19 -4V14ZM10 5L19 -4V14Z', red) + rect(-11, -4, 22, 18, red, 8),
    flor: () =>
      path('M0 0V20') +
      rep(5, (j) =>
        pt(8 * Math.sin((j * 2 * Math.PI) / 5), -5 - 8 * Math.cos((j * 2 * Math.PI) / 5), 5, red),
      ) +
      pt(0, -5, 4, gold),
  }
function estrelinha(x, y, r, cor) {
  return path(
    'M' +
      range(10)
        .map((j) => {
          const v = (j * Math.PI) / 5,
            R = j % 2 ? r * 0.42 : r
          return x + R * Math.sin(v) + ' ' + (y - R * Math.cos(v))
        })
        .join('L') +
      'Z',
    cor,
  )
}
// `coisa('peso:300')` desenha o peso com o 300 escrito nele. O terceiro pedaço é a cor.
function coisa(nome, x, y, escala = 1) {
  const [tipo, texto, cor] = String(nome).split(':')
  return (
    '<g transform="translate(' +
    x +
    ' ' +
    y +
    ') scale(' +
    escala +
    ')">' +
    COISAS[tipo](cor) +
    (texto ? tx(0, 14, texto, texto.length > 4 ? 10 : texto.length > 2 ? 13 : 17) : '') +
    '</g>'
  )
}
// Um monte de coisas em fileiras, apoiado em (x, chao).
function monte(lista, x, chao, largura = 116) {
  const colunas = Math.max(
      Math.min(3, lista.length),
      Math.ceil(Math.sqrt(lista.length * (lista.length > 6 ? 2 : 1.6))),
    ),
    lado = Math.min(38, largura / Math.max(1, colunas)),
    fileiras = Math.ceil(lista.length / colunas)
  return lista
    .map((t, j) => {
      const f = Math.floor(j / colunas),
        nesta = f === fileiras - 1 ? lista.length - f * colunas : colunas
      return coisa(
        t,
        x + ((j % colunas) - (nesta - 1) / 2) * lado,
        chao - (f + 0.5) * lado,
        lado / 40,
      )
    })
    .join('')
}
// Balança de dois pratos. `lado`: -1 desce a esquerda, 0 fica reta, 1 desce a direita.
function balanca(esquerda, direita, lado = 0) {
  const dy = 16 * Math.sign(lado),
    prato = (x, y, lista, cor) =>
      path(
        'M' +
          (x - 60) +
          ' ' +
          y +
          'Q' +
          (x - 54) +
          ' ' +
          (y + 21) +
          ' ' +
          x +
          ' ' +
          (y + 21) +
          'Q' +
          (x + 54) +
          ' ' +
          (y + 21) +
          ' ' +
          (x + 60) +
          ' ' +
          y +
          'Z',
        cor,
      ) + monte(lista, x, y - 1)
  return svg(
    390,
    216,
    rect(139, 196, 112, 13, '#8ea5cb') +
      path('M170 196L195 116L220 196Z', gold) +
      path('M66 ' + (124 - dy) + 'L324 ' + (124 + dy)) +
      pt(195, 124, 9, '#ffad28') +
      prato(66, 122 - dy, esquerda, '#85dbc6') +
      prato(324, 122 + dy, direita, '#c7dbff'),
  )
}
// Grupos lado a lado: o que já entrou, os lugares vazios e o que ficou de fora.
function potinhos({ grupos, cabe, tipo, nome, fora = 0, vagas = false, numerado = false }) {
  const colunas = cabe > 9 ? 5 : cabe > 6 ? 4 : cabe === 4 ? 2 : Math.min(3, cabe),
    total = grupos.length * cabe,
    lado = total > 20 ? 26 : 30,
    LARGO = 470,
    W = colunas * lado + 14,
    fileiras = Math.ceil(cabe / colunas),
    D = fileiras * lado + 12,
    porLinha = Math.max(1, Math.floor(LARGO / (W + 10))),
    linhas = Math.ceil(grupos.length / porLinha),
    passo = D + (nome ? 30 : 12),
    solta = fora > 24 ? 34 : 42,
    porFila = Math.floor(LARGO / solta)
  let y = 6
  const dentro = grupos
    .map((quantos, j) => {
      const nesta = Math.min(porLinha, grupos.length - Math.floor(j / porLinha) * porLinha),
        X = LARGO / 2 - (nesta * (W + 10) - 10) / 2 + (j % porLinha) * (W + 10),
        Y = y + Math.floor(j / porLinha) * passo
      return (
        rect(X, Y, W, D, '#e8f0ff', 9) +
        rep(cabe, (t) => {
          const cx = X + 7 + ((t % colunas) + 0.5) * lado,
            cy = Y + 6 + (Math.floor(t / colunas) + 0.5) * lado
          return t < quantos
            ? coisa(tipo, cx, cy - 1, lado / 43)
            : vagas
              ? '<circle cx="' +
                cx +
                '" cy="' +
                cy +
                '" r="' +
                lado / 3 +
                '" fill="white" stroke-dasharray="3 4"/>'
              : ''
        }) +
        (nome ? tx(X + W / 2, Y + D + 17, numerado ? nome + ' ' + (j + 1) : nome, 14) : '')
      )
    })
    .join('')
  y += linhas * passo
  const solto = fora
    ? rep(fora, (j) => {
        const f = Math.floor(j / porFila),
          nesta = Math.min(porFila, fora - f * porFila)
        return coisa(
          tipo,
          LARGO / 2 + ((j % porFila) - (nesta - 1) / 2) * solta,
          y + (f + 0.5) * solta,
          solta / 43,
        )
      })
    : ''
  return svg(LARGO, y + (fora ? Math.ceil(fora / porFila) * solta + 4 : 0), dentro + solto)
}
// As quatro direções, na ordem em que o caminho é guardado: direita, cima, baixo, esquerda.
const PASSOS = [
    [1, 0],
    [0, 1],
    [0, -1],
    [-1, 0],
  ],
  SETAS = '→↑↓←'
// Por onde a trilha passa. Um passo que sairia da malha ou entraria num ponto fechado não conta.
function trilhaDe(passos, { w, h, inicio = [0, 0], fechadas = [] }) {
  const trilha = [inicio]
  for (const j of passos) {
    const [x, y] = trilha.at(-1),
      [u, t] = PASSOS[j],
      para = [x + u, y + t]
    if (para[0] < 0 || para[0] > w || para[1] < 0 || para[1] > h || fechadas.includes(para.join()))
      break
    trilha.push(para)
  }
  return trilha
}
const robo = (x, y) =>
  path('M' + x + ' ' + (y - 11) + 'V' + (y - 17)) +
  pt(x, y - 18, 2.5, red) +
  rect(x - 13, y - 11, 26, 22, gold, 7) +
  pt(x - 5, y - 1, 2.2, '#12284b') +
  pt(x + 5, y - 1, 2.2, '#12284b')
const formiga = (x, y, cor) =>
  path(
    'M' +
      (x - 2) +
      ' ' +
      (y + 3) +
      'l-8 9M' +
      (x + 1) +
      ' ' +
      (y + 3) +
      'l0 10M' +
      (x + 4) +
      ' ' +
      (y + 3) +
      'l8 9M' +
      (x + 12) +
      ' ' +
      (y - 6) +
      'l3 -9M' +
      (x + 15) +
      ' ' +
      (y - 5) +
      'l7 -6',
  ) +
  pt(x - 11, y, 8, cor) +
  pt(x + 1, y, 6, cor) +
  pt(x + 13, y - 2, 7, cor)
// No tabuleiro do robô a casa é o quadradinho, e ele fica dentro dela. Na malha ele anda pelas
// linhas, de cruzamento em cruzamento.
function malha(mapa, trilhas) {
  const {
      w,
      h,
      inicio = [0, 0],
      alvo,
      fechadas = [],
      rosa,
      casas,
      nomes,
      lugares = [],
      quem,
    } = mapa,
    unidade = casas
      ? Math.min(56, 440 / (w + 1), 200 / (h + 1))
      : Math.min(66, 340 / Math.max(1, w), 190 / Math.max(1, h)),
    meio = casas ? 0.5 : 0,
    X = (u) => 30 + (u + meio) * unidade,
    Y = (t) => 30 + (h - t + meio) * unidade,
    base = Y(0) + (casas ? unidade / 2 : 0)
  let d = casas
    ? rep(w + 1, (u) =>
        rep(h + 1, (t) =>
          rect(
            30 + u * unidade,
            30 + (h - t) * unidade,
            unidade,
            unidade,
            fechadas.includes(u + ',' + t)
              ? '#24324b'
              : trilhas && u === inicio[0] && t === inicio[1]
                ? '#ffe6a3'
                : (u + t) % 2
                  ? 'white'
                  : '#e3ecfb',
            0,
          ),
        ),
      )
    : rep(w + 1, (u) => path('M' + X(u) + ' 30V' + Y(0))) +
      rep(h + 1, (t) => path('M30 ' + Y(t) + 'H' + X(w))) +
      rep(w + 1, (u) =>
        rep(h + 1, (t) =>
          fechadas.includes(u + ',' + t)
            ? pt(X(u), Y(t), 13, '#24324b')
            : pt(X(u), Y(t), 4, 'white'),
        ),
      )
  if (rosa) d += pt(X(rosa[0]), Y(rosa[1]), 11, '#eb447f')
  if (nomes)
    d +=
      rep(w + 1, (u) => tx(X(u), base + (casas ? 20 : 34), 'ABCDEFGHIJ'[u], 16)) +
      rep(h + 1, (t) => tx(casas ? 16 : 10, Y(t) + 6, t + 1, 16))
  if (alvo) d += estrelinha(X(alvo[0]), Y(alvo[1]), 13, gold)
  for (const [tipo, nome, u, t] of lugares) d += lugar([tipo, nome, X(u), Y(t)])
  ;(trilhas || []).forEach((trilha, k) => {
    const desvio = k * 5
    d +=
      '<polyline points="' +
      trilha.map(([u, t]) => X(u) + desvio + ',' + (Y(t) - desvio)).join(' ') +
      '" stroke="' +
      ['#1b63ee', '#f08a00'][k] +
      '" stroke-width="7"/>' +
      (quem === 'formiga'
        ? formiga(
            X(trilha.at(-1)[0]) + 2 * desvio - 3,
            Y(trilha.at(-1)[1]) - 3 * desvio + 6,
            [blue, '#f08a00'][k],
          )
        : quem === 'crianca'
          ? coisa('crianca', X(trilha.at(-1)[0]), Y(trilha.at(-1)[1]) - (casas ? 3 : 14), 0.85)
          : robo(X(trilha.at(-1)[0]) + desvio, Y(trilha.at(-1)[1]) - desvio))
  })
  return svg(
    X(w) + (casas ? unidade / 2 : 0) + 30,
    base + (nomes ? (casas ? 28 : 42) : lugares.length ? 44 : 26),
    d,
  )
}
// Galhos que se abrem: cada divisão tem as passagens de `niveis`. `escolhas` é o caminho de agora.
function arvore(niveis, escolhas, achados) {
  const finais = niveis.reduce((x, y) => x * y, 1),
    W = 500,
    D = 58,
    ponto = (galho) => {
      const largura = W / niveis.slice(0, galho.length).reduce((x, y) => x * y, 1)
      let x = 0,
        passo = W
      galho.forEach((j, k) => {
        passo /= niveis[k]
        x += j * passo
      })
      return [x + largura / 2, 22 + galho.length * D]
    }
  let d = ''
  const desce = (galho) => {
    if (galho.length === niveis.length) return
    range(niveis[galho.length]).forEach((j) => {
      const filho = [...galho, j],
        [x, y] = ponto(galho),
        [u, t] = ponto(filho),
        aceso = escolhas.slice(0, filho.length).join() === filho.join()
      d +=
        '<path d="M' +
        x +
        ' ' +
        y +
        'L' +
        u +
        ' ' +
        t +
        '" stroke="' +
        (aceso ? '#1b63ee' : '#a9b8d3') +
        '" stroke-width="' +
        (aceso ? 8 : 5) +
        '"/>'
      desce(filho)
      if (filho.length === niveis.length)
        d +=
          rect(u - 15, t - 8, 30, 26, achados.includes(filho.join('')) ? gold : 'white', 6) +
          (achados.includes(filho.join(''))
            ? path('M' + (u - 7) + ' ' + (t + 5) + 'l5 6l9 -12')
            : '')
      else d += pt(u, t, 6, 'white')
    })
  }
  desce([])
  return svg(W, 22 + niveis.length * D + 24, d + robo(...ponto(escolhas)))
}
// Uma fila de crianças. `nomes` diz quem está em cada lugar (a contar de 1) e `marcadas`, quem
// já foi contada. Com `acao`, cada criança pode ser tocada.
function filaDeCriancas(total, nomes, marcadas, acao) {
  const passo = Math.min(50, 520 / total),
    largo = Math.max(400, 48 + total * passo),
    comeco = (largo - total * passo) / 2,
    X = (j) => comeco + (j + 0.5) * passo
  return svg(
    largo,
    124,
    path('M' + (comeco - 4) + ' 88H' + (largo - comeco + 4)) +
      rep(total, (j) => {
        const nome = nomes[j + 1],
          dentro =
            '<rect x="' +
            (X(j) - passo / 2) +
            '" y="24" width="' +
            passo +
            '" height="70" fill="transparent" stroke="none"/>' +
            coisa('crianca', X(j), 64, Math.min(1, passo / 44)) +
            (nome
              ? path('M' + X(j) + ' 42l-6 -9h12Z', gold) + tx(X(j), 26, nome, 14)
              : marcadas.includes(j + 1)
                ? pt(X(j), 34, 7, '#1b63ee')
                : '')
        return acao
          ? alvo(
              'crianca' + j,
              'Lugar ' + (j + 1),
              acao + '(' + (j + 1) + ')',
              dentro,
              marcadas.includes(j + 1),
            )
          : dentro
      }) +
      tx(48, 114, '← esquerda', 14) +
      tx(largo - 48, 114, 'direita →', 14),
  )
}
// Uma pessoa com o braço direito levantado, vista de frente ou de costas.
function pessoa(nome, deCostas, esquerda, direita) {
  const lado = deCostas ? 1 : -1,
    pele = '#f2c49b',
    cabelo = '#6b4a2f'
  return svg(
    380,
    212,
    path('M160 200V120Q160 96 190 96Q220 96 220 120V200Z', mint) +
      '<g stroke="#172541" stroke-width="13"><path d="M' +
      (190 + lado * 24) +
      ' 116L' +
      (190 + lado * 52) +
      ' 62"/><path d="M' +
      (190 - lado * 24) +
      ' 116L' +
      (190 - lado * 42) +
      ' 168"/></g>' +
      '<g stroke="' +
      mint +
      '" stroke-width="9"><path d="M' +
      (190 + lado * 24) +
      ' 116L' +
      (190 + lado * 52) +
      ' 62"/><path d="M' +
      (190 - lado * 24) +
      ' 116L' +
      (190 - lado * 42) +
      ' 168"/></g>' +
      pt(190 + lado * 54, 55, 9, pele) +
      pt(190 - lado * 43, 173, 9, pele) +
      pt(190, 64, 29, deCostas ? cabelo : pele) +
      (deCostas
        ? ''
        : path('M162 58Q160 32 190 32Q220 32 218 58Q206 44 162 58Z', cabelo) +
          pt(180, 66, 2.6, '#172541') +
          pt(200, 66, 2.6, '#172541') +
          path('M181 76Q190 84 199 76')) +
      tx(190 + lado * 88, 40, 'mão direita', 15, '#8f4600') +
      tx(190, 24, nome, 16) +
      tx(48, 126, esquerda[0], 15) +
      tx(48, 145, esquerda[1], 15) +
      tx(332, 126, direita[0], 15) +
      tx(332, 145, direita[1], 15),
  )
}
// Figura com cantos que a criança testa: o quadrado amarelo encosta no canto tocado.
function cantos(figuras, testados, largura, altura) {
  let numero = 0
  const testes = []
  const d = figuras
    .map(([nome, pontos, cor]) => {
      const centro = [0, 1].map((k) => pontos.reduce((t, p) => t + p[k], 0) / pontos.length)
      return (
        path('M' + pontos.map((p) => p.join(' ')).join('L') + 'Z', cor) +
        (nome ? tx(centro[0], centro[1] + 8, nome, 24) : '') +
        pontos
          .map((p, j) => {
            const id = numero++,
              unidade = ([x, y]) => {
                const t = Math.hypot(x - p[0], y - p[1])
                return [(x - p[0]) / t, (y - p[1]) / t]
              },
              u = unidade(pontos.at(j - 1)),
              w = unidade(pontos[(j + 1) % pontos.length]),
              // O outro lado do quadrado fica para dentro da figura.
              giro = u[0] * w[1] - u[1] * w[0] > 0 ? 1 : -1,
              q = [-u[1] * giro, u[0] * giro],
              T = 30,
              angulo = (Math.acos(u[0] * w[0] + u[1] * w[1]) * 180) / Math.PI
            testes[id] = Math.abs(angulo - 90) < 2 ? 0 : angulo > 90 ? 1 : -1
            const feito = testados.includes(id)
            return alvo(
              'canto' + id,
              'Canto ' + (id + 1),
              'canto(' + id + ')',
              pt(p[0], p[1], 19, 'transparent').replace('/>', ' stroke="none"/>') +
                (feito
                  ? '<path d="M' +
                    [
                      p,
                      [p[0] + T * u[0], p[1] + T * u[1]],
                      [p[0] + T * (u[0] + q[0]), p[1] + T * (u[1] + q[1])],
                      [p[0] + T * q[0], p[1] + T * q[1]],
                    ]
                      .map((t) => t.join(' '))
                      .join('L') +
                    'Z" fill="' +
                    gold +
                    '" fill-opacity=".85"/>'
                  : '') +
                pt(p[0], p[1], 6, feito ? '#1b63ee' : 'white'),
              feito,
            )
          })
          .join('')
      )
    })
    .join('')
  return [svg(largura, altura, d), testes]
}
// Torres de cubinhos lado a lado. `novos` são os cubinhos que a criança pôs.
function torres(alturas, novos = [], acao = '') {
  const alto = Math.max(5, ...alturas) * 31 + 24,
    lado = 60
  return svg(
    alturas.length * lado + 36,
    alto + 22,
    alturas
      .map((total, k) => {
        const cubos = rep(total, (j) => {
          const novo = j >= total - (novos[k] || 0)
          return (
            '<g transform="translate(' +
            (22 + k * lado) +
            ' ' +
            (alto - j * 31) +
            ')">' +
            rect(0, -30, 40, 31, novo ? gold : blue, 1) +
            path('M0 -30l12 -9h40l-12 9Z', novo ? '#ffe6a3' : '#bde5ff') +
            path('M40 -30l12 -9v31l-12 9Z', novo ? '#d99a00' : '#3073d5') +
            '</g>'
          )
        })
        return acao
          ? alvo(
              'torre' + k,
              'Torre ' + (k + 1),
              acao + '(' + k + ')',
              '<rect x="' +
                (18 + k * lado) +
                '" y="0" width="56" height="' +
                (alto + 4) +
                '" fill="transparent" stroke="none"/>' +
                cubos,
            )
          : cubos
      })
      .join('') + path('M8 ' + (alto + 2) + 'H' + (alturas.length * lado + 28)),
  )
}
// Construção de 3 por 3 pilhas vista de um canto. As pilhas do fundo são desenhadas primeiro.
function construcao(pilhas, lado = 3) {
  const A = 26,
    topo = Math.max(1, ...pilhas),
    X = (x, y) => 20 + lado * A + (x - y) * A,
    Y = (x, y, z) => 24 + topo * A * 1.1 + (x + y) * A * 0.5 - z * A * 1.1
  let d = ''
  for (let y = 0; y < lado; y++)
    for (let x = 0; x < lado; x++) {
      const p = [X(x, y), Y(x, y, 0)]
      d += path(
        'M' +
          p.join(' ') +
          'l' +
          A +
          ' ' +
          A * 0.5 +
          'l' +
          -A +
          ' ' +
          A * 0.5 +
          'l' +
          -A +
          ' ' +
          -A * 0.5 +
          'Z',
        '#edf2f9',
      )
    }
  for (let y = 0; y < lado; y++)
    for (let x = 0; x < lado; x++)
      for (let z = 0; z < pilhas[y * lado + x]; z++) {
        const u = X(x, y),
          t = Y(x, y, z + 1),
          h = A * 1.1
        d +=
          path(
            'M' +
              u +
              ' ' +
              t +
              'l' +
              A +
              ' ' +
              A * 0.5 +
              'l' +
              -A +
              ' ' +
              A * 0.5 +
              'l' +
              -A +
              ' ' +
              -A * 0.5 +
              'Z',
            '#bde5ff',
          ) +
          path(
            'M' +
              (u - A) +
              ' ' +
              (t + A * 0.5) +
              'l' +
              A +
              ' ' +
              A * 0.5 +
              'v' +
              h +
              'l' +
              -A +
              ' ' +
              -A * 0.5 +
              'Z',
            blue,
          ) +
          path(
            'M' +
              (u + A) +
              ' ' +
              (t + A * 0.5) +
              'l' +
              -A +
              ' ' +
              A * 0.5 +
              'v' +
              h +
              'l' +
              A +
              ' ' +
              -A * 0.5 +
              'Z',
            '#3073d5',
          )
      }
  return svg(40 + 2 * lado * A, 34 + topo * A * 1.1 + lado * A, d)
}
// Vista de um lado só: quadradinhos em colunas.
function vista(alturas, linhas) {
  const lado = 30
  return svg(
    alturas.length * lado + 12,
    linhas * lado + 12,
    path('M4 ' + (linhas * lado + 7) + 'H' + (alturas.length * lado + 8)) +
      alturas
        .map((t, j) =>
          rep(t, (y) => rect(6 + j * lado, 6 + (linhas - 1 - y) * lado, lado, lado, blue, 1)),
        )
        .join(''),
  )
}
// Vista de cima: um quadradinho para cada pilha, seja qual for a altura.
const deCima = (pilhas, colunas) =>
  svg(
    colunas * 30 + 12,
    (pilhas.length / colunas) * 30 + 12,
    pilhas
      .map((t, j) =>
        t
          ? rect(6 + (j % colunas) * 30, 6 + Math.floor(j / colunas) * 30, 30, 30, '#bde5ff', 1)
          : '',
      )
      .join(''),
  )
// Uma figura do padrão. As cores viram contas, e as palavras viram desenho.
function figura(tipo, x, y, r = 15) {
  const cores = {
    vermelha: red,
    amarela: gold,
    verde: mint,
    azul: blue,
    rosa: '#ff9ecb',
    branca: 'white',
    preta: '#3d4a66',
  }
  if (cores[tipo]) return pt(x, y, r, cores[tipo])
  if (tipo === 'cinza' || tipo === 'branco')
    return rect(x - r, y - r, 2 * r, 2 * r, tipo === 'cinza' ? '#aeb9ca' : 'white', 2)
  if (tipo === 'flor') return coisa('flor', x, y, r / 17)
  if (tipo === 'folha')
    return (
      path(
        'M' +
          (x - r) +
          ' ' +
          (y + r) +
          'Q' +
          (x - r) +
          ' ' +
          (y - r) +
          ' ' +
          (x + r) +
          ' ' +
          (y - r) +
          'Q' +
          (x + r) +
          ' ' +
          (y + r) +
          ' ' +
          (x - r) +
          ' ' +
          (y + r) +
          'Z',
        '#7bd06a',
      ) + path('M' + (x - r) + ' ' + (y + r) + 'L' + (x + r * 0.4) + ' ' + (y - r * 0.4))
    )
  if (tipo === 'estrela') return estrelinha(x, y, r + 2, gold)
  if (tipo === 'círculo') return pt(x, y, r, blue)
  if (tipo === 'quadrado') return rect(x - r, y - r, 2 * r, 2 * r, red, 2)
  return pt(x, y, r + 1, 'white') + tx(x, y + 7, tipo, 19)
}
// Quadros lado a lado, dois por linha, e um desenho com a largura dada.
const emPares = (...quadros) =>
    '<div style="display:grid;grid-template-columns:repeat(2,auto);gap:10px;justify-content:center;align-items:stretch;max-width:100%">' +
    quadros.join('') +
    '</div>',
  comLargura = (w, h) => '<div style="width:' + w + 'px;max-width:100%;margin:auto">' + h + '</div>'
// Reta numérica em partes iguais. `rotulos` diz o texto de alguns tracinhos, `pontos` são
// [valor, cor, nome] e `faixas` são [começo, fim, cor, texto], desenhadas em cima da reta.
const reta = (de, ate, partes, rotulos, pontos = [], faixas = []) => {
  const X = (t) => 34 + (372 * (t - de)) / (ate - de)
  return svg(
    440,
    116,
    path('M14 64H426') +
      rep(partes + 1, (j) => {
        const x = X(de + ((ate - de) * j) / partes)
        return (
          path('M' + x + ' ' + (rotulos[j] ? 52 : 56) + 'V' + (rotulos[j] ? 78 : 72)) +
          (rotulos[j] ? tx(x, 102, rotulos[j], 17) : '')
        )
      }) +
      faixas
        .map(
          ([a, b, cor, t]) =>
            rect(X(a), 26, X(b) - X(a), 22, cor, 3) + (t ? tx((X(a) + X(b)) / 2, 43, t, 15) : ''),
        )
        .join('') +
      pontos.map(([v, cor, t]) => pt(X(v), 64, 8, cor) + (t ? tx(X(v), 22, t, 18) : '')).join(''),
  )
}
// Barra de comprimento: cada pedaço tem o tamanho certo dentro do total.
const barra = (nome, total, pedacos) =>
  (nome ? cap(nome) : '') +
  tape(
    pedacos.map(([tamanho, texto, cor], j) => [tamanho, cor || (j % 2 ? gold : mint), texto ?? '']),
    total,
  )
// Tabela com títulos. `tocar` diz se os títulos também podem ser marcados.
function tabela(titulo, colunas, linhas, tocar = false) {
  const marca = (texto, id, extra = '') =>
      texto === ''
        ? '<b></b>'
        : texto === '?'
          ? '<b style="border:2px dashed #087267;border-radius:10px;padding:8px 0">?</b>'
          : btn(texto, 'toggle(' + id + ')', s.a.includes(id), extra),
    nome = (texto, id) => (tocar ? marca(texto, id) : '<b>' + texto + '</b>')
  return mat(
    cap(titulo) +
      grid(
        colunas.length,
        colunas.map((t, j) => nome(t, 900 + j)).join('') +
          linhas
            .map(
              ([t, ...valores], y) =>
                nome(t, 800 + y) + valores.map((valor, x) => marca(valor, y * 10 + x)).join(''),
            )
            .join(''),
        colunas.length > 3 ? 106 : 128,
      ),
  )
}
function chooseSteps(labels) {
  return (
    '<div class=notes>' +
    labels
      .map((t, j) =>
        btn(
          (s.a.includes(j) ? s.a.indexOf(j) + 1 + '. ' : '') + t,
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
