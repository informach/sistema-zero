function tool() {
  const { i, j, kind } = D,
    n = nums()
  if (D.vis) return scenes[D.vis.t](D.vis)
  if (kind === 'ordering') {
    const r = S.seq || []
    return panel(
      'Ponha os passos em ordem',
      '<div class="ord">' +
        D.order
          .map(({ label }, k) =>
            btn(
              '<span>' + (r.includes(k) ? r.indexOf(k) + 1 : '·') + '</span>' + esc(label),
              "mark('seq'," + k + ')',
              r.includes(k),
            ),
          )
          .join('') +
        '</div>',
      readout('Passos', r.length + ' de ' + D.order.length),
    )
  }
  if (i === 240) return workshop(j)
  if (i <= 4) return counting(i, j)
  if (i <= 9) return plane(i, j)
  if (i <= 14) return algebra(i, j, n)
  if (i <= 18) return preserve(i, j)
  if (i <= 23) return logic(i, j)
  if (i < 30 || (i >= 46 && i <= 49)) return figures(i, j, n)
  if (i <= 41) return rates(i, j, n)
  if (i <= 45) return divisibility(i, j, n)
  if (i <= 90) return lab(i)
  return stretch(i, n)
}
const three = (a, l) =>
  flex(a.map((z, j) => num('p' + j, l[j], S['p' + j] ?? z, -1000000, 1000000, 0.01)).join(''))
// O resultado fica com “?” enquanto o quadro tem os números da pergunta.
const secret = (same, text) => (same && !win ? '?' : text)
const secretBar = (same, name, v, max, color, unit = '') =>
  same && !win ? readout(name, '?') : readout(name, fmt(v) + unit) + bar(v, max, name, color)
const chain = (a) =>
  '<div class="machine">' + a.map((x) => '<span>' + x + '</span>').join(' → ') + '</div>'

function perm(word) {
  return word.length
    ? [...new Set(word)].flatMap((c) => perm(word.replace(c, '')).map((w) => c + w))
    : ['']
}
function combos(n, k, start = 0) {
  return k
    ? range(n - start - k + 1).flatMap((a) =>
        combos(n, k - 1, a + start + 1).map((t) => letters[a + start] + t),
      )
    : ['']
}
// A lista não vem pronta: um grupo serve de exemplo e a criança monta os outros.
function enumerate(list, title) {
  const kept = S.kept || [],
    size = list[0].length,
    initials = [...new Set(list.map((x) => x[0]))],
    count = (c) => list.filter((x) => x[0] === c).length,
    pairs = D.i !== 74 && D.i !== 77 && D.i !== 3 && D.i !== 4,
    model = pairs ? 0 : initials.reduce((a, c, k) => (count(c) < count(initials[a]) ? k : a), 0),
    open = S.prefix ?? model,
    c = initials[open],
    part = S.part || '',
    word = pairs ? '' : [...list[0]].sort().join(''),
    left = [...(c + part)].reduce((w, x) => w.replace(x, ''), word),
    next = pairs
      ? [...new Set(list.join(''))].sort().filter((x) => !(c + part).includes(x))
      : [...new Set(left)],
    shown = open === model || win ? list.filter((x) => x[0] === c) : kept.filter((x) => x[0] === c)
  return panel(
    title,
    toggleRow(
      'prefix',
      initials.map((x) => x + '…'),
      open,
    ).replaceAll('edit({prefix:', "edit({part:'',prefix:") +
      '<div class="cases ' +
      (size > 4 ? 'words' : '') +
      '">' +
      shown.map((w) => chip(w)).join('') +
      '</div>',
    open === model || win
      ? readout('Todas com ' + c + ' na frente', shown.length)
      : flex(
          '<b>' +
            (c + part).padEnd(size, '_').split('').join(' ') +
            '</b>' +
            next
              .map((x) => btn(x, "addLetter('" + c + "','" + x + "'," + size + ',' + pairs + ')'))
              .join('') +
            btn('Apagar', "dropLetter('" + c + "')", false, part || shown.length ? '' : 'disabled'),
        ) + readout('Você montou com ' + c, shown.length),
  )
}
function addLetter(c, x, size, pairs) {
  const part = (S.part || '') + x
  if (part.length < size - 1) return edit({ part })
  const made = c + part,
    w = pairs ? [...made].sort().join('') : made,
    again = w[0] !== c || S.kept?.includes(w)
  edit(again ? { part: '' } : { part: '', kept: [...(S.kept || []), w] })
  if (w[0] !== c) msg(made + ' é o mesmo grupo que ' + w + ', que já conta em “' + w[0] + '…”.')
  else if (again)
    msg((made === w ? w : made + ' é o mesmo grupo que ' + w + ', que') + ' já está na lista.')
}
function dropLetter(c) {
  if (S.part) return edit({ part: S.part.slice(0, -1) })
  const last = (S.kept || []).findLastIndex((w) => w[0] === c)
  if (last >= 0) edit({ kept: S.kept.filter((_, k) => k !== last) })
}
function venn(a, b) {
  const v = S.v ?? 0
  return panel(
    'Quantos estão nos dois grupos?',
    svg(
      '<circle cx="144" cy="93" r="85" fill="' +
        blue +
        '" opacity=".22"/><circle cx="256" cy="93" r="85" fill="' +
        pink +
        '" opacity=".22"/>' +
        txt(120, 80, 'Só A') +
        txt(280, 80, 'Só B') +
        txt(200, 72, 'Os dois') +
        txt(120, 108, a - v) +
        txt(280, 108, b - v) +
        txt(200, 100, v),
    ),
    step('v', 'Nos dois', v, 0, Math.min(a, b)) + readout('A ao todo · ' + a, 'B ao todo · ' + b),
  )
}
function countGrid(mx, min = 1, why = 'Marque os números que servem') {
  const t = S.page || 0,
    pa = S.pa || [],
    start = min + 25 * t
  return panel(
    why,
    grid(5, 5, (k) => (start + k > mx ? '<span></span>' : select('pa', start + k))).replace(
      'lattice',
      'lattice counts',
    ),
    toggleRow(
      'page',
      range(Math.ceil((mx - min + 1) / 25)).map(
        (k) => min + k * 25 + '–' + Math.min(mx, min + k * 25 + 24),
      ),
      t,
    ) + readout('Marcados', pa.length),
  )
}
function counting(i, j) {
  if (i === 0 && j === 0)
    return codes(4, 3).replace('Lista A × lista B', 'Pães A, B e C · recheios de 1 a 4')
  if ((i === 1 && j === 5) || (i === 3 && j === 1)) return venn(18, 15)
  if (i === 1 && j === 2) {
    const a = S.a || 0,
      b = S.b || 0
    return panel(
      'Junte as notas',
      big('R$ ' + (2 * a + 5 * b)) + flex(dots(a) + dots(b, 1)),
      step('a', 'R$ 2', a, 0, 5) + step('b', 'R$ 5', b, 0, 2),
    )
  }
  if (i === 1 && j === 6) {
    const size = S.size || 1,
      a = S.pa || []
    return panel(
      'Marque onde começa cada quadrado',
      grid(3, 3, (k) =>
        btn(
          a.includes(k + size * 9) ? '✓' : '·',
          "mark('pa'," + (k + size * 9) + ')',
          a.includes(k + size * 9),
          k % 3 > 3 - size || Math.floor(k / 3) > 3 - size ? 'disabled' : '',
        ),
      ),
      step('size', 'Lado', size, 1, 3) + readout('Quadrados marcados', a.length),
    )
  }
  if (i === 1 || (i === 4 && j === 1))
    return countGrid(
      i === 4 || j === 4 ? 50 : j === 0 ? 100 : 99,
      [1, 7].includes(j) && i === 1 ? 10 : 1,
    )
  if (i === 2 && j === 2) return hexDiagonals()
  if (i === 2 && j !== 9)
    return enumerate(
      combos([8, 5, 6, 6, 7, 4, 10, 6][j], j === 3 ? 3 : 2),
      'Monte os grupos, letra por letra',
    )
  if ((i === 3 && j === 2) || (i === 4 && j === 2))
    return enumerate(
      perm(i === 3 ? 'ARARA' : 'AAAVV'),
      i === 3 ? 'Troque as letras de ARARA' : 'A é azul · V é verde',
    )
  if (i === 4)
    return panel(
      'A é Debinha · na linha, presidente · na coluna, vice',
      grid(5, 5, (k) =>
        k < 5 || k % 6 === 0
          ? '<b>×</b>'
          : select('pa', k, letters[Math.floor(k / 5)] + letters[k % 5]),
      ),
      readout('Marcadas', (S.pa || []).length),
    )
  const max =
      i === 0
        ? [
            [],
            [3, 3, 3],
            [4, 4, 4, 4],
            [5, 5],
            [5, 5, 5],
            [4, 6, 3],
            [1, 10, 10],
            [26, 26, 10, 10],
          ][j]
        : i === 3
          ? [5, 5]
          : [10, 10],
    a = max.map((m, k) => S['v' + k] ?? m)

  return panel(
    'Quantas opções há em cada lugar?',
    big(a.join(' × ') + ' = ' + (win ? fmt(a.reduce((x, y) => x * y)) : '?')),
    flex(max.map((m, k) => num('v' + k, ['1ª', '2ª', '3ª', '4ª'][k], a[k], 1, m)).join('')),
  )
}
function balance(a, b, c, d, label = 'Teste um valor de x', formula = '') {
  return linear(a, b, c, d, label, formula)
}

function system(rows, names = ['x', 'y'], title = 'Teste os dois números nas duas contas') {
  return systemPlot(rows, names, title)
}

function algebra(i, j, n) {
  if (i === 10)
    return balance(
      ...[
        [5, -4, 3, 10],
        [2, -6, 1, 5],
        [-2, 7, 3, -8],
        [1 / 3, 4, 0, 9],
        [0.4, 0.2, 0, 3],
        [4, 6, 4, -2],
        [3, 10, 2, 18],
        [5, -3, 2, 9],
      ][j],
      'Teste um valor de x',
      {
        1: '2(x − 3) = x + 5',
        2: '7 − 2x = 3x − 8',
        3: 'x/3 + 4 = 9',
        4: '(2x + 1)/5 = 3',
        6: '3(x + 4) − 2 = 2(x + 9)',
      }[j],
    )
  if (i === 11 && j === 7)
    return panel(
      'Esse resultado faz sentido?',
      chain(['25', '÷ 2', '12,5']) + toggleRow('context', ['Ingressos', 'Metros'], S.context),
      S.context === undefined ? '' : S.context ? 'Meio metro existe.' : 'Existe meio ingresso?',
    )
  if (i === 11)
    return balance(
      ...[
        [3, 3, 0, 72],
        [4, 10, 0, 50],
        [3, 0, 0, 96],
        [1, 6, 3, -12],
        [7, -40, 0, 65],
        [1.2, 0, 0, 90],
        [14, 0, 0, 42],
        [],
        [],
        [1, 7, 0, 12],
      ][j],
      'Teste um valor de x',
      [
        'x + (x + 1) + (x + 2) = 72',
        '2x + 2(x + 5) = 50',
        'x + 2x = 96',
        'x + 6 = 3(x − 4)',
        '5x − 2(20 − x) = 65',
        'x + 0,2x = 90',
        '3 × 4x + 2x = 42',
        '',
        '',
        'x + 7 = 12',
      ][j],
    )
  if (i === 12 && j === 9) return balance(2, 10, 0, 30, 'Teste na equação inicial', '2(x + 5) = 30')
  if (i === 12)
    return system(
      [
        [
          [-1, 1, 3],
          [1, 1, 11],
        ],
        [
          [1, 1, 14],
          [1, -1, 4],
        ],
        [
          [1, 1, 20],
          [4, 2, 64],
        ],
        [
          [1, 1, 30],
          [1, -4, 0],
        ],
        [
          [2, 1, 13],
          [1, 1, 8],
        ],
        [
          [1, 1, 12],
          [2, 1, 15],
        ],
        [
          [1, 1, 48],
          [1, -1, 24],
        ],
        [
          [3, 1, 20],
          [-1, 1, 4],
        ],
      ][j],
      j === 7 ? ['a', 'b'] : ['x', 'y'],
      {
        2: 'x são os carros · y são as motos',
        3: 'x é o maior · y é o menor',
        5: 'x é a caneta · y é o caderno',
        6: 'x é a mãe · y é a filha',
      }[j],
    )
  if (j === 1)
    return system(
      i === 13
        ? [
            [1, 1, 18],
            [3, 4, 62],
          ]
        : [
            [1, 1, 13],
            [8, 5, 86],
          ],
      ['x', 'y'],
      i === 13 ? 'x são os triângulos · y são os quadrados' : 'x são os de R$ 8 · y são os de R$ 5',
    )
  return balance(
    ...(i === 13
      ? j
        ? [0.25, 1.25, 0, 8]
        : [7, -9, 4, 18]
      : j
        ? [2 / 3, 0, 0, 22]
        : [5, 8, 2, 35]),
    'Teste um valor de x',
    j ? (i === 13 ? '(x + 5)/4 = 8' : 'x − x/3 = 22') : '',
  )
}

