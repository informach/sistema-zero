function initialBoard() {
  return structuredClone(D.lab || {})
}
function fillAnswer(x) {
  ans = x
  save()
  draw()
}
function evidence() {
  return get('board').querySelector('.meterText')?.innerText || ''
}
function addReadouts() {
  if (review && get('written')) get('written').readOnly = true
  const input = get('num')
  if (input && D.i === 15) input.placeholder = 'Ex. 1; 5'
  if (input && D.i === 16) input.placeholder = 'Grau ou indefinido'
  if (input && D.i === 11 && D.j === 0) input.placeholder = 'Ex. 3/5'
  if (input && [73, 74, 75, 76, 77, 78, 79, 80, 81].includes(D.i)) input.placeholder = 'Ex. 2/5'
}
/** O engano desta resposta que o servidor não reconhece: laboratório e decimal arredondado. */
function responseTip() {
  if (D.lab) return labMiss(S, number(ans))
  return rounded() ? 'O valor está certo, só que arredondado. Escreva em fração.' : ''
}
/** O decimal escrito é a resposta exata arredondada ou cortada? (`errors` guarda quatro casas dela.) */
function rounded() {
  const near = D.errors?.findLast((m) => m.feedback.includes('arredondado'))?.value,
    [, places] = /^-?\d*[.,](\d+)$/.exec(String(ans).trim()) || []
  if (near == null || !places) return false
  if (places.length > 4) return Math.abs(number(ans) - near) < 1e-4
  const k = 10 ** places.length,
    x = Math.trunc(number(ans) * k + 1e-9)
  return x === Math.round(near * k) || (places.length > 1 && x === Math.trunc(near * k + 1e-9))
}
const neg = (x) => fmt(x).replace('-', '−')
const poly2 = ({ a, b, c }) =>
  [
    [a, 'x²'],
    [b, 'x'],
    [c, ''],
  ]
    .filter(([n]) => n)
    .map(
      ([n, x], k) =>
        (n < 0 ? (k ? ' − ' : '−') : k ? ' + ' : '') +
        (Math.abs(n) === 1 && x ? '' : Math.abs(n)) +
        x,
    )
    .join('') || '0'
const fator = (r) => (r ? '(x ' + (r < 0 ? '+ ' : '− ') + Math.abs(r) + ')' : 'x')
/** A pergunta do laboratório, com os números que estão no quadro. */
function labQuestion(s) {
  const at = ({ x, y }) => '(' + neg(x) + ', ' + neg(y) + ')'
  return {
    12: () => 'Cada quadrado tem ' + s.side + ' cm de lado. Qual é a área da figura toda, em cm²?',
    13: () =>
      'O lado A mede ' +
      s.sideA +
      ' e a escala é ' +
      s.scale +
      '. Quanto mede A no segundo retângulo?',
    14: () =>
      'A está em ' +
      at(s.start) +
      ' e B está em ' +
      at(s.target) +
      '. Qual é o x do ponto médio de AB?',
    15: () =>
      'Quais valores de x fazem ' +
      fator(s.p) +
      fator(s.q) +
      ' dar zero? Se forem dois, separe com ponto e vírgula.',
    16: () => 'Qual é o grau do polinômio ' + poly2(s) + '?',
    17: () => 'Dá para repartir ' + s.n + ' em grupos de ' + s.divisor + ', sem sobrar nada?',
    18: () =>
      'A reta passa por A (0, ' +
      neg(s.b) +
      ') e B (1, ' +
      neg(s.a + s.b) +
      '). Qual é a inclinação dela?',
    19: () =>
      'P é ' +
      (s.p ? 'verdadeira' : 'falsa') +
      ' e Q é ' +
      (s.q ? 'verdadeira' : 'falsa') +
      '. A frase “P ' +
      (D.transfer ? 'ou' : 'e') +
      ' Q” é verdadeira ou falsa?',
    20: () =>
      'O ângulo azul mede ' + s.angle + '°. Quanto mede o vermelho, ao lado dele na mesma reta?',
  }[D.i]()
}
/** O que esta resposta do laboratório confundiu. Vazio quando não há engano conhecido. */
function labMiss(s, x) {
  const say = (...pairs) => pairs.find(([yes]) => yes)?.[1] ?? ''
  return {
    12: () => {
      const n = s.cells.filter(Boolean).length
      return say(
        [
          x === n,
          'Você contou os quadrados. Cada um tem ' +
            s.side +
            ' cm de lado: qual é a área de um só?',
        ],
        [
          x === n * s.side,
          'Você multiplicou os quadrados pelo lado. A área de cada um é lado × lado.',
        ],
      )
    },
    13: () =>
      say(
        [x === s.sideB * s.scale, 'Essa é a medida do lado B. A pergunta é sobre o lado A.'],
        [x === s.sideA + s.scale, 'Você somou a escala. Ampliar é multiplicar pela escala.'],
        [x === s.sideA, neg(x) + ' é a medida de A antes de ampliar.'],
        [
          x === s.sideA * s.scale ** 2,
          'Você usou a escala duas vezes. Isso vale para a área, não para o lado.',
        ],
      ),
    14: () =>
      say(
        [x === s.start.x + s.target.x, 'Você somou os dois valores de x. Falta dividir por 2.'],
        [x === (s.start.y + s.target.y) / 2, 'Esse é o y do ponto médio. A pergunta é o x.'],
        [
          x === Math.abs(s.target.x - s.start.x) / 2,
          'Essa é metade da distância entre A e B. O ponto médio usa a soma dos dois valores de x.',
        ],
      ),
    15: () => {
      const list = String(ans).split(';').map(number).filter(Number.isFinite),
        bad = list.find((v) => v !== s.p && v !== s.q)
      if (bad !== undefined)
        return (
          'Com x = ' + neg(bad) + ', a conta dá ' + neg((bad - s.p) * (bad - s.q)) + ', e não zero.'
        )
      return say(
        [s.p === s.q, 'Os dois fatores são iguais. Escreva esse valor uma vez só.'],
        [
          list.length === 1,
          String(ans).trim() + ' é um deles. Falta o valor que zera o outro fator.',
        ],
      )
    },
    16: () =>
      say(
        [
          !s.a && !s.b && !s.c,
          'Todos os números viraram zero. Esse é o polinômio nulo, o único sem grau.',
        ],
        [!s.a && x === 2, 'O x² está multiplicado por zero: ele some da conta.'],
        [
          x === [s.a, s.b, s.c].filter(Boolean).length,
          'Você contou as partes da conta. O grau é o maior expoente de x.',
        ],
        [x === 1 && !!s.a, 'Há um termo com x². O grau olha o maior expoente.'],
        [x === 0 && !!(s.a || s.b), 'Grau zero é só para um número sozinho, sem x.'],
      ),
    17: () =>
      ans === 'sim'
        ? 'Olhe fora dos grupos de ' + s.divisor + '. Ficou alguma unidade sem grupo?'
        : 'Conte de novo os grupos de ' + s.divisor + '. Que unidade ficou de fora?',
    18: () =>
      say(
        [x === s.b, 'Esse é o y do ponto A. A inclinação é quanto o y muda de A para B.'],
        [x === s.a + s.b, 'Esse é o y do ponto B. A inclinação é quanto o y muda de A para B.'],
        [x === -s.a, 'O tamanho está certo. Olhe o sinal: de A para B, a reta sobe ou desce?'],
        [x * s.a === 1, 'Você inverteu a divisão. É a mudança em y dividida pela mudança em x.'],
      ),
    19: () =>
      D.transfer
        ? ans === 'Falso'
          ? 'No “ou”, uma parte verdadeira já basta. Alguma das duas é verdadeira?'
          : 'O “ou” precisa de pelo menos uma parte verdadeira. Há alguma?'
        : ans === 'Verdadeiro'
          ? 'No “e”, as duas partes precisam ser verdadeiras. As duas são?'
          : 'O “e” só falha quando uma das partes é falsa. Alguma é?',
    20: () =>
      say(
        [x === s.angle, 'Essa é a medida do azul. A pergunta é sobre o vermelho.'],
        [x === 90 - s.angle, 'Você completou 90°. Uma reta tem meia volta: 180°.'],
        [x === 360 - s.angle, 'Você completou a volta inteira. Uma reta tem meia volta: 180°.'],
      ),
  }[D.i]()
}
const numbers = () =>
  D.ns || D.q.match(/\d+(?:,\d+)?/g)?.map((x) => Number(x.replace(',', '.'))) || []
const row = (...v) => flex(v.join('')),
  noteV = (t) => '<div class="meterText">' + t + '</div>',
  join = (n, f) => range(n).map(f).join(''),
  cursor = (k, l, v, min, max) => step(k, l, v, min, max)
function tester(title, variable, start, lo, hi, calc, goal = '', inc = 1) {
  const v = S.probeX ?? start,
    z = calc(v)
  return panel(
    title,
    big(z) + noteV(goal),
    row(
      num('probeX', variable, v, lo, hi, inc),
      btn(
        '−',
        'edit({probeX:' + Math.max(lo, v - inc) + '})',
        false,
        'aria-label="Diminuir valor"',
      ),
      btn(
        '+',
        'edit({probeX:' + Math.min(hi, v + inc) + '})',
        false,
        'aria-label="Aumentar valor"',
      ),
    ),
  )
}
function cols(values, labels, active = 0, flag = false) {
  const hi = Math.max(0, ...values),
    lo = Math.min(0, ...values),
    m = Math.max(1, hi - lo),
    w = 336 / values.length,
    zero = lo < 0 ? 37 + (90 * hi) / m : 151
  return svg(
    line(22, zero, 378, zero, '#aab9d6', 2) +
      values
        .map((v, k) => {
          const x = 32 + w * (k + 0.5),
            h = (Math.abs(v) / m) * (lo < 0 ? 90 : 104)
          return (
            box(
              x - w * 0.33,
              v < 0 ? zero : zero - h,
              w * 0.66,
              h,
              k === active ? 'var(--berry)' : flag ? teal : '#b4c9ea',
            ) +
            txt(x, v < 0 ? zero + h + 17 : zero - h - 10, fmt(v).replace('-', '−')) +
            txt(x, 173, labels[k])
          )
        })
        .join(''),
  )
}
function trend(vals, k, offset = 1) {
  const start = Math.max(0, k - 6),
    a = vals.slice(start, k + 1)
  return cols(
    a,
    a.map((_, i) => start + i + offset),
    a.length - 1,
  )
}
function rack(list, id = 'marks') {
  return flex(list.map((v, k) => select(id, k, v)).join(''))
}
function plane(A, B, mid = false, extend = false) {
  const [x, y] = A,
    [u, v] = B,
    m = Math.max(4, Math.abs(x), Math.abs(u)),
    n = Math.max(4, Math.abs(y), Math.abs(v)),
    X = (a) => 200 + (155 * a) / m,
    Y = (b) => 95 - (63 * b) / n
  return svg(
    join(
      9,
      (k) =>
        line(45, 32 + k * 15.75, 355, 32 + k * 15.75, '#dce2ee', 1) +
        line(45 + k * 38.75, 32, 45 + k * 38.75, 158, '#dce2ee', 1),
    ) +
      line(30, 95, 372, 95, '#667393', 1.6) +
      line(200, 10, 200, 180, '#667393', 1.6) +
      txt(380, 89, 'x') +
      txt(214, 18, 'y') +
      line(X(x), Y(y), X(u), Y(v), blue, 3) +
      point(X(x), Y(y), 6, pink) +
      point(X(u), Y(v), 6, teal) +
      txt(X(x), Y(y) + 21, 'A') +
      txt(X(u), Y(v) - 11, 'B') +
      (mid ? point(X((x + u) / 2), Y((y + v) / 2), 5, gold) : ''),
  )
}
function labs(i) {
  const s = S
  if (i === 12) {
    return panel(
      'Selecione um quadrado e depois um espaço livre',
      matrix(
        6,
        36,
        (k) =>
          btn(
            s.from === k ? '↗' : '',
            'moveTile(' + k + ')',
            s.cells[k],
            'aria-label="Posição ' + (k + 1) + (s.cells[k] ? ' ocupada' : ' livre') + '"',
          ),
        43,
      ) + noteV(s.cells.filter(Boolean).length + ' quadrados · lado ' + s.side + ' cm'),
      step('side', 'Lado', s.side, 1, 4),
    )
  }
  if (i === 13 || D.t === 'semelhanca') {
    const a = i === 13 ? s.sideA : numbers()[0],
      b = i === 13 ? s.sideB : 2,
      r = s.scale ?? 3,
      m = 140 / (Math.max(a, b) * r)
    return panel(
      'Lados correspondentes',
      svg(
        box(89 - (a * m) / 2, 95 - (b * m) / 2, a * m, b * m, blue) +
          box(275 - (a * r * m) / 2, 95 - (b * r * m) / 2, a * r * m, b * r * m, teal) +
          txt(89, 81 - (b * m) / 2, 'A = ' + a) +
          txt(275, 81 - (b * r * m) / 2, 'A′ = ?') +
          txt(88, 117 + (b * m) / 2, 'B = ' + b) +
          txt(275, 117 + (b * r * m) / 2, 'B′ = ' + b * r) +
          txt(170, 98, '× ' + r),
      ),
      row(step('scale', 'Escala', r, 1, 4), i === 13 ? step('sideA', 'A', a, 1, 5) : ''),
    )
  }
  if (i === 14) {
    const { start: a, target: b } = s
    return panel(
      'Segmento AB · ponto médio em amarelo',
      plane([a.x, a.y], [b.x, b.y], true) +
        noteV('A (' + a.x + ', ' + a.y + ') · B (' + b.x + ', ' + b.y + ')'),
      flex(
        ['start', 'target']
          .map((name, k) =>
            ['x', 'y']
              .map((axis) => {
                const x = s[name][axis]
                return (
                  '<label class="field">' +
                  axis +
                  '<sub>' +
                  (k ? 'B' : 'A') +
                  '</sub>' +
                  '<input type="number" min="-5" max="5" value="' +
                  x +
                  '" onchange="if(this.value&&this.validity.valid)nativeInput({' +
                  name +
                  ':{...S.' +
                  name +
                  ',' +
                  axis +
                  ':+this.value}});else this.value=' +
                  x +
                  '"></label>'
                )
              })
              .join(''),
          )
          .join(''),
      ),
    )
  }
  if (i === 15 || i === 16) {
    const { p, q, a, b, c, probe: x } = s,
      roots = i === 15
    return panel(
      roots ? 'Teste os fatores' : 'Teste os coeficientes',
      big(
        roots
          ? '(x − ' + signed(p) + ')(x − ' + signed(q) + ')'
          : a + 'x² ' + sign(b) + 'x ' + sign(c),
      ) + noteV('P(' + x + ') = ' + (roots ? (x - p) * (x - q) : a * x * x + b * x + c)),
      flex(
        (roots ? ['p', 'q'] : ['a', 'b', 'c']).map((k) => num(k, k, s[k], -8, 8)).join('') +
          num('probe', 'Teste x', x, -10, 10),
      ),
    )
  }
  if (i === 17 || D.t === 'divisibilidade') {
    const [a, b] = numbers(),
      n = s.n ?? a,
      d = s.divisor ?? b
    return panel(
      'Agrupe as unidades',
      flex(
        join(Math.floor(n / d), () => '<span class="bundle">' + dots(d) + '</span>') +
          // A sobra só ganha a sua cor depois da resposta certa.
          (n % d
            ? '<span class="' +
              (win ? 'leftover' : 'bundle') +
              '">' +
              dots(n % d, Number(win)) +
              '</span>'
            : ''),
      ),
      i === 17
        ? row(num('n', 'n', n, 1, 60), num('divisor', 'Divisor', d, 4, 10))
        : step('divisor', 'Tamanho do grupo', d, 2, 10),
    )
  }
  if (i === 18) {
    const { a, b } = s
    return panel(
      'Dois pontos da reta',
      slopeGraph(a, b) + noteV('A (0, ' + b + ') · B (1, ' + (a + b) + ')'),
      row(
        row(
          btn('Menos inclinação', 'edit({a:S.a-1})', false, a <= -4 ? 'disabled' : ''),
          btn('Mais inclinação', 'edit({a:S.a+1})', false, a >= 4 ? 'disabled' : ''),
        ),
        step('b', 'Início', b, -3, 3),
      ),
    )
  }

  if (i === 20 || (i === 3 && D.j === 5)) {
    const a = s.angle ?? 70,
      c = Math.cos((a * Math.PI) / 180),
      d = Math.sin((a * Math.PI) / 180),
      X = 200 + (24 * c) / d
    return panel(
      'Duas paralelas e uma transversal',
      svg(
        line(28, 71, 372, 71, blue) +
          line(28, 119, 372, 119, blue) +
          line(200 - (80 * c) / d, 175, 200 + (80 * c) / d, 15, teal) +
          '<path fill="#1b5cf355" d="M' +
          X +
          ' 71h34a34 34 0 0 0 ' +
          (34 * c - 34) +
          ' ' +
          -34 * d +
          'Z"/><path fill="#dc224466" d="M' +
          X +
          ' 71h-34a34 34 0 0 1 ' +
          (34 + 34 * c) +
          ' ' +
          -34 * d +
          'Z"/>' +
          txt(X - 55, 58, '?') +
          txt(X + 60, 58, a + '°'),
      ),
      step('angle', 'Azul (°)', a, 30, 150, 5),
    )
  }
}
const signed = (x) => (x < 0 ? '(' + x + ')' : x),
  sign = (x) => (x < 0 ? '− ' : '+ ') + Math.abs(x)
