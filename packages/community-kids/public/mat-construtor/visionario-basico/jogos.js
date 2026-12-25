function initialBoard() {
  return structuredClone(D.lab || {})
}
function firstHint() {
  return guidance()[0]
}
function nextHint() {
  return guidance()[1]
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
  if (input && D.i === 15) input.placeholder = 'Uma raiz ou duas, ex. 1;5'
  if (input && D.i === 16) input.placeholder = 'Grau ou indefinido'
  if (input && D.i === 11 && D.j === 0) input.placeholder = 'Use uma fração exata'
  if (input && [73, 74, 75, 76, 77].includes(D.i)) input.placeholder = 'Ex. 2/5'
}
function responseTip() {
  const why = diagnosis()
  if (why) return why
  if (rounded()) return 'O valor está certo, só que arredondado. Escreva em fração.'
  if (D.i === 15)
    return 'Cada fator pode zerar o produto. Separe raízes diferentes por ponto e vírgula.'
  if (D.i === 16)
    return 'Ignore os termos de coeficiente zero. Se todos forem zero, escreva “indefinido”.'
  if (D.t === 'divisao-euclidiana' && number(ans) === numbers()[0] % 7)
    return 'Você encontrou o resto. Quantos grupos completos foram formados?'
  if (D.t === 'condicional' && number(ans) === 1 / 6)
    return 'O lançamento já é par. Exclua os três resultados ímpares.'
  return ''
}
/** O decimal escrito é a resposta exata arredondada ou cortada? (`errors` guarda quatro casas dela.) */
function rounded() {
  const near = D.errors?.findLast((m) => m.feedback.includes('arredondado'))?.value,
    [, places] = /^-?\d*[.,](\d+)$/.exec(String(ans).trim()) || []
  if (near == null || !places) return false
  if (places.length > 4) return Math.abs(number(ans) - near) < 1e-4
  const k = 10 ** places.length,
    x = Math.trunc(number(ans) * k + 1e-9)
  return x === Math.round(near * k) || x === Math.trunc(near * k + 1e-9)
}
function concisePrompt() {
  return D.lab
    ? {
        12: 'Mova os quadrados sem mudar a quantidade. Qual é a área em cm²?',
        13: 'Compare os lados A. Quanto mede A no segundo retângulo?',
        14: 'Localize o ponto médio de AB. Qual é sua coordenada x?',
        15: 'Quais são as raízes distintas de (x − p)(x − q)? Separe duas raízes com “;”.',
        16: 'Qual é o grau do polinômio? Se ele for nulo, escreva “indefinido”.',
        17: 'É possível dividir n em grupos completos sem sobra?',
        18: 'Qual é a inclinação da reta (Δy/Δx)?',
        19: 'Qual o valor lógico de P ' + (D.transfer ? 'ou' : 'e') + ' Q?',
        20: 'O vermelho é adjacente ao azul. Quanto mede em graus?',
      }[D.i]
    : ''
}
const numbers = () => D.q.match(/\d+(?:,\d+)?/g)?.map((x) => Number(x.replace(',', '.'))) || []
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
            txt(x, v < 0 ? zero + h + 17 : zero - h - 10, fmt(v)) +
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
    tip = 'Área de uma peça = lado × lado. Ao deslocar uma peça, essa medida muda?'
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
    tip = 'Compare a mesma marca nos dois desenhos. O fator multiplica cada comprimento.'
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
    tip = 'O ponto médio fica na média dos valores de x e também dos de y.'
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
                  (k ? 'B' : 'A') +
                  ' · ' +
                  axis +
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
    tip = roots
      ? 'Teste uma entrada que zere um dos fatores.'
      : 'Comece pela maior potência com coeficiente diferente de zero.'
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
    tip = 'Faça grupos de tamanho igual ao divisor e verifique se ficou algum elemento fora.'
    return panel(
      'Agrupe as unidades',
      flex(
        join(Math.floor(n / d), () => '<span class="bundle">' + dots(d) + '</span>') +
          '<span class="leftover">' +
          dots(n % d, 1) +
          '</span>',
      ),
      i === 17
        ? row(num('n', 'n', n, 1, 60), num('divisor', 'Divisor', d, 4, 10))
        : step('divisor', 'Tamanho do grupo', d, 2, 10),
    )
  }
  if (i === 18) {
    const { a, b } = s
    tip =
      'Calcule a diferença vertical entre os dois pontos. Na horizontal, o avanço é de uma unidade.'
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
    tip = 'Os ângulos adjacentes na mesma reta somam 180°. Os correspondentes são iguais.'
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
  tip = prompts[game]
  if (i === 193) return workshop(j)
  if (D.lab || t === 'semelhanca' || t === 'divisibilidade' || (i === 3 && j === 5)) return labs(i)
  if (t === 'decimal' || t === 'extremos') {
    const ds = t === 'decimal' ? [c, a, b] : [0, b, c],
      used = s.used || []
    tip = 'A ordem muda o valor de cada algarismo. A centena vale cem vezes a unidade.'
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

  if (t === 'operacoes' || t === 'multiplicar-decompor') {
    const m = s.m ?? (b > 10 ? 10 : 1)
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
  if (t === 'divisao-euclidiana') {
    return tester(
      'Estime o quociente',
      'Grupos',
      150,
      0,
      250,
      (x) => x + ' × 7 = ' + x * 7 + '<br>Diferença = ' + (a - x * 7),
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
    tip = pair
      ? 'Na tabela, AB e BA representam a mesma dupla. Evite também AA.'
      : 'Cada linha é um símbolo. Marque uma casa por combinação de símbolo e moldura.'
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
    tip = 'Tente manter todos os grupos com no máximo uma peça. Onde ficará a última?'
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
      'Crescimento por bordas ímpares',
      matrix(
        z,
        z * z,
        (h) => '<i class="sqV ' + (h % z === z - 1 || h >= z * (z - 1) ? 'hot' : '') + '"></i>',
        27,
      ) + noteV('Última borda · ' + (2 * z - 1) + ' células'),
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
  tip =
    i === 7 && j === 2
      ? 'A sequência perde seis a cada passagem. Localize 40 e leia a posição.'
      : i === 9 && j === 2
        ? 'Some os dois últimos valores para construir o próximo.'
        : 'Veja se a pergunta pede o valor de um termo ou o total acumulado.'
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
    tip = ratio
      ? 'Ajuste o valor de uma parte. A soma das nove partes é 180°.'
      : i === 3 && j === 3
        ? 'O ângulo externo equivale à soma dos internos não adjacentes.'
        : 'Ajuste a incógnita até fechar a soma dos ângulos internos.'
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
    tip =
      'As diagonais a partir de um vértice dividem o polígono em triângulos. A volta externa total é 360°.'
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
    tip = trap
      ? 'Um trapézio e sua cópia girada formam um paralelogramo com base igual à soma das bases.'
      : 'A área do triângulo é metade da área do retângulo com a mesma base e altura.'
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
    tip = ring
      ? 'A área da região colorida é a área externa menos a interna.'
      : sector
        ? 'O setor ocupa a fração ângulo / 360 da área.'
        : 'Dividir a área por π deixa o quadrado do raio.'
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
            [4, 3, ['4', '3', '5'], 'sen θ = 3 / 5'],
            [8, 6, ['?', '?', '10'], 'oposto = 10 × 0,6'],
            [4, 3, ['b', 'a', 'c'], 'sen² θ + cos² θ = (a² + b²) / c²'],
            [8, 1, ['8', '1', '?'], 'tg θ = 1 / 8'],
            [3, 4, ['?', '0,8', '1'], 'cos² θ = 1 − 0,8²'],
            [3, 4, ['?', '?', '5'], 'adjacente = 5 × 0,6'],
            [4, 3, ['b', 'a', 'c'], 'sen α = a/c · cos β = a/c'],
            [40, 30, ['40', '?', '?'], 'tg θ = altura / 40'],
          ][j]
    const [u, v, labels, rule] = model
    tip =
      'Use o ângulo da esquerda como referência. Identifique o lado oposto e o lado adjacente antes de escolher a razão.'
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
    tip =
      j === 1
        ? 'Na lei dos cossenos, subtraia 2ab cos θ da soma dos quadrados.'
        : 'A altura é o lado inclinado multiplicado pelo seno do ângulo.'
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
  const { i, j, t } = D,
    [a, b, c] = numbers(),
    lab = !!D.lab
  const clues = {
    decimal: [
      'Monte primeiro a centena e depois a dezena. Qual é o peso de cada posição?',
      a + ' centenas valem ' + a * 100 + '. Acrescente as dezenas e as unidades.',
    ],
    extremos: [
      'Teste duas ordens trocando apenas os primeiros algarismos.',
      'Reserve o maior algarismo para a casa de maior valor. Onde fica o zero?',
    ],
    fila: [
      'Marque a posição indicada, começando à esquerda.',
      'Conte só as pessoas antes da posição marcada. A própria pessoa fica de fora.',
    ],
    igualdade: [
      'Ajuste a parcela até as duas barras terem a mesma altura.',
      'Parta de ' + b + ' e retire ' + a + '. O que resta completa a igualdade.',
    ],
    'trocas-posicionais': [
      'Some primeiro as unidades. Separe dezenas inteiras da sobra.',
      'Escreva só o último algarismo da soma de cada coluna e transporte o restante para a próxima.',
    ],
    'quadrados-magicos': [
      'A soma de toda a linha deve coincidir com a meta.',
      'Junte ' + b + ' e ' + c + '. Quanto ainda falta para ' + a + '?',
    ],
    operacoes: [
      'Uma linha do retângulo representa uma caixa.',
      'Some ' + b + ' uma vez por caixa ou multiplique o número de linhas pelo de colunas.',
    ],
    'multiplicar-decompor': [
      'Ajuste a primeira parte para 10. As duas partes precisam cobrir o retângulo inteiro.',
      'Calcule ' + a + ' × 10 e depois ' + a + ' × ' + (b - 10) + '. Some os produtos.',
    ],
    divisibilidade: [
      'Faça grupos com exatamente ' + b + ' unidades.',
      'Conte as unidades que ficaram fora dos grupos. O resto deve ser menor que ' + b + '.',
    ],
    'divisao-euclidiana': [
      'Teste uma quantidade de grupos. Se a diferença for negativa, reduza a estimativa.',
      'Procure o maior inteiro que, multiplicado por 7, ainda cabe em ' + a + '.',
    ],
    calendario: [
      'A cada 7 dias volta a ser segunda-feira. Quantas semanas inteiras cabem em ' +
        daysAhead().toLocaleString('pt-BR') +
        ' dias?',
      'Conte só os dias que sobram depois das semanas inteiras. Hoje é segunda: daqui a 1 dia é terça, daqui a 2 é quarta.',
    ],
    'medidas-unidades': [
      'Cada parte da fita representa um metro. Marque uma parte e leia o valor em centímetros.',
      'Um metro equivale a cem centímetros. Aplique o mesmo fator ao comprimento total.',
    ],
    fracoes: [
      'Marque uma única parte. A fita está dividida em seis partes iguais.',
      'Multiplique o tamanho de uma parte por seis. O resultado deve ser ' + a + ' cm.',
    ],
    mdc: [
      'Ajuste o divisor até que os dois restos sejam zero.',
      'Ainda é possível encontrar um divisor maior que também zere os dois restos?',
    ],
    contagem: [
      'Complete uma linha da tabela antes de passar à próxima.',
      'Cada símbolo pode ser combinado com todas as molduras. Quantas linhas há?',
    ],
    combinatoria: [
      'A dupla AB é a mesma que BA. Marque cada combinação apenas uma vez.',
      'Cada pessoa tem ' +
        (a - 1) +
        ' parceiros possíveis. Ao multiplicar por ' +
        a +
        ', cada dupla aparece duas vezes.',
    ],
    'repeticao-combinatoria': [
      'Mude a posição da letra B e registre cada palavra diferente.',
      'Trocar os dois As de lugar não produz outra palavra. Quais posições B pode ocupar?',
    ],
    caminhos: [
      'Trace uma rota até o alvo. Tente outra ordem de movimentos.',
      'Cada seta conta um passo. Some os passos verticais e horizontais.',
    ],
    coordenadas: [
      'Desloque o ponto três unidades para a direita e observe o eixo x.',
      'A coordenada vertical não muda. Some o avanço ao x inicial.',
    ],
    conjuntos: [
      'Marque só o grupo que usa A. Os demais usam B.',
      'Do total de ' + a + ', retire os ' + b + ' que usam somente A.',
    ],
    gavetas: [
      'Distribua uma peça por caixa antes de repetir uma caixa.',
      'Compare o número de peças com a capacidade total se cada caixa recebesse no máximo uma.',
    ],
    dados: [
      'As três categorias são exclusivas. Cada registro aparece uma única vez.',
      'Some as frequências indicadas pelas três barras, mesmo que duas barras tenham a mesma altura.',
    ],
    probabilidade: [
      'Compare o número de fichas A com o total de fichas.',
      'A fração teórica usa todas as fichas no denominador. A frequência sorteada pode variar.',
    ],
    condicional: [
      'Ative o filtro de pares. Quais faces ainda podem sair?',
      'Use como denominador a quantidade de faces após o filtro. Só uma delas é a face 6.',
    ],
    logica: [
      'Encontre o cartão que violaria a regra.',
      'A regra vai do formato para a estampa. Um quadrado listrado não contradiz a regra.',
    ],
    invariante: [
      'Comece com 12 e depois com 13. Retire duas peças de cada vez.',
      'Compare o resto da divisão por dois antes e depois da operação. Explique por que vale para outros números.',
    ],
    algoritmos: [
      'Ajuste a entrada para ' + b + ' e siga a ordem da máquina.',
      'Primeiro dobre a entrada. Só depois some ' + a + '.',
    ],
    funcional: [
      'Ajuste a entrada x para ' + b + '.',
      'A escrita 3x indica uma multiplicação. Compare a barra da entrada escolhida com as duas seguintes.',
    ],
    funcao: [
      `Compare 2x + ${b} com 3x. As duas expressões dão o mesmo resultado para toda entrada? Teste também x = 0.`,
      'Substitua x por ' + c + '. Multiplique por 2 antes de somar ' + b + '.',
    ],
    equacao: [
      'Desfaça a adição dos dois lados da igualdade.',
      'Depois de retirar ' + b + ' dos dois lados, divida o resultado por ' + a + '.',
    ],
    sistemas: [
      'Escolha dois números com soma ' + a + '. Compare a diferença com ' + b + '.',
      'Some as duas equações. Os termos em y se cancelam e restam duas cópias de x.',
    ],
    potencias: [
      'O expoente conta quantos fatores 2 entram na multiplicação.',
      'A cada aumento de uma unidade no expoente, o valor dobra.',
    ],
    radicais: [
      'Ajuste o lado até obter uma malha com ' + a + ' quadrados.',
      'Busque um número não negativo que, multiplicado por ele mesmo, resulte em ' + a + '.',
    ],
    polinomio: [
      'Troque todos os x pela entrada pedida, inclusive o do termo ao quadrado.',
      'Calcule a potência primeiro. Depois faça a subtração e a adição na ordem em que aparecem.',
    ],
    proporcao: [
      'Compare a quantidade inicial de peças claras com a quantidade desejada.',
      'Aplique o mesmo fator às duas cores. A razão entre as quantidades deve permanecer igual.',
    ],
    semelhanca: [
      'Compare o lado A com o lado A′ na figura ampliada.',
      'Multiplique a medida original pelo fator de escala. Aqui estamos comparando comprimentos.',
    ],
    ciclo: [
      'Comece pelo termo inicial. Cada avanço soma três.',
      'O primeiro termo já está dado. Conte os saltos necessários para chegar ao quarto.',
    ],
    recorrencia: [
      'Uma PA é uma sequência em que somamos sempre o mesmo valor, chamado razão.',
      'Para chegar ao décimo termo, aplique nove vezes a razão ao primeiro termo.',
    ],
    inducao: [
      'Aumente a malha em uma unidade de lado. As novas células formam uma borda em L.',
      'Use o número de ímpares como lado do quadrado. Cada camada acrescenta o próximo ímpar.',
    ],
    angulos: [
      'Complete meia volta com os três ângulos.',
      'Tire da soma de 180° os dois ângulos conhecidos.',
    ],
    area: [
      'Selecione uma linha inteira. Quantos quadrados ela contém?',
      'Multiplique o número de quadrados por linha pela quantidade de linhas.',
    ],
    circulo: [
      'A área do círculo é π vezes o quadrado do raio.',
      'Ao dividir a área por π, resta o produto do raio por ele mesmo.',
    ],
    pitagoras: [
      'Identifique os dois lados que formam o ângulo reto.',
      'Some os quadrados dos catetos. Tire a raiz quadrada para obter o comprimento da hipotenusa.',
    ],
    trigonometria: [
      `Os catetos medem ${a} e ${b}. Calcule a hipotenusa. O que acontece com o seno se todos os lados dobrarem?`,
      'Divida o cateto oposto pela hipotenusa. Você pode escrever a divisão como fração.',
    ],
    espacial: [
      'Calcule a área da base. Cada camada repete essa quantidade de unidades.',
      'Multiplique as duas dimensões da base pela altura. Confira o resultado montando as camadas.',
    ],
    cubos: [
      'Preencha primeiro uma camada. Quantos cubos ela contém?',
      'Conte as camadas na altura e multiplique pelo número de cubos por camada.',
    ],
    analitica3d: [
      'Calcule o quadrado da distância no plano horizontal.',
      'Some os quadrados das três coordenadas antes de tirar a raiz.',
    ],
  }
  if (clues[t]) return clues[t]
  const cases = {
    0: [
      'Procure dois números com soma 13 e produto 36.',
      'Eleve os dois lados ao quadrado. Depois isole x.',
      'Escreva 81 como um produto de fatores 3. Compare o expoente com x + 1.',
    ],
    1: [
      'Conte as arestas de cada base e as que ligam as duas bases.',
      'Calcule a área da base quadrada e multiplique pela altura.',
      'Use a diagonal da base como cateto do triângulo que contém a altura.',
    ],
    2: [
      'Procure o valor de x que faz o denominador valer zero.',
      'Um quadrado real nunca é negativo. Para qual entrada a parte ao quadrado é zero?',
      'Desfaça o último passo da máquina. Depois desfaça a multiplicação.',
    ],
    3: [
      'Complete 180° com os três ângulos.',
      'Ajuste a figura para seis lados e conte os triângulos.',
      'Os dois ângulos da base são iguais. Retire 40° de 180° e divida o restante em duas partes.',
      'Os dois ângulos internos não adjacentes somam o externo.',
      'O ângulo externo completa 180° com o interno. Quantas vezes ele cabe em 360°?',
      'Observe os pares que somam meia volta e os que têm a mesma medida.',
      'A razão tem nove partes. O maior ângulo ocupa quatro delas.',
      'Uma diagonal divide o quadrilátero em dois triângulos. Qual é a soma total dos ângulos?',
    ],
    4: [
      'Conte quantas cópias de x formam os 180°.',
      'Dobre a área e divida pela base para recuperar a altura.',
      'Compare 120° com uma volta de 360° para obter a fração do disco.',
    ],
    5: [
      'Cada lado corresponde a um giro de 24°. Quantos giros completam a volta?',
      'Multiplique a média das bases pela altura.',
      'Subtraia as áreas dos discos. Eleve cada raio ao quadrado antes de subtrair.',
    ],
    6: [
      'Qual é o menor inteiro que satisfaz n ≥ 4?',
      'Compare a área de um quadrado de lado k com a de um de lado k + 1.',
      'Comece com a torre na etapa zero. Faça sete acréscimos de dois blocos.',
    ],
    7: [
      'O primeiro termo é 7. Quantos acréscimos de 4 há até o vigésimo?',
      'Do terceiro ao sétimo termo há quatro intervalos. Divida a variação total por quatro.',
      'A cada salto subtraia seis. Registre a posição em que chegar a 40.',
      'A diferença entre o segundo e o primeiro deve igualar a diferença entre o terceiro e o segundo.',
      'Localize o primeiro múltiplo a partir de 100 e o último até 500. Inclua ambos na contagem.',
      'O termo central é a média dos três. Como recuperar a média a partir da soma?',
      'Há nove intervalos entre o primeiro degrau e o décimo.',
      'Localize o último termo que ainda não supera 100. Avance só mais uma posição.',
    ],
    8: [
      'A pergunta pede o total, incluindo o primeiro degrau.',
      'As cinco unidades iniciais estão na etapa zero.',
      'Multiplique o último termo por três e retire uma unidade a cada passo.',
    ],
    9: [
      'Compare a distância do último dia com o total acumulado nos nove dias.',
      'Parta de 96 e divida por dois a cada passo.',
      'A partir do terceiro termo, some os dois termos imediatamente anteriores.',
    ],
    10: [
      'Compare o cateto oposto com a hipotenusa.',
      'Multiplique o seno pela hipotenusa para recuperar o lado oposto.',
      'Escreva seno e cosseno como razões de lados. Use Pitágoras no numerador.',
      'A tangente divide a subida pela distância horizontal.',
      'Calcule 1 − sen² θ. Ainda falta extrair a raiz positiva.',
      'O chão corresponde ao lado adjacente e a escada à hipotenusa.',
      'O lado oposto a α é o adjacente a β. Compare os denominadores.',
      'Na razão altura sobre distância horizontal, o denominador vale 40.',
    ],
    11: [
      'Use a fração exata entre o cateto oposto e a hipotenusa.',
      'O ângulo de 60° fica entre os lados 5 e 8. Some 5² com 8² e tire 2 · 5 · 8 · cos 60°.',
      'Comece pela altura sobre o lado 14: ela é 9 · sen 30°.',
    ],
    193: [
      'Observe a quantidade indicada em cada uma das quatro peças.',
      'Comece pela peça 2. Tombe uma vez e procure um encaixe que deixe um lado livre.',
      'Compare uma fileira com duas alinhadas atrás dela. Alterne entre frente e topo.',
    ],
  }
  const labs2 = {
    12: 'Conte as células ocupadas. Cada uma vale o quadrado do comprimento do lado.',
    13: 'Multiplique o lado A pelo fator selecionado. A marca B serve para conferir a escala.',
    14: 'Some os dois valores de x e divida por dois. O resultado pode ficar entre dois inteiros.',
    15: 'Iguale cada fator a zero. Escreva as raízes sem repetir as que coincidirem.',
    16: 'Procure o maior expoente com coeficiente diferente de zero. Uma constante não nula tem grau zero.',
    17: 'Se restarem unidades fora dos grupos, a divisão não é exata.',
    18: 'Compare a coordenada vertical de B com a de A. O avanço horizontal é 1.',
    19: D.transfer
      ? 'No “ou” inclusivo só o par falso e falso dá falso.'
      : 'No “e”, um único valor falso já impede que a expressão seja verdadeira.',
    20: 'O vermelho e o azul formam uma linha reta. Subtraia o azul de 180°.',
  }
  let first = cases[i]?.[j] || labs2[i] || tip,
    second = lab ? tip : D.hint?.replace(/^Retome a ideia da missão. /, '')
  if (i === 11)
    second = [
      'O cateto oposto fica em cima e a hipotenusa embaixo. Qual dos dois números é a hipotenusa?',
      'O cosseno de 60° vale 1/2. Faça a conta e tire a raiz quadrada no fim.',
      'O seno de 30° vale 1/2. Ache a altura, multiplique por 14 e divida por 2.',
    ][j]
  if (i === 193)
    second = [
      'Confira se o total coincide com a quantidade de posições nas três camadas.',
      'Na orientação inicial, as peças 1 e 4 são compridas. Experimente girar duas vezes, tombar e girar de novo.',
      'Descreva o que a vista frontal esconde e qual vista revela essa informação.',
    ][j]
  if (!second || second === first) second = prompts[game]
  return [first, second]
}
function diagnosis() {
  const [a, b, c] = numbers(),
    x = number(ans),
    t = D.t
  if (D.lab) {
    if (D.i === 12 && x === S.cells.filter(Boolean).length && S.side !== 1)
      return (
        'Você contou quadrados. Cada um mede ' + S.side + ' cm de lado. Calcule a área de um deles.'
      )
    if (D.i === 14 && x === S.start.x + S.target.x)
      return 'Você somou as coordenadas. Falta encontrar o valor que fica a meio caminho.'
    if (D.i === 15 && S.p === S.q)
      return 'Os dois fatores são iguais. Registre a raiz uma única vez.'
    if (D.i === 18 && x === S.b)
      return 'Esse é o valor inicial da reta. Compare y em dois pontos separados por uma unidade em x.'
    if (D.i === 20 && x === S.angle)
      return 'Você usou a medida azul. A pergunta pede o ângulo adjacente vermelho.'
  }
  if (t === 'fila' && x === 3) return 'Três indica a posição. Conte somente quem vem antes dela.'
  if (t === 'combinatoria' && x === a * (a - 1))
    return 'Cada dupla foi contada duas vezes. Compare AB e BA.'
  if (t === 'gavetas' && x === 1)
    return 'Com uma por caixa ainda sobra uma peça. Onde ela entraria?'
  if (t === 'divisibilidade' && x === Math.floor(a / b))
    return 'Esse é o número de grupos completos. O que sobrou fora dos grupos?'
  if (t === 'equacao' && x === c - b) return 'Você isolou 3x. Que operação deixa x sozinho?'
  if (t === 'sistemas' && x === (a - b) / 2) return 'Esse valor resolve y. A pergunta pede x.'
  if ((t === 'ciclo' && x === a + 12) || (t === 'recorrencia' && x === a + 30))
    return 'Você avançou uma vez a mais. A posição inicial já conta como o primeiro termo.'
  if (t === 'mdc' && x > 0 && a % x === 0 && b % x === 0)
    return 'Esse divisor serve para os dois números. Existe um maior?'
  if (t === 'pitagoras' && x === a * a + b * b)
    return 'Você encontrou o quadrado da hipotenusa. Qual é a raiz positiva?'
  if (t === 'trigonometria' && x === a / b)
    return 'O denominador usado foi o outro cateto. O seno usa a hipotenusa.'
  if (t === 'angulos' && x === a + b) return 'Você somou os dois ângulos. Quanto falta para 180°?'
  if (D.i === 7 && D.j === 2 && x === 40)
    return '40 é o valor procurado. A resposta deve indicar em qual posição ele aparece.'
  if ((D.i === 8 && D.j === 0 && x === 31) || (D.i === 9 && D.j === 0 && x === 6))
    return 'Você encontrou o último termo. A pergunta pede o total acumulado.'
  if (t === 'decimal' && x === a + b + c)
    return 'Cada posição tem um peso. Uma dezena vale dez unidades.'
  if (t === 'potencias' && x === a * b)
    return 'Você multiplicou a base pelo expoente. Repita a base como fator.'
  return ''
}
function desk() {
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
  const math = pol ? v + '² − ' + a + ' × ' + v + ' + ' + b : m + ' × ' + v + (l ? ' + ' + l : '')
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
    row(step('v', 'Entrada', v, 0, 10), toggleRow('vw', ['Etapas', 'Tabela', 'Gráfico'], mode)),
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
  const arc = r
    ? 'M' + (X + w) + ' ' + (Y - h + 33) + 'a33 33 0 0 1 -26.4 -13.2'
    : 'M' + (X + 37) + ' ' + Y + 'a37 37 0 0 0 -7.4 -22.2'
  art = art.replace(
    '</svg>',
    '<path fill="none" stroke="' +
      pink +
      '" stroke-width="4" d="' +
      arc +
      '"/>' +
      txt(r ? X + w - 18 : X + 52, r ? Y - h + 49 : Y - 10, 'θ') +
      '</svg>',
  )
  const caption =
    mode === 2
      ? 'sen θ = ' + opp + ' / c · cos θ = ' + adj + ' / c'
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
      '.meterText,.formula,.slopeV,.machineV>div,.trialLine,.truthV button.on,.freq tr,.arow:last-child,.flex>b,.slotsV .filled'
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
  const { progress, stored, completed, labs } = event.data
  narracao = event.data.narracao === true
  get('audio').hidden = get('readagain').hidden = !narracao
  if (stored && progress?.done && progress.draft && progress.notes && progress.last) book = progress
  book.retests ??= {}
  for (const k of completed) book.done[k] = true
  for (const k of labs ?? []) if (data[k]) activeLabs.add(k)
  port.onmessage = (event) => result(event.data)
  menu()
  // O "Treinar: jogo NN" da correção do simulado do Visionário abre direto no jogo.
  const pedido = event.data.jogo
  if (Number.isInteger(pedido) && pedido >= 1 && pedido <= games.length) resumeGame(pedido - 1)
})