let movePoint
function bindPlot() {
  const el = get('board').querySelector('.plot')
  if (el && !win && !review)
    el.onclick = (e) =>
      movePoint(new DOMPoint(e.clientX, e.clientY).matrixTransform(el.getScreenCTM().inverse()))
}
function plane(i, j) {
  let triangle = i === 60,
    rect = i === 63,
    route = i === 62 || i === 64,
    // Só no jogo de escolher a figura o desenho vem da resposta marcada.
    text = i === 7 && j === 6 ? String(ans) : D.q,
    coords =
      triangle || rect
        ? (triangle ? S.points : [S.start, S.target]).map((p) => [p.x, p.y])
        : [...text.replaceAll('−', '-').matchAll(/\((-?\d+),\s*(-?\d+)\)/g)].map((m) => [
            +m[1],
            +m[2],
          ])
  if (!coords.length) coords = [[0, 0]]
  let [x, y] = [S.x ?? coords[0][0], S.y ?? coords[0][1]]
  let m = triangle
      ? 6
      : rect || route
        ? 5
        : Math.max(9, ...coords.flat().map(Math.abs), Math.abs(x), Math.abs(y)),
    d = 81 / m,
    X = (a) => 200 + a * d,
    Y = (a) => 95 - a * d,
    P = ([a, b]) => [X(a), Y(b)],
    g = ''
  if (m < 21)
    for (let j = -m; j <= m; j++)
      g += line(X(j), 14, X(j), 176, '#d7d9e7', 1) + line(119, Y(j), 281, Y(j), '#d7d9e7', 1)
  g +=
    line(100, 95, 297, 95, blue, 2) +
    line(200, 7, 200, 184, blue, 2) +
    txt(311, 100, 'x') +
    txt(214, 17, 'y')
  let path = coords,
    ctrl = '',
    desc = ''
  if (route) {
    path = [[S.start.x, S.start.y]]
    const dirs = [
      [0, 1],
      [1, 0],
      [0, -1],
      [-1, 0],
    ]
    for (const c of S.commands) {
      const [a, b] = path.at(-1),
        [u, v] = dirs['NESW'.indexOf(c)]
      path.push([a + u, b + v])
    }
    const v = win ? S.commands.length : Math.min(S.v || 0, S.commands.length)
    path = path.slice(0, v + 1)
    ;[x, y] = path.at(-1)
    ctrl = step('v', 'Passo', v, 0, S.commands.length)
    desc =
      'Saída (' +
      (fmt(S.start.x) + ', ' + fmt(S.start.y)).replaceAll('-', '−') +
      ') · ' +
      S.commands.map((c) => '↑→↓←'['NESW'.indexOf(c)]).join('')
  } else if (rect) {
    const [[a, b], [c, e]] = coords
    path = [
      [a, b],
      [a, e],
      [c, e],
      [c, b],
    ]
  }
  if (!route && coords.length === 2 && S.aux)
    g +=
      line(...P(coords[0]), X(coords[1][0]), Y(coords[0][1]), pink) +
      line(X(coords[1][0]), Y(coords[0][1]), ...P(coords[1]), pink)
  // No jogo do deslocamento, o terceiro ponto fica solto.
  const loose = i === 5 && j === 3
  path.forEach((p, t) => {
    if (loose ? t === 1 : t || (path.length > 2 && !route))
      g += line(...P(path.at(t - 1)), ...P(p), teal, 3)
    g += point(...P(p), 4, blue)
  })
  g += point(X(x), Y(y), 5, pink)
  if (!route) {
    desc =
      text &&
      coords
        .map((p, t) => letters[t] + ' (' + p.map((v) => fmt(v).replace('-', '−')).join(', ') + ')')
        .join(' · ')
    const change = (a, b) => {
      if (Math.max(Math.abs(a), Math.abs(b)) <= 100) edit({ x: a, y: b })
    }
    movePoint = (p) => change(Math.round((p.x - 200) / d), Math.round((95 - p.y) / d))
    movePoint.arrow = change
    ctrl = flex(
      [
        [0, 1],
        [1, 0],
        [0, -1],
        [-1, 0],
      ]
        .map(([a, b], t) =>
          btn(['↑', '→', '↓', '←'][t], 'movePoint.arrow(' + (x + a) + ',' + (y + b) + ')'),
        )
        .join('') +
        (coords.length === 2 && !rect && i !== 7
          ? btn('Ver os lados', 'edit({aux:!S.aux})', S.aux)
          : '') +
        '<b>(' +
        (fmt(x) + ', ' + fmt(y)).replaceAll('-', '−') +
        ')</b>',
    )
  }
  return panel(
    route
      ? 'Ande um passo de cada vez'
      : text
        ? 'Toque na malha para mover o ponto rosa'
        : 'Escolha uma resposta para ver a figura',
    svg(g).replace('model', route ? 'model' : 'model plot') + readout(desc, ''),
    ctrl,
  )
}
function preserve(i, j) {
  const v = S.v || 0,
    a = S.pa || []
  if (i === 16 || (i === 17 && j === 2)) {
    const w = i === 17 ? 6 : j === 1 && D.n ? D.n[0] : [8, 5, 5, 8, 6, 4, 3][j],
      removed = i === 17 || j === 0 ? [0, w * w - 1] : j === 5 ? [0, 5] : [],
      c = (k) => ((k % w) + Math.floor(k / w)) % 2
    return panel(
      'Toque nas casas e veja as cores',
      grid(w, w, (k) =>
        removed.includes(k)
          ? '<b>×</b>'
          : btn(a.includes(k) ? '✓' : '·', "mark('pa'," + k + ')', a.includes(k)).replace(
              'class="',
              'class="' + (!c(k) ? 'shade ' : ''),
            ),
      ).replace('lattice', 'lattice counts'),
      readout('Escuras · ' + a.filter((k) => !c(k)).length, 'Claras · ' + a.filter(c).length),
    )
  }
  if (i === 15 && j < 2) {
    const b = S.board || range(10).map((k) => k + 1)
    return panel(
      'Toque em dois números e junte',
      series(b, (x, k) => select('pa', k, x)) +
        readout('Números na lousa', b.length) +
        readout('O maior', Math.max(...b)) +
        readout('Soma de todos', secret(true, sum(b))),
      flex(btn('Juntar', 'joinTwo()', false, a.length === 2 ? '' : 'disabled')),
    )
  }
  if (i === 15 && j === 2)
    return panel(
      'Escolha dois copos e vire',
      series(range(7), (k) => select('pa', k, (S.cups?.[k] ? '↓' : '↑') + (k + 1))),
      flex(
        btn(
          'Virar',
          'edit({cups:range(7).map(k=>!!S.cups?.[k]!==S.pa.includes(k)),pa:[]})',
          false,
          a.length === 2 ? '' : 'disabled',
        ),
      ),
    )
  if (i === 15 && j === 3) {
    const [b, p] = S.balls || [20, 15]
    return panel(
      'Tire duas e devolva uma',
      readout('Brancas', b) + readout('Pretas', p),
      flex(
        btn(
          'Duas brancas',
          'edit({balls:[' + (b - 1) + ',' + p + ']})',
          false,
          b < 2 ? 'disabled' : '',
        ) +
          btn(
            'Uma de cada',
            'edit({balls:[' + (b - 1) + ',' + p + ']})',
            false,
            !b || !p ? 'disabled' : '',
          ) +
          btn(
            'Duas pretas',
            'edit({balls:[' + (b + 1) + ',' + (p - 2) + ']})',
            false,
            p < 2 ? 'disabled' : '',
          ),
      ),
    )
  }
  if (i === 15 && j === 7) {
    const b = S.ring || [1, 2, 3, 4, 5, 6]
    return panel(
      'Toque para somar 1 aqui e no vizinho seguinte',
      series(b, (x, k) =>
        btn(
          x,
          'edit({ring:' +
            JSON.stringify(b.map((y, r) => y + Number(r === k || r === (k + 1) % 6))) +
            '})',
        ),
      ) + readout('Somas alternadas', b[0] + b[2] + b[4] + ' e ' + (b[1] + b[3] + b[5])),
    )
  }
  if (i === 15 && j === 6)
    return panel(
      'Cada toque muda a lâmpada',
      big(v % 2 ? 'Acesa' : 'Apagada'),
      step('v', 'Toques', v, 0, 12),
    )
  if (i === 15 && j === 4)
    return panel(
      'Ela anda de 3 em 3',
      chain(range(v + 1).map((k) => 1 + 3 * k)),
      step('v', 'Saltos', v, 0, 15),
    )
  if ((i === 17 && j === 7) || (i === 18 && j === 1) || i === 145)
    return panel(
      i === 18 ? 'Tire 2 de cada vez' : 'Some ou tire 2 de cada vez',
      big((i === 145 ? 5 : i === 17 ? 14 : 23) + 2 * v),
      step('v', 'Jogadas', v, i === 145 ? -2 : i === 17 ? -7 : -11, i === 18 ? 0 : 20),
    )
  const vals =
    i === 15
      ? [8 - v, 5 - v]
      : i === 17
        ? [17 + v, 26 - v]
        : j === 2
          ? [17 - v, 15 - v]
          : [8 + v, 12 + (S.u || 0), 19 - v - (S.u || 0)]
  return panel(
    i === 15
      ? 'Tire uma ficha de cada pilha'
      : j === 2
        ? 'Ponha um dominó de cada vez'
        : 'Passe de um para o outro',
    vals
      .map((x, k) =>
        info(
          i === 18 && j === 2 ? ['Pretas', 'Brancas'][k] : letters[k],
          x,
          Math.max(...vals),
          [blue, pink, teal][k],
        ),
      )
      .join(''),
    step(
      'v',
      i === 15 ? 'Jogadas' : j === 2 ? 'Dominós' : 'Passar para A',
      v,
      i === 17 ? -17 : vals.length > 2 ? -8 : 0,
      i === 17 ? 26 : i === 15 ? 5 : j === 2 ? 15 : 19 - (S.u || 0),
    ) + (vals.length === 3 ? step('u', 'Passar para B', S.u || 0, -12, 19 - v) : ''),
  )
}
function joinTwo() {
  const b = S.board || range(10).map((k) => k + 1)
  edit({ board: [...b.filter((_, k) => !S.pa.includes(k)), sum(S.pa.map((k) => b[k]))], pa: [] })
}
function logic(i, j) {
  if (i === 20 && [4, 5].includes(j)) {
    const n = j === 4 ? 3 : 9,
      x = S.u || 0,
      y = S.v || 0
    return panel(
      'Ponha moedas nos pratos',
      readout('Prato A · ' + x, 'Prato B · ' + y) +
        readout('Fora da balança', n - x - y) +
        flex(dots(x) + dots(y, 1) + dots(n - x - y, 2)),
      step('u', 'Prato A', x, 0, n - y) + step('v', 'Prato B', y, 0, n - x),
    )
  }
  if (i === 21 && j !== 9) {
    if (!j)
      return backwards(21, [
        ['× 2', (x) => 2 * x],
        ['− 3', (x) => x - 3],
      ])
    if (j === 6)
      return backwards(
        39,
        [
          ['× 2', (x) => 2 * x],
          ['+ 1', (x) => x + 1],
        ],
        3,
      )
    if (j === 5)
      return panel(
        'Repita: 3 passos e vire à direita',
        svg(
          group(S.v || 0, (k) =>
            line(
              ...[
                [130, 25],
                [270, 25],
                [270, 165],
                [130, 165],
              ][k],
              ...[
                [270, 25],
                [270, 165],
                [130, 165],
                [130, 25],
              ][k],
            ),
          ) + point(130, 25),
        ),
        step('v', 'Repetições', S.v || 0, 0, 4),
      )
    return machine(
      [0, 6, 1, 9876, 5, 0, 0, 720][j],
      [0, 4, 5, 5, 5, 0, 0, 6][j],
      [0, 'collatz', 'affine', 'digit-sum', 'subtract', 0, 0, 'clock'][j],
      2,
      1,
      { 3: 'Pare quando sobrar um algarismo.', 4: 'Pare no primeiro número menor que zero.' }[j],
    )
  }
  if (i > 21 && j === 2) {
    const v = S.v ?? 3
    return panel(
      'Procure um número que quebra a frase',
      i === 22
        ? readout(
            'Divide ' + v + ' sem sobrar',
            range(v)
              .map((k) => k + 1)
              .filter((k) => v % k === 0)
              .join(', '),
          )
        : big((v < 0 ? '(−' + -v + ')' : v) + '² = ' + v * v),
      step('v', 'Número', v, i === 22 ? 1 : -9, i === 22 ? 30 : 9),
    )
  }
  if (i === 20 && j === 0)
    return panel(
      'Marque o animal de cada um',
      ['Júlio', 'Debinha', 'Dedé']
        .map((s, k) =>
          flex(
            '<b>' +
              s +
              '</b>' +
              ['Cachorro', 'Gato', 'Peixe'].map((l, t) => choice('p' + k, l, t)).join(''),
          ),
        )
        .join(''),
    )
  if (i === 20 && j === 1)
    return panel(
      'Marque as cartas que você viraria',
      series(['A', '7', 'B', '4'], (x, k) => select('pa', k, x)),
      'O que, no verso, quebraria a regra?',
    )
  if (i === 20 && j === 7) return codes(4, 4, 'pair')
  if (i === 19 && j === 0)
    return panel(
      'E se quem falou fosse…',
      toggleRow('person', ['Cavaleiro', 'Escudeiro'], S.person) +
        readout(
          '“Eu sou escudeiro” seria',
          S.person === undefined ? '?' : S.person ? 'verdade' : 'mentira',
        ),
      'Quem fala assim pode dizer essa frase?',
    )
  if (i === 19 && j === 2) {
    const k = S.box || 0
    return panel(
      'E se o prêmio estivesse…',
      toggleRow('box', ['Caixa A', 'Caixa B', 'Caixa C'], k) +
        [k === 0, k !== 1, k !== 0]
          .map((x, t) => readout('Etiqueta ' + letters[t], x ? 'verdade' : 'mentira'))
          .join(''),
    )
  }
  if (i === 20 && [2, 3, 6].includes(j)) {
    const a = S.pa || [],
      names =
        j === 3
          ? ['Azul', 'Verde', 'Amarelo', 'Vermelho']
          : j === 6
            ? ['Debinha', 'Dedé', 'Júlio', 'Outra 1', 'Outra 2']
            : ['Debinha', 'Dedé', 'Helena', 'Júlio']
    return panel(
      'Toque na ordem que as pistas dão',
      chain(a.length ? a.map((k) => names[k]) : ['?']),
      series(names, (s, k) => select('pa', k, s)),
    )
  }

  const negada = {
    19.5: ['Todos entregaram', 'Aluno', 'entregou', 'não entregou', 'every'],
    19.6: ['Algum número é par', 'Número', 'par', 'ímpar', 'some'],
    22.1: ['Algum aluno resolveu os dois', 'Aluno', 'resolveu os dois', 'não resolveu', 'some'],
    23.1: ['Todo livro tem capa azul', 'Livro', 'capa azul', 'outra cor', 'every'],
  }[i + '.' + j]
  if (negada) {
    const [phrase, name, yes, no, how] = negada,
      on = S.pa || (how === 'every' ? [0, 1, 2, 3] : [0])
    return panel(
      'Toque para mudar cada caso',
      flex(
        group(4, (k) =>
          btn(
            name + ' ' + (k + 1) + ' · ' + (on.includes(k) ? yes : no),
            'edit({pa:' +
              JSON.stringify(on.includes(k) ? on.filter((x) => x !== k) : [...on, k]) +
              '})',
            on.includes(k),
          ),
        ),
      ) +
        readout('“' + phrase + '”', range(4)[how]((k) => on.includes(k)) ? 'Verdadeira' : 'Falsa'),
      'Quando essa frase fica falsa?',
    )
  }
  const labels =
    i === 81
      ? ['Aluno 1', 'Aluno 2', 'Aluno 3']
      : i === 23
        ? ['Chave ligada', 'Porta aberta', 'Luz acesa']
        : ['Medalha', 'Treino', 'Diário']
  return panel(
    i === 81 ? 'Cada coluna é um problema' : 'O que você já sabe? Toque para mudar',
    labels
      .map((s, k) =>
        flex(
          '<b>' +
            s +
            '</b>' +
            group(i === 81 ? 3 : 1, (t) => {
              const h = k * 3 + t,
                v = S['t' + h] || 0
              return btn(
                ['?', 'Sim', 'Não'][v],
                'edit({t' + h + ':' + ((v + 1) % 3) + '})',
                v === 1,
              )
            }),
        ),
      )
      .join(''),
  )
}
// A máquina mostra cada passo, menos o último: esse é a pergunta.
function machine(start, steps, rule, m = 2, b = 1, goal = '') {
  const next = (x) =>
      rule === 'digit-sum'
        ? sum([...String(x)].map(Number))
        : rule === 'collatz'
          ? x % 2
            ? 3 * x + 1
            : x / 2
          : rule === 'subtract'
            ? x - 4
            : rule === 'clock'
              ? x + 62
              : m * x + b,
    show = (x) =>
      rule === 'clock'
        ? Math.floor(x / 60) + 'h' + String(x % 60).padStart(2, '0')
        : fmt(x).replace('-', '−')
  let last = 0,
    end = start
  while (last < steps && !(rule === 'digit-sum' && end < 10 && !D.lab) && end >= 0) {
    end = next(end)
    last++
  }
  const v = win ? last : Math.min(S.v || 0, last),
    a = [start]
  for (let k = 0; k < v; k++) a.push(next(a.at(-1)))
  return panel(
    {
      'digit-sum': 'Some os algarismos',
      collatz: 'Par: ÷ 2 · Ímpar: × 3 + 1',
      subtract: 'Tire 4 de cada vez',
      clock: 'A cada hora, ele anda 1h02',
    }[rule] || 'Dobre e ' + (b < 0 ? 'tire ' : 'some ') + Math.abs(b),
    chain(a.map((x, k) => (k === last && !win ? '?' : show(x)))),
    step('v', 'Passo', v, 0, last) +
      '<div class="readout">' +
      (goal || 'São ' + steps + ' passos') +
      (v === last && !win ? ' · o último é com você' : '') +
      '</div>',
  )
}
// Máquina ao contrário: a criança testa um número e vê o que sai.
function backwards(target, parts, times = 1) {
  const v = S.v ?? 1,
    out = [v],
    row = [fmt(v)]
  for (let k = 0; k < times; k++)
    for (const [name, f] of parts) {
      out.push(f(out.at(-1)))
      row.push(name, fmt(out.at(-1)).replace('-', '−'))
    }
  return panel(
    'Teste um número e veja o que sai',
    chain(times > 1 ? out.filter((_, k) => k % parts.length === 0).map((x) => fmt(x)) : row),
    flex(num('v', 'Entra', v, 0, 1000, 0.01)) +
      readout('Saiu ' + fmt(out.at(-1)).replace('-', '−'), 'Precisa sair ' + target),
  )
}

