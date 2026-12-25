function baseTool() {
  let { i, j, q, t } = D,
    ns = (q.match(/\d+(?:,\d+)?/g) || []).map(number),
    [a = 2, b = 3, c = 1] = ns,
    v = S.v ?? 1,
    u = S.u ?? 0

  if (D.lab) return lab(i)
  if (D.kind === 'ordering') {
    const seq = S.seq || []
    return panel(
      'Ponha os passos em ordem',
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
      tally((S.pa || []).length, ' senhas com a dezena ' + u),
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
      tally((S.pa || []).length, ' duplas') + 'AB e BA são a mesma dupla.',
    )
  }
  if (i === 2 && j === 5) return pairs(3, 4, 'Um par é proibido: deixe um sem marcar.')
  if (i === 2 && j === 7)
    return panel(
      'Toque para levar ou deixar cada adesivo',
      flex(
        range(4)
          .map((k) => btn('ABCD'[k], "mark('pa'," + k + ')', S.pa?.includes(k)))
          .join(''),
      ),
      big((S.pa || []).length + ' de 4') +
        flex(
          btn(
            'Guardar esta escolha',
            "mark('sets',[...(S.pa||[])].sort().map(k=>'ABCD'[k]).join('')||'nenhum')",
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
      tally((S.pa || []).length, ' opções'),
    )
  if (i === 0 && j === 2)
    return pairs(2, 4, 'Cada linha é um primeiro caminho. Cada coluna é o caminho seguinte.')
  if (i === 0 && j === 5) return pairs(2, 3, 'As colunas 1, 2 e 3 são os algarismos 0, 1 e 2.')
  if (i === 1 && j === 3)
    return panel(
      'Marque na sequência',
      grid(5, 4, (k) => btn(k + 1, "mark('pa'," + k + ')', S.pa?.includes(k))),
      tally((S.pa || []).length, ' marcados'),
    )
  if ((i === 3 && j !== 1) || (i === 4 && !j) || (i === 2 && !j) || t === 'contagem')
    return pairs(
      i === 4 ? 4 : a,
      i === 4 ? 5 : b,
      t === 'contagem' || (i === 3 && j === 2) ? 'Um par é proibido: deixe um sem marcar.' : '',
    )
  if ((i === 3 && j === 1) || (i === 4 && j > 0) || (i === 2 && j >= 2 && j <= 7))
    return calculate(a, b)
  if (i < 5) return codes()
  if (i === 12) u = (S.half ?? 2) - 1
  if (i === 12)
    return panel(
      'A mesma fração de duas quantidades',
      big('A · ' + 2 * v) +
        flex(dots(v) + dots(v, 1)) +
        big('B · ' + 2 * (u + 1)) +
        flex(dots(u + 1) + dots(u + 1, 1)),
      flex(step('v', 'Metade A', v, 1, 10) + step('half', 'Metade B', u + 1, 1, 10)),
    )
  if (i === 86 || (i >= 87 && i <= 89)) {
    const left = a / 2
    return panel(
      'Veja o que sobra depois de cada uso',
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
      t === 'operacoes' ? 'Capacidade · ' + n : 'Espalhe as fichas pelas caixas',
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
      'Monte a fila',
      flex(
        (S.line || [2, 0, 1])
          .map((k, j) => btn(['Debinha', 'Dedé', 'Helena'][k], 'swap(' + j + ')', S.pick === j))
          .join(''),
      ),
      'Toque em duas pessoas para trocá-las de lugar.',
    )
  if (i === 152) {
    return panel(
      'Monte um cartão para testar a regra',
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
        field('pos', 'Posição', n, 1, 12),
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
    // A tabela mostra só o começo: a posição pedida fica para quem joga.
    const most = i === 21 && j === 5 ? 3 : i === 23 && !j ? 2 : 6,
      seen = win ? 6 : Math.min(S.pos ?? 2, most)
    return panel(
      i === 23 && !j ? 'Minuto → litros' : i === 23 ? 'Entrada → saída' : 'Posição → valor',
      flex(
        range(6)
          .map(
            (k) =>
              '<span class="term">' + (k + 1) + ' → ' + (k < seen ? f(k + 1) : '?') + '</span>',
          )
          .join(''),
      ),
      most > 2
        ? btn(
            'Mostrar o próximo',
            'edit({pos:' + (seen + 1) + '})',
            false,
            seen >= most ? 'disabled' : '',
          )
        : 'Continue a tabela até o minuto pedido.',
    )
  }
  if ((i >= 24 && i <= 26) || i === 115 || i === 151 || i === 110 || t === 'divisao-euclidiana') {
    if (i >= 165 || i === 110) return calculate(i === 110 ? 2 : a, i === 110 ? 5 : b)
    const n = S.n ?? (i === 151 ? 5 : 7)
    return panel(
      'Forme duplas',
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
        'Três lançamentos · C é cara, O é coroa',
        grid(4, 2, (k) =>
          btn(
            k.toString(2).padStart(3, '0').replaceAll('0', 'C').replaceAll('1', 'O'),
            "mark('pa'," + k + ')',
            S.pa?.includes(k),
          ),
        ),
        tally((S.pa || []).length, ' de 8'),
      )
    if ((i === 31 && j === 5) || (i === 34 && !j)) {
      const n = i === 31 ? 6 : 10
      return panel(
        'Marque os resultados que a pergunta quer',
        flex(
          range(n)
            .map((k) => btn(k + 1, "mark('pa'," + k + ')', S.pa?.includes(k)))
            .join(''),
        ),
        tally((S.pa || []).length, ' de ' + n),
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
        'Dois lançamentos · C é cara, O é coroa',
        flex(
          ['CC', 'CO', 'OC', 'OO']
            .map((x, k) => btn(x, "mark('pa'," + k + ')', S.pa?.includes(k)))
            .join(''),
        ),
        tally((S.pa || []).length, ' de 4'),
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
    if (i === 38 && !j) return mirrorLine(S.v ?? 0)
    if (i === 36 && [0, 5].includes(j)) return tryFigures(j)
    if (i === 35 && j === 4) return pairWalk(u)
    const origin = i === 37 && !j ? 2 : 0
    v =
      S.v ??
      (i === 35
        ? [2, 0, 0, 0, 0, 4][j]
        : i === 36
          ? [0, -2, 0, 0, 2, 0, 3, 0, 0, 0][j]
          : i === 37
            ? [7, 0, -5][j]
            : 0)
    if (i === 35 && j === 1) u += 1

    return panel(
      'Mova a seta e veja o reflexo',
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
        'Espelho em x = ' +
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
      big(c + ' cm × ' + b) + big('= ' + (win ? fmt(c * b) : '?') + ' cm'),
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
      tally((S.pa || []).length, ' marcados'),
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
      'Trace linhas a partir de um canto só',
      svg(
        '<polygon points="' +
          ps.join(' ') +
          '" stroke="#18274a" stroke-width="3" fill="var(--ground)"/>' +
          range(u)
            .map((k) => line(...ps[0], ...ps[k + 2]))
            .join(''),
      ),
      step('u', 'Linhas', u, 0, a - 3),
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
  if (t === 'trocas-posicionais') return placeBlocks(a, b)
  if (t === 'decimal') {
    const l = S.list || [b, c, a]
    return panel(
      'Toque em dois números para trocá-los',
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
      tally((S.pa || []).length, ' posições'),
    )
  if (t === 'espacial')
    return panel(
      'Um prisma e pirâmides de mesma base e altura',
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
      'Mude quantos fazem os dois',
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
            readout(
              'Medida',
              (n === (j === 4 ? a : b) && !win ? '?' : fmt(n * unit)) + (j === 4 ? ' cm' : ' m'),
            ),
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
          ) + readout('Retângulo', (win ? a * b : '?') + ' cm²'),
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
              ? [12, 1]
              : [a, b]
  if ([18, 19].includes(i) && j === 9) return sandboxGrid()
  const [askedW, askedH] = [w, h]
  w = S.w ?? w
  h = square ? w : (S.h ?? h)
  // Com as medidas da pergunta, a área e o contorno ficam para quem joga.
  const asked = !win && !square && !cut && t !== 'extremos' && w === askedW && h === askedH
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
        : 'Mude as medidas e compare'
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
  if (!S.touched && !win && !joined && !cut) control += btn('Testar com 3 por 2', 'edit({w:3,h:2})')

  return panel(
    hd,
    svg(shape + txt(200, Y + H + 21, fmt(w) + units) + txt(X - 24, 97, fmt(h))) +
      flex(
        readout('Área total', (S.touched || win) && !asked ? fmt(w * h) : '?') +
          readout(
            cut ? 'Recorte' : 'Contorno',
            cut ? x * y : asked || (!win && !S.touched) ? '?' : fmt(2 * (w + h)),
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
      flex(dots(t)) +
        big(
          (t === 1 ? '1 copo' : t + ' copos') + ' → ' + (t > p && !win ? '?' : 4 * t) + ' porções',
        ) +
        bar(t, 8),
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
      step('t', 'Partes', t, 0, 20) +
        readout(t * r > len ? 'Passou' : 'Sobra', fmt(Math.abs(len - t * r)) + ' m'),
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
          readout(
            'Pintado',
            hits + '/' + a + (total && win ? ' · ' + fmt((total * hits) / a) : ''),
          ),
      ) +
      strip(a, p) +
      (!total && !inverse && !(i === 5 && j === 3) ? step(key, 'Partes', a, 2, 20) : '') +
      '</div>'
    )
  }
  const s = S.slice ?? 1,
    count = (S.pa || []).length
  return panel(
    'Toque para pintar ou apagar partes',
    row(n, 'pa', first, 'n') +
      (compare ? row(m, 'pb', second, 'm') : '') +
      (inverse ? readout('Quantidade pintada', s * count) : ''),
    inverse
      ? step('slice', 'Por parte', s, 1, 24)
      : compare
        ? 'Compare o que está pintado em cada faixa.'
        : readout('Falta pintar', (win ? n - count : '?') + ' de ' + n),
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
      v === 20 && !win
        ? readout('Loja A · ' + v + '%', '?') + readout('Loja B · R$ ' + v, '?')
        : readout('Loja A · ' + v + '%', fmt(90 * (1 - v / 100))) +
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
      'Que parte do total é essa?',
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
  const val = inverse ? b : a,
    tax = inverse ? a : b,
    two = i === 28 || D.t === 'porcentagem',
    decrease = inverse ? i !== 30 : (i === 27 && j === 0) || (i === 28 && j === 0)
  const base = S.base ?? (inverse ? 100 : val),
    p = S.p ?? (decrease ? -tax : tax),
    f = S.f ?? 0,
    m = base * (1 + p / 100),
    z = m * (1 + f / 100),
    max = Math.max(base, m, z, 1),
    reveal = win || (S.touched && (inverse || base !== val || Math.abs(p) !== tax))
  return panel(
    inverse
      ? 'Ajuste o início para chegar a ' + val
      : two
        ? 'A 2ª mudança é sobre o valor novo'
        : 'Compare o início e o resultado',
    readout('Início', fmt(base)) +
      bar(base, max) +
      readout((p >= 0 ? '+' : '') + fmt(p) + '%', reveal ? fmt(m) : '?') +
      (reveal ? bar(m, max, '', '#d59319') : '') +
      (two
        ? readout((f >= 0 ? '+' : '') + fmt(f) + '%', reveal ? fmt(z) : '?') +
          (reveal ? bar(z, max) : '')
        : readout('Variação', reveal ? fmt(Math.abs(m - base)) : '?')),
    flex(
      field('base', 'Início', base, 0, 10000, 0.01) +
        field('p', two ? '1ª taxa %' : 'Taxa %', p, -100, 300) +
        (two ? field('f', '2ª taxa %', f, -100, 300) : '') +
        (!reveal ? btn('Testar com 100', 'edit({base:100})') : ''),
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
      'Ande pela fila que se repete',
      flex(
        list
          .map((x, k) => btn(x, 'edit({n:' + (k + 1) + '})', (n - 1) % list.length === k))
          .join(''),
      ) + big(n + ' → ' + list[(n - 1) % list.length]),
      step('n', 'Posição', n, 1, list.length * 3) +
        btn(
          'Pular um grupo inteiro',
          'edit({n:' + (n + list.length) + '})',
          false,
          n + list.length > list.length * 3 ? 'disabled' : '',
        ),
    )
  }
  if ((i === 25 && j === 1) || t === 'divisao-euclidiana' || (i === 26 && j === 1) || i === 110) {
    const total = i === 25 ? 94 : i === 26 ? 12 : i === 110 ? 3 * (2 + 5 * u) + 1 : a,
      size = i === 25 ? 8 : i === 26 ? 9 : i === 110 ? 5 : b,
      n = S.n ?? Math.max(0, Math.floor(total / size) - 2),
      r = total - size * n

    return panel(
      'Quantos grupos inteiros cabem?',
      big(total + ' − ' + n + ' × ' + size) +
        bar(n * size, total) +
        readout(r < 0 ? 'Passou do total em' : 'Sobraram', win ? Math.abs(r) : '?'),
      step('n', 'Grupos', n, 0, Math.ceil(total / size)) +
        (i === 110 ? step('u', 'Múltiplos de 5', u, 0, 8) : ''),
    )
  }
  if ((i === 24 && j === 5) || i === 151) {
    const start = i === 151 ? 5 : 4
    return panel(
      'Veja em que números o salto cai',
      flex(
        range(6)
          .map((k) => btn(start + 2 * (u + k), 'edit({u:' + (u + k) + '})', k === 0))
          .join(''),
      ),
      step('u', 'Saltos', u, 0, 30),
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
    const r = x * n * n + y * n + z,
      term = (v, text) => (v < 0 ? ' − ' : ' + ') + Math.abs(v) + text
    tip = 'Conte uma cor de cada vez. Cada bloco roxo tem ' + n + ' × ' + n + ' peças.'
    if (!S.touched) ready = 'Mude a figura ou a posição antes de conferir.'
    else if (r <= 0) ready = 'Assim não sobra nenhuma peça. Aumente um dos números.'
    else {
      // A mesma regra vale para as figuras 1 a 10.
      const k = range(10).findIndex((k) => x * (k + 1) ** 2 + y * (k + 1) + z < 0)
      if (k >= 0)
        ready = 'Com esses números, faltariam peças na figura ' + (k + 1) + '. Aumente um deles.'
    }
    talk = {
      step:
        'Blocos: ' +
        minus(x) +
        ' × ' +
        n * n +
        '. Faixas: ' +
        minus(y) +
        ' × ' +
        n +
        '. Soltas: ' +
        minus(z) +
        '. Junte tudo' +
        (x < 0 || y < 0 || z < 0 ? ', e tire as que têm sinal de menos.' : '.'),
      slips: [
        [x * n * n + y * n, 'Faltam as peças soltas.'],
        [x * 2 * n + y * n + z, 'Cada bloco tem ' + n + ' × ' + n + ' peças, não ' + n + ' × 2.'],
        [x * n * n + z, 'Faltam as faixas.'],
        [y * n + z, 'Faltam os blocos.'],
        [x + y + z, 'Você contou blocos, faixas e soltas. Conte as peças de cada um.'],
        [
          Math.abs(x) * n * n + Math.abs(y) * n + Math.abs(z),
          'As que têm sinal de menos saem da conta.',
        ],
      ],
      done: minus(x) + ' × ' + n * n + term(y, ' × ' + n) + term(z, '') + ' = ' + r + ' peças.',
    }
    return panel(
      'Figura ' + n + ' · bloco de ' + n + ' × ' + n + ', faixa de ' + n + ', soltas',
      parts +
        (x < 0 || y < 0 || z < 0 ? 'Número com sinal de menos: essas peças saem da conta.' : ''),
      step('position', 'Figura', n, 1, 6) +
        flex(
          field('a', 'Blocos', x, 0, 3) +
            field('b', 'Faixas', y, -3, 4) +
            field('c', 'Soltas', z, -3, 4),
        ),
    )
  }
  if (i === 63) {
    const { multiplier: m, increment: h, multiplyFirst: f, output: o } = S,
      back = f ? o - h : o / m,
      r = f ? back / m : back - h,
      out = f ? v * m + h : (v + h) * m
    if (!S.touched) ready = 'Teste uma entrada antes de conferir.'
    tip = 'Comece pela saída, ' + o + ', e desfaça primeiro a última operação.'
    talk = {
      step: f
        ? 'Desfaça o + ' +
          h +
          ': ' +
          o +
          ' − ' +
          h +
          ' = ' +
          back +
          '. Agora desfaça o × ' +
          m +
          '.'
        : 'Desfaça o × ' +
          m +
          ': ' +
          o +
          ' ÷ ' +
          m +
          ' = ' +
          back +
          '. Agora desfaça o + ' +
          h +
          '.',
      slips: [
        [
          f ? o * m + h : (o + h) * m,
          'Você passou a saída pela máquina de novo. Volte pelo caminho.',
        ],
        [back, back + ' é só o primeiro passo da volta. Falta desfazer mais uma operação.'],
        [f ? o / m - h : (o - h) / m, 'Você desfez na mesma ordem. Comece pela última operação.'],
        [f ? (o + h) / m : back + h, 'Para desfazer uma soma, use a subtração.'],
        [o, o + ' é a saída. A pergunta quer a entrada.'],
      ],
      done:
        (f
          ? o + ' − ' + h + ' = ' + back + ', e ' + back + ' ÷ ' + m
          : o + ' ÷ ' + m + ' = ' + back + ', e ' + back + ' − ' + h) +
        ' = ' +
        r +
        '. A entrada era ' +
        r +
        '.',
    }
    return panel(
      'Que número entrou na máquina?',
      big('? → ' + (f ? '× ' + m + ' → + ' + h : '+ ' + h + ' → × ' + m) + ' → ' + o) +
        bar(out, o) +
        readout('Com ' + v + ', sai', out),
      step('v', 'Testar entrada', v, 0, 30),
    )
  }
  if (i === 161 || (i >= 162 && i <= 164)) {
    const w = a - (a % 10),
      h = b - (b % 10),
      boxes = [w * h, (a - w) * h, w * (b - h), (a - w) * (b - h)]
    return panel(
      'Toque para abrir cada parte',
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
      readout(
        'Soma das partes abertas',
        S.pa?.length === 4 && !win ? '?' : sum((S.pa || []).map((k) => boxes[k])),
      ),
    )
  }
  if (t === 'medidas-unidades') {
    const n = S.n ?? 0
    return panel(
      'Capacidade · ' + a + ' kg',
      bar(b + n, a * 1000) + big(b + ' g + ' + n + ' g') + readout('Limite', a + ' kg'),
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
      'Ligue A e B',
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
// O espelho anda até ficar à mesma distância dos dois pontos. O número dele fica para quem joga.
function mirrorLine(v) {
  const at = (x) => 200 + (x - 3) * 19
  return panel(
    'Leve o espelho até o meio dos dois pontos',
    svg(
      line(at(-6), 95, at(12), 95, '#8898b8') +
        range(19)
          .map((k) => line(at(k - 6), 88, at(k - 6), 102, '#8898b8', k === 6 ? 4 : 1))
          .join('') +
        [-4, 0, 10].map((x) => txt(at(x), 128, minus(x))).join('') +
        [-4, 10]
          .map(
            (x) =>
              '<circle cx="' +
              at(x) +
              '" cy="95" r="8" fill="#ffc02e" stroke="#182543" stroke-width="2"/>',
          )
          .join('') +
        line(at(v), 25, at(v), 110, 'var(--berry)', 4),
    ) +
      flex(
        readout('Até o ponto', Math.abs(v + 4) + ' casas') +
          readout('Até o reflexo', Math.abs(10 - v) + ' casas'),
      ),
    'Espelho em x = ' +
      (win ? v : '?') +
      flex(
        btn(
          '←',
          'edit({v:' + (v - 1) + '})',
          false,
          (v <= -6 ? 'disabled ' : '') + 'aria-label="Espelho para a esquerda"',
        ) +
          btn(
            '→',
            'edit({v:' + (v + 1) + '})',
            false,
            (v >= 12 ? 'disabled ' : '') + 'aria-label="Espelho para a direita"',
          ),
      ),
  )
}
// As figuras das opções, com a sombra de como ficam depois de dobrar ou girar.
const drawn = {
  Triângulo: 'M-45 45L45 45L-20 -45Z',
  Retângulo: 'M-45 -28H45V28H-45Z',
  Seta: 'M-45 -12H10V-35L48 0L10 35V12H-45Z',
  Quadrado: 'M-40 -40H40V40H-40Z',
  Equilátero: 'M0 -48L42 24H-42Z',
}
function tryFigures(j) {
  const names = j ? ['Retângulo', 'Quadrado', 'Equilátero'] : ['Triângulo', 'Retângulo', 'Seta']
  return panel(
    j ? 'Gire as figuras 90° e compare com a sombra' : 'Dobre as figuras na linha do meio',
    svg(
      names
        .map(
          (n, k) =>
            '<g transform="translate(' +
            (70 + 130 * k) +
            ' 88)"><path d="' +
            drawn[n] +
            '" fill="#ffbd23" stroke="#16234b" stroke-width="2"/>' +
            (S.turned
              ? '<path transform="' +
                (j ? 'rotate(90)' : 'scale(-1 1)') +
                '" d="' +
                drawn[n] +
                '" fill="#8961ed" fill-opacity=".45" stroke="#4b2fb0" stroke-width="2"/>'
              : '') +
            (j ? '' : line(0, -65, 0, 60, '#16234b', 2)) +
            '</g>' +
            txt(70 + 130 * k, 172, n === 'Equilátero' ? 'Triângulo' : n),
        )
        .join(''),
    ),
    btn(
      S.turned ? 'Voltar ao começo' : j ? 'Girar 90°' : 'Dobrar ao meio',
      'edit({turned:!S.turned})',
      !!S.turned,
    ),
  )
}
function pairWalk(u) {
  const x = 60 + 15 * u
  return panel(
    'Os dois pontos andam juntos',
    svg(
      [60, x]
        .slice(u ? 0 : 1)
        .map(
          (z, k, all) =>
            '<g opacity="' +
            (k < all.length - 1 ? 0.35 : 1) +
            '">' +
            line(z, 95, z + 135, 95) +
            [z, z + 135]
              .map(
                (c) =>
                  '<circle cx="' +
                  c +
                  '" cy="95" r="8" fill="#ffc02e" stroke="#182543" stroke-width="2"/>',
              )
              .join('') +
            '</g>',
        )
        .join('') + txt(x + 67, 78, u && !win ? '? cm' : '9 cm'),
    ),
    step('u', 'Casas para a direita', u, 0, 10),
  )
}
// Tirar em blocos: um bloco maior abre em 10 da casa ao lado.
function placeBlocks(a, b) {
  const digits = (n) => [...String(n).padStart(4, '0')].map(Number),
    goal = digits(b),
    have = S.have ?? digits(a),
    took = S.took ?? [0, 0, 0, 0],
    put = (list, k, d) => JSON.stringify(list.map((n, j) => n + (d[j - k] ?? 0)))
  return panel(
    'Tire ' + b + ' em blocos',
    [0, 2]
      .map((from) =>
        flex(
          [from, from + 1]
            .map(
              (k) =>
                '<div class="boxitem">' +
                ['Milhar', 'Centena', 'Dezena', 'Unidade'][k] +
                '<br><b>' +
                have[k] +
                '</b><br>' +
                (took[k] === goal[k] ? 'tirou tudo' : 'falta tirar ' + (goal[k] - took[k])) +
                flex(
                  btn(
                    'Tirar',
                    'edit({have:' + put(have, k, [-1]) + ',took:' + put(took, k, [1]) + '})',
                    false,
                    !have[k] || took[k] === goal[k] ? 'disabled' : '',
                  ) +
                    (k < 3
                      ? btn(
                          'Abrir',
                          'edit({have:' + put(have, k, [-1, 10]) + '})',
                          false,
                          have[k] ? '' : 'disabled',
                        )
                      : ''),
                ) +
                '</div>',
            )
            .join(''),
        ),
      )
      .join(''),
    'Abrir troca 1 bloco por 10 da casa ao lado.' +
      (S.have ? btn('Começar de novo', 'edit({have:null,took:null})') : ''),
  )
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
      'Monte a ordem de chegada',
      flex(
        (S.line || [1, 2, 0])
          .map((x, n) =>
            btn(n + 1 + 'º ' + ['Debinha', 'Dedé', 'Júlio'][x], 'swap(' + n + ')', S.pick === n),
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
      'Escolha um número e veja os divisores',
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
      'Risque as caixas que as pistas tiram',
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
        big('A · Está na caixa 1') +
        big('B · Não está na caixa 1'),
      'Mude o prêmio de lugar. Em cada caso, que placa diz a verdade?',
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
    'Toque para mudar Sim e Não',
    flex(
      [p, q]
        .map((s, x) =>
          btn(s + '<br>' + (h.includes(x) ? 'Sim' : 'Não'), "mark('pa'," + x + ')', h.includes(x)),
        )
        .join(''),
    ),
    readout('Este caso', h.includes(0) && !h.includes(1) ? 'quebra a regra' : 'segue a regra'),
  )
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
