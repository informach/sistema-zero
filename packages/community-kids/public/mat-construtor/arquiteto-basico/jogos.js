function tool() {
  const { i, j } = D,
    [a, b, c] = nums(),
    v = S.v ?? 1,
    p = S.pa || [],
    u = S.u ?? 1
  if (D.lab) return lab(i)
  if (D.vis) return scenes[D.vis.t](D.vis)
  if (i === 178) return workshop(j)
  if (i === 0 || (i >= 53 && i <= 56)) return plane(i, a, b)
  if (i === 1 || (i >= 33 && i <= 36)) return equation(i, j, a, b, c)
  if (i === 2) {
    const xy = [
      [4, 3],
      [6, 8],
      [5, 12],
      [9, 12],
      [3, 4],
      [7, 24],
      [1, 1],
      [8, 15],
    ][j]
    return triModel(...xy)
  }
  if (i === 3) return rate(j)
  if (i === 4 || i >= 174 || (i >= 17 && i <= 20)) return divide(i, j, a, b)
  if (i <= 24) return factorLab(a, b, v)
  if (i <= 28) {
    return parity(a)
  }
  if (i <= 32) {
    const bins = S.bins || Array(b).fill(0)

    return panel(
      'Distribua as peças nas caixas',
      flex(
        bins
          .map((n, k) =>
            btn(
              letters[k] + '<br>' + (n ? '●'.repeat(n) : '—'),
              'dropIn(' + b + ',' + k + ')',
              n > 0,
              sum(bins) === a ? 'disabled' : '',
            ),
          )
          .join(''),
      ) + big('Restam ' + (a - sum(bins)) + ' de ' + a),
      flex(
        btn('Uma em cada', 'edit({bins:Array(' + b + ').fill(1)})') +
          btn('Esvaziar', 'edit({bins:null})'),
      ),
    )
  }
  if (i <= 40) {
    return panel(
      'Dobre várias vezes',
      flex(group(v + 1, (k) => chip(2 ** k, k === v ? '#ffdf80' : 'white'))) +
        big('2 elevado a ' + v),
      step('v', 'Dobras', v, 0, 8),
    )
  }
  if (i <= 44) return angles(a, b)
  if (i <= 48) return triModel(a, b)
  if (i <= 52) {
    const r = S.v ?? a

    return panel(
      'Raio e quadrado do raio',
      svg(
        point(112, 95, r * 10, 'var(--edge)') +
          point(112, 95, 4) +
          line(112, 95, 112 + r * 10, 95) +
          txt(112 + r * 5, 85, 'r') +
          box(255, 95 - r * 5, r * 10, r * 10, teal) +
          txt(255 + r * 5, 85 - r * 5, r),
      ),
      step('v', 'Raio', r, 1, 8),
    )
  }
  if (i <= 56) return plane(i, a, b)
  if (i <= 60) return scaleModel(false, a)
  if (i <= 68 || (i >= 91 && i <= 94)) return machine(i, a, b)
  if (i <= 72) return codes(a, a, 'pair')
  if (i <= 76) {
    return panel(
      'Marque as peças que servem',
      flex(group(a + b, (k) => select('pa', k, k < a ? 'A' : 'B'))) +
        readout('Seleção', p.length + ' de ' + (a + b)),
      flex(btn('Marcar A', 'edit({pa:range(' + a + ')})') + btn('Limpar', 'edit({pa:[]})')),
    )
  }
  if (i === 77) return parity(13)
  if (i === 78)
    return panel(
      'A regra vale para qual figura?',
      toggleRow('v', ['Triângulo', 'Quadrado'], S.v || 0) +
        svg(
          '<defs><pattern id="stripes" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="4" height="10" fill="var(--berry)"/></pattern></defs><path d="' +
            (S.v ? 'M128 20h144v144H128Z' : 'M200 12L105 169H295Z') +
            '" stroke="var(--berry)" stroke-width="4" fill="' +
            (S.view ? 'url(#stripes)' : 'white') +
            '"/>',
        ) +
        swapView('Sem listras', 'Com listras'),
      S.v
        ? 'A regra fala dos quadrados?'
        : S.view
          ? 'Este cartão segue a regra.'
          : 'Esta combinação respeita a regra?',
    )
  if (i <= 82) {
    return panel(
      'Junte os grupos no total',
      group(3, (k) =>
        info(letters[k], [a, b, c][k], Math.max(a, b, c), p.includes(k) ? teal : 'var(--edge)'),
      ) +
        flex(group(3, (k) => select('pa', k, letters[k]))) +
        big('Subtotal · ' + sum(p.map((k) => [a, b, c][k]))),
    )
  }
  if (i <= 86 || (i >= 142 && i <= 145)) return volume(a, b, c)
  if (i <= 90) return systems(a, b, v, u)
  if (i <= 98) {
    // O número do meio é um terço da soma. Os outros saem dele, dois a dois.
    const m = a / 3,
      d = a - b - c,
      casas = [b, c, d, 3 * m - b - (2 * m - d), m, 3 * m - d - (2 * m - b)]
    casas.push(2 * m - d, 2 * m - c, 2 * m - b)

    return panel(
      'Toda linha, coluna e diagonal soma ' + a,
      grid(3, 3, (k) => (k === 2 ? chip(win ? d : (S.v ?? '?'), '#ffe69e') : chip(casas[k]))) +
        info('Primeira linha · ' + b + ' + ' + c + ' + ' + (S.v ?? '?'), b + c + (S.v ?? 0), a),
      step('v', 'Número que falta', S.v ?? 0, 0, a),
    )
  }
  if (i <= 102) return polygon(a)
  if (i <= 106 || (i >= 162 && i <= 165)) return orderBoard(i, a, b, c)
  if (i <= 110) {
    return panel(
      'Complete até ' + b,
      info('Meta', b, b, blue) + info('Seu teste', a + v, b) + big(a + ' + ' + v),
      step('v', 'Parcela', v, 0, b),
    )
  }
  if (i <= 114) {
    return panel(
      'Posições da esquerda para a direita',
      flex(group(a, (k) => btn(k + 1, 'edit({v:' + (k + 1) + '})', v === k + 1))) +
        readout('Lugar marcado', v + 'º'),
      step('v', 'Lugar', v, 1, a),
    )
  }
  if (i <= 118) {
    return panel(
      'Seis partes iguais',
      strip(6) + big('6 × ' + v + ' cm') + info('Comprimento testado', 6 * v, a),
      step('v', 'Cada parte em cm', v, 1, a),
    )
  }
  if (i <= 122) return progressLine(false, a)
  if (i <= 126) return codes(b, a).replace('Lista A × lista B', 'Símbolo × moldura')
  if (i <= 129) return path(a, b)
  if (i <= 133) {
    return panel(
      'Base de ' + b + ' · marque quartos',
      strip(4) + big(25 * p.length + '%') + readout('Cálculo', p.length + ' × (' + b + ' ÷ 4)'),
      btn('Limpar', 'edit({pa:[]})'),
    )
  }
  if (i <= 137) {
    return panel(
      'Repita o pacote nas duas cores',
      info('Claras', v * a, a * 4, blue) +
        (v * a === c && !win
          ? readout('Escuras', '?') + bar(v * b, b * 4, 'Escuras', '#29346d')
          : info('Escuras', v * b, b * 4, '#29346d')),
      step('v', 'Lotes', v, 1, 4),
    )
  }
  if (i <= 141 || (i >= 150 && i <= 153)) {
    const area = i <= 141

    return panel(
      area ? 'Marque linhas inteiras' : 'Marque uma caixa de cada vez',
      grid(b, a, (k) => select('pa', Math.floor(k / b), area ? '' : '●')) +
        big(p.length + ' × ' + b),
      flex(btn('Todas', 'edit({pa:range(' + a + ')})') + btn('Limpar', 'edit({pa:[]})')),
    )
  }
  if (i <= 149) {
    return panel(
      'Toque para mover de B para A',
      flex(group(a, (k) => select('pa', k, p.includes(k) ? 'A' : 'B'))) +
        readout('Grupo A', p.length + ' de ' + a),
      btn('Reiniciar', 'edit({pa:[]})'),
    )
  }
  if (i <= 157) {
    return panel(
      'Escala em metros',
      strip(a) + readout('Marcados', p.length + ' m') + big(p.length + ' × 100 cm'),
      btn('Marcar tudo', 'edit({pa:range(' + a + ')})'),
    )
  }
  if (i <= 161) return cycle(a)
  if (i <= 169) return carry(a, b)
  const t = S.v ?? Math.floor(b / 2)

  return panel(
    'Separe o segundo número em duas partes',
    svg(
      box(45, 25, t * 19, 128) +
        box(45 + t * 19, 25, (b - t) * 19, 128, teal) +
        txt(24, 95, a) +
        txt(45 + t * 9.5, 178, t) +
        txt(45 + (b + t) * 9.5, 178, b - t),
    ) + big(a + ' × ' + t + ' + ' + a + ' × ' + (b - t)),
    step('v', 'Corte', t, 1, b - 1),
  )
}
function dropIn(n, k) {
  const bins = S.bins || Array(n).fill(0)
  bins[k]++
  edit({ bins })
}