function changeModel(base, r, t, reverse = false) {
  const once = !t,
    v = S.v ?? (reverse ? 100 : base),
    a = r,
    b = t,
    y = v * (1 + a / 100),
    z = y + ((S.mode ? v : y) * b) / 100,
    max = Math.max(v, y, z, 1),
    same = !reverse && v === base,
    move = (x) => (x < 0 ? 'Cai ' : 'Sobe ') + fmt(Math.abs(x)) + '%',
    title = reverse ? 'Teste um começo até chegar a ' + fmt(base) : 'Teste com outro começo'
  if (once)
    return panel(
      title,
      info('Começo', fmt(v), max, blue) + secretBar(same, move(a), y, max, teal),
      flex(num('v', 'Começo', v, 0, 1000000, 0.01)),
    )
  return panel(
    title,
    info('Começo', fmt(v), max, blue) +
      secretBar(same, move(a), y, max, teal) +
      secretBar(same || S.mode === undefined, move(b), z, max, pink),
    flex(num('v', 'Começo', v, 0, 1000000, 0.01)) +
      '<b>A 2ª mudança é sobre qual valor?</b>' +
      toggleRow('mode', ['O valor novo', 'O do começo'], S.mode),
  )
}
// Leve e pague: as peças pagas e as grátis.
function promo(take, pay, price) {
  return panel(
    'Leve ' + take + ' · pague ' + pay,
    flex(
      group(take, (k) => chip(k < pay ? price || 'Paga' : 'Grátis', k < pay ? undefined : gold)),
    ),
    readout('Você leva', take) + readout('Você paga', pay),
  )
}
function factorTest(f) {
  const v = S.v ?? 200
  return panel(
    'Teste um preço',
    info('Preço', fmt(v), v, blue) + info('Vezes ' + fmt(f), fmt(v * f), v, teal),
    flex(num('v', 'Preço', v, 1, 100000, 0.01)),
  )
}
function ratePair(A, B, C, E, mode = 0, names = ['A', 'B']) {
  const single = C == null,
    values = single ? [A, B] : [A, B, C, E],
    now = values.map((x, k) => S['p' + k] ?? x),
    [a, b, c = 0, e = 0] = now,
    f = (x, y) => (mode ? (y ? (x / y) * (mode === 2 ? 100 : 1) : 0) : (x * y) / 100),
    same = now.every((x, k) => x === values[k]),
    u = f(a, b),
    v = f(c, e),
    m = Math.max(1, u, v),
    unit = mode === 2 ? '%' : ''
  return panel(
    'Teste com outros números',
    single
      ? info('Inteiro', fmt(a), Math.max(a, u, 1), blue) +
          secretBar(same, fmt(b) + '%', u, Math.max(a, u, 1), teal)
      : secretBar(same, names[0], u, m, teal, unit) + secretBar(same, names[1], v, m, pink, unit),
    flex(
      values
        .map((x, k) =>
          num(
            'p' + k,
            single
              ? ['Inteiro', 'Porcentagem'][k]
              : names[k >> 1] + (k % 2 ? (mode ? ' ÷' : ' em %') : ''),
            now[k],
            mode && k % 2 ? 0.01 : 0,
            1000000,
            0.01,
          ),
        )
        .join(''),
    ),
  )
}
// Os nomes das duas medidas ficam junto dos números: "4 pedreiros → 12 dias".
function proportion(a, b, c, one = '', two = '', labels) {
  const x = S.a ?? a,
    y = S.b ?? b,
    z = S.c ?? c,
    r = S.mode,
    same = x === a && y === b && z === c,
    w = r ? (x * y) / z : (y * z) / x,
    with1 = (n) => fmt(n) + (one && ' ' + one) + ' →',
    unit = two && ' ' + two,
    name = (t) => t[0].toUpperCase() + t.slice(1),
    [A, B, C] = labels || [name(one), name(two), 'Agora, ' + one]
  return panel(
    'Quando um dobra, o que acontece com o outro?',
    toggleRow('mode', ['Direta: dobra também', 'Inversa: cai pela metade'], r) +
      readout(with1(x), fmt(y) + unit) +
      bar(y, Math.max(y, w), two || B, blue) +
      secretBar(same || r === undefined, with1(z), w, Math.max(y, w), teal, unit),
    flex(
      num('a', A, x, 0.01, 1000000, 0.01) +
        num('b', B, y, 0.01, 1000000, 0.01) +
        num('c', C, z, 0.01, 1000000, 0.01),
    ) + (r !== undefined && same && !win ? 'Troque um número para ver um resultado.' : ''),
  )
}
function rates(i, j, n) {
  if (i === 30 && j === 6) return changeModel(40, 0, 0)
  if (i === 30)
    return ratePair(
      ...[
        [480, 35],
        [10, 40, 8, 25, 2, ['Turma A', 'Turma B']],
        [20000, 150],
        [100, 80, 100, 90],
        [250, 18],
        [2000, 5, 5000, 3, 0, ['1º', '2º']],
        [40, 100, 100, 100],
        [100, 60, 60, 25],
      ][j],
    )
  if (i === 31 && j === 5) return factorTest(0.85)
  if (i === 31)
    return changeModel(
      ...[
        [200, 10, -10],
        [100, -20, -20],
        [1000, 20, 25],
        [100, 50, -50],
        [800, 5, 5],
        [100, -15, 0],
        [100, -30, 30],
        [100, -30, -10],
      ][j],
    )
  if (i === 32)
    return changeModel(
      ...[
        [150, 25, 0, true],
        [64, -20, 0, true],
        [44000, -12, 0, true],
        [80, 0, 0],
        [2700, -10, 0, true],
        [96, 60, 0, true],
        [242, 10, 10, true],
        [60000, 0, 0],
        [],
        [100, 20, -20],
      ][j],
    )
  if (i === 33 && j === 7) return changeModel(1, 100, 0)
  if (i === 33)
    return ratePair(
      ...[
        [200, 25],
        [12.5, 0.5, 18, 0.75, 1, ['500 g', '750 g']],
        [300, 40, 100, 60, 0, ['Jovens', 'Adultos']],
        [40000, 45, 40000, 35, 0, ['Chapa A', 'Chapa B']],
        [50, 10, 80, 20, 1, ['Plano A', 'Plano B']],
        [200, 30, 320, 25, 0, ['2024', '2025']],
        [500, 8, 1500, 4],
        [],
        [],
        [100, 5, 100, 10],
      ][j],
    )
  if (i === 34 && j === 6) return ratePair(500000, 2, 30000, 20, 0, ['Cidade A', 'Cidade B'])
  if (i === 34 && j === 0) return promo(3, 2)
  if (i === 34 && j === 7) return ratePair(1240, 5)
  if (i === 34)
    return changeModel(
      ...[
        [],
        [400, 15, 0],
        [300, -10, 0],
        [3200, -8, -7.5],
        [50, 40, 0],
        [100, 25, -20],
        [],
        [1240, 5, 0],
        [],
        [90, -25, 0, true],
      ][j],
    )
  if (i < 37)
    return changeModel(
      ...(i === 35
        ? [
            [250, 12, -20],
            [238, -15, 0, true],
            [12, 0, 0],
          ]
        : [
            [100, 100, -30],
            [354, 18, 0, true],
            [40, 0, 0],
          ])[j],
    )
  if (i === 37)
    return proportion(
      ...[
        [18, 12, 3, 'meninos', 'meninas'],
        [3, 2, 9, 'de farinha', 'de açúcar', ['Farinha', 'Açúcar', 'Agora, farinha']],
        [8, 5, 40, 'bolinhas', 'vermelhas'],
        [
          200,
          1,
          600,
          'cm de verdade',
          'cm no desenho',
          ['Cm de verdade', 'No desenho', 'Agora, de verdade'],
        ],
        [6, 4, 3, '', '', ['2º número', '1º número', 'Novo 2º']],
        [12, 180, 1, 'litros', 'km'],
        [
          3,
          2,
          90,
          'de comprimento',
          'de largura',
          ['Comprimento', 'Largura', 'Agora, comprimento'],
        ],
        [4, 3, 200, 'pessoas', 'com suco', ['Pessoas', 'Com suco', 'Agora, pessoas']],
      ][j],
    )
  if (i === 38 && j === 2) return similar(4, 5, 100, false)
  if (i === 38)
    return proportion(
      ...[
        [2, 36, 1, 'horas', 'km'],
        [18, 1, 45, 'km', 'hora', ['Km', 'Horas', 'Agora, km']],
        [1, 100, 4, 'cm', 'cm'],
        [120, 300, 1, 'cm³', 'g', ['Cm³', 'Gramas', 'Agora, cm³']],
        [60, 80, 45, 'minutos', 'km'],
        [
          500,
          1,
          15000,
          'cm de verdade',
          'cm na maquete',
          ['Cm de verdade', 'Na maquete', 'Agora, de verdade'],
        ],
        [50, 400, 120, 'segundos', 'metros'],
        [12, 1, 300, 'km', 'litros'],
        [],
        [6, 4, 9, '', '', ['2º número', '1º número', 'Novo 2º']],
      ][j],
    )
  if (i === 39)
    return proportion(
      ...[
        [4, 12, 6, 'pedreiros', 'dias'],
        [60, 3, 90, 'km/h', 'horas', ['Km/h', 'Horas', 'Agora, km/h']],
        [2, 6, 4, '', '', ['Uma medida', 'A outra', 'Agora, a primeira']],
        [3, 8, 4, 'bombas', 'horas'],
        [1, 8, 2, 'vez o preço', 'cadernos', ['Preço', 'Cadernos', 'Agora, preço']],
        [1, 15, 2, 'vez o raio', 'voltas', ['Raio', 'Voltas', 'Agora, raio']],
        [5, 500, 8, 'horas', 'peças'],
        [4, 60, 3, 'horas', 'km/h', ['Horas', 'Km/h', 'Agora, horas']],
        [],
        [3, 6, 6, 'pessoas', 'dias'],
      ][j],
    )
  return proportion(
    ...(i === 40
      ? [
          [7, 84, 11, 'minutos', 'páginas'],
          [6, 14, 9, 'bombas', 'horas'],
          [12, 156, 5, 'partes', 'reais'],
        ]
      : [
          [27, 3, 63, 'm²', 'litros'],
          [6, 10, 4, 'horas', 'pessoas'],
          [5, 45, 4, 'partes', 'litros'],
        ])[j],
  )
}
function remainder(a, b, c, search = false) {
  const x = S.v ?? a,
    y = S.u ?? b,
    asked = !c && !search && (x === a || options.some((t) => number(t.replaceAll('.', '')) === x)),
    row = (d) =>
      fmt(x) + ' = ' + fmt(Math.floor(x / d)) + ' × ' + d + ' + ' + secret(asked && d === b, x % d)
  return panel(
    c || search ? 'Teste um número e veja a sobra' : 'Monte grupos de ' + y,
    big(row(y)) + (c ? big(row(c)) : asked && !win ? '' : bar(x % y, y)),
    flex(
      num('v', 'Número', x, 0, 9999999999) + (c || search ? '' : num('u', 'Grupos de', y, 1, 1000)),
    ) +
      flex(
        btn('−1', 'edit({v:' + (x - 1) + '})', false, !x ? 'disabled' : '') +
          btn('+1', 'edit({v:' + (x + 1) + '})') +
          btn('+' + y, 'edit({v:' + (x + y) + '})'),
      ),
  )
}
// Dois números com restos conhecidos, para multiplicar e ver a sobra.
function twoRests() {
  const s = S.u ?? 1,
    t = S.v ?? 1,
    a = 7 * s + 4,
    b = 7 * t + 5
  return panel(
    'Escolha um a e um b que servem',
    big('a = ' + a + ' · b = ' + b) + big(a + ' × ' + b + ' = ' + a * b),
    step('u', 'Grupos de 7 em a', s, 0, 5) + step('v', 'Grupos de 7 em b', t, 0, 5),
  )
}
function divisibility(i, j, n) {
  if (i === 42 && [1, 6].includes(j)) {
    const x = (j === 1 ? 704 : 2305) + (S.v || 0) * 10
    return panel(
      'Troque o algarismo que falta',
      big(x) + readout('Soma dos algarismos', sum([...String(x)].map(Number))),
      step('v', 'Algarismo', S.v || 0, 0, 9),
    )
  }
  if (i === 42 && j === 3) return countGrid(100, 1, 'Marque os múltiplos de 4')
  if (i === 42 && j === 5) return remainder(999, 8, 0, true)
  if (i === 42)
    return remainder(
      ...[
        [123, 3],
        [704, 9],
        [10, 2, 5],
        [100, 4],
        [18, 2, 3],
        [999, 8],
        [2305, 9],
        [24, 4, 6],
      ][j],
    )
  if (i === 43 && (j === 5 || j === 1)) return countGrid(60)
  if (i === 43)
    return remainder(
      ...[
        [40, 7, 5],
        [3, 8],
        [9, 4, 6],
        [20, 3, 4],
        [9, 12],
        [1, n[0] || 5],
        [11, 6, 7],
        [4, 5, 4],
        [],
        [4752, 3],
      ][j],
    )
  if (j === 2) {
    const x = i === 44 ? 7 : 2,
      v = S.v ?? 1
    return panel(
      'Procure o que se repete',
      big(x + raised(v) + ' = ' + fmt(x ** v)) +
        readout(
          i === 44 ? 'Último algarismo' : 'Sobra na divisão por 7',
          x ** v % (i === 44 ? 10 : 7),
        ),
      step('v', 'Quantas vezes o ' + x, v, 1, 6),
    )
  }
  if (i === 44 && j === 1) return twoRests()
  if (i === 45 && !j) return remainder(100, 13, 0, true)
  return remainder(
    ...(i === 44
      ? [
          [173, 12],
          [20, 7],
        ]
      : [
          [100, 13],
          [38 * 47, 9],
        ])[j],
  )
}

