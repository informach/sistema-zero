function mark(k, j) {
  const a = S[k] || []
  edit({ [k]: a.includes(j) ? a.filter((x) => x !== j) : [...a, j] })
}
function tool() {
  const { i, j, t, q } = D,
    nums = (q.match(/\d+/g) || []).map(Number),
    [a, b, c] = nums,
    v = S.v ?? 0,
    u = S.u ?? 1
  if (D.lab) return lab(i)
  if (t === 'medidas-unidades') {
    tip = 'Cada metro tem cem centímetros.'
    return panel(
      'Régua de um metro por trecho',
      range(u)
        .map(() => '<div class="tick">0　　　50　　　100 cm</div>')
        .join(''),
      step('u', 'Metros', u, 1, 6),
    )
  }
  if (i <= 2 || t === 'fracoes' || t === 'porcentagem') {
    let [whole, n, p] =
      i <= 2
        ? [
            [
              [24, 6, 1],
              [8, 8, 3],
              [20, 4, 1],
              [18, 3, 2],
              [300, 2, 1],
              [28, 4, 3],
            ],
            [
              [42, 7, 2],
              [1, 10, 3],
              [27, 9, 7],
            ],
            [
              [64, 8, 5],
              [1, 12, 5],
              [6, 15, 6],
            ],
          ][i][j]
        : t === 'fracoes'
          ? [b || a, 6, 1]
          : [b, 4, 1]
    if (i === 2 && j === 2) whole = 1
    if (n === 15) return simplify()
    if (whole === 1) {
      tip =
        'Compare as divisões usando a mesma largura total. Observe quantas partes ficam em branco.'
      return panel(
        'Marque a fração no inteiro',
        strip(n) +
          big((S.pa?.length || 0) + ' / ' + n) +
          (n === 15 ? strip(5, 'pb') + big((S.pb?.length || 0) + ' / 5') : ''),
      )
    }
    if (i === 1 && j === 2) tip = 'Cada coluna do painel tem três partes menores.'
    if (i === 1 && j === 2)
      return panel(
        'Uma faixa, duas divisões',
        strip(9) +
          grid(
            9,
            3,
            (k) => '<span class="sq ' + (S.pa?.includes(k % 9) ? 'fill' : '') + '"></span>',
          ) +
          big((S.pa?.length || 0) + ' de 9 colunas'),
        flex('Marque as colunas e conte as partes pintadas.'),
      )
    return ribbon(whole, n, i, j, t, v)
  }
  if (t === 'perimetro') return perimeter(a, b)
  if (i === 5 && j === 4) return wheel()
  if (i === 4 && j === 3) return sticks(u)
  if (t === 'calendario') return calendar(v)
  if (t === 'trocas-posicionais') return addition(a, b, v)
  if (
    t === 'proporcao' ||
    t === 'conjuntos' ||
    t === 'operacoes' ||
    t === 'contagem' ||
    t === 'area' ||
    t === 'espacial' ||
    t === 'cubos' ||
    t === 'perimetro'
  ) {
    if (t === 'proporcao') {
      tip =
        'Quantas vezes o grupo de peças claras se repetiu? Repita as escuras na mesma proporção.'
      return panel(
        'Um grupo por linha',
        range(u)
          .map(() => flex(dots(a, 1) + dots(b)))
          .join(''),
        step('u', 'Grupos', u, 1, 3),
      )
    }
    if (t === 'conjuntos') {
      tip = 'Cada participante está em um só grupo. Retire A do total.'
      return panel(
        'Distribua os participantes',
        flex(dots(v, 0, 'A') + dots(a - v, 1, 'B')),
        step('v', 'Grupo A', v, 0, a),
      )
    }
    const vol = ['espacial', 'cubos'].includes(t),
      per = t === 'perimetro'
    tip = vol
      ? 'Descubra quantas unidades há em uma camada e multiplique pela altura.'
      : per
        ? 'Percorra os quatro lados. Conte duas vezes cada medida.'
        : 'Cada linha se combina com todas as colunas. Conte uma linha de cada vez.'
    if (vol)
      return panel(
        a + ' × ' + b + ' por camada · altura ' + c,
        blocks(a, b, u),
        step('u', 'Camadas', u, 1, c),
      )
    return panel(
      per ? 'Contorno · ' + a + ' por ' + b : a + ' linhas · ' + b + ' colunas',
      grid(b, a, (k) =>
        btn(
          t === 'contagem' ? '◆●▲★■✚'[Math.floor(k / b)] + ((k % b) + 1) : '',
          "mark('pa'," + k + ')',
          S.pa?.includes(k),
          'aria-label="Casa ' + (k + 1) + '"',
        ),
      ) + big((S.pa?.length || 0) + (per ? ' casas marcadas' : ' selecionadas')),
      flex(btn('Marcar uma linha', 'edit({pa:range(' + b + ')})') + btn('Limpar', 'edit({pa:[]})')),
    )
  }
  if (i === 3) return measures(j)
  if (t === 'decimal' || t === 'extremos' || t === 'trocas-posicionais') {
    tip =
      'Comece pelas unidades na soma. Cada grupo de dez passa para a casa à esquerda. Para maximizar, comece pela maior centena.'
    if (t === 'trocas-posicionais') {
      const col = v % 4,
        x = +String(a)[3 - col],
        y = +String(b)[3 - col],
        carry = Math.floor(((a % 10 ** col) + (b % 10 ** col)) / 10 ** col)
      return panel(
        'Toque em uma ordem para conferir',
        flex(
          ['Milhar', 'C', 'D', 'U']
            .map((s, k) =>
              btn(
                s + '<br>' + String(a)[k] + '<br>' + String(b)[k],
                'edit({v:' + (3 - k) + '})',
                col === 3 - k,
              ),
            )
            .join(''),
        ) + big(x + ' + ' + y + ' + ' + carry + ' = ' + (x + y + carry)),
        flex('Troca para a esquerda · ' + Math.floor((x + y + carry) / 10)),
      )
    }
    const seq = S.seq || []
    tip =
      t === 'decimal'
        ? 'Ordene as centenas, depois as dezenas e por fim as unidades.'
        : 'Use o maior algarismo na casa que vale mais.'
    return panel(
      'Centenas · dezenas · unidades',
      big(
        range(3)
          .map((k) => seq[k] ?? '□')
          .join('   '),
      ) +
        flex(
          [c, a, b]
            .map((x) =>
              btn(
                x,
                'edit({seq:[...(S.seq||[]),' + x + ']})',
                false,
                seq.filter((y) => y === x).length >= [c, a, b].filter((y) => y === x).length ||
                  seq.length >= 3
                  ? 'disabled'
                  : '',
              ),
            )
            .join(''),
        ),
      flex(
        btn('Desfazer', 'edit({seq:S.seq?.slice(0,-1)})') +
          btn(
            'Usar número',
            "ans=(S.seq||[]).join('');edit({})",
            false,
            seq.length !== 3 ? 'disabled' : '',
          ),
      ),
    )
  }
  if (t === 'multiplicar-decompor' || t === 'divisao-euclidiana') return products(t, a, b)
  if (['paridade', 'divisibilidade', 'mdc', 'invariante', 'gavetas'].includes(t)) {
    if (t === 'gavetas') {
      tip = 'Tente evitar que uma caixa receba a segunda peça. Onde fica a última?'
      const ar = S.ar || Array(b).fill(0)
      return panel(
        'Distribua uma peça por toque',
        flex(dots(a - sum(ar))) +
          flex(
            ar
              .map((x, k) =>
                btn(
                  '▣ ' + (k + 1) + '<br>' + x,
                  'edit({ar:' + JSON.stringify(ar.map((y, l) => y + (k === l))) + '})',
                  false,
                  sum(ar) === a ? 'disabled' : '',
                ),
              )
              .join(''),
          ),
        flex(btn('Esvaziar caixas', 'edit({ar:null})')),
      )
    }
    if (t === 'invariante') {
      tip = 'O que sobra ao formar pares antes e depois da retirada?'
      return panel(
        'Retire dois e compare',
        flex(dots(11 - v * 2)) + big(11 - v * 2 + ' peças'),
        step('v', 'Pares retirados', v, 0, 5),
      )
    }
    const div = t === 'paridade' ? 2 : t === 'mdc' ? u : b
    tip = 'Procure o maior número que deixa resto zero nas duas divisões.'
    if (t === 'mdc')
      return panel(
        'Teste o mesmo divisor nos dois números',
        [a, b]
          .map((x) => big(x + ' = ' + u + ' × ' + Math.floor(x / u) + ' + ' + (x % u)))
          .join(''),
        step('u', 'Divisor', u, 1, a),
      )
    tip = 'Forme o máximo de grupos completos. O resto precisa ser menor que o tamanho do grupo.'
    const left = a - v * div
    return panel(
      'Faça grupos de ' + div,
      flex(
        range(v)
          .map(() => '<span class="pair">' + dots(div) + '</span>')
          .join(''),
      ) +
        flex(dots(left)) +
        big(a + ' − ' + v + ' × ' + div + ' = ' + left),
      step('v', 'Grupos', v, 0, Math.floor(a / div)),
    )
  }
  if (t === 'potencias' || t === 'ciclo' || t === 'calendario' || i === 4 || t === 'algoritmos') {
    tip =
      'O valor inicial já conta como o primeiro termo. Identifique o que muda de uma posição para a próxima.'
    if (i === 4 && j === 2)
      return panel(
        'Azul · verde · amarelo',
        flex(
          range(u)
            .map(
              (k) =>
                '<span class="bead" style="background:' +
                ['#1b5cf3', '#087d54', '#ffc02e'][k % 3] +
                ';color:' +
                (k % 3 === 2 ? 'black' : 'white') +
                '">' +
                (k + 1) +
                '</span>',
            )
            .join(''),
        ),
        step('u', 'Posição', u, 1, 10),
      )
    if (t === 'algoritmos' || (i === 4 && [1, 5].includes(j))) {
      const p = t === 'algoritmos' ? a : j === 5 ? 5 : 0,
        m = j === 5 && i === 4 ? 1 : 2
      tip = 'Siga as operações na ordem indicada. Para voltar, desfaça a última primeiro.'
      return panel(
        'Entrada → regra → saída',
        big(u + ' → × ' + m + ' → + ' + p) + big('Saída · ' + (u * m + p)),
        step('u', 'Entrada', u, 1, 18),
      )
    }
    const dbl = t === 'potencias' || (i === 4 && j === 4)
    return panel(
      dbl ? 'Dobre a cada avanço' : 'Some três a cada avanço',
      flex(
        range(u)
          .map(
            (k) =>
              '<span class="term">' + (dbl ? 2 ** (k + 1) : (i === 4 ? 4 : a) + 3 * k) + '</span>',
          )
          .join(''),
      ),
      step('u', 'Posição', u, 1, 7),
    )
  }
  if (t === 'quadrados-magicos') return magicSquare(a, b, c, v)
  if (['equacao', 'igualdade'].includes(t)) {
    const m = t === 'equacao' ? 3 : 1,
      z = t === 'equacao' ? b : a,
      target = t === 'equacao' ? c : b,
      f = m * v + z,
      dy = Math.sign(f - target) * 24
    tip = 'Retire o valor fixo dos dois lados. Divida o que restar pelo número de incógnitas.'
    return panel(
      'Teste o valor escondido',
      svg(
        '<path d="M160 171L200 78L240 171Z" fill="#ffc02e" stroke="#162443" stroke-width="3"/>' +
          line(64, 78 + dy, 336, 78 - dy, '#162443', 5) +
          '<circle cx="200" cy="78" r="7" fill="#ffbf23" stroke="#162443" stroke-width="3"/>' +
          [0, 1]
            .map(
              (k) =>
                '<rect x="' +
                (k ? 275 : 5) +
                '" y="' +
                (80 + (k ? -dy : dy)) +
                '" width="120" height="26" rx="13" fill="var(--edge)"/>' +
                txt(k ? 335 : 65, 64 + (k ? -dy : dy), k ? target : f),
            )
            .join(''),
      ) +
        big(
          (m === 1 ? z + ' + ' + v : m + ' × ' + v + ' + ' + z) +
            ' ' +
            (f === target ? '=' : f > target ? '&gt;' : '&lt;') +
            ' ' +
            target,
        ),
      step('v', 'Valor', v, 0, 15),
    )
  }
  if (t === 'fila' || t === 'logica') {
    tip = 'Na fila, conte só quem vem antes. Na regra, comece com o que se sabe sobre o cartão.'
    if (t === 'fila')
      return panel(
        'Da esquerda para a direita',
        grid(8, 2, (k) =>
          k >= a
            ? '<span></span>'
            : btn(k === 2 ? '★' : k + 1, "mark('pa'," + k + ')', S.pa?.includes(k)),
        ),
        big((S.pa?.length || 0) + ' marcadas'),
      )
    return panel(
      'Teste a condição',
      svg(
        '<defs><pattern id="l" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M0 0L10 10" stroke="var(--berry)" stroke-width="5"/></pattern></defs><path d="M200 10L303 176H97Z" fill="' +
          (v ? 'url(#l)' : 'white') +
          '" stroke="var(--dark)" stroke-width="4"/>',
      ),
      flex(btn('Sem listras', 'edit({v:0})', !v) + btn('Com listras', 'edit({v:1})', v)),
    )
  }
  if (t === 'coordenadas' || t === 'caminhos')
    return plane(
      a * (t === 'coordenadas'),
      t === 'coordenadas' ? b : 0,
      t === 'coordenadas' ? 3 : a,
      t === 'coordenadas' ? 0 : b,
    )
  if (t === 'circulo' || t === 'angulos' || t === 'poligonos' || i === 6)
    return shapes(i, j, t, a, b)
  if (t === 'probabilidade' || i === 5 || t === 'dados') return chance(i, j, a, b, c)
  if (i === 162) return workshop(j)
  throw Error('Sem instrumento ' + i)
}
// O número do meio é um terço da soma. As outras casas saem dele e da primeira linha.
function magicSquare(total, a, b, v) {
  const m = total / 3,
    c = total - a - b,
    full = [a, b, c, m + c - a, m, m + a - c, 2 * m - c, 2 * m - b, 2 * m - a],
    now = a + b + v
  return panel(
    'Toda linha, coluna e diagonal soma ' + total,
    grid(
      3,
      3,
      (k) => '<span class="sq">' + (win || k < 2 ? full[k] : k === 2 ? v || '?' : '') + '</span>',
    ) +
      big(
        a +
          ' + ' +
          b +
          ' + ' +
          (win ? c : v || '?') +
          (win || v
            ? ' ' + (win || now === total ? '=' : now > total ? '&gt;' : '&lt;') + ' '
            : ' = ') +
          total,
      ),
    win ? '' : step('v', 'Número que falta', v, 0, total),
  )
}
function plane(x, y, dx, dy) {
  const a = S.a ?? 0,
    b = S.b ?? 0
  tip = 'A direita aumenta x. Subir aumenta y. Some os deslocamentos ao ponto inicial.'
  return panel(
    'Partida (' + x + ', ' + y + ')',
    svg(
      range(11)
        .map(
          (k) => line(49 + k * 30, 15, 49 + k * 30, 157, '#dae4f9', 1.5) + txt(49 + k * 30, 180, k),
        )
        .join('') +
        range(7)
          .map(
            (k) =>
              line(49, 157 - k * 23, 349, 157 - k * 23, '#dae4f9', 1.5) + txt(27, 163 - k * 23, k),
          )
          .join('') +
        line(49 + x * 30, 157 - y * 23, 49 + (x + a) * 30, 157 - y * 23) +
        line(49 + (x + a) * 30, 157 - y * 23, 49 + (x + a) * 30, 157 - (y + b) * 23) +
        '<circle cx="' +
        (49 + (x + a) * 30) +
        '" cy="' +
        (157 - (y + b) * 23) +
        '" r="9" fill="#ffc02e" stroke="#192247" stroke-width="2"/>',
    ),
    flex(
      btn('→ Direita ' + a, 'edit({a:' + (a + 1) + '})', false, a >= dx ? 'disabled' : '') +
        (dy
          ? btn('↑ Cima ' + b, 'edit({b:' + (b + 1) + '})', false, b >= dy ? 'disabled' : '')
          : '') +
        btn('Zerar', 'edit({a:0,b:0})'),
    ),
  )
}
function shapes(i, j, t, a, b) {
  const v = S.v || 0
  if (t === 'poligonos') {
    tip = 'Use um só vértice. Evite ligar vértices que já são vizinhos.'
    const p = range(a).map((k) => [
      200 + 86 * Math.sin((k * 2 * Math.PI) / a),
      96 - 86 * Math.cos((k * 2 * Math.PI) / a),
    ])
    return panel(
      a + ' lados',
      svg(
        '<polygon fill="var(--ground)" stroke="var(--dark)" stroke-width="3" points="' +
          p.join(' ') +
          '"/>' +
          range(v)
            .map((k) => line(...p[0], ...p[k + 2]))
            .join(''),
      ),
      step('v', 'Diagonais', v, 0, a - 3),
    )
  }
  if (t === 'circulo') {
    tip = 'A área é π vezes o quadrado do raio. Qual fator sobra ao dividir por π?'
    return panel(
      'Raio e quadrado',
      svg(
        '<circle cx="190" cy="98" r="85" fill="var(--ground)" stroke="var(--berry)" stroke-width="3"/>' +
          (v
            ? '<rect x="190" y="13" width="85" height="85" fill="#ffc02e88" stroke="var(--dark)" stroke-width="2"/>'
            : '') +
          line(190, 98, 275, 98) +
          txt(230, 120, 'r = ' + a),
      ),
      btn('Mostrar quadrado', 'edit({v:' + (1 - v) + '})', v),
    )
  }
  if (t === 'angulos') {
    tip = 'Os três ângulos internos juntos formam meia-volta.'
    const x = 82 + 230 * Math.cos((a * Math.PI) / 180) ** 2,
      y = 158 - 115 * Math.sin((2 * a * Math.PI) / 180)
    return panel(
      'Junte os ângulos',
      svg(
        '<polygon points="82,158 312,158 ' +
          x +
          ',' +
          y +
          '" fill="var(--ground)" stroke="var(--dark)" stroke-width="3"/>' +
          txt(59, 163, a + '°') +
          txt(334, 163, b + '°') +
          txt(x, y - 10, '?'),
      ),
      step('v', 'Terceiro ângulo em graus', v, 0, 180, 10) +
        big(a + ' + ' + b + ' + ' + v + ' = ' + (a + b + v) + '°'),
    )
  }
  tip = 'Uma reflexão conserva as distâncias ao eixo e o tamanho. Girar meia-volta equivale a 180°.'
  if (j < 2) return mirror(-3, 1, 0, v)
  if (j === 4)
    return panel(
      'Gire em quartos de volta',
      svg(
        '<path transform="rotate(' +
          90 * v +
          ' 200 95)" d="M200 18L254 86H221V168H179V86H146Z" fill="var(--berry)"/>',
      ),
      step('v', 'Quartos de volta', v, 0, 4),
    )
  if (j === 5)
    return panel(
      'Confira a imagem',
      grid(
        4,
        3,
        (k) =>
          '<span class="sq ' +
          ([0, 4, 5, 6, 8, 9, 10].includes(v ? k + 3 - 2 * (k % 4) : k) ? 'fill' : '') +
          '"></span>',
      ),
      btn('Refletir', 'edit({v:' + (1 - v) + '})'),
    )
  const w = j === 2 ? 80 : 130
  return panel(
    'O eixo divide a figura em metades espelhadas?',
    svg(
      '<rect x="' +
        (200 - w) +
        '" y="15" width="' +
        2 * w +
        '" height="160" fill="var(--ground)" stroke="var(--berry)" stroke-width="3"/>' +
        [
          line(200, 5, 200, 185, '#ed9021'),
          line(50, 95, 350, 95, '#ed9021'),
          line(200 - w, 15, 200 + w, 175, '#ed9021'),
          line(200 - w, 175, 200 + w, 15, '#ed9021'),
        ][v],
    ),
    flex(
      ['Vertical', 'Horizontal', '↘', '↗']
        .map((x, k) => btn(x, 'edit({v:' + k + '})', k === v))
        .join(''),
    ),
  )
}
function mirror(x, y, h, v = 1, tx = null, ty = 0) {
  const X = tx == null ? (h ? x : -x) : x + tx,
    Y = tx == null ? (h ? -y : y) : y + ty
  const draw = (a, b, c) =>
    '<rect x="' +
    (192 + a * 24) +
    '" y="' +
    (87 - b * 20) +
    '" width="16" height="16" rx="3" fill="' +
    c +
    '" stroke="#182951" stroke-width="2"/>'
  return panel(
    tx == null ? 'Marca e reflexo' : 'Ponto inicial (' + x + ', ' + y + ')',
    svg(
      range(15)
        .map((k) => line(32 + 24 * k, 15, 32 + 24 * k, 175, '#d8def4', 1))
        .join('') +
        range(9)
          .map((k) => line(32, 15 + 20 * k, 368, 15 + 20 * k, '#d8def4', 1))
          .join('') +
        line(30, 95, 370, 95, h ? 'var(--berry)' : '#8a98b8') +
        line(200, 7, 200, 183, h ? '#8a98b8' : 'var(--berry)') +
        txt(385, 100, 'x') +
        txt(216, 15, 'y') +
        draw(x, y, '#ffbd30') +
        (v ? draw(X, Y, 'var(--berry)') : ''),
    ),
    D.i === 6 ? btn('Ver reflexo', 'edit({v:' + (1 - v) + '})', v) : '',
  )
}
function chance(i, j, a, b, c) {
  tip = 'Conte os resultados favoráveis e divida pelo total de resultados igualmente possíveis.'
  if (i >= 94 && i <= 97) {
    tip = 'As categorias são exclusivas. Conte cada coluna apenas uma vez.'
    return panel(
      'Frequência por categoria',
      svg(
        [a, b, c]
          .map(
            (n, k) =>
              '<rect x="' +
              (66 + k * 100) +
              '" y="' +
              (156 - 18 * n) +
              '" width="68" height="' +
              18 * n +
              '" rx="6" fill="' +
              (S.pa?.includes(k) ? '#ffbd30' : 'var(--berry)') +
              '"/>' +
              txt(100 + k * 100, 150 - 18 * n, n) +
              txt(100 + k * 100, 181, 'ABC'[k]),
          )
          .join(''),
      ),
      flex(
        range(3)
          .map((k) => btn('ABC'[k], "mark('pa'," + k + ')', S.pa?.includes(k)))
          .join(''),
      ) + big('Subtotal · ' + sum((S.pa || []).map((k) => [a, b, c][k]))),
    )
  }
  const lab = i === 19,
    urn = i >= 88,
    ar =
      lab || urn
        ? [a, b]
        : [
            [3, 2],
            [6, 0],
            [6, 0],
            [5, 0],
            [2, 6],
            [2, 2],
          ][j],
    n = sum(ar)
  const chips = (x, y, k) =>
    (i === 5 && j === 5 ? '<b>Saco ' + (k === 'pa' ? 'A' : 'B') + '</b>' : '') +
    flex(
      range(x + y)
        .map((l) =>
          btn(
            lab || urn
              ? l < x
                ? lab
                  ? 'R'
                  : 'A'
                : 'B'
              : j === 1 || j === 2
                ? l + 1
                : j === 3
                  ? '●'
                  : l < x
                    ? ['V', '', '', '', '★', 'V'][j]
                    : j === 4
                      ? '–'
                      : j === 5
                        ? '○'
                        : 'A',
            "mark('" + k + "'," + l + ')',
            S[k]?.includes(l),
            'style="' +
              (i === 5 && j === 3
                ? 'color:#1754da;background:' + (S[k]?.includes(l) ? '#ffdd71' : 'white') + ';'
                : '') +
              'border-radius:50%;border:3px solid ' +
              (l < x
                ? lab || (j === 5 && !urn)
                  ? '#cc3260'
                  : j === 0 && !urn
                    ? '#0a875b'
                    : i === 5 && j === 3
                      ? '#245df3'
                      : 'var(--berry)'
                : '#ebac27') +
              '"',
          ),
        )
        .join(''),
    )
  return panel(
    i === 5 && j === 5
      ? 'V = vermelha · marque e compare'
      : i === 5 && j === 0
        ? 'V = verde · A = amarela'
        : 'Marque os resultados favoráveis',
    chips(...ar, 'pa') +
      big((S.pa?.length || 0) + ' / ' + n) +
      (i === 5 && j === 5 ? chips(3, 5, 'pb') + big((S.pb?.length || 0) + ' / 8') : ''),
  )
}
function lab(i) {
  const s = S,
    change = 'Altere a montagem e observe o resultado antes de conferir.'
  tip = 'Compare a montagem inicial com sua alteração. Modifique só uma variável por vez.'
  if (!S.touched) ready = change
  if ([10, 11, 12, 13, 14, 17, 18, 19, 20].includes(i)) ready = ''
  if (i <= 9) {
    const w = s.first.pieces,
      n = sum(w),
      p = sum((s.pa || []).map((k) => w[k]))
    tip = 'A faixa A vale oito unidades. O número em cada trecho mostra quantas unidades ele cobre.'
    expected = (i === 7 ? n - p : p) / n
    detail =
      (i === 7 ? 'Parte que falta · ' + (n - p) : 'Parte pintada · ' + p) +
      '/' +
      n +
      (i === 9 ? ' m' : '')
    if (i === 7 && (!p || p === n)) ready = 'Pinte uma parte e deixe outra sem pintar.'
    if (i !== 7 && p !== n / 2) ready = 'A primeira faixa precisa estar pintada até a metade.'
    if (i === 8 && s.pb?.length !== 2) ready = 'Pinte também metade da faixa B.'
    return panel(
      'A · ' + (i === 9 ? '1 metro' : 'um inteiro'),
      weighted(w) +
        flex('Pintura de A · ' + p + ' de ' + n + ' unidades') +
        (i === 8 ? '<b>B · mesmo inteiro</b>' + weighted([2, 2, 2, 2], 'pb') : ''),
      flex('Toque em cada trecho para pintar ou apagar.'),
    )
  }
  if (i === 10) {
    expected = s.percent / 100
    tip = 'Escreva a quantidade marcada sobre 100.'
    detail = s.percent + '/100 = ' + String(expected).replace('.', ',')
    return panel(
      'Barra de 100%',
      '<div class="meter"><div style="width:' + s.percent + '%"></div></div>',
      step('percent', 'Porcentagem', s.percent, 5, 95, 5),
    )
  }
  if (i === 11) {
    expected = s.cells.filter(Boolean).length
    detail = expected + ' quadradinhos de uma unidade.'
    if (!expected) ready = 'Desenhe uma região.'
    tip = 'Some quantas casas estão pintadas em cada linha.'
    return panel(
      'Toque para cobrir ou apagar',
      grid(6, 6, (k) =>
        btn(
          '',
          'let c=S.cells.slice();c[' + k + ']=!c[' + k + '];edit({cells:c})',
          s.cells[k],
          'aria-label="Casa ' + (k + 1) + '"',
        ),
      ),
    )
  }
  if (i <= 14) {
    const h = s.axis === 'horizontal',
      move = i === 13
    expected = i === 12 ? s.x : move ? s.x + s.tx : h ? 'y' : 'x'
    if (i === 14) options = ['x', 'y']
    tip = move
      ? 'Some o deslocamento horizontal à posição inicial.'
      : 'Conte na direção perpendicular ao espelho.'
    detail = move
      ? s.x + ' + (' + s.tx + ') = ' + expected
      : 'A reflexão troca o sinal da coordenada perpendicular ao eixo e preserva a distância.'
    return (
      mirror(s.x, s.y, h, 1, move ? s.tx : null, s.ty) +
      (move
        ? flex(step('tx', 'Δx', s.tx, -3, 3) + step('ty', 'Δy', s.ty, -2, 2))
        : step('x', 'Posição x', s.x, 1, 6) +
          (i === 14
            ? flex(
                ['vertical', 'horizontal']
                  .map((x) => btn(x, "edit({axis:'" + x + "'})", s.axis === x))
                  .join(''),
              )
            : ''))
    )
  }
  if (i <= 16) {
    let h = s.heading,
      x = 0,
      y = 0,
      track = '',
      dir = ['Norte', 'Leste', 'Sul', 'Oeste'],
      unit = s.unit
    for (const k of s.commands) {
      const X = x,
        Y = y
      if (k < 0) h = (h + (k === -1 ? 3 : 1)) % 4
      else {
        x += [0, 1, 0, -1][k]
        y += [1, 0, -1, 0][k]
      }
      track += line(200 + 29 * X, 95 - 26 * Y, 200 + 29 * x, 95 - 26 * y)
    }
    const turn = i === 15
    if (turn && !s.commands.length) ready = 'Experimente um giro ou um passo antes de conferir.'
    expected = turn ? dir[h] : s.commands.length * unit
    if (turn) options = dir
    if (!turn && (x !== s.target.x || y !== s.target.y))
      ready = 'Leve a marca de A até B antes de medir.'
    tip = turn
      ? 'Girar muda a direção. Avançar conserva a direção.'
      : 'Multiplique o número de passos pela escala, inclusive nas voltas.'
    detail = turn
      ? 'O último rumo é ' + dir[h] + '.'
      : s.commands.length + ' × ' + unit + ' = ' + expected + ' m.'
    function cmd(l, k) {
      const block =
        k >= 0 && (Math.abs(x + [0, 1, 0, -1][k]) > 5 || Math.abs(y + [1, 0, -1, 0][k]) > 3)
      return btn(
        l,
        'edit({commands:[...S.commands,' + k + ']})',
        false,
        block || s.commands.length >= 60 ? 'disabled' : '',
      )
    }
    return panel(
      turn
        ? 'Norte ↑ · início ' + dir[s.heading]
        : '1 passo = ' + unit + ' m · ' + s.commands.length + ' passos',
      svg(
        range(11)
          .map((k) => line(55 + k * 29, 17, 55 + k * 29, 173, '#ced8f2', 1))
          .join('') +
          range(7)
            .map((k) => line(55, 17 + k * 26, 345, 17 + k * 26, '#ced8f2', 1))
            .join('') +
          track +
          (!turn
            ? txt(182, 110, 'A') + txt(200 + s.target.x * 29, 89 - s.target.y * 26, 'B')
            : '') +
          '<path transform="translate(' +
          (200 + x * 29) +
          ' ' +
          (95 - y * 26) +
          ') rotate(' +
          90 * h +
          ')" d="M0 -14L11 10L0 5L-11 10Z" fill="#ffba24" stroke="#162443" stroke-width="2"/>',
      ),
      flex(
        (turn
          ? cmd('↶', -1) + cmd('Avançar', h) + cmd('↷', -2)
          : ['↑', '→', '↓', '←'].map(cmd).join('')) +
          btn(
            'Desfazer',
            'edit({commands:S.commands.slice(0,-1)})',
            false,
            !s.commands.length ? 'disabled' : '',
          ),
      ),
    )
  }
  if (i === 17) {
    expected = s.start + (s.position - 1) * s.step
    tip = 'A primeira posição já está ocupada. Quantos saltos faltam?'
    detail = s.start + ' + ' + (s.position - 1) + ' × ' + s.step + ' = ' + expected
    return panel(
      'Comece em ' + s.start + ' · some ' + s.step,
      flex(
        range(s.position)
          .map(
            (k) =>
              '<span class="term">' +
              (k === s.position - 1 ? '?' : s.start + s.step * k) +
              '</span>',
          )
          .join(''),
      ),
      step('position', 'Posição', s.position, 3, 8),
    )
  }
  if (i === 18) {
    options = ['Par', 'Ímpar']
    expected = options[s.n % 2]
    detail = s.n + ' = 2 × ' + Math.floor(s.n / 2) + ' + ' + (s.n % 2)
    tip = 'Veja se a última dupla ficou completa.'
    return panel(
      'Pares de peças',
      '<div class=pairs>' +
        range(Math.ceil(s.n / 2))
          .map((k) => '<span class="pair">' + dots(Math.min(2, s.n - k * 2)) + '</span>')
          .join('') +
        '</div>',
      step('n', 'Peças', s.n, 4, 36),
    )
  }
  if (i === 19) {
    expected = s.red / (s.red + s.blue)
    detail = s.red + ' fichas R em ' + (s.red + s.blue) + ' fichas.'
    return chance(i, 0, s.red, s.blue) + step('red', 'Fichas R', s.red, 1, 6)
  }
  let seed = s.seed,
    out = range(s.trials).map(() => {
      seed = (seed * 16807) % 2147483647
      const n = Math.floor(((seed - 1) / 2147483646) * 36)
      return 2 + (n % 6) + Math.floor(n / 6)
    }),
    hits = out.filter((n) => n === s.sum).length
  tip = 'Use o total de rodadas observadas como denominador.'
  expected = hits / s.trials
  detail = hits + ' ocorrências em ' + s.trials + ' lançamentos.'
  return panel(
    'Soma ' + s.sum + ' · ' + s.trials + ' lançamentos',
    grid(s.trials === 36 ? 9 : 6, s.trials === 36 ? 4 : 5, (k) =>
      btn(out[k], "mark('pa'," + k + ')', s.pa?.includes(k)),
    ),
    flex(
      btn(
        'Localizar soma ' + s.sum,
        'edit({pa:[' + out.flatMap((n, k) => (n === s.sum ? [k] : [])) + ']})',
      ) +
        btn('Nova amostra', 'edit({seed:S.seed+1,pa:[]})') +
        (s.seed === D.lab.seed ? '' : btn('Original', 'edit({seed:D.lab.seed,pa:[]})')),
    ),
  )
}
function blocks(a, b, h, arr = null) {
  let p = '',
    d = Math.min(35, 318 / (a + b), 157 / ((a + b) * 0.46 + h)),
    x0 = 200 - ((a - b) * d) / 2,
    y0 = 12 + d * (h - 1)
  for (let z = 0; z < h; z++)
    for (let y = 0; y < b; y++)
      for (let x = 0; x < a; x++) {
        const val = arr?.[z * 6 + (S.rot ? 5 - y * 3 - x : y * 3 + x)]
        if (arr && !val) continue
        const fill = arr ? pieces[val - 1].cor : z ? 'var(--berry)' : '#218ba6'
        p +=
          '<g transform="translate(' +
          (x0 + d * (x - y)) +
          ' ' +
          (y0 + d * (0.46 * (x + y) - z)) +
          ') scale(' +
          d +
          ')" fill="' +
          fill +
          '" stroke="white" stroke-width=".04"><path d="M0 .92L1 .46V1.46L0 1.92Z"/><path d="M0 .92L-1 .46V1.46L0 1.92Z"/><path fill="#0003" d="M0 .92L1 .46V1.46L0 1.92Z"/><path d="M0 0L1 .46L0 .92L-1 .46Z"/><path fill="#fff4" d="M0 0L1 .46L0 .92L-1 .46Z"/></g>'
      }
  return svg(p)
}
function matches(cells, target) {
  if (cells.length !== target.length) return false
  const norm = (ps) =>
      ps
        .map((p) => p.map((v, i) => v - Math.min(...ps.map((a) => a[i]))).join(','))
        .sort()
        .join(';'),
    goal = norm(target)
  for (const [a, b, c, s] of [
    [0, 1, 2, 1],
    [1, 2, 0, 1],
    [2, 0, 1, 1],
    [0, 2, 1, -1],
    [2, 1, 0, -1],
    [1, 0, 2, -1],
  ])
    for (const x of [-1, 1])
      for (const y of [-1, 1])
        if (norm(cells.map((p) => [x * p[a], y * p[b], x * y * s * p[c]])) === goal) return true
  return false
}
function workshop(j) {
  tip =
    'Observe as duas camadas. A peça de cinco cubos tem um quadrado de quatro e um cubo em outro nível.'
  if (!j)
    return panel(
      'Previsão · três peças',
      flex(
        pieces
          .map((p, k) =>
            btn('P' + (k + 1) + ' · ' + p.celulas.length, 'edit({v:' + k + '})', k === (S.v || 0)),
          )
          .join(''),
      ) +
        blocks(
          3,
          2,
          2,
          range(12).map((k) =>
            pieces[S.v || 0].celulas.some(([x, y, z]) => x + 3 * y + 6 * z === k)
              ? (S.v || 0) + 1
              : 0,
          ),
        ),
    )
  if (j === 2) return compareBlocks()
  const ar = S.ar || Array(12).fill(0),
    sel = S.sel || 1
  for (const [k, p] of pieces.entries()) {
    const cells = ar.flatMap((v, i) =>
      v === k + 1 ? [[i % 3, Math.floor(i / 3) % 2, Math.floor(i / 6)]] : [],
    )
    if (!matches(cells, p.celulas)) {
      ready =
        cells.length !== p.celulas.length
          ? 'Confira a quantidade de cubos da peça ' + (k + 1) + '.'
          : 'A forma da peça ' + (k + 1) + ' mudou. Veja o modelo e tente girá-lo.'
      break
    }
  }
  detail = 'As três peças cobrem o bloco 3 × 2 × 2 sem buracos nem sobreposições.'
  return panel(
    'Selecione a peça e pinte as camadas',
    flex(
      pieces
        .map((p, k) =>
          btn(
            'P' + (k + 1) + ' · ' + ar.filter((n) => n === k + 1).length + '/' + p.celulas.length,
            'edit({sel:' + (k + 1) + '})',
            sel === k + 1,
            'style="border-color:' + p.cor + '"',
          ),
        )
        .join(''),
    ) +
      blocks(
        3,
        2,
        2,
        S.preview
          ? range(12).map((k) =>
              pieces[sel - 1].celulas.some(([x, y, z]) => x + 3 * y + 6 * z === k) ? sel : 0,
            )
          : ar.some(Boolean)
            ? ar
            : range(12).map((k) =>
                pieces[sel - 1].celulas.some(([x, y, z]) => x + 3 * y + 6 * z === k) ? sel : 0,
              ),
      ) +
      flex(
        [0, 1]
          .map(
            (z) =>
              '<div class=layer>' +
              (z ? 'Topo' : 'Base') +
              grid(3, 2, (k) => {
                const m = k + 6 * z
                return btn(
                  ar[m] || '·',
                  'let ar=S.ar||Array(12).fill(0);ar[' +
                    m +
                    ']=' +
                    (ar[m] === sel ? 0 : sel) +
                    ';edit({ar,preview:false})',
                  false,
                  ar[m] ? 'style="color:white;background:' + pieces[ar[m] - 1].cor + '"' : '',
                )
              }) +
              '</div>',
          )
          .join(''),
      ),
    ar.some(Boolean)
      ? btn(
          S.preview ? 'Ver montagem' : 'Ver modelo da peça ' + sel,
          'edit({preview:!S.preview})',
          !!S.preview,
        )
      : 'Modelo da peça ' + sel,
  )
}
