function baseTool() {
  let { i, j, q, t } = D,
    ns = (q.match(/\d+(?:,\d+)?/g) || []).map(number),
    [a = 2, b = 3, c = 1, d = 1] = ns,
    v = S.v ?? 1,
    u = S.u ?? 0
  tip = D.hint || 'Compare a montagem com o que o problema pede.'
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
  if (i === 215) return workshop(j)
  if (i === 4 && j === 2)
    return panel(
      'Escolha a dezena e marque as unidades possíveis',
      toggleRow('u', range(10), u) +
        flex(
          range(10)
            .map((k) =>
              btn('' + u + k, "mark('pa'," + (u * 10 + k) + ')', S.pa?.includes(u * 10 + k)),
            )
            .join(''),
        ),
      big((S.pa || []).length + ' senhas'),
    )
  if (i === 1 && j === 4) return pathTest(2, 1)
  if (
    (i === 0 && j === 4) ||
    (i === 1 && j === 1) ||
    (i === 2 && j === 2) ||
    (i === 3 && j === 1) ||
    (i === 4 && j === 1)
  ) {
    const count = [4, 5, 5, 9, 7][i],
      l = 'ABCDEFGHI'
    return panel(
      'Marque cada dupla uma única vez',
      grid(count, count, (k) => {
        const r = Math.floor(k / count),
          c = k % count,
          t = r * count + c,
          z = c * count + r
        return r === c
          ? '<b>×</b>'
          : btn(l[r] + l[c], "mark('pa'," + Math.min(t, z) + ')', S.pa?.includes(Math.min(t, z)))
      }),
      big((S.pa || []).length + ' duplas') + 'AB e BA representam a mesma dupla.',
    )
  }
  if (i === 2 && j === 5) return pairs(3, 4, 'Reserve um par para a combinação proibida.')
  if (i === 2 && j === 7)
    return panel(
      'Inclua ou retire adesivos',
      flex(
        range(4)
          .map((k) => btn('ABCD'[k], "mark('pa'," + k + ')', S.pa?.includes(k)))
          .join(''),
      ),
      big((S.pa || []).length + ' de 4') +
        flex(
          btn(
            'Registrar seleção',
            "mark('sets',[...(S.pa||[])].sort().map(k=>'ABCD'[k]).join('')||'∅')",
          ),
        ) +
        flex((S.sets || []).join(' · ')),
    )
  if (i === 0 && j === 0) return notebook()
  if (i === 0 && j === 1)
    return panel(
      'Suco ou chá',
      flex(
        range(7)
          .map((k) =>
            btn(
              (k < 4 ? 'Suco ' : 'Chá ') + (k < 4 ? k + 1 : k - 3),
              "mark('pa'," + k + ')',
              S.pa?.includes(k),
            ),
          )
          .join(''),
      ),
      big((S.pa || []).length + ' opções'),
    )
  if (i === 0 && j === 2)
    return pairs(2, 4, 'Cada linha é um primeiro caminho e cada coluna é uma continuação.')
  if (i === 0 && j === 5) return pairs(2, 3, 'Colunas 1, 2 e 3 representam os algarismos 0, 1 e 2.')
  if (i === 1 && j === 3)
    return panel(
      'Marque na sequência',
      grid(5, 4, (k) => btn(k + 1, "mark('pa'," + k + ')', S.pa?.includes(k))),
      big((S.pa || []).length + ' marcados'),
    )
  if ((i === 3 && j !== 1) || (i === 4 && !j) || (i === 2 && !j) || t === 'contagem')
    return pairs(
      i === 4 ? 4 : a,
      i === 4 ? 5 : b,
      t === 'contagem' || (i === 3 && j === 2) ? 'Reserve uma combinação proibida.' : '',
    )
  if ((i === 3 && j === 1) || (i === 4 && j > 0) || (i === 2 && j >= 2 && j <= 7))
    return calculate(a, b)
  if (i < 5) return codes()
  if (i === 12) u = (S.half ?? 2) - 1
  if (i === 12)
    return panel(
      'Dois inteiros, a mesma fração',
      big('A · ' + 2 * v) +
        flex(dots(v) + dots(v, 1)) +
        big('B · ' + 2 * (u + 1)) +
        flex(dots(u + 1) + dots(u + 1, 1)),
      flex(step('v', 'Metade A', v, 1, 10) + step('half', 'Metade B', u + 1, 1, 10)),
    )
  if (i === 86 || (i >= 87 && i <= 89)) {
    const left = a / 2
    return panel(
      'Acompanhe a coleção',
      flex(dots(u === 0 ? a : u === 1 ? left : (left * 2) / 3)),
      toggleRow('u', ['Início', 'Usar metade', 'Usar ⅓ do resto'], u),
    )
  }

  if (t === 'operacoes')
    return panel(
      'Capacidade de cada caixa · ' + b,
      flex(
        range(v)
          .map(
            (k) => '<div class="boxitem">' + dots(Math.min(b, Math.max(0, a - k * b))) + '</div>',
          )
          .join(''),
      ) + big('Restam ' + Math.max(0, a - b * v) + ' peças'),
      step('v', 'Caixas', v, 1, 10),
    )
  if ((i >= 9 && i <= 11) || t === 'gavetas' || t === 'operacoes') {
    let n =
      t === 'gavetas'
        ? a
        : i === 9
          ? [4, 12, 3, 3, 2, 4][j]
          : i === 10
            ? [7, 6, b][j]
            : i === 11
              ? [5, 4, 3][j]
              : b
    n = Math.max(2, Math.min(12, S.boxes ?? n))
    const ar = range(n).map((k) => Math.floor(u / n) + (k < u % n ? 1 : 0))
    return panel(
      t === 'operacoes' ? 'Capacidade · ' + n : 'Distribua sem concentrar',
      flex(
        ar
          .map(
            (x, k) =>
              '<div class="boxitem">' +
              (t === 'operacoes' ? 'Coluna ' : 'Caixa ') +
              (k + 1) +
              '<br><b>' +
              x +
              '</b></div>',
          )
          .join(''),
      ),
      step('boxes', t === 'operacoes' ? 'Colunas' : 'Caixas', n, 2, 12) +
        step('u', 'Fichas', u, 0, 60) +
        btn(
          'Adicionar uma por caixa',
          'edit({u:' + (u + n) + '})',
          false,
          u + n > 60 ? 'disabled' : '',
        ),
    )
  }

  if (i === 14 && j === 7)
    return panel(
      'Marque as afirmações falsas',
      flex(
        range(7)
          .map((k) => btn(S.pa?.includes(k) ? 'F' : 'V', "mark('pa'," + k + ')', S.pa?.includes(k)))
          .join(''),
      ),
    )
  if (i === 14)
    return panel(
      'Teste a ordem',
      flex(
        (S.line || [0, 1, 2])
          .map((k, j) => btn(['Lia', 'Rui', 'Sol'][k], 'swap(' + j + ')', S.pick === j))
          .join(''),
      ),
      'Selecione duas pessoas para trocar suas posições.',
    )
  if (i === 152) {
    return panel(
      'Construa um caso de teste',
      svg(
        '<defs><pattern id="stripe" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M0 0L10 10" stroke="#17244e" stroke-width="4"/></pattern></defs><path d="' +
          [
            'M135 28H265V158H135Z',
            'M200 12L290 164H110Z',
            'M124 95a76 76 0 1 0 152 0a76 76 0 1 0 -152 0',
          ][u] +
          '" stroke="#17244e" stroke-width="3" fill="' +
          (S.stripe ? 'url(#stripe)' : S.blue ? '#70bbff' : '#ffc02e') +
          '"/>',
      ) + toggleRow('u', ['Quadrado', 'Triângulo', 'Círculo'], u),
      flex(
        btn('Listras', 'edit({stripe:!S.stripe})', S.stripe) +
          btn('Cor', 'edit({stripe:false,blue:!S.blue})'),
      ) +
        flex(
          btn('Hipótese', 'edit({prem:!S.prem})', S.prem) +
            btn('Conclusão', 'edit({concl:!S.concl})', S.concl),
        ),
    )
  }
  if ((i >= 17 && i <= 20) || t === 'extremos') return sandboxGrid()
  if ((i >= 21 && i <= 23) || t === 'ciclo') {
    const cycle =
      t === 'ciclo'
        ? '★●■'
        : i === 21 && j === 2
          ? '79'
          : i === 22 && j === 2
            ? '★☽☽☀☀'
            : i === 23 && j === 2
              ? 'AAB'
              : ''
    const n = S.pos ?? 1
    if (cycle)
      return panel(
        'Observe o bloco · ' + cycle,
        flex(
          range(10)
            .map((k) => '<span class="term">' + cycle[k % cycle.length] + '</span>')
            .join(''),
        ) + big(n + ' → ' + cycle[(n - 1) % cycle.length]),
        field('pos', 'Posição', n, 1, t === 'ciclo' ? 12 : 500),
      )
    const f =
      i === 21
        ? [
            (k) => 2 * k + 1,
            (k) => 3 * k + 1,
            (k) => k,
            (k) => 3 + (k - 1) * b,
            (k) => (k * (k + 1)) / 2,
            (k) => k * k,
          ][j]
        : i === 22
          ? j === 0
            ? (k) => 11 + (k - 1) * 6
            : (k) => 4 * k + 3
          : j === 0
            ? (k) => 14 + 9 * k
            : (k) => 3 * k - 2
    return panel(
      'Teste a regra por posição',
      grid(3, 2, (k) => btn(n + k + ' → ' + f(n + k), 'edit({pos:' + (n + k) + '})')),
      step('pos', 'Primeira posição', n, 1, 60),
    )
  }
  if ((i >= 24 && i <= 26) || i === 115 || i === 151 || i === 110 || t === 'divisao-euclidiana') {
    if (i >= 165 || i === 110) return calculate(i === 110 ? 2 : a, i === 110 ? 5 : b)
    const n = S.n ?? (i === 151 ? 5 : 7)
    return panel(
      'Agrupe de dois em dois',
      flex(
        range(Math.ceil(n / 2))
          .map((k) => '<span class="beads">' + dots(Math.min(2, n - k * 2)) + '</span>')
          .join(''),
      ),
      step('n', 'Total', n, 1, 45) +
        flex(
          btn('− 2', 'edit({n:' + (n - 2) + '})', false, n < 3 ? 'disabled' : '') +
            btn('+ 2', 'edit({n:' + (n + 2) + '})', false, n > 43 ? 'disabled' : ''),
        ),
    )
  }

  if ((i >= 31 && i <= 34) || t === 'probabilidade') {
    if (i === 32 && j === 3)
      return panel(
        'Três lançamentos · cara ou coroa',
        grid(4, 2, (k) =>
          btn(
            k.toString(2).padStart(3, '0').replaceAll('0', 'C').replaceAll('1', 'K'),
            "mark('pa'," + k + ')',
            S.pa?.includes(k),
          ),
        ),
        big((S.pa || []).length + ' / 8'),
      )
    if ((i === 31 && j === 5) || (i === 34 && !j)) {
      const n = i === 31 ? 6 : 10
      return panel(
        'Marque os resultados favoráveis',
        flex(
          range(n)
            .map((k) => btn(k + 1, "mark('pa'," + k + ')', S.pa?.includes(k)))
            .join(''),
        ),
        big((S.pa || []).length + ' / ' + n),
      )
    }
    if ((i === 32 && j === 7) || (i === 33 && j === 2)) return pairs(i === 32 ? 6 : 5, 2)
    if ((i === 32 && [1, 5, 6].includes(j)) || (i === 33 && j === 1))
      return calculate(
        j === 5 ? 38 : j === 6 ? 60 : i === 33 ? 1 : 100,
        j === 5 ? 80 : j === 6 ? 6 : i === 33 ? 0.08 : 45,
      )
    if (i === 31 && j < 3)
      return panel(
        'Duas moedas · C ou K',
        flex(
          ['CC', 'CK', 'KC', 'KK']
            .map((x, k) => btn(x, "mark('pa'," + k + ')', S.pa?.includes(k)))
            .join(''),
        ),
        big((S.pa || []).length + ' / 4'),
      )
    if (i === 32 && j === 2) {
      const w = S.w ?? 0,
        [green, all] = D.o[w].match(/\d+/g).map(Number)
      return panel(
        'Compare as três sacolas',
        flex(chips(green, 'verde') + chips(all - green, 'outra')) +
          big(green + ' verdes em ' + all + ' fichas'),
        toggleRow('w', ['Sacola 1', 'Sacola 2', 'Sacola 3'], w),
      )
    }
    const [one, two] =
        t === 'probabilidade' || (i === 32 && !j)
          ? ['azul', 'amarela']
          : i === 31
            ? ['azul', 'vermelha']
            : i === 32
              ? ['marcada', 'comum']
              : i === 33
                ? ['estrela', 'lisa']
                : j === 1
                  ? ['amarela', 'verde']
                  : ['azul', 'branca'],
      red = S.red ?? (i === 31 ? 2 : i === 32 ? (!j ? 5 : 1) : i === 33 ? 6 : a),
      blue = S.blue ?? (i === 31 ? 1 : i === 32 ? (!j ? 7 : 4) : i === 33 ? 10 : b),
      takes = t === 'probabilidade' || i === 31 || (i === 32 && j),
      x = red - (takes && u === 1 ? 1 : 0),
      y = blue - (takes && u === 2 ? 1 : 0),
      say = (n, k) => n + ' ' + tones[k][n === 1 ? 3 : 4]
    return panel(
      takes
        ? 'Tire uma ficha e compare'
        : i === 33
          ? 'Os cartões do sorteio'
          : i === 32
            ? 'As fichas da sacola'
            : 'As bolas da caixa',
      flex(chips(x, one, two) + chips(y, two, one)) +
        big(say(x, one) + ' · ' + say(y, two)) +
        '<b>Total · ' +
        (x + y) +
        '</b>',
      (takes
        ? toggleRow(
            'u',
            ['Todas as fichas', 'Tirei uma ' + tones[one][3], 'Tirei uma ' + tones[two][3]],
            u,
          )
        : '') +
        flex(
          field('red', cap(tones[one][4]), red, 1, 16) +
            field('blue', cap(tones[two][4]), blue, 1, 16),
        ),
    )
  }
  if (i >= 35 && i <= 38) {
    if (i === 37 && j === 1)
      return panel(
        'Divida a volta',
        svg(
          range(9)
            .map((k) =>
              line(
                200,
                95,
                200 + 82 * Math.cos((k * Math.PI * 2) / 9),
                95 + 82 * Math.sin((k * Math.PI * 2) / 9),
                k < u ? 'orange' : '#514ac0',
              ),
            )
            .join(''),
        ),
        step('u', 'Setores', u, 0, 9),
      )
    const origin = i === 37 && !j ? 2 : i === 38 && !j ? 3 : 0
    v =
      S.v ??
      (i === 35
        ? [2, 0, 0, 0, 0, 4][j]
        : i === 36
          ? [0, -2, 0, 0, 2, 0, 3, 0, 0, 0][j]
          : i === 37
            ? [7, 0, -5][j]
            : !j
              ? -4
              : 0)
    if (i === 35 && j === 1) u += 1

    return panel(
      'Mova a seta e teste o reflexo',
      svg(
        range(15)
          .map((k) => line(60 + 20 * k, 15, 60 + 20 * k, 175, '#d7e2f8', 1))
          .join('') +
          line(200, 4, 200, 185) +
          line(45, 95, 355, 95, '#8898b8') +
          [1, ...(S.flip ? [-1] : [])]
            .map(
              (z) =>
                '<path transform="translate(' +
                (200 + z * (v - origin) * 20) +
                ' 95) scale(' +
                z +
                ' 1) rotate(' +
                90 * u +
                ')" d="M0 -28L17 -5H7V22H-7V-5H-17Z" stroke="#16234b" fill="' +
                (z === 1 ? '#ffbd23' : '#8961ed') +
                '"/>',
            )
            .join(''),
      ),
      step('v', 'x', v, origin - 7, origin + 7) +
        'Eixo em x = ' +
        origin +
        flex(
          btn('Girar 90°', 'edit({u:' + ((S.u || 0) + 1) + '})') +
            btn('Refletir', 'edit({flip:!S.flip})', S.flip),
        ),
    )
  }
  if (t === 'proporcao')
    return panel(
      'Escala · 1 para ' + b,
      big(c + ' cm × ' + b) + big(fmt(c * b) + ' cm'),
      field('cm', 'Teste em cm', S.cm ?? 100, 0, 100000) + big(fmt((S.cm ?? 100) / 100) + ' m'),
    )

  if (t === 'cubos')
    return panel(
      'Compare as colunas',
      '<div class="stacks">' +
        [a, b, c]
          .map(
            (n, k) =>
              '<div>' +
              range(n)
                .map((z) => btn('', "mark('pa'," + (k * 20 + z) + ')', S.pa?.includes(k * 20 + z)))
                .join('') +
              '</div>',
          )
          .join('') +
        '</div>',
      big((S.pa || []).length + ' marcados'),
    )
  if (t === 'mdc')
    return panel(
      'Dois sinais no mesmo relógio',
      big(a + ' s · ' + b + ' s') +
        flex(
          [a, b]
            .map(
              (n) =>
                '<span class="term" style="opacity:' + (v % n ? 0.56 : 1) + '">' + n + '</span>',
            )
            .join(''),
        ),
      step('v', 'Segundos', v, 1, 180) +
        flex(
          btn('Próximo × ' + a, 'edit({v:' + (Math.floor(v / a) + 1) * a + '})') +
            btn('Próximo × ' + b, 'edit({v:' + (Math.floor(v / b) + 1) * b + '})'),
        ),
    )
  if (t === 'equacao' || t === 'igualdade')
    return panel(
      'Teste valores',
      big(
        t === 'equacao'
          ? v + ' + ' + (a - v) + ' = ' + a
          : '2 × ' + v + ' + ' + a + ' = ' + (2 * v + a),
      ) + big(t === 'equacao' ? 'Diferença · ' + Math.abs(a - 2 * v) : 'Meta · ' + b),
      step('v', 'Valor', v, 0, 20),
    )
  if (t === 'potencias')
    return panel(
      'Construa um quadrado',
      grid(v, v, () => '<span class="sq fill"></span>') + big(v + ' × ' + v + ' = ' + v * v),
      step('v', 'Lado', v, 1, 12),
    )
  if (t === 'angulos' || t === 'poligonos') {
    const ps = range(a).map((k) => [
      200 + 85 * Math.sin((k * 2 * Math.PI) / a),
      95 - 85 * Math.cos((k * 2 * Math.PI) / a),
    ])
    return panel(
      'Trace diagonais de um único vértice',
      svg(
        '<polygon points="' +
          ps.join(' ') +
          '" stroke="#18274a" stroke-width="3" fill="var(--ground)"/>' +
          range(u)
            .map((k) => line(...ps[0], ...ps[k + 2]))
            .join(''),
      ),
      step('u', 'Diagonais', u, 0, a - 3),
    )
  }
  if (t === 'circulo')
    return panel(
      'Raio ' + a + ' · setor de ' + b + '°',
      svg(
        '<circle cx="200" cy="95" r="84" fill="var(--ground)"/>' +
          range(v)
            .map(
              (k) =>
                '<path transform="rotate(' +
                k * 90 +
                ' 200 95)" d="M200 95V11A84 84 0 0 1 284 95Z" stroke="white" fill="var(--berry)"/>',
            )
            .join(''),
      ),
      step('v', 'Quartos', v, 1, 4),
    )

  if (t === 'caminhos') return pathTest(a, b)
  if (t === 'dados') return towers()
  if (t === 'decimal') {
    const l = S.list || [b, c, a]
    return panel(
      'Troque dois valores de posição',
      flex(l.map((x, k) => btn(x, 'sortList(' + k + ')', S.pick === k)).join('')),
      big(l.join('')),
    )
  }
  if (t === 'quadrados-magicos')
    return panel(
      'Monte as linhas sem repetir',
      grid(3, 3, (k) => btn((S.seq || [])[k] ?? '·', 'edit({seq:(S.seq||[]).slice(0,' + k + ')})')),
      flex(
        range(9)
          .map((k) => btn(k + 1, "mark('seq'," + (k + 1) + ')', S.seq?.includes(k + 1)))
          .join(''),
      ),
    )
  if (t === 'algoritmos')
    return panel(
      'Entrada → dobro → soma',
      big(v + ' → ' + 2 * v + ' → ' + (2 * v + a)),
      step('v', 'Entrada', v, 0, 15),
    )
  if (t === 'fila')
    return panel(
      'Marque as posições entre A e B',
      grid(8, 2, (k) =>
        k < a
          ? btn(
              k === b - 1 ? 'A' : k === a - c ? 'B' : k + 1,
              "mark('pa'," + k + ')',
              S.pa?.includes(k),
            )
          : '<span></span>',
      ),
      big((S.pa || []).length + ' posições'),
    )
  if (t === 'espacial')
    return panel(
      'Compare com o prisma de mesma base',
      svg(
        '<path d="M100 132L230 107L307 148L176 180Z" fill="var(--edge)" stroke="var(--dark)"/><path d="M100 132L200 10L307 148L176 180Z" fill="var(--berry)" fill-opacity=".35" stroke="var(--dark)" stroke-width="2"/>' +
          line(200, 10, 200, 140) +
          txt(225, 90, b) +
          txt(172, 157, a),
      ),
      step('v', 'Pirâmides', v, 1, 3) + big('Volume do prisma · ' + a * b),
    )
  if (t === 'conjuntos')
    return panel(
      'Varie a interseção',
      svg(
        '<circle cx="145" cy="95" r="85" fill="#5d40db55"/><circle cx="255" cy="95" r="85" fill="#ffb32977"/>' +
          txt(115, 103, a - u) +
          txt(200, 103, u) +
          txt(285, 103, b - u),
      ),
      step('u', 'Ambos', u, 0, Math.min(a, b)),
    )

  return calculate(t === 'medidas-unidades' ? a * 1000 : a, b)
}
function sortList(k) {
  let l = S.list || D.q.match(/\d+/g).map(Number)
  if (!S.list) l = [l[1], l[2], l[0]]
  if (S.pick == null) return edit({ pick: k })
  ;[l[k], l[S.pick]] = [l[S.pick], l[k]]
  edit({ list: l, pick: null })
}
function bar(value, max = 100, label = '', shade = 'var(--berry)') {
  return (
    '<div class="meter" role="img" aria-label="' +
    esc(label) +
    '"><span style="width:' +
    Math.max(0, Math.min(100, (100 * value) / max)) +
    '%;background:' +
    shade +
    '"></span></div>'
  )
}
const readout = (label, value) => '<div class="readout">' + label + ' <b>' + value + '</b></div>'
function region(a, b, c, d) {
  const { i, j, t } = D
  if (i === 18 || i === 19) {
    if (j === 4 || j === 5) {
      const unit = j === 4 ? 100 : a,
        n = S.n ?? 1
      tip =
        j === 4
          ? 'Separe os metros inteiros da parte decimal. Um metro equivale a 100 cm.'
          : 'Compare o número de lados com o comprimento de um lado.'
      return panel(
        j === 4 ? 'Régua · metro e centímetro' : 'Escala · cada lado vale ' + a + ' m',
        svg(
          line(25, 90, 375, 90) +
            range(11)
              .map(
                (k) =>
                  line(25 + k * 35, 90, 25 + k * 35, k % 5 ? 105 : 118) +
                  (!k || !(k % 5) ? txt(25 + k * 35, 144, k / 10) : ''),
              )
              .join('') +
            line(25, 73, 25 + 350 * (n % 1 || 1), 73, '#f3ac19', 12) +
            txt(200, 38, j === 4 ? '1 m = 100 cm' : '1 lado = ' + a + ' m'),
        ),
        flex(
          field('n', j === 4 ? 'Metros' : 'Lados', n, 0, 50, j === 4 ? 0.01 : 1) +
            readout('Medida', fmt(n * unit) + (j === 4 ? ' cm' : ' m')),
        ),
      )
    }
    if (j === 6)
      return panel(
        'Trace uma diagonal no retângulo',
        svg(
          '<rect x="60" y="15" width="280" height="151" stroke="var(--berry)" stroke-width="3" fill="var(--ground)"/><path d="M60 15V166H340Z" fill="var(--berry)" opacity=".6"/>' +
            (S.other ? '<path d="M60 15H340V166Z" fill="#ffc135"/>' : '') +
            txt(200, 187, a + ' cm') +
            txt(30, 96, b) +
            line(60, 15, 340, 166),
        ),
        flex(
          btn(
            S.other ? 'Isolar o triângulo' : 'Completar o retângulo',
            'edit({other:!S.other})',
            S.other,
          ) + readout('Retângulo', a * b + ' cm²'),
        ),
      )
  }
  const cut = t === 'area' || ([18, 19, 20].includes(i) && j === 2),
    joined = t === 'perimetro' || (i === 17 && j === 5),
    square = (i === 17 && j === 3) || ((i === 18 || i === 19) && j === 7)
  let [w, h] =
    i === 17
      ? [
          [6, 4],
          [6, 4],
          [3, 1],
          [3, 3],
          [7, 5],
          [4, 2],
        ][j]
      : joined
        ? [a * 2, a]
        : square
          ? [4, 4]
          : (i === 18 || i === 19) && j === 3
            ? [4, 5]
            : t === 'extremos'
              ? [3, 4]
              : [a, b]
  if ([18, 19].includes(i) && j === 9) return sandboxGrid()
  w = S.w ?? w
  h = square ? w : (S.h ?? h)
  const x = cut ? (S.cx ?? 0) : 0,
    y = cut ? (S.cy ?? 0) : 0,
    scale = Math.min(300 / w, 142 / h),
    W = w * scale,
    H = h * scale,
    X = (400 - W) / 2,
    Y = (190 - H) / 2
  let shape =
    '<rect x="' +
    X +
    '" y="' +
    Y +
    '" width="' +
    W +
    '" height="' +
    H +
    '" fill="var(--ground)" stroke="var(--berry)" stroke-width="3"/>'
  for (let k = 1; k < w; k++)
    shape += line(X + k * scale, Y, X + k * scale, Y + H, 'var(--edge)', 1)
  for (let k = 1; k < h; k++)
    shape += line(X, Y + k * scale, X + W, Y + k * scale, 'var(--edge)', 1)
  if (x && y)
    shape +=
      '<rect x="' +
      (X + W - scale * x) +
      '" y="' +
      Y +
      '" width="' +
      x * scale +
      '" height="' +
      y * scale +
      '" fill="#ffe5b1" stroke="#ac6300" stroke-width="2" stroke-dasharray="4 3"/>'
  if (joined) shape += line(200, Y, 200, Y + H, '#f7b01f', 5)
  const units = /\bcm/.test(D.q) ? ' cm' : /\bm\b/.test(D.q) ? ' m' : ''
  const hd = cut
    ? 'Ajuste o recorte no canto superior'
    : joined
      ? 'A linha dourada fica dentro ou fora?'
      : square
        ? 'Teste o lado do quadrado'
        : 'Compare área e contorno'
  let control = cut
    ? flex(step('cx', 'Largura', x, 0, w) + step('cy', 'Altura', y, 0, h))
    : joined
      ? flex(
          btn(S.trace ? 'Apagar contorno' : 'Traçar contorno', 'edit({trace:!S.trace})', S.trace),
        )
      : square
        ? step('w', 'Lado', w, 1, 16)
        : flex(field('w', 'Base', w, 1, 30, 0.5) + field('h', 'Altura', h, 1, 30, 0.5))
  if (S.trace)
    shape +=
      '<rect x="' +
      X +
      '" y="' +
      Y +
      '" width="' +
      W +
      '" height="' +
      H +
      '" fill="none" stroke="var(--berry)" stroke-width="7"/>'
  if (!S.touched && !win && !joined && !cut) control += btn('Testar medidas', 'edit({tested:true})')
  tip = cut
    ? 'Calcule a área da placa inteira e retire só a região dourada.'
    : 'Compare o que mede a volta com o que preenche o interior.'
  return panel(
    hd,
    svg(shape + txt(200, Y + H + 21, fmt(w) + units) + txt(X - 24, 97, fmt(h))) +
      flex(
        readout('Área total', S.touched || win ? fmt(w * h) : '?') +
          readout(
            cut ? 'Recorte' : 'Contorno',
            cut ? x * y : !win && (!S.touched || (joined && !S.trace)) ? '?' : fmt(2 * (w + h)),
          ),
      ),
    control,
  )
}
function fractionLab() {
  const { i, j } = D,
    k = i === 6 || i === 7
  // As justificativas usam 2/3 e 4/6 para equivalência, 7/8 e 5/6 para distância até 1.
  const explain = k && j === 9
  const n =
    S.n ??
    (explain
      ? i === 6
        ? 3
        : 8
      : i === 5
        ? [2, 3, 5, 4, 3, 4][j]
        : i === 6
          ? [8, 8, 3, 10, 10, 8][j]
          : i === 7
            ? [7, 12, 4, 12, 15, 12][j]
            : j === 3
              ? 8
              : j === 1
                ? 2
                : 8)
  const m =
    S.m ?? (explain ? 6 : i === 5 ? [4, 2, 5, 4, 5, 4][j] : k && j === 2 ? (i === 7 ? 20 : 12) : 5)
  if (k && j === 6) {
    const p = i === 6 ? 2 : 3,
      t = S.t ?? p
    return panel(
      'Mantenha a receita na mesma proporção',
      flex(dots(t)) + big(t + ' copos → ' + 4 * t + ' porções') + bar(t, 8),
      step('t', 'Copos', t, 1, 8),
    )
  }
  if (k && j === 7) {
    const len = i === 6 ? 18 : 30,
      r = i === 6 ? 1.5 : 2.5,
      t = S.t ?? 1
    return panel(
      'Corte a corda em partes de ' + fmt(r) + ' m',
      flex(
        range(t)
          .map(() => '<b class="term">' + fmt(r) + '</b>')
          .join(''),
      ) + bar(t * r, len),
      step('t', 'Partes', t, 0, 12) + readout('Sobra', fmt(len - t * r) + ' m'),
    )
  }
  const first =
      i === 5 ? [40, 12, 0, 0, 0, 0][j] : k && j === 0 ? (i === 6 ? 24 : 35) : k && j === 4 ? n : 0,
    second = i === 5 ? [80, 18][j] : 0
  const compare =
    (i === 5 && [0, 1, 4].includes(j)) || (k && [1, 2, 9].includes(j)) || (i === 8 && j === 3)
  const inverse = i === 5 && [2, 5].includes(j)
  function row(a, p, total, key) {
    const hits = (S[p] || []).filter((x) => x < a).length
    return (
      '<div class="frow">' +
      flex(
        '<b>' +
          (total ? 'Inteiro de ' + total : 'Faixa ' + (p === 'pa' ? 'A' : 'B')) +
          '</b>' +
          readout('Pintado', hits + '/' + a + (total ? ' · ' + fmt((total * hits) / a) : '')),
      ) +
      strip(a, p) +
      (!total && !inverse && !(i === 5 && j === 3) ? step(key, 'Partes', a, 2, 20) : '') +
      '</div>'
    )
  }
  const s = S.slice ?? 1,
    count = (S.pa || []).length
  tip =
    'Comece identificando o inteiro de cada faixa. O denominador indica em quantas partes iguais dividi-lo.'
  return panel(
    'Toque para pintar ou apagar partes',
    row(n, 'pa', first, 'n') +
      (compare ? row(m, 'pb', second, 'm') : '') +
      (inverse ? readout('Quantidade pintada', s * count) : ''),
    inverse
      ? step('slice', 'Por parte', s, 1, 24)
      : compare
        ? 'Compare as partes pintadas de cada inteiro.'
        : readout('Falta pintar', n - count + ' de ' + n),
  )
}
function percentLab(a, b, c) {
  const { i, j } = D
  const inverse =
    (i === 27 && j === 4) || (i === 28 && j === 4) || ((i === 29 || i === 30) && j === 1)
  const ratio =
    (i === 27 && (j === 1 || j === 5)) || (i === 28 && j === 3) || ([29, 30].includes(i) && j === 2)
  const duel = i === 28 && j === 2
  if (duel) {
    const v = S.v ?? 10
    return panel(
      'Compare os preços finais',
      readout('Loja A · ' + v + '%', fmt(90 * (1 - v / 100))) +
        bar(90 * (1 - v / 100), 90) +
        readout('Loja B · R$ ' + v, 90 - v) +
        bar(90 - v, 90, '', '#dfa11b'),
      step('v', 'Desconto', v, 0, 50, 5),
    )
  }
  if (ratio) {
    const base = i === 27 && j === 1 ? b : a,
      target = i === 27 && j === 1 ? a : b,
      p = S.p ?? 10
    return panel(
      'Quanto representa a parte?',
      readout('Total inicial', base) +
        bar(base, Math.max(target, base * 1.5)) +
        readout('Compare com', target) +
        bar(target, Math.max(target, base * 1.5), '', '#df9b18') +
        readout('Teste · ' + p + '%', fmt((base * p) / 100)) +
        bar((base * p) / 100, Math.max(target, base * 1.5)),
      flex(
        field('p', 'Taxa %', p, 0, 150, 0.1) +
          readout('Diferença', fmt(Math.abs(base - (base * p) / 100))),
      ),
    )
  }
  const reveal = S.touched || win
  const val = inverse ? b : a,
    tax = inverse ? a : b,
    two = i === 28 || D.t === 'porcentagem',
    decrease = inverse ? i !== 30 : (i === 27 && j === 0) || (i === 28 && j === 0)
  const base = S.base ?? (inverse ? 100 : val),
    p = S.p ?? (decrease ? -tax : tax),
    f = S.f ?? 0,
    m = base * (1 + p / 100),
    z = m * (1 + f / 100),
    max = Math.max(base, m, z, 1)
  tip =
    'A taxa incide sobre o valor que aparece imediatamente antes dela. Para voltar, divida pelo fator da mudança.'
  return panel(
    inverse
      ? 'Ajuste o início para chegar a ' + val
      : two
        ? 'A 2ª taxa usa a nova base'
        : 'Compare o início e o resultado',
    readout('Início', fmt(base)) +
      bar(base, max) +
      readout((p >= 0 ? '+' : '') + fmt(p) + '%', reveal ? fmt(m) : '?') +
      bar(m, max, '', '#d59319') +
      (two
        ? readout((f >= 0 ? '+' : '') + fmt(f) + '%', reveal ? fmt(z) : '?') + bar(z, max)
        : readout('Variação', reveal ? fmt(Math.abs(m - base)) : '?')),
    flex(
      field('base', 'Início', base, 0, 10000, 0.01) +
        field('p', two ? '1ª taxa %' : 'Taxa %', p, -100, 300) +
        (two ? field('f', '2ª taxa %', f, -100, 300) : '') +
        (!reveal ? btn('Testar valores', 'edit({tested:true})') : ''),
    ),
  )
}
function tool() {
  const { i, j, q, t } = D,
    [a, b, c, d] = (q.match(/\d+(?:,\d+)?/g) || []).map(number),
    v = S.v ?? 1,
    u = S.u ?? 0
  if (D.kind === 'ordering' || D.kind === 'pieces') return baseTool()
  if (i >= 13 && i <= 16 && D.o.length) return logicDesk(i, j)
  if (i === 10 && j === 2 && S.boxes == null) S.boxes = 8
  if (i >= 5 && i <= 8) return fractionLab()
  if ((i >= 17 && i <= 20) || ['area', 'perimetro', 'extremos'].includes(t))
    return region(a, b, c, d)
  if ((i >= 27 && i <= 30) || t === 'porcentagem') return percentLab(a, b, c)
  if ((i === 25 && j === 2) || (i === 26 && j === 2)) {
    const list = i === 25 ? ['A', 'B', 'C', 'D'] : ['Vermelho', 'Verde', 'Azul'],
      n = S.n ?? 1
    return panel(
      'Localize a posição no ciclo',
      flex(
        list
          .map((x, k) => btn(x, 'edit({n:' + (k + 1) + '})', (n - 1) % list.length === k))
          .join(''),
      ) + big(n + ' → ' + list[(n - 1) % list.length]),
      step('n', 'Posição', n, 1, 40) +
        btn(
          'Avançar um ciclo',
          'edit({n:' + (n + list.length) + '})',
          false,
          n + list.length > 40 ? 'disabled' : '',
        ),
    )
  }
  if ((i === 25 && j === 1) || t === 'divisao-euclidiana' || (i === 26 && j === 1) || i === 110) {
    const total = i === 25 ? 94 : i === 26 ? 12 : i === 110 ? 3 * (2 + 5 * u) + 1 : a,
      size = i === 25 ? 8 : i === 26 ? 9 : i === 110 ? 5 : b,
      n = S.n ?? Math.max(0, Math.floor(total / size) - 2),
      r = total - size * n
    tip = 'Teste grupos completos. O resto precisa ser menor do que o divisor e pelo menos zero.'
    return panel(
      'Quantos grupos inteiros cabem?',
      big(total + ' − ' + n + ' × ' + size) +
        bar(n * size, total) +
        readout(r < 0 ? 'Faltaram' : 'Sobraram', Math.abs(r)),
      step('n', 'Grupos', n, 0, Math.ceil(total / size)) +
        (i === 110 ? step('u', 'Múltiplos de 5', u, 0, 8) : ''),
    )
  }
  if ((i === 24 && j === 5) || i === 151) {
    const start = i === 151 ? 5 : 4
    return panel(
      'Observe os números que o salto alcança',
      flex(
        range(6)
          .map((k) => btn(start + 2 * (u + k), 'edit({u:' + (u + k) + '})', k === 0))
          .join(''),
      ),
      step('u', 'Saltos de 2', u, 0, 30),
    )
  }
  if (i === 24 && j === 1 && S.n == null) S.n = 31
  if (i === 62) {
    const { position: n, a: x, b: y, c: z } = S
    const group = (m, size, color) =>
      flex(
        range(Math.abs(m))
          .map(
            () =>
              '<span class="cluster" style="--cols:' +
              size +
              ';--dot:' +
              color +
              '">' +
              range(size * size)
                .map(() => '<i></i>')
                .join('') +
              '</span>',
          )
          .join(''),
      )
    const parts =
      (x ? group(x, n, 'var(--berry)') : '') +
      (y
        ? flex(
            range(Math.abs(y))
              .map(
                () =>
                  '<span class="cluster" style="--cols:' +
                  n +
                  ';--dot:#e39f20">' +
                  range(n)
                    .map(() => '<i></i>')
                    .join('') +
                  '</span>',
              )
              .join(''),
          )
        : '') +
      (z ? group(z, 1, '#16927f') : '')
    tip =
      'Cada bloco roxo tem n linhas de n peças. Uma faixa dourada tem n peças. As verdes ficam fixas.'
    return panel(
      'n = ' +
        n +
        ' · ' +
        x +
        ' × n² ' +
        (y < 0 ? '−' : '+') +
        ' ' +
        Math.abs(y) +
        ' × n ' +
        (z < 0 ? '−' : '+') +
        ' ' +
        Math.abs(z),
      parts + 'Em termos negativos, retire as peças da cor indicada.',
      step('position', 'Posição', n, 1, 6) +
        flex(field('a', 'a', x, -2, 3) + field('b', 'b', y, -3, 4) + field('c', 'c', z, -3, 4)),
    )
  }
  if (i === 63) {
    const { multiplier: m, increment: h, multiplyFirst: f, output: o } = S
    return panel(
      'Descubra a entrada da máquina',
      big('? → ' + (f ? '× ' + m + ' → + ' + h : '+ ' + h + ' → × ' + m) + ' → ' + o) +
        bar(f ? v * m + h : (v + h) * m, o) +
        readout('Saída do teste', f ? v * m + h : (v + h) * m),
      step('v', 'Entrada', v, 0, 30),
    )
  }
  if (i === 161 || (i >= 162 && i <= 164)) {
    const w = a - (a % 10),
      h = b - (b % 10),
      boxes = [w * h, (a - w) * h, w * (b - h), (a - w) * (b - h)]
    return panel(
      'Abra os quatro produtos parciais',
      '<div class="prod" style="--x:' +
        w +
        'fr;--y:' +
        (a - w || 1) +
        'fr;--h:' +
        h +
        'fr;--k:' +
        (b - h || 1) +
        'fr">' +
        boxes
          .map((x, j) =>
            btn(
              S.pa?.includes(j) ? x : [w, a - w][j % 2] + ' × ' + [h, b - h][j >> 1],
              "mark('pa'," + j + ')',
              S.pa?.includes(j),
            ),
          )
          .join('') +
        '</div>',
      readout('Soma das partes abertas', sum((S.pa || []).map((k) => boxes[k]))),
    )
  }
  if (t === 'medidas-unidades') {
    const n = S.n ?? 0
    return panel(
      'Capacidade · ' + a + ' kg',
      bar(b + n, a * 1000) + big(b + ' g + ' + n + ' g') + readout('Limite', a * 1000 + ' g'),
      flex(field('n', 'Adicionar em g', n, 0, 5000) + readout('Total', b + n + ' g')),
    )
  }
  if (t === 'espacial') {
    const r = baseTool()
    return r.replace('Volume do prisma · ' + a * b, 'Volume do prisma · ' + a * b + bar(v, 3))
  }
  if (t === 'calendario') {
    const z = a * 60 + b + u
    return panel(
      'Avance no relógio',
      svg(
        '<circle cx="200" cy="95" r="90" stroke="var(--berry)" stroke-width="3" fill="white"/>' +
          range(12)
            .map((k) =>
              txt(
                200 + 72 * Math.sin((k * Math.PI) / 6),
                101 - 72 * Math.cos((k * Math.PI) / 6),
                k || 12,
              ),
            )
            .join('') +
          line(
            200,
            95,
            200 + 42 * Math.sin((z * Math.PI) / 360),
            95 - 42 * Math.cos((z * Math.PI) / 360),
            '#16234b',
            7,
          ) +
          line(
            200,
            95,
            200 + 61 * Math.sin((z * Math.PI) / 30),
            95 - 61 * Math.cos((z * Math.PI) / 30),
            'var(--berry)',
            5,
          ),
      ) + big(Math.floor(z / 60) + 'h' + String(z % 60).padStart(2, '0')),
      step('u', 'Minutos', u, 0, 150, 5),
    )
  }
  if (t === 'coordenadas') {
    const [x, y, X, Y] = q.match(/\d+/g).map(Number),
      w = X - x,
      h = Y - y,
      k = Math.min(260 / w, 121 / h),
      dx = 85 + w * k
    return panel(
      'Ligue os pontos na mesma escala',
      svg(
        line(85, 152, dx, 152) +
          line(dx, 152, dx, 152 - h * k) +
          (u ? line(85, 152, dx, 152 - h * k, '#d38c13', 5) : '') +
          txt((85 + dx) / 2, 179, w) +
          txt(dx + 23, 152 - (h * k) / 2, h) +
          txt(67, 157, 'A') +
          txt(dx, 23, 'B'),
      ),
      flex(btn(u ? 'Ocultar AB' : 'Ligar A e B', 'edit({u:' + (1 - u) + '})', u)) +
        big(w + '² + ' + h + '² = ' + (w * w + h * h)),
    )
  }
  return baseTool()
}
// Letra e cor iguais às do texto. Azul e amarela começam igual, por isso levam duas letras.
const tones = {
  azul: ['A', '#2563c9', '#fff', 'azul', 'azuis'],
  vermelha: ['V', '#c9362e', '#fff', 'vermelha', 'vermelhas'],
  amarela: ['A', '#ffd04d', '#182951', 'amarela', 'amarelas'],
  verde: ['V', '#1f7f45', '#fff', 'verde', 'verdes'],
  branca: ['B', '#fff;box-shadow:inset 0 0 0 2px #95b8cf', '#182951', 'branca', 'brancas'],
  marcada: ['★', '#ffd04d', '#182951', 'marcada', 'marcadas'],
  comum: ['', '#c9d7e4', '#182951', 'sem marca', 'sem marca'],
  estrela: ['★', '#ffd04d', '#182951', 'com estrela', 'com estrela'],
  lisa: ['', '#c9d7e4', '#182951', 'sem estrela', 'sem estrela'],
  outra: ['', '#c9d7e4', '#182951', 'de outra cor', 'de outras cores'],
}
const cap = (s) => s[0].toUpperCase() + s.slice(1),
  chip = (k, s = tones[k][0]) =>
    '<span class="bead" style="background:' +
    tones[k][1] +
    ';color:' +
    tones[k][2] +
    '">' +
    s +
    '</span>',
  chips = (n, k, other) =>
    range(n)
      .map(() => chip(k, other && tones[other][0] === tones[k][0] ? cap(k.slice(0, 2)) : undefined))
      .join('')