function right(a, b, c, mode = 'c') {
  return triangleBench(a, b, c, mode)
}

function classify(a, b, c) {
  const [x, y, z] = [a, b, c].sort((a, b) => a - b),
    p = (x * x + z * z - y * y) / (2 * z),
    h = Math.sqrt(Math.max(0, x * x - p * p)),
    d = Math.min(260 / z, 120 / h),
    f = 70 + p * d
  return panel(
    'Some os dois menores e compare com o maior',
    svg(
      line(70, 153, f, 153 - h * d, teal) +
        line(f, 153 - h * d, 70 + z * d, 153, blue) +
        line(70, 153, 70 + z * d, 153, pink) +
        txt(70 + (z * d) / 2, 176, z) +
        txt((70 + f) / 2 - 20, 146 - (h * d) / 2, x) +
        txt((70 + z * d + f) / 2 + 19, 146 - (h * d) / 2, y),
    ),
    toggleRow('view', ['Lados', 'Quadrados'], S.view || 0) +
      big(S.view ? x * x + ' + ' + y * y + '  ?  ' + z * z : x + ' + ' + y + '  ?  ' + z),
  )
}
function figures(i, j, n) {
  if (i >= 46) {
    if (i === 46 && j === 4)
      return panel(
        'Compare os ângulos',
        chain([40, 60, 80].map((x) => x + '°')) +
          chain((S.swap ? [40, 60, 80] : [40, 80, 60]).map((x) => x + '°')),
        flex(btn('Trocar a ordem', 'edit({swap:!S.swap})', S.swap)),
      )
    const [a, b, k] = {
      46: [
        [4, 6, 1.5],
        [3, 4, 3],
        [4, 6, 2],
        [10, 15, 2.4],
        [4, 5, 2],
        [30, 50, 0.2],
        [6, 8, 2],
        [2, 3, 2.5],
      ],
      47: [
        [4, n[2] || 6, 2.5],
        [8, 6, 1.5],
        [4, 6, 2.5],
        [3, 5, 4 / 3],
        [5, 7, 3],
        [8, 6, 50],
        [6, 4, 1.5],
        [15, 10, 0.4],
      ],
      48: [
        [8, 14, 2.5],
        [7, 4, 3],
        [1.2, 1.8, 7 / 1.2],
      ],
      49: [
        [21, 15, 14 / 21],
        [6, 6, 2.5],
        [9, 6, 2 / 9],
      ],
    }[i][j]
    return similar(
      a,
      b,
      k,
      (i === 47 && j !== 5) ||
        (i === 48 && j !== 1) ||
        (i === 49 && j === 2) ||
        (i === 46 && [1, 6].includes(j)),
    )
  }
  if (i === 27 && j === 1) return plane(i, j)
  if (i === 27 && j === 2) return vareta(9, 12, 20)
  if (i === 27 && j === 6)
    return panel(
      'Teste uma altura',
      projection(4, 9),
      step('v', 'Altura', S.v || 0, 0, 12) +
        readout('Altura × altura', (S.v || 0) ** 2) +
        readout('4 × 9', 36),
    )
  if ((i === 27 && [0, 7].includes(j)) || (i === 26 && j === 9) || (i >= 28 && j === 2))
    return classify(...n)
  if (i === 27 && j === 3)
    return right(S.v2 ? 9 : 5, 12, 0) + toggleRow('v2', ['Esquerda', 'Direita'], S.v2 || 0)
  const t = {
    24: [
      [5, 0, 13],
      [6, 0, 10],
      [7, 0, 25],
      [16, 0, 20],
      [24, 0, 26],
      [15, 20],
      [5, 0, 13],
      [1, 2],
    ],
    25: [
      [5, 0, 13],
      [9, 12],
      [5, 0, 10],
      [6, 0, 10],
      [6, 0, 10],
      [3, 3],
      [15, 8],
      [80, 60],
      [],
      [6, 8],
    ],
    26: [
      [6, 0, 10],
      [3, 0, 5],
      [8, 0, 17],
      [Math.sqrt(50), 0, 10],
      [12, 0, 13],
      [1, 0, 2],
      [5, 0, 13],
      [5, 0, 13],
    ],
    27: [[], [], [], [], [3, 4], [15, 20], [], [], [], [5, 0, 13]],
    28: [
      [9, 40],
      [20, 0, 29],
    ],
    29: [
      [12, 35],
      [7, 0, 25],
    ],
  }[i][j]
  return right(...[t[0], t[1], t[2], t[1] ? 'c' : 'b'])
}
// Caixa vazada: primeiro a diagonal do fundo, depois a vareta por dentro.
function vareta(l, c, h) {
  const v = S.face || 0,
    s = 150 / (h + l * 0.35),
    w = c * s,
    dx = l * s * 0.7,
    dy = l * s * 0.35,
    x = 200 - (w + dx) / 2,
    y = 178,
    r = x + w + dx,
    f = y - dy,
    alto = h * s
  return panel(
    'De um canto ao canto oposto',
    svg(
      [0, alto]
        .map(
          (k) =>
            line(x, y - k, x + w, y - k) +
            line(x + w, y - k, r, f - k) +
            line(r, f - k, x + dx, f - k) +
            line(x + dx, f - k, x, y - k),
        )
        .join('') +
        line(x, y, x, y - alto) +
        line(x + w, y, x + w, y - alto) +
        line(x + dx, f, x + dx, f - alto) +
        line(r, f, r, f - alto, v === 2 ? teal : undefined) +
        (v ? line(x, y, r, f, blue) : '') +
        (v === 2 ? line(x, y, r, f - alto, pink) : '') +
        txt(x + w / 2, y + 17, c) +
        txt((x + w + r) / 2 + 13, (y + f) / 2 + 10, l) +
        txt(r + 16, f - alto / 2, h),
    ) +
      (v
        ? big(v === 1 ? l + '² + ' + c + '²' : 'fundo² + ' + h + '²')
        : big(l + ' por ' + c + ' por ' + h)),
    toggleRow('face', ['Caixa', 'No fundo', 'Por dentro'], v),
  )
}
function solid(w, d, h) {
  const v = S.face || 0
  return panel(
    'De um canto ao canto oposto',
    v === 0
      ? blocks(w, d, h)
      : big(v === 1 ? w + '² + ' + d + '²' : w + '² + ' + d + '² + ' + h + '²'),
    toggleRow('face', ['Bloco', 'No fundo', 'Por dentro'], v),
  )
}
function projection(p, q, left = false) {
  const d = Math.min(320 / (p + q), 137 / Math.sqrt(p * q)),
    a = 200 - (d * (p + q)) / 2,
    b = a + d * p,
    c = b + d * q,
    y = 160 - d * Math.sqrt(p * q)
  return svg(
    line(a, 160, c, 160) +
      line(a, 160, b, y, blue) +
      line(b, y, c, 160, teal) +
      line(b, 160, b, y, pink) +
      txt((a + b) / 2, 181, p) +
      txt((b + c) / 2, 181, q) +
      (left ? txt((a + b) / 2 - 15, (160 + y) / 2, '?') : txt(b + 11, (160 + y) / 2, 'h')),
  )
}

// Tabela de leitura: nomes no alto e à esquerda, valores no meio.
const table = (tops, sides, values) =>
  '<div class="matrix" style="--cols:' +
  tops.length +
  '"><b></b>' +
  tops.map((t) => '<b>' + t + '</b>').join('') +
  sides
    .map(
      (side, r) =>
        '<b>' +
        side +
        '</b>' +
        tops.map((t, c) => '<b>' + values[r * tops.length + c] + '</b>').join(''),
    )
    .join('') +
  '</div>'
