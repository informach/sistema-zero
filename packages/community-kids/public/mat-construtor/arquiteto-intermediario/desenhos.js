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
    'Observe as duas camadas. Comece pela peça de sete cubos. Gire a base e compare as duas vistas antes de encaixar as demais.'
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
  const [q, a, b, why] = bridges[game],
    k = order(game),
    n = book.notes[game],
    ok = !!n.solved
  return (
    '<section class="bridge"><h3>Aplique sua estratégia</h3><p>' +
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
  t.textContent = ok ? 'Isso! ' + bridges[game][3] : 'Reveja sua hipótese. ' + explainFinal[game]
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
    '<div class="self"><b>O que já expliquei?</b>' +
    stepCriteria()
      .map(
        (t, i) =>
          '<label><input type="checkbox" ' +
          (S.reviewed?.includes(i) ? 'checked' : '') +
          ' onchange="S.reviewed=this.checked?[...(S.reviewed||[]),' +
          i +
          ']:(S.reviewed||[]).filter(n=>n!==' +
          i +
          ');save()"><span>' +
          esc(t) +
          '</span></label>',
      )
      .join('') +
    '<div class="example"><b>Uma resposta possível</b><p>' +
    esc(D.e) +
    '</p></div>' +
    flex(btn(oral ? 'Explicar de novo' : 'Editar minha ideia', 'backToIdea()')) +
    '</div>'
  )
}
function backToIdea() {
  review = false
  S.reviewed = []
  if (ans === 'Expliquei em voz alta') ans = ''
  draw()
  save()
  repeatQ()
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
      ? 'Marque as duplas · AB e BA contam juntas'
      : forbid
        ? 'Símbolos × molduras · A1 bloqueado'
        : distinct
          ? 'Primeira posição × segunda posição'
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
  tip =
    'O vértice de partida já se liga a seus dois vizinhos. Trace uma diagonal para cada um dos demais.'
  return panel(
    'De um mesmo vértice',
    svg(
      pts.map((p, i) => line(...p, ...pts[(i + 1) % n])).join('') +
        group(r, (k) => line(...pts[0], ...pts[k + 2], pink)) +
        point(...pts[0], 6, gold),
    ),
    step('v', 'Diagonais', r, 0, n - 3) +
      readout('Triângulos formados', r === n - 3 ? r + 1 : 'Complete a divisão'),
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
function readQuestion(one) {
  const board = get('board')
  const labs = D.lab
    ? [...board.querySelectorAll('.cap,.field,.flex b,.readout,.formula')]
        .map((t) => t.innerText + ' ' + (t.querySelector('input')?.value || ''))
        .join('. ')
    : ''
  const spoken = [
    D.q,
    labs,
    get('feedback').textContent,
    one ? '' : get('instruction').innerText,
    one ? '' : options.join('. '),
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
const prompts = [
    'Compare listar por primeira escolha e multiplicar opções. Onde entra a restrição?',
    'Compare a lista com um diagrama. Como assegurar que não há repetições?',
    'Compare dois sorteios com e sem reposição. Indique o total usado em cada fração.',
    'Crie um exemplo e tente construir um contraexemplo. Qual deles decide a questão?',
    'Compare o estado antes e depois de duas jogadas. Que propriedade impede ou garante o resultado?',
    'Repita o teste com dois dividendos de mesmo resto. Por que os resultados coincidem?',
    'Compare saltos no relógio e listas de múltiplos. Como saber que é o primeiro encontro?',
    'Mostre duas decomposições e explique qual reduz as trocas entre ordens.',
    'Teste a ida e a volta da máquina. Qual operação precisa ser desfeita primeiro?',
    'Compare tabela e substituição direta. Qual é mais útil para uma única entrada?',
    'Use o mesmo exemplo para comparar pontos percentuais e variação relativa.',
    'Compare o cálculo em duas etapas com o produto de fatores. O que ocorreu com a base?',
    'Recupere o valor original e depois reaplique a taxa para conferir.',
    'Compare converter antes ou depois da multiplicação. Qual caminho mantém as unidades claras?',
    'Compare dobrar a equipe e dobrar o trabalho. Qual grandeza fica constante?',
    'Compare testar valores e isolar a incógnita. Qual exige menos tentativas?',
    'Compare substituição e eliminação. Confira se o par serve nas duas equações.',
    'Compare dois caminhos com os mesmos extremos. O deslocamento muda com a rota?',
    'Compare calcular com coordenadas e decompor o desenho em figuras menores.',
    'Compare uma reflexão e uma ampliação. O que cada transformação preserva?',
    'Compare a razão entre alturas e a razão entre sombras. Quais condições tornam a comparação válida?',
    'Teste dois trios com os mesmos lados menores e compare o ângulo oposto ao maior lado.',
    'Compare usar a altura e decompor em triângulos retângulos. Como conferir a área?',
    'Compare contar partes iguais e dividir o ângulo pela volta completa.',
    'Compare duas construções pela frente e pelo topo. Qual vista permite distingui-las?',
  ],
  compareIdeas = prompts,
  explainFinal = [
    'Como a cor da primeira faixa limita a escolha da segunda? E se fosse permitido repetir?',
    'Liste as posições possíveis do passo para cima. Como sabe que não repetiu caminhos?',
    'Compare a chance da segunda retirada com a chance que teria se devolvesse a primeira peça.',
    'Dê outro exemplo em que a afirmação é verdadeira, mas a inversa é falsa.',
    'O que importa para a paridade, o tamanho da mudança ou a quantidade de pares que ela forma?',
    'Teste dois números com resto 3. Explique por que dobrar cada um produz o mesmo resto.',
    'Mostre por que nenhum encontro acontece antes do instante que você escolheu.',
    'Como a adição permite descobrir um erro na subtração?',
    'Descreva a ordem das operações inversas. Confira sua entrada na máquina.',
    'Qual valor anula o divisor? Explique por que esse valor é útil para achar o resto.',
    'Descreva a mesma mudança em pontos percentuais e em porcentagem relativa.',
    'Teste com dois preços iniciais diferentes. O que o produto dos fatores explica?',
    'Aplique o desconto ao preço que você encontrou. Qual valor recuperou?',
    'Em qual etapa você mudou de centímetros para metros? Mostre as unidades.',
    'Qual produto fica constante? Em que situação esse modelo deixaria de funcionar?',
    'Teste a solução antes e depois da transformação. O que acontece se mudar só um lado?',
    'Por que conferir apenas a soma não basta? Compare as diferenças dos dois pares.',
    'Mostre dois caminhos mínimos. O que muda na ordem e o que permanece igual?',
    'Compare a distância em linha reta com o percurso pelas linhas da malha.',
    'Explique separadamente o efeito da reflexão e o da ampliação sobre a área.',
    'Que condição permite comparar a altura e a sombra dos dois objetos?',
    'Mostre como decidir se o triângulo existe e como verificar se tem um ângulo reto.',
    'Como usar uma cópia do triângulo para conferir a área sem decorar uma fórmula?',
    'Como conferir sua fração preenchendo uma volta inteira com setores iguais?',
    'Descreva duas construções com a mesma frente e volumes diferentes. De onde você olharia para distingui-las?',
  ]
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
    '<div id="transferNote" hidden><label>Como você verificou?</label><p>' +
    explainFinal[game] +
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
          btn(
            'Reusar previsão · ' + esc(String(S.previous).slice(0, 16)),
            'fillAnswer(S.previous)',
          ),
        ),
      )
    input.maxLength = 40
    input.placeholder =
      D.i === 66
        ? 'x; y'
        : D.t === 'probabilidade'
          ? 'Ex. 2/5'
          : D.lab
            ? 'Sua previsão'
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
      if (options.includes(b.textContent))
        b.setAttribute('aria-pressed', String(ans === b.textContent))
    })
}

