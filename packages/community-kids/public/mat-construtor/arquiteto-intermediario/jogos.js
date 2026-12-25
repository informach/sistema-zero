function tool() {
  const { i, j, q, kind } = D,
    n = (q.replace(/\.(?=\d{3}\b)/g, '').match(/\d+/g) || []).map(Number)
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
      readout('Passos', r.length + ' / ' + D.order.length),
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
const nums = (a, l) =>
  flex(a.map((z, j) => num('p' + j, l[j], S['p' + j] ?? z, -1000000, 1000000, 0.01)).join(''))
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
function enumerate(list, title, lab = false) {
  const marked = S.selected || [],
    initials = [...new Set(list.map((x) => x[0]))],
    subset = list.length > 20 ? list.filter((x) => x[0] === initials[S.prefix || 0]) : list
  if (lab && marked.length !== list.length)
    ready = marked.length
      ? 'Você marcou ' +
        marked.length +
        '. Ainda faltam casos no quadro.' +
        (list.length > 20 ? ' Veja também os outros grupos.' : '')
      : 'Antes de conferir, marque no quadro cada caso que você contou.'
  return panel(
    title,
    (list.length > 20
      ? toggleRow(
          'prefix',
          initials.map(
            (c) =>
              c +
              '…' +
              (list.filter((x) => x[0] === c).every((x) => marked.includes(x)) ? ' ✓' : ''),
          ),
          S.prefix || 0,
        )
      : '') +
      '<div class="cases ' +
      (list[0].length > 4 ? 'words' : '') +
      '">' +
      subset.map((w) => btn(w, "mark('selected','" + w + "')", marked.includes(w))).join('') +
      '</div>',
    readout('Distintos marcados', marked.length),
  )
}
function venn(a, b, c) {
  const v = S.v ?? 0
  tip =
    'Quem participa dos dois grupos aparece nas duas contagens. Quantas vezes deve entrar no total?'
  return panel(
    'Ajuste a interseção',
    svg(
      '<circle cx="144" cy="93" r="85" fill="' +
        blue +
        '" opacity=".22"/><circle cx="256" cy="93" r="85" fill="' +
        pink +
        '" opacity=".22"/>' +
        txt(120, 80, 'Só A') +
        txt(280, 80, 'Só B') +
        txt(120, 108, a - v) +
        txt(280, 108, b - v) +
        txt(200, 100, v),
    ),
    step('v', 'Nos dois', v, 0, Math.min(a, b)) +
      readout('A · ' + a + '   B · ' + b, 'Em comum no enunciado · ' + c),
  )
}
function countGrid(mx, min = 1, why = 'Marque os números que atendem à regra') {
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
    ) + readout('Total marcado', pa.length),
  )
}
function counting(i, j) {
  if (i === 0 && j === 0)
    return codes(4, 3).replace('Lista A × lista B', 'Pães A, B e C × recheios de 1 a 4')
  if ((i === 1 && j === 5) || (i === 3 && j === 1)) return venn(18, 15, i === 1 ? 8 : 6)
  if (i === 1 && j === 2) {
    const a = S.a || 0,
      b = S.b || 0
    return panel(
      'Duas notas possíveis',
      big('R$ ' + (2 * a + 5 * b)) + flex(dots(a) + dots(b, 1)),
      step('a', 'R$ 2', a, 0, 5) + step('b', 'R$ 5', b, 0, 2),
    )
  }
  if (i === 1 && j === 3) {
    const a = S.p0 ?? 1,
      b = S.p1 ?? 2,
      c = 9 - a - b
    return panel(
      'Fixe o perímetro',
      chain([a, b, c]) +
        big(
          Math.min(a, b, c) > 0 && 2 * Math.max(a, b, c) < 9 ? 'Fecha um triângulo' : 'Não fecha',
        ),
      flex(num('p0', 'Lado A', a, 1, 7) + num('p1', 'Lado B', b, 1, 7)),
    )
  }
  if (i === 1 && j === 6) {
    const size = S.size || 1,
      a = S.pa || []
    return panel(
      'Marque o canto superior esquerdo',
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
      'Sem repetir · agrupe pela primeira letra',
    )
  if ((i === 3 && j === 2) || (i === 4 && j === 2))
    return enumerate(
      perm(i === 3 ? 'ARARA' : 'AAAVV'),
      i === 3 ? 'Troque as letras' : 'A = azul · V = verde',
    )
  if (i === 4)
    return panel(
      'Linha · presidente / coluna · vice',
      grid(5, 5, (k) =>
        k < 5 || k % 6 === 0
          ? '<b>×</b>'
          : select('pa', k, letters[Math.floor(k / 5)] + letters[k % 5]),
      ),
      readout('Duplas com cargos', (S.pa || []).length),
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
  tip =
    'Conte as opções disponíveis em cada posição depois das restrições. Veja se repetir é permitido.'
  return panel(
    'Quantas opções sobram por posição?',
    big(a.join(' × ') + ' = ' + disclose(a.reduce((x, y) => x * y))),
    flex(max.map((m, k) => num('v' + k, ['1ª', '2ª', '3ª', '4ª'][k], a[k], 1, m)).join('')),
  )
}
function balance(a, b, c, d, label = 'Teste um valor de x', formula = '') {
  return linear(a, b, c, d, label, formula)
}

function system(rows, names = ['x', 'y']) {
  return systemPlot(rows, names)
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
    )
  if (i === 11 && j === 7)
    return panel(
      'O valor cabe no contexto?',
      chain(['25', '÷ 2', '12,5']) + toggleRow('context', ['Ingressos', 'Metros'], S.context || 0),
      S.context
        ? 'Uma medida pode incluir meio metro.'
        : 'É possível vender meio ingresso nesta situação?',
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
        [2, 6, 0, 18],
      ][j],
      'Compare com o total',
      [
        'x + (x + 1) + (x + 2)',
        '2x + 2(x + 5)',
        'x + 2x',
        'x + 6 = 3(x − 4)',
        '5x − 2(20 − x)',
        'x + 0,2x',
        '3 · 4x + 2x',
        '',
        '',
        '2x + 6 = 18',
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
    )
  return balance(
    ...(i === 13
      ? j
        ? [0.25, 1.25, 0, 8]
        : [7, -9, 4, 18]
      : j
        ? [2 / 3, 0, 0, 22]
        : [5, 8, 2, 35]),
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
    mutable = triangle || rect,
    coords = mutable
      ? (triangle ? S.points : [S.start, S.target]).map((p) => [p.x, p.y])
      : [...D.q.replaceAll('−', '-').matchAll(/\((-?\d+),\s*(-?\d+)\)/g)].map((m) => [+m[1], +m[2]])
  if (!coords.length) coords = [[2, 3]]
  let k = S.at || 0,
    [x, y] = mutable ? coords[k] : [S.x ?? coords[0][0], S.y ?? coords[0][1]]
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
    ;[x, y] = path.at(-1)
    if (!S.commands.length) ready = 'Faça pelo menos um movimento antes de conferir.'
    ctrl = flex(
      dirs
        .map(([a, b], t) =>
          btn(
            ['↑', '→', '↓', '←'][t],
            "edit({commands:[...S.commands,'" + 'NESW'[t] + "']})",
            false,
            Math.abs(x + a) > 5 || Math.abs(y + b) > 5 || path.length > 60 ? 'disabled' : '',
          ),
        )
        .join('') + btn('Desfazer', 'edit({commands:S.commands.slice(0,-1)})'),
    )
    desc = 'Passos · ' + S.commands.length + '  |  Δy = ' + (y - S.start.y)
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
  path.forEach((p, t) => {
    if (t || (path.length > 2 && !route)) g += line(...P(path.at(t - 1)), ...P(p), teal, 3)
    g += point(...P(p), 4, blue)
  })
  g += point(X(x), Y(y), 5, pink)
  if (!route) {
    desc = coords.map((p, t) => letters[t] + ' (' + p.join(', ') + ')').join(' · ')
    const min = triangle ? 0 : mutable ? -5 : -100,
      max = mutable ? m : 100
    const change = (a, b) => {
      if (a < min || a > max || b < min || b > max) return
      edit(
        triangle
          ? { points: S.points.map((p, r) => (r === k ? { x: a, y: b } : p)) }
          : rect
            ? { [k ? 'target' : 'start']: { x: a, y: b } }
            : { x: a, y: b },
      )
    }
    movePoint = (p) => change(Math.round((p.x - 200) / d), Math.round((95 - p.y) / d))
    ctrl =
      (mutable
        ? toggleRow(
            'at',
            coords.map((_, t) => letters[t]),
            k,
          )
        : '') +
      flex(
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
          (!mutable && coords.length === 2 ? btn('Projeções', 'edit({aux:!S.aux})', S.aux) : ''),
      ) +
      big('(' + x + ', ' + y + ')')
    movePoint.arrow = change
    if (i === 7 || (i === 6 && j === 9))
      ctrl += flex(
        btn('Eixo x', 'edit({y:' + -y + '})') +
          btn('Eixo y', 'edit({x:' + -x + '})') +
          btn('↶ 90°', 'edit({x:' + -y + ',y:' + x + '})'),
      )
  }
  return panel(
    route ? 'Construa o caminho' : 'Toque na malha ou use as setas',
    svg(g).replace('model', route ? 'model' : 'model plot') + readout('', desc),
    ctrl,
  )
}
function preserve(i, j) {
  const v = S.v || 0,
    a = S.pa || []
  if (i === 16 || (i === 17 && j === 2)) {
    const w = i === 17 ? 6 : [8, 5, 5, 8, 6, 4, 3, 7][j],
      removed = i === 17 || j === 0 ? [0, w * w - 1] : j === 5 ? [0, 5] : [],
      c = (k) => ((k % w) + Math.floor(k / w)) % 2
    return panel(
      'Selecione casas e compare as cores',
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
      'Selecione duas parcelas',
      series(b, (x, k) => select('pa', k, x)) + readout('Soma', disclose(sum(b))),
      flex(btn('Juntar', 'joinTwo()', false, a.length === 2 ? '' : 'disabled')),
    )
  }
  if (i === 15 && j === 2)
    return panel(
      'Vire dois copos por jogada',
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
      'Retire duas e devolva uma',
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
      'A cada toque, o estado muda',
      big(v % 2 ? 'Acesa' : 'Apagada'),
      step('v', 'Toques', v, 0, 2025) + num('v', 'Simular', v, 0, 2025),
    )
  if (i === 15 && j === 4)
    return panel(
      'De três em três',
      chain(range(v + 1).map((k) => 1 + 3 * k)),
      step('v', 'Saltos', v, 0, 15),
    )
  if ((i === 17 && j === 1) || (i === 18 && j === 1) || i === 145)
    return panel(
      'Compare o que sobra ao formar pares',
      big((i === 145 ? 5 : i === 17 ? 14 : 23) + 2 * v),
      step('v', 'Pares', v, i === 145 ? -2 : i === 17 ? -7 : -11, i === 18 ? 0 : 20),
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
    'Compare as quantidades',
    vals.map((x, k) => info(letters[k], x, Math.max(...vals), [blue, pink, teal][k])).join(''),
    step(
      'v',
      i === 15 || j === 2 ? 'Retiradas' : 'Transferir para A',
      v,
      i === 17 ? -17 : vals.length > 2 ? -8 : 0,
      i === 17 ? 26 : i === 15 ? 5 : j === 2 ? 15 : 19 - (S.u || 0),
    ) + (vals.length === 3 ? step('u', 'Transferir para B', S.u || 0, -12, 19 - v) : ''),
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
      'Distribua as moedas sem repetir',
      readout('Prato A · ' + x, 'Prato B · ' + y) +
        readout('Fora da balança', n - x - y) +
        flex(dots(x) + dots(y, 1) + dots(n - x - y, 2)),
      step('u', 'Prato A', x, 0, n - y) + step('v', 'Prato B', y, 0, n - x),
    )
  }
  if (i === 21 && j !== 9) {
    if (!j || j === 6) return balance(j ? 8 : 2, j ? 7 : -3, 0, j ? 39 : 21)
    if (j === 5)
      return panel(
        'Repita o percurso',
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
  if ((i === 22 && j === 2) || (i === 23 && j === 2)) {
    const v = S.v ?? 3
    return panel(
      'Busque um contraexemplo',
      big('n² = ' + v * v) +
        readout(
          'Divisores positivos',
          v
            ? range(Math.abs(v))
                .map((k) => k + 1)
                .filter((k) => v % k === 0)
                .join(', ')
            : 'Todos',
        ),
      step('v', 'n', v, -20, 20),
    )
  }
  if (i === 20 && j === 0)
    return panel(
      'Relacione cada pessoa a um animal',
      ['Caio', 'Duda', 'Eli']
        .map((s, k) =>
          flex(
            '<b>' +
              s +
              '</b>' +
              ['Cão', 'Gato', 'Peixe'].map((l, t) => choice('p' + k, l, t)).join(''),
          ),
        )
        .join(''),
    )
  if (i === 20 && j === 1)
    return panel(
      'Selecione as cartas a investigar',
      series(['A', '7', 'B', '4'], (x, k) => select('pa', k, x)),
      'Qual combinação no verso derrubaria a regra?',
    )
  if (i === 20 && j === 7) return codes(4, 4, 'pair')
  if (i === 19 && j === 0)
    return panel(
      'Hipótese sobre quem falou',
      toggleRow('person', ['Cavaleiro', 'Escudeiro'], S.person || 0) +
        readout('A frase seria', S.person ? 'verdadeira' : 'falsa'),
      'Isso combina com a regra de quem falou?',
    )
  if (i === 19 && j === 2) {
    const k = S.box || 0
    return panel(
      'Teste onde está o prêmio',
      toggleRow('box', ['Caixa A', 'Caixa B', 'Caixa C'], k) +
        [k === 0, k !== 1, k !== 0]
          .map((x, t) => readout('Etiqueta ' + letters[t], x ? 'verdadeira' : 'falsa'))
          .join(''),
    )
  }
  if (i === 20 && [2, 3, 6].includes(j)) {
    const a = S.pa || [],
      names =
        j === 3
          ? ['Azul', 'Verde', 'Amarelo', 'Vermelho']
          : ['Ana', 'Bia', 'Caio', 'Dani', 'Eva'].slice(0, j === 6 ? 5 : 4)
    return panel(
      'Monte a ordem de acordo com as pistas',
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
    i === 19 && j === 1
      ? ['Ana', 'Bia']
      : i === 81
        ? ['Ana', 'Bia', 'Caio']
        : i === 146
          ? ['Triangular', 'Listrado']
          : i === 21 || (i === 19 && j === 7)
            ? ['Chove', 'Molha']
            : i === 23 && !j
              ? ['Chave ativa', 'Porta aberta', 'Luz acesa']
              : i === 22 && !j
                ? ['Medalha', 'Treino', 'Diário']
                : i === 19 && j === 4
                  ? ['Léo', 'Max', 'Nina']
                  : range(j === 3 ? 5 : 4).map((k) => letters[k])
  return panel(
    i === 81 ? 'Cada coluna é um problema' : 'Teste as pistas · toque para alternar',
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
    i === 81 ? '' : prompts[game],
  )
}
function machine(start, steps, rule, m = 2, b = 1, goal = 'Dê ' + steps + ' passos') {
  const v = S.v || 0,
    a = [start]
  for (let k = 0; k < v; k++) {
    const x = a.at(-1)
    a.push(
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
    )
  }
  return panel(
    {
      'digit-sum': 'Some os algarismos',
      collatz: 'Par ÷ 2 · Ímpar × 3 + 1',
      subtract: 'Retire 4',
      clock: 'Avance 62 minutos',
    }[rule] || '× ' + m + (b < 0 ? ' − ' : ' + ') + Math.abs(b),
    chain(
      a.map((x) =>
        rule === 'clock' ? Math.floor(x / 60) + 'h' + String(x % 60).padStart(2, '0') : x,
      ),
    ),
    step('v', 'Passo', v, 0, steps) + '<div class="readout">' + goal + '</div>',
  )
}

function changeModel(base, r, t, reverse = false) {
  const once = !t,
    v = S.v ?? (reverse ? 100 : base),
    a = S.a ?? r,
    b = S.b ?? t,
    y = v * (1 + a / 100),
    z = y + ((S.mode ? v : y) * b) / 100,
    max = Math.max(v, y, z, 1)
  if (once)
    return panel(
      reverse ? 'Recupere o início · meta ' + fmt(base) : 'Altere a base e compare os resultados',
      info('Antes', fmt(v), max, blue) +
        maskedBar('Depois', y, max, teal) +
        (win || S.unfold ? readout('Diferença', fmt(y - v)) : ''),
      flex(num('v', 'Início', v, 0, 1000000, 0.01) + num('a', 'Mudança %', a, -100, 500, 0.01)),
    )
  tip =
    'Guarde um teste com cada base. Qual delas corresponde ao valor de referência na segunda mudança?'
  return panel(
    reverse ? 'Teste até chegar a ' + fmt(base) : 'Qual é a base da 2ª mudança?',
    toggleRow('mode', ['Após a 1ª', 'Inicial'], S.mode || 0) +
      info('Início', fmt(v), max, blue) +
      info('Etapa 1', fmt(y), max, teal) +
      maskedBar('Etapa 2', z, max, pink),
    flex(
      num('v', 'Início', v, 0, 1000000, 0.01) +
        num('a', '1ª %', a, -100, 500, 0.01) +
        num('b', '2ª %', b, -100, 500, 0.01),
    ),
  )
}
function ratePair(A, B, C, E, mode = 0) {
  const single = C == null,
    values = single ? [A, B] : [A, B, C, E],
    [a, b, c = 0, e = 0] = values.map((x, k) => S['p' + k] ?? x),
    f = (x, y) => (mode ? (y ? (x / y) * (mode === 2 ? 100 : 1) : 0) : (x * y) / 100),
    u = f(a, b),
    v = f(c, e),
    m = Math.max(1, u, v)
  return panel(
    single
      ? 'Teste a porcentagem do valor'
      : mode === 1
        ? 'Compare por unidade'
        : mode === 2
          ? 'Compare as porcentagens'
          : 'Compare as partes',
    single
      ? info('Valor inteiro', fmt(a), Math.max(a, u, 1), blue) +
          maskedBar('Parte', u, Math.max(a, u, 1), teal)
      : maskedBar('A', u, m, teal, mode === 2 ? '%' : '', false) +
          maskedBar('B', v, m, pink, mode === 2 ? '%' : ''),
    flex(
      values
        .map((v, k) =>
          num(
            'p' + k,
            (single
              ? ['Valor', 'Porcentagem']
              : mode
                ? ['A', 'Por', 'B', 'Por']
                : ['Base A', '% A', 'Base B', '% B'])[k],
            S['p' + k] ?? v,
            mode && k % 2 ? 0.01 : 0,
            1000000,
            0.01,
          ),
        )
        .join(''),
    ),
  )
}
function proportion(a, b, c, inv = 0) {
  const x = S.a ?? a,
    y = S.b ?? b,
    z = S.c ?? c,
    r = S.mode ?? inv,
    w = r ? (x * y) / z : (y * z) / x
  tip =
    'Veja o que permanece constante nos dois casos. Compare a razão entre as grandezas com o produto delas.'
  return panel(
    'Escolha a relação e preveja a saída',
    toggleRow('mode', ['Direta', 'Inversa'], r) +
      info(fmt(x) + ' →', fmt(y), Math.max(y, w), blue) +
      maskedBar(fmt(z) + ' →', w, Math.max(y, w), teal),
    flex(
      num('a', 'De', x, 0.01, 1000000, 0.01) +
        num('b', 'Para', y, 0.01, 1000000, 0.01) +
        num('c', 'Novo valor', z, 0.01, 1000000, 0.01),
    ),
  )
}
function rates(i, j, n) {
  if (i === 30 && j === 6) return changeModel(40, 0, 0)
  if (i === 30)
    return ratePair(
      ...[
        [480, 35],
        [10, 40, 8, 25, 2],
        [20000, 150],
        [100, 80, 100, 90],
        [250, 18],
        [2000, 5, 5000, 3],
        [40, 100, 100, 100],
        [100, 60, 60, 25],
      ][j],
    )
  if (i === 31 && j === 5) return proportion(1, 0.85, 100)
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
  if (i === 33)
    return ratePair(
      ...[
        [200, 25, 40, 100],
        [12.5, 0.5, 18, 0.75, 1],
        [300, 40, 100, 60],
        [40000, 45, 40000, 35],
        [50, 10, 80, 20, 1],
        [200, 30, 320, 25],
        [500, 8, 1500, 4],
        [1, 100, 2, 100],
        [],
        [100, 5, 100, 10],
      ][j],
    )
  if (i === 34 && j === 6) return ratePair(500000, 2, 30000, 20)
  if (i === 34 && j === 0) return ratePair(2, 3, 1, 3, 2)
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
        [18, 12, 3],
        [3, 2, 9],
        [8, 5, 40],
        [200, 1, 600],
        [6, 4, 3],
        [12, 180, 1],
        [3, 2, 90],
        [4, 3, 200],
      ][j],
    )
  if (i === 38 && j === 2) return similar(4, 5, 100, false)
  if (i === 38)
    return proportion(
      ...[
        [2, 36, 1],
        [18, 1, 45],
        [1, 100, 4],
        [120, 300, 1],
        [60, 80, 45],
        [500, 1, 15000],
        [50, 400, 120],
        [12, 1, 300],
        [],
        [6, 4, 9],
      ][j],
    )
  if (i === 39)
    return proportion(
      ...[
        [4, 12, 6],
        [60, 3, 90],
        [2, 6, 4],
        [3, 8, 4],
        [15, 8, 30],
        [1, 15, 2],
        [5, 500, 8],
        [4, 60, 3],
        [],
        [3, 6, 6],
      ][j],
      j === 6 ? 0 : 1,
    )
  return proportion(
    ...(i === 40
      ? [
          [7, 84, 11],
          [6, 14, 9, 1],
          [12, 156, 5],
        ]
      : [
          [27, 3, 63],
          [6, 10, 4, 1],
          [5, 45, 4],
        ])[j],
  )
}
function remainder(a, b, c) {
  const x = S.v ?? a,
    y = S.u ?? b,
    r = x % y
  tip = 'Aumente o dividendo em um divisor inteiro. Observe o quociente e o resto.'
  return panel(
    'Investigue os restos',
    big(x + ' = ' + Math.floor(x / y) + ' × ' + y + ' + ' + disclose(r)) +
      bar(r, y) +
      (c
        ? big(x + ' = ' + Math.floor(x / c) + ' × ' + c + ' + ' + (win || S.unfold ? x % c : '?'))
        : ''),
    flex(num('v', 'Dividendo', x, 0, 9999999999) + num('u', 'Divisor', y, 1, 1000)) +
      flex(
        btn('−1', 'edit({v:' + (x - 1) + '})', false, !x ? 'disabled' : '') +
          btn('+1', 'edit({v:' + (x + 1) + '})') +
          btn('+' + y, 'edit({v:' + (x + y) + '})'),
      ),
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
  if (i === 43 && j === 5) return countGrid(60)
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
      'Procure o ciclo',
      big(x + ' ^ ' + v + ' = ' + x ** v) +
        readout('Resto por ' + (i === 44 ? 10 : 7), x ** v % (i === 44 ? 10 : 7)),
      step('v', 'Expoente', v, 1, 11),
    )
  }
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

function right(a, b, c, mode = 'c', title = 'Explore o triângulo retângulo') {
  return triangleBench(a, b, c, mode, title)
}

function classify(a, b, c) {
  const [x, y, z] = [a, b, c].sort((a, b) => a - b),
    p = (x * x + z * z - y * y) / (2 * z),
    h = Math.sqrt(Math.max(0, x * x - p * p)),
    d = Math.min(260 / z, 120 / h),
    f = 70 + p * d
  return panel(
    'Compare o maior lado com os outros dois',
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
  if (i === 27 && j === 2) return solid(3, 4, 12)
  if (i === 27 && j === 6)
    return panel(
      'Compare as projeções',
      projection(4, 9),
      step('v', 'Altura prevista', S.v || 0, 0, 12) + big('h² = ' + (S.v || 0) ** 2),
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
      [3, 4],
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
  return right(
    ...[
      t[0],
      t[1],
      t[2],
      t[1] ? 'c' : 'b',
      i === 26 || i === 25
        ? 'Recorte · teste a medida que falta'
        : 'Construa os catetos e teste a relação',
    ],
  )
}
function solid(w, d, h) {
  const v = S.face || 0
  return panel(
    'Compare duas diagonais',
    v === 0
      ? blocks(w, d, h)
      : big(v === 1 ? w + '² + ' + d + '²' : w + '² + ' + d + '² + ' + h + '²'),
    toggleRow('face', ['Bloco', 'Base', 'Espaço'], v),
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
  if ([50, 51, 56].includes(i)) {
    const mid = x * (1 + r / 100)
    return panel(
      'Aplique uma taxa por vez',
      chain([x, '× ' + fmt(1 + r / 100), S.mid ? fmt(mid) : '?', '× ' + fmt(1 + t / 100), '?']) +
        flex(btn('Ver valor intermediário', 'edit({mid:!S.mid})', S.mid)),
      flex(
        num('base', 'Valor inicial', x, 10, 2000) +
          (i === 50
            ? step('equalRate', 'Taxa %', r, 1, 90).replaceAll(
                /edit\(\{equalRate:(\d+)\}\)/g,
                'edit({change:$1,secondChange:-$1})',
              )
            : num('change', '1ª %', r, -90, 200) + num('secondChange', '2ª %', t, -90, 200)),
      ),
    )
  }
  if (i === 52) {
    const h = S.h ?? 1
    return panel(
      'Trabalho · ' + work + ' pessoa-horas',
      flex(dots(workers)) + readout('Teste · ' + workers + ' × ' + h, fmt(workers * h)),
      step('workers', 'Pessoas', workers, 1, 12) +
        flex(num('h', 'Horas previstas', h, 0, 120, 0.01)),
    )
  }
  if (i === 53 || i === 57)
    return panel(
      i === 53 ? 'Reparta ' + x : 'Compare com a mistura inteira',
      flex(dots(u, 0, 'A') + dots(v, 1, 'B')) + readout('Partes', u + v),
      step('partA', 'A', u, 1, 12) + step('partB', 'B', v, 1, 12),
    )
  if (i === 54 || i === 55)
    return panel(
      i === 54 ? 'Mesma referência' : 'O segundo grupo cabe no primeiro',
      info('Grupo 1', a + '%', 100, blue) +
        info(i === 55 ? 'Parte do 1º grupo' : 'Grupo 2', b + '%', i === 55 ? 10000 / a : 100, pink),
      flex(num('percent', '1ª %', a, 1, 100) + num('otherPercent', '2ª %', b, 0, 100)),
    )
  if (i === 58)
    return panel(
      'Recupere o início',
      chain(['?', '× ' + fmt(1 + r / 100), x]) +
        readout('Final do teste', fmt((S.v ?? 100) * (1 + r / 100))),
      flex(
        num('v', 'Teste inicial', S.v ?? 100, 0, 20000, 0.01) +
          num('change', 'Taxa %', r, -90, 200),
      ),
    )
  if (i === 59)
    return panel(
      'Encontre a referência',
      info('Antes', x, Math.max(x, y), blue) + info('Depois', y, Math.max(x, y), teal),
      flex(num('base', 'Antes', x, 10, 2000) + num('otherBase', 'Depois', y, 0, 4000)),
    )
  if (i === 61) {
    const { sideA: a, sideB: b, scale: k } = S
    return panel(
      'Compare as áreas',
      svg(
        box(35, 160 - b * 10, a * 10, b * 10, blue) +
          box(205, 160 - b * 10 * k, a * 10 * k, b * 10 * k, teal) +
          txt(69, 182, a + ' × ' + b) +
          txt(264, 182, 'Fator ' + k),
      ),
      step('scale', 'Fator', k, 0.25, 4, 0.25),
    )
  }
  if (i <= 64) {
    if (i === 60) {
      const [p, q, r] = S.points
      if ((q.x - p.x) * (r.y - p.y) === (r.x - p.x) * (q.y - p.y))
        ready = 'Mova um vértice para fora da reta.'
    }
    if (i === 63 && (S.start.x === S.target.x || S.start.y === S.target.y))
      ready = 'O retângulo precisa de largura e altura positivas.'
    return plane(i, 0)
  }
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
      'Compare os dois lados',
      S.a + 'x + ' + S.b + ' = ' + (S.c ? S.c + 'x + ' : '') + S.d,
    )
  if (i === 68 || i === 70) return machine(S.start, S.steps, S.rule, S.multiplier, S.increment)
  if (i === 69) {
    const terms = range(S.position).map((k) => S.start + k * S.step)
    return panel(
      'Forme pares pelas extremidades',
      svg(
        group(
          terms.length,
          (j) =>
            box(
              30 + 46 * j,
              161 - 6 * terms[j],
              32,
              6 * terms[j],
              S.pa?.includes(j) ? pink : blue,
            ) + txt(46 + 46 * j, 181, j + 1),
        ),
      ),
      series(terms, (x, k) => select('pa', k, x)) +
        readout('Soma marcada', sum((S.pa || []).map((k) => terms[k]))),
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
  if (i < 74) {
    const { n, divisor: d } = S,
      k = S.v || 0
    return panel(
      'Divida ' + n + ' em grupos de ' + d,
      flex(group(Math.min(k, Math.floor(n / d)), () => chip(d))) + readout('Sem grupo', n - k * d),
      step('v', 'Grupos', k, 0, Math.floor(n / d)),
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
        ? 'Agrupe pela inicial · ' + S.word
        : i === 77
          ? 'Mude a posição de B'
          : S.size + ' pessoas · escolha ' + S.take,
      true,
    )
  if (i === 78)
    return panel(
      'Quem participa dos clubes 1, 2 e 3',
      grid(4, 5, (k) => {
        const linha = Math.floor(k / 4) - 1,
          coluna = (k % 4) - 1,
          casa = linha * 3 + coluna
        if (linha < 0) return coluna < 0 ? '<b></b>' : '<b>' + (coluna + 1) + '</b>'
        if (coluna < 0) return '<b>' + ['Ana', 'Bia', 'Caio', 'Davi'][linha] + '</b>'
        return btn(
          S.links[casa] ? '✓' : '–',
          'edit({links:S.links.map((x,j)=>j===' + casa + '?!x:x)})',
          S.links[casa],
          'aria-label="' +
            ['Ana', 'Bia', 'Caio', 'Davi'][linha] +
            ', clube ' +
            (coluna + 1) +
            (S.links[casa] ? ', participa' : ', não participa') +
            '"',
        )
      }),
      toggleRow('axis', ['Contar por pessoa', 'Contar por clube'], S.axis || 0) +
        big(
          range(S.axis ? 3 : 4)
            .map(
              (k) =>
                S.links.filter((v, j) => v && (S.axis ? j % 3 : Math.floor(j / 3)) === k).length,
            )
            .join(' + '),
        ),
    )
  if (i <= 80)
    return panel(
      'Coluna 1 · Aventura / 2 · Ciência',
      group(3, (k) =>
        flex(
          btn('Turma ' + letters[k], 'edit({row:' + k + '})', S.row === k) +
            chip(S.values[2 * k]) +
            chip(S.values[2 * k + 1]),
        ),
      ),
      info('Aventura', S.values[2 * S.row], 16, blue) +
        info('Ciência', S.values[2 * S.row + 1], 16, teal),
    )
  if (i === 81) return logic(i, 0)
  if (i === 82)
    return panel(
      'Leve ' + S.take + ' · pague ' + S.pay,
      flex(group(S.take, (k) => chip(k < S.pay ? 'R$ ' + S.unitCents / 100 : 'Grátis'))) +
        readout('Preço de etiqueta', 'R$ ' + S.unitCents / 100),
      step('pay', 'Pagas', S.pay, 1, S.take - 1),
    )
  if (i === 83)
    return panel(
      'Lados ' + S.c + ' · base ' + 2 * S.a,
      svg(
        line(90, 160, 310, 160) +
          line(90, 160, 200, 24) +
          line(200, 24, 310, 160) +
          (S.cut ? line(200, 24, 200, 160, pink) + txt(145, 181, S.a) + txt(255, 181, S.a) : ''),
      ),
      flex(btn('Traçar altura', 'edit({cut:!S.cut})', S.cut)) +
        readout('Altura²', S.cut ? S.c + '² − ' + S.a + '²' : '?'),
    )
  if (i === 84) {
    const { p, q } = S,
      left = S.target === 'left',
      whole = left ? p + q : q,
      t = S.h ?? p,
      name = left ? 'lado' : 'h'
    return panel(
      left ? 'Encontre o lado esquerdo' : 'Encontre a altura',
      projection(p, q, left) +
        readout('No teste, ' + p + ' ÷ ' + name, t ? fmt(p / t) : '?') +
        readout(name + ' ÷ ' + whole, fmt(t / whole)),
      flex(num('h', left ? 'Lado do teste' : 'Altura do teste', t, 0.001, 60, 0.001)),
    )
  }
  if (i === 85) return right(S.a, 0, S.c, 'b', 'Cateto ' + S.a + ' · hipotenusa ' + S.c)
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
      t
        ? 'Determine o lado · diagonais 6 e 8'
        : 'Determine a área · bases 10 e 6 · lado inclinado 5',
      svg(
        group(4, (k) => line(...p[k], ...p[(k + 1) % 4])) +
          (S.aux
            ? t
              ? line(100, 95, 300, 95, pink) + line(200, 20, 200, 170, blue)
              : line(225, 67, 225, 142, pink)
            : ''),
      ),
      flex(
        btn('Traçar perpendiculares', 'edit({aux:!S.aux})', S.aux) +
          btn('Trapézio', "edit({shape:'right-trapezoid',target:'area'})", !t) +
          btn('Losango', "edit({shape:'rhombus',target:'side'})", t),
      ),
    )
  }
  if (i === 89)
    return (
      solid(S.width, S.depth, S.height) +
      flex(
        num('width', 'Largura', S.width, 1, 12) +
          num('depth', 'Fundo', S.depth, 1, 12) +
          num('height', 'Altura', S.height, 1, 12),
      )
    )
  const f = S.shape === 'piramide',
    p = [
      [110, 130],
      [221, 173],
      [304, 125],
      [189, 86],
    ]
  return panel(
    'Conte os vértices, arestas e faces',
    svg(
      group(
        4,
        (k) =>
          line(...p[k], ...p[(k + 1) % 4]) +
          line(...p[k], ...(f ? [200, 12] : [p[k][0], p[k][1] - 70]), blue) +
          (f ? '' : line(p[k][0], p[k][1] - 70, p[(k + 1) % 4][0], p[(k + 1) % 4][1] - 70, teal)),
      ),
    ),
    flex(choice('shape', 'Bloco', 'bloco') + choice('shape', 'Pirâmide', 'piramide')) +
      nums([0, 0, 0], ['V', 'A', 'F']),
  )
}

function stretch(i, n) {
  const [a, b, c, d] = n,
    v = S.v ?? 0,
    u = S.u ?? 0,
    pa = S.pa || []
  if (i === 91) return remainder(7, 5)
  if (i <= 95)
    return panel(
      'Marque quando os dois sinais coincidem',
      info('Sinal A · ' + a, v * a, Math.max(1, v * a, u * b), blue) +
        info('Sinal B · ' + b, u * b, Math.max(1, v * a, u * b), pink),
      step('v', 'Ciclos A', v, 0, 50) + step('u', 'Ciclos B', u, 0, 50),
    )
  if (i === 96) {
    const w = S.w || 0
    return panel(
      'Separe os pares de cada parcela',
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
      i <= 100 ? 'Tente adiar a quarta peça' : 'Preencha uma caixa de cada vez',
      flex(
        group(i <= 100 ? count : v, (k) =>
          chip(Math.min(cap, Math.max(0, t - k * cap)) + ' / ' + cap),
        ),
      ) + readout('Sem caixa', Math.max(0, t - (i <= 100 ? count : v) * cap)),
      step('v', i <= 100 ? 'Peças' : 'Caixas', v, 0, i <= 100 ? count * 3 + 1 : count + 1),
    )
  }
  if (i <= 104)
    return system([
      [1, 1, a],
      [1, -1, b],
    ])
  if (i <= 108) {
    const w = S.w ?? 1
    return panel(
      'Monte um quadrado de área ' + a,
      svg(box(200 - w * 2, 95 - w * 2, 4 * w, 4 * w, blue)) + readout('Área', w * w),
      step('w', 'Lado', w, 1, 40),
    )
  }
  if (i <= 112 || (i >= 164 && i <= 167)) return polygon(a)
  if (i <= 116) return right(a, 0, b, 'b', 'Lado ' + a + ' · diagonal ' + b)
  if (i <= 120)
    return panel(
      'Monte o setor · raio ' + a,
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
  if (i <= 132) return balance(a, b, 1, c)
  if (i <= 136)
    return panel(
      'Teste o valor que anula o divisor',
      big('x − ' + c + ' = ' + (v - c)) + big('P(x) = ' + (v ** 3 + a * v + b)),
      step('v', 'x', v, -8, 8),
    )
  if (i <= 140)
    return panel(
      'Fixe A e varie B',
      flex([v, u, a - v - u].map((x, k) => chip(letters[k] + ' · ' + x)).join('')),
      step('v', 'A', v, 0, a - u) + step('u', 'B', u, 0, a - v),
    )
  if (i <= 144) {
    const taken = pa.filter((k) => k < a).length
    return panel(
      'Retire duas peças em sequência',
      series(range(a + b), (k) =>
        btn(
          k < a ? 'A' : 'B',
          "mark('pa'," + k + ')',
          pa.includes(k),
          pa.length === 2 && !pa.includes(k) ? 'disabled' : '',
        ),
      ) + readout('Restam ' + (a - taken) + ' peças A', 'Total restante · ' + (a + b - pa.length)),
      chain(pa.length ? pa.map((k) => (k < a ? 'A' : 'B')) : ['?', '?']),
    )
  }
  if (i === 145) return preserve(i, 0)
  if (i === 146) return logic(i, 0)
  if (i <= 150)
    return panel(
      'Marque o valor central',
      series(n, (x, k) => btn(x, 'edit({pick:' + k + '})', S.pick === k)),
      S.pick == null ? '' : readout('À esquerda · ' + S.pick, 'À direita · ' + (2 - S.pick)),
    )
  if (i <= 154)
    return panel(
      'Compare com o prisma de mesma base',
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
    return system([
      [2, 1, a],
      [1, 1, b],
    ])
  if (i <= 162) return balance(2, a, 0, b)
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
  if (i <= 175) return balance(2, a, 0, b)
  if (i <= 179)
    return panel(
      'Marque as duas posições',
      grid(Math.ceil(a / 2), 2, (k) =>
        k < a ? select('pa', k, S.view ? a - k : k + 1) : '<b></b>',
      ).replace('lattice', 'lattice counts'),
      swapView('Da esquerda', 'Da direita') +
        (pa.length === 2 ? readout('Entre elas', Math.abs(pa[0] - pa[1]) - 1) : ''),
    )
  if (i <= 183)
    return panel(
      'Mude a unidade de referência',
      strip(6) + readout('Uma parte', a / 6) + readout('Selecionadas', (pa.length * a) / 6),
      'Marque primeiro a metade. Depois, marque um terço da parte que ficou livre.',
    )
  if (i <= 187) {
    const p = S.p ?? 1
    return panel(
      'Observe um ciclo de três',
      big(['★', '●', '■'][(p - 1) % 3]),
      flex(
        num('p', 'Posição', p, 1, 99) +
          btn('Avançar 3', 'edit({p:' + (p + 3) + '})', false, p > 96 ? 'disabled' : ''),
      ),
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
      'Registre cada caminho diferente',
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
            'Registrar',
            "edit({pa:[...new Set([...(S.pa||[]),S.path])],path:''})",
            false,
            x === a && y === b ? '' : 'disabled',
          ),
      ) + readout('Caminhos', pa.length),
    )
  }
  if (i <= 198) return proportionChanges(a, b, c)
  if (i <= 202) return proportion(1, b, c)
  if (i <= 206)
    return panel(
      'Destaque o recorte',
      svg(
        box(70, 15, 250, 156, blue) +
          box(70, 15, (c * 250) / a, (d * 156) / b, S.cut ? 'white' : pink) +
          txt(196, 188, a) +
          txt(52, 94, b),
      ),
      flex(btn('Recortar ' + c + ' × ' + d, 'edit({cut:!S.cut})', S.cut)),
    )
  if (i <= 210)
    return panel(
      'Compare as três colunas',
      blocks(
        3,
        1,
        c,
        range(c * 3).map((k) => (Math.floor(k / 3) < n[k % 3] ? (k % 3) + 1 : 0)),
      ),
      flex(btn('Girar 180°', 'edit({rot:!S.rot})', S.rot)),
    )
  if (i <= 214) return venn(a, b, c)
  if (i <= 222)
    return panel(
      'Converta tudo em gramas',
      info('Conteúdo', b + v, a * 1000, teal) + readout('Capacidade', a + ' kg'),
      flex(num('v', 'Adicionar (g)', v, 0, 10000)),
    )
  if (i <= 226) {
    const time = 60 * a + b + v
    return panel(
      'Avance a partir do início',
      big(Math.floor(time / 60) + 'h' + String(time % 60).padStart(2, '0')) + bar(v, c),
      step('v', 'Minutos', v, 0, c, 5),
    )
  }
  if (i === 227) {
    const w = S.w || 1
    return panel(
      'Mantenha a área em 12',
      svg(box(200 - w * 6, 95 - 72 / w, w * 12, 144 / w, teal)) +
        readout('Lados', w + ' × ' + 12 / w),
      series([1, 2, 3, 4, 6, 12], (x) => choice('w', x, x)),
    )
  }
  if (i <= 231)
    return panel(
      'Confira pela soma',
      big(v + ' + ' + b + ' = ' + (v + b)) + readout('Meta', a),
      flex(num('v', 'Diferença prevista', v, 0, 9999)),
    )
  if (i <= 235) {
    const x = 10 * Math.floor(a / 10),
      y = 10 * Math.floor(b / 10)
    return panel(
      'Marque as quatro áreas parciais',
      grid(2, 2, (k) => select('pa', k, [x, a - x][k % 2] + ' × ' + [y, b - y][k >> 1])),
      readout('Soma parcial', sum(pa.map((k) => [x, a - x][k % 2] * [y, b - y][k >> 1]))),
    )
  }
  return remainder(a, b)
}
function proportionChanges(a, b, c) {
  return changeModel(a, b, -c)
}

const reveal = () =>
  btn('Ver cálculo', 'edit({unfold:true})', false, 'aria-label="Ver o cálculo desta montagem"')
function disclose(v) {
  return S.unfold || win ? fmt(v) : reveal()
}
function maskedBar(name, v, max, color, unit = '', last = true) {
  const visible = win || S.unfold
  return readout(name, visible ? fmt(v) + unit : last ? reveal() : '?') + bar(v, max, name, color)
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
function systemPlot(rows, names) {
  const x = S.u ?? 1,
    y = S.v ?? 1,
    max = Math.max(...rows.map(([a, b, c]) => Math.abs(c / a))),
    N = Math.max(8, Math.ceil(max / 2) * 2)
  tip =
    'A linha verde representa a primeira condição. A rosa representa a segunda. O que o cruzamento das duas significa?'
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
    'Teste o mesmo par nas duas condições',
    forms + (S.graph ? lineGraph(rows, x, y, N, names) : ''),
    flex(
      num('u', names[0], x, -100, 100, 0.01) +
        num('v', names[1], y, -100, 100, 0.01) +
        btn(S.graph ? 'Ocultar gráfico' : 'Ver retas', 'edit({graph:!S.graph})', S.graph),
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
  tip =
    'Subtraia o mesmo termo dos dois lados. Teste a solução na igualdade inicial e confira se os valores coincidem.'
  let controls = flex(
    num('v', 'x', x, -1000, 1000, 0.01) +
      btn('Transformar', 'edit({transform:!S.transform})', S.transform),
  )
  let viz = big(first)
  if (S.transform) {
    viz += big(expression(a - u, b - t) + ' = ' + expression(c - u, d - t))
    controls += flex(
      num('subtractX', 'Tirar quantos x', u, -100, 100, 0.01) +
        num('shift', 'Tirar unidades', t, -100, 100, 0.01),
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
    S.transform ? 'Faça a mesma operação nos dois lados' : label,
    viz + big(fmt(A) + (Math.abs(A - B) < 1e-7 ? ' = ' : A > B ? ' > ' : ' < ') + fmt(B)),
    controls,
  )
}
function triangleBench(a, b, c, mode, title) {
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
      txt((140 + X) / 2 + 29, (158 + Y) / 2 - 9, 'c'),
  )
  const areas = info('a² + b²', fmt(legs), g, teal) + info('c²', fmt(area), g, pink)
  tip = hyp
    ? 'A área do quadrado construído sobre a hipotenusa precisa igualar a soma das outras duas áreas.'
    : 'Retire do quadrado da hipotenusa o quadrado do cateto conhecido. Qual medida elevada ao quadrado produz o que sobrou?'
  return panel(
    hyp
      ? 'Catetos de ' + fmt(a) + ' e ' + fmt(b)
      : 'Hipotenusa de ' + fmt(c) + ' · cateto de ' + fmt(a),
    (S.squares ? areas : diagram) +
      readout(
        'a² + b² e c²',
        fmt(legs) +
          (Math.abs(legs - area) < 0.00001 ? ' = ' : legs > area ? ' > ' : ' < ') +
          fmt(area),
      ),
    flex(
      num('v', hyp ? 'Teste c' : 'Teste b', unknown, 0.001, 999, 0.001) +
        btn(S.squares ? 'Triângulo' : 'Comparar áreas', 'edit({squares:!S.squares})', S.squares),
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
  tip =
    'Comece em A e ligue aos vértices não vizinhos. Ao mudar de vértice, não repita a mesma diagonal no sentido contrário.'
  return panel(
    'Selecione a origem e trace diagonais',
    svg(g) + toggleRow('vertex', [...'ABCDEF'], v),
    flex(
      [2, 3, 4]
        .map((t) => {
          const y = (v + t) % 6,
            k = Math.min(v, y) * 6 + Math.max(v, y)
          return select('pa', k, letters[v] + letters[y])
        })
        .join(''),
    ) + readout('Diagonais diferentes', sel.length),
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
  const art = svg(shape(59, a, b, blue, 'Original') + shape(236, w, h, teal, 'Imagem'))
  tip =
    'Divida a medida da imagem pela correspondente no original. Use esse fator para os dois comprimentos. Atenção às unidades.'
  let ctl = flex(
    num('scaleNum', 'Fator', P, 0.01, 1000, 0.01) +
      num('scaleDen', '÷', Q, 0.01, 1000, 0.01) +
      btn(
        keep ? 'Separar lados' : 'Unir lados',
        'edit({unlock:!S.unlock,stretchY:' + Number(t.toFixed(3)) + '})',
        !keep,
      ),
  )
  if (!keep) ctl += flex(num('stretchY', 'Fator vertical', ratio, 0, 100000, 0.001))
  return panel(
    triangle ? 'Compare lados correspondentes' : 'Teste o fator de escala',
    art + readout(fmt(a) + ' × ' + fmt(b) + ' →', fmt(w) + ' × ' + fmt(h)),
    ctl,
  )
}
function areaScale(k, b) {
  const n = S.mult ?? 1,
    m = 125 / n
  return panel(
    'Área original ' + b + ' · experimente ampliar os lados',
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
    step('mult', 'Fator linear', n, 1, 5) + readout('Triângulos de mesma área', n * n),
  )
}

function revisedTool() {
  const { i, j, q } = D
  if (D.kind === 'ordering') return tool()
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
  if (i >= 141 && i <= 144) return urn(...q.match(/\d+/g).map(Number))
  if (i >= 203 && i <= 206) return cutout(...q.match(/\d+/g).map(Number))
  if (i === 5 && j === 7) return corner()
  if (i === 91) return modularTriplet()
  if (i >= 232 && i <= 235) return partialAreas(...q.match(/\d+/g).map(Number))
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
  const m = S.flip || 0,
    p = [
      [1, 2],
      [4, 2],
      [4, 6],
    ],
    f = ([x, y]) => [200 + 13 * x, 95 - 13 * y]
  const b = p.map(([x, y]) => [m === 2 || m === 3 ? -x : x, m === 1 || m === 3 ? -y : y])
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
    (m ? figure(b.map(f), pink, '′') : '')
  return panel(
    'Compare os três vértices',
    svg(g) + readout(m ? 'Imagem' : 'Original', b.map((v) => '(' + v.join(', ') + ')').join('  ')),
    toggleRow('flip', ['Original', 'Eixo x', 'Eixo y', 'Origem'], m),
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
        [1, 4],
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
    toggleRow('corner', ['Início', '(−2, 4)', '(1, 4)', '(4, −2)'], v),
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
          'Registrar caminho',
          "edit({trails:[...(S.trails||[]),S.path2],path2:''})",
          false,
          ok && !trails.includes(path) ? '' : 'disabled',
        ) + btn('Limpar', "edit({path2:''})"),
      ) + readout('Caminhos distintos', trails.length)
  return panel(
    dest ? 'Leve o ponto amarelo até o verde' : 'Siga os comandos do robô',
    svg(g) + readout('Passos · ' + path.length, '(' + xy.join(', ') + ')'),
    control,
  )
}
function ring() {
  const a = S.ring || [1, 2, 3, 4, 5, 6]
  tip =
    'Uma jogada altera a soma total em duas unidades. Se os seis números forem iguais, a soma poderá ser ímpar?'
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
    labels = ['Léo', 'Max', 'Nina']
  return panel(
    'Se o culpado fosse…',
    toggleRow('who', labels, t) +
      v.map((x, k) => readout(labels[k], x ? 'Verdade' : 'Mentira')).join(''),
    readout('Mentiras', v.filter((x) => !x).length),
  )
}
function counterExample(card) {
  const a = S.condition || 0,
    b = S.consequence || 0
  return panel(
    'Procure uma situação que teste a conclusão',
    toggleRow('condition', card ? ['Outra forma', 'Triângulo'] : ['Sem chuva', 'Chuva'], a) +
      toggleRow('consequence', card ? ['Sem listras', 'Com listras'] : ['Seco', 'Molhado'], b) +
      readout('Regra original', a && !b ? 'Quebrada' : 'Respeitada'),
    readout('Regra invertida', b && !a ? 'Quebrada' : 'Respeitada'),
  )
}
function splitSquare() {
  const v = S.v ?? 1,
    r = Math.min(v * 8, 77)
  return panel(
    'A diagonal forma dois triângulos iguais',
    svg(
      box(200 - r, 95 - r, 2 * r, 2 * r, '#b9dfea') +
        line(200 - r, 95 - r, 200 + r, 95 + r, pink, 4) +
        txt(200, 91, 'd') +
        txt(200, 113 + r, fmt(v)),
    ),
    flex(num('v', 'Lado', v, 0.01, 9, 0.01)) + readout('Diagonal²', fmt(2 * v * v) + ' / meta 100'),
  )
}
function percentageDifference(a, b) {
  const x = S.a ?? a,
    y = S.b ?? b,
    k = S.rel || 0
  tip =
    'Em pontos percentuais, use a diferença. Para a variação relativa, divida essa diferença pela taxa de partida.'
  return panel(
    'Qual é a referência?',
    info('Antes', x + '%', 100, blue) +
      info('Depois', y + '%', 100, teal) +
      big(k ? '(' + y + ' − ' + x + ') ÷ ' + x + ' × 100' : y + ' − ' + x),
    toggleRow('rel', ['Pontos percentuais', 'Variação relativa'], k) +
      flex(num('a', 'Antes %', x, 1, 100) + num('b', 'Depois %', y, 0, 100)),
  )
}
function clockwork() {
  const v = S.hr ?? 0,
    a = ((v + 9) * Math.PI) / 6
  return panel(
    'Avance horas ou voltas inteiras',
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
      'Monte grupos de ' + b + ' a partir de ' + n,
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
    'Reconstrua ' + n + ' com divisor ' + b,
    big(v + ' × ' + b + ' + ' + t + ' = ' + (v * b + t)) +
      readout('Diferença para a meta', n - v * b - t),
    step('v', 'Quociente', v, 0, Math.ceil(n / b)) + step('pred', 'Resto previsto', t, 0, b - 1),
  )
}
function alternateLogic() {
  const a = S.incorrect || 0
  return panel(
    'Teste a regra com quatro estudantes',
    flex(group(4, (k) => chip(k < a ? '0 acertos' : '1 acerto'))) +
      readout('Todos acertaram pelo menos um?', a ? 'Não' : 'Sim'),
    step('incorrect', 'Sem acertos', a, 0, 4),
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
    'Catetos ' + a + ' e ' + b + ' · forme os quadrados',
    svg(g) + big((n >= 1 ? a + '²' : '?') + ' + ' + (n >= 2 ? b + '²' : '?') + ' = c²'),
    step('layer', 'Quadrados', n, 0, 3),
  )
}
function urn(a, b) {
  const t = S.draw || [],
    A = a - t.filter((x) => x === 'A').length,
    B = b - t.filter((x) => x === 'B').length
  tip =
    'Depois da primeira retirada, o total diminui. Se saiu A, uma peça A também precisa sair do numerador.'
  return panel(
    'Simule duas retiradas sem reposição',
    flex(dots(A, 0, 'A') + dots(B, 1, 'B')) +
      readout('Retiradas', t.join(' → ') || 'Nenhuma') +
      readout('A na próxima retirada', t.length < 2 ? A + '/' + (A + B) : 'Fim do sorteio'),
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
        .join('') + btn('Repor tudo', 'edit({draw:[]})'),
    ),
  )
}
function cutout(a, b, c, d) {
  const m = Math.min(270 / a, 140 / b),
    x = 200 - (a * m) / 2,
    y = 88 - (b * m) / 2
  return panel(
    'Compare a área inteira e o recorte',
    svg(
      box(x, y, a * m, b * m, '#b7dde9') +
        box(x, y, c * m, d * m, S.cut ? 'white' : pink) +
        txt(200, y + b * m + 20, a) +
        txt(x - 12, 94, b) +
        txt(x + (c * m) / 2, y + 18, c) +
        txt(x + c * m + 10, y + (d * m) / 2, d),
    ),
    flex(btn(S.cut ? 'Repor peça' : 'Retirar peça', 'edit({cut:!S.cut})', S.cut)) +
      big(a + ' × ' + b + (S.cut ? ' − ' + c + ' × ' + d : '')),
  )
}
function modularTriplet() {
  const t = S.v ?? 0,
    x = 5 * t + 2
  return panel(
    'Escolha um número de resto 2',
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
    'Some as áreas sem repetir partes',
    '<div class="areas" style="grid-template-columns:' +
      x +
      'fr ' +
      (a - x) +
      'fr;grid-template-rows:' +
      y +
      'fr ' +
      (b - y) +
      'fr">' +
      group(4, (k) => select('pa', k, w[k] + ' × ' + h[k])) +
      '</div>',
    readout('Soma parcial', sum(sel.map((k) => w[k] * h[k]))),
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
// O motor dá a mesma frase para vários laboratórios. Aqui a explicação usa os números da tela.
function labExplanation() {
  const i = D.i,
    { base, percent, otherPercent, partA, partB, change, secondChange, otherBase } = S,
    times = (r) => 1 + r / 100,
    move = (r) => (r < 0 ? 'Tirando ' + fmt(-r) : 'Somando ' + fmt(r)) + '%'
  if (i === 50 || i === 51 || i === 56) {
    const mid = base * times(change)
    return (
      move(change) +
      ' de ' +
      fmt(base) +
      ', fica ' +
      fmt(mid) +
      '. ' +
      move(secondChange) +
      ' de ' +
      fmt(mid) +
      ', fica ' +
      fmt(mid * times(secondChange)) +
      '. A segunda taxa vale sobre o valor novo.'
    )
  }
  if (i === 52)
    return (
      S.workers +
      (S.workers === 1 ? ' pessoa × ' : ' pessoas × ') +
      fmt(S.work / S.workers) +
      ' horas = ' +
      S.work +
      '. Com mais gente, menos horas: o produto não muda.'
    )
  if (i === 53) {
    const each = base / (partA + partB)
    return (
      'São ' +
      (partA + partB) +
      ' partes iguais, de ' +
      fmt(each) +
      ' cada uma. A fica com ' +
      partA +
      ': ' +
      partA +
      ' × ' +
      fmt(each) +
      ' = ' +
      fmt(partA * each) +
      '.'
    )
  }
  if (i === 54)
    return (
      'De ' +
      percent +
      '% para ' +
      otherPercent +
      '%, a diferença é de ' +
      Math.abs(otherPercent - percent) +
      ' pontos percentuais.'
    )
  if (i === 55)
    return (
      'Em 100 pessoas, ' +
      percent +
      ' ficam no primeiro grupo. ' +
      otherPercent +
      '% de ' +
      percent +
      ' são ' +
      fmt((percent * otherPercent) / 100) +
      ', ou ' +
      fmt((percent * otherPercent) / 100) +
      '% do total.'
    )
  if (i === 57)
    return (
      'A tem ' +
      partA +
      ' das ' +
      (partA + partB) +
      ' partes. ' +
      partA +
      ' ÷ ' +
      (partA + partB) +
      ' = ' +
      fmt(partA / (partA + partB)) +
      ', ou ' +
      fmt((100 * partA) / (partA + partB)) +
      '%.'
    )
  if (i === 58)
    return (
      'O começo foi multiplicado por ' +
      fmt(times(change)) +
      ' e deu ' +
      fmt(base) +
      '. Desfazendo: ' +
      fmt(base) +
      ' ÷ ' +
      fmt(times(change)) +
      ' = ' +
      fmt(base / times(change)) +
      '.'
    )
  if (i === 59)
    return (
      'A diferença é ' +
      fmt(Math.abs(otherBase - base)) +
      '. Sobre os ' +
      fmt(base) +
      ' do começo, isso é ' +
      fmt(Math.abs(otherBase - base)) +
      ' ÷ ' +
      fmt(base) +
      ' = ' +
      fmt((100 * Math.abs(otherBase - base)) / base) +
      '%.'
    )
  if (i === 60) return 'A área do triângulo é base × altura ÷ 2: ' + ans + '.'
  if (i === 61) {
    const { sideA, sideB, scale } = S,
      w = fmt(sideA * scale),
      h = fmt(sideB * scale)
    return (
      'A imagem mede ' +
      w +
      ' × ' +
      h +
      ' = ' +
      fmt(sideA * sideB * scale * scale) +
      '. O fator ' +
      fmt(scale) +
      ' vale para os dois lados.'
    )
  }
  if (i === 62 || i === 64)
    return 'Só os passos para os lados mudam x. O ponto parou em x = ' + ans + '.'
  if (i === 63) {
    const w = Math.abs(S.target.x - S.start.x),
      h = Math.abs(S.target.y - S.start.y)
    return (
      'A largura é ' + w + ' e a altura é ' + h + '. Área: ' + w + ' × ' + h + ' = ' + w * h + '.'
    )
  }
  if (i === 69) {
    const terms = range(S.position).map((k) => S.start + k * S.step),
      pair = terms[0] + terms.at(-1),
      half = Math.floor(terms.length / 2),
      middle = terms.length % 2 ? terms[half] : null
    if (!half) return 'Só há um termo: ' + terms[0] + '.'
    return (
      'Juntando as pontas, cada par soma ' +
      pair +
      '. São ' +
      half +
      (half === 1 ? ' par' : ' pares') +
      (middle == null ? '' : ', e sobra ' + middle + ' no meio') +
      ': ' +
      half +
      ' × ' +
      pair +
      (middle == null ? '' : ' + ' + middle) +
      ' = ' +
      sum(terms) +
      '.'
    )
  }
  if (i === 71) {
    const all = S.n + S.step * S.count
    return (
      S.n +
      ' + ' +
      S.count +
      ' × ' +
      S.step +
      ' = ' +
      all +
      ' casas. Tirando as voltas de ' +
      S.modulus +
      ', sobram ' +
      (all % S.modulus) +
      '.'
    )
  }
  if (i === 72 || i === 73) {
    const k = Math.floor(S.n / S.divisor)
    return (
      S.n +
      ' = ' +
      k +
      ' × ' +
      S.divisor +
      ' + ' +
      (S.n % S.divisor) +
      '. A sobra é sempre menor que o grupo de ' +
      S.divisor +
      '.'
    )
  }
  if (i === 78) {
    const count = (f) => S.links.filter((v, k) => v && f(k)).length,
      rows = range(4).map((r) => count((k) => Math.floor(k / 3) === r)),
      cols = range(3).map((c) => count((k) => k % 3 === c))
    return (
      'Por pessoa: ' +
      rows.join(' + ') +
      ' = ' +
      sum(rows) +
      '. Por clube: ' +
      cols.join(' + ') +
      ' = ' +
      sum(cols) +
      '. Os dois jeitos contam as mesmas inscrições.'
    )
  }
  if (i === 79) {
    const x = S.values[2 * S.row],
      all = x + S.values[2 * S.row + 1]
    return 'São ' + x + ' de ' + all + ' livros da linha: ' + fmt((100 * x) / all) + '%.'
  }
  if (i === 80) {
    const col = (c) => [0, 1, 2].map((r) => S.values[2 * r + c])
    return (
      'Coluna 1: ' +
      col(0).join(' + ') +
      ' = ' +
      sum(col(0)) +
      '. Coluna 2: ' +
      col(1).join(' + ') +
      ' = ' +
      sum(col(1)) +
      '. A diferença é ' +
      ans +
      '.'
    )
  }
  if (i === 83) {
    const h = Math.sqrt(S.c * S.c - S.a * S.a)
    return (
      'Metade da base é ' +
      S.a +
      '. A altura é ' +
      fmt(h) +
      ', porque ' +
      S.c +
      '² − ' +
      S.a +
      '² = ' +
      fmt(h * h) +
      '. Área: ' +
      2 * S.a +
      ' × ' +
      fmt(h) +
      ' ÷ 2 = ' +
      fmt(S.a * h) +
      '.'
    )
  }
  if (i === 84) {
    const left = S.target === 'left',
      whole = left ? S.p + S.q : S.q,
      name = left ? 'lado' : 'h'
    return (
      S.p +
      ' ÷ ' +
      name +
      ' = ' +
      name +
      ' ÷ ' +
      whole +
      '. Então ' +
      name +
      ' × ' +
      name +
      ' = ' +
      S.p +
      ' × ' +
      whole +
      ' = ' +
      S.p * whole +
      ', e ' +
      (left ? 'o lado mede ' : 'a altura mede ') +
      fmt(Math.sqrt(S.p * whole)) +
      '.'
    )
  }
  if (i === 87) {
    const [x, y, z] = [S.a, S.b, S.c].sort((a, b) => a - b),
      two = x * x + y * y
    return (
      x +
      '² + ' +
      y +
      '² = ' +
      two +
      ' e ' +
      z +
      '² = ' +
      z * z +
      (two === z * z
        ? '. As contas são iguais: o triângulo é retângulo.'
        : two > z * z
          ? '. A soma é maior: o triângulo é acutângulo.'
          : '. A soma é menor: o triângulo é obtusângulo.')
    )
  }
  if (i === 88 && S.shape === 'rhombus' && S.target === 'side') {
    const x = S.diagonal / 2,
      y = S.otherDiagonal / 2
    return (
      'As metades das diagonais são ' +
      fmt(x) +
      ' e ' +
      fmt(y) +
      '. ' +
      fmt(x) +
      '² + ' +
      fmt(y) +
      '² = ' +
      fmt(x * x + y * y) +
      ', então o lado mede ' +
      fmt(Math.hypot(x, y)) +
      '.'
    )
  }
  if (i === 88 && S.shape === 'right-trapezoid' && S.target === 'area') {
    const p = Math.abs(S.base - S.top),
      h = Math.sqrt(S.side * S.side - p * p)
    return (
      'A altura é ' +
      fmt(h) +
      ', porque ' +
      S.side +
      '² − ' +
      p +
      '² = ' +
      fmt(h * h) +
      '. Área: (' +
      S.base +
      ' + ' +
      S.top +
      ') × ' +
      fmt(h) +
      ' ÷ 2 = ' +
      fmt(((S.base + S.top) * h) / 2) +
      '.'
    )
  }
  if (i === 81)
    return 'Basta um aluno sem nenhum problema resolvido para “todos resolveram pelo menos um” ser falsa.'
  if (i === 89) {
    const all = S.width ** 2 + S.depth ** 2 + S.height ** 2
    return (
      S.width +
      '² + ' +
      S.depth +
      '² + ' +
      S.height +
      '² = ' +
      all +
      '. A diagonal é a raiz de ' +
      all +
      ': ' +
      ans +
      '.'
    )
  }
  if (i === 90) {
    const [v, a, f] = S.shape === 'piramide' ? [5, 8, 5] : [8, 12, 6]
    return (
      'São ' +
      v +
      ' vértices, ' +
      a +
      ' arestas e ' +
      f +
      ' faces: ' +
      v +
      ' − ' +
      a +
      ' + ' +
      f +
      ' = ' +
      (v - a + f) +
      '.'
    )
  }
  return ''
}
function responseTip() {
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
      ? D.q
          .match(/\d+/g)
          .map(Number)
          .reduce((a, b) => (a * (a - 1)) / ((a + b) * (a + b - 1)))
      : i === 40 && j === 1
        ? 28 / 3
        : i === 49 && j === 2
          ? 4 / 3
          : null
  if (exact != null && roundedFrom(exact))
    return 'Sua conta está certa! Agora escreva o valor exato, em fração.'
  if (i === 48 && j === 2 && Number.isInteger(t))
    return 'O resultado aqui não é inteiro. A haste mede quantas vezes a própria sombra?'
  const target = labValue()
  if (target != null && decimals() < (i === 84 ? 3 : 4) && roundedFrom(target))
    return (
      'Está quase! Escreva com ' +
      (i === 84 ? 3 : 4) +
      ' casas decimais' +
      (i === 65 || i === 67 ? ', ou em fração.' : '.')
    )
  if (i === 84) {
    const { p, q } = S,
      left = S.target === 'left',
      near = (x) => Math.abs(t - x) < 0.006
    if (left && near(Math.sqrt(p * q)))
      return fmt(t) + ' é a altura. A pergunta é sobre o lado esquerdo do triângulo grande.'
    if (!left && near(Math.sqrt(p * (p + q))))
      return fmt(t) + ' é o lado esquerdo do triângulo grande. A pergunta é sobre a altura.'
    if (near(Math.sqrt(q * (p + q))))
      return (
        fmt(t) +
        ' é o lado direito do triângulo grande. A pergunta é sobre ' +
        (left ? 'o lado esquerdo.' : 'a altura.')
      )
    if (t === p + q) return t + ' é a base inteira. Use essa medida para comparar os triângulos.'
    if (t <= 0) return 'Uma medida é sempre maior que zero.'
    const name = left ? 'lado ' : 'altura ',
      whole = left ? p + q : q
    return (
      'Com ' +
      name +
      fmt(t) +
      ', ' +
      p +
      ' ÷ ' +
      fmt(t) +
      ' = ' +
      fmt(p / t) +
      ' e ' +
      fmt(t) +
      ' ÷ ' +
      whole +
      ' = ' +
      fmt(t / whole) +
      '. Os dois resultados precisam ser iguais.'
    )
  }
  if (i === 71) {
    const all = S.n + S.step * S.count
    if (t === all)
      return all + ' é o total de casas andadas. O relógio só vai até ' + (S.modulus - 1) + '.'
    if (t === S.n % S.modulus) return 'Essa é a casa de antes dos saltos. Agora ande os saltos.'
    return (
      'Ao todo são ' + S.n + ' + ' + S.count + ' × ' + S.step + ' casas. Tire as voltas inteiras.'
    )
  }
  if (i === 0 && j === 0 && t === 7)
    return 'Somar conta os ingredientes separados. Para cada pão, quantos recheios você consegue experimentar?'
  if (
    ((i === 2 && j === 0) || i === 75 || i === 76) &&
    t === (i === 2 ? 56 : S.size * (S.size - 1))
  )
    return 'A dupla AB e a dupla BA têm as mesmas pessoas. Como tirar as repetições?'
  if (i === 15 && j === 1)
    return 'Observe a soma antes e depois de juntar duas parcelas. Ela muda quando você substitui as duas pelo resultado?'
  if (i === 1 && j === 0 && t === 20)
    return 'O 77 apareceu tanto na linha das dezenas quanto na das unidades. Quantas vezes ele deve contar?'
  if ((i === 5 && j === 2 && t === 5) || (i === 6 && j === 0 && t === 7))
    return 'O caminho pela malha e o segmento em linha reta medem coisas diferentes. Qual foi pedido?'
  if (i === 50 && t === S.base)
    return 'O desconto incide sobre o valor maior, após o aumento. Compare quanto entrou e quanto saiu.'
  if (i === 52)
    return (
      'Com sua previsão, a equipe faz ' +
      fmt(t * S.workers) +
      ' pessoa-horas. O trabalho pedido é de ' +
      S.work +
      ' pessoa-horas.'
    )
  if (i === 54 || i === 55)
    return i === 54
      ? 'Aqui queremos a diferença entre as taxas em pontos percentuais.'
      : 'A segunda taxa vale só sobre a parte que já foi selecionada. Experimente com cem participantes.'
  if (i === 58)
    return (
      'Com essa base, o valor final seria ' +
      fmt(t * (1 + S.change / 100)) +
      '. A meta é ' +
      S.base +
      '.'
    )
  if (i === 61 && t === S.sideA * S.sideB * S.scale)
    return 'Você aplicou o fator a um lado. O que aconteceu com o outro lado?'
  if (i === 65 || i === 67)
    return (
      'Com x = ' +
      fmt(t) +
      ', os dois lados valem ' +
      fmt(t * S.a + S.b) +
      ' e ' +
      fmt(t * S.c + S.d) +
      '. Tente aproximá-los.'
    )
  if (i === 72 || i === 73)
    return t < 0 || t >= S.divisor
      ? 'O resto precisa estar entre 0 e ' + (S.divisor - 1) + '.'
      : 'Confira se a diferença entre ' +
          S.n +
          ' e ' +
          fmt(t) +
          ' forma grupos completos de ' +
          S.divisor +
          '.'
  if (i === 86)
    return (
      'A hipotenusa prevista ao quadrado vale ' +
      fmt(t * t) +
      '. Compare com os quadrados dos catetos.'
    )
  if (i >= 141 && i <= 144) {
    const [a, b] = D.q.match(/\d+/g).map(Number)
    if (Math.abs(t - (a / (a + b)) ** 2) < 0.00001)
      return 'Essa conta funciona com reposição. Retire uma peça A da urna e confira a segunda chance.'
  }
  if (i >= 211 && i <= 214) {
    const [a, b] = D.q.match(/\d+/g).map(Number)
    if (t === a + b)
      return 'Os participantes dos dois grupos foram contados duas vezes. Ajuste a interseção.'
  }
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
  tip =
    'Uma cor usada não pode voltar em outra faixa. Conte as opções restantes antes de preencher cada posição.'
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
        'Opções por faixa',
        range(3)
          .map((k) => (picked.length >= k ? 5 - k : '?'))
          .join(' × '),
      ),
  )
}
function pin() {
  const s = S.code || '',
    pool = S.pool || []
  tip =
    'Fixe o primeiro algarismo. Quantas senhas começam com ele? Repita o raciocínio nas demais posições.'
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
    'Procure um caso que falha',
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
  tip =
    'Escreva os lados em ordem crescente e descarte casos em que os dois menores não superam o maior.'
  return panel(
    'Terceiro lado · 9 − A − B',
    chain([a, b, c]) +
      readout('Teste', c < 1 ? 'Falta comprimento' : ok ? 'Fecha um triângulo' : 'Não fecha'),
    flex(
      num('p0', 'A', a, 1, 7) +
        num('p1', 'B', b, 1, 7) +
        btn(
          r.includes(trial) ? 'Já registrado' : 'Registrar',
          "edit({trials:[...(S.trials||[]),'" + trial + "']})",
          false,
          !ok || r.includes(trial) ? 'disabled' : '',
        ),
    ) + readout('Triângulos únicos', r.length),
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
  tip =
    'As diagonais se cortam ao meio e formam ângulos retos. Trabalhe com um dos quatro triângulos.'
  return panel(
    'Investigue as meias diagonais',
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
      btn(t ? 'Ocultar diagonais' : 'Traçar diagonais', 'edit({lines:!S.lines})', t) +
        (i !== 24 ? num('half', 'Outra metade', b, 1, 30) : ''),
    ) + (t ? readout('Lado²', a + '² + ' + b + '²') : ''),
  )
}
function nestedPercent() {
  const p = S.group1 ?? 60,
    b = S.group2 ?? 25
  tip = 'Considere cem estudantes. O segundo percentual se aplica só ao grupo que pratica esporte.'
  return panel(
    'Comece com 100 estudantes',
    info('Praticam esporte', p, 100, blue) + maskedBar('Jogam vôlei', (p * b) / 100, 100, teal),
    flex(num('group1', 'Esporte %', p, 1, 100) + num('group2', 'Vôlei %', b, 1, 100)),
  )
}
function ratioChange(i, j) {
  const [a, b] = i === 30 ? [40, 100] : j === 3 ? [80, 68] : [60000, 50000],
    model = S.reference || 0
  return panel(
    'Qual valor serve de base?',
    info('Início', a, Math.max(a, b), blue) +
      info('Fim', b, Math.max(a, b), teal) +
      big('(' + fmt(b) + ' − ' + fmt(a) + ') ÷ ' + fmt(model ? b : a) + ' × 100'),
    toggleRow('reference', ['Inicial', 'Final'], model),
  )
}
function trueOrFalse(j) {
  const l = j === 1 ? ['Ana', 'Bia'] : ['1ª', '2ª', '3ª', '4ª', '5ª'],
    m = S.lies || []
  tip =
    'Suponha que a primeira pessoa diga a verdade. Confira a fala seguinte. Depois, teste a hipótese oposta quando for permitido.'
  return panel(
    'Toque para indicar quem mente',
    series(l, (x, k) =>
      btn(
        x + ' · ' + (m.includes(k) ? 'Mente' : 'Verdade'),
        "mark('lies'," + k + ')',
        m.includes(k),
        j === 3 && !k ? 'disabled' : '',
      ),
    ),
    readout('Mentiras', m.length),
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