function moveTile(k) {
  if (S.cells[k]) return edit({ from: S.from === k ? null : k })
  if (S.from == null) return msg('Primeiro selecione um quadrado colorido.')
  const cells = S.cells.slice()
  cells[S.from] = false
  cells[k] = true
  edit({ cells, from: null })
}
function revisedTool() {
  const { i, j, t } = D,
    [a, b, c] = D.t === 'coordenadas' ? D.q.match(/[0-9]+/g).map(Number) : numbers(),
    s = S
  if (i === 193) return workshop(j)
  if (D.lab || t === 'semelhanca' || t === 'divisibilidade' || (i === 3 && j === 5)) return labs(i)
  if (t === 'decimal' || t === 'extremos') {
    const ds = t === 'decimal' ? [c, a, b] : [0, b, c],
      used = s.used || []
    return panel(
      'Monte o número da esquerda para a direita',
      `<div class="slotsV">${['Centenas', 'Dezenas', 'Unidades'].map((l, k) => '<div class="' + (k < used.length ? 'filled' : '') + '">' + l + '<strong>' + (ds[used[k]] ?? '·') + '</strong><b>× ' + [100, 10, 1][k] + '</b></div>').join('')}</div>` +
        noteV(
          used.length
            ? used.map((n, k) => ds[n] * [100, 10, 1][k]).join(' + ')
            : 'Selecione os algarismos abaixo.',
        ),
      '<div class="slotKeys">' +
        join(3, (k) =>
          btn(
            ds[k],
            'edit({used:[...(S.used||[]),' + k + ']})',
            false,
            used.includes(k) || (!used.length && !ds[k]) ? 'disabled' : '',
          ),
        ) +
        btn('Desfazer', 'edit({used:S.used.slice(0,-1)})', false, used.length ? '' : 'disabled') +
        '</div>',
    )
  }
  if (t === 'fila') {
    const k = s.k ?? -1
    return panel(
      'Selecione uma posição na fila',
      rackV(a, k) +
        noteV(k < 0 ? 'Início à esquerda →' : k + ' antes · ' + (a - k - 1) + ' depois'),
    )
  }
  if (t === 'igualdade' || t === 'quadrados-magicos') {
    const magic = t === 'quadrados-magicos',
      v = s.v ?? 0,
      total = magic ? a : b,
      z = magic ? b + c : a
    return panel(
      'Equilibre os totais',
      cols([z + v, total], ['Minha soma', 'Meta'], 0) +
        big((magic ? b + ' + ' + c : a) + ' + ' + v + ' = ' + (z + v)),
      step('v', 'Parcela', v, 0, total),
    )
  }

  if (t === 'multiplicar-decompor') return partesDoProduto(a, b)
  if (t === 'divisao-euclidiana') {
    return tester(
      'Estime o quociente',
      'Grupos',
      150,
      0,
      250,
      (x) => x + ' × 7 = ' + x * 7 + '<br>Diferença = ' + String(a - x * 7).replace('-', '−'),
      'A diferença deve ficar entre 0 e 6.',
    )
  }
  if (t === 'calendario') {
    // Só as semanas inteiras saem aqui. O dia da semana, a pessoa conta.
    const n = daysAhead(),
      w = s.w ?? 0,
      left = n - 7 * w,
      go = (v) =>
        btn(
          (v > 0 ? '+' : '−') + Math.abs(v),
          'edit({w:' + Math.max(0, w + v) + '})',
          false,
          w + v < 0 ? 'disabled' : '',
        )
    return panel(
      'Tire as semanas inteiras de ' + n.toLocaleString('pt-BR') + ' dias',
      big(n.toLocaleString('pt-BR') + ' − ' + w + ' × 7 = ' + fmt(left).replace('-', '−')) +
        noteV(
          left < 0
            ? 'Passou do total. Tire uma semana.'
            : left > 6
              ? 'Ainda cabe uma semana inteira.'
              : left === 1
                ? 'Sobra 1 dia.'
                : 'Sobram ' + left + ' dias.',
        ),
      row(num('w', 'Semanas', w, 0, 200), ...[-10, -1, 1, 10].map(go)),
    )
  }
  if (t === 'medidas-unidades' || t === 'fracoes') {
    const m = t === 'fracoes' ? 6 : a,
      k = (s.pa || []).length
    return panel(
      'Marque partes da fita',
      big(t === 'fracoes' ? a + ' cm ÷ 6' : a + ' m') +
        strip(m) +
        noteV(
          k + ' de ' + m + ' partes · ' + (t === 'fracoes' ? fmt((k * a) / m) : k * 100) + ' cm',
        ),
      btn('Limpar seleção', 'edit({pa:[]})'),
    )
  }
  if (t === 'mdc') {
    const v = s.v ?? 2
    return panel(
      'Compare os dois restos',
      cols([a % v, b % v], ['Resto de ' + a, 'Resto de ' + b], 1) +
        noteV('Quocientes inteiros · ' + Math.floor(a / v) + ' e ' + Math.floor(b / v)),
      step('v', 'Divisor', v, 1, a),
    )
  }
  if (game <= 9) return logic(i, j, t, a, b, c)
  if (game <= 17) return algebra(i, j, t, a, b, c)
  return space(i, j, t, a, b, c)
}
function partesDoProduto(a, b) {
  const m = S.m ?? (b > 10 ? 10 : 1)
  return panel(
    'Decomponha o segundo fator',
    svg(
      box(36, 34, (328 * m) / b, 106, teal) +
        box(36 + (328 * m) / b, 34, (328 * (b - m)) / b, 106, blue) +
        txt(18, 87, a) +
        txt(36 + (164 * m) / b, 24, m) +
        txt(200 + (164 * m) / b, 163, b - m),
    ) + big(a + ' × ' + m + ' + ' + a + ' × ' + (b - m)),
    step('m', 'Primeira parte', m, 1, b - 1),
  )
}
function rackV(a, k) {
  return flex(join(a, (j) => btn(j + 1, 'edit({k:' + j + '})', j === k)))
}
function logic(i, j, t, a, b, c) {
  const s = S,
    k = s.k ?? 0
  if (t === 'combinatoria' || t === 'contagem') {
    const pair = t === 'combinatoria',
      marks = s.marks || [],
      n = pair ? a : b
    return panel(
      pair ? 'Registre as duplas sem repetir' : 'Símbolos × molduras',
      matrix(
        n,
        n * a,
        (h) => {
          const x = h % n,
            y = Math.floor(h / n),
            label = letters[y] + (pair ? letters[x] : x + 1)
          return pair && y >= x
            ? '<span class="mutedV">' + (y === x ? '—' : '·') + '</span>'
            : select('marks', h, label)
        },
        48,
      ) + noteV('Combinações marcadas · ' + marks.length),
      btn('Limpar seleção', 'edit({marks:[]})'),
    )
  }
  if (i === 105) {
    const u = s.used || [],
      w = u.map((x) => 'AAB'[x]).join(''),
      words = s.words || []
    return panel(
      'Use cada ficha uma vez',
      big((w + '□□□').slice(0, 3)) +
        row(
          join(3, (k) =>
            btn(
              'AAB'[k],
              'edit({used:[...(S.used||[]),' + k + ']})',
              false,
              u.includes(k) ? 'disabled' : '',
            ),
          ),
        ) +
        noteV(words.length ? 'Registradas · ' + words.join(', ') : 'Ainda sem registros'),
      row(
        btn(
          'Registrar palavra',
          "edit({words:[...new Set([...(S.words||[]),'" + w + "'])],used:[]})",
          false,
          w.length < 3 ? 'disabled' : '',
        ),
        btn('Limpar', 'edit({used:[]})'),
      ),
    )
  }
  if (t === 'caminhos') {
    let p = s.path || '',
      x = 0,
      y = 0,
      path = '',
      X = (x) => 70 + (260 * x) / a,
      Y = (y) => 157 - 62 * y
    for (const l of p) {
      const u = x,
        v = y
      l === 'R' ? x++ : y++
      path += line(X(u), Y(v), X(x), Y(y), teal, 6)
    }
    return panel(
      'Trace o percurso até o alvo',
      svg(
        join(a + 1, (n) => line(X(n), 33, X(n), 157, '#bacbe2', 2)) +
          join(3, (n) => line(70, Y(n), 330, Y(n), '#bacbe2', 2)) +
          point(330, 33, 12, gold) +
          path +
          point(X(x), Y(y), 9) +
          txt(70, 181, 'Início') +
          txt(330, 17, 'Alvo'),
      ) + noteV(x + ' à direita · ' + y + ' para cima'),
      row(
        btn('Direita →', "edit({path:'" + p + "R'})", false, x >= a ? 'disabled' : ''),
        btn('Subir ↑', "edit({path:'" + p + "U'})", false, y === 2 ? 'disabled' : ''),
        btn('Desfazer', "edit({path:'" + p.slice(0, -1) + "'})"),
      ),
    )
  }
  if (t === 'coordenadas') {
    return panel(
      'Deslocamento horizontal',
      svg(
        join(
          12,
          (k) => line(30 + 31 * k, 34, 30 + 31 * k, 145, '#dce2ee', 2) + txt(30 + 31 * k, 168, k),
        ) +
          line(30, 90, 371, 90) +
          point(30 + a * 31, 90, 9, pink) +
          line(30 + a * 31, 90, 30 + (a + k) * 31, 90, teal, 6) +
          point(30 + (a + k) * 31, 90, 6) +
          txt(30 + (a + k) * 31, 67, 'x = ' + (a + k)),
      ) + noteV('A (' + a + ', ' + b + ') · y constante'),
      step('k', 'Avanço', k, 0, 5),
    )
  }
  if (t === 'conjuntos') {
    return panel(
      'Divida o grupo em duas categorias',
      strip(a) + noteV('Grupo A · ' + (s.pa || []).length + ' de ' + a),
      btn('Limpar', 'edit({pa:[]})'),
    )
  }
  if (t === 'gavetas') {
    const bins = s.bins || Array(b).fill(0),
      left = a - sum(bins)
    return panel(
      'Distribua todas as peças nas caixas',
      row(
        join(b, (k) =>
          btn(
            'Caixa ' + (k + 1) + '<br>' + bins[k],
            'placeBin(' + k + ',' + b + ')',
            !!bins[k],
            left ? '' : 'disabled',
          ),
        ),
      ) + noteV('Restam ' + left + ' · maior grupo ' + Math.max(...bins)),
      btn('Redistribuir', 'edit({bins:null})'),
    )
  }

  if (i === 92)
    return panel(
      'Teste a regra dos cartões',
      svg(
        '<defs><pattern id="stripe" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="12" fill="' +
          teal +
          '"/></pattern></defs>' +
          (k === 2
            ? '<rect x="125" y="22" width="150" height="150"'
            : '<polygon points="200,20 103,166 297,166"') +
          ' fill="' +
          (k === 1 ? '#e3ebf5' : 'url(#stripe)') +
          '" stroke="' +
          blue +
          '" stroke-width="4"/>',
      ) + noteV('Este cartão respeita a regra?'),
      toggleRow('k', ['Triângulo listrado', 'Triângulo liso', 'Quadrado listrado'], k),
    )
}
function placeBin(k, n) {
  const bins = S.bins || Array(n).fill(0)
  bins[k]++
  edit({ bins })
}
function sampleV(count = 10) {
  let d = D.i === 77,
    numbersV = d ? (S.even ? [2, 4, 6] : [1, 2, 3, 4, 5, 6]) : [1, 0],
    hits = S.hits || 0
  for (let k = 0; k < count; k++)
    if (numbersV[Math.floor(Math.random() * numbersV.length)] === (d ? 6 : 1)) hits++
  edit({ hits, draws: (S.draws || 0) + count })
}
function algebra(i, j, t, a, b, c) {
  const s = S,
    k = s.k ?? 1

  if (t === 'equacao')
    return tester(
      'Teste os dois membros',
      'x',
      1,
      -10,
      30,
      (x) => a + ' × ' + x + ' + ' + b + ' = ' + (a * x + b),
      'Meta · ' + c,
    )

  if (i === 2)
    return [
      () =>
        tester(
          'Quando o denominador zera?',
          'x',
          0,
          -10,
          10,
          (x) => '2 × ' + signed(x) + ' + 6 = ' + (2 * x + 6),
          'Uma divisão por zero não está definida.',
        ),
      () =>
        tester(
          'Encontre o mínimo',
          'x',
          0,
          -10,
          10,
          (x) => '(' + x + ' + 4)² + 6 = ' + ((x + 4) ** 2 + 6),
          'Até onde o quadrado pode diminuir?',
        ),
      () =>
        tester(
          'Encontre a entrada',
          'x',
          5,
          -10,
          20,
          (x) => '4 × ' + x + ' − 7 = ' + (4 * x - 7),
          'Meta · 45',
        ),
    ][j]()
  if (i === 0)
    return [
      () =>
        tester(
          'Encontre os dois zeros',
          'x',
          0,
          -5,
          16,
          (x) => x + '² − 13 × ' + signed(x) + ' + 36 = ' + (x * x - 13 * x + 36),
          'Qual das duas raízes é maior?',
        ),
      () =>
        tester(
          'Teste o radicando',
          'x',
          1,
          0,
          20,
          (x) => '√(' + (3 * x + 4) + ') ≈ ' + fmt(Math.sqrt(3 * x + 4)),
          'Compare 3x + 4 com 5².',
        ),
      () =>
        tester(
          'Ajuste o expoente',
          'x',
          0,
          0,
          6,
          (x) => '3^(' + x + ' + 1) = ' + 3 ** (x + 1),
          'Meta · 81',
        ),
    ][j]()
  if (t === 'potencias' || t === 'radicais') {
    const r = t === 'radicais'
    return panel(
      r ? 'Ajuste o lado do quadrado' : 'Multiplique pela mesma base',
      r
        ? matrix(k, k * k, () => '<i class="sqV"></i>', 29)
        : cols(
            range(k).map((h) => 2 ** (h + 1)),
            range(k).map((h) => '2^' + (h + 1)),
            k - 1,
          ),
      step('k', r ? 'Lado' : 'Expoente', k, 1, 8),
    )
  }
  if (t === 'proporcao') {
    return panel(
      'Repita a mesma composição',
      cols([a * k, b * k], ['Claras', 'Escuras'], 1) +
        noteV('Cada lote · ' + a + ' claras e ' + b + ' escuras'),
      step('k', 'Lotes', k, 1, 4),
    )
  }
  if (i === 7 && j === 1)
    return tester(
      'Avance do terceiro ao sétimo termo',
      'Razão',
      1,
      -4,
      10,
      (x) => '10 + 4 × ' + signed(x) + ' = ' + (10 + 4 * x),
      'O sétimo termo é 22.',
    )
  if (i === 7 && j === 3)
    return tester(
      'Compare as duas diferenças',
      'x',
      1,
      -8,
      15,
      (x) =>
        x +
        ' → ' +
        (2 * x + 1) +
        ' → ' +
        (4 * x - 3) +
        '<br>Δ₁ = ' +
        (x + 1) +
        ' · Δ₂ = ' +
        (2 * x - 4),
      'Numa PA, a diferença entre termos seguidos é constante.',
    )
  if (i === 7 && j === 4)
    return tester(
      'Localize os dois limites',
      'Fator',
      14,
      1,
      80,
      (x) => '7 × ' + x + ' = ' + 7 * x,
      'Conte os fatores do primeiro ao último, inclusive.',
    )
  if (i === 7 && j === 5)
    return tester(
      'Três termos com razão 2',
      'Centro',
      10,
      3,
      25,
      (x) => x - 2 + ' + ' + x + ' + ' + (x + 2) + ' = ' + 3 * x,
      'Teste até a soma atingir 45.',
    )
  if (i === 6 && j === 0)
    return panel(
      'Marque o início da prova',
      rackV(8, s.k ?? -1) +
        noteV(
          s.k == null
            ? 'Escolha o menor caso incluído.'
            : 'A demonstração começa em n = ' + (k + 1),
        ),
      big('n ≥ 4'),
    )
  if (t === 'inducao' || (i === 6 && j === 1)) {
    const z = k + (i === 6 ? 1 : 0)
    return panel(
      'Cada borda nova tem um número ímpar',
      matrix(
        z,
        z * z,
        (h) => '<i class="sqV ' + (h % z === z - 1 || h >= z * (z - 1) ? 'hot' : '') + '"></i>',
        27,
      ) + noteV('Última borda · ' + (2 * z - 1) + (z === 1 ? ' quadradinho' : ' quadradinhos')),
      step('k', i === 6 ? 'k' : 'Lado', k, 1, 8),
    )
  }
  let seq =
    t === 'ciclo' || t === 'recorrencia'
      ? range(12).map((k) => a + 3 * k)
      : i === 6
        ? range(8).map((x) => 3 + 2 * x)
        : i === 7
          ? range(23).map((x) => [7 + 4 * x, 0, 100 - 6 * x, 0, 0, 0, 18 * (x + 1), 2 + 5 * x][j])
          : i === 8
            ? [range(10).map((x) => 4 + 3 * x), [5, 15, 45, 135, 405], [2, 5, 14, 41]][j]
            : [range(9).map((x) => 2 + 0.5 * x), [96, 48, 24, 12, 6], [1, 4, 5, 9, 14, 23]][j]
  const start = i === 6 || (i === 8 && j === 1) ? 0 : 1,
    N = seq.length,
    x = s.pos ?? Math.min(2, N - 1)
  if (i === 7 && j === 2) seq = seq.slice(0, 16)
  return panel(
    'Avance pela sequência',
    trend(seq, x, start) +
      noteV(
        'Valor · ' +
          fmt(seq[x]) +
          ((i === 8 || i === 9) && !j ? '   |   Acumulado · ' + fmt(sum(seq.slice(0, x + 1))) : ''),
      ),
    row(
      btn('−', 'edit({pos:' + (x - 1) + '})', false, x ? '' : 'disabled'),
      '<b>' + (start ? 'Termo ' : 'Etapa ') + (x + start) + '</b>',
      btn('+', 'edit({pos:' + (x + 1) + '})', false, x >= seq.length - 1 ? 'disabled' : ''),
    ),
  )
}
function regular(n) {
  const p = range(n).map((k) => [
    200 + 79 * Math.sin((2 * Math.PI * k) / n),
    95 - 79 * Math.cos((2 * Math.PI * k) / n),
  ])
  return svg(
    p
      .map(
        ([x, y], k) =>
          line(x, y, ...p[(k + 1) % n]) +
          point(x, y, 4, blue) +
          (k > 1 && k < n - 1 ? line(...p[0], x, y, teal, 1.6) : ''),
      )
      .join(''),
  )
}
function triangleV(x, y, labels = ['a', 'b', 'c']) {
  const f = Math.min(128 / y, 244 / x),
    w = x * f,
    h = y * f,
    X = 200 - w / 2,
    Y = 94 + h / 2
  return svg(
    '<path fill="#dfeafc" d="M' +
      X +
      ' ' +
      Y +
      'h' +
      w +
      'v-' +
      h +
      'Z"/>' +
      line(X, Y, X + w, Y) +
      line(X + w, Y, X + w, Y - h, teal) +
      line(X, Y, X + w, Y - h, blue) +
      line(X + w - 10, Y - 10, X + w, Y - 10, teal, 2) +
      line(X + w - 10, Y - 10, X + w - 10, Y, teal, 2) +
      txt(200, Y + 24, labels[0]) +
      txt(X + w + 26, Y - h / 2 + 5, labels[1]) +
      txt(175, Y - h / 2 - 12, labels[2]),
  )
}
function space(i, j, t, a, b, c) {
  const s = S,
    k = s.k ?? 0
  if ((i === 3 && [2, 3, 6, 7].includes(j)) || (i === 4 && !j)) {
    const regularV = i === 3 && j === 7,
      ratio = i === 4 || (i === 3 && j === 6),
      angles = regularV
        ? [80, 95, 100, k]
        : ratio
          ? [2 * k, 3 * k, 4 * k]
          : i === 3 && j === 2
            ? [40, k, k]
            : i === 3 && j === 3
              ? [45, k]
              : [a, b, k],
      target = regularV ? 360 : i === 3 && j === 3 ? 110 : 180
    let x = 20
    return panel(
      'Compare a soma com a meta',
      svg(
        box(20, 35, 360, 28, '#dce2ee') +
          angles
            .map((v, n) => {
              const w = Math.min(380 - x, (360 * v) / target),
                h = box(x, 35, w, 28, [blue, teal, pink, '#775acf'][n])
              x += w
              return h
            })
            .join('') +
          txt(200, 98, angles.join('° + ') + '°') +
          txt(200, 137, 'Soma ' + sum(angles) + '° · Meta ' + target + '°'),
      ),
      row(
        num('k', ratio ? 'x' : 'Ângulo (°)', k, 0, 180),
        btn('−', 'edit({k:' + Math.max(0, k - 1) + '})'),
        btn('+', 'edit({k:' + Math.min(180, k + 1) + '})'),
        btn('+10', 'edit({k:' + Math.min(180, k + 10) + '})'),
      ),
    )
  }
  if (i === 3 || (i === 5 && !j)) {
    const n = s.n ?? (i === 3 && j === 1 ? 6 : 5)
    return panel(
      'Divida o polígono em triângulos',
      regular(n) +
        noteV(
          n -
            2 +
            ' triângulos · ângulo externo ' +
            fmt(360 / n) +
            '° · interno ' +
            fmt(180 - 360 / n) +
            '°',
        ),
      step('n', 'Lados', n, 3, 18),
    )
  }
  if (t === 'area') {
    return panel(
      'Marque linhas da malha',
      matrix(
        b,
        b * a,
        (k) =>
          btn(
            '',
            "mark('rows'," + Math.floor(k / b) + ')',
            s.rows?.includes(Math.floor(k / b)),
            'aria-label="Linha ' + (1 + Math.floor(k / b)) + '"',
          ),
        37,
      ) +
        noteV(
          'Linhas marcadas · ' + (s.rows || []).length + ' de ' + a + '   |   ' + b + ' colunas',
        ),
      btn('Limpar', 'edit({rows:[]})'),
    )
  }
  if ((i === 4 || i === 5) && j === 1) {
    const h = s.h ?? 5,
      trap = i === 5
    return panel(
      trap ? 'Compare as bases' : 'Varie a altura',
      svg(
        '<polygon points="65,162 335,162 ' +
          (trap ? '281,' + (162 - 8 * h) + ' 119,' : '200,') +
          (162 - 8 * h) +
          '" fill="#1b5cf322" stroke="' +
          blue +
          '" stroke-width="3"/>' +
          line(200, 162, 200, 162 - 8 * h, teal, 2) +
          txt(228, 159 - 4 * h, 'h = ' + h) +
          txt(200, 184, trap ? 15 : 17) +
          (trap ? txt(200, 152 - 8 * h, 9) : ''),
      ) + big(trap ? '(9 + 15) × ' + h + ' ÷ 2' : 'Área = ' + fmt((17 * h) / 2) + ' cm²'),
      step('h', 'Altura', h, 1, 17),
    )
  }
  if (t === 'circulo' || i === 4 || i === 5) {
    const ring = i === 5,
      sector = i === 4,
      r = s.r ?? (ring ? 3 : sector ? 6 : a),
      outer = ring ? 8 : r,
      deg = sector ? (s.deg ?? 120) : 360,
      rad = (deg * Math.PI) / 180,
      R = outer * 9
    return panel(
      ring ? 'Coroa circular' : sector ? 'Fração do círculo' : 'Raio e área',
      svg(
        point(200, 95, R, '#dee8f8') +
          (deg === 360
            ? point(200, 95, R, blue)
            : '<path d="M200 95v-' +
              R +
              'A' +
              R +
              ' ' +
              R +
              ' 0 ' +
              (deg > 180 ? 1 : 0) +
              ' 1 ' +
              (200 + R * Math.sin(rad)) +
              ' ' +
              (95 - R * Math.cos(rad)) +
              'Z" fill="' +
              blue +
              '"/>') +
          (ring ? point(200, 95, r * 9, 'white') : '') +
          line(200, 95, 200 + 9 * r, 95, gold, 4) +
          point(200, 95, 4, teal) +
          txt(316, 101, 'r = ' + r),
      ) + big(ring ? 'π × (8² − ' + r + '²)' : sector ? deg + '/360 × π × 6²' : 'π × ' + r + '²'),
      sector
        ? step('deg', 'Setor (°)', deg, 30, 360, 30)
        : step('r', ring ? 'Raio interno' : 'Raio', r, 1, ring ? 7 : 9),
    )
  }

  if (i === 10 || (i === 11 && !j)) {
    const model =
      i === 11
        ? [15, 8, ['', '8', '17'], 'seno = cateto oposto ÷ hipotenusa']
        : [
            [4, 3, ['4', '3', '5'], 'seno = cateto oposto ÷ hipotenusa'],
            [8, 6, ['?', '?', '10'], 'seno = cateto oposto ÷ hipotenusa'],
            [4, 3, ['b', 'a', 'c'], 'sen θ = a/c · cos θ = b/c · a² + b² = c²'],
            [8, 1, ['8', '1', '?'], 'tangente = cateto oposto ÷ cateto adjacente'],
            [3, 4, ['?', '0,8', '1'], 'sen² θ + cos² θ = 1'],
            [3, 4, ['?', '?', '5'], 'cosseno = cateto adjacente ÷ hipotenusa'],
            [
              4,
              3,
              ['b', 'a', 'c'],
              'α tem oposto a e adjacente b.<br>β tem oposto b e adjacente a.',
            ],
            [40, 30, ['40', '?', '?'], 'tangente = cateto oposto ÷ cateto adjacente'],
          ][j]
    const [u, v, labels, rule] = model
    return panel(
      'Ângulo de referência à esquerda',
      triangleV(u, v, k === 1 ? ['Adj.', 'Op.', 'Hip.'] : labels) +
        noteV(
          k === 2
            ? rule
            : i === 10 && j === 6
              ? 'α à esquerda · β no topo'
              : 'Alterne as representações para comparar.',
        ),
      toggleRow('k', ['Medidas', 'Lados', 'Relação'], k),
    )
  }

  if (i === 11) {
    const side = j === 1,
      [x, y, d] = side ? [5, 8, 60] : [9, 14, 30],
      angle = (d * Math.PI) / 180,
      f = Math.min(118 / (x * Math.sin(angle)), 250 / y),
      O = 200 - (f * y) / 2,
      B = O + f * y,
      X = O + f * x * Math.cos(angle),
      Y = 158 - f * x * Math.sin(angle),
      [low, slope, far] = side
        ? [
            [8, 5, '?'],
            ['lado', 'lado', 'oposto a 60°'],
            [8, 5, 'x'],
          ][k]
        : [
            [14, 9, ''],
            ['base', 'lado', ''],
            [14, 9, ''],
          ][k]
    return panel(
      side ? 'Lados 5 e 8, ângulo de 60° entre eles' : 'Lados 9 e 14, ângulo de 30° entre eles',
      svg(
        '<path fill="#dfeafc" d="M' +
          [O, 158, 'L', B, 158, 'L', X, Y].join(' ') +
          'Z"/>' +
          (side
            ? ''
            : '<path d="M' +
              [X, Y, 'L', X, 158].join(' ') +
              '" stroke="' +
              pink +
              '" stroke-width="2.5" stroke-dasharray="6 5"/>') +
          '<path fill="none" stroke="' +
          gold +
          '" stroke-width="4" d="M' +
          (O + 34) +
          ' 158A34 34 0 0 0 ' +
          (O + 34 * Math.cos(angle)) +
          ' ' +
          (158 - 34 * Math.sin(angle)) +
          '"/>' +
          line(O, 158, B, 158) +
          line(O, 158, X, Y, blue) +
          line(X, Y, B, 158, teal) +
          txt(O + 56 * Math.cos(angle / 2), 163 - 56 * Math.sin(angle / 2), d + '°') +
          txt((O + B) / 2, 182, low) +
          txt((O + X) / 2 - (side ? 24 : 12), (158 + Y) / 2 - (side ? 4 : 14), slope) +
          (side
            ? txt((X + B) / 2 + (k === 1 ? 52 : 18), (158 + Y) / 2 - 6, far)
            : txt(X + (k === 1 ? 30 : 16), (158 + Y) / 2 + 12, k === 1 ? 'altura' : 'h')),
      ) +
        noteV(
          k === 2
            ? side
              ? 'x² = 5² + 8² − 2 · 5 · 8 · cos 60°'
              : 'altura = 9 · sen 30°<br>área = 14 · altura ÷ 2'
            : side
              ? 'O lado que falta fica em frente ao ângulo de 60°.'
              : 'A altura tracejada cai sobre o lado 14.',
        ),
      toggleRow('k', ['Medidas', 'Lados', 'Relação'], k),
    )
  }
  if (i === 1 && j === 0) {
    const n = s.n ?? 5
    return panel(
      'Prisma de base regular',
      svg(
        join(n, (k) => {
          const pt = (k) => [
              200 + 110 * Math.sin((2 * Math.PI * k) / n),
              53 + 40 * Math.cos((2 * Math.PI * k) / n),
            ],
            p = pt(k),
            q = pt(k + 1)
          return (
            line(...p, ...q, blue) +
            line(p[0], p[1] + 85, q[0], q[1] + 85, blue) +
            line(...p, p[0], p[1] + 85, teal)
          )
        }),
      ) + noteV('Duas bases azuis e ' + n + ' arestas laterais'),
      step('n', 'Lados da base', n, 3, 8),
    )
  }
  if (i === 1 && j === 1) {
    const h = s.h ?? 8
    return panel(
      'Pirâmide de base quadrada',
      svg(
        '<path d="M80 138L194 170L320 138L203 106Z" fill="#d9eaff" stroke="' +
          blue +
          '" stroke-width="2"/>' +
          [
            [80, 138],
            [194, 170],
            [320, 138],
            [203, 106],
          ]
            .map(([x, y]) => line(x, y, 200, 138 - h * 10))
            .join('') +
          line(200, 138, 200, 138 - h * 10, teal) +
          txt(145, 179, '9 cm') +
          txt(235, 109, 'h = ' + h),
      ) + noteV('Volume · área da base × altura ÷ 3'),
      step('h', 'Altura', h, 1, 12),
    )
  }
  if (i === 1 || i === 86) {
    const [x, y, z] = i === 1 ? [4, 4, 7] : [2, 3, 6],
      p = Math.sqrt(x * x + y * y)
    return panel(
      'Distância em duas projeções',
      k ? triangleV(p, z, ['d', z, 'D']) : triangleV(x, y, [x, y, 'd']),
      noteV(
        k
          ? 'D² = d² + ' + z + '²<br>D · diagonal de dentro'
          : 'd² = ' + x + '² + ' + y + '²<br>d · diagonal da base',
      ) + toggleRow('k', ['Base', 'Corte diagonal'], k),
    )
  }
  if (t === 'espacial' || t === 'cubos') {
    const h = s.h ?? 1
    return panel(
      'Monte por camadas',
      blocks(a, b, h) + noteV(a + ' × ' + b + ' cubos por camada'),
      step('h', 'Camadas', h, 1, 4),
    )
  }
  throw Error('Painel ' + i + ' ' + j)
}
function slopeGraph(a, b) {
  const X = (x) => 198 + x * 38,
    Y = (y) => 95 - y * 10
  const u = a ? Math.max(-4, Math.min((-8 - b) / a, (8 - b) / a)) : -4,
    v = a ? Math.min(4, Math.max((-8 - b) / a, (8 - b) / a)) : 4
  return svg(
    join(9, (k) => line(X(k - 4), 15, X(k - 4), 175, '#dce2ee', 1)) +
      join(17, (k) => line(46, Y(k - 8), 350, Y(k - 8), '#dce2ee', 1)) +
      line(36, 95, 362, 95, '#627291', 1.8) +
      line(198, 8, 198, 182, '#627291', 1.8) +
      line(X(u), Y(a * u + b), X(v), Y(a * v + b), blue, 3) +
      line(X(0), Y(b), X(1), Y(b), pink, 2) +
      line(X(1), Y(b), X(1), Y(b + a), pink, 2) +
      point(X(0), Y(b), 6, pink) +
      point(X(1), Y(b + a), 6, teal) +
      txt(X(0) - 14, Y(b) - 8, 'A') +
      txt(X(1) + 14, Y(b + a) - 7, 'B') +
      txt(377, 96, 'x') +
      txt(214, 18, 'y'),
  )
}
function brief() {
  return (
    '<div class="briefV"><b>Missão da equipe</b><br>' +
    esc(bridges[game][0]) +
    '<br>Use as rodadas para testar uma ideia antes de decidir.</div>'
  )
}
function reportLink() {
  return '<button class="memoLink" onclick="makeReport()">Revisar meu registro</button>'
}
function makeReport() {
  const n = book.notes[game],
    a = reportV(n)
  const end = !!get('claim')
  library.innerHTML =
    '<div class="panel"><button class="dismiss" aria-label="Fechar" onclick="library.close()">×</button><h2>Registro para a equipe</h2><p>Revise as evidências e explique a decisão com suas palavras. Este registro fica no navegador.</p><div class="memoV">' +
    esc(a.join('\n\n')) +
    '</div>' +
    flex(btn('Voltar ao diário', 'diary(' + end + ')') + btn('Salvar texto', 'exportMemo()')) +
    '</div>'
  library.scrollTop = 0
}
function exportMemo() {
  send({ type: 'exportDiary', game: game + 1, text: library.querySelector('.memoV').innerText })
}
/** Os dias da pergunta do calendário ("daqui a 1.000 dias"). */
function daysAhead() {
  return Number(/a ([\d.]+) dias/.exec(D.q)?.[1].replace('.', '') ?? 0)
}
function guidance() {
  return D.hints
}
function desk() {
  if (D.quadro) return quadros[D.quadro](lidos())
  const { i, j, t } = D,
    [a, b, c] = numbers()
  if (t === 'trocas-posicionais') return addition(a, b)
  if (t === 'dados') return frequencies([a, b, c])
  if (['probabilidade', 'condicional'].includes(t)) return experiments(t === 'condicional', a, b)
  if (['funcao', 'algoritmos', 'funcional', 'polinomio'].includes(t)) return machine(t, a, b, c)
  if (t === 'sistemas') return systemPlot(a, b)
  if (t === 'angulos' || (i === 3 && !j)) return sumTriangle(a, b)
  if (t === 'trigonometria' || t === 'pitagoras') return triangleLab(a, b, t === 'trigonometria')
  if (i === 19) return truth()
  if (i === 14) return midPlot()
  if (i === 91) return pairsLeft()
  return revisedTool()
}
function addition(a, b) {
  const A = String(a),
    B = String(b),
    l = 4,
    done = S.colDone || [],
    p = l - 1 - done.length,
    carry = done.at(-1)?.carry || 0
  const labels = ['Milhar', 'Centena', 'Dezena', 'Unidade']
  const rows = [
    labels,
    range(l).map((k) => (done[2 - k]?.carry ? '＋1' : '')),
    A.split(''),
    B.split(''),
    range(l).map((k) => done[3 - k]?.digit ?? (p === k ? '?' : '·')),
  ]
  const cells = rows
    .map(
      (r, n) =>
        '<div class="arow">' +
        r.map((x, k) => '<span class="' + (p === k ? 'here' : '') + '">' + x + '</span>').join('') +
        '</div>',
    )
    .join('')
  const controls =
    p >= 0
      ? row(
          join(10, (k) =>
            btn(
              k,
              'tryColumn(' + k + ')',
              false,
              'aria-label="Escrever ' + k + ' na coluna de ' + labels[p].toLowerCase() + '"',
            ),
          ),
        )
      : row(
          btn(
            'Usar soma',
            'fillAnswer(S.colDone.slice().reverse().map(v=>v.digit).join(""))'.replaceAll('"', "'"),
            true,
          ),
        )
  return panel(
    p < 0 ? 'Soma montada' : 'Qual algarismo fica na coluna destacada?',
    '<div class="additionV">' +
      cells +
      '</div>' +
      noteV(
        p >= 0
          ? A[p] + ' + ' + B[p] + (carry ? ' + 1 do transporte' : '')
          : 'Confira a soma da direita para a esquerda.',
      ),
    '<div class="digitPad">' +
      controls +
      '</div>' +
      (done.length ? btn('Desfazer coluna', 'edit({colDone:S.colDone.slice(0,-1)})') : ''),
  )
}
function tryColumn(x) {
  const [a, b] = numbers().map(String),
    d = S.colDone || [],
    k = 3 - d.length,
    n = +a[k] + +b[k] + (d.at(-1)?.carry || 0)
  if (n % 10 !== x)
    return msg(
      'A soma da coluna é ' +
        n +
        '. Qual algarismo fica nesta casa?' +
        (n >= 10 ? ' Leve a dezena à próxima.' : ''),
    )
  edit({ colDone: [...d, { carry: Math.floor(n / 10), digit: x }] })
}
function frequencies(v) {
  const inc = S.inc || [0, 0, 0],
    a = v.map((x, k) => x + inc[k]),
    view = S.vw || 0
  return panel(
    'Leia o mesmo conjunto de duas formas',
    view
      ? '<table class="freq"><thead><tr><th>Categoria</th><th>Frequência</th></tr></thead><tbody>' +
          a.map((n, k) => '<tr><th>' + letters[k] + '</th><td>' + n + '</td></tr>').join('') +
          '</tbody></table>'
      : cols(a, ['A', 'B', 'C'], S.k ?? 0, true),
    toggleRow('vw', ['Gráfico', 'Tabela'], view) +
      row(
        ...['A', 'B', 'C'].map((label, k) => btn('Incluir ' + label, 'addEntry(' + k + ')')),
        btn('Restaurar', 'edit({inc:null})', false, S.inc ? '' : 'disabled'),
      ) +
      noteV(
        S.inc
          ? 'Simulação · ' + sum(inc) + ' registro(s) extra. Responda com os dados originais.'
          : 'Teste o que muda ao acrescentar um registro.',
      ),
  )
}
function addEntry(k) {
  const inc = (S.inc || [0, 0, 0]).slice()
  inc[k]++
  edit({ inc, k })
}
function experiments(dice, a, b) {
  const values = dice
    ? S.even
      ? [2, 4, 6]
      : [1, 2, 3, 4, 5, 6]
    : [...Array(a).fill('A'), ...Array(b).fill('B')]
  const count = S.draws || 0,
    hits = S.hits || 0,
    n = values.length,
    event = dice ? '6' : 'A',
    percent = count ? (hits / count) * 100 : 0
  const v = row(
    values
      .map(
        (x) => '<span class="tokenV ' + (String(x) === event ? '' : 'dim') + '">' + x + '</span>',
      )
      .join(''),
  )
  const stats =
    '<div class="trialV"><div class="trialLine"><b>Frequência de ' +
    event +
    '</b><span>' +
    (count ? hits + ' / ' + count + ' · ' + fmt(percent) + '%' : 'Sem sorteios') +
    '</span></div><div class="scaleV"><i style="width:' +
    percent +
    '%"></i></div><div class="trialLine"><small>0%</small><small>100%</small></div></div>'
  return panel(
    dice ? 'Escolha os resultados possíveis' : 'Sorteio com reposição',
    v +
      stats +
      noteV(
        count
          ? 'A frequência observada pode variar. Justifique sua chance pelo conjunto de resultados.'
          : 'Compare dois testes. A frequência será sempre igual?',
      ),
    row(
      dice ? btn('Apenas pares', 'edit({even:!S.even,draws:0,hits:0})', S.even) : '',
      btn('Sortear 10 vezes', 'sampleV(10)'),
      btn('+ 100', 'sampleV(100)', false, 'aria-label="Sortear mais cem vezes"'),
      btn('Zerar', 'edit({draws:0,hits:0})', false, count ? '' : 'disabled'),
    ),
  )
}
function machine(t, a, b, c) {
  const v = S.v ?? 0,
    m = t === 'funcional' ? 3 : 2,
    l = t === 'funcao' ? b : t === 'algoritmos' ? a : 0,
    pol = t === 'polinomio',
    f = (x) => (pol ? x * x - a * x + b : m * x + l),
    mode = S.vw ?? 0
  const math = pol
    ? signed(v) + '² − ' + a + ' × ' + signed(v) + ' + ' + b
    : m + ' × ' + v + (l ? ' + ' + l : '')
  const inputs = [v, v + 1, v + 2]
  const content =
    mode === 0
      ? '<div class="machineV">' +
        [
          ['Entrada', v],
          [pol ? 'Quadrado' : '× ' + m, pol ? v * v : m * v],
          [pol ? '− ' + a + 'x + ' + b : l ? '+ ' + l : 'Saída', f(v)],
        ]
          .map(([key, value]) => '<div><span>' + key + '</span><b>' + value + '</b></div>')
          .join('<span>→</span>') +
        '</div>'
      : mode === 1
        ? '<table class="freq"><tbody><tr><th>x</th>' +
          inputs.map((x) => '<td>' + x + '</td>').join('') +
          '</tr><tr><th>f(x)</th>' +
          inputs.map((x) => '<td>' + f(x) + '</td>').join('') +
          '</tr></tbody></table>'
        : cols(
            inputs.map(f),
            inputs.map((x) => 'x = ' + x),
          )
  return panel(
    'Da entrada à saída',
    content + noteV(math + ' = ' + f(v)),
    row(
      step('v', 'Entrada', v, pol ? -5 : 0, 10),
      toggleRow('vw', ['Etapas', 'Tabela', 'Gráfico'], mode),
    ),
  )
}
function systemPlot(a, b) {
  const x = S.x ?? 1,
    y = S.y ?? 1,
    eq1 = x + y === a,
    eq2 = x - y === b
  const X = (n) => 68 + n * 12.5,
    Y = (n) => 166 - n * 7.2
  const grid = join(
    11,
    (k) =>
      line(X(k * 2), Y(0), X(k * 2), Y(20), '#dce2ee', 1) +
      line(X(0), Y(k * 2), X(20), Y(k * 2), '#dce2ee', 1),
  )
  const paths = line(X(0), Y(a), X(a), Y(0), blue, 3) + line(X(b), Y(0), X(20), Y(20 - b), pink, 3)
  const plot = svg(
    grid +
      line(X(0), Y(0), X(21), Y(0), '#7585a3', 2) +
      line(X(0), Y(0), X(0), Y(21), '#7585a3', 2) +
      paths +
      point(X(x), Y(y), 9, '#141b2d') +
      point(X(x), Y(y), 5, gold) +
      txt(54, 180, '0') +
      txt(341, 172, 'x') +
      txt(80, 14, 'y') +
      txt(317, 185, '20') +
      txt(40, 28, '20'),
  )
  return panel(
    'Encontre a interseção das retas',
    plot +
      row(
        '<span class="slopeV">x + y = ' + (x + y) + (eq1 ? ' ✓' : ' ≠ ' + a) + '</span>',
        '<span class="slopeV diff">x − y = ' + (x - y) + (eq2 ? ' ✓' : ' ≠ ' + b) + '</span>',
      ),
    row(step('x', 'x', x, 0, 20), step('y', 'y', y, 0, 20)),
  )
}
function sumTriangle(a, b) {
  const c = S.guess ?? 45,
    deg = Math.PI / 180,
    h = Math.min(118, 265 / (1 / Math.tan(a * deg) + 1 / Math.tan(b * deg))),
    l = h / Math.tan(a * deg),
    r = h / Math.tan(b * deg),
    x = 200 - (l + r) / 2,
    y = 161
  const art =
    '<path d="M' +
    x +
    ' ' +
    y +
    'L' +
    (x + l) +
    ' ' +
    (y - h) +
    'L' +
    (x + l + r) +
    ' ' +
    y +
    'Z" stroke="' +
    blue +
    '" stroke-width="3" fill="#e7effc"/>' +
    txt(x + 1, 184, a + '°') +
    txt(x + l + r, 184, b + '°') +
    txt(x + l, y - h - 10, '?')
  const total = a + b + c
  return panel(
    'Teste uma medida para o ângulo desconhecido',
    svg(art) +
      noteV(
        a +
          '° + ' +
          b +
          '° + ' +
          c +
          '° = ' +
          total +
          '° · ' +
          (total === 180
            ? 'Fecha o triângulo'
            : total > 180
              ? 'Passou de 180°'
              : 'Ainda falta para 180°'),
      ),
    row(
      step('guess', 'Teste (°)', c, 1, 179),
      btn('−10', 'edit({guess:' + Math.max(1, c - 10) + '})'),
      btn('+10', 'edit({guess:' + Math.min(179, c + 10) + '})'),
    ),
  )
}
function triangleLab(a, b, trig) {
  const mode = S.k ?? 0,
    r = !!S.reverse,
    opp = r ? b : a,
    adj = r ? a : b,
    labels =
      mode === 1
        ? [b * b, a * a, 'c²']
        : mode === 2
          ? r
            ? ['Op.', 'Adj.', 'Hip.']
            : ['Adj.', 'Op.', 'Hip.']
          : [b, a, 'c']
  let art = triangleV(b, a, labels)
  const f = Math.min(128 / a, 244 / b),
    w = b * f,
    h = a * f,
    X = 200 - w / 2,
    Y = 94 + h / 2
  // O arco acompanha o ângulo de cada triângulo.
  const hyp = Math.hypot(w, h),
    half = Math.atan2(r ? w : h, r ? h : w) / 2,
    arc = r
      ? 'M' +
        (X + w) +
        ' ' +
        (Y - h + 33) +
        'a33 33 0 0 1 ' +
        (-33 * w) / hyp +
        ' ' +
        ((33 * h) / hyp - 33)
      : 'M' + (X + 37) + ' ' + Y + 'a37 37 0 0 0 ' + ((37 * w) / hyp - 37) + ' ' + (-37 * h) / hyp
  art = art.replace(
    '</svg>',
    '<path fill="none" stroke="' +
      pink +
      '" stroke-width="4" d="' +
      arc +
      '"/>' +
      txt(
        r ? X + w - 50 * Math.sin(half) : X + 52 * Math.cos(half),
        r ? Y - h + 50 * Math.cos(half) : Y - 52 * Math.sin(half) + 5,
        'θ',
      ) +
      '</svg>',
  )
  const caption =
    mode === 2
      ? 'seno = cateto oposto ÷ hipotenusa<br>cosseno = cateto adjacente ÷ hipotenusa'
      : mode === 1
        ? 'c² = ' + a * a + ' + ' + b * b
        : 'c² = ' + a + '² + ' + b + '²'
  return panel(
    trig ? 'Qual lado fica oposto a θ?' : 'Compare os lados do triângulo',
    art + noteV(caption),
    toggleRow('k', ['Medidas', 'Quadrados', 'Razões'], mode) +
      row(btn(r ? 'Voltar ao ângulo inicial' : 'Trocar ângulo', 'edit({reverse:!S.reverse})', r)) +
      (r && trig
        ? noteV('Outro ângulo em teste. A pergunta original usa o lado ' + a + ' como oposto.')
        : ''),
  )
}
function truth() {
  const p = S.p,
    q = S.q,
    index = (p ? 0 : 2) + (q ? 0 : 1)
  return panel(
    'Selecione uma linha para avaliar',
    '<div class="truthV"><div><b>P</b><b>Q</b><b>P ' +
      (D.transfer ? 'ou' : 'e') +
      ' Q</b></div>' +
      join(4, (k) =>
        btn(
          '<span>' +
            (k < 2 ? 'V' : 'F') +
            '</span><span>' +
            (k % 2 === 0 ? 'V' : 'F') +
            '</span><span>' +
            (index === k ? '?' : '·') +
            '</span>',
          'edit({p:' + (k < 2) + ',q:' + (k % 2 === 0) + '})',
          index === k,
          'aria-label="P ' +
            (k < 2 ? 'verdadeiro' : 'falso') +
            ' e Q ' +
            (k % 2 === 0 ? 'verdadeiro' : 'falso') +
            '"',
        ),
      ) +
      '</div>' +
      noteV('V significa verdadeiro. F significa falso.'),
  )
}
function midPlot() {
  const { start: a, target: b } = S
  const X = (n) => 200 + n * 29,
    Y = (n) => 95 - n * 14.6
  const grid = join(
    11,
    (k) =>
      line(X(k - 5), Y(5), X(k - 5), Y(-5), '#cad6eb', 1) +
      line(X(-5), Y(k - 5), X(5), Y(k - 5), '#cad6eb', 1),
  )
  const seg =
    line(X(a.x), Y(a.y), X(b.x), Y(b.y), blue, 3) +
    point(X(a.x), Y(a.y), 7, pink) +
    point(X(b.x), Y(b.y), 7, teal) +
    point(X((a.x + b.x) / 2), Y((a.y + b.y) / 2), 5, gold)
  const art = svg(
    grid +
      line(42, 95, 359, 95, '#7187ab', 2) +
      line(200, 12, 200, 178, '#7187ab', 2) +
      join(5, (k) => txt(X(k * 2 - 4), 186, k * 2 - 4)) +
      txt(376, 98, 'x') +
      txt(217, 15, 'y') +
      seg,
  )
  const ctl = labs(14)
  return ctl
    .replace(/<svg[\s\S]*?<\/svg>/, art)
    .replace('Segmento AB · ponto médio em amarelo', 'Ponto médio em amarelo · ajuste os extremos')
}
function pairsLeft() {
  const n = S.n ?? 13,
    r = S.r ?? 0,
    u = n - r,
    v = u % 2
  return panel(
    'Retire sempre duas peças',
    '<div class="pairV">' +
      (join(Math.floor(u / 2), () => '<span class="bundle">' + dots(2) + '</span>') +
        (v ? '<span class="leftover">' + dots(1) + '</span>' : '') || 'Nenhuma peça') +
      '</div>' +
      noteV('Início ' + n + ' · agora ' + u + ' · ' + (v ? 'ímpar' : 'par')),
    row(
      btn('Retirar duas', 'edit({r:' + (r + 2) + '})', false, u < 2 ? 'disabled' : ''),
      btn('Começar com 12', 'edit({n:12,r:0})'),
      btn('Começar com 13', 'edit({n:13,r:0})'),
    ),
  )
}
function boardText() {
  const b = get('board'),
    selector =
      '.meterText,.readout,.formula,.slopeV,.machineV>div,.trialLine,.truthV button.on,.freq tr,.arow:last-child,.flex>b,.slotsV .filled'
  const text = [...b.querySelectorAll(selector)]
    .map((el) => el.innerText.trim().replace(/\s+/g, ' '))
    .filter(Boolean)
  if (D.kind === 'pieces') {
    const arr = S.ar || Array(27).fill(0)
    return ['Base', 'Meio', 'Topo']
      .map(
        (label, k) =>
          label +
          ' · ' +
          arr
            .slice(k * 9, k * 9 + 9)
            .map((x) => x || '–')
            .join(' '),
      )
      .join('\n')
  }
  if (D.i === 12)
    text.push(
      'Linhas ocupadas · ' +
        range(6)
          .map((k) => S.cells.slice(6 * k, 6 * k + 6).filter(Boolean).length)
          .join(', '),
    )
  if (D.i === 19)
    text.push('P ' + (S.p ? 'verdadeiro' : 'falso') + ' · Q ' + (S.q ? 'verdadeiro' : 'falso'))
  if (D.i === 20 || (D.i === 3 && D.j === 5)) text.push('Azul ' + (S.angle ?? 70) + '°')
  if (D.t === 'divisibilidade' || D.i === 17) {
    const [n, d] = numbers()
    text.push((S.n ?? n) + ' unidades em grupos de ' + (S.divisor ?? d))
  }
  if (D.i === 193 && !D.j)
    text.push('Peça ' + ((S.v || 0) + 1) + ' com ' + pieces[S.v || 0].celulas.length + ' cubos')
  if (D.t === 'dados')
    text.push(
      'Frequências · ' +
        numbers()
          .map((v, k) => letters[k] + ' ' + (v + (S.inc?.[k] || 0)))
          .join(', '),
    )
  if (D.t === 'gavetas') text.push('Caixas · ' + (S.bins || Array(numbers()[1]).fill(0)).join(', '))
  if (D.t === 'contagem' || D.t === 'combinatoria')
    text.push([...b.querySelectorAll('.matrix .on')].map((x) => x.innerText).join(', '))
  if (D.t === 'mdc')
    text.push(
      'Restos · ' +
        numbers()
          .map((x) => x % (S.v ?? 2))
          .join(' e '),
    )
  if (D.t === 'trigonometria' || D.t === 'pitagoras')
    text.push(S.reverse ? 'Ângulo superior' : 'Ângulo inicial')
  if (D.t === 'potencias') text.push('Produto · ' + 2 ** (S.k ?? 1))
  if (D.t === 'condicional') text.push(S.even ? 'Somente pares' : 'Seis faces possíveis')
  if (D.t === 'probabilidade' || D.t === 'condicional') text.push('Sorteios · ' + (S.draws || 0))
  if (S.path) text.push([...S.path].map((x) => (x === 'R' ? '→' : '↑')).join(' '))
  for (const x of b.querySelectorAll('input'))
    text.push(x.parentElement.innerText.trim() + ' ' + x.value)
  return (
    [...new Set(text.filter(Boolean))].join(' · ') ||
    b.querySelector('.cap')?.innerText ||
    'Estado inicial'
  )
}
function speakBoard() {
  return [get('board').querySelector('.cap')?.textContent, boardText()].filter(Boolean).join('. ')
}
function upgrade() {
  const board = get('board')
  for (const field of board.querySelectorAll('input[type=number]')) {
    field.title = 'De ' + field.min + ' a ' + field.max
    field.setAttribute(
      'aria-label',
      field.parentElement.innerText.trim() + ', de ' + field.min + ' a ' + field.max,
    )
  }
  const art = board.querySelector('svg.model')
  if (art) {
    const labels = [...art.querySelectorAll('text')].map((t) => t.textContent).join(', ')
    art.removeAttribute('aria-hidden')
    art.setAttribute('role', 'img')
    art.setAttribute(
      'aria-label',
      board.querySelector('.cap').innerText + '. ' + (labels || boardText()),
    )
  }
  for (const b of board.querySelectorAll('button')) {
    const glyph = b.textContent.trim()
    if ((glyph === '−' || glyph === '+') && !b.hasAttribute('aria-label'))
      b.setAttribute('aria-label', glyph === '+' ? 'Aumentar valor' : 'Diminuir valor')
    if (b.closest('.slotKeys') && glyph !== 'Desfazer')
      b.setAttribute(
        'aria-pressed',
        String((S.used || []).includes([...b.parentNode.children].indexOf(b))),
      )
    if (b.closest('.strip2,.matrix,.truthV'))
      b.setAttribute('aria-pressed', String(b.classList.contains('on')))
  }
  if (win || review) return
  let input = get('num'),
    mode = D.t,
    v = null
  if (input) {
    if (mode === 'decimal' || mode === 'extremos') {
      const [a, b, c] = numbers(),
        digits = mode === 'decimal' ? [c, a, b] : [0, b, c]
      if (S.used?.length === 3) v = S.used.map((k) => digits[k]).join('')
    }
    if (mode === 'repeticao-combinatoria' && S.words?.length) v = S.words.length
    if (['combinatoria', 'contagem'].includes(mode) && S.marks?.length) v = S.marks.length
    if (mode === 'caminhos' && S.path?.length) v = S.path.length
    if (mode === 'fila' && S.k != null) v = S.k
    if ((mode === 'igualdade' || mode === 'quadrados-magicos') && S.v != null) v = S.v
    if (mode === 'mdc' && S.v != null) v = S.v
    if (mode === 'sistemas' && S.x != null) v = S.x
    if (mode === 'equacao' && S.probeX != null) v = S.probeX
    if ((mode === 'angulos' || (D.i === 3 && !D.j)) && S.guess) v = S.guess
    if (mode === 'radicais' && S.k) v = S.k
    if (D.quadro) v = board.querySelector('[data-send]')?.dataset.send ?? null
    if (v !== null && String(v) !== String(ans))
      input.insertAdjacentHTML(
        'afterend',
        '<button type="button" class="fromPanel" onclick="useModel(this)" data-v="' +
          esc(v) +
          '">Usar ' +
          esc(v) +
          '</button>',
      )
    if (D.i === 15) input.placeholder = 'Ex. 1;5 ou 4'
    if (D.i === 16) input.placeholder = 'Grau ou indefinido'
    if (D.i === 11 && !D.j) input.placeholder = 'Fração exata'
    if (mode === 'probabilidade' || mode === 'condicional') input.placeholder = 'Ex. 2/5'
  }
}
function useModel(el) {
  const n = get('num')
  ans = n.value = el.dataset.v
  el.remove()
  save()
  repeatQ()
  mobileCheck()
  get('check').focus({ preventScroll: true })
}
function journalRecord() {
  book.notes[game] ??= {}
  const n = book.notes[game],
    tests = n.tests || [],
    last = tests.at(-1)
  if (
    last &&
    last.id === id &&
    last.ans === ans &&
    last.strategy === n.strategy &&
    JSON.stringify(last.S) === JSON.stringify(S)
  ) {
    if (library.open && get('records'))
      announce('Este teste já está guardado. Mude um valor para comparar.')
    else msg('Este teste já está guardado. Mude um valor para comparar.')
    return false
  }
  delete n.pick
  n.tests = [
    ...tests,
    structuredClone({ id, S, ans, evidence: boardText(), strategy: n.strategy }),
  ].slice(-2)
  save()
  if (library.open && get('records')) {
    get('records').innerHTML = snapshots()
    announce('Teste guardado no diário.')
  }
  return true
}
function announce(text) {
  let node = get('journalStatus')
  if (!node) {
    node = document.createElement('span')
    node.id = 'journalStatus'
    node.className = 'saveStatus'
    node.setAttribute('role', 'status')
    get('records').appendChild(node)
  }
  node.innerText = text
}
function reportV(n) {
  const lines = [games[game][0], bridges[game][0]]
  if (n.strategy != null) lines.push('Estratégia escolhida · ' + strategyNames[n.strategy])
  if (n[0]) lines.push('Previsão\n' + n[0])
  for (const [j, x] of (n.tests || []).entries())
    lines.push(
      [
        'Teste ' + letters[j] + ' · ' + data[x.id].q,
        x.strategy != null ? 'Estratégia · ' + strategyNames[x.strategy] : '',
        x.evidence,
        x.ans ? 'Resposta · ' + x.ans : '',
      ]
        .filter(Boolean)
        .join('\n'),
    )
  if (n[1]) lines.push('O que mudei\n' + n[1])
  if (n.pick != null)
    lines.push('Evidência escolhida · ' + ['Teste A', 'Teste B', 'Os dois testes'][n.pick])
  if (n[2]) lines.push('Minha análise e os apoios que usei\n' + n[2])
  if (n.solved)
    lines.push('Decisão · ' + bridges[game][1] + '\nArgumento selecionado · ' + reasons[game][0])
  if (n.final) lines.push('Minha explicação\n' + n.final)
  return lines
}

