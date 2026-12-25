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
      'As cinco peças',
      flex(
        pieces
          .map((p, k) =>
            btn('P' + (k + 1) + ' · ' + p.celulas.length, 'edit({v:' + k + '})', k === (S.v || 0)),
          )
          .join(''),
      ) +
        blocks(
          3,
          3,
          2,
          range(18).map((k) =>
            pieces[S.v || 0].celulas.some(([x, y, z]) => x + 3 * y + 9 * z === k)
              ? (S.v || 0) + 1
              : 0,
          ),
        ),
    )
  if (j === 2) return compareBlocks()
  const ar = S.ar || Array(18).fill(0),
    sel = S.sel || 1
  for (const [k, p] of pieces.entries()) {
    const cells = ar.flatMap((v, i) =>
      v === k + 1 ? [[i % 3, Math.floor(i / 3) % 3, Math.floor(i / 9)]] : [],
    )
    if (!matches(cells, p.celulas)) {
      ready =
        cells.length !== p.celulas.length
          ? 'Confira a quantidade de cubos da peça ' + (k + 1) + '.'
          : 'A forma da peça ' + (k + 1) + ' mudou. Veja o modelo e tente girá-lo.'
      break
    }
  }
  detail = 'As cinco peças cobrem o bloco 3 × 3 × 2 sem buracos nem sobreposições.'
  return panel(
    'Escolha uma peça',
    flex(
      pieces
        .map((p, k) =>
          btn(
            'P' + (k + 1) + ' · ' + ar.filter((n) => n === k + 1).length + '/' + p.celulas.length,
            'edit({sel:' + (k + 1) + ',piece:null,spot:0,preview:true,rot:false})',
            sel === k + 1,
            'style="border-color:' + p.cor + '"',
          ),
        )
        .join(''),
    ) +
      (S.preview || !ar.some(Boolean) ? viewPiece(sel - 1) : blocks(3, 3, 2, ar)) +
      flex(
        [0, 1]
          .map(
            (z) =>
              '<div class=layer>' +
              (z ? 'Topo' : 'Base') +
              grid(3, 3, (k) => {
                const m = k + 9 * z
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
    'Olhe de frente e de cima',
    v === 0 ? blocks(1, u, 2) : grid(1, v === 1 ? 2 : u, () => '<span class="sq fill"></span>'),
    flex(
      ['Inteira', 'De frente', 'De cima']
        .map((x, k) => btn(x, 'edit({face:' + k + '})', v === k))
        .join(''),
    ) + step('u', 'Torres', u, 1, 3),
  )
}
function bridge() {
  const [q, a, b, why] = bridges[game],
    k = order(game),
    n = book.notes[game],
    ok = !!n.solved
  return (
    '<section class="bridge"><h3>Agora é com você</h3><p>' +
    q +
    '</p><div class="flex">' +
    (k ? [b, a] : [a, b])
      .map((t, j) =>
        btn(
          t,
          'judge(' + j + ')',
          ok && j === k,
          'aria-pressed="' + (ok && j === k) + '" ' + (ok ? 'disabled' : ''),
        ),
      )
      .join('') +
    '</div><p id="why" role="status" class="yes">' +
    (ok ? 'Isso! ' + why : '') +
    '</p>' +
    (ok ? finalPrompt().replace(' hidden', '') : finalPrompt()) +
    '</section>'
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
  document.querySelectorAll('.bridge .flex button').forEach((el, k) => {
    el.classList.toggle('on', j === k)
  })
  get('transferNote').hidden = !ok
  document.querySelectorAll('.bridge .flex button').forEach((b, i) => {
    b.setAttribute('aria-pressed', i === j)
  })
  if (ok) {
    book.notes[game].solved = true
    save()
    document.querySelectorAll('.bridge .flex button').forEach((b) => {
      b.disabled = true
    })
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
  if (openQ() && !win && !review)
    get('answer').insertAdjacentHTML(
      'beforeend',
      '<button class="oral" onclick="oralExplain()">Expliquei em voz alta</button>',
    )
  const input = get('num')
  if (input) {
    const frac = /fração|chance|probabilidade|litro|metros|razão/i.test(D.q) || !!D.lab
    input.placeholder = frac ? 'Número ou fração' : 'Digite sua resposta'
    if (D.lab)
      input.placeholder =
        {
          26: 'Valor em %',
          27: 'Coordenada x',
          28: 'Total de caminhos',
          29: 'Expressão com n',
          30: 'Valor de B',
          31: 'Nº de saltos',
          32: 'Nº de fichas',
          33: 'Nº de fichas',
          34: 'Fração ou decimal',
        }[D.i] || 'Sua resposta'
    if (D.t !== 'probabilidade') input.inputMode = 'decimal'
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
    '" onchange="if(this.value!==\'\'&&this.validity.valid)nativeInput({' +
    k +
    ':Number(this.value)});else this.value=' +
    v +
    '"></label>'
  )
}
const toggleRow = (k, labels, v) =>
  flex(labels.map((l, j) => btn(l, 'edit({' + k + ':' + j + '})', j === v)).join(''))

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
const fmt = (x) => Number(x.toFixed(3)).toLocaleString('pt-BR').replace('-', '−'),
  letters = 'ABCDEFGHIJKLMNO',
  choice = (k, a, b) =>
    btn(a, 'edit({' + k + ':' + JSON.stringify(b).replaceAll('"', "'") + '})', S[k] === b),
  group = (a, f) => range(a).map(f).join(''),
  select = (k, v, l = v) => btn(l, "mark('" + k + "'," + v + ')', S[k]?.includes(v)),
  info = (l, x, m, c) =>
    readout(l, x) +
    bar(
      typeof x === 'string' ? Number(x.replaceAll('.', '').replace(',', '.').replace('%', '')) : x,
      m,
      l,
      c,
    ),
  series = (arr, fn) => flex(arr.map(fn).join('')),
  blue = '#147eaa',
  pink = '#c3376d',
  gold = '#ffbc28',
  teal = '#138875'
// Perguntas abertas têm uma parte que a tela confere (`pede`) antes de comparar o texto.
function askedFields() {
  if (!D.pede) return ''
  if (review) return flex(D.pede.map(({ l }, k) => readout(l, esc(S.asked[k]))).join(''))
  return D.pede
    .map(({ l, o }, k) =>
      o
        ? '<label>' +
          l +
          '</label>' +
          flex(
            o
              .map((x, n) =>
                btn(
                  x,
                  'pickAsked(this,' + k + ',' + n + ')',
                  S.asked?.[k] === x,
                  'aria-pressed="' + (S.asked?.[k] === x) + '"',
                ),
              )
              .join(''),
          )
        : (l.length > 26 ? '<label>' + l + '</label>' : '') +
          flex(
            '<label class="field">' +
              (l.length > 26 ? 'Resposta' : l) +
              '<input inputmode="text" autocomplete="off" aria-label="' +
              esc(l) +
              '" value="' +
              esc(S.asked?.[k] ?? '') +
              '" oninput="keepAsked(' +
              k +
              ',this.value)"></label>',
          ),
    )
    .join('')
}
function keepAsked(k, v) {
  S.asked = D.pede.map((_, j) => (j === k ? v : (S.asked?.[j] ?? '')))
  save()
}
function pickAsked(el, k, n) {
  keepAsked(k, D.pede[k].o[n])
  for (const b of el.parentElement.children) {
    b.classList.toggle('on', b === el)
    b.setAttribute('aria-pressed', String(b === el))
  }
}
function sameValue(text, target) {
  const x = number(text),
    v = number(target),
    size = (/[.,](\d+)$/.exec(String(text).trim())?.[1] ?? '').length
  if (Math.abs(x - v) < 1e-9) return true
  const k = 10 ** size
  return size >= 3 && Math.round(x * k) === Math.round(v * k)
}
function askedMistake() {
  if (!D.pede || review) return ''
  const typed = D.pede.map((_, k) => String(S.asked?.[k] ?? '').trim()),
    same = (k, x, v) => (D.pede[k].o ? x === v : sameValue(x, v)),
    empty = typed.findIndex((x, k) => (D.pede[k].o ? !x : !Number.isFinite(number(x))))
  if (empty >= 0)
    return (
      (D.pede[empty].o
        ? 'Antes de comparar, responda: “'
        : 'Antes de comparar, escreva um número em “') +
      D.pede[empty].l +
      '”.'
    )
  let wrong = D.pede.findIndex(({ v }, k) => !same(k, typed[k], v))
  if (wrong < 0) return ''
  if (D.solto) {
    const left = D.pede.map(({ v }) => v)
    wrong = typed.findIndex((x) => {
      const hit = left.findIndex((v) => sameValue(x, v))
      if (hit >= 0) left.splice(hit, 1)
      return hit < 0
    })
    if (wrong < 0) return ''
  }
  const field = D.pede[wrong],
    known = field.e?.find(([v]) => same(wrong, typed[wrong], v)),
    slip = known ? known[1] : field.o ? field.d : typed[wrong] + ' ainda não serve. ' + field.d
  S.told = slip === S.told ? hintPair()[1] || slip : slip
  save()
  return S.told
}
function sample() {
  const oral = ans === 'Expliquei em voz alta'
  return (
    '<div class="self"><div class="example"><b>Uma resposta possível</b><p>' +
    esc(D.e) +
    '</p></div><b>A sua resposta tem isto?</b>' +
    stepCriteria()
      .map((t, i) => '<p>' + esc(t) + '</p>' + flex(criterion(i, t, true) + criterion(i, t, false)))
      .join('') +
    (S.firstTry && S.firstTry !== String(ans) && S.firstTry !== 'Expliquei em voz alta'
      ? '<details class="example"><summary>Comparar com minha primeira ideia</summary><p>' +
        esc(S.firstTry) +
        '</p></details>'
      : '') +
    flex(btn(oral ? 'Explicar de novo' : 'Editar minha ideia', 'backToIdea()')) +
    '</div>'
  )
}
function criterion(i, t, ok) {
  const on = !!S[ok ? 'reviewed' : 'lacking']?.includes(i),
    label = ok ? 'Tem isto' : 'Falta isto'
  return btn(
    label,
    'markCriterion(this,' + i + ',' + ok + ')',
    on,
    'aria-pressed="' + on + '" aria-label="' + label + ' · ' + esc(t) + '"',
  )
}
function markCriterion(el, i, ok) {
  for (const key of ['reviewed', 'lacking']) S[key] = (S[key] || []).filter((n) => n !== i)
  S[ok ? 'reviewed' : 'lacking'].push(i)
  for (const b of el.parentElement.children) {
    b.classList.toggle('on', b === el)
    b.setAttribute('aria-pressed', String(b === el))
  }
  save()
}
// Cada parte pede uma marca, e o que falta leva de volta à ideia: sem isso, “não sei” valia estrela.
const criterionName = (i) => '“' + stepCriteria()[i].replace(/[.;]$/, '') + '”.'
function reviewGap() {
  const marked = [...(S.reviewed || []), ...(S.lacking || [])],
    open = stepCriteria().findIndex((_, i) => !marked.includes(i))
  if (open >= 0)
    return 'Falta marcar uma parte: ' + criterionName(open) + ' A sua resposta tem isto?'
  if (!S.lacking?.length) return ''
  return (
    'Ainda falta uma parte: ' +
    criterionName(Math.min(...S.lacking)) +
    ' Toque em “' +
    (ans === 'Expliquei em voz alta' ? 'Explicar de novo' : 'Editar minha ideia') +
    '” e complete.'
  )
}
function backToIdea() {
  const gap = S.lacking?.length ? criterionName(Math.min(...S.lacking)) : ''
  review = false
  S.reviewed = []
  S.lacking = []
  if (ans === 'Expliquei em voz alta') ans = ''
  draw()
  save()
  if (gap) msg('Complete a sua ideia: ' + gap)
  else repeatQ()
  get('written')?.focus()
}
function snapshots() {
  const n = book.notes[game],
    tests = n.tests || []
  return (
    comparison() +
    strategyPicker() +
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
              esc(fill(data[r.id].q, r.S).slice(0, 68)) +
              (fill(data[r.id].q, r.S).length > 68 ? '…' : '') +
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
    '<small>Aqui ficam os dois últimos testes deste jogo. Dá para reabrir os da pergunta de agora.</small></div>'
  )
}
function recordTest() {
  book.notes[game] ??= {}
  const n = book.notes[game],
    evidence = summaryEvidence()
  delete n.pick
  n.tests = [
    ...(n.tests || []),
    structuredClone({ id, S, ans, evidence, strategy: n.strategy }),
  ].slice(-2)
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
function composePiece() {
  const sel = S.sel || 1,
    ar = S.ar || Array(18).fill(0),
    shape = S.piece ?? pieces[sel - 1].celulas,
    list = []
  for (let t = 0; t < 18; t++) {
    const x = t % 3,
      y = Math.floor(t / 3) % 3,
      z = Math.floor(t / 9)
    if (shape.some(([a, b, c]) => a + x >= 3 || b + y >= 3 || c + z >= 2)) continue
    const indexes = shape.map(([a, b, c]) => t + a + 3 * b + 9 * c)
    if (indexes.every((m) => !ar[m] || ar[m] === sel)) list.push(indexes)
  }
  return list
}
function fitPiece() {
  const list = composePiece(),
    sel = S.sel || 1,
    ar = S.ar || Array(18).fill(0)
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
      ? 'Marque cada partida · AB e BA é a mesma'
      : forbid
        ? 'Símbolos A, B… · molduras 1, 2… · A1 não vale'
        : distinct
          ? 'Primeiro lugar × segundo lugar'
          : 'Lista A × lista B',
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
    big(pa.length + ' ' + (pair ? 'partidas' : distinct || forbid ? 'códigos' : 'combinações')) +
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
  addLiveTools()
  msg('Teste guardado. Mude uma condição e compare os resultados no diário.', 2)
}
function fitBoard() {
  const stage = document.querySelector('article')
  if (!win && !review && stage.scrollHeight - stage.clientHeight > 1)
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
  edit({ piece: remap, spot: 0, preview: true, rot: false })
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
  const ar = (S.ar || Array(18).fill(0)).slice(),
    sel = S.sel || 1
  const undo = [...(S.undo || []), ar.slice()].slice(-30)
  if (ar[m] === sel) ar[m] = 0
  else if (ar.filter((x) => x === sel).length >= pieces[sel - 1].celulas.length)
    return msg(
      'Você já usou todos os cubos desta peça. Selecione outra ou toque em um cubo da mesma peça para retirá-lo.',
    )
  else if (ar[m]) return msg('Esta posição já está ocupada. Retire primeiro o cubo da outra peça.')
  else ar[m] = sel
  edit({ ar, undo, preview: false })
}
function pieceButtons() {
  return fitControls()
}
function insertSymbol(x) {
  const n = get('num')
  n.focus()
  n.setRangeText(x, n.selectionStart, n.selectionEnd, 'end')
  ans = n.value
  save()
}
const box = (x, y, w, h, c = 'var(--berry)') =>
  '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="3" fill="' + c + '"/>'
const point = (x, y, r = 5, c = 'var(--berry)') =>
  '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/>'
const chip = (s, c = 'var(--paper)') =>
  '<strong class="tile" style="background:' + c + '">' + s + '</strong>'
const num = (k, l, v, m = 0, M = 1000, inc = 1) => field(k, l, v, m, M, inc)
const swapView = (a, b) => toggleRow('view', [a, b], S.view || 0)

function fillAnswer(x) {
  ans = x
  save()
  draw()
  get('num').focus()
}
function polygon(n) {
  const r = S.v ?? 0,
    pts = range(n).map((i) => [
      200 + 84 * Math.sin((2 * Math.PI * i) / n),
      95 - 84 * Math.cos((2 * Math.PI * i) / n),
    ])

  return panel(
    'Trace as diagonais de um canto só',
    svg(
      pts.map((p, i) => line(...p, ...pts[(i + 1) % n])).join('') +
        group(r, (k) => line(...pts[0], ...pts[k + 2], pink)) +
        point(...pts[0], 6, gold),
    ),
    step('v', 'Diagonais', r, 0, n - 3) +
      readout('Triângulos', r === n - 3 ? r + 1 : 'trace todas'),
  )
}
function resetTest() {
  if (!win && (S.touched || String(ans).trim())) {
    book.notes[game] ??= {}
    book.notes[game].backup = structuredClone({ id, S, ans })
    enter(id, true)
    msg('Etapa reiniciada. Abra o diário para recuperar a tentativa anterior.')
  } else enter(id, true)
}
// “Ouvir” lê a pergunta, o que está no quadro, as respostas para escolher e o recado.
function readQuestion(one) {
  const board = get('board'),
    labs = D.lab
      ? [...board.querySelectorAll('.cap,.field,.flex b,.readout,.formula')].map(
          (t) => t.innerText + ' ' + (t.querySelector('input')?.value || ''),
        )
      : [],
    choices = win ? [] : D.kind === 'ordering' ? D.order.map(({ label }) => label) : options,
    asked = win || review ? [] : (D.pede || []).flatMap(({ l, o }) => [l, ...(o || [])])
  say(
    [
      ask(),
      ...labs,
      ...asked,
      choices.length ? 'As respostas são: ' + choices.join('; ') : '',
      one && !win ? '' : get('instruction').innerText,
      review && !win ? 'Uma resposta possível: ' + D.e : '',
      ...(review && !win ? stepCriteria() : []),
      get('feedback').hidden ? '' : get('feedback').textContent,
    ]
      .filter(Boolean)
      .join('. ')
      .replaceAll('×', ' vezes ')
      .replaceAll('÷', ' dividido por ')
      .replaceAll('−', ' menos ')
      .replaceAll('²', ' ao quadrado ')
      .replaceAll('³', ' ao cubo ')
      .replaceAll('√', ' raiz de ')
      .replaceAll('π', ' pi ')
      .replaceAll('=', ' igual a ')
      .replaceAll('□', ' quadradinho '),
  )
}
function nativeInput(o) {
  const board = get('board'),
    el = document.activeElement,
    idx = [...board.querySelectorAll('input')].indexOf(el)
  edit(o)
  if (idx >= 0) board.querySelectorAll('input')[idx]?.focus({ preventScroll: true })
}
function comparison() {
  const n = book.notes[game],
    tests = n.tests || []
  return (
    '<aside class="compareNote"><strong>Compare os testes</strong><p>' +
    'Mude uma coisa por vez e veja o que acontece.' +
    '</p>' +
    (tests.length === 2
      ? '<label>Qual teste mostra melhor a sua ideia?</label>' +
        flex(
          ['Teste A', 'Teste B', 'Os dois']
            .map((s, j) =>
              btn(s, 'pickTest(' + j + ')', n.pick === j, 'aria-pressed="' + (n.pick === j) + '"'),
            )
            .join(''),
        )
      : '') +
    '</aside>'
  )
}
function pickTest(j) {
  const n = book.notes[game]
  n.pick = j
  save()
  get('records')
    .querySelectorAll('.compareNote button')
    .forEach((b, i) => {
      b.classList.toggle('on', i === j)
      b.setAttribute('aria-pressed', i === j)
    })
}
function finalPrompt() {
  const rows = book.notes[game]?.tests || []
  return (
    '<div id="transferNote" hidden><label>Como você verificou?</label><p>' +
    'Conte o que você testou antes de escolher.' +
    '</p>' +
    (rows.length ? '<small>Você pode consultar seus testes abaixo.</small>' : '') +
    '<textarea aria-label="Como você verificou?" maxlength="750" placeholder="Explique por escrito ou em voz alta." oninput="book.notes[game].final=this.value;save()">' +
    esc(book.notes[game]?.final) +
    '</textarea></div>'
  )
}
function finishFlags() {
  const cards = document.querySelectorAll('.stop')
  cards.forEach((b, g) => {
    const n = totalDone(g),
      done = !!book.notes[g]?.solved
    if (n === 3 && !book.retests[g]) {
      const label = done ? 'Desafio final concluído' : 'Desafio final pendente'
      b.querySelector('.disc').insertAdjacentHTML(
        'beforeend',
        '<span aria-hidden="true" title="' +
          label +
          '" class="flag ' +
          (done ? 'finished' : '') +
          '">' +
          (done ? '✓' : '!') +
          '</span>',
      )
      b.setAttribute('aria-label', b.getAttribute('aria-label') + ', ' + label)
    }
  })
  const score = document.querySelector('.score')
  const n = games.filter((_, g) => book.notes[g]?.solved).length
  if (score && n) {
    score.setAttribute(
      'aria-label',
      score.getAttribute('aria-label') + ', ' + n + ' desafios concluídos',
    )
    score.title = n + ' de 25 desafios finais concluídos'
  }
}
function addLiveTools() {
  const input = get('num')
  if (input) {
    if (D.lab && S.previous && ans === '' && !options.length)
      input.insertAdjacentHTML(
        'beforebegin',
        flex(
          btn('Usar de novo · ' + esc(String(S.previous).slice(0, 16)), 'fillAnswer(S.previous)'),
        ),
      )
    input.maxLength = 40
    input.placeholder =
      D.i === 66
        ? 'x; y'
        : D.t === 'probabilidade'
          ? 'Ex. 2/5'
          : D.lab
            ? 'Sua resposta'
            : 'Sua resposta'
  }
  if (D.kind === 'pieces' && win) {
    const board = get('board')
    board.querySelector('.cap').textContent = 'Montagem concluída'
    ;[...board.childNodes].forEach((n) => {
      if (n.nodeType === 3) n.remove()
    })
  }
  if (!win && !review) {
    const tabs = get('tray'),
      prev = book.notes[game]?.tests || []
    if (prev.length) {
      const b = tabs.querySelector('.purple')
      b.textContent = prev.length === 2 ? 'Comparar A e B' : 'Diário · 1 teste'
      b.setAttribute('aria-label', 'Diário de testes. ' + b.textContent)
    }
  }
  get('answer')
    .querySelectorAll('button')
    .forEach((b) => {
      if (b.classList.contains('on') || options.length)
        b.setAttribute('aria-pressed', String(b.classList.contains('on')))
    })
}

function summaryEvidence() {
  const b = get('board'),
    values = (sel) =>
      Array.from(b.querySelectorAll(sel), (x) => x.textContent.trim().replace(/\s+/g, ' ')).filter(
        Boolean,
      )
  const f = Array.from(
    b.querySelectorAll('input'),
    (x) => x.parentElement.innerText.trim() + ' ' + x.value,
  )
  let marked = S.kept?.length ? S.kept : values('.on')
  if (D.kind === 'ordering') return (S.seq || []).map((k) => D.order[k].label).join(' → ')
  if (S.graph) return '(' + (S.u ?? 1) + ', ' + (S.v ?? 1) + ') · ' + values('.eqrow').join(' / ')
  if (D.kind === 'pieces')
    return (
      'Base · ' +
      (S.ar || []).slice(0, 9).join(' ') +
      ' / Topo · ' +
      (S.ar || []).slice(9).join(' ')
    )
  const extra = values('.formula,.readout,.machine,.flex b')
  if (S.path2) extra.push('Trajeto ' + S.path2)
  if (S.moves) extra.push('Saltos ' + S.moves.map((x) => x + 1).join(' → '))
  if (S.ring) extra.push('Círculo ' + S.ring.join(', '))
  if (S.commands)
    extra.push(
      'Movimentos ' + S.commands.map((x) => ['↑', '→', '↓', '←']['NESW'.indexOf(x)]).join(' '),
    )
  if (D.i === 16) marked = (S.pa || []).map((k) => 'Casa ' + (k + 1))
  if (D.i === 81 && !D.transfer)
    marked = range(3).map(
      (k) =>
        'Aluno ' +
        (k + 1) +
        ' ' +
        range(3)
          .map((t) => ['?', 'sim', 'não'][S['t' + (k * 3 + t)] || 0])
          .join(', '),
    )
  if (D.i === 15 && D.j < 2) extra.unshift((S.board || range(10).map((x) => x + 1)).join(' + '))
  if (D.i === 163) extra.unshift((S.arr || []).join(' '))
  if (D.i === 21 && D.j === 5) extra.unshift((S.v || 0) + ' voltas de 90°')
  if (S.code || S.pool)
    extra.push('Senhas ' + [...(S.pool || []), S.code].filter(Boolean).join(', '))
  if (S.flag)
    extra.push(S.flag.map((k) => ['Azul', 'Verde', 'Amarela', 'Rosa', 'Roxa'][k]).join(' → '))
  if (S.draw) extra.push('Retiradas ' + S.draw.join(' → '))
  const text = [...f, ...extra, marked.length ? 'Marquei ' + marked.join(', ') : '']
    .filter(Boolean)
    .join(' · ')
  return text.length > 280
    ? text.slice(0, 277) + '…'
    : text || values('.cap')[0] || 'Estado inicial'
}
function traceDisplay(r) {
  return (
    (r.strategy != null ? '<b>' + strategyNames[r.strategy] + '</b><br>' : '') + esc(r.evidence)
  )
}
function normalizedAnswer() {
  const text = String(ans).trim().replaceAll('−', '-')
  // O laboratório da equação só lê o valor exato: 4,3333 vira 13/3 antes de conferir.
  if (D.lab && (D.i === 65 || D.i === 67) && S.a !== S.c) {
    const p = S.d - S.b,
      q = S.a - S.c
    if (decimals() >= 4 && Math.round(number(text) * 1e4) === Math.round((p / q) * 1e4))
      return p + '/' + q
  }
  return text
}
// Casas depois da vírgula no que foi escrito.
function decimals() {
  return (/^[-−]?\d*[.,](\d+)$/.exec(String(ans).trim())?.[1] ?? '').length
}
// A resposta é o valor v cortado ou arredondado, com duas casas ou mais?
function roundedFrom(v) {
  const k = 10 ** decimals(),
    t = number(ans)
  if (k < 100 || Math.abs(t - v) < 1e-9) return false
  return [Math.round(v * k), Math.trunc(v * k)].includes(Math.round(t * k))
}
// A segunda dica continua a primeira. Depois dela, volta ao começo.
function learnHint() {
  const [first, second] = hintPair()
  S.tipped = S.tipped === 1 ? 2 : 1
  save()
  msg(S.tipped === 2 ? second : first)
}

function needsSignedInput() {
  return (
    (D.i === 7 && (D.j === 3 || D.j === 5)) ||
    (D.i === 8 && D.j === 1) ||
    (D.i === 9 && D.j === 0) ||
    (D.i === 21 && D.j === 4)
  )
}
function fractionInput() {
  return (D.i === 40 && D.j === 1) || (D.i === 49 && D.j > 0) || (D.i >= 141 && D.i <= 144)
}
function addReadouts() {
  if (!win && D.i === 65 && D.transfer)
    get('instruction').textContent = 'Escreva a fração, como 7/2, ou o número com 4 casas.'
  if (!win && !review && fractionInput() && !D.o.length)
    get('instruction').textContent = 'Se não der um número inteiro, escreva a fração.'
  if (review && get('written')) get('written').readOnly = true
  const n = get('num')
  if (n && D.i === 66) {
    n.inputMode = 'text'
    n.placeholder = 'x; y'
  } else if (
    n &&
    (D.lab || [40, 49].includes(D.i) || (D.i >= 141 && D.i <= 144) || needsSignedInput())
  ) {
    n.insertAdjacentHTML(
      'afterend',
      flex(
        ['−', '/']
          .map((x) =>
            btn(
              x,
              "insertSymbol('" + x + "')",
              false,
              'aria-label="' + (x === '/' ? 'Fração' : 'Menos') + '"',
            ),
          )
          .join(''),
      ),
    )
    n.nextElementSibling.classList.add('symbols')
  }
}
const stepCriteria = () => D.rubric
