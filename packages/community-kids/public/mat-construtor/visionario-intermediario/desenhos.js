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
  if (openQ() && !win && !review && !before())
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
    '</p></div><b>E a sua resposta?</b>' +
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
    label = ok ? 'Sim' : 'Ainda não'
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
const criterionName = (i) => '“' + stepCriteria()[i] + '”'
function reviewGap() {
  const list = stepCriteria(),
    marked = [...(S.reviewed || []), ...(S.lacking || [])],
    open = list.findIndex((_, i) => !marked.includes(i))
  if (open >= 0) return 'Falta responder: ' + criterionName(open)
  if (!S.lacking?.length) return ''
  return (
    'Falta uma parte: ' +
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
// Toda pergunta aberta começa por uma parte que a tela confere. Só depois vem o texto.
function firstPart() {
  if (!before()) return 'Agora explique com as suas palavras.'
  if (D.antes) return D.antes.q
  return D.scene.givenSteps
    ? 'Marque a primeira linha errada. Depois confira.'
    : 'Ponha as ideias em ordem. Depois confira.'
}
function firstDone() {
  const done = D.antes
    ? D.antes.q + ' ' + S.before
    : D.scene.givenSteps
      ? 'Você achou a linha errada.'
      : 'As ideias estão em ordem.'
  return '<br><small class="reflect">✓ ' + esc(done) + '</small>'
}
function checkFirst() {
  const k = D.antes ? options.indexOf(ans) : 0
  if (k < 0) {
    get('answer').scrollIntoView({ block: 'nearest' })
    return msg('Escolha uma resposta antes de conferir.')
  }
  const miss = D.antes ? D.antes.e[k] : proofMiss()
  if (miss) return msg(mistake(miss))
  S.before = D.antes ? ans : String(S.steps)
  if (D.antes) ans = ''
  save()
  draw()
  msg('Isso! Agora explique com as suas palavras.', 2)
}
function finishStage() {
  const { i, j } = D
  const active = get('board')
  if (get('written') && !review) {
    get('written').placeholder = 'Minha ideia e como testei…'
    get('instruction').insertAdjacentHTML('beforeend', firstDone())
  }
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
          : openQ() && !before()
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
// —— Peças dos quadros das rodadas novas ——
/** Os números da pergunta, na ordem. “1.000” é mil. */
const lidos = (q = D.q) =>
  D.ns ??
  [...q.matchAll(/\d+(?:\.\d{3})*(?:,\d+)?/g)].map((m) =>
    Number(m[0].replaceAll('.', '').replace(',', '.')),
  )
/** Linhas do quadro: [rótulo, valor] ou uma frase. */
const linhas = (...L) =>
  L.filter(Boolean)
    .map((l) => (typeof l === 'string' ? noteV(l) : readout(l[0], l[1])))
    .join('')
/** O número que responde a pergunta só aparece depois do acerto. */
const fecha = (v) => (win ? v : '?')
/** O valor que o quadro oferece no botão “Usar”. */
const oferece = (v) => '<span data-send="' + esc(v) + '"></span>'
const milhar = (x) =>
  Number(x).toLocaleString('pt-BR', { maximumFractionDigits: 6 }).replace('-', '−')
function regua(k, nome, v, lo, hi, inc = 1) {
  const vai = (d) => Number(Math.min(hi, Math.max(lo, v + d)).toFixed(6))
  return row(
    btn(
      '−',
      'edit({' + k + ':' + vai(-inc) + '})',
      false,
      (v <= lo ? 'disabled ' : '') + 'aria-label="Diminuir ' + nome + '"',
    ),
    num(k, nome, v, lo, hi, inc),
    btn(
      '+',
      'edit({' + k + ':' + vai(inc) + '})',
      false,
      (v >= hi ? 'disabled ' : '') + 'aria-label="Aumentar ' + nome + '"',
    ),
  )
}
/** Um valor para mexer e o que muda com ele. */
function testar(cap, nome, ini, lo, hi, ver, inc = 1, usar = true) {
  const x = S.v ?? ini
  return (
    panel(cap, ver(x), regua('v', nome, x, lo, hi, inc)) + (usar && S.v != null ? oferece(x) : '')
  )
}
function mudaCasa(i, d) {
  const casas = [...S.casas]
  casas[i] += d
  edit({ casas })
}
/** Quantas escolhas em cada casa. O total só aparece depois do acerto. */
function contaCasas(cap, nomes, max = 26, junta = ' × ', arte = '') {
  const v = nomes.map((_, i) => S['c' + i] ?? 1),
    total = junta === ' × ' ? v.reduce((a, b) => a * b, 1) : sum(v)
  return panel(
    cap,
    arte + big(v.join(junta) + ' = ' + fecha(milhar(total))),
    nomes.map((nome, i) => regua('c' + i, nome, v[i], 0, max)).join(''),
  )
}
const emReais = (x) =>
  'R$ ' +
  x.toLocaleString('pt-BR', { minimumFractionDigits: x % 1 ? 2 : 0, maximumFractionDigits: 2 })
/** Fita repartida: [tamanho, rótulo, cor]. */
function fitaPartes(partes, y = 62, h = 58) {
  const total = sum(partes.map((p) => p[0])) || 1
  let x = 20
  return partes
    .map(([n, rotulo, cor], i) => {
      const w = (360 * n) / total,
        art = n
          ? box(x, y, w, h, cor ?? [teal, blue, gold, pink][i % 4]) +
            txt(x + w / 2, y + h + 20, rotulo)
          : ''
      x += w
      return art
    })
    .join('')
}
/** Fila de bolinhas numeradas; as marcadas ficam cheias. */
const filaDe = (n, marcadas = []) =>
  row(
    range(n)
      .map(
        (k) =>
          '<span class="tokenV ' +
          (marcadas.includes(k + 1) ? '' : 'dim') +
          '">' +
          (k + 1) +
          '</span>',
      )
      .join(''),
  )
/** Reta com marcas: [valor, rótulo, cor]. */
function retaDe(lo, hi, marcas, cada = 1) {
  const X = (v) => 24 + (352 * (v - lo)) / (hi - lo)
  return svg(
    line(X(lo), 100, X(hi), 100, '#8594ad', 3) +
      range(Math.floor((hi - lo) / cada) + 1)
        .map(
          (k) =>
            line(X(lo + k * cada), 94, X(lo + k * cada), 106, '#8594ad', 2) +
            txt(X(lo + k * cada), 128, milhar(lo + k * cada)),
        )
        .join('') +
      marcas
        .map(([v, r, c = pink], i) => point(X(v), 100, 8, c) + txt(X(v), i % 2 ? 60 : 78, r))
        .join(''),
  )
}
/** Tabela simples: a primeira linha é o cabeçalho. */
const tabelaDe = (cabeca, corpo) =>
  '<table class="freq"><thead><tr>' +
  cabeca.map((c) => '<th>' + c + '</th>').join('') +
  '</tr></thead><tbody>' +
  corpo
    .map(
      (l) =>
        '<tr>' +
        l.map((c, i) => (i ? '<td>' + c + '</td>' : '<th>' + c + '</th>')).join('') +
        '</tr>',
    )
    .join('') +
  '</tbody></table>'
/** Dois grupos que podem ter gente em comum. */
function doisGrupos(a, b, so, ambos, sob, fora) {
  return svg(
    circle(150, 92, 66, blue) +
      circle(250, 92, 66, pink) +
      txt(118, 97, so) +
      txt(200, 97, ambos) +
      txt(282, 97, sob) +
      txt(96, 18, a) +
      txt(304, 18, b) +
      (fora == null ? '' : txt(372, 180, fora)),
  )
}
/** Toque na ficha para marcar ou desmarcar. */
const marcar = (lista, k = 'marks') => row(lista.map((r, i) => select(k, i, r)).join(''))
function poeCasa({ casa }) {
  const k = S.sel ?? D.grade.findIndex((x) => !x)
  edit({ sel: k, q: { ...S.q, [k]: casa } })
}
/** Grade com os eixos no meio (ou no canto, se `lo` for 0). */
function gradeDe(lo, hi, arte) {
  const u = 170 / (hi - lo),
    X = (v) => 200 + (v - (lo + hi) / 2) * u,
    Y = (v) => 95 - (v - (lo + hi) / 2) * u,
    cada = hi - lo > 14 ? 3 : 1
  return svg(
    range(Math.floor((hi - lo) / cada) + 1)
      .map(
        (k) =>
          line(X(lo + k * cada), Y(lo), X(lo + k * cada), Y(hi), '#dce2ee', 1) +
          line(X(lo), Y(lo + k * cada), X(hi), Y(lo + k * cada), '#dce2ee', 1),
      )
      .join('') +
      line(X(lo), Y(0), X(hi), Y(0), '#667393', 2) +
      line(X(0), Y(lo), X(0), Y(hi), '#667393', 2) +
      txt(X(hi) + 12, Y(0) + 4, 'x') +
      txt(X(0) + 12, Y(hi) + 4, 'y') +
      arte(X, Y),
  )
}
/** Pessoas numa roda; as linhas ligam as `k` primeiras a todas as outras. */
function rodaDe(n, k) {
  const P = range(n).map((i) => [
    200 + 125 * Math.sin((2 * Math.PI * i) / n),
    95 - 78 * Math.cos((2 * Math.PI * i) / n),
  ])
  return svg(
    P.map((a, i) =>
      P.slice(i + 1)
        .map((b, j) => (i < k ? line(a[0], a[1], b[0], b[1], i === k - 1 ? pink : blue, 2) : ''))
        .join(''),
    ).join('') + P.map((a, i) => point(a[0], a[1], 8, i < k ? pink : teal)).join(''),
  )
}
/** Setor de um círculo, em graus, a partir do alto. */
function setorDe(graus, x = 200, y = 92, r = 78, cor = gold) {
  const f = ([g, q]) => [
      x + q * Math.sin((g * Math.PI) / 180),
      y - q * Math.cos((g * Math.PI) / 180),
    ],
    [u, v] = f([Math.min(359.9, graus), r])
  return (
    circle(x, y, r, blue) +
    (graus > 0
      ? '<path d="M' +
        x +
        ' ' +
        y +
        'L' +
        x +
        ' ' +
        (y - r) +
        'A' +
        r +
        ' ' +
        r +
        ' 0 ' +
        (graus > 180 ? 1 : 0) +
        ' 1 ' +
        u +
        ' ' +
        v +
        'Z" fill="' +
        cor +
        '"/>'
      : '')
  )
}
const mdc = (a, b) => (b ? mdc(b, a % b) : a)
/** Mostra a conta uma linha por vez. A última só aparece depois do acerto. */
function revela(cap, cabeca, corpo, arte = '', botoes = null) {
  const k = S.k ?? 0,
    fim = corpo.length - 1
  return panel(
    cap,
    arte +
      tabelaDe(
        cabeca,
        corpo.map(([nome, valor], i) => [nome, i > k ? '·' : i === fim ? fecha(valor) : valor]),
      ),
    botoes
      ? toggleRow('k', botoes, k)
      : row(
          btn('← Voltar', 'edit({k:' + (k - 1) + '})', false, k ? '' : 'disabled'),
          btn('Próxima linha', 'edit({k:' + (k + 1) + '})', false, k < fim ? '' : 'disabled'),
        ),
  )
}
const sobrescrito = (n) => [...String(n)].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d] ?? '⁻').join('')
/** Círculo com `n` pontos numerados e linhas entre os pares dados. */
function relogioDe(n, pares = [], marcados = [], inicio = 0) {
  const P = range(n).map((i) => [
    200 + 78 * Math.sin((2 * Math.PI * i) / n),
    95 - 78 * Math.cos((2 * Math.PI * i) / n),
  ])
  return svg(
    circle(200, 95, 78, blue) +
      pares.map(([a, b]) => line(P[a][0], P[a][1], P[b][0], P[b][1], pink, 3)).join('') +
      P.map(
        (p, i) =>
          point(p[0], p[1], 11, marcados.includes(i) ? pink : '#dfe7f5') +
          txt(p[0], p[1] + 4, i + inicio),
      ).join(''),
  )
}
/** Cada pessoa ligada às duas vizinhas e à da frente. Com número ímpar, uma fica sem par. */
function tresCada(n) {
  const P = range(n).map((i) => [
      200 + 125 * Math.sin((2 * Math.PI * i) / n),
      95 - 78 * Math.cos((2 * Math.PI * i) / n),
    ]),
    m = Math.floor(n / 2),
    pares = [...P.map((_, i) => [i, (i + 1) % n]), ...range(m).map((i) => [i, i + m])]
  return svg(
    pares.map(([a, b]) => line(P[a][0], P[a][1], P[b][0], P[b][1], blue, 3)).join('') +
      P.map((p, i) => point(p[0], p[1], 9, n % 2 && i === n - 1 ? pink : teal)).join(''),
  )
}
/** Programa em linhas. A linha da vez leva a seta. */
const codigoDe = (programa, vez = -1) =>
  tabelaDe(
    ['', 'Programa'],
    programa.map((t, i) => [i === vez ? '▶' : i + 1, i === vez ? '<b>' + t + '</b>' : t]),
  )
/** Anda pelo programa. Cada passo é [linha da vez, [rótulo, valor], …]. */
function rodaPrograma(cap, programa, passos) {
  const k = S.k ?? 0,
    [vez, ...mostra] = passos[k]
  return panel(
    cap,
    codigoDe(programa, vez) + linhas(...mostra),
    row(
      btn('← Voltar', 'edit({k:' + (k - 1) + '})', false, k ? '' : 'disabled'),
      btn(
        'Próximo passo',
        'edit({k:' + (k + 1) + '})',
        false,
        k < passos.length - 1 ? '' : 'disabled',
      ),
    ),
  )
}
/** Fluxograma de uma pergunta só. `lado`: 0 segue o “sim”, 1 segue o “não”. */
function fluxoDe(entra, pergunta, sim, nao, lado) {
  const cor = (i) => (i === lado ? pink : '#8594ad'),
    seta = (x, y, c) =>
      '<polygon points="' + [x - 6, y - 9, x + 6, y - 9, x, y].join(' ') + '" fill="' + c + '"/>',
    casa = (x, y, w, t, c) =>
      box(x, y, w, 30, '#eef2fa') + line(x, y + 30, x + w, y + 30, c, 3) + txt(x + w / 2, y + 20, t)
  return svg(
    casa(140, 4, 120, entra, blue) +
      line(200, 34, 200, 48, blue, 3) +
      seta(200, 54, blue) +
      '<polygon points="200,54 300,88 200,122 100,88" fill="#fff3cf" stroke="' +
      gold +
      '" stroke-width="3"/>' +
      txt(200, 93, pergunta) +
      line(100, 88, 70, 88, cor(0), 3) +
      line(70, 88, 70, 142, cor(0), 3) +
      seta(70, 150, cor(0)) +
      txt(84, 80, 'sim') +
      line(300, 88, 330, 88, cor(1), 3) +
      line(330, 88, 330, 142, cor(1), 3) +
      seta(330, 150, cor(1)) +
      txt(316, 80, 'não') +
      casa(10, 152, 130, sim, cor(0)) +
      casa(260, 152, 130, nao, cor(1)),
  )
}
/** O globo e o mapa feito num cilindro encostado no Equador. A linha rosa é a volta na latitude dada. */
function globoMapa(lat) {
  const g = (lat * Math.PI) / 180,
    r = 70 * Math.cos(g),
    y = 100 - 70 * Math.sin(g),
    m = 100 - 38 * Math.log(Math.tan(Math.PI / 4 + g / 2))
  return svg(
    circle(95, 100, 70, blue) +
      '<ellipse cx="95" cy="100" rx="70" ry="12" fill="none" stroke="#8594ad" stroke-width="2"/>' +
      '<ellipse cx="95" cy="' +
      y +
      '" rx="' +
      r +
      '" ry="' +
      r * 0.17 +
      '" fill="none" stroke="' +
      pink +
      '" stroke-width="4"/>' +
      box(210, 18, 170, 164, '#e6eefb') +
      line(210, 100, 380, 100, '#8594ad', 2) +
      line(210, m, 380, m, pink, 4) +
      txt(95, 20, 'Globo') +
      txt(295, 12, 'Mapa'),
  )
}
// —— Fim das peças dos quadros das rodadas novas ——