window.addEventListener('message', (event) => {
  if (event.source !== parent || port || !event.ports[0]) return
  port = event.ports[0]
  const { progress, stored, completed } = event.data
  narracao = event.data.narracao === true
  get('audio').hidden = get('readagain').hidden = !narracao
  if (stored && progress?.done && progress.draft && progress.notes && progress.last) book = progress
  book.retests ??= {}
  for (const k of completed) book.done[k] = true
  port.onmessage = (event) => result(event.data)
  menu()
  // O "Treinar: jogo NN" da correção do simulado do Visionário abre direto no jogo.
  const pedido = event.data.jogo
  if (Number.isInteger(pedido) && pedido >= 1 && pedido <= games.length) resumeGame(pedido - 1)
})
// —— Quadros das rodadas novas. Cada um lê os números da pergunta. ——
const quadros = {
  codigo: ([meio, soma]) => {
    const c = S.c ?? 1,
      u = S.u ?? 1
    return (
      panel(
        'Monte o código',
        row(chip(c), chip(meio), chip(u)) +
          linhas(['Soma', c + meio + u + ' · meta ' + soma], ['Dobro do último', 2 * u]),
        regua('c', 'Primeiro', c, 1, 9) + regua('u', 'Último', u, 0, 9),
      ) + (S.c == null && S.u == null ? '' : oferece('' + c + meio + u))
    )
  },
  virgula: ([m]) =>
    testar(
      'Cada vez 10 leva a vírgula uma casa',
      'Vezes 10',
      0,
      0,
      8,
      (k) =>
        big(milhar(m * 10 ** k)) + linhas(['A vírgula andou', k + (k === 1 ? ' casa' : ' casas')]),
      1,
      false,
    ),
  centenas: () =>
    contaCasas('Quantas escolhas em cada casa?', ['Centena', 'Dezena', 'Unidade'], 10),
  senha: () => contaCasas('Quantas escolhas em cada casa?', ['1ª casa', '2ª casa', '3ª casa'], 10),
  fichasNumero: (todos) => {
    const ds = todos.slice(0, 4),
      used = S.used || [],
      texto = used.map((k) => ds[k]).join('')
    return (
      panel(
        'Monte o número da esquerda para a direita',
        row(
          range(4)
            .map((k) => chip(ds[used[k]] ?? '·'))
            .join(''),
        ) + linhas(used.length < 4 ? 'Toque nos algarismos abaixo.' : ['Termina em', ds[used[3]]]),
        row(
          ds
            .map((d, k) =>
              btn(
                d,
                'edit({used:[...(S.used||[]),' + k + ']})',
                false,
                used.includes(k) || (!used.length && !d) ? 'disabled' : '',
              ),
            )
            .join(''),
          btn('Desfazer', 'edit({used:S.used.slice(0,-1)})', false, used.length ? '' : 'disabled'),
        ),
      ) + (used.length === 4 ? oferece(texto) : '')
    )
  },
  apaga: ([x]) => {
    const fora = S.marks || [],
      fica = [...String(x)].filter((_, k) => !fora.includes(k)).join('')
    return (
      panel(
        'Toque nos algarismos que você quer apagar',
        marcar([...String(x)]) +
          linhas(['Sobra', fica], fora.length === 2 ? '' : 'Apagados · ' + fora.length + ' de 2'),
      ) + (fora.length === 2 ? oferece(fica) : '')
    )
  },
  somaFixa: ([s]) =>
    testar(
      'Dois números com soma ' + s,
      'Primeiro',
      1,
      1,
      s - 1,
      (x) =>
        cols([x, s - x], ['Primeiro', 'Segundo'], 0) +
        big(x + ' × ' + (s - x) + ' = ' + x * (s - x)),
      1,
      (x) => x * (s - x),
    ),
  filaDois: ([a, b]) =>
    testar(
      'Mude o tamanho da fila',
      'Pessoas',
      b,
      b,
      a + b + 4,
      (n) => filaDe(n, [a]) + linhas(['Contando de trás, Helena é a', n - a + 1 + 'ª']),
    ),
  filaVolta: ([n, a]) =>
    testar(
      'Conte a partir do fim da fila',
      'Lugar, de trás',
      1,
      1,
      n,
      (x) => filaDe(n, [n - x + 1, a]) + linhas(['Contando da frente, é o', n - x + 1 + 'º']),
    ),
  filaEntre: ([a, meio]) =>
    testar(
      'Escolha o lugar de Debinha',
      'Lugar',
      a + 1,
      a + 1,
      a + meio + 6,
      (x) => filaDe(x, [a, x]) + linhas(['Pessoas entre os dois', x - a - 1]),
    ),
  paginas: () =>
    testar(
      'Conte as páginas por tamanho',
      'Última página',
      9,
      1,
      200,
      (n) =>
        tabelaDe(
          ['Algarismos', 'Páginas'],
          [9, 90, 101].map((m, k) => [k + 1, Math.max(0, Math.min(m, n - [0, 9, 99][k]))]),
        ),
      1,
      false,
    ),
  saldo: ([deve, fim]) =>
    testar(
      'O saldo anda para a direita',
      'Depósito',
      0,
      0,
      200,
      (x) =>
        retaDe(
          -50,
          200,
          [
            [-deve, 'Antes', pink],
            [Math.min(200, x - deve), milhar(x - deve), teal],
            [fim, 'Meta', gold],
          ],
          50,
        ),
      5,
    ),
  doisIguais: ([a, total]) =>
    testar(
      'Os dois quadrados têm o mesmo número',
      '□',
      5,
      0,
      30,
      (x) =>
        svg(
          fitaPartes([
            [x, x, teal],
            [x, x, teal],
            [a, a, gold],
          ]),
        ) +
        big(x + ' + ' + x + ' + ' + a + ' = ' + (2 * x + a)) +
        linhas(['Meta', total]),
    ),
  balanca: ([n, a, m, b]) =>
    testar(
      'Os dois lados precisam pesar o mesmo',
      'Quilos por caixa',
      1,
      0,
      20,
      (x) =>
        cols([n * x + a, m * x + b], ['Lado A', 'Lado B'], n * x + a >= m * x + b ? 0 : 1) +
        linhas(
          n +
            ' caixas e ' +
            a +
            ' kg de um lado. ' +
            (m === 1 ? '1 caixa' : m + ' caixas') +
            ' e ' +
            b +
            ' kg do outro.',
        ),
    ),
  figuras: ([p, q]) => {
    const t = S.a ?? 1,
      u = S.b ?? 1
    return (
      panel(
        'Ache os dois valores',
        linhas(['△ + □', t + u + ' · meta ' + p], ['△ + △ + □', 2 * t + u + ' · meta ' + q]),
        regua('a', '△', t, 0, 20) + regua('b', '□', u, 0, 20),
      ) + (S.b == null ? '' : oferece(u))
    )
  },
  decimais: ([a, b]) => {
    const partes = (x) => [...x.toFixed(2).replace('.', '')]
    return panel(
      'Cada casa embaixo da casa igual',
      tabelaDe(
        ['kg', 'Inteiros', 'Décimos', 'Centésimos'],
        [a, b].map((x) => [
          milhar(x),
          ...partes(x).map((d, k) => (k === 2 && d === '0' && !S.zero && !win ? '·' : d)),
        ]),
      ),
      btn(S.zero ? 'Tirar o zero' : 'Completar com zero', 'edit({zero:!S.zero})', !!S.zero),
    )
  },
  aumento: ([p, t]) =>
    testar(
      'O aumento é uma parte do preço',
      'Porcentagem',
      0,
      0,
      100,
      (x) =>
        svg(
          fitaPartes([
            [p, 'R$ ' + p, blue],
            [(p * x) / 100, x ? '+ ' + milhar((p * x) / 100) : '', gold],
          ]),
        ) +
        linhas([x + '% de ' + p, milhar((p * x) / 100)], ['Preço novo', fecha(p + (p * t) / 100)]),
      5,
      false,
    ),
  cemAlunos: ([a, b]) =>
    testar(
      'Pense em 100 alunos',
      'Agora',
      a,
      0,
      100,
      (x) =>
        matrix(
          20,
          100,
          (k) => '<span>' + (k < Math.min(a, x) ? '●' : k < x ? '◆' : '·') + '</span>',
          15,
        ) + linhas('● antes · ' + a + ' em cada 100', '◆ a mais · ' + Math.max(0, x - a)),
      1,
      (x) => (x === b ? x - a : x - a),
    ),
  crescimento: ([a, b]) =>
    testar(
      'Aumente o grupo de ' + a,
      'Aumento (%)',
      0,
      0,
      150,
      (x) => cols([a, a + (a * x) / 100, b], ['Antes', '+ ' + x + '%', 'Agora'], 1),
      5,
    ),
  magico: () => {
    const g = D.grade,
      q = S.q || {},
      v = (k) => g[k] || q[k] || 0,
      soma = (...ks) => (ks.every((k) => v(k)) ? sum(ks.map(v)) : '…'),
      k = S.sel ?? g.findIndex((x) => !x)
    return (
      panel(
        D.alvo ? 'Cada linha soma ' + D.alvo : 'As linhas somam todas o mesmo',
        matrix(
          4,
          16,
          (h) => {
            const x = h % 4,
              y = Math.floor(h / 4),
              c = y * 3 + x
            if (x < 3 && y < 3)
              return g[c]
                ? '<span>' + g[c] + '</span>'
                : btn(
                    v(c) || '·',
                    'edit({sel:' + c + '})',
                    c === k,
                    'aria-label="Casa ' + (c + 1) + '"',
                  )
            return (
              '<small>' +
              (x < 3 ? soma(x, x + 3, x + 6) : y < 3 ? soma(3 * y, 3 * y + 1, 3 * y + 2) : '') +
              '</small>'
            )
          },
          48,
        ) + linhas('Diagonais · ' + soma(0, 4, 8) + ' e ' + soma(2, 4, 6)),
        regua('casa', 'Casa escolhida', v(k), 0, 40)
          .replaceAll('edit({casa:', 'poeCasa({casa:')
          .replaceAll('nativeInput({casa:', 'poeCasa({casa:'),
      ) + (q[k] ? oferece(q[k]) : '')
    )
  },
  partesProduto: ([a, b]) => partesDoProduto(a, b),
  ingressos: ([p, n]) =>
    testar(
      'Separe os ' + n + ' ingressos em dois grupos',
      'Primeiro grupo',
      1,
      1,
      n - 1,
      (x) =>
        svg(
          fitaPartes([
            [x, x, teal],
            [n - x, n - x, blue],
          ]),
        ) +
        linhas(
          [x + ' × ' + emReais(p), emReais(x * p)],
          [n - x + ' × ' + emReais(p), emReais((n - x) * p)],
        ),
      1,
      false,
    ),
  foto: ([w, h]) =>
    testar(
      'Conte os pontos da foto',
      'Linhas de ' + milhar(w),
      1000,
      1000,
      1100,
      (x) =>
        svg(
          box(200 - (w / h) * 65, 20, (w / h) * 130, 130, blue) +
            txt(200, 172, milhar(w) + ' por ' + milhar(x)),
        ) + big(milhar(w * x)),
      20,
      false,
    ),
  areasProduto: ([a, b]) => {
    const m = b > 10 ? a : b
    return testar(
      'A figura tem quatro partes',
      'x',
      5,
      1,
      9,
      (x) => {
        const u = 170 / (x + Math.max(a, m)),
          w = x * u
        return (
          svg(
            box(110, 6, w, w, blue) +
              box(110 + w, 6, a * u, w, gold) +
              box(110, 6 + w, w, m * u, gold) +
              box(110 + w, 6 + w, a * u, m * u, teal) +
              txt(110 + w / 2, 10 + w / 2, 'x²') +
              txt(110 + w + (a * u) / 2, 10 + w / 2, a + 'x') +
              txt(110 + w / 2, 10 + w + (m * u) / 2, m + 'x') +
              txt(110 + w + (a * u) / 2, 10 + w + (m * u) / 2, a * m),
          ) +
          linhas(
            'Com x = ' +
              x +
              ': ' +
              x * x +
              ' + ' +
              a * x +
              ' + ' +
              m * x +
              ' + ' +
              a * m +
              ' = ' +
              (x + a) * (x + m),
          )
        )
      },
      1,
      false,
    )
  },
  blocosPorcento: ([t, p]) => {
    const tipos = [50, 25, 10, 5, 1],
      n = S.casas || tipos.map(() => 0),
      total = sum(n.map((q, i) => q * tipos[i]))
    S.casas = n
    return panel(
      'Junte partes até ' + t + '%',
      tabelaDe(
        ['Parte', 'Vale', 'Quantas'],
        tipos.map((q, i) => [q + '%', milhar((p * q) / 100), n[i]]),
      ) + linhas(['Você juntou', total + '%']),
      row(
        tipos.map((q, i) => btn('+ ' + q + '%', 'mudaCasa(' + i + ',1)')).join(''),
        btn('Limpar', 'edit({casas:null})'),
      ),
    )
  },
  precoAntes: ([d, p]) =>
    testar(
      'Teste o preço antigo',
      'Preço antes',
      p,
      p,
      500,
      (x) =>
        svg(
          fitaPartes([
            [x - (x * d) / 100, 'paga ' + milhar(x - (x * d) / 100), teal],
            [(x * d) / 100, d + '%', gold],
          ]),
        ) + linhas(['Meta depois do desconto', p]),
      10,
    ),
  sobeDesce: ([v, a, b]) => {
    const k = S.k ?? 0,
      alto = v + (v * a) / 100
    return panel(
      'O valor em cada momento',
      cols(
        [v, ...(k ? [alto] : []), ...(k > 1 && win ? [alto - (alto * b) / 100] : [])],
        ['Começo', 'Subiu', 'Caiu'],
        k,
      ) +
        linhas(
          k === 0
            ? '100% · ' + v
            : k === 1
              ? a + '% de ' + v + ' · ' + (v * a) / 100
              : b + '% de ' + alto + ' · ' + fecha((alto * b) / 100),
        ),
      toggleRow('k', ['Começo', 'Subiu ' + a + '%', 'Caiu ' + b + '%'], k),
    )
  },
  voltas24: ([h, n]) =>
    testar(
      'Tire os dias inteiros',
      'Dias',
      0,
      0,
      Math.ceil(n / 24),
      (d) =>
        big(n + ' − ' + d + ' × 24 = ' + milhar(n - 24 * d)) +
        linhas(
          n - 24 * d < 0
            ? 'Passou das ' + n + ' horas.'
            : n - 24 * d > 23
              ? 'Ainda cabe um dia inteiro.'
              : 'Depois de ' +
                d +
                ' dias, são ' +
                h +
                ' horas de novo. Faltam ' +
                (n - 24 * d) +
                ' horas.',
        ),
      1,
      false,
    ),
  restoDuplo: ([a, r, b]) =>
    testar(
      'Teste números que deixam resto ' + r + ' por ' + a,
      'Grupos de ' + a,
      0,
      0,
      20,
      (k) =>
        big(k + ' × ' + a + ' + ' + r + ' = ' + (k * a + r)) +
        linhas(['Grupos de ' + b, Math.floor((k * a + r) / b)], ['Sobra', (k * a + r) % b]),
      1,
      false,
    ),
  restoDe: ([r, d]) =>
    testar(
      'Teste os números perto de 999',
      'Número',
      980,
      900,
      999,
      (n) =>
        big(n + ' = ' + d + ' × ' + Math.floor(n / d) + ' + ' + (n % d)) +
        linhas(['Resto', (n % d) + ' · meta ' + r]),
    ),
  onibus: ([p, c]) =>
    testar(
      'Todos precisam de lugar',
      'Ônibus',
      10,
      1,
      30,
      (n) =>
        cols([n * c, p], ['Lugares', 'Pessoas'], 0) +
        linhas(
          n * c < p ? 'Faltam ' + (p - n * c) + ' lugares.' : 'Sobram ' + (n * c - p) + ' lugares.',
        ),
    ),
  figurinhas: ([t, p]) =>
    testar(
      'A mesma quantidade para cada pessoa',
      'Para cada uma',
      100,
      0,
      Math.ceil(t / p) + 5,
      (x) =>
        big(p + ' × ' + x + ' = ' + milhar(p * x)) +
        linhas(
          p * x > t ? 'Faltam ' + (p * x - t) + ' figurinhas.' : ['Ficam no monte', t - p * x],
        ),
      1,
      (x) => Math.max(0, t - p * x),
    ),
  listaResto: ([a, b, r, d]) =>
    testar(
      'Ande pela lista',
      'Lugar na lista',
      1,
      1,
      50,
      (k) =>
        big(milhar(r + (k - 1) * d)) +
        linhas(
          range(4)
            .map((i) => r + i * d)
            .join(', ') + '…',
          r + (k - 1) * d > b ? 'Este já passou de ' + b + '.' : k + 'º número da lista',
        ),
    ),
  baixar: ([gb, v]) =>
    testar(
      'Quanto já foi baixado?',
      'Segundos',
      0,
      0,
      200,
      (t) =>
        svg(
          fitaPartes([
            [Math.min(gb * 1000, v * t), milhar(v * t) + ' MB', teal],
            [Math.max(0, gb * 1000 - v * t), 'falta', '#d5dbe8'],
          ]),
        ) + linhas(['Arquivo inteiro', milhar(gb * 1000) + ' MB']),
      5,
    ),
  velocidade: ([v]) => {
    const k = S.k ?? 0
    return panel(
      'A mesma velocidade em tempos menores',
      tabelaDe(
        ['Tempo', 'Metros'],
        [
          ['1 hora', milhar(v * 1000)],
          ['1 minuto', k > 0 ? milhar((v * 1000) / 60) : '·'],
          ['1 segundo', k > 1 ? fecha(milhar((v * 1000) / 3600)) : '·'],
        ],
      ),
      toggleRow('k', ['1 hora', '÷ 60', '÷ 60 de novo'], k),
    )
  },
  densidade: ([mil, a]) =>
    testar(
      'Reparta as pessoas pelos ' + a + ' km²',
      'Em cada km²',
      500,
      0,
      5000,
      (x) => cols([x * a, mil * 1000], ['Com ' + milhar(x), 'População'], 0),
      500,
    ),
  virgulaPeq: ([x, m]) =>
    testar(
      'Leve a vírgula até o ' + m,
      'Casas para a direita',
      0,
      0,
      8,
      (k) =>
        big((x * 10 ** k).toLocaleString('pt-BR', { maximumFractionDigits: 8 })) +
        linhas(['A vírgula andou', k + (k === 1 ? ' casa' : ' casas')]),
      1,
      false,
    ),
  partesDe: ([t, a, b]) =>
    testar(
      'Reparta os ' + t + ' alunos em ' + b + ' partes',
      'Partes',
      1,
      0,
      b,
      (x) =>
        svg(fitaPartes(range(b).map((k) => [1, t / b, k < x ? teal : '#d5dbe8']))) +
        linhas([x + '/' + b + ' de ' + t, x === a ? fecha((t / b) * x) : (t / b) * x]),
      1,
      false,
    ),
  tanque: ([a, b, l, c, d]) =>
    testar(
      'Teste o tamanho do tanque',
      'Litros',
      40,
      20,
      200,
      (x) =>
        cols(
          [(a / b) * x + l, (c / d) * x],
          [a + '/' + b + ' do tanque + ' + l, c + '/' + d + ' do tanque'],
          0,
        ),
      20,
    ),
  torneiras: ([a, b]) =>
    testar(
      'Que parte do tanque cada uma enche?',
      'Horas',
      0,
      0,
      6,
      (t) =>
        svg(
          fitaPartes([
            [t / a, '1ª', teal],
            [t / b, '2ª', blue],
            [Math.max(0, 1 - t / a - t / b), 'falta', '#d5dbe8'],
          ]),
        ) +
        linhas(
          t / a + t / b > 1
            ? 'Já transbordou.'
            : ['Tanque cheio', Math.round((t / a + t / b) * 100) + '%'],
        ),
      0.5,
    ),
  mistura: ([l, p, alvo]) =>
    testar(
      'Junte polpa pura',
      'Litros de polpa',
      0,
      0,
      2,
      (x) =>
        svg(
          fitaPartes([
            [(l * p) / 100 + x, 'polpa ' + milhar(Number(((l * p) / 100 + x).toFixed(2))), pink],
            [l - (l * p) / 100, 'resto ' + milhar(l - (l * p) / 100), blue],
          ]),
        ) +
        linhas([
          'Parte de polpa',
          milhar(Number(((((l * p) / 100 + x) / (l + x)) * 100).toFixed(1))) +
            '% · meta ' +
            alvo +
            '%',
        ]),
      0.1,
    ),
  piso: ([w, h]) =>
    testar(
      'A placa precisa caber nos dois lados',
      'Lado da placa',
      20,
      10,
      240,
      (x) =>
        linhas(
          [
            w + ' ÷ ' + x,
            milhar(Math.floor(w / x)) +
              (w % x ? ' placas, sobram ' + (w % x) + ' cm' : ' placas, sem sobra'),
          ],
          [
            h + ' ÷ ' + x,
            milhar(Math.floor(h / x)) +
              (h % x ? ' placas, sobram ' + (h % x) + ' cm' : ' placas, sem sobra'),
          ],
        ),
      10,
    ),
  placas: ([w, h, q]) =>
    testar(
      'Ponha uma fileira de cada vez',
      'Fileiras',
      0,
      0,
      h / q,
      (n) =>
        svg(
          range(h / q)
            .map((y) =>
              range(w / q)
                .map((x) =>
                  box(
                    80 + (x * 236) / (w / q),
                    8 + (y * 172) / (h / q),
                    232 / (w / q),
                    168 / (h / q),
                    y < n ? teal : '#e3e8f2',
                  ),
                )
                .join(''),
            )
            .join(''),
        ) + linhas(w + ' cm de comprimento e ' + h + ' cm de largura'),
      1,
      false,
    ),
  mdcmmc: ([g, p]) => {
    const a = S.a ?? g,
      b = S.b ?? g,
      d = mdc(a, b)
    return (
      panel(
        'Ache dois números que servem',
        linhas(
          ['mdc', d + ' · meta ' + g],
          ['Produto', a * b + ' · meta ' + p],
          ['mmc', a * b === p && d === g ? (a * b) / d : '·'],
        ),
        regua('a', 'Um número', a, g, 120, g) + regua('b', 'Outro número', b, g, 120, g),
      ) + (a * b === p && d === g ? oferece((a * b) / d) : '')
    )
  },
  cardapio: () =>
    contaCasas('Quantas escolhas em cada parte?', ['Entrada', 'Prato', 'Sobremesa'], 12),
  placaCarro: () =>
    contaCasas('Quantas escolhas em cada lugar?', ['1ª letra', '2ª letra', 'Algarismo'], 26),
  estradas: ([a, b, c]) => {
    const k = S.k ?? 0,
      feixe = (x, y, n, cor, h) =>
        range(n)
          .map(
            (i) =>
              '<path d="M' +
              x +
              ' 80Q' +
              (x + y) / 2 +
              ' ' +
              (80 + (i - (n - 1) / 2) * h) +
              ' ' +
              y +
              ' 80" fill="none" stroke="' +
              cor +
              '" stroke-width="4"/>',
          )
          .join('')
    return panel(
      'Olhe os dois tipos de viagem',
      svg(
        feixe(50, 200, a, k === 0 ? teal : '#d5dbe8', 34) +
          feixe(200, 350, b, k === 0 ? teal : '#d5dbe8', 34) +
          range(c)
            .map(
              (i) =>
                '<path d="M50 80Q200 ' +
                (230 + i * 34) +
                ' 350 80" fill="none" stroke="' +
                (k ? pink : '#d5dbe8') +
                '" stroke-width="4"/>',
            )
            .join('') +
          [50, 200, 350].map((x, i) => point(x, 80, 13, blue) + txt(x, 58, 'ABC'[i])).join(''),
      ) + linhas(k ? ['Sem passar por B', c + ' estradas'] : ['Passando por B', a + ' × ' + b]),
      toggleRow('k', ['Por B', 'Direto'], k),
    )
  },
  bandeira: () => {
    const cor = [teal, blue, gold, pink],
      v = range(3).map((i) => S['f' + i] ?? i % 2)
    return panel(
      'Pinte e veja se pode',
      svg(v.map((k, i) => box(120, 16 + i * 52, 160, 50, cor[k])).join('')) +
        linhas(
          v[0] === v[1] || v[1] === v[2]
            ? 'Não pode: há faixas vizinhas iguais.'
            : 'Pode: nenhuma vizinha é igual.',
        ),
      row(
        range(3)
          .map((i) =>
            btn('Trocar a ' + (i + 1) + 'ª', 'edit({f' + i + ':' + ((v[i] + 1) % 4) + '})'),
          )
          .join(''),
      ),
    )
  },
  turma: ([n]) =>
    testar(
      'Ligue cada ponto a todos os outros',
      'Pontos já ligados',
      0,
      0,
      n,
      (k) =>
        rodaDe(n, k) +
        linhas(
          k
            ? ['O último ponto fez', n - k + (n - k === 1 ? ' ligação nova' : ' ligações novas')]
            : 'Cada linha liga dois pontos.',
        ),
      1,
      false,
    ),
  apertos: ([m]) =>
    testar(
      'Mude o número de pessoas',
      'Pessoas',
      3,
      2,
      12,
      (n) => rodaDe(n, n) + linhas(['Apertos', (n * (n - 1)) / 2 + ' · meta ' + m]),
    ),
  palavras: () => {
    const casas = S.marks || [],
      monta = (resto) => {
        let r = 0
        return range(4)
          .map((k) => (casas.includes(k) ? 'A' : resto[r++]))
          .join('')
      }
    return panel(
      'Marque as duas casas dos A',
      marcar(['1ª', '2ª', '3ª', '4ª']) +
        linhas(
          casas.length === 2
            ? ['Palavras com esses A', monta('BC') + ' e ' + monta('CB')]
            : 'Marcadas · ' + casas.length + ' de 2',
        ),
    )
  },
  andar: (n) => {
    const [ax, ay, bx, by] = D.pontos ?? n,
      x = S.px ?? ax,
      y = S.py ?? ay,
      lo = D.eixo ?? 0,
      hi = D.eixo ? -D.eixo : 7,
      vai = (dx, dy) =>
        'edit({px:' +
        Math.min(hi, Math.max(lo, x + dx)) +
        ',py:' +
        Math.min(hi, Math.max(lo, y + dy)) +
        ',anda:' +
        ((S.anda || 0) + 1) +
        '})'
    return panel(
      'Ande com o ponto',
      gradeDe(
        lo,
        hi,
        (X, Y) =>
          (by == null ? '' : point(X(bx), Y(by), 7, gold)) +
          point(X(ax), Y(ay), 7, '#aab9d6') +
          point(X(x), Y(y), 7, pink),
      ) + linhas(['Passos dados', S.anda || 0]),
      row(
        btn('←', vai(-1, 0), false, 'aria-label="Esquerda"'),
        btn('→', vai(1, 0), false, 'aria-label="Direita"'),
        btn('↑', vai(0, 1), false, 'aria-label="Para cima"'),
        btn('↓', vai(0, -1), false, 'aria-label="Para baixo"'),
      ),
    )
  },
  caminhos: ([, , w]) =>
    testar(
      'Escolha onde o caminho sobe',
      'Sobe em x =',
      0,
      0,
      w,
      (k) =>
        gradeDe(
          0,
          4,
          (X, Y) =>
            [
              [0, 0, k, 0],
              [k, 0, k, 1],
              [k, 1, w, 1],
            ]
              .map((s) => line(X(s[0]), Y(s[1]), X(s[2]), Y(s[3]), pink, 5))
              .join('') +
            point(X(0), Y(0), 7, blue) +
            point(X(w), Y(1), 7, teal),
        ) + linhas(['Passos', w + 1]),
      1,
      false,
    ),
  espelhoXY: ([a, b]) => {
    const k = S.k ?? 0,
      [x, y] = k === 1 ? [a, -b] : k === 2 ? [-a, b] : [a, b]
    return panel(
      'Escolha o espelho',
      gradeDe(
        -6,
        6,
        (X, Y) =>
          (k
            ? line(
                X(k === 1 ? -6 : 0),
                Y(k === 1 ? 0 : -6),
                X(k === 1 ? 6 : 0),
                Y(k === 1 ? 0 : 6),
                gold,
                5,
              )
            : '') +
          point(X(a), Y(b), 7, blue) +
          point(X(x), Y(y), 7, pink),
      ),
      toggleRow('k', ['Sem espelho', 'Eixo x', 'Eixo y'], k),
    )
  },
  giro: ([a, b]) =>
    testar(
      'Gire o ponto em volta da origem',
      'Graus',
      0,
      0,
      270,
      (g) => {
        const r = (g * Math.PI) / 180,
          x = a * Math.cos(r) - b * Math.sin(r),
          y = a * Math.sin(r) + b * Math.cos(r)
        return gradeDe(
          -6,
          6,
          (X, Y) =>
            line(X(0), Y(0), X(a), Y(b), '#aab9d6', 3) +
            line(X(0), Y(0), X(x), Y(y), pink, 3) +
            point(X(a), Y(b), 6, blue) +
            point(X(x), Y(y), 7, pink),
        )
      },
      45,
      false,
    ),
  amplia: ([a, b]) =>
    testar(
      'Cada distância até a origem é multiplicada',
      'Vezes',
      1,
      1,
      3,
      (k) =>
        gradeDe(
          0,
          15,
          (X, Y) =>
            line(X(0), Y(0), X(a * k), Y(b * k), '#aab9d6', 3) +
            point(X(a), Y(b), 6, blue) +
            point(X(a * k), Y(b * k), 7, pink) +
            txt(X(a) + 26, Y(b), '(' + a + ', ' + b + ')'),
        ),
      1,
      false,
    ),
  vennFalta: ([t, a, b]) =>
    testar(
      'Quantas usam os dois?',
      'Nos dois',
      0,
      0,
      Math.min(a, b),
      (x) =>
        doisGrupos('A · ' + a, 'B · ' + b, a - x, x, b - x) +
        linhas(['Pessoas ao todo', a + b - x + ' · meta ' + t]),
    ),
  vennFora: ([t, a, b, d]) => {
    const k = S.k ?? 0
    return panel(
      'Separe as partes',
      doisGrupos('Leem · ' + a, 'Jogam · ' + b, k ? a - d : '?', d, k ? b - d : '?') +
        linhas(['Turma', t], k ? '' : 'Os ' + d + ' estão nos dois grupos.'),
      toggleRow('k', ['Só o meio', 'Todas as partes'], k),
    )
  },
  vennParte: ([a, b, d, f]) => {
    const v = [a, b, d, f],
      m = S.marks || [],
      dentro = sum(m.map((k) => v[k]))
    return panel(
      'Marque quem lê',
      doisGrupos('Leem', 'Jogam', a, d, b, f) + linhas(['Marcadas', dentro + ' de ' + sum(v)]),
      marcar(['Só leem · ' + a, 'Só jogam · ' + b, 'Os dois · ' + d, 'Nada · ' + f]),
    )
  },
  venn3: ([a, b, c, d]) => {
    const k = S.k ?? 0,
      v = (n) => (k ? n - d : n)
    return panel(
      'Conte cada pessoa uma vez só',
      svg(
        circle(160, 70, 58, blue) +
          circle(240, 70, 58, pink) +
          circle(200, 126, 58, gold) +
          txt(128, 62, v(a)) +
          txt(272, 62, v(b)) +
          txt(200, 164, v(c)) +
          (k ? txt(200, 94, d) : ''),
      ) +
        linhas(
          k
            ? 'Os ' + d + ' do meio saíram de cada clube e ficaram uma vez só.'
            : 'Cada número conta o clube inteiro.',
        ),
      toggleRow('k', ['Clubes inteiros', 'Separar o meio'], k),
    )
  },
  gavetas: ([n, g]) =>
    testar(
      'Dá para todas terem só isso?',
      'No máximo, em cada',
      1,
      1,
      6,
      (x) =>
        cols([x * g, n], ['Cabem', 'Há'], 0) +
        linhas(
          x * g < n
            ? 'Não cabem todos: alguma tem mais que ' + x + '.'
            : 'Cabem todos com até ' + x + ' em cada.',
        ),
    ),
  gavetasMin: ([g, alvo]) =>
    testar(
      'Espalhe o máximo que der',
      D.nomes?.[0] ?? 'Livros',
      g,
      0,
      20,
      (n) =>
        cols(
          range(g).map((k) => Math.floor(n / g) + (k < n % g ? 1 : 0)),
          range(g).map((k) => D.nomes?.[k + 1] ?? 'Caixa ' + (k + 1)),
          0,
          true,
        ) + linhas([D.nomes ? 'Meta em alguma nota' : 'Meta em alguma caixa', alvo]),
    ),
  parteTodo: ([a, t]) =>
    testar(
      'Teste a porcentagem de ' + t,
      'Porcentagem',
      0,
      0,
      100,
      (x) =>
        svg(
          fitaPartes([
            [x, milhar((x * t) / 100), teal],
            [100 - x, '', '#d5dbe8'],
          ]),
        ) + linhas([x + '% de ' + t, milhar((x * t) / 100) + ' · meta ' + a]),
      5,
    ),
  setor: ([p]) =>
    testar(
      'A volta inteira tem 360°',
      'Graus',
      0,
      0,
      360,
      (g) =>
        svg(setorDe(g)) +
        linhas([
          'Parte do círculo',
          milhar(Number(((g / 360) * 100).toFixed(1))) + '% · meta ' + p + '%',
        ]),
      36,
    ),
  nivelar: (v) =>
    testar(
      'Todos com a mesma nota',
      'Nota igual',
      10,
      0,
      30,
      (x) =>
        cols(
          v,
          v.map((n) => (n === x ? 'igual' : n > x ? 'sobra ' + (n - x) : 'falta ' + (x - n))),
          -1,
          true,
        ) +
        linhas(
          ['Sobra', sum(v.map((n) => Math.max(0, n - x)))],
          ['Falta', sum(v.map((n) => Math.max(0, x - n)))],
        ),
    ),
  pontas: (v) =>
    testar(
      'Tire uma nota de cada ponta',
      'Vezes',
      0,
      0,
      Math.floor(v.length / 2),
      (k) =>
        row(
          v
            .map(
              (n, i) =>
                '<span class="tokenV ' +
                (i < k || i >= v.length - k ? 'dim' : '') +
                '">' +
                n +
                '</span>',
            )
            .join(''),
        ) + linhas(['Ainda na lista', v.length - 2 * k]),
      1,
      false,
    ),
  urna: ([a, b]) => {
    const m = S.marks || []
    return panel(
      'Marque as peças que servem',
      rack([...range(a).map(() => 'A'), ...range(b).map(() => 'B')]) +
        linhas(['Marcadas', m.length], ['Todas as peças', a + b]),
    )
  },
  dado: () => {
    const p = S.marks || [],
      s = (S.serve || []).filter((k) => p.includes(k))
    return panel(
      'Um dado de 6 faces',
      linhas('Que faces podem ter saído?') +
        marcar(range(6).map((k) => k + 1)) +
        linhas('Dessas, quais servem?') +
        marcar(
          range(6).map((k) => k + 1),
          'serve',
        ) +
        linhas(['Servem', s.length], ['Podem ter saído', p.length]),
    )
  },
  doisDados: ([, , soma]) =>
    testar(
      'Os pares com a mesma soma',
      'Soma',
      2,
      2,
      12,
      (x) =>
        matrix(
          6,
          36,
          (h) => {
            const a = (h % 6) + 1,
              b = Math.floor(h / 6) + 1
            return a + b === x ? '<b>' + a + '+' + b + '</b>' : '<span>·</span>'
          },
          34,
        ) +
        linhas(
          [
            'Pares com soma ' + x,
            sum(range(36).map((h) => ((h % 6) + Math.floor(h / 6) + 2 === x ? 1 : 0))),
          ],
          x === soma ? '' : 'A pergunta fala da soma ' + soma + '.',
        ),
      1,
      false,
    ),
  maquina: ([s, alvo]) =>
    testar(
      'Teste um número na máquina',
      'Entra',
      1,
      -10,
      20,
      (x) =>
        row(chip(neg(x)), '→', chip(neg(2 * x)), '→', chip(neg(2 * x + s))) +
        linhas('dobra · depois soma ' + s, [
          'Sai',
          neg(2 * x + s) + (alvo == null ? '' : ' · meta ' + alvo),
        ]),
    ),
  duasMaquinas: ([s]) =>
    testar(
      'O mesmo número nas duas máquinas',
      'Entra',
      1,
      0,
      20,
      (x) =>
        cols([2 * x + s, 2 * (x + s)], ['A', 'B'], 1) +
        linhas(['A', '2 × ' + x + ' + ' + s], ['B', '2 × (' + x + ' + ' + s + ')']),
      1,
      false,
    ),
  tabelaF: () => {
    const [a, b, c] = D.coef,
      f = (x) => a * x * x + b * x + c
    return testar(
      'Troque o x na regra',
      'x',
      D.alvo == null ? 0 : 1,
      -8,
      12,
      (x) =>
        tabelaDe(
          ['x', 'f(x)'],
          [x - 1, x, x + 1].map((v) => [neg(v), v === D.em ? fecha(neg(f(v))) : neg(f(v))]),
        ) + (D.alvo == null ? '' : linhas(['Meta para f(x)', D.alvo])),
      1,
      D.alvo != null,
    )
  },
  faixasAgua: ([p, lim, q, t]) =>
    testar(
      'Encha as duas faixas',
      'm³',
      0,
      0,
      20,
      (x) => {
        const a = Math.min(x, lim),
          b = Math.max(0, x - lim)
        return (
          svg(
            fitaPartes([
              [a, a + ' m³', teal],
              [b, b + ' m³', gold],
              [Math.max(0, 20 - x), '', '#e3e8f2'],
            ]),
          ) +
          linhas(
            ['Até ' + lim, a + ' × ' + p + ' = ' + a * p],
            ['O que passou', b + ' × ' + q + ' = ' + b * q],
            x === t ? ['Conta', fecha(a * p + b * q)] : '',
          )
        )
      },
      1,
      false,
    ),
  impostoParte: ([p, lim, g]) => {
    const k = S.k ?? 0
    return panel(
      'Que parte paga imposto?',
      svg(
        fitaPartes(
          k
            ? [
                [lim, milhar(lim), '#d5dbe8'],
                [g - lim, 'paga · ' + milhar(g - lim), pink],
              ]
            : [[g, milhar(g), blue]],
        ),
      ) +
        linhas(
          k
            ? ['Imposto', p + '% de ' + milhar(g - lim)]
            : 'Separe o que passa de ' + milhar(lim) + '.',
        ),
      toggleRow('k', ['Tudo junto', 'Separar'], k),
    )
  },
  denominador: ([n, a, b]) =>
    testar(
      'Olhe só a parte de baixo',
      'x',
      0,
      -8,
      8,
      (x) =>
        big(a + ' × ' + (x < 0 ? '(' + neg(x) + ')' : x) + ' + ' + b + ' = ' + neg(a * x + b)) +
        linhas(
          a * x + b
            ? [n + ' ÷ ' + neg(a * x + b), neg(Number((n / (a * x + b)).toFixed(2)))]
            : 'Com 0 embaixo, a divisão não existe.',
        ),
    ),
  menorValor: ([d, m]) =>
    testar(
      'Procure o menor resultado',
      'x',
      0,
      -10,
      4,
      (x) =>
        big('(' + neg(x) + ' + ' + d + ')² + ' + m + ' = ' + ((x + d) ** 2 + m)) +
        linhas(['O quadrado vale', (x + d) ** 2]),
      1,
      (x) => (x + d) ** 2 + m,
    ),
  seguidos: ([soma]) =>
    testar(
      'Três números seguidos',
      'O menor',
      1,
      0,
      60,
      (x) =>
        row([x, x + 1, x + 2].map((v) => chip(v)).join('')) +
        linhas(['Soma', 3 * x + 3 + ' · meta ' + soma]),
      1,
      (x) => x + 2,
    ),
  doisLados: () => {
    const [a, b] = D.lados,
      v = (l, x) => Number((l[0] * x + l[1]).toFixed(2))
    return testar(
      'Os dois lados precisam ficar iguais',
      'x',
      0,
      0,
      30,
      (x) =>
        cols([v(a, x), v(b, x)], D.rot, 0) +
        linhas(
          v(a, x) === v(b, x) ? 'Iguais.' : ['Diferença', milhar(Math.abs(v(a, x) - v(b, x)))],
        ),
    )
  },
  rodas: ([n, r]) =>
    testar(
      'Troque motos por carros',
      'Carros',
      0,
      0,
      n,
      (c) =>
        svg(
          fitaPartes([
            [c, c + ' carros', teal],
            [n - c, n - c + ' motos', gold],
          ]),
        ) + linhas(['Rodas', 4 * c + 2 * (n - c) + ' · meta ' + r]),
    ),
  quadruplo: ([s]) =>
    testar(
      'Um vale 4 vezes o outro',
      'O menor',
      1,
      0,
      20,
      (x) =>
        svg(fitaPartes([[x || 0.1, x, gold], ...range(4).map(() => [x || 0.1, x, teal])])) +
        linhas(['Soma', 5 * x + ' · meta ' + s]),
      1,
      (x) => 4 * x,
    ),
  sistema: ([a, b, m, d]) => {
    const x = S.a ?? 1,
      y = S.b ?? 1
    return (
      panel(
        'Os dois juntos',
        linhas(
          [a + 'x + ' + b + 'y', a * x + b * y + ' · meta ' + m],
          ['x − y', neg(x - y) + ' · meta ' + d],
        ),
        regua('a', 'x', x, 0, 12) + regua('b', 'y', y, 0, 12),
      ) + (S.a == null ? '' : oferece(x))
    )
  },
  dobra: ([ini, t]) =>
    testar(
      'A cada hora, o dobro',
      'Horas',
      0,
      0,
      t,
      (h) =>
        cols(
          range(h + 1).map((k) => (k === t && !win ? 0 : ini * 2 ** k)),
          range(h + 1).map((k) => (k === t && !win ? '?' : k + ' h')),
          h,
        ),
      1,
      false,
    ),
  cortaDois: () =>
    testar(
      'Corte um 2 de cima com um de baixo',
      'Pares cortados',
      0,
      0,
      7,
      (k) => {
        const fila = (n) =>
          row(
            range(n)
              .map((i) => '<span class="tokenV ' + (i < k ? 'dim' : '') + '">2</span>')
              .join(''),
          )
        return fila(10) + linhas('dividido por') + fila(7)
      },
      1,
      false,
    ),
  metadeCada: ([passo, ini, t]) =>
    testar(
      'A cada ' + passo + ' horas, metade',
      'Horas',
      0,
      0,
      t,
      (h) =>
        cols(
          range(h / passo + 1).map((k) => (k * passo === t && !win ? 0 : ini / 2 ** k)),
          range(h / passo + 1).map((k) => (k * passo === t && !win ? '?' : k * passo + ' h')),
          h / passo,
        ),
      D.passo ?? 3,
      false,
    ),
  dezes: () =>
    testar(
      'Junte um 2 com um 5: dá 10',
      'Pares',
      1,
      0,
      5,
      (k) =>
        big(
          k > 1
            ? range(k)
                .map(() => '10')
                .join(' × ') +
                ' = ' +
                milhar(10 ** k)
            : milhar(10 ** k),
        ) + linhas(['Algarismos', k + 1]),
      1,
      false,
    ),
  quadradoLado: ([a]) =>
    testar(
      'Teste o lado do quadrado',
      'Lado',
      10,
      1,
      20,
      (x) =>
        svg(box(200 - x * 4, 94 - x * 4, x * 8, x * 8, teal)) +
        big(x + ' × ' + x + ' = ' + x * x) +
        linhas(['Meta', a]),
    ),
  raizFora: ([a, b]) =>
    testar(
      'Escreva ' + a + ' como quadrado vezes ' + b,
      'k',
      1,
      1,
      10,
      (k) => big(k + ' × ' + k + ' × ' + b + ' = ' + k * k * b) + linhas(['Meta', a]),
    ),
  cuboLado: ([v]) =>
    testar(
      'Teste a aresta do cubo',
      'Aresta',
      1,
      1,
      10,
      (x) => big(x + ' × ' + x + ' × ' + x + ' = ' + milhar(x ** 3)) + linhas(['Meta', v]),
    ),
  duasRaizes: ([a, b]) => {
    const k = S.k ?? 0,
      q = (x, n, cor) =>
        box(x, 150 - n * 20, n * 20, n * 20, cor) + txt(x + n * 10, 170, 'lado ' + milhar(n))
    return panel(
      'Lados de quadrados',
      svg(
        k
          ? q(150, Math.sqrt(a + b), pink)
          : q(100, Math.sqrt(a), teal) + q(100 + Math.sqrt(a) * 20 + 30, Math.sqrt(b), blue),
      ) +
        linhas(
          k
            ? 'Área ' + (a + b) + ' num quadrado só'
            : 'Áreas ' + a + ' e ' + b + ', em dois quadrados',
        ),
      toggleRow('k', ['Separados', 'Juntos'], k),
    )
  },
  expFracao: ([b, n, r]) => {
    const k = S.k ?? 0,
      raiz = Math.round(b ** (1 / r))
    return panel(
      'O ' + r + ' de baixo é raiz, o ' + n + ' de cima é potência',
      linhas(
        ['Raiz ' + (r === 3 ? 'cúbica' : 'quadrada') + ' de ' + b, k ? raiz : '·'],
        ['Elevado a ' + n, k > 1 ? fecha(raiz ** n) : '·'],
        k ? raiz + ' × '.concat(raiz).repeat(r - 1) + ' = ' + b : '',
      ),
      toggleRow('k', ['Começo', 'Raiz', 'Potência'], k),
    )
  },
  conjugado: ([a, b]) => {
    const k = S.k ?? 0
    return panel(
      'Cada parte vezes cada parte',
      tabelaDe(
        ['×', '√' + a, '− ' + b],
        [
          ['√' + a, a, k ? '<s>− ' + b + '√' + a + '</s>' : '− ' + b + '√' + a],
          ['+ ' + b, k ? '<s>' + b + '√' + a + '</s>' : b + '√' + a, '− ' + b * b],
        ],
      ) + linhas(k ? 'Sobraram ' + a + ' e − ' + b * b + '.' : 'Duas partes são opostas.'),
      btn(k ? 'Desfazer' : 'Cortar as opostas', 'edit({k:' + (k ? 0 : 1) + '})', !!k),
    )
  },
  acheK: ([b, x]) =>
    testar(
      'Troque o x por ' + x,
      'k',
      0,
      0,
      20,
      (k) =>
        big(x + '² − ' + b + ' × ' + x + ' + ' + k + ' = ' + neg(x * x - b * x + k)) +
        linhas(['Meta', 0]),
    ),
  gruposRazao: ([a, b, t]) =>
    testar(
      'Junte grupos de ' + a + ' claras e ' + b + ' escuras',
      'Grupos',
      1,
      0,
      12,
      (k) =>
        svg(
          fitaPartes([
            [a * k || 0.1, a * k + ' claras', gold],
            [b * k || 0.1, b * k + ' escuras', blue],
          ]),
        ) + linhas(['Peças ao todo', (a + b) * k + ' · meta ' + t]),
      1,
      (k) => a * k,
    ),
  inversa: ([n, h, m]) =>
    testar(
      'O trabalho todo é o mesmo',
      'Horas',
      1,
      0,
      12,
      (x) => cols([m * x, n * h], [m + ' × ' + milhar(x), n + ' × ' + h], 0),
      0.5,
    ),
  trocaUnidade: ([, e, c]) => {
    const k = S.k ?? 0,
      v = [c * e, (c * e) / 100, (c * e) / 100000],
      nomes = D.unidades,
      fim = nomes.length - 1
    return panel(
      'Passe de centímetros para ' + nomes[fim],
      tabelaDe(
        ['Unidade', 'Medida'],
        nomes.map((n, i) => [n, i <= k ? (i === fim ? fecha(milhar(v[i])) : milhar(v[i])) : '·']),
      ),
      toggleRow('k', nomes, k),
    )
  },
  areaAmplia: ([z]) =>
    testar(
      'Quantas figuras de antes cabem na nova?',
      'Vezes',
      1,
      1,
      5,
      (k) =>
        svg(
          range(k)
            .map((y) =>
              range(k)
                .map((x) =>
                  box(
                    200 - k * 16 + x * 32,
                    94 - k * 16 + y * 32,
                    30,
                    30,
                    x || y ? '#b4c9ea' : teal,
                  ),
                )
                .join(''),
            )
            .join(''),
        ) +
        linhas(
          ['Lado', k + (k > 1 ? ' vezes' : ' vez')],
          k === z
            ? ['Área', fecha(k * k + ' vezes')]
            : ['Área', k * k + (k > 1 ? ' vezes' : ' vez')],
        ),
      1,
      false,
    ),
  volumeEscala: ([, e, v]) => {
    const m = S.marks || []
    return panel(
      'As três medidas crescem ' + e + ' vezes',
      big([v, ...m.map(() => e)].join(' × ')) +
        linhas(
          ['Medidas já ampliadas', m.length + ' de 3'],
          m.length === 3 ? ['Volume', fecha(milhar(v * e ** 3))] : '',
        ),
      marcar(['Comprimento', 'Largura', 'Altura']),
    )
  },
  palitos: (n) => {
    const pede = D.meta ?? null,
      alvo = pede ? null : n[3]
    return testar(
      'Ponha mais um quadrado na fila',
      'Quadrados',
      1,
      1,
      22,
      (k) => {
        const w = Math.min(34, 340 / k),
          x0 = 200 - (w * k) / 2
        return (
          svg(
            range(k + 1)
              .map((i) => line(x0 + i * w, 70, x0 + i * w, 70 + w, pink, 3))
              .join('') +
              range(k)
                .map(
                  (i) =>
                    line(x0 + i * w, 70, x0 + (i + 1) * w, 70, pink, 3) +
                    line(x0 + i * w, 70 + w, x0 + (i + 1) * w, 70 + w, pink, 3),
                )
                .join(''),
          ) +
          linhas([
            'Palitos',
            k === alvo ? fecha(3 * k + 1) : 3 * k + 1 + (pede ? ' · meta ' + pede : ''),
          ])
        )
      },
      1,
      !!pede,
    )
  },
  triangular: () =>
    testar(
      'Ponha mais uma fileira',
      'Fileiras',
      1,
      1,
      D.meta,
      (n) =>
        svg(
          range(n)
            .map((y) =>
              range(y + 1)
                .map((x) =>
                  point(200 + (x - y / 2) * 20, 16 + y * 20, 7, y === n - 1 ? pink : teal),
                )
                .join(''),
            )
            .join(''),
        ) + linhas(['Bolinhas', n === D.meta ? fecha((n * (n + 1)) / 2) : (n * (n + 1)) / 2]),
      1,
      false,
    ),
  passosPA: ([a, r, n]) =>
    testar(
      'Ande pela sequência',
      'Termo',
      1,
      1,
      n,
      (k) =>
        row(
          range(k)
            .map((i) => chip(i + 1 === n ? fecha(neg(a + i * r)) : neg(a + i * r)))
            .join(''),
        ) + linhas([k + 'º termo', neg(a) + ' + ' + (k - 1) + ' × (' + neg(r) + ')']),
      1,
      false,
    ),
  paDupla: ([p, u, q, v]) => {
    const a = S.a ?? 0,
      r = S.b ?? 1,
      t = (n) => a + (n - 1) * r
    return (
      panel(
        'Ache o começo e a razão',
        linhas(
          [p + 'º termo', neg(t(p)) + ' · meta ' + u],
          [q + 'º termo', neg(t(q)) + ' · meta ' + v],
        ),
        regua('a', '1º termo', a, -10, 20) + regua('b', 'Razão', r, 0, 10),
      ) + (S.a == null && S.b == null ? '' : oferece(a))
    )
  },
  somaPares: ([a, b, , n]) => {
    const r = b - a,
      v = range(n).map((k) => a + k * r)
    return testar(
      'Junte o primeiro com o último',
      'Pares',
      0,
      0,
      n / 2,
      (k) =>
        row(
          v
            .map(
              (x, i) =>
                '<span class="tokenV ' + (i < k || i >= n - k ? '' : 'dim') + '">' + x + '</span>',
            )
            .join(''),
        ) +
        linhas(k ? ['Cada par soma', v[0] + v[n - 1]] : 'Nenhum par ainda.', ['Pares formados', k]),
      1,
      false,
    )
  },
  quadradoImpar: (v) =>
    testar(
      'Cada ímpar cobre mais um L',
      'Ímpares',
      1,
      1,
      12,
      (n) =>
        svg(
          range(n)
            .map((y) =>
              range(n)
                .map((x) =>
                  box(
                    200 - n * 7 + x * 14,
                    8 + y * 14,
                    12,
                    12,
                    Math.max(x, y) === n - 1 ? pink : teal,
                  ),
                )
                .join(''),
            )
            .join(''),
        ) +
        linhas(['Último ímpar', 2 * n - 1 + ' · meta ' + v.at(-1)], ['Figura', n + ' por ' + n]),
      1,
      false,
    ),
  paresRet: (v) =>
    testar(
      'Cada par alarga o retângulo',
      'Pares',
      1,
      1,
      10,
      (n) =>
        svg(
          range(n)
            .map((y) =>
              range(n + 1)
                .map((x) =>
                  box(
                    200 - n * 8 + x * 15,
                    8 + y * 15,
                    13,
                    13,
                    Math.max(x - 1, y) === n - 1 ? pink : teal,
                  ),
                )
                .join(''),
            )
            .join(''),
        ) +
        linhas(['Último par', 2 * n + ' · meta ' + v.at(-1)], ['Figura', n + ' por ' + (n + 1)]),
      1,
      false,
    ),
  imparesMeio: (v) => {
    const k = S.k ?? 0,
      g = (v.at(-1) + 1) / 2,
      p = (v[0] - 1) / 2,
      u = 170 / g
    return panel(
      'Um quadrado sem o canto',
      svg(
        box(115, 8, 170, 170, teal) +
          (k
            ? box(115, 8, p * u, p * u, '#e3e8f2') +
              txt(115 + (p * u) / 2, 12 + (p * u) / 2, p + ' × ' + p)
            : '') +
          txt(320, 96, g + ' × ' + g),
      ) +
        linhas(
          k
            ? 'Saiu a soma de 1 até ' + (v[0] - 2) + '.'
            : 'De 1 até ' + v.at(-1) + ' são ' + g + ' ímpares.',
        ),
      toggleRow('k', ['De 1 até ' + v.at(-1), 'Tirar o que não entra'], k),
    )
  },
  somaAng: () => {
    const P = D.partes
    return testar(
      D.cap ?? 'Os ângulos somam ' + D.alvo + '°',
      D.nome ?? 'x',
      10,
      0,
      90,
      (x) => {
        const m = P.map(([a, b]) => a * x + b)
        return (
          svg(fitaPartes(m.map((v, i) => [Math.max(0.1, v), v + '°', [teal, blue, gold][i]]))) +
          linhas(['Soma', sum(m) + '° · meta ' + D.alvo + '°'])
        )
      },
      D.passo ?? 5,
    )
  },
  terrenoL: ([w, h, a, b]) => {
    const k = S.k ?? 0,
      u = 20
    return panel(
      'Um retângulo sem um canto',
      svg(
        box(120, 20, w * u, h * u, '#e3e8f2') +
          box(120, 20 + b * u, w * u, (h - b) * u, teal) +
          box(120, 20, (w - a) * u, b * u, k ? gold : teal) +
          txt(120 + w * u - (a * u) / 2, 20 + b * u - 14, a + ' por ' + b) +
          txt(120 + (w * u) / 2, 158, w + ' m') +
          txt(100, 84, h + ' m') +
          (k
            ? txt(120 + ((w - a) * u) / 2, 44, w - a + ' por ' + b) +
              txt(120 + (w * u) / 2, 104, w + ' por ' + (h - b))
            : ''),
      ),
      toggleRow('k', ['Inteiro', 'Em duas partes'], k),
    )
  },
  areaPorcento: ([p]) =>
    testar(
      'Os dois lados crescem juntos',
      'Aumento do lado (%)',
      0,
      0,
      50,
      (x) =>
        svg(
          box(130, 24, 110, 110, teal) +
            box(240, 24, 1.1 * x, 110, gold) +
            box(130, 134, 110, 1.1 * x * 0.8, gold) +
            box(240, 134, 1.1 * x, 1.1 * x * 0.8, pink),
        ) +
        linhas(
          x === p
            ? [
                'Área nova',
                '1,' + String(p).padStart(2, '0') + ' × 1,' + String(p).padStart(2, '0'),
              ]
            : ['A área cresce', milhar(2 * x + (x * x) / 100) + '%'],
        ),
      5,
      false,
    ),
  perimetroDobro: ([p]) =>
    testar(
      'Um lado é o dobro do outro',
      'Lado menor',
      3,
      1,
      12,
      (x) =>
        svg(
          box(200 - x * 9, 82 - x * 4.5, x * 18, x * 9, teal) + txt(200, 182, x + ' por ' + 2 * x),
        ) + linhas(['Perímetro', 6 * x + ' · meta ' + p]),
      1,
      false,
    ),
  emVolta: () =>
    testar(
      'Encaixe em volta do ponto',
      'Hexágonos',
      1,
      1,
      4,
      (k) =>
        svg(
          range(Math.min(k, 3))
            .map((i) => {
              const a = (i * 2 * Math.PI) / 3 - Math.PI / 2,
                c = [200 + 46 * Math.cos(a), 94 + 46 * Math.sin(a)]
              return (
                '<polygon points="' +
                range(6)
                  .map(
                    (j) =>
                      c[0] +
                      46 * Math.cos(a + (j * Math.PI) / 3) +
                      ',' +
                      (c[1] + 46 * Math.sin(a + (j * Math.PI) / 3)),
                  )
                  .join(' ') +
                '" fill="' +
                [teal, blue, gold][i] +
                '" stroke="white" stroke-width="2"/>'
              )
            })
            .join('') + point(200, 94, 6, pink),
        ) +
        linhas(
          [k + ' × 120°', k * 120 + '° · meta 360°'],
          k > 3 ? 'Passou da volta: não cabe.' : '',
        ),
    ),
  rodaRola: ([r]) =>
    testar(
      'Role a roda até dar uma volta',
      'Diâmetros andados',
      0,
      0,
      4,
      (k) =>
        svg(
          circle(60 + k * 72, 70, 36, teal) +
            line(60, 110, 340, 110, '#8594ad', 3) +
            range(4)
              .map((i) => txt(96 + i * 72, 134, i + 1))
              .join('') +
            line(60, 110, 60 + 72 * Math.PI, 110, pink, 6),
        ) +
        linhas(['Um diâmetro', 2 * r + ' cm'], 'Uma volta cobre π diâmetros: um pouco mais de 3.'),
      1,
      false,
    ),
  duasPizzas: ([a, b]) => {
    const k = S.k ?? 0
    return panel(
      'Compare as duas pizzas',
      svg(
        circle(150, 92, a * 2, gold) +
          circle(300, 92, b * 2, pink) +
          txt(150, 97, k ? (a * a) / 4 + 'π' : a + ' cm') +
          txt(300, 97, k ? (b * b) / 4 + 'π' : b + ' cm'),
      ),
      toggleRow('k', ['Diâmetros', 'Áreas'], k),
    )
  },
  raioDaArea: ([a]) =>
    testar(
      'Que raio dá essa área?',
      'Raio',
      4,
      1,
      12,
      (r) =>
        svg(circle(200, 92, r * 6.5, teal) + line(200, 92, 200 + r * 6.5, 92, pink, 3)) +
        linhas(['Raio × raio', r * r + ' · meta ' + a]),
      1,
      false,
    ),
  cateto: ([h, a]) =>
    testar(
      'Teste o outro lado',
      D.nome ?? 'Cateto',
      4 * (D.passo ?? 1),
      D.passo ?? 1,
      h,
      (x) => {
        const u = 150 / h
        return (
          svg(
            line(120, 170, 120, 170 - a * u, blue, 5) +
              line(120, 170, 120 + x * u, 170, pink, 5) +
              line(120, 170 - a * u, 120 + x * u, 170, gold, 5) +
              txt(100, 170 - (a * u) / 2, milhar(a)) +
              txt(270, 60, 'lado maior · ' + milhar(h)),
          ) +
          linhas([
            milhar(a) + '² + ' + milhar(x) + '²',
            milhar(Number((a * a + x * x).toFixed(2))) + ' · meta ' + milhar(h * h),
          ])
        )
      },
      D.passo ?? 1,
    ),
  diagonal: ([a, b]) =>
    testar('Teste a diagonal', 'Diagonal', b, 1, 25, (x) => {
      const u = 130 / Math.max(a, b)
      return (
        svg(
          '<rect x="' +
            (200 - b * u) +
            '" y="' +
            (94 - (a * u) / 2) +
            '" width="' +
            2 * b * u * 0.75 +
            '" height="' +
            a * u +
            '" fill="none" stroke="' +
            blue +
            '" stroke-width="4"/>' +
            line(
              200 - b * u,
              94 + (a * u) / 2,
              200 - b * u + 2 * b * u * 0.75,
              94 - (a * u) / 2,
              pink,
              4,
            ),
        ) +
        linhas(
          [x + '²', x * x + ' · meta ' + (a * a + b * b)],
          [a + '² + ' + b + '²', a * a + b * b],
        )
      )
    }),
  abreAngulo: ([a, b, g]) =>
    testar(
      'Abra e feche o ângulo',
      'Ângulo',
      90,
      30,
      150,
      (x) => {
        const r = (x * Math.PI) / 180,
          u = 15,
          c = Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(r))
        return (
          svg(
            line(150, 150, 150 + b * u, 150, blue, 5) +
              line(150, 150, 150 + a * u * Math.cos(r), 150 - a * u * Math.sin(r), teal, 5) +
              line(
                150 + b * u,
                150,
                150 + a * u * Math.cos(r),
                150 - a * u * Math.sin(r),
                pink,
                5,
              ) +
              txt(150 + (b * u) / 2, 172, b) +
              txt(150 + (a * u * Math.cos(r)) / 2 - 16, 150 - (a * u * Math.sin(r)) / 2, a),
          ) +
          linhas(
            x === 90
              ? 'Com 90° vale Pitágoras: ' + a + '² + ' + b + '² = ' + (a * a + b * b)
              : [
                  'Lado rosa',
                  x === g ? fecha(milhar(Number(c.toFixed(2)))) : milhar(Number(c.toFixed(2))),
                ],
          )
        )
      },
      15,
      false,
    ),
  cuboPintado: ([n]) =>
    testar(
      'Cada quadradinho é um cubinho da camada',
      'Camada',
      1,
      1,
      n,
      (z) =>
        matrix(
          n,
          n * n,
          (k) => {
            const x = k % n,
              y = Math.floor(k / n),
              f = [x, y, z - 1]
                .map((v) => (v === 0 || v === n - 1 ? 1 : 0))
                .reduce((p, q) => p + q, 0)
            return '<b>' + f + '</b>'
          },
          34,
        ) +
        linhas(
          'O número diz quantas faces dele têm tinta.',
          z === 1
            ? 'Esta é a camada de cima.'
            : z === n
              ? 'Esta é a camada de baixo.'
              : 'Esta é uma camada do meio.',
        ),
      1,
      false,
    ),
  piscina: ([a, b, h]) =>
    testar(
      'Encha com água',
      'Metros de água',
      0,
      0,
      h,
      (x) =>
        svg(
          box(110, 40, 180, 110, '#e3e8f2') +
            box(110, 150 - (110 * x) / h, 180, (110 * x) / h, blue) +
            txt(200, 172, a + ' m por ' + b + ' m'),
        ) +
        linhas([
          'Volume',
          x === h
            ? a + ' × ' + b + ' × ' + milhar(h)
            : milhar(Number((a * b * x).toFixed(2))) + ' m³',
        ]),
      0.2,
      false,
    ),
  cartas: ([n]) =>
    testar(
      'Empurre a pilha para o lado',
      'Empurrão',
      0,
      0,
      6,
      (k) =>
        svg(
          range(15)
            .map((i) => box(130 + (14 - i) * k * 1.4, 30 + i * 9, 110, 8, i % 2 ? blue : teal))
            .join(''),
        ) + linhas(['Cartas', n], ['Altura da pilha', 'a mesma']),
      1,
      false,
    ),
  dobraCaixa: () => {
    const m = S.marks || [],
      f = (i) => (m.includes(i) ? 2 : 1),
      w = 60 * f(0),
      h = 40 * f(1),
      d = 18 * f(2)
    return panel(
      'Dobre uma medida de cada vez',
      svg(
        '<polygon points="' +
          [
            130,
            170,
            130 + w,
            170,
            130 + w + d,
            170 - d,
            130 + w + d,
            170 - d - h,
            130 + d,
            170 - d - h,
            130,
            170 - h,
          ].join(' ') +
          '" fill="' +
          teal +
          '"/>' +
          line(130, 170 - h, 130 + w, 170 - h, 'white', 2) +
          line(130 + w, 170 - h, 130 + w, 170, 'white', 2) +
          line(130 + w, 170 - h, 130 + w + d, 170 - d - h, 'white', 2),
      ) +
        linhas(
          ['Medidas dobradas', m.length + ' de 3'],
          [
            'Volume',
            m.length === 3 ? fecha('8 vezes') : 2 ** m.length + (m.length ? ' vezes' : ' vez'),
          ],
        ),
      marcar(['Comprimento', 'Altura', 'Fundo']),
    )
  },
  pedra: ([a, b, c]) =>
    testar(
      'A pedra empurra a água para cima',
      'A água sobe',
      0,
      0,
      5,
      (x) =>
        svg(
          box(110, 24, 180, 130, '#e3e8f2') +
            box(110, 94, 180, 60, blue) +
            box(110, 94 - x * 12, 180, x * 12, gold) +
            point(200, 136, x ? 15 : 0, pink) +
            txt(200, 172, a + ' cm por ' + b + ' cm'),
        ) +
        linhas([
          'Água que subiu',
          x === c ? a + ' × ' + b + ' × ' + c : milhar(a * b * x) + ' cm³',
        ]),
      1,
      false,
    ),
  composta: ([a, b, , x]) => {
    const k = S.k ?? 0
    return panel(
      'Primeiro a função de dentro',
      tabelaDe(
        ['Passo', 'Vale'],
        [
          ['Entra', x],
          ['g(' + x + ')', k > 0 ? x + ' × ' + x + ' = ' + x * x : '·'],
          ['f(' + (k > 0 ? x * x : '·') + ')', k > 1 ? a + ' × ' + x * x + ' + ' + b : '·'],
        ],
      ),
      toggleRow('k', ['Entra', 'Passa por g', 'Passa por f'], k),
    )
  },
  semana: () => {
    const nomes = ['seg.', 'ter.', 'qua.', 'qui.', 'sex.', 'sáb.', 'dom.'],
      { inicio, sentido } = D.semana
    return testar(
      sentido < 0 ? 'Volte só os dias que sobram' : 'Ande só os dias que sobram',
      'Dias',
      0,
      0,
      6,
      (k) =>
        row(
          nomes
            .map(
              (n, i) =>
                '<span class="tokenV ' +
                (i === (((inicio + sentido * k) % 7) + 7) % 7 ? '' : 'dim') +
                '">' +
                n +
                '</span>',
            )
            .join(''),
        ) + linhas('A cada 7 dias, volta o mesmo dia da semana.'),
      1,
      false,
    )
  },
  razoesTri: () => {
    const [a, b, h] = D.tri,
      k = S.k ?? 0,
      u = 230 / Math.max(a, b),
      x = 200 + (b * u) / 2,
      y = 178,
      cor = (lado) =>
        [
          ['h', 'a'],
          ['h', 'b'],
          ['a', 'b'],
        ][k].includes(lado)
          ? pink
          : '#8594ad',
      e = 0.62
    return panel(
      'O ângulo está marcado em amarelo',
      svg(
        line(x - b * u, y, x, y, cor('b'), 5) +
          line(x, y, x, y - a * u * e, cor('a'), 5) +
          line(x - b * u, y, x, y - a * u * e, cor('h'), 5) +
          point(x - b * u, y, 9, gold) +
          txt(x + 18, y - (a * u * e) / 2 + 4, a) +
          txt(x - (b * u) / 2, y - 8, D.falta === b ? fecha(b) : b) +
          txt(x - (b * u) / 2 - 16, y - (a * u * e) / 2 - 10, D.falta === h ? fecha(h) : h),
      ) + linhas(['Oposto e hipotenusa', 'Vizinho e hipotenusa', 'Oposto e vizinho'][k]),
      toggleRow('k', ['Seno', 'Cosseno', 'Tangente'], k),
    )
  },
  quaseCem: ([a, b]) =>
    testar(
      'Comece com 100 grupos e tire',
      'Grupos tirados',
      0,
      0,
      5,
      (x) =>
        svg(
          fitaPartes([
            [100 - x, 100 - x + ' grupos de ' + b, teal],
            [x, '', '#d5dbe8'],
          ]),
        ) +
        linhas([100 - x + ' × ' + b, 100 - x === a ? fecha(milhar(a * b)) : milhar((100 - x) * b)]),
      1,
      false,
    ),
  planilhaVezes: ([a, b]) =>
    testar(
      'A célula C2 faz a conta sozinha',
      'B2',
      10,
      0,
      30,
      (x) =>
        tabelaDe(
          ['', 'A', 'B', 'C'],
          [
            ['1', 'Preço', 'Quantidade', 'Total'],
            ['2', a, x, x === b ? fecha(milhar(a * b)) : milhar(a * x)],
          ],
        ) + linhas(['Fórmula em C2', '= A2 * B2']),
      1,
      false,
    ),
  tresCasas: () =>
    contaCasas('Quantas escolhas em cada casa?', ['1ª casa', '2ª casa', '3ª casa'], 5),
  casaDoV: () => {
    const m = [...(S.marks || [])].sort()
    return panel(
      'Marque uma casa para o V',
      marcar(['1ª', '2ª', '3ª']) +
        linhas(
          m.length
            ? [
                'Com o V nela',
                m
                  .map((k) =>
                    range(3)
                      .map((i) => (i === k ? 'V' : 'O'))
                      .join(''),
                  )
                  .join(' · '),
              ]
            : 'As outras casas ficam com os O.',
        ),
    )
  },
  filaFichas: () => {
    const m = S.marks || []
    return panel(
      'Marque as casas das fichas rosas',
      svg(
        range(5)
          .map((k) => circle(60 + 70 * k, 95, 27, m.includes(k) ? pink : blue))
          .join(''),
      ) +
        linhas(m.length === 2 ? 'Esta é uma das filas.' : 'Casas marcadas · ' + m.length + ' de 2'),
      marcar(['1ª', '2ª', '3ª', '4ª', '5ª']),
    )
  },
  doisPontos: ([a, b, c, d]) => {
    const k = S.k ?? 0
    return panel(
      'De A até B em linha reta',
      gradeDe(
        0,
        8,
        (X, Y) =>
          (k ? line(X(a), Y(b), X(c), Y(b), blue, 4) + line(X(c), Y(b), X(c), Y(d), teal, 4) : '') +
          line(X(a), Y(b), X(c), Y(d), pink, 4) +
          point(X(a), Y(b), 6, pink) +
          point(X(c), Y(d), 6, pink) +
          txt(X(a) - 12, Y(b) + 4, 'A') +
          txt(X(c) + 12, Y(d) + 4, 'B'),
      ) + (k ? linhas(['Para a direita', c - a], ['Para cima', d - b]) : ''),
      toggleRow('k', ['Só a distância', 'Com os dois lados'], k),
    )
  },
  outraPonta: ([m, n, a, b]) =>
    testar(
      'Mude o x de B',
      'x de B',
      6,
      0,
      10,
      (x) =>
        gradeDe(
          0,
          10,
          (X, Y) =>
            line(X(a), Y(b), X(x), Y(2 * n - b), blue, 3) +
            point(X(a), Y(b), 6, blue) +
            point(X(x), Y(2 * n - b), 6, blue) +
            point(X(m), Y(n), 7, pink) +
            txt(X(a) - 12, Y(b) + 4, 'A') +
            txt(X(x) + 12, Y(2 * n - b) + 4, 'B') +
            txt(X(m) + 14, Y(n) + 12, 'M'),
        ) + linhas(['Meio entre ' + a + ' e ' + x, milhar((a + x) / 2) + ' · meta ' + m]),
    ),
  diasDoMes: () =>
    testar(
      'Cada pessoa num dia livre',
      'Pessoas',
      20,
      0,
      40,
      (x) =>
        matrix(8, 31, (h) => (h < x ? '<b>' + (h + 1) + '</b>' : '<span>·</span>'), 34) +
        linhas(
          x > 31
            ? 'Os dias acabaram. Alguém repete um dia.'
            : x === 31
              ? 'Todos os dias têm uma pessoa. Ninguém repetiu.'
              : 'Dias livres · ' + (31 - x),
        ),
      1,
      false,
    ),
  turmaIngles: ([n, m]) => {
    const k = S.k ?? 0
    return panel(
      'Só quem estuda inglês',
      matrix(8, n, (h) => (k && h < m ? '<b>E</b>' : '<span>●</span>'), 34) +
        linhas(k ? 'E: também estuda espanhol.' : 'Qualquer um destes pode ser sorteado.'),
      toggleRow('k', ['Quem está no sorteio', 'Quem também faz espanhol'], k),
    )
  },
  filtroSpam: () => {
    const k = S.k ?? 0
    return panel(
      'O que já se sabe da mensagem?',
      tabelaDe(
        ['', 'Marcada', 'Não marcada'],
        [
          ['Spam', 24, k ? '·' : 6],
          ['Não é spam', 6, k ? '·' : 64],
        ],
      ) + linhas(k ? ['Ainda possíveis', '24 + 6'] : ['Ao todo', 100]),
      toggleRow('k', ['As 100 mensagens', 'Só as marcadas'], k),
    )
  },
  programaE: () => {
    const v = S.v ?? 14,
      k = S.k ?? 0
    return panel(
      'Teste cada parte',
      codigoDe(['se idade ≥ 16 e tem convite', 'mostre “entra”']) +
        linhas(
          ['idade ≥ 16', v >= 16 ? 'verdadeira' : 'falsa'],
          ['tem convite', k ? 'verdadeira' : 'falsa'],
        ),
      regua('v', 'Idade', v, 10, 20) + toggleRow('k', ['Sem convite', 'Com convite'], k),
    )
  },
  programaOu: () => {
    const k = S.k ?? 0,
      w = S.w ?? 0
    return panel(
      'Teste cada parte',
      codigoDe(['se chove ou venta', 'feche a janela']) +
        linhas(['chove', k ? 'verdadeira' : 'falsa'], ['venta', w ? 'verdadeira' : 'falsa']),
      toggleRow('k', ['Não chove', 'Chove'], k) + toggleRow('w', ['Não venta', 'Venta'], w),
    )
  },
  fluxoPar: () =>
    testar(
      'Mude o n e siga a cor',
      'n',
      4,
      1,
      12,
      (x) =>
        fluxoDe('n = ' + x, 'n é par?', 'n ÷ 2', '3 × n + 1', x % 2) +
        linhas(['Sai', x === D.alvo ? fecha(3 * x + 1) : x % 2 ? 3 * x + 1 : x / 2]),
      1,
      false,
    ),
  cartoes: () => {
    const k = S.k ?? 0,
      liso = k % 2,
      tri = k < 2
    return panel(
      'Escolha um cartão',
      svg(
        '<defs><pattern id="stripe" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="12" fill="' +
          teal +
          '"/></pattern></defs>' +
          (tri
            ? '<polygon points="200,20 103,166 297,166"'
            : '<rect x="125" y="22" width="150" height="150"') +
          ' fill="' +
          (liso ? '#e3ebf5' : 'url(#stripe)') +
          '" stroke="' +
          blue +
          '" stroke-width="4"/>',
      ) + noteV(D.nota),
      toggleRow(
        'k',
        ['Triângulo listrado', 'Triângulo liso', 'Quadrado listrado', 'Quadrado liso'],
        k,
      ),
    )
  },
  tiraDois: ([n]) =>
    testar(
      'Tire 2 de cada vez',
      'Vezes',
      0,
      0,
      Math.floor(n / 2),
      (k) =>
        row(
          range(n)
            .map(
              (i) =>
                '<span class="tokenV ' +
                (i < 2 * k ? 'dim' : '') +
                '">' +
                (i < 2 * k ? '·' : '●') +
                '</span>',
            )
            .join(''),
        ) + linhas(n - 2 * k > 1 ? 'Ainda dá para tirar 2.' : 'Não dá mais para tirar 2.'),
      1,
      false,
    ),
  apagaSoma: () => {
    const v = S.lista ?? D.ns,
      m = S.marks || [],
      nova = m.length === 2 ? [...v.filter((_, i) => !m.includes(i)), sum(m.map((i) => v[i]))] : v
    return panel(
      'Escolha dois números e troque pela soma',
      marcar(v) +
        linhas(v.length > 1 ? ['Soma de todos agora', fecha(sum(v))] : 'Sobrou um número só.'),
      row(
        btn(
          'Trocar pela soma',
          'edit({lista:[' + nova + '],marks:[]})',
          false,
          m.length === 2 ? '' : 'disabled',
        ),
        btn(
          'Começar de novo',
          'edit({lista:null,marks:[]})',
          false,
          v.length < D.ns.length ? '' : 'disabled',
        ),
      ),
    )
  },
  enquantoTira: ([a, lim, t]) => {
    const v = [a]
    while (v.at(-1) > lim) v.push(v.at(-1) - t)
    const fim = v.length - 1
    return rodaPrograma(
      'Uma volta de cada vez',
      ['n = ' + a, 'enquanto n > ' + lim, 'n = n − ' + t, 'mostre n'],
      v.map((n, i) => [i ? (i === fim ? 3 : 2) : 0, ['n', i === fim ? fecha(n) : n]]),
    )
  },
  programaVolta: ([a, , alvo]) =>
    testar(
      'Teste um número no programa',
      'Entra',
      5,
      0,
      20,
      (x) =>
        codigoDe(['peça x', 'x = x + ' + a, 'x = 2 × x', 'mostre x']) +
        linhas(['Mostra', 2 * (x + a) + ' · meta ' + alvo]),
    ),
  planilhaVolta: ([a, b, alvo]) =>
    testar(
      'Teste um número na célula A2',
      'A2',
      5,
      0,
      30,
      (x) =>
        tabelaDe(
          ['', 'A', 'B'],
          [
            ['1', 'Entra', 'Sai'],
            ['2', x, a * x + b],
          ],
        ) + linhas(['Fórmula em B2', '= ' + a + ' * A2 + ' + b], ['Meta em B2', alvo]),
    ),
  casasProduto: () => {
    const [L, C, P] = D.casas,
      n = L.length * C.length
    return testar(
      'Abra uma casa de cada vez',
      'Casas abertas',
      0,
      0,
      n,
      (k) =>
        tabelaDe(
          ['×', ...C],
          L.map((l, i) => [l, ...C.map((_, j) => (i * C.length + j < k ? P[i][j] : '·'))]),
        ) + noteV(D.nota),
      1,
      false,
    )
  },
  somaDobros: () => {
    const v = range(7).map((k) => k * (k + 1))
    return rodaPrograma(
      'Uma volta de cada vez',
      ['s = 0', 'para k de 1 até 6', 's = s + 2 × k', 'mostre s'],
      v.map((s, k) => [k ? 2 : 0, ['k', k || '·'], ['s', k === 6 ? fecha(s) : s]]),
    )
  },
  dobraTira: () => {
    const v = [3]
    while (v.length < 5) v.push(2 * v.at(-1) - 1)
    return rodaPrograma(
      'Uma volta de cada vez',
      ['n = 3', 'repita 4 vezes', 'n = 2 × n − 1', 'mostre n'],
      v.map((n, k) => [k ? 2 : 0, ['Voltas', k], ['n', k === 4 ? fecha(n) : n]]),
    )
  },
  potenciaQuadrado: () =>
    testar(
      'Compare os dois lados',
      'n',
      0,
      0,
      8,
      (n) =>
        cols([2 ** n, n * n], ['2 elevado a ' + n, n + ' ao quadrado'], 0) +
        linhas(
          2 ** n > n * n
            ? 'Com este n, a frase vale.'
            : 2 ** n === n * n
              ? 'Deu empate. A frase não vale.'
              : 'Com este n, a frase não vale.',
        ),
      1,
      false,
    ),
  voltaCresce: () => {
    const r = (S.k ?? 0) + 1
    return panel(
      'Compare a volta e a área',
      svg(
        range(3)
          .map((k) => circle(200, 95, 28 * (k + 1), k + 1 === r ? pink : '#c9d2e3'))
          .join(''),
      ) + linhas(['Volta', '2 × ' + r + ' × π'], ['Área', r + ' × ' + r + ' × π']),
      toggleRow('k', ['Raio 1', 'Raio 2', 'Raio 3'], r - 1),
    )
  },
  circuloDentro: ([r]) => {
    const k = S.k ?? 0
    return panel(
      'O círculo encosta nos 4 lados',
      svg(
        box(115, 10, 170, 170, '#f7e2b0') +
          circle(200, 95, 84, blue) +
          line(k ? 115 : 200, 95, 285, 95, pink, 4) +
          txt(k ? 200 : 242, 86, k ? 'diâmetro' : r + ' cm'),
      ),
      toggleRow('k', ['Raio', 'Diâmetro'], k),
    )
  },
  arcosNaVolta: ([g]) =>
    testar(
      'Junte arcos iguais',
      'Arcos',
      1,
      1,
      8,
      (k) => svg(setorDe(Math.min(360, g * k))) + linhas(['Graus', g * k + ' · volta inteira 360']),
      1,
      false,
    ),
  sobraQuadrado: ([l]) => {
    const k = S.k ?? 0
    return panel(
      'Cada parte da conta',
      svg(
        box(115, 10, 170, 170, k === 1 ? '#e3e8f2' : gold) +
          (k ? '<circle cx="200" cy="95" r="85" fill="' + (k === 1 ? blue : 'white') + '"/>' : ''),
      ) +
        linhas(
          k
            ? k === 1
              ? ['Círculo', '3,14 × ' + l / 2 + ' × ' + l / 2]
              : ['Sobra', 'quadrado − círculo']
            : ['Quadrado', l + ' × ' + l],
        ),
      toggleRow('k', ['Quadrado', 'Círculo', 'Sobra'], k),
    )
  },
  anguloSobe: ([h, alvo]) =>
    testar(
      'Mude o ângulo',
      'Ângulo',
      60,
      15,
      75,
      (g) => {
        const r = (g * Math.PI) / 180,
          X = 90 + 170 * Math.cos(r),
          Y = 178 - 170 * Math.sin(r)
        return (
          svg(
            line(90, 178, X, 178, blue, 4) +
              line(X, 178, X, Y, pink, 5) +
              line(90, 178, X, Y, gold, 4) +
              txt((90 + X) / 2 - 16, (178 + Y) / 2 - 8, h),
          ) +
          linhas([
            'Cateto rosa',
            g === alvo ? fecha(milhar(h / 2)) : milhar(Number((h * Math.sin(r)).toFixed(1))),
          ])
        )
      },
      15,
      false,
    ),
  sombraPoste: ([g, s]) =>
    testar(
      'Mude a altura do sol',
      'Ângulo',
      30,
      30,
      60,
      (a) => {
        const h = 90 * Math.tan((a * Math.PI) / 180)
        return (
          svg(
            line(60, 178, 340, 178, '#8594ad', 3) +
              line(130, 178, 130, 178 - h, teal, 6) +
              line(130, 178, 220, 178, blue, 6) +
              line(130, 178 - h, 220, 178, gold, 3) +
              txt(178, 168, s + ' m'),
          ) +
          linhas([
            'Poste',
            a === g
              ? fecha(s + ' m')
              : milhar(Number((s * Math.tan((a * Math.PI) / 180)).toFixed(1))) + ' m',
          ])
        )
      },
      15,
      false,
    ),
  losango: ([l, alvo]) =>
    testar(
      'Abra e feche o losango',
      'Ângulo',
      90,
      15,
      90,
      (g) => {
        const r = (g * Math.PI) / 180,
          x = 140 * Math.cos(r),
          y = 140 * Math.sin(r)
        return (
          svg(
            poly([90, 170, 230, 170, 230 + x, 170 - y, 90 + x, 170 - y].join(' '), teal) +
              line(90 + x, 170, 90 + x, 170 - y, pink, 3),
          ) +
          linhas(
            ['Base', l + ' cm'],
            [
              'Altura',
              g === alvo
                ? l + ' × sen ' + g + '°'
                : milhar(Number((l * Math.sin(r)).toFixed(1))) + ' cm',
            ],
          )
        )
      },
      15,
      false,
    ),
  camadasCaixa: ([c, f, q]) => {
    const k = S.k ?? 0
    return panel(
      'Uma camada de cada vez',
      blocks(q, f, k + 1) + linhas(['Cubos por camada', f + ' × ' + q]),
      toggleRow(
        'k',
        range(c).map((i) => (i ? i + 1 + ' camadas' : '1 camada')),
        k,
      ),
    )
  },
  semCantos: () => {
    const k = S.k ?? 0,
      ponta = (v) => v === 0 || v === 2,
      sai = (i) => {
        const x = i % 3,
          y = Math.floor(i / 3) % 3,
          z = Math.floor(i / 9)
        return D.alvo === 1 ? x === 2 && y === 2 && z === 2 : ponta(x) && ponta(y) && ponta(z)
      }
    return panel(
      'Tire e compare',
      blocks(
        3,
        3,
        3,
        range(27).map((i) => (k && sai(i) ? 0 : 1)),
      ) + noteV(k ? D.nota : 'Cada face tem 3 × 3 quadradinhos.'),
      toggleRow('k', ['Cubo inteiro', D.alvo === 1 ? 'Sem um canto' : 'Sem os cantos'], k),
    )
  },
  solidosVistas: () => {
    const k = S.k ?? 0,
      tri = '<polygon points="110,40 55,150 165,150" fill="' + teal + '"/>',
      frente = [tri, box(65, 40, 90, 110, teal), circle(110, 95, 52, teal), tri][k],
      cima =
        k === 3
          ? box(240, 45, 100, 100, gold) +
            line(240, 45, 340, 145, blue, 2) +
            line(340, 45, 240, 145, blue, 2)
          : circle(290, 95, 52, gold) + (k ? '' : point(290, 95, 4, blue))
    return panel(
      'Veja a peça de frente e de cima',
      svg(frente + cima + txt(110, 178, 'De frente') + txt(290, 178, 'De cima')),
      toggleRow('k', ['Cone', 'Cilindro', 'Esfera', 'Pirâmide'], k),
    )
  },
  pecaEmL: () =>
    testar(
      'Cole um cubo de cada vez',
      'Cubos',
      1,
      1,
      4,
      (k) =>
        blocks(3, 2, 1, [1, k > 1 ? 2 : 0, k > 2 ? 3 : 0, k > 3 ? 4 : 0, 0, 0]) +
        linhas(['Faces coladas', 2 * (k - 1)]),
      1,
      false,
    ),
  torresVista: ([a, b, c, d]) => {
    const k = S.k ?? 0,
      h = [a, b, c, d]
    return panel(
      'Quatro torres de cubos',
      k
        ? tabelaDe(
            ['', 'Esquerda', 'Direita'],
            [
              ['Fundo', a, b],
              ['Frente', c, d],
            ],
          ) + noteV('De frente, uma torre pode esconder a de trás.')
        : blocks(
            2,
            2,
            3,
            range(12).map((i) => (h[i % 4] > Math.floor(i / 4) ? (i % 4) + 1 : 0)),
          ) + noteV('No desenho, a frente é o lado esquerdo.'),
      toggleRow('k', ['Desenho', 'Alturas'], k),
    )
  },
  cilindroGlobo: () =>
    testar(
      'Suba do Equador para o polo',
      'Latitude',
      0,
      0,
      75,
      (g) => {
        const c = Math.cos((g * Math.PI) / 180)
        return (
          globoMapa(g) +
          linhas(
            ['Volta no globo', Math.round(100 * c) + '% da volta do Equador'],
            ['Largura no mapa', '100%'],
            D.alvo
              ? [
                  'Esticou',
                  g === D.alvo
                    ? fecha(milhar(Number((1 / c).toFixed(2))) + ' vezes')
                    : milhar(Number((1 / c).toFixed(2))) + (g ? ' vezes' : ' vez'),
                ]
              : '',
          )
        )
      },
      15,
      false,
    ),
  duasTerras: () => {
    const k = S.k ?? 0,
      l = k ? 28 : 104
    return panel(
      'O mesmo par de terras',
      svg(
        box(80, 36, 110, 110, gold) +
          box(290 - l / 2, 91 - l / 2, l, l, teal) +
          txt(135, 170, 'África') +
          txt(290, 170, 'Groenlândia'),
      ) + linhas(k ? 'No globo, cada uma tem o seu tamanho.' : 'No mapa, as duas parecem iguais.'),
      toggleRow('k', ['No mapa', 'No globo'], k),
    )
  },
}
// —— Fim dos quadros das rodadas novas ——