function stepCriteria() {
  return D.rubric?.length
    ? D.rubric
    : ['Expliquei a regra.', 'Mostrei um caso que comprova minha conclusão.']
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
  let marked = S.selected?.length ? S.selected : values('.on')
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
        ['Ana', 'Bia', 'Caio'][k] +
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
function clue() {
  if (tip) return tip
  if (D.kind === 'ordering') return D.hint
  if (D.i === 84)
    return S.target === 'left'
      ? 'O triângulo da esquerda tem a mesma forma do grande. Por isso ' +
          S.p +
          ' está para o lado assim como o lado está para a base inteira, ' +
          (S.p + S.q) +
          '.'
      : 'Os dois triângulos pequenos têm a mesma forma. Por isso ' +
          S.p +
          ' está para h assim como h está para ' +
          S.q +
          '.'
  if (D.lab) return labTips[D.i - 50] || prompts[game]
  return D.hint?.startsWith('Represente as quantidades') ? prompts[game] : D.hint || prompts[game]
}
const labTips = [
  'Compare as duas bases antes de decidir se as taxas se anulam.',
  'Transforme cada mudança em um fator. Aplique o segundo sobre o resultado do primeiro.',
  'Se a equipe dobrar, o que deve acontecer com as horas para o produto se manter?',
  'Divida o valor pelo total de fichas. Depois, conte só as fichas de A.',
  'Subtraia as duas taxas diretamente. A unidade aqui é ponto percentual.',
  'Imagine que havia cem pessoas. Quantas ficam no primeiro grupo? E na segunda seleção?',
  'O imposto incide sobre o preço já com o desconto.',
  'Use todas as fichas como denominador e as fichas A como numerador.',
  'Qual fator, multiplicado pelo início, produz o valor final? Desfaça essa multiplicação.',
  'Divida a diferença pelo valor inicial e multiplique por cem.',
  'Se dois vértices tiverem a mesma altura, a base é horizontal. Procure a altura perpendicular.',
  'Amplie a largura e a altura antes de calcular o produto.',
  'Conte um a mais para a direita e um a menos para a esquerda.',
  'Use as diferenças entre as coordenadas para medir largura e altura.',
  'Teste inverter dois passos. A chegada mudou?',
  'Leve os termos em x para um lado e os números para o outro.',
  'Some as equações. O que aconteceu com os termos em y?',
  'Desfaça a adição antes de desfazer a multiplicação.',
  'Registre o resultado de um passo antes de escolher a regra seguinte.',
  'Compare a soma das duas pontas com a dos vizinhos das pontas.',
  'A saída de cada etapa é a entrada da próxima.',
  'Uma volta completa não muda a posição. Conte os passos que sobram.',
  'O resto precisa ser menor que o tamanho do grupo.',
  'Verifique se grupos × divisor + resto recompõe o início.',
  'Fixe uma letra no começo e organize as restantes. Depois, troque a inicial.',
  'Organize as duplas pela primeira letra. BA repete AB.',
  'Depois de escolher dois nomes, trocar a ordem forma outra equipe?',
  'Em quantas posições diferentes a única ficha B pode aparecer?',
  'Some por linha e depois por coluna. Os resultados precisam coincidir.',
  'Na linha marcada, divida a primeira quantidade pela soma das duas.',
  'Subtraia o total da primeira coluna do total da segunda. Preserve o sinal.',
  'Imagine que só um estudante ficou sem acertos. A afirmação ainda vale?',
  'Distribua o custo dos itens pagos por todos os itens levados.',
  'A altura divide a base em partes iguais. Use só uma metade para encontrar a altura.',
  'Compare os triângulos de mesma forma.',
  'Subtraia o quadrado do cateto conhecido do quadrado da hipotenusa.',
  'Some as áreas dos quadrados e encontre a raiz da soma.',
  'Compare o quadrado do maior lado com a soma dos outros dois quadrados.',
  'Trace a perpendicular e identifique o triângulo retângulo. Descubra a medida que falta.',
  'Some os quadrados das três dimensões antes de extrair a raiz. Use quatro casas decimais.',
  'Conte também as arestas escondidas atrás da figura.',
]
function learnHint() {
  const a = clue(),
    b = D.hint && D.hint !== a && !D.lab ? D.hint : prompts[game]
  msg(get('feedback').textContent === a ? b : a)
}

function labMistake() {
  return 'Revise sua previsão. ' + clue()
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
  if (!win && D.lab && [52, 53, 57, 58, 59, 61, 79, 84, 89].includes(D.i))
    get('instruction').textContent +=
      ' · ' + (D.i === 84 ? '3 casas se preciso' : '4 casas se preciso')
  if (!win && (D.i === 65 || D.i === 67))
    get('instruction').textContent = 'Sua resposta: fração (como 7/2) ou número com 4 casas.'
  if (!win && !review && fractionInput() && !D.o.length)
    get('instruction').textContent = 'Use uma fração para valores não exatos.'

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
