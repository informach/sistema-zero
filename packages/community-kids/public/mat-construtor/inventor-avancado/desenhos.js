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
  if (!j)
    return panel(
      'Previsão · cinco peças',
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
          ? 'Ponha todos os cubos da peça ' +
            (k + 1) +
            ': ' +
            cells.length +
            ' de ' +
            p.celulas.length +
            '.'
          : 'A forma da peça ' + (k + 1) + ' mudou. Veja o modelo e tente girá-lo.'
      break
    }
  }
  detail = 'As cinco peças cobrem o bloco 3 × 2 × 2 sem buracos nem sobreposições.'
  return panel(
    'Escolha uma peça',
    flex(
      pieces
        .map((p, k) =>
          btn(
            'P' + (k + 1) + ' · ' + ar.filter((n) => n === k + 1).length + '/' + p.celulas.length,
            'edit({sel:' + (k + 1) + ',piece:null,spot:0,preview:true})',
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
                return layerCell(m, ar, z, k)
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
  const v = S.face || 0,
    u = S.u || 1
  return panel(
    'Ponha outra fileira atrás',
    v === 0 ? blocks(3, u, 2) : grid(3, v === 1 ? 2 : u, () => '<span class="sq fill"></span>'),
    flex(
      ['Inteira', 'De frente', 'De cima']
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
  book.notes[game] ??= {}
  book.notes[game].tried = j
  save()
  t.textContent = ok ? 'Isso! ' + bridges[game][3] : 'Ainda não. ' + bridges[game][4]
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
  if (openQ() && !asking() && !win && !review)
    get('answer').insertAdjacentHTML(
      'beforeend',
      '<button class="oral" onclick="oralExplain()">Expliquei em voz alta</button>',
    )
  const input = get('num')
  if (input) {
    const frac = /fração|chance|probabilidade|litro|metros|razão/i.test(D.q) || !!D.lab
    if (!frac && D.i < 24) input.inputMode = 'decimal'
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
const fmt = (x) => Number(x.toFixed(3)).toLocaleString('pt-BR'),
  letters = 'ABCDEFGHIJKLMNO',
  choice = (k, a, b) =>
    btn(a, 'edit({' + k + ':' + JSON.stringify(b).replaceAll('"', "'") + '})', S[k] === b),
  group = (a, f) => range(a).map(f).join(''),
  select = (k, v, l = v) => btn(l, "mark('" + k + "'," + v + ')', S[k]?.includes(v)),
  info = (l, x, m, c) => readout(l, x) + bar(x, m, l, c),
  series = (arr, fn) => flex(arr.map(fn).join('')),
  blue = '#147eaa',
  pink = '#c3376d',
  gold = '#ffbc28',
  teal = '#138875'
function backToIdea() {
  review = false
  S.reviewed = []
  if (ans === 'Expliquei em voz alta') ans = ''
  draw()
  save()
  repeatQ()
  get('written')?.focus()
}
const traceGrid = (a, w) =>
  range(w)
    .map((y) =>
      range(w)
        .map((x) => (a.includes(y * w + x) ? '■' : '·'))
        .join(''),
    )
    .join('\n')
function summaryEvidence() {
  const { i, j } = D,
    s = S,
    ar = s.pa || [],
    t = get('board'),
    head = t.querySelector('.cap')?.innerText || '',
    parts = [...t.querySelectorAll('.formula,.readout')].map((k) => k.innerText).filter(Boolean)
  if (s.ar) return 'Base ' + s.ar.slice(0, 6).join(' ') + ' · topo ' + s.ar.slice(6).join(' ')
  if (s.first)
    return ['first', 'second']
      .map((k, j) => {
        const f = s[k],
          n = sum(f.pieces.filter((_, i) => f.painted[i])),
          m = sum(f.pieces)
        return letters[j] + ' · ' + n + '/' + m + ' de ' + f.whole + ' m'
      })
      .join(' / ')
  if (s.seq && D.order) return s.seq.map((k) => D.order[k].label).join(' → ')
  if (i === 28 || (i >= 73 && i <= 75))
    return (
      (s.recorded || []).length +
      ' caminhos · ' +
      (s.recorded || []).map((a) => a.map((x) => (x === 'N' ? '↑' : '→')).join('')).join(' ') +
      ' ' +
      parts.slice(1).join(' ')
    )
  if (i === 32 || i === 33)
    return (
      s.positions.length +
      ' fichas · ' +
      range(s.boxes)
        .map((k) => letters[k] + ' = ' + s.positions.filter((v) => v === k).length)
        .join(' · ')
    )
  if (i === 26)
    return (
      'A e B · ' +
      s.partA +
      ' e ' +
      s.partB +
      ' / × ' +
      s.factor +
      ' → ' +
      s.partA * s.factor +
      ' e ' +
      s.partB * s.factor +
      ' / + ' +
      s.addition +
      ' → ' +
      (s.partA + s.addition) +
      ' e ' +
      (s.partB + s.addition)
    )
  if (i === 34)
    return (
      s.red +
      ' vermelhas e ' +
      s.blue +
      ' azuis · ' +
      (s.replacement ? 'com' : 'sem') +
      ' reposição · ' +
      parts.join(' / ')
    )
  if (i === 35) return s.order.join(' → ') + ' · ' + parts[0]
  if (i === 47) return 'Alturas ' + (s.h || [2, 2, 2, 2]).join(', ') + ' · ' + parts.join(' · ')
  if (i === 10 || i === 13 || (i === 17 && j !== 3 && j !== 4) || i === 53) {
    const n = i === 53 || (i === 17 && j === 5) ? 5 : i === 17 ? 4 : 6
    return parts.join(' · ') + '\n' + traceGrid(s.pa || (i === 17 ? range(n * n) : []), n)
  }
  if (i >= 69 && i <= 72)
    return (
      parts.join(' · ') +
      ' / ' +
      (s.family || [])
        .map((k) => {
          const n = Number(D.q.match(/\d+/)[0])
          return letters[Math.floor(k / n)] + letters[k % n]
        })
        .join(' ')
    )
  if (i === 7) return 'Códigos · ' + (s.list || []).join(', ')
  if (i >= 79 && i <= 82)
    return (
      [...t.querySelectorAll('.numberTile')].map((k) => k.innerText).join(' · ') +
      ' / ' +
      (s.showStats
        ? [...t.querySelectorAll('.statLine')]
            .map((k) => k.innerText.replaceAll('\n', ' '))
            .join(' / ')
        : parts.join(' / '))
    )
  if (t.querySelector('.bins'))
    return (
      [...t.querySelectorAll('.bins>div')]
        .map((e) => e.innerText.replaceAll('\n', ' '))
        .join(' · ') +
      ' / ' +
      parts.join(' ')
    )
  if (t.querySelector('.matrix'))
    return (
      parts.join(' ') +
      ' · ' +
      [...t.querySelectorAll('.matrix button.on')].map((b) => b.innerText).join(', ')
    )
  if (i === 27 || i === 24 || i === 68)
    return [head, ...t.querySelectorAll('.flex b,button.on,.readout')]
      .map((t) => t.innerText || t)
      .join(' · ')
  return (
    [
      ...new Set(
        [...parts, ...t.querySelectorAll('.flex b,button.on,.statLine')]
          .map((e) => e.innerText || e)
          .concat(
            [...t.querySelectorAll('input')].map((e) => e.parentElement.innerText + ' ' + e.value),
          ),
      ),
    ].join(' · ') ||
    head ||
    'Montagem inicial'
  )
}
function snapshots() {
  const n = book.notes[game],
    tests = n.tests || []
  return (
    '<div class="saved">' +
    (n.backup?.id === id && !win ? btn('Recuperar antes de recomeçar', 'restoreBackup()') : '') +
    (tests.length
      ? '<div class="twotests">' +
        tests
          .map(
            (r, j) =>
              '<section><b>Teste ' +
              letters[j] +
              '</b><small>' +
              esc(data[r.id].q.split('\n')[0].slice(0, 68)) +
              (data[r.id].q.length > 68 ? '…' : '') +
              '</small><div class="trace">' +
              traceDisplay(r) +
              '</div>' +
              (r.ans ? '<small>Resposta · ' + esc(r.ans) + '</small>' : '') +
              (r.id === id && !win ? btn('Reabrir', 'restoreTest(' + j + ')') : '') +
              '</section>',
          )
          .join('') +
        '</div>'
      : '') +
    (!win ? '<button onclick="recordTest()">+ Guardar montagem atual</button>' : '') +
    '<small>Compare os dois últimos testes deste jogo. É possível reabrir os da etapa atual.</small></div>'
  )
}
function recordTest() {
  book.notes[game] ??= {}
  const n = book.notes[game],
    evidence = summaryEvidence()
  n.tests = [...(n.tests || []), structuredClone({ id, S, ans, evidence })].slice(-2)
  save()
  if (get('records')) get('records').innerHTML = snapshots()
}
function solveAgain() {
  const b = book.notes[game]
  if (b) {
    b.solved = false
    delete b.tried
  }
  replayGame()
}
function oralExplain() {
  if (ready) return msg(ready)
  if (!String(ans).trim()) ans = 'Expliquei em voz alta'
  save()
  verify()
}
function axesModel(ar, n = 6) {
  const xs = ar.map((k) => k % n),
    ys = ar.map((k) => Math.floor(k / n)),
    x2 = Math.min(...xs) + Math.max(...xs),
    y2 = Math.min(...ys) + Math.max(...ys)
  const axes = range(4).map((r) =>
    ar.map((k, j) => {
      const x = xs[j],
        y = ys[j],
        a = 2 * x - x2,
        b = 2 * y - y2
      const X = (x2 + [-a, a, b, -b][r]) / 2,
        Y = (y2 + [b, -b, a, -a][r]) / 2
      return Number.isInteger(X) && Number.isInteger(Y) && X >= 0 && Y >= 0 && X < n && Y < n
        ? X + Y * n
        : -1
    }),
  )
  return {
    x2,
    y2,
    axes,
    valid: axes.map((list) => !!ar.length && list.every((k) => ar.includes(k))),
  }
}
function reflectGrid() {
  const ar = S.pa || [],
    r = S.r || 0,
    { x2, y2, axes, valid } = axesModel(ar),
    test = ar.length && S.reflect,
    mirror = axes[r],
    name = ['Vertical', 'Horizontal', 'Diagonal', 'Diagonal'],
    seen = S.seen || []
  const path = ar.length
    ? [
        'M' + (x2 + 1) + ' 0v12',
        'M0 ' + (y2 + 1) + 'h12',
        'M0 ' + (y2 - x2) + 'l12 12',
        'M0 ' + (x2 + y2 + 2) + 'l12 -12',
      ][r]
    : ''
  const cells = grid(6, 6, (k) => {
    const hit = ar.includes(k),
      same = mirror.includes(k)
    return btn(
      test && hit ? (same ? '✓' : '×') : test && same ? '○' : '',
      'edit({pa:' +
        (hit ? 'S.pa.filter(x=>x!==' + k + ')' : '[...(S.pa||[]),' + k + ']') +
        ',seen:[],reflect:false})',
      hit,
      'aria-label="Linha ' +
        (1 + Math.floor(k / 6)) +
        ', coluna ' +
        (1 + (k % 6)) +
        (hit ? ', ocupada' : '') +
        '" ' +
        (test && hit && !same ? 'style="background:#a61e4a"' : ''),
    )
  })
  const info = !ar.length
    ? 'Pinte uma figura em qualquer parte da malha.'
    : !test
      ? 'Escolha um eixo e teste a dobra.'
      : valid[r]
        ? 'As duas partes coincidem.'
        : 'As casas com × ficaram sem par.'
  return panel(
    'Teste as dobras da figura',
    '<div class="fold">' +
      cells +
      (path
        ? '<svg viewBox="0 0 12 12"><path d="' +
          path +
          '" stroke="#ea8500" stroke-width=".12" stroke-dasharray=".3 .1"/></svg>'
        : '') +
      '</div>',
    flex(
      name
        .map((t, k) =>
          btn(
            axisLabel(k, t) + (seen.includes(k) ? (valid[k] ? ' ✓' : ' ×') : ''),
            'edit({r:' + k + ',reflect:false})',
            r === k,
            'aria-label="' +
              ['Vertical', 'Horizontal', 'Diagonal descendente', 'Diagonal ascendente'][k] +
              '"',
          ),
        )
        .join(''),
    ) +
      flex(
        btn(
          'Dobrar',
          'edit({reflect:true,seen:[...new Set([...(S.seen||[]),S.r||0])]})',
          test,
          !ar.length ? 'disabled' : '',
        ) + btn('Limpar', 'edit({pa:[],seen:[],reflect:false})'),
      ) +
      readout(
        seen.length === 4
          ? 'Eixos · ' + (D.kind === 'numeric' && !win ? '?' : valid.filter(Boolean).length)
          : '',
        info,
      ),
  )
}
function statistics(a, b, c, d) {
  const z = S.z ?? d,
    n = S.v ? z : null,
    before = (a + b + c) / 3,
    after = (a + b + c + z) / 4,
    med = (b + c) / 2,
    show = S.showStats,
    hide = n === d && (D.kind === 'numeric' || asking()) && !win
  // A média pedida fica por conta de quem joga; com outro valor no controle, a tabela responde.
  const row = (t, x, y, secret) =>
    '<div class="statLine"><b>' +
    t +
    '</b><span>' +
    fmt(x) +
    '</span><span>' +
    (!n ? '—' : secret ? '?' : fmt(y)) +
    '</span><strong>' +
    (!n ? '—' : secret ? '?' : fmt(y - x)) +
    '</strong></div>'
  return panel(
    'O que muda quando chega um valor bem maior?',
    flex(
      [a, b, c, ...(n ? [n] : [])]
        .map((v, k) => '<span class="numberTile ' + (k === 3 ? 'hot' : '') + '">' + v + '</span>')
        .join(''),
    ) +
      flex(
        btn('Antes', 'edit({v:0})', !n) + btn('Incluir ' + d, 'edit({v:1,z:' + d + '})', n === d),
      ) +
      (n
        ? '<label class="slider">Teste outro valor · ' +
          z +
          '<input type="range" min="' +
          c +
          '" max="120" step="1" value="' +
          z +
          '" oninput="this.parentElement.firstChild.nodeValue=\'Teste outro valor · \'+this.value" onchange="edit({z:+this.value})"></label>'
        : '') +
      readout(
        'Média',
        n ? '(' + [a, b, c, z].join(' + ') + ') ÷ 4' : '(' + [a, b, c].join(' + ') + ') ÷ 3',
      ) +
      readout('Mediana', n ? '(' + b + ' + ' + c + ') ÷ 2' : b),
    flex(
      btn(show ? 'Ocultar cálculos' : 'Comparar cálculos', 'edit({showStats:!S.showStats})', show),
    ) +
      (show
        ? '<div class="statTable"><div class="statLine"><b>Centro</b><b>Antes</b><b>Após</b><b>Mudou</b></div>' +
          row('Média', before, after, hide) +
          row('Mediana', b, med) +
          '</div>'
        : 'Faça uma previsão e confira a diferença.'),
  )
}
function cardSets(n, a, b, c) {
  const x = S.v ?? Math.max(0, a + b - n),
    out = n - a - b + x,
    asks = (D.kind === 'numeric' || asking()) && !win,
    [A, B] = D.sets ?? ['A', 'B']
  const h = svg(
    '<rect x="10" y="5" width="380" height="180" rx="20" stroke="#bacbe1" fill="#fff" stroke-width="2"/>' +
      [blue, pink]
        .map(
          (f, i) =>
            '<circle cx="' +
            (150 + 94 * i) +
            '" cy="90" r="77" fill="' +
            f +
            '" fill-opacity=".13" stroke="' +
            f +
            '" stroke-width="3"/>',
        )
        .join('') +
      txt(121, 72, 'Só') +
      txt(121, 90, A.toLowerCase()) +
      txt(275, 72, 'Só') +
      txt(275, 90, B.toLowerCase()) +
      txt(121, 114, a - x) +
      txt(275, 114, b - x) +
      txt(197, 99, x) +
      txt(351, 140, 'Fora') +
      txt(351, 165, S.showOut && !(asks && x === c) ? out : '?'),
  )
  return panel(
    A + ' ' + a + ' · ' + B + ' ' + b + ' · Turma ' + n,
    h + readout('Nos dois', c),
    step('v', 'No meio', x, Math.max(0, a + b - n), Math.min(a, b)) +
      flex(
        btn(
          S.showOut ? 'Ocultar soma' : 'Conferir regiões',
          'edit({showOut:!S.showOut})',
          S.showOut,
        ),
      ) +
      (S.showOut
        ? big(
            a - x + ' + ' + x + ' + ' + (b - x) + ' + ' + (asks && x === c ? '?' : out) + ' = ' + n,
          ) +
          (x === c
            ? asks
              ? 'Que número falta para chegar ao total?'
              : 'Cada pessoa foi contada uma vez.'
            : 'A soma fecha, mas no meio devem ficar ' + c + '.')
        : ''),
  )
}
function movingBoxes() {
  const pos = S.positions,
    n = S.boxes,
    pick = S.pick,
    bins = range(n).map((k) => range(pos.length).filter((t) => pos[t] === k))
  return panel(
    'Mova uma ficha entre caixas',
    '<div class="drawer" style="--cols:' +
      n +
      '">' +
      bins
        .map(
          (ids, k) =>
            '<div><b>' +
            letters[k] +
            ' · ' +
            ids.length +
            '</b><div>' +
            ids
              .map((t) =>
                btn(
                  t + 1,
                  'edit({pick:S.pick===' + t + '?null:' + t + '})',
                  pick === t,
                  'aria-label="Ficha ' + (t + 1) + ' na caixa ' + letters[k] + '"',
                ),
              )
              .join('') +
            '</div>' +
            btn(
              '↓ ' + letters[k],
              'moveInto(' + k + ')',
              false,
              'aria-label="Mover ficha para ' +
                letters[k] +
                '" ' +
                (pick == null || pos[pick] === k ? 'disabled' : ''),
            ) +
            '</div>',
        )
        .join('') +
      '</div>' +
      readout(
        'Total · ' + pos.length,
        pick == null
          ? 'Toque em uma ficha para mover.'
          : 'Ficha ' + (pick + 1) + ' · toque em ↓ na outra caixa.',
      ),
    flex(
      btn('Distribuir em ciclo', 'edit({positions:S.positions.map((_,i)=>i%S.boxes),pick:null})') +
        btn('Juntar', 'edit({positions:S.positions.map(()=>0),pick:null})'),
    ) + (D.i === 33 ? stepCount(pos.length) : ''),
  )
}
function moveInto(k) {
  if (S.pick != null)
    edit({ positions: S.positions.map((x, i) => (i === S.pick ? k : x)), pick: null })
}
function recipe() {
  const r = S.red,
    b = S.blue,
    t = r + b,
    rep = S.replacement,
    p = S.pa || [],
    den = t - Number(!rep)
  return panel(
    'Duas retiradas',
    flex(
      group(r, () => '<span class="ball redBall">V</span>') +
        group(b, () => '<span class="ball">A</span>'),
    ) +
      flex(
        btn('A ficha volta (com reposição)', 'edit({replacement:true})', rep) +
          btn('A ficha não volta (sem reposição)', 'edit({replacement:false})', !rep),
      ) +
      '<div class="tree">' +
      ['VV', 'VA', 'AV', 'AA']
        .map((l, k) => {
          const a = k < 2 ? r : b,
            c = (k % 2 ? b : r) - Number(!rep && (k === 0 || k === 3))
          return btn(
            l.split('').join(' → ') + '<small>' + a + '/' + t + ' × ' + c + '/' + den + '</small>',
            "mark('pa'," + k + ')',
            p.includes(k),
          )
        })
        .join('') +
      '</div>',
    readout(
      'Caminhos marcados',
      p.length ? p.map((k) => ['VV', 'VA', 'AV', 'AA'][k]).join(' + ') : '—',
    ) + 'Marque os caminhos com uma única vermelha.',
  )
}
function coins() {
  const seq = S.seqCoin || [],
    n = seq.length,
    k = seq.filter((x) => x === 'C').length
  return panel(
    'Moeda equilibrada · cara ou coroa',
    '<div class="coinLine">' +
      (n
        ? seq
            .slice(-10)
            .map(
              (x) =>
                '<span class="ball ' +
                (x === 'K' ? 'backCoin' : '') +
                '">' +
                (x === 'K' ? 'Co' : 'Ca') +
                '</span>',
            )
            .join('')
        : 'Faça os primeiros dez lançamentos.') +
      '</div>' +
      info('Modelo · 50%', 50, 100, blue) +
      info('Caras · ' + k + ' em ' + n, n ? (100 * k) / n : 0, 100, teal) +
      readout('Frequência', n ? fmt((100 * k) / n) + '%' : '—'),
    flex(
      btn('+ 10', 'simulate(10)', false, n >= 10000 ? 'disabled' : '') +
        btn('+ 100', 'simulate(100)', false, n >= 10000 ? 'disabled' : '') +
        btn('Limpar', 'edit({seqCoin:[]})'),
    ) + 'Ca · cara   Co · coroa. A faixa mostra os últimos dez resultados.',
  )
}
function composePiece() {
  const sel = S.sel || 1,
    ar = S.ar || Array(12).fill(0),
    shape = S.piece ?? pieces[sel - 1].celulas,
    list = []
  for (let t = 0; t < 12; t++) {
    const x = t % 3,
      y = Math.floor(t / 3) % 2,
      z = Math.floor(t / 6)
    if (shape.some(([a, b, c]) => a + x >= 3 || b + y >= 2 || c + z >= 2)) continue
    const indexes = shape.map(([a, b, c]) => t + a + 3 * b + 6 * c)
    if (indexes.every((m) => !ar[m] || ar[m] === sel)) list.push(indexes)
  }
  return list
}
function fitPiece() {
  const list = composePiece(),
    sel = S.sel || 1,
    ar = S.ar || Array(12).fill(0)
  if (!list.length)
    return msg('Não há espaço nessa orientação. Gire ou tombe a peça e tente de novo.')
  const target = list[(S.spot || 0) % list.length]
  edit({
    ar: ar.map((n, i) => (target.includes(i) ? sel : n === sel ? 0 : n)),
    preview: false,
    spot: 0,
    undo: [...(S.undo || []), ar.slice()].slice(-30),
  })
}
function fitControls() {
  const sel = S.sel || 1,
    model = S.preview || !S.ar?.some(Boolean),
    spots = composePiece(),
    k = (S.spot || 0) % (spots.length || 1)
  return (
    flex(
      (model && pieces[sel - 1].celulas.length > 1
        ? btn('Girar', 'turnPiece(0)') + btn('Tombar', 'turnPiece(1)')
        : !model
          ? btn('Girar vista', 'edit({rot:!S.rot})')
          : '') +
        (model && spots.length > 1
          ? btn(
              'Posição ' + (k + 1) + '/' + spots.length,
              'edit({spot:' + ((k + 1) % spots.length) + '})',
            )
          : '') +
        (model && spots.length ? btn('Encaixar', 'fitPiece()', true) : '') +
        (S.undo?.length
          ? btn('Desfazer', 'edit({ar:S.undo.at(-1),undo:S.undo.slice(0,-1),preview:false,spot:0})')
          : ''),
    ) +
    (model
      ? spots.length
        ? 'A borda tracejada mostra onde a peça vai entrar.'
        : 'Sem espaço nessa posição. Tente outra orientação.'
      : '')
  )
}
function layerCell(m, ar, z, k) {
  const list = composePiece(),
    hit = (S.preview || !ar.some(Boolean)) && list[(S.spot || 0) % (list.length || 1)]?.includes(m)
  const css =
    (ar[m] ? 'color:white;background:' + pieces[ar[m] - 1].cor + ';' : '') +
    (hit ? 'outline:2px dashed var(--dark);outline-offset:-4px;' : '')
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
      (hit ? ', destino' : '') +
      '" style="' +
      css +
      '"',
  )
}
function normalizedAnswer() {
  let text = (options.length ? String(ans).trim() : plain(ans))
    .replaceAll('÷', '/')
    .replaceAll('×', '*')
  if (D.i === 26) text = text.replace(/%\s*$/, '').trim()
  if (D.i === 29)
    text = text
      .toLowerCase()
      .replace(/^a\s*\(\s*n\s*\)\s*=\s*/, '')
      .replace(/(\d|\))\s*(?=n|\()/g, '$1*')
      .replace(/n\s*\(/g, 'n*(')
  return text
}
function halfStep(k, l, v, max) {
  return step(k, l + ' =', v, 0, max).replace('= ' + v + '</b>', '= ' + fmt(v / 2) + '</b>')
}
function unequalChance() {
  const v = S.v ?? 1
  return panel(
    'Cada ficha tem a mesma chance',
    flex('<span class="ball redBall">V</span>' + group(v, () => '<span class="ball">A</span>')) +
      readout('Cores diferentes', 2) +
      readout('Fichas', v + 1),
    step('v', 'Azuis', v, 1, 6) + 'Há duas cores. Em quais montagens elas têm a mesma chance?',
  )
}
function inverseFraction() {
  const n = S.v ?? 2,
    t = S.u ?? 1
  return panel(
    'Quantos pedaços cabem?',
    group(
      t,
      () => '<div class="partLine">' + group(n, () => '<span>1/' + n + '</span>') + '</div>',
    ) + big(t + ' ÷ (1/' + n + ') = ' + t * n),
    step('u', 'Inteiros', t, 1, 4) + step('v', 'Partes por inteiro', n, 2, 6),
  )
}
function striped() {
  const pa = S.pa || []
  return panel(
    'Toque para colocar ou tirar listras',
    series(range(4), (k) =>
      btn(
        '<span class="triCard"></span>',
        "mark('pa'," + k + ')',
        pa.includes(k),
        'aria-label="Triângulo ' + (k + 1) + '"',
      ),
    ),
    readout('Com listras · ' + pa.length, 'Sem listras · ' + (4 - pa.length)) +
      'Tente derrubar a regra alterando só um cartão.',
  )
}
function fairList(a, b) {
  const k = S.row || 0,
    pa = S.pa || []
  return panel(
    'Combine cada entrada com as oficinas',
    toggleRow(
      'row',
      range(a).map((j) => letters[j] + ' · ' + pa.filter((t) => Math.floor(t / b) === j).length),
      k,
    ) +
      series(range(b), (j) => select('pa', b * k + j, letters[k] + (j + 1))) +
      flex(btn('Alternar entrada inteira', 'fillLine(' + k + ',' + b + ",'')")),
    info('Combinações', pa.length, a * b) + 'Teste outra entrada e observe o total.',
  )
}
function axisLabel(k, label) {
  const d = ['M10 2V18', 'M2 10H18', 'M2 2L18 18', 'M2 18L18 2'][k]
  return (
    '<svg class="lineIcon" aria-hidden="true" viewBox="0 0 20 20"><path d="' +
    d +
    '" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>' +
    label
  )
}
function traceDisplay(r) {
  const t = r.evidence || '',
    rows = t.split('\n'),
    cells = rows.slice(1)
  if (!cells.length || cells.some((l) => !/^[■·]{4,6}$/.test(l))) return esc(t)
  return (
    '<b>' +
    esc(rows[0]) +
    '</b><div class="miniGrid" style="--w:' +
    cells.length +
    '">' +
    cells
      .join('')
      .split('')
      .map((c) => '<i class="' + (c === '■' ? 'ink' : '') + '"></i>')
      .join('') +
    '</div>'
  )
}
function promptAction(t, labels, result, explain) {
  const pick = S.guess
  // Só a mistura pede as duas respostas: a escolha errada segura a conferência.
  if (D.i === 26 && pick !== result)
    ready =
      pick == null
        ? 'Antes, toque no que mantém o mesmo sabor.'
        : result === 2
          ? 'Teste também a outra ação. Compare as três barras.'
          : 'Essa escolha não garante o mesmo sabor. Veja em que barra a divisão muda de lugar.'
  return (
    '<div class="forecast"><b>' +
    t +
    '</b>' +
    flex(labels.map((x, j) => btn(x, 'edit({guess:' + j + '})', pick === j)).join('')) +
    (pick != null
      ? '<small role="status">' +
        (pick === result
          ? 'Sua previsão confere. ' + explain
          : 'Teste outra possibilidade. ' + explain) +
        '</small>'
      : '') +
    '</div>'
  )
}
function rateChoice(a, b) {
  return promptAction(
    'O que mantém o mesmo sabor?',
    ['Multiplicar os dois', 'Somar o mesmo aos dois', 'Tanto faz'],
    a === b ? 2 : 0,
    a === b
      ? 'As quantidades iniciais são iguais.'
      : 'Veja em que barra a divisão fica no mesmo lugar que na original.',
  )
}
function testRoot(a, b, c = 1) {
  const x = S.v ?? c,
    left = a + b - x * x
  return panel(
    'Junte os quadradinhos',
    big(a + ' + ' + b + ' = ' + (a + b)) +
      big('lado ' + x + ': ' + x + ' × ' + x + ' = ' + x * x) +
      readout(left < 0 ? 'Faltam' : 'Sobram', Math.abs(left)),
    step('v', 'Lado do quadrado novo', x, 1, 15),
  )
}
function answerKeys() {
  const labels =
    D.i === 29
      ? ['n', '+', '−', '×', '/', '(', ')']
      : D.i === 27 || (D.i === 24 && D.j === 6)
        ? ['−']
        : D.i === 34
          ? ['/', ',']
          : []
  return labels.length
    ? '<div class="symbolKeys">' +
        labels.map((t) => btn(t, "insertSymbol('" + t + "')", false, 'type="button"')).join('') +
        '</div>'
    : ''
}
function insertSymbol(t) {
  const e = get('num')
  if (!e) return
  const x = e.selectionStart ?? e.value.length,
    y = e.selectionEnd ?? x
  if (t === '−' && D.i !== 29) {
    e.value = /^[-−]/.test(e.value) ? e.value.slice(1) : '−' + e.value
  } else e.setRangeText(t, x, y, 'end')
  ans = e.value
  save()
  e.focus({ preventScroll: true })
}

function addReadouts() {
  const num = get('num')
  if (num && !win) {
    num.insertAdjacentHTML('afterend', answerKeys())
    num.maxLength = D.i === 29 ? 110 : 32
  }
  if (
    openQ() &&
    !asking() &&
    !review &&
    !win &&
    D.i >= 7 &&
    D.i <= 13 &&
    D.j &&
    book.draft[id - 1]
  ) {
    const before = book.draft[id - 1].ans
    if (before && before !== 'Expliquei em voz alta')
      get('answer').insertAdjacentHTML(
        'beforeend',
        '<details class="lookBack"><summary>Minha resposta anterior</summary><div>' +
          esc(before) +
          '</div></details>',
      )
  }
  if (!win && !review && D.i === 13) get('board').classList.add('axisStage')
  else get('board').classList.remove('axisStage')
  const first = get('written')
  if (first && ans === 'Expliquei em voz alta' && review) {
    first.setAttribute('readonly', '')
    first.rows = 1
  }
}

function codeStudy(n) {
  const y = S.lead ?? 0,
    duo = S.v === 1,
    ids = S.family ?? [],
    base = duo ? [...new Set(ids.map((k) => Math.min(k, Math.floor(k / n) + (k % n) * n)))] : ids
  const has = (x) =>
    duo ? base.includes(Math.min(y * n + x, x * n + y)) : base.includes(y * n + x)
  return panel(
    'Primeira letra · ' + letters[y],
    toggleRow(
      'lead',
      range(n).map((k) => letters[k]),
      y,
    ) +
      readout('Combine com outra letra', '') +
      series(range(n), (x) =>
        btn(
          letters[y] + letters[x],
          'combineCode(' + n + ',' + x + ')',
          has(x),
          x === y ? 'disabled' : '',
        ),
      ) +
      flex(btn('Alternar linha', 'combineCode(' + n + ',-1)') + btn('Limpar', 'edit({family:[]})')),
    toggleRow('v', ['Códigos', 'Duplas'], S.v || 0) +
      big(
        ids.length +
          ' códigos · ' +
          new Set(ids.map((k) => Math.min(k, Math.floor(k / n) + (k % n) * n))).size +
          ' duplas',
      ) +
      (duo ? 'AB e BA contam juntos.' : 'AB e BA contam separadamente.'),
  )
}
function combineCode(n, x) {
  const y = S.lead ?? 0,
    ar = new Set(S.family ?? []),
    row = x < 0 ? range(n).filter((k) => k !== y) : [x],
    both = S.v === 1,
    all = row.every((k) => ar.has(y * n + k) || (both && ar.has(k * n + y)))
  for (const j of row) {
    const p = y * n + j,
      q = j * n + y
    if (all) {
      ar.delete(p)
      if (both) ar.delete(q)
    } else {
      ar.add(p)
      if (both) ar.add(q)
    }
  }
  edit({ family: [...ar] })
}

function codes(w, h, mode = '', symbols = letters, cols = null) {
  const pair = mode === 'pair',
    forbid = mode === 'ban',
    distinct = mode === 'distinct' || pair
  const rows = range(h).map((k) => symbols[k]),
    top = cols || range(w).map((k) => (distinct ? symbols[k] : k + 1)),
    pa = S.pa || []
  const hd = '<b>×</b>' + top.map((x) => '<b>' + x + '</b>').join('')
  return panel(
    pair
      ? 'Marque as duplas · AB e BA contam juntas'
      : forbid
        ? 'Senha · A1 está bloqueada'
        : distinct
          ? 'Primeira posição × segunda posição'
          : 'Entrada × oficina',
    '<div class="matrix" style="--cols:' +
      w +
      '">' +
      hd +
      rows
        .map(
          (r, y) =>
            btn(
              r,
              'fillLine(' + y + ',' + w + ",'" + mode + "')",
              false,
              'aria-label="Alternar linha ' + r + '"',
            ) +
            top
              .map((c, x) => {
                const k = pair ? Math.min(y * w + x, x * w + y) : y * w + x,
                  blocked = (distinct && x === y) || (forbid && k === 0)
                return blocked ? '<span>×</span>' : select('pa', k, '' + r + c)
              })
              .join(''),
        )
        .join('') +
      '</div>',
    big(pa.length + ' ' + (pair ? 'duplas' : distinct || forbid ? 'códigos' : 'combinações')) +
      'Toque em uma casa ou no início da linha inteira.',
  )
}
function fillLine(y, w, m) {
  const ids = range(w)
      .filter((x) => (m === 'ban' ? x + y > 0 : m ? x !== y : true))
      .map((x) => (m === 'pair' ? Math.min(y * w + x, x * w + y) : y * w + x)),
    t = S.pa || []
  edit({
    pa: ids.every((x) => t.includes(x))
      ? t.filter((x) => !ids.includes(x))
      : [...new Set([...t, ...ids])],
  })
}
function matrix3(a, b, c, lab) {
  const out = lab ? ['Entrada', 'Oficina', 'Turno'] : ['Ponte', 'Trilha', 'Saída'],
    code = letters[S.x || 0] + ((S.y || 0) + 1) + '·' + ((S.z || 0) + 1)
  return panel(
    'Fixe uma escolha por vez',
    [a, b, c]
      .map(
        (n, j) =>
          readout(out[j], '') +
          toggleRow(
            'xyz'[j],
            range(n).map((k) => (j ? k + 1 : letters[k])),
            S['xyz'[j]] || 0,
          ),
      )
      .join(''),
    archive(code) +
      (lab
        ? flex(
            btn(
              a === 2 ? 'Incluir entrada C' : 'Voltar a A e B',
              'edit({more:!S.more,x:0,list:[]})',
            ),
          )
        : ''),
  )
}
function archive(code, ok = true) {
  const list = S.list || []
  return (
    flex(
      btn(
        'Registrar ' + code,
        "edit({list:[...(S.list||[]),'" + code + "']})",
        false,
        !ok || list.includes(code) ? 'disabled' : '',
      ) + btn('Limpar', 'edit({list:[]})'),
    ) + readout(list.length + ' registros', list.slice(-12).join('  '))
  )
}
function boxes(n, limit, count) {
  const total = S.total ?? count,
    v = range(n).map((k) => Math.floor(total / n) + (k < total % n ? 1 : 0))
  return panel(
    'Distribuição equilibrada · ' + n + ' caixas',
    '<div class="bins">' +
      v
        .map(
          (x, j) =>
            '<div><b>' +
            letters[j] +
            '</b><div style="height:' +
            Math.min(88, 10 * x) +
            'px"></div>' +
            x +
            '</div>',
        )
        .join('') +
      '</div>',
    step('total', 'Fichas', total, 0, limit) +
      (limit > 18 ? field('total', 'Testar total', total, 0, limit) : '') +
      flex(
        btn('− uma camada', 'edit({total:' + Math.max(total - n, 0) + '})', false, total === 0) +
          btn(
            '+ uma camada',
            'edit({total:' + Math.min(total + n, limit) + '})',
            false,
            total >= limit,
          ),
      ) +
      readout('Caixa mais cheia', win ? Math.max(...v) : '?'),
  )
}
function swap(k) {
  if (S.pick == null) return edit({ pick: k })
  const ar = (S.order || D.sets || ['Zappy', 'Debinha', 'Dedé']).slice()
  ;[ar[S.pick], ar[k]] = [ar[k], ar[S.pick]]
  edit({ order: ar, pick: null })
}
function paths(w, h, px, py) {
  let x = 0,
    y = 0,
    X = (n) => 55 + (n * 290) / w,
    Y = (n) => 154 - (n * 124) / h,
    p =
      group(w + 1, (k) => line(X(k), Y(0), X(k), Y(h), '#bacbe1')) +
      group(h + 1, (k) => line(X(0), Y(k), X(w), Y(k), '#bacbe1')),
    arr = S.commands || [],
    saved = S.recorded || []
  for (const a of arr) {
    const j = x,
      k = y
    if (a === 'N') y++
    else x++
    p += line(X(j), Y(k), X(x), Y(y), blue, 7)
  }
  const full = x === w && y === h,
    has = saved.some((t) => t.join() === arr.join()),
    via = (t) => t.slice(0, px + py).filter((n) => n === 'E').length === px,
    pass = saved.filter(via).length
  p +=
    txt(30, 161, 'A') +
    txt(370, 36, 'B') +
    (px
      ? '<circle cx="' +
        X(px) +
        '" cy="' +
        Y(py) +
        '" r="10" stroke="' +
        pink +
        '" fill="white" stroke-width="5"/>'
      : '') +
    '<circle cx="' +
    X(x) +
    '" cy="' +
    Y(y) +
    '" r="8" fill="' +
    gold +
    '" stroke="#172847" stroke-width="3"/>'
  return panel(
    'A → B' + (px ? ' · alvo em (' + px + ', ' + py + ')' : ''),
    svg(p) +
      flex(
        btn('→', 'moveStep(1)', false, x === w ? 'disabled' : '') +
          btn('↑', 'moveStep(0)', false, y === h ? 'disabled' : '') +
          btn(
            'Desfazer',
            'edit({commands:S.commands.slice(0,-1)})',
            false,
            !arr.length ? 'disabled' : '',
          ) +
          btn(
            has ? 'Já salvo' : 'Salvar caminho',
            'edit({recorded:[...(S.recorded||[]),S.commands],commands:[]})',
            false,
            !full || has ? 'disabled' : '',
          ),
      ),
    big(saved.length + ' caminhos') +
      (px ? readout('Pelo alvo · ' + pass, 'Fora · ' + (saved.length - pass)) : '') +
      flex(
        saved.map((t) => '<b>' + t.map((v) => (v === 'N' ? '↑' : '→')).join('') + '</b>').join(''),
      ),
  )
}
function moveStep(x) {
  edit({ commands: [...(S.commands || []), x ? 'E' : 'N'] })
}
function plane(pts, hide = false) {
  let z = 76 / Math.max(4, ...pts.flat().map(Math.abs)),
    X = (x) => 200 + x * z,
    Y = (y) => 95 - y * z,
    p =
      line(30, 95, 370, 95, '#9cb4c8') +
      line(200, 12, 200, 178, '#9cb4c8') +
      txt(385, 101, 'x') +
      txt(182, 19, 'y')
  pts.forEach(([x, y], k) => {
    if (k) p += line(X(pts[k - 1][0]), Y(pts[k - 1][1]), X(x), Y(y), blue, 3)
    p +=
      '<circle cx="' +
      X(x) +
      '" cy="' +
      Y(y) +
      '" r="7" fill="' +
      (k === pts.length - 1 ? pink : blue) +
      '"/>' +
      txt(X(x) + (x < 0 ? -16 : 16), Y(y) + 5, letters[k])
  })
  return (
    svg(p) +
    flex(
      pts
        .map(
          ([x, y], j) =>
            '<b>' +
            letters[j] +
            (hide && j === pts.length - 1 ? ' (?, ?)' : ' (' + minus(x) + ', ' + minus(y) + ')') +
            '</b>',
        )
        .join(''),
    )
  )
}
// O que o laboratório diz sai da montagem que está na tela: o próximo passo, os enganos previstos e o
// que aconteceu na conta depois do acerto.
let talk = {}
const labTalk = () => ({ hint: tip, ...talk })
const gcf = (a, b) => (b ? gcf(b, a % b) : a)
const minus = (v) => fmt(v).replace('-', '−')
const part = (p, n) => (p % n ? p / gcf(p, n) + '/' + n / gcf(p, n) : String(p / n))
// Quanto dá a regra escrita (n, números e + − × / com parênteses) numa posição; NaN se não der para ler.
function ruleAt(rule, n) {
  const t = rule.replace(/\s+/g, '').replaceAll('−', '-').replaceAll(',', '.')
  let k = 0
  const atom = () => {
    if (t[k] === '-') {
      k++
      return -atom()
    }
    if (t[k] === '(') {
      k++
      const v = plus()
      return t[k++] === ')' ? v : NaN
    }
    if (t[k] === 'n') {
      k++
      return n
    }
    const [x = ''] = t.slice(k).match(/^\d+(\.\d+)?/) || []
    k += x.length
    return x ? Number(x) : NaN
  }
  const times = () => {
    let v = atom()
    while (t[k] === '*' || t[k] === '/') v = t[k++] === '*' ? v * atom() : v / atom()
    return v
  }
  const plus = () => {
    let v = times()
    while (t[k] === '+' || t[k] === '-') v = t[k++] === '+' ? v + times() : v - times()
    return v
  }
  const v = plus()
  return k === t.length ? v : NaN
}
function ruleSlip(s) {
  const rule = normalizedAnswer(),
    [a, b] = [1, 2].map((n) => ruleAt(rule, n))
  if (!rule.includes('n')) return 'A regra precisa servir para qualquer posição. Use o n.'
  if (Number.isNaN(a)) return 'Não entendi essa regra. Use n, números, sinais e parênteses.'
  return a === s.start
    ? 'A posição 1 deu certo. Na posição 2, a sua regra dá ' +
        minus(b) +
        ', e o valor é ' +
        (s.start + s.step) +
        '.'
    : 'Na posição 1, a sua regra dá ' + minus(a) + '. O valor certo é ' + s.start + '.'
}
function labWords(i, s, v) {
  if (i === 25) {
    const [a, b] = ['first', 'second'].map((k) => s[k]),
      half = [a, b].every((t) => 2 * sum(t.pieces.filter((_, k) => t.painted[k])) === sum(t.pieces))
    return half
      ? {
          hint: 'As duas partes pintadas são metades. Elas medem a mesma quantidade de metros?',
          step:
            'A faixa A tem ' +
            a.whole +
            ' m e a faixa B tem ' +
            b.whole +
            ' m. Quanto é a metade de cada uma?',
        }
      : {
          hint: 'Some os números dos trechos da faixa A. Quanto é a metade?',
          step:
            'Pinte trechos que somem ' +
            sum(a.pieces) / 2 +
            ' na faixa A e ' +
            sum(b.pieces) / 2 +
            ' na faixa B.',
        }
  }
  if (i === 26) {
    const { partA: a, partB: b } = s,
      n = a + b
    return {
      hint: 'Junte o suco e a água. Quantas partes a mistura tem ao todo?',
      step:
        'São ' + a + ' partes de suco em ' + n + '. Quanto é ' + a + ' ÷ ' + n + ' em cada 100?',
      slips: [
        [(100 * a) / b, 'Você comparou o suco com a água. O total é suco mais água.'],
        [(100 * b) / n, 'Essa é a parte de água. A pergunta quer a de suco.'],
        [a / n, 'Essa é a parte do todo em decimal. Em porcentagem, multiplique por 100.'],
        [a, a + ' é quantas partes são de suco. Falta comparar com o total.'],
        [n, n + ' é quantas partes há ao todo. Falta ver quantas são de suco.'],
      ].filter(([x]) => x !== (100 * a) / n),
      done:
        'São ' +
        a +
        ' partes de suco em ' +
        n +
        ': ' +
        a +
        ' ÷ ' +
        n +
        ' = ' +
        fmt(a / n) +
        ', ou ' +
        (100 * a) / n +
        '%.',
    }
  }
  if (i === 27) {
    let { x, y } = s
    const stop = [x]
    if (!s.secondReflection) {
      if (s.axis === 'vertical') x = -x
      else y = -y
    }
    stop.push(x)
    for (let k = 0; k < s.turns; k++) [x, y] = [-y, x]
    stop.push(x)
    const end = x + s.tx,
      side = s.tx < 0 ? 'esquerda' : 'direita',
      go = Math.abs(s.tx)
    return {
      hint: 'Faça um passo de cada vez. Toque em Refletir, em Girar e em Mover.',
      step:
        'Depois do giro, o x é ' +
        minus(x) +
        '. Agora ande ' +
        go +
        ' casas para a ' +
        side +
        '. Onde o x para?',
      slips: [
        [x, minus(x) + ' é o x depois do giro. Falta andar ' + go + ' casas para a ' + side + '.'],
        [x - s.tx, 'Você andou para o outro lado. O deslocamento é para a ' + side + '.'],
        [y + s.ty, 'Esse é o y final. A pergunta quer o x.'],
        [stop[1] + s.tx, 'Você pulou o giro. Gire antes de mover.'],
      ].filter(([t]) => t !== end),
      done:
        'O x começou em ' +
        minus(stop[0]) +
        '. ' +
        (s.secondReflection ? 'Duas reflexões iguais o deixam em ' : 'A reflexão o leva a ') +
        minus(stop[1]) +
        ', o giro a ' +
        minus(x) +
        ' e o deslocamento a ' +
        minus(end) +
        '.',
    }
  }
  if (i === 28) {
    const { x: w, y: h } = s.target,
      ways = (a, b) => (a && b ? ways(a - 1, b) + ways(a, b - 1) : 1),
      a = ways(w - 1, h),
      b = ways(w, h - 1),
      n = S.recorded?.length ?? 0
    return {
      hint: 'Ache primeiro todos os caminhos que começam com →.',
      step: 'Começando com → são ' + a + ' caminhos. Quantos começam com ↑? Junte os dois.',
      slips: [
        [w + h, w + h + ' é a quantidade de passos de um caminho.'],
        [a, a + ' são só os que começam com →. Faltam os que começam com ↑.'],
        [n, 'Você guardou ' + n + '. Mude a ordem das setas: ainda dá para achar outro.'],
        [(w + 1) * (h + 1), 'Esse número conta as esquinas da malha, não os caminhos.'],
      ].filter(([t]) => t && t !== a + b),
      done:
        'Começando com → são ' +
        a +
        '. Começando com ↑ são ' +
        b +
        '. Ao todo: ' +
        a +
        ' + ' +
        b +
        ' = ' +
        (a + b) +
        '.',
    }
  }
  if (i === 29)
    return {
      hint:
        'Na posição 1 ainda não houve salto. Quantos saltos de ' + s.step + ' levam à posição n?',
      step:
        'Até a posição n são n − 1 saltos de ' +
        s.step +
        '. Some isso ao ' +
        s.start +
        ' do começo.',
      slips: ans.trim() ? [[ans, ruleSlip(s)]] : [],
      done:
        'Da posição 1 até a n são n − 1 saltos de ' +
        s.step +
        '. A regra é ' +
        s.start +
        ' + (n − 1) × ' +
        s.step +
        ', ou outra que dê os mesmos valores.',
    }
  if (i === 30) {
    const n = s.position,
      a = s.start + (n - 1) * s.step,
      more = (n - 1) * (n - 2) * (n - 3),
      product = n - 1 + ' × ' + (n - 2) + ' × ' + (n - 3)
    return {
      hint: 'Ache primeiro o valor da regra A na posição ' + n + '.',
      step: 'A regra A dá ' + a + '. Agora some ' + product + '.',
      slips: [
        [a, a + ' é o valor da regra A. Falta a parte que só a B tem.'],
        [more, more + ' é só a parte a mais da B. Some com o valor da A.'],
        [a + s.step, 'Você deu um salto a mais. Da posição 1 até a ' + n + ' são ' + (n - 1) + '.'],
      ],
      done:
        'A regra A dá ' +
        a +
        '. A parte a mais é ' +
        product +
        ' = ' +
        more +
        '. B = ' +
        (a + more) +
        '.',
    }
  }
  if (i === 31) {
    const m = s.modulus,
      k = s.step,
      n = m / gcf(k, m),
      turns = (n * k) / m
    return {
      hint: 'Dê um salto por vez. Quando o ponteiro para de novo no 0?',
      step:
        'Os saltos somam ' +
        [1, 2, 3].map((t) => t * k).join(', ') +
        '... Qual é a primeira soma que está na tabuada do ' +
        m +
        '?',
      slips: [
        [n * k, n * k + ' são as casas andadas. Conte os saltos.'],
        [k, k + ' é o tamanho do salto. Conte quantos saltos ele deu.'],
        [m, 'Com ' + m + ' saltos ele também para no 0, mas não é a primeira vez.'],
        [2 * n, 'Com ' + 2 * n + ' saltos ele para no 0 pela segunda vez.'],
      ].filter(([t]) => t !== n),
      done:
        n +
        (n === 1 ? ' salto de ' : ' saltos de ') +
        k +
        ' somam ' +
        n * k +
        ' casas: ' +
        turns +
        (turns === 1 ? ' volta completa' : ' voltas completas') +
        ' de ' +
        m +
        '.',
    }
  }
  if (i === 32) {
    const n = s.positions.length,
      b = s.boxes,
      q = Math.floor(n / b),
      r = n - q * b,
      top = Math.max(...range(b).map((k) => s.positions.filter((x) => x === k).length))
    return {
      hint: 'Tire uma ficha da caixa mais cheia e ponha na mais vazia. Ainda dá para melhorar?',
      step:
        q +
        ' em cada caixa usam ' +
        q * b +
        ' fichas. ' +
        (r === 1 ? 'Sobra 1. Para onde ela vai?' : 'Sobram ' + r + '. Para onde elas vão?'),
      slips: [
        [q, 'Com ' + q + ' em cada caixa cabem ' + q * b + ' fichas. São ' + n + '.'],
        [top, 'Na sua montagem a mais cheia tem ' + top + '. Espalhe mais: dá para diminuir.'],
        [r, r + ' é o que sobra depois de repartir por igual.'],
        [n, 'Todas numa caixa só é o máximo. A pergunta quer o mínimo.'],
      ].filter(([t]) => t !== q + 1),
      done:
        'Com ' +
        q +
        ' em cada caixa cabem ' +
        q * b +
        ' fichas. ' +
        (r === 1 ? 'A que sobra' : 'As que sobram') +
        (r === 1 ? ' deixa' : ' deixam') +
        ' alguma caixa com ' +
        (q + 1) +
        '.',
    }
  }
  if (i === 33) {
    const b = s.boxes,
      n = s.positions.length
    return {
      hint: 'Ponha uma ficha em cada caixa. Alguma já tem duas?',
      step: 'Com ' + b + ' fichas, dá para pôr uma em cada caixa. E se vier mais uma?',
      slips: [
        [b, 'Com ' + b + ' fichas, cada uma pode ir para uma caixa.'],
        [2, 'As 2 fichas podem ir para caixas diferentes.'],
        [2 * b, 'Com ' + 2 * b + ' acontece, mas dá para garantir com menos.'],
        [n, 'Com ' + n + ' acontece, mas dá para garantir com menos.'],
      ].filter(([t], k) => t !== b + 1 && (k < 3 || t > b)),
      done:
        'Uma em cada caixa são ' +
        b +
        ' fichas. A próxima entra numa caixa que já tem uma: ' +
        (b + 1) +
        '.',
    }
  }
  if (i === 34) {
    const { red: r, blue: b, replacement: back } = s,
      t = r + b,
      u = back ? t : t - 1,
      all = t * u,
      one = r * b
    return {
      hint: 'Uma vermelha e uma azul podem sair em duas ordens. Quais?',
      step:
        'Cada caminho vale ' +
        part(r, t) +
        ' × ' +
        part(b, u) +
        ' = ' +
        one +
        '/' +
        all +
        '. São dois.',
      slips: [
        ...(number(ans) > 1 ? [[ans, 'Uma chance nunca passa de 1.']] : []),
        [one / all, 'Esse é um caminho só. A outra ordem também vale.'],
        [r / t, 'Essa é a chance de vermelha em uma retirada só. Aqui são duas.'],
        [(r * (back ? r : r - 1)) / all, 'Essa é a chance de saírem duas vermelhas.'],
        [
          (2 * one) / (t * (back ? t - 1 : t)),
          back
            ? 'Aqui a primeira ficha volta para a urna. O total continua ' + t + '.'
            : 'Aqui a primeira ficha não volta. Na segunda vez há ' + u + ' fichas.',
        ],
      ].filter(([x]) => x !== (2 * one) / all),
      done:
        'Cada ordem vale ' +
        one +
        '/' +
        all +
        '. As duas juntas: ' +
        2 * one +
        '/' +
        all +
        (part(2 * one, all) === 2 * one + '/' + all ? '' : ' = ' + part(2 * one, all)) +
        '.',
    }
  }
  if (D.transfer)
    return {
      hint: 'Monte uma fila que siga as duas pistas. Dá para montar outra?',
      step: 'O Panda vem antes do Gato, e o Gato antes da Raposa. Quem fica no meio?',
      slips: [
        ['Necessário', 'Monte Panda, Gato, Raposa. As pistas valem, e o Panda não está no meio.'],
        [
          'Possível, mas não necessário',
          'Ponha o Panda no meio. Ele ainda está antes do Gato, e o Gato antes da Raposa?',
        ],
      ],
      done: 'Só Panda, Gato, Raposa segue as duas pistas. O Panda é sempre o primeiro, então nunca fica no meio.',
    }
  return {
    hint: 'Monte uma fila que siga a pista e tenha o Panda no meio. Depois monte outra.',
    step: 'Gato, Panda, Raposa segue a pista. E Panda, Gato, Raposa? O Panda ficou no meio?',
    slips: [
      ['Necessário', 'Monte Panda, Gato, Raposa. A pista vale, e o Panda não está no meio.'],
      ['Impossível', 'Monte Gato, Panda, Raposa. A pista vale, e o Panda está no meio.'],
    ],
    done: 'Gato, Panda, Raposa e Panda, Gato, Raposa seguem a pista. O Panda pode ficar no meio, mas não precisa.',
  }
}
function lab(i) {
  const s = S,
    v = s.v || 0
  talk = labWords(i, s, v)
  if (i === 25) {
    const bands = ['first', 'second']
      .map((k, j) => {
        const t = s[k],
          n = sum(t.pieces),
          x = sum(t.pieces.filter((_, i) => t.painted[i]))
        if (2 * x !== n)
          ready = 'Pinte a metade da faixa ' + letters[j] + ': trechos que somem ' + n / 2 + '.'
        return (
          '<div class="measure"><b>' +
          letters[j] +
          ' · ' +
          t.whole +
          ' m · tamanho pintado ' +
          x +
          ' de ' +
          n +
          '</b><div class="band" style="width:' +
          (100 * t.whole) / s.second.whole +
          '%">' +
          t.pieces
            .map(
              (n, j) =>
                '<i style="flex:' + n + '" class="' + (t.painted[j] ? 'colored' : '') + '"></i>',
            )
            .join('') +
          '</div><div class="strip2 weighted">' +
          t.pieces
            .map((n, j) =>
              btn(
                n,
                "paint('" + k + "'," + j + ')',
                t.painted[j],
                'aria-label="Faixa ' +
                  letters[k === 'first' ? 0 : 1] +
                  ', trecho ' +
                  (j + 1) +
                  ', tamanho ' +
                  n +
                  '"',
              ),
            )
            .join('') +
          '</div></div>'
        )
      })
      .join('')
    return panel(
      'Pinte metade de cada faixa',
      bands,
      'O número de cada botão é o tamanho do trecho. A faixa mostra a medida em metros.',
    )
  }
  if (i === 26) {
    const { partA: a, partB: b, factor: f, addition: t } = s
    return panel(
      'Partes da mistura',
      [
        [a, b],
        [a * f, b * f],
        [a + t, b + t],
      ]
        .map(
          ([x, y], k) =>
            readout(['Original', '× ' + f, '+ ' + t][k], x + ' de suco e ' + y + ' de água') +
            '<div class="mix"><i style="flex:' +
            x +
            '">A</i><i style="flex:' +
            y +
            '">B</i></div>',
        )
        .join(''),
      step('factor', 'Fator', f, 2, 5) + step('addition', 'Adição', t, 1, 5) + rateChoice(a, b),
    )
  }
  if (i === 27) {
    let { x, y, tx, ty, turns, axis, secondReflection: r } = s,
      p = [[x, y]],
      n = s.n ?? 1
    if (!r) {
      if (axis === 'vertical') x = -x
      else y = -y
    }
    if (n > 0) p.push([x, y])
    for (let k = 0; k < turns; k++) [x, y] = [-y, x]
    if (n > 1) p.push([x, y])
    if (n > 2) p.push([x + tx, y + ty])
    return panel(
      'Eixo ' +
        axis +
        ' · giro de ' +
        turns * 90 +
        '° à esquerda · deslocamento (' +
        minus(tx) +
        ', ' +
        minus(ty) +
        ')',
      plane(p, n > 2 && !win),
      toggleRow('n', ['Início', 'Refletir', 'Girar', 'Mover'], n) +
        flex(
          btn('Eixo vertical', "edit({axis:'vertical'})", axis === 'vertical') +
            btn('Eixo horizontal', "edit({axis:'horizontal'})", axis === 'horizontal') +
            btn('Refletir duas vezes', 'edit({secondReflection:!S.secondReflection})', r),
        ),
    )
  }
  if (i === 28) return paths(s.target.x, s.target.y)
  if (i === 29 || i === 30) {
    const n = s.position,
      k = s.v ?? 3,
      F = (x) => s.start + (x - 1) * s.step
    return panel(
      'Explore as primeiras posições',
      group(k, (j) =>
        readout(
          'n = ' + (j + 1),
          'A = ' + F(j + 1) + (i === 30 ? ' · B = ' + (F(j + 1) + j * (j - 1) * (j - 2)) : ''),
        ),
      ),
      step('v', 'Termos', k, 1, i === 30 ? n - 1 : 8) +
        big('A começa em ' + s.start + ' · salto +' + s.step) +
        (i === 30
          ? 'B = A + (n − 1)(n − 2)(n − 3) · descubra B para n = ' + n
          : 'Use × ou * para multiplicar.'),
    )
  }
  if (i === 31) {
    const m = s.modulus,
      n = (v * s.step) % m
    return panel(
      'Relógio de ' + m + ' posições',
      svg(
        group(m, (k) => {
          const t = (k * 2 * Math.PI) / m,
            x = 200 + 76 * Math.sin(t),
            y = 95 - 76 * Math.cos(t)
          return (
            (k === n ? line(200, 95, x, y, blue, 5) : '') +
            '<circle cx="' +
            x +
            '" cy="' +
            y +
            '" r="18" fill="' +
            (k === n ? gold : '#dae7f5') +
            '"/>' +
            txt(x, y + 6, k)
          )
        }),
      ),
      step('v', 'Saltos', v, 0, 24) +
        step('step', 'Passo', s.step, 1, m).replaceAll('edit({step:', 'edit({v:0,step:') +
        readout(
          'Percurso',
          range(v + 1)
            .map((k) => (k * s.step) % m)
            .join(' → '),
        ),
    )
  }
  if (i === 32 || i === 33) return movingBoxes()
  if (i === 34) return recipe()
  const place = (animal) => s.order.indexOf(animal)
  const slip =
    place('Gato') > place('Raposa')
      ? 'O Gato precisa vir antes da Raposa'
      : D.transfer && place('Panda') > place('Gato')
        ? 'O Panda precisa vir antes do Gato'
        : ''
  return panel(
    'Troque dois animais de posição',
    series(s.order, (x, k) => btn(x, 'swap(' + k + ')', s.pick === k)),
    big(slip || (D.transfer ? 'As duas pistas valem' : 'A pista vale')) +
      archive(s.order.map((x) => x[0]).join(''), !slip),
  )
}
function stepCount(n) {
  return flex(
    btn(
      '− ficha',
      'edit({positions:S.positions.slice(1),pick:null})',
      false,
      n <= 1 ? 'disabled' : '',
    ) +
      readout('Fichas', n) +
      btn(
        '+ ficha',
        'edit({positions:[...S.positions,0],pick:null})',
        false,
        n >= 14 ? 'disabled' : '',
      ),
  )
}
function venn(n, a, b, c) {
  return cardSets(n, a, b, c)
}
function rect(w, h) {
  return (
    '<div class="tiling" style="--w:' +
    w +
    ';--h:' +
    h +
    '">' +
    group(w * h, () => '<i></i>') +
    '</div>' +
    readout(w + ' × ' + h, 'Área ' + w * h + ' · perímetro ' + 2 * (w + h))
  )
}
function shape(n, initial = [], sym = false, dom = false) {
  const ar = S.pa || initial,
    r = S.r ?? 0,
    has = (k) => ar.includes(k)
  const p = sum(
    ar.map(
      (k) =>
        4 -
        Number(k % n > 0 && has(k - 1)) -
        Number(k % n < n - 1 && has(k + 1)) -
        Number(has(k - n)) -
        Number(has(k + n)),
    ),
  )
  const flip = ar.map((k) => {
    const x = k % n,
      y = Math.floor(k / n)
    return [n * y + n - 1 - x, n * (n - 1 - y) + x, x * n + y, (n - x - 1) * n + n - 1 - y][r]
  })
  const a = grid(n, n, (k) =>
    btn(
      sym && S.reflect && flip.includes(k)
        ? '●'
        : dom && has(k)
          ? Math.floor(ar.indexOf(k) / 2) + 1
          : '',
      'paintSquare(' + k + ')',
      has(k),
      'aria-label="Linha ' +
        (Math.floor(k / n) + 1) +
        ', coluna ' +
        ((k % n) + 1) +
        '" style="' +
        (dom && !has(k)
          ? 'background:' +
            ((k + Math.floor(k / n) * (1 - (n % 2))) % 2 ? '#bfd6ee' : 'white') +
            ';'
          : '') +
        (sym && S.reflect && flip.includes(k)
          ? 'outline:2px solid #f08220;outline-offset:-3px;'
          : '') +
        '"',
    ),
  )
  return panel(
    dom
      ? 'Toque em duas casas vizinhas'
      : sym
        ? 'Desenhe e confira o reflexo'
        : 'Toque para tirar ou recolocar uma casa',
    a,
    dom
      ? readout('Casas livres', n * n - ar.length)
      : sym
        ? toggleRow('r', ['↔', '↕', '⤡', '⤢'], r) +
          flex(btn('Sobrepor reflexo', 'edit({reflect:!S.reflect})', S.reflect)) +
          (S.reflect && ar.length
            ? flip.every(has)
              ? 'Coincide'
              : 'Há partes fora do lugar'
            : 'Eixos pelo centro da malha')
        : big('Área ' + ar.length + ' · contorno ' + p),
  )
}
function paintSquare(k) {
  const { i, j } = D,
    n = i === 53 ? 5 : 3
  let ar = (S.pa || (i === 17 && j !== 4 ? range(j === 5 ? 25 : 16) : [])).slice()
  if (i === 53 || (i === 18 && j === 5)) {
    if (ar.includes(k)) ar.splice(2 * Math.floor(ar.indexOf(k) / 2), 2)
    else if (ar.length % 2) {
      const x = ar.at(-1)
      if (
        Math.abs(x - k) !== n &&
        !(Math.abs(x - k) === 1 && Math.floor(k / n) === Math.floor(x / n))
      )
        return msg('A segunda casa deve encostar em um lado da primeira.')
      ar.push(k)
    } else ar.push(k)
  } else ar = ar.includes(k) ? ar.filter((x) => x !== k) : [...ar, k]
  edit({ pa: ar })
}
function factors(v = 3) {
  const div = range(v)
    .map((k) => k + 1)
    .filter((k) => !(v % k))
  return panel(
    'Teste um número',
    big(v) + flex(dots(v)) + readout('Divisores', div.join(' · ')),
    step('v', 'Número', v, 1, 36),
  )
}

function simulate(n) {
  const seq = Array.from({ length: n }, () => (Math.random() < 0.5 ? 'C' : 'K'))
  edit({ seqCoin: [...(S.seqCoin || []), ...seq].slice(-10000) })
}
function progression(a, b) {
  const v = S.v ?? 3
  return panel(
    'Comece em ' + a + ' e some ' + b,
    series(range(v + 1), (k) => btn(a + b * k, 'edit({k:' + k + '})', k === S.k)),
    step('v', 'Saltos', v, 0, 16) +
      (S.k != null && S.k <= v
        ? readout('Resto por 2', (a + S.k * b) % 2)
        : 'Toque num termo para conferir a paridade.'),
  )
}
function countTest(n, label, yes) {
  const ar = S.pa || []
  return panel(
    label,
    series(range(n), (k) => select('pa', k, k + 1 + (ar.includes(k) ? ' · ' + yes : ''))),
    readout(yes, ar.length + ' de ' + n),
  )
}
function logic(i, j, a, b) {
  const v = S.v ?? 0
  if (i === 14) {
    if (!j || j === 1) return factors(S.v ?? 3)
    if (j === 2)
      return panel(
        'Agrupe de quatro em quatro',
        group(v + 1, () => flex(dots(2) + dots(2, 1))),
        step('v', 'Grupos extras', v, 0, 6) + big('4 × ' + (v + 1) + ' = ' + 4 * (v + 1)),
      )
    if (j === 3)
      return panel(
        'Uma porta aberta',
        series(['A', 'B'], (x, k) =>
          btn(x + ' · ' + (v === k ? 'aberta' : 'fechada'), 'edit({v:' + k + '})', v === k),
        ),
        'Abra uma e observe a outra.',
      )
    if (j === 5) return dimensions()
  }
  if (j === 9)
    return i === 15
      ? panel(
          'Teste a volta de uma regra',
          big('Múltiplo de 6 → múltiplo de 3'),
          step('v', 'Múltiplo de 3 · fator', v, 0, 9) +
            readout('Número · ' + 3 * v, 'Resto por 6 · ' + ((3 * v) % 6)),
        )
      : factors(S.v ?? 5)
  if (i === 78) return striped()
  if (j === 0)
    return countTest(
      4,
      i === 78
        ? 'Marque os triângulos com listras'
        : i === 15
          ? 'Marque os times que fizeram ponto'
          : 'Marque os vasos com etiqueta',
      i === 78 ? '▧' : i === 15 ? 'ponto' : 'etiqueta',
    )
  if (j === 1 || i === 14) {
    const [p, q] =
      i === 14
        ? ['Chove', 'Quadra fechada']
        : i === 15
          ? ['Com estrela', 'Vale 2 pontos']
          : ['Luz verde', 'Passagem livre']
    return panel(
      'Teste a regra · se A, então B',
      flex(btn('A · ' + p, 'edit({p:!S.p})', S.p) + btn('B · ' + q, 'edit({q:!S.q})', S.q)) +
        readout('A ' + (S.p ? 'sim' : 'não'), 'B ' + (S.q ? 'sim' : 'não')),
      big(S.p && !S.q ? 'Contradiz a regra' : 'Compatível com a regra'),
    )
  }
  if (j === 2) {
    const n = S.v ?? (i === 15 ? 6 : 10),
      m = i === 15 ? 6 : 10
    return panel(
      'Investigue a volta da regra',
      big(n) + readout('Resto por ' + m, n % m) + readout('Resto por ' + m / 2, n % (m / 2)),
      step('v', 'Número', n, 1, 30),
    )
  }
  if (j === 3)
    return panel(
      'Elimine pelas pistas',
      series(['Vermelha', 'Azul', 'Verde'], (x, k) =>
        select('pa', k, S.pa?.includes(k) ? '× ' + x : x),
      ),
      'Toque para riscar uma opção.',
    )
  if (j === 4)
    return panel(
      'Alterne a primeira afirmação',
      toggleRow('v', ['Falsa', 'Verdadeira'], v),
      big('Negação · ' + (v ? 'falsa' : 'verdadeira')),
    )
  if (j === 5) return factors(S.v ?? 5)
  if (j === 6)
    return panel(
      'Toque em dois nomes para trocar',
      series(S.order || D.sets || ['Zappy', 'Debinha', 'Dedé'], (x, k) =>
        btn(x, 'swap(' + k + ')', S.pick === k),
      ),
      'Teste a ordem dentro do bloco de três.',
    )
  if (j === 7) return countTest(a, 'Marque as afirmações falsas', 'F')
  return factors(S.v ?? 7)
}
function dimensions(n = 12) {
  const a = range(n)
      .map((k) => k + 1)
      .filter((k) => !(n % k) && k * k <= n),
    h = a[S.v || 0]
  return panel(
    'Retângulos com ' + n + ' quadradinhos',
    rect(n / h, h),
    toggleRow(
      'v',
      a.map((x) => x + ' × ' + n / x),
      S.v || 0,
    ),
  )
}
function probability(j, a, b) {
  const v = S.v ?? 0
  if (!j)
    return panel(
      'Toque nas fichas favoráveis',
      series(range(a + b), (k) =>
        btn(
          k < a ? 'Az' : 'Am',
          "mark('pa'," + k + ')',
          S.pa?.includes(k),
          'style="border-color:' + (k < a ? blue : gold) + '"',
        ),
      ),
      readout('Marcadas', (S.pa || []).length + ' de ' + (a + b)),
    )
  if (j === 1)
    return panel(
      'Complete 100%',
      info('Chuva', a, 100, blue) + info('Sem chuva', v, 100, gold),
      step('v', 'Sem chuva (%)', v, 0, 100, 5) + big('Total ' + (a + v) + '%'),
    )
  if (j === 2)
    return panel(
      'Compare partes na mesma escala',
      D.o
        .map((x, k) => {
          const [z, t] = x.match(/\d+/g).map(Number)
          return btn(x, 'edit({v:' + k + '})', v === k) + bar(z, t, x, k === v ? teal : '#a9bbc9')
        })
        .join(''),
      'Observe a proporção de fichas verdes.',
    )
  if (j === 3) {
    const s = range(a).map((k) => (S.pa?.includes(k) ? 'O' : 'C'))
    return panel(
      'C · cara   O · coroa',
      series(s, (x, k) => select('pa', k, x)),
      archive(s.join('')),
    )
  }
  if (j === 4)
    return panel(
      'Retire uma ficha sem estrela',
      series(range(a), (k) =>
        btn(k ? '○' : '★', 'edit({v:' + k + '})', v === k && k > 0, k ? '' : 'disabled'),
      ),
      readout('Na caixa', a - (v ? 1 : 0)),
    )
  if (j === 5)
    return panel(
      'Frequência em cada 100',
      info('Observado · ' + b + ' em ' + a, b, a) + info('Sua estimativa (%)', v, 100, blue),
      step('v', 'Estimativa', v, 0, 100, 2.5),
    )
  if (j === 6) return boxes(6, a, 0)
  if (j === 7)
    return codes(2, a, '', letters, ['C', 'O'])
      .replace('Entrada × oficina', 'Setor × face')
      .replace('combinações', 'resultados')
  return coins()
}
function geometry(j) {
  const v = S.v || 0
  if (j === 0)
    return panel(
      'Compare as letras no espelho',
      svg(
        '<g font-size="120" font-weight="900" fill="' +
          blue +
          '"><text style="font:bold 145px sans-serif" text-anchor="middle" x="200" y="141">' +
          (v ? 'F' : 'H') +
          '</text></g>' +
          line(200, 8, 200, 177, pink, 3) +
          (S.ref
            ? '<text transform="translate(400 0) scale(-1 1)" style="font:bold 145px sans-serif;fill:' +
              pink +
              ';opacity:.45" text-anchor="middle" x="200" y="141">' +
              (v ? 'F' : 'H') +
              '</text>'
            : ''),
      ),
      toggleRow('v', ['H', 'F'], v) + flex(btn('Refletir', 'edit({ref:!S.ref})', S.ref)),
    )
  if (j === 1 || j === 6)
    return panel(
      'Eixo vertical · x = 0',
      plane([
        [j === 1 ? -3 : 5, j === 1 ? 0 : 4],
        [v, j === 1 ? 0 : 4],
      ]),
      step('v', 'Imagem · x', v, -6, 6),
    )
  if (j === 3 || j === 9)
    return panel(
      'Mova o triângulo',
      svg(
        [0, 1]
          .map(
            (k) =>
              '<path d="M80 150h60l-40 -56Z" transform="translate(' +
              20 * k * v +
              ' ' +
              -20 * k * (S.u || 0) +
              ')" stroke="' +
              (k ? pink : blue) +
              '" stroke-width="4" fill="none"/>',
          )
          .join(''),
      ),
      step('v', 'Direita', v, 0, 9) + step('u', 'Para cima', S.u || 0, 0, 4),
    )
  if (j === 4)
    return panel(
      'Duas reflexões',
      plane(
        [
          [3, 2],
          [-3, 2],
          [-3, -2],
        ].slice(0, v + 1),
      ),
      toggleRow('v', ['Início', 'Vertical', 'Horizontal'], v),
    )
  const tri = j === 5,
    t = tri ? 30 : 90,
    path = tri
      ? S.sq
        ? 'M144 39H256V151H144Z'
        : 'M200 11L273 137H127Z'
      : 'M200 15L240 69H218V165H182V69H160Z'
  return panel(
    'Compare com a posição inicial',
    svg(
      [0, 1]
        .map(
          (k) =>
            '<path d="' +
            path +
            '" transform="rotate(' +
            k * t * v +
            ' 200 95)" fill="' +
            (k ? blue : '#dee5ef') +
            '" fill-opacity=".6" stroke="' +
            (k ? blue : '#7e90a8') +
            '" stroke-width="3"/>',
        )
        .join(''),
    ),
    step('v', 'Giros de ' + t + '°', v, 0, 12) +
      big(v * t + '°') +
      (tri ? flex(btn('Trocar figura', 'edit({sq:!S.sq})')) : ''),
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
function figTabela(f) {
  const n = f.cab.length,
    w = 384 / n,
    h = Math.min(38, 184 / (f.lin.length + 1))
  return panel(
    f.cap,
    figSvg(
      [f.cab, ...f.lin]
        .map((linha, r) =>
          linha
            .map(
              (t, k) =>
                figRet(
                  8 + w * k,
                  4 + h * r,
                  w,
                  h,
                  r ? (S.fl === r ? '#ffe39a' : 'white') : 'var(--ground)',
                  'var(--edge)',
                  0,
                ) +
                figTxt(
                  8 + w * (k + 0.5),
                  4 + h * (r + 0.5) + 6,
                  t === '?' && win && f.certo ? f.certo : t,
                  f.letra ?? 17,
                ),
            )
            .join(''),
        )
        .join(''),
      [f.cab, ...f.lin].map((l) => l.join(', ')).join('; '),
    ),
    f.lin.length > 1
      ? flex(
          f.lin
            .map((l, r) =>
              btn(
                l[0],
                `edit({fl:${S.fl === r + 1 ? 0 : r + 1}})`,
                S.fl === r + 1,
                `aria-label="Marcar a linha ${l[0]}"`,
              ),
            )
            .join(''),
        )
      : '',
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
// Círculo repartido. `fatias` em graus (ou só a quantidade de fatias iguais); `rot` escreve em cada uma.
function figPizza(f) {
  const partes = f.fatias ?? range(f.n).map(() => 360 / f.n),
    m = S.fm ?? [],
    p = (a, r) => [200 + r * Math.sin((a * Math.PI) / 180), 95 - r * Math.cos((a * Math.PI) / 180)]
  let ini = 0
  const fatias = partes.map((g, k) => {
    const de = ini
    ini += g
    return (
      `<path d="M200 95L${p(de, 86)}A86 86 0 ${g > 180 ? 1 : 0} 1 ${p(ini, 86)}Z" fill="${m.includes(k) ? 'var(--berry)' : (f.cor?.[k] ?? 'var(--ground)')}" stroke="white" stroke-width="3"/>` +
      `<text x="${p(de + g / 2, 56)[0]}" y="${p(de + g / 2, 56)[1] + 6}" text-anchor="middle" style="font-size:16px${m.includes(k) ? ';fill:white' : ''}">${f.rot ? (f.rot[k] === '?' && win && f.certo ? f.certo : f.rot[k]) : ''}</text>`
    )
  })
  return panel(
    f.cap,
    figSvg(fatias.join(''), f.fala ?? f.cap),
    (f.toca === false
      ? ''
      : flex(
          partes
            .map((_, k) =>
              btn(
                f.nomes?.[k] ?? k + 1,
                `mark('fm',${k})`,
                m.includes(k),
                `aria-label="Fatia ${f.nomes?.[k] ?? k + 1}"`,
              ),
            )
            .join(''),
        )) + (f.nota ? figLer(f.nota) : ''),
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
// Quadro só com texto grande e, se houver, uma linha de apoio.
function figTexto(f) {
  return panel(
    f.cap,
    f.linhas.map((t) => big(t === '?' && win && f.certo ? f.certo : t)).join(''),
    f.nota ? figLer(f.nota) : '',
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
// O mesmo divisor testado em um ou dois números.
function figDivide(f) {
  const d = S.fd ?? f.min ?? 1
  return panel(
    f.cap,
    f.as.map((a) => big(`${a} ÷ ${d}: ${a % d ? `sobra ${a % d}` : 'não sobra ✓'}`)).join(''),
    step('fd', f.nome ?? 'Dividir por', d, f.min ?? 1, f.max) + (f.nota ? figLer(f.nota) : ''),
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
const figuras = {
  reta: figReta,
  colunas: figColunas,
  tabela: figTabela,
  pistas: figPistas,
  venn: figVenn,
  vezes: figVezes,
  razao: figRazao,
  cartas: figCartas,
  figura: figFigura,
  camadas: figCamadas,
  sequencia: figSequencia,
  quadro: figQuadro,
  pares: figPares,
  pizza: figPizza,
  barras: figBarras,
  faixa: figFaixa,
  gavetas: figGavetas,
  texto: figTexto,
  listras: figListras,
  divide: figDivide,
  cerca: figCerca,
}
