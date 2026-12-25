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
      .replace(/[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (e) =>
        e === '²'
          ? ' ao quadrado '
          : e === '³'
            ? ' ao cubo '
            : ' elevado a ' +
              [...e]
                .map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c))
                .join('')
                .replace('-1', 'menos '),
      )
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
  if (D.i === 81 && D.transfer)
    marked = (S.pa || [0, 4]).map(
      (h) => 'Aluno ' + (Math.floor(h / 3) + 1) + ' no problema ' + ((h % 3) + 1),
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
  if (D.keys && get('num')) {
    get('num').insertAdjacentHTML(
      'afterend',
      flex(
        D.keys
          .map((x) =>
            btn(
              x,
              "insertSymbol('" + x + "')",
              false,
              'aria-label="' + { '−': 'Menos', '/': 'Fração', ',': 'Vírgula' }[x] + '"',
            ),
          )
          .join(''),
      ),
    )
    get('num').nextElementSibling.classList.add('symbols')
    if (review && get('written')) get('written').readOnly = true
    return
  }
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
// ---- Cenas ----
// Cenas dos assuntos do 8º e do 9º ano. Cada uma recebe os seus números em `vis` e testa a ideia da pergunta.
function long(x) {
  return Number(x.toFixed(9))
    .toLocaleString('pt-BR', { maximumFractionDigits: 9 })
    .replace('-', '−')
}
const signed = (x) => (x < 0 ? '(' + long(x) + ')' : long(x)),
  limit = (x, a, b) => Math.max(a, Math.min(b, x))
// O controle anda de `d` em `d`. Quando o caminho é comprido, `D` dá o passo maior.
function dial(k, l, v, min, max, d = 1, leap = 0) {
  const jump = (n, sign) =>
      btn(
        sign < 0 ? '−' + (leap ? long(n) : '') : '+' + (leap ? long(n) : ''),
        'edit({' + k + ':' + Number(limit(v + sign * n, min, max).toFixed(6)) + '})',
        false,
        ((sign < 0 ? v <= min : v >= max) ? 'disabled ' : '') +
          'aria-label="' +
          (sign < 0 ? 'Diminuir ' : 'Aumentar ') +
          l +
          (leap ? ' ' + long(n) : '') +
          '"',
      ),
    big = leap ? jump(leap, -1) : '',
    more = leap ? jump(leap, 1) : ''
  return flex(big + jump(d, -1) + '<b>' + l + ' ' + long(v) + '</b>' + jump(d, 1) + more)
}
const trace = (path, c, w = 3, fill = 'none', more = '') =>
  '<path d="' +
  path +
  '" fill="' +
  fill +
  '" stroke="' +
  c +
  '" stroke-width="' +
  w +
  '" stroke-linejoin="round" stroke-linecap="round" ' +
  more +
  '/>'
const dashed = 'stroke-dasharray="6 6"'
const scenes = {
  // A vírgula anda: cada casa multiplica ou divide por 10.
  power({ m, goal, min = -7, max = 9 }) {
    const v = S.v ?? 0,
      x = m * 10 ** v,
      text = long(x).replaceAll('.', ''),
      w = Math.min(34, 380 / text.length),
      left = 200 - (text.length * w) / 2
    return panel(
      'Cada casa que a vírgula anda vale 10 vezes',
      svg(
        [...text]
          .map((c, k) =>
            c === ','
              ? point(left + (k + 0.5) * w, 108, 6, pink)
              : box(left + k * w + 1, 62, w - 2, 52, teal).replace('/>', ' opacity=".18"/>') +
                txt(left + (k + 0.5) * w, 95, c),
          )
          .join('') +
          txt(
            200,
            152,
            v
              ? Math.abs(v) +
                  (Math.abs(v) === 1 ? ' casa' : ' casas') +
                  (v > 0 ? ' para a direita' : ' para a esquerda')
              : 'A vírgula ainda não andou',
          ),
      ) +
        big(long(m) + ' × 10' + raised(v) + ' = ' + long(x)) +
        (goal ? readout('Precisa dar', goal) : ''),
      dial('v', 'Casas', v, min, max),
    )
  },
  // Reta com os dois lados do zero: sai de `a` e dá um salto.
  jump({ a, min, max, d = 1, goal, l = 'Salto', start = 0, leap = 0 }) {
    const v = S.v ?? start,
      r = a + v,
      X = (t) => 22 + ((t - min) / (max - min)) * 356,
      step = max - min > 24 ? 5 : max - min > 14 ? 2 : 1,
      marks = range(Math.floor((max - min) / step) + 1).map((k) => min + k * step)
    return panel(
      'Para a direita soma. Para a esquerda tira',
      svg(
        line(14, 120, 386, 120, 'var(--edge)', 4) +
          marks
            .map(
              (t) =>
                line(X(t), 113, X(t), 127, t ? 'var(--edge)' : pink, 3) + txt(X(t), 150, long(t)),
            )
            .join('') +
          (v
            ? trace(
                'M' +
                  X(a) +
                  ' 112Q' +
                  (X(a) + X(r)) / 2 +
                  ' ' +
                  (v ? 30 : 112) +
                  ' ' +
                  X(r) +
                  ' 112',
                teal,
                4,
              )
            : '') +
          point(X(a), 120, 7, blue) +
          point(X(r), 120, 7, pink) +
          (goal == null ? '' : trace('M' + X(goal) + ' 60v48', 'var(--berry)', 3, 'none', dashed)),
      ) +
        big(long(a) + (v < 0 ? ' − ' : ' + ') + long(Math.abs(v)) + ' = ' + long(r)) +
        (goal == null ? '' : readout('Precisa parar em', long(goal))),
      dial('v', l, v, min - a, max - a, d, leap),
    )
  },
  // Quadro da multiplicação: cada parte de cima vezes cada parte do lado.
  split({ rows, cols, show }) {
    const open = S.pa || []
    return panel(
      'Toque em cada parte da área',
      grid(cols.length + 1, rows.length + 1, (k) => {
        const c = (k % (cols.length + 1)) - 1,
          r = Math.floor(k / (cols.length + 1)) - 1,
          cell = r * cols.length + c
        if (r < 0 && c < 0) return chip('×')
        if (r < 0) return chip(cols[c], '#ffe69e')
        if (c < 0) return chip(rows[r], '#dceefa')
        return btn(
          win
            ? show[r][c]
            : open.includes(cell)
              ? rows[r].replace('+', '') +
                (rows[r].length + cols[c].length > 5 ? '<br>×' : ' × ') +
                cols[c].replace('+', '')
              : '?',
          "mark('pa'," + cell + ')',
          open.includes(cell),
          'aria-label="Parte ' + (cell + 1) + '"',
        )
      }) + readout('Partes abertas', open.length + ' de ' + rows.length * cols.length),
      flex(btn('Abrir todas', 'edit({pa:range(' + rows.length * cols.length + ')})')),
    )
  },
  // Teste um valor: as contas da pergunta são refeitas com ele.
  test({
    cap = 'Teste um número',
    l = 'x',
    min = 0,
    max = 20,
    start = 0,
    d = 1,
    leap = 0,
    rows,
    art = '',
  }) {
    const v = S.v ?? start
    return panel(
      cap,
      rows
        .map(([text, sum, goal, tag], k) => {
          const whole = calc(sum, { v }),
            rest = typeof tag === 'number',
            r = rest ? whole % tag : whole,
            mood = tag === 'par' ? (r % 2 ? ' · ímpar' : ' · par') : '',
            shown = text.replaceAll('{v}', signed(v))
          if (rest)
            return (
              (text === rows[k - 1]?.[0]
                ? ''
                : big(shown + (text === '{v}' ? '' : ' = ' + long(whole)))) +
              readout('Dividido por ' + tag + ', sobra', r)
            )
          return (
            big(shown + ' = ' + long(whole) + mood) +
            (goal == null ? '' : readout('Precisa dar', long(goal)))
          )
        })
        .join('') + art,
      dial('v', l, v, min, max, d, leap),
    )
  },
  // Colunas: põe em ordem, mede com uma linha e troca o começo do eixo.
  chart({ names, vals, bases = [0], sort, mean, unit = '' }) {
    const base = bases[S.base || 0],
      order = range(vals.length)
    if (S.sort) order.sort((a, b) => vals[a] - vals[b])
    const top = Math.max(...vals),
      Y = (t) => 160 - ((t - base) / (top - base)) * 122,
      w = 340 / vals.length,
      v = S.v ?? 0,
      over = sum(vals.map((x) => Math.max(0, x - v))),
      under = sum(vals.map((x) => Math.max(0, v - x)))
    return panel(
      bases.length > 1
        ? 'Troque o começo do eixo'
        : mean
          ? 'Suba a linha até equilibrar'
          : 'Olhe os valores',
      svg(
        line(40, 160, 386, 160, 'var(--edge)', 3) +
          line(40, 24, 40, 160, 'var(--edge)', 3) +
          txt(20, 165, long(base)) +
          order
            .map(
              (k, j) =>
                box(
                  48 + j * w,
                  Y(vals[k]),
                  w - 12,
                  Math.max(1, 160 - Y(vals[k])),
                  j % 2 ? blue : teal,
                ) +
                txt(48 + j * w + (w - 12) / 2, Y(vals[k]) - 7, long(vals[k]) + unit) +
                (names ? txt(48 + j * w + (w - 12) / 2, 182, names[k]) : ''),
            )
            .join('') +
          (mean ? line(40, Y(v), 386, Y(v), pink, 4) : ''),
      ) +
        (mean
          ? readout('Passa da linha', long(over)) + readout('Falta para a linha', long(under))
          : ''),
      (sort ? toggleRow('sort', ['Como veio', 'Em ordem'], S.sort || 0) : '') +
        (bases.length > 1
          ? toggleRow(
              'base',
              bases.map((b) => 'Eixo começa em ' + b),
              S.base || 0,
            )
          : '') +
        (mean ? dial('v', 'Linha', v, 0, top, mean) : ''),
    )
  },
  // Duas ruas paralelas e uma avenida: girar a avenida muda os ângulos das duas ruas do mesmo jeito.
  streets({ ang, ask }) {
    const v = S.v ?? 50,
      rad = (v * Math.PI) / 180,
      dx = Math.cos(rad) / Math.sin(rad),
      at = (y) => 200 + (95 - y) * dx,
      arc = (x, y, from, to, c, name) => {
        const p = (t, r) =>
            x + r * Math.cos((t * Math.PI) / 180) + ' ' + (y - r * Math.sin((t * Math.PI) / 180)),
          m = (from + to) / 2
        return (
          trace(
            'M' + x + ' ' + y + 'L' + p(from, 26) + 'A26 26 0 0 0 ' + p(to, 26) + 'Z',
            c,
            2,
            c,
            'fill-opacity=".3"',
          ) +
          txt(
            x + 50 * Math.cos((m * Math.PI) / 180),
            y - 44 * Math.sin((m * Math.PI) / 180) + 6,
            name,
          )
        )
      },
      spots = { same: [55, 0, v], next: [55, v, 180], inner: [135, 0, v] },
      [y, from, to] = spots[ask],
      first = ask === 'inner' ? [55, 180 + v, 360] : [135, 0, v],
      known = ask === 'inner' ? 180 - v : v
    return panel(
      'Gire a avenida e compare as duas ruas',
      svg(
        line(20, 55, 380, 55, blue, 5) +
          line(20, 135, 380, 135, blue, 5) +
          line(at(5), 5, at(185), 185, 'var(--berry)', 5) +
          arc(at(first[0]), first[0], first[1], first[2], teal, long(known) + '°') +
          arc(at(y), y, from, to, pink, win && known === ang ? long(to - from) + '°' : '?'),
      ) + readout('Ângulo marcado', long(known) + '°'),
      dial('v', 'Giro', v, 30, 150, 5),
    )
  },
  // Um ponto P anda na circunferência e olha sempre para o mesmo arco.
  arc({ ang, ask }) {
    const v = S.v ?? 0,
      R = 78,
      C = [200, 98],
      at = (deg) => [
        C[0] + R * Math.cos((deg * Math.PI) / 180),
        C[1] - R * Math.sin((deg * Math.PI) / 180),
      ],
      a = at(270 - ang / 2),
      b = at(270 + ang / 2),
      p = at(90 + v * 15),
      M = (...pts) => 'M' + pts.map((t) => t.map((x) => x.toFixed(1)).join(' ')).join('L')
    return panel(
      'Leve o ponto P pela circunferência',
      svg(
        '<circle cx="200" cy="98" r="78" fill="none" stroke="var(--edge)" stroke-width="4"/>' +
          (ask === 'half' ? trace(M(a, b), blue, 4) : trace(M(a, C, b), blue, 4)) +
          trace(M(a, p, b), pink, 4) +
          (S.view ? trace(M(p, C), 'var(--berry)', 3, 'none', dashed) : '') +
          point(...C, 4) +
          point(...a, 6, blue) +
          point(...b, 6, blue) +
          point(...p, 7, pink) +
          txt(p[0], p[1] - 9, 'P') +
          (ask === 'half' ? '' : txt(C[0], C[1] + 34, ask === 'center' && !win ? '?' : ang + '°')),
      ) + readout('Ângulo em P', ask === 'center' || win ? long(ang / 2) + '°' : '?'),
      swapView('Sem o raio', 'Com o raio até P') + dial('v', 'P', v, -4, 4),
    )
  },
  // Anda um lado, gira sempre o mesmo tanto e repete.
  turtle({ turn, max = 12, free }) {
    const v = S.v ?? 1,
      t = free ? (S.u ?? 30) : turn,
      side = Math.min(70, 900 / (360 / t) / 1.6)
    let x = 0,
      y = 0
    const pts = [[0, 0]]
    for (const k of range(v)) {
      x += side * Math.cos((k * t * Math.PI) / 180)
      y -= side * Math.sin((k * t * Math.PI) / 180)
      pts.push([x, y])
    }
    const total = range(Math.round(360 / t)).map((k) => side * Math.sin((k * t * Math.PI) / 180)),
      high = Math.max(...total.map((_, k) => sum(total.slice(0, k + 1)))),
      zoom = Math.min(1, 150 / high),
      at = ([a, b]) =>
        (200 - (side * zoom) / 2 + a * zoom).toFixed(1) + ' ' + (178 + b * zoom).toFixed(1),
      closed = Math.hypot(x, y) < 1
    return panel(
      'Ande um lado e gire. Repita até fechar',
      svg(
        trace('M' + pts.map(at).join('L'), closed ? teal : pink, 5) +
          point(...at(pts.at(-1)).split(' '), 7),
      ) +
        readout('Girou ao todo', long(v * t) + '°') +
        readout('A figura', closed ? 'fechou' : 'ainda está aberta'),
      (free ? dial('u', 'Giro em graus', t, 30, 120, 10) : '') + dial('v', 'Lados', v, 1, max),
    )
  },
  // Polígono com diagonais saindo de um canto só: cada pedaço é um triângulo.
  fan({ n, all, name }) {
    const v = S.v ?? 0,
      at = (k) => {
        const t = -Math.PI / 2 + Math.PI / n + (k * 2 * Math.PI) / n
        return [200 + 86 * Math.cos(t), 96 + 86 * Math.sin(t)].map((x) => x.toFixed(1))
      },
      lines = all
        ? range(n).flatMap((a) =>
            range(n)
              .filter((b) => b > a + 1 && !(a === 0 && b === n - 1))
              .map((b) => [a, b]),
          )
        : range(n - 3).map((k) => [0, k + 2])
    return panel(
      all ? 'Trace as diagonais, uma por vez' : 'Trace as diagonais de um canto só',
      svg(
        trace(
          'M' +
            range(n)
              .map((k) => at(k).join(' '))
              .join('L') +
            'Z',
          'var(--berry)',
          4,
          '#dceefa',
        ) +
          lines
            .slice(0, v)
            .map(([a, b]) => trace('M' + at(a).join(' ') + 'L' + at(b).join(' '), pink, 3))
            .join('') +
          range(n)
            .map((k) => point(...at(k), 5, blue))
            .join(''),
      ) +
        (all ? readout('Diagonais traçadas', v) : readout('Triângulos', v + 1)) +
        (name ? readout('Figura', name) : ''),
      dial('v', 'Diagonais', v, 0, all ? Math.min(lines.length, n) : lines.length),
    )
  },
  // Caixa que enche camada por camada. As medidas já estão em decímetros.
  tank({ c, l, h, fill = h, cube = '1 litro', cap }) {
    const v = S.v ?? 0,
      s = Math.min(240 / (c + l * 0.5), 150 / (h + l * 0.35)),
      w = c * s,
      H = h * s,
      dx = l * s * 0.5,
      dy = l * s * 0.35,
      x = 200 - (w + dx) / 2,
      y = 180,
      up = v * s
    return panel(
      cap || 'Encha a caixa: cada cubo de 10 cm é ' + cube,
      svg(
        (v
          ? trace(
              'M' + x + ' ' + y + 'h' + w + 'v' + -up + 'h' + -w + 'z',
              blue,
              1,
              blue,
              'fill-opacity=".45"',
            ) +
            trace(
              'M' +
                x +
                ' ' +
                (y - up) +
                'l' +
                dx +
                ' ' +
                -dy +
                'h' +
                w +
                'l' +
                -dx +
                ' ' +
                dy +
                'z',
              blue,
              1,
              blue,
              'fill-opacity=".25"',
            )
          : '') +
          trace('M' + x + ' ' + y + 'h' + w + 'v' + -H + 'h' + -w + 'zl0 0', 'var(--berry)', 4) +
          trace(
            'M' + x + ' ' + (y - H) + 'l' + dx + ' ' + -dy + 'h' + w + 'l' + -dx + ' ' + dy,
            'var(--berry)',
            4,
          ) +
          trace('M' + (x + w) + ' ' + y + 'l' + dx + ' ' + -dy + 'v' + -H, 'var(--berry)', 4),
      ) +
        readout('Uma camada', long(c) + ' × ' + long(l) + ' cubos') +
        readout('Camadas', long(v) + ' de ' + long(fill)),
      dial('v', 'Camadas', v, 0, fill, fill % 1 ? 0.5 : 1),
    )
  },
  // Uma barra: em cima o valor, embaixo a porcentagem.
  percent({ base, max = 150, d = 5, start = 0, unit = '', goal }) {
    const v = S.v ?? start,
      X = (t) => 24 + (t / max) * 352
    return panel(
      '100% valem ' + unit + long(base),
      svg(
        box(24, 70, 352, 46, 'var(--edge)') +
          box(24, 70, Math.max(1, X(v) - 24), 46, teal) +
          range(Math.floor(max / 25) + 1)
            .map(
              (k) =>
                line(X(k * 25), 116, X(k * 25), 126, 'var(--berry)', 2) +
                txt(X(k * 25), 148, k * 25 + '%'),
            )
            .join('') +
          trace('M' + X(100) + ' 56v72', pink, 4, 'none', dashed) +
          txt(Math.min(X(100), 350), 46, unit + long(base)),
      ) +
        big(v + '% de ' + unit + long(base) + ' = ' + unit + long((v * base) / 100)) +
        (goal == null ? '' : readout('Precisa dar', unit + long(goal))),
      dial('v', 'Porcentagem', v, 0, max, d, d < 10 ? 25 : 0),
    )
  },
  // A fila aparece um lugar de cada vez. A regra é que leva até os lugares de longe.
  seq({ vals, names, cap = 'Abra os lugares da fila e ache a regra', first = 1 }) {
    const v = S.v ?? 2
    return panel(
      cap,
      flex(
        vals
          .slice(0, v)
          .map((x, k) =>
            chip(
              '<span>' +
                (typeof x === 'number' ? long(x) : x) +
                '<br><small>' +
                (names ? names[k] : k + first + 'º') +
                '</small></span>',
              k % 2 ? 'white' : '#dceefa',
            ),
          )
          .join(''),
      ) + readout('Abertos', v),
      dial('v', 'Lugares', v, 1, vals.length),
    )
  },
  // Retas no plano: o x anda e o desenho mostra o y de cada reta.
  graph({
    lines,
    xs = [0, 8],
    ys = [0, 16],
    pts = [],
    mark = 2,
    start = 0,
    d = 1,
    curve,
    names = ['x', 'y'],
  }) {
    const v = S.v ?? start,
      X = (t) => 40 + ((t - xs[0]) / (xs[1] - xs[0])) * 340,
      Y = (t) => 168 - ((t - ys[0]) / (ys[1] - ys[0])) * 152,
      at = ([m, b], x) => (curve ? curve[0] * x * x + curve[1] * x : m * x + b),
      shades = [teal, pink],
      ends = ([m, b]) => {
        const xa = m ? [(ys[0] - b) / m, (ys[1] - b) / m].sort((p, q) => p - q) : xs
        return [Math.max(xs[0], xa[0]), Math.min(xs[1], xa[1])]
      }
    return panel(
      'Mude o ' + names[0] + ' e leia no gráfico',
      svg(
        range(xs[1] - xs[0] + 1)
          .map(
            (k) =>
              line(X(xs[0] + k), 16, X(xs[0] + k), 168, 'var(--edge)', 1) +
              txt(X(xs[0] + k), 185, long(xs[0] + k)),
          )
          .join('') +
          range(Math.floor((ys[1] - ys[0]) / mark) + 1)
            .map(
              (k) =>
                line(40, Y(ys[0] + k * mark), 380, Y(ys[0] + k * mark), 'var(--edge)', 1) +
                txt(20, Y(ys[0] + k * mark) + 5, long(ys[0] + k * mark)),
            )
            .join('') +
          (ys[0] < 0 ? line(40, Y(0), 380, Y(0), 'var(--berry)', 2) : '') +
          (xs[0] < 0 ? line(X(0), 16, X(0), 168, 'var(--berry)', 2) : '') +
          (curve
            ? trace(
                'M' +
                  range(41)
                    .map((k) => {
                      const x = xs[0] + ((xs[1] - xs[0]) * k) / 40
                      return X(x).toFixed(1) + ' ' + Y(at([], x)).toFixed(1)
                    })
                    .join('L'),
                teal,
                4,
              )
            : lines
                .map((r, k) => {
                  const [p, q] = ends(r)
                  return line(X(p), Y(at(r, p)), X(q), Y(at(r, q)), shades[k], 4)
                })
                .join('')) +
          pts.map(([x, y]) => point(X(x), Y(y), 6, blue)).join('') +
          (lines || [[]])
            .map((r, k) =>
              at(r, v) >= ys[0] && at(r, v) <= ys[1] ? point(X(v), Y(at(r, v)), 7, shades[k]) : '',
            )
            .join(''),
      ) +
        (lines || [[]])
          .map((r, k) =>
            readout(lines?.length > 1 ? 'y da reta ' + (k + 1) : names[1], long(at(r, v))),
          )
          .join(''),
      dial('v', names[0], v, xs[0], xs[1], d),
    )
  },
  // Reparta pelas caixas. Uma volta completa põe um em cada caixa.
  bins({
    n,
    boxes,
    name = 'peças',
    box = 'Caixa',
    cap = 'Reparta do jeito mais igual que der',
    free,
  }) {
    const bins = S.bins || Array(boxes).fill(0),
      left = n - sum(bins)
    return panel(
      cap,
      flex(
        bins
          .map((x, k) =>
            btn(
              x,
              'edit({bins:' + JSON.stringify(bins.map((b, j) => b + (j === k))) + '})',
              x > 0,
              (left ? '' : 'disabled ') + 'aria-label="' + box + ' ' + (k + 1) + ': ' + x + '"',
            ),
          )
          .join(''),
      ) +
        big(
          free ? 'Ao todo: ' + sum(bins) + ' ' + name : 'Faltam ' + left + ' de ' + n + ' ' + name,
        ),
      flex(
        btn(
          'Uma volta completa',
          'edit({bins:' + JSON.stringify(bins.map((x) => x + 1)) + '})',
          false,
          left < boxes ? 'disabled' : '',
        ) + btn('Esvaziar', 'edit({bins:null})'),
      ),
    )
  },
  // Tire sem olhar. O pior caso é a ordem que mais demora.
  bag({ colors, goal, all }) {
    const got = S.got || colors.map(() => 0),
      shades = [blue, teal, pink],
      done = all ? got.every((x) => x > 0) : Math.max(...got) >= goal
    return panel(
      'Tente demorar o máximo: qual é a pior ordem?',
      colors
        .map(([name, n], k) => readout(name, got[k] + ' de ' + n) + bar(got[k], n, name, shades[k]))
        .join('') + big('Tiradas: ' + sum(got) + (done ? ' · já conseguiu' : ' · ainda não')),
      flex(
        colors
          .map(([name, n], k) =>
            btn(
              'Sai ' + name.toLowerCase(),
              'edit({got:' + JSON.stringify(got.map((x, j) => x + (j === k))) + '})',
              false,
              got[k] >= n || done ? 'disabled' : '',
            ),
          )
          .join('') + btn('De novo', 'edit({got:null})'),
      ),
    )
  },
  // Cada lugar tem as suas opções. Você decide quantas.
  slots({ names, max = 10, cap = 'Quantas opções cabem em cada lugar?' }) {
    const v = names.map((_, k) => S['p' + k] ?? 1)
    return panel(
      cap,
      big(v.join(' × ') + ' = ' + long(v.reduce((a, b) => a * b))),
      names.map((l, k) => dial('p' + k, l, v[k], 1, Array.isArray(max) ? max[k] : max)).join(''),
    )
  },
  // Todas as combinações, uma por casa. Marque as que servem.
  cells({ rows, cols, cap, show }) {
    const sel = S.pa || [],
      plain = !cols.join('').trim()
    return panel(
      cap,
      (plain
        ? grid(cols.length, rows.length, (k) => select('pa', k, ''))
        : grid(cols.length + 1, rows.length + 1, (k) => {
            const c = (k % (cols.length + 1)) - 1,
              r = Math.floor(k / (cols.length + 1)) - 1,
              cell = r * cols.length + c
            if (r < 0 && c < 0) return chip(' ')
            if (r < 0) return chip(cols[c], '#ffe69e')
            if (c < 0) return chip(rows[r], '#dceefa')
            return select(
              'pa',
              cell,
              show === 'soma'
                ? Number(rows[r]) + Number(cols[c])
                : show === 'par'
                  ? rows[r] + ' ' + cols[c]
                  : '',
            )
          })) + readout('Marcadas', sel.length + ' de ' + rows.length * cols.length),
      flex(btn('Limpar', 'edit({pa:[]})')),
    )
  },
  // Uma fila contada dos dois lados.
  queue({ n, who, l = 'Lugar' }) {
    const v = S.v ?? 1,
      back = S.view || 0,
      w = Math.min(28, 380 / n),
      x = (k) => 200 - (n * w) / 2 + (k + 0.5) * w
    return panel(
      'Conte a fila pelos dois lados',
      svg(
        range(n)
          .map((k) => {
            const at = back ? n - k : k + 1
            return (
              point(x(k), 88, w * 0.42, at === v ? pink : at < v ? teal : 'var(--edge)') +
              (w > 24 || at === v || at === 1 || at % 5 === 0
                ? txt(x(k), at === v && w <= 24 ? 146 : 128, at)
                : '')
            )
          })
          .join('') +
          txt(back ? 372 : 28, 50, back ? '←' : '→') +
          (who ? txt(x(back ? n - v : v - 1), 62, who) : ''),
      ),
      toggleRow('view', ['Contar da esquerda', 'Contar da direita'], back) + dial('v', l, v, 1, n),
    )
  },
  // O bloco pintado por fora e desmontado: cada camada mostra quantas faces de cada cubinho têm tinta.
  painted({ a, b, c }) {
    const v = S.v ?? 1,
      z = v - 1,
      edge = (x, n) => (x === 0) + (x === n - 1),
      shades = ['white', '#dceefa', '#ffe69e', '#f7b8cf', '#c9a7e8']
    return panel(
      'Em cada cubinho: quantas faces têm tinta',
      grid(a, b, (k) => {
        const n = edge(k % a, a) + edge(Math.floor(k / a), b) + edge(z, c)
        return chip(n, shades[n])
      }) + readout('Camada', v + ' de ' + c),
      dial('v', 'Camada', v, 1, c),
    )
  },
  // Um círculo e o furo: a área que sobra é a diferença das duas.
  ring({ R, r = 0, unit = '', square }) {
    const s = 84 / R,
      v = S.v ?? 0
    return panel(
      square
        ? 'O círculo encosta nos quatro lados'
        : r
          ? 'Tire do círculo grande o furo do meio'
          : 'Raio e contorno',
      svg(
        (square ? trace('M116 11h168v168h-168z', 'var(--berry)', 4) + txt(306, 100, square) : '') +
          point(200, 95, 84, teal).replace('/>', ' opacity=".35"/>') +
          (r
            ? point(200, 95, r * s, 'white') +
              line(200, 95, 200 - r * s, 95, pink, 3) +
              txt(200 - (r * s) / 2, 88, r)
            : '') +
          line(200, 95, 200 + 84 * 0.7, 95 - 84 * 0.71, blue, 3) +
          txt(200 + 84 * 0.42 + 10, 95 - 84 * 0.42 + 14, square ? 'raio' : R) +
          point(200, 95, 4),
      ) +
        (square
          ? ''
          : big(
              [
                'Raio de fora: ' + R + unit,
                'Área de fora: ' + R + ' × ' + R + ' × π',
                r ? 'Área do furo: ' + r + ' × ' + r + ' × π' : 'Contorno: 2 × ' + R + ' × π',
              ][v],
            )),
      square ? '' : dial('v', 'Passo', v, 0, 2),
    )
  },
  // Duas dízimas iguais depois da vírgula: na subtração, a parte sem fim some.
  tenx({ digits }) {
    const v = S.v ?? 0,
      k = digits.length,
      tail = digits.repeat(Math.ceil(6 / k)).slice(0, 6),
      by = 10 ** k
    return panel(
      'Faça sumir a parte que não acaba',
      big('x = 0,' + tail + '…') +
        (v > 0 ? big(by + 'x = ' + Number(digits) + ',' + tail + '…') : '') +
        (v > 1 ? big(by + 'x − x = ' + (win ? Number(digits) : '?')) : ''),
      dial('v', 'Passo', v, 0, 2),
    )
  },
  // Quem é ouvido na pesquisa: cada coluna é um ano da escola.
  sample({ years, options }) {
    const v = S.v ?? 0,
      hear = options[v][1]
    return panel(
      'Quem foi ouvido em cada grupo?',
      years
        .map(
          (y, k) =>
            readout(y, '') +
            flex(
              range(6)
                .map((n) => chip('●', n < hear[k] ? '#ffe69e' : 'white'))
                .join(''),
            ),
        )
        .join(''),
      toggleRow(
        'v',
        options.map((o) => o[0]),
        v,
      ),
    )
  },
  // A base sobe: o volume é a área da base vezes a altura.
  solid({ f, base, h, unit = 'cm', d = 1, labels = [], cap = 'Suba a base até encher' }) {
    const v = S.v ?? 0,
      H = 118,
      up = (v / h) * H,
      shape = (y, c, more) =>
        f === 'cilindro'
          ? '<ellipse cx="200" cy="' +
            y +
            '" rx="80" ry="20" fill="' +
            c +
            '" stroke="var(--berry)" stroke-width="3" ' +
            more +
            '/>'
          : trace('M120 ' + (y + 14) + 'h130l30 -30z', 'var(--berry)', 3, c, more)
    return panel(
      cap,
      svg(
        (f === 'cilindro'
          ? line(120, 160, 120, 160 - H) + line(280, 160, 280, 160 - H)
          : line(120, 174, 120, 174 - H) +
            line(250, 174, 250, 174 - H) +
            line(280, 144, 280, 144 - H)) +
          range(Math.max(1, Math.round(up / 6)))
            .map((k) => shape(160 - k * 6, '#dceefa', 'stroke-opacity=".25"'))
            .join('') +
          shape(160 - up, '#7cc6d6', '') +
          shape(160 - H, 'none', dashed) +
          (labels[0] ? txt(58, 164, labels[0]) : '') +
          (labels[1] ? txt(345, 100, labels[1]) : ''),
      ) + big('Base de ' + long(base) + ' × altura ' + long(v)),
      dial('v', 'Altura em ' + unit, v, 0, h, d),
    )
  },
  // Setores: cada fatia é uma parte da volta de 360°.
  pie({ parts, cap = 'Toque em uma fatia' }) {
    const v = S.v ?? 0,
      shades = [teal, blue, '#ffcf5c', pink]
    let from = -90
    const art = parts
      .map(([, deg], k) => {
        const p = (t) =>
            (200 + 84 * Math.cos((t * Math.PI) / 180)).toFixed(1) +
            ' ' +
            (95 + 84 * Math.sin((t * Math.PI) / 180)).toFixed(1),
          path =
            'M200 95L' + p(from) + 'A84 84 0 ' + (deg > 180 ? 1 : 0) + ' 1 ' + p(from + deg) + 'Z'
        from += deg
        return trace(path, 'white', 3, shades[k], k === v ? '' : 'fill-opacity=".45"')
      })
      .join('')
    return panel(
      cap,
      svg(art) + big(parts[v][0] + ': ' + parts[v][1] + '° de 360°'),
      toggleRow(
        'v',
        parts.map((x) => x[0]),
        v,
      ),
    )
  },
  // Duas medidas ligadas: o que acontece com uma acontece com a outra.
  ratio({ x, y, k, c = 0, max, d = 1, leap = 0, start = 0, goal, ux = '', uy = '' }) {
    const v = S.v ?? start,
      r = k * v + c
    return panel(
      c ? 'Uma parte é fixa. A outra acompanha' : 'Uma medida acompanha a outra',
      readout(x, ux + long(v)) +
        bar(v, max, x, blue) +
        readout(y, uy + long(r)) +
        bar(r, k * max + c, y, teal) +
        (goal ? readout('A pergunta fala de', goal) : ''),
      dial('v', x, v, 0, max, d, leap),
    )
  },
  // Duas tiradas do mesmo saco: a ficha volta ou fica fora.
  draws({ colors, back }) {
    const k = S.k ?? -1,
      now = colors.map(([, n], j) => n - (j === k && !back))
    return panel(
      k < 0
        ? 'O saco antes da 1ª tirada'
        : back
          ? 'A ficha voltou. O saco antes da 2ª tirada'
          : 'A ficha ficou fora. O saco antes da 2ª tirada',
      colors
        .map(
          ([name], j) =>
            readout(name, now[j]) +
            flex(
              range(now[j])
                .map(() => chip('●', ['#dceefa', '#ffe69e', '#f7b8cf'][j]))
                .join(''),
            ),
        )
        .join('') + readout('No saco', sum(now)),
      flex(
        colors
          .map(([name], j) => btn('Sai ' + name.toLowerCase(), 'edit({k:' + j + '})', j === k))
          .join('') + btn('De novo', 'edit({k:-1})'),
      ),
    )
  },
  // Casos para separar: toque nos que servem.
  cases({ cap, items }) {
    const sel = S.pa || []
    return panel(
      cap,
      flex(items.map((x, k) => btn(x, "mark('pa'," + k + ')', sel.includes(k))).join('')) +
        readout('Marcados', sel.length + ' de ' + items.length),
      flex(btn('Limpar', 'edit({pa:[]})')),
    )
  },
  // Uma figura na malha. Cada lado mostra quanto anda para o lado e para cima.
  poly({ pts, w, h, open, cap = 'Olhe um lado de cada vez' }) {
    const v = S.v ?? 0,
      s = Math.min(340 / w, 150 / h),
      X = (x) => 200 - (w * s) / 2 + x * s,
      Y = (y) => 168 - y * s,
      n = pts.length,
      [a, b] = [pts[v], pts[(v + 1) % n]]
    return panel(
      cap,
      svg(
        range(w + 1)
          .map(
            (k) =>
              line(X(k), Y(0), X(k), Y(h), 'var(--edge)', 1) +
              (w < 12 || k % 2 === 0 ? txt(X(k), 186, k) : ''),
          )
          .join('') +
          range(h + 1)
            .map(
              (k) =>
                line(X(0), Y(k), X(w), Y(k), 'var(--edge)', 1) +
                (k % 2 === 0 ? txt(X(0) - 14, Y(k) + 5, k) : ''),
            )
            .join('') +
          trace(
            'M' + pts.map(([x, y]) => X(x) + ' ' + Y(y)).join('L') + (open ? '' : 'Z'),
            'var(--berry)',
            4,
            open ? 'none' : '#dceefa',
            'fill-opacity=".6"',
          ) +
          line(X(a[0]), Y(a[1]), X(b[0]), Y(b[1]), pink, 6) +
          pts.map(([x, y]) => point(X(x), Y(y), 6, blue)).join(''),
      ) +
        readout('Para o lado', Math.abs(b[0] - a[0])) +
        readout('Para cima ou para baixo', Math.abs(b[1] - a[1])),
      open
        ? ''
        : toggleRow(
            'v',
            range(n).map((k) => 'Lado ' + (k + 1)),
            v,
          ),
    )
  },
  // Um corte paralelo à base divide os dois lados na mesma razão.
  thales({ up, down, side, max = 12 }) {
    const v = S.v ?? 0,
      t = up / (up + down),
      A = [200, 14],
      B = [70, 172],
      C = [300, 172],
      at = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k],
      d = at(A, B, t),
      e = at(A, C, t),
      L = (p, q, c, w = 4) => line(p[0], p[1], q[0], q[1], c, w)
    return panel(
      'O corte é paralelo à base',
      svg(
        L(A, B, 'var(--berry)') +
          L(A, C, 'var(--berry)') +
          L(B, C, blue, 5) +
          L(d, e, blue, 5) +
          txt(...at([112, 14], [48, 172], t * 0.8), up) +
          txt(...at([170, 14], [66, 172], t + (1 - t) * 0.45), down) +
          txt(...at([228, 14], [316, 172], t * 0.8), side) +
          txt(...at([232, 14], [322, 172], t + (1 - t) * 0.5), v || '?'),
      ) +
        readout('De um lado', up + ' ÷ ' + down + ' = ' + long(up / down)) +
        readout('Do outro', side + ' ÷ ' + (v || '?') + (v ? ' = ' + long(side / v) : '')),
      dial('v', 'Pedaço de baixo', v, 0, max),
    )
  },
  // Os quadrados desenhados sobre os três lados do triângulo de canto reto.
  squares({ a, b }) {
    const s = 26,
      x = 178,
      y = 104,
      v = S.v ?? 0,
      cell = (px, py, n, c) =>
        range(n * n)
          .map((k) => box(px + (k % n) * s + 1, py + Math.floor(k / n) * s + 1, s - 2, s - 2, c))
          .join('')
    return panel(
      'Conte os quadradinhos dos dois menores',
      svg(
        '<g transform="translate(53 54) scale(.64)">' +
          (v > 0
            ? cell(x - a * s, y - a * s + a * s - a * s, a, teal)
            : trace(
                'M' + x + ' ' + (y - a * s) + 'h' + -a * s + 'v' + a * s + 'h' + a * s + 'z',
                teal,
                3,
              )) +
          (v > 1
            ? cell(x, y, b, blue)
            : trace('M' + x + ' ' + y + 'h' + b * s + 'v' + b * s + 'h' + -b * s + 'z', blue, 3)) +
          trace(
            'M' +
              x +
              ' ' +
              (y - a * s) +
              'l' +
              b * s +
              ' ' +
              a * s +
              'l' +
              a * s +
              ' ' +
              -b * s +
              'l' +
              -b * s +
              ' ' +
              -a * s +
              'z',
            pink,
            3,
          ) +
          trace(
            'M' + x + ' ' + y + 'v' + -a * s + 'l' + b * s + ' ' + a * s + 'z',
            'var(--berry)',
            4,
            '#ffe69e',
          ) +
          txt(x + ((b + a) * s) / 2, y - ((a + b) * s) / 2 + 6, '?') +
          '</g>',
      ) + readout('Quadrados cheios', v + ' de 2'),
      dial('v', 'Encher', v, 0, 2),
    )
  },
}
// ---- Fim das cenas ----