// Nivelar as torres mostra a média: o total não muda, só a repartição.
const towerStart = { 153: [3, 5, 2, 6], 154: [5, 9, 4, 6], 155: [1, 7, 3, 7], 156: [4, 3, 0] }
function towers() {
  const t = S.towers || towerStart[D.i],
    hand = S.hand || 0,
    third = D.i === 156,
    top = third ? 9 : Math.max(...towerStart[D.i])
  return panel(
    third ? 'Pontos em cada partida' : 'Deixe as torres da mesma altura',
    '<div class="stacks">' +
      t
        .map(
          (n, k) =>
            '<div>' +
            range(top)
              .map((x) => top - x)
              .map((h) =>
                btn(
                  '',
                  'level(' + k + ',' + h + ')',
                  false,
                  'aria-label="Torre ' +
                    (k + 1) +
                    ', altura ' +
                    h +
                    '"' +
                    (h <= n
                      ? ''
                      : ' style="background:' +
                        (h - n < 1 ? 'linear-gradient(#eef4f8 50%,#189bae 50%)' : '#eef4f8') +
                        '!important"'),
                ),
              )
              .join('') +
            '<b style="text-align:center">' +
            (third && k === 2 && !n ? '?' : fmt(n)) +
            '</b></div>',
        )
        .join('') +
      '</div>',
    third
      ? big(t[2] ? 'Total · ' + sum(t) : 'Total · ?') + 'Toque para montar a terceira torre.'
      : big('Na mão · ' + fmt(hand)) +
          (D.i === 155
            ? btn(
                'Pôr meio bloco em cada torre',
                'halves()',
                false,
                hand >= 2 && hand % 2 === 0 ? '' : 'disabled',
              )
            : '') +
          'Toque numa torre para tirar ou pôr blocos.',
  )
}
function level(k, h) {
  const t = (S.towers || towerStart[D.i]).slice(),
    hand = S.hand || 0,
    was = t[k],
    want = h === Math.ceil(was) ? h - 1 : h
  if (D.i === 156 && k < 2) return msg('Essa partida já aconteceu. Monte a terceira torre.')
  t[k] = D.i === 156 ? want : Math.min(want, Math.floor(was + hand))
  edit({ towers: t, hand: D.i === 156 ? 0 : hand + was - t[k] })
}
function halves() {
  edit({ towers: (S.towers || towerStart[D.i]).map((n) => n + 0.5), hand: S.hand - 2 })
}
function logicDesk(i, j) {
  const k = i * 10 + j,
    h = S.pa || [],
    v = S.v ?? 0
  if ([140, 151, 161].includes(k)) {
    const labels = {
      140: ['Robô', 'aceso', 'apagado'],
      151: ['Caixa', 'vazia', 'cheia'],
      161: ['Porta', 'aberta', 'fechada'],
    }[k]
    return panel(
      'Toque para mudar o estado',
      flex(
        range(4)
          .map((x) =>
            btn(
              labels[0] + ' ' + (x + 1) + '<br>' + labels[h.includes(x) ? 2 : 1],
              "mark('pa'," + x + ')',
              h.includes(x),
            ),
          )
          .join(''),
      ),
      big(4 - h.length + ' de 4 · ' + labels[1] + (4 - h.length === 1 ? '' : 's')),
    )
  }
  if (k === 131)
    return panel(
      'Reorganize a chegada',
      flex(
        (S.line || [1, 2, 0])
          .map((x, n) =>
            btn(n + 1 + 'º ' + ['Lia', 'Nilo', 'Omar'][x], 'swap(' + n + ')', S.pick === n),
          )
          .join(''),
      ),
      'Toque em dois nomes para trocá-los.',
    )
  if (k === 134 || k === 142 || k === 145 || k === 152 || k === 132) {
    const list =
        k === 145
          ? [7, 9, 2]
          : k === 132
            ? [9, 10, 11, 12, 13, 14, 15]
            : k === 152
              ? [9, 12, 15]
              : [2, 3, 4, 6, 8, 9, 10, 12],
      n = list[v] || list[0]
    return panel(
      'Escolha um número para investigar',
      toggleRow('v', list, v) + big(n % 2 ? 'Ímpar' : 'Par'),
      readout(
        'Divisores',
        range(n)
          .map((x) => x + 1)
          .filter((x) => n % x === 0)
          .join(' · '),
      ),
    )
  }
  if (k === 135)
    return panel(
      'Toque para trocar a forma',
      grid(3, 3, (x) => btn(h.includes(x) ? '●' : '▲', "mark('pa'," + x + ')', h.includes(x))),
      readout('Círculos', h.length),
    )
  if (k === 143)
    return panel(
      'Elimine as caixas pelas pistas',
      flex(
        ['Vermelha', 'Azul', 'Verde']
          .map((s, x) =>
            btn(h.includes(x) ? '<s>' + s + '</s>' : s, "mark('pa'," + x + ')', h.includes(x)),
          )
          .join(''),
      ),
      readout('Restam', 3 - h.length),
    )
  if (k === 144)
    return panel(
      'Onde está o prêmio?',
      toggleRow('v', ['Caixa 1', 'Outra caixa'], v) +
        big('A · ' + (v ? 'F' : 'V') + '    B · ' + (v ? 'V' : 'F')),
      'Mude o prêmio de lugar e compare as placas.',
    )
  if (k === 162)
    return panel(
      'Some os dois primos',
      toggleRow('v', D.o, v) +
        flex(
          D.o[v]
            .split(' e ')
            .map((x) => flex(dots(+x)))
            .join(''),
        ),
      readout('Soma', sum(D.o[v].split(' e ').map(Number))),
    )
  if (k === 133)
    return panel(
      'Dois estados possíveis',
      flex(btn(v ? 'Ligado' : 'Desligado', 'edit({v:' + (1 - v) + '})', v)),
      'Toque para alternar o estado.',
    )
  const [p, q] = {
    130: ['Quadrado', 'Azul'],
    150: ['Azul', 'Com antena'],
    160: ['Dourado', 'Acesso ao jardim'],
    141: ['Azul', 'Abre a porta 2'],
  }[k]
  return panel(
    'Teste a regra · se A, então B',
    flex(
      [p, q]
        .map((s, x) =>
          btn(
            'AB'[x] + ' · ' + s + '<br>' + (h.includes(x) ? 'Sim' : 'Não'),
            "mark('pa'," + x + ')',
            h.includes(x),
          ),
        )
        .join(''),
    ),
    readout(
      'Este caso',
      h.includes(0) && !h.includes(1) ? 'contradiz a regra' : 'respeita a regra',
    ),
  )
}
const clues = [
  'Compare os comprimentos pintados em metros. Calcule B menos A, nessa ordem.',
  'Marque a mesma fração em A e B. Compare os comprimentos dos inteiros antes de subtrair.',
  'Divida a medida pintada em A pela medida pintada em B. B precisa ter uma parte pintada.',
  'Some os tamanhos que pintou. Divida pela soma de todos os tamanhos da faixa A.',
  'Multiplique o total de objetos pela fração pintada. O tamanho de cada trecho importa.',
  'Converta as partes pintadas em litros antes de somá-las.',
  'Metade de cada faixa precisa estar pintada. Compare os tamanhos, mesmo que o número de trechos seja diferente.',
  'Comece pelo valor de uma parte. Se duas partes valem 8, cada uma vale 4.',
  'O valor final já inclui a mudança. Descubra o fator da taxa e divida o valor final por ele.',
  'Calcule a primeira mudança. Use o resultado como base para a segunda taxa.',
  'Encontre quanto vale 1% dividindo a parte pela taxa. Depois reconstrua 100%.',
  'Percorra a borda de cada casa pintada. Ignore os lados em contato com outra casa pintada.',
  'Conte as casas azuis e as amarelas separadamente. Subtraia o menor total do maior.',
  'Conte as vizinhanças à direita e abaixo. Assim cada lado comum entra uma única vez.',
  'Observe quantas bordas desaparecem e quantas ficam expostas ao retirar uma casa.',
  'A área de cada quadradinho é o lado vezes ele mesmo. Conte os quadradinhos pintados.',
  'O eixo vertical troca o sinal de x. O horizontal troca o de y. Observe o ponto roxo.',
  'Parta da coordenada perpendicular ao eixo. O reflexo fica à mesma distância, do outro lado.',
  'Em um quarto de volta anti-horário, o novo x é o oposto de y. Repita para cada quarto.',
  'Imagine dobrar a figura na linha tracejada. Os quatro vértices coincidiriam?',
  'Confira se os lados longos e curtos voltaram às posições iniciais após o giro.',
  'Conte blocos inteiros e veja quantas posições sobram. Resto zero indica o fim do bloco.',
  'Some sempre os dois últimos termos, começando pelas duas sementes.',
  'Conte os blocos roxos, as faixas douradas e as peças verdes. Observe os sinais na regra.',
  'Desfaça primeiro a última operação. Use a entrada de teste para conferir o caminho de volta.',
  'Deixe de lado todos os grupos completos. Quantas peças ficam no grupo incompleto?',
  'Fixe uma fruta, marque todas as bebidas e só depois troque de fruta.',
  'Procure os pares que têm dois números iguais. Deixe esses pares desmarcados.',
  'Para cada camiseta, percorra a lista inteira de bonés.',
  'Faça uma lista para cada primeiro elemento e verifique se percorreu todas as colunas.',
  'Escolha a primeira posição. A cada escolha, uma peça a menos fica disponível.',
  'Tente evitar a repetição com uma ficha por caixa. O que acontece com a próxima ficha?',
  'Para cada ponte, percorra todas as trilhas. Cada trilha ainda tem mais de uma saída.',
  'Marque os pares que começam com 1 e depois os que terminam em 1. Evite repetir o par comum.',
  'Cada escolha é individual. Junte as duas listas sem formar pares.',
  'Para cada adesivo, você tem duas decisões. Inclua também o conjunto vazio.',
  'Em cima vão as fichas vermelhas. Embaixo vão todas as fichas.',
  'Marque as casas com a soma indicada. A pergunta pede a parte que ficou sem marcar.',
  'Compare os resultados do sorteio com a composição da urna. Use a urna para a chance teórica.',
  'Conte quantas das 36 casas têm a soma pedida e multiplique essa fração pelo número de rodadas.',
  'Depois da primeira vermelha, veja se ela volta à urna. Multiplique as chances das duas retiradas.',
  'Procure um número que satisfaça a primeira condição e falhe na conclusão. Confira os divisores.',
  'Uma implicação só falha quando a condição é verdadeira e a conclusão é falsa.',
  'Procure um número par que deixe resto diferente de zero na divisão por quatro.',
  'Resolva uma pista por vez e confira as duas antes de escolher quem fica no meio.',
  'Registre uma fila e tente encontrar uma pista que a elimine. Troque dois bichos se precisar.',
  'Confira as duas partes da expressão. Uma delas elimina o caso em que P e Q são verdadeiras.',
]
const prompts = [
  'Fixe uma das opções e percorra a outra lista inteira antes de mudar a primeira.',
  'Verifique se a ordem muda o resultado e se pode repetir um elemento.',
  'Organize os casos pela primeira escolha e confira se há caminhos repetidos.',
  'Distribua sem concentrar. Observe quando a próxima peça obriga a abrir uma caixa ou repetir uma escolha.',
  'Procure uma alternativa que respeite todas as pistas ao mesmo tempo.',
  'Compare a fração e o tamanho do inteiro. Inteiros diferentes podem dar medidas diferentes.',
  'Aponte o inteiro de referência antes de cada divisão.',
  'Anote a unidade de cada medida e mantenha a proporção entre as quantidades.',
  'Localize o valor que representa 100% e separe a parte do preço final.',
  'Confira qual valor serve de base para a segunda mudança.',
  'Organize posições e valores em duas linhas. Compare posições vizinhas.',
  'Teste a regra com uma entrada pequena e acompanhe as operações na ordem.',
  'Separe grupos completos e verifique o que sobra.',
  'Substitua sua hipótese na regra original e confira cada condição.',
  'Um contraexemplo precisa cumprir a hipótese e contrariar a conclusão.',
  'Distinga o que cobre o interior do que acompanha a borda.',
  'Divida a figura em partes conhecidas e observe a unidade pedida.',
  'Marque o ponto de partida e identifique o eixo ou o centro do giro.',
  'Descubra quantas partes iguais compõem a figura inteira.',
  'Use a mesma unidade nas duas medidas antes de comparar.',
  'Verifique se o primeiro sorteio altera o conjunto disponível no segundo.',
  'Separe a frequência observada da probabilidade prevista pelo modelo.',
  'Divida a conta em partes e confira se nada entrou duas vezes.',
  'Compare camadas ou colunas. Inclua as peças que ficam escondidas.',
  'Compare cada peça com o modelo, inclusive os cubos da outra camada.',
]
function clue() {
  if (D.lab) return clues[D.i - 39]
  if (D.kind === 'ordering' && /representação antes|Passos independentes/.test(D.hint))
    return 'O que você precisa descobrir primeiro? Deixe a conferência do resultado para o fim.'
  const h = D.hint
  return h && !/Procure a relação que permanece|organize os casos|Releia o enunciado/i.test(h)
    ? h
    : tip && tip !== h && tip !== 'Compare a montagem com o que o problema pede.'
      ? tip
      : prompts[game]
}
function evidenceNow() {
  if (S.ar) return 'Base ' + S.ar.slice(0, 6).join(' ') + ' · topo ' + S.ar.slice(6).join(' ')
  if (S.first)
    return ['first', 'second']
      .slice(0, [43, 46].includes(D.i) ? 1 : 2)
      .map((k, j) => {
        const f = S[k]
        return (
          'AB'[j] +
          ' · tamanho pintado ' +
          sum(f.pieces.filter((x, i) => f.painted[i])) +
          ' de ' +
          sum(f.pieces)
        )
      })
      .join(' / ')
  if (S.cells)
    return (
      'Casas pintadas por linha · ' +
      range(6)
        .map((k) =>
          S.cells
            .slice(6 * k, 6 * k + 6)
            .map((c) => (c ? '■' : '□'))
            .join(''),
        )
        .join(' / ')
    )
  if (S.seq && D.order) return S.seq.map((k) => D.order[k].label).join(' → ')
  const b = get('board'),
    info = [...b.querySelectorAll('input')].map((el) => el.parentElement.innerText + ' ' + el.value)
  const chosen = [...b.querySelectorAll('button.on')].map((el) => el.innerText || el.ariaLabel)
  return [
    ...info,
    ...chosen,
    ...b.innerText
      .split('\n')
      .map((t) => t.trim())
      .filter((t) => t && t !== '+' && t !== '−' && !chosen.includes(t)),
  ].join(' · ')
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
  if (text) text.maxLength = 1500
  const tr = get('tray')
  if (!win && !review && D.kind !== 'justification' && D.i > 4)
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
  edit({ piece: remap, preview: true })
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
  const sel = S.sel || 1,
    model = S.preview || !S.ar?.some(Boolean)
  return flex(
    (model && sel < 3
      ? btn('Girar 90°', 'turnPiece(0)') + btn('Tombar 90°', 'turnPiece(1)')
      : btn(S.rot ? 'Vista inicial' : 'Girar 180°', 'edit({rot:!S.rot})', S.rot)) +
      (S.undo?.length
        ? btn('Desfazer', 'edit({ar:S.undo.at(-1),undo:S.undo.slice(0,-1),preview:false})')
        : ''),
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