function lab(i) {
  const {
    base: x,
    percent: a,
    otherPercent: b,
    partA: u,
    partB: v,
    change: r,
    secondChange: t,
    otherBase: y,
    work,
    workers,
  } = S
  if (i === 50 || i === 56) {
    const mid = x * (1 + r / 100),
      m = S.mid
    return panel(
      'Faça uma mudança de cada vez',
      info('Começo', fmt(x), Math.max(x, mid), blue) +
        readout(
          (r < 0 ? 'Cai ' : 'Sobe ') + Math.abs(r) + '% de ' + fmt(x),
          m === undefined ? '?' : fmt(m) + (Math.abs(m - mid) < 0.005 ? ' ✓' : ' · ainda não'),
        ) +
        readout((t < 0 ? 'Cai ' : 'Sobe ') + Math.abs(t) + '% do valor novo', '?'),
      flex(num('mid', 'Valor novo', m ?? x, 0, 100000, 0.01)),
    )
  }
  if (i === 51) {
    const f = S.f1 ?? 1,
      g = S.f2 ?? 1
    return panel(
      'Teste os fatores com R$ 100',
      chain(['100', '× ' + fmt(f), fmt(100 * f), '× ' + fmt(g), fmt(100 * f * g)]) +
        readout('1ª mudança', 'sobe ' + r + '%') +
        readout('2ª mudança', 'cai ' + Math.abs(t) + '%'),
      flex(num('f1', '1º fator', f, 0, 5, 0.01) + num('f2', '2º fator', g, 0, 5, 0.01)),
    )
  }
  if (i === 52) {
    const h = S.h ?? 1
    return panel(
      'O trabalho todo: ' + work + ' horas de uma pessoa',
      flex(dots(workers)) +
        readout(workers + ' pessoas × ' + fmt(h) + ' h', fmt(workers * h) + ' horas de trabalho'),
      flex(num('h', 'Horas de cada uma', h, 0, 120, 0.01)),
    )
  }
  if (i === 53) {
    const e = S.each ?? 10
    return panel(
      'Cada parte tem o mesmo valor',
      flex(dots(u, 0, 'A') + dots(v, 1, 'B')) +
        readout('Debinha: ' + u + ' partes', 'Dedé: ' + v + ' partes') +
        readout('Todas as partes juntas', 'R$ ' + fmt((u + v) * e) + ' de R$ ' + x),
      flex(num('each', 'Cada parte vale', e, 0, 1000, 0.01)),
    )
  }
  if (i === 57)
    return panel(
      'Os copos da mistura',
      flex(dots(u, 0, 'A') + dots(v, 1, 'B')) + readout('Copos de A · ' + u, 'Copos de B · ' + v),
    )
  if (i === 54)
    return panel(
      'A taxa antes e depois',
      info('Antes', a + '%', 100, blue) + info('Depois', b + '%', 100, pink),
    )
  if (i === 55) {
    const n = S.crowd ?? 200
    return panel(
      'Teste com um grupo de pessoas',
      info('Grupo todo', n, n, blue) +
        info(a + '% vão ao cinema', fmt((n * a) / 100), n, teal) +
        readout(b + '% desses comem pipoca', '?'),
      flex(num('crowd', 'Pessoas no grupo', n, 100, 1000, 100)),
    )
  }
  if (i === 58)
    return panel(
      'Teste um preço até chegar a ' + x,
      chain([fmt(S.v ?? 100), 'cai ' + Math.abs(r) + '%', fmt((S.v ?? 100) * (1 + r / 100))]),
      flex(num('v', 'Preço de antes', S.v ?? 100, 0, 20000, 0.01)) +
        readout('Precisa dar', 'R$ ' + x),
    )
  if (i === 59) {
    const k = S.reference
    return panel(
      'Compare o aumento com qual valor?',
      info('Antes', x, Math.max(x, y), blue) +
        info('Depois', y, Math.max(x, y), teal) +
        big('(' + y + ' − ' + x + ') ÷ ' + (k === undefined ? '?' : k ? y : x) + ' × 100'),
      toggleRow('reference', ['O de antes', 'O de depois'], k),
    )
  }
  if (i === 61) {
    const { sideA: a, sideB: b } = S,
      k = S.factor ?? 1
    return panel(
      'Aumente os dois lados',
      svg(
        box(35, 160 - b * 14, a * 14, b * 14, blue) +
          box(175, 160 - b * 14 * k, a * 14 * k, b * 14 * k, teal) +
          txt(56, 182, a + ' por ' + b) +
          txt(175 + a * 7 * k, 182, a * k + ' por ' + b * k),
      ),
      step('factor', 'Lados vezes', k, 1, 4),
    )
  }
  if (i <= 64) return plane(i, 0)
  if (i === 66)
    return system([
      [S.a, S.b, S.c],
      [S.d, S.e, S.f],
    ])
  if (i <= 67)
    return balance(
      S.a,
      S.b,
      S.c,
      S.d,
      'Teste um valor de x',
      S.a + 'x + ' + S.b + ' = ' + (S.c ? 'x + ' : '') + S.d,
    )
  if (i === 68 || i === 70) return machine(S.start, S.steps, S.rule, S.multiplier, S.increment)
  if (i === 69) {
    const terms = range(S.position).map((k) => S.start + k * S.step),
      two = (S.pa || []).slice(-2)
    return panel(
      'Marque duas barras e some',
      svg(
        group(
          terms.length,
          (j) =>
            box(30 + 46 * j, 161 - 6 * terms[j], 32, 6 * terms[j], two.includes(j) ? pink : blue) +
            txt(46 + 46 * j, 181, terms[j]),
        ),
      ),
      series(terms, (x, k) => btn(x, 'pickTwo(' + k + ')', two.includes(k))) +
        readout('As duas juntas', two.length === 2 ? terms[two[0]] + terms[two[1]] : '?'),
    )
  }
  if (i === 71) {
    const m = S.modulus,
      t = S.v || 0,
      aqui = t === S.count && !win ? -1 : (S.n + S.step * t) % m
    return panel(
      'Você já andou ' + S.n + ' casas · dê ' + S.count + ' saltos de ' + S.step,
      svg(
        group(m, (k) => {
          const a = (2 * Math.PI * k) / m,
            x = 200 + 74 * Math.sin(a),
            y = 95 - 74 * Math.cos(a)
          return point(x, y, 18, k === aqui ? gold : '#e0e9f6') + txt(x, y + 5, k)
        }),
      ) + readout('Casas andadas ao todo', S.n + S.step * t),
      step('v', 'Saltos', t, 0, S.count),
    )
  }
  if (i <= 77)
    return enumerate(
      i === 74
        ? perm(S.word)
        : i === 77
          ? perm('A'.repeat(S.take - 1) + 'B')
          : combos(S.size, S.take),
      i === 74
        ? 'Troque as letras de ' + S.word
        : i === 77
          ? 'Mude a ficha B de lugar'
          : S.size + ' pessoas · monte as duplas',
    )
  if (i === 78) {
    const people = ['Debinha', 'Dedé', 'Helena', 'Júlio'],
      by = S.axis
    return panel(
      'Quem está em cada clube',
      table(
        ['Clube 1', 'Clube 2', 'Clube 3'],
        people,
        S.links.map((v) => (v ? '✓' : '–')),
      ),
      toggleRow('axis', ['Contar por pessoa', 'Contar por clube'], by) +
        (by === undefined
          ? ''
          : big(
              range(by ? 3 : 4)
                .map(
                  (k) =>
                    S.links.filter((v, j) => v && (by ? j % 3 : Math.floor(j / 3)) === k).length,
                )
                .join(' + ') + ' = ?',
            )),
    )
  }
  if (i <= 80) {
    const k = S.look ?? (i === 79 ? S.row : 0),
      row = S.values.slice(2 * k, 2 * k + 2)
    return panel(
      'Livros em cada linha e coluna',
      table(['Coluna 1', 'Coluna 2'], ['Linha 1', 'Linha 2', 'Linha 3'], S.values),
      toggleRow('look', ['Linha 1', 'Linha 2', 'Linha 3'], k) +
        info('Coluna 1', row[0], 16, blue) +
        info('Coluna 2', row[1], 16, teal),
    )
  }
  if (i === 81) return logic(i, 0)
  if (i === 82) return promo(S.take, S.pay, 'R$ ' + S.unitCents / 100)
  if (i === 83)
    return panel(
      'Base ' + 2 * S.a + ' · dois lados de ' + S.c,
      svg(
        line(90, 160, 310, 160) +
          line(90, 160, 200, 24) +
          line(200, 24, 310, 160) +
          txt(128, 88, S.c) +
          txt(272, 88, S.c) +
          (S.cut
            ? line(200, 24, 200, 160, pink) + txt(145, 181, S.a) + txt(255, 181, S.a)
            : txt(200, 181, 2 * S.a)),
      ),
      flex(btn('Traçar a altura', 'edit({cut:!S.cut})', S.cut)) +
        (S.cut ? readout('Altura × altura', S.c + '² − ' + S.a + '²') : ''),
    )
  if (i === 84) {
    const { p, q } = S,
      left = S.target === 'left',
      whole = left ? p + q : q,
      t = S.h ?? p,
      name = left ? 'lado' : 'altura'
    return panel(
      left ? 'Teste uma medida para o lado esquerdo' : 'Teste uma medida para a altura',
      projection(p, q, left) +
        readout(p + ' ÷ ' + name, t ? fmt(p / t) : '?') +
        readout(name + ' ÷ ' + whole, fmt(t / whole)),
      flex(num('h', left ? 'Lado' : 'Altura', t, 0.001, 60, 0.001)) +
        'As duas contas precisam dar o mesmo número.',
    )
  }
  if (i === 85) return right(S.a, 0, S.c, 'b')
  if (i === 86) return right(S.a, S.b, 0)
  if (i === 87) return classify(S.a, S.b, S.c)
  if (i === 88) {
    const t = S.shape === 'rhombus',
      p = t
        ? [
            [100, 95],
            [200, 20],
            [300, 95],
            [200, 170],
          ]
        : [
            [75, 142],
            [75, 67],
            [225, 67],
            [325, 142],
          ]
    return panel(
      t ? 'Losango · diagonais 6 e 8' : 'Bases 10 e 6 · lado inclinado 5',
      svg(
        group(4, (k) => line(...p[k], ...p[(k + 1) % 4])) +
          (t ? '' : txt(150, 58, 6) + txt(200, 162, 10) + txt(290, 98, 5)) +
          (S.aux
            ? t
              ? line(100, 95, 300, 95, pink) +
                line(200, 20, 200, 170, blue) +
                txt(150, 112, 4) +
                txt(214, 66, 3)
              : line(225, 67, 225, 142, pink) + txt(275, 136, 4)
            : ''),
      ),
      flex(btn(t ? 'Traçar as diagonais' : 'Traçar a altura', 'edit({aux:!S.aux})', S.aux)),
    )
  }
  if (i === 89) return solid(S.width, S.depth, S.height)
  const f = S.shape === 'piramide',
    p = [
      [110, 130],
      [221, 173],
      [304, 125],
      [189, 86],
    ]
  return panel(
    f ? 'Pirâmide de base quadrada' : 'Bloco',
    svg(
      group(
        4,
        (k) =>
          line(...p[k], ...p[(k + 1) % 4]) +
          line(...p[k], ...(f ? [200, 12] : [p[k][0], p[k][1] - 70]), blue) +
          (f ? '' : line(p[k][0], p[k][1] - 70, p[(k + 1) % 4][0], p[(k + 1) % 4][1] - 70, teal)),
      ),
    ),
    '<b>Anote o que você contou.</b>' + three([0, 0, 0], ['Vértices', 'Arestas', 'Faces']),
  )
}
function pickTwo(k) {
  const two = (S.pa || []).slice(-2)
  edit({ pa: two.includes(k) ? two.filter((x) => x !== k) : [...two, k].slice(-2) })
}

function stretch(i, n) {
  const [a, b, c, d] = n,
    v = S.v ?? 0,
    u = S.u ?? 0,
    pa = S.pa || []
  if (i <= 95)
    return panel(
      'Pisque cada luz até os tempos ficarem iguais',
      info('Luz A · ' + a + ' s', v * a, Math.max(1, v * a, u * b), blue) +
        info('Luz B · ' + b + ' s', u * b, Math.max(1, v * a, u * b), pink),
      step('v', 'Piscadas de A', v, 0, 50) + step('u', 'Piscadas de B', u, 0, 50),
    )
  if (i === 96) {
    const w = S.w || 0
    return panel(
      'Monte três números ímpares',
      big([v, u, w].map((x) => 2 * x + 1).join(' + ') + ' = ' + (2 * (v + u + w) + 3)),
      ['v', 'u', 'w']
        .map((k, j) => step(k, 'Pares em ' + letters[j], [v, u, w][j], 0, 10))
        .join(''),
    )
  }
  if (i <= 100 || (i >= 215 && i <= 218)) {
    const cap = i <= 100 ? 3 : b,
      count = i <= 100 ? a : Math.ceil(a / b),
      t = i <= 100 ? v : a
    return panel(
      i <= 100 ? 'Tente não pôr 4 em nenhuma caixa' : 'Encha uma caixa de cada vez',
      flex(
        group(i <= 100 ? count : v, (k) =>
          chip(Math.min(cap, Math.max(0, t - k * cap)) + ' / ' + cap),
        ),
      ) + readout('Sem caixa', Math.max(0, t - (i <= 100 ? count : v) * cap)),
      step('v', i <= 100 ? 'Bolinhas' : 'Caixas', v, 0, i <= 100 ? count * 3 + 1 : count + 1),
    )
  }
  if (i <= 104)
    return system(
      [
        [1, 1, a],
        [1, -1, b],
      ],
      ['x', 'y'],
      'x é o maior · y é o menor',
    )
  if (i <= 108) {
    const w = S.w ?? 1
    return panel(
      'Monte um quadrado de área ' + a,
      svg(box(200 - w * 2, 95 - w * 2, 4 * w, 4 * w, blue)) + readout('Área', w * w),
      step('w', 'Lado', w, 1, 40),
    )
  }
  if (i <= 112 || (i >= 164 && i <= 167)) return polygon(a)
  if (i <= 116) return right(a, 0, b, 'b')
  if (i <= 120)
    return panel(
      'Raio ' + a + ' · monte o setor',
      svg(
        point(200, 94, 82, '#dddff2') +
          group(
            v,
            (k) =>
              '<path transform="rotate(' +
              90 * k +
              ' 200 94)" d="M200 94V12 A82 82 0 0 1 282 94Z" stroke="white" fill="' +
              blue +
              '"/>',
          ),
      ),
      step('v', 'Quartos', v, 0, 4) + readout('Ângulo', v * 90 + '°'),
    )
  if (i <= 124) return plane(i, 0)
  if (i <= 128) return areaScale(a, b)
  if (i <= 132) return balance(a, b, 1, c, 'Teste o mesmo x nas duas máquinas')
  if (i <= 136)
    return panel(
      'Procure o x que faz o divisor dar 0',
      big('x − ' + c + ' = ' + fmt(v - c).replace('-', '−')) +
        readout(
          'x³ + ' + a + 'x + ' + b,
          v === c && !win ? '?' : fmt(v ** 3 + a * v + b).replace('-', '−'),
        ),
      step('v', 'x', v, -8, 8),
    )
  if (i <= 140)
    return panel(
      'Escolha A e B. O resto vai para C',
      flex([v, u, a - v - u].map((x, k) => chip(letters[k] + ' · ' + x)).join('')),
      step('v', 'A', v, 0, a - u) +
        step('u', 'B', u, 0, a - v) +
        flex(
          btn(
            pa.includes(v + '-' + u) ? 'Já guardado' : 'Guardar',
            "mark('pa','" + v + '-' + u + "')",
            false,
            pa.includes(v + '-' + u) ? 'disabled' : '',
          ) + readout('Guardados', pa.length),
        ),
    )
  if (i === 145) return preserve(i, 0)
  if (i === 146) return logic(i, 0)
  if (i <= 150)
    return panel(
      'Marque a medida do meio',
      series(n, (x, k) => btn(x, 'edit({pick:' + k + '})', S.pick === k)),
      S.pick == null ? '' : readout('À esquerda · ' + S.pick, 'À direita · ' + (2 - S.pick)),
    )
  if (i <= 154)
    return panel(
      'A pirâmide e o prisma de mesma base e altura',
      svg(
        line(85, 135, 205, 176) +
          line(205, 176, 312, 132) +
          line(312, 132, 185, 90) +
          line(185, 90, 85, 135) +
          [
            [85, 135],
            [205, 176],
            [312, 132],
            [185, 90],
          ]
            .map((p) => line(...p, 200, 12, teal))
            .join('') +
          line(200, 12, 200, 133, pink) +
          txt(222, 71, b) +
          txt(157, 136, a),
      ),
      step('v', 'Terços do prisma', v, 0, 3) + bar(v, 3),
    )
  if (i <= 158)
    return system(
      [
        [2, 1, a],
        [1, 1, b],
      ],
      ['x', 'y'],
      'x é o inteiro · y é a meia-entrada',
    )
  if (i <= 162)
    return backwards(b, [
      ['× 2', (x) => 2 * x],
      ['+ ' + a, (x) => x + a],
    ])
  if (i === 163) {
    const ar = S.arr || Array(9).fill(0)
    return panel(
      'Preencha uma casa por vez',
      grid(3, 3, (k) => btn(ar[k] || '·', 'edit({at:' + k + '})', k === (S.at || 0))) +
        readout(
          'Somas das linhas',
          range(3)
            .map((k) => sum(ar.slice(k * 3, k * 3 + 3)))
            .join(' · '),
        ),
      series(range(10), (k) =>
        btn(
          k || 'Apagar',
          'edit({arr:' +
            JSON.stringify(ar.map((x, j) => (j === (S.at || 0) ? k : x))) +
            ',at:' +
            (((S.at || 0) + 1) % 9) +
            '})',
          false,
          k && ar.includes(k) ? 'disabled' : '',
        ),
      ),
    )
  }
  if (i <= 171)
    return panel(
      'Monte o número da esquerda para a direita',
      big(
        range(3)
          .map((k) => pa[k] ?? '□')
          .join(' '),
      ),
      series(n, (k) => select('pa', k)),
    )
  if (i <= 175)
    return balance(2, a, 0, b, 'Teste quanto vale cada peça', 'x + x + ' + a + ' = ' + b)
  if (i <= 179)
    return panel(
      'Marque os dois lugares',
      grid(Math.ceil(a / 2), 2, (k) =>
        k < a ? select('pa', k, S.view ? a - k : k + 1) : '<b></b>',
      ).replace('lattice', 'lattice counts'),
      swapView('Contar da esquerda', 'Contar da direita'),
    )
  if (i <= 183)
    return panel(
      'A coleção em 6 partes iguais',
      strip(6) + readout('Cada parte tem', a / 6) + readout('Marcadas', (pa.length * a) / 6),
      'Marque a metade. Depois, um terço das que ficaram livres.',
    )
  if (i <= 187) {
    const p = S.p ?? 1
    return panel(
      'A fila repete de 3 em 3',
      flex(group(p, (k) => chip('★●■'[k % 3] + ' ' + (k + 1)))),
      step('p', 'Até o lugar', p, 1, 12),
    )
  }
  if (i <= 191) return codes(b, a, 'ban')
  if (i <= 194) {
    let path = S.path || '',
      x = 0,
      y = 0,
      g = '',
      dx = 144 / Math.max(a, b)
    for (const c of path) {
      const ox = x,
        oy = y
      if (c === '→') x++
      else y++
      g += line(112 + ox * dx, 169 - oy * dx, 112 + x * dx, 169 - y * dx, pink, 5)
    }
    return panel(
      'Monte caminhos sem repetir',
      svg(
        group(a + 1, (k) => line(112 + k * dx, 169, 112 + k * dx, 169 - b * dx, '#c4c4d9')) +
          group(b + 1, (k) => line(112, 169 - k * dx, 112 + a * dx, 169 - k * dx, '#c4c4d9')) +
          g +
          point(112 + a * dx, 169 - b * dx, 7, teal),
      ) + big(path || '·'),
      flex(
        btn('→', "edit({path:'" + path + "→'})", false, x === a ? 'disabled' : '') +
          btn('↑', "edit({path:'" + path + "↑'})", false, y === b ? 'disabled' : '') +
          btn('Limpar', "edit({path:''})") +
          btn(
            'Guardar',
            "edit({pa:[...new Set([...(S.pa||[]),S.path])],path:''})",
            false,
            x === a && y === b ? '' : 'disabled',
          ),
      ) + readout('Caminhos', pa.length),
    )
  }
  if (i <= 198) return proportionChanges(a, b, c)
  if (i <= 202)
    return proportion(1, b, c, 'cm no mapa', 'cm de verdade', [
      'No mapa',
      'Cm de verdade',
      'Agora, no mapa',
    ])
  if (i <= 210)
    return panel(
      'As três colunas de cubinhos',
      blocks(
        3,
        1,
        c,
        range(c * 3).map((k) => (Math.floor(k / 3) < n[k % 3] ? (k % 3) + 1 : 0)),
      ),
      flex(btn('Ver por trás', 'edit({rot:!S.rot})', S.rot)),
    )
  if (i <= 214) return venn(a, b)
  if (i <= 222)
    return panel(
      'Complete até encher',
      info('Gramas na caixa', fmt(b + v), a * 1000, teal) + readout('Aguenta', a + ' kg'),
      flex(num('v', 'Pôr mais, em gramas', v, 0, 10000)),
    )
  if (i <= 226) {
    const time = 60 * a + b + v
    return panel(
      'Avance o relógio desde o começo do filme',
      big(Math.floor(time / 60) + 'h' + String(time % 60).padStart(2, '0')) + bar(v, c),
      step('v', 'Minutos', v, 0, c - 5, 5),
    )
  }
  if (i === 227) {
    const w = S.w || 1
    return panel(
      'Sempre 12 quadradinhos',
      svg(box(200 - w * 6, 95 - 72 / w, w * 12, 144 / w, teal)) +
        readout('Lados', w + ' × ' + 12 / w),
      series([1, 2, 3, 4, 6, 12], (x) => choice('w', x, x)),
    )
  }
  if (i <= 231)
    return panel(
      'Teste: resposta mais o que saiu',
      big(fmt(v) + ' + ' + fmt(b) + ' = ' + fmt(v + b)) + readout('Precisa dar', fmt(a)),
      flex(num('v', 'Sua resposta', v, 0, 9999)),
    )
  return remainder(a, b)
}
function proportionChanges(a, b, c) {
  return changeModel(a, b, -c)
}

