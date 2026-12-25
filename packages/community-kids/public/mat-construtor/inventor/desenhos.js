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
  if (D.fig) return figuras[D.fig.t](D.fig)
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
// ── Desenhos por medida ──
// Desenhos por medida: o caso traz `fig` (o tipo `t` e os números), e a função daquele tipo monta o quadro.
// O que a criança mexe fica em `S` com nomes que começam por `f`. Conta que daria a resposta mostra “?”.
const figNum = (n) => String(+n.toFixed(4)).replace('.', ',').replace('-', '−')
const figDin = (n) => `R$ ${n.toFixed(2).replace('.', ',')}`
const figSvg = (h, fala) => svg(h).replace('aria-hidden="true"', `role="img" aria-label="${fala}"`)
const figRet = (x, y, w, h, cor, borda = 'var(--dark)', r = 4) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${cor}" stroke="${borda}" stroke-width="2"/>`
const figBola = (x, y, r = 8, cor = '#ffc02e') =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${cor}" stroke="#142047" stroke-width="2"/>`
const figPol = (pontos, cor, extra = '') =>
  `<polygon points="${pontos.map((p) => p.join()).join(' ')}" fill="${cor}" stroke="var(--dark)" stroke-width="3" stroke-linejoin="round" ${extra}/>`
const figTxt = (x, y, t, tam = 19, onde = 'middle') =>
  `<text x="${x}" y="${y}" text-anchor="${onde}" style="font-size:${tam}px">${t}</text>`
const figLer = (h) => `<div class="reading">${h}</div>`
const figConta = (n, op) => {
  const k = +op.slice(1)
  return { '+': n + k, '-': n - k, '*': n * k, '/': n / k }[op[0]]
}
const figSinal = (op) =>
  `${{ '+': '+', '-': '−', '*': '×', '/': '÷' }[op[0]]} ${figNum(+op.slice(1))}`
// Reta com números: `de` e `ate` são as pontas; `cada`, de quanto em quanto aparece um número.
function figReta(f) {
  const p = S.fp ?? f.ini ?? f.de,
    passo = f.passo ?? 1,
    x = (n) => 24 + ((n - f.de) * 352) / (f.ate - f.de),
    riscos = range(Math.round((f.ate - f.de) / passo) + 1).map(
      (k) => +(f.de + k * passo).toFixed(6),
    ),
    andou = Math.round((p - (f.ini ?? f.de)) / passo),
    [menos, mais] = f.lados ?? ['←', '→']
  return panel(
    f.cap,
    figSvg(
      line(x(f.de), 105, x(f.ate), 105, 'var(--dark)', 4) +
        riscos
          .map((n) => {
            const cheio = Math.abs(n / f.cada - Math.round(n / f.cada)) < 1e-6
            return (
              line(x(n), cheio ? 93 : 99, x(n), cheio ? 117 : 111, 'var(--dark)', 2) +
              (cheio ? figTxt(x(n), 141, figNum(n), f.letra ?? 18) : '')
            )
          })
          .join('') +
        (f.ini == null || p === f.ini
          ? ''
          : `<path d="M${x(f.ini)} 84Q${(x(f.ini) + x(p)) / 2} 30 ${x(p)} 84" fill="none" stroke="var(--berry)" stroke-width="4" stroke-dasharray="7 6"/>`) +
        (f.marcas ?? [])
          .map(([n, t]) => line(x(n), 72, x(n), 105, '#d46312', 4) + figTxt(x(n), 62, t, 18))
          .join('') +
        figBola(x(p), 105, 10),
      f.fala ?? f.cap,
    ),
    flex(
      btn(menos, `edit({fp:${+(p - passo).toFixed(6)}})`, false, p <= f.de ? 'disabled' : '') +
        btn(mais, `edit({fp:${+(p + passo).toFixed(6)}})`, false, p >= f.ate ? 'disabled' : '') +
        btn('Voltar ao começo', 'edit({fp:{}})'),
    ) +
      figLer(
        andou
          ? `Andou ${Math.abs(andou)} ${Math.abs(andou) === 1 ? 'passo' : 'passos'} ${andou > 0 ? (f.para?.[1] ?? 'para a direita') : (f.para?.[0] ?? 'para a esquerda')}${f.vale ? ` · ${f.vale}` : ''}`
          : (f.vale ?? 'A bolinha está no começo.'),
      ),
  )
}
// Gráfico de colunas. Tocar num nome leva a altura até a escala. `livre` é a coluna que a criança levanta.
function figColunas(f) {
  const y = (v) => 152 - (v * 136) / f.ate,
    larg = 340 / f.val.length,
    x = (k) => 44 + larg * k,
    val = f.val.map((v, k) => (k === f.livre ? (S.fv ?? 0) : v)),
    alvo = S.fa ?? -1,
    linha = f.media ?? (f.nivel ? (S.fn ?? Math.min(...f.val)) : null),
    passa = sum(val.map((v) => Math.max(0, v - (linha ?? 0)))),
    falta = sum(val.map((v) => Math.max(0, (linha ?? 0) - v)))
  return panel(
    f.cap,
    figSvg(
      range(Math.floor(f.ate / f.esc) + 1)
        .map(
          (k) =>
            line(44, y(k * f.esc), 390, y(k * f.esc), '#c6d2ea', 1.5) +
            figTxt(36, y(k * f.esc) + 6, figNum(k * f.esc), 16, 'end'),
        )
        .join('') +
        val
          .map(
            (v, k) =>
              figRet(
                x(k) + larg * 0.18,
                y(v),
                larg * 0.64,
                152 - y(v),
                k === alvo ? 'var(--berry)' : k === f.livre ? '#ffc02e' : 'var(--edge)',
              ) + figTxt(x(k) + larg / 2, 174, f.rot[k], f.letra ?? 16),
          )
          .join('') +
        (alvo >= 0
          ? line(44, y(val[alvo]), x(alvo) + larg * 0.82, y(val[alvo]), '#d46312', 3)
          : '') +
        (linha == null ? '' : line(44, y(linha), 390, y(linha), '#087d54', 4)),
      `${f.cap}: ${f.val.map((v, k) => `${f.rot[k]} ${v == null || k === f.livre ? 'sem valor' : figNum(v)}`).join(', ')}`,
    ),
    (f.toca === false
      ? ''
      : flex(
          f.rot.map((r, k) => btn(r, `edit({fa:${alvo === k ? -1 : k}})`, alvo === k)).join(''),
        )) +
      (f.nivel ? step('fn', 'Altura igual', linha, 0, f.ate) : '') +
      (f.livre == null ? '' : step('fv', f.rot[f.livre], val[f.livre], 0, f.ate, f.salto ?? 1)) +
      (linha == null
        ? ''
        : figLer(
            f.soma
              ? S.fv
                ? `Soma: ${sum(val)}`
                : `Levante a ${f.rot[f.livre]} coluna.`
              : `Passa da linha: ${passa} · Falta para a linha: ${falta}${passa === falta && passa ? ' ✓' : ''}`,
          )),
  )
}
// Tabela de pistas: cada botão passa por vazio, ✗ (não pode) e ✓ (é este).
function figPistas(f) {
  const m = S.fp ?? {}
  return panel(
    f.cap,
    f.nomes
      .map((nome, i) =>
        flex(
          `<b>${nome}</b>` +
            f.cols
              .map((c, j) => {
                const k = `${i}-${j}`,
                  v = m[k] ?? 0
                return btn(
                  `${c}${['', ' ✗', ' ✓'][v]}`,
                  `edit({fp:{...S.fp,'${k}':${(v + 1) % 3}}})`,
                  v === 2,
                  `aria-label="${nome}, ${c}: ${(f.marcas ?? ['sem marca', 'não pode', 'é este'])[v]}"`,
                )
              })
              .join(''),
        ),
      )
      .join(''),
    flex(btn('Limpar', 'edit({fp:{}})')) +
      figLer(f.nota ?? 'Toque uma vez para ✗ (não pode) e outra para ✓ (é este).'),
  )
}
// Diagrama de 2 ou 3 grupos. `val` traz o que se sabe; `mexe`, as partes que a criança testa; `somas`, a conferência.
function figVenn(f) {
  const tres = f.nomes.length === 3,
    c = tres
      ? [
          [160, 68],
          [240, 68],
          [200, 124],
        ]
      : [
          [155, 92],
          [245, 92],
        ],
    r = tres ? 58 : 76,
    onde = tres
      ? {
          a: [128, 56],
          b: [272, 56],
          c: [200, 163],
          ab: [200, 48],
          ac: [160, 112],
          bc: [240, 112],
          abc: [200, 90],
          fora: [372, 180],
        }
      : { a: [116, 98], b: [284, 98], ab: [200, 98], fora: [372, 180] },
    cor = ['#1b5cf3', '#ffc02e', '#087d54'],
    val = (k) => S.fr?.[k] ?? f.mexe?.find((m) => m[0] === k)?.[2] ?? f.val[k],
    mostra = (k) => val(k) ?? ((win && f.certo?.[k]) || '?')
  return panel(
    f.cap,
    figSvg(
      figRet(4, 4, 392, 182, 'none', 'var(--edge)', 12) +
        c
          .map(
            ([x, y], k) =>
              `<circle cx="${x}" cy="${y}" r="${r}" fill="${cor[k]}" fill-opacity=".22" stroke="${cor[k]}" stroke-width="3"/>`,
          )
          .join('') +
        [
          figTxt(tres ? 98 : 74, 24, f.nomes[0], 16, 'end'),
          figTxt(
            tres ? 302 : Math.min(326, 390 - 9.5 * f.nomes[1].length),
            24,
            f.nomes[1],
            16,
            'start',
          ),
          tres ? figTxt(262, 172, f.nomes[2], 16, 'start') : '',
        ].join('') +
        Object.keys(onde)
          .filter((k) => k !== 'fora' || 'fora' in f.val || val('fora') != null)
          .map((k) => figTxt(...onde[k], mostra(k), 21))
          .join(''),
      `Grupos: ${f.nomes.join(', ')}. ${Object.entries(f.val)
        .map(([k, v]) => `${figParte(k, f.nomes)}: ${v ?? 'não se sabe'}`)
        .join('; ')}`,
    ),
    (f.mexe ?? [])
      .map(([k, nome, , max]) => {
        const v = val(k)
        return flex(
          btn(
            '−',
            `edit({fr:{...S.fr,${k}:${v - 1}}})`,
            false,
            `${v <= 0 ? 'disabled ' : ''}aria-label="Diminuir ${nome}"`,
          ) +
            `<b>${nome} ${v}</b>` +
            btn(
              '+',
              `edit({fr:{...S.fr,${k}:${v + 1}}})`,
              false,
              `${v >= max ? 'disabled ' : ''}aria-label="Aumentar ${nome}"`,
            ),
        )
      })
      .join('') +
      (f.somas ?? [])
        .map(([nome, partes, pede]) => {
          const s = sum(partes.map(val))
          return figLer(
            `${nome}: ${partes.map(mostra).join(' + ')} = ${pede == null ? (win ? s : '?') : `${s} ${s === pede ? '✓' : `(precisa dar ${pede})`}`}`,
          )
        })
        .join(''),
  )
}
const figParte = (k, nomes) =>
  k === 'fora'
    ? 'fora dos círculos'
    : `${k.length === nomes.length ? 'em todos' : `só em ${[...k].map((l) => nomes['abc'.indexOf(l)]).join(' e ')}`}`