const factors = (n) =>
  range(n)
    .map((k) => k + 1)
    .filter((x) => n % x === 0)
function factorLab(a, b, v) {
  const a1 = factors(a),
    b1 = factors(b)
  const row = (n, list) =>
    '<div class="factors"><b>' +
    n +
    '</b>' +
    list.map((x) => btn(x, 'edit({v:' + x + '})', S.v === x)).join('') +
    '</div>'
  return panel(
    'Divisores de cada número',
    row(a, a1) +
      row(b, b1) +
      (S.v
        ? big(a + ' ÷ ' + v + ' · resto ' + (a % v)) + big(b + ' ÷ ' + v + ' · resto ' + (b % v))
        : 'Escolha um divisor para testar nas duas linhas.'),
    S.v
      ? (a % v) + (b % v) === 0
        ? 'É comum. Existe um maior?'
        : 'Verifique em qual divisão sobrou algo.'
      : '',
  )
}
function equation(i, j, a, b, c) {
  const [k, m, t, l] =
    i === 1
      ? [
          [3, 0, 27, 'x'],
          [1, 15, 42, 'x'],
          [3, 0, null, 'i'],
          [6, 0, 84, 'y'],
          [4, -7, 21, 'x'],
          [4, 0, 52, 'L'],
          [2, 5, null, 'k'],
          [3, 6, 24, 'x'],
        ][j]
      : [a, b, c, 'x']
  const x = S.v ?? 1,
    p = k * x + m
  if (t === null) {
    const taxi = j === 6

    return panel(
      taxi ? 'Como o preço varia?' : 'Compare as idades',
      flex(
        group(4, (t) => {
          const n = taxi ? t : t + 1
          return btn(
            n + ' ' + (taxi ? 'km' : 'ano' + (n === 1 ? '' : 's')),
            'edit({v:' + n + '})',
            x === n,
          )
        }),
      ) +
        info(taxi ? 'Quilômetros' : 'Idade do primo', x, Math.max(12, p), blue) +
        info(taxi ? 'Preço, em reais' : 'Idade de Debinha', p, Math.max(12, p), teal),
      step('v', taxi ? 'Distância' : 'Anos', x, taxi ? 0 : 1, 12),
    )
  }

  const dz = Math.max(-37, Math.min(37, 2 * (p - t))),
    left = 93 + dz,
    right = 93 - dz
  const balance = svg(
    '<path d="M200 93L165 163H235Z" fill="var(--edge)"/>' +
      line(86, left, 314, right, 'var(--dark)', 6) +
      point(200, 93, 8, gold) +
      [
        [86, left, p, blue],
        [314, right, t, teal],
      ]
        .map(
          ([x, y, n, c]) =>
            box(x - 52, y - 42, 104, 38, c) +
            '<text x="' +
            x +
            '" y="' +
            (y - 16) +
            '" style="fill:white;font-size:20px" text-anchor="middle">' +
            n +
            '</text>',
        )
        .join('') +
      txt(
        200,
        184,
        p === t ? 'Equilíbrio' : p < t ? 'Falta no lado esquerdo' : 'Sobra no lado esquerdo',
      ),
  )
  const expr =
    i === 1 && j === 0
      ? x + ' + 2 × ' + x
      : i === 1 && j === 7
        ? '3 × (' + x + ' + 2)'
        : k + ' × ' + x + (m ? ' ' + (m > 0 ? '+' : '−') + ' ' + Math.abs(m) : '')
  const inv =
    big(k + l + (m === 0 ? '' : m < 0 ? ' − ' + -m : ' + ' + m) + ' = ' + t) +
    big(k + l + ' = ' + t + (m === 0 ? '' : m < 0 ? ' + ' + -m : ' − ' + m)) +
    readout('Compare', k + ' × ' + x + ' com ' + (t - m))
  return panel(
    S.view ? 'Desfaça uma conta por vez' : 'Teste o equilíbrio',
    S.view ? inv : balance + big(expr + ' ' + (p === t ? '=' : p < t ? '&lt;' : '&gt;') + ' ' + t),
    swapView('Balança', 'Inversa') + flex(step('v', l, x, 0, 35) + num('v', 'Testar', x, 0, 35)),
  )
}
function systems(a, b, x, y) {
  const d = 154 / a,
    X = (k) => 120 + k * d,
    Y = (k) => 171 - k * d
  const graph = svg(
    group(
      a + 1,
      (k) =>
        line(X(k), 17, X(k), 171, 'var(--edge)', 1) +
        line(X(0), Y(k), X(a), Y(k), 'var(--edge)', 1),
    ) +
      line(120, 171, 285, 171, 'var(--dark)', 2) +
      line(120, 171, 120, 9, 'var(--dark)', 2) +
      line(120, Y(a), X(a), 171, blue, 4) +
      line(X(b), 171, X(a), Y(a - b), pink, 4) +
      point(X(x), Y(y), 9, 'white') +
      point(X(x), Y(y), 6, 'var(--dark)') +
      txt(299, 176, 'x') +
      txt(81, 21, 'y') +
      txt(105, 183, 0) +
      txt(274, 187, a) +
      txt(102, Y(a) + 5, a),
  )
  const conditions = flex(
    chip('x + y = ' + (x + y) + ' · meta ' + a + (x + y === a ? ' ✓' : ''), '#c9ecfb') +
      chip('x − y = ' + (x - y) + ' · meta ' + b + (x - y === b ? ' ✓' : ''), '#fbe1ed'),
  )

  return panel(
    S.view ? 'Some as equações' : 'Ache o ponto em que as retas se cruzam',
    S.view
      ? big('x + y = ' + a) + big('x − y = ' + b) + big('2x = ' + a + ' + ' + b) + conditions
      : graph + conditions,
    swapView('Retas', 'Eliminação') + flex(step('v', 'x', x, 0, a) + step('u', 'y', y, 0, a)),
  )
}
function machine(i, a, b) {
  const poly = i >= 65 && i <= 68,
    x = S.v ?? 0,
    k = i >= 91 ? a : b,
    f = (t) => (poly ? t * t - a * t + b : 2 * t + k),
    target = poly ? 1 : i >= 91 ? b : D.q.includes('f(') ? Number(D.q.match(/f\((\d+)\)/)[1]) : 0

  const values = poly ? range(11).map((n) => n - 4) : range(11),
    low = Math.min(0, ...values.map(f)),
    high = Math.max(1, ...values.map(f))
  const X = (t) => 36 + (t - values[0]) * 33,
    Y = (t) => 150 - (126 * (t - low)) / (high - low)
  const g = svg(
    line(26, Y(0), 384, Y(0), 'var(--dark)', 2) +
      line(X(0), 11, X(0), 160, 'var(--dark)', 2) +
      values
        .map(
          (t) =>
            line(X(t), Y(0), X(t), Y(f(t)), 'var(--edge)', 2) +
            point(X(t), Y(f(t)), x === t ? 7 : 4, x === t ? pink : blue) +
            txt(X(t), 180, t),
        )
        .join('') +
      txt(201, 14, 'Entrada ' + x + ' · saída ' + (x === target && !win ? '?' : f(x))),
  )
  const table =
    '<div class="mtx">' +
    ['Entrada', 'Saída']
      .map(
        (s, r) =>
          '<div><b>' +
          s +
          '</b>' +
          group(4, (j) => {
            const n = Math.min(x, values.at(-1) - 3) + j
            return btn(r ? (n === target && !win ? '?' : f(n)) : n, 'edit({v:' + n + '})', x === n)
          }) +
          '</div>',
      )
      .join('') +
    '</div>'
  const pipeline =
    flex(
      chip(x) +
        ' → ' +
        chip(poly ? x * x + ' − ' + a + ' × (' + x + ')' : x + ' × 2') +
        ' → ' +
        chip('+ ' + k),
    ) + big('Saída · ' + (x === target && !win ? '?' : f(x)))
  return panel(
    poly ? 'Veja cada parte de P(x)' : 'O que entra e o que sai',
    S.view === 2 ? g : S.view ? table : pipeline,
    toggleRow('view', ['Operações', 'Tabela', 'Gráfico'], S.view || 0) +
      step('v', 'Entrada', x, poly ? -4 : 0, values.at(-1)),
  )
}
function triModel(a, b, lab = false) {
  const w = lab ? a : (S.a ?? a),
    h = lab ? b : (S.b ?? b),
    c = w * w + h * h,
    diag = lab || (D.i === 2 && D.j === 6)
  const d = Math.min(220 / w, 138 / h),
    x = 200 - (w * d) / 2,
    y = 155 - h * d
  const model = svg(
    (diag ? line(x, y, x + w * d, y, teal) + line(x, y, x, 155, teal) : '') +
      line(x, 155, x + w * d, 155) +
      line(x + w * d, 155, x + w * d, y) +
      line(x, 155, x + w * d, y, pink, 4) +
      line(x + w * d - 11, 155, x + w * d - 11, 144) +
      line(x + w * d - 11, 144, x + w * d, 144) +
      txt(200, 180, w) +
      txt(x + w * d + 24, (155 + y) / 2, h) +
      txt(180, (155 + y) / 2 - 10, 'c'),
  )
  const scale = 105 / Math.sqrt(c)
  const squares = svg(
    [
      [w, 60, blue, w + '²'],
      [h, 188, teal, h + '²'],
      [Math.sqrt(c), 333, pink, 'c²'],
    ]
      .map(
        ([n, m, col, label]) =>
          box(m - (n * scale) / 2, 135 - n * scale, n * scale, n * scale, col) + txt(m, 161, label),
      )
      .join('') +
      txt(124, 99, '+') +
      txt(261, 99, '='),
  )

  const triple = D.i === 2 && D.j === 2
  const tests = triple ? toggleRow('trio', ['5, 12, 17', '5, 12, 13', '4, 5, 6'], S.trio ?? -1) : ''
  if (triple && S.trio != null) {
    const [u, v, t] = [
      [5, 12, 17],
      [5, 12, 13],
      [4, 5, 6],
    ][S.trio]
    return panel(
      'Teste o trio escolhido',
      info(u + '² + ' + v + '²', u * u + v * v, Math.max(u * u + v * v, t * t), blue) +
        info(t + '²', t * t, Math.max(u * u + v * v, t * t), pink),
      tests,
    )
  }
  return panel(
    triple ? 'Compare os trios abaixo' : diag ? 'Diagonal do retângulo' : 'Catetos e hipotenusa',
    S.view ? squares + big(w + '² + ' + h + '² = c²') : model,
    triple
      ? tests
      : swapView('Desenho', 'Quadrados') +
          flex(num('a', 'a', w, 1, lab ? 20 : 30) + num('b', 'b', h, 1, lab ? 20 : 30)),
  )
}
function volume(w, h, c) {
  const z = S.v ?? c,
    m = S.view || 0,
    cols = m === 1 ? w : h

  const plan =
    m === 0
      ? blocks(w, h, z)
      : svg(
          group(cols * (m === 1 ? h : z), (j) => {
            const d = Math.min(149 / (m === 1 ? h : z), 330 / cols)
            return box(
              200 + ((j % cols) - cols / 2) * d,
              12 + Math.floor(j / cols) * d,
              d - 2,
              d - 2,
              Math.floor(j / cols) % 2 ? blue : 'var(--berry)',
            )
          }),
        )
  return panel(
    'Bloco de ' + w + ' × ' + h + ' × ' + c,
    plan +
      readout(
        ['Em cada camada', 'De cima', 'De lado'][m],
        m === 0 ? w + ' × ' + h + ' = ' + w * h + ' cubos' : cols + ' × ' + (m === 2 ? z : h),
      ),
    toggleRow('view', ['Bloco', 'Topo', 'Lateral'], m) + step('v', 'Camadas visíveis', z, 1, c),
  )
}
function cycle(a) {
  const q = S.v ?? 0,
    days = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']

  // Só duas semanas aparecem: com a data final no desenho, bastaria ler a coluna.
  return panel(
    'As duas primeiras semanas · hoje é o dia 0',
    '<div class="weeks">' +
      days.map((d) => '<b>' + d + '</b>').join('') +
      group(14, (n) => '<span class="' + (n % 7 ? '' : 'here') + '">' + n + '</span>') +
      '</div>' +
      big(a + ' − ' + q + ' × 7 = ' + (a - q * 7)),
    step('v', 'Semanas inteiras', q, 0, Math.floor(a / 7)),
  )
}
function angles(a, b) {
  const v = S.v ?? 30,
    r = Math.PI / 180,
    f = (t, d = 102) => [200 - d * Math.cos(t * r), 120 - d * Math.sin(t * r)]
  const sector = (s, t, d, c) =>
    '<path fill="' +
    c +
    '" opacity=".18" d="M200 120 L' +
    f(s, d) +
    ' A' +
    d +
    ' ' +
    d +
    ' 0 0 1 ' +
    f(t, d) +
    ' Z"/>'
  const total = a + b + v

  return panel(
    'A soma dos ângulos internos',
    svg(
      sector(0, a, 97, '#166eda') +
        sector(a, a + b, 97, teal) +
        sector(a + b, total, 97, pink) +
        line(80, 120, 320, 120) +
        [a, a + b, total]
          .map((t, k) => line(200, 120, ...f(t), [blue, teal, pink][k], 3))
          .join('') +
        txt(67, 101, a + '°') +
        txt(119, 35, b + '°') +
        txt(332, 80, v + '°') +
        txt(185, 168, a + '° + ' + b + '° + ' + v + '° = ' + total + '°'),
    ),
    flex(
      '<label class="slider">Terceiro ângulo<input type="range" min="0" max="120" value="' +
        v +
        '" oninput="this.nextElementSibling.textContent=this.value+\'°\'" onchange="nativeInput({v:+this.value})"><output>' +
        v +
        '°</output></label>' +
        num('v', 'Graus', v, 0, 120),
    ),
  )
}
function staircase(x, y) {
  const d = 326 / (x + y),
    n = x + y,
    labels = [...range(x).map(() => blue), ...range(y).map(() => teal)]

  return svg(
    group(n, (k) => box(37 + k * d, 60, d - 3, 30, labels[k])) +
      txt(200, 141, x + ' à direita · ' + y + ' para cima'),
  )
}
// O motor dá a mesma frase para vários laboratórios. Aqui a explicação usa os números da tela.
function labExplanation() {
  const i = D.i,
    { base, percent, partA, sideA, sideB, scale } = S
  if (i === 5 || i === 6) {
    const whole = Math.floor(percent / 100),
      rest = percent % 100,
      part = (base * rest) / 100
    if (percent <= 100)
      return (
        '1% de ' +
        base +
        ' é ' +
        fmt(base / 100) +
        '. Então ' +
        percent +
        '% são ' +
        percent +
        ' × ' +
        fmt(base / 100) +
        ' = ' +
        fmt((base * percent) / 100) +
        '.'
      )
    return (
      whole * 100 +
      '% valem ' +
      fmt(whole * base) +
      (rest ? ' e ' + rest + '% valem ' + fmt(part) : '') +
      '. Juntos: ' +
      fmt((base * percent) / 100) +
      '.'
    )
  }
  if (i === 7 || i === 8)
    return (
      base +
      ' km ÷ ' +
      partA +
      (i === 7 ? (partA === 1 ? ' hora' : ' horas') : partA === 1 ? ' litro' : ' litros') +
      ' = ' +
      fmt(base / partA) +
      ' km ' +
      (i === 7 ? 'em cada hora.' : 'com cada litro.')
    )
  if (i === 9) {
    const rows = range(S.cells.length / 6)
      .map((k) => S.cells.slice(6 * k, 6 * k + 6).filter(Boolean).length)
      .filter(Boolean)
    return (
      'Fileira por fileira: ' +
      rows.join(' + ') +
      ' = ' +
      sum(rows) +
      '. Mudar um quadradinho de lugar não muda a área.'
    )
  }
  if (i === 10 || i === 11)
    return (
      'A largura passa de ' +
      sideA +
      ' para ' +
      sideA +
      ' × ' +
      fmt(scale) +
      ' = ' +
      fmt(sideA * scale) +
      '. A altura também é multiplicada: ' +
      sideB +
      ' × ' +
      fmt(scale) +
      ' = ' +
      fmt(sideB * scale) +
      '.'
    )
  if (i === 12) {
    const { x, y } = S.start
    if (!x || !y) return 'Uma das coordenadas é zero. O ponto está em cima de um eixo.'
    return (
      'x é ' +
      (x < 0 ? 'negativo' : 'positivo') +
      ' e y é ' +
      (y < 0 ? 'negativo' : 'positivo') +
      ': o ponto fica à ' +
      (x < 0 ? 'esquerda' : 'direita') +
      ' e ' +
      (y < 0 ? 'abaixo' : 'acima') +
      '. É o quadrante ' +
      (y > 0 ? (x > 0 ? 'I' : 'II') : x < 0 ? 'III' : 'IV') +
      '.'
    )
  }
  if (i === 13 && S.rule === 'linear') {
    const { start, step: jump, position } = S
    return (
      'Do 1º ao ' +
      position +
      'º número há ' +
      (position - 1) +
      ' passos. ' +
      start +
      ' + ' +
      (position - 1) +
      ' × ' +
      jump +
      ' = ' +
      (start + (position - 1) * jump) +
      '.'
    ).replaceAll('× -', '× −')
  }
  if (i === 14) {
    const pairs = Math.floor(S.n / 2)
    return (
      S.n +
      ' peças formam ' +
      pairs +
      (pairs === 1 ? ' par' : ' pares') +
      (S.n % 2 ? ' e sobra 1. O número é ímpar.' : ' e não sobra nenhuma. O número é par.')
    )
  }
  if (i === 15)
    return (
      'Cada letra combina com os ' +
      S.second +
      ' números. São ' +
      S.first +
      ' letras: ' +
      S.first +
      ' × ' +
      S.second +
      ' = ' +
      S.first * S.second +
      ' senhas.'
    )
  if (i === 16)
    return (
      S.a +
      '² + ' +
      S.b +
      '² = ' +
      (S.a ** 2 + S.b ** 2) +
      '. A diagonal é a raiz de ' +
      (S.a ** 2 + S.b ** 2) +
      ': ' +
      fmt(Math.hypot(S.a, S.b)) +
      '.'
    )
  return ''
}
function labFeedbackForTrial(i, n) {
  if (!D.o.length && !Number.isFinite(n))
    return 'Escreva só o número. Vale usar vírgula ou fração, como 1/2.'
  const { base, percent, partA, sideA, sideB, scale } = S,
    x = fmt(n),
    percentual = () => {
      if (percent > 100) {
        if (n === (base * (percent - 100)) / 100)
          return 'Esses são só os ' + (percent - 100) + '% a mais. Junte os primeiros 100%.'
        if (n <= base)
          return '100% já valem ' + base + '. Com ' + percent + '%, o resultado passa disso.'
        return (
          'Separe em duas partes. 100% valem ' +
          base +
          '. Quanto valem os outros ' +
          (percent - 100) +
          '%?'
        )
      }
      if (percent === 100) return '100% é a base inteira. Compare as duas barras.'
      if (n === percent)
        return x + ' é a porcentagem. A pergunta é quanto são ' + percent + '% de ' + base + '.'
      if (n === base - (base * percent) / 100)
        return x + ' é o que sobra da base sem os ' + percent + '%. A pergunta é sobre eles.'
      if (n >= base)
        return percent + '% é só uma parte de ' + base + '. O resultado é menor que ' + base + '.'
      return '1% de ' + base + ' vale ' + fmt(base / 100) + '. Quanto valem ' + percent + '%?'
    },
    ida = (cada, muitos) =>
      'Com ' +
      x +
      ' km por ' +
      cada +
      ', ' +
      partA +
      ' ' +
      (partA === 1 ? cada : muitos) +
      (partA === 1 ? ' daria ' : ' dariam ') +
      fmt(n * partA) +
      ' km. O percurso tem ' +
      base +
      ' km.',
    escala = () => {
      if (scale !== 1 && n === sideA)
        return x + ' é a largura de antes. Falta multiplicar por ' + fmt(scale) + '.'
      if (n === sideA + scale)
        return 'Você somou ' + fmt(scale) + ' à largura de ' + sideA + '. Aqui é para multiplicar.'
      if (n === sideB * scale && sideA !== sideB)
        return x + ' é a altura da cópia. A pergunta é sobre a largura.'
      if (n === sideA * scale * sideB * scale)
        return x + ' é a área da cópia. A pergunta é só sobre a largura.'
      return 'A largura mede ' + sideA + '. Multiplique essa medida por ' + fmt(scale) + '.'
    }
  // Cada frase usa medidas do seu laboratório: só a do laboratório aberto é montada.
  return {
    5: percentual,
    6: percentual,
    7: () => ida('hora', 'horas'),
    8: () => ida('litro', 'litros'),
    9: () =>
      n === S.cells.length
        ? x + ' são todos os quadradinhos da malha. Conte só os pintados.'
        : 'Conte os quadradinhos pintados de uma fileira por vez e some. Mudar um de lugar não muda o total.',
    10: escala,
    11: escala,
    12: () => {
      const { x: h, y: k } = S.start,
        lugar = ('Aqui, x é ' + h + ' e y é ' + k + '.').replaceAll('-', '−')
      if (h === 0 || k === 0)
        return 'Quando uma coordenada é zero, o ponto ainda está dentro de um quadrante? ' + lugar
      const regra = {
        I: 'No quadrante I, x e y são positivos. ',
        II: 'No quadrante II, x é negativo e y é positivo. ',
        III: 'No quadrante III, x e y são negativos. ',
        IV: 'No quadrante IV, x é positivo e y é negativo. ',
      }
      return (regra[ans] || 'O ponto só fica no eixo quando x ou y é zero. ') + lugar
    },
    13: () => {
      const { start, step: passo, position } = S
      if (position === 1) return 'O 1º número é o começo da sequência. Nenhum passo foi dado ainda.'
      if (n === start + position * passo)
        return (
          'Você somou o passo ' +
          position +
          ' vezes. O 1º número já é ' +
          start +
          ', sem passo nenhum.'
        )
      return (
        'O 1º número é ' +
        start +
        '. Cada passo soma ' +
        passo +
        '. Quantos passos há do 1º até o ' +
        position +
        'º?'
      )
    },
    14: () =>
      ans === 'par'
        ? 'Num número par, todas as peças formam dupla. Veja as ' + S.n + ' peças: isso acontece?'
        : 'Num número ímpar, sobra uma peça sem dupla. Veja as ' + S.n + ' peças: isso acontece?',
    15: () =>
      n === S.first + S.second
        ? 'Você somou ' + S.first + ' + ' + S.second + '. Cada letra combina com quantos números?'
        : 'Escolha uma letra. Ela combina com ' +
          S.second +
          ' números. Repita com cada uma das ' +
          S.first +
          ' letras.',
    16: () => {
      const { a: p, b: q } = S,
        soma = p * p + q * q
      if (n === p + q)
        return (
          'Você somou os lados: ' +
          p +
          ' + ' +
          q +
          ' = ' +
          x +
          '. A diagonal vai direto, então é menor que isso.'
        )
      if (n === soma)
        return x + ' é a soma dos quadrados dos lados. Que número, vezes ele mesmo, dá ' + x + '?'
      if (n > 0 && Math.abs(n - Math.sqrt(soma)) < 0.06)
        return 'Está bem perto. Use 3 casas decimais.'
      return (
        x +
        ' × ' +
        x +
        ' = ' +
        fmt(n * n) +
        '. Compare com ' +
        p +
        ' × ' +
        p +
        ' + ' +
        q +
        ' × ' +
        q +
        '.'
      )
    },
  }[i]()
}
function localSlip() {
  return D.lab ? labFeedbackForTrial(D.i, number(ans)) : ''
}
function comparison() {
  const n = book.notes[game],
    tests = n.tests || []
  return (
    '<aside class="compareNote"><strong>Compare os testes</strong><p>' +
    'Mude uma coisa por vez e veja o que acontece.' +
    '</p>' +
    (tests.length === 2
      ? '<label>Qual teste mostra melhor a sua ideia?</label>' +
        flex(
          ['Teste A', 'Teste B', 'Os dois']
            .map((s, j) =>
              btn(s, 'pickTest(' + j + ')', n.pick === j, 'aria-pressed="' + (n.pick === j) + '"'),
            )
            .join(''),
        )
      : '') +
    '</aside>'
  )
}
function pickTest(j) {
  const n = book.notes[game]
  n.pick = j
  save()
  get('records')
    .querySelectorAll('.compareNote button')
    .forEach((b, i) => {
      b.classList.toggle('on', i === j)
      b.setAttribute('aria-pressed', i === j)
    })
}
function finalPrompt() {
  const rows = book.notes[game]?.tests || []
  return (
    '<div id="transferNote" hidden><label>Como você verificou?</label><p>' +
    explainFinal[game] +
    '</p>' +
    (rows.length ? '<small>Você pode consultar seus testes abaixo.</small>' : '') +
    '<textarea aria-label="Como você verificou?" maxlength="750" placeholder="Explique por escrito ou em voz alta." oninput="book.notes[game].final=this.value;save()">' +
    esc(book.notes[game]?.final) +
    '</textarea></div>'
  )
}
function finishFlags() {
  const cards = document.querySelectorAll('.stop')
  cards.forEach((b, g) => {
    const n = totalDone(g),
      done = !!book.notes[g]?.solved
    if (n === 3 && !book.retests[g]) {
      const label = done ? 'Desafio final concluído' : 'Desafio final pendente'
      b.querySelector('.disc').insertAdjacentHTML(
        'beforeend',
        '<span aria-hidden="true" title="' +
          label +
          '" class="flag ' +
          (done ? 'finished' : '') +
          '">' +
          (done ? '✓' : '!') +
          '</span>',
      )
      b.setAttribute('aria-label', b.getAttribute('aria-label') + ', ' + label)
    }
  })
  const score = document.querySelector('.score')
  const n = games.filter((_, g) => book.notes[g]?.solved).length
  if (score && n) {
    score.setAttribute(
      'aria-label',
      score.getAttribute('aria-label') + ', ' + n + ' desafios concluídos',
    )
    score.title = n + ' de 25 desafios finais concluídos'
  }
}
function addLiveTools() {
  const input = get('num')
  if (input) {
    if (D.lab && S.previous && ans === '')
      input.insertAdjacentHTML(
        'beforebegin',
        flex(
          btn('Usar de novo · ' + esc(String(S.previous).slice(0, 16)), 'fillAnswer(S.previous)'),
        ),
      )
    input.maxLength = 40
    input.placeholder =
      D.t === 'probabilidade' && !D.keys ? 'Ex. 2/5' : D.lab ? 'Sua resposta' : 'Sua resposta'
  }
  if (D.kind === 'pieces' && win) {
    const board = get('board')
    board.querySelector('.cap').textContent = 'Montagem concluída'
    ;[...board.childNodes].forEach((n) => {
      if (n.nodeType === 3) n.remove()
    })
  }
  if (!win && !review) {
    const prev = book.notes[game]?.tests || []
    if (prev.length) {
      const b = get('play').querySelector('[onclick="diary()"]')
      b.textContent = prev.length === 2 ? 'Comparar A e B' : 'Diário · 1 teste'
      b.setAttribute('aria-label', 'Diário de testes. ' + b.textContent)
    }
  }
  get('board')
    .querySelectorAll('.lattice button')
    .forEach((b, k) => {
      const i = D.i
      if ((i >= 138 && i <= 141) || (i >= 150 && i <= 153)) {
        const w = Number(b.parentElement.style.getPropertyValue('--n'))
        b.setAttribute(
          'aria-label',
          (i <= 141 ? 'Linha ' : 'Caixa ') + (1 + Math.floor(k / w)) + ', posição ' + (1 + (k % w)),
        )
      }
    })
  get('answer')
    .querySelectorAll('button')
    .forEach((b) => {
      if (options.includes(b.textContent))
        b.setAttribute('aria-pressed', String(ans === b.textContent))
    })
}

