function tool() {
  const { i, j } = D,
    [a, b, c] = Array.from(D.q.matchAll(/\d+/g), (m) => Number(m[0])),
    v = S.v ?? 1,
    p = S.pa || [],
    u = S.u ?? 1
  if (D.lab) return lab(i)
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
    tip = 'Forme pares e conte só as peças sem par.'
    return parity(a)
  }
  if (i <= 32) {
    const bins = S.bins || Array(b).fill(0)
    tip = 'Tente manter todas as caixas com no máximo uma peça. Onde colocar a última?'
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
    tip = 'Comece em 1 e dobre uma vez para cada unidade do expoente.'
    return panel(
      'Dobramentos sucessivos',
      flex(group(v + 1, (k) => chip(2 ** k, k === v ? '#ffdf80' : 'white'))) +
        big('2 elevado a ' + v),
      step('v', 'Dobras', v, 0, 8),
    )
  }
  if (i <= 44) return angles(a, b)
  if (i <= 48) return triModel(a, b)
  if (i <= 52) {
    const r = S.v ?? a
    tip =
      'A área é π vezes o quadrado do raio. Identifique o fator que sobra depois de dividir por π.'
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
    tip = 'O denominador inclui as peças A e B. No numerador, conte apenas as favoráveis.'
    return panel(
      'Identifique os casos favoráveis',
      flex(group(a + b, (k) => select('pa', k, k < a ? 'A' : 'B'))) +
        readout('Seleção', p.length + ' de ' + (a + b)),
      flex(btn('Marcar A', 'edit({pa:range(' + a + ')})') + btn('Limpar', 'edit({pa:[]})')),
    )
  }
  if (i === 77) return parity(13)
  if (i === 78)
    return panel(
      'Teste a direção da regra',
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
          ? 'Este caso atende à regra.'
          : 'Esta combinação respeita a regra?',
    )
  if (i <= 82) {
    tip = 'Cada observação pertence a uma única categoria. Inclua cada coluna uma só vez.'
    return panel(
      'Inclua as categorias no total',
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
    tip = 'Some os dois números que já estão na primeira linha.'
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
    tip = 'Conte os saltos necessários para chegar ao total a partir da primeira parcela.'
    return panel(
      'Complete até ' + b,
      info('Meta', b, b, blue) + info('Seu teste', a + v, b) + big(a + ' + ' + v),
      step('v', 'Parcela', v, 0, b),
    )
  }
  if (i <= 114) {
    tip = 'Marque a terceira pessoa. Conte apenas as posições à esquerda dela.'
    return panel(
      'Posições da esquerda para a direita',
      flex(group(a, (k) => btn(k + 1, 'edit({v:' + (k + 1) + '})', v === k + 1))) +
        readout('Lugar marcado', v + 'º'),
      step('v', 'Lugar', v, 1, a),
    )
  }
  if (i <= 118) {
    tip = 'Teste um comprimento para cada uma das seis partes. Juntas elas recompõem a fita?'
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
    tip = 'Um quarto corresponde a 25%. Reparta a base em quatro partes do mesmo tamanho.'
    return panel(
      'Base de ' + b + ' · marque quartos',
      strip(4) + big(25 * p.length + '%') + readout('Cálculo', p.length + ' × (' + b + ' ÷ 4)'),
      btn('Limpar', 'edit({pa:[]})'),
    )
  }
  if (i <= 137) {
    tip = 'Aplique às escuras o mesmo fator usado para as claras.'
    return panel(
      'Repita o lote nas duas cores',
      info('Claras', v * a, a * 4, blue) +
        (v * a === c && !win
          ? readout('Escuras', '?') + bar(v * b, b * 4, 'Escuras', '#29346d')
          : info('Escuras', v * b, b * 4, '#29346d')),
      step('v', 'Lotes', v, 1, 4),
    )
  }
  if (i <= 141 || (i >= 150 && i <= 153)) {
    const area = i <= 141
    tip = area
      ? 'Multiplique a quantidade de fileiras pela quantidade de células em cada uma.'
      : 'Escolha uma caixa por vez e conte seus itens. Compare a soma com a multiplicação.'
    return panel(
      area ? 'Marque linhas inteiras' : 'Marque uma caixa de cada vez',
      grid(b, a, (k) => select('pa', Math.floor(k / b), area ? '' : '●')) +
        big(p.length + ' × ' + b),
      flex(btn('Todas', 'edit({pa:range(' + a + ')})') + btn('Limpar', 'edit({pa:[]})')),
    )
  }
  if (i <= 149) {
    tip = 'Cada pessoa pertence a apenas um grupo. Separe primeiro os participantes de A.'
    return panel(
      'Toque para mover de B para A',
      flex(group(a, (k) => select('pa', k, p.includes(k) ? 'A' : 'B'))) +
        readout('Grupo A', p.length + ' de ' + a),
      btn('Reiniciar', 'edit({pa:[]})'),
    )
  }
  if (i <= 157) {
    tip = 'Cada metro equivale a cem centímetros. Compare o comprimento de várias unidades.'
    return panel(
      'Escala em metros',
      strip(a) + readout('Marcados', p.length + ' m') + big(p.length + ' × 100 cm'),
      btn('Marcar tudo', 'edit({pa:range(' + a + ')})'),
    )
  }
  if (i <= 161) return cycle(a)
  if (i <= 169) return carry(a, b)
  const t = S.v ?? Math.floor(b / 2)
  tip = 'Faça o corte em dez e compare os dois retângulos. Cada largura multiplica a mesma altura.'
  return panel(
    'Decomponha o segundo fator',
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
  tip =
    'Clique em um número para testar se ele divide os dois totais. Compare com outro divisor maior.'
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
    tip = taxi
      ? 'Observe a corrida de zero quilômetro. Qual parte do preço já aparece antes de rodar?'
      : 'Compare 1, 2 e 3 anos para o irmão. O que acontece com a idade de Ana?'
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
        info(taxi ? 'Quilômetros' : 'Idade do irmão', x, Math.max(12, p), blue) +
        info(taxi ? 'Tarifa em reais' : 'Idade de Ana', p, Math.max(12, p), teal),
      step('v', taxi ? 'Distância' : 'Anos', x, taxi ? 0 : 1, 12),
    )
  }
  tip =
    'Ajuste a incógnita até equilibrar a balança. Use a operação inversa para testar uma segunda estratégia.'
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
    S.view ? 'Desfaça uma operação por vez' : 'Teste o equilíbrio',
    S.view ? inv : balance + big(expr + ' ' + (p === t ? '=' : p < t ? '&lt;' : '&gt;') + ' ' + t),
    swapView('Balança', 'Inversa') + flex(step('v', l, x, 0, 35) + num('v', 'Testar', x, 0, 35)),
  )
}
function systems(a, b, x, y) {
  tip =
    'Procure o cruzamento das retas. Um ponto sobre uma só reta resolve apenas uma das duas condições.'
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
    S.view ? 'Some as equações' : 'Encontre o ponto comum',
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
  tip = poly
    ? 'Calcule o quadrado antes da subtração. Confira o sinal do termo que multiplica x.'
    : 'Dobre a entrada e, em seguida, some a parcela fixa. Veja o que muda de uma linha da tabela para a próxima.'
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
    poly ? 'Compare os termos de P(x)' : 'Entrada e saída',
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
  tip =
    'Compare as áreas dos quadrados construídos sobre os três lados. O lado c fica em frente ao ângulo reto.' +
    (D.i === 2 && D.j === 5 ? ' Para o perímetro, some os três lados.' : '')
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
  tip =
    'Conte a base e multiplique pelas camadas. Compare a vista superior com a lateral para localizar cubos escondidos.'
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
        ['Em cada camada', 'Vista superior', 'Vista lateral'][m],
        m === 0 ? w + ' × ' + h + ' = ' + w * h + ' cubos' : cols + ' × ' + (m === 2 ? z : h),
      ),
    toggleRow('view', ['Bloco', 'Topo', 'Lateral'], m) + step('v', 'Camadas visíveis', z, 1, c),
  )
}
function cycle(a) {
  const q = S.v ?? 0,
    days = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
  tip = 'A cada 7 dias volta a ser segunda-feira. Tire todas as semanas inteiras.'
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
  tip =
    'Ajuste o terceiro ângulo até os três formarem uma linha reta. Use o campo para testar um valor diretamente.'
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
  tip = 'Compare os dois caminhos. Conte cada movimento uma vez, sem incluir o ponto de partida.'
  return svg(
    group(n, (k) => box(37 + k * d, 60, d - 3, 30, labels[k])) +
      txt(200, 141, x + ' à direita · ' + y + ' para cima'),
  )
}
let lastMistake = ''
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
  if (i === 9) return 'São ' + ans + ' casas pintadas. Mudar uma peça de lugar não muda a área.'
  if (i === 10 || i === 11)
    return (
      'O lado horizontal passa de ' +
      sideA +
      ' para ' +
      sideA +
      ' × ' +
      fmt(scale) +
      ' = ' +
      fmt(sideA * scale) +
      '. O vertical usa o mesmo fator: ' +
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
      ans +
      '.'
    )
  }
  if (i === 13 && S.rule === 'linear') {
    const { start, step: jump, position } = S
    return (
      'Do 1º ao ' +
      position +
      'º termo há ' +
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
  if (i === 15)
    return (
      'Para cada um dos ' +
      S.first +
      ' símbolos da primeira lista, há ' +
      S.second +
      ' da segunda: ' +
      S.first +
      ' × ' +
      S.second +
      ' = ' +
      S.first * S.second +
      '.'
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
        return x + ' é a medida de antes. Com fator ' + fmt(scale) + ', ela muda.'
      if (n === sideA + scale)
        return 'Você somou ' + fmt(scale) + ' ao lado de ' + sideA + '. O fator multiplica o lado.'
      if (n === sideB * scale && sideA !== sideB)
        return x + ' é o lado vertical da imagem. A pergunta é sobre o lado horizontal.'
      if (n === sideA * scale * sideB * scale)
        return x + ' é a área da imagem. A pergunta é só sobre o lado horizontal.'
      return (
        'O lado horizontal mede ' +
        sideA +
        '. Multiplique essa medida pelo fator ' +
        fmt(scale) +
        '.'
      )
    }
  // Cada frase usa medidas do seu laboratório: só a do laboratório aberto é montada.
  return {
    5: percentual,
    6: percentual,
    7: () => ida('hora', 'horas'),
    8: () => ida('litro', 'litros'),
    9: () =>
      n === S.cells.length
        ? x + ' são todas as casas da malha. Conte só as pintadas.'
        : 'Conte as casas pintadas de uma fileira por vez e some. Mudar uma de lugar não muda o total.',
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
      if (position === 1) return 'A posição 1 é o começo da sequência. Nada mudou ainda.'
      if (n === start + position * passo)
        return (
          'Você somou o passo ' +
          position +
          ' vezes. A posição 1 já vale ' +
          start +
          ', sem nenhuma mudança.'
        )
      return (
        'A posição 1 vale ' +
        start +
        '. Cada posição seguinte soma ' +
        passo +
        '. Quantas mudanças há até a posição ' +
        position +
        '?'
      )
    },
    14: () =>
      ans === 'par'
        ? 'Num número par, todas as peças formam dupla. Veja as ' + S.n + ' peças: isso acontece?'
        : 'Num número ímpar, sobra uma peça sem dupla. Veja as ' + S.n + ' peças: isso acontece?',
    15: () =>
      n === S.first + S.second
        ? 'Você somou ' +
          S.first +
          ' + ' +
          S.second +
          '. Cada símbolo da primeira lista combina com quantos da segunda?'
        : 'Fixe um símbolo da primeira lista. Ele combina com ' +
          S.second +
          ' da segunda. Repita com cada um dos ' +
          S.first +
          '.',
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
function feedbackForTrial() {
  const { i, j } = D,
    [a, b, c] = D.q.match(/\d+/g)?.map(Number) || [],
    n = number(ans)
  if (D.o.length && !D.lab) return clue()
  if (D.lab) {
    const frase = labFeedbackForTrial(i, n),
      repetido = lastMistake === id + frase
    lastMistake = id + frase
    // O mesmo engano de novo pede o próximo passo, e não a mesma frase.
    return repetido ? clue() : frase
  }
  if (!Number.isFinite(n) || Math.abs(n) > 1e6) return clue()
  if ((i >= 17 && i <= 20) || (i >= 25 && i <= 28)) {
    const d = i < 25 ? b : 2
    return n >= d
      ? 'O resto ainda comporta um grupo de ' + d + '. Complete esse grupo antes de contar a sobra.'
      : 'Retire a sobra proposta. O que ficou precisa ser múltiplo de ' + d + '.'
  }
  if (i >= 21 && i <= 24 && n > 0 && Number.isInteger(n))
    return a % n || b % n
      ? 'Ao dividir ' +
          (a % n ? a : b) +
          ' por ' +
          n +
          ', sobra ' +
          (a % n || b % n) +
          '. Procure um divisor que sirva aos dois números.'
      : 'Esse divisor serve aos dois números. Procure um maior que também sirva.'
  if (i >= 33 && i <= 36)
    return (
      'Com x = ' + fmt(n) + ', o lado esquerdo vale ' + fmt(a * n + b) + '. A meta é ' + c + '.'
    )
  if (i >= 41 && i <= 44)
    return (
      'A soma com o ângulo proposto é ' + fmt(a + b + n) + '°. Compare com um ângulo raso de 180°.'
    )
  if (i >= 45 && i <= 48)
    return 'O quadrado da sua medida vale ' + fmt(n * n) + '. Compare com ' + a + '² + ' + b + '².'
  if (i >= 49 && i <= 52)
    return 'Você já retirou o fator π. Resta calcular o quadrado do raio, que mede ' + a + '.'
  if (i >= 69 && i <= 72 && n === a * (a - 1))
    return 'Você contou AB e BA separadamente. A ordem muda a dupla?'
  if (i >= 73 && i <= 76)
    return (
      'O total é ' +
      (a + b) +
      ' peças. Confira se a sua fração representa as ' +
      a +
      ' peças A entre todas elas.'
    )
  if (i >= 87 && i <= 90)
    return (
      'Com x = ' +
      fmt(n) +
      ', a soma exige y = ' +
      fmt(a - n) +
      ' e a diferença exige y = ' +
      fmt(n - b) +
      '. Procure um x que dê o mesmo y.'
    )
  if (i >= 95 && i <= 98)
    return 'A linha ficou com soma ' + fmt(b + c + n) + '. Compare com a meta de ' + a + '.'
  if (i >= 107 && i <= 110)
    return 'Com essa parcela você chega a ' + fmt(a + n) + '. Compare com ' + b + '.'
  if (i >= 115 && i <= 118)
    return 'Juntando os seis pedaços, você teria ' + fmt(6 * n) + ' cm. A fita mede ' + a + ' cm.'
  if (i >= 119 && i <= 122)
    return (
      'Confira quantos saltos separam a primeira posição da quarta. O início já vale ' + a + '.'
    )
  if (i >= 134 && i <= 137)
    return (
      'Compare os fatores. De ' +
      a +
      ' para ' +
      c +
      ' e de ' +
      b +
      ' para ' +
      fmt(n) +
      ', você multiplicou pelo mesmo número?'
    )
  if (i >= 146 && i <= 149)
    return (
      'Com ' +
      b +
      ' em A e ' +
      fmt(n) +
      ' em B, você reuniu ' +
      fmt(n + b) +
      ' pessoas. O grupo tem ' +
      a +
      '.'
    )
  if (i >= 162 && i <= 165)
    return 'Use exatamente os três cartões. Depois compare as centenas e, em caso de empate, as dezenas.'
  if (i >= 174 && i <= 177)
    return (
      'Com esse quociente, a diferença é ' +
      fmt(a - n * b) +
      '. O resto deve ficar de 0 a ' +
      (b - 1) +
      '.'
    )
  if (i === 4 && j === 0 && n === 5)
    return 'Cinco ônibus acomodam 210 estudantes. O que acontece com os demais?'
  return clue()
}
const compareIdeas = [
  'Monte dois números com os mesmos cartões. Qual posição decide qual é o maior?',
  'Teste a soma por colunas e depois por decomposição. Em qual registro é mais fácil localizar uma troca esquecida?',
  'Faça dois cortes no mesmo retângulo. Qual deles facilita o cálculo mental sem alterar a área total?',
  'Compare usar só os grupos completos e reservar um grupo extra. Qual plano respeita a condição do problema?',
  'Compare os restos e a lista de divisores. Como garantir que você escolheu o maior divisor comum?',
  'Converta a medida antes e depois de dividir. Qual caminho evita arredondar no meio da conta?',
  'Represente a porcentagem por uma fração e por um fator. Qual método deixa a base mais clara?',
  'Compare o preço de uma unidade com a multiplicação por um fator. Em qual caminho surgem menos decimais?',
  'Teste dois percursos que usem quantidades diferentes de combustível. Que unidade permite comparar o rendimento?',
  'Teste uma redução e uma ampliação. O que precisa ser igual nas duas direções para preservar a forma?',
  'Compare o equilíbrio com a operação inversa. Qual estratégia precisa de menos tentativas? Verifique por substituição.',
  'Localize o cruzamento das retas e depois some as equações. Como conferir a solução nas duas condições?',
  'Compare avançar termo por termo com contar saltos de uma vez. Qual caminho usaria para a posição 100?',
  'Represente a regra por uma tabela e por um gráfico. Qual permite prever o efeito de aumentar a entrada em uma unidade?',
  'Compare as entradas 2 e −2 em um polinômio. Em qual termo o sinal muda o resultado?',
  'Teste a regra num caso e procure um contraexemplo. Qual dos testes permite descartar uma afirmação geral?',
  'Distribua as peças de dois modos. Qual montagem deixa menos peças na caixa mais cheia?',
  'Liste as possibilidades por linha e por coluna. Como sua organização evita esquecer uma senha?',
  'Registre duplas por pessoa e depois elimine as repetições. Qual registro mostra melhor por que AB e BA contam uma vez?',
  'Compare a contagem por categoria e a fração do total. Qual delas permite comparar urnas de tamanhos diferentes?',
  'Compare dois pontos que tenham o mesmo x. O que muda e o que permanece igual em relação aos eixos?',
  'Teste dois pares de catetos. Como usar as áreas dos quadrados para verificar qual diagonal é maior?',
  'Trace as diagonais de dois polígonos. O que muda na quantidade de triângulos ao acrescentar um lado?',
  'Mova uma peça e compare as linhas antes e depois. Qual medida se conserva mesmo quando o contorno muda?',
  'Monte dois blocos com a mesma frente. Que vista mostra a diferença de profundidade?',
]
function comparison() {
  const n = book.notes[game],
    tests = n.tests || []
  return (
    '<aside class="compareNote"><strong>Compare estratégias</strong><p>' +
    compareIdeas[game] +
    '</p>' +
    (tests.length === 2
      ? '<label>Qual teste sustenta melhor sua conclusão?</label>' +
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
          btn(
            'Reusar previsão · ' + esc(String(S.previous).slice(0, 16)),
            'fillAnswer(S.previous)',
          ),
        ),
      )
    input.maxLength = 40
    input.placeholder =
      D.t === 'probabilidade' ? 'Ex. 2/5' : D.lab ? 'Sua previsão' : 'Sua resposta'
  }
  if (D.kind === 'pieces' && win) {
    const board = get('board')
    board.querySelector('.cap').textContent = 'Montagem concluída'
    ;[...board.childNodes].forEach((n) => {
      if (n.nodeType === 3) n.remove()
    })
  }
  if (!win && !review) {
    const tabs = get('tray'),
      prev = book.notes[game]?.tests || []
    if (prev.length) {
      const b = tabs.querySelector('.purple')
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
    msg('Etapa reiniciada. Abra o diário para recuperar a tentativa anterior.')
  } else enter(id, true)
}
function readQuestion(one) {
  const board = get('board')
  const labs = D.lab
    ? [...board.querySelectorAll('.cap,.field,.flex b,.readout,.formula')]
        .map((t) => t.innerText + ' ' + (t.querySelector('input')?.value || ''))
        .join('. ')
    : ''
  const spoken = [
    D.q,
    labs,
    get('feedback').textContent,
    one ? '' : get('instruction').innerText,
    one ? '' : options.join('. '),
  ]
    .filter(Boolean)
    .join('. ')
  say(
    spoken
      .replaceAll('×', ' vezes ')
      .replaceAll('÷', ' dividido por ')
      .replaceAll('−', ' menos ')
      .replaceAll('²', ' ao quadrado ')
      .replaceAll('π', ' pi ')
      .replaceAll('=', ' igual a '),
  )
}
const explainFinal = [
  'Quanto se ganha nas centenas e quanto se perde nas dezenas?',
  'Mostre o que fica nas unidades depois da troca.',
  'Como os dois produtos cobrem o mesmo retângulo?',
  'Quantos lugares ficam livres no plano escolhido?',
  'Por que um grupo maior deixaria alguém de fora?',
  'Como reconstruir a fita inteira a partir de uma parte?',
  'Como separar o resultado em 100% e 50% da base?',
  'Crie um exemplo com uma taxa fixa e compare os dois preços.',
  'Qual é a diferença de rendimento em quilômetros por litro?',
  'Descreva quantas cópias cabem em cada direção.',
  'Que valor de x faria os dois lados coincidirem? Como testar?',
  'Verifique sua dupla na soma e na diferença.',
  'Mostre o primeiro e o último valor da sequência.',
  'Qual parcela foi duplicada em apenas uma das máquinas?',
  'Mostre como o sinal afeta cada termo separadamente.',
  'Encontre outro exemplo que confirme sua conclusão.',
  'Como distribuir as nove peças sem passar de três por caixa?',
  'Como listar os novos pares sem repetir um símbolo?',
  'Use duas pessoas para mostrar todas as distribuições de cargos.',
  'Compare as duas frações usando a mesma quantidade de peças.',
  'Mostre o ponto de chegada e a distância até o eixo y.',
  'Como conferir a distância usando os três lados?',
  'Quantas diagonais de um vértice você usou para fazer a divisão?',
  'Explique o que muda e o que se conserva ao mover uma peça.',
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
          ? 'Toque em uma coluna para mudar a entrada.'
          : 'Toque na malha ou use os controles.') +
        '</small>',
    )
  graph.addEventListener('click', (e) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(graph.getScreenCTM().inverse()),
      clamp = (t, a, b) => Math.max(a, Math.min(b, Math.round(t)))
    if (sys) {
      const limit = Number(D.q.match(/\d+/)[0]),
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
function learnHint() {
  let first = clue(),
    second = prompts[game],
    i = D.i
  if (i === 4)
    second =
      'Use a relação total = tamanho do grupo × número de grupos + resto. O resto é menor que um grupo.'
  if (i >= 69 && i <= 72)
    second =
      'Fixe uma pessoa e conte os pares possíveis. Repita com a próxima, sem incluir a dupla que já apareceu.'
  if (i >= 111 && i <= 114)
    second = 'Comece a fila pela esquerda. Desconte a própria posição da pessoa marcada.'
  if (i >= 158 && i <= 161)
    second = 'Veja quantos dias sobram. Ande só esses dias a partir da segunda-feira.'
  if (i === 9 || (i >= 138 && i <= 141))
    second =
      'Uma unidade de área é um quadradinho inteiro. Separe a figura em fileiras e some seus totais.'
  if (i >= 95 && i <= 98)
    second = 'Veja quanto falta para a primeira linha chegar à soma do quadrado.'
  if (i >= 37 && i <= 40)
    second =
      'O expoente conta os fatores iguais. Partindo de 1, cada multiplicação por 2 dobra o resultado.'
  if (i >= 115 && i <= 118)
    second =
      'Para verificar seu comprimento, junte de novo as seis partes. O resultado precisa medir a fita original.'
  if (i >= 127 && i <= 129)
    second = 'Cada passo é para cima ou para a direita. Some os dois trechos, sem contar o início.'
  if (i >= 154 && i <= 157)
    second = 'Pense em cada metro como uma faixa com cem marcações de um centímetro.'
  if (i === 78)
    first = 'Comece pelo que você sabe sobre a forma e veja o que a regra exige da estampa.'
  if (i === 14 || i === 77 || (i >= 25 && i <= 28))
    second =
      'Mudar o total em duas unidades acrescenta ou retira um par. O que ocorre com a peça que estava sozinha?'
  if (i >= 146 && i <= 149)
    second = 'Some os integrantes dos dois grupos e compare com a quantidade de participantes.'
  if (i >= 73 && i <= 76)
    second =
      'Uma fração equivalente tem o mesmo valor. Divida as duas contagens pelo mesmo divisor comum.'
  msg(get('feedback').textContent === first && first !== second ? second : first)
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
