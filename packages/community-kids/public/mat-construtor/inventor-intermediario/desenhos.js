function mark(k, j) {
  const a = S[k] || []
  edit({ [k]: a.includes(j) ? a.filter((x) => x !== j) : [...a, j] })
}
function blocks(a, b, h, arr = null) {
  let p = '',
    d = Math.min(35, 318 / (a + b), 157 / ((a + b) * 0.46 + h)),
    x0 = 200 - ((a - b) * d) / 2,
    y0 = 12 + d * (h - 1)
  for (let z = 0; z < h; z++)
    for (let y = 0; y < b; y++)
      for (let x = 0; x < a; x++) {
        const val = arr?.[z * a * b + (S.rot ? a * b - 1 - y * a - x : y * a + x)]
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
    'Observe as duas camadas. Confira o encaixe das duas peças maiores antes de preencher os dois espaços unitários.'
  if (!j)
    return panel(
      'Previsão · quatro peças',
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
  detail = 'As quatro peças cobrem o bloco 3 × 2 × 2 sem buracos nem sobreposições.'
  return panel(
    'Selecione a peça e pinte as camadas',
    flex(
      pieces
        .map((p, k) =>
          btn(
            'P' + (k + 1) + ' · ' + ar.filter((n) => n === k + 1).length + '/' + p.celulas.length,
            'edit({sel:' + (k + 1) + ',piece:null,preview:true})',
            sel === k + 1,
            'style="border-color:' + p.cor + '"',
          ),
        )
        .join(''),
    ) +
      (S.preview || !ar.some(Boolean) ? viewPiece(sel - 1) : blocks(3, 2, 2, ar)) +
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
                  'placeCube(' + m + ')',
                  false,
                  'aria-label="' +
                    (z ? 'Topo' : 'Base') +
                    ', linha ' +
                    (1 + Math.floor(k / 3)) +
                    ', coluna ' +
                    (1 + (k % 3)) +
                    (ar[m] ? ', peça ' + ar[m] : ', vazia') +
                    '" ' +
                    (ar[m] ? 'style="color:white;background:' + pieces[ar[m] - 1].cor + '"' : ''),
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
function compareBlocks() {
  tip = 'Mude a profundidade e observe de frente. Depois, confira de cima.'
  const v = S.face || 0,
    u = S.u || 1
  return panel(
    'Mesmo perfil, volumes diferentes?',
    v === 0 ? blocks(3, u, 2) : grid(3, v === 1 ? 2 : u, () => '<span class="sq fill"></span>'),
    flex(
      ['Perspectiva', 'Frente', 'Topo']
        .map((x, k) => btn(x, 'edit({face:' + k + '})', v === k))
        .join(''),
    ) + step('u', 'Fileiras', u, 1, 3),
  )
}
function bridge() {
  const [q, a, b] = bridges[game],
    k = order(game)
  return (
    '<section class="bridge"><h3>Ponte · teste sua ideia</h3><p>' +
    q +
    '</p><div class="flex">' +
    (k ? [b, a] : [a, b])
      .map((t, j) => btn(t, 'judge(' + j + ')', false, 'aria-pressed="false"'))
      .join('') +
    '</div><p id="why" role="status"></p></section>'
  )
}
const order = (i) => (i * 19 + Math.floor(i / 3) + 1) % 2
function judge(j) {
  const ok = j === order(game),
    t = get('why')
  t.textContent = ok ? 'Isso! ' + bridges[game][3] : 'Reveja sua hipótese. ' + prompts[game]
  t.className = ok ? 'yes' : 'revise'
  document.querySelectorAll('.bridge button').forEach((b, i) => {
    b.setAttribute('aria-pressed', i === j)
  })
  if (ok) {
    book.notes[game].solved = true
    save()
  }
}

function enhance() {
  const board = get('board')
  board.querySelectorAll('button').forEach((b, i) => {
    if (!b.textContent.trim() && !b.ariaLabel) b.setAttribute('aria-label', 'Posição ' + (i + 1))
    if (b.closest('.lattice,.strip2,.cal') || b.classList.contains('on'))
      b.setAttribute('aria-pressed', b.classList.contains('on'))
  })
  const question = get('question'),
    n = all(game).filter(passed).length,
    l = all(game).length
  question.insertAdjacentHTML(
    'beforeend',
    '<div class="track" aria-label="' +
      n +
      ' de ' +
      l +
      ' etapas concluídas">' +
      all(game)
        .map((k) => '<i class="' + (passed(k) ? 'done' : k === id ? 'now' : '') + '"></i>')
        .join('') +
      '</div>',
  )
  if (D.kind === 'justification' && !win && !review)
    get('answer').insertAdjacentHTML(
      'beforeend',
      '<button class="oral" onclick="ans=\'Expliquei em voz alta\';save();verify()">Expliquei em voz alta</button>',
    )
  const input = get('num')
  if (input) {
    const frac = /fração|chance|probabilidade|litro|metros|razão/i.test(D.q) || !!D.lab
    input.placeholder = frac ? 'Número ou fração' : 'Digite sua resposta'
    if (!frac && D.i < 35) input.inputMode = 'decimal'
  }
}

function native() {
  return Object.fromEntries(Object.keys(D.lab).map((k) => [k, S[k]]))
}
function field(k, l, v, min = 0, max = 999, inc = 1) {
  return (
    '<label class="field">' +
    l +
    '<input type="number" min="' +
    min +
    '" max="' +
    max +
    '" step="' +
    inc +
    '" value="' +
    v +
    '" onchange="if(this.value!==\'\'&&this.validity.valid)edit({' +
    k +
    ':Number(this.value)});else this.value=' +
    v +
    '"></label>'
  )
}
const toggleRow = (k, labels, v) =>
  flex(labels.map((l, j) => btn(l, 'edit({' + k + ':' + j + '})', j === v)).join(''))
function paint(k, n) {
  const a = structuredClone(S[k])
  a.painted[n] = !a.painted[n]
  edit({ [k]: a })
}
function lab(i) {
  const s = S,
    l = D.launch,
    flip = D.transfer
  tip = 'Altere uma condição por vez e compare com o teste anterior.'
  if (i <= 46) {
    const measure = (k) => {
      const t = s[k]
      return (
        '<div class="measure" style="width:' +
        (100 * t.whole) / Math.max(s.first.whole, s.second.whole) +
        '%"><b>' +
        (k === 'first' ? 'A' : 'B') +
        ' · ' +
        (i === 43
          ? s.quantity + ' objetos'
          : i === 46
            ? 'parte pintada = ' + s.quantity + ' objetos'
            : t.whole + (i === 44 ? ' L' : ' m')) +
        '</b><div class="strip2 weighted">' +
        t.pieces
          .map((n, j) =>
            btn(
              n,
              "paint('" + k + "'," + j + ')',
              t.painted[j],
              'style="flex:' + n + '" aria-label="Trecho ' + (j + 1) + ', tamanho ' + n + '"',
            ),
          )
          .join('') +
        '</div></div>'
      )
    }
    tip = 'Some os tamanhos pintados. Divida pela soma de todos os tamanhos da mesma faixa.'
    return panel(
      'Toque para pintar ou apagar',
      measure('first') + ([43, 46].includes(i) ? '' : measure('second')),
      'Cada número é o tamanho do trecho.',
    )
  }
  if (i <= 49) {
    const change = i === 49 ? s.percent : s.change
    tip =
      'Transforme a taxa em uma parte de 100. Para voltar ao início, desfaça a última operação primeiro.'
    return panel(
      i === 47 ? 'Valor final' : i === 48 ? 'Valor de partida' : 'Parte conhecida',
      big(s.base) +
        big(
          (i === 49 ? 'corresponde a ' : change > 0 ? '+' : '') +
            change +
            '%' +
            (i === 48 ? ' → ' + s.secondChange + '%' : ''),
        ),
      flex(
        field('base', 'Valor', s.base, 10, 2000) +
          field(i === 49 ? 'percent' : 'change', 'Taxa em %', change, i === 49 ? 1 : -80, 100) +
          (i === 48 ? field('secondChange', '2ª taxa', s.secondChange, -80, 80) : ''),
      ) + 'Se não der um número inteiro, escreva 4 casas depois da vírgula.',
    )
  }
  if (i <= 54) {
    tip =
      'Uma borda entre duas casas pintadas não entra no perímetro. Compare antes e depois de retirar uma casa.'
    return panel(
      i === 51 ? 'Retire casas e compare as cores' : 'Toque para construir ou recortar',
      grid(6, 6, (k) =>
        btn(
          '',
          'let a=S.cells.slice();a[' + k + ']=!a[' + k + '];edit({cells:a})',
          s.cells[k],
          'aria-label="Linha ' +
            (1 + Math.floor(k / 6)) +
            ' coluna ' +
            (1 + (k % 6)) +
            '" ' +
            (i === 51
              ? 'style="background:' +
                (s.cells[k] ? ((k + Math.floor(k / 6)) % 2 ? '#324893' : '#ffd365') : '#fff') +
                '"'
              : ''),
        ),
      ),
      i === 54
        ? step('side', 'Lado em cm', s.side, 1, 5)
        : flex(
            btn('Limpar', 'edit({cells:Array(36).fill(false)})') +
              btn('Figura inicial', 'edit({cells:D.lab.cells.slice()})'),
          ),
    )
  }
  if (i <= 57) {
    const { x, y, axis, turns } = s,
      h = axis === 'horizontal',
      [X, Y] =
        i === 57
          ? [
              [x, y],
              [-y, x],
              [-x, -y],
              [y, -x],
            ][turns]
          : h
            ? [x, -y]
            : [-x, y]
    const point = (x, y, c) =>
      '<circle cx="' +
      (200 + 20 * x) +
      '" cy="' +
      (95 - 20 * y) +
      '" r="7" fill="' +
      c +
      '" stroke="#182543" stroke-width="2"/>'
    tip = 'A distância até a origem se conserva. No giro de 90°, (x, y) vai para (−y, x).'
    return panel(
      'Origem (0, 0) · ponto (' + x + ', ' + y + ')',
      svg(
        range(9)
          .map(
            (k) =>
              line(120 + 20 * k, 15, 120 + 20 * k, 175, '#c9d3f0', 1) +
              line(120, 15 + 20 * k, 280, 15 + 20 * k, '#c9d3f0', 1),
          )
          .join('') +
          line(105, 95, 295, 95, h ? 'var(--berry)' : '#7e8ba9') +
          line(200, 4, 200, 186, h ? '#7e8ba9' : 'var(--berry)') +
          txt(310, 101, 'x') +
          txt(216, 15, 'y') +
          point(x, y, '#ffc02e') +
          point(X, Y, 'var(--berry)'),
      ),
      flex(field('x', 'x', x, -4, 4) + field('y', 'y', y, -4, 4)) +
        (i === 57
          ? toggleRow('turns', ['0°', '90°', '180°', '270°'], turns)
          : flex(
              ['vertical', 'horizontal']
                .map((a) => btn(a, "edit({axis:'" + a + "'})", axis === a))
                .join(''),
            )),
    )
  }
  if (i <= 59) {
    const w = s.figure === 'quadrado' ? 56 : 77,
      h = s.figure === 'quadrado' ? 56 : 44,
      ang = i === 58 ? -2 * s.axisAngle : -90 * s.turns
    const rect = (r, c) =>
      '<rect transform="rotate(' +
      r +
      ' 200 95)" x="' +
      (200 - w) +
      '" y="' +
      (95 - h) +
      '" width="' +
      2 * w +
      '" height="' +
      2 * h +
      '" stroke="' +
      c +
      '" stroke-width="4" fill="' +
      c +
      '" fill-opacity=".18"/>'
    return panel(
      'Compare os contornos',
      svg(
        rect(0, '#d4810c') +
          rect(ang, '#593bc8') +
          (i === 58
            ? '<path d="M80 95H320" stroke="#151d42" stroke-dasharray="6 3" stroke-width="3" transform="rotate(' +
              -s.axisAngle +
              ' 200 95)"/>'
            : ''),
      ),
      flex(
        ['quadrado', 'retangulo']
          .map((a, k) =>
            btn(k ? 'Retângulo' : 'Quadrado', "edit({figure:'" + a + "'})", s.figure === a),
          )
          .join(''),
      ) +
        (i === 58
          ? step('axisAngle', 'Eixo em graus', s.axisAngle, 0, 165, 15)
          : toggleRow('turns', ['0°', '90°', '180°', '270°'], s.turns)),
    )
  }
  if (i === 60) {
    const names = ['círculo', 'quadrado', 'triângulo', 'estrela']
    options = names
    return panel(
      'Toque para trocar as figuras',
      flex(
        s.block
          .map((v, k) =>
            btn('●■▲★'[v], 'let b=S.block.slice();b[' + k + ']=(' + v + '+1)%4;edit({block:b})'),
          )
          .join(''),
      ) +
        big(
          range(6)
            .map((k) => '●■▲★'[s.block[k % 3]])
            .join('  ') + ' …',
        ),
      step('position', 'Posição', s.position, 1, 20),
    )
  }
  if (i === 61) {
    const list = [s.start, s.second]
    while (list.length < s.position) list.push(list.at(-1) + list.at(-2))
    return panel(
      'Some os dois anteriores',
      big(list.slice(0, -1).join(' · ') + ' · ?'),
      flex(field('start', '1º', s.start, 1, 9) + field('second', '2º', s.second, 1, 9)) +
        step('position', 'Posição', s.position, 3, 9),
    )
  }

  if (i === 64)
    return panel(
      'Organize em grupos de ' + s.divisor,
      flex(
        range(Math.ceil(s.n / s.divisor))
          .map(
            (_, k) =>
              '<span class="beads">' + dots(Math.min(s.divisor, s.n - k * s.divisor)) + '</span>',
          )
          .join(''),
      ),
      step('n', 'Peças', s.n, 1, 48) + step('divisor', 'Grupo', s.divisor, 2, 9),
    )
  if (i <= 74) {
    if (s.kind === 'tree' || s.kind === 'subsets') {
      const ar = countCases(l, native())
      tip = 'Liste apenas os casos permitidos. Toque para desmarcar uma repetição.'
      return panel(
        s.kind === 'tree'
          ? 'Lista A · ' + s.first + '   Lista B · ' + s.second
          : s.count + ' adesivos · marque as seleções',
        flex(
          ar
            .map((v, k) =>
              btn(
                esc(v.label || '∅'),
                "mark('selected',countCases(D.launch,native())[" + k + '].id)',
                s.selected.includes(v.id),
              ),
            )
            .join(''),
        ),
        flex('<b>' + s.selected.length + ' registrados</b>' + btn('Limpar', 'edit({selected:[]})')),
      )
    }
    if (i === 70)
      return panel(
        'Toque em uma ficha para mudar de caixa',
        flex(
          range(s.boxes)
            .map(
              (_, k) =>
                '<div class="boxitem">Caixa ' +
                (k + 1) +
                flex(
                  s.positions
                    .map((v, j) =>
                      v === k
                        ? btn(
                            j + 1,
                            'let p=S.positions.slice();p[' +
                              j +
                              ']=(' +
                              k +
                              '+1)%S.boxes;edit({positions:p})',
                          )
                        : '',
                    )
                    .join(''),
                ) +
                '</div>',
            )
            .join(''),
        ),
      )
    if (i === 69)
      return panel(
        'Troque a ordem das peças',
        flex(
          (s.line || range(s.count))
            .map((k, j) => btn(String.fromCharCode(65 + k), 'swap(' + j + ')', s.pick === j))
            .join(''),
        ),
        'Selecione duas posições para trocá-las.',
      )
    return panel(
      'Ponte → trilha → saída',
      ['first', 'second', 'third']
        .map((k, j) =>
          flex(
            range(s[k])
              .map((n) =>
                btn(
                  'PTS'[j] + (n + 1),
                  'edit({' + ['p', 't', 'f'][j] + ':' + n + '})',
                  s[['p', 't', 'f'][j]] === n,
                ),
              )
              .join(''),
          ),
        )
        .join(''),
      big(s.first + ' × ' + s.second + ' × ' + s.third),
    )
  }
  if (i === 76 || i === 78)
    return panel(
      'Soma ' + s.sum + (i === 78 ? ' · ' + s.trials + ' rodadas' : ''),
      grid(6, 6, (k) =>
        btn(Math.floor(k / 6) + (k % 6) + 2, "mark('marks'," + k + ')', s.marks?.includes(k)),
      ),
      step('sum', 'Soma', s.sum, 2, 12) +
        (i === 78
          ? step('trials', 'Rodadas', s.trials, 6, 96, 6)
          : flex('Cada posição representa um par de faces.')),
    )
  if (i <= 79) {
    return panel(
      'Urna · ' + (s.red + s.blue) + ' fichas',
      flex(
        range(s.red)
          .map((k) => chip('vermelha', 'V' + (k + 1)))
          .join('') +
          range(s.blue)
            .map((k) => chip('azul', 'A' + (k + 1)))
            .join(''),
      ) +
        (i === 77
          ? flex(
              'Vermelhas na amostra · ' +
                redSample(s) +
                ' de ' +
                s.trials +
                btn(
                  '+ 20 sorteios',
                  'edit({trials:Math.min(1000,S.trials+20)})',
                  false,
                  s.trials >= 1000 ? 'disabled' : '',
                ) +
                btn('Zerar', 'edit({trials:0})'),
            )
          : ''),
      flex(step('red', 'Vermelhas', s.red, 1, 6) + step('blue', 'Azuis', s.blue, 1, 6)) +
        (i === 79
          ? btn(
              s.replacement ? 'Com reposição' : 'Sem reposição',
              'edit({replacement:!S.replacement})',
              s.replacement,
            )
          : ''),
    )
  }
  if (s.kind === 'truth')
    return panel(
      i === 81 ? 'P → Q' : '(P ou Q) e não (P e Q)',
      flex(
        ['p', 'q']
          .map((k) =>
            btn(
              k.toUpperCase() + ' · ' + (s[k] ? 'V' : 'F'),
              'edit({' + k + ':!S.' + k + '})',
              s[k],
            ),
          )
          .join(''),
      ),
      'Toque em P ou Q para mudar o valor lógico.',
    )
  if (s.kind === 'order')
    return panel(
      flip
        ? 'Panda antes de Raposa. Gato depois de Raposa.'
        : 'Gato antes de Panda. Raposa depois de Panda.',
      flex(s.order.map((v, j) => btn(v, 'swap(' + j + ')', s.pick === j)).join('')),
      'Toque em dois bichos para trocar suas posições.',
    )
  return panel(
    'Teste uma exceção',
    big('n = ' + s.value) +
      flex(dots(s.value)) +
      big(
        i === 82
          ? 'Resto por 4 · ' + (s.value % 4)
          : 'Divisores · ' +
              range(s.value)
                .map((k) => k + 1)
                .filter((k) => s.value % k === 0)
                .join(', '),
      ),
    step('value', 'Valor', s.value, 1, 25),
  )
}
function swap(j) {
  const k = D.i === 69 || D.i === 14 || D.i === 13 ? 'line' : 'order',
    a = S[k]?.slice() || (D.i === 13 ? [1, 2, 0] : range(S.count || 3))
  if (S.pick == null) return edit({ pick: j })
  ;[a[S.pick], a[j]] = [a[j], a[S.pick]]
  edit({ [k]: a, pick: null })
}
const fmt = (n) => Number(n.toFixed(5)).toLocaleString('pt-BR', { maximumFractionDigits: 5 })
function notebook() {
  const colors = ['#7241d1', '#128973', '#276adb'],
    names = ['Roxa', 'Verde', 'Azul'],
    cover = S.cover ?? 0,
    lock = S.lock ?? 0,
    seen = S.seen || [],
    k = cover * 2 + lock
  const art = (c, f) =>
    '<svg viewBox="0 0 132 145" aria-hidden="true"><rect x="19" y="11" width="101" height="128" rx="10" fill="#142451"/><rect x="20" y="9" width="97" height="126" rx="8" fill="#fff" stroke="#182751" stroke-width="3"/><rect x="16" y="4" width="98" height="124" rx="8" fill="' +
    colors[c] +
    '" stroke="#182751" stroke-width="3"/><path d="M31 6v120" stroke="#16234a" opacity=".3" stroke-width="3"/>' +
    range(6)
      .map(
        (j) =>
          '<rect x="9" y="' +
          (16 + 18 * j) +
          '" width="15" height="6" rx="3" fill="white" stroke="#17264b" stroke-width="2"/>',
      )
      .join('') +
    '<rect x="44" y="24" width="44" height="26" rx="4" fill="white"/><path d="M52 32h27M52 40h15" stroke="#a5b3cc" stroke-width="3"/>' +
    (f
      ? '<path d="M98 5v123" stroke="#ffcc48" stroke-width="10"/>'
      : '<path d="M117 62H92a11 11 0 0 0 0 22h25Z" fill="#ffc438" stroke="#1c2040" stroke-width="2"/><circle cx="94" cy="73" r="4" fill="#1c2040"/>') +
    '</svg>'
  return panel(
    'Combine uma capa e um fecho',
    '<div class="notebook">' +
      art(cover, lock) +
      '<div>' +
      flex(
        colors
          .map((c, j) =>
            btn(
              cover === j ? '✓' : '',
              'edit({cover:' + j + '})',
              cover === j,
              'aria-label="Capa ' +
                names[j] +
                '" style="background:' +
                c +
                ';color:white;border-radius:50%"',
            ),
          )
          .join(''),
      ) +
      toggleRow('lock', ['Botão', 'Elástico'], lock) +
      btn(
        seen.includes(k) ? '✓ Já registrado' : '+ Registrar',
        "mark('seen'," + k + ')',
        seen.includes(k),
        seen.includes(k) ? 'disabled' : '',
      ) +
      '</div></div>',
    '<div class="shelf">' +
      range(6)
        .map((j) => (seen.includes(j) ? art(j >> 1, j % 2) : '<span>·</span>'))
        .join('') +
      '</div>',
  )
}
function pairs(a, b, rule = '') {
  const hits = S.marked || []
  return panel(
    a + ' × ' + b + ' · marque os pares',
    grid(b, a, (k) =>
      btn(
        String.fromCharCode(65 + Math.floor(k / b)) + ((k % b) + 1),
        "mark('marked'," + k + ')',
        hits.includes(k),
      ),
    ),
    flex('<b>' + hits.length + ' marcados</b>' + btn('Limpar', 'edit({marked:[]})')) + rule,
  )
}

function calculate(a, b) {
  const x = S.left ?? a,
    y = S.right ?? b,
    o = S.op ?? 0
  return panel(
    'Teste uma operação',
    flex(
      field('left', 'Valor A', x, -100000, 100000, 0.01) +
        field('right', 'Valor B', y, -100000, 100000, 0.01),
    ) +
      toggleRow('op', ['+', '−', '×', '÷'], o) +
      big(o === 3 && !y ? 'Escolha um divisor não nulo' : fmt([x + y, x - y, x * y, x / y][o])),
    flex(
      btn(
        'Usar resultado em A',
        'edit({left:' + (o === 3 && !y ? x : [x + y, x - y, x * y, x / y][o]) + '})',
      ) + btn('Trocar', 'edit({left:' + y + ',right:' + x + '})'),
    ),
  )
}
function sandboxGrid() {
  let ar = S.marked || [],
    edge = 0
  for (const k of ar)
    for (const d of [-1, 1, 10, -10])
      if (!ar.includes(k + d) || (d === 1 && k % 10 === 9) || (d === -1 && k % 10 === 0)) edge++
  return panel(
    'Desenhe por quadradinhos',
    grid(10, 7, (k) =>
      btn('', "mark('marked'," + k + ')', ar.includes(k), 'aria-label="Casa ' + (k + 1) + '"'),
    ),
    flex('Área ' + ar.length + ' · perímetro ' + edge + btn('Limpar', 'edit({marked:[]})')),
  )
}
function codes() {
  const choices = S.code || [],
    sym =
      D.i === 1 && (D.j === 0 || D.j === 2)
        ? 'ABC'
        : D.i === 1 && D.j === 4
          ? '→↑'
          : D.i === 1 && D.j === 5
            ? '0123'
            : (D.i === 0 && D.j === 3) || (D.i === 2 && D.j === 1)
              ? '123'
              : 'ABCDE',
    saved = S.codes || []
  return panel(
    'Monte e registre possibilidades',
    flex([...sym].map((x) => btn(x, "edit({code:[...(S.code||[]),'" + x + "']})")).join('')) +
      big(choices.join(' ') || '—') +
      flex(
        btn('Desfazer', 'edit({code:S.code?.slice(0,-1)})') +
          btn(
            saved.includes(choices.join('')) ? 'Repetido' : 'Registrar',
            "edit({codes:[...(S.codes||[]),S.code.join('')],code:[]})",
            false,
            !choices.length || saved.includes(choices.join('')) ? 'disabled' : '',
          ),
      ),
    big(saved.length + ' registros') +
      flex(
        saved.map((x, k) => btn(x, 'edit({codes:S.codes.filter((_,i)=>i!==' + k + ')})')).join(''),
      ),
  )
}
function pathTest(a, b) {
  const p = S.path || [],
    n = p.filter((x) => x === 1).length,
    m = p.length - n,
    paths = S.paths || [],
    z = p.map((x) => (x ? '→' : '↑')).join('')
  let x = 84,
    y = 160,
    art =
      range(a + 1)
        .map((k) => line(84 + k * 48, 160 - b * 54, 84 + k * 48, 160, '#b8c6ed'))
        .join('') +
      range(b + 1)
        .map((k) => line(84, 160 - k * 54, 84 + a * 48, 160 - k * 54, '#b8c6ed'))
        .join('')
  p.forEach((d) => {
    const X = x,
      Y = y
    if (d) x += 48
    else y -= 54
    art += line(X, Y, x, y, 'var(--berry)', 7)
  })
  return panel(
    'Registre caminhos diferentes',
    svg(
      art +
        txt(60, 168, 'A') +
        txt(108 + a * 48, 166 - b * 54, 'B') +
        '<circle cx="' +
        x +
        '" cy="' +
        y +
        '" r="10" fill="#f5b820"/>',
    ) +
      flex(
        btn('→', 'edit({path:[...(S.path||[]),1]})', false, n === a ? 'disabled' : '') +
          btn('↑', 'edit({path:[...(S.path||[]),0]})', false, m === b ? 'disabled' : '') +
          btn('Voltar', 'edit({path:S.path?.slice(0,-1)})'),
      ),
    flex(
      btn(
        paths.includes(z) ? 'Já registrado' : 'Registrar',
        "edit({paths:[...(S.paths||[]),'" + z + "'],path:[]})",
        false,
        paths.includes(z) || n + m !== a + b ? 'disabled' : '',
      ) +
        paths.length +
        ' percursos',
    ) + flex(paths.join(' · ')),
  )
}

// A grade mostra todas as opções. O motor do laboratório decide quais são permitidas.
function countCases(launch, state) {
  if (state.kind === 'subsets')
    return range(2 ** state.count).map((mask) => {
      const id =
        range(state.count)
          .filter((i) => mask & (1 << i))
          .map((i) => String.fromCharCode(65 + i))
          .join('') || '∅'
      return { id, label: id }
    })
  if (launch.mode === 'soma-ou-produto')
    return [state.first, state.second].flatMap((n, j) =>
      range(n).map((i) => {
        const id = 'AB'[j] + (i + 1)
        return { id, label: id }
      }),
    )
  return range(state.first).flatMap((i) =>
    range(state.second).map((j) => ({
      id: [i + 1, j + 1].join(','),
      label: '(' + (i + 1) + ', ' + (j + 1) + ')',
    })),
  )
}
// Mesma amostra reprodutível do evento R em reasoning/probability.
function redSample({ seed, trials, red, blue }) {
  let count = 0
  for (let i = 0; i < trials; i++) {
    seed = (seed * 16807) % 2147483647
    if (Math.floor(((seed - 1) / 2147483646) * (red + blue)) < red) count++
  }
  return count
}