const minus = (n) => (n < 0 ? ' − ' + fmt(-n) : ' + ' + fmt(n))
const coeff = (a, x) =>
  a === 1
    ? x
    : a === -1
      ? '−' + x
      : a === 0
        ? ''
        : Math.abs(a * 3 - Math.round(a * 3)) < 1e-10 && !Number.isInteger(a)
          ? coeff(Math.round(a * 3), x) + '/3'
          : fmt(a) + x
function expression(a, b, x = 'x') {
  return a ? coeff(a, x) + (b ? minus(b) : '') : fmt(b)
}
function lineGraph(rows, x, y, N, xy) {
  const d = 158 / N,
    X = (x) => 121 + x * d,
    Y = (y) => 172 - y * d
  let art = box(121, 14, 158, 158, '#fff')
  const inc = Math.max(1, Math.ceil(N / 9))
  for (let k = 0; k <= N; k += inc)
    art += line(X(k), 14, X(k), 172, '#dfdfec', 1) + line(121, Y(k), 279, Y(k), '#dfdfec', 1)
  art +=
    line(121, 172, 287, 172, blue, 2) +
    line(121, 9, 121, 172, blue, 2) +
    txt(297, 177, xy[0]) +
    txt(108, 14, xy[1]) +
    txt(110, 186, 0) +
    txt(274, 188, N) +
    txt(104, 33, N)
  art +=
    '<defs><clipPath id="graphArea"><rect x="121" y="14" width="158" height="158"/></clipPath></defs><g clip-path="url(#graphArea)">'
  rows.forEach(([a, b, c], k) => {
    art += line(X(0), Y(c / b), X(N), Y((c - a * N) / b), k ? pink : teal, 3)
  })
  art += '</g>'
  if (x >= 0 && x <= N && y >= 0 && y <= N)
    art +=
      line(X(x), 172, X(x), Y(y), blue, 1) +
      line(121, Y(y), X(x), Y(y), blue, 1) +
      point(X(x), Y(y), 7, '#4d3713') +
      point(X(x), Y(y), 5, gold)
  movePoint = (p) =>
    edit({
      u: Math.max(0, Math.min(N, Math.round((p.x - 121) / d))),
      v: Math.max(0, Math.min(N, Math.round((172 - p.y) / d))),
    })
  return svg(art).replace('model', 'model plot')
}
function systemPlot(rows, names, title) {
  const x = S.u ?? 1,
    y = S.v ?? 1,
    max = Math.max(...rows.map(([a, b, c]) => Math.abs(c / a))),
    N = Math.max(8, Math.ceil(max / 2) * 2)

  const forms = rows
    .map(
      ([a, b, c], k) =>
        '<div class="eqrow"><i style="background:' +
        (k ? pink : teal) +
        '"></i>' +
        coeff(a, names[0]) +
        (b < 0 ? ' − ' : ' + ') +
        coeff(Math.abs(b), names[1]) +
        ' = ' +
        c +
        '<strong>' +
        fmt(a * x + b * y) +
        (Math.abs(a * x + b * y - c) < 0.000001 ? ' ✓' : ' ≠ ' + c) +
        '</strong></div>',
    )
    .join('')
  return panel(
    title,
    forms + (S.graph ? lineGraph(rows, x, y, N, names) : ''),
    flex(
      num('u', names[0], x, -100, 100, 0.01) +
        num('v', names[1], y, -100, 100, 0.01) +
        btn(S.graph ? 'Esconder as retas' : 'Ver as retas', 'edit({graph:!S.graph})', S.graph),
    ),
  )
}
function linear(a, b, c, d, label, formula) {
  const x = S.v ?? 1,
    t = S.shift || 0,
    L = a * x + b - t,
    R = c * x + d - t,
    M = Math.max(Math.abs(L), Math.abs(R), 1),
    u = S.subtractX || 0
  const first = formula || expression(a, b) + ' = ' + expression(c, d)
  let A = L - u * x,
    B = R - u * x

  let controls = flex(
    num('v', 'x', x, -1000, 1000, 0.01) +
      (formula && !D.lab
        ? ''
        : btn('Tirar dos dois lados', 'edit({transform:!S.transform})', S.transform)),
  )
  let viz = big(first)
  if (S.transform) {
    viz += big(expression(a - u, b - t) + ' = ' + expression(c - u, d - t))
    controls += flex(
      num('subtractX', 'Tirar x', u, -100, 100, 0.01) +
        num('shift', 'Tirar número', t, -100, 100, 0.01),
    )
  } else {
    A = L + t
    B = R + t
    const Z = 2 * Math.max(1, Math.abs(A), Math.abs(B))
    viz += [A, B]
      .map(
        (val, k) =>
          '<div class="signed"><span style="background:' +
          (k ? pink : teal) +
          ';left:' +
          100 * (0.5 + Math.min(0, val) / Z) +
          '%;width:' +
          (100 * Math.abs(val)) / Z +
          '%"></span></div>',
      )
      .join('')
  }
  return panel(
    S.transform ? 'Tire o mesmo dos dois lados' : label,
    viz + big(fmt(A) + (Math.abs(A - B) < 1e-7 ? ' = ' : A > B ? ' > ' : ' < ') + fmt(B)),
    controls,
  )
}
function triangleBench(a, b, c, mode) {
  const hyp = mode === 'c',
    unknown = S.v ?? (hyp ? Math.max(a, b) : Math.max(1, Math.round(c - a))),
    other = hyp ? b : unknown
  const z = Math.max(a, other),
    k = 130 / z,
    X = 140 + a * k,
    Y = 158 - other * k
  const hypTest = hyp ? unknown : c,
    legs = a * a + other * other,
    area = hypTest * hypTest,
    g = Math.max(legs, area, 1)
  const diagram = svg(
    line(140, 158, X, 158, blue, 4) +
      line(140, 158, 140, Y, teal, 4) +
      line(140, Y, X, 158, pink, 4) +
      line(140, 147, 151, 147, blue, 2) +
      line(151, 147, 151, 158, blue, 2) +
      txt(111, (158 + Y) / 2, fmt(other)) +
      txt((140 + X) / 2, 180, fmt(a)) +
      txt((140 + X) / 2 + 29, (158 + Y) / 2 - 9, fmt(hypTest)),
  )
  const areas =
    info('Quadrados dos catetos', fmt(legs), g, teal) +
    info('Quadrado da hipotenusa', fmt(area), g, pink)

  return panel(
    hyp
      ? 'Catetos de ' + fmt(a) + ' e ' + fmt(b)
      : 'Hipotenusa de ' + fmt(c) + ' · cateto de ' + fmt(a),
    (S.squares ? areas : diagram) +
      readout(
        fmt(a) + '² + ' + fmt(other) + '² e ' + fmt(hypTest) + '²',
        fmt(legs) +
          (Math.abs(legs - area) < 0.00001 ? ' = ' : legs > area ? ' > ' : ' < ') +
          fmt(area),
      ),
    flex(
      num('v', hyp ? 'Hipotenusa' : 'Outro cateto', unknown, 0.001, 999, 0.001) +
        btn(S.squares ? 'Triângulo' : 'Ver as áreas', 'edit({squares:!S.squares})', S.squares),
    ),
  )
}
function hexDiagonals() {
  const n = 6,
    pts = range(n).map((k) => [
      200 + 84 * Math.sin((k * Math.PI) / 3),
      95 - 77 * Math.cos((k * Math.PI) / 3),
    ]),
    v = S.vertex || 0,
    sel = S.pa || []
  const g =
    group(6, (k) => line(...pts[k], ...pts[(k + 1) % n], blue)) +
    sel.map((k) => line(...pts[Math.floor(k / 6)], ...pts[k % 6], pink, 2)).join('') +
    group(
      6,
      (k) =>
        point(...pts[k], k === v ? 9 : 5, k === v ? gold : teal) +
        txt(200 + (pts[k][0] - 200) * 1.35, 100 + (pts[k][1] - 95) * 1.14, letters[k]),
    )

  return panel(
    'Escolha um canto e trace as diagonais',
    svg(g) + toggleRow('vertex', [...'ABCDEF'], v),
    flex(
      [2, 3, 4]
        .map((t) => {
          const y = (v + t) % 6,
            k = Math.min(v, y) * 6 + Math.max(v, y)
          return select('pa', k, letters[v] + letters[y])
        })
        .join(''),
    ) + readout('Diagonais traçadas', sel.length),
  )
}
function similar(a, b, k, triangle) {
  const P = S.scaleNum ?? 1,
    Q = S.scaleDen ?? 1,
    t = P / Q,
    ratio = S.stretchY ?? t,
    keep = !S.unlock,
    ty = keep ? t : ratio
  const w = a * t,
    h = b * ty,
    m = Math.min(123 / Math.max(a, w), 127 / Math.max(b, h))
  const shape = (x, w, h, c, label) =>
    '<polygon stroke="' +
    c +
    '" stroke-width="3" fill="' +
    c +
    '" fill-opacity=".15" points="' +
    x +
    ',152 ' +
    (x + w * m) +
    ',152 ' +
    (triangle ? '' : x + w * m + ',' + (152 - h * m) + ' ') +
    x +
    ',' +
    (152 - h * m) +
    '"/>' +
    txt(x + 55, 179, label)
  const art = svg(shape(59, a, b, blue, 'Antes') + shape(236, w, h, teal, 'Depois'))

  let ctl = flex(
    num('scaleNum', 'Vezes', P, 0.01, 1000, 0.01) +
      num('scaleDen', '÷', Q, 0.01, 1000, 0.01) +
      btn(
        keep ? 'Mudar só a altura' : 'Mudar os dois juntos',
        'edit({unlock:!S.unlock,stretchY:' + Number(t.toFixed(3)) + '})',
        !keep,
      ),
  )
  if (!keep) ctl += flex(num('stretchY', 'Altura vezes', ratio, 0, 100000, 0.001))
  return panel(
    triangle ? 'Ache quantas vezes o lado cresceu' : 'Teste quantas vezes cresceu',
    art + readout(fmt(a) + ' × ' + fmt(b) + ' →', fmt(w) + ' × ' + fmt(h)),
    ctl,
  )
}
function areaScale(k, b) {
  const n = S.mult ?? 1,
    m = 125 / n
  return panel(
    'Cada triângulo tem área ' + b,
    svg(
      group(n, (row) =>
        group(
          n - row,
          (col) =>
            '<path d="M' +
            (130 + m * col) +
            ' ' +
            (153 - m * row) +
            'h' +
            m +
            'l-' +
            m +
            ' -' +
            m +
            'Z" fill="' +
            teal +
            '" stroke="white"/>' +
            (col + row < n - 1
              ? '<path d="M' +
                (130 + m * col + m) +
                ' ' +
                (153 - m * row) +
                'v-' +
                m +
                'h-' +
                m +
                'Z" fill="' +
                blue +
                '" stroke="white"/>'
              : ''),
        ),
      ),
    ),
    step('mult', 'Lados vezes', n, 1, 5) + readout('Triângulos iguais', n * n),
  )
}

