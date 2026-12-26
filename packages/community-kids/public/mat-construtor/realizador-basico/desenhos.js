// Matemática · Realizador · Básico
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
      'Previsão · três peças',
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
  detail = 'As três peças cobrem o bloco 3 × 2 × 2 sem buracos nem sobreposições.'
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
      (S.preview || !ar.some(Boolean) ? viewPiece(sel - 1) : blocks(3, 2, 2, ar)) +
      '<div class="layerGrid">' +
      [0, 1]
        .map(
          (z) =>
            '<div class=layer>' +
            ['Base', 'Topo'][z] +
            grid(3, 2, (k) => {
              const m = k + 6 * z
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
    '<section class="bridge"><div class="finalTools"><button class="voiceR" onclick="say(bridges[game][0])">' +
    ui['volume-2'] +
    'Ouvir</button><button onclick="calculator()">' +
    ui.calculator +
    'Calculadora</button></div><h3>1. Escolha uma resposta</h3><p>' +
    q +
    '</p><div id="claim" class="flex">' +
    (k ? [b, a] : [a, b]).map((t, j) => btn(t, 'judge(' + j + ')')).join('') +
    '</div><p id="why" aria-live="polite"></p><div id="defend" hidden><h3>2. Qual argumento sustenta sua resposta?</h3>' +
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
    ? 'Resposta e justificativa conferidas.'
    : n.reason != null
      ? 'Essa explicação não sustenta a conclusão. ' + prompts[game]
      : ''
  fb.className = n.solved ? 'yes' : 'revise'
  get('transferNote').hidden = !n.solved
  const next = library.querySelector('.panel > .flex .purple')
  if (next) {
    next.hidden = !n.solved
    next.textContent = pendingGame() === -1 ? 'Ver mapa completo' : 'Próximo jogo →'
  }
  library.classList.toggle('finalDone', !!n.solved)
  library.querySelector('.bridge>h3').textContent = n.solved
    ? 'Resposta escolhida'
    : '1. Escolha uma resposta'
  get('defend').querySelector('h3').textContent = n.solved
    ? 'Justificativa escolhida'
    : '2. Qual argumento sustenta sua resposta?'
  get('claim').dataset.state = yes ? 'yes' : n.tried != null ? 'no' : ''
  get('defend').dataset.state = n.solved ? 'yes' : n.reason != null ? 'no' : ''
  if (n.solved) library.querySelector('h2').textContent = 'Desafio concluído'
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
  if (n.solved) {
    library.scrollTop = 0
    library.querySelector('h2').tabIndex = -1
    library.querySelector('h2').focus({ preventScroll: true })
  } else get('proofFeedback').scrollIntoView({ block: 'nearest' })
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
  if (openQ() && !win && !review && !itemAtual())
    get('answer').insertAdjacentHTML(
      'beforeend',
      '<button class="oral" onclick="oralExplain()">Expliquei em voz alta</button>',
    )
  const input = get('num')
  if (input) {
    const frac = !openQ() && /fração|chance|probabilidade|litro|metros|razão/i.test(D.q)
    input.placeholder = frac ? 'Número ou fração' : 'Digite sua resposta'
    input.inputMode = 'text'
  }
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
  const oral = ans === 'Expliquei em voz alta',
    modelo =
      '<details class="example" open><summary>Uma resposta possível</summary><p>' +
      esc(D.e) +
      '</p></details>'
  if (!String(ans).trim())
    return '<div class="self">' + modelo + flex(btn('Escrever a minha', 'backToIdea()')) + '</div>'
  return (
    '<div class="self">' +
    modelo +
    '<b>O que a sua explicação já diz?</b><small>Marque só o que você escreveu ou falou.</small>' +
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
    (S.firstTry && S.firstTry !== String(ans) && S.firstTry !== 'Expliquei em voz alta'
      ? '<details class="example"><summary>Comparar com minha primeira ideia</summary><p>' +
        esc(S.firstTry) +
        '</p></details>'
      : '') +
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
  return journalRecord()
}
function solveAgain() {
  const b = book.notes[game]
  if (b) {
    b.solved = false
    delete b.tried
    delete b.reason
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
        ? 'O tracejado mostra onde a peça entra. Toque nas casas para pôr ou tirar um cubinho.'
        : 'Assim a peça não cabe. Gire ou tombe de novo.'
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
      ['Base', 'Topo'][z] +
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
  if (n) n.setAttribute('aria-label', D.label || 'Sua resposta')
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
  const ar = (S.ar || Array(12).fill(0)).slice(),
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
  if (!win && (S.touched || S.feitas || String(ans).trim())) {
    book.notes[game] ??= {}
    book.notes[game].backup = structuredClone({ id, S, ans, review })
    enter(id, true)
    msg('Etapa reiniciada. Abra o diário para recuperar a tentativa anterior.')
  } else enter(id, true)
}
// Lê sempre a pergunta, a parte de agora, as alternativas e o recado que estiver na tela.
function readQuestion(one) {
  const spoken = [
    D.q,
    get('instruction').innerText.replaceAll('✓', ''),
    win ? '' : ((!review && itemAtual()?.o) || options).join('. '),
    get('feedback').textContent,
    one || (win && !showDraft) ? '' : speakBoard(),
    review ? stepCriteria().join('. ') : '',
    review && get('answer').querySelector('details.example[open]') ? D.e : '',
  ]
    .filter(Boolean)
    .join('. ')
    .replace(/([.?!…])\.(?= |$)/g, '$1')
  say(
    spoken
      .replaceAll('×', ' vezes ')
      .replaceAll('÷', ' dividido por ')
      .replaceAll('−', ' menos ')
      .replaceAll('²', ' ao quadrado ')
      .replaceAll('³', ' ao cubo ')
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
    '<details id="transferNote" hidden><summary>Registrar como cheguei à conclusão</summary><p>' +
    explainFinal[game] +
    ' Se quiser, registre como você conferiu o resultado.</p>' +
    (rows.length ? '<small>Você pode consultar seus testes abaixo.</small>' : '') +
    '<textarea aria-label="Como você chegou a essa conclusão?" maxlength="750" placeholder="Explique por escrito ou em voz alta." oninput="book.notes[game].final=this.value;save()">' +
    esc(book.notes[game]?.final) +
    '</textarea></details>'
  )
}

function addLiveTools() {
  const input = get('num')
  if (input) input.maxLength = 40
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
      b.innerHTML = ui['notebook-pen'] + (prev.length === 2 ? 'Comparar A e B' : 'Diário · 1 teste')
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
  if (D.i === 91)
    return [
      'Comparei uma quantidade par e uma ímpar, antes e depois.',
      'Expliquei que sai um par inteiro.',
    ]
  if (D.i === 92)
    return [
      'Disse que a regra vale para todos os triangulares.',
      'Disse que este cartão é um deles.',
    ]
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
// As duas dicas na ordem. A que já apareceu num recado de erro não volta primeiro.
function learnHint() {
  book.aid ??= {}
  book.aid[id] = true
  const [a, b] = guidance()
  msg(anotar(dito(a) && !get('feedback').textContent.includes(b) ? b : a))
}

function finishStage() {
  const { i, j } = D
  const active = get('board')
  if (!win && !review && openQ() && !itemAtual())
    get('written').placeholder = 'Minha ideia e como testei…'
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
    !String((itemAtual() ? S.item : ans) ?? '').trim() &&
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
        : openQ() && !itemAtual()
          ? 'Comparar'
          : 'Conferir'
  c.classList.toggle('jumpTo', !!jump)
  if (c.textContent !== label) c.textContent = label
  c.setAttribute('aria-label', jump ? 'Ir para a resposta' : label.replace(' →', ''))
}
// A pergunta fica na primeira linha do começo ao fim, e o recado entra embaixo dela. Se os dois não
// couberem, o balão rola até o recado, e “Ler tudo” abre os dois.
function updateSpeech() {
  const s = get('speech')
  s.classList.remove('trim')
  get('expandQ').hidden = true
  get('normal').textContent = D.q
  if (s.scrollHeight > s.clientHeight + 3) {
    get('expandQ').hidden = false
    s.classList.add('trim')
  }
  s.scrollTop = get('feedback').hidden ? 0 : s.scrollHeight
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
// Quadros dos casos novos: cada caso diz em `n.p` qual quadro usa, o título e os números dele.
// O quadro ajuda a fazer a conta. O valor pedido fica com “?” até a etapa ser conferida (S.fim).
const qNum = (x, casas = 4) =>
    Number(x).toLocaleString('pt-BR', { maximumFractionDigits: casas }).replace('-', '−'),
  qCores = ['#147eaa', '#138875', '#c3376d', '#b97700', '#8fa3c4'],
  qNota = (t) => '<div class="meterText">' + t + '</div>',
  qDiz = (n, ...v) => (n == null ? '' : qNota(typeof n === 'function' ? n(...v) : n)),
  qLinhas = (a) => qNota(a.filter(Boolean).join('<br>')),
  qCaixa = (x, y, w, h, c = qCores[0], f = 1) =>
    '<rect x="' +
    x +
    '" y="' +
    y +
    '" width="' +
    w +
    '" height="' +
    h +
    '" rx="3" fill="' +
    c +
    '" fill-opacity="' +
    f +
    '"/>',
  qPonto = (x, y, r = 6, c = qCores[2]) =>
    '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/>',
  qRoda = (x, y, r, c = qCores[0]) =>
    '<circle cx="' +
    x +
    '" cy="' +
    y +
    '" r="' +
    r +
    '" fill="' +
    c +
    '" fill-opacity=".16" stroke="' +
    c +
    '" stroke-width="3"/>',
  qForma = (p, c = qCores[0]) =>
    '<polygon points="' +
    p +
    '" fill="' +
    c +
    '" fill-opacity=".16" stroke="' +
    c +
    '" stroke-width="3" stroke-linejoin="round"/>',
  qTexto = (x, y, t, lado = 'middle') =>
    '<text x="' + x + '" y="' + y + '" text-anchor="' + lado + '">' + t + '</text>',
  // Bolinha clara com um número dentro.
  qBola = (x, y, t, c, r) =>
    '<circle cx="' +
    x +
    '" cy="' +
    y +
    '" r="' +
    r +
    '" fill="#fff" stroke="' +
    c +
    '" stroke-width="3"/>' +
    qTexto(x, y + 5, t),
  // O que a pessoa digitou sem o ponto de milhar aparece com ele: 10000 vira 10.000.
  qMilhar = (t) => String(t ?? '').replace(/^\d{4,}$/, (n) => qNum(n)),
  qResposta = () => (S.fim ? esc(qMilhar(ans)) : '?'),
  // Numa pergunta em partes, o valor do item k só aparece depois de respondido.
  qItem = (k, x) => (openQ() && !win && !review && (S.feitas || 0) <= k ? '?' : x)
// Botões de menos e mais, com um salto maior quando a faixa de valores é comprida.
function qPasso(o, v) {
  const d = o.d ?? 1,
    vai = (x) => 'edit({x:' + Number(Math.min(o.z, Math.max(o.a, x)).toFixed(6)) + '})',
    bot = (s, x, l) => btn(s, vai(x), false, (x < v ? v <= o.a : v >= o.z) ? 'disabled ' + l : l),
    nome = o.l + '"'
  return flex(
    (o.g
      ? bot('− ' + qNum(o.g), v - o.g, 'aria-label="Diminuir ' + qNum(o.g) + ' em ' + nome)
      : '') +
      bot('−', v - d, 'aria-label="Diminuir ' + nome) +
      '<b>' +
      o.l +
      ' ' +
      (o.w ? o.w(v) : qNum(v)) +
      '</b>' +
      bot('+', v + d, 'aria-label="Aumentar ' + nome) +
      (o.g
        ? bot('+ ' + qNum(o.g), v + o.g, 'aria-label="Aumentar ' + qNum(o.g) + ' em ' + nome)
        : ''),
  )
}
function qBarras(valores, nomes, o = {}) {
  const alto = o.t ?? Math.max(1, ...valores),
    larg = 336 / valores.length,
    Y = (v) => 150 - (v / alto) * 122
  let risco = ''
  if (o.e)
    for (let v = 0; v <= alto + 1e-9; v += o.e)
      risco += line(44, Y(v), 390, Y(v), '#d3dced', 1.5) + qTexto(38, Y(v) + 5, qNum(v), 'end')
  return svg(
    risco +
      line(44, 150, 390, 150, '#8fa3c4', 2) +
      valores
        .map((v, k) => {
          const x = 50 + larg * (k + 0.5),
            some = v == null
          return (
            (some
              ? ''
              : qCaixa(
                  x - larg * 0.32,
                  Y(v),
                  larg * 0.64,
                  150 - Y(v),
                  qCores[o.c?.[k] ?? 0],
                  0.85,
                )) +
            (o.e && !some
              ? ''
              : o.m != null && !some
                ? qTexto(x, 143, qNum(v)).replace('<text', '<text style="fill:#fff"')
                : qTexto(x, some ? 140 : Y(v) - 7, some ? qResposta() : qNum(v))) +
            qTexto(x, 173, nomes[k])
          )
        })
        .join('') +
      (o.m == null
        ? ''
        : line(44, Y(o.m), 390, Y(o.m), qCores[2], 4) + qTexto(38, Y(o.m) + 5, qNum(o.m), 'end')),
  )
}
const quadros = {
  // Escolher um valor e ver a conta com ele.
  teste(o) {
    const v = S.x ?? o.i ?? o.a
    return [(o.v?.(v) ?? '') + big(o.f(v)) + qDiz(o.n, v), qPasso(o, v)]
  },
  // Linhas que se abrem uma a uma. O resultado da última linha aberta só aparece ao abrir a seguinte.
  tabela(o) {
    const total = o.l.length,
      abertas = S.fim ? total : Math.min(total, S.k ?? o.i ?? 1),
      alto = Math.min(30, 160 / (total + 1)),
      larg = o.c.map(
        (c, j) =>
          Math.max(
            c.length,
            ...o.l.map((r) => (typeof r[j] === 'function' ? 5 : String(r[j]).length)),
          ) + 2,
      ),
      soma = larg.reduce((a, b) => a + b, 0),
      meio = (j) => (400 * (larg.slice(0, j).reduce((a, b) => a + b, 0) + larg[j] / 2)) / soma,
      linha = (r, k, valores) =>
        qCaixa(4, 8 + alto * k, 392, alto - 3, qCores[4], k ? 0.18 : 0.42) +
        valores.map((x, j) => qTexto(meio(j), 8 + alto * k + alto / 2 + 4, x)).join('')
    return [
      svg(
        linha(o.c, 0, o.c) +
          o.l
            .slice(0, abertas)
            .map((r, k) =>
              linha(
                r,
                k + 1,
                r.map((x, j) =>
                  typeof x === 'function'
                    ? x()
                    : x === '?'
                      ? qResposta()
                      : !o.s && j === r.length - 1 && k === abertas - 1 && k < total - 1
                        ? '?'
                        : x,
                ),
              ),
            )
            .join(''),
      ) + qDiz(o.n),
      total > (o.i ?? 1)
        ? flex(
            btn(
              o.b ?? 'Abrir a próxima linha',
              'edit({k:' + (abertas + 1) + '})',
              false,
              abertas >= total ? 'disabled' : '',
            ) +
              btn(
                'Voltar ao começo',
                'edit({k:' + (o.i ?? 1) + '})',
                false,
                abertas === (o.i ?? 1) ? 'disabled' : '',
              ),
          )
        : '',
    ]
  },
  // Barras. Com `e`, a pessoa lê o valor na escala. Com `m`, ela sobe e desce uma linha para nivelar.
  colunas(o) {
    const v = S.x ?? o.i,
      nivel = o.m ? v : null,
      sobra = (s) => o.v.reduce((a, x) => a + Math.max(0, s * (x - v)), 0)
    return [
      qBarras(o.v, o.l, { e: o.e, t: o.t, c: o.c, m: nivel }) +
        (o.m
          ? qNota(
              'Acima da linha: ' +
                qNum(sobra(1)) +
                ' · Falta para chegar à linha: ' +
                qNum(sobra(-1)),
            )
          : '') +
        qDiz(o.n, v),
      o.m ? qPasso({ l: 'Linha em', ...o.m }, v) : '',
    ]
  },
  // Uma linha com marcas e um ponto que anda.
  reta(o) {
    const v = S.x ?? o.i,
      X = (x) => 24 + (352 * (x - o.a)) / (o.z - o.a),
      marcas = []
    for (let x = o.a; x <= o.z + 1e-9; x += o.e) marcas.push(Number(x.toFixed(6)))
    return [
      svg(
        line(14, 100, 386, 100, '#8fa3c4', 3) +
          marcas
            .map(
              (x) =>
                line(X(x), 92, X(x), 108, '#8fa3c4', 2) + qTexto(X(x), 130, o.w ? o.w(x) : qNum(x)),
            )
            .join('') +
          (o.m || [])
            .map(
              ([x, t, c = 0], k) =>
                qPonto(X(x), 100, 7, qCores[c]) + qTexto(X(x), k % 2 ? 160 : 74, t),
            )
            .join('') +
          (v == null
            ? ''
            : qPonto(X(v), 100, 10, qCores[2]) +
              (o.de == null ? '' : line(X(o.de), 100, X(v), 100, qCores[2], 6))),
      ) + qDiz(o.n, v),
      v == null ? '' : qPasso({ d: o.e, ...o }, v),
    ]
  },
  // Curvas no plano, com um cursor que lê os valores.
  grafico(o) {
    const [a, z, ex] = o.x,
      [b, t, ey] = o.y,
      v = S.x ?? o.i,
      // Número comprido no eixo de pé pede mais margem.
      L = t < 10000 ? 48 : 62,
      X = (x) => L + ((386 - L) * (x - a)) / (z - a),
      Y = (y) => 158 - (140 * (y - b)) / (t - b),
      dentro = (y) => y >= b - 1e-9 && y <= t + 1e-9
    let risco = ''
    for (let x = a; x <= z + 1e-9; x += ex)
      risco += line(X(x), 18, X(x), 158, '#dfe6f2', 1) + qTexto(X(x), 177, qNum(x))
    for (let y = b; y <= t + 1e-9; y += ey)
      risco += line(L, Y(y), 386, Y(y), '#dfe6f2', 1) + qTexto(L - 6, Y(y) + 5, qNum(y), 'end')
    if (a < 0 && z > 0) risco += line(X(0), 18, X(0), 158, '#8fa3c4', 2)
    if (b < 0 && t > 0) risco += line(L, Y(0), 386, Y(0), '#8fa3c4', 2)
    const curva = (f, c) => {
      let d = ''
      for (let k = 0, solta = true, antes = 0; k <= 240; k++) {
        const x = a + ((z - a) * k) / 240,
          y = f(x)
        // Onde a regra muda de repente, a curva se parte em duas.
        if (Math.abs(y - antes) > (t - b) / 10) solta = true
        antes = y
        if (!Number.isFinite(y) || !dentro(y)) solta = true
        else {
          d += (solta ? 'M' : 'L') + X(x).toFixed(1) + ' ' + Y(y).toFixed(1)
          solta = false
        }
      }
      return (
        '<path d="' +
        d +
        '" fill="none" stroke="' +
        c +
        '" stroke-width="3.5" stroke-linejoin="round"/>'
      )
    }
    return [
      svg(
        risco +
          (o.p || []).map(([x, y]) => qPonto(X(x), Y(y), 5, qCores[4])).join('') +
          (o.f || []).map(([f], k) => curva(f, qCores[k])).join('') +
          (v == null
            ? ''
            : line(X(v), 18, X(v), 158, qCores[2], 1.5) +
              (o.f || [])
                .map(([f]) => (dentro(f(v)) ? qPonto(X(v), Y(f(v)), 6, qCores[2]) : ''))
                .join('')),
      ) +
        (v == null || !o.f
          ? ''
          : qNota(
              (o.lx ?? 'x') +
                ' = ' +
                qNum(v) +
                o.f.map(([f, nome]) => ' · ' + (nome ?? 'y') + ' = ' + qNum(f(v), 2)).join(''),
            )) +
        qDiz(o.n, v),
      v == null ? '' : qPasso({ l: o.lx ?? 'x', a, z, d: o.d ?? ex, g: o.g }, v),
    ]
  },
  // Casos escritos um a um: a pessoa marca os que servem.
  marcar(o) {
    const marcas = S.fim ? o.g.flatMap((x, k) => (o.r(x, k) ? [k] : [])) : S.pa || []
    return [
      '<div class="flex">' +
        o.g
          .map((x, k) =>
            btn(
              x,
              'qMarca(' + k + ')',
              marcas.includes(k),
              'aria-pressed="' + marcas.includes(k) + '"',
            ),
          )
          .join('') +
        '</div>' +
        qNota((o.t ?? 'Marcados') + ': ' + marcas.length + (o.de ? ' de ' + o.g.length : '')),
      flex(btn('Limpar', 'edit({pa:[]})', false, marcas.length ? '' : 'disabled')),
    ]
  },
  // Uma faixa dividida em partes iguais.
  partes(o) {
    const k = S.x ?? o.i ?? 0,
      larg = 372 / o.n
    return [
      svg(
        range(o.n)
          .map((j) =>
            qCaixa(
              14 + larg * j,
              58,
              larg - 4,
              62,
              j < k ? qCores[0] : qCores[4],
              j < k ? 0.9 : 0.35,
            ),
          )
          .join('') +
          (o.t == null ? '' : qTexto(200, 36, 'A faixa inteira: ' + (o.w ? o.w(o.t) : qNum(o.t)))) +
          (o.t == null || o.f ? '' : qTexto(200, 152, k + (k === 1 ? ' parte' : ' partes'))),
      ) +
        qNota(
          o.f
            ? o.f(k)
            : k + ' de ' + o.n + ' partes: ' + (o.w ? o.w((k * o.t) / o.n) : qNum((k * o.t) / o.n)),
        ),
      qPasso({ l: 'Partes', a: 0, z: o.n }, k),
    ]
  },
  // Pessoas ou peças em grupos. O botão apaga quem não interessa.
  pontos(o) {
    const k = S.k ?? 0,
      por = o.c ?? 20,
      total = o.g.reduce((a, [n]) => a + n, 0),
      vao = Math.min(376 / por, 128 / Math.ceil(total / por)),
      quem = o.g.flatMap(([n], j) => Array(n).fill(j)),
      vale = (j) => !k || o.q[k - 1][1].includes(j)
    return [
      svg(
        quem
          .map((j, i) =>
            qPonto(
              200 + ((i % por) - (por - 1) / 2) * vao,
              14 + (Math.floor(i / por) + 0.5) * vao,
              vao * 0.38,
              vale(j) ? qCores[j] : '#e4e9f2',
            ),
          )
          .join('') +
          o.g
            .map(([, nome], j) => {
              const x = 12 + (388 / o.g.length) * j
              return qPonto(x + 4, 172, 6, qCores[j]) + qTexto(x + 15, 177, nome, 'start')
            })
            .join(''),
      ) + qDiz(o.n),
      o.q
        ? flex([['Todos'], ...o.q].map(([t], j) => btn(t, 'edit({k:' + j + '})', j === k)).join(''))
        : '',
    ]
  },
  // Um desenho e as contas que se abrem uma de cada vez.
  figura(o) {
    const passos = o.p || [],
      k = S.fim ? passos.length : (S.k ?? 0),
      v = S.x ?? o.i
    return [
      (o.v ? svg(o.v(v, k)) : '') + qDiz(o.n, v) + (k ? qLinhas(passos.slice(0, k)) : ''),
      (o.z == null ? '' : qPasso(o, v)) +
        (o.b ? flex(o.b(v)) : '') +
        (passos.length
          ? flex(
              btn(
                k ? 'Mais um passo' : 'Começar a conta',
                'edit({k:' + (k + 1) + '})',
                false,
                k >= passos.length ? 'disabled' : '',
              ) + btn('Esconder', 'edit({k:0})', false, k ? '' : 'disabled'),
            )
          : ''),
    ]
  },
  // Pôr os valores em ordem, tocando do menor para o maior.
  ordem(o) {
    const certa = range(o.v.length).sort((a, b) => o.v[a] - o.v[b]),
      fila = S.fim ? certa : S.o || [],
      vao = 380 / o.v.length
    return [
      svg(
        range(o.v.length)
          .map(
            (k) =>
              qCaixa(
                12 + vao * k,
                62,
                vao - 6,
                58,
                fila[k] == null ? qCores[4] : qCores[0],
                fila[k] == null ? 0.25 : 0.16,
              ) +
              qTexto(9 + vao * (k + 0.5), 97, fila[k] == null ? '·' : qNum(o.v[fila[k]])) +
              qTexto(9 + vao * (k + 0.5), 146, k + 1 + 'º'),
          )
          .join(''),
      ) +
        qNota(
          fila.length < o.v.length
            ? 'Toque nos valores, do menor para o maior.'
            : 'Todos os valores estão na fila.',
        ),
      flex(
        o.v
          .map((x, k) =>
            btn(qNum(x), 'qFila(' + k + ')', fila.includes(k), fila.includes(k) ? 'disabled' : ''),
          )
          .join('') + btn('Recomeçar a fila', 'edit({o:[]})', false, fila.length ? '' : 'disabled'),
      ),
    ]
  },
}
function qMarca(k) {
  const pa = S.pa || []
  edit({ pa: pa.includes(k) ? pa.filter((x) => x !== k) : [...pa, k] })
}
function qFila(k) {
  const fila = S.o || [],
    menor = Math.min(...D.n.p[2].v.filter((_, j) => !fila.includes(j)))
  if (D.n.p[2].v[k] !== menor)
    return msg('Ainda há um valor menor que ' + qNum(D.n.p[2].v[k]) + '.')
  edit({ o: [...fila, k] })
}
function quadro() {
  const [tipo, titulo, o] = D.n.p,
    [dentro, controles] = quadros[tipo](o)
  return panel(titulo, dentro, controles)
}
// O valor montado no quadro, quando ele mesmo pode ser a resposta.
function valorDoQuadro() {
  const o = D.n.p[2]
  if (!o.u || !S.touched) return null
  return D.n.p[0] === 'marcar' ? (S.pa || []).length : (S.x ?? null)
}
// O quadro resolvido, que aparece depois do acerto.
function quadroResolvido() {
  const o = D.n.p[2]
  return {
    fim: true,
    x: o.fim
      ? o.fim(ans)
      : o.u
        ? number(ans)
        : typeof o.r === 'number'
          ? o.r
          : D.n.p[0] === 'partes'
            ? o.n
            : (S.x ?? o.i),
  }
}
