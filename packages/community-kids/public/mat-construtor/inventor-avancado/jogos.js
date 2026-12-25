function tool() {
  const { i, j, q } = D,
    ns = (q.match(/\d+/g) || []).map(Number),
    [a, b, c, d] = ns,
    v = S.v ?? 0,
    u = S.u ?? 0,
    pa = S.pa || []
  tip = prompts[game]
  if (D.lab) return lab(i)
  if (D.kind === 'ordering') {
    const seq = S.seq || []
    return panel(
      'Construa o passo a passo',
      '<div class="ord">' +
        [...seq, ...range(D.order.length).filter((k) => !seq.includes(k))]
          .map((k) =>
            btn(
              (seq.includes(k) ? seq.indexOf(k) + 1 + ' · ' : '＋ ') + esc(D.order[k].label),
              "mark('seq'," + k + ')',
              seq.includes(k),
            ),
          )
          .join('') +
        '</div>',
    )
  }
  if (i === 114) return workshop(j)
  if (j === 8) return twoWays(i)
  if (i === 0 || i === 1) {
    if (i === 1 && j === 0) return fairList(a, b)
    if (!j || j === 5 || j === 9) return codes(b || 3, a || 2, j === 5 ? 'ban' : '')
    if (j === 1 || j === 2) {
      const n = j === 1 ? ns.length : a
      return codes(n, n, j === 1 ? 'distinct' : 'pair', j === 1 ? ns : letters)
    }
    if (j === 3)
      return panel(
        'Separe os dois grupos',
        info('Com estrela', b, a, gold) + info('Sem estrela', v, a),
        step('v', 'Sem estrela', v, 0, a) +
          field('v', 'Quantidade', v, 0, a) +
          readout('Total', v + b),
      )
    if (j === 4) return venn(a, b, c, d)
    if (j === 6) return matrix3(a, b, c)
    return panel(
      'Monte uma seleção de adesivos',
      series(range(a), (k) => select('pa', k, '★ ' + letters[k])),
      archive(
        pa
          .slice()
          .sort()
          .map((k) => letters[k])
          .join('') || '∅',
      ) + '∅ representa a seleção vazia.',
    )
  }
  if (i === 2) {
    if (j === 1)
      return panel(
        'Quanto falta para completar?',
        D.o
          .map(
            (x, k) =>
              btn(x, 'edit({v:' + k + '})', v === k) +
              bar(number(x), 1, x, k === v ? teal : '#b4c6d6'),
          )
          .join(''),
        'Compare as partes sem tinta.',
      )
    if (j === 6)
      return panel(
        'Teste receitas proporcionais',
        info('4 copos', 20, 60) + info(v + ' copos', v * 5, 60, blue),
        step('v', 'Copos', v, 0, 12),
      )
    if (j === 9) return inverseFraction()
    if (j === 7)
      return panel(
        'Marque cortes de 3,5 m',
        bar(v * 3.5, 42) + readout('Comprimento usado', fmt(v * 3.5) + ' m de 42 m'),
        step('v', 'Partes', v, 0, 12),
      )
    const n = [6, 0, 8, 16, 18, 15][j],
      t = [48, 0, 24, 16, 18, 15][j]
    return panel(
      'Pinte partes iguais',
      strip(n) + readout('Marcadas', pa.length + ' de ' + n),
      big((pa.length * t) / n + ' de ' + t) +
        (j === 3 ? 'Some as duas porções de tinta.' : 'Compare o todo com a parte marcada.'),
    )
  }
  if (i === 3 && [0, 2, 5].includes(j)) {
    const n = [8, 0, 10, 0, 0, 12][j]
    return panel(
      'Evite completar um par',
      group(n / 2, (k) =>
        flex(select('pa', k + 1) + ' + ' + select('pa', n - k) + ' = ' + (n + 1)),
      ),
      readout('Escolhidos', pa.length) +
        ' · ' +
        (pa.some((k) => pa.includes(n + 1 - k)) ? 'Par completo' : 'Nenhum par'),
    )
  }
  if (i === 3)
    return boxes({ 1: 3, 3: 2, 4: 5 }[j], j === 3 ? 9 : 18, 0).replace(
      'Distribuição equilibrada · 2 caixas',
      'Par e ímpar · distribuição equilibrada',
    )
  if (i >= 4 && i <= 6)
    return boxes([b, a, a, a, b, a, a, b, 0, 4][j], [0, 4, 7].includes(j) ? a : 130, 0)
  if (i === 7) return matrix3(S.more ? 3 : 2, 2, 2, true)
  if (i === 8) return boxes(S.n || 3, 15, 0) + step('n', 'Caixas', S.n || 3, 2, 8)
  if (i === 9) return factors(S.v ?? 3)
  if (i === 13) return reflectGrid()
  if (i === 10) return shape(6) + flex(btn('Limpar malha', 'edit({pa:[]})'))
  if (i === 11 || i === 40) {
    const x = S.x ?? 100,
      y = i === 40 ? x * 1.2 : x * (v ? 0.9 : 0.8),
      z = y * (i === 40 ? 0.8 : v ? 0.8 : 0.9)
    return panel(
      'Compare as bases',
      info('Início', x, x * 1.2) +
        info('Primeira mudança', +y.toFixed(2), x * 1.2, blue) +
        info('Segunda mudança', +z.toFixed(2), x * 1.2, teal),
      field('x', 'Valor inicial', x, 1, 1000) +
        (i === 11
          ? toggleRow('v', ['−20%, −10%', '−10%, −20%'], v) +
            readout('Com −30% de uma vez', fmt(0.7 * x))
          : ''),
    )
  }
  if (i === 12 && !j)
    return panel(
      'Moeda equilibrada',
      big('Cara ou coroa?') + info('Caras previstas em 10', v, 10),
      step('v', 'Previsão', v, 0, 10) + 'Guarde sua previsão. Os lançamentos vêm a seguir.',
    )
  if (i === 12) return coins() + (S.v != null ? readout('Previsão em dez lançamentos', v) : '')
  if (i <= 16) return logic(i, j, a, b)
  if (i === 17) {
    if (j === 3) return dimensions()
    if (j === 4)
      return panel(
        'Amplie o quadrado',
        rect(v ? 6 : 3, v ? 6 : 3),
        toggleRow('v', ['3 cm', '6 cm'], v),
      )
    return shape(j === 5 ? 5 : 4, range(j === 5 ? 25 : 16))
  }
  if (i === 18) {
    if (!j)
      return panel('Retire duas por vez', flex(dots(12 - 2 * v)), step('v', 'Jogadas', v, 0, 6))
    if (j === 2)
      return panel(
        'Dois restos iguais a 1',
        big(3 * v + 1 + ' + ' + (3 * u + 1) + ' = ' + (3 * v + 3 * u + 2)),
        step('v', 'Trios em A', v, 0, 8) + step('u', 'Trios em B', u, 0, 8),
      )
    if (j === 3) return progression(a, b)
    if (j === 4)
      return panel(
        'Monte a soma',
        series(range(6), (k) => select('pa', k + 1)),
        big('Soma ' + sum(pa)),
      )
    if (j === 5) return domino15()
  }
  if (i >= 18 && i <= 21) {
    if (j === 2 || i === 18 || j === 6) {
      const n = j === 6 ? a + v : (S.alt ?? a),
        g = S.g ?? 0
      return panel(
        'Agrupe de ' + b + ' em ' + b,
        big(n + ' = ' + g + ' × ' + b + ' + ' + (n - g * b)) + bar(g * b, n),
        step('g', 'Grupos', g, 0, Math.floor(n / b)) +
          flex(
            btn(
              'Formar 5 grupos',
              'edit({g:' + Math.min(g + 5, Math.floor(n / b)) + '})',
              false,
              g + 5 > Math.floor(n / b) ? 'disabled' : '',
            ),
          ) +
          (j === 6
            ? step('v', 'Somar', v, 0, b).replaceAll('edit({v:', 'edit({g:0,v:')
            : 'Quantos grupos inteiros ainda cabem?'),
      )
    }
    if (j === 3) return progression(a, b)
    if (j === 5 || (j === 9 && i === 21)) {
      const x = a || 3,
        n = v + 1
      return panel(
        'Último algarismo',
        series(
          range(n),
          (k) => '<b>' + x + '<sup>' + (k + 1) + '</sup> → ' + (x ** (k + 1) % 10) + '</b>',
        ),
        step('v', 'Multiplicações extras', v, 0, 11),
      )
    }
    if (j === 7)
      return panel(
        'Agrupe em pares consecutivos',
        big('1 · 2 / 3 · 4 / …') + readout('Até ' + b, 'Agrupados · ' + 2 * v),
        step('v', 'Pares', v, 0, Math.floor(b / 2)) +
          flex(
            btn(
              '+ 5 pares',
              'edit({v:' + Math.min(Math.floor(b / 2), v + 5) + '})',
              false,
              v + 5 > Math.floor(b / 2) ? 'disabled' : '',
            ),
          ),
      )
    const n = a || (i === 20 ? 4 : 2),
      x = 2 * v + 1,
      prod = j === 1,
      fs = range(n).map((k) => x + 2 * k)
    return panel(
      prod ? 'Um fator par e ímpares' : 'Some os ímpares',
      big((prod ? '2 × ' : '') + fs.join(prod ? ' × ' : ' + ')) +
        big('= ' + (prod ? fs.reduce((a, b) => a * b, 2) : sum(fs))),
      step('v', 'Avançar pares', v, 0, 6),
    )
  }
  if (i === 22 && j === 9) return unequalChance()
  if (i === 22 || i === 23) return probability(j, a, b)
  if (i === 24) return geometry(j)
  if (i <= 39) {
    const x = v ? a / 2 : a,
      y = v ? (a * 2) / 3 : a
    // Na última retirada a barra encolhe, mas o número pedido fica com quem joga.
    const left = (name, n, c) => readout(name, v === 2 && !win ? '?' : n) + bar(n, a, name, c)
    return panel(
      'O que sobra em cada caminho?',
      left('Debinha · metade, depois um terço', v === 2 ? (x * 2) / 3 : x, blue) +
        left('Dedé · um terço, depois metade', v === 2 ? y / 2 : y),
      toggleRow('v', ['Início', '1ª retirada', '2ª retirada'], v),
    )
  }
  if (i === 41)
    return panel(
      'Comprimentos dobrados',
      rect(v ? 6 : 3, v ? 4 : 2),
      toggleRow('v', ['Original', 'Dobro'], v),
    )
  if (i <= 45) {
    return dimensions(a).replace(/perímetro (\d+)/, win ? 'contorno $1' : 'contorno ?')
  }
  if (i === 46)
    return panel(
      'Complete o retângulo',
      svg(
        '<path d="M45 25H355V165H45Z" fill="white" stroke="' +
          blue +
          '" stroke-width="3"/><path d="M45 25V165H355Z" fill="' +
          blue +
          '"/>' +
          (v ? '<path d="M45 25H355V165Z" fill="' + gold + '"/>' : ''),
      ),
      toggleRow('v', ['Triângulo', 'Compor com uma cópia'], v),
    )
  if (i === 47) {
    const h = S.h || [2, 2, 2, 2],
      f = (k) => Math.max(h[k], h[k + 2]),
      l = (k) => Math.max(h[k * 2], h[k * 2 + 1])
    return panel(
      'Toque para variar a altura de 0 a 2',
      blocks(
        2,
        2,
        2,
        range(8).map((k) => (h[k % 4] > Math.floor(k / 4) ? 2 : 0)),
      ) +
        grid(2, 2, (k) =>
          btn(
            h[k],
            'edit({h:(' + JSON.stringify(h) + ').map((x,j)=>j===' + k + '?(x+1)%3:x)})',
            h[k] > 0,
          ),
        ),
      readout('Frente · ' + [f(0), f(1)].join(' e '), 'Lado · ' + [l(0), l(1)].join(' e ')) +
        big(sum(h) + ' cubos'),
    )
  }
  if (i === 48)
    return panel(
      'Três consecutivos',
      big([v, v + 1, v + 2].join(' · ')) +
        readout('Soma', 3 * v + 3) +
        readout('Produto', v * (v + 1) * (v + 2)),
      step('v', 'Primeiro', v, -9, 12),
    )
  if (i <= 52) {
    const k = v || 1
    return panel(
      'Mesma medida de corte',
      [a, b]
        .map(
          (n) =>
            readout(n + ' cm', Math.floor(n / k) + ' pedaços · sobra ' + (n % k)) +
            bar(n - (n % k), n),
        )
        .join(''),
      step('v', 'Corte em cm', k, 1, a),
    )
  }
  if (i === 53) return shape(5, [], false, true)
  if (i <= 57) return boxes(b, b * a + 2, b)
  if (i <= 61)
    return panel(
      'Teste os dois sinais',
      big('(' + v + ')² = ' + v * v) + readout('Alvo', a),
      step('v', 'Valor de x', v, -9, 9) + flex(btn('Inverter sinal', 'edit({v:' + -v + '})')),
    )
  if (i <= 65) return testRoot(a, b, c)
  return finalTools(i, ns, v, u, pa)
}
function domino15() {
  const ar = S.pa || []
  return panel(
    'Dominós · toque em duas casas vizinhas',
    grid(3, 5, (k) =>
      btn(
        ar.includes(k) ? Math.floor(ar.indexOf(k) / 2) + 1 : '',
        'paintSquare(' + k + ')',
        ar.includes(k),
      ),
    ),
    readout('Casas livres', 15 - ar.length),
  )
}
function finalTools(i, ns, v, u, pa) {
  const [a, b, c, d, e, f] = ns
  if (i === 66) {
    const x = 120 + v * 15,
      A = Math.round((Math.atan2(120, x - 40) * 180) / Math.PI),
      B = Math.round((Math.atan2(120, 293 - x) * 180) / Math.PI)
    return panel(
      'Mova o vértice superior',
      svg(
        line(40, 150, 293, 150) +
          line(293, 150, 380, 150, pink) +
          line(40, 150, x, 30) +
          line(x, 30, 293, 150) +
          txt(85, 139, A + '°') +
          txt(x, 62, 180 - A - B + '°') +
          txt(255, 139, B + '°') +
          txt(324, 139, 180 - B + '°'),
      ),
      step('v', 'Posição', v, 0, 8) + 'Medidas aproximadas em graus.',
    )
  }
  if (i === 67 || i === 102) {
    const r = v ? 76 : 38,
      h = i === 102 ? (v ? 48 : 96) : 0,
      y = 95 - h / 2
    return panel(
      i === 67 ? 'Mesmo centro, novo raio' : 'Compare base e altura',
      svg(
        (h
          ? '<path d="M' +
            (200 - r) +
            ' ' +
            y +
            'v' +
            h +
            'a' +
            r +
            ' 21 0 0 0 ' +
            2 * r +
            ' 0v-' +
            h +
            '" fill="#dae9f6" stroke="' +
            blue +
            '" stroke-width="3"/>'
          : '') +
          '<ellipse cx="200" cy="' +
          y +
          '" rx="' +
          r +
          '" ry="' +
          (h ? 21 : r) +
          '" fill="#b9e3ef" stroke="' +
          blue +
          '" stroke-width="3"/>' +
          line(200, y, 200 + r, y, pink, 4) +
          txt(200 + r + 45, y + 5, 'r = ' + (v ? 4 : 2)) +
          (h ? txt(87, 100, 'h = ' + (v ? 3 : 6)) : ''),
      ),
      toggleRow('v', ['Inicial', 'Transformado'], v) +
        big(i === 67 ? 'C = 2πr   ·   A = πr²' : 'V = πr²h'),
    )
  }
  if (i === 68) {
    const x = v / 2,
      y = u / 2
    return panel(
      'Localize o ponto médio',
      svg(
        line(100, 165, 300, 165) +
          line(300, 165, 300, 15) +
          line(300, 15, 100, 165) +
          txt(80, 173, 'A') +
          txt(320, 173, 'B') +
          txt(320, 25, 'C') +
          [
            [0, 0],
            [4, 0],
            [4, 3],
          ]
            .map(([a, b]) => line(100 + 50 * x, 165 - 50 * y, 100 + 50 * a, 165 - 50 * b, blue, 2))
            .join('') +
          '<circle cx="' +
          (100 + 50 * x) +
          '" cy="' +
          (165 - 50 * y) +
          '" r="7" fill="' +
          gold +
          '"/>',
      ),
      halfStep('v', 'x', v, 8) +
        halfStep('u', 'y', u, 6) +
        readout(
          'M (' + fmt(x) + ', ' + fmt(y) + ')',
          'MA · MB · MC = ' +
            [Math.hypot(x, y), Math.hypot(x - 4, y), Math.hypot(x - 4, y - 3)].map(fmt).join(' · '),
        ),
    )
  }
  if (i <= 72) return codeStudy(a)
  if (i <= 75) return paths(c, d, e, f)
  if (i === 76) {
    const x = v || 2
    return panel(
      'Dado A × dado B',
      grid(6, 6, (k) => {
        const t = (k % 6) + Math.floor(k / 6) + 2
        return choice('v', t, t).replace('class=""', t === x ? 'class="on"' : 'class=""')
      }),
      readout('Soma ' + x, 6 - Math.abs(7 - x) + ' de 36') + 'Toque em outra soma para comparar.',
    )
  }
  if (i === 77)
    return panel(
      'Uma unidade muda de lado',
      info('a', 3 + v, 12, blue) + info('b', 9 - v, 12),
      step('v', 'Operações', v, 0, 9) + big('(' + (3 + v) + ', ' + (9 - v) + ')'),
    )
  if (i === 78) return logic(78, 0)
  if (i <= 82) return statistics(a, b, c, d)
  if (i === 83)
    return panel(
      'Troque centenas por dezenas',
      flex(dots(3 - v, 0, 'C')) + flex(dots(v * 10, 1, 'D')),
      step('v', 'Trocas', v, 0, 3) + big(3 - v + ' × 100 + ' + v * 10 + ' × 10'),
    )
  if (i === 84)
    return panel(
      'Particione o retângulo',
      svg(
        '<rect x="44" y="12" width="312" height="168" fill="' +
          blue +
          '"/><rect x="44" y="12" width="312" height="' +
          12 * v +
          '" fill="' +
          gold +
          '"/>' +
          txt(200, 103, '26 × 14'),
      ),
      step('v', 'Linhas no primeiro grupo', v, 0, 14) + big('26 × ' + v + ' + 26 × ' + (14 - v)),
    )
  if (i === 85) {
    const x = S.x ?? 175
    return panel(
      'Veículos de sete lugares',
      big(7 * x + ' lugares') + readout('Demanda', '1.234 passageiros'),
      step('x', 'Veículos', x, 160, 190) + readout('Sem lugar', Math.max(0, 1234 - x * 7)),
    )
  }
  if (i === 86) {
    const pts = [
      [112, 96],
      [156, 20 + v * 7],
      [244, 20],
      [288, 96],
      [244, 172],
      [156, 172],
    ]
    const angles = pts.map(([x, y], k) => {
      const angle = ([a, b]) => Math.atan2(b - y, a - x),
        t = (Math.abs(angle(pts[(k + 5) % 6]) - angle(pts[(k + 1) % 6])) * 180) / Math.PI
      return Math.round(Math.min(t, 360 - t))
    })
    return panel(
      'Mude um vértice',
      svg(
        pts
          .map(
            ([x, y], k) =>
              line(x, y, ...pts[(k + 1) % 6]) +
              txt(x + (x < 200 ? -26 : 26), y + 6, angles[k] + '°'),
          )
          .join(''),
      ),
      step('v', 'Deslocamento', v, 0, 5) + 'Compare os seis ângulos aproximados.',
    )
  }
  if (i === 87) {
    const ar = S.order || [8, 1, 6, 3, 5, 7, 4, 9, 2],
      t = [
        [0, 1, 2],
        [3, 4, 5],
        [6, 7, 8],
        [0, 3, 6],
        [1, 4, 7],
        [2, 5, 8],
        [0, 4, 8],
        [2, 4, 6],
      ]
    return panel(
      'Troque dois números',
      grid(3, 3, (k) => btn(ar[k], 'magic(' + k + ')', k === S.pick)),
      ['Linhas', 'Colunas', 'Diagonais']
        .map((l, j) =>
          readout(
            l,
            t
              .slice(3 * j, 3 * j + 3)
              .map((r) => sum(r.map((k) => ar[k])))
              .join(' · '),
          ),
        )
        .join('') + 'Quais quatro somas passam pelo centro?',
    )
  }
  if (i === 88) {
    const x = S.x ?? 42,
      y = S.y ?? 18,
      r = x % y
    return panel(
      'Acompanhe os restos',
      big(x + ' = ' + Math.floor(x / y) + ' × ' + y + ' + ' + r) +
        flex(
          btn('Trocar o par', 'edit({x:' + y + ',y:' + r + '})', false, !r ? 'disabled' : '') +
            btn('Recomeçar', 'edit({x:42,y:18})'),
        ),
      flex(field('x', 'a', x, 1, 200) + field('y', 'b', y, 1, 200)) +
        'Compare os divisores comuns dos dois pares.',
    )
  }
  if (i <= 92) {
    const s = pa.join('')
    return panel(
      'Toque nos algarismos em ordem',
      big(s.padEnd(3, '_')) + series(ns, (k) => select('pa', k)),
      archive(s, pa.length === 3 && pa[0] !== 0) +
        flex(btn('Nova tentativa', 'edit({pa:[]})')) +
        (pa[0] === 0 ? 'Zero à esquerda não forma uma centena.' : ''),
    )
  }
  if (i <= 96) {
    const x = S.x ?? 3,
      y = v ? a : 0
    return panel(
      'Compare as duas coleções',
      info('Menor', x + y, 36) + info('Maior', 3 * x - y, 36, blue),
      step('x', 'Menor no início', x, Math.ceil(a / 3), 12) +
        toggleRow('v', ['Antes', 'Transferir ' + a], v),
    )
  }
  if (i === 97) {
    const n = S.n ?? 9,
      k = Math.min(v, n - 1)
    return panel(
      'Marque a pessoa na fila',
      series(range(n), (j) => btn(j === k ? '★' : '●', 'edit({v:' + j + '})', k === j)),
      step('n', 'Pessoas', n, 5, 15) + readout('Esquerda · ' + (k + 1), 'Direita · ' + (n - k)),
    )
  }
  if (i <= 101) {
    const k = S.k ?? a
    return panel(
      'Investigue o período',
      series(range(6), (j) =>
        btn(
          k + j + ' ' + ['★', '●', '■'][(k + j - 1) % 3],
          "mark('pa'," + (k + j) + ')',
          pa.includes(k + j),
        ),
      ),
      step('k', 'Início da janela', k, 1, 45) + readout('Marcadas', pa.join(' · ')),
    )
  }
  if (i <= 106) return venn(a, b, c, d)
  if (i <= 110)
    return panel(
      'Reagrupe a sobra',
      big(u + v + ' × ' + a + ' + ' + (v ? 0 : a)) + flex(dots(v ? 0 : a)),
      step('u', 'Quociente inicial', u, 0, 8) + toggleRow('v', ['Início', 'Formar outro grupo'], v),
    )
  if (i === 111)
    return panel(
      'Compare a mesma fita',
      strip(12) + strip(6, 'pb'),
      readout('Blocos pequenos', pa.length) +
        readout('Blocos grandes', (S.pb || []).length) +
        'Pinte até chegar ao mesmo comprimento.',
    )
  if (i === 112)
    return panel(
      'Conte as viradas de dia',
      series(['28 abr', '29 abr', '30 abr', '1 mai', '2 mai', '3 mai'], (x, k) =>
        btn(x, 'edit({v:' + k + '})', k <= v),
      ),
      step('v', 'Dias passados', v, 0, 5) + big(v + 1 + ' datas'),
    )
  return dimensions()
}
// Dois jeitos de resolver a mesma pergunta: o desenho deixa testar, sem dizer qual está certo.
function twoWays(i) {
  const v = S.v ?? 0,
    pa = S.pa || [],
    odds = S.odds || [1, 3, 5, 7, 9]
  if (i === 1)
    return codes(4, 3)
      .replace('Entrada × oficina', 'Letra × número')
      .replace('combinações', 'códigos')
  if (i === 6)
    return boxes(3, 9, 0)
      .replace('Distribuição equilibrada · 3 caixas', 'Meias de cada cor')
      .replaceAll('Fichas', 'Meias')
      .replaceAll('uma camada', 'uma de cada cor')
      .replace('Caixa mais cheia', 'Cor com mais meias')
  if (i === 16)
    return panel(
      'Marque as filas que obedecem às duas pistas',
      series(
        [
          'Debinha, Dedé, Zappy',
          'Debinha, Zappy, Dedé',
          'Dedé, Debinha, Zappy',
          'Dedé, Zappy, Debinha',
          'Zappy, Debinha, Dedé',
          'Zappy, Dedé, Debinha',
        ],
        (x, k) => select('pa', k, x),
      ),
      readout('Filas marcadas', pa.length + ' de 6'),
    )
  if (i === 21)
    return panel(
      'Troque os ímpares',
      series(odds, (n, k) =>
        btn(
          n,
          'edit({odds:' + JSON.stringify(odds.map((x, m) => (m === k ? (x + 2) % 10 : x))) + '})',
        ),
      ) + big(odds.join(' + ') + ' = ' + sum(odds)),
      'Toque num número para trocá-lo pelo próximo ímpar.',
    )
  if (i === 2)
    return panel(
      'Pinte partes iguais de 20',
      strip(4) + readout('Cada parte', '20 ÷ 4'),
      readout('Pintadas', pa.length + ' de 4'),
    )
  return probability(0, 3, 2).replaceAll('>Am<', '>Ve<')
}
function magic(k) {
  if (!S.order) S.order = [8, 1, 6, 3, 5, 7, 4, 9, 2]
  swap(k)
}