function revisedTool() {
  const { i, j, q } = D
  if (D.kind === 'ordering' || D.vis) return tool()
  if (i === 0 && j === 4) return banner()
  if (i === 0 && j === 1) return pin()
  if (i === 2 && j === 9) return distinctPairs()
  if (i === 1 && j === 3) return integerTriangle()
  if ((i === 24 && j === 5) || (i === 25 && j === 3) || (i === 26 && j === 4)) return diamond(i, j)
  if (i === 90 || i === 89) return tool()
  if (i === 30 && j === 7) return nestedPercent()
  if ((i === 30 && j === 6) || (i === 32 && j === 3) || (i === 32 && j === 7))
    return ratioChange(i, j)
  if ((i === 19 && j === 1) || (i === 19 && j === 3)) return trueOrFalse(j)
  if (i === 7 && j === 3) return mirrorTriangle()
  if (i === 5 && [0, 1, 2, 5].includes(j)) return plotRoute(j)
  if (i === 15 && j === 7) return ring()
  if (i === 16 && j === 3) return knight()
  if (i === 19 && j === 4) return suspects()
  if ((i === 19 && j === 7) || (i === 21 && j === 9) || i === 146) return counterExample(i === 146)
  if (i === 7 && j === 5) return mirrorLine()
  if (i === 26 && j === 3) return splitSquare()
  if (
    (i === 30 && j === 3) ||
    (i === 33 && j === 9) ||
    (i === 35 && j === 2) ||
    (i === 36 && j === 2)
  )
    return percentageDifference(...{ 30: [80, 90], 33: [5, 10], 35: [12, 18], 36: [40, 50] }[i])
  if (i === 43 && j === 4) return clockwork()
  if (i === 72 || i === 73) return bundles(i)
  if (i === 81 && D.transfer) return alternateLogic()
  if (i === 86) return pythagoreanSquares()
  if (i >= 141 && i <= 144) return urn(...nums())
  if (i >= 203 && i <= 206) return cutout(...nums())
  if (i === 5 && j === 7) return corner()
  if (i === 91) return modularTriplet()
  if (i >= 232 && i <= 235) return partialAreas(...nums())
  return tool()
}
function figure(points, color, code) {
  return (
    '<polygon points="' +
    points.map((p) => p.join(',')).join(' ') +
    '" fill="' +
    color +
    '" fill-opacity=".16" stroke="' +
    color +
    '" stroke-width="2"/>' +
    points
      .map(
        (p, k) =>
          point(...p, 4, color) +
          (code ? txt(p[0] + (p[0] < 200 ? -14 : 14), p[1] + 4, letters[k] + code) : ''),
      )
      .join('')
  )
}
function mirrorTriangle() {
  const p = [
      [1, 2],
      [4, 2],
      [4, 6],
    ],
    k = S.at || 0,
    now = S.image || p,
    f = ([x, y]) => [200 + 13 * x, 95 - 13 * y],
    [x, y] = now[k],
    move = (a) => 'edit({image:' + JSON.stringify(now.map((v, r) => (r === k ? [a, y] : v))) + '})'
  const g =
    group(
      13,
      (k) =>
        line(122, 17 + k * 13, 278, 17 + k * 13, '#dbe0ee', 1) +
        line(122 + k * 13, 17, 122 + k * 13, 173, '#dbe0ee', 1),
    ) +
    line(90, 95, 310, 95, blue, 2) +
    line(200, 7, 200, 184, blue, 2) +
    txt(321, 99, 'x') +
    txt(211, 15, 'y') +
    figure(p.map(f), teal, ' ') +
    figure(now.map(f), pink, '′')
  return panel(
    'Leve cada canto para o outro lado do espelho',
    svg(g) + readout('Canto ' + letters[k] + '′', '(' + x + ', ' + y + ')'),
    toggleRow('at', ['A′', 'B′', 'C′'], k) +
      flex(
        btn('←', move(x - 1), false, x <= -6 ? 'disabled' : '') +
          btn('→', move(x + 1), false, x >= 6 ? 'disabled' : ''),
      ),
  )
}
function mirrorLine() {
  const x = S.x ?? 7,
    ax = 2
  return panel(
    'A reta vertical passa por x = 2',
    svg(
      line(40, 100, 360, 100, blue, 2) +
        line(200, 20, 200, 160, teal) +
        txt(200, 182, 'x = 2') +
        group(17, (k) => line(40 + 20 * k, 96, 40 + 20 * k, 104, blue, 2)) +
        point(300, 100, 7, blue) +
        point(160 + x * 20, 100, 6, pink) +
        txt(300, 78, '(7, 3)') +
        txt(160 + x * 20, 134, '(' + x + ', 3)'),
    ),
    step('x', 'x', x, -6, 10) + readout('Distância até a reta', Math.abs(x - ax)),
  )
}
function corner() {
  const v = S.corner || 0,
    pts = [
      [-2, 1],
      [4, 1],
      [4, 4],
      [
        [-2, 1],
        [-2, 4],
        [-2, -4],
        [4, -2],
      ][v],
    ]
  return panel(
    'Teste onde fechar o retângulo',
    svg(
      line(75, 125, 320, 125, blue, 2) +
        line(160, 15, 160, 178, blue, 2) +
        figure(
          pts.map(([x, y]) => [160 + 21 * x, 125 - 21 * y]),
          teal,
          '',
        ),
    ),
    toggleRow('corner', ['Início', '(−2, 4)', '(−2, −4)', '(4, −2)'], v),
  )
}
function plotRoute(j) {
  let start = [[-3, 2], [1, 1], [0, 0], null, null, [0, 0]][j],
    dest = [[5, 2], null, [4, 3], null, null, [2, 2]][j],
    xy = [...start],
    path = S.path2 || '',
    trails = S.trails || []
  let f = ([x, y]) => [180 + x * 21, 131 - y * 21],
    g =
      group(13, (k) => line(75 + 21 * k, 26, 75 + 21 * k, 173, '#dce2ed', 1)) +
      group(8, (k) => line(75, 26 + 21 * k, 327, 26 + 21 * k, '#dce2ed', 1)) +
      line(75, 131, 327, 131, blue, 2) +
      line(180, 26, 180, 173, blue, 2)
  const steps = [
      [0, 1],
      [1, 0],
      [0, -1],
      [-1, 0],
    ],
    keys = '↑→↓←'
  for (const c of path) {
    const next = xy.map((x, k) => x + steps[keys.indexOf(c)][k])
    g += line(...f(xy), ...f(next), pink, 4)
    xy = next
  }
  g +=
    point(...f(start), 6, blue) +
    (dest ? point(...f(dest), 7, teal) : '') +
    point(...f(xy), 5, gold)
  const ok = dest && xy.join() === dest.join(),
    left = j === 5 ? 4 : 30
  let control = flex(
    steps
      .map(([a, b], k) =>
        btn(
          keys[k],
          "edit({path2:'" + path + keys[k] + "'})",
          false,
          xy[0] + a < -5 || xy[0] + a > 7 || xy[1] + b < -2 || xy[1] + b > 5 || path.length >= left
            ? 'disabled'
            : '',
        ),
      )
      .join('') +
      btn('Desfazer', "edit({path2:'" + path.slice(0, -1) + "'})", false, path ? '' : 'disabled'),
  )
  if (j === 5)
    control +=
      flex(
        btn(
          'Guardar caminho',
          "edit({trails:[...(S.trails||[]),S.path2],path2:''})",
          false,
          ok && !trails.includes(path) ? '' : 'disabled',
        ) + btn('Limpar', "edit({path2:''})"),
      ) + readout('Caminhos', trails.length)
  return panel(
    dest ? 'Leve o ponto amarelo até o verde' : 'Mova o robô, passo a passo',
    svg(g) +
      readout('Casas andadas · ' + path.length, '(' + xy.join(', ').replaceAll('-', '−') + ')'),
    control,
  )
}
function ring() {
  const a = S.ring || [1, 2, 3, 4, 5, 6]

  return panel(
    'Toque no + entre dois vizinhos',
    '<div class="ring">' +
      a
        .map((v, k) => {
          const p = (k * Math.PI) / 3,
            t = p + Math.PI / 6,
            h = (x, r) => 'left:' + (50 + r * Math.sin(x)) + '%;top:' + (50 - r * Math.cos(x)) + '%'
          return (
            '<b style="' +
            h(p, 36) +
            '">' +
            v +
            '</b>' +
            btn(
              '+',
              'edit({ring:' +
                JSON.stringify(a.map((x, i) => x + Number(i === k || i === (k + 1) % 6))) +
                '})',
              false,
              'aria-label="Somar 1 a ' + v + ' e ' + a[(k + 1) % 6] + '" style="' + h(t, 39) + '"',
            )
          )
        })
        .join('') +
      '<span class="circleSum">Soma<br>' +
      sum(a) +
      '</span></div>',
  )
}
function knight() {
  const a = S.moves || [1],
    p = a.at(-1)
  const can = (k) =>
    Math.abs((k % 8) - (p % 8)) * Math.abs(Math.floor(k / 8) - Math.floor(p / 8)) === 2 &&
    a.length < 8
  return panel(
    'Mova o cavalo pelas casas marcadas',
    grid(8, 8, (k) =>
      btn(
        k === p ? '♞' : can(k) ? '•' : '',
        'edit({moves:[...(S.moves||[1]),' + k + ']})',
        false,
        (can(k) ? '' : 'disabled ') +
          'aria-label="Linha ' +
          (1 + Math.floor(k / 8)) +
          ', coluna ' +
          ((k % 8) + 1) +
          '"',
      ).replace('class="', 'class="' + (((k % 8) + Math.floor(k / 8)) % 2 ? '' : 'shade ')),
    ).replace('lattice', 'lattice counts horse'),
    flex(
      btn('Desfazer', 'edit({moves:S.moves.slice(0,-1)})', false, a.length > 1 ? '' : 'disabled') +
        '<b>Saltos · ' +
        (a.length - 1) +
        ' / 7</b>',
    ),
  )
}
function suspects() {
  const t = S.who || 0,
    v = [t === 1, t !== 1, t === 0],
    labels = ['Dedé', 'Júlio', 'Debinha']
  return panel(
    'E se quem comeu fosse…',
    toggleRow('who', labels, t) +
      v.map((x, k) => readout(labels[k] + ' disse', x ? 'verdade' : 'mentira')).join(''),
    readout('Mentiras', v.filter((x) => !x).length),
  )
}
function counterExample(card) {
  const a = S.condition,
    b = S.consequence,
    ready = a !== undefined && b !== undefined,
    verdict = (broken) => (ready ? (broken ? 'falha aqui' : 'continua valendo') : '?')
  return panel(
    card ? 'Monte um cartão' : 'Monte um dia',
    toggleRow('condition', card ? ['Outra forma', 'Triângulo'] : ['Sem chuva', 'Com chuva'], a) +
      toggleRow(
        'consequence',
        card ? ['Sem listras', 'Listrado'] : ['Chão seco', 'Chão molhado'],
        b,
      ) +
      readout(card ? 'Triângulo → listrado' : 'Chove → molha', verdict(a && !b)) +
      readout(card ? 'Listrado → triângulo' : 'Molhado → choveu', verdict(b && !a)),
  )
}
function splitSquare() {
  const v = S.v ?? 5,
    r = Math.min(v * 8, 77)
  return panel(
    'A diagonal forma dois triângulos iguais',
    svg(
      box(200 - r, 95 - r, 2 * r, 2 * r, '#b9dfea') +
        line(200 - r, 95 - r, 200 + r, 95 + r, pink, 4) +
        txt(200, 91, 'd') +
        txt(200, 113 + r, fmt(v)),
    ),
    flex(num('v', 'Lado', v, 0.01, 9, 0.01)) +
      readout('Diagonal × diagonal', fmt(2 * v * v) + ' · precisa dar 100'),
  )
}
function percentageDifference(x, y) {
  const k = S.rel
  return panel(
    'O que a pergunta quer?',
    info('Antes', x + '%', 100, blue) +
      info('Depois', y + '%', 100, teal) +
      big(k === undefined ? '?' : k ? '(' + y + ' − ' + x + ') ÷ ' + x + ' × 100' : y + ' − ' + x),
    toggleRow('rel', ['Pontos percentuais', 'Aumento em %'], k),
  )
}
function clockwork() {
  const v = S.hr ?? 0,
    a = ((v + 9) * Math.PI) / 6
  return panel(
    'Avance 1 hora ou uma volta inteira',
    svg(
      group(12, (k) =>
        txt(200 + 79 * Math.sin((k * Math.PI) / 6), 99 - 79 * Math.cos((k * Math.PI) / 6), k || 12),
      ) +
        line(200, 95, 200 + 58 * Math.sin(a), 95 - 58 * Math.cos(a), pink, 5) +
        point(200, 95),
    ),
    flex(
      btn('−1', 'edit({hr:' + (v - 1) + '})', false, v ? '' : 'disabled') +
        btn('+1', 'edit({hr:' + (v + 1) + '})') +
        btn('+12', 'edit({hr:' + (v + 12) + '})'),
    ) + readout('Horas passadas', v),
  )
}
function bundles(i) {
  const { n, divisor: b } = S,
    v = S.v || 0
  if (i === 72)
    return panel(
      'Forme grupos de ' + b,
      flex(
        group(
          n,
          (k) =>
            '<i class="unit ' +
            (k < v * b ? 'bundled' : '') +
            '" style="--tone:' +
            (Math.floor(k / b) % 2 ? blue : teal) +
            '"></i>',
        ),
      ) + readout('Sem grupo', n - v * b),
      step('v', 'Grupos', v, 0, Math.floor(n / b)),
    )
  const t = S.pred ?? 0
  return panel(
    'Junte até dar ' + n,
    big(v + ' × ' + b + ' + ' + t + ' = ' + (v * b + t)) +
      readout('Ainda faltam', fmt(n - v * b - t).replace('-', '−')),
    step('v', 'Caixas', v, 0, Math.ceil(n / b)) + step('pred', 'Fora da caixa', t, 0, b - 1),
  )
}
function alternateLogic() {
  const on = S.pa || [0, 4]
  return panel(
    'Problemas 1, 2 e 3: toque no que cada aluno resolveu',
    range(4)
      .map((k) =>
        flex(
          '<b>Aluno ' +
            (k + 1) +
            '</b>' +
            group(3, (t) => {
              const h = k * 3 + t
              return btn(
                String(t + 1),
                'edit({pa:' +
                  JSON.stringify(on.includes(h) ? on.filter((x) => x !== h) : [...on, h]) +
                  '})',
                on.includes(h),
                'aria-label="Aluno ' + (k + 1) + ', problema ' + (t + 1) + '"',
              )
            }),
        ),
      )
      .join('') +
      readout(
        '“Existe um problema que ninguém resolveu”',
        range(3).some((t) => !on.some((h) => h % 3 === t)) ? 'Verdadeira' : 'Falsa',
      ),
  )
}
function pythagoreanSquares() {
  const a = S.a,
    b = S.b,
    n = S.layer || 0,
    p = [
      [0, 0],
      [a, 0],
      [0, -b],
    ],
    squares = [
      [
        [0, 0],
        [a, 0],
        [a, a],
        [0, a],
      ],
      [
        [0, 0],
        [0, -b],
        [-b, -b],
        [-b, 0],
      ],
      [
        [a, 0],
        [0, -b],
        [b, -a - b],
        [a + b, -a],
      ],
    ]
  const m = 162 / Math.max(a + 2 * b, 2 * a + b),
    f = ([x, y]) => [200 + (x - a / 2) * m, 95 + (y + b / 2) * m]
  const g =
    figure(p.map(f), blue, '') +
    group(n, (k) => figure(squares[k].map(f), [blue, teal, pink][k], ''))
  return panel(
    'Monte um quadrado em cada lado',
    svg(g) + big((n >= 1 ? a + '²' : '?') + ' + ' + (n >= 2 ? b + '²' : '?') + ' = hipotenusa²'),
    step('layer', 'Quadrados', n, 0, 3),
  )
}
function urn(a, b) {
  const t = S.draw || [],
    A = a - t.filter((x) => x === 'A').length,
    B = b - t.filter((x) => x === 'B').length

  return panel(
    'Tire duas peças, sem devolver',
    flex(dots(A, 0, 'A') + dots(B, 1, 'B')) +
      readout('Retiradas', t.join(' → ') || 'Nenhuma') +
      readout('Chance de A agora', t.length < 2 ? A + '/' + (A + B) : 'já tirou duas'),
    flex(
      ['A', 'B']
        .map((x, k) =>
          btn(
            'Retirar ' + x,
            "edit({draw:[...(S.draw||[]),'" + x + "']})",
            false,
            t.length === 2 || ![A, B][k] ? 'disabled' : '',
          ),
        )
        .join('') + btn('Começar de novo', 'edit({draw:[]})'),
    ),
  )
}
function cutout(a, b, c, d) {
  const m = Math.min(270 / a, 140 / b),
    x = 200 - (a * m) / 2,
    y = 88 - (b * m) / 2
  return panel(
    'A placa e o recorte',
    svg(
      box(x, y, a * m, b * m, '#b7dde9') +
        box(x, y, c * m, d * m, S.cut ? 'white' : pink) +
        txt(200, y + b * m + 20, a) +
        txt(x - 12, 94, b) +
        txt(x + (c * m) / 2, y + 18, c) +
        txt(x + c * m + 10, y + (d * m) / 2, d),
    ),
    flex(btn(S.cut ? 'Pôr de volta' : 'Tirar o recorte', 'edit({cut:!S.cut})', S.cut)) +
      big(a + ' × ' + b + (S.cut ? ' − ' + c + ' × ' + d : '')),
  )
}
function modularTriplet() {
  const t = S.v ?? 0,
    x = 5 * t + 2
  return panel(
    'Escolha um número que deixa resto 2',
    big(x + ' = 5 × ' + t + ' + 2') + chain([x, '× 3 + 1', 3 * x + 1]),
    step('v', 'Grupos de 5', t, 0, 15),
  )
}
function partialAreas(a, b) {
  const x = a - (a % 10),
    y = b - (b % 10),
    w = [x, a - x, x, a - x],
    h = [y, y, b - y, b - y],
    sel = S.pa || []
  return panel(
    'Toque em cada parte para ver a área',
    '<div class="areas" style="grid-template-columns:' +
      x +
      'fr ' +
      (a - x) +
      'fr;grid-template-rows:' +
      y +
      'fr ' +
      (b - y) +
      'fr">' +
      group(4, (k) => select('pa', k, sel.includes(k) ? w[k] * h[k] : w[k] + ' × ' + h[k])) +
      '</div>',
    readout('As quatro juntas', win ? a * b : '?'),
  )
}

