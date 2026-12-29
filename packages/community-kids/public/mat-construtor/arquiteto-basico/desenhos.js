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
      'Confira as quatro peças',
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
  detail = 'As quatro peças cobrem o bloco 3 × 3 × 2 sem buracos nem sobreposições.'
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
    v === 0 ? blocks(3, u, 2) : grid(3, v === 1 ? 2 : u, () => '<span class="sq fill"></span>'),
    flex(
      ['Inteira', 'De frente', 'De cima']
        .map((x, k) => btn(x, 'edit({face:' + k + '})', v === k))
        .join(''),
    ) + step('u', 'Fileiras', u, 1, 3),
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
const fmt = (x) => Number(x.toFixed(3)).toLocaleString('pt-BR').replace('-', '−'),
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
    '<div class="saved">' +
    (n.backup?.id === id && !win ? btn('Voltar ao que eu tinha feito', 'restoreBackup()') : '') +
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
    '<small>Compare os dois últimos testes deste jogo. É possível reabrir os da etapa atual.</small></div>'
  )
}
function recordTest() {
  book.notes[game] ??= {}
  const n = book.notes[game],
    evidence = summaryEvidence()
  delete n.pick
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
  return flex(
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
  )
}
// Fica ao lado do quadro, junto da resposta, para nada ser cortado na tela menor.
function pieceTip() {
  const model = S.preview || !S.ar?.some(Boolean)
  return (
    'Use todas as peças. Confira as duas camadas.' +
    (model
      ? composePiece().length
        ? ' A borda tracejada mostra onde a peça vai entrar.'
        : ' Sem espaço nessa posição. Tente outra orientação.'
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
      ? 'Marque as duplas · AB e BA contam juntas'
      : forbid
        ? 'Senha · A1 está bloqueada'
        : distinct
          ? 'Primeiro algarismo × segundo'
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
  msg('Teste guardado. Mude uma coisa e compare os dois no diário.', 2)
}
function fitBoard() {
  const stage = document.querySelector('#play article')
  if (!stage) return
  const left = () => stage.scrollHeight - stage.clientHeight
  if (win || review || left() <= 1) return
  get('play').classList.add('dense')
  // Se a coluna da resposta ainda passa do pé, os botões do diário vão para baixo do quadro, onde há lugar.
  const board = get('board'),
    tray = get('tray')
  if (
    left() > 1 &&
    tray.children.length &&
    board.offsetHeight + tray.offsetHeight + 40 < stage.clientHeight
  ) {
    board.insertAdjacentHTML('beforeend', flex(''))
    board.lastElementChild.append(...tray.children)
  }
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

function normalizedAnswer() {
  return String(ans).trim().replaceAll('−', '-').replaceAll('÷', '/')
}
const stepCriteria = () => D.rubric
function summaryEvidence() {
  const el = get('board'),
    res = [],
    rows = (arr, w) =>
      range(Math.ceil(arr.length / w))
        .map((j) => arr.slice(w * j, w * j + w).join(' '))
        .join('\n')
  if (D.i >= 87 && D.i <= 90)
    return (
      'x = ' +
      (S.v ?? 1) +
      ' · y = ' +
      (S.u ?? 1) +
      ' · ' +
      (S.view ? 'Eliminação' : 'Retas') +
      ' · soma ' +
      ((S.v ?? 1) + (S.u ?? 1)) +
      ' · diferença ' +
      ((S.v ?? 1) - (S.u ?? 1))
    )
  if (S.cells)
    return rows(
      S.cells.map((x) => (x ? '■' : '·')),
      6,
    )
  if (D.kind === 'pieces')
    return (
      'Base\n' +
      rows((S.ar || Array(18).fill(0)).slice(0, 9), 3) +
      '\nTopo\n' +
      rows((S.ar || Array(18).fill(0)).slice(9), 3)
    )
  if (D.i === 178 && D.j === 2)
    return ['Inteira', 'De frente', 'De cima'][S.face || 0] + ' · ' + (S.u || 1) + ' fileiras'
  if (S.bins) return S.bins.map((n, k) => letters[k] + ' = ' + n).join(' · ')
  if (D.i === 13) return 'Início ' + S.start + ' · passo ' + S.step + ' · posição ' + S.position
  if (S.slots)
    return Array.from(el.querySelectorAll('.places button'))
      .map((b) => b.textContent.split('×')[0].replace(/(\D)(\d|\?)/, '$1 $2'))
      .join(' · ')
  if (D.i >= 166 && D.i <= 169)
    return (
      'Mil · C · D · U\n' +
      Array.from(el.querySelectorAll('.tile'))
        .slice(-4)
        .map((b) => b.innerText)
        .join(' · ')
    )
  for (const b of el.querySelectorAll('.cap,.readout,.formula,.flex b,button.on,.field,.tile')) {
    const t = b.innerText.trim().replaceAll('\n', ' ') + (b.querySelector('input')?.value || '')
    if (t && !res.includes(t) && !/^●/.test(t)) res.push(t)
  }
  if (S.pa?.length && el.querySelector('.strip2'))
    res.push('Partes ' + S.pa.map((k) => k + 1).join(', '))
  if ((D.i >= 61 && D.i <= 68) || (D.i >= 91 && D.i <= 94)) res.push('Entrada ' + (S.v ?? 0))
  if (D.i === 78) res.push(el.lastChild.textContent)
  return res.join(' · ').slice(0, 320)
}
function traceDisplay(r) {
  return data[r.id].i === 9 || data[r.id].kind === 'pieces'
    ? '<code>' + esc(r.evidence) + '</code>'
    : esc(r.evidence || '')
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
  if (get('written')) get('written').readOnly = review
  const n = get('num')
  if (
    n &&
    (D.t === 'probabilidade' || (D.i >= 65 && D.i <= 68) || [5, 6, 7, 8, 10, 11, 16].includes(D.i))
  ) {
    const keys = D.t === 'probabilidade' ? ['/'] : D.lab ? [',', '/'] : ['−']
    n.insertAdjacentHTML(
      'afterend',
      flex(keys.map((x) => btn(x, "insertSymbol('" + x + "')")).join('')),
    )
  }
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
function orderBoard(i, a, b, c) {
  const top = i >= 162,
    units = top ? [a, b, c] : [c, a, b],
    arr = S.slots ?? [null, null, null],
    pos = S.pos ?? arr.indexOf(null)

  const full = arr.every((n) => n !== null),
    values = arr.map((k) => (k === null ? '?' : units[k]))
  const h =
    '<div class="places">' +
    ['Centenas', 'Dezenas', 'Unidades']
      .map((t, k) =>
        btn(
          t + '<strong>' + values[k] + '</strong>× ' + 10 ** (2 - k),
          'freeDigit(' + k + ')',
          k === pos,
        ),
      )
      .join('') +
    '</div>'
  return panel(
    'Toque em uma casa e ponha um algarismo',
    h +
      flex(
        units
          .map((x, k) => btn(x, 'putDigit(' + k + ')', false, arr.includes(k) ? 'disabled' : ''))
          .join('') + btn('Limpar', 'edit({slots:null,pos:null})'),
      ) +
      big(full ? values.map((v, k) => v * 10 ** (2 - k)).join(' + ') : '___ + __ + _'),
    full
      ? btn('Usar número formado', "fillAnswer('" + values.join('') + "')")
      : 'Use cada cartão uma vez.',
  )
}
function freeDigit(k) {
  const arr = (S.slots ?? [null, null, null]).slice()
  arr[k] = null
  edit({ slots: arr, pos: k })
}
function putDigit(k) {
  const arr = (S.slots ?? [null, null, null]).slice(),
    p = S.pos ?? arr.indexOf(null)
  if (p < 0) return
  arr[p] = k
  edit({ slots: arr, pos: arr.indexOf(null) })
}
function fillAnswer(x) {
  ans = x
  save()
  draw()
  get('num').focus()
}
function carry(a, b) {
  const x = String(a).split('').map(Number),
    y = String(b).split('').map(Number),
    u = x.map((k, j) => k + y[j]),
    v = S.parts || u
  const j = v.findLastIndex((t) => t > 9)
  return panel(
    'Some casa por casa',
    grid(4, 4, (k) =>
      chip(
        ['Mil', 'C', 'D', 'U', ...x, ...y, ...v][k],
        k > 11 && v[k - 12] > 9 ? '#ffe1a0' : 'var(--paper)',
      ),
    ) + readout('Parcelas', a + ' + ' + b),
    j > 0
      ? btn(
          'Trocar 10 ' +
            ['', 'centenas', 'dezenas', 'unidades'][j] +
            ' por 1 ' +
            ['', 'milhar', 'centena', 'dezena'][j],
          'edit({parts:[' + v.map((n, k) => (k === j ? n - 10 : k === j - 1 ? n + 1 : n)) + ']})',
          true,
        )
      : 'Pronto. Leia o total da esquerda para a direita.',
  )
}
function divide(i, j, a, b) {
  const [n, d] =
      i === 4
        ? [
            [250, 42],
            [100, 7],
            [1000, 24],
            [27, 9],
            [30, 7],
            [50, 4],
            [127, 8],
            [85, 6],
          ][j]
        : [a, b],
    v = S.v ?? (n > 500 ? Math.max(1, Math.floor(n / d / 10) * 10 - 10) : 1)
  if (i === 4 && j === 3) {
    return panel(
      'Teste um possível resto',
      dots(S.v ?? 0) + big((S.v ?? 0) + ' ÷ 9'),
      step('v', 'Sobra', S.v ?? 0, 0, 10) +
        ((S.v ?? 0) >= 9 ? 'Cabe outro grupo completo.' : 'Ainda não cabe outro grupo.'),
    )
  }
  if (i === 4 && j === 6) {
    return panel(
      'Volte ao número que foi dividido',
      big('8 × ' + v + ' + 7') + bar(v, 15, 'Grupos'),
      step('v', 'Grupos de 8', v, 1, 15),
    )
  }

  return panel(
    'Forme grupos iguais',
    big(v + ' × ' + d + ' = ' + v * d) +
      bar(v * d, n, 'Ocupado') +
      readout(v * d <= n ? 'Restam' : 'Passou do total em', Math.abs(n - v * d)) +
      (i === 4 && j === 5
        ? flex(
            ['Vermelho', 'Verde', 'Azul', 'Amarelo']
              .map((t, k) => chip(t, n - v * d === k + 1 ? '#ffdf8b' : 'white'))
              .join(''),
          )
        : ''),
    flex(
      step('v', 'Grupos', v, 0, Math.ceil(n / d) + 1) +
        (n > 80 ? num('v', 'Testar', v, 0, Math.ceil(n / d) + 1) : ''),
    ),
  )
}
function rate(j) {
  const [a, b, t, label, unit] = [
    [5, 40, 8, 'Cadernos', 'R$'],
    [6, 30, 15, 'Minutos', 'L'],
    [3, 18, 1, 'kg', 'R$'],
    [4, 20, 7, 'x', 'y'],
    [2, 1, 4, 'Entrada', 'Saída'],
    [3, 45, 8, 'Minutos', 'Páginas'],
    [2, 50, 7, 'cm', 'km'],
    [4, 600, 10, 'm²', 'mL'],
  ][j]
  if (j === 4)
    return panel(
      'O que acontece ao dobrar?',
      toggleRow('v', ['Idade', 'Gasolina', 'Impressora'], S.v || 0) +
        [
          info('Aos 6 anos · 1,16 m', 116, 240) + info('Aos 12 anos · 1,54 m', 154, 240),
          info('6 L · R$ 36', 36, 72) + info('12 L · R$ 72', 72, 72),
          info('6 páginas · 30 s', 30, 60) + info('12 páginas · 60 s', 60, 60),
        ][S.v || 0],
      'Compare os exemplos com a pergunta.',
    )
  const v = S.v ?? a,
    f = b / a

  return panel(
    'O que você sabe e o que quer saber',
    info(label + ' · ' + a + ' → ' + unit, b, Math.max(v, a) * f, blue) +
      (v === t && !win
        ? readout(label + ' · ' + v + ' → ' + unit, '?') + bar(v * f, Math.max(v, a) * f)
        : info(label + ' · ' + v + ' → ' + unit, v * f, Math.max(v, a) * f)) +
      big(S.view ? '(' + v + ' ÷ ' + a + ') × ' + b : b + ' ÷ ' + a + ' × ' + v),
    swapView('Por unidade', 'Por fator') + step('v', label, v, 1, Math.max(t, a) + 3),
  )
}
function scaleModel(lab, a) {
  const w = lab ? S.sideA : a,
    h = lab ? S.sideB : 2,
    k = S.scale ?? 1,
    d = Math.min(135 / (h * Math.max(k, 1)), 155 / (w * Math.max(k, 1)))

  return panel(
    'Antes e depois',
    svg(
      box(97 - (w * d) / 2, 158 - h * d, w * d, h * d, blue) +
        box(294 - (w * d * k) / 2, 158 - h * d * k, w * d * k, h * d * k) +
        txt(97, 181, w + ' × ' + h) +
        txt(294, 181, 'fator ' + fmt(k)),
    ),
    step('scale', 'Fator', k, 0.25, 4, 0.25) +
      (lab ? flex(num('sideA', 'Largura', w, 1, 5) + num('sideB', 'Altura', h, 1, 5)) : ''),
  )
}
function progressLine(lab, a) {
  const n = lab ? S.position : (S.position ?? 1),
    s = lab ? S.start : a,
    d = lab ? S.step : 3

  return panel(
    'Lugar e valor na sequência',
    svg(
      group(
        8,
        (j) =>
          box(
            16 + j * 47,
            152 - (s + j * d) * 3,
            36,
            (s + j * d) * 3,
            n === j + 1 ? 'var(--berry)' : 'var(--edge)',
          ) +
          txt(34 + j * 47, 174, j + 1) +
          txt(
            34 + j * 47,
            145 - (s + j * d) * 3,
            (lab ? n : 4) === j + 1 && j && !win ? '?' : s + j * d,
          ),
      ),
    ) + big(s + ' + ' + (n - 1) + ' × ' + d),
    step('position', 'Posição', n, 1, 8) +
      (lab ? flex(num('start', 'Começa em', s, 1, 6) + num('step', 'Aumenta de', d, 1, 5)) : ''),
  )
}
function lab(i) {
  if (i <= 6) {
    return panel(
      'Compare com 100% e com 200%',
      info('100%', S.base, S.base * 2, blue) +
        info('200%', 2 * S.base, S.base * 2, blue) +
        readout('Teste', S.percent + '%') +
        bar(S.percent, 200, 'Porcentagem escolhida'),
      step('percent', 'Porcentagem', S.percent, 5, 200, 5) +
        flex(num('base', '100% vale', S.base, 10, 2000)),
    )
  }
  if (i <= 8) {
    const l = i === 7 ? 'Horas' : 'Litros'

    return panel(
      'Percurso de ' + S.base + ' km',
      svg(
        line(23, 90, 377, 90, 'var(--edge)', 12) +
          group(
            S.partA + 1,
            (k) => point(23 + (k * 354) / S.partA, 90, 7) + txt(23 + (k * 354) / S.partA, 126, k),
          ) +
          txt(200, 50, l),
      ) + big(S.base + ' ÷ ' + S.partA),
      step('partA', l, S.partA, 1, 12) + flex(num('base', 'Quilômetros', S.base, 10, 2000)),
    )
  }
  if (i === 9) {
    return panel(
      S.pick != null ? 'Escolha uma casa vazia' : 'Escolha um quadrado para mover',
      grid(6, 6, (k) =>
        btn(
          S.pick === k ? '↗' : '',
          'relocate(' + k + ')',
          S.cells[k],
          'aria-label="Linha ' +
            (1 + Math.floor(k / 6)) +
            ', coluna ' +
            ((k % 6) + 1) +
            (S.cells[k] ? ', ocupada' : ', livre') +
            '"',
        ),
      ) +
        readout(
          'Por linha',
          range(6)
            .map((j) => S.cells.slice(6 * j, 6 * j + 6).filter(Boolean).length)
            .join(' · '),
        ),
      flex(btn('Ver original', 'edit({cells:D.lab.cells.slice(),pick:null})')),
    )
  }
  if (i <= 11) return scaleModel(true)
  if (i === 12) return plane(i)
  if (i === 13) return progressLine(true)
  if (i === 14) return parity(S.n, true)
  if (i === 15) {
    S.selected = (S.pa || []).map((k) => 1 + Math.floor(k / S.second) + ',' + (1 + (k % S.second)))
    if (S.selected.length && S.selected.length !== S.first * S.second)
      ready = 'Complete a tabela de senhas, ou limpe as marcas, antes de conferir.'
    return (
      codes(S.second, S.first)
        .replace('Lista A × lista B', 'Letra × número')
        .replace('combinações', 'senhas') +
      flex(
        btn('Limpar marcas', 'edit({pa:[]})') +
          btn('Trocar as listas', 'edit({first:S.second,second:S.first,pa:[]})'),
      )
    )
  }
  return triModel(S.a, S.b, true)
}
function relocate(k) {
  if (S.cells[k]) return edit({ pick: S.pick === k ? null : k })
  if (S.pick == null) return msg('Selecione primeiro uma peça pintada.')
  const a = S.cells.slice()
  a[S.pick] = false
  a[k] = true
  edit({ cells: a, pick: null })
}
function parity(n, lab = false) {
  const v = lab ? S.n : (S.v ?? n)

  return panel(
    'Organize em pares',
    flex(group(Math.floor(v / 2), () => chip('● ●')) + (v % 2 ? chip('●', '#ffdfa1') : '')) +
      big(v + ' peças'),
    lab
      ? step('n', 'Total', v, 2, 50)
      : step('v', 'Total', v, v % 2, v % 2 ? 39 : 40, 2) +
          (D.i === 77 ? btn('Trocar início', 'edit({v:' + (v % 2 ? 12 : 13) + '})') : ''),
  )
}
function plane(i, a, b) {
  const j = D.j,
    lab = i === 12,
    [hx, hy] =
      i === 0
        ? [
            [0, 0],
            [-5, 2],
            [-3, -7],
            [-6, 0],
            [0, 0],
            [2, 3],
            [4, 1],
            [2, 4],
          ][j]
        : [a, b],
    x = lab ? S.start.x : (S.x ?? hx),
    y = lab ? S.start.y : (S.y ?? hy)
  const n = lab ? 5 : i === 0 && [5, 7].includes(j) ? 12 : 9,
    d = 82 / n,
    X = (t) => 200 + d * t,
    Y = (t) => 95 - d * t
  const extras =
    i === 0
      ? {
          5: [[2, 11]],
          6: [
            [4, 5],
            [4, 9],
          ],
          7: [[8, 10]],
        }[j] || []
      : []
  let s =
    group(
      2 * n + 1,
      (k) =>
        line(X(k - n), 13, X(k - n), 177, 'var(--edge)', 1) +
        line(118, Y(k - n), 282, Y(k - n), 'var(--edge)', 1),
    ) +
    line(105, 95, 295, 95, blue, 2) +
    line(200, 6, 200, 184, blue, 2) +
    txt(310, 99, 'x') +
    txt(213, 15, 'y')
  if (extras.length)
    s +=
      line(X(hx), Y(hy), X(extras.at(-1)[0]), Y(extras.at(-1)[1]), gold, 3) +
      extras.map(([p, q]) => point(X(p), Y(q), 4, teal)).join('')
  if (!lab) s += point(X(hx), Y(hy), 5, teal)

  return panel(
    ('Ponto A · (' + x + ', ' + y + ')').replaceAll('-', '−'),
    svg(
      s +
        line(X(x), 95, X(x), Y(y), pink, 2) +
        line(200, Y(y), X(x), Y(y), pink, 2) +
        point(X(x), Y(y), 6, pink),
    ),
    flex(
      [
        [-1, 0, '←'],
        [1, 0, '→'],
        [0, 1, '↑'],
        [0, -1, '↓'],
      ]
        .map(([dx, dy, t]) =>
          btn(
            t,
            'edit({' +
              (lab ? 'start:{' : '') +
              'x:' +
              (x + dx) +
              ',y:' +
              (y + dy) +
              (lab ? '}' : '') +
              '})',
            false,
            Math.max(Math.abs(x + dx), Math.abs(y + dy)) > n ? 'disabled' : '',
          ),
        )
        .join(''),
    ) +
      (extras.length
        ? readout('Referências', [[hx, hy], ...extras].map((v) => '(' + v + ')').join(' · '))
        : ''),
  )
}

function polygon(n) {
  const r = S.v ?? 0,
    pts = range(n).map((i) => [
      200 + 84 * Math.sin((2 * Math.PI * i) / n),
      95 - 84 * Math.cos((2 * Math.PI * i) / n),
    ])

  return panel(
    'De um mesmo vértice',
    svg(
      pts.map((p, i) => line(...p, ...pts[(i + 1) % n])).join('') +
        group(r, (k) => line(...pts[0], ...pts[k + 2], pink)) +
        point(...pts[0], 6, gold),
    ),
    step('v', 'Diagonais', r, 0, n - 3),
  )
}
function path(a, b) {
  let seq = S.moves || [],
    x = 0,
    y = 0,
    m =
      group(b + 1, (j) => line(64, 160 - j * 58, 64 + a * 58, 160 - j * 58, 'var(--edge)')) +
      group(a + 1, (j) => line(64 + 58 * j, 160, 64 + 58 * j, 160 - b * 58, 'var(--edge)'))
  for (const s of seq) {
    m += line(
      64 + 58 * x,
      160 - 58 * y,
      64 + 58 * (x + s),
      160 - 58 * (y + 1 - s),
      'var(--berry)',
      6,
    )
    x += s
    y += 1 - s
  }

  return panel(
    S.view ? 'Um trecho de cada vez' : 'Trace um percurso até o alvo',
    S.view
      ? staircase(a, b)
      : svg(
          m +
            point(64 + a * 58, 160 - b * 58, 10, gold) +
            point(64 + x * 58, 160 - y * 58, 7, pink),
        ) + readout('Movimentos', seq.map((t) => (t ? '→' : '↑')).join(' ') || 'Início'),
    swapView('Percurso', 'Trechos') +
      (S.view
        ? 'Compare a quantidade de blocos de cada cor.'
        : flex(
            btn(
              '→ Direita',
              'edit({moves:[...(S.moves||[]),1]})',
              false,
              x === a ? 'disabled' : '',
            ) +
              btn(
                '↑ Subir',
                'edit({moves:[...(S.moves||[]),0]})',
                false,
                y === b ? 'disabled' : '',
              ) +
              btn(
                'Desfazer',
                'edit({moves:S.moves.slice(0,-1)})',
                false,
                seq.length ? '' : 'disabled',
              ),
          )),
  )
}
// ---- Cenas ----
// Cenas dos assuntos do 8º e do 9º ano. Cada uma recebe os seus números em `vis` e testa a ideia da pergunta.
function long(x) {
  return Number(x.toFixed(9))
    .toLocaleString('pt-BR', { maximumFractionDigits: 9 })
    .replace('-', '−')
}
const signed = (x) => (x < 0 ? '(' + long(x) + ')' : long(x)),
  raised = (n) => [...String(n)].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c] ?? '⁻').join(''),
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
  streets({ ang, ask, eq }) {
    const v = eq ? ang : (S.v ?? 50),
      x = S.v ?? 0,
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
      known = ask === 'inner' ? 180 - v : v,
      sides = (eq || []).map(([k, more]) => [
        (k > 1 ? k : '') + 'x' + (more ? ' + ' + more : ''),
        k * x + more,
      ])
    return panel(
      eq
        ? 'Os dois ângulos estão na mesma posição. Procure o x'
        : 'Gire a avenida e compare as duas ruas',
      svg(
        line(20, 55, 380, 55, blue, 5) +
          line(20, 135, 380, 135, blue, 5) +
          line(at(5), 5, at(185), 185, 'var(--berry)', 5) +
          arc(
            at(first[0]),
            first[0],
            first[1],
            first[2],
            teal,
            eq ? sides[0][0] : long(known) + '°',
          ) +
          arc(
            at(y),
            y,
            from,
            to,
            pink,
            eq ? sides[1][0] : win && known === ang ? long(to - from) + '°' : '?',
          ),
      ) +
        (eq
          ? sides.map((side) => readout(side[0] + ' com x = ' + x, side[1] + '°')).join('')
          : readout('Ângulo marcado', long(known) + '°')),
      eq ? dial('v', 'x', x, 0, 60, 5) : dial('v', 'Giro', v, 30, 150, 5),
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
  // Dois grupos que se cruzam: quem está nos dois entra uma vez só.
  sets({ a, b, na, nb, total }) {
    const v = S.v ?? 0
    return panel(
      'Ponha no meio quem está nos dois',
      svg(
        '<circle cx="150" cy="95" r="80" fill="' +
          blue +
          '" opacity=".22"/><circle cx="250" cy="95" r="80" fill="' +
          pink +
          '" opacity=".22"/>' +
          txt(112, 78, 'Só ' + a) +
          txt(288, 78, 'Só ' + b) +
          txt(200, 78, 'Os dois') +
          txt(112, 112, na - v) +
          txt(200, 112, v) +
          txt(288, 112, nb - v),
      ) +
        readout('Total de ' + a, na) +
        readout('Total de ' + b, nb) +
        (total ? readout('Ao todo', total) : ''),
      dial('v', 'Nos dois', v, 0, Math.min(na, nb)),
    )
  },
  // Todas as combinações, uma por casa. Marque as que servem.
  cells({ rows, cols, cap, show, total = true }) {
    const sel = S.pa || [],
      plain = !cols.join('').trim(),
      // Se as linhas não têm nome, as casas usam também o espaço da legenda.
      legenda = rows.join('').trim() ? 1 : 0,
      largura = cols.length + legenda
    return panel(
      cap,
      (plain
        ? grid(cols.length, rows.length, (k) => select('pa', k, ''))
        : grid(largura, rows.length + 1, (k) => {
            const c = (k % largura) - legenda,
              r = Math.floor(k / largura) - 1,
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
          })) + readout('Marcadas', sel.length + (total ? ' de ' + rows.length * cols.length : '')),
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
  // Planificação do cubo: marque duas faces.
  net() {
    const at = { A: [1, 0], B: [0, 1], C: [1, 1], D: [2, 1], E: [3, 1], F: [1, 2] },
      names = Object.keys(at),
      sel = (S.pa || []).slice(-2),
      [p, q] = sel.map((k) => at[names[k]]),
      touch = q && Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) === 1
    return panel(
      'Marque duas faces e imagine o cubo fechado',
      svg(
        names
          .map((n, k) => {
            const [x, y] = at[n]
            return (
              '<rect x="' +
              (82 + x * 60) +
              '" y="' +
              (5 + y * 60) +
              '" width="58" height="58" rx="4" fill="' +
              (sel.includes(k) ? '#ffe69e' : '#dceefa') +
              '" stroke="var(--berry)" stroke-width="3"/>' +
              txt(111 + x * 60, 41 + y * 60, n)
            )
          })
          .join(''),
      ) +
        readout(
          'As duas',
          q
            ? touch
              ? 'dividem uma borda'
              : 'não se tocam no desenho'
            : 'faltam ' + (2 - sel.length),
        ),
      flex(
        names
          .map((n, k) =>
            btn(
              n,
              'edit({pa:' + JSON.stringify([...sel.filter((x) => x !== k), k].slice(-2)) + '})',
              sel.includes(k),
            ),
          )
          .join(''),
      ),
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
  // Corte e junte: a figura vira um retângulo.
  shape({ f, a, b, h }) {
    const s = Math.min(230 / (f === 'trapezio' ? a + b : a * 1.35), 130 / h),
      W = a * s,
      H = h * s,
      y = 165,
      cut = S.view || 0,
      lean = f === 'paralelogramo' ? W * 0.3 : 0
    let art
    if (f === 'paralelogramo') {
      const x = 200 - (W + lean) / 2
      art = cut
        ? trace(
            'M' + (x + lean) + ' ' + y + 'h' + W + 'v' + -H + 'h' + -W + 'z',
            'var(--berry)',
            4,
            '#dceefa',
          ) +
          trace(
            'M' + (x + W) + ' ' + y + 'l' + lean + ' ' + -H + 'v' + H + 'z',
            pink,
            3,
            '#f7b8cf',
          ) +
          trace('M' + x + ' ' + y + 'l' + lean + ' ' + -H + 'v' + H + 'z', pink, 2, 'none', dashed)
        : trace(
            'M' + x + ' ' + y + 'h' + W + 'l' + lean + ' ' + -H + 'h' + -W + 'z',
            'var(--berry)',
            4,
            '#dceefa',
          ) + trace('M' + (x + lean) + ' ' + y + 'v' + -H, pink, 3, 'none', dashed)
      art += txt(200, 186, a) + txt(x + lean - 16, y - H / 2, h)
    }
    if (f === 'triangulo') {
      const x = 200 - W / 2,
        t = x + W * 0.65
      art =
        (cut
          ? trace('M' + x + ' ' + y + 'h' + W + 'v' + -H + 'h' + -W + 'z', pink, 3, '#f7b8cf')
          : '') +
        trace(
          'M' + x + ' ' + y + 'h' + W + 'L' + t + ' ' + (y - H) + 'z',
          'var(--berry)',
          4,
          '#dceefa',
        ) +
        trace('M' + t + ' ' + (y - H) + 'v' + H, pink, 3, 'none', dashed) +
        txt(200, 186, a) +
        txt(t - 14, y - H / 3, h)
    }
    if (f === 'trapezio') {
      const w = b * s,
        x = 200 - (cut ? W + w : W) / 2,
        d = (W - w) / 2
      art =
        trace(
          'M' + x + ' ' + y + 'h' + W + 'l' + -d + ' ' + -H + 'h' + -w + 'z',
          'var(--berry)',
          4,
          '#dceefa',
        ) +
        (cut
          ? trace(
              'M' + (x + W) + ' ' + y + 'h' + w + 'l' + d + ' ' + -H + 'h' + -W + 'z',
              pink,
              3,
              '#f7b8cf',
            ) + txt(x + W + w / 2, 186, b)
          : '') +
        trace('M' + (x + d) + ' ' + (y - H) + 'v' + H, pink, 3, 'none', dashed) +
        txt(x + W / 2, 186, a) +
        txt(x + W / 2, y - H - 8, b) +
        txt(x + d + 14, y - H / 2, h)
    }
    if (f === 'losango') {
      const x = 200 - W / 2,
        m = y - H / 2
      art =
        (cut
          ? trace('M' + x + ' ' + y + 'h' + W + 'v' + -H + 'h' + -W + 'z', pink, 3, '#f7b8cf')
          : '') +
        trace(
          'M' + x + ' ' + m + 'L200 ' + (y - H) + 'L' + (x + W) + ' ' + m + 'L200 ' + y + 'z',
          'var(--berry)',
          4,
          '#dceefa',
        ) +
        trace('M' + x + ' ' + m + 'h' + W + 'M200 ' + (y - H) + 'v' + H, pink, 3, 'none', dashed) +
        txt(200 + W / 4, m - 7, a) +
        txt(214, y - H / 4, h)
    }
    return panel(
      {
        paralelogramo: 'Leve o pedaço para o outro lado',
        triangulo: 'Quanto do retângulo é o triângulo?',
        trapezio: 'Junte dois trapézios iguais',
        losango: 'Quanto do retângulo é o losango?',
      }[f],
      svg(art),
      toggleRow(
        'view',
        [
          'A figura',
          { paralelogramo: 'Cortar e juntar', trapezio: 'Com outro igual' }[f] ||
            'Dentro do retângulo',
        ],
        cut,
      ),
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
  // A divisão casa por casa: o resto é que diz se ela acaba ou se repete.
  divide({ a, b, max = 6, pairs }) {
    const v = S.v ?? 0
    if (pairs) [a, b] = pairs[S.u || 0]
    let r = a % b
    const rows = range(v).map(() => {
      const from = r * 10,
        q = Math.floor(from / b)
      r = from % b
      return [from, q, r]
    })
    return panel(
      'Faça uma casa de cada vez',
      big(
        a +
          ' ÷ ' +
          b +
          ' = ' +
          Math.floor(a / b) +
          ',' +
          (rows.map((x) => x[1]).join('') || '?') +
          (r ? '…' : ''),
      ) +
        flex(
          rows
            .map(([from, q, rest]) =>
              chip(
                '<span>' +
                  from +
                  ' ÷ ' +
                  b +
                  ' = ' +
                  q +
                  '<br><small>resto ' +
                  rest +
                  '</small></span>',
              ),
            )
            .join(''),
        ) +
        readout('Resto agora', r),
      (pairs
        ? toggleRow(
            'u',
            pairs.map((x) => x.join('/')),
            S.u || 0,
          )
        : '') + dial('v', 'Casas', v, 0, max),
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
      ) +
        big(
          base == null
            ? 'Água até ' + long(v) + ' ' + unit
            : 'Base de ' + long(base) + ' × altura ' + long(v),
        ),
      dial('v', 'Altura em ' + unit, v, 0, h, d),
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
  // Tabela de dados: marque as linhas que entram.
  table({ head, rows, cap }) {
    const sel = S.pa || []
    return panel(
      cap,
      grid(head.length, rows.length + 1, (k) => {
        const c = k % head.length,
          r = Math.floor(k / head.length) - 1
        if (r < 0) return chip(head[c], '#ffe69e')
        return c ? chip(rows[r][c]) : btn(rows[r][0], "mark('pa'," + r + ')', sel.includes(r))
      }) + readout('Linhas marcadas', sel.length),
      flex(btn('Limpar', 'edit({pa:[]})')),
    )
  },
  // Quadrado mágico: a casa pedida recebe o número do teste.
  magic({ cells, goal, max = 20, min = 0 }) {
    const v = S.v ?? 0,
      at = cells.indexOf('v'),
      show = (x) => (typeof x === 'number' ? long(x) : '')
    return panel(
      'Todas as linhas, colunas e diagonais dão a mesma soma',
      grid(3, 3, (k) =>
        k === at ? chip(S.v == null ? '?' : long(v), '#ffe69e') : chip(show(cells[k])),
      ) +
        readout('Linha do meio', cells.slice(3, 6).map(signed).join(' + ')) +
        big(
          cells.slice(0, 2).map(signed).join(' + ') +
            ' + ' +
            (S.v == null ? '?' : signed(v)) +
            (S.v == null ? '' : ' = ' + long(sum(cells.slice(0, 2)) + v)),
        ),
      dial('v', 'Número que falta', v, min, max),
    )
  },
  // Um ponto anda no plano. A posição se lê nas duas linhas.
  move({ x, y, r = 8, mirror, name = 'P' }) {
    const a = x + (S.v ?? 0),
      b = y + (S.u ?? 0),
      X = (t) => 200 + t * (184 / r),
      Y = (t) => 95 - t * (88 / r)
    return panel(
      mirror ? 'Leve o ponto rosa até o reflexo' : 'Ande com o ponto e leia o novo lugar',
      svg(
        range(2 * r + 1)
          .map(
            (k) =>
              line(X(k - r), 7, X(k - r), 183, 'var(--edge)', 1) +
              line(16, Y(k - r), 384, Y(k - r), 'var(--edge)', 1),
          )
          .join('') +
          line(16, 95, 384, 95, 'var(--berry)', 3) +
          line(200, 7, 200, 183, mirror ? teal : 'var(--berry)', mirror ? 6 : 3) +
          range(2 * r + 1)
            .filter((k) => k !== r && (k - r) % 2 === 0)
            .map((k) => txt(X(k - r), 112, long(k - r)))
            .join('') +
          point(X(x), Y(y), 7, blue) +
          (S.v || S.u ? point(X(a), Y(b), 8, pink) : ''),
      ) + readout('Azul', name + ' (' + long(x) + ', ' + long(y) + ')'),
      dial('v', 'Lados', a - x, -r - x, r - x) + dial('u', 'Altura', b - y, -r - y, r - y),
    )
  },
  // O bloco de cubinhos visto por inteiro, de cima e de lado.
  block({ w, d, h }) {
    const v = S.v ?? 0,
      [across, up] = [
        [w, d],
        [w, d],
        [w, h],
        [d, h],
      ][v]
    return panel(
      'Ande em volta do bloco',
      v
        ? grid(across, up, () => chip(' ', ['', '#f7b8cf', '#dceefa', '#ffe69e'][v]))
        : blocks(
            w,
            d,
            h,
            range(w * d * h).map((k) => 1 + (Math.floor(k / (w * d)) % 2)),
          ),
      toggleRow('v', ['Inteiro', 'De cima', 'De frente', 'De lado'], v),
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
  // Um saco com duas cores. Pôr mais fichas de uma cor muda as duas contas.
  mix({ a, b, names, max = 10 }) {
    const v = S.v ?? 0
    return panel(
      'Ponha mais fichas e olhe a chance',
      flex(
        range(a + v)
          .map((k) => chip('●', k < a ? '#dceefa' : '#7cc6d6'))
          .join('') +
          range(b)
            .map(() => chip('○'))
            .join(''),
      ) +
        readout(names[0], a + v) +
        readout(names[1], b) +
        readout('Chance de ' + names[0].toLowerCase(), a + v + ' de ' + (a + b + v)),
      dial('v', 'Pôr', v, 0, max),
    )
  },
  // A cópia menor, repetida dentro do desenho de antes.
  shrink() {
    const v = S.v ?? 100,
      n = Math.floor(100 / v),
      s = (164 * v) / 100
    return panel(
      'Diminua os dois lados da cópia',
      svg(
        box(118, 13, 164, 164, '#dceefa') +
          range(n * n)
            .map((k) =>
              trace(
                'M' +
                  (118 + (k % n) * s) +
                  ' ' +
                  (177 - (Math.floor(k / n) + 1) * s) +
                  'h' +
                  s +
                  'v' +
                  s +
                  'h' +
                  -s +
                  'z',
                'var(--berry)',
                3,
                k ? 'none' : '#f7b8cf',
              ),
            )
            .join(''),
      ) +
        readout('Cada lado da cópia', v + '% do lado de antes') +
        readout('Cópias inteiras que cabem', n * n),
      dial('v', 'Lado', v, 20, 100, 10),
    )
  },
}
// ---- Fim das cenas ----
