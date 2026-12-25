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
}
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
const reveal = () =>
  btn('Ver cálculo', 'edit({unfold:true})', false, 'aria-label="Ver o cálculo desta montagem"')
function disclose(v) {
  return S.unfold || win ? fmt(v) : reveal()
}
function finishStage() {
  const { i, j } = D
  const active = get('board')
  if (!win && !review && openQ()) get('written').placeholder = 'Minha ideia e como testei…'
  for (const b of active.querySelectorAll('button')) {
    if (b.classList.contains('on')) b.setAttribute('aria-pressed', 'true')
    if (b.closest('.lattice') && b.textContent === '·')
      b.ariaLabel = 'Casa ' + (Array.from(b.parentElement.children).indexOf(b) + 1)
  }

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

  if (win || review)
    active.querySelectorAll('button').forEach((b) => {
      b.setAttribute('tabindex', '-1')
    })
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
const matrix = (cols, n, f, m = 60) =>
    '<div class="matrix" style="--cols:' +
    cols +
    ';--mx:' +
    cols * m +
    'px">' +
    group(n, f) +
    '</div>',
  cell = (s, fn, on = false, cl = '', l = '') =>
    '<button class="' +
    cl +
    (on ? ' on' : '') +
    '" aria-pressed="' +
    on +
    '" onclick="' +
    fn +
    '" ' +
    (l ? 'aria-label="' + esc(l) + '"' : '') +
    '>' +
    s +
    '</button>',
  note = (s) => '<div class="note">' + s + '</div>',
  duo = (a, b, c, d) =>
    '<div class="eqpair"><div>' +
    a +
    '<br><b>' +
    b +
    '</b></div><div>' +
    c +
    '<br><b>' +
    d +
    '</b></div></div>',
  digits = (s) => s.match(/\d+/g).map(Number),
  tab = (labels, key = 'mode') => toggleRow(key, labels, S[key] || 0),
  change = (k, x) => 'edit({' + k + ':' + x + '})',
  choices = (a, k = 'marks') => series(a, (x, t) => select(k, t, x)),
  circle = (x, y, r, c) =>
    '<circle cx="' +
    x +
    '" cy="' +
    y +
    '" r="' +
    r +
    '" fill="' +
    c +
    '" fill-opacity=".18" stroke="' +
    c +
    '" stroke-width="3"/>',
  poly = (p, c) =>
    '<polygon points="' +
    p +
    '" fill="' +
    c +
    '" stroke="' +
    c +
    '" fill-opacity=".18" stroke-width="3"/>'
const round4 = (x) => x.toLocaleString('pt-BR', { maximumFractionDigits: 4 }),
  factor = (x) => {
    for (let d = 2; d * d <= x; d++) if (x % d === 0) return d
    return 0
  }
function addReadouts() {
  if (review && get('written')) get('written').readOnly = true
  if (D.i === 23 && get('num')) {
    get('num').inputMode = 'text'
    get('num').placeholder = 'Número ou nenhum'
  }
  if (D.i === 47 && get('num'))
    get('instruction').textContent = 'Área em cm² · use 4 casas decimais.'
}
// O motor dá a mesma frase para vários laboratórios. Aqui a explicação usa os números da tela.
function labExplanation() {
  const i = D.i
  if (i === 17) {
    const dark = [0, 1, 2, 3].filter((k) => {
        const u = k % 2,
          w = Math.floor(k / 2)
        return u + 2 * w !== [3, 1, 0, 2][S.pieceTurn] && (S.pieceColumn + u + S.pieceRow + w) % 2
      }).length,
      light = 3 - dark
    return (
      'A peça cobre ' +
      dark +
      (dark === 1 ? ' casa escura e ' : ' casas escuras e ') +
      light +
      (light === 1 ? ' clara' : ' claras') +
      '. Casas vizinhas têm cores diferentes. Por isso são sempre 2 cores.'
    )
  }
  if (i === 19 || i === 20) {
    const x = number(ans)
    return (
      'Com ' +
      ans +
      ' viagens, A custa ' +
      S.a +
      ' × ' +
      ans +
      ' + ' +
      S.b +
      ' = ' +
      fmt(S.a * x + S.b) +
      (S.c
        ? ' e B custa ' + S.c + ' × ' + ans + ' + ' + S.d + ' = ' + fmt(S.c * x + S.d)
        : ' e B custa sempre ' + S.d) +
      '. Os custos são iguais.'
    )
  }
  if (i === 47) {
    const r = S.radius * (D.transfer ? S.cut / 100 : 1)
    return 'O raio do corte é ' + fmt(r) + ' cm. A área é π × ' + fmt(r) + '² = ' + ans + ' cm².'
  }
  return ''
}
function responseTip() {
  if (D.i === 47) {
    const area = Math.PI * (S.radius * (D.transfer ? S.cut / 100 : 1)) ** 2,
      size = (/[.,](\d+)$/.exec(String(ans).trim())?.[1] ?? '').length,
      k = 10 ** size
    if (
      size &&
      size < 4 &&
      [Math.round(area * k), Math.trunc(area * k)].includes(Math.round(number(ans) * k))
    )
      return 'Está quase! Escreva com 4 casas decimais.'
  }
  const hint = diagnose()
  if (hint) return hint
  if ([32, 33].includes(D.i) && Number(ans) !== S.value)
    return 'Ajuste n no painel para testar o número que você indicou.'
  if (D.i === 29 && S.selected.length)
    return 'Confira os caminhos marcados. Verifique a quantidade de cada passo e os pares de C.'
  return ''
}
function movePair(k) {
  if (S.selected[0] === k) return edit({ selected: [] })
  if (!S.selected.length) return edit({ selected: [k] })
  if (S.actions.length >= 50)
    return msg('Volte uma jogada ou reinicie para testar outra estratégia.')
  edit({ actions: [...S.actions, { first: S.selected[0], second: k }], selected: [] })
}
function process(i, v) {
  let a =
      i === 39
        ? v
          ? [2, 2, 5]
          : [2, 3, 4]
        : i === 40
          ? [1, 1, v, 0, 0, 0]
          : i === 38 || i === 42
            ? [-1, -1, v ? -1 : 1, 1, 1]
            : [1 + v, 2 + v, 3 + v, 4 + v],
    fmtVal = (x, k) =>
      i === 39
        ? ['Vermelho', 'Verde', 'Azul'][k] + ' · ' + x
        : i === 40
          ? x
            ? '↑'
            : '↓'
          : i === 38
            ? x > 0
              ? 'Branca'
              : 'Preta'
            : i === 42
              ? x > 0
                ? '+'
                : '−'
              : x
  const before = a.map(fmtVal).join(' · ')
  for (const { first: f, second: s } of S.actions) {
    const x = a[f],
      y = a[s]
    a =
      i === 39
        ? a.map((z, k) => z + (f === k || s === k ? -1 : 2))
        : i === 40
          ? a.map((z, k) => (f === k || s === k ? 1 - z : z))
          : [
              ...a.filter((z, k) => k !== f && k !== s),
              i === 43 ? x + y : i === 41 ? Math.abs(x - y) : x * y,
            ]
  }
  const status =
    i === 39
      ? 'Diferenças · ' + (a[0] - a[1]) + ' e ' + (a[1] - a[2])
      : i === 40
        ? 'Para cima · ' + sum(a)
        : i === 42 || i === 38
          ? (i === 42 ? 'Negativos' : 'Pretas') + ' · ' + a.filter((x) => x < 0).length
          : 'Soma · ' + sum(a)
  tip = [
    'Conte as pretas após cada tipo de troca.',
    'Acompanhe os restos das diferenças por 3.',
    'Que valores a variação pode assumir?',
    'Compare a diferença com a soma do par.',
    'Observe o produto dos sinais.',
    'Compare o total antes e depois.',
  ][i - 38]
  return panel(
    'Selecione dois itens por jogada',
    note('Início · ' + before) +
      series(a, (x, k) =>
        btn(
          fmtVal(x, k),
          'movePair(' + k + ')',
          S.selected.includes(k),
          ((i === 39 && !x) || a.length < 2 ? 'disabled ' : '') +
            'aria-label="Item ' +
            (k + 1) +
            ' · ' +
            fmtVal(x, k) +
            '"',
        ),
      ) +
      big(status),
    flex(
      btn(
        'Desfazer',
        'edit({actions:S.actions.slice(0,-1),selected:[]})',
        false,
        !S.actions.length && !S.selected.length ? 'disabled' : '',
      ) + readout('Jogadas', S.actions.length),
    ),
  )
}
function labs(i) {
  const v = D.transfer ? 1 : 0
  if (i === 17) {
    const { pieceRow: y, pieceColumn: x, pieceTurn: t } = S
    tip = 'Cada vizinho por um lado tem cor oposta. Localize a casa que toca as outras duas.'
    return panel(
      'Toque na malha para mover o L',
      matrix(
        6,
        36,
        (k) => {
          const u = k % 6,
            w = Math.floor(k / 6),
            on =
              u >= x && w >= y && u < x + 2 && w < y + 2 && u - x + 2 * (w - y) !== [3, 1, 0, 2][t],
            a = (u + w) % 2
          return cell(
            on ? '●' : '·',
            'edit({pieceRow:' + Math.min(w, 4) + ',pieceColumn:' + Math.min(u, 4) + '})',
            false,
            a ? 'shade' : '',
            (a ? 'Escura' : 'Clara') + (on ? ' coberta' : '') + ' ' + (w + 1) + ', ' + (u + 1),
          )
        },
        44,
      ),
      btn('Girar 90°', change('pieceTurn', (t + 1) % 4)),
    )
  }
  if (i === 18) return rectangles(S.sideA, S.sideB, S.scale)
  if (i === 19 || i === 20) {
    const { a, b, c, d, probe: x } = S,
      y = a * x + b,
      z = c * x + d
    tip = 'Encontre a diferença entre as taxas fixas. Quantas viagens compensam essa diferença?'
    return panel(
      'Custos por viagem + taxa fixa',
      duo('A · ' + a + 'x + ' + b, 'R$ ' + y, 'B · ' + c + 'x + ' + d, 'R$ ' + z) +
        (i === 19
          ? bar(y, Math.max(y, z), 'A', blue) + bar(z, Math.max(y, z), 'B', teal)
          : matrix(
              4,
              4,
              (k) =>
                cell(
                  Math.min(x, 27) +
                    k +
                    ' viagens<br>' +
                    ((Math.min(x, 27) + k) * a + b) +
                    ' / ' +
                    z,
                  change('probe', Math.min(x, 27) + k),
                  Math.min(x, 27) + k === x,
                ),
              '96',
            )),
      step('probe', 'Viagens', x, 0, 30),
    )
  }
  if (i === 21) {
    const { n, modulus: m, exponent: e } = S
    tip = 'Multiplique o resto anterior pela base e divida novamente pelo módulo.'
    let z = 1,
      seq = range(e).map((k) => {
        z = (z * n) % m
        return z
      })
    return panel(
      'Potências de ' + n + ' · módulo ' + m,
      matrix(
        4,
        e,
        (k) =>
          cell(
            n + '<sup>' + (k + 1) + '</sup><br>' + (S.exp?.includes(k) ? seq[k] : '?'),
            "mark('exp'," + k + ')',
            S.exp?.includes(k),
          ),
        85,
      ) + note('Toque para revelar cada resto.'),
      flex(
        num('n', 'Base', n, 1, 240) +
          num('exponent', 'Expoente', e, 1, 12) +
          num('modulus', 'Módulo', m, 2, 12),
      ),
    )
  }
  if (i === 22 || i === 24 || i === 37) {
    const n = i === 37 ? 2 + 2 * v : S.n,
      m = i === 37 ? 2 : S.step,
      h = i === 37 ? n + 5 : S.other,
      t = S.jump || 0
    tip = 'A diferença entre o alvo e o início é múltipla do passo?'
    return panel(
      'Início ' + n + ' · alvo ' + h,
      big(n + ' + (' + t + ') × ' + m + ' = ' + (n + t * m)) +
        (i === 24 ? duo('Resto inicial', n % m, 'Resto do alvo', h % m) : '') +
        series(range(5), (_, j) => btn(n + (t + j - 2) * m, change('jump', t + j - 2), j === 2)) +
        note('Explore os saltos para os dois lados.'),
      flex(btn('− ' + m, change('jump', t - 1)) + btn('+ ' + m, change('jump', t + 1))) +
        (i === 37
          ? ''
          : flex(num('step', 'Passo', m, 1, 12) + num('other', 'Outro número', h, 1, 120))),
    )
  }
  if (i === 23) {
    const { n, divisor: a, modulus: b, remainderA: u, remainderB: w } = S
    tip = 'Faça uma lista começando no primeiro resto e avance pelo primeiro divisor.'
    return panel(
      'Procure os dois restos ao mesmo tempo',
      duo(
        'Resto ' + u + ' por ' + a,
        n + ' → ' + (n % a),
        'Resto ' + w + ' por ' + b,
        n + ' → ' + (n % b),
      ) + matrix(5, 10, (k) => cell(u + a * k, change('n', u + a * k), n === u + a * k)),
      num('n', 'Teste', n, 0, 240),
    )
  }
  if (i === 25 || i === 30) {
    const { count: c, width: w, required: r } = S
    tip = 'Fixe o primeiro símbolo e separe as possibilidades para a última casa.'
    const list = []
    function add(p) {
      if (p.length === w) {
        if (r < 0 || p.includes(String(r))) list.push(p)
        return
      }
      for (let j = 0; j < c; j++)
        if (
          (p || i === 30 || j) &&
          (!S.firstOdd || p || j % 2) &&
          (!S.lastEven || p.length < w - 1 || j % 2 === 0) &&
          (S.repeat || !p.includes(j))
        )
          add(p + j)
    }
    add('')
    const first = S.first ?? 1
    return panel(
      w + ' posições · use de 0 a ' + (c - 1),
      series(['Repetir', 'Início ímpar', 'Fim par'], (s, j) => {
        const k = ['repeat', 'firstOdd', 'lastEven'][j]
        return btn(s, change(k, !S[k]), S[k])
      }) +
        note('Veja os casos por primeiro algarismo') +
        toggleRow('first', range(c), first) +
        big(list.filter((x) => +x[0] === first).join('  ·  ') || 'Nenhum neste grupo'),
      note('Algarismo obrigatório') +
        series(['Livre', ...range(c)], (x, k) => btn(x, change('required', k - 1), k - 1 === r)),
    )
  }
  if (i === 26 || (i === 1 && D.j === 9)) {
    const a = S.multiplesA || 3,
      b = S.multiplesB || 5,
      n = S.size || 30
    tip = 'Quantas vezes cada múltiplo comum entrou nas duas listas?'
    return panel(
      'Marque os múltiplos de ' + a + ' ou ' + b,
      matrix(n > 20 ? 6 : 4, n, (j) =>
        cell(
          j + 1,
          "mark('union'," + j + ')',
          S.union?.includes(j),
          S.light && (j + 1) % a === 0 && (j + 1) % b === 0 ? 'lit' : '',
        ),
      ),
      flex(
        btn('Ver interseção', change('light', !S.light), S.light) +
          readout('Marcados', S.union?.length || 0),
      ),
    )
  }
  if (i === 27 || i === 28) return seats(S.count, i === 28)
  if (i === 29) {
    tip = 'Separe as rotas pela primeira letra e elimine as que contêm CC.'
    return panel(
      'D · direita   /   C · cima',
      matrix(
        4,
        16,
        (k) => {
          const bits = k.toString(2).padStart(4, '0'),
            p = {
              id: bits.replaceAll('0', 'A').replaceAll('1', 'B'),
              label: bits.replaceAll('0', 'D').replaceAll('1', 'C'),
            }
          return cell(p.label, "mark('selected','" + p.id + "')", S.selected.includes(p.id))
        },
        84,
      ),
      readout('Rotas marcadas', S.selected.length),
    )
  }
  if (i === 31) return drawers(S.boxes, S.positions.length)
  if (i === 32 || i === 33) return trial(i === 33, v)
  if (i === 34 || i === 36) return truthLab(i)
  if (i === 35) {
    const x = S.example
    return panel(
      'Conjunto de teste',
      choices([x, x + 1, 2 * x + 1, 2 * x + 2, 3 * x + 2]) +
        big(
          'Soma marcada · ' +
            sum((S.marks || []).map((k) => [x, x + 1, 2 * x + 1, 2 * x + 2, 3 * x + 2][k])),
        ),
      step('example', 'Menor', x, 1, 12),
    )
  }
  if (i >= 38 && i <= 43) return process(i, v)
  if (i === 44 || i === 48) {
    const x = S.test ?? 2 + v,
      a = i === 48 ? [x, x + 1, x + 2] : v ? [2 * x + 1, 2 * x + 1] : [x, x + 1]
    tip = 'Escreva um inteiro genérico. Onde aparece um fator comum?'
    return panel(
      i === 48 ? 'Três consecutivos' : v ? 'Ímpar ao quadrado' : 'Dois consecutivos',
      big(a.join(' × ') + ' = ' + a.reduce((s, y) => s * y, 1)) +
        (i === 48 ? big(a.join(' + ') + ' = ' + sum(a)) : '') +
        note('O que vale para qualquer inteiro?'),
      step('test', 'n', x, -12, 20),
    )
  }
  if (i === 45) {
    tip = 'Para a frase falhar, cada linha precisa ter pelo menos uma lacuna.'
    return panel(
      'Toque para registrar uma solução',
      matrix(
        3,
        9,
        (k) =>
          cell(
            letters[Math.floor(k / 3)] + ' · ' + ((k % 3) + 1),
            "mark('sol'," + k + ')',
            S.sol?.includes(k),
          ),
        82,
      ),
      note('Três alunos (A, B, C) e três problemas. Tente fazer a frase original falhar.'),
    )
  }
  if (i === 46) {
    tip = 'Some o frete uma única vez por pedido. Verifique primeiro se o peso útil é suficiente.'
    return panel(
      'Meta · ' + S.needed + ' g úteis',
      '<div class="eqpair">' +
        ['A', 'B']
          .map((k, j) => {
            const t = S['offer' + k],
              p = S['packs' + k],
              g = p * t.amount * (1 - t.lossPercent / 100)
            return (
              '<div><b>' +
              k +
              ' · ' +
              t.amount +
              ' g</b><small>R$ ' +
              t.priceCents / 100 +
              ' por pacote<br>Frete R$ ' +
              t.freightCents / 100 +
              ' · perda ' +
              t.lossPercent +
              '%</small>' +
              num('packs' + k, 'Pacotes ' + k, p, 1, 10) +
              readout('Útil', fmt(g) + ' g') +
              note(
                g < S.needed
                  ? 'Faltam ' + fmt(S.needed - g) + ' g'
                  : g - S.needed >= g / p
                    ? 'Teste um pacote a menos'
                    : 'Pedido suficiente',
              ) +
              readout('Total', 'R$ ' + (p * t.priceCents + t.freightCents) / 100) +
              '</div>'
            )
          })
          .join('') +
        '</div>',
      note('Compare o menor pedido suficiente de cada oferta.'),
    )
  }
  if (i === 47) {
    const c = S.cut / 100,
      y = 24 + 135 * c,
      r = 75 * (v ? c : 1)
    tip = 'Use π vezes o raio da seção ao quadrado. No cone, o raio acompanha a fração da altura.'
    return panel(
      (v ? 'Cone' : 'Cilindro') + ' · raio 3 cm · altura 6 cm',
      svg(
        poly((v ? '200,24' : '125,24 275,24') + ' 275,159 125,159', blue) +
          '<ellipse cx="200" cy="159" rx="75" ry="16" fill="none" stroke="' +
          blue +
          '" stroke-width="2"/><ellipse cx="200" cy="' +
          y +
          '" rx="' +
          r +
          '" ry="' +
          r * 0.21 +
          '" fill="' +
          gold +
          '" stroke="#7e4e00"/>' +
          line(200, y, 200 + r, y) +
          txt(331, y + 5, 'r = ' + fmt(S.radius * (v ? c : 1)) + ' cm'),
      ),
      step('cut', 'Corte (%)', S.cut, 10, 90, 10) +
        note('Raio da seção · ' + fmt(S.radius * (v ? c : 1)) + ' cm. Use π ≈ 3,14159265.'),
    )
  }
}
function revisedTool() {
  const { i, j, kind, q } = D,
    n = digits(q + ' 0')
  tip = D.hint && !D.lab && !D.hint.startsWith('Teste um caso') ? D.hint : prompts[game]
  if (kind === 'ordering') {
    tip = D.hint
    return tool()
  }
  if (i === 137) return workshop(j)
  if (D.lab || i === 48 || (i === 1 && j === 9))
    return labs(i) + ([35, 37, 44].includes(i) ? proofCards(i) : '')
  return advanced(i, j, n)
}
function seats(n, circular = false) {
  const s = S.seats || range(n),
    a = S.from
  tip = circular
    ? 'Fixe A e conte as ordens dos demais. Uma reflexão ainda pode ser diferente.'
    : 'Agrupe A e B. Em quantas ordens internas esse bloco pode aparecer?'
  const adjacent = Math.abs(s.indexOf(0) - s.indexOf(1)) === 1
  return panel(
    circular ? 'Mesa redonda · A como referência' : 'Fila · A e B devem ficar juntos',
    svg(
      (circular ? circle(200, 95, 63, teal) : line(32, 135, 368, 135, blue)) +
        s
          .map((t, k) => {
            const x = circular
                ? 200 + 88 * Math.sin((2 * Math.PI * k) / n)
                : 200 + (k - (n - 1) / 2) * 55,
              y = circular ? 95 - 73 * Math.cos((2 * Math.PI * k) / n) : 94
            return (
              point(x, y, 19, a === k ? gold : t <= 1 ? teal : blue) +
              '<text style="fill:white" x="' +
              x +
              '" y="' +
              (y + 5) +
              '" text-anchor="middle">' +
              letters[t] +
              '</text>'
            )
          })
          .join(''),
    ) +
      series(s, (t, k) =>
        btn(letters[t], 'switchSeat(' + k + ')', a === k, circular && !k ? 'disabled' : ''),
      ),
    note('Toque em dois nomes para trocar de lugar.') +
      flex(
        btn(
          'Registrar ordem',
          "mark('rows','" + s.join('') + "')",
          false,
          (!circular && !adjacent) || S.rows?.includes(s.join('')) ? 'disabled' : '',
        ) + readout('Ordens', S.rows?.length || 0),
      ),
  )
}
function switchSeat(k) {
  const n = S.count || (D.i === 1 || D.j === 7 ? 6 : 4),
    a = S.from,
    s = (S.seats || range(n)).slice()
  if (a == null) return edit({ from: k })
  ;[s[k], s[a]] = [s[a], s[k]]
  edit({ seats: s, from: null })
}
function drawers(n, t, free = false) {
  const total = free ? (S.total ?? t) : t,
    pos = S.positions || range(total).map(() => 0)
  tip = 'Distribua da forma mais equilibrada possível. Depois teste uma peça a menos.'
  const a = range(n).map((k) => pos.filter((x) => x === k).length)
  return panel(
    'Distribua ' + total + ' fichas em ' + n + ' caixas',
    series(a, (x, k) => btn(letters[k] + ' · ' + x, change('dest', k), (S.dest ?? 1) === k)) +
      matrix(
        Math.min(6, total),
        total,
        (k) =>
          cell(
            letters[pos[k]],
            'edit({positions:(' +
              JSON.stringify(pos) +
              ').map((v,j)=>j===' +
              k +
              '?' +
              (S.dest ?? 1) +
              ':v)})',
            pos[k] === (S.dest ?? 1),
          ),
        45,
      ) +
      note('Escolha a caixa de destino e toque nas fichas.'),
    flex(
      btn('Distribuir em ordem', 'edit({positions:range(' + total + ').map(k=>k%' + n + ')})') +
        (free
          ? btn(
              '− 1',
              'edit({positions:null,total:' + (total - 1) + '})',
              false,
              total === 1 ? 'disabled' : '',
            ) +
            btn(
              '+ 1',
              'edit({positions:null,total:' + (total + 1) + '})',
              false,
              total >= 30 ? 'disabled' : '',
            )
          : ''),
    ) + readout('Maior ocupação', Math.max(...a)),
  )
}
function trial(simple = false, v = false) {
  const x = S.value ?? 2,
    y = simple ? x * x : x * x + (v ? -x : x) + 41,
    d = factor(y)
  tip = simple
    ? 'Procure uma igualdade em vez de uma desigualdade estrita.'
    : 'Teste perto de 41. Quando dois termos formam um múltiplo de 41?'
  return panel(
    simple ? 'Compare n² e n' : 'n² ' + (v ? '−' : '+') + ' n + 41',
    big(
      simple
        ? y + ' ' + (y === x ? '=' : '>') + ' ' + x
        : x + '² ' + (v ? '−' : '+') + ' ' + x + ' + 41 = ' + y,
    ) +
      (!simple
        ? duo('Divisor de teste', S.fac ?? 2, 'Resto', y % (S.fac ?? 2)) +
          flex(
            num('fac', 'Divisor', S.fac ?? 2, 2, 51) +
              btn('Fatorar', change('fact', !S.fact), S.fact),
          ) +
          (S.fact ? big(d ? d + ' × ' + y / d : 'Primo') : '')
        : ''),
    step('value', 'n', x, 0, 50) +
      series([0, 1, 10, 20, 30, 40], (t) => btn(t, change('value', t), x === t)),
  )
}
function arrange(word, size = word.length, title = 'Monte uma ordem', rep = false) {
  let code = S.code || '',
    pool = S.pool || [],
    used = Array.from(word),
    valid = code.length === size && !pool.includes(code)
  for (const x of code) if (!rep) used.splice(used.indexOf(x), 1)
  if (
    (((D.i >= 95 && D.i <= 98) || (D.i === 0 && D.j === 5)) && code.startsWith('0')) ||
    (D.i === 0 && D.j === 3 && !/^[AO]/.test(code))
  )
    valid = false
  tip = 'Fixe uma opção na primeira posição e conte as continuações. Separe os casos repetidos.'
  return panel(
    title,
    svg(
      group(size, (k) => {
        const w = Math.min(61, 360 / size),
          x = 200 + (k - size / 2) * w
        return (
          box(
            x,
            20,
            w - 6,
            112,
            code[k]
              ? [blue, teal, '#7749c1', '#c13d69', '#ac4d0a', '#275ba5'][word.indexOf(code[k]) % 6]
              : '#e6e5f3',
          ) +
          (code[k]
            ? line(x + 9, 36, x + w - 15, 36, '#fff9', 3) +
              line(x + 9, 112, x + w - 15, 112, '#fff9', 3)
            : '') +
          '<text x="' +
          (x + w / 2 - 3) +
          '" y="83" text-anchor="middle" style="font-size:24px;fill:' +
          (code[k] ? 'white' : '#586082') +
          '">' +
          (code[k] || '·') +
          '</text>' +
          txt(x + w / 2 - 3, 157, k + 1 + 'º')
        )
      }),
    ) +
      series([...new Set(word)], (x) =>
        btn(
          x,
          "edit({code:'" + code + x + "'})",
          false,
          code.length === size || !used.includes(x) ? 'disabled' : '',
        ),
      ),
    flex(
      btn('Desfazer', "edit({code:'" + code.slice(0, -1) + "'})", false, !code ? 'disabled' : '') +
        btn(
          'Registrar',
          "edit({pool:[...(S.pool||[]),'" + code + "'],code:''})",
          false,
          !valid ? 'disabled' : '',
        ),
    ) +
      note(
        pool.length
          ? 'Distintos · ' + pool.length + ' — ' + pool.slice(-4).join(' · ')
          : 'Toque nos símbolos para preencher as posições.',
      ),
  )
}
function walk(w, h, checkpoint = false) {
  let route = S.route || '',
    x = 0,
    y = 0,
    p = '',
    hit = false
  const X = (x) => 62 + (x * 276) / w,
    Y = (y) => 160 - (y * 128) / h
  for (const t of route) {
    const a = x,
      b = y
    if (t === 'D') x++
    else y++
    p += line(X(a), Y(b), X(x), Y(y), teal, 6)
    if (x === w - 1 && y === 1) hit = true
  }
  const pool = S.routes || [],
    n = pool.filter((r) => r.endsWith('✓')).length
  tip = 'Para passar pelo ponto, conte os caminhos até ele e as continuações a partir dele.'
  return panel(
    'Construa rotas sem repetir',
    svg(
      group(w + 1, (k) => line(X(k), Y(0), X(k), Y(h), '#b1b6d1')) +
        group(h + 1, (k) => line(X(0), Y(k), X(w), Y(k), '#b1b6d1')) +
        p +
        (checkpoint ? point(X(w - 1), Y(1), 9, gold) : '') +
        point(X(x), Y(y), 8, blue) +
        txt(33, 165, 'A') +
        txt(360, 36, 'B'),
    ) + big(route || 'D →   C ↑'),
    flex(
      btn('Direita', "edit({route:'" + route + "D'})", false, x === w ? 'disabled' : '') +
        btn('Cima', "edit({route:'" + route + "C'})", false, y === h ? 'disabled' : '') +
        btn(
          'Voltar um passo',
          "edit({route:'" + route.slice(0, -1) + "'})",
          false,
          !route ? 'disabled' : '',
        ) +
        btn(
          'Registrar',
          "edit({routes:[...new Set([...(S.routes||[]),'" +
            route +
            (hit ? '✓' : '') +
            "'])],route:''})",
          false,
          x < w || y < h ? 'disabled' : '',
        ),
    ) +
      (checkpoint
        ? duo('Pelo ponto', n, 'Fora dele', pool.length - n)
        : readout('Caminhos', pool.length)),
  )
}
function count(i, j, n) {
  if (i === 0) {
    if (j === 0) return shelf()
    if (j === 4) return seats(4)
    if (j === 9) return codesPair(5)
    if (j === 7)
      return (
        enumerate(perm('ABC'), 'Ordene os casais e pense nas trocas internas') +
        choices(['Trocar A', 'Trocar B', 'Trocar C']) +
        big(['Aa', 'Bb', 'Cc'].map((s, k) => (S.marks?.includes(k) ? s[1] + s[0] : s)).join(' · '))
      )
    return arrange(
      ['ABCDE', 'ABCDEF', 'LIVRO', 'BOLA', '', '01234', 'ARARA'][j],
      [5, 3, 5, 4, 4, 3, 5][j],
      [
        'Ordene os livros na prateleira',
        'Escolha o pódio',
        'Reorganize as letras',
        'Comece com uma vogal',
        '',
        'Não comece com zero',
        'Letras iguais, posições diferentes',
      ][j],
    )
  }
  if (j === 0) return walk(3, 2)
  if (j === 2) return arrange('13579', 4, 'Só ímpares · pode repetir', true)
  if (j === 3) return seats(6, true)
  if (j === 7) return drawers(2, 3)
  if (j === 6) return cuts(72, 72)
  if (j === 5)
    return panel(
      'Escolha duas bolas',
      matrix(5, 20, (k) =>
        cell(
          k + 1,
          'edit({balls:S.balls?.includes(' +
            k +
            ')?S.balls.filter(x=>x!==' +
            k +
            '):[...(S.balls||[]).slice(-1),' +
            k +
            ']})',
          S.balls?.includes(k),
        ),
      ),
      readout('Soma', sum((S.balls || []).map((x) => x + 1))) +
        note('Separe os pares pela paridade dos números.'),
    )
  if (j === 4) {
    const x = S.first || 3
    return panel(
      'Fixe a dezena e marque as unidades',
      matrix(5, 10, (k) =>
        cell(x * 10 + k, "mark('pairs'," + (x * 10 + k) + ')', S.pairs?.includes(x * 10 + k)),
      ),
      step('first', 'Dezena', x, 1, 9) + readout('Números marcados', S.pairs?.length || 0),
    )
  }
  const start = (S.page || 0) * 20
  tip = 'Localize o padrão em cada bloco de dez. Quantos blocos há até mil?'
  return panel(
    'Exclua múltiplos de 2 ou 5',
    matrix(5, 20, (k) =>
      cell(
        start + k + 1,
        "mark('lit'," + (start + k) + ')',
        S.lit?.includes(start + k),
        S.auto && ((k + 1) % 2 === 0 || (k + 1) % 5 === 0) ? 'lit' : '',
      ),
    ),
    step('page', 'Bloco a partir de 0 ·', S.page || 0, 0, 49) +
      btn('Destacar múltiplos', change('auto', !S.auto), S.auto),
  )
}
function codesPair(n) {
  const mode = S.mode || 0
  return panel(
    'Toque nos pares distintos',
    matrix(
      n,
      n * n,
      (k) => {
        const x = k % n,
          y = Math.floor(k / n),
          t = mode ? Math.min(x, y) * n + Math.max(x, y) : k
        return x === y
          ? '<span></span>'
          : cell(
              letters[y] + letters[x],
              "mark('pairs" + mode + "'," + t + ')',
              S['pairs' + mode]?.includes(t),
            )
      },
      49,
    ),
    tab(['Códigos', 'Duplas']) + readout('Escolhas distintas', S['pairs' + mode]?.length || 0),
  )
}

function advanced(i, j, n) {
  if (i === 5 && j === 3) return jumps()
  if (i === 3 && j === 7) return train()
  if (i === 5 && j === 6) return game21()
  if (i === 0 && j === 7) return couples()
  if (i === 14 && j === 3) return mapScale()
  if (i === 14 && j === 5) return fuel()
  if (i === 119) return percentage()
  if (i === 103) return queue()
  if (i === 132) return dates()
  if (i === 13 && j === 6) return primes()
  if (i === 108 || (i >= 109 && i <= 111)) return cycle(n[0])
  if (i === 68 || i === 90) return radiusModel(i)
  if (i === 91 || (i === 3 && j === 9)) return intersection()
  if (i === 2 && j === 2) return coordinate(i, j)

  if (i <= 1) return count(i, j, n)
  if (i === 2 || i === 7 || i === 69) return coordinate(i, j)
  if (i >= 95 && i <= 98)
    return arrange(n.slice(0, 3).join(''), 3, 'Três algarismos · sem zero no início')
  if (i >= 112 && i <= 115) return codesPair(n[0])
  if (i >= 116 && i <= 118) return walk(n[2], 2, true)
  if (i >= 54 && i <= 57) return drawers(n[1], (n[0] - 1) * n[1], true)
  if (i >= 49 && i <= 52) return cuts(n[0], n[1])
  if (i === 4 || i === 5 || i === 9 || i === 13 || i === 53 || i === 84 || i === 85 || i === 93)
    return logic(i, j, n)
  if ((i >= 58 && i <= 65) || (i >= 71 && i <= 78)) return quadratic(i, n)
  if (
    i === 15 ||
    i === 16 ||
    i === 12 ||
    (i >= 66 && i <= 70) ||
    i === 90 ||
    i === 94 ||
    (i >= 120 && i <= 122) ||
    i === 133
  )
    return geometry(i, j, n)
  if (i === 6 || (i >= 79 && i <= 83) || (i >= 86 && i <= 89) || (i >= 123 && i <= 126))
    return stats(i, j, n)
  return algebra(i, j, n)
}
function cuts(a, b) {
  const t = S.cut ?? 4
  tip = 'Se o corte é exato, o resto é zero. Busque um divisor que atenda às duas tiras.'
  return panel(
    a === b ? 'Experimente divisores de 72' : 'Corte igual nas duas tiras',
    svg(
      (a === b ? [a] : [a, b])
        .map((v, k) => {
          const y = k * 80 + 42,
            d = 346 / b
          return (
            txt(200, y - 12, v + ' unidades · sobra ' + (v % t)) +
            box(26, y, v * d, 36, gold) +
            group(Math.floor(v / t), (j) => box(26 + j * t * d, y, t * d - 1, 36, k ? teal : blue))
          )
        })
        .join(''),
    ),
    step('cut', 'Tamanho', t, 1, b) +
      flex(
        btn(
          'Marcar divisor',
          "mark('div'," + t + ')',
          S.div?.includes(t),
          a % t || b % t ? 'disabled' : '',
        ) + readout('Divisores', S.div?.join(', ') || '—'),
      ),
  )
}
function quadratic(i, n) {
  if (i <= 61) {
    const a = n[0],
      x = S.x ?? 1
    tip = 'Compare x e seu oposto. Comprimentos admitem esses dois sinais?'
    return panel(
      'Explore os dois lados do zero',
      svg(
        line(24, 99, 376, 99, blue) +
          group(
            17,
            (k) =>
              line(40 + 20 * k, 93, 40 + 20 * k, 105, blue, 2) +
              (k % 2 ? '' : txt(40 + 20 * k, 125, k - 8)),
          ) +
          point(200 + 20 * x, 99, 8, pink) +
          txt(200, 50, '(' + x + ')² = ' + x * x + '     ·     alvo ' + a),
      ),
      step('x', 'x', x, -8, 8) + btn('Trocar sinal', change('x', -x)),
    )
  }
  if (i <= 65) {
    const [a, b] = n,
      x = Math.sqrt(a),
      y = Math.sqrt(b),
      d = 145 / (x + y)
    tip = 'Veja o quadrado grande. Que partes dele ficam fora dos dois quadrados menores?'
    return panel(
      'Compare as áreas',
      svg(
        box(125, 21, d * x, d * x, blue) +
          box(125 + d * x, 21 + d * x, d * y, d * y, teal) +
          (S.show
            ? box(125 + d * x, 21, d * y, d * x, gold) + box(125, 21 + d * x, d * x, d * y, gold)
            : '') +
          txt(100, 28 + (d * x) / 2, x) +
          txt(300, 26 + d * x + (d * y) / 2, y),
      ),
      btn('Completar o quadrado', change('show', !S.show), S.show) +
        duo('Os dois quadrados juntos', a + b, 'Quadrado de lado ' + (x + y), (x + y) ** 2),
    )
  }
  const min = i <= 74,
    a = n[0],
    b = n[1],
    X = S.x ?? 0,
    f = (x) => (min ? (x - a) ** 2 + b : x * x - a * x + b),
    px = (x) => 50 + 30 * (x + 1),
    py = (y) => 142 - (y * 126) / Math.max(16, f(0), f(10))
  tip = min
    ? 'Como fazer a parcela quadrada chegar ao menor valor possível?'
    : 'Busque dois números cuja soma e produto correspondam aos coeficientes.'
  const art =
    group(11, (k) => line(px(k), 14, px(k), py(0), '#d8dee9', 1) + txt(px(k), 184, k)) +
    line(34, py(0), 390, py(0), blue, 2) +
    line(px(0), 5, px(0), 170, blue, 2) +
    '<polyline stroke="' +
    teal +
    '" stroke-width="3" fill="none" points="' +
    range(121)
      .map((t) => px(t / 10 - 1) + ',' + py(f(t / 10 - 1)))
      .join(' ') +
    '"/>' +
    point(px(X), py(f(X)), 7, pink)
  const r = S.root ?? 1
  return panel(
    min ? 'Procure o vértice' : 'Investigue os zeros',
    svg(art) + big('P(' + X + ') = ' + fmt(f(X))),
    step('x', 'x', X, 0, 10, 0.5) +
      (min
        ? ''
        : flex(
            num('root', 'Segundo número', r, -20, 20) +
              readout('Soma', fmt(r + X)) +
              readout('Produto', fmt(r * X)),
          )),
  )
}
function stats(i, j, n) {
  if (i === 6) {
    const a = S.tops ?? 3,
      b = S.bottom ?? 3
    return panel(
      'Cada casa representa uma combinação',
      matrix(
        b,
        a * b,
        (k) =>
          cell(
            letters[Math.floor(k / b)] + ((k % b) + 1),
            "mark('ban'," + k + ')',
            S.ban?.includes(k),
          ),
        62,
      ) + note('Toque para excluir combinações pela sua regra.'),
      flex(num('tops', 'Partes de cima', a, 1, 6) + num('bottom', 'Partes de baixo', b, 1, 6)) +
        readout('Excluídas', S.ban?.filter((k) => k < a * b).length || 0),
    )
  }
  if (i <= 82) {
    const t = n[0],
      list = combos(t, 3),
      p = S.prefix || 0
    tip = 'Fixe A e B no mesmo grupo. Quem pode ocupar a terceira vaga?'
    return panel(
      'A e B não podem ficar juntos',
      toggleRow(
        'prefix',
        range(t - 2).map((k) => letters[k] + '…'),
        p,
      ) +
        matrix(
          innerWidth >= 790 ? 6 : 4,
          list.filter((x) => x.startsWith(letters[p])).length,
          (k) => {
            const x = list.filter((s) => s.startsWith(letters[p]))[k]
            return cell(x, "mark('ex','" + x + "')", S.ex?.includes(x))
          },
          75,
        ),
      readout('Grupos excluídos', S.ex?.length || 0) +
        note('Marque os grupos proibidos. Use as iniciais para navegar.'),
    )
  }
  if (i === 83) {
    const t = S.target || 7
    return panel(
      'Um par de dados · 36 resultados',
      matrix(6, 36, (k) => {
        const a = (k % 6) + 1,
          b = Math.floor(k / 6) + 1
        return cell(
          a + '+' + b,
          "mark('dice'," + k + ')',
          S.dice?.includes(k),
          S.help && a + b === t ? 'lit' : '',
        )
      }),
      step('target', 'Soma', t, 2, 12) +
        flex(
          btn('Iluminar pares', change('help', !S.help), S.help) +
            readout('Marcados', (S.dice?.length || 0) + ' / 36'),
        ),
    )
  }
  if (i <= 89) {
    const [a, b, c, d] = n,
      x = S.out ?? d
    tip = 'Ordene os dados. Compare quanto cada medida muda ao deslocar o último ponto.'
    return panel(
      'Altere apenas o maior valor',
      svg(
        [a, b, c, x]
          .map((v, k) => {
            const h = (120 * v) / x
            return (
              box(58 + k * 77, 154 - h, 52, h, k === 3 ? pink : blue) + txt(84 + k * 77, 143 - h, v)
            )
          })
          .join(''),
      ) +
        duo(
          'Média',
          fmt((a + b + c) / 3) + ' → ' + fmt((a + b + c + x) / 4),
          'Mediana',
          b + ' → ' + fmt((b + c) / 2),
        ),
      flex(num('out', 'Novo valor', x, c, 500) + btn('Voltar ao enunciado', change('out', d))),
    )
  }
  const [t, a, b, c] = n,
    u = S.onlyA ?? 0,
    w = S.onlyB ?? 0,
    o = S.neither ?? 0
  tip = 'Comece por quem usa os dois. Desconte essa região antes de completar os lados.'
  return panel(
    'Preencha as quatro regiões',
    svg(
      circle(144, 94, 78, blue) +
        circle(255, 94, 78, teal) +
        txt(115, 71, 'Só A') +
        txt(286, 71, 'Só B') +
        txt(115, 106, u) +
        txt(286, 106, w) +
        txt(200, 101, c),
    ) + readout('Total distribuído', u + w + c + o + ' / ' + t),
    flex(
      num('onlyA', 'Só A', u, 0, t) +
        num('onlyB', 'Só B', w, 0, t) +
        num('neither', 'Nenhum', o, 0, t),
    ),
  )
}
function logic(i, j, n) {
  if (i === 4) {
    if (j === 4)
      return panel(
        'Marque quatro casas por linha',
        matrix(
          8,
          48,
          (k) => cell(S.one?.includes(k) ? 1 : 0, "mark('one'," + k + ')', S.one?.includes(k)),
          45,
        ),
        readout('Total de uns', S.one?.length || 0),
      )
    if ([2, 3, 9].includes(j)) {
      const m = S.nodes || 6,
        p = S.pairs || [],
        X = (k) => 200 + 127 * Math.cos((2 * Math.PI * k) / m),
        Y = (k) => 95 + 78 * Math.sin((2 * Math.PI * k) / m)
      tip = 'Cada ligação aumenta o total dos graus em duas unidades.'
      return panel(
        'Rede de cumprimentos',
        svg(
          p.map((k) => line(X(+k[0]), Y(+k[0]), X(+k[1]), Y(+k[1]), blue, 2)).join('') +
            group(
              m,
              (k) =>
                point(X(k), Y(k), 15, S.a === k ? gold : teal) +
                '<text x="' +
                X(k) +
                '" y="' +
                (Y(k) + 5) +
                '" text-anchor="middle" style="fill:white">' +
                letters[k] +
                '</text>',
            ),
        ) +
          series(range(m), (k) =>
            btn(
              letters[k] + ' · ' + p.filter((s) => s.includes(k)).length,
              S.a == null || S.a === k
                ? change('a', S.a === k ? null : k)
                : "pairEdge('" + [k, S.a].sort().join('') + "')",
              S.a === k,
            ),
          ),
        readout('Ligações', p.length) +
          note('Toque em dois nomes para criar ou remover uma ligação.'),
      )
    }
    const [a, b, c] = { 0: [20, 3, 5], 1: [20, 3, 2], 5: [8, 3, 2], 6: [12, 11, 2], 7: [18, 6, 4] }[
      j
    ]
    return compare(
      'Duas contagens do mesmo total',
      a + ' × ' + b,
      a * b,
      'x × ' + c,
      (x) => x * c,
      5,
      100,
    )
  }
  if (i === 5) {
    if (j === 0 || j === 1) {
      const a = S.cnt || (j ? [13, 15, 17] : [10, 15]),
        L = j ? ['Vermelhos', 'Verdes', 'Azuis'] : ['+', '−']
      return panel(
        'Teste um encontro',
        series(a, (x, k) => readout(L[k], x)) +
          big(j ? 'Diferenças · ' + (a[0] - a[1]) + ' e ' + (a[1] - a[2]) : 'Negativos · ' + a[1]),
        series(
          j
            ? [
                [0, 1],
                [0, 2],
                [1, 2],
              ]
            : [
                [0, 0],
                [0, 1],
                [1, 1],
              ],
          ([u, v]) => {
            const b = a.slice()
            b[u]--
            b[v]--
            const disabled = b.some((x) => x < 0)
            b[j ? 3 - u - v : +(u !== v)] += j ? 2 : 1
            return btn(
              L[u] + ' e ' + L[v],
              change('cnt', JSON.stringify(b)),
              false,
              disabled ? 'disabled' : '',
            )
          },
        ),
      )
    }
    if (j === 2)
      return panel(
        'Investigue a soma dos algarismos',
        big('1 + 2 + 3 + 4 + 5 + 6') + duo('Duas parcelas', 42, 'Alvo · seis noves', 54),
        step('d', 'Divisor', S.d || 9, 2, 12) +
          big('Restos · ' + (42 % (S.d || 9)) + ' e ' + (54 % (S.d || 9))),
      )
    if (j === 3) {
      const x = S.frog || 1
      return panel(
        'Salte sem sair de 1 a 100',
        big('Posição ' + x) +
          series([-4, -2, 2, 4], (t) =>
            btn(
              (t > 0 ? '+' : '') + t,
              change('frog', x + t),
              false,
              x + t < 1 || x + t > 100 ? 'disabled' : '',
            ),
          ),
        readout('Resto por 2', x % 2),
      )
    }
    if (j === 4) return board5(true)
    if (j === 6) {
      const t = S.sticks ?? 21
      return panel(
        t ? 'Turno de ' + ((S.turn || 0) % 2 ? 'B' : 'A') : 'Fim da partida',
        matrix(
          7,
          21,
          (k) =>
            '<span style="height:25px;border-radius:6px;background:' +
            (k < t ? teal : '#e1e5ed') +
            '"></span>',
          22,
        ) + readout('Restam', t),
        series([1, 2, 3], (x) =>
          btn(
            'Tirar ' + x,
            'edit({sticks:' + (t - x) + ',turn:' + (1 + (S.turn || 0)) + '})',
            false,
            x > t ? 'disabled' : '',
          ),
        ),
      )
    }
    if (j === 7)
      return compare(
        'Distribuição entre cinco amigos',
        'Figurinhas',
        47,
        '5 × limite',
        (x) => 5 * x,
        8,
        47,
      )
    const t = S.end || 10
    tip = 'Qual a paridade da soma de 1 até 2.025? A diferença retira um múltiplo de 2.'
    return panel(
      'Some os extremos da sequência',
      big('1 + ' + t + ' = ' + (1 + t)) +
        big('2 + ' + (t - 1) + ' = ' + (1 + t)) +
        duo('Pares', Math.floor(t / 2), 'Termo central', t % 2 ? (t + 1) / 2 : '—'),
      flex(num('end', 'Último termo', t, 4, 2025) + btn('Usar 2.025', change('end', 2025))),
    )
  }
  if (i === 53) return board5(false)
  if (i === 84) {
    const t = S.mov || 0
    return panel(
      'Transfira uma unidade por vez',
      duo('a', 3 + t, 'b', 9 - t) + big('Soma · ' + (3 + t + 9 - t)),
      step('mov', 'Operações', t, 0, 18),
    )
  }
  if (i === 93) return magic()
  if (i === 85)
    return panel(
      'Toque para alternar as listras',
      svg(
        group(4, (k) => {
          const x = 26 + 90 * k
          return (
            poly(x + ',132 ' + (x + 35) + ',48 ' + (x + 70) + ',132', teal) +
            (S.tri?.includes(k)
              ? ''
              : group(4, (j) =>
                  line(x + 29 - 6 * j, 70 + j * 16, x + 41 + 6 * j, 70 + j * 16, blue, 5),
                )) +
            txt(x + 35, 157, letters[k])
          )
        }),
      ),
      series(range(4), (k) => select('tri', k, letters[k])),
    )
  if (i === 9 || j === 9) return statements(i, j)
  if (j === 3) return trial()
  if (j === 1 || j === 7) {
    const x = S.slant ?? 25
    return panel(
      'Varie a inclinação dos lados',
      svg(
        poly(
          120 +
            x +
            ',35 ' +
            (240 + x) +
            ',35 240,' +
            (35 + Math.sqrt(14400 - x * x)) +
            ' 120,' +
            (35 + Math.sqrt(14400 - x * x)),
          blue,
        ),
      ),
      step('slant', 'Deslocamento', x, 0, 90, 5) +
        note('Cada lado tem comprimento 120. Observe os ângulos.'),
    )
  }
  if (j === 2)
    return panel(
      'Defina um conjunto de notas',
      series([6, 8, 9, 7], (t, k) => num('g' + k, letters[k], S['g' + k] ?? t, 0, 10)),
      note('Mude uma nota para 5 e teste novamente as frases.'),
    )
  if (j === 4)
    return panel(
      'Teste um candidato a maior número',
      big('n + 1 = ' + ((S.n ?? 100) + 1)),
      num('n', 'n', S.n ?? 100, -999999, 999999),
    )
  const x = S.val ?? 3,
    y = S.otherP ?? 5
  return panel(
    j === 5 ? 'Teste as duas condições' : 'Experimente valores primos',
    matrix(6, 24, (k) => cell(k + 1, change('val', k + 1), x === k + 1)),
    j === 5
      ? duo('Resto por 3', x % 3, 'Resto por 9', x % 9)
      : duo(
          'Número ' + x,
          x > 1 && !factor(x) ? 'Primo' : 'Não primo',
          j === 6 ? 'Soma com ' + y : 'Paridade',
          j === 6 ? x + y : x % 2 ? 'Ímpar' : 'Par',
        ),
  )
}
function pairEdge(k) {
  const p = S.pairs || []
  edit({ pairs: p.includes(k) ? p.filter((x) => x !== k) : [...p, k], a: null })
}
function board5(knight) {
  const a = S.path5 || [],
    last = a.at(-1)
  return panel(
    knight ? 'Toque para saltar em L' : 'Cubra duas casas vizinhas por vez',
    matrix(
      5,
      25,
      (k) =>
        cell(
          a.includes(k) ? a.indexOf(k) + 1 : '·',
          'boardMove(' + k + ',' + knight + ')',
          a.includes(k),
          k % 2 ? 'shade' : '',
        ),
      54,
    ),
    flex(
      btn('Desfazer', 'edit({path5:S.path5.slice(0,-1)})', false, !a.length ? 'disabled' : '') +
        readout('Casas', a.length + ' / 25'),
    ),
  )
}
function boardMove(k, knight) {
  const a = S.path5 || [],
    l = a.at(-1),
    dx = Math.abs((k % 5) - (l % 5)),
    dy = Math.abs(Math.floor(k / 5) - Math.floor(l / 5))
  if (a.includes(k)) return msg('Essa casa já foi usada.')
  if (a.length && (knight ? dx * dy !== 2 : a.length % 2 && dx + dy !== 1))
    return msg(
      knight
        ? 'Salte duas casas num sentido e uma no outro.'
        : 'Escolha uma casa que compartilhe um lado.',
    )
  edit({ path5: [...a, k] })
}
function compare(title, l, a, r, f, start, max, inc = 1) {
  const x = S.value ?? start,
    b = f(x),
    m = Math.max(a, b, 1)
  tip = 'Teste um valor de x. Se a segunda barra ficar menor, como você deve ajustar o valor?'
  return panel(
    title,
    info(l, fmt(a), m, blue) + info(r, fmt(b), m, teal) + big('x = ' + fmt(x)),
    flex(
      btn('−', change('value', Math.max(0, x - inc)), false, x <= 0 ? 'disabled' : '') +
        num('value', 'Teste x', x, 0, max, inc) +
        btn('+', change('value', Math.min(max, x + inc)), false, x >= max ? 'disabled' : ''),
    ),
  )
}
function algebra(i, j, n) {
  if (i === 3) {
    if (j === 0) {
      const a = S.a ?? 3,
        b = S.b ?? 6
      return panel(
        'Troque as posições',
        big('' + a + b + ' → ' + b + a) + duo('Soma', a + b, 'Aumento', 9 * (b - a)),
        flex(num('a', 'Dezenas', a, 1, 9) + num('b', 'Unidades', b, 0, 9)),
      )
    }
    if (j === 1)
      return compare(
        'x é a capacidade em litros',
        'Acréscimo',
        120,
        '4x/5 − 3x/5',
        (x) => x / 5,
        300,
        2000,
        10,
      )
    if (j === 2)
      return compare(
        'x horas de funcionamento',
        'Tanque cheio',
        1,
        'x/6 + x/3',
        (x) => x / 6 + x / 3,
        1,
        6,
        0.25,
      )
    if (j === 3)
      return compare(
        'Teste um total x de sócios',
        'Mulheres que saem',
        10,
        '2x/3 − (x − 10)/2',
        (x) => (2 * x) / 3 - (x - 10) / 2,
        24,
        300,
        3,
      )
    if (j === 4)
      return compare('Compare a diferença', 'Meta', 18, 'x − x/3', (x) => x - x / 3, 12, 90)
    if (j === 5) {
      const x = S.x ?? 2,
        k = S.k ?? 3
      return panel(
        'Mude k e teste mais de um x',
        duo('2x + k', 2 * x + k, '2x + 6', 2 * x + 6),
        flex(num('x', 'x', x, -99, 99) + num('k', 'k', k, -99, 99)),
      )
    }
    if (j === 6) {
      const x = S.x ?? 30,
        y = S.y ?? 80
      return panel(
        'Confira as duas balanças',
        duo('3 maçãs', 3 * x, 'Pera + 60 g', y + 60) + duo('Maçã + pera', x + y, 'Meta', 180),
        flex(num('x', 'Maçã (g)', x, 1, 180) + num('y', 'Pera (g)', y, 1, 180)),
      )
    }
    if (j === 7) {
      const t = S.time ?? 0,
        v = S.speed ?? 15
      return panel(
        'Quando a cauda sai do túnel?',
        svg(
          box(100, 49, 200, 73, '#cccfe1') +
            txt(200, 35, 'Túnel · 1.000 m') +
            box(60 + v * t * 0.2, 86, 40, 30, teal) +
            line(20, 120, 380, 120, blue) +
            txt(200, 155, 'Frente · ' + v * t + ' m   /   Cauda · ' + (v * t - 200) + ' m'),
        ),
        flex(
          num('time', 'Segundos', t, 0, 60) +
            num('speed', 'm/s', v, 1, 25) +
            btn('Aos 60 s', 'edit({time:60})'),
        ),
      )
    }
  }
  if (i === 3 || i === 91) {
    const a = S.a ?? 2,
      b = S.b ?? 8,
      x = S.x ?? 1,
      y = S.y ?? 2,
      px = (x) => 130 + 24 * x,
      py = (y) => 148 - 22 * y
    return panel(
      'x + y = 4   /   ' + a + 'x + 2y = ' + b,
      svg(
        line(41, 148, 351, 148, blue) +
          line(130, 5, 130, 180, blue) +
          line(px(-2), py(6), px(5), py(-1), pink, 5) +
          line(px(-2), py(b / 2 + a), px(6), py(b / 2 - 3 * a), teal) +
          point(px(x), py(y), 6, gold),
      ) + duo('x + y', x + y, a + 'x + 2y', a * x + 2 * y),
      flex(
        num('a', 'a', a, 1, 4) +
          num('b', 'b', b, 1, 12) +
          num('x', 'x', x, -2, 6, 0.5) +
          num('y', 'y', y, -1, 6, 0.5),
      ),
    )
  }
  if (i === 8) return trick()
  if (i === 10) return ads(j)
  if (i === 119) {
    const a = S.start ?? 100,
      b = S.rate ?? 20,
      c = S.drop ?? 20,
      t = a * (1 + b / 100),
      u = t * (1 - c / 100)
    tip = 'Identifique a base de cada mudança. Ela é a mesma antes e depois do primeiro ajuste?'
    return panel(
      'Compare as bases',
      info('Início', fmt(a), t, blue) +
        info('Após o aumento', fmt(t), t, teal) +
        info('Após o desconto', fmt(u), t, pink),
      flex(
        num('start', 'Início', a, 1, 99999) +
          num('rate', 'Aumento %', b, 0, 200) +
          num('drop', 'Desconto %', c, 0, 100),
      ),
    )
  }
  if (i === 11) return recipe()
  if (i === 14 && j === 9) {
    const a = S.serves ?? 4,
      b = S.target ?? 8,
      c = S.qty ?? 200,
      m = S.mode ?? 0
    return panel(
      i === 11 ? 'Redimensione uma receita' : 'Compare os modelos',
      duo(
        'Antes · ' + a,
        c,
        'Depois · ' + b,
        fmt(m === 0 ? (c * b) / a : m === 1 ? (c * a) / b : c),
      ) + tab(['Direta', 'Inversa', 'Fixa']),
      flex(
        num('serves', 'Antes', a, 1, 100) +
          num('target', 'Depois', b, 1, 100) +
          num('qty', i === 11 ? 'Ingrediente' : 'Quantidade', c, 1, 5000, 0.5),
      ),
    )
  }
  if (i === 14) {
    if ([0, 2, 4, 7].includes(j)) {
      const [a, total, t] = {
          0: [[2, 5], 350, 'Reais'],
          2: [[3, 1], 2000, 'Mililitros'],
          4: [[2, 3, 5], 150, 'Lucro em reais'],
          7: [[9, 1], 2500, 'Gramas'],
        }[j],
        x = S.unit ?? 10
      return panel(
        'Determine o valor de uma parte',
        weighted(a) +
          duo(t, total, 'Soma das partes', sum(a) * x) +
          series(a, (u, k) => readout(letters[k], fmt(u * x))),
        num('unit', 'Valor por parte', x, 0, total, 0.5),
      )
    }
    if (j === 1 || j === 6) {
      const [a, b, c, d, e] = j === 1 ? [6, 5, 300, 9, 4] : [8, 6, 960, 12, 3],
        r = S.rate ?? 5,
        h = S.days ?? e
      return panel(
        'Produção por unidade e por dia',
        duo(a + ' × ' + b + ' × taxa', a * b * r, d + ' × ' + h + ' × taxa', d * h * r) +
          note('A primeira equipe produziu ' + c + ' peças.'),
        flex(num('rate', 'Taxa', r, 1, 200) + num('days', 'Dias · 2ª equipe', h, 1, 30)),
      )
    }
    if (j === 3)
      return compare(
        'Distância real x em quilômetros',
        '8 × 2.500.000 cm',
        20000000,
        'x × 100.000 cm',
        (x) => x * 1e5,
        100,
        500,
        10,
      )
    return compare(
      'Distância x em quilômetros',
      'Litros disponíveis',
      45,
      'Consumo · x × 20/100',
      (x) => x * 0.2,
      100,
      500,
      5,
    )
  }
  if (i === 92 || (i >= 127 && i <= 130) || i === 136) {
    const a = S.a ?? 48,
      b = S.b ?? (i === 92 ? 18 : i === 136 ? 7 : n[0]),
      q = S.q ?? (i === 136 ? 175 : 3),
      t = i === 92 ? a : i === 136 ? 1234 : (q + 1) * b,
      r = t % b
    tip = 'O resto precisa ser menor que o divisor. Quantos grupos inteiros ainda cabem?'
    return panel(
      i === 92 ? 'Aplique o algoritmo de Euclides' : 'Divisão em grupos',
      big(
        t +
          ' = ' +
          b +
          ' × ' +
          (i === 92 ? Math.floor(t / b) : q) +
          ' + ' +
          (i === 92 ? r : t - q * b),
      ) +
        (i === 92
          ? big('(' + t + ', ' + b + ') → (' + b + ', ' + r + ')')
          : note(
              i === 136
                ? 'Verifique se todos os passageiros têm lugar.'
                : 'Troque o resto por mais um grupo.',
            )),
      i === 92
        ? flex(
            num('a', 'a', a, 1, 999) +
              num('b', 'b', b, 1, 999) +
              btn('Próximo par', 'edit({a:' + b + ',b:' + r + '})', false, !r ? 'disabled' : ''),
          )
        : step('q', 'Quociente', q, 0, i === 136 ? 177 : 20) +
            (i !== 136
              ? btn('Reagrupar', change('reg', !S.reg), S.reg) +
                (S.reg ? big(t + ' = ' + b + ' × ' + (q + 1) + ' + 0') : '')
              : ''),
    )
  }
  if (i >= 99 && i <= 102) {
    const a = S.a ?? 5,
      b = n[0]
    return panel(
      'Transfira ' + b + ' peças',
      duo('Menor', a + ' → ' + (a + b), 'Maior', 3 * a + ' → ' + (3 * a - b)) +
        bar(a + b, 4 * a, 'Menor', blue) +
        bar(3 * a - b, 4 * a, 'Maior', teal),
      step('a', 'Menor no início', a, Math.ceil(b / 3), 25),
    )
  }
  if (i === 103) {
    const t = S.size ?? 9
    return panel(
      'Toque na pessoa de referência',
      series(range(t), (k) => btn(k + 1, change('idx', k), k === S.idx)),
      step('size', 'Pessoas', t, 5, 16) +
        (S.idx < t ? duo('Pela esquerda', S.idx + 1, 'Pela direita', t - S.idx) : ''),
    )
  }
  if (i >= 104 && i <= 107) {
    const a = n[0],
      t = S.seqN || 0,
      x = [a, a / 2, a / 3][t],
      y = [a, (2 * a) / 3, a / 3][t]
    return panel(
      'Compare as duas sequências',
      info('A · metade, depois um terço', x, a, blue) +
        info('B · um terço, depois metade', y, a, teal),
      tab(['Início', '1ª retirada', '2ª retirada'], 'seqN'),
    )
  }
  if (i >= 108 && i <= 111) {
    const x = n[0],
      k = S.test ?? x
    return panel(
      'Bloco · ★   ●   ■',
      matrix(3, 6, (t) => cell(x + t, "mark('sym'," + t + ')', S.sym?.includes(t))),
      step('test', 'Posição', k, 1, 120) + big('Resto por 3 · ' + (k % 3)),
    )
  }
  if (i === 131)
    return panel(
      'A mesma fita',
      strip(12, 'short') + strip(6, 'long'),
      readout('Blocos pequenos', S.short?.length || 0) +
        readout('Blocos grandes', S.long?.length || 0),
    )
  if (i === 132)
    return panel(
      'Datas e intervalos',
      matrix(
        3,
        6,
        (k) =>
          cell(
            ['28 abr', '29 abr', '30 abr', '1 mai', '2 mai', '3 mai'][k],
            "mark('date'," + k + ')',
            S.date?.includes(k),
          ),
        92,
      ),
      step('days', 'Dias passados', S.days ?? 0, 0, 5) +
        big(['28 abr', '29 abr', '30 abr', '1 mai', '2 mai', '3 mai'][S.days ?? 0]),
    )
  if (i === 134)
    return panel(
      'Compare as representações',
      svg(
        S.reg
          ? group(10, (k) => box(78 + 25 * k, 32, 19, 126, teal))
          : box(135, 30, 130, 130, blue),
      ) + big(S.reg ? '10 × 10' : '1 × 100'),
      btn('Trocar', change('reg', !S.reg)),
    )
  if (i === 135) {
    const x = S.part ?? 10
    return panel(
      'Divida a área em dois retângulos',
      svg(
        box(70, 24, 260, 140, teal) + box(70, 24, (260 * x) / 14, 140, blue) + txt(200, 18, '26'),
      ) + big('26 × ' + x + ' + 26 × ' + (14 - x)),
      step('part', 'Grupos', x, 1, 13),
    )
  }
  throw Error('Sem modelo ' + i + ' ' + j)
}
function rectangles(a, b, s) {
  const k = S.scale ?? s,
    h = S.h ?? b * k,
    d = Math.min(142 / Math.max(a, a * k), 120 / Math.max(b, h))
  tip = 'Compare largura com largura e altura com altura. O que acontece se só um fator mudar?'
  return panel(
    'Lados correspondentes',
    svg(
      box(99 - (a * d) / 2, 148 - b * d, a * d, b * d, blue) +
        box(288 - (a * k * d) / 2, 148 - h * d, a * k * d, h * d, teal) +
        txt(99, 172, a + ' × ' + b) +
        txt(288, 172, fmt(a * k) + ' × ' + fmt(h)),
    ) + duo('Razão das bases', fmt(k), 'Razão das alturas', fmt(h / b)),
    step('scale', 'Escala', k, 1, 4) +
      (D.i === 18
        ? ''
        : flex(num('h', 'Altura da cópia', h, 1, 48) + btn('Manter razão', 'edit({h:undefined})'))),
  )
}
function geometry(i, j, n) {
  if (
    i === 12 ||
    (i === 16 && j === 9) ||
    (i === 15 && [2, 4, 6].includes(j)) ||
    (i === 16 && j === 4)
  ) {
    const [a, b, c] =
      i === 15
        ? { 2: [2, 5, 7.5], 4: [1.6, 3, 30], 6: [1.8, 2, 6] }[j]
        : i === 16 && j === 4
          ? [1.7, 3.4, 30]
          : [1.6, 2, 8]
    const A = S.A ?? a,
      B = S.B ?? b,
      C = S.C ?? c,
      X = S.X ?? 3
    tip =
      i === 15 && j === 6
        ? 'Some a distância até o poste com o comprimento da sombra para obter a base maior.'
        : 'Confira se as razões entre altura e base são iguais. Use a mesma unidade para as duas bases.'
    const d = 145 / Math.max(A, B, X, C)
    return panel(
      'Ajuste os triângulos até igualar as razões',
      svg(
        poly('20,163 ' + (20 + B * d) + ',163 20,' + (163 - A * d), blue) +
          poly('215,163 ' + (215 + C * d) + ',163 215,' + (163 - X * d), teal) +
          txt(20 + (B * d) / 2, 184, fmt(B)) +
          txt(215 + (C * d) / 2, 184, fmt(C)),
      ) + duo('Altura / base', fmt(A / B), 'x / base', fmt(X / C)),
      flex(
        num('A', 'Altura', A, 0.1, 200, 0.1) +
          num('B', 'Base 1', B, 0.1, 200, 0.1) +
          num('C', 'Base 2', C, 0.1, 200, 0.1) +
          num('X', 'x', X, 0.1, 200, 0.1),
      ),
    )
  }
  if ((i === 15 && j === 9) || i === 120) return rectangles(4, 3, 2)
  if (i === 15 && j === 1)
    return compare('Compare as razões dos segmentos', '5 ÷ 3', 5 / 3, 'x ÷ 6', (x) => x / 6, 4, 30)
  if (i === 15 || i === 70 || (i === 16 && j === 6)) {
    const f = S.pct ?? (i === 15 && j === 0 ? 40 : i === 15 && [3, 7].includes(j) ? 100 / 3 : 50),
      t = f / 100,
      y = 20 + 138 * t
    tip = 'Compare distâncias medidas a partir do vértice. Use o lado inteiro no denominador.'
    return panel(
      i === 16 ? 'Corte pelo eixo do cone' : 'Mova a paralela à base',
      svg(
        poly('200,20 72,158 328,158', blue) +
          poly('200,20 ' + (200 - 128 * t) + ',' + y + ' ' + (200 + 128 * t) + ',' + y, teal) +
          line(200 - 128 * t, y, 200 + 128 * t, y, pink, 4) +
          txt(200, 15, 'A') +
          txt(65, 179, 'B') +
          txt(335, 179, 'C') +
          txt(180 - 128 * t, y + 4, 'D') +
          txt(220 + 128 * t, y + 4, 'E'),
      ) + big('AD / AB = ' + fmt(t)),
      series([25, 100 / 3, 40, 50, 75], (u, k) =>
        btn(['1/4', '1/3', '2/5', '1/2', '3/4'][k], change('pct', u), u === f),
      ),
    )
  }
  if (i === 16 && j === 2)
    return compare(
      'Converta a medida real em metros',
      '75 × 40 cm',
      3000,
      'x × 100 cm',
      (x) => x * 100,
      10,
      90,
    )
  if (i === 16 && j === 5)
    return compare(
      'A razão entre os lados se mantém',
      '18 ÷ 12',
      1.5,
      'x ÷ 8',
      (x) => x / 8,
      6,
      30,
      0.5,
    )
  if (i === 16 && (j === 3 || j === 7 || j === 0)) {
    const k = S.k ?? (j === 7 ? 2 : 1),
      h = S.h ?? k
    return panel(
      'Semelhança de triângulos',
      svg(
        poly('35,156 115,156 35,96', blue) +
          poly('196,156 ' + (196 + 80 * k) + ',156 196,' + (156 - 60 * h), teal),
      ) + duo('Fatores dos catetos', fmt(k) + ' e ' + fmt(h), 'Fator da área', fmt(k * h)),
      flex(
        num('k', 'Base ×', k, 0.5, 2.25, 0.25) +
          (j === 0 ? num('h', 'Altura ×', h, 0.5, 2.25, 0.25) : ''),
      ),
    )
  }
  if (i === 67) {
    const trios = [
        [5, 7, 9],
        [6, 8, 10],
        [9, 12, 15],
      ],
      [x, y, z] = trios[S.trio ?? 0],
      p = (x * x + z * z - y * y) / (2 * z),
      h = Math.sqrt(x * x - p * p),
      s = 250 / z
    tip = 'Some os quadrados dos dois lados menores. Compare com o quadrado do maior.'
    return panel(
      'Compare os quadrados dos lados',
      svg(
        poly('75,165 ' + (75 + p * s) + ',' + (165 - h * s) + ' 325,165', blue) +
          txt(200, 185, z) +
          txt(62 + (p * s) / 2, 160 - (h * s) / 2, x) +
          txt(212 + (p * s) / 2, 160 - (h * s) / 2, y),
      ) +
        duo(
          x + '² + ' + y + '²',
          S.unfold || win ? x * x + y * y : '?',
          z + '²',
          S.unfold || win ? z * z : '?',
        ),
      series(trios, (t, k) => btn(t.join(', '), change('trio', k), k === (S.trio ?? 0))) +
        (S.unfold || win ? '' : flex(reveal())),
    )
  }
  if (i === 16 || i === 121) {
    return panel(
      'Base e altura perpendicular',
      svg(
        poly('102,166 294,166 102,22', blue) +
          (S.copy ? poly('294,22 294,166 102,22', teal) : '') +
          txt(200, 185, '8') +
          txt(84, 95, '6') +
          txt(224, 82, '10') +
          (S.alt ? line(102, 166, 171.12, 73.84, pink, 4) : ''),
      ) + big(i === 121 ? 'Uma cópia completa a figura?' : '8 × 6 ÷ 2 = 10 × h ÷ 2'),
      flex(
        btn('Juntar cópia', change('copy', !S.copy), S.copy) +
          btn('Outra altura', change('alt', !S.alt), S.alt),
      ),
    )
  }
  if (i === 66) {
    const x = S.apex ?? 180,
      A = 180 - (Math.atan2(130, x - 75) * 180) / Math.PI,
      B = (Math.atan2(130, 285 - x) * 180) / Math.PI
    return panel(
      'Desloque o vértice A',
      svg(
        poly('75,155 285,155 ' + x + ',25', blue) +
          line(285, 155, 380, 155, pink) +
          txt(x, 18, 'A') +
          txt(70, 177, 'B') +
          txt(285, 177, 'C'),
      ) +
        duo(
          'Internos A + B',
          Math.round(A - B) + '° + ' + Math.round(180 - A) + '°',
          'Externo em C',
          Math.round(A - B) + Math.round(180 - A) + '°',
        ),
      step('apex', 'Posição', x, 95, 265, 5),
    )
  }
  if (i === 68 || i === 90) {
    const r = S.r ?? 1,
      h = S.h ?? 1
    return panel(
      'Multiplique as dimensões',
      svg(
        circle(93, 95, 37, blue) +
          circle(280, 95, 37 * r, teal) +
          line(280, 95, 280 + 37 * r, 95, teal),
      ),
      step('r', 'Raio ×', r, 0.5, 2, 0.5) +
        (i === 90 ? step('h', 'Altura ×', h, 0.5, 2, 0.5) : '') +
        duo('Área ×', r * r, i === 90 ? 'Volume ×' : 'Comprimento ×', i === 90 ? r * r * h : r),
    )
  }
  if (i === 94) {
    const x = S.x ?? 0
    return panel(
      'Mova um vértice do hexágono',
      svg(poly('80,95 140,22 260,22 ' + (320 + x) + ',95 260,168 140,168', teal)),
      step('x', 'Deslocamento', x, -45, 60, 5) +
        note('A soma dos ângulos mudou ao mover o vértice?'),
    )
  }
  if (i === 122) {
    const a = S.stack || [2, 0, 0, 2],
      front = [Math.max(a[0], a[2]), Math.max(a[1], a[3])],
      side = [Math.max(a[0], a[1]), Math.max(a[2], a[3])]
    return panel(
      'Toque nas pilhas para mudar a altura',
      blocks(
        2,
        2,
        2,
        range(8).map((k) => (k < 4 ? (a[k] > 0 ? 2 : 0) : a[k - 4] > 1 ? 1 : 0)),
      ) +
        matrix(2, 4, (k) =>
          cell(
            a[k],
            change('stack', JSON.stringify(a.map((u, x) => (x === k ? (u + 1) % 3 : u)))),
            !!a[k],
          ),
        ),
      duo('Frente', front.join(' · '), 'Lado', side.join(' · ')) + readout('Cubos', sum(a)),
    )
  }
  if (i === 133) {
    const a = S.w || 3,
      b = 12 / a,
      d = Math.min(32, 155 / b, 330 / a)
    return panel(
      'Reorganize 12 quadrados',
      svg(
        group(12, (k) =>
          box(
            200 + ((k % a) - a / 2) * d,
            94 + (Math.floor(k / a) - b / 2) * d,
            d - 1,
            d - 1,
            teal,
          ),
        ),
      ) + big(a + ' × ' + b + ' · perímetro ' + (2 * a + 2 * b)),
      series([1, 2, 3, 4, 6, 12], (v) => btn('Base ' + v, change('w', v), v === a)),
    )
  }
  throw Error('Geometria ' + i)
}
function shelf() {
  const code = S.code || '',
    pool = S.pool || [],
    a = [blue, '#ae3e72', teal, '#6544b6', '#b45115'],
    h = [104, 119, 95, 112, 126]
  tip =
    'Depois de colocar o primeiro livro, quantos ainda estão disponíveis? Multiplique as opções de cada posição.'
  const draw = (x, t) => {
    const k = letters.indexOf(t),
      y = 146 - h[k]
    return (
      box(x, y, 50, h[k], a[k]) +
      box(x + 5, y + 6, 6, h[k] - 13, '#ffffff28') +
      line(x + 5, y + 14, x + 45, y + 14, '#ffe8ab', 2) +
      line(x + 5, 133, x + 45, 133, '#ffe8ab', 2) +
      '<text x="' +
      (x + 25) +
      '" y="' +
      (y + 7 + h[k] / 2) +
      '" text-anchor="middle" style="font-size:23px;fill:white">' +
      t +
      '</text>'
    )
  }
  return panel(
    'Ordene os livros na prateleira',
    svg(
      group(5, (k) =>
        code[k]
          ? draw(47 + 64 * k, code[k])
          : '<rect x="' +
            (47 + 64 * k) +
            '" y="28" width="50" height="118" rx="6" fill="#eeebf9" stroke="#beb4df" stroke-width="2" stroke-dasharray="5 4"/>' +
            txt(72 + 64 * k, 95, k + 1 + 'º'),
      ) +
        box(25, 147, 350, 11, '#916345') +
        box(35, 158, 330, 6, '#c68f65'),
    ) +
      series(range(5), (k) =>
        btn(
          letters[k],
          "edit({code:'" + code + letters[k] + "'})",
          false,
          'style="background:' +
            a[k] +
            ';border-color:' +
            a[k] +
            ';color:white" ' +
            (code.includes(letters[k]) ? 'disabled' : ''),
        ),
      ),
    flex(
      btn('Desfazer', "edit({code:'" + code.slice(0, -1) + "'})", false, !code ? 'disabled' : '') +
        btn(
          'Registrar fila',
          "edit({pool:[...(S.pool||[]),'" + code + "'],code:''})",
          false,
          code.length !== 5 || pool.includes(code) ? 'disabled' : '',
        ),
    ) +
      note(
        code.length === 5
          ? pool.includes(code)
            ? 'Você já registrou esta fila.'
            : 'Fila completa. Quantas outras você consegue formar?'
          : pool.length
            ? 'Filas distintas · ' + pool.length + ' — ' + pool.slice(-4).join(' · ')
            : 'Escolha um livro para a ' +
              (code.length + 1) +
              'ª posição. Restam ' +
              (5 - code.length) +
              ' ' +
              (code.length === 4 ? 'opção.' : 'opções.'),
      ),
  )
}
function proofCards(i) {
  const steps =
    i === 35
      ? [
          'Compare a soma com o mínimo',
          'Escolha o menor elemento',
          'Use que os dois termos são positivos',
        ]
      : i === 37
        ? ['Examine cada operação', 'Compare com o destino', 'Identifique a paridade inicial']
        : [
            'Conclua sobre a paridade',
            'Represente um inteiro qualquer',
            'Localize um fator 2 ou resto 1',
          ]
  const order = S.proof || []
  return (
    '<details class="prior" ' +
    (S.proof ? 'open' : '') +
    '><summary>Organizar minha prova</summary>' +
    note('Toque na ordem em que pretende explicar. Toque novamente para retirar.') +
    '<div class="ord">' +
    steps
      .map((t, k) =>
        btn(
          '<span>' + (order.includes(k) ? order.indexOf(k) + 1 : '·') + '</span>' + t,
          "mark('proof'," + k + ')',
          order.includes(k),
        ),
      )
      .join('') +
    '</div></details>'
  )
}

const stage = document.querySelector('article')
get('check').onclick = mainAction
function mainAction() {
  if (get('check').classList.contains('jumpTo')) {
    const a = get('answer'),
      top = stage.getBoundingClientRect().top
    stage.scrollTop += Math.max(0, a.getBoundingClientRect().top - top - 42)
    mobileCheck()
    return
  }
  verify()
}
function mobileCheck() {
  if (get('play').inert) return
  if (get('play').hidden || !D) return
  const c = get('check'),
    a = get('answer'),
    r = a.getBoundingClientRect(),
    sr = stage.getBoundingClientRect()
  const jump =
    !win &&
    !review &&
    !String(ans).trim() &&
    a.children.length &&
    r.top + Math.min(r.height, 55) > sr.bottom + 2 &&
    stage.scrollTop + stage.clientHeight < stage.scrollHeight - 3
  const label = jump
    ? 'Responder ↓'
    : win
      ? lastStep()
        ? 'Desafio final →'
        : 'Continuar →'
      : review
        ? 'Revisei'
        : openQ()
          ? 'Comparar'
          : 'Conferir'
  c.classList.toggle('jumpTo', !!jump)
  if (c.textContent !== label) c.textContent = label
  c.setAttribute('aria-label', jump ? 'Ir para a resposta' : label.replace(' →', ''))
}
function updateSpeech() {
  const s = get('speech'),
    f = get('feedback'),
    n = get('normal')
  s.classList.remove('trim')
  get('expandQ').hidden = true
  n.textContent = D.q
  const short = concisePrompt()
  const long = s.scrollHeight > s.clientHeight + 3 || (!!short && D.i === 47)
  if (long) {
    if (f.hidden) {
      const split = D.q.split('\n\n')
      if (short) n.textContent = short
      else if (split.length > 1)
        n.textContent =
          [
            'Roupas',
            'Mapa do cômodo',
            'Truque numérico',
            'Enigma',
            'Anúncios',
            'Receita',
            'Medição',
          ][D.i - 6] +
          ' · ' +
          split.at(-1)
    } else n.textContent = ''
  }
  get('expandQ').hidden = !long
  if (long) {
    s.classList.add('trim')
    s.scrollTop = 0
    if (f.hidden && s.scrollHeight > s.clientHeight + 3) {
      let words = n.textContent.split(' '),
        l = 0,
        h = words.length
      while (l < h) {
        const m = Math.ceil((h + l) / 2)
        n.textContent = words.slice(0, m).join(' ') + '…'
        if (s.scrollHeight > s.clientHeight + 2) h = m - 1
        else l = m
      }
      n.textContent = words.slice(0, l).join(' ') + '…'
    }
  } else s.scrollTop = 0
}
function fullQuestion() {
  const f = get('feedback')
  openBox(
    '<h2>' +
      games[game][0] +
      '</h2><p class="originalText">' +
      esc(D.q) +
      '</p>' +
      (!f.hidden ? '<p class="expandedReply">' + esc(f.textContent) + '</p>' : '') +
      flex(
        (narracao ? btn('Ouvir', 'readQuestion(true)') : '') +
          btn('Voltar à atividade', 'library.close()'),
      ),
  )
}
get('speech').insertAdjacentHTML(
  'beforeend',
  '<button id="expandQ" hidden onclick="fullQuestion()" aria-label="Ler enunciado e orientação completos">Ler tudo</button>',
)
stage.addEventListener('scroll', mobileCheck, { passive: true })
stage.addEventListener('input', () => requestAnimationFrame(mobileCheck))
window.addEventListener('resize', () => {
  if (!get('play').hidden) {
    updateSpeech()
    mobileCheck()
  }
})

function initialBoard(k, reset) {
  if (!reset && D.i >= 6 && D.i <= 12 && D.j && book.draft[k - 1]) {
    const { labFeedback, reviewed, firstTry, touched, previous, ...a } = book.draft[k - 1].S || {}
    return structuredClone(a)
  }
  return structuredClone(D.lab || {})
}
function pastSteps() {
  return range(D.j)
    .map((j) => {
      const r = book.draft[id - D.j + j]
      return r?.ans
        ? '<details class="prior"><summary>Minha ideia · etapa ' +
            (j + 1) +
            '</summary>' +
            esc(r.ans) +
            '</details>'
        : ''
    })
    .join('')
}
const criteria = {
  6: [
    ['Separei as peças por tipo.', 'Mostrei quantas opções há para cada escolha.'],
    ['Expliquei a regra que criei.', 'Contei as proibições sem repetir pares.'],
    ['Listei um caso pequeno.', 'Comparei a lista com o cálculo por casos.'],
  ],
  7: [
    ['Indiquei origem e unidade.', 'Localizei os três objetos com pares ordenados.'],
    [
      'Indiquei o sentido e o tamanho de cada movimento.',
      'Justifiquei uma distância em linha reta.',
    ],
    [
      'Registrei onde cheguei ao seguir as pistas.',
      'Expliquei uma pista ambígua ou como evitei a ambiguidade.',
    ],
  ],
  8: [
    ['Registrei as operações em ordem.', 'Testei três entradas distintas.'],
    ['Escolhi uma letra para a entrada.', 'Mostrei a expressão após cada operação.'],
    ['Expliquei como desfazer cada passo.', 'Verifiquei quando a inversão falha.'],
  ],
  9: [
    ['Registrei três falas.', 'Indiquei quem fala a verdade.'],
    ['Examinei as oito hipóteses.', 'Expliquei por que só uma funciona.'],
    ['Indiquei a fala alterada.', 'Mostrei como a mudança afeta as soluções.'],
  ],
  10: [
    [
      'Identifiquei os três anúncios e suas fontes.',
      'Indiquei a base de cada taxa ou a informação ausente.',
    ],
    ['Justifiquei minha escolha de base.', 'Comparei o efeito de duas bases diferentes.'],
    ['Expus as bases nas três frases.', 'Expliquei como mudou a interpretação.'],
  ],
  11: [
    ['Mostrei a conta da farinha e a dos ovos.', 'Usei a mesma multiplicação nos dois.'],
    ['Disse o que acompanha o número de pessoas.', 'Expliquei por que o tempo não acompanha.'],
    ['Respondi se o tempo dobra ou não.', 'Expliquei do que o tempo de forno depende.'],
  ],
  12: [
    ['Identifiquei os lados correspondentes.', 'Justifiquei a semelhança pelos ângulos.'],
    ['Escrevi a proporção.', 'Registrei a altura com a unidade.'],
    ['Comparei duas estimativas.', 'Relacionei a diferença às condições da medição.'],
  ],
}
function evidence() {
  const i = D.i,
    j = D.j
  if (i === 0 && !j)
    return (
      'Prateleira · ' + (S.code || 'vazia') + ' · Filas registradas ' + (S.pool || []).join(', ')
    )
  if (i === 0 && j === 7) return 'Casais · ' + (S.line || 'AaBbCc')
  if (S.code || S.pool)
    return 'Sequências · ' + [...(S.pool || []), S.code].filter(Boolean).join(', ')
  if (S.routes || S.route)
    return 'Percurso · ' + (S.route || 'início') + ' · Registrados ' + (S.routes || []).join(', ')
  if (i === 17)
    return (
      'L · linha ' +
      (S.pieceRow + 1) +
      ', coluna ' +
      (S.pieceColumn + 1) +
      ' · giro ' +
      S.pieceTurn * 90 +
      '°'
    )
  if (i === 27 || i === 28 || S.seats)
    return 'Ordem · ' + (S.seats || range(S.count || 4)).map((x) => letters[x]).join('')
  if (i === 29)
    return (
      'Rotas · ' + S.selected.map((k) => k.replaceAll('A', 'D').replaceAll('B', 'C')).join(', ')
    )
  if (i === 31 || S.positions)
    return 'Fichas · ' + (S.positions || []).map((x) => letters[x]).join('')
  if (i >= 38 && i <= 43)
    return (
      'Movimentos · ' +
      S.actions.map(({ first, second }) => first + 1 + ' e ' + (second + 1)).join(' → ') +
      ' · ' +
      get('board').querySelector('.viz .flex').innerText.replaceAll('\n', ' / ')
    )
  if (i === 7 || i === 2 || i === 69) return get('board').querySelector('.note')?.innerText || ''
  if (i === 122) return 'Alturas · ' + (S.stack || [2, 0, 0, 2]).join(' / ')
  if (i === 47) return S.shape + ' · corte ' + S.cut + '% · raio ' + S.radius + ' cm'
  if (i === 6)
    return (
      'Excluídos · ' +
      (S.ban || [])
        .map((k) => letters[Math.floor(k / (S.bottom ?? 3))] + ((k % (S.bottom ?? 3)) + 1))
        .join(', ')
    )
  if (S.path5)
    return 'Casas · ' + S.path5.map((k) => letters[k % 5] + (1 + Math.floor(k / 5))).join(' → ')
  if (S.tricks) return 'Testes · ' + S.tricks.join(' / ')
  return ''
}
function firstHint() {
  const { i, j } = D
  if (i === 0 && j === 7)
    return 'Pense em cada casal como um bloco. Depois de ordenar os três blocos, veja o que muda ao inverter apenas um casal.'
  if (i === 1 && j === 5)
    return 'Pares de mesma paridade dão soma par. Separe as duplas em duas listas.'
  if (i === 4 && j === 9)
    return 'Conte cada aperto pelas duas pessoas que participaram. O total de participações precisa ser par.'
  if (i === 5 && j === 1)
    return 'Observe como muda a diferença entre duas cores. Qual é seu resto na divisão por 3?'
  if (i === 5 && j === 6)
    return 'Teste a pilha com quatro palitos e veja qual quantidade você quer deixar para o outro jogador.'
  if (i === 11)
    return j === 2
      ? 'As duas fôrmas entram no forno ao mesmo tempo. A massa de cada uma ficou mais alta?'
      : 'Calcule quanto vai para uma pessoa. Depois multiplique pelo novo número de pessoas.'
  if (i === 17) return 'Observe a casa no canto do L. Quais cores tocam os dois lados dela?'
  if (i === 31 || (i >= 54 && i <= 57))
    return 'Tente colocar o mesmo número em cada caixa, sem alcançar o limite. O que acontece ao acrescentar uma ficha?'
  if (i === 34 || i === 36)
    return 'Uma implicação é falsa só quando parte de uma hipótese verdadeira e chega a uma conclusão falsa.'
  if (i === 45)
    return 'Imagine a tabela de uma turma em que ninguém resolveu todos os problemas. O que deve faltar em cada linha?'
  if (i === 47)
    return 'Identifique o raio da seção antes de elevar ao quadrado. Use π com várias casas e só arredonde no fim.'
  if (i === 83)
    return 'Diferencie as faces do primeiro dado das do segundo. Por exemplo, (1, 6) e (6, 1) são dois resultados.'
  if (i >= 86 && i <= 89)
    return 'Compare as mudanças, não só os valores finais. Subtraia a medida anterior da nova.'
  if (i === 93)
    return 'Some as duas diagonais, a linha central e a coluna central. Quantas vezes você contou o centro?'
  if (i === 103) return 'Ocupe um lugar na fila. Você entra nas duas contagens?'
  if (i === 122)
    return 'Em cada direção, a vista mostra a pilha mais alta. Tente retirar cubos sem mudar essas alturas.'
  if (i === 136)
    return 'Se ainda houver passageiros em pé após encher todos os veículos, de quantos lugares você precisa?'
  return ''
}
function nextHint() {
  const { i, j } = D
  if (i === 0 && !j)
    return 'Para três livros, fixe um na primeira posição. Existem duas maneiras de ordenar os outros dois. Repita para os demais primeiros livros.'
  if ((i === 1 && j === 0) || (i >= 116 && i <= 118))
    return 'Escolha as posições dos passos para cima. Os demais passos serão para a direita.'
  if (i === 32) return 'Experimente o valor que deixa n ou o termo vizinho igual a 41.'
  if (i === 137 && j === 1)
    return 'A peça 3 pode formar uma barra inteira na base, com o quarto cubo na fileira central da mesma camada.'
  return ''
}
function diagnose() {
  const { i, j } = D,
    x = number(ans)
  if (i === 0 && !j && x === 25)
    return 'Depois de escolher um livro, ele sai das opções. Experimente preencher duas posições e observe quantos restam.'
  if (i === 0 && !j && x === 24)
    return 'Você contou as ordens com o primeiro livro fixo. Quantos livros diferentes podem ocupar essa posição?'
  if (i === 1 && j === 1 && x === 300)
    return 'Os múltiplos de 10 foram retirados duas vezes. Veja o que acontece entre 1 e 20.'
  if (i === 2 && j === 1 && x === 14)
    return 'Você somou os dois catetos. Falta o segmento que fecha o triângulo.'
  if (i === 4 && j === 6 && x === 132)
    return 'Cada partida aparece na lista de dois times. Reveja o total.'
  if (i === 13 && j === 3 && x === 41)
    return 'Esse valor gera um composto, mas a pergunta pede o menor. Teste o anterior.'
  if (i === 17 && x === 3)
    return 'São três casas. A pergunta é sobre a quantidade de cores diferentes.'
  if (i === 23)
    return 'Confira os dois restos no painel. Se os dois coincidirem, procure um número menor que também os satisfaça.'
  if (i === 46)
    return 'Ajuste cada pedido até cobrir a meta após a perda. Compare os totais desse par de pedidos.'
  if (i === 47)
    return 'Confira se usou o raio da seção e arredonde a área para quatro casas decimais.'
  if (i === 137 && !j && x === 9)
    return 'Você contou uma camada. Quantas camadas iguais tem o bloco?'
  return ''
}
function concisePrompt() {
  const { i, j, transfer: v } = D
  if (i === 47)
    return v
      ? 'O corte do cone fica a ' +
          S.cut +
          '% da altura a partir do vértice. Qual é a área da seção circular?'
      : 'Corte o cilindro paralelamente à base. Qual é a área da seção circular? Ela muda se você deslocar o corte?'
  if (i === 17)
    return 'Gire e mova a peça em L. Quantas cores ela cobre? Conte as casas de cada cor e explique por que o padrão se mantém.'
  if (i === 22 || i === 24)
    return (
      'Parta de ' +
      S.n +
      ' e some ou subtraia ' +
      S.step +
      ' a cada salto. É possível chegar a ' +
      S.other +
      '? Justifique pelo resto.'
    )
  if (i === 23)
    return 'Qual é o menor inteiro não negativo com os dois restos pedidos? Se não existir, escreva “nenhum”.'
  if (i === 29)
    return (
      'Quantas rotas têm ' +
      (v ? '3 passos D e 1 passo C' : '2 passos D e 2 passos C') +
      ' sem dois C seguidos? Marque as rotas válidas.'
    )
  if (i === 46)
    return 'Qual oferta atende à meta pelo menor custo? Compare pacotes inteiros, perdas e frete por pedido.'
  if (i === 19 || i === 20)
    return 'Cada serviço cobra uma taxa fixa e um valor por viagem. Para qual número inteiro de viagens os custos se igualam?'
  if (i === 25)
    return 'Quantos números atendem às suas regras? Lembre que o primeiro dígito não pode ser zero.'
  if (i === 30)
    return 'Quantas senhas atendem às regras escolhidas? O zero vale no início. Experimente exigir um dígito.'
  if (i === 18)
    return 'O que garante a semelhança dos retângulos? Explique por que comparar um único par de lados não basta.'
  if (i === 35)
    return 'Em um conjunto finito e não vazio de inteiros positivos, por que o menor não pode ser soma de dois elementos do conjunto?'
  if (i === 37)
    return (
      'Você começa em ' +
      (v ? 4 : 2) +
      ' e pode somar ou subtrair 2. Prove que nunca chegará a ' +
      (v ? 9 : 7) +
      '.'
    )
  if (i === 44)
    return v
      ? 'Prove que o quadrado de qualquer inteiro ímpar é ímpar.'
      : 'Prove que o produto de dois inteiros consecutivos é sempre par.'
  if (i === 32)
    return 'Teste n entre 0 e 50. Que valor torna a expressão composta e refuta a conjectura de que ela sempre produz primos?'
  if (i === 33)
    return 'Encontre um inteiro n ≥ 0 que torne falsa a frase “n² é maior que n”. Teste no painel e informe esse valor.'
  if (i === 36)
    return 'P → Q e ¬Q → ¬P têm o mesmo valor na linha selecionada? Confira outras linhas e compare com Q → P.'
  if (i === 122)
    return 'Frente e lado mostram alturas 2 e 2 numa base 2 × 2. São necessários oito cubos? Monte dois exemplos sem cubos suspensos.'
  if (i === 15 && j === 4)
    return 'Um espelho no chão fica a 3 m de uma pessoa e a 30 m de um prédio. Seus olhos, a 1,6 m, veem o topo. Qual é a altura do prédio?'
  if (i === 5 && j === 1)
    return 'Há 13, 15 e 17 camaleões de cada cor. Dois de cores diferentes passam à terceira. Quantos restam se todos ficarem da mesma cor? Use 0 se for impossível.'
  if (i === 5 && j === 4)
    return 'Qual argumento prova que o cavalo não percorre as 25 casas uma vez cada e retorna ao início?'
  if (i === 5 && j === 5)
    return 'Na lista de 1 a 2.025, troque dois números pela diferença absoluta até restar um. Digite 0 se for par e 1 se for ímpar.'
  if (i === 6 && j === 0)
    return 'Liste as roupas por tipo. Sem proibições, quantas combinações há? Mostre a multiplicação.'
  if (i === 7 && j === 0)
    return 'Desenhe a planta de um cômodo na malha. Defina a origem e a unidade e localize três objetos.'
  if (i === 8 && j === 0)
    return 'Crie um truque para adivinhar o número inicial. Liste as operações e teste três entradas.'
  if (i === 9 && j === 0)
    return 'Crie um enigma com três pessoas e só uma solução. Registre as falas e quem diz a verdade.'
  if (i === 10 && j === 0)
    return 'Reúna três anúncios reais. Anote a base de cada porcentagem ou diga se ela está ausente.'
  if (i === 12 && j === 0)
    return 'Use sombras para medir uma altura sem subir. Marque as medidas e justifique por que os triângulos são semelhantes.'
  if (i === 7 && j === 1)
    return 'Crie pistas com deslocamentos e uma distância em linha reta. Use Pitágoras para justificá-la.'
  if (i === 6 && j === 2)
    return 'Liste um caso pequeno e explique por que sua contagem por casos funciona.'
  return ''
}

function recipe() {
  const a = 4,
    b = S.target ?? a,
    r = b / a,
    oven = D.j === 2
  tip = oven
    ? 'Pense no que esquenta dentro do forno: a massa de cada fôrma ficou mais alta?'
    : 'Descubra por quanto multiplicar 4 pessoas para chegar ao novo número.'
  return panel(
    'Receita para 4 pessoas',
    duo('Farinha', '200 g', 'Ovos', '2') +
      (oven
        ? duo('1 fôrma', '30 min', '2 fôrmas juntas', '? min')
        : big(b + ' pessoas ÷ ' + a + ' = ' + fmt(r) + (r === 1 ? ' receita' : ' receitas')) +
          readout('Farinha', '200 × ' + fmt(r)) +
          readout('Ovos', '2 × ' + fmt(r)) +
          note('Forno: 30 minutos para uma receita.')),
    oven ? '' : series([4, 6, 8, 12], (n) => btn(n + ' pessoas', change('target', n), n === b)),
  )
}
function ads(j) {
  const k = S.ad || 0,
    x = S['base' + k] ?? [50, 250, 100][k],
    y = S['rate' + k] ?? [20, 30, 90][k],
    z = (x * y) / 100,
    unit = ['R$', 'g', 'pessoas'][k]
  tip = 'Descubra a que quantidade o anúncio se refere quando diz 100%.'
  return panel(
    'Investigue três anúncios',
    tab(['Desconto', 'Conteúdo extra', 'Aprovação'], 'ad') +
      note('Simulação · substitua os dados pelos do seu anúncio.') +
      info('Base em ' + unit, fmt(x), x, blue) +
      info(fmt(y) + '% da base', fmt(z), x, teal) +
      big(
        k === 0
          ? 'Preço final · R$ ' + fmt(x - z)
          : k === 1
            ? 'Total · ' + fmt(x + z) + ' g'
            : fmt(z) + ' de ' + fmt(x) + ' pessoas',
      ),
    flex(
      num('base' + k, 'Base', x, 1, 99999, k === 2 ? 1 : 0.01) +
        num('rate' + k, 'Taxa %', y, 0, 100, 0.1),
    ),
  )
}
function trick() {
  const a = S.a ?? 2,
    b = S.b ?? 3,
    x = S.x ?? 5,
    y = x * a + b,
    t = x + ' × ' + a + ' + (' + b + ') → ' + y,
    l = S.tricks || []
  tip = 'Teste o mesmo truque com três números. Qual passo deixaria de ter uma inversa?'
  return panel(
    'Máquina de operações',
    big(x + ' → × ' + a + ' → ' + (b >= 0 ? '+ ' : '− ') + Math.abs(b) + ' → ' + y) +
      flex(
        num('x', 'Entrada', x, -999, 999) +
          num('a', 'Multiplicar', a, -20, 20) +
          num('b', 'Somar', b, -100, 100),
      ) +
      note('Últimas entradas · ' + (l.join(' / ') || 'registre um teste')),
    flex(
      btn(
        'Registrar teste',
        "edit({tricks:[...(S.tricks||[]).filter(u=>u!=='" + t + "'),'" + t + "'].slice(-3)})",
      ) + btn('Inverter', change('reverse', !S.reverse), S.reverse),
    ) +
      (S.reverse
        ? big(
            a
              ? '(' + y + ' − (' + b + ')) ÷ ' + a + ' = ' + x
              : 'A multiplicação por zero apagou a entrada.',
          )
        : ''),
  )
}
function statements(i, j) {
  const bits = (k) => [0, 1, 2].map((m) => !!(k & (4 >> m))),
    v = S.pick ?? 3,
    flags = bits(v),
    given = [!flags[1], !flags[2], !flags[0] && !flags[1]],
    a = S.keep || []
  tip = 'Uma hipótese só sobrevive se cada fala combinar com o papel atribuído à pessoa.'
  return panel(
    'Teste as oito hipóteses',
    matrix(
      4,
      8,
      (k) =>
        cell(
          bits(k)
            .map((b) => (b ? 'V' : 'F'))
            .join(' '),
          change('pick', k),
          v === k,
          a.includes(k) ? 'lit' : '',
        ),
      93,
    ) +
      note('Na ordem A, B, C · V diz a verdade e F mente.') +
      (!S.tested || i === 9
        ? big(flags.map((b, k) => letters[k] + ' · ' + (b ? 'V' : 'F')).join('   '))
        : series(flags, (b, k) => readout(letters[k], given[k] === b ? 'coerente' : 'conflito'))),
    flex(
      (i === 9 ? '' : btn('Conferir as falas', change('tested', !S.tested), S.tested)) +
        btn(a.includes(v) ? 'Retirar hipótese' : 'Reter hipótese', "mark('keep'," + v + ')'),
    ) +
      readout(
        'Retidas',
        a
          .map((k) =>
            bits(k)
              .map((x) => (x ? 'V' : 'F'))
              .join(''),
          )
          .join(', ') || '—',
      ),
  )
}
function truthLab(i) {
  const rows = range(i === 34 ? 8 : 4).map((k) => [!!(k & 2), !!(k & 1), !!(k & 4)]),
    f = (x) => (x ? 'V' : 'F'),
    imp = (p, q) => !p || q
  const { p, q, r } = S,
    k = rows.findIndex(([a, b, c]) => a === p && b === q && (i === 36 || c === r))
  tip = 'Imagine que a hipótese da seta é verdadeira. Em qual situação a promessa deixa de valer?'
  return panel(
    i === 34 ? 'P, Q e R · selecione uma linha' : 'P e Q · selecione uma linha',
    matrix(
      4,
      rows.length,
      (j) => {
        const [a, b, c] = rows[j]
        return cell(
          rows[j]
            .slice(0, i === 34 ? 3 : 2)
            .map(f)
            .join(' '),
          'edit({p:' + a + ',q:' + b + ',r:' + c + '})',
          j === k,
        )
      },
      85,
    ) +
      duo(
        'P → Q',
        f(imp(p, q)),
        i === 34 ? 'Q → R' : '¬Q → ¬P',
        f(i === 34 ? imp(q, r) : imp(!q, !p)),
      ),
    big(
      i === 34
        ? '(' + f(imp(p, q)) + ' e ' + f(imp(q, r)) + ') → ' + f(imp(p, r))
        : 'Recíproca Q → P · ' + f(imp(q, p)),
    ),
  )
}
function magic() {
  const v = [8, 1, 6, 3, 5, 7, 4, 9, 2],
    lines = [
      [3, 4, 5],
      [1, 4, 7],
      [0, 4, 8],
      [2, 4, 6],
    ],
    sel = S.lines || [],
    a = v.map((t, j) => sel.filter((k) => lines[k].includes(j)).length)
  return panel(
    'Compare as quatro linhas pelo centro',
    matrix(
      3,
      9,
      (k) =>
        cell(
          v[k] + (a[k] ? '<small> × ' + a[k] + '</small>' : ''),
          "mark('magic'," + k + ')',
          S.magic?.includes(k),
          a[k] ? 'lit' : '',
        ),
      80,
    ) + readout('Soma dos números marcados', sum((S.magic || []).map((k) => v[k]))),
    series(['Horizontal', 'Vertical', 'Diagonal ↘', 'Diagonal ↙'], (s, k) =>
      select('lines', k, s),
    ) + note('Ative as linhas para ver quantas vezes cada número aparece.'),
  )
}
function jumps() {
  const x = S.frog || 1,
    a = S.visited || [1],
    b = Math.max(1, Math.min(91, x - 4))
  return panel(
    'Explore a reta de 1 a 100',
    svg(
      line(20, 95, 380, 95, blue, 3) +
        group(
          10,
          (k) =>
            point(
              29 + 38 * k,
              95,
              k + b === x ? 12 : 6,
              k + b === x ? pink : a.includes(k + b) ? teal : blue,
            ) + txt(29 + 38 * k, 126, b + k),
        ) +
        txt(200, 48, 'Posição ' + x),
    ),
    series([-4, -2, 2, 4], (t) =>
      btn(
        (t > 0 ? '+' : '') + t,
        'edit({frog:' + (x + t) + ',visited:[...new Set([...(S.visited||[1]),' + (x + t) + '])]})',
        false,
        x + t < 1 || x + t > 100 ? 'disabled' : '',
      ),
    ) + readout('Casas visitadas', a.slice(-8).join(' · ')),
  )
}
function train() {
  const t = S.time ?? 0,
    v = S.speed ?? 15
  tip = 'Quando o trem acaba de sair, sua frente já percorreu mais do que o comprimento do túnel.'
  return panel(
    'Quando a cauda sai do túnel?',
    svg(
      box(66, 48, 200, 73, '#ccd7e8') +
        txt(166, 35, 'Túnel · 1.000 m') +
        box(26 + v * t * 0.2, 86, 40, 30, teal) +
        line(17, 120, 389, 120, blue) +
        txt(200, 155, 'Frente · ' + v * t + ' m   /   Cauda · ' + (v * t - 200) + ' m'),
    ),
    flex(
      num('time', 'Segundos', t, 0, 60) +
        num('speed', 'm/s', v, 1, 25) +
        btn('Aos 60 s', 'edit({time:60})'),
    ) + series([0, 15, 30, 45], (s) => btn(s + ' s', change('time', s), t === s)),
  )
}
function game21() {
  const turns = S.turns || [],
    t = 21 - sum(turns),
    a = turns.length % 2 ? 'B' : 'A'
  return panel(
    t ? 'Turno de ' + a : 'Vitória de ' + (a === 'A' ? 'B' : 'A'),
    matrix(
      7,
      21,
      (k) =>
        '<span style="height:24px;border-radius:6px;background:' +
        (k < t ? teal : '#e1e5ed') +
        '"></span>',
      24,
    ) +
      readout('Restam', t) +
      note(
        'Jogadas · ' +
          (turns
            .map((v, k) => (k % 2 ? 'B' : 'A') + ' −' + v)
            .slice(-6)
            .join(' / ') || 'A começa'),
      ),
    series([1, 2, 3], (x) =>
      btn(
        'Tirar ' + x,
        'edit({turns:[...(S.turns||[]),' + x + ']})',
        false,
        x > t ? 'disabled' : '',
      ),
    ) +
      btn('Desfazer', 'edit({turns:S.turns.slice(0,-1)})', false, !turns.length ? 'disabled' : ''),
  )
}
function couples() {
  const seq = S.line || 'AaBbCc',
    pairs = seq.match(/../g),
    l = S.found || []
  tip =
    'Cada letra identifica um casal. Inverta as posições das duas pessoas de um casal e compare as filas.'
  return panel(
    'Mova os blocos e inverta cada par',
    series(pairs, (p, k) =>
      btn(p[0] + ' · ' + p[1], "edit({line:'" + seq.replace(p, p[1] + p[0]) + "'})"),
    ) + note('Toque em um casal para inverter sua ordem.'),
    series(
      [
        [1, 0, 2],
        [0, 2, 1],
      ],
      (o, k) =>
        btn(
          'Trocar ' + (k + 1) + ' e ' + (k + 2),
          "edit({line:'" + o.map((j) => pairs[j]).join('') + "'})",
        ),
    ) +
      flex(
        btn(
          'Registrar fila',
          "mark('found','" + seq + "')",
          false,
          l.includes(seq) ? 'disabled' : '',
        ) + readout('Filas únicas', l.length),
      ),
  )
}
function mapScale() {
  const x = S.cm ?? 8
  tip = 'Quantos centímetros há em 1 km? Converta depois de aplicar a escala.'
  return panel(
    'Escala 1 para 2.500.000',
    svg(
      line(36, 84, 364, 84, blue, 4) +
        group(13, (k) => line(36 + k * 27, 70, 36 + k * 27, 100, blue) + txt(36 + k * 27, 124, k)) +
        line(36, 84, 36 + 27 * x, 84, teal, 8) +
        point(36 + 27 * x, 84, 9, pink) +
        txt(196, 38, fmt(x) + ' cm no mapa'),
    ) + big(fmt(x * 2500000) + ' cm reais'),
    step('cm', 'Mapa (cm)', x, 1, 12) + note('Converta o comprimento real em quilômetros.'),
  )
}
function fuel() {
  const d = S.km ?? 100,
    v = d * 0.2
  tip = 'Encontre a distância percorrida com um litro e use o mesmo ritmo para 45 litros.'
  return panel(
    'Tanque inicial · 45 litros',
    bar(v, 45, 'Consumo', v > 45 ? pink : teal) +
      duo('Consumo', fmt(v) + ' L', v > 45 ? 'Faltam' : 'Restam', fmt(Math.abs(45 - v)) + ' L'),
    step('km', 'Distância (km)', d, 0, 300, 5),
  )
}
function percentage() {
  const x = S.start ?? 100,
    r = S.rate ?? 20,
    y = x * (1 + r / 100),
    z = y * (1 - r / 100)
  tip =
    'O segundo percentual incide sobre uma base maior. Compare os fatores usados nas duas etapas.'
  return panel(
    'Mesma taxa, bases diferentes',
    info('Início', fmt(x), y, blue) +
      info('Após o aumento', fmt(y), y, teal) +
      info('Após o desconto', fmt(z), y, pink) +
      big('× ' + fmt(1 + r / 100) + '   →   × ' + fmt(1 - r / 100)),
    flex(num('start', 'Início', x, 1, 99999) + num('rate', 'Taxa %', r, 0, 100)),
  )
}
function queue() {
  const t = S.size ?? 9,
    x = Math.min(S.idx ?? 4, t - 1)
  tip = 'A pessoa marcada entra nas duas contagens. Desconte a repetição.'
  return panel(
    'Mova a pessoa destacada',
    svg(
      line(26, 96, 374, 96, '#c9d5e1') +
        group(t, (k) => {
          const u = 32 + (336 * k) / (t - 1),
            c = x === k ? pink : teal
          return point(u, 63, 9, c) + box(u - 9, 77, 18, 37, c)
        }) +
        txt(64, 152, 'Esquerda') +
        txt(338, 152, 'Direita'),
    ) + duo('Da esquerda', x + 1, 'Da direita', t - x),
    flex(
      btn('←', change('idx', x - 1), false, x <= 0 ? 'disabled' : '') +
        btn('→', change('idx', x + 1), false, x >= t - 1 ? 'disabled' : ''),
    ) + step('size', 'Pessoas', t, 5, 16),
  )
}
function dates() {
  const l = ['28 abr', '29 abr', '30 abr', '1 mai', '2 mai', '3 mai'],
    v = S.days ?? 0
  return panel(
    'Datas visitadas e intervalos',
    svg(
      group(6, (k) => {
        const x = 39 + k * 64
        return (
          (k ? line(x - 64, 86, x, 86, k <= v ? blue : '#c9ceda', 5) : '') +
          point(x, 86, k === v ? 10 : 6, k <= v ? teal : blue) +
          txt(x, k % 2 ? 129 : 55, l[k])
        )
      }),
    ) + duo('Datas', v + 1, 'Dias passados', v),
    step('days', 'Avanços', v, 0, 5),
  )
}
function primes() {
  const p = [2, 3, 5, 7, 11, 13],
    a = S.primeA ?? 3,
    b = S.primeB ?? 5
  tip = 'A soma de dois ímpares é par. Existe algum primo que não seja ímpar?'
  return panel(
    'Escolha um primo de cada linha',
    series(p, (x) => btn(x, change('primeA', x), a === x)) +
      series(p, (x) => btn(x, change('primeB', x), b === x)),
    big(a + ' + ' + b + ' = ' + (a + b) + ' · ' + ((a + b) % 2 ? 'ímpar' : 'par')),
  )
}
function cycle(n) {
  const x = S.test ?? n,
    labels = ['★', '●', '■']
  tip = 'Compare o resto das posições por 3. Qual símbolo aparece quando o resto é zero?'
  return panel(
    'Bloco · ★   ●   ■',
    matrix(3, 6, (t) => cell(n + t, "mark('sym'," + t + ')', S.sym?.includes(t)), 74) +
      note('Marque as posições que repetem o primeiro símbolo.'),
    step('test', 'Posição', x, 1, 120) + big('Resto ' + (x % 3) + '   →   ' + labels[(x - 1) % 3]),
  )
}
function radiusModel(i) {
  const r = S.r ?? 1,
    h = S.h ?? 1,
    v = i === 90
  function cyl(x, w, y, c) {
    return (
      '<g fill="' +
      c +
      '" fill-opacity=".15" stroke="' +
      c +
      '" stroke-width="2"><path d="M' +
      (x - w) +
      ',' +
      (94 - y) +
      'v' +
      2 * y +
      'a' +
      w +
      ' ' +
      w * 0.24 +
      ' 0 0 0 ' +
      2 * w +
      ' 0v-' +
      2 * y +
      '"/><ellipse cx="' +
      x +
      '" cy="' +
      (94 - y) +
      '" rx="' +
      w +
      '" ry="' +
      w * 0.24 +
      '"/></g>' +
      line(x, 94 - y, x + w, 94 - y, c)
    )
  }
  return panel(
    'Compare o original com a nova figura',
    svg(
      v
        ? cyl(94, 40, 36, blue) + cyl(282, 40 * r, 36 * h, teal)
        : circle(93, 95, 37, blue) +
            circle(280, 95, 37 * r, teal) +
            line(280, 95, 280 + 37 * r, 95, teal),
    ),
    step('r', 'Raio ×', r, 0.5, 2, 0.5) +
      (v ? step('h', 'Altura ×', h, 0.5, 2, 0.5) : '') +
      duo('Área da base ×', r * r, v ? 'Volume ×' : 'Comprimento ×', v ? r * r * h : r),
  )
}
function planeArt(lo, hi, ymin, ymax, fn, click = 'setPlot') {
  const scale = Math.min(318 / (hi - lo), 145 / (ymax - ymin)),
    x0 = 200 - ((lo + hi) * scale) / 2,
    y0 = 94 + ((ymax + ymin) * scale) / 2,
    X = (x) => x0 + x * scale,
    Y = (y) => y0 - y * scale
  const axes =
    group(
      hi - lo + 1,
      (k) =>
        line(X(k + lo), Y(ymin), X(k + lo), Y(ymax), '#d9dce8', 1) +
        ((k + lo) % 2 ? '' : txt(X(k + lo), Y(ymin) + 17, k + lo)),
    ) +
    group(
      ymax - ymin + 1,
      (k) =>
        line(X(lo), Y(k + ymin), X(hi), Y(k + ymin), '#d9dce8', 1) +
        ((k + ymin) % 2 ? '' : txt(X(lo) - 17, Y(k + ymin) + 4, k + ymin)),
    ) +
    line(X(lo), Y(0), X(hi), Y(0), '#6a7897', 2) +
    line(X(0), Y(ymin), X(0), Y(ymax), '#6a7897', 2) +
    txt(X(hi) + 16, Y(0) + 5, 'x') +
    txt(X(0) + 10, Y(ymax) - 6, 'y')
  return (
    '<svg class="model plane" viewBox="0 0 400 190" aria-label="Plano de coordenadas. Use também os controles abaixo." onclick="' +
    click +
    '(event,' +
    [scale, x0, y0, lo, hi, ymin, ymax] +
    ')">' +
    axes +
    fn(X, Y) +
    '</svg>'
  )
}
function setPlot(e, s, ox, oy, lo, hi, bot, top) {
  if (win || review) return
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
    e.currentTarget.getScreenCTM().inverse(),
  )
  const tune = (x, a, b) => Math.max(a, Math.min(b, Math.round(x * 2) / 2))
  edit({ x: tune((p.x - ox) / s, lo, hi), y: tune((oy - p.y) / s, bot, top) })
}
function coordinate(i, j) {
  const reflect = i === 2 && j === 4,
    k = i === 2 && j === 7,
    room = i === 7,
    neg = i === 2 && (j === 5 || reflect),
    lo = neg ? -6 : i === 2 && j === 2 ? -2 : 0,
    hi = neg ? 6 : j === 3 ? 13 : 10,
    top = j === 3 ? 13 : hi
  const x = S.x ?? (i === 69 ? 1 : 3),
    y = k ? 9 : (S.y ?? (i === 69 ? 1 : 4)),
    pts = room
      ? S.pts || [
          [1, 1],
          [3, 4],
          [6, 2],
        ]
      : i === 69
        ? [
            [0, 0],
            [4, 0],
            [4, 3],
          ]
        : [
            [
              [1, 2],
              [3, 6],
              [5, 10],
            ],
            [
              [0, 0],
              [6, 0],
              [6, 8],
            ],
            [
              [1, 1],
              [4, 5],
            ],
            [
              [2, 3],
              [5, 8],
            ],
            [
              [1, 1],
              [4, 1],
              [1, 5],
            ],
            [
              [0, 3],
              [4, 0],
              [0, -3],
              [-4, 0],
            ],
            [
              [0, 6],
              [5, 5],
              [3, 4],
            ],
            [
              [0, 1],
              [2, 5],
              [x, 9],
            ],
            [],
            [
              [0, 1],
              [2, 3],
              [x, y],
            ],
          ][j]
  const a = pts.map(([u, v]) => [reflect && S.ry ? -u : u, reflect && S.rx ? -v : v]),
    lineAB = (X, Y, p, q, c) => line(X(p[0]), Y(p[1]), X(q[0]), Y(q[1]), c, 2)
  const draw = planeArt(
    lo,
    hi,
    lo,
    top,
    (X, Y) => {
      let b = ''
      if (i === 69 || (i === 2 && [1, 4, 5].includes(j)))
        b += poly(a.map(([u, v]) => X(u) + ',' + Y(v)).join(' '), teal)
      if (i === 2 && [0, 7, 9].includes(j)) b += lineAB(X, Y, a[0], a[2], teal)
      if (i === 2 && j === 2)
        b +=
          lineAB(X, Y, a[0], a[1], teal) +
          (S.showSq
            ? poly(
                [
                  [1, 1],
                  [4, 5],
                  [8, 2],
                  [5, -2],
                ]
                  .map(([u, v]) => X(u) + ',' + Y(v))
                  .join(' '),
                teal,
              )
            : '')
      if (i === 2 && j === 3) b += lineAB(X, Y, a[0], [x, y], teal)
      if (i === 69 || room) b += a.map((t) => lineAB(X, Y, t, [x, y], '#d28595')).join('')
      b += a
        .map(([u, v], j) => point(X(u), Y(v), 4, blue) + txt(X(u) + 10, Y(v) - 4, letters[j]))
        .join('')
      if (!reflect && !k && j !== 9) b += point(X(x), Y(y), 5, pink)
      return b
    },
    reflect ? 'noPlot' : 'setPlot',
  )
  tip =
    i === 69
      ? 'Teste a metade de cada coordenada de C e compare as três distâncias.'
      : j === 7
        ? 'Acompanhe quanto y cresce para cada unidade em x.'
        : reflect
          ? 'Na primeira reflexão muda o sinal da ordenada. O que muda na segunda?'
          : 'Compare as variações de x e y. Use a soma de seus quadrados para medir a distância.'
  const controls = reflect
    ? flex(
        btn('Refletir em x', change('rx', !S.rx), S.rx) +
          btn('Refletir em y', change('ry', !S.ry), S.ry),
      )
    : flex(num('x', k ? 'k' : 'x', x, lo, hi, 0.5) + (k ? '' : num('y', 'y', y, lo, top, 0.5)))
  const noteP = a.map(([u, v], t) => letters[t] + ' (' + fmt(u) + '; ' + fmt(v) + ')').join(' · ')
  const tail =
    i === 2 && j === 2
      ? btn(
          S.showSq ? 'Ver só o lado' : 'Completar quadrado',
          change('showSq', !S.showSq),
          S.showSq,
        )
      : room
        ? series(a, (_, t) =>
            btn(
              'Marcar ' + letters[t],
              change('pts', JSON.stringify(a.map((p, r) => (r === t ? [x, y] : p)))),
            ),
          )
        : reflect || k
          ? ''
          : j === 3
            ? big('Ponto médio · (' + fmt((x + 2) / 2) + '; ' + fmt((y + 3) / 2) + ')')
            : j === 9 || (i === 2 && j === 0)
              ? note('Compare a posição de B com a reta AC.')
              : note(
                  'Distâncias do marcador · ' +
                    a
                      .map(([u, v], k) => letters[k] + ' ' + fmt(Math.hypot(u - x, v - y)))
                      .join(' / '),
                )
  return panel(
    reflect ? 'Reflita a figura nos eixos' : 'Toque na malha para mover o ponto',
    draw + note(noteP),
    controls + tail,
  )
}
function noPlot() {}
function intersection() {
  const a = S.a ?? 2,
    b = S.b ?? 8,
    x = S.x ?? 1,
    y = S.y ?? 2
  tip =
    'Duas retas podem se cruzar uma vez, coincidir ou nunca se cruzar. Compare os coeficientes das duas equações.'
  const plot = planeArt(-2, 7, -2, 7, (X, Y) => {
    const p = (c, d, t, w) => {
      const u = Math.max(-2, (d - 14) / c),
        v = Math.min(7, (d + 4) / c)
      return line(X(u), Y((d - c * u) / 2), X(v), Y((d - c * v) / 2), t, w)
    }
    return p(2, 8, pink, 6) + p(a, b, teal, 2.5) + point(X(x), Y(y), 5, blue)
  })
  return panel(
    'Toque no plano ou ajuste os valores',
    plot +
      duo('x + y = 4', 'Soma ' + fmt(x + y), a + 'x + 2y = ' + b, 'Soma ' + fmt(a * x + 2 * y)),
    flex(
      num('a', 'a', a, 1, 4) +
        num('b', 'b', b, 1, 12) +
        num('x', 'x', x, -2, 7, 0.5) +
        num('y', 'y', y, -2, 7, 0.5),
    ),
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
