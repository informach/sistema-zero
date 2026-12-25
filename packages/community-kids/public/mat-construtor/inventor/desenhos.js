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
    return panel(
      'Régua de um metro por trecho',
      range(u)
        .map(() => '<div class="tick">0　　　50　　　100 cm</div>')
        .join(''),
      step('u', 'Metros', u, 1, 6),
    )
  }
  if (i <= 2 || t === 'fracoes' || t === 'porcentagem') {
    let [whole, n] =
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
      return panel(
        'Marque a fração no inteiro',
        strip(n) +
          big((S.pa?.length || 0) + ' / ' + n) +
          (n === 15 ? strip(5, 'pb') + big((S.pb?.length || 0) + ' / 5') : ''),
      )
    }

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
      return panel(
        'Um grupo por linha',
        range(u)
          .map(() => flex(dots(a, 1) + dots(b)))
          .join(''),
        step('u', 'Grupos', u, 1, 3),
      )
    }
    if (t === 'conjuntos') {
      const g = q.match(/jogam (\S+) e os outros jogam ([^.]+)\./).slice(1)
      return panel(
        a + ' amigos · amarelo: ' + g[0] + ' · azul: ' + g[1],
        flex(dots(v) + dots(a - v, 1)),
        step('v', 'Jogam ' + g[0], v, 0, a),
      )
    }
    const vol = ['espacial', 'cubos'].includes(t),
      per = t === 'perimetro'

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
      return panel(
        'Retire dois e compare',
        flex(dots(11 - v * 2)) + big(11 - v * 2 + ' peças'),
        step('v', 'Pares retirados', v, 0, 5),
      )
    }
    const div = t === 'paridade' ? 2 : t === 'mdc' ? u : b

    if (t === 'mdc')
      return panel(
        'Teste o mesmo divisor nos dois números',
        [a, b]
          .map((x) => big(x + ' = ' + u + ' × ' + Math.floor(x / u) + ' + ' + (x % u)))
          .join(''),
        step('u', 'Divisor', u, 1, a),
      )

    const left = a - v * div
    return panel(
      'Faça grupos de ' + div,
      flex(
        range(v)
          .map(() => '<span class="pair">' + dots(div) + '</span>')
          .join(''),
      ) +
        flex(dots(left)) +
        big(a + ' − ' + v + ' × ' + div + ' = ' + (left < div && !win ? '?' : left)),
      step('v', 'Grupos', v, 0, Math.floor(a / div)),
    )
  }
  if (t === 'potencias' || t === 'ciclo' || t === 'calendario' || i === 4 || t === 'algoritmos') {
    if (i === 4 && j === 2)
      return panel(
        'Azul · verde · amarelo',
        flex(
          range(u)
            .map(
              (k) =>
                '<span class="bead" style="background:' +
                (k === 7 && !win ? '#e4eaf6' : ['#1b5cf3', '#087d54', '#ffc02e'][k % 3]) +
                ';color:' +
                (k % 3 === 2 || (k === 7 && !win) ? 'black' : 'white') +
                '">' +
                (k === 7 && !win ? '?' : k + 1) +
                '</span>',
            )
            .join(''),
        ),
        step('u', 'Posição', u, 1, 8),
      )
    if (t === 'algoritmos' || (i === 4 && [1, 5].includes(j))) {
      const p = t === 'algoritmos' ? a : j === 5 ? 5 : 0,
        m = j === 5 && i === 4 ? 1 : 2

      return panel(
        'Entrada → regra → saída',
        big(u + ' → × ' + m + ' → + ' + p) +
          big('Saída · ' + (!win && j !== 5 && u === nums.at(-1) ? '?' : u * m + p)),
        step('u', 'Entrada', u, 1, 18),
      )
    }
    const dbl = t === 'potencias' || (i === 4 && j === 4),
      last = t === 'potencias' ? b : i === 4 && !dbl ? 5 : 4
    return panel(
      dbl ? 'Dobre a cada avanço' : 'Some três a cada avanço',
      flex(
        range(Math.min(u, last))
          .map(
            (k) =>
              '<span class="term">' +
              (k === last - 1 && !win ? '?' : dbl ? 2 ** (k + 1) : (i === 4 ? 4 : a) + 3 * k) +
              '</span>',
          )
          .join(''),
      ),
      step('u', 'Posição', Math.min(u, last), 1, last),
    )
  }
  if (t === 'quadrados-magicos') return magicSquare(a, b, c, v)
  if (['equacao', 'igualdade'].includes(t)) {
    const m = t === 'equacao' ? 3 : 1,
      z = t === 'equacao' ? b : a,
      target = t === 'equacao' ? c : b,
      f = m * v + z,
      dy = Math.sign(f - target) * 24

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
      big(
        a +
          '° + ' +
          b +
          '° + ' +
          (v ? v + '° ' + (a + b + v === 180 ? '=' : a + b + v < 180 ? '&lt;' : '&gt;') : '? =') +
          ' 180°',
      ) +
        step('v', 'Seu palpite em graus', v, 0, 180, 1) +
        flex(
          btn('− 10', 'edit({v:' + (v - 10) + '})', false, v < 10 ? 'disabled' : '') +
            btn('+ 10', 'edit({v:' + (v + 10) + '})', false, v > 170 ? 'disabled' : ''),
        ),
    )
  }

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
  if (i >= 94 && i <= 97) {
    const names = [...D.q.matchAll(/\d+ em (\p{L}+)/gu)].map((m) => m[1])
    return panel(
      'Votos de cada opção',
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
              txt(100 + k * 100, 181, names[k]),
          )
          .join(''),
      ),
      flex(
        range(3)
          .map((k) => btn(names[k], "mark('pa'," + k + ')', S.pa?.includes(k)))
          .join(''),
      ) +
        big(
          (S.pa || []).map((k) => [a, b, c][k]).join(' + ') +
            (S.pa?.length === 3
              ? ' = ?'
              : S.pa?.length === 2
                ? ' = ' + sum(S.pa.map((k) => [a, b, c][k]))
                : ''),
        ),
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
                  ? 'V'
                  : 'A'
                : lab
                  ? 'A'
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
        : lab
          ? 'V = vermelha · A = amarela'
          : 'Marque os resultados favoráveis',
    chips(...ar, 'pa') +
      big((S.pa?.length || 0) + ' / ' + n) +
      (i === 5 && j === 5 ? chips(3, 5, 'pb') + big((S.pb?.length || 0) + ' / 8') : ''),
  )
}
// O que o laboratório responde: dica (`tip`), passo, enganos previstos e o que aconteceu na conta certa.
let talk = {}
const labTalk = () => ({ hint: tip, ...talk })
const parts = (x, y) => {
  const cut = (m, n) => (n ? cut(n, m % n) : m),
    g = cut(x, y)
  return x + '/' + y + (g > 1 ? ' = ' + (y === g ? x / g : x / g + '/' + y / g) : '')
}
function lab(i) {
  const s = S
  if (!S.touched) ready = 'Mexa na montagem antes de conferir.'
  if (i <= 9) {
    const w = s.first.pieces,
      on = w.filter((_, k) => s.pa?.includes(k)),
      off = w.filter((_, k) => !s.pa?.includes(k)),
      n = sum(w),
      p = sum(on),
      free = n - p
    tip = 'A faixa toda vale ' + n + '. O número em cada trecho mostra quanto ele vale.'
    expected = (i === 7 ? free : p) / n
    talk =
      i === 7
        ? {
            step:
              'Trechos sem pintar: ' +
              off.join(' + ') +
              ' = ?. Escreva esse número sobre ' +
              n +
              '.',
            slips: [
              [p / n, 'Essa é a parte pintada. A pergunta quer a parte que ficou sem pintar.'],
              [free, free + ' é quanto sobrou. Escreva como fração da faixa, que vale ' + n + '.'],
              [
                off.length / w.length,
                'Você contou os trechos, mas eles têm tamanhos diferentes. Some os números deles.',
              ],
            ],
            done:
              'Você pintou ' +
              p +
              ' de ' +
              n +
              '. Ficou sem pintar ' +
              parts(free, n) +
              ' da faixa.',
          }
        : i === 8
          ? {
              step:
                'Trechos pintados: ' +
                on.join(' + ') +
                ' = ?. Escreva esse número sobre ' +
                n +
                '.',
              slips: [
                [p, p + ' é quanto você pintou. Escreva como fração da faixa, que vale ' + n + '.'],
                [
                  on.length / w.length,
                  'Você contou os trechos, mas eles têm tamanhos diferentes. Some os números deles.',
                ],
              ],
              done: 'Você pintou 4/8 da faixa A e 2/4 da faixa B. É a mesma parte: 1/2.',
            }
          : {
              step: 'A faixa toda é 1 metro. Divida: 1 ÷ 2 = ?',
              slips: [
                [p, p + ' é a soma dos números pintados. A faixa toda mede só 1 metro.'],
                [50, '50 é a medida em centímetros. A pergunta quer em metros.'],
                [5, '5 metros é mais que a faixa toda. Falta a vírgula.'],
                [1, '1 metro é a faixa toda. A pergunta quer só a parte pintada.'],
              ],
              done: 'Metade de 1 metro é 0,5 metro, ou 1/2 metro. São 50 centímetros.',
            }
    if (i === 7 && (!p || p === n)) ready = 'Pinte uma parte e deixe outra sem pintar.'
    if (i !== 7 && p !== n / 2)
      ready = 'Pinte a faixa A até a metade. Ela vale ' + n + ', e você pintou ' + p + '.'
    if (i === 8 && p === n / 2 && s.pb?.length !== 2) ready = 'Pinte também a metade da faixa B.'
    return panel(
      i === 9
        ? 'A faixa toda mede 1 metro'
        : i === 8
          ? 'Faixa A · vale ' + n
          : 'A faixa toda vale ' + n,
      weighted(w) +
        flex('Você pintou ' + p + ' de ' + n) +
        (i === 8 ? '<b>Faixa B · do mesmo tamanho</b>' + weighted([1, 1, 1, 1], 'pb') : ''),
      flex('Toque em cada trecho para pintar ou apagar.'),
    )
  }
  if (i === 10) {
    const p = s.percent
    expected = p / 100
    if (p === D.lab.percent) ready = 'Mude a porcentagem antes de conferir.'
    tip = '“Por cento” quer dizer “de cada 100”. A barra inteira tem 100 partes.'
    talk = {
      step: p + '% são ' + p + ' partes. Escreva esse número sobre o total de partes.',
      slips: [
        [p, p + ' é a porcentagem. Escreva como fração: quantas partes, de quantas ao todo?'],
        [(100 - p) / 100, 'Essa é a parte da barra que ficou sem cor.'],
        [p / 10, 'Você usou 10 partes. A barra inteira tem 100.'],
      ],
      done:
        p + '% são ' + parts(p, 100) + '. Em decimal, ' + String(p / 100).replace('.', ',') + '.',
    }
    return panel(
      'A barra inteira é 100%',
      '<div class="meter"><div style="width:' + p + '%"></div></div>',
      step('percent', 'Porcentagem', p, 5, 95, 5),
    )
  }
  if (i === 11) {
    const rows = range(6).map((r) => s.cells.slice(r * 6, r * 6 + 6).filter(Boolean).length),
      used = rows.filter(Boolean),
      on = s.cells.flatMap((c, k) => (c ? [[k % 6, Math.floor(k / 6)]] : [])),
      side = (z) => Math.max(...on.map((o) => o[z])) - Math.min(...on.map((o) => o[z])) + 1,
      least = D.transfer ? 10 : 7
    expected = on.length
    if (expected < least)
      ready = 'Pinte ' + least + ' quadradinhos ou mais. Você pintou ' + expected + '.'
    else if (side(0) * side(1) === expected)
      ready = 'Sua figura é um retângulo. Pinte ou apague casas para mudar a forma.'
    tip = 'Conte os quadradinhos pintados linha por linha.'
    talk = {
      step: 'Linhas: ' + used.join(' + ') + ' = ?',
      slips: [
        [
          sum(
            on.map(
              ([x, y]) => 4 - on.filter(([u, v]) => Math.abs(x - u) + Math.abs(y - v) === 1).length,
            ),
          ),
          'Essa é a medida da volta da figura. A área conta os quadradinhos de dentro.',
        ],
        [expected - 1, 'Ficou um quadradinho de fora da conta.'],
        [expected + 1, 'Um quadradinho foi contado duas vezes.'],
      ],
      done: 'Linha por linha: ' + used.join(' + ') + ' = ' + expected + ' quadradinhos.',
    }
    return panel(
      'Toque para pintar ou apagar',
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
      move = i === 13,
      nx = s.x + s.tx,
      side = s.tx < 0 ? ' para a esquerda' : ' para a direita',
      far = Math.abs(s.tx),
      sum2 = s.x + (s.tx < 0 ? ' − ' : ' + ') + far
    expected = i === 12 ? s.x : move ? nx : h ? 'y' : 'x'
    if (i === 14) options = ['x', 'y']
    if (move) {
      if (s.tx === D.lab.tx && s.ty === D.lab.ty) ready = 'Ande com a figura antes de conferir.'
      tip =
        'O x só muda quando a figura anda para o lado. Para a direita soma, para a esquerda tira.'
      talk = {
        step: 'Ela saiu de x = ' + s.x + ' e andou ' + far + side + '. ' + sum2 + ' = ?',
        slips: [
          [s.y + s.ty, 'Esse é o novo y, a altura da figura.'],
          [s.x, s.x + ' é o x de antes de andar.'],
          [s.x - s.tx, 'Confira o lado: ela andou' + side + '.'],
        ],
        done:
          'De x = ' +
          s.x +
          ', andou ' +
          far +
          side +
          ': ' +
          sum2 +
          ' = ' +
          nx +
          '. O tamanho não mudou.',
      }
    } else if (i === 12) {
      if (s.x === D.lab.x) ready = 'Leve o ponto para outro lugar antes de conferir.'
      tip = 'O reflexo fica do outro lado do espelho, à mesma distância do ponto.'
      talk = {
        step: 'Conte os quadradinhos da linha do espelho até a marca do outro lado.',
        slips: [
          [2 * s.x, 'Você contou do ponto até o reflexo. Conte só do espelho até o reflexo.'],
          [-s.x, 'A distância conta passos, então não leva o sinal de menos.'],
          [s.y, 'Essa é a altura do ponto. Conte os passos para o lado.'],
        ],
        done: 'O ponto está a ' + s.x + ' passos do espelho, e o reflexo também, do outro lado.',
      }
    } else {
      const from = '(' + s.x + ', ' + s.y + ')',
        to = h ? '(' + s.x + ', −' + s.y + ')' : '(−' + s.x + ', ' + s.y + ')'
      if (s.x === D.lab.x) ready = 'Leve o ponto para outro lugar antes de conferir.'
      if (D.transfer && !h) ready = 'Escolha o espelho horizontal antes de conferir.'
      if (!D.transfer && h) ready = 'Volte para o espelho vertical antes de conferir.'
      tip = 'O x diz quanto o ponto está para o lado. O y diz a altura dele.'
      talk = {
        step:
          'O ponto é ' +
          from +
          '. O reflexo foi para ' +
          (h ? 'baixo' : 'o outro lado') +
          '. Qual dos dois números mudou?',
        slips: [
          ['x', 'O reflexo continua na mesma coluna, então o x é o mesmo.'],
          ['y', 'O reflexo continua na mesma altura, então o y é o mesmo.'],
        ],
        done: 'O ponto ' + from + ' vira ' + to + '. Só o ' + expected + ' trocou de sinal.',
      }
    }
    return (
      mirror(s.x, s.y, h, 1, move ? s.tx : null, s.ty) +
      (move
        ? flex(step('tx', 'Para o lado', s.tx, -3, 3) + step('ty', 'Para cima', s.ty, -2, 2))
        : step('x', 'Posição do ponto', s.x, 1, 6) +
          (i === 14
            ? flex(
                ['vertical', 'horizontal']
                  .map((x) => btn('Espelho ' + x, "edit({axis:'" + x + "'})", s.axis === x))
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
    const turn = i === 15,
      turns = s.commands.filter((k) => k < 0),
      n = s.commands.length
    expected = turn ? dir[h] : n * unit
    if (turn) {
      options = dir
      if (turns.length < 2)
        ready = turns.length ? 'Falta 1 giro. Faça pelo menos dois.' : 'Faça pelo menos dois giros.'
      const path = turns.reduce((a, k) => [...a, (a.at(-1) + (k === -1 ? 3 : 1)) % 4], [s.heading]),
        first = path[1]
      tip = 'Avançar não muda a direção. Só os giros mudam.'
      talk = {
        step:
          'Do ' +
          dir[s.heading] +
          ', o primeiro giro leva para ' +
          dir[first] +
          '. Siga os outros giros, um por vez.',
        slips: dir.map((d, k) => [
          d,
          k === s.heading
            ? d + ' é a direção do começo. Você girou depois.'
            : k === (h + 2) % 4
              ? d + ' é a direção contrária. Confira para que lado foi cada giro.'
              : d + ' não é a última. Siga os giros um por vez, sem contar os avanços.',
        ]),
        done: 'Você girou assim: ' + path.map((k) => dir[k]).join(', ') + '.',
      }
    } else {
      ready = ''
      if (x !== s.target.x || y !== s.target.y) ready = 'Leve a marca de A até B antes de conferir.'
      tip = 'Conte os passos do seu caminho. Cada passo mede ' + unit + ' metros.'
      talk = {
        step: 'São ' + n + ' passos de ' + unit + ' metros: ' + n + ' × ' + unit + ' = ?',
        slips: [
          [n, n + ' é a quantidade de passos. Cada passo mede ' + unit + ' metros.'],
          [
            n + unit,
            n +
              unit +
              ' é ' +
              n +
              ' + ' +
              unit +
              '. Os metros se repetem a cada passo: multiplique.',
          ],
          [
            (s.target.x + s.target.y) * unit,
            'Esse é o caminho mais curto. O seu deu mais voltas: conte todos os passos.',
          ],
        ],
        done:
          n + ' passos de ' + unit + ' metros: ' + n + ' × ' + unit + ' = ' + expected + ' metros.',
      }
    }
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
        ? 'Norte ↑ · você começou no ' + dir[s.heading]
        : '1 passo = ' + unit + ' metros · ' + n + ' passos',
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
    const n = s.position - 1
    expected = s.start + n * s.step
    if (s.position === D.lab.position) ready = 'Escolha outra posição antes de conferir.'
    tip =
      'O primeiro número já está na posição 1. Quantas vezes você soma até a posição ' +
      s.position +
      '?'
    talk = {
      step:
        'Some ' + s.step + ' por ' + n + ' vezes: ' + s.start + ' + ' + n + ' × ' + s.step + ' = ?',
      slips: [
        [expected + s.step, 'Você somou uma vez a mais. O primeiro número já está na posição 1.'],
        [expected - s.step, 'Você parou uma posição antes.'],
        [s.position, s.position + ' é a posição. A pergunta quer o número que fica nela.'],
      ],
      done:
        'São ' +
        n +
        ' aumentos de ' +
        s.step +
        ': ' +
        s.start +
        ' + ' +
        n +
        ' × ' +
        s.step +
        ' = ' +
        expected +
        '.',
    }
    return panel(
      'Comece em ' + s.start + ' · some ' + s.step,
      flex(
        range(s.position)
          .map(
            (k) =>
              '<span class="term">' + (k === n && !win ? '?' : s.start + s.step * k) + '</span>',
          )
          .join(''),
      ),
      step('position', 'Posição', s.position, 3, 8),
    )
  }
  if (i === 18) {
    const k = Math.min(s.k ?? 0, Math.floor(s.n / 2)),
      loose = s.n - 2 * k,
      left = s.n % 2
    options = ['Par', 'Ímpar']
    expected = options[left]
    ready = loose > 1 ? 'Ainda dá para formar pares. Soltas: ' + loose + ' peças.' : ''
    tip = 'Cada par usa 2 peças. No fim, ficou alguma peça sozinha?'
    talk = {
      step:
        s.n +
        ' peças formaram ' +
        k +
        ' pares. ' +
        (left ? 'Uma peça ficou sem par.' : 'Nenhuma peça ficou sozinha.'),
      slips: [
        ['Par', 'Quando é par, todas as peças têm companheira. Olhe as peças soltas.'],
        ['Ímpar', 'Quando é ímpar, fica uma peça sozinha. Olhe as peças soltas.'],
      ],
      done:
        s.n +
        ' = 2 × ' +
        k +
        (left ? ' + 1. Ficou uma peça sozinha' : '. Nenhuma ficou sozinha') +
        ', então ' +
        s.n +
        ' é ' +
        expected.toLowerCase() +
        '.',
    }
    return panel(
      s.n + ' peças · ' + k + (k === 1 ? ' par' : ' pares'),
      '<div class=pairs>' +
        range(k)
          .map(() => '<span class="pair">' + dots(2) + '</span>')
          .join('') +
        '</div>' +
        flex(dots(loose, 1)),
      step('n', 'Peças', s.n, 4, 36) +
        flex(
          btn('Formar 1 par', 'edit({k:' + (k + 1) + '})', false, loose < 2 ? 'disabled' : '') +
            btn(
              'Formar 5 pares',
              'edit({k:' + (k + 5) + '})',
              false,
              loose < 10 ? 'disabled' : '',
            ) +
            btn('Soltar tudo', 'edit({k:0})', false, k ? '' : 'disabled'),
        ),
    )
  }
  if (i === 19) {
    const n = s.red + s.blue
    expected = s.red / n
    const art = chance(i, 0, s.red, s.blue) + step('red', 'Fichas vermelhas', s.red, 1, 6)
    if (s.red === D.lab.red) ready = 'Mude a quantidade de fichas vermelhas antes de conferir.'
    tip = 'Conte as fichas vermelhas. Depois conte todas as fichas da urna.'
    talk = {
      step:
        'Ao todo são ' + s.red + ' + ' + s.blue + ' fichas. Escreva ' + s.red + ' sobre o total.',
      slips: [
        [
          s.red / s.blue,
          'Você comparou as vermelhas com as amarelas. Embaixo vai o total de fichas.',
        ],
        [s.blue / n, 'Essa é a chance de sair amarela.'],
        [s.red, s.red + ' é a quantidade de vermelhas. A chance compara com o total de fichas.'],
        [1 / n, 'São ' + s.red + ' fichas vermelhas, e não só uma.'],
      ],
      done: 'São ' + s.red + ' vermelhas em ' + n + ' fichas: a chance é ' + parts(s.red, n) + '.',
    }
    return art
  }
  let seed = s.seed,
    out = range(s.trials).map(() => {
      seed = (seed * 16807) % 2147483647
      const n = Math.floor(((seed - 1) / 2147483646) * 36)
      return 2 + (n % 6) + Math.floor(n / 6)
    }),
    hits = out.filter((n) => n === s.sum).length,
    marked = s.pa ?? [],
    total = s.trials
  expected = hits / total
  tip = 'Conte as vezes em que saiu ' + s.sum + '. Compare com todos os lançamentos.'
  if (marked.some((k) => out[k] !== s.sum))
    ready = 'Você marcou uma soma que não é ' + s.sum + '. Desmarque.'
  else if (marked.length !== hits) ready = 'Ainda falta marcar soma ' + s.sum + ' nesta tabela.'
  talk = {
    step:
      'Foram ' + total + ' lançamentos. Conte as marcas e escreva esse número sobre ' + total + '.',
    slips: [
      [hits, hits + ' é quantas vezes saiu. Escreva como fração dos ' + total + ' lançamentos.'],
      [(total - hits) / total, 'Essa é a fração das outras somas.'],
      [hits / (total - hits), 'Embaixo vai o total de lançamentos, contando também os marcados.'],
    ],
    done:
      'A soma ' +
      s.sum +
      ' saiu ' +
      hits +
      ' vezes em ' +
      total +
      ' lançamentos: ' +
      parts(hits, total) +
      '.',
  }
  return panel(
    total + ' lançamentos · marque a soma ' + s.sum,
    grid(total === 36 ? 9 : 6, total === 36 ? 4 : 5, (k) =>
      btn(out[k], "mark('pa'," + k + ')', marked.includes(k)),
    ),
    flex(
      btn('Nova amostra', 'edit({seed:S.seed+1,pa:[]})') +
        (s.seed === D.lab.seed ? '' : btn('Voltar à primeira', 'edit({seed:D.lab.seed,pa:[]})')),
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