function resetTest() {
  if (!win && (S.touched || String(ans).trim())) {
    book.notes[game] ??= {}
    book.notes[game].backup = structuredClone({ id, S, ans })
    enter(id, true)
    msg('Você recomeçou. O que você tinha feito está no diário.')
  } else enter(id, true)
}
// “Ouvir” lê a pergunta, o que está no quadro, as respostas para escolher e o recado.
function readQuestion(one) {
  const board = get('board'),
    labs = D.lab
      ? [...board.querySelectorAll('.cap,.field,.flex b,.readout,.formula')].map(
          (t) => t.innerText + ' ' + (t.querySelector('input')?.value || ''),
        )
      : [],
    choices = win ? [] : D.kind === 'ordering' ? D.order.map(({ label }) => label) : options,
    asked = win || review ? [] : (D.pede || []).flatMap(({ l, o }) => [l, ...(o || [])])
  say(
    [
      ask(),
      ...labs,
      ...asked,
      choices.length ? 'As respostas são: ' + choices.join('; ') : '',
      one && !win ? '' : get('instruction').innerText,
      review && !win ? 'Uma resposta possível: ' + D.e : '',
      ...(review && !win ? stepCriteria() : []),
      get('feedback').hidden ? '' : get('feedback').textContent,
    ]
      .filter(Boolean)
      .join('. ')
      .replaceAll('×', ' vezes ')
      .replaceAll('÷', ' dividido por ')
      .replaceAll('−', ' menos ')
      .replace(/[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (e) =>
        e === '²'
          ? ' ao quadrado '
          : e === '³'
            ? ' ao cubo '
            : ' elevado a ' +
              [...e]
                .map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c))
                .join('')
                .replace('-1', 'menos '),
      )
      .replaceAll('√', ' raiz de ')
      .replaceAll('π', ' pi ')
      .replaceAll('=', ' igual a ')
      .replaceAll('□', ' quadradinho '),
  )
}
const explainFinal = [
  'Escreva os dois números por inteiro e conte os zeros.',
  'Mostre as duas contas na reta.',
  'Teste a igualdade com x = 2.',
  'Quantos lugares ficam livres em 7 vans?',
  'O que acontece com grupos de 12?',
  'Quantos cubos de 10 cm cabem em meio metro cúbico?',
  'Mostre quanto são os 100% e quanto são os 50%.',
  'Invente outra taxa e compare os dois preços.',
  'Quantos quilômetros por litro um carro faz a mais que o outro?',
  'Conte quantas plantas pequenas cabem em cada direção.',
  'Que valor de x deixa os dois lados iguais? Como testar?',
  'Confira os dois números na soma e na diferença.',
  'Mostre o 1º e o 6º número da sequência.',
  'Que número dobrou em um caminho e no outro não?',
  'Mostre a conta de cada parte com 2 e com −2.',
  'Ache outro número par que não seja múltiplo de 4.',
  'Dá para pôr só 2 em cada caixa? O que sobra?',
  'Diga os crachás novos, um por um.',
  'Use uma dupla para mostrar os 2 jeitos.',
  'Escreva as duas frações e simplifique a segunda.',
  'Diga onde o ponto chegou e a distância até o eixo y.',
  'Confira com os três lados: 3² + 4² dá quanto?',
  'Quantas diagonais você traçou para formar os triângulos?',
  'O que muda e o que fica igual quando uma peça muda de lugar?',
  'Dê dois exemplos com a mesma frente e volumes diferentes.',
]
function bindPlot() {
  const i = D.i,
    gridPoint = i === 0 || i === 12 || (i >= 53 && i <= 56),
    sys = i >= 87 && i <= 90,
    func = ((i >= 61 && i <= 68) || (i >= 91 && i <= 94)) && S.view === 2
  const graph = get('board').querySelector('.model')
  if (!graph || win || review || !(gridPoint || sys || func)) return
  graph.classList.add('interactivePlot')
  graph.parentNode
    .querySelector('.cap')
    .insertAdjacentHTML(
      'beforeend',
      '<small class="plotNote">' +
        (func
          ? 'Toque em uma coluna para mudar o número que entra.'
          : 'Toque na malha ou use os controles.') +
        '</small>',
    )
  graph.addEventListener('click', (e) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(graph.getScreenCTM().inverse()),
      clamp = (t, a, b) => Math.max(a, Math.min(b, Math.round(t)))
    if (sys) {
      const limit = nums()[0],
        d = 154 / limit
      edit({ v: clamp((p.x - 120) / d, 0, limit), u: clamp((171 - p.y) / d, 0, limit) })
    } else if (gridPoint) {
      const n = i === 12 ? 5 : i === 0 && [5, 7].includes(D.j) ? 12 : 9
      const xy = { x: clamp(((p.x - 200) * n) / 82, -n, n), y: clamp(((95 - p.y) * n) / 82, -n, n) }
      edit(i === 12 ? { start: xy } : xy)
    } else {
      const base = i >= 65 && i <= 68 ? -4 : 0
      edit({ v: clamp((p.x - 36) / 33, 0, 10) + base })
    }
  })
}
function nativeInput(o) {
  const board = get('board'),
    el = document.activeElement,
    idx = [...board.querySelectorAll('input')].indexOf(el)
  edit(o)
  if (idx >= 0) board.querySelectorAll('input')[idx]?.focus({ preventScroll: true })
}
// A segunda dica continua a primeira. Depois dela, volta ao começo.
function learnHint() {
  const [first, second] = hintPair()
  S.tipped = S.tipped === 1 ? 2 : 1
  save()
  msg(S.tipped === 2 ? second : first)
}

window.addEventListener('message', (event) => {
  if (event.source !== parent || port || !event.ports[0]) return
  port = event.ports[0]
  const { progress, stored, completed, labs } = event.data
  narracao = event.data.narracao === true
  get('audio').hidden = get('readagain').hidden = !narracao
  if (stored && progress?.done && progress.draft && progress.notes && progress.last) book = progress
  book.retests ??= {}
  for (const k of completed) book.done[k] = true
  for (const k of labs ?? []) if (data[k]) activeLabs.add(k)
  port.onmessage = (event) => result(event.data)
  menu()
  // O "Treinar: jogo NN" da correção do simulado do Arquiteto abre direto no jogo.
  const pedido = event.data.jogo
  if (Number.isInteger(pedido) && pedido >= 1 && pedido <= games.length) resumeGame(pedido - 1)
})
