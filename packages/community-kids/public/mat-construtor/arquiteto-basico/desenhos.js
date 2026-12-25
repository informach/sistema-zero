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
  const stage = document.querySelector('article'),
    left = () => stage.scrollHeight - stage.clientHeight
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
      (lab ? flex(num('start', 'Início', s, 1, 6) + num('step', 'Passo', d, 1, 5)) : ''),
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
        flex(num('base', 'Base', S.base, 10, 2000)),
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
      step('partA', l, S.partA, 1, 12) + flex(num('base', 'Km', S.base, 10, 2000)),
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
      ready = 'Complete a tabela de combinações, ou limpe as marcas, antes de conferir.'
    return (
      codes(S.second, S.first) +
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
      big(v + ' objetos'),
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