function finishStage() {
  const { i, j } = D
  const active = get('board')
  for (const b of active.querySelectorAll('button')) {
    if (b.classList.contains('on')) b.setAttribute('aria-pressed', 'true')
    if (b.closest('.lattice') && b.textContent === '·')
      b.ariaLabel = 'Casa ' + (Array.from(b.parentElement.children).indexOf(b) + 1)
  }
  if (i === 66 && get('num')) get('num').placeholder = 'x; y'
  for (const b of get('board').querySelectorAll('button')) {
    const l = b.textContent.trim(),
      names = { '↑': 'Subir', '↓': 'Descer', '←': 'Esquerda', '→': 'Direita' }
    if (names[l]) b.setAttribute('aria-label', names[l])
    if (l === '·' && !b.ariaLabel)
      b.setAttribute(
        'aria-label',
        'Posição ' + (Array.from(b.parentElement.children).indexOf(b) + 1),
      )
  }
  if (!get('feedback').hasAttribute('aria-live'))
    get('feedback').setAttribute('aria-live', 'polite')
  if (!win && !review && get('num') && [62, 64].includes(i)) get('num').placeholder = 'Coordenada x'
  if (!win && !review && D.kind === 'numeric' && fractionInput())
    get('num').placeholder = 'Exemplo de fração · 3/5'
  if (win || review)
    active.querySelectorAll('button').forEach((b) => {
      b.setAttribute('tabindex', '-1')
    })
}
// Valor pedido pelos laboratórios que podem dar número quebrado.
function labValue() {
  const { p, q } = S
  if (!D.lab) return null
  if (D.i === 52) return S.work / S.workers
  if (D.i === 58) return S.base / (1 + S.change / 100)
  if ((D.i === 65 || D.i === 67) && S.a !== S.c) return (S.d - S.b) / (S.a - S.c)
  if (D.i === 84) return Math.sqrt(S.target === 'left' ? p * (p + q) : p * q)
  if (D.i === 89) return Math.hypot(S.width, S.depth, S.height)
  return null
}
function localSlip() {
  const i = D.i,
    j = D.j,
    t = number(ans)
  if (D.o.length) return ''
  if (i === 66) {
    const [x, y, extra] = String(ans).split(';').map(number)
    if (extra !== undefined || !Number.isFinite(x) || !Number.isFinite(y))
      return 'Escreva os dois valores com ponto e vírgula entre eles: x; y.'
    return (
      'Com x = ' +
      fmt(x) +
      ' e y = ' +
      fmt(y) +
      ', a primeira linha dá ' +
      fmt(S.a * x + S.b * y) +
      ' e a segunda dá ' +
      fmt(S.d * x + S.e * y) +
      '. Elas precisam dar ' +
      S.c +
      ' e ' +
      S.f +
      '.'
    ).replaceAll('-', '−')
  }
  if (!Number.isFinite(t)) return ''
  // Perguntas de resposta quebrada: quem arredondou acertou a conta.
  const exact =
    i >= 141 && i <= 144
      ? nums().reduce((a, b) => (a * (a - 1)) / ((a + b) * (a + b - 1)))
      : i === 40 && j === 1
        ? 28 / 3
        : i === 49 && j === 2
          ? 4 / 3
          : null
  if (exact != null && roundedFrom(exact))
    return 'Sua conta está certa! Agora escreva o valor exato, como fração.'
  const target = labValue()
  if (target != null && decimals() < (i === 84 ? 3 : 4) && roundedFrom(target))
    return (
      'Está quase! Escreva com ' +
      (i === 84 ? 3 : 4) +
      ' casas decimais' +
      (i === 65 || i === 67 ? ', ou em fração.' : '.')
    )
  return ''
}

const strategyNames = ['Desenho', 'Tabela', 'Cálculo', 'Teste de casos']
function strategyPicker() {
  if (win) return ''
  const n = book.notes[game]
  return (
    '<label>Como quero testar minha ideia?</label><div class="planBox">' +
    strategyNames
      .map((s, k) =>
        btn(s, 'plan(' + k + ')', n.strategy === k, 'aria-pressed="' + (k === n.strategy) + '"'),
      )
      .join('') +
    '</div>'
  )
}
function plan(k) {
  const n = book.notes[game]
  n.strategy = n.strategy === k ? null : k
  save()
  get('records')
    .querySelectorAll('.planBox button')
    .forEach((b, i) => {
      b.classList.toggle('on', n.strategy === i)
      b.setAttribute('aria-pressed', String(i === n.strategy))
    })
}
function banner() {
  const cols = ['#167dae', '#079069', '#f4b829', '#cd3d68', '#673dc6'],
    names = ['Azul', 'Verde', 'Amarela', 'Rosa', 'Roxa'],
    picked = S.flag || []

  return panel(
    'Monte uma bandeira sem repetir cores',
    svg(
      line(87, 22, 87, 176, '#252842', 5) +
        group(3, (k) => box(91, 22 + 43 * k, 218, 41, cols[picked[k]] || '#dbe0ed')),
    ),
    flex(
      cols
        .map((c, k) =>
          btn(
            '<span style="display:block;width:23px;height:23px;border-radius:7px;background:' +
              c +
              '"></span>',
            "mark('flag'," + k + ')',
            picked.includes(k),
            'aria-label="' +
              names[k] +
              '" ' +
              (picked.length === 3 && !picked.includes(k) ? 'disabled' : ''),
          ),
        )
        .join(''),
    ) +
      readout(
        'Cores que sobram',
        range(3)
          .map((k) => (picked.length >= k ? 5 - k : '?'))
          .join(' × '),
      ),
  )
}
function pin() {
  const s = S.code || '',
    pool = S.pool || []

  return panel(
    'Monte senhas de três posições',
    big(s.padEnd(3, '_').split('').join('  ')) +
      flex(
        group(3, (k) =>
          btn(k + 1, "edit({code:'" + s + (k + 1) + "'})", false, s.length === 3 ? 'disabled' : ''),
        ) + btn('Apagar', "edit({code:'" + s.slice(0, -1) + "'})"),
      ),
    flex(
      btn(
        'Guardar senha',
        "edit({pool:[...(S.pool||[]),S.code],code:''})",
        false,
        s.length < 3 || pool.includes(s) ? 'disabled' : '',
      ),
    ) + readout(pool.includes(s) ? 'Essa senha já existe' : 'Senhas diferentes', pool.length),
  )
}
function distinctPairs() {
  const a = S.ten ?? 0,
    b = S.unit ?? 7
  return panel(
    'Procure um número que não serve',
    big('' + a + b) +
      readout('Dois algarismos?', a ? 'Sim' : 'Não') +
      readout('Diferentes?', a === b ? 'Não' : 'Sim'),
    step('ten', 'Dezena', a, 0, 9) + step('unit', 'Unidade', b, 0, 9),
  )
}
function integerTriangle() {
  const a = S.p0 ?? 1,
    b = S.p1 ?? 2,
    c = 9 - a - b,
    ok = c > 0 && Math.max(a, b, c) * 2 < 9,
    trial = [a, b, c].sort((x, y) => x - y).join(' · '),
    r = S.trials || []

  return panel(
    'Os três lados somam 9',
    chain([a, b, c]) +
      readout('Este', c < 1 ? 'Passou de 9' : ok ? 'Fecha um triângulo' : 'Não fecha'),
    flex(
      num('p0', 'A', a, 1, 7) +
        num('p1', 'B', b, 1, 7) +
        btn(
          r.includes(trial) ? 'Já guardado' : 'Guardar',
          "edit({trials:[...(S.trials||[]),'" + trial + "']})",
          false,
          !ok || r.includes(trial) ? 'disabled' : '',
        ),
    ) + readout('Triângulos', r.length),
  )
}
function diamond(i, j) {
  const a = i === 24 ? 15 : i === 25 ? 6 : 12,
    b = i === 24 ? 20 : (S.half ?? 4),
    d = 79 / Math.max(a, b),
    t = S.lines,
    pts = [
      [200, 95 - a * d],
      [200 + b * d, 95],
      [200, 95 + a * d],
      [200 - b * d, 95],
    ]

  return panel(
    'As diagonais se cortam no meio',
    svg(
      figure(pts, blue, '') +
        (t
          ? line(...pts[0], ...pts[2], teal) +
            line(...pts[1], ...pts[3], teal) +
            txt(183, 95 - (a * d) / 2, a) +
            txt(200 + (b * d) / 2, 116, b)
          : ''),
    ),
    flex(
      btn(t ? 'Esconder diagonais' : 'Traçar diagonais', 'edit({lines:!S.lines})', t) +
        (i !== 24 ? num('half', 'Outra metade', b, 1, 30) : ''),
    ) + (t ? readout('Lado × lado', a + '² + ' + b + '²') : ''),
  )
}
function nestedPercent() {
  const n = S.crowd ?? 200
  return panel(
    'Teste com um número de estudantes',
    info('Escola toda', n, n, blue) +
      info('60% fazem esporte', fmt(n * 0.6), n, teal) +
      readout('25% desses jogam vôlei', '?'),
    flex(num('crowd', 'Estudantes', n, 100, 1000, 100)),
  )
}
function ratioChange(i, j) {
  const [a, b] = i === 30 ? [40, 100] : j === 3 ? [80, 68] : [60000, 50000],
    model = S.reference,
    big1 = Math.max(a, b),
    small = Math.min(a, b)
  return panel(
    'Compare a mudança com qual valor?',
    info('Começo', fmt(a), big1, blue) +
      info('Fim', fmt(b), big1, teal) +
      big(
        '(' +
          fmt(big1) +
          ' − ' +
          fmt(small) +
          ') ÷ ' +
          (model === undefined ? '?' : fmt(model ? b : a)) +
          ' × 100',
      ),
    toggleRow('reference', ['O do começo', 'O do fim'], model),
  )
}
function trueOrFalse(j) {
  const l = j === 1 ? ['Debinha', 'Dedé'] : ['1ª', '2ª', '3ª', '4ª', '5ª'],
    m = S.lies || []

  return panel(
    'Toque em quem mente',
    series(l, (x, k) =>
      btn(
        x + ' · ' + (m.includes(k) ? 'Mente' : 'Verdade'),
        "mark('lies'," + k + ')',
        m.includes(k),
        j === 3 && !k ? 'disabled' : '',
      ),
    ),
    readout('Quem mente', m.length),
  )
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
})