// Completar um valor com cédulas e moedas, do preço até o que foi pago.
function figTroco(f) {
  const pos = S.fs ?? [],
    agora = f.de + sum(pos)
  return panel(
    f.cap,
    (f.itens
      ? flex(
          f.itens
            .map(
              ([n, v]) => `<span class="pair" style="padding:6px 12px">${n} · ${figDin(v)}</span>`,
            )
            .join(''),
        )
      : '') +
      big(`${f.itens && !pos.length ? 'Some a compra' : figDin(agora)} → ${figDin(f.ate)}`) +
      figLer(
        pos.length
          ? `Você juntou: ${pos.map(figDin).join(' + ')}`
          : (f.convite ?? 'Junte cédulas e moedas até chegar ao que foi pago.'),
      ),
    flex(
      f.pecas
        .map((p) =>
          btn(
            figDin(p),
            `edit({fs:[...(S.fs||[]),${p}]})`,
            false,
            agora + p > f.ate + 1e-9 ? 'disabled' : '',
          ),
        )
        .join('') +
        btn('Desfazer', 'edit({fs:S.fs?.slice(0,-1)})', false, pos.length ? '' : 'disabled'),
    ) + (Math.abs(agora - f.ate) < 1e-9 ? figLer('✓ Chegou. Some o que você juntou.') : ''),
  )
}
// Quantas vezes cabe: k × `cada`, comparado com `tem`.
function figVezes(f) {
  const k = S.fk ?? 1,
    mostra = f.din ? figDin : (n) => `${figNum(n)}${f.unid ?? ''}`,
    t = +(k * f.cada + (f.mais ?? 0)).toFixed(6)
  return panel(
    f.cap,
    big(`${k} × ${mostra(f.cada)}${f.mais ? ` + ${mostra(f.mais)}` : ''} = ${mostra(t)}`) +
      `<div class="meter"><div style="width:${Math.min(100, (100 * t) / f.tem)}%"></div></div>` +
      figLer(
        `${f.nomeTem ?? 'Você tem'} ${mostra(f.tem)} · ${t > f.tem ? 'Passou.' : t === f.tem ? 'Deu certinho.' : 'Ainda cabe.'}`,
      ),
    step('fk', f.nome, k, 0, f.max),
  )
}
// Tabela de razão: as duas quantidades crescem juntas. `ks` são as linhas; `alvo`, a linha da pergunta.
function figRazao(f) {
  const n = S.fu ?? 1,
    ks = f.ks ?? range(f.max).map((k) => k + 1),
    esconde = (k, j) => !win && k === f.alvo && j === (f.pede ?? 1)
  return panel(
    f.cap,
    figSvg(
      [null, ...ks.slice(0, n)]
        .map((k, r) =>
          [0, 1]
            .map((j) => {
              const h = Math.min(36, 184 / (ks.length + 1))
              return (
                figRet(
                  30 + 170 * j,
                  4 + h * r,
                  170,
                  h,
                  r ? 'white' : 'var(--ground)',
                  'var(--edge)',
                  0,
                ) +
                figTxt(
                  115 + 170 * j,
                  4 + h * (r + 0.5) + 6,
                  r
                    ? esconde(k, j)
                      ? '?'
                      : figNum([f.a, f.b][j] * k) + (f.unid?.[j] ?? '')
                    : f.nomes[j],
                  18,
                )
              )
            })
            .join(''),
        )
        .join(''),
      `${f.nomes[0]} ${f.a}, ${f.nomes[1]} ${f.b}`,
    ),
    step('fu', 'Linhas', n, 1, ks.length),
  )
}
// O trabalho todo é sempre o mesmo: um retângulo de `total` quadradinhos com uma fileira para cada um que trabalha.
function figInversa(f) {
  const i = S.fi ?? f.ini ?? 0,
    k = f.ks[i],
    h = f.total / k,
    q = Math.min(360 / h, 150 / k, 34),
    x = 200 - (h * q) / 2,
    y = 92 - (k * q) / 2
  return panel(
    f.cap,
    figSvg(
      range(f.total)
        .map((c) =>
          figRet(x + (c % h) * q, y + Math.floor(c / h) * q, q, q, 'var(--edge)', 'white', 3),
        )
        .join(''),
      `${k} fileiras, com ${f.total} quadradinhos ao todo`,
    ) +
      big(
        `${k} ${f.nomes[0]} × ${k === f.alvo && !win ? '?' : figNum(h)} ${f.nomes[1]} = ${f.total}`,
      ),
    flex(
      btn(
        '−',
        `edit({fi:${i - 1}})`,
        false,
        `${i ? '' : 'disabled '}aria-label="Menos ${f.nomes[0]}"`,
      ) +
        `<b>${k} ${f.nomes[0]}</b>` +
        btn(
          '+',
          `edit({fi:${i + 1}})`,
          false,
          `${i < f.ks.length - 1 ? '' : 'disabled '}aria-label="Mais ${f.nomes[0]}"`,
        ),
    ) + figLer(f.nota ?? 'O total de quadradinhos não muda.'),
  )
}
// Um algarismo escondido: some os algarismos e veja o que sobra na divisão.
function figAlgarismo(f) {
  const d = S.fd ?? 0,
    n = f.molde.replace('□', d),
    s = sum([...n].map(Number))
  return panel(
    f.cap,
    big([...f.molde].map((c) => (c === '□' ? `[${d}]` : c)).join(' ')) +
      figLer(`Soma dos algarismos: ${[...n].join(' + ')} = ${s}`) +
      flex(
        f.div
          .map(
            (q) =>
              `<span class="pair" style="padding:6px 12px">${s} ÷ ${q}: ${s % q ? `sobra ${s % q}` : 'não sobra'}</span>`,
          )
          .join(''),
      ),
    [0, 5]
      .map((z) =>
        flex(
          range(5)
            .map((k) => btn(z + k, `edit({fd:${z + k}})`, z + k === d))
            .join(''),
        ),
      )
      .join(''),
  )
}
// Cartões de algarismos para formar um número.
function figCartas(f) {
  const seq = S.fc ?? [],
    casas = f.casas ?? f.cartas.length
  return panel(
    f.cap,
    big(
      range(casas)
        .map((k) => (seq[k] == null ? '□' : f.cartas[seq[k]]))
        .join('  '),
    ) +
      flex(
        f.cartas
          .map((c, k) =>
            btn(
              c,
              `edit({fc:[...(S.fc||[]),${k}]})`,
              false,
              seq.includes(k) || seq.length >= casas ? 'disabled' : '',
            ),
          )
          .join(''),
      ),
    flex(
      btn('Desfazer', 'edit({fc:S.fc?.slice(0,-1)})', false, seq.length ? '' : 'disabled') +
        (f.usa === false
          ? ''
          : btn(
              'Usar número',
              `ans='${seq.map((k) => f.cartas[k]).join('')}';edit({})`,
              false,
              seq.length === casas ? '' : 'disabled',
            )),
    ),
  )
}
// Figura na malha. `lados` = medidas da malha; `pol` = [pontos, cor]; `cotas` = [x, y, texto]; `outra` = como fica depois do botão.
function figFigura(f) {
  const v = S.fo && f.outra ? { ...f, ...f.outra } : f,
    [w, h] = f.lados,
    q = Math.min(372 / w, 172 / h),
    x = (n) => 200 + (n - w / 2) * q,
    y = (n) => 95 - (n - h / 2) * q
  return panel(
    v.cap,
    figSvg(
      (f.malha === false
        ? ''
        : range(w + 1)
            .map((k) => line(x(k), y(0), x(k), y(h), '#dae4f9', 1.5))
            .join('') +
          range(h + 1)
            .map((k) => line(x(0), y(k), x(w), y(k), '#dae4f9', 1.5))
            .join('')) +
        v.pol
          .map(([p, cor = 'var(--ground)']) =>
            figPol(
              p.map(([a, b]) => [x(a), y(b)]),
              cor,
            ),
          )
          .join('') +
        (v.riscos ?? [])
          .map(
            ([a, b, c, d]) =>
              `<path d="M${x(a)} ${y(b)}L${x(c)} ${y(d)}" stroke="#d46312" stroke-width="3" stroke-dasharray="7 5" fill="none"/>`,
          )
          .join('') +
        (v.cotas ?? [])
          .map(([a, b, t]) =>
            figTxt(x(a), y(b) + 6, t === '?' && win && f.certo ? f.certo : t, f.letra ?? 18),
          )
          .join(''),
      f.fala ?? f.cap,
    ),
    (f.outra ? btn(S.fo ? f.botao[1] : f.botao[0], 'edit({fo:!S.fo})', !!S.fo) : '') +
      (v.nota ? figLer(v.nota) : ''),
  )
}
// A volta da roda aberta em linha reta, medida com o diâmetro dela.
function figRoda(f) {
  const k = S.fk ?? 0,
    d = 104,
    n = f.voltas ?? 1
  return panel(
    f.cap,
    figSvg(
      `<circle cx="200" cy="56" r="46" fill="var(--ground)" stroke="var(--berry)" stroke-width="6"/>` +
        line(154, 56, 246, 56, '#d46312', 5) +
        figTxt(200, 46, `${f.d} ${f.unid}`, 18) +
        line(36, 130, 36 + 3.14 * d, 130, 'var(--berry)', 7) +
        range(k)
          .map(
            (j) =>
              figRet(36 + d * j, 142, d, 22, '#ffc02e') +
              figTxt(36 + d * (j + 0.5), 159, f.mede ? `${f.d}` : j + 1, 16),
          )
          .join(''),
      `Roda com ${f.d} ${f.unid} de diâmetro. Embaixo, a volta dela aberta em linha reta.`,
    ),
    step('fk', 'Diâmetros', k, 0, 3) +
      figLer(
        k < 3
          ? 'Ponha diâmetros embaixo da volta aberta.'
          : `Cabem 3 e ainda falta um pedacinho.${n > 1 ? ` São ${n} voltas.` : ''}`,
      ),
  )
}
// Duas retas paralelas e uma que corta as duas. `dado` e `pede` = [reta 0|1, canto 0..3 a partir da direita].
function figParalelas(f) {
  const rad = (f.ang * Math.PI) / 180,
    dx = 45 / Math.tan(rad),
    c = [
      [200 + dx, 50],
      [200 - dx, 140],
    ],
    abre = [
      [0, f.ang],
      [f.ang, 180],
      [180, 180 + f.ang],
      [180 + f.ang, 360],
    ],
    fatia = ([reta, canto], cor) => {
      const [x, y] = c[reta],
        [a, b] = abre[canto].map((g) => (g * Math.PI) / 180)
      return `<path d="M${x} ${y}L${x + 30 * Math.cos(a)} ${y - 30 * Math.sin(a)}A30 30 0 0 0 ${x + 30 * Math.cos(b)} ${y - 30 * Math.sin(b)}Z" fill="${cor}" stroke="#142047" stroke-width="2"/>`
    },
    nome = ([reta, canto], t) => {
      const [x, y] = c[reta],
        m = ((abre[canto][0] + abre[canto][1]) / 2 / 180) * Math.PI
      return figTxt(x + 54 * Math.cos(m), y - 39 * Math.sin(m) + 7, t, 20)
    },
    medida = ([, canto]) => (canto % 2 ? 180 - f.ang : f.ang),
    copia = [1 - f.dado[0], f.dado[1]]
  return panel(
    f.cap,
    figSvg(
      line(20, 50, 380, 50, 'var(--dark)', 4) +
        line(20, 140, 380, 140, 'var(--dark)', 4) +
        line(200 + (dx / 45) * 84, 11, 200 - (dx / 45) * 84, 179, 'var(--berry)', 4) +
        fatia(f.dado, '#ffc02e') +
        fatia(f.pede, '#a9c4ff') +
        (S.ft ? fatia(copia, '#ffe39a') : '') +
        nome(f.dado, `${medida(f.dado)}°`) +
        nome(f.pede, win ? `${medida(f.pede)}°` : '?') +
        (S.ft && copia.join() !== f.pede.join() ? nome(copia, `${medida(f.dado)}°`) : ''),
      `Duas retas paralelas cortadas por outra. Um ângulo mede ${medida(f.dado)} graus, e outro está com interrogação.`,
    ),
    btn(
      S.ft ? 'Tirar a cópia' : 'Copiar o ângulo amarelo na outra reta',
      'edit({ft:!S.ft})',
      !!S.ft,
    ),
  )
}
// Prisma ou pirâmide de `base` lados. Os botões pintam uma coisa por vez.
function figSolido(f) {
  const n = f.base,
    e = (cy, k) => {
      const a = (2 * Math.PI * (k + 0.5)) / n + (n % 2 ? Math.PI / 2 - Math.PI / n : 0.26)
      return [200 + 92 * Math.cos(a), cy + 27 * Math.sin(a)]
    },
    baixo = range(n).map((k) => e(146, k)),
    cima = f.piramide ? [[200, 22]] : range(n).map((k) => e(44, k)),
    v = S.fs ?? 0,
    arestas = [
      ...baixo.map((p, k) => [p, baixo[(k + 1) % n]]),
      ...(f.piramide ? [] : cima.map((p, k) => [p, cima[(k + 1) % n]])),
      ...baixo.map((p, k) => [p, cima[k] ?? cima[0]]),
    ],
    faces = [
      baixo,
      ...baixo.map((p, k) => [
        p,
        baixo[(k + 1) % n],
        ...(f.piramide ? [cima[0]] : [cima[(k + 1) % n], cima[k]]),
      ]),
      ...(f.piramide ? [] : [cima]),
    ]
  return panel(
    f.cap,
    figSvg(
      faces
        .map(
          (p, k) =>
            `<polygon points="${p.map((a) => a.join()).join(' ')}" fill="${v === 1 ? ['#a9c4ff', '#ffc02e', '#8fd0b5'][k % 3] : 'var(--ground)'}" fill-opacity="${v === 1 ? 0.5 : 0.35}"/>`,
        )
        .join('') +
        arestas
          .map(([a, b]) =>
            line(...a, ...b, v === 3 ? 'var(--berry)' : 'var(--dark)', v === 3 ? 6 : 2),
          )
          .join('') +
        (v === 2 ? [...baixo, ...cima].map((p) => figBola(...p, 7)).join('') : ''),
      `${f.piramide ? 'Pirâmide' : 'Prisma'} com base de ${n} lados`,
    ),
    flex(
      ['Faces', 'Vértices', 'Arestas']
        .map((t, k) => btn(t, `edit({fs:${v === k + 1 ? 0 : k + 1}})`, v === k + 1))
        .join(''),
    ) +
      figLer(
        [
          'Pinte uma coisa de cada vez.',
          'Faces são as partes planas.',
          'Vértices são as pontas.',
          'Arestas são as linhas onde duas faces se encontram.',
        ][v],
      ),
  )
}
// Cubo aberto. `casas` = [coluna, linha, texto]; tocar marca até duas faces.
function figRede(f) {
  const w = Math.max(...f.casas.map((c) => c[0])) + 1,
    h = Math.max(...f.casas.map((c) => c[1])) + 1,
    m = S.fm ?? []
  return panel(
    f.cap,
    grid(w, h, (k) => {
      const c = f.casas.findIndex(([x, y]) => x === k % w && y === Math.floor(k / w))
      if (c < 0) return '<span></span>'
      const t = f.casas[c][2]
      return btn(
        t === '?' && win && f.certo ? f.certo : t,
        `edit({fm:${JSON.stringify(m.includes(c) ? m.filter((n) => n !== c) : [...m, c].slice(-2))}})`,
        m.includes(c),
        `aria-label="Face ${t === '?' ? 'com interrogação' : t}"`,
      )
    }),
    figLer(
      f.nota ??
        'Imagine o cubo fechando. Toque em duas faces que ficam uma de frente para a outra.',
    ),
  )
}
// Bloco de cubinhos aberto em camadas; tocar marca um cubinho.
function figCamadas(f) {
  const [w, d, h] = f.lados,
    m = S.fm ?? []
  return panel(
    f.cap,
    blocks(w, d, h) +
      flex(
        range(h)
          .map(
            (z) =>
              `<div class="layer">${h > 1 ? ['Embaixo', ...range(h - 2).map(() => 'No meio'), 'Em cima'][z] : 'Camada'}` +
              grid(w, d, (k) => {
                const n = z * w * d + k
                return btn(
                  '',
                  `mark('fm',${n})`,
                  m.includes(n),
                  `aria-label="Camada ${z + 1}, cubinho ${k + 1}"`,
                )
              }) +
              '</div>',
          )
          .join(''),
      ),
    figLer(f.nota ?? 'Marque os cubinhos que servem e conte camada por camada.'),
  )
}
// Fluxograma com uma pergunta: um caminho para o sim e outro para o não. `voltas` = quantas vezes passa.
function figFluxo(f) {
  const n = S.fe ?? f.de ?? 1,
    sim = (k) => (f.testa === 'par' ? k % 2 === 0 : k > f.testa),
    passa = (k) => figConta(k, sim(k) ? f.sim : f.nao),
    lado = sim(n),
    trilha = range(f.voltas ?? 1).reduce((a) => [...a, passa(a.at(-1))], [n]),
    esconde = n === f.entra && !win,
    seta = (x, y, X, Y, on) => line(x, y, X, Y, on ? '#d46312' : 'var(--dark)', on ? 5 : 3)
  return panel(
    f.cap,
    figSvg(
      figRet(140, 4, 120, 32, '#ffe39a') +
        figTxt(200, 27, `Entra ${n}`) +
        seta(200, 36, 200, 52, false) +
        `<path d="M200 52L290 87L200 122L110 87Z" fill="var(--ground)" stroke="var(--dark)" stroke-width="3"/>` +
        figTxt(200, 93, f.pergunta, 17) +
        seta(110, 87, 66, 132, lado) +
        seta(290, 87, 334, 132, !lado) +
        figTxt(74, 100, 'sim', 17) +
        figTxt(328, 100, 'não', 17) +
        figRet(16, 134, 100, 40, lado ? '#ffc02e' : 'white') +
        figTxt(66, 161, figSinal(f.sim), 21) +
        figRet(284, 134, 100, 40, lado ? 'white' : '#ffc02e') +
        figTxt(334, 161, figSinal(f.nao), 21),
      `Entra um número. ${f.pergunta} Sim: ${figSinal(f.sim)}. Não: ${figSinal(f.nao)}.`,
    ) + big(trilha.map((k, j) => (j && esconde ? '?' : figNum(k))).join(' → ')),
    step('fe', 'Entra', n, 1, f.max ?? 20),
  )
}
// Balança: m × valor + z de um lado, `alvo` do outro.
function figBalanca(f) {
  const v = S.fv ?? 0,
    { m = 1, z = 0, alvo } = f,
    t = m * v + z,
    dy = f.reta ? 0 : Math.sign(t - alvo) * 24,
    esq = `${m === 1 ? '' : `${m} × `}${v}${z ? ` ${z > 0 ? '+' : '−'} ${Math.abs(z)}` : ''}`
  return panel(
    f.cap ?? 'Teste o valor escondido',
    figSvg(
      `<path d="M160 171L200 78L240 171Z" fill="#ffc02e" stroke="#162443" stroke-width="3"/>` +
        line(64, 78 + dy, 336, 78 - dy, '#162443', 5) +
        figBola(200, 78, 7) +
        [
          [65, dy, f.esq ?? 'Lado □'],
          [335, -dy, f.dir ?? alvo],
        ]
          .map(
            ([x, d, r]) =>
              figRet(x - 60, 80 + d, 120, 26, 'var(--edge)', 'var(--edge)', 13) +
              figTxt(x, 64 + d, r),
          )
          .join(''),
      'Balança de dois pratos',
    ) +
      big(
        f.reta
          ? `${f.esq} = ${f.dir ?? alvo}`
          : `${esq} ${t === alvo ? '=' : t > alvo ? '&gt;' : '&lt;'} ${alvo}`,
      ),
    f.reta ? '' : step('fv', f.nome ?? 'Valor', v, 0, f.max ?? 15),
  )
}
// Termos um depois do outro. `mais` soma sempre o mesmo; `vezes` multiplica; `itens` traz a lista pronta.
function figSequencia(f) {
  const u = S.fu ?? Math.min(3, f.pede),
    itens =
      f.itens ??
      range(f.pede + (f.folga ?? 0)).map((k) => (f.vezes ? f.de * f.vezes ** k : f.de + f.mais * k))
  return panel(
    f.cap,
    flex(
      itens
        .slice(0, u)
        .map((n, k) => `<span class="term">${k === f.pede - 1 && !win ? '?' : figNum(n)}</span>`)
        .join(''),
    ),
    step('fu', 'Posição', u, 1, itens.length) + (f.nota ? figLer(f.nota) : ''),
  )
}
// Contas que se repetem na mesma ordem.
function figColar(f) {
  const u = S.fu ?? f.cores.length,
    tinta = {
      azul: ['#1b5cf3', 'white'],
      verde: ['#087d54', 'white'],
      amarela: ['#ffc02e', 'black'],
      laranja: ['#c2410c', 'white'],
      roxa: ['#6b3fd1', 'white'],
    }
  return panel(
    f.cap,
    flex(
      range(u)
        .map((k) => {
          const cor = f.cores[k % f.cores.length],
            [fundo, letra] = tinta[cor] ?? ['white', '#142047']
          return `<span class="bead" style="background:${fundo};color:${letra}">${tinta[cor] ? k + 1 : cor}</span>`
        })
        .join(''),
    ),
    step('fu', 'Contas', u, 1, f.max) +
      figLer(`Um grupo: ${f.cores.join(', ')}. Depois começa de novo.`),
  )
}
// Coisas que se repetem em tempos diferentes: a lista de cada uma até o tempo marcado.
function figPiscas(f) {
  const t = S.ft ?? 0
  return panel(
    f.cap,
    f.ks
      .map((k, j) =>
        flex(
          `<b>${f.nomes[j]}</b>` +
            range(Math.floor(t / k) + 1)
              .map(
                (n) =>
                  `<span class="term" style="color:white;background:${['#1b5cf3', '#087d54', '#c2410c'][j]}">${n * k}</span>`,
              )
              .join(''),
        ),
      )
      .join(''),
    step('ft', f.unid, t, 0, f.max) +
      figLer(
        `Procure o primeiro número, depois do 0, que aparece nas ${f.ks.length < 3 ? 'duas' : 'três'} listas.`,
      ),
  )
}
// Números em ordem para marcar.
function figQuadro(f) {
  return panel(
    f.cap,
    grid(f.cols, Math.ceil((f.ate - f.de + 1) / f.cols), (k) =>
      f.de + k > f.ate
        ? '<span></span>'
        : btn(f.rot?.[k] ?? f.de + k, `mark('fm',${k})`, S.fm?.includes(k)),
    ),
    flex(btn('Limpar', 'edit({fm:[]})')) + figLer(f.nota ?? 'Marque os que servem e conte.'),
  )
}
// Caminhos na malha, só para a direita ou para cima. Os caminhos diferentes ficam guardados com setas.
function figCaminho(f) {
  const [w, h] = f.lados,
    p = S.fc ?? '',
    [a, b] = [[...p].filter((c) => c === 'D').length, [...p].filter((c) => c === 'C').length],
    q = Math.min(300 / w, 130 / h),
    x = (n) => 200 + (n - w / 2) * q,
    y = (n) => 95 - (n - h / 2) * q,
    fim = a === w && b === h,
    seta = (s) => s.replaceAll('D', '→').replaceAll('C', '↑')
  let px = 0,
    py = 0
  const trilha = [...p]
    .map((c) => {
      const de = [x(px), y(py)]
      if (c === 'D') px++
      else py++
      return line(...de, x(px), y(py), 'var(--berry)', 7)
    })
    .join('')
  return panel(
    f.cap,
    figSvg(
      range(w + 1)
        .map((k) => line(x(k), y(0), x(k), y(h), '#b9c8e6', 2))
        .join('') +
        range(h + 1)
          .map((k) => line(x(0), y(k), x(w), y(k), '#b9c8e6', 2))
          .join('') +
        (f.fecha
          ? figRet(x(f.fecha[0]) - 13, y(f.fecha[1]) - 13, 26, 26, '#c2410c') +
            figTxt(x(f.fecha[0]), y(f.fecha[1]) + 7, '×', 22)
          : '') +
        (f.passa ? figBola(x(f.passa[0]), y(f.passa[1]), 11, '#8fd0b5') : '') +
        trilha +
        figBola(x(0), y(0), 9, 'white') +
        figBola(x(w), y(h), 9, '#087d54') +
        figBola(x(px), y(py), 7),
      `Malha com ${w} passos para a direita e ${h} para cima`,
    ) + (S.fg?.length ? figLer(`Guardados: ${S.fg.map(seta).join(' · ')}`) : ''),
    flex(
      btn(
        '→ Direita',
        `edit({fc:'${p}D'})`,
        false,
        a >= w || figBarra(f, a + 1, b) ? 'disabled' : '',
      ) +
        btn(
          '↑ Cima',
          `edit({fc:'${p}C'})`,
          false,
          b >= h || figBarra(f, a, b + 1) ? 'disabled' : '',
        ) +
        btn('Desfazer', `edit({fc:'${p.slice(0, -1)}'})`, false, p ? '' : 'disabled') +
        btn(
          'Guardar',
          `edit({fg:[...(S.fg||[]),'${p}'],fc:''})`,
          false,
          fim && !S.fg?.includes(p) ? '' : 'disabled',
        ),
    ) + (fim && S.fg?.includes(p) ? figLer('Este caminho já está guardado. Tente outro.') : ''),
  )
}
const figBarra = (f, a, b) => f.fecha?.[0] === a && f.fecha?.[1] === b
// Tabela de combinar: linha com coluna. `fora` são os pares que não valem; `soma` escreve a soma dentro.
function figPares(f) {
  const w = f.cols.length,
    m = S.fm ?? []
  return panel(
    f.cap,
    grid(w + 1, f.lins.length + 1, (k) => {
      const i = Math.floor(k / (w + 1)) - 1,
        j = (k % (w + 1)) - 1
      if (i < 0 || j < 0)
        return `<span class="sq">${i < 0 && j < 0 ? '' : i < 0 ? f.cols[j] : f.lins[i]}</span>`
      const n = i * w + j,
        t = f.soma ? +f.lins[i] + +f.cols[j] : ''
      return btn(
        m.includes(n) ? t || '✓' : t,
        `mark('fm',${n})`,
        m.includes(n),
        `aria-label="${f.lins[i]} com ${f.cols[j]}"`,
      )
    }),
    flex(btn('Limpar', 'edit({fm:[]})')) + figLer(f.nota ?? 'Marque os pares que valem e conte.'),
  )
}
// Duas frações em barras do mesmo tamanho, repartidas de novo em `d` partes.
function figBarras(f) {
  const d = S.fd ?? 1,
    linha = ([n, q, nome], k) => {
      const y = 18 + 84 * k,
        cabe = (n * d) / q
      return (
        figRet(20, y, 360, 46, 'white') +
        `<rect x="20" y="${y}" width="${(360 * n) / q}" height="46" rx="4" fill="${k ? '#ffc02e' : 'var(--edge)'}"/>` +
        range(q - 1)
          .map((j) =>
            line(20 + (360 * (j + 1)) / q, y, 20 + (360 * (j + 1)) / q, y + 46, 'var(--dark)', 3),
          )
          .join('') +
        (d > 1
          ? range(d - 1)
              .map((j) =>
                line(
                  20 + (360 * (j + 1)) / d,
                  y + 4,
                  20 + (360 * (j + 1)) / d,
                  y + 42,
                  '#d46312',
                  1.5,
                ),
              )
              .join('')
          : '') +
        figTxt(
          200,
          y + 68,
          `${nome ? `${nome}: ` : ''}${n}/${q}${d > 1 ? (Number.isInteger(cabe) && Number.isInteger(d / q) ? ` = ${cabe}/${d}` : ` não cabe certo em ${d} partes`) : ''}`,
          18,
        )
      )
    }
  return panel(
    f.cap,
    figSvg(
      f.barras.map(linha).join(''),
      f.barras.map(([n, q]) => `${n} de ${q} partes`).join(' e '),
    ),
    step('fd', 'Repartir em', d, 1, f.max) + (f.nota ? figLer(f.nota) : ''),
  )
}
// Uma faixa em partes iguais: a criança testa quanto vale cada uma.
function figFaixa(f) {
  const v = S.fv ?? 0,
    m = S.fm ?? [],
    t = +(v * f.n).toFixed(6),
    u = f.unid ?? ''
  return panel(
    f.cap ?? `Divida em ${f.n} partes iguais`,
    `<div class="measureLine"><span>${f.escondido && !win ? '?' : figNum(f.todo)}${u}</span></div>` +
      `<div class="strip2">${range(f.n)
        .map((k) =>
          btn(
            v ? figNum(v) : '?',
            `mark('fm',${k})`,
            m.includes(k),
            `aria-label="Parte ${k + 1} de ${f.n}" style="flex:1${m.includes(k) ? '' : ';color:inherit'}"`,
          ),
        )
        .join('')}</div>` +
      figLer(
        m.length
          ? `${m.length} de ${f.n} marcadas${v ? ` · ${m.length} × ${figNum(v)}${u}` : ''}`
          : 'Toque nas partes para marcar.',
      ),
    step('fv', 'Cada parte', v, 0, f.max ?? f.todo, f.salto ?? 1) +
      (v && !f.escondido
        ? figLer(
            `${f.n} × ${figNum(v)} = ${figNum(t)}${u} · ${t === f.todo ? '✓ deu o total' : t < f.todo ? 'ainda falta' : 'passou'}`,
          )
        : ''),
  )
}
// Uma fila com uma pessoa contada pelos dois lados.
function figFila(f) {
  const n = S.fn ?? Math.max(f.esq, f.dir),
    outro = n - f.dir
  return panel(
    f.cap,
    flex(
      range(n)
        .map(
          (k) =>
            `<span class="bead${k === f.esq - 1 || k === outro ? ' c1' : ''}">${k === f.esq - 1 && k === outro ? '★' : k === f.esq - 1 ? 'E' : k === outro ? 'D' : ''}</span>`,
        )
        .join(''),
    ) +
      figLer(
        f.esq - 1 === outro
          ? '★ É a mesma pessoa pelos dois lados.'
          : `E: o ${f.esq}º da esquerda. D: o ${f.dir}º da direita.`,
      ),
    step('fn', 'Pessoas na fila', n, Math.max(f.esq, f.dir), f.max) +
      figLer('E e D precisam cair na mesma pessoa.'),
  )
}
// Guardar peças em caixas, uma por toque.
function figGavetas(f) {
  const ar = S.ar ?? Array(f.caixas).fill(0),
    usou = sum(ar)
  return panel(
    f.cap ?? 'Guarde uma peça por toque',
    figLer(
      f.pecas ? `Faltam guardar: ${f.pecas - usou}` : `${f.conta ?? 'Peças guardadas'}: ${usou}`,
    ) +
      flex(
        ar
          .map((x, k) =>
            btn(
              `${f.nomes?.[k] ?? `▣ ${k + 1}`}<br>${x}`,
              `edit({ar:${JSON.stringify(ar.map((y, l) => y + (k === l ? 1 : 0)))}})`,
              x === Math.max(...ar) && x > 0,
              (f.pecas && usou >= f.pecas) || (f.cabe && x >= f.cabe[k]) ? 'disabled' : '',
            ),
          )
          .join(''),
      ),
    flex(btn('Esvaziar', 'edit({ar:null})')) + (f.nota ? figLer(f.nota) : ''),
  )
}
// Tirar grupos iguais de um total.
function figGrupos(f) {
  const v = S.fv ?? 0,
    s = f.a - v * f.b
  return panel(
    f.cap ?? `Faça grupos de ${f.b}`,
    (f.a <= 40
      ? flex(
          range(v)
            .map(() => `<span class="pair">${dots(f.b)}</span>`)
            .join('') + dots(s),
        )
      : `<div class="meter"><div style="width:${(100 * v * f.b) / f.a}%"></div></div>`) +
      big(`${f.a} − ${v} × ${f.b} = ${s < f.b && !win ? '?' : s}`),
    step('fv', 'Grupos', v, 0, Math.floor(f.a / f.b)),
  )
}
// Plano com pontos [x, y, nome]. `liga` une os pontos; `outros` aparecem com o botão. O cursor anda nas quatro direções.
function figPlano(f) {
  const [x0, x1, y0, y1] = f.lim,
    q = Math.min(352 / (x1 - x0), 158 / (y1 - y0)),
    x = (n) => 206 + (n - (x0 + x1) / 2) * q,
    y = (n) => 88 - (n - (y0 + y1) / 2) * q,
    [a, b] = [S.fx ?? f.ini?.[0] ?? 0, S.fy ?? f.ini?.[1] ?? 0],
    pinta = (pts, cor) =>
      (f.liga && pts.length > 1
        ? `<polygon points="${pts.map(([u, v]) => `${x(u)},${y(v)}`).join(' ')}" fill="${cor}" fill-opacity=".25" stroke="${cor}" stroke-width="4"/>`
        : '') +
      pts
        .map(
          ([u, v, t]) =>
            figBola(x(u), y(v), 7, cor) +
            (t ? figTxt(x(u) + (f.liga ? -14 : 14), y(v) - 8, t, 17) : ''),
        )
        .join(''),
    letra = q < 24 ? 14 : 16
  return panel(
    f.cap,
    figSvg(
      range(x1 - x0 + 1)
        .map(
          (k) =>
            line(
              x(x0 + k),
              y(y0),
              x(x0 + k),
              y(y1),
              k + x0 ? '#dae4f9' : 'var(--dark)',
              k + x0 ? 1.5 : 3,
            ) + figTxt(x(x0 + k), y(Math.max(y0, y0 < 0 ? 0 : y0)) + 16, figNum(x0 + k), letra),
        )
        .join('') +
        range(y1 - y0 + 1)
          .map(
            (k) =>
              line(
                x(x0),
                y(y0 + k),
                x(x1),
                y(y0 + k),
                k + y0 ? '#dae4f9' : 'var(--dark)',
                k + y0 ? 1.5 : 3,
              ) +
              (k + y0 || y0 >= 0
                ? figTxt(
                    x(Math.max(x0, x0 < 0 ? 0 : x0)) - 10,
                    y(y0 + k) + 6,
                    k + y0 || x0 >= 0 ? figNum(y0 + k) : '',
                    letra,
                    'end',
                  )
                : ''),
          )
          .join('') +
        (f.eixo == null
          ? ''
          : `<path d="M${x(f.eixo)} ${y(y0)}V${y(y1)}" stroke="#d46312" stroke-width="4" stroke-dasharray="8 6"/>`) +
        pinta(f.pts, '#1b5cf3') +
        (S.fo ? pinta(f.outros, '#d46312') : '') +
        figBola(x(a), y(b), 9),
      `Plano com os pontos ${f.pts.map(([u, v, t]) => `${t ?? ''} (${figNum(u)}, ${figNum(v)})`).join(', ')}`,
    ) + big(`(${figNum(a)}, ${figNum(b)})`),
    flex(
      [
        ['←', a - 1, b, a > x0],
        ['→', a + 1, b, a < x1],
        ['↓', a, b - 1, b > y0],
        ['↑', a, b + 1, b < y1],
      ]
        .map(([t, u, v, pode]) =>
          btn(
            t,
            `edit({fx:${u},fy:${v}})`,
            false,
            `${pode ? '' : 'disabled '}aria-label="Andar para ${{ '←': 'a esquerda', '→': 'a direita', '↓': 'baixo', '↑': 'cima' }[t]}"`,
          ),
        )
        .join('') + (f.outros ? btn(S.fo ? 'Esconder' : f.botao, 'edit({fo:!S.fo})', !!S.fo) : ''),
    ),
  )
}
// Entrada, contas em ordem e saída.
function figMaquina(f) {
  const n = S.fe ?? f.ini ?? 1,
    passos = f.ops.reduce((a, op) => [...a, figConta(a.at(-1), op)], [n]),
    fim = passos.at(-1)
  return panel(
    f.cap ?? 'Entra um número, sai outro',
    flex(
      passos
        .map(
          (v, k) =>
            `${k ? `<span class="pair" style="padding:6px 12px">${f.rot?.[k - 1] ?? figSinal(f.ops[k - 1])}</span>` : ''}<span class="term" style="width:auto;min-width:46px;padding:0 6px">${k && n === f.entra && !win ? '?' : figNum(v)}</span>`,
        )
        .join(''),
    ) +
      (f.sai == null
        ? ''
        : figLer(
            `Precisa sair ${f.sai}. ${fim === f.sai ? '✓ Saiu.' : fim < f.sai ? 'Saiu menos.' : 'Saiu mais.'}`,
          )),
    step('fe', 'Entra', n, f.min ?? 0, f.max ?? 20, f.salto ?? 1),
  )
}
// Relógio com ponteiros; o passo pinta espaços de uma hora a partir do 12.
function figRelogio(f) {
  const k = S.fs ?? 0,
    p = (a, r) => [200 + r * Math.sin((a * Math.PI) / 180), 95 - r * Math.cos((a * Math.PI) / 180)]
  return panel(
    f.cap,
    figSvg(
      `<circle cx="200" cy="95" r="88" fill="white" stroke="var(--dark)" stroke-width="4"/>` +
        range(k)
          .map(
            (j) =>
              `<path d="M200 95L${p(j * 30, 64)}A64 64 0 0 1 ${p(j * 30 + 30, 64)}Z" fill="#ffe39a" stroke="#d46312" stroke-width="2"/>`,
          )
          .join('') +
        range(12)
          .map((j) => figTxt(p(j * 30 + 30, 74)[0], p(j * 30 + 30, 74)[1] + 6, j + 1, 17))
          .join('') +
        line(200, 95, ...p(f.m * 6, 58), 'var(--berry)', 5) +
        line(200, 95, ...p(((f.h % 12) + f.m / 60) * 30, 40), '#142047', 8) +
        figBola(200, 95, 6),
      `Relógio marcando ${f.h} horas${f.m ? ` e ${f.m} minutos` : ''}`,
    ),
    step('fs', 'Espaços pintados', k, 0, 12) + figLer('A volta toda tem 360° e 12 espaços iguais.'),
  )
}
// Torres de cubos. `alt` = alturas, a primeira linha é a da frente. `esconde` = vista que a pergunta pede.
function figVista(f) {
  const { alt } = f,
    w = alt[0].length,
    d = alt.length,
    v = S.ff ?? 0,
    frente = range(w).map((x) => Math.max(...alt.map((l) => l[x]))),
    lado = alt.map((l) => Math.max(...l)).toReversed(),
    torre = (hs) => {
      const m = Math.max(...hs),
        q = Math.min(40, 170 / m)
      return svg(
        hs
          .map((h, x) =>
            range(h)
              .map((z) =>
                figRet(200 + (x - hs.length / 2) * q, 180 - (z + 1) * q, q, q, 'var(--edge)'),
              )
              .join(''),
          )
          .join(''),
      )
    },
    nomes = ['Inteira', 'De frente', 'De lado', 'De cima']
  return panel(
    f.cap,
    v && nomes[v] === f.esconde && !win
      ? big('?') + figLer('Esta é a vista da pergunta. Imagine antes de conferir.')
      : v === 1
        ? torre(frente)
        : v === 2
          ? torre(lado)
          : v === 3
            ? grid(w, d, (k) => {
                const h = alt[d - 1 - Math.floor(k / w)][k % w]
                return h
                  ? `<span class="sq fill" style="color:white">${f.numeros ? h : ''}</span>`
                  : '<span></span>'
              })
            : figTorres(alt),
    flex(nomes.map((t, k) => btn(t, `edit({ff:${k}})`, v === k)).join('')) +
      (f.nota ? figLer(f.nota) : ''),
  )
}
function figTorres(alt) {
  const w = alt[0].length,
    d = alt.length,
    h = Math.max(...alt.flat()),
    q = Math.min(38, 330 / (w + d), 160 / ((w + d) * 0.46 + h)),
    x0 = 200 - ((w - d) * q) / 2,
    y0 = 14 + q * (h - 1)
  return figSvg(
    // De trás para a frente: a linha 0 é a da frente, então ela é a última a ser desenhada.
    range(d)
      .map((k) => d - 1 - k)
      .map((linha, y) =>
        range(w)
          .map((x) =>
            range(alt[linha][x])
              .map(
                (z) =>
                  `<g transform="translate(${x0 + q * (x - y)} ${y0 + q * (0.46 * (x + y) - z)}) scale(${q})" fill="${z ? 'var(--berry)' : '#218ba6'}" stroke="white" stroke-width=".04"><path d="M0 .92L1 .46V1.46L0 1.92Z"/><path d="M0 .92L-1 .46V1.46L0 1.92Z"/><path fill="#0003" d="M0 .92L1 .46V1.46L0 1.92Z"/><path d="M0 0L1 .46L0 .92L-1 .46Z"/><path fill="#fff4" d="M0 0L1 .46L0 .92L-1 .46Z"/></g>`,
              )
              .join(''),
          )
          .join(''),
      )
      .join(''),
    `Torres de cubos vistas de cima: ${alt.map((l) => l.join(' ')).join(' / ')}`,
  )
}
// Triângulo pelos ângulos da base. `ang` = [esquerda, direita, cima] em graus; `rot` e `lados` escrevem nele; `iguais` põe a marca de lado igual.
function figTriangulo(f) {
  const [a, b] = f.ang.map((g) => Math.tan((g * Math.PI) / 180)),
    ca = 1 / a,
    cb = 1 / b,
    alto = 1 / (ca + cb),
    q = Math.min(300, 140 / alto),
    x0 = 200 - q / 2 + (Math.min(0, ca * alto) + Math.max(0, ca * alto - 1)) * -q * 0.5,
    P = [
      [x0, 164],
      [x0 + q, 164],
      [x0 + ca * alto * q, 164 - alto * q],
    ],
    meio = [(P[0][0] + P[1][0] + P[2][0]) / 3, (P[0][1] + P[1][1] + P[2][1]) / 3],
    m = (p, r) => [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2],
    lados = [m(P[0], P[1]), m(P[1], P[2]), m(P[2], P[0])],
    // quanto o número entra no canto para caber entre os dois lados
    dentro = (k, t) => {
      const g = ((k === 2 ? 180 - f.ang[0] - f.ang[1] : f.ang[k]) * Math.PI) / 360
      return Math.min(
        0.75,
        Math.max(
          0.34,
          (t.length * 6 + 5) / Math.tan(g) / Math.hypot(meio[0] - P[k][0], meio[1] - P[k][1]),
        ),
      )
    },
    fora = ([x, y], k) => [x + (x - meio[0]) * k, y + (y - meio[1]) * k]
  return panel(
    f.cap,
    figSvg(
      figPol(P, 'var(--ground)') +
        (f.iguais ?? []).map((k) => figBola(...lados[k], 5, '#d46312')).join('') +
        (f.rot ?? [])
          .map((t, k) =>
            t
              ? figTxt(
                  P[k][0] + (meio[0] - P[k][0]) * dentro(k, t),
                  P[k][1] + (meio[1] - P[k][1]) * dentro(k, t) + 6,
                  t === '?' && win && f.certo ? f.certo : t,
                  18,
                )
              : '',
          )
          .join('') +
        (f.lados ?? [])
          .map((t, k) =>
            t
              ? figTxt(fora(lados[k], 0.45)[0], Math.min(186, fora(lados[k], 0.3)[1] + 8), t, 18)
              : '',
          )
          .join(''),
      f.fala ?? f.cap,
    ),
    f.nota ? figLer(f.nota) : '',
  )
}
// Casas do número: 10 de uma casa viram 1 da casa ao lado.
function figCasas(f) {
  const n = S.fn ?? f.tem
  return panel(
    f.cap,
    flex(
      n
        .map(
          (v, k) => `<span class="pair" style="padding:8px 14px"><b>${v}</b> ${f.nomes[k]}</span>`,
        )
        .join(''),
    ) +
      figLer(
        n.some((v, k) => k && v > 9)
          ? 'Tem casa com 10 ou mais. Ela precisa de uma troca.'
          : 'Cada casa tem no máximo 9. Leia o número.',
      ),
    flex(
      range(n.length - 1)
        .map((k) =>
          btn(
            `Trocar 10 ${f.nomes[k + 1]} por 1 ${f.um[k]}`,
            `edit({fn:${JSON.stringify(n.map((v, j) => (j === k ? v + 1 : j === k + 1 ? v - 10 : v)))}})`,
            false,
            n[k + 1] > 9 ? '' : 'disabled',
          ),
        )
        .join('') + btn('Voltar', 'edit({fn:null})', false, S.fn ? '' : 'disabled'),
    ),
  )
}
// Conta armada em colunas. `a` e `b` são inteiros; `nomes` vai da maior casa para a menor; `virg` diz quantas casas vêm depois da vírgula.
function figSoma(f) {
  const n = f.nomes.length,
    v = S.fv ?? 0,
    alg = (x, k) => Math.floor(x / 10 ** k) % 10,
    vai = (k) => (k ? Math.floor(((f.a % 10 ** k) + (f.b % 10 ** k)) / 10 ** k) : 0)
  return panel(
    f.cap,
    `<div style="display:flex;justify-content:center;align-items:center;gap:6px">${range(n)
      .map((j) => {
        const k = n - 1 - j
        return (
          btn(
            `<small>${f.nomes[j]}</small><br>${alg(f.a, k)}<br>${alg(f.b, k)}`,
            `edit({fv:${k}})`,
            v === k,
            'style="padding:6px 8px;min-width:0"',
          ) + (k && k === f.virg ? '<b>,</b>' : '')
        )
      })
      .join('')}</div>` +
      big(
        `${alg(f.a, v)} + ${alg(f.b, v)}${vai(v) ? ' + 1' : ''} = ${alg(f.a, v) + alg(f.b, v) + vai(v)}`,
      ),
    figLer(
      vai(v + 1)
        ? 'Deu 10 ou mais: fica o último algarismo, e 1 vai para a coluna ao lado.'
        : 'Não precisa de troca nesta coluna.',
    ),
  )
}
// Cartões com valor: tocar soma o valor à lista.
function figCartoes(f) {
  const m = S.fm ?? []
  return panel(
    f.cap,
    flex(f.itens.map(([t], k) => btn(t, `mark('fm',${k})`, m.includes(k))).join('')) +
      figLer(
        m.length
          ? m
              .toSorted((a, b) => a - b)
              .map((k) => (f.din ? figDin : figNum)(f.itens[k][1]))
              .join(' + ')
          : 'Toque nos cartões que quer juntar.',
      ),
    f.nota ? figLer(f.nota) : '',
  )
}
// Dois tamanhos de pacote: quantos de cada um. O preço da resposta não aparece antes da hora.
function figPacotes(f) {
  const n = f.tipos.map((_, k) => S[`fn${k}`] ?? 0),
    vale = f.pontos ? (v) => `${figNum(v)} pontos` : figDin,
    conta = f.pontos ? figNum : figDin,
    q = sum(f.tipos.map((t, k) => t[1] * n[k])),
    p = sum(f.tipos.map((t, k) => t[2] * n[k]))
  return panel(
    f.cap,
    flex(
      f.tipos
        .map(
          ([nome, , preco]) =>
            `<span class="pair" style="padding:6px 12px">${nome} · ${vale(preco)}</span>`,
        )
        .join(''),
    ) +
      big(`${q} ${f.unid}`) +
      figLer(
        `${n.map((k, j) => `${k} × ${f.tipos[j][2] < 0 ? `(${conta(f.tipos[j][2])})` : conta(f.tipos[j][2])}`).join(' + ')} = ${q === f.pede && !win ? '?' : vale(p)}`,
      ),
    f.tipos.map(([nome], k) => step(`fn${k}`, nome, n[k], 0, f.max)).join(''),
  )
}
// Bandeira de listras: cada toque troca a cor da listra; as diferentes ficam guardadas.
function figListras(f) {
  const cor = { azul: '#1b5cf3', verde: '#087d54', amarela: '#ffc02e', vermelha: '#c2410c' },
    l = S.fl ?? Array(f.n).fill(-1),
    g = S.fg ?? [],
    cheia = l.every((k) => k >= 0),
    igual = l.some((k, j) => j && k >= 0 && k === l[j - 1]),
    nome = l.map((k) => f.cores[k]?.[0].toUpperCase()).join('')
  return panel(
    f.cap,
    figSvg(
      l
        .map((k, j) =>
          figRet(
            110,
            12 + (j * 166) / f.n,
            180,
            166 / f.n,
            k < 0 ? 'white' : cor[f.cores[k]],
            'var(--dark)',
            0,
          ),
        )
        .join(''),
      `Bandeira: ${l.map((k) => f.cores[k] ?? 'sem cor').join(', ')}`,
    ) + (g.length ? figLer(`Guardadas: ${g.join(' · ')}`) : ''),
    flex(
      l
        .map((_, j) =>
          btn(
            `${j + 1}ª listra`,
            `edit({fl:${JSON.stringify(l.map((k, i) => (i === j ? (k + 1) % f.cores.length : k)))}})`,
          ),
        )
        .join('') +
        btn(
          'Guardar',
          `edit({fg:[...(S.fg||[]),'${nome}']})`,
          false,
          cheia && !igual && !g.includes(nome) ? '' : 'disabled',
        ),
    ) +
      figLer(
        igual
          ? 'Duas listras vizinhas têm a mesma cor. Troque uma.'
          : cheia && g.includes(nome)
            ? 'Esta já está guardada.'
            : 'Toque numa listra para trocar a cor.',
      ),
  )
}
// Cartas viradas de duas em duas.
function figVira(f) {
  const m = S.fm ?? [],
    j = S.fj ?? 0,
    par = S.fs
  return panel(
    f.cap,
    flex(
      range(f.n)
        .map((k) =>
          btn(
            m.includes(k) ? '▨' : '★',
            par == null
              ? `edit({fs:${k}})`
              : par === k
                ? 'edit({fs:null})'
                : `mark('fm',${par});mark('fm',${k});edit({fs:null,fj:${j + 1}})`,
            par === k,
            `aria-label="Carta ${k + 1}, ${m.includes(k) ? 'virada para baixo' : 'para cima'}"`,
          ),
        )
        .join(''),
    ) + figLer(`Jogadas: ${j} · Para cima: ${f.n - m.length}`),
    flex(btn('Começar de novo', 'edit({fm:[],fs:null,fj:0})')) +
      figLer(
        par == null
          ? 'Toque em duas cartas para fazer uma jogada.'
          : 'Agora toque na segunda carta.',
      ),
  )
}
// Tabuleiro pintado como o de xadrez, sem as casas de `fora`. Dois toques em casas vizinhas põem um dominó.
function figTabuleiro(f) {
  const [w, h] = f.lados,
    d = S.fd ?? [],
    s = S.fs,
    dono = (k) => d.findIndex((p) => p.includes(k)),
    vizinha = (a, b) =>
      Math.abs(a - b) === w || (Math.abs(a - b) === 1 && Math.floor(a / w) === Math.floor(b / w)),
    tinta = ['#ffc02e', '#8fd0b5', '#a9c4ff', '#f3b48b']
  return panel(
    f.cap,
    grid(w, h, (k) => {
      if (f.fora.includes(k)) return '<span></span>'
      const p = dono(k),
        escura = (Math.floor(k / w) + (k % w)) % 2,
        acao =
          p >= 0
            ? `edit({fd:S.fd.filter((_,j)=>j!==${p}),fs:null})`
            : s != null && vizinha(s, k)
              ? `edit({fd:[...(S.fd||[]),[${s},${k}]],fs:null})`
              : `edit({fs:${k}})`
      return btn(
        p >= 0 ? p + 1 : s === k ? '•' : '',
        acao,
        false,
        `aria-label="Casa ${k + 1}, ${escura ? 'escura' : 'clara'}${p >= 0 ? `, dominó ${p + 1}` : ''}" style="background:${p >= 0 ? tinta[p % 4] : escura ? '#5b6b94' : 'white'};color:${p < 0 && escura ? 'white' : '#142047'}"`,
      )
    }),
    flex(btn('Tirar os dominós', 'edit({fd:[],fs:null})')) +
      figLer('Toque em duas casas vizinhas para pôr um dominó.'),
  )
}
// O mesmo divisor testado em um ou dois números.
function figDivide(f) {
  const d = S.fd ?? f.min ?? 1
  return panel(
    f.cap,
    f.as.map((a) => big(`${a} ÷ ${d}: ${a % d ? `sobra ${a % d}` : 'não sobra ✓'}`)).join(''),
    step('fd', f.nome ?? 'Dividir por', d, f.min ?? 1, f.max) + (f.nota ? figLer(f.nota) : ''),
  )
}
// Dias da semana andando para a frente ou para trás a partir de hoje.
function figSemana(f) {
  const dias = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'],
    k = S.fk ?? 0,
    onde = (((f.hoje + k) % 7) + 7) % 7,
    anda = (n) =>
      btn(
        `${n > 0 ? '+' : '−'} ${Math.abs(n)} ${Math.abs(n) === 1 ? 'dia' : 'dias'}`,
        `edit({fk:${k + n}})`,
        false,
        Math.abs(k + n) > f.max ? 'disabled' : '',
      )
  return panel(
    f.cap,
    `<div class="cal">${dias.map((d, j) => `<span class="sq${j === onde && !(k === f.pede && !win) ? ' fill' : ''}"${j === onde && !(k === f.pede && !win) ? ' style="color:white"' : ''}>${d}</span>`).join('')}</div>` +
      figLer(
        k
          ? `${k > 0 ? 'Daqui a' : 'Há'} ${Math.abs(k)} ${Math.abs(k) === 1 ? 'dia' : 'dias'}${k === f.pede && !win ? ': ?' : ''}`
          : 'Hoje',
      ),
    flex([-7, -1, 1, 7].map(anda).join('')) + figLer('Pulando 7 dias, o dia da semana é o mesmo.'),
  )
}
// Quadrado mágico com casas vazias (null) e a estrela no lugar pedido. Tocar junta casas numa soma.
function figMagico(f) {
  const v = S.fv ?? 0,
    m = S.fm ?? []
  return panel(
    f.cap,
    grid(3, 3, (k) => {
      const c = f.casas[k],
        t = k === f.estrela ? v || '★' : c
      return btn(
        t ?? '',
        `mark('fm',${k})`,
        m.includes(k),
        `aria-label="Casa ${k + 1}: ${t === '★' ? 'estrela' : (t ?? 'vazia')}"`,
      )
    }) +
      big(
        m.length
          ? m
              .toSorted((a, b) => a - b)
              .map((k) => (k === f.estrela ? v || '★' : (f.casas[k] ?? '□')))
              .join(' + ')
          : 'Toque em três casas em fila.',
      ),
    step('fv', '★', v, 0, f.max),
  )
}
// Cerca de tamanho fixo: muda a largura, e o comprimento acompanha. `muro` fecha um dos lados.
function figCerca(f) {
  const max = f.muro ? Math.floor((f.total - 1) / 2) : f.total / 2 - 1,
    w = S.fw ?? 1,
    h = f.muro ? f.total - 2 * w : f.total / 2 - w,
    u = f.unid ?? 'm',
    q = Math.min(300 / (f.muro ? f.total - 2 : f.total / 2 - 1), 130 / max)
  return panel(
    f.cap,
    figSvg(
      figRet(
        200 - (h * q) / 2,
        92 - (w * q) / 2,
        h * q,
        w * q,
        'var(--ground)',
        'var(--berry)',
        0,
      ) +
        (f.muro ? line(30, 92 - (w * q) / 2, 370, 92 - (w * q) / 2, 'var(--dark)', 8) : '') +
        figTxt(200, 92 + (w * q) / 2 + 22, `${h} ${u}`) +
        figTxt(200 - (h * q) / 2 - 26, 98, `${w} ${u}`),
      `Retângulo de ${w} ${u} por ${h} ${u}`,
    ) + big(`Área: ${w} × ${h}`),
    step('fw', 'Largura', w, 1, max) +
      figLer(
        `${f.nome ?? 'Cerca'}: ${w} + ${h} + ${w}${f.muro ? '' : ` + ${h}`} = ${f.total} ${u}`,
      ),
  )
}
// Círculo com o raio; o botão mostra o diâmetro.
function figCirculo(f) {
  return panel(
    f.cap,
    figSvg(
      `<circle cx="200" cy="95" r="86" fill="var(--ground)" stroke="var(--berry)" stroke-width="5"/>` +
        (S.fo
          ? line(114, 95, 286, 95, '#d46312', 6) + figTxt(200, 122, win ? f.certo : '?')
          : line(200, 95, 286, 95, '#d46312', 6)) +
        figTxt(243, 86, f.raio) +
        figBola(200, 95, 6),
      `Círculo com raio de ${f.raio}`,
    ),
    btn(S.fo ? 'Mostrar só o raio' : 'Esticar até o outro lado', 'edit({fo:!S.fo})', !!S.fo),
  )
}
// Pontos à mesma distância do centro: quanto mais pontos, mais a figura aparece.
function figDistancia(f) {
  const n = 4 * 2 ** (S.fn ?? 0),
    p = (k) => [
      200 + 80 * Math.cos((2 * Math.PI * k) / n),
      95 - 80 * Math.sin((2 * Math.PI * k) / n),
    ]
  return panel(
    f.cap,
    figSvg(
      line(200, 95, ...p(0), '#d46312', 3) +
        figTxt(240, 86, f.raio, 17) +
        range(n)
          .map((k) => figBola(...p(k), 5))
          .join('') +
        figBola(200, 95, 6, 'var(--berry)') +
        figTxt(186, 88, 'C', 18),
      `${n} pontos à mesma distância do ponto C`,
    ),
    flex(
      btn('Menos pontos', `edit({fn:${(S.fn ?? 0) - 1}})`, false, S.fn ? '' : 'disabled') +
        btn(
          'Mais pontos',
          `edit({fn:${(S.fn ?? 0) + 1}})`,
          false,
          (S.fn ?? 0) >= 4 ? 'disabled' : '',
        ),
    ) + figLer(`${n} pontos, todos a ${f.raio} de C.`),
  )
}
// Bolas de duas cores. `mexe` deixa pôr mais da primeira cor.
function figUrna(f) {
  const mais = S.fv ?? 0,
    a = f.a + mais,
    m = S.fm ?? []
  return panel(
    f.cap,
    [range(a), range(f.b).map((k) => a + k)]
      .map((cor) =>
        flex(
          cor
            .map((k) =>
              btn(
                k < a ? f.letras[0] : f.letras[1],
                `mark('fm',${k})`,
                m.includes(k),
                `style="border-radius:50%;border:3px solid ${k < a ? 'var(--berry)' : '#ebac27'}" aria-label="Bola ${k < a ? f.nomes[0] : f.nomes[1]}"`,
              ),
            )
            .join(''),
        ),
      )
      .join('') + figLer(`${f.letras[0]} = ${f.nomes[0]} · ${f.letras[1]} = ${f.nomes[1]}`),
    (f.mexe
      ? step('fv', `Pôr mais ${f.plu[0]}`, mais, 0, f.max) +
        figLer(
          a === f.b
            ? 'As duas cores têm a mesma quantidade.'
            : `${a > f.b ? 'Mais' : 'Menos'} ${f.plu[0]} que ${f.plu[1]}.`,
        )
      : '') + (f.nota ? figLer(f.nota) : ''),
  )
}
const figuras = {
  reta: figReta,
  colunas: figColunas,
  pistas: figPistas,
  venn: figVenn,
  troco: figTroco,
  vezes: figVezes,
  razao: figRazao,
  inversa: figInversa,
  algarismo: figAlgarismo,
  cartas: figCartas,
  figura: figFigura,
  roda: figRoda,
  paralelas: figParalelas,
  solido: figSolido,
  rede: figRede,
  camadas: figCamadas,
  fluxo: figFluxo,
  balanca: figBalanca,
  sequencia: figSequencia,
  colar: figColar,
  piscas: figPiscas,
  quadro: figQuadro,
  caminho: figCaminho,
  pares: figPares,
  barras: figBarras,
  faixa: figFaixa,
  fila: figFila,
  gavetas: figGavetas,
  grupos: figGrupos,
  plano: figPlano,
  maquina: figMaquina,
  relogio: figRelogio,
  vista: figVista,
  triangulo: figTriangulo,
  casas: figCasas,
  soma: figSoma,
  cartoes: figCartoes,
  pacotes: figPacotes,
  listras: figListras,
  vira: figVira,
  tabuleiro: figTabuleiro,
  divide: figDivide,
  semana: figSemana,
  magico: figMagico,
  cerca: figCerca,
  circulo: figCirculo,
  distancia: figDistancia,
  urna: figUrna,
}
