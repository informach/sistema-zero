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
  const amount = pieces.length === 6 ? 'seis' : 'cinco'
  if (!j)
    return panel(
      `Previsão · ${amount} peças`,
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
          3,
          range(27).map((k) =>
            pieces[S.v || 0].celulas.some(([x, y, z]) => x + 3 * y + 9 * z === k)
              ? (S.v || 0) + 1
              : 0,
          ),
        ),
    )
  if (j === 2) return compareBlocks()
  const ar = S.ar || Array(27).fill(0),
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
  detail = `As ${amount} peças cobrem o bloco 3 × 3 × 3 sem buracos nem sobreposições.`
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
      (S.preview || !ar.some(Boolean) ? viewPiece(sel - 1) : blocks(3, 3, 3, ar)) +
      '<div class="layerGrid">' +
      [0, 1, 2]
        .map(
          (z) =>
            '<div class=layer>' +
            ['Base', 'Meio', 'Topo'][z] +
            grid(3, 3, (k) => {
              const m = k + 9 * z
              return layerCell(m, ar, z, k)
            }) +
            '</div>',
        )
        .join('') +
      '</div>',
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
    'Mesmo perfil, volumes diferentes?',
    v === 0 ? blocks(3, u, 2) : grid(3, v === 1 ? 2 : u, () => '<span class="sq fill"></span>'),
    flex(
      ['Perspectiva', 'Frente', 'Topo']
        .map((x, k) => btn(x, 'edit({face:' + k + '})', v === k))
        .join(''),
    ) + step('u', 'Fileiras', u, 1, 3),
  )
}
const order = (g) => (g * 19 + Math.floor(g / 3) + 1) % 2
function reasonOrder(g) {
  const n = (g * 7 + Math.floor(g / 4) + 2) % 3
  return [n, (n + 1) % 3, (n + 2) % 3]
}
function bridge() {
  const [q, a, b] = bridges[game],
    k = order(game)
  return (
    '<section class="bridge"><h3>Decisão em equipe</h3><p>' +
    q +
    '</p><div id="claim" class="flex">' +
    (k ? [b, a] : [a, b]).map((t, j) => btn(t, 'judge(' + j + ')')).join('') +
    '</div><p id="why" aria-live="polite"></p><div id="defend" hidden><h3>Qual argumento sustenta sua resposta?</h3>' +
    reasonOrder(game)
      .map((t) => btn(reasons[game][t], 'defend(' + t + ')'))
      .join('') +
    '<p id="proofFeedback" aria-live="polite"></p></div>' +
    finalPrompt() +
    '</section>'
  )
}
function syncFinal() {
  const n = book.notes[game],
    yes = n.tried === order(game) || n.solved,
    why = get('why'),
    fb = get('proofFeedback')
  get('claim')
    .querySelectorAll('button')
    .forEach((el, k) => {
      const on = k === (n.solved ? order(game) : n.tried)
      el.classList.toggle('on', on)
      el.setAttribute('aria-pressed', on)
      el.disabled = !!n.solved
    })
  why.textContent = yes ? '' : n.tried != null ? 'Reveja sua hipótese. ' + prompts[game] : ''
  why.className = 'revise'
  get('defend').hidden = !yes
  get('defend')
    .querySelectorAll('button')
    .forEach((el, k) => {
      const on = reasonOrder(game)[k] === (n.solved ? 0 : n.reason)
      el.classList.toggle('on', on)
      el.setAttribute('aria-pressed', on)
      el.disabled = !!n.solved
    })
  fb.textContent = n.solved
    ? 'Desafio concluído! ' + bridges[game][3]
    : n.reason != null
      ? 'Essa explicação não sustenta a conclusão. ' + prompts[game]
      : ''
  fb.className = n.solved ? 'yes' : 'revise'
  get('transferNote').hidden = !n.solved
  const next = library.querySelector('.panel > .flex .purple')
  if (next) next.hidden = !n.solved
}
function judge(j) {
  const n = book.notes[game]
  if (n.solved) return
  if (n.tried !== j) delete n.reason
  n.tried = j
  save()
  syncFinal()
  if (j === order(game)) {
    get('defend').scrollIntoView({ block: 'nearest' })
    get('defend').querySelector('button').focus({ preventScroll: true })
  }
}
function defend(t) {
  const n = book.notes[game]
  if (n.tried !== order(game) || n.solved) return
  n.reason = t
  n.solved = t === 0
  save()
  syncFinal()
  get(n.solved ? 'transferNote' : 'proofFeedback').scrollIntoView({ block: 'nearest' })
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
    input.inputMode = 'text'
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
const fmt = (x) => Number(x.toFixed(3)).toLocaleString('pt-BR'),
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
// Cada critério pede uma marca, e o que falta leva de volta à ideia: sem isso, "não sei" passava.
const criterionName = (i) => '“' + stepCriteria()[i].replace(/[.;]$/, '') + '”.'
function reviewGap() {
  const list = stepCriteria(),
    marked = [...(S.reviewed || []), ...(S.lacking || [])],
    open = list.findIndex((_, i) => !marked.includes(i))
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
    testDifference(tests) +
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
  return journalRecord()
}
function solveAgain() {
  const b = book.notes[game]
  if (b) {
    b.solved = false
    delete b.tried
    delete b.reason
    delete b.final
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
    ar = S.ar || Array(27).fill(0),
    shape = S.piece ?? pieces[sel - 1].celulas,
    list = []
  for (let t = 0; t < 27; t++) {
    const x = t % 3,
      y = Math.floor(t / 3) % 3,
      z = Math.floor(t / 9)
    if (shape.some(([a, b, c]) => a + x >= 3 || b + y >= 3 || c + z >= 3)) continue
    const indexes = shape.map(([a, b, c]) => t + a + 3 * b + 9 * c)
    if (indexes.every((m) => !ar[m] || ar[m] === sel)) list.push(indexes)
  }
  return list
}
function fitPiece() {
  const list = composePiece(),
    sel = S.sel || 1,
    ar = S.ar || Array(27).fill(0)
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
        ? 'O tracejado indica o encaixe. Toque nas células para editar a peça.'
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
      ['Base', 'Meio', 'Topo'][z] +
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
  if (n) n.setAttribute('aria-label', responseLabel() || 'Sua resposta')
  const text = get('written')
  if (text) text.maxLength = D.limit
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
  if (!recordTest()) return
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
  const ar = (S.ar || Array(27).fill(0)).slice(),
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
function resetTest() {
  if (!win && (S.touched || String(ans).trim())) {
    book.notes[game] ??= {}
    book.notes[game].backup = structuredClone({ id, S, ans, review })
    enter(id, true)
    msg('Etapa reiniciada. Abra o diário para recuperar a tentativa anterior.')
  } else enter(id, true)
}
function readQuestion(one) {
  const spoken = [
    asked(),
    win ? '' : options.join('. '),
    get('feedback').textContent,
    one ? '' : get('instruction').innerText,
    one ? '' : speakBoard(),
    review ? 'Uma resposta possível. ' + D.e : '',
    review ? stepCriteria().join('. ') : '',
  ]
    .filter(Boolean)
    .join('. ')
  say(
    spoken
      .replaceAll('×', ' vezes ')
      .replaceAll('÷', ' dividido por ')
      .replaceAll('−', ' menos ')
      .replaceAll('²', ' ao quadrado ')
      .replaceAll('π', ' pi ')
      .replaceAll('=', ' igual a '),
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
    '<aside class="compareNote"><strong>Compare estratégias</strong><p>' +
    compareIdeas[game] +
    '</p>' +
    (tests.length === 2
      ? '<label>Qual teste sustenta melhor sua conclusão?</label>' +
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
    '<div id="transferNote" hidden><label>Como explicaria à equipe?</label><p>' +
    explainFinal[game] +
    ' Cite um dado do seu teste ou explique quando a conclusão mudaria.</p>' +
    (rows.length ? '<small>Você pode consultar seus testes abaixo.</small>' : '') +
    '<textarea aria-label="Como explicaria à equipe?" maxlength="750" placeholder="Explique por escrito ou em voz alta." oninput="book.notes[game].final=this.value;save()">' +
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
    score.title = `${n} de ${games.length} desafios finais concluídos`
  }
}
function addLiveTools() {
  const input = get('num')
  if (input) {
    if (
      D.lab &&
      S.previous &&
      ans === '' &&
      !options.length &&
      !get('answer').querySelector('[data-reuse]')
    )
      input.insertAdjacentHTML(
        'beforebegin',
        flex(
          btn(
            'Reusar resposta · ' + esc(String(S.previous).slice(0, 16)),
            'fillAnswer(S.previous)',
            false,
            'data-reuse',
          ),
        ),
      )
    input.maxLength = 40
    input.placeholder = 'Sua resposta'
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
      if (options.includes(b.textContent))
        b.setAttribute('aria-pressed', String(ans === b.textContent))
    })
}

function stepCriteria() {
  return D.rubric.length
    ? D.rubric
    : ['Expliquei a regra.', 'Mostrei um caso que comprova minha conclusão.']
}
function summaryEvidence() {
  return boardText()
}
function traceDisplay(r) {
  return (
    (r.strategy != null ? '<b>' + strategyNames[r.strategy] + '</b><br>' : '') + esc(r.evidence)
  )
}
function normalizedAnswer() {
  return String(ans).trim().replaceAll('−', '-')
}
// As duas dicas na ordem. A que o recado do erro já mostrou não volta primeiro.
function learnHint() {
  const pair = guidance()
  S.said ??= []
  let k = pair.findIndex((t) => !S.said.includes(t))
  if (k < 0) k = S.said.lastIndexOf(pair[0]) > S.said.lastIndexOf(pair[1]) ? 1 : 0
  S.said.push(pair[k])
  book.aid ??= {}
  book.aid[id] = Math.max(book.aid[id] ?? 0, k + 1)
  save()
  msg('Dica ' + (k + 1) + ' de 2 · ' + pair[k])
}
// 1º erro: só o engano. Do 2º em diante: o próximo passo, sem repetir a frase de antes.
// Na escolha, o recado do gabarito traz o engano e, depois da linha em branco, a conta inteira.
function mistake(feedback) {
  const [why, sum] =
      !feedback || feedback.startsWith('Seu valor ficou') ? [] : feedback.split('\n\n'),
    own = responseTip(why) || why,
    steps = [sum, ...guidance()].filter(Boolean)
  S.said ??= []
  S.tries = (S.tries || 0) + 1
  const last = S.said.at(-1),
    out = own && !S.said.includes(own) ? [own] : []
  if (!out.length || (sum && S.tries > 1))
    out.push(steps.find((t) => !S.said.includes(t)) ?? steps.find((t) => t !== last))
  S.said.push(...out)
  save()
  return (
    (own || options.length || !['numeric', 'lab'].includes(D.kind)
      ? ''
      : 'Ainda não é ' + ans + '. ') + out.join(' ')
  )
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

  if ((win && !parked) || review)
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
    : win && S.asking
      ? 'Comparar'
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
// A frase que pergunta: a última com “?” ou, sem nenhuma, a última do enunciado.
function mainQuestion() {
  const parts = asked().split(/(?<=[.?!:])\s+/)
  return parts.findLast((t) => t.endsWith('?')) ?? parts.at(-1)
}
function updateSpeech() {
  const s = get('speech'),
    f = get('feedback'),
    n = get('normal'),
    over = () => s.scrollHeight > s.clientHeight + 3
  s.classList.remove('trim')
  get('expandQ').hidden = true
  get('readagain').hidden = !narracao
  n.textContent = asked()
  s.scrollTop = 0
  if (!over()) return
  // Sem lugar para o enunciado inteiro, a pergunta fica e o recado entra embaixo dela.
  n.textContent = mainQuestion()
  get('expandQ').hidden = false
  get('readagain').hidden = true
  if (!f.hidden || !over()) return
  s.classList.add('trim')
  const words = n.textContent.split(' ')
  let l = 0,
    h = words.length
  while (l < h) {
    const m = Math.ceil((h + l) / 2)
    n.textContent = words.slice(0, m).join(' ') + '…'
    if (over()) h = m - 1
    else l = m
  }
  n.textContent = words.slice(0, l).join(' ') + '…'
}
function fullQuestion() {
  const f = get('feedback')
  openBox(
    '<h2>' +
      games[game][0] +
      '</h2><p class="originalText">' +
      esc(asked()) +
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