function clue() {
  if (D.kind === 'ordering')
    return /^Coloque a representação|^Passos independentes/.test(D.hint)
      ? 'Comece pelo que é preciso descobrir. Termine verificando se o resultado resolve o problema.'
      : D.hint
  const h2 = specificHint()
  if (h2) return h2
  if (D.lab) return clues[D.i - 25]

  const h = D.hint
  return h && !/Procure a relação que permanece|organize os casos|Releia o enunciado/i.test(h)
    ? h
    : tip && tip !== h && tip !== 'Compare a montagem com o que o problema pede.'
      ? tip
      : prompts[game]
}
function enrich() {
  const el = get('board')
  el.querySelectorAll('button').forEach((b) => {
    if (b.disabled) return
    if (
      b.closest('.flex,.strip2,.lattice,.ord,.prod') &&
      !['+', '−'].includes(b.textContent) &&
      /mark\(|paint\(|swap\(|edit\(\{cells/.test(b.getAttribute('onclick'))
    )
      b.setAttribute('aria-pressed', String(b.classList.contains('on')))
  })
  const n = get('num')
  if (n) n.setAttribute('aria-label', D.label || 'Sua resposta')
  const text = get('written')
  if (text) text.maxLength = D.lab ? 1000 : 1500
  const tr = get('tray')
  if (!win && !review)
    tr.insertAdjacentHTML(
      'afterbegin',
      '<button type="button" class="keep" onclick="quickSave()" aria-label="Guardar este teste no diário">+ Guardar teste</button>',
    )
  if (win) get('instruction').setAttribute('aria-live', 'polite')
}
function quickSave() {
  book.notes[game] ??= {}
  recordTest()
  msg('Teste guardado. Mude uma condição e compare os resultados no diário.', 2)
}
function fitBoard() {
  const stage = document.querySelector('article')
  if (!win && !review && stage.scrollHeight - stage.clientHeight > 6)
    get('play').classList.add('dense')
}
window.addEventListener('resize', () => {
  if (!get('play').hidden) {
    get('play').classList.remove('dense')
    fitBoard()
  }
})
function turnPiece(axis) {
  const index = (S.sel || 1) - 1,
    model = S.piece ?? pieces[index].celulas
  const points = model.map(([x, y, z]) => (axis ? [x, -z, y] : [-y, x, z]))
  const remap = points.map((p) => p.map((v, i) => v - Math.min(...points.map((a) => a[i]))))
  edit({ piece: remap, spot: 0, preview: true })
}
function viewPiece(index) {
  const shape = S.piece ?? pieces[index].celulas
  const [w, d, h] = range(3).map((j) => 1 + Math.max(...shape.map((p) => p[j])))
  return blocks(
    w,
    d,
    h,
    range(w * d * h).map((i) =>
      shape.some(([x, y, z]) => x + w * y + w * d * z === i) ? index + 1 : 0,
    ),
  )
}
function placeCube(m) {
  const ar = (S.ar || Array(12).fill(0)).slice(),
    sel = S.sel || 1
  const undo = [...(S.undo || []), ar.slice()].slice(-30)
  if (ar[m] === sel) ar[m] = 0
  else if (ar.filter((x) => x === sel).length >= pieces[sel - 1].celulas.length)
    return msg(
      'Você já usou todos os cubos desta peça. Selecione outra ou toque em um cubo da mesma peça para retirá-lo.',
    )
  else ar[m] = sel
  edit({ ar, undo, preview: false })
}
function pieceButtons() {
  return fitControls()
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
