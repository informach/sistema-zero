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
function clock(m) {
  const hand = (a, len) =>
    path('M100 100L' + (100 + len * Math.sin(a)) + ' ' + (100 - len * Math.cos(a)))
  return svg(
    200,
    200,
    pt(100, 100, 97, gold) +
      pt(100, 100, 87, 'white') +
      rep(12, (j) =>
        tx(100 + 70 * Math.sin((j * Math.PI) / 6), 106 - 70 * Math.cos((j * Math.PI) / 6), j || 12),
      ) +
      '<g stroke-width="8">' +
      hand((Math.PI * (9 + m / 60)) / 6, 39) +
      '</g><g stroke="#1b5cf3" stroke-width="5">' +
      hand((m * Math.PI) / 30, 57) +
      '</g>' +
      pt(100, 100, 6, red),
  )
}
// `lines` sai do canto dourado; com `todos`, cada linha é um par de cantos e todos têm número.
function poly(len, lines = [], todos = false) {
  const p = range(len).map((j) => [
    120 + 99 * Math.sin((2 * Math.PI * j) / len),
    120 - 99 * Math.cos((2 * Math.PI * j) / len),
  ])
  return svg(
    240,
    240,
    path('M' + p.join('L') + 'Z', '#b2f2dd') +
      lines.map((j) => path('M' + (todos ? p[j[0]] + 'L' + p[j[1]] : '120 21L' + p[j]))).join('') +
      p
        .map(
          ([u, v], j) =>
            pt(u, v, 13, j || todos ? '#263767' : gold) +
            (j || todos ? tx(u, v + 5, todos ? j + 1 : j, 15, 'white') : ''),
        )
        .join(''),
  )
}
// Uma roleta com partes iguais e o ponteiro em cima.
function roleta(nomes, cores = [gold, mint, '#d9e6ff']) {
  const q = nomes.length,
    ponto = (a, r) => [100 + r * Math.sin(a), 108 - r * Math.cos(a)]
  return figura(
    190,
    200,
    204,
    rep(q, (j) => {
      const a = (2 * Math.PI * j) / q,
        b = (2 * Math.PI * (j + 1)) / q
      return (
        path(
          'M100 108L' + ponto(a, 88) + 'A88 88 0 ' + (q < 2 ? 1 : 0) + ' 1 ' + ponto(b, 88) + 'Z',
          cores[j % cores.length],
        ) + tx(ponto((a + b) / 2, 54)[0], ponto((a + b) / 2, 54)[1] + 9, nomes[j], 28)
      )
    }) + path('M88 4H112L100 32Z', red),
  )
}
// O molde do cubo, dobrado em 3 passos: o 1 é o chão, os vizinhos sobem e o 3 fecha por cima.
function molde(passo) {
  const g = (passo * Math.PI) / 6,
    [c, q] = [Math.cos(g), Math.sin(g)],
    [c2, q2] = [1 + c + Math.cos(2 * g), q + Math.sin(2 * g)],
    faces = [
      [5, [0, 1, 0], [1, 1, 0], [1, 1 + c, q], [0, 1 + c, q]],
      [1, [0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]],
      [2, [0, 0, 0], [0, 1, 0], [-c, 1, q], [-c, 0, q]],
      [4, [1, 0, 0], [1, 1, 0], [1 + c, 1, q], [1 + c, 0, q]],
      [3, [1 + c, 0, q], [1 + c, 1, q], [c2, 1, q2], [c2, 0, q2]],
      [6, [0, 0, 0], [1, 0, 0], [1, -c, q], [0, -c, q]],
    ],
    ponto = ([x, y, z]) => [106 + 74 * x + 40 * y, 190 - 38 * y - 74 * z]
  return svg(
    390,
    232,
    faces
      .map(([nome, ...v]) => {
        const p = v.map(ponto),
          meio = [0, 1].map((k) => p.reduce((t, u) => t + u[k], 0) / 4)
        return (
          '<g fill-opacity=".72">' +
          path('M' + p.join('L') + 'Z', nome === 1 ? gold : '#c7dbff') +
          '</g>' +
          tx(meio[0], meio[1] + 9, nome, 26)
        )
      })
      .join(''),
  )
}
// As coisas que vão para os grupos e para a balança. Cada uma cabe num quadrado de 40.
const COISAS = {
  bolinha: () => pt(0, 5, 14, blue),
  nova: () => pt(0, 5, 14, gold),
  caixa: () => rect(-18, -13, 36, 33, '#ffdc85', 3) + path('M-18 -5H18'),
  pacote: () => path('M-8 -9Q-25 20 -13 20H13Q25 20 8 -9L12 -18H-12ZM-8 -9H8', '#e6cfa2'),
  peso: () => path('M-13 -9H13L19 20H-19Z', '#c3cfe4') + path('M-5 -9V-14H5V-9'),
  crianca: () =>
    pt(0, 4, 15, '#f2c49b') +
    pt(-6, 3, 2, '#172541') +
    pt(6, 3, 2, '#172541') +
    path('M-4 10Q0 14 4 10') +
    path('M-15 3Q-17 -16 0 -16Q17 -16 15 3Q8 -8 -15 3Z', '#6b4a2f'),
  menina: () => path('M-15 20Q-20 -16 0 -16Q20 -16 15 20Z', '#6b4a2f') + COISAS.crianca(),
}
// `coisa('peso:35 g')` desenha o peso com o texto escrito nele.
function coisa(nome, x, y, escala = 1) {
  const [tipo, texto] = String(nome).split(':')
  return (
    '<g transform="translate(' +
    x +
    ' ' +
    y +
    ') scale(' +
    escala +
    ')">' +
    COISAS[tipo]() +
    (texto ? tx(0, 14, texto, texto.length > 3 ? 12 : texto.length > 2 ? 13 : 17) : '') +
    '</g>'
  )
}
// Um monte de coisas em fileiras, apoiado em (x, chao).
function monte(lista, x, chao) {
  const colunas = Math.max(
      Math.min(3, lista.length),
      Math.ceil(Math.sqrt(lista.length * (lista.length > 6 ? 2 : 1.6))),
    ),
    lado = Math.min(38, 116 / Math.max(1, colunas)),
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
// Balança de dois pratos. `lado`: abaixo de zero desce a esquerda, zero fica reta.
function balanca(esquerda, direita, lado = 0) {
  const dy = 16 * Math.sign(lado),
    prato = (x, y, lista, cor) =>
      path(
        'M' +
          [x - 60, y] +
          'Q' +
          [x - 54, y + 21, x, y + 21] +
          'Q' +
          [x + 54, y + 21, x + 60, y] +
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
// O desenho de um grupo, na largura dada.
const figura = (largura, w, h, dentro) =>
  svg(w, h, dentro).replace(
    'class=art',
    'style="width:' + largura + 'px;max-width:100%;display:block"',
  )
const roda = (x, y, r = 13) => pt(x, y, r, 'white') + pt(x, y, 3, '#172541')
const GRUPO = {
  mao: () =>
    figura(
      84,
      100,
      104,
      rep(4, (j) => rect(24 + j * 16, [16, 6, 9, 20][j], 14, 50, '#f2c49b', 7)) +
        '<g transform="rotate(-42 24 74)">' +
        rect(14, 40, 14, 42, '#f2c49b', 7) +
        '</g>' +
        rect(24, 48, 62, 50, '#f2c49b', 14),
    ),
  livros: () =>
    figura(
      300,
      300,
      60,
      rep(10, (j) =>
        rect(12 + j * 27, 6 + (j % 3) * 4, 24, 44 - (j % 3) * 4, [blue, gold, mint, red][j % 4], 3),
      ) + rect(2, 50, 296, 8, '#8a5a34', 2),
    ),
  cadeiras: () =>
    figura(
      240,
      240,
      60,
      rep(
        4,
        (j) =>
          '<g transform="translate(' +
          (14 + j * 58) +
          ' 4)">' +
          rect(4, 0, 30, 26, gold, 4) +
          rect(0, 26, 38, 9, '#8a5a34', 3) +
          path('M5 35V52M33 35V52') +
          '</g>',
      ),
    ),
  cachorro: () =>
    figura(
      118,
      130,
      90,
      path('M22 34Q8 26 8 12') +
        rep(4, (j) => rect([26, 40, 72, 86][j], 52, 10, 32, '#c99a6b', 4)) +
        rect(20, 30, 78, 32, '#c99a6b', 14) +
        pt(100, 26, 18, '#c99a6b') +
        path('M88 14Q78 18 82 36Q90 34 91 22Z', '#8a5a34') +
        pt(105, 22, 2, '#172541') +
        pt(117, 28, 3, '#172541'),
    ),
  ovos: () =>
    figura(
      210,
      210,
      84,
      rect(3, 3, 204, 78, '#d9b98a', 12) +
        rep(
          12,
          (j) =>
            '<ellipse cx="' +
            (24 + (j % 6) * 32.5) +
            '" cy="' +
            (24 + Math.floor(j / 6) * 36) +
            '" rx="11" ry="14" fill="white"/>',
        ),
    ),
  bicicleta: () =>
    figura(
      104,
      112,
      74,
      roda(24, 50, 19) +
        roda(88, 50, 19) +
        path('M24 50L42 22H76L54 50ZM42 22L54 50M76 22L88 50M36 20H48M76 22L73 10H84'),
    ),
  triciclo: () =>
    figura(
      104,
      112,
      74,
      roda(20, 56, 13) +
        roda(44, 56, 13) +
        roda(90, 48, 21) +
        path('M20 56L38 30H66L44 56M66 30L90 48L78 14M70 12H88') +
        rect(24, 22, 24, 9, red, 4),
    ),
  paes: (cheios = 4) =>
    figura(
      200,
      200,
      42,
      rep(4, (j) =>
        j < cheios
          ? rect(8 + j * 48, 6, 40, 30, '#e3a75c', 14) +
            path('M' + (18 + j * 48) + ' 14l8 12M' + (28 + j * 48) + ' 12l8 12')
          : '<rect x="' +
            (8 + j * 48) +
            '" y="6" width="40" height="30" rx="14" fill="white" stroke-dasharray="4 5"/>',
      ),
    ),
}
// Itens lado a lado, com o número de colunas dado.
const emColunas = (n, itens) =>
  '<div style="display:grid;grid-template-columns:repeat(' +
  n +
  ',auto);gap:8px;justify-content:center;align-items:center;max-width:100%">' +
  itens.join('') +
  '</div>'
// Uma fila de lugares numerados. O que ainda não foi descoberto fica com "?".
function pista(valores, nomes, abertos) {
  const colunas = valores.length > 6 ? 5 : valores.length,
    linhas = Math.ceil(valores.length / colunas)
  return svg(
    colunas * 78,
    linhas * 84,
    valores
      .map((t, j) => {
        const x = 39 + (j % colunas) * 78,
          y = 30 + Math.floor(j / colunas) * 84
        return (
          (j % colunas ? path('M' + (x - 50) + ' ' + y + 'h20') : '') +
          pt(x, y, 27, j < abertos ? (j ? mint : gold) : 'white') +
          tx(x, y + 7, j < abertos ? t : '?', 21) +
          tx(x, y + 45, nomes[j], 15)
        )
      })
      .join(''),
  )
}
// Cubinhos em pé. Cada um é [x, y, z, cor]: x vai para a direita, y vem para a frente, z sobe.
const LADOS = {
    amarelo: [gold, '#ffa048', '#e77821'],
    azul: ['#9fd3ff', blue, '#2864d4'],
    verde: ['#a5f0dc', mint, '#169c7c'],
    vazio: ['none', 'none', 'none'],
  },
  CAMADAS = ['amarelo', 'azul', 'verde']
function cubos(lista, afasta = 0) {
  const onde = ([x, y, z]) => [(x - y) * 30, (x + y) * 15 - z * (30 + afasta)],
    pos = lista.map(onde),
    x0 = Math.min(...pos.map((p) => p[0])) - 32,
    y0 = Math.min(...pos.map((p) => p[1])) - 2,
    w = Math.max(...pos.map((p) => p[0])) + 32 - x0,
    h = Math.max(...pos.map((p) => p[1])) + 62 - y0
  return svg(
    w,
    h,
    [...lista]
      .sort((p, q) => p[2] - q[2] || p[0] + p[1] - q[0] - q[1])
      .map((c) => {
        const [X, Y] = onde(c),
          [topo, esq, dir] = LADOS[c[3]]
        return (
          '<g transform="translate(' +
          (X - x0) +
          ',' +
          (Y - y0) +
          ')"' +
          (c[3] === 'vazio' ? ' stroke-dasharray="3 4"' : '') +
          '>' +
          path('M0 0 30 15 0 30 -30 15Z', topo) +
          path('M-30 15 0 30V60L-30 45Z', esq) +
          path('M0 30 30 15V45L0 60Z', dir) +
          '</g>'
        )
      })
      .join(''),
  )
}
const bloco = (w, d, h) =>
  range(w * d * h).map((j) => {
    const z = Math.floor(j / (w * d))
    return [j % w, Math.floor(j / w) % d, z, CAMADAS[z % 3]]
  })
// O que gira: uma seta ou uma peça com a ponta vermelha. O contorno mostra como estava no começo.
function giro(tipo, inicio, quartos) {
  const forma = tipo === 'seta' ? 'M100 24L136 74H114V164H86V74H64Z' : 'M84 60H116V132H160V164H84Z',
    copia = (graus, dentro) => '<g transform="rotate(' + graus + ' 100 100)">' + dentro + '</g>'
  return svg(
    200,
    200,
    (quartos
      ? copia(inicio, '<path d="' + forma + '" fill="none" stroke-dasharray="4 6" opacity=".55"/>')
      : '') +
      copia(
        inicio + quartos * 90,
        path(forma, blue) + (tipo === 'seta' ? '' : path('M84 60L100 28L116 60Z', red)),
      ),
  )
}
// Mapa de casas. `trilha` é a lista de casas por onde o robô passou, da saída até agora.
function mapaDeCasas({ colunas, linhas, letras, trilha, estrela, pedras = [], numeros = true }) {
  const T = 46,
    E = 30,
    centro = ([x, y]) => [E + (x + 0.5) * T, 4 + (linhas - 1 - y + 0.5) * T],
    [rx, ry] = centro(trilha.at(-1))
  return svg(
    E + colunas * T + 6,
    linhas * T + 34,
    rep(linhas, (y) =>
      rep(colunas, (x) => {
        const [cx, cy] = centro([x, y])
        return rect(
          cx - T / 2,
          cy - T / 2,
          T,
          T,
          trilha.some(([u, v]) => u === x && v === y) ? '#d8f6ec' : 'white',
          2,
        )
      }),
    ) +
      (numeros ? rep(linhas, (y) => tx(14, centro([0, y])[1] + 6, y + 1, 17)) : '') +
      rep(colunas, (x) =>
        tx(centro([x, 0])[0], linhas * T + 26, letras ? 'ABCDEFG'[x] : x + 1, 17),
      ) +
      pedras
        .map((c) => {
          const [x, y] = centro(c)
          return path('M' + (x - 17) + ' ' + (y + 15) + 'l5 -22l12 -8l13 9l5 21Z', '#aeb9ca')
        })
        .join('') +
      (estrela ? tx(centro(estrela)[0], centro(estrela)[1] + 11, '★', 32, '#e08a00') : '') +
      (trilha.length > 1
        ? '<g stroke="#07877e" stroke-width="4" stroke-dasharray="2 8">' +
          path('M' + trilha.map(centro).join('L')) +
          '</g>'
        : '') +
      rect(rx - 14, ry - 12, 28, 26, blue, 7) +
      pt(rx - 5, ry - 1, 3, 'white') +
      pt(rx + 5, ry - 1, 3, 'white') +
      path('M' + rx + ' ' + (ry - 12) + 'v-6'),
  )
}
// Gráfico de colunas com as linhas de 2 em 2. As colunas marcadas ganham uma linha até o eixo.
function grafico(nomes, valores, marcadas) {
  const topo = 2 * Math.ceil((Math.max(...valores.map((t) => t ?? 0)) + 1) / 2),
    alto = 200 / topo,
    y = (t) => 214 - t * alto,
    largo = 340 / nomes.length
  return svg(
    400,
    246,
    '<g stroke-width="1">' +
      rep(topo / 2 + 1, (j) => path('M44 ' + y(2 * j) + 'H392') + tx(28, y(2 * j) + 6, 2 * j, 16)) +
      '</g>' +
      nomes
        .map((nome, j) => {
          const x = 48 + j * largo + largo * 0.22,
            w = largo * 0.56,
            v = valores[j]
          return (
            (v === null
              ? tx(x + w / 2, 204, '?', 30)
              : rect(x, y(v), w, v * alto, [blue, gold, mint, red][j % 4], 3)) +
            (marcadas.includes(j)
              ? '<g stroke="#db4e24" stroke-width="3" stroke-dasharray="5 6">' +
                path('M44 ' + y(v) + 'H' + (x + w)) +
                '</g>'
              : '') +
            tx(x + w / 2, 238, nome, 16)
          )
        })
        .join(''),
  )
}
