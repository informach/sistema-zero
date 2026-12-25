function initialBoard() {
  // O visor do 3.2 começa em outros números: a conta não é a do robô do 3.1.
  if (D.i === 32)
    return {
      ...D.lab,
      ...(D.transfer ? { n: 58, other: 14, step: 6 } : { n: 47, other: 19, step: 4 }),
    }
  return structuredClone(D.lab || projectModel(D.i))
}
function fillAnswer(x) {
  ans = x
  save()
  draw()
}
function evidence() {
  return get('board').querySelector('.meterText')?.innerText || ''
}
const numbers = () =>
  D.ns || D.q.match(/\d+(?:,\d+)?/g)?.map((x) => Number(x.replace(',', '.'))) || []
const row = (...v) => flex(v.join('')),
  noteV = (t) => '<div class="meterText">' + t + '</div>',
  join = (n, f) => range(n).map(f).join(''),
  cursor = (k, l, v, min, max) => step(k, l, v, min, max)
function tester(title, variable, start, lo, hi, calc, goal = '', inc = 1) {
  const v = S.probeX ?? start,
    z = calc(v)
  return panel(
    title,
    big(z) + noteV(goal),
    row(
      num('probeX', variable, v, lo, hi, inc),
      btn(
        '−',
        'edit({probeX:' + Math.max(lo, v - inc) + '})',
        false,
        'aria-label="Diminuir valor"',
      ),
      btn(
        '+',
        'edit({probeX:' + Math.min(hi, v + inc) + '})',
        false,
        'aria-label="Aumentar valor"',
      ),
    ),
  )
}
function cols(values, labels, active = 0, flag = false) {
  const hi = Math.max(0, ...values),
    lo = Math.min(0, ...values),
    m = Math.max(1, hi - lo),
    w = 336 / values.length,
    zero = lo < 0 ? 37 + (90 * hi) / m : 151
  return svg(
    line(22, zero, 378, zero, '#aab9d6', 2) +
      values
        .map((v, k) => {
          const x = 32 + w * (k + 0.5),
            h = (Math.abs(v) / m) * (lo < 0 ? 90 : 104)
          return (
            box(
              x - w * 0.33,
              v < 0 ? zero : zero - h,
              w * 0.66,
              h,
              k === active ? 'var(--berry)' : flag ? teal : '#b4c9ea',
            ) +
            txt(x, v < 0 ? zero + h + 17 : zero - h - 10, fmt(v)) +
            txt(x, 173, labels[k])
          )
        })
        .join(''),
  )
}
function trend(vals, k, offset = 1) {
  const start = Math.max(0, k - 6),
    a = vals.slice(start, k + 1)
  return cols(
    a,
    a.map((_, i) => start + i + offset),
    a.length - 1,
  )
}
function brief() {
  return (
    '<div class="briefV"><b>Missão da equipe</b><br>' +
    esc(bridges[game][0]) +
    '<br>Use as rodadas para testar uma ideia antes de decidir.</div>'
  )
}
function reportLink() {
  return '<button class="memoLink" onclick="makeReport()">Revisar meu registro</button>'
}
function makeReport() {
  const n = book.notes[game],
    a = reportV(n)
  const end = !!get('claim')
  library.innerHTML =
    '<div class="panel"><button class="dismiss" aria-label="Fechar" onclick="library.close()">×</button><h2>Registro para a equipe</h2><p>Revise as evidências e explique a decisão com suas palavras. Este registro fica no navegador.</p><div class="memoV">' +
    esc(a.join('\n\n')) +
    '</div>' +
    flex(btn('Voltar ao diário', 'diary(' + end + ')') + btn('Salvar texto', 'exportMemo()')) +
    '</div>'
  library.scrollTop = 0
}
function exportMemo() {
  postToApp({
    type: 'exportDiary',
    game: game + 1,
    text: library.querySelector('.memoV').innerText,
  })
}
function boardText() {
  const b = get('board'),
    selector =
      '.vmCalc div,.vmGrid button.on,.meterText,.formula,.slopeV,.machineV>div,.trialLine,.truthV button.on,.freq tr,.arow:last-child,.flex>b,.slotsV .filled'
  const text = [...b.querySelectorAll(selector)]
    .map((el) => el.innerText.trim().replace(/\s+/g, ' '))
    .filter(Boolean)
  if (D.kind === 'pieces') {
    const arr = S.ar || Array(27).fill(0)
    return ['Base', 'Meio', 'Topo']
      .map(
        (label, k) =>
          label +
          ' · ' +
          arr
            .slice(k * 9, k * 9 + 9)
            .map((x) => x || '–')
            .join(' '),
      )
      .join('\n')
  }
  if (D.i === 149 && !D.j)
    text.push('Peça ' + ((S.v || 0) + 1) + ' com ' + pieces[S.v || 0].celulas.length + ' cubos')
  for (const x of b.querySelectorAll('input'))
    text.push(x.parentElement.innerText.trim() + ' ' + x.value)
  return (
    [...new Set(text.filter(Boolean))].join(' · ') ||
    b.querySelector('.cap')?.innerText ||
    'Estado inicial'
  )
}
function speakBoard() {
  return stageEvidence()
}
function upgrade() {
  const board = get('board')
  for (const field of board.querySelectorAll('input[type=number]')) {
    field.title = 'De ' + field.min + ' a ' + field.max
    field.setAttribute(
      'aria-label',
      field.parentElement.innerText.trim() + ', de ' + field.min + ' a ' + field.max,
    )
  }
  const art = board.querySelector('svg.model')
  if (art) {
    const labels = [...art.querySelectorAll('text')].map((t) => t.textContent).join(', ')
    art.removeAttribute('aria-hidden')
    art.setAttribute('role', 'img')
    art.setAttribute(
      'aria-label',
      board.querySelector('.cap').innerText + '. ' + (labels || boardText()),
    )
  }
  for (const b of board.querySelectorAll('button')) {
    const glyph = b.textContent.trim()
    if ((glyph === '−' || glyph === '+') && !b.hasAttribute('aria-label'))
      b.setAttribute('aria-label', glyph === '+' ? 'Aumentar valor' : 'Diminuir valor')
    if (b.closest('.slotKeys') && glyph !== 'Desfazer')
      b.setAttribute(
        'aria-pressed',
        String((S.used || []).includes([...b.parentNode.children].indexOf(b))),
      )
    if (b.closest('.strip2,.matrix,.truthV'))
      b.setAttribute('aria-pressed', String(b.classList.contains('on')))
  }
  inputSetup()
}
function useModel(el) {
  const n = get('num')
  ans = n.value = el.dataset.v
  el.remove()
  save()
  repeatQ()
  mobileCheck()
  get('check').focus({ preventScroll: true })
}
function journalRecord() {
  book.notes[game] ??= {}
  const n = book.notes[game],
    tests = n.tests || [],
    last = tests.at(-1)
  if (
    last &&
    last.id === id &&
    last.ans === ans &&
    last.strategy === n.strategy &&
    last.evidence === stageEvidence()
  ) {
    if (library.open && get('records'))
      announce('Este teste já está guardado. Mude um valor para comparar.')
    else msg('Este teste já está guardado. Mude um valor para comparar.')
    return false
  }
  delete n.pick
  n.tests = [
    ...tests,
    structuredClone({
      id,
      S,
      ans,
      evidence: stageEvidence(),
      strategy: n.strategy,
      hints: book.aid?.[id] || 0,
    }),
  ].slice(-2)
  save()
  if (library.open && get('records')) {
    get('records').innerHTML = snapshots()
    announce('Teste guardado no diário.')
  }
  return true
}
function announce(text) {
  let node = get('journalStatus')
  if (!node) {
    node = document.createElement('span')
    node.id = 'journalStatus'
    node.className = 'saveStatus'
    node.setAttribute('role', 'status')
    get('records').appendChild(node)
  }
  node.innerText = text
}
function reportV(n) {
  const lines = ['Matemática · Visionário · Avançado', games[game][0], bridges[game][0]]
  if (n.strategy != null) lines.push('Estratégia escolhida · ' + strategyNames[n.strategy])
  if (n[0]) lines.push('Previsão\n' + n[0])
  for (const [j, x] of (n.tests || []).entries())
    lines.push(
      [
        'Teste ' + letters[j] + ' · ' + data[x.id].q,
        x.strategy != null ? 'Estratégia · ' + strategyNames[x.strategy] : '',
        x.evidence,
        x.hints ? 'Apoio · ' + x.hints + (x.hints === 1 ? ' dica' : ' dicas') : '',
        x.ans ? 'Resposta · ' + x.ans : '',
      ]
        .filter(Boolean)
        .join('\n'),
    )
  if (n[1]) lines.push('O que mudei\n' + n[1])
  if (n.pick != null)
    lines.push('Evidência escolhida · ' + ['Teste A', 'Teste B', 'Os dois testes'][n.pick])
  if (n[2]) lines.push('Minha análise e os apoios que usei\n' + n[2])
  if (n.solved)
    lines.push('Decisão · ' + bridges[game][1] + '\nArgumento selecionado · ' + reasons[game][0])
  lines.push(...extraEvidence(n))
  if (n.final) lines.push('Minha explicação\n' + n.final)
  return lines
}
const vmGrid = (n, arr, extra = '') =>
  '<div class="vmGrid ' + extra + '" style="--cols:' + n + '">' + arr.join('') + '</div>'
const calc = (...pairs) =>
  '<div class="vmCalc">' +
  pairs.map(([k, v]) => '<div><small>' + k + '</small>' + v + '</div>').join('') +
  '</div>'
const opts = (key, dict) =>
  flex(
    Object.entries(dict)
      .map(([k, v]) => choice(key, v, k))
      .join(''),
  )
const pick = (key, arr) => flex(arr.map(([v, l]) => choice(key, l, v)).join(''))
const sig = (x) => (x < 0 ? ' − ' + Math.abs(x) : ' + ' + x)
// [[coeficiente, 'x²'], [coeficiente, 'x'], [número, '']] sem "1x", "0x" nem "+ (−3)".
const algebra = (...terms) =>
  terms
    .filter(([n]) => n)
    .map(
      ([n, x], k) =>
        (k ? (n < 0 ? ' − ' : ' + ') : n < 0 ? '−' : '') +
        (x && Math.abs(n) === 1 ? '' : Math.abs(n)) +
        x,
    )
    .join('') || '0'
const sq = (x) => x * x,
  rad = (x) => (x * Math.PI) / 180,
  dec = (x) => Number(x.toFixed(4)).toLocaleString('pt-BR', { maximumFractionDigits: 4 })
const send = (v) => '<span data-send="' + esc(v) + '"></span>'
function orderTool() {
  const seq = S.seq || []
  return panel(
    'Organize o raciocínio',
    vmGrid(
      1,
      D.order.map((o, j) =>
        btn(
          '<span class="numTag">' +
            (seq.includes(j) ? seq.indexOf(j) + 1 : '·') +
            '</span>' +
            esc(o.label),
          "mark('seq'," + j + ')',
          seq.includes(j),
        ),
      ),
      'steps',
    ) + noteV(seq.length + ' de ' + D.order.length + ' passos escolhidos'),
    seq.length ? btn('Desfazer último', 'edit({seq:S.seq.slice(0,-1)})') : '',
  )
}
function graph(f, g, probe = 0, extent = 8) {
  const a = extent,
    x = (t) => 200 + (t * 162) / a,
    y = (t) => 95 - (t * 79) / a
  let h =
    join(
      9,
      (i) =>
        line(38 + i * 40.5, 16, 38 + i * 40.5, 174, '#d6dfef', 1) +
        line(38, i * 19.75 + 16, 362, i * 19.75 + 16, '#d6dfef', 1),
    ) +
    line(28, 95, 372, 95, '#77869f', 1.7) +
    line(200, 8, 200, 180, '#77869f', 1.7)
  for (const [fn, color] of [
    [f, blue],
    [g, pink],
  ])
    if (fn) {
      let path = '',
        move = true
      for (let j = 0; j <= 256; j++) {
        const t = a * (j / 128 - 1),
          v = fn(t)
        if (!Number.isFinite(v) || Math.abs(v) > a) {
          move = true
          continue
        }
        path += (move ? 'M' : 'L') + x(t).toFixed(1) + ' ' + y(v).toFixed(1)
        move = false
      }
      h += '<path d="' + path + '" fill="none" stroke="' + color + '" stroke-width="3.4"/>'
      if (Number.isFinite(fn(probe)) && Math.abs(fn(probe)) <= a && Math.abs(probe) <= a)
        h += point(x(probe), y(fn(probe)), 6, color)
    }
  return svg(h + txt(18, 99, '−' + a) + txt(384, 99, a) + txt(217, 18, a) + txt(217, 179, '−' + a))
}
function planePlot(X, Y, U, V) {
  const scale = Math.min(
      151 / Math.max(1, Math.abs(X), Math.abs(U)),
      69 / Math.max(1, Math.abs(Y), Math.abs(V)),
    ),
    x = (t) => 200 + t * scale,
    y = (t) => 95 - t * scale
  return svg(
    line(20, 95, 378, 95, '#a0afc7', 2) +
      line(200, 9, 200, 180, '#a0afc7', 2) +
      line(x(X), y(Y), x(U), y(Y), teal) +
      line(x(U), y(Y), x(U), y(V), teal) +
      line(x(X), y(Y), x(U), y(V), blue) +
      point(x(X), y(Y)) +
      point(x(U), y(V)) +
      txt(x(X) - 12, y(Y) + 19, 'A') +
      txt(x(U) + 13, y(V) - 9, 'B'),
  )
}
function tri(base, x, h) {
  const k = Math.min(292 / (Math.max(base, x) - Math.min(0, x)), 127 / h),
    sx = 200 - (k * (Math.max(base, x) + Math.min(0, x))) / 2,
    u = sx + k * x
  return svg(
    poly(sx + ',154 ' + (sx + k * base) + ',154 ' + u + ',' + (154 - k * h), blue) +
      line(u, 154 - k * h, u, 154, pink, 2) +
      txt(sx + (base * k) / 2, 178, 'Base ' + dec(base)) +
      txt(u, 143 - k * h, 'C') +
      txt(sx - 14, 158, 'B') +
      txt(sx + k * base + 14, 158, 'A'),
  )
}
function sector(r, a) {
  const t = rad(a - 90),
    k = 45 + Math.min(r, 14) * 2,
    X = 200 + k * Math.cos(t),
    Y = 94 + k * Math.sin(t)
  return svg(
    circle(200, 94, k, blue) +
      '<path d="M200 94 L200 ' +
      (94 - k) +
      ' A' +
      k +
      ' ' +
      k +
      ' 0 ' +
      (a > 180 ? 1 : 0) +
      ' 1 ' +
      X +
      ' ' +
      Y +
      ' Z" fill="#ffbe38ad" stroke="#bb7200" stroke-width="2"/>' +
      txt(200, 99, a + '°') +
      txt(315, 98, 'r = ' + r),
  )
}
function polygonArt(n) {
  const pts = range(n).map((i) => [
    200 + 80 * Math.cos(rad((i * 360) / n - 90)),
    94 + 80 * Math.sin(rad((i * 360) / n - 90)),
  ])
  return svg(
    poly(pts.map((p) => p.join(',')).join(' '), blue) +
      pts
        .slice(2, -1)
        .map(([x, y]) => line(...pts[0], x, y, teal, 2))
        .join(''),
  )
}
function swapAt(key, i, j) {
  const a = [...S[key]]
  ;[a[i], a[j]] = [a[j], a[i]]
  edit({ [key]: a })
}
function sequenceArt(start, second, n, kind, ratio = 2) {
  const a = [start, second]
  for (let i = 2; i < n; i++)
    a.push(
      kind === 'rec'
        ? a[i - 1] + a[i - 2]
        : kind === 'pg'
          ? a[i - 1] * ratio
          : a[i - 1] + second - start,
    )
  let v = S.until ?? Math.min(n - 1, 3)
  v = Math.min(v, n)
  return (
    (v <= 8 && Math.max(...a.slice(0, v)) < 10000
      ? cols(
          a.slice(0, v),
          range(v).map((i) => i + 1),
          v - 1,
        )
      : '') +
    noteV(a.slice(Math.max(0, v - 6), v).join('　') + (v < n ? '　?' : '')) +
    row(
      btn('Anterior', 'edit({until:' + Math.max(1, v - 1) + '})', false, v <= 1 ? 'disabled' : ''),
      btn('Revelar termo', 'edit({until:' + (v + 1) + '})', false, v >= n ? 'disabled' : ''),
    )
  )
}
function factorize(n) {
  const arr = []
  for (let k = 2; k * k <= n; k++)
    while (n % k === 0) {
      arr.push(k)
      n /= k
    }
  if (n > 1) arr.push(n)
  return arr.join(' × ') || '1'
}
function solidArt(shape, w, d, h, r) {
  if (shape === 'bloco') return blocks(w, d, h)
  const R = 30 + 6 * r,
    H = 34 + 8 * h,
    Y = 88 + H / 2,
    T = Y - H
  if (shape === 'esfera')
    return svg(
      circle(200, 95, R, blue) +
        '<ellipse cx="200" cy="95" rx="' +
        R +
        '" ry="16" stroke="' +
        teal +
        '" fill="none" stroke-dasharray="5 4"/>',
    )
  if (shape === 'piramide' || shape === 'prisma-triangular') {
    const p = 38 + 7 * w,
      q = 9 + 3 * d
    return svg(
      shape === 'piramide'
        ? poly(
            [200 - p, Y, 200, Y + q, 200 + p, Y, 200, Y - q]
              .join(' ')
              .replace(/(\d+) (\d+) /g, '$1,$2 '),
            blue,
          ) +
            join(4, (i) =>
              line(200, T, [200 - p, 200, 200 + p, 200][i], [Y, Y + q, Y, Y - q][i], blue, 2),
            )
        : poly('78,154 185,154 78,' + T, blue) +
            poly('215,130 322,130 215,' + (T - 24), blue) +
            line(78, 154, 215, 130) +
            line(185, 154, 322, 130) +
            line(78, T, 215, T - 24),
    )
  }
  return svg(
    '<ellipse cx="200" cy="' +
      Y +
      '" rx="' +
      R +
      '" ry="13" fill="#cce9ff" stroke="' +
      blue +
      '" stroke-width="3"/>' +
      (shape === 'cone'
        ? poly(200 - R + ',' + Y + ' 200,' + T + ' ' + (200 + R) + ',' + Y, blue)
        : line(200 - R, T, 200 - R, Y, blue) +
          line(200 + R, T, 200 + R, Y, blue) +
          '<ellipse cx="200" cy="' +
          T +
          '" rx="' +
          R +
          '" ry="13" fill="#cce9ff" stroke="' +
          blue +
          '" stroke-width="3"/>') +
      line(200, T, 200, Y, pink, 2) +
      line(200, Y, 200 + R, Y, teal, 3),
  )
}
function addReadouts() {
  if (review && get('written')) get('written').readOnly = true
}

function cleanAnswer(x) {
  if (D.i === 17 && [1, 5].includes(D.j)) {
    const z = String(x)
      .trim()
      .replace(/^R\$\s*/i, '')
      .replace(/\s+reais$/i, '')
    return /^\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(z) ? z.replaceAll('.', '') : z
  }
  let t = String(x).trim().replaceAll('−', '-')
  if (D.unit === 'π') t = t.replace(/\s*π$/i, '')
  if (D.unit === 'graus') t = t.replace(/\s*(°|graus?)$/i, '')
  if (['s', 'm', 'g', 'min', '%'].includes(D.unit) && t.toLowerCase().endsWith(D.unit))
    t = t.slice(0, -D.unit.length)
  return t.trim()
}
function stageEvidence() {
  const board = get('board')
  const pairs = [...board.querySelectorAll('.vmCalc div')].map((n) =>
    n.innerText.trim().replace(/\s+/g, ' '),
  )
  const active = [...board.querySelectorAll('button.on')]
    .map((n) => n.ariaLabel || n.innerText.trim().replace(/\s+/g, ' '))
    .filter(Boolean)
  const vals = [...board.querySelectorAll('.field input')].map(
    (n) => n.parentElement.textContent.trim() + ' ' + n.value,
  )
  const more = D.quadro
    ? [...board.querySelectorAll('.readout,.meterText,.freq tr')].map((n) =>
        n.innerText.trim().replace(/\s+/g, ' '),
      )
    : []
  if (D.kind === 'ordering')
    return (
      (S.seq || []).map((n, j) => j + 1 + '. ' + D.order[n].label).join('\n') ||
      'Nenhum passo selecionado.'
    )
  if (S.log)
    more.push(
      'Divisores por número · ' +
        Object.entries(S.log)
          .map(([n, q]) => n + ' → ' + q)
          .join(', '),
    )
  if (S.moves)
    more.push('Movimentos · ' + S.moves.map((m) => m.from + 1 + '→' + (m.to + 1)).join(', '))
  if (S.words) more.push(S.words.join(', '))
  if (S.paths && D.i !== 16) more.push(S.paths.join(', '))
  more.push(...modelEvidence())
  if (S.saved) more.push(S.saved.join(' / '))
  return [
    ...new Set(
      [
        board.querySelector('.cap')?.innerText,
        ...pairs,
        ...more,
        ...vals,
        ...active,
        ...[...board.querySelectorAll('.meterText,.formula,.flex>b')].map((x) =>
          x.innerText.replace(/\s+/g, ' ').trim(),
        ),
      ].filter(Boolean),
    ),
  ].join(' · ')
}
function testDifference(tests) {
  if (tests.length !== 2) return ''
  const [a, b] = tests,
    diff = []
  if (a.id !== b.id)
    return '<p class="differences">São etapas diferentes. Qual parte do primeiro método também funcionou na segunda?</p>'
  const A = a.evidence.split(' · '),
    B = b.evidence.split(' · ')
  if (a.ans !== b.ans)
    diff.push('Resposta · ' + (a.ans || 'sem registro') + ' → ' + (b.ans || 'sem registro'))
  if (a.strategy !== b.strategy)
    diff.push(
      'Método · ' +
        (strategyNames[a.strategy] || 'livre') +
        ' → ' +
        (strategyNames[b.strategy] || 'livre'),
    )
  if (A.length === B.length)
    for (let j = 0; j < A.length && diff.length < 3; j++)
      if (A[j] !== B[j] && A[j].length < 45 && B[j].length < 45 && A[j] && B[j])
        diff.push(A[j] + ' → ' + B[j])
  return (
    '<div class="differences"><b>O que mudou de A para B?</b><br>' +
    esc(diff.join('\n') || 'Compare as duas montagens abaixo e explique o efeito da mudança.') +
    '</div>'
  )
}
function selfCheck() {
  if (!openQ() || !review || win) return
  const n = get('answer').querySelector('.self')
  if (n)
    n.insertAdjacentHTML(
      'beforeend',
      '<small class="reflect">Se faltar uma parte, edite a sua ideia antes de avançar.</small>',
    )
}
function extraEvidence(n) {
  const rows = all(game),
    used = rows.filter((k) => book.aid?.[k])
  const notes = []
  if (used.length)
    notes.push('Dicas consultadas em ' + used.length + ' de ' + rows.length + ' etapas.')
  for (const k of rows) {
    const r = book.draft[k],
      d = data[k]
    if (!complete(k)) continue
    if (d.why && r?.S?.why) notes.push('Justificativa · ' + d.why + '\nRegistro · ' + r.S.why)
    if (!r?.ans || (!d.open && d.kind !== 'justification')) continue
    const changed = r.S?.firstTry && r.S.firstTry !== r.ans
    notes.push(
      [
        'Justificativa · ' + d.q,
        changed ? 'Primeira ideia · ' + r.S.firstTry : '',
        'Registro · ' + r.ans,
        r.S?.reviewed?.length
          ? 'Critérios que identifiquei · ' +
            r.S.reviewed
              .map((i) => d.rubric[i])
              .filter(Boolean)
              .join(' ')
          : '',
      ]
        .filter(Boolean)
        .join('\n'),
    )
  }
  return notes
}
function revealSuccess() {
  if (!win) return
  if (openQ())
    get('answer').insertAdjacentHTML(
      'beforeend',
      '<small class="reflect">Você fez uma autoavaliação. A explicação acima é uma possibilidade.</small>',
    )
}
// Depois do acerto, alguns casos pedem o porquê. A conta já foi conferida; a explicação é da pessoa.
function explaining() {
  return win && !!D.why && !!S.asking
}
function whyBox() {
  if (!win || !D.why) return ''
  if (!explaining())
    return S.why ? '<small class="reflect">Minha ideia · ' + esc(S.why) + '</small>' : ''
  return (
    '<div class="self"><textarea id="whyIdea" maxlength="750" placeholder="Minha ideia…" aria-label="Minha explicação" oninput="S.why=this.value;save()">' +
    esc(S.why || '') +
    '</textarea><button class="oral" onclick="S.why=\'Expliquei em voz alta\';verify()">Expliquei em voz alta</button></div>'
  )
}
function compareWhy() {
  if (!S.why?.trim()) return msg('Escreva sua ideia ou escolha “Expliquei em voz alta”.')
  delete S.asking
  save()
  draw()
  msg('Compare a sua ideia com esta explicação.', 2)
}
function annotate() {
  selfCheck()
  revealSuccess()
  const b = get('board')
  if (D.kind === 'ordering')
    b.querySelectorAll('.steps button').forEach((n, j) => {
      n.ariaLabel =
        ((S.seq || []).includes(j) ? 'Passo ' + (S.seq.indexOf(j) + 1) : 'Sem posição') +
        ' · ' +
        D.order[j].label
    })
  if (!win && get('num')) {
    const n = get('num')
    n.setAttribute('aria-label', responseLabel() || 'Resposta')
    if (D.i === 17 && [1, 5].includes(D.j)) n.placeholder = 'Valor em reais'
    if (D.unit === '%') n.placeholder = 'Ex. 12,5%'
    if (D.format === 'Denominador') n.placeholder = 'Número inteiro'
    if (D.unit === 'π') n.placeholder = 'Somente o coeficiente'
    if (D.unit === 'graus') n.placeholder = 'Ângulo em graus'
  }
}

for (const d of data) {
  if (d.lab?.kind === 'proof') {
    const scene = d.scene
    d.open = true
    d.rubric = scene.rubric
    d.e = scene.cards.join(' ')
  }
  if (d.i === 16 && d.kind === 'numeric') d.unit = '%'
}
const tool = (title, art, ...controls) => panel(title, art, controls.length ? row(...controls) : '')
const knob = (k, label, v, min = 0, max = 20) => step(k, label, S[k] ?? v, min, max)
const fieldA = (k, label, min = -10, max = 10) => num(k, label, S[k], min, max)
const mod = (a, m) => ((a % m) + m) % m
const neg = (x) => fmt(x).replace('-', '−'),
  par = (x) => (x < 0 ? '(' + neg(x) + ')' : neg(x))
const alto = (n) => [...String(n)].map((d) => (d === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[d])).join('')
const juntar = (list) =>
  list.length > 1 ? list.slice(0, -1).join(', ') + ' e ' + list.at(-1) : (list[0] ?? '')
/** Fração exata de um quociente simples: 3/6 vira 1/2 e 6/3 vira 2. */
function emFracao(n, d) {
  const mdc = (a, b) => (b ? mdc(b, a % b) : Math.abs(a)),
    k = mdc(n, d) * (d < 0 ? -1 : 1)
  return d / k === 1 ? neg(n / k) : neg(n / k) + '/' + d / k
}
/** Raízes reais de ax² + bx + c, da menor para a maior. Serve também quando a é zero. */
function raizes(a, b, c) {
  if (!a) return b ? [-c / b || 0] : []
  const D2 = b * b - 4 * a * c
  if (D2 < 0) return []
  return [...new Set([-1, 1].map((t) => (-b + t * Math.sqrt(D2)) / (2 * a) || 0))].sort(
    (x, y) => x - y,
  )
}
const quadratica = (a, b, c) => algebra([a, 'x²'], [b, 'x'], [c, '']),
  valorEm = (list, x) => list.reduceRight((v, n) => v * x + n, 0)
/** Divide dois polinômios, do número sem x em diante. */
function dividir(list, by) {
  const rest = list.slice(),
    top = by.findLastIndex((n) => n),
    out = Array(6).fill(0)
  for (let k = 5; k >= top; k--) {
    const f = rest[k] / by[top]
    if (!f) continue
    out[k - top] = f
    by.forEach((n, j) => {
      if (j <= top) rest[k - top + j] -= f * n
    })
  }
  return { q: out, r: rest.map((n) => (Math.abs(n) < 1e-9 ? 0 : n)) }
}
/** Os números do quadro nas equações com raiz ou módulo: um lado, o outro e o que fica dentro. */
function doisLados(s) {
  if (D.i === 24)
    return {
      dentro: (x) => s.a * x + s.b,
      fora: (x) => s.c * x + s.d,
      raiz: true,
      A: algebra([s.a, 'x'], [s.b, '']),
      B: algebra([s.c, 'x'], [s.d, '']),
    }
  const mod = D.i === 21
  return {
    dentro: (x) => (mod ? s.a * x + s.b : x + s.a),
    fora: () => (mod ? s.radius : s.b),
    raiz: !mod && s.domainKind === 'raiz',
    A: mod ? algebra([s.a, 'x'], [s.b, '']) : algebra([1, 'x'], [s.a, '']),
    B: neg(mod ? s.radius : s.b),
  }
}
const cerca = (s) => {
  const { A, raiz } = doisLados(s)
  return raiz ? (A === 'x' ? '√x' : '√(' + A + ')') : '|' + A + '|'
}
const parcela = (rule, k, f) =>
  ({
    squares: k + '²',
    products: k + ' × ' + (k + 1),
    odds: '' + (2 * k - 1),
    multiples: '' + f * k,
    telescoping: '1/(' + k + ' × ' + (k + 1) + ')',
  })[rule]
/** Chances da urna: a primeira ficha volta ou não volta. */
function urna({ red: r, blue: b, replacement: volta }) {
  const n = r + b,
    m = volta ? n : n - 1,
    k = volta ? 0 : 1
  return {
    n,
    m,
    um: r / n,
    duas: (r * (r - k)) / (n * m),
    nenhuma: (b * (b - k)) / (n * m),
    azuis: emFracao(b, n) + ' × ' + (b - k ? emFracao(b - k, m) : '0'),
    vermelhas: emFracao(r, n) + ' × ' + (r - k ? emFracao(r - k, m) : '0'),
    chance: emFracao(r * (r - k), n * m),
  }
}
const reais = (c) => 'R$ ' + (c % 100 ? (c / 100).toFixed(2).replace('.', ',') : c / 100)
/** As duas falas de 22.2 na linha marcada: o que a linha diz e o que a fala dá. */
const falas = ({ p, q }) =>
  D.i === 42
    ? D.transfer
      ? [
          ['Helena', p, 'eu sempre falo a verdade', p],
          ['Júlio', q, 'Helena mente', !p],
        ]
      : [
          ['Helena', p, 'eu sempre minto', !p],
          ['Júlio', q, 'Helena fala a verdade', p],
        ]
    : D.transfer
      ? [
          ['Helena', p, 'Júlio fala a verdade', q],
          ['Júlio', q, 'só um de nós mente', p !== q],
        ]
      : [
          ['Helena', p, 'Júlio mente', !q],
          ['Júlio', q, 'nós dois mentimos', !p && !q],
        ]
const combina = (s) => falas(s).every(([, dito, , fala]) => dito === fala)
const linhasVF = () => [true, false].flatMap((p) => [true, false].map((q) => ({ p, q })))
/** As contas da frase de 22.1 na linha marcada, até o começo e o fim do último “se, então”. */
const fraseVF = ({ p, q }) =>
  D.transfer
    ? {
        nome: '((P ou Q) e P) → não Q',
        um: ['P ou Q', p || q],
        dois: ['(P ou Q) e P', p],
        fim: ['não Q', !q],
      }
    : { nome: '((P → Q) e Q) → P', um: ['P → Q', !p || q], dois: ['(P → Q) e Q', q], fim: ['P', p] }
const fraseVale = (s) => !fraseVF(s).dois[1] || fraseVF(s).fim[1]
/** O valor que o servidor espera. Número, lista de números, pares ou texto. */
function labValue(s) {
  const { a, b, c } = s
  switch (D.i) {
    case 18:
      return (4 ** s.tilingPower - 1) / 3
    case 19:
      return s.sideA * s.sideB * s.scale ** 2
    case 20:
      return {
        squares: s.sum ** 2 - 2 * s.product,
        cubes: s.sum ** 3 - 3 * s.product * s.sum,
        difference: s.sum ** 2 - 4 * s.product,
        'difference-squares': s.left ** 2 - s.right ** 2,
      }[s.target]
    case 21:
      if (s.target === 'minimum') return Math.abs(s.p - s.q)
      return s.target === 'equation' ? raizes(a * a, 2 * a * b, b * b - s.radius ** 2) : null
    case 22:
      if (b < 0) return []
      return s.domainKind === 'raiz' ? [b * b - a] : raizes(1, 2 * a, a * a - b * b)
    case 24:
      return raizes(c * c, 2 * c * s.d - a, s.d ** 2 - b).filter(
        (x) => a * x + b > -1e-9 && c * x + s.d > -1e-9,
      )
    case 23: {
      if (s.target === 'degree') return s.coefficients.findLastIndex((n) => n)
      if (s.target === 'coefficient-sum') return sum(s.coefficients)
      if (s.target === 'value') return valorEm(s.coefficients, s.input)
      if (s.target === 'candidates') return candidatas(s.coefficients)
      const { q, r } = dividir(s.coefficients, s.divisor)
      return valorEm(s.target === 'quotient' ? q : r, s.input)
    }
    case 25: {
      const [x, y, z] = s.roots,
        pares = x * y + x * z + y * z
      return {
        pairs: pares,
        coefficient: pares,
        product: x * y * z,
        sum: x + y + z,
        squares: x * x + y * y + z * z,
      }[s.target]
    }
    case 26: {
      const list = pontos(s)
      return s.target === 'count' ? list.length : list
    }
    case 27:
      return [
        ...new Set(
          raizes(1, b, c)
            .flatMap((t) => raizes(1, s.innerLinear, -t))
            .map((x) => +x.toFixed(9)),
        ),
      ].sort((x, y) => x - y)
    case 28:
      return sequenceTerm(s, s.position, true)
    case 29:
      return sum(range(s.count).map((k) => sumTerm(s, k + 1)))
    case 30:
      return D.transfer ? 3 ** s.disks - 1 : 2 ** s.disks - 1
    case 31:
    case 32:
      return mod(s.n - s.other, s.step) ? 'não' : 'sim'
    case 33:
      return range(s.exponent).reduce((v) => (v * s.n) % s.modulus, 1)
    case 35: {
      const m = s.operation === 'compose' ? s.secondSlope * s.input + s.secondIntercept : 0
      if (s.operation === 'inverse' && !a) return 'sem inversa'
      const y = s.operation === 'compose' ? m : (s.input - b) / a
      if (Math.abs(y) > 8) return 'fora do domínio'
      return s.operation === 'compose' ? a * y + b : y
    }
    case 36:
      return s.boxes * (s.quota - 1) + 1
    case 37:
      return Math.ceil(s.positions.length / s.boxes)
    case 38:
      return countCases(s).length
    case 39:
      return D.transfer ? urna(s).duas + urna(s).nenhuma : 1 - urna(s).nenhuma
    case 40:
      return D.transfer
        ? s.ticketCents / urna(s).duas / 100
        : (urna(s).duas * s.prizeCents - s.ticketCents) / 100
    case 42:
      if (D.transfer) return linhasVF().filter(combina).length
      return combina(s) ? 'Verdadeiro' : 'Falso'
    case 54:
      if (D.transfer) return ['Os dois', 'Só Helena', 'Só Júlio', 'Ninguém'][+s.q + 2 * s.p]
      return combina(s) ? 'Verdadeiro' : 'Falso'
    case 53:
      return fraseVale(s) ? 'Verdadeiro' : 'Falso'
  }
  return null
}
function pontos(s) {
  if (s.model === 'sum-product')
    return raizes(1, -s.sum, s.product).map((x) => ({ x, y: s.sum - x }))
  const { slope: m, intercept: k } = s
  return raizes(1 + m * m, 2 * m * k, k * k - s.radius ** 2).map((x) => ({ x, y: m * x + k }))
}
/** Frações que podem ser raiz: em cima, um divisor do número sem x; embaixo, do número do maior expoente. */
function candidatas(list) {
  const first = list.findIndex((n) => n),
    top = list.findLastIndex((n) => n)
  if (top < 1) return []
  const div = (n) => range(Math.abs(n)).flatMap((k) => (n % (k + 1) ? [] : [k + 1]))
  return [
    ...new Set([
      ...(first ? [0] : []),
      ...div(list[first]).flatMap((n) => div(list[top]).flatMap((d) => [n / d, -n / d])),
    ]),
  ].sort((x, y) => x - y)
}
/** A pergunta com os números que estão no quadro. */
function labQuestion(s) {
  if (D.open) return ''
  const { a, b, c } = s,
    para = (t) => 'Para que x a conta ' + t + ' dá certo?'
  switch (D.i) {
    case 18: {
      const n = 2 ** s.tilingPower
      return (
        'Cubra o tabuleiro ' +
        n +
        ' × ' +
        n +
        ' com peças em L, menos a casa marcada. Quantas peças são?'
      )
    }
    case 19:
      return (
        'Um retângulo tem lados ' +
        s.sideA +
        ' e ' +
        s.sideB +
        '. Você multiplica os dois lados por ' +
        s.scale +
        '. Qual é a área nova?'
      )
    case 20:
      return s.target === 'difference-squares'
        ? 'Quanto dá ' + par(s.left) + '² − ' + par(s.right) + '²?'
        : 'a + b = ' +
            neg(s.sum) +
            ' e a × b = ' +
            neg(s.product) +
            '. Quanto dá ' +
            { squares: 'a² + b²', cubes: 'a³ + b³', difference: '(a − b)²' }[s.target] +
            '?'
    case 21:
      if (s.target === 'minimum')
        return (
          'Mude o x. Qual é o menor valor de |' +
          algebra([1, 'x'], [-s.p, '']) +
          '| + |' +
          algebra([1, 'x'], [-s.q, '']) +
          '|?'
        )
      return s.target === 'equation'
        ? para(cerca(s) + ' = ' + s.radius)
        : 'Para que valores de x vale ' +
            cerca(s) +
            (s.target === 'closed' ? ' ≤ ' : ' < ') +
            s.radius +
            '?'
    case 22:
    case 24:
      return para(cerca(s) + ' = ' + doisLados(s).B)
    case 23: {
      const P = polynomialText(s.coefficients),
        divisao = 'Divida ' + P + ' por ' + polynomialText(s.divisor) + '.',
        linear = !s.divisor[2]
      return {
        value: 'Troque x por ' + neg(s.input) + ' em ' + P + '. Quanto dá?',
        degree: 'Qual é o maior expoente de x em ' + P + '?',
        'coefficient-sum': 'Quanto dá a soma dos coeficientes de ' + P + '?',
        remainder:
          divisao +
          (linear ? ' Qual é o resto?' : ' Quanto vale o resto com x = ' + neg(s.input) + '?'),
        quotient: divisao + ' Quanto vale o quociente com x = ' + neg(s.input) + '?',
        candidates: 'Que números inteiros ou frações podem ser raiz de ' + P + '? Liste todos.',
      }[s.target]
    }
    case 25: {
      const lista = juntar(s.roots.map(neg))
      return {
        pairs: 'As raízes são ' + lista + '. Multiplique de duas em duas e some. Quanto dá?',
        coefficient: 'Abra ' + fatores(s) + '. Que número multiplica o x?',
        product: 'As raízes são ' + lista + '. Quanto dá o produto das três?',
        sum: 'As raízes são ' + lista + '. Quanto dá a soma das três?',
        squares: 'As raízes são ' + lista + '. Quanto dá a soma dos quadrados?',
      }[s.target]
    }
    case 26: {
      const pares = s.target === 'pairs'
      return s.model === 'sum-product'
        ? (pares ? 'Quais pares (x, y) têm soma ' : 'Quantos pares (x, y) têm soma ') +
            neg(s.sum) +
            ' e produto ' +
            neg(s.product) +
            '?'
        : 'Em ' +
            (pares ? 'quais' : 'quantos') +
            ' pontos a reta y = ' +
            algebra([s.slope, 'x'], [s.intercept, '']) +
            ' encontra o círculo x² + y² = ' +
            s.radius ** 2 +
            '?'
    }
    case 27:
      return (
        't = ' +
        quadratica(1, s.innerLinear, 0) +
        ' e ' +
        algebra([1, 't²'], [b, 't'], [c, '']) +
        ' = 0. Que valores de x servem?'
      )
    case 28:
      return (
        'A regra A começa em ' +
        s.start +
        ' e soma ' +
        s.step +
        ' por vez. B é A mais (n − 1)(n − 2)(n − 3). Quanto dá B na posição ' +
        s.position +
        '?'
      )
    case 29: {
      const t = (k) => parcela(s.rule, k, s.factor),
        n = s.count
      return n === 1
        ? 'Quanto dá ' + t(1) + '?'
        : 'Quanto dá ' +
            (n < 5
              ? range(n)
                  .map((k) => t(k + 1))
                  .join(' + ')
              : t(1) + ' + ' + t(2) + ' + … + ' + t(n)) +
            '?'
    }
    case 30: {
      const leve = s.disks === 1 ? 'Leve o disco' : 'Leve a torre de ' + s.disks + ' discos'
      return (
        (D.transfer ? 'Agora cada disco só pode ir para a haste do lado. ' : '') +
        leve +
        ' para a haste 3. Qual é o menor número de movimentos?'
      )
    }
    case 33:
      return 'Qual é o resto de ' + s.n + alto(s.exponent) + ' na divisão por ' + s.modulus + '?'
    case 34:
      return 'Para que valores de x vale ' + quadratica(a, b, c) + ' ' + s.relation + ' 0?'
    case 35: {
      const f = 'f(x) = ' + algebra([a, 'x'], [b, ''])
      return s.operation === 'compose'
        ? f +
            ' e g(x) = ' +
            algebra([s.secondSlope, 'x'], [s.secondIntercept, '']) +
            '. Quanto dá f(g(' +
            neg(s.input) +
            '))?'
        : f + '. A inversa desfaz f. Quanto dá f⁻¹(' + neg(s.input) + ')?'
    }
    case 36:
      return (
        'Há ' +
        s.boxes +
        ' caixas. Qual é o menor número de fichas que garante uma caixa com ' +
        s.quota +
        ' ou mais?'
      )
    case 37:
      return (
        'Você põe ' +
        s.positions.length +
        ' fichas em ' +
        s.boxes +
        ' caixas. A caixa mais cheia tem pelo menos quantas?'
      )
    case 38:
      return (
        'Você divide ' +
        s.balls +
        ' fichas iguais em ' +
        s.boxes +
        ' caixas. Quantas divisões diferentes há? ' +
        (s.minimum ? 'Nenhuma caixa pode ficar vazia.' : 'Uma caixa pode ficar vazia.')
      )
    case 39:
      return (
        'Saem duas fichas, e a primeira ' +
        (s.replacement ? 'volta' : 'não volta') +
        ' para a urna. Qual é a chance de ' +
        (D.transfer ? 'as duas terem a mesma cor?' : 'sair pelo menos uma vermelha?')
      )
    case 40:
      if (D.transfer)
        return (
          'A rodada custa ' +
          reais(s.ticketCents) +
          '. O prêmio só sai com duas vermelhas. Que prêmio, em reais, deixa o ganho médio em zero?'
        )
      return (
        'A rodada custa ' +
        reais(s.ticketCents) +
        '. Se saírem duas vermelhas, o prêmio é ' +
        reais(s.prizeCents) +
        '. Quanto se ganha, em média, por rodada?'
      )
  }
  return ''
}
const fatores = (s) =>
  s.roots.map((r) => (r ? '(' + algebra([1, 'x'], [-r, '']) + ')' : 'x')).join('')
/** Raiz ou módulo de um lado e um número do outro. */
function dicasDaIgualdade(s) {
  const { A, B, raiz, fora } = doisLados(s),
    R = fora(0)
  if (R < 0)
    return raiz
      ? [
          'Uma raiz quadrada pode dar um número negativo?',
          cerca(s) + ' nunca é menor que zero. Ela pode dar ' + B + '?',
        ]
      : [
          'O módulo é uma distância. Ela pode ser negativa?',
          cerca(s) + ' nunca é menor que zero. Ele pode dar ' + B + '?',
        ]
  if (raiz)
    return [
      'Que número tem raiz quadrada ' + B + '?',
      A + ' precisa ser ' + R * R + '. Quanto vale o x?',
    ]
  return R
    ? [
        'Que números têm módulo ' + B + '? São dois.',
        A + ' pode ser ' + R + ' ou −' + R + '. Resolva os dois casos.',
      ]
    : ['Que número tem módulo zero?', A + ' precisa ser 0. Quanto vale o x?']
}
/** Duas dicas com os números do quadro: o próximo passo e o seguinte. */
function labHints(s) {
  const { a, b, c } = s,
    ache = (r) => juntar(r.map(neg)).replace(' e ', ' ou ')
  switch (D.i) {
    case 18: {
      const n = 4 ** s.tilingPower
      return [
        'São ' + n + ' casas. Quantas sobram sem a casa marcada?',
        'Cada peça cobre 3 casas. Divida ' + (n - 1) + ' por 3.',
      ]
    }
    case 19:
      return [
        'Quanto mede cada lado novo? Multiplique ' +
          s.sideA +
          ' e ' +
          s.sideB +
          ' por ' +
          s.scale +
          '.',
        'Agora multiplique ' + s.sideA * s.scale + ' por ' + s.sideB * s.scale + '.',
      ]
    case 20: {
      const q = s.sum ** 2
      return {
        squares: [
          '(a + b)² é a² + 2ab + b². Quanto dá ' + par(s.sum) + '²?',
          'Dá ' + q + '. Agora tire 2ab, que é 2 × ' + par(s.product) + '.',
        ],
        cubes: [
          '(a + b)³ é a³ + b³ + 3ab(a + b). Quanto dá ' + par(s.sum) + '³?',
          'Dá ' + neg(s.sum ** 3) + '. Agora tire 3 × ' + par(s.product) + ' × ' + par(s.sum) + '.',
        ],
        difference: [
          '(a − b)² é (a + b)² menos 4ab. Quanto dá ' + par(s.sum) + '²?',
          'Dá ' + q + '. Agora tire 4 × ' + par(s.product) + '.',
        ],
        'difference-squares': [
          'a² − b² é o mesmo que (a − b) × (a + b).',
          'Faça ' +
            neg(s.left) +
            ' − ' +
            par(s.right) +
            ' e ' +
            neg(s.left) +
            ' + ' +
            par(s.right) +
            '. Depois multiplique os dois.',
        ],
      }[s.target]
    }
    case 21:
      if (s.target === 'minimum')
        return s.p === s.q
          ? [
              'Ponha o x em ' + neg(s.p) + '. Quanto dá cada módulo?',
              'Um módulo pode ser menor que zero?',
            ]
          : [
              'Ponha o x entre ' +
                neg(Math.min(s.p, s.q)) +
                ' e ' +
                neg(Math.max(s.p, s.q)) +
                '. Quanto dá a soma?',
              'Agora ponha o x fora desse trecho. A soma aumenta ou diminui?',
            ]
      if (s.target !== 'equation') {
        const L = pontas(s)
        if (!s.radius)
          return [
            'Um módulo pode ser menor que zero?',
            s.target === 'strict'
              ? 'Então ' + cerca(s) + ' < 0 acontece para algum x? Se não, escreva vazio.'
              : 'Só serve o x que faz ' +
                doisLados(s).A +
                ' dar zero. Escreva as duas pontas iguais.',
          ]
        return [
          'Ache as pontas: quais x fazem ' + cerca(s) + ' dar ' + s.radius + '?',
          'As pontas são ' +
            juntar(L.map(neg)) +
            '. Na ponta a conta dá ' +
            s.radius +
            '. O sinal ' +
            (s.target === 'closed' ? '≤' : '<') +
            ' aceita?',
        ]
      }
      return dicasDaIgualdade(s)
    case 22:
      return dicasDaIgualdade(s)
    case 23:
      return dicasDoPolinomio(s)
    case 24: {
      const { A, B } = doisLados(s),
        q = quadratica(c * c, 2 * c * s.d - a, s.d ** 2 - b)
      if (!c && s.d < 0)
        return [
          'Uma raiz quadrada pode dar um número negativo?',
          cerca(s) + ' nunca é menor que zero. Ela pode dar ' + B + '?',
        ]
      return [
        'Eleve os dois lados ao quadrado. A raiz some e fica ' +
          A +
          ' = ' +
          (c ? (s.d ? '(' + B + ')²' : c === 1 ? 'x²' : c * c + 'x²') : s.d ** 2) +
          '.',
        c
          ? 'Ache o x em ' + q + ' = 0. Depois teste cada um na conta do começo.'
          : 'Ache o x e teste na conta do começo.',
      ]
    }
    case 25: {
      const [x, y, z] = s.roots
      return {
        pairs: [
          'São três pares. O primeiro é ' + par(x) + ' × ' + par(y) + '.',
          'Some ' + [x * y, x * z, y * z].map(par).join(' + ') + ', um número de cada par.',
        ],
        coefficient: [
          'Multiplique os dois primeiros parênteses. Depois, o terceiro.',
          'O número do x é a soma das raízes multiplicadas de duas em duas: ' +
            [x * y, x * z, y * z].map(par).join(' + ') +
            '.',
        ],
        product: [
          'Comece por ' + par(x) + ' × ' + par(y) + '. Quanto dá?',
          'Dá ' + neg(x * y) + '. Multiplique por ' + par(z) + '.',
        ],
        sum: [
          'Comece por ' + par(x) + ' + ' + par(y) + '. Quanto dá?',
          'Dá ' + neg(x + y) + '. Some ' + par(z) + '.',
        ],
        squares: [
          'Faça o quadrado de cada raiz antes de somar.',
          'Os quadrados são ' + juntar([x * x, y * y, z * z].map(neg)) + '. Some os três.',
        ],
      }[s.target]
    }
    case 26:
      return dicasDosPontos(s)
    case 27: {
      const T = raizes(1, b, c),
        E = algebra([1, 't²'], [b, 't'], [c, '']) + ' = 0',
        X = quadratica(1, s.innerLinear, 0)
      return [
        'Ache primeiro o t em ' + E + '.',
        T.length
          ? 't pode ser ' +
            ache(T) +
            '. ' +
            (T.length > 1
              ? 'Resolva ' + X + ' = ' + neg(T[0]) + ' e depois o outro.'
              : 'Agora resolva ' + X + ' = ' + neg(T[0]) + '.')
          : 'Não há número real que faça isso dar zero. Então existe algum x?',
      ]
    }
    case 28: {
      const n = s.position,
        A = s.start + (n - 1) * s.step
      return [
        'Quanto dá a regra A na posição ' +
          n +
          '? Comece em ' +
          s.start +
          ' e some ' +
          s.step +
          ', ' +
          (n - 1) +
          (n === 2 ? ' vez.' : ' vezes.'),
        'A dá ' + A + '. Some ' + [n - 1, n - 2, n - 3].map(par).join(' × ') + '.',
      ]
    }
    case 29: {
      const n = s.count,
        antes = sum(range(n - 1).map((k) => sumTerm(s, k + 1))),
        t = parcela(s.rule, n, s.factor)
      if (s.rule === 'telescoping')
        return n === 1
          ? ['Multiplique 1 por 2.', 'Agora divida 1 por esse número.']
          : [
              '1/(1 × 2) é 1 − 1/2, e 1/(2 × 3) é 1/2 − 1/3. O que se cancela na soma?',
              'Do começo sobra 1. Do fim sobra −1/' + (n + 1) + '. Quanto dá?',
            ]
      return n === 1
        ? ['Só há uma parcela.', 'Faça ' + t + '.']
        : [
            'Some primeiro as parcelas até ' + parcela(s.rule, n - 1, s.factor) + '.',
            'Até aí dá ' + antes + '. Falta somar ' + t + '.',
          ]
    }
    case 30: {
      const d = s.disks
      if (D.transfer)
        return d === 1
          ? [
              'O disco não pode pular a haste do meio.',
              'Leve o disco para a haste 2 e depois para a haste 3.',
            ]
          : [
              'O disco ' + d + ' precisa passar pela haste 2. Onde ficam os menores enquanto isso?',
              'Os menores atravessam a torre 3 vezes, com ' +
                (3 ** (d - 1) - 1) +
                ' movimentos em cada uma. O disco ' +
                d +
                ' anda duas vezes.',
            ]
      return d === 1
        ? ['Há um disco só, e nada em cima dele.', 'Leve o disco direto para a haste 3.']
        : [
            'Para mover o disco ' + d + ', onde precisam estar os menores?',
            'Os menores mudam de lugar duas vezes, com ' +
              (2 ** (d - 1) - 1) +
              (d === 2 ? ' movimento' : ' movimentos') +
              ' em cada uma. O disco ' +
              d +
              ' anda uma vez.',
          ]
    }
    case 31:
    case 32:
      return [
        'Divida ' + s.n + ' e ' + s.other + ' por ' + s.step + '. Que resto cada um deixa?',
        'Some ' + s.step + ' ao ' + s.n + '. O resto na divisão por ' + s.step + ' mudou?',
      ]
    case 33: {
      const r = s.n % s.modulus,
        v = range(s.exponent - 1).reduce((t) => (t * s.n) % s.modulus, 1)
      return s.exponent === 1
        ? ['Quantas vezes ' + s.modulus + ' cabe em ' + s.n + '?', 'O que sobra é o resto.']
        : [
            'Troque o ' +
              s.n +
              ' pelo resto dele: ' +
              s.n +
              ' dividido por ' +
              s.modulus +
              ' deixa ' +
              r +
              '.',
            s.n +
              alto(s.exponent - 1) +
              ' deixa resto ' +
              v +
              '. Multiplique por ' +
              r +
              ' e divida por ' +
              s.modulus +
              ' de novo.',
          ]
    }
    case 34: {
      const R = raizes(a, b, c),
        E = quadratica(a, b, c),
        lado = a > 0 ? 'maior' : 'menor',
        aceita = '≤≥'.includes(s.relation)
      if (!R.length)
        return [
          'A curva encosta no eixo deitado? Troque x por 0 e veja quanto dá.',
          'A conta é sempre ' + lado + ' que zero. Vale para todos os x ou para nenhum?',
        ]
      return R.length > 1
        ? [
            'Quais x fazem ' + E + ' dar zero? Esses são as pontas.',
            'As pontas são ' + juntar(R.map(neg)) + '. Teste um x entre elas e um x fora.',
          ]
        : [
            'Qual x faz ' + E + ' dar zero? É um só.',
            'Só em x = ' +
              neg(R[0]) +
              ' dá zero. Nos outros x a conta é ' +
              lado +
              ' que zero. O sinal ' +
              s.relation +
              (aceita ? ' aceita o zero.' : ' não aceita o zero.'),
          ]
    }
    case 35: {
      if (s.operation === 'compose') {
        const y = s.secondSlope * s.input + s.secondIntercept
        return [
          'Comece por dentro. Quanto dá g(' + neg(s.input) + ')?',
          Math.abs(y) > 8
            ? 'g dá ' + neg(y) + '. O f aceita só de −8 a 8.'
            : 'g dá ' + neg(y) + '. Agora faça f(' + neg(y) + ').',
        ]
      }
      if (!a)
        return [
          'f(x) dá sempre ' + neg(b) + '. Dá para saber de que x veio?',
          'Se não dá para voltar, escreva sem inversa.',
        ]
      return [
        'Que x faz ' + algebra([a, 'x'], [b, '']) + ' dar ' + neg(s.input) + '?',
        (b ? (b > 0 ? 'Tire ' : 'Some ') + Math.abs(b) + ' e depois divida' : 'Divida') +
          ' por ' +
          neg(a) +
          (b ? '.' : ': só isso desfaz f.'),
      ]
    }
    case 36: {
      const cheias = s.boxes * (s.quota - 1)
      return [
        'Ponha ' + (s.quota - 1) + ' em cada caixa. Quantas fichas são?',
        'São ' + cheias + ', e nenhuma caixa tem ' + s.quota + '. O que acontece com mais uma?',
      ]
    }
    case 37: {
      const n = s.positions.length,
        k = s.boxes,
        q = Math.floor(n / k)
      return [
        'Espalhe as fichas do jeito mais igual que der.',
        'Com ' + q + ' em cada caixa cabem ' + q * k + '. Onde entram as que faltam?',
      ]
    }
    case 38:
      if (s.minimum)
        return [
          'Ponha 1 ficha em cada caixa. Quantas sobram para dividir?',
          'Sobram ' +
            (s.balls - s.boxes) +
            ' fichas. De quantos jeitos elas entram nas ' +
            s.boxes +
            ' caixas?',
        ]
      return [
        'Ponha as ' +
          s.balls +
          ' na caixa A. Quantos jeitos há? E com ' +
          (s.balls - 1) +
          ' na caixa A?',
        'Com ' +
          s.balls +
          ' em A há 1 jeito, e com ' +
          (s.balls - 1) +
          ' há 2. Continue até A ficar vazia e some.',
      ]
    case 39: {
      const u = urna(s)
      if (D.transfer)
        return [
          'A mesma cor pode ser duas vermelhas ou duas azuis. Qual é a chance de cada uma?',
          'Duas vermelhas: ' + u.vermelhas + '. Duas azuis: ' + u.azuis + '. Some as duas chances.',
        ]
      return [
        'O contrário é não sair nenhuma vermelha. Qual é a chance de a primeira ser azul?',
        'Duas azuis: ' + u.azuis + '. Tire esse valor de 1.',
      ]
    }
    case 40: {
      const u = urna(s),
        preco = dec(s.ticketCents / 100)
      return [
        'Qual é a chance de saírem duas vermelhas? Faça ' + u.vermelhas + '.',
        D.transfer
          ? 'A chance é ' +
            u.chance +
            '. O prêmio vezes ' +
            u.chance +
            ' precisa dar ' +
            preco +
            '. Que prêmio é esse?'
          : 'A chance é ' +
            u.chance +
            '. Multiplique por ' +
            dec(s.prizeCents / 100) +
            ' e tire ' +
            preco +
            '.',
      ]
    }
    case 42:
      if (D.transfer)
        return [
          'Quem mente também diria “eu sempre falo a verdade”?',
          'A fala de Helena combina em todas as linhas. Em quais a de Júlio combina?',
        ]
      return [
        'Na linha marcada, Helena ' +
          (s.p ? 'fala a verdade' : 'mente') +
          '. Então a fala dela precisa ser ' +
          (s.p ? 'verdadeira.' : 'falsa.'),
        s.p
          ? 'Quem fala sempre a verdade diria “eu sempre minto”?'
          : 'Se ela mente sempre, “eu sempre minto” é verdade. Quem mente diria uma verdade?',
      ]
    case 53:
      if (D.transfer)
        return [
          'A frase toda só é falsa quando o começo é verdadeiro e o “não Q” do fim é falso.',
          '“Não Q” é falso quando Q é verdadeiro. Que valor de P deixa o começo verdadeiro?',
        ]
      return [
        'P → Q só é falsa quando P é verdadeiro e Q é falso.',
        'A frase toda só é falsa quando o começo é verdadeiro e o P do fim é falso.',
      ]
    case 54:
      if (D.transfer)
        return [
          'Se Helena fala a verdade, Júlio também fala. Nessa linha, “só um de nós mente” é verdade?',
          'Então Helena mente, e a fala dela é falsa. O que isso diz de Júlio?',
        ]
      return [
        'Na linha marcada, Júlio ' +
          (s.q ? 'fala a verdade' : 'mente') +
          '. A fala de Helena, “Júlio mente”, é verdadeira?',
        'Agora veja a de Júlio: “nós dois mentimos”. Ela combina com o que a linha diz dele?',
      ]
  }
  return D.hints
}
const pontas = (s) => [(-s.radius - s.b) / s.a, (s.radius - s.b) / s.a].sort((x, y) => x - y)
function dicasDoPolinomio(s) {
  const L = s.coefficients,
    x = s.input,
    first = L.findIndex((n) => n),
    top = L.findLastIndex((n) => n),
    r = -s.divisor[0] / s.divisor[1],
    P = polynomialText(L)
  if (s.target === 'value')
    return x
      ? [
          'Troque cada x por ' + par(x) + '.',
          'Faça primeiro as potências de ' + par(x) + '. Depois multiplique e some.',
        ]
      : ['Todo termo com x vira zero.', 'Com x = 0, sobra só o número sem x.']
  if (s.target === 'degree')
    return top < 0
      ? ['Sobrou algum x em P?', 'Sem nenhum termo, não há maior expoente. Escreva indefinido.']
      : [
          'Olhe os expoentes de x, um por um.',
          top > 1
            ? 'Um x sem expoente vale x¹. Qual expoente é o maior?'
            : 'Um x sem expoente vale x¹. Um número sem x vale x⁰.',
        ]
  if (s.target === 'coefficient-sum')
    return [
      'Os coeficientes são os números que multiplicam x, mais o número sem x.',
      'Aqui são ' +
        juntar(
          L.filter((n) => n)
            .reverse()
            .map(neg),
        ) +
        '. Some com os sinais.',
    ]
  if (s.target === 'candidates')
    return [
      'Em cima vai um divisor de ' +
        Math.abs(L[first] ?? 0) +
        '. Embaixo, um divisor de ' +
        Math.abs(L[top] ?? 0) +
        '.',
      'Cada um entra com mais e com menos.' +
        (first > 0 ? ' O zero também entra, porque todo termo tem x.' : ''),
    ]
  if (s.target === 'remainder' && !s.divisor[2])
    return [
      'Que x faz ' + polynomialText(s.divisor) + ' dar zero?',
      'É ' +
        emFracao(-s.divisor[0], s.divisor[1]) +
        '. Ponha esse x em ' +
        P +
        '. O resultado é o resto.',
    ]
  const t = (l) => {
      const k = l.findLastIndex((n) => n)
      return polynomialText(l.map((n, j) => (j === k ? n : 0)))
    },
    { q } = dividir(L, s.divisor)
  return [
    'Comece pelos maiores expoentes: ' + t(L) + ' dividido por ' + t(s.divisor) + '.',
    s.target === 'quotient'
      ? 'Continue até sobrar um grau menor que o do divisor. Depois troque x por ' + neg(x) + '.'
      : 'Tire o que já dividiu e repita. O resto tem grau menor que 2. Depois troque x por ' +
        neg(x) +
        '.',
  ]
}
function dicasDosPontos(s) {
  const fim =
    s.target === 'count' ? 'Quantos valores de x servem?' : 'Ache cada x e depois o y dele.'
  if (s.model === 'sum-product')
    return [
      'Se a soma é ' +
        neg(s.sum) +
        ', então y = ' +
        algebra([s.sum, ''], [-1, 'x']) +
        '. Troque o y no produto.',
      'Fica ' + quadratica(1, -s.sum, s.product) + ' = 0. ' + fim,
    ]
  const { slope: m, intercept: k, radius: r } = s,
    y = algebra([m, 'x'], [k, ''])
  return [
    'No círculo, troque y por ' + y + '.',
    'Fica ' + quadratica(1 + m * m, 2 * m * k, k * k - r * r) + ' = 0. ' + fim,
  ]
}
/** Intervalos escritos na resposta: [começo, fim, inclui o começo, inclui o fim]. Null se não dá para ler. */
function intervalos(texto, certas) {
  const v = texto.replaceAll('−', '-').replace(/\s/g, '').toLowerCase()
  if (['vazio', '∅', '{}'].includes(v)) return []
  if (['reais', 'todos', 'r', 'ℝ'].includes(v)) return [[-Infinity, Infinity, false, false]]
  const ponta = (t) => {
      if (['-∞', '-infinito'].includes(t)) return -Infinity
      if (['∞', '+∞', 'infinito', '+infinito'].includes(t)) return Infinity
      const x = number(t)
      return certas.find((c) => Math.abs(c - x) <= 0.001) ?? x
    },
    out = []
  for (const parte of v.split(/∪|u/)) {
    const m = /^([[\]])(.+);(.+)([[\]])$/.exec(parte)
    if (!m) return null
    const de = ponta(m[2]),
      ate = ponta(m[3])
    if (Number.isNaN(de) || Number.isNaN(ate) || de > ate) return null
    out.push([de, ate, m[1] === '[', m[4] === ']'])
  }
  return out
}
/** Acha um x em que a resposta e a conta discordam e mostra esse x. */
function erroNoIntervalo(conta, sinal, alvo, certas) {
  const list = intervalos(String(ans), certas)
  if (!list)
    return 'Escreva um intervalo, como ]1; 4[ ou [1; 4]. Se nenhum x servir, escreva vazio.'
  const dela = list.flatMap(([l, r]) => [l, r]).filter(Number.isFinite),
    torta = dela.find((x) =>
      certas.some((c) => x !== c && !Number.isInteger(c * 1000) && Math.abs(c - x) < 0.06),
    )
  if (torta !== undefined)
    return 'A ponta ' + neg(torta) + ' está quase certa. Use 3 casas decimais.'
  const tem = (x) =>
      list.some(([l, r, L, R]) => (x > l || (L && x === l)) && (x < r || (R && x === r))),
    valor = (x) => +conta(x).toFixed(6),
    serve = (x) =>
      ({
        '<': valor(x) < alvo,
        '≤': valor(x) <= alvo,
        '>': valor(x) > alvo,
        '≥': valor(x) >= alvo,
      })[sinal],
    todos = [...certas, ...range(31).map((k) => (k % 2 ? -(k + 1) / 2 : k / 2)), ...dela],
    ordem = [...todos].sort((x, y) => x - y),
    x = [...todos, ...ordem.slice(1).map((y, k) => (y + ordem[k]) / 2)].find(
      (y) => tem(y) !== serve(y),
    )
  if (x === undefined) return ''
  const v = neg(valor(x))
  return (
    'Sua resposta ' +
    (tem(x) ? 'inclui x = ' + neg(x) : 'deixa x = ' + neg(x) + ' de fora') +
    '. Nele a conta dá ' +
    v +
    ', e ' +
    v +
    ' ' +
    sinal +
    ' ' +
    alvo +
    (tem(x) ? ' é falso.' : ' é verdade.')
  )
}
/** Lista de valores de x: mostra o primeiro que não serve ou diz que falta outro. */
function erroNaLista(certas, erro) {
  const texto = String(ans).trim().toLowerCase()
  if (['nenhuma', 'nenhum'].includes(texto))
    return certas.length ? 'Há pelo menos um x que serve. Teste valores na conta.' : ''
  const vals = texto.split(';').map(number)
  if (vals.some((x) => !Number.isFinite(x)))
    return 'Escreva só os valores de x, separados por ponto e vírgula. Se não houver, escreva nenhuma.'
  const perto = (c, x) => Math.abs(c - x) < (Number.isInteger(c * 1000) ? 0.0011 : 0.06),
    ruim = vals.find((x) => !certas.some((c) => perto(c, x)))
  if (ruim !== undefined) return erro(ruim)
  if (vals.some((x) => !certas.some((c) => Math.abs(c - x) <= 0.001)))
    return 'O valor está quase certo. Use 3 casas decimais.'
  if (new Set(vals).size < vals.length) return 'Escreva cada valor uma vez só.'
  const faltam = certas.length - vals.length
  return faltam > 0
    ? (vals.length > 1 ? 'Esses valores servem. ' : neg(vals[0]) + ' serve. ') +
        (faltam > 1 ? 'Ainda faltam ' + faltam + '.' : 'Ainda falta um.')
    : ''
}
/** Põe cada x da resposta nos dois lados e mostra quanto dá. */
function enganoNaIgualdade(s, v) {
  return erroNaLista(v, (t) => {
    const { dentro, fora, raiz } = doisLados(s),
      d = dentro(t)
    if (raiz && d < 0)
      return (
        'Com x = ' +
        neg(t) +
        ', dentro da raiz fica ' +
        neg(d) +
        '. Essa raiz não existe nos reais.'
      )
    return (
      'Com x = ' +
      neg(t) +
      (raiz ? ', a raiz dá ' + neg(Math.sqrt(d)) : ', o módulo dá ' + neg(Math.abs(d))) +
      (D.i === 24 ? ', e o outro lado dá ' : ', e não ') +
      neg(fora(t)) +
      '.'
    )
  })
}
/** O engano nos laboratórios, com os números do quadro. Texto vazio: engano sem nome. */
function labMiss(s) {
  if (D.open) return ''
  const diga = (...pares) => pares.find(([sim]) => sim)?.[1] ?? '',
    x = number(cleanAnswer(ans)),
    v = labValue(s),
    texto = String(ans).trim().toLowerCase(),
    { a, b, c } = s
  // Resposta certa, só que arredondada: o valor exato não cabe em decimal.
  if (
    typeof v === 'number' &&
    x !== v &&
    Math.abs(x - v) < 0.006 &&
    Math.abs(v - +v.toFixed(6)) > 1e-9
  )
    return 'A conta está certa, só que arredondada. Escreva em fração.'
  if ([18, 30, 36, 37, 38].includes(D.i) && Number.isFinite(x) && !Number.isInteger(x))
    return 'Aqui a resposta é um número inteiro.'
  switch (D.i) {
    case 18: {
      const n = 4 ** s.tilingPower
      return diga(
        [x === n, 'Esse é o total de casas. Cada peça cobre 3.'],
        [x === n - 1, 'Essas são as casas cobertas. Cada peça cobre 3.'],
      )
    }
    case 19: {
      const A = s.sideA,
        B = s.sideB,
        k = s.scale
      return diga(
        [k > 1 && x === A * B, 'Essa é a área antes de aumentar.'],
        [x === A * B * k, 'Assim só um lado ficou ' + k + ' vezes maior. Os dois aumentam.'],
        [x === 2 * k * (A + B), 'Esse é o contorno. A área é um lado vezes o outro.'],
        [x === k * (A + B), 'Você somou os lados novos. A área é um lado vezes o outro.'],
      )
    }
    case 20: {
      const S1 = s.sum,
        P = s.product,
        l = s.left,
        r = s.right
      if (s.target === 'difference-squares')
        return diga(
          [
            x === (l - r) ** 2,
            'Você subtraiu antes de elevar. Aqui cada número é elevado sozinho.',
          ],
          [x === l * l + r * r, 'Você somou os quadrados. O sinal é de menos.'],
          [x === l - r, 'Falta multiplicar por ' + neg(l + r) + ', que é a soma dos dois.'],
          [x === l + r, 'Falta multiplicar por ' + neg(l - r) + ', que é a diferença dos dois.'],
          [x === r * r - l * l, 'Você trocou a ordem da subtração.'],
        )
      if (s.target === 'cubes')
        return diga(
          [x === S1 ** 3, 'Esse é (a + b)³. Ele tem 3ab(a + b) a mais.'],
          [x === S1 ** 3 - 3 * P, 'Falta multiplicar por a + b: o que sai é 3 × ab × (a + b).'],
          [x === S1 ** 3 + 3 * P * S1, 'Você somou 3ab(a + b). Essa parte precisa sair.'],
          [x === S1 * S1 - 2 * P, 'Esse é a² + b². A pergunta é dos cubos.'],
        )
      return s.target === 'squares'
        ? diga(
            [x === S1 * S1, 'Esse é (a + b)². Ele tem 2ab a mais.'],
            [x === S1 * S1 - P, 'Você tirou ab uma vez só. Em (a + b)² ele aparece duas.'],
            [x === S1 * S1 + 2 * P, 'Você somou 2ab. Essa parte precisa sair.'],
            [x === S1, 'Essa é a soma de a e b, sem os quadrados.'],
          )
        : diga(
            [x === S1 * S1, 'Esse é (a + b)². O sinal agora é de menos.'],
            [x === S1 * S1 - 2 * P, 'Esse é a² + b². Falta tirar mais 2ab.'],
            [x === S1 * S1 + 4 * P, 'Você somou 4ab. Essa parte precisa sair.'],
          )
    }
    case 21:
      if (s.target === 'minimum') {
        const m = Math.min(s.p, s.q),
          M = Math.max(s.p, s.q)
        return diga(
          [
            Number.isFinite(x) && x < v,
            'A soma nunca fica tão pequena. Com x = ' + neg(m) + ', ela dá ' + neg(M - m) + '.',
          ],
          [
            x > v,
            m === M
              ? 'Dá para conseguir menos. Ponha o x em ' + neg(m) + '.'
              : 'Dá para conseguir menos. Ponha o x entre ' + neg(m) + ' e ' + neg(M) + '.',
          ],
        )
      }
      if (s.target !== 'equation')
        return erroNoIntervalo(
          (t) => Math.abs(a * t + b),
          s.target === 'closed' ? '≤' : '<',
          s.radius,
          pontas(s),
        )
      return enganoNaIgualdade(s, v)
    case 22:
    case 24:
      return enganoNaIgualdade(s, v)
    case 23:
      return enganoDoPolinomio(s, x, v)
    case 25: {
      const [p, q, r] = s.roots,
        prod = p * q * r,
        soma = p + q + r,
        pares = [p * q, p * r, q * r]
      return {
        pairs: () =>
          diga(
            [x === soma, 'Essa é a soma das raízes. Aqui cada par é multiplicado antes.'],
            [x === prod, 'Esse é o produto das três. Aqui elas se multiplicam de duas em duas.'],
            [pares.some((y) => y && x === v - y), 'Falta um par. São três ao todo.'],
            [x === -v, 'Confira os sinais de cada produto.'],
          ),
        coefficient: () =>
          diga(
            [x === -v, 'O número está certo, mas o sinal está trocado.'],
            [x === -soma, 'Esse é o número do x². A pergunta é o do x.'],
            [x === -prod, 'Esse é o número sem x. A pergunta é o que multiplica o x.'],
            [x === 1, 'Esse é o número do x³. A pergunta é o do x.'],
            [
              pares.some((y) => y && x === v - y),
              'Falta uma multiplicação. O x aparece em três delas.',
            ],
          ),
        product: () =>
          diga(
            [x === soma, 'Você somou. A pergunta é o produto.'],
            [x === -v, 'Em ' + fatores(s) + ', a raiz tem o sinal contrário ao do parêntese.'],
          ),
        sum: () =>
          diga(
            [x === prod, 'Você multiplicou. A pergunta é a soma.'],
            [x === -v, 'Em ' + fatores(s) + ', a raiz tem o sinal contrário ao do parêntese.'],
            [x === sum([...new Set(s.roots)]), 'Uma raiz aparece duas vezes. Ela conta as duas.'],
          ),
        squares: () =>
          diga(
            [x === soma ** 2, 'Você somou antes de elevar. Eleve cada raiz sozinha.'],
            [x === soma, 'Essa é a soma sem os quadrados.'],
            [
              x === sum([...new Set(s.roots)].map((y) => y * y)),
              'Uma raiz aparece duas vezes. Ela conta as duas.',
            ],
          ),
      }[s.target]()
    }
    case 26:
      return enganoDosPontos(s, x, texto)
    case 27:
      return erroNaLista(v, (y) => {
        const T = raizes(1, b, c),
          t = y * y + s.innerLinear * y
        return T.some((n) => Math.abs(n - y) < 0.001)
          ? neg(y) + ' é um valor de t. Falta achar o x.'
          : 'Com x = ' +
              neg(y) +
              ', t dá ' +
              neg(t) +
              '. Aí ' +
              algebra([1, 't²'], [b, 't'], [c, '']) +
              ' dá ' +
              neg(t * t + b * t + c) +
              ', e não zero.'
      })
    case 28: {
      const n = s.position,
        A = s.start + (n - 1) * s.step,
        P = (n - 1) * (n - 2) * (n - 3)
      return diga(
        [
          P && x === A,
          'Esse é o valor de A. Falta somar ' + [n - 1, n - 2, n - 3].join(' × ') + '.',
        ],
        [P && x === P, 'Essa é só a parte a mais. Falta somar o valor de A.'],
        [
          x === v + s.step,
          'Até a posição ' +
            n +
            ', o ' +
            s.step +
            ' entrou ' +
            (n - 1) +
            ' vezes, e não ' +
            n +
            '.',
        ],
        [
          P && x === s.start + P,
          'Falta contar os ' + (n - 1) + ' aumentos de ' + s.step + ' da regra A.',
        ],
      )
    }
    case 29: {
      const n = s.count,
        t = (k) => sumTerm(s, k),
        ate = (k) => sum(range(k).map((j) => t(j + 1))),
        igual = (y) => Math.abs(x - y) < 1e-9
      return diga(
        [n > 1 && igual(t(n)), 'Essa é só a última parcela. Some todas.'],
        [
          n > 1 && igual(ate(n - 1)),
          'Falta a última parcela: ' + parcela(s.rule, n, s.factor) + '.',
        ],
        [igual(ate(n + 1)), 'Você somou uma parcela a mais.'],
        [
          s.rule === 'squares' && n > 1 && x === ((n * (n + 1)) / 2) ** 2,
          'Você somou antes de elevar. Cada número é elevado sozinho.',
        ],
        [
          s.rule === 'squares' && n > 1 && x === n * (n + 1),
          '4² é 4 × 4, e não 4 × 2. Confira cada quadrado.',
        ],
      )
    }
    case 30: {
      const d = s.disks
      return diga(
        [
          D.transfer && x === 2 ** d - 1,
          'Essa é a conta da regra antiga. Aqui o disco não pula a haste do meio.',
        ],
        [x === v + 1, 'Falta tirar 1: são ' + (v + 1) + ' menos 1.'],
        [
          x > v,
          x === s.moves.length
            ? 'Você usou ' + x + ' movimentos no quadro. Dá para fazer com menos.'
            : 'Dá para fazer com menos movimentos.',
        ],
        [
          x > 0 && x < v,
          'Com ' +
            x +
            (D.transfer
              ? ' não dá. O disco ' + d + ' anda duas vezes. E os menores?'
              : ' não dá. Conte os movimentos dos menores antes e depois do disco ' + d + '.'),
        ],
      )
    }
    case 31:
    case 32: {
      const r = s.n % s.step,
        o = s.other % s.step
      return texto === 'sim'
        ? 'Você disse sim. Na divisão por ' +
            s.step +
            ', o ' +
            s.n +
            ' deixa resto ' +
            r +
            ' e o ' +
            s.other +
            ' deixa resto ' +
            o +
            '. Somar ' +
            s.step +
            ' muda esse resto?'
        : 'Você disse não. Os dois deixam o mesmo resto na divisão por ' +
            s.step +
            '. Conte os passos.'
    }
    case 33: {
      const r = s.n % s.modulus,
        antes = range(s.exponent - 1).reduce((t) => (t * s.n) % s.modulus, 1),
        e = s.exponent
      return diga(
        [
          e > 1 && x === (s.n * e) % s.modulus && x !== v,
          'Você multiplicou por ' +
            e +
            '. O expoente diz quantas vezes o ' +
            s.n +
            ' se multiplica.',
        ],
        [
          e > 1 && x === antes,
          'Esse é o resto de ' + s.n + alto(e - 1) + '. Falta multiplicar mais uma vez.',
        ],
        [e > 1 && x === r, 'Esse é o resto de ' + s.n + '. Falta fazer a potência.'],
        [
          e > 1 && x === r * antes,
          'Falta dividir ' + x + ' por ' + s.modulus + ' e pegar o resto.',
        ],
        [x === s.n ** e, 'Esse é o valor da potência. A pergunta é o resto.'],
        [x >= s.modulus, 'O resto é sempre menor que ' + s.modulus + '.'],
        [x < 0, 'Aqui o resto nunca é negativo.'],
      )
    }
    case 34:
      return erroNoIntervalo((t) => a * t * t + b * t + c, s.relation, 0, raizes(a, b, c))
    case 35:
      return enganoDaFuncao(s, x, v, texto)
    case 36:
      return diga(
        [
          x === v - 1,
          'Com ' + x + ', todas as caixas ainda podem ficar com ' + (s.quota - 1) + '.',
        ],
        [x === s.boxes * s.quota, 'Com ' + x + ' garante, mas com menos também.'],
        [x > v, 'Com ' + x + ' garante, mas com menos também.'],
        [x > 0 && x < v, 'Com ' + x + ', dá para deixar todas com menos de ' + s.quota + '.'],
      )
    case 37: {
      const n = s.positions.length,
        k = s.boxes,
        cheia = Math.max(...range(k).map((j) => s.positions.filter((y) => y === j).length))
      return diga(
        [
          x === v && cheia > v,
          'A resposta está certa. No quadro, espalhe as fichas até a mais cheia ter ' + v + '.',
        ],
        [x === n, 'Assim todas ficariam numa caixa só. Dá para espalhar.'],
        [
          x > 0 && x < v,
          'Com ' + x + ' em cada caixa cabem só ' + x * k + '. São ' + n + ' fichas.',
        ],
        [x > v, 'Dá para deixar a mais cheia com menos. Espalhe mais.'],
      )
    }
    case 38: {
      const n = s.balls,
        k = s.boxes
      return diga(
        [
          x === v && s.selected.length,
          'A resposta está certa. Você marcou ' +
            s.selected.length +
            ' de ' +
            v +
            ' divisões. Marque todas ou limpe as marcas.',
        ],
        [x === k ** n, 'Assim cada ficha seria diferente das outras. Elas são iguais.'],
        s.minimum
          ? [
              x === countCases({ balls: n, boxes: k, minimum: 0 }).length,
              'Você contou também as divisões com caixa vazia. Aqui nenhuma pode ficar vazia.',
            ]
          : [
              x === ((n - 1) * (n - 2)) / 2,
              'Você deixou de fora as divisões com caixa vazia. Elas contam.',
            ],
        [x === n * k, 'Multiplicar não conta as divisões. Fixe a caixa A e veja o que sobra.'],
        [
          x === s.selected.length && x > 0 && x < v,
          'Você marcou ' + x + '. Ainda há outras no quadro.',
        ],
      )
    }
    case 39: {
      const u = urna(s),
        o = urna({ ...s, replacement: !s.replacement }),
        igual = (y) => Math.abs(x - y) < 0.005
      if (texto.includes('%') || Math.abs(x - 100 * v) < 0.6)
        return 'Esse valor está em porcentagem. Escreva de 0 a 1, ou em fração.'
      const volta = s.replacement
        ? 'A primeira ficha volta. Na segunda vez há ' + u.n + ' fichas de novo.'
        : 'A primeira ficha não volta. Na segunda vez há ' + u.m + ' fichas.'
      if (D.transfer)
        return diga(
          [x > 1, 'Uma chance nunca passa de 1.'],
          [igual(v), ''],
          [igual(u.duas), 'Essa é a chance de duas vermelhas. Falta somar a de duas azuis.'],
          [igual(u.nenhuma), 'Essa é a chance de duas azuis. Falta somar a de duas vermelhas.'],
          [igual(1 - v), 'Essa é a chance de saírem duas cores diferentes.'],
          [
            igual(1 - u.nenhuma),
            'Essa é a chance de pelo menos uma vermelha. Aqui as duas têm a mesma cor.',
          ],
          [
            igual(u.duas * u.nenhuma),
            'Os dois casos não acontecem juntos. Some as chances em vez de multiplicar.',
          ],
          [igual(o.duas + o.nenhuma), volta],
        )
      return diga(
        [x > 1, 'Uma chance nunca passa de 1.'],
        [igual(v), ''],
        [igual(u.nenhuma), 'Essa é a chance de não sair nenhuma vermelha. Tire esse valor de 1.'],
        [igual(u.duas), 'Essa é a chance de saírem duas vermelhas. Uma só também serve.'],
        [igual(u.um), 'Essa é a chance em uma retirada. São duas.'],
        [igual(v - u.duas), 'Falta o caso em que as duas são vermelhas.'],
        [igual(2 * u.um), 'Somar conta duas vezes o caso em que as duas são vermelhas.'],
        [igual(1 - o.nenhuma), volta],
      )
    }
    case 40: {
      const u = urna(s),
        o = urna({ ...s, replacement: !s.replacement }),
        premio = s.prizeCents / 100,
        preco = s.ticketCents / 100,
        igual = (y) => Math.abs(x - y) < 0.005
      if (D.transfer)
        return diga(
          [igual(v), ''],
          [
            igual(preco),
            'Com esse prêmio, quem ganha só recebe o preço de volta. E as rodadas em que se perde?',
          ],
          [igual(preco / u.um), 'Você usou a chance de uma vermelha. São precisas duas.'],
          [igual(v - preco), 'Falta contar o preço da rodada premiada, que também foi pago.'],
          [
            igual(preco * u.duas),
            'O prêmio vezes a chance precisa dar o preço. Você multiplicou o preço.',
          ],
          [
            igual(preco / o.duas),
            s.replacement
              ? 'A primeira ficha volta. Na segunda vez há ' + u.n + ' fichas de novo.'
              : 'A primeira ficha não volta. Na segunda vez há ' + u.m + ' fichas.',
          ],
          [x < v, 'Com esse prêmio, a média fica abaixo de zero: quem joga perde.'],
          [x > v, 'Com esse prêmio, a média fica acima de zero: quem joga ganha.'],
        )
      return diga(
        [igual(v), ''],
        [igual(u.duas * premio), 'Falta tirar o preço da rodada, que é pago sempre.'],
        [
          igual(premio - preco),
          'Isso é o que se ganha quando saem duas vermelhas. Nem toda rodada é assim.',
        ],
        [
          igual(u.duas * (premio - preco)),
          'O preço é pago em toda rodada, e não só quando se ganha.',
        ],
        [igual(u.duas), 'Essa é a chance de ganhar. Falta multiplicar pelo prêmio.'],
        [igual(-v), 'Confira o sinal: o prêmio médio entra, e o preço sai.'],
        [
          igual(o.duas * premio - preco),
          s.replacement
            ? 'A primeira ficha volta. Na segunda vez há ' + u.n + ' fichas de novo.'
            : 'A primeira ficha não volta. Na segunda vez há ' + u.m + ' fichas.',
        ],
        [igual(u.um * premio - preco), 'Você usou a chance de uma vermelha. São precisas duas.'],
      )
    }
    case 42:
    case 54: {
      if (D.transfer && D.i === 42)
        return diga(
          [
            x === 0,
            'Quem fala a verdade pode dizer “eu sempre falo a verdade”. Procure uma linha que combina.',
          ],
          [x === 1, 'Há mais de uma linha que combina. Confira as outras.'],
          [x === 3, 'Uma dessas linhas não serve. Confira a fala de Júlio em cada uma.'],
          [x === 4, 'A fala de Júlio não combina em todas as linhas. Confira uma por uma.'],
          [x > 4, 'São só 4 linhas no quadro.'],
        )
      if (D.transfer)
        return texto === 'ninguém'
          ? 'Na linha marcada há F, e F quer dizer que a pessoa mente.'
          : 'A linha marcada tem F para Helena e F para Júlio.'
      if (texto === 'falso')
        return 'Confira as duas falas: cada uma dá o que a linha diz de quem falou.'
      const [quem, dito, fala, da] = falas(s).find(([, q, , r]) => q !== r) || falas(s)[0]
      return (
        'A linha diz que ' +
        quem +
        (dito ? ' fala a verdade' : ' mente') +
        '. Mas “' +
        fala +
        '”, nessa linha, é ' +
        (da ? 'verdade.' : 'falso.')
      )
    }
    case 53:
      return texto === 'verdadeiro'
        ? D.transfer
          ? 'Nesta linha, (P ou Q) e P é verdadeiro, e o “não Q” do fim é falso. Verdadeiro → falso dá o quê?'
          : 'Nesta linha, (P → Q) e Q é verdadeiro, e o P do fim é falso. Verdadeiro → falso dá o quê?'
        : ''
  }
  return ''
}
function enganoDoPolinomio(s, x, v) {
  const L = s.coefficients,
    P = (t) => valorEm(L, t),
    r = -s.divisor[0] / s.divisor[1],
    diga = (...pares) => pares.find(([sim]) => sim)?.[1] ?? ''
  if (s.target === 'candidates')
    return erroNaLista(v, (y) =>
      y
        ? neg(y) +
          ' não entra. O número de cima precisa dividir ' +
          Math.abs(L[L.findIndex((n) => n)]) +
          ', e o de baixo, ' +
          Math.abs(L[L.findLastIndex((n) => n)]) +
          '.'
        : 'O zero só entra quando todo termo tem x.',
    )
  return {
    value: () =>
      diga(
        [s.input && x === P(-s.input), 'Você usou x = ' + neg(-s.input) + '. Confira o sinal.'],
        [
          s.input && x === L[0],
          'Esse é o número sem x. Falta trocar os outros x por ' + neg(s.input) + '.',
        ],
        [x === s.input, 'Esse é o x. Falta fazer a conta com ele.'],
        [x === P(1), 'Você usou x = 1. O x do quadro é ' + neg(s.input) + '.'],
      ),
    degree: () =>
      diga(
        [x === L.filter((n) => n).length, 'Você contou os termos. A pergunta é o maior expoente.'],
        [x === 5, 'O número do x⁵ é zero. Ele não aparece.'],
        [x === L[v], 'Esse é o número que multiplica. A pergunta é o expoente.'],
      ),
    'coefficient-sum': () =>
      diga(
        [x === sum(L.map(Math.abs)), 'Você somou sem os sinais de menos.'],
        [x === sum(L) - L[0], 'Falta o número sem x.'],
        [x === P(s.input), 'Essa é a conta com x = ' + neg(s.input) + '. Some só os coeficientes.'],
      ),
    remainder: () =>
      s.divisor[2]
        ? diga([x === P(s.input), 'Esse é o valor de P. A pergunta é o resto da divisão.'])
        : diga(
            [
              s.divisor[0] && x === P(-r),
              'Você usou x = ' +
                emFracao(s.divisor[0], s.divisor[1]) +
                '. Que x faz ' +
                polynomialText(s.divisor) +
                ' dar zero?',
            ],
            [
              x === L[0],
              'Esse é o número sem x. Falta trocar o x por ' +
                emFracao(-s.divisor[0], s.divisor[1]) +
                '.',
            ],
            [x === r, 'Esse é o x que zera o divisor. Ponha ele em ' + polynomialText(L) + '.'],
          ),
    quotient: () =>
      diga(
        [x === P(s.input), 'Esse é o valor de P. Falta dividir.'],
        [
          x === valorEm(dividir(L, s.divisor).r, s.input),
          'Esse é o resto. A pergunta é o quociente.',
        ],
      ),
  }[s.target]()
}
function enganoDosPontos(s, x, texto) {
  const P = pontos(s),
    sp = s.model === 'sum-product',
    diga = (...pares) => pares.find(([sim]) => sim)?.[1] ?? '',
    reta = (t) => s.slope * t + s.intercept
  if (s.target === 'count')
    return diga(
      [
        x > 2,
        sp
          ? 'A conta do x tem no máximo duas raízes.'
          : 'Uma reta corta um círculo em dois pontos, no máximo.',
      ],
      [
        !P.length,
        sp
          ? 'Com soma ' + neg(s.sum) + ', o maior produto possível é ' + neg(s.sum ** 2 / 4) + '.'
          : 'A reta fica a mais de ' + s.radius + ' do centro. Ela encosta no círculo?',
      ],
      [x === 0, 'Há pelo menos um. Tente achar o x.'],
      [
        P.length === 2,
        sp
          ? 'Trocar x por y dá outro par. Os dois contam.'
          : 'A reta entra no círculo por um ponto e sai por outro.',
      ],
      [
        P.length === 1,
        sp
          ? 'Aqui x e y são iguais. Trocar os dois dá o mesmo par.'
          : 'A reta só encosta no círculo.',
      ],
    )
  if (texto === 'nenhuma') return P.length ? 'Há pelo menos um. Tente achar o x.' : ''
  const lidos = texto.split('|').map((t) =>
    t
      .trim()
      .replace(/^\(|\)$/g, '')
      .split(';')
      .map(number),
  )
  if (lidos.some((p) => p.length !== 2 || p.some((n) => !Number.isFinite(n))))
    return 'Escreva x; y. Separe um par do outro com |, como em 2; 3 | 3; 2.'
  for (const [X, Y] of lidos) {
    const perto = P.some((p) => Math.abs(p.x - X) < 0.06 && Math.abs(p.y - Y) < 0.06)
    if (perto) continue
    if (sp)
      return Math.abs(X + Y - s.sum) > 0.01
        ? neg(X) + ' + ' + par(Y) + ' dá ' + neg(X + Y) + ', e não ' + neg(s.sum) + '.'
        : neg(X) + ' × ' + par(Y) + ' dá ' + neg(X * Y) + ', e não ' + neg(s.product) + '.'
    return Math.abs(reta(X) - Y) > 0.01
      ? 'Com x = ' + neg(X) + ', a reta dá y = ' + neg(reta(X)) + ', e não ' + neg(Y) + '.'
      : 'Em (' +
          neg(X) +
          '; ' +
          neg(Y) +
          '), x² + y² dá ' +
          neg(X * X + Y * Y) +
          ', e não ' +
          s.radius ** 2 +
          '.'
  }
  return lidos.length < P.length
    ? 'Esse par serve. Ainda falta outro.'
    : 'Os pares estão quase certos. Use 3 casas decimais e escreva cada par uma vez.'
}
function enganoDaFuncao(s, x, v, texto) {
  const f = (t) => s.a * t + s.b,
    g = (t) => s.secondSlope * t + s.secondIntercept,
    t = s.input,
    diga = (...pares) => pares.find(([sim]) => sim)?.[1] ?? ''
  if (s.operation === 'compose') {
    const y = g(t)
    if (v === 'fora do domínio')
      return 'g(' + neg(t) + ') dá ' + neg(y) + '. O f aceita só de −8 a 8.'
    if (['fora do domínio', 'fora do dominio'].includes(texto))
      return 'g(' + neg(t) + ') dá ' + neg(y) + ', que está entre −8 e 8. Dá para continuar.'
    return diga(
      [texto === 'sem inversa', 'A pergunta não é a inversa. Faça g e depois f.'],
      [x === g(f(t)), 'Você fez f primeiro. Comece pelo g, que está dentro.'],
      [x === y, 'Esse é g(' + neg(t) + '). Falta passar por f.'],
      [x === f(t), 'Esse é f(' + neg(t) + '). Comece pelo g, que está dentro.'],
      [x === f(t) * y, 'Você multiplicou os dois resultados. O que sai de g entra em f.'],
      [x === f(t) + y, 'Você somou os dois resultados. O que sai de g entra em f.'],
    )
  }
  if (v === 'sem inversa')
    return 'f(x) dá sempre ' + neg(s.b) + '. Não dá para saber de que x veio.'
  if (v === 'fora do domínio')
    return (
      'O x que faz f dar ' + neg(t) + ' é ' + neg((t - s.b) / s.a) + '. O f aceita só de −8 a 8.'
    )
  return diga(
    [
      ['fora do domínio', 'fora do dominio', 'sem inversa'].includes(texto),
      'Existe um x entre −8 e 8 que faz f dar ' + neg(t) + '.',
    ],
    [x === f(t), 'Você fez f(' + neg(t) + '). A inversa faz o caminho de volta.'],
    [Math.abs(x - 1 / f(t)) < 0.005, 'A inversa não é 1 dividido por f. Ela desfaz a conta.'],
    [
      s.b && x === (t + s.b) / s.a,
      'Para desfazer ' + sig(s.b).trim() + ', faça a conta contrária.',
    ],
    [s.b && x === t / s.a - s.b, 'Você dividiu antes. Desfaça primeiro a última conta de f.'],
    [s.b && x === t - s.b, 'Falta dividir por ' + neg(s.a) + '.'],
  )
}
/** A linha acima do campo: como escrever a resposta. */
function labForm(s) {
  const lista = 'Separe com ; ou escreva nenhuma.',
    intervalo = 'Escreva o intervalo, reais ou vazio.'
  return (
    {
      21: { equation: lista, minimum: 'Sua resposta' }[s.target] ?? intervalo,
      22: lista,
      23:
        { candidates: 'Separe com ;' }[s.target] ??
        (s.target === 'degree' && !s.coefficients.some((n) => n)
          ? 'Se não houver, escreva indefinido.'
          : 'Sua resposta'),
      24: lista,
      26: s.target === 'pairs' ? 'Escreva x; y | x; y ou nenhuma.' : 'Sua resposta',
      27: lista,
      34: intervalo,
      35: 'Número, sem inversa ou fora do domínio.',
      39: 'Fração ou decimal de 0 a 1',
      40: D.transfer ? 'Em reais' : 'Em reais. Perda leva o sinal −',
    }[D.i] ?? (options.length ? 'Escolha sua resposta.' : 'Sua resposta')
  )
}
/** O exemplo dentro do campo. Precisa caber no campo do tablet. */
function labExample(s) {
  const lista = 'Ex. −1; 4'
  return (
    {
      21: { equation: lista, minimum: '' }[s.target] ?? 'Ex. ]−1; 4[',
      22: lista,
      23: s.target === 'candidates' ? lista : '',
      24: lista,
      26: s.target === 'pairs' ? 'Ex. 2; 3 | 3; 2' : '',
      27: lista,
      34: 'Ex. ]−1; 4[',
      39: 'Ex. 3/8',
      40: 'Ex. 1,25',
    }[D.i] || 'Sua resposta'
  )
}
function guidance() {
  return D.lab ? labHints(S) : D.hints
}
/** O recado próprio do engano. Vazio: vale o recado do gabarito. */
function responseTip() {
  if (D.lab) return labMiss(S)
  const x = number(cleanAnswer(ans))
  if (D.unit === '%' && x > 0 && x < 1)
    return 'Você escreveu a chance entre 0 e 1. Como ela fica em porcentagem?'
  if (D.format === 'Denominador' && String(ans).includes('/'))
    return 'A pergunta pede só o número de baixo da fração. Simplifique e escreva esse número.'
  return ''
}
function responseLabel() {
  if (D.lab) return labForm(S)
  if (D.unit === '%') return 'Porcentagem (%)'
  return D.label
}
function inputSetup() {
  const n = get('num')
  if (!n) return
  if (D.lab) n.placeholder = labExample(S)
  if ([21, 34].includes(D.i))
    n.insertAdjacentHTML(
      'afterend',
      flex(['[', ']', ';', '−', '∞', '∪'].map((x) => btn(x, "insertSymbol('" + x + "')")).join('')),
    )
}
function desk() {
  if (D.quadro) return quadros[D.quadro](lidos())
  const { i, j } = D
  if (D.order) return orderTool()
  const added = revised(i, j)
  if (added != null) return added
  if (i === 149) return workshop(j)
  if (D.lab) return laboratory(i)
  if (i >= 10 && i <= 15) return project(i, j)
  return i < 18 ? classic(i, j) : argument(i)
}
function tileBoard() {
  const s = S,
    n = 2 ** s.tilingPower,
    tiles = tileDeficientBoard(s.tilingPower, { x: s.missingColumn, y: s.missingRow }),
    k = s.tilingStep
  if (k < tiles.length) ready = 'Cubra o tabuleiro inteiro. Depois diga quantas peças você usou.'
  const vals = Array(n * n).fill(-1)
  tiles.slice(0, k).forEach((tile, v) => {
    tile.forEach((p) => {
      vals[p.y * n + p.x] = v
    })
  })
  return tool(
    'Toque para mudar a casa marcada',
    '<div class="tileBoard" style="--side:' +
      n +
      '">' +
      vals
        .map((v, t) => {
          const x = t % n,
            y = Math.floor(t / n),
            missing = x === s.missingColumn && y === s.missingRow
          return btn(
            missing ? '×' : v < 0 ? '' : v + 1,
            'edit({missingColumn:' + x + ',missingRow:' + y + ',tilingStep:0})',
            false,
            'aria-label="Linha ' +
              (y + 1) +
              ', coluna ' +
              (x + 1) +
              '" style="background:' +
              (missing ? '#212c4d' : v < 0 ? 'white' : 'hsl(' + ((v * 137) % 360) + ' 68% 80%)') +
              ';color:' +
              (missing ? 'white' : '#172345') +
              '"',
          )
        })
        .join('') +
      '</div>' +
      noteV(k + (k === 1 ? ' peça colocada' : ' peças colocadas')),
    ...[1, 2, 3].map((m) =>
      btn(
        2 ** m + ' × ' + 2 ** m,
        'edit({tilingPower:' + m + ',tilingStep:0,missingRow:0,missingColumn:0})',
        m === s.tilingPower,
      ),
    ),
    btn('Retirar', 'edit({tilingStep:S.tilingStep-1})', false, k ? '' : 'disabled'),
    btn(
      '+ Peça L',
      'edit({tilingStep:S.tilingStep+1})',
      false,
      k === tiles.length ? 'disabled' : '',
    ),
  )
}
function moveH(j) {
  if (S.from == null || S.from === j) return edit({ from: S.from === j ? null : j })
  if (D.transfer && Math.abs(j - S.from) > 1)
    return msg('Agora o disco só pode ir para a haste do lado.')
  const moves = [...S.moves, { from: S.from, to: j }]
  try {
    hanoiTowers({ ...S, moves })
  } catch {
    return msg('Mova só o disco do topo. Um disco maior não pode ficar sobre um menor.')
  }
  edit({ moves, from: null })
}
function tower() {
  const towers = hanoiTowers(S)
  if (towers[2].length !== S.disks)
    ready = 'Leve a torre inteira para a haste 3. Depois diga o número mínimo de movimentos.'
  return tool(
    'Escolha a origem e depois o destino',
    '<div class="towers">' +
      towers
        .map((t, j) =>
          btn(
            '<span>' +
              t
                .map(
                  (n) =>
                    '<i style="width:' +
                    (24 + 11 * n) +
                    '%;background:hsl(' +
                    (n * 47 + 132) +
                    ' 57% 42%)">' +
                    n +
                    '</i>',
                )
                .join('') +
              '</span>Haste ' +
              (j + 1),
            'moveH(' + j + ')',
            S.from === j,
          ),
        )
        .join('') +
      '</div>' +
      noteV(
        S.moves.length +
          (S.moves.length === 1 ? ' movimento' : ' movimentos') +
          (towers[2].length === S.disks ? ' · torre transferida' : ''),
      ),
    btn(
      '− Disco',
      'edit({disks:S.disks-1,moves:[],from:null})',
      false,
      S.disks <= 1 ? 'disabled' : '',
    ),
    btn(
      '+ Disco',
      'edit({disks:S.disks+1,moves:[],from:null})',
      false,
      S.disks >= (D.transfer ? 4 : 6) ? 'disabled' : '',
    ),
    btn(
      'Desfazer',
      'edit({moves:S.moves.slice(0,-1),from:null})',
      false,
      S.moves.length ? '' : 'disabled',
    ),
  )
}
function proof() {
  const p = D.scene,
    cards = p.givenSteps || p.cards,
    seq = S.steps
  const ix = range(cards.length)
  if (!p.givenSteps) {
    let seed = 233 + id * 137
    for (let n = ix.length - 1; n > 0; n--) {
      seed = (seed * 16807) % 2147483647
      const r = seed % (n + 1)
      ;[ix[n], ix[r]] = [ix[r], ix[n]]
    }
    if (ix.every((x, i) => i === x)) ix.push(ix.shift())
    if (review || win) ix.splice(0, ix.length, ...seq, ...ix.filter((k) => !seq.includes(k)))
  }
  return tool(
    p.givenSteps ? 'Marque a primeira linha errada' : 'Toque para pôr as ideias em ordem',
    vmGrid(
      1,
      ix.map((k) =>
        btn(
          (!p.givenSteps && seq.includes(k) ? seq.indexOf(k) + 1 + ' · ' : '') + esc(cards[k]),
          p.givenSteps ? 'edit({steps:[' + k + ']})' : "mark('steps'," + k + ')',
          seq.includes(k),
        ),
      ),
      'steps',
    ) +
      noteV(esc(p.examples[S.example - 1])) +
      proofCheck(p, seq),
    knob('example', 'Exemplo', 2, 1, 7),
  )
}
function editArray(key, k, v) {
  const a = S[key].slice()
  a[k] = v
  edit({ [key]: a })
}
function arrayFields(k, labels, min, max) {
  return S[k]
    .map(
      (v, j) =>
        '<label class="field">' +
        labels[j] +
        '<input type="number" value="' +
        v +
        '" min="' +
        min +
        '" max="' +
        max +
        '" onchange="if(this.value&&this.validity.valid)editArray(\'' +
        k +
        "'," +
        j +
        ',+this.value);else this.value=' +
        v +
        '"></label>',
    )
    .join('')
}
function balls(n, m) {
  const a = S.bins || Array(n).fill(0)
  return tool(
    'Distribua as fichas · toque para adicionar',
    vmGrid(
      n,
      a.map((x, j) =>
        btn(
          (n === 12 ? j + 1 + 'º mês' : letters[j]) + '<br><strong>' + x + '</strong>',
          'dropBall(' + j + ',' + n + ')',
          x >= m,
        ),
      ),
      n === 12 ? 'twelve' : '',
    ) + noteV('Total ' + sum(a) + '　Maior ocupação ' + Math.max(...a)),
    btn(
      'Distribuir uma por vez',
      'edit({bins:Array(' +
        n +
        ').fill(' +
        Math.floor(sum(a) / n) +
        ').map((v,j)=>v+(j<' +
        (sum(a) % n) +
        '?1:0))})',
    ),
    btn('Limpar', 'edit({bins:null})'),
  )
}
function dropBall(j, n) {
  const a = S.bins || Array(n).fill(0)
  a[j]++
  edit({ bins: a })
}
function sampleBag() {
  let { red: r, blue: b, replacement: rep } = S,
    n = r + b,
    total = S.sample?.total || 0,
    hit = S.sample?.hit || 0
  for (let t = 0; t < 50; t++) {
    const first = Math.random() * n < r,
      second = Math.random() * (rep ? n : n - 1) < r - (!rep && first ? 1 : 0)
    if (D.i === 40 ? first && second : D.transfer ? first === second : first || second) hit++
  }
  edit({ sample: { total: total + 50, hit } })
}
function tileDeficientBoard(power, missing) {
  if (!Number.isInteger(power) || power < 1 || power > 3)
    throw new Error('Use potências de 1 a 3 nesta montagem.')
  const size = 2 ** power
  if (
    !Number.isInteger(missing.x) ||
    !Number.isInteger(missing.y) ||
    missing.x < 0 ||
    missing.y < 0 ||
    missing.x >= size ||
    missing.y >= size
  )
    throw new Error('A casa removida precisa pertencer ao tabuleiro.')
  const tiles = []
  function cover(x, y, width, hole) {
    if (width === 1) return
    const half = width / 2
    const quadrant = (hole.y >= y + half ? 2 : 0) + (hole.x >= x + half ? 1 : 0)
    const centers = [
      { x: x + half - 1, y: y + half - 1 },
      { x: x + half, y: y + half - 1 },
      { x: x + half - 1, y: y + half },
      { x: x + half, y: y + half },
    ]
    tiles.push(centers.filter((_, index) => index !== quadrant))
    centers.forEach((center, index) => {
      cover(
        x + (index % 2) * half,
        y + Math.floor(index / 2) * half,
        half,
        index === quadrant ? hole : center,
      )
    })
  }
  cover(0, 0, size, missing)
  return tiles
}

function hanoiTowers(state) {
  const towers = [Array.from({ length: state.disks }, (_, i) => state.disks - i), [], []]
  for (const move of state.moves) {
    const source = towers[move.from],
      target = towers[move.to]
    if (!source || !target || move.from === move.to)
      throw new Error('Escolha duas hastes diferentes.')
    const disk = source.at(-1),
      top = target.at(-1)
    if (disk === undefined) throw new Error('A haste de partida está vazia.')
    if (top !== undefined && top < disk)
      throw new Error('Um disco maior não pode ficar sobre um menor.')
    source.pop()
    target.push(disk)
  }
  return towers
}

function sumTerm(state, n) {
  if (state.rule === 'squares') return n * n
  if (state.rule === 'products') return n * (n + 1)
  if (state.rule === 'odds') return 2 * n - 1
  if (state.rule === 'telescoping') return 1 / (n * (n + 1))
  return state.factor * n
}

function polynomialText(coefficients) {
  return algebra(
    ...coefficients.map((n, k) => [n, ['', 'x', 'x²', 'x³', 'x⁴', 'x⁵', 'x⁶'][k]]).reverse(),
  )
}

function sequenceTerm(s, n, alternative = false) {
  const linear = s.start + (n - 1) * s.step
  return alternative ? linear + (n - 1) * (n - 2) * (n - 3) : linear
}
function countCases({ balls, boxes, minimum }) {
  const cases = []
  function distribute(left, counts) {
    if (counts.length === boxes - 1) {
      const values = [...counts, left]
      cases.push({ id: values.join(','), label: values.join(', ') })
      return
    }
    for (let n = minimum; n <= left - minimum * (boxes - 1 - counts.length); n++)
      distribute(left - n, [...counts, n])
  }
  distribute(balls, [])
  return cases
}

function laboratory(i) {
  const s = S,
    { a, b, c, d, input: x, position: n } = s,
    f = fieldA,
    g = (k, l, m, M) => f(k, l, m, M)
  if (D.open) return proof()
  if (i === 18) return tileBoard()
  if (i === 19) return scalePanel(s.sideA, s.sideB, s.scale, true)
  if (i === 20)
    return tool(
      'Escolha a conta',
      big(
        s.target === 'difference-squares'
          ? 'a = ' + neg(s.left) + '　b = ' + neg(s.right)
          : 'a + b = ' + neg(s.sum) + '　a × b = ' + neg(s.product),
      ) +
        opts('target', {
          squares: 'a² + b²',
          cubes: 'a³ + b³',
          'difference-squares': 'a² − b²',
          difference: '(a − b)²',
        }),
      ...(s.target !== 'difference-squares'
        ? [
            f('sum', 'a+b', Math.ceil(2 * Math.sqrt(Math.max(0, s.product))), 20),
            f('product', 'ab', -20, Math.min(100, Math.floor(s.sum ** 2 / 4))),
          ]
        : [f('left', 'a', -20, 20), f('right', 'b', -20, 20)]),
    )
  if (i === 21)
    return tool(
      'O módulo é uma distância',
      big(
        s.target === 'minimum'
          ? '|' +
              algebra([1, 'x'], [-s.p, '']) +
              '| + |' +
              algebra([1, 'x'], [-s.q, '']) +
              '| com x = ' +
              neg(s.probe) +
              ' dá ' +
              (Math.abs(s.probe - s.p) + Math.abs(s.probe - s.q))
          : cerca(s) + ({ equation: ' = ', closed: ' ≤ ' }[s.target] ?? ' < ') + s.radius,
      ) +
        (s.target === 'minimum'
          ? graph((t) => Math.abs(t - s.p) + Math.abs(t - s.q), null, s.probe, 14)
          : graph(
              (t) => Math.abs(a * t + b),
              () => s.radius,
              s.probe,
              9,
            )) +
        opts('target', { equation: '=', strict: '<', closed: '≤', minimum: 'Menor soma' }),
      ...(s.target === 'minimum'
        ? [f('p', 'p', -6, 6), f('q', 'q', -6, 6), f('probe', 'x', -8, 8)]
        : [
            pick(
              'a',
              [-3, -2, -1, 1, 2, 3].map((v) => [v, 'a = ' + neg(v)]),
            ),
            f('b', 'b', -6, 6),
            f('radius', 'Distância', 0, 8),
          ]),
    )
  if (i === 22 || i === 24) {
    const { dentro, fora, raiz, B } = doisLados(s)
    return tool(
      'Onde os dois lados ficam iguais?',
      big(cerca(s) + ' = ' + B) +
        graph(
          (t) => (raiz ? Math.sqrt(dentro(t)) : Math.abs(dentro(t))),
          (t) => fora(t),
          s.probe,
          12,
        ),
      ...(i === 22
        ? [
            opts('domainKind', { raiz: 'Raiz', modulo: 'Módulo' }),
            f('a', 'Dentro', -6, 6),
            f('b', 'Do outro lado', -6, 6),
          ]
        : [
            f('b', 'Dentro da raiz', -12, 12),
            f('c', 'Vezes o x', -3, 3),
            f('d', 'Número sem x', -12, 12),
          ]),
    )
  }
  if (i === 23)
    return tool(
      'Que número multiplica cada x?',
      noteV(
        'P(x) = ' +
          polynomialText(s.coefficients) +
          (['remainder', 'quotient'].includes(s.target)
            ? '　Dividir por ' + polynomialText(s.divisor)
            : ''),
      ) +
        row(arrayFields('coefficients', ['Sem x', 'x', 'x²', 'x³', 'x⁴', 'x⁵'], -20, 20)) +
        opts('target', {
          value: 'P(x)',
          degree: 'Grau',
          remainder: 'Resto',
          quotient: 'Quociente',
          candidates: 'Possíveis raízes',
          'coefficient-sum': 'Soma dos coeficientes',
        }),
      ...(['remainder', 'quotient'].includes(s.target)
        ? [arrayFields('divisor', ['Divisor: sem x', 'x', 'x²'], -6, 6)]
        : []),
      // O resto por um divisor como x − 2 é um número só: o x da conta não muda nada.
      ...(['value', 'quotient'].includes(s.target) || (s.target === 'remainder' && s.divisor[2])
        ? [f('input', 'Trocar x por', -5, 5)]
        : []),
    )
  if (i === 25)
    return tool(
      'Cada raiz faz um parêntese dar zero',
      big(fatores(s)) +
        graph((t) => s.roots.reduce((v, r) => v * (t - r), 1), null, 0, 6) +
        opts('target', {
          pairs: 'De duas em duas',
          coefficient: 'Número do x',
          product: 'Produto',
          sum: 'Soma',
          squares: 'Soma dos quadrados',
        }),
      arrayFields('roots', ['Raiz 1', 'Raiz 2', 'Raiz 3'], -5, 5),
    )
  if (i === 26) {
    const m = s.model === 'sum-product'
    return tool(
      'Pontos comuns',
      big(
        m
          ? 'x + y = ' + neg(s.sum) + '　x × y = ' + neg(s.product)
          : 'y = ' + algebra([s.slope, 'x'], [s.intercept, '']) + '　x² + y² = ' + s.radius ** 2,
      ) +
        opts('model', { 'sum-product': 'Soma e produto', 'line-circle': 'Reta e círculo' }) +
        opts('target', { count: 'Quantidade', pairs: 'Pares' }),
      ...(m
        ? [f('sum', 'Soma'), f('product', 'Produto')]
        : [
            f('slope', 'Inclinação', -3, 3),
            f('intercept', 'Número sem x', -6, 6),
            f('radius', 'Raio', 1, 8),
          ]),
    )
  }
  if (i === 27)
    return tool(
      'Primeiro o t, depois o x',
      big('t = ' + algebra([1, 'x²'], [s.innerLinear, 'x'])) +
        big(algebra([1, 't²'], [b, 't'], [c, '']) + ' = 0') +
        graph(
          (x) => {
            const t = x * x + s.innerLinear * x
            return t * t + b * t + c
          },
          null,
          0,
          6,
        ),
      f('innerLinear', 'Vezes o x', -4, 4),
      f('b', 'Vezes o t'),
      f('c', 'Número sem t'),
    )
  if (i === 28)
    return tool(
      'B = A + (n − 1)(n − 2)(n − 3)',
      vmGrid(
        3,
        [
          'n',
          'A',
          'B',
          ...range(Math.min(8, n)).flatMap((k) => [
            k + 1,
            sequenceTerm(s, k + 1),
            k + 1 === n ? '?' : sequenceTerm(s, k + 1, true),
          ]),
        ].map((t) => chip(t)),
      ),
      knob('position', 'Posição', n, 1, 8),
      f('start', 'Início', 1, 8),
      f('step', 'Passo', 1, 6),
    )
  if (i === 29)
    return tool(
      'Some todas as parcelas',
      big(
        range(s.count)
          .map((k) =>
            s.rule === 'telescoping' ? '1/' + (k + 1) * (k + 2) : dec(sumTerm(s, k + 1)),
          )
          .join(' + '),
      ) +
        opts('rule', {
          squares: 'Quadrados',
          products: 'n × (n + 1)',
          odds: 'Ímpares',
          multiples: 'Múltiplos',
          telescoping: '1/(n × (n + 1))',
        }),
      knob('count', 'Parcelas', s.count, 1, 10),
      s.rule === 'multiples' ? f('factor', 'Fator', 1, 9) : '',
    )
  if (i === 30) return tower()
  if (i === 31 || i === 32) {
    const x = s.n + (s.jump || 0) * s.step
    return tool(
      'De ' + s.n + ' até ' + s.other + ', de ' + s.step + ' em ' + s.step,
      big(x) +
        noteV(
          'Na divisão por ' +
            s.step +
            ', ' +
            x +
            ' deixa resto ' +
            mod(x, s.step) +
            ' e ' +
            s.other +
            ' deixa resto ' +
            mod(s.other, s.step),
        ),
      knob('jump', 'Passos', 0, -20, 20),
    )
  }
  if (i === 33) {
    let v = 1
    return tool(
      'O resto de cada potência',
      big(s.n + alto(s.exponent) + ' ÷ ' + s.modulus) +
        row(
          ...range(s.exponent).map((_, j) => {
            v = (v * s.n) % s.modulus
            return chip(s.n + alto(j + 1) + ' → ' + (j + 1 === s.exponent ? '?' : v))
          }),
        ),
      f('n', 'Base', 1, 60),
      f('exponent', 'Expoente', 1, 9),
      f('modulus', 'Dividir por', 2, 12),
    )
  }
  if (i === 34)
    return tool(
      'Onde a curva está acima ou abaixo de zero?',
      big(algebra([a, 'x²'], [b, 'x'], [c, '']) + ' ' + s.relation + ' 0') +
        graph((t) => a * t * t + b * t + c, null, 0, 7) +
        opts('relation', { '<': '<', '≤': '≤', '>': '>', '≥': '≥' }),
      pick(
        'a',
        [-2, -1, 1, 2].map((v) => [v, 'a = ' + neg(v)]),
      ),
      f('b', 'b'),
      f('c', 'c'),
    )
  if (i === 35) {
    const duas = s.operation === 'compose'
    return tool(
      'f aceita x de −8 a 8',
      big(
        'f(x) = ' +
          algebra([a, 'x'], [b, '']) +
          (duas ? '　g(x) = ' + algebra([s.secondSlope, 'x'], [s.secondIntercept, '']) : ''),
      ) +
        opts('operation', { compose: 'f(g(x))', inverse: 'Inversa de f' }) +
        noteV('x = ' + neg(x)),
      f('a', 'f: vezes o x', -4, 4),
      f('b', 'f: sem x', -6, 6),
      f('input', 'x', -8, 8),
      ...(duas
        ? [f('secondSlope', 'g: vezes o x', -4, 4), f('secondIntercept', 'g: sem x', -6, 6)]
        : []),
    )
  }
  if (i === 36)
    return tool(
      s.extra ? 'Agora uma caixa tem ' + s.quota : 'Nenhuma caixa tem ' + s.quota + ' ainda',
      vmGrid(
        s.boxes,
        range(s.boxes).map((j) =>
          chip(letters[j] + ' · ' + (s.quota - 1 + (j === 0 && s.extra ? 1 : 0))),
        ),
      ),
      btn(s.extra ? 'Retirar ficha' : 'Adicionar uma ficha', 'edit({extra:!S.extra})'),
      f('quota', 'Fichas na caixa', 2, 6),
    )
  if (i === 37)
    return tool(
      'Toque em uma ficha para mudar de caixa',
      vmGrid(
        s.boxes,
        range(s.boxes).map((j) =>
          chip(letters[j] + ' · ' + s.positions.filter((v) => v === j).length),
        ),
      ) +
        vmGrid(
          5,
          s.positions.map((v, k) =>
            btn(
              k + 1 + '→' + letters[v],
              'edit({positions:S.positions.map((x,j)=>j===' + k + '?(x+1)%S.boxes:x)})',
            ),
          ),
        ),
    )
  if (i === 38)
    return tool(
      s.balls + ' fichas · ' + s.boxes + ' caixas',
      vmGrid(
        4,
        countCases(native()).map((v) =>
          btn(v.label, "mark('selected','" + v.id + "')", s.selected.includes(v.id)),
        ),
      ) + noteV('Marcadas · ' + s.selected.length),
      btn('Limpar marcas', 'edit({selected:[]})'),
    )
  if (i === 39 || i === 40) {
    const k = s.sample
    if (i === 40 && D.transfer && !urna(s).duas)
      ready = 'Nesta urna nunca saem duas vermelhas. Ponha mais uma ficha vermelha.'
    return tool(
      'Saem duas · a primeira ' + (s.replacement ? 'volta' : 'não volta'),
      row(
        ...range(s.red + s.blue).map(
          (j) =>
            '<strong class="ball ' +
            (j < s.red ? 'red' : '') +
            '">' +
            (j < s.red ? 'V' : 'A') +
            '</strong>',
        ),
      ) +
        (i === 40
          ? noteV(
              'Prêmio ' +
                (D.transfer ? '?' : reais(s.prizeCents)) +
                '　Preço da rodada ' +
                reais(s.ticketCents),
            )
          : '') +
        noteV(
          k
            ? (i === 40
                ? 'Duas vermelhas'
                : D.transfer
                  ? 'Duas da mesma cor'
                  : 'Pelo menos uma vermelha') +
                ' em ' +
                k.hit +
                ' de ' +
                k.total +
                ' testes · ' +
                dec((100 * k.hit) / k.total) +
                '%'
            : 'Simule e compare com a sua conta.',
        ),
      btn('Simular 50 vezes', 'sampleBag()'),
      btn('Zerar', 'edit({sample:null})'),
      btn(
        s.replacement ? 'Não devolver a primeira' : 'Devolver a primeira',
        'edit({replacement:!S.replacement})',
      ),
      f('red', 'Vermelhas', 1, 6),
      f('blue', 'Azuis', 1, 6),
    )
  }
}
function arrangements(n) {
  const s = S,
    marks = s.saved || [],
    p = s.pos ?? 0,
    q = s.q ?? 0,
    k = n - p - q,
    line = [p, q, k].join(', ')
  return panel(
    'Distribua as ' + n + ' peças nas caixas',
    calc(['A', p], ['B', q], ['C', k], ['Casos distintos', marks.length]) +
      noteV('Registrados · ' + (marks.slice(-3).join('　/　') || 'nenhum')),
    row(step('pos', 'A', p, 0, n - q), step('q', 'B', q, 0, n - p)) +
      row(
        btn(
          'Registrar caso',
          "edit({saved:[...(S.saved||[]),'" + line + "']})",
          false,
          marks.includes(line) ? 'disabled' : '',
        ),
        btn('Desfazer', 'edit({saved:S.saved.slice(0,-1)})', false, marks.length ? '' : 'disabled'),
      ),
  )
}
function testPaths(a, b) {
  const through = (p) => p.length >= a && p.slice(0, a).split('↑').length === 2,
    focus = b === 2
  const path = S.path || '',
    paths = S.paths || [],
    x = path.split('→').length - 1,
    y = path.length - x,
    k = 188 / (a + b),
    pts = [[200 - (a * k) / 2, 95 + (b * k) / 2]]
  for (const d of path) {
    const [u, v] = pts.at(-1)
    pts.push([u + (d === '→' ? k : 0), v - (d === '↑' ? k : 0)])
  }
  return panel(
    'Construa trajetos diferentes',
    svg(
      join(a + 1, (i) =>
        line(pts[0][0] + i * k, pts[0][1], pts[0][0] + i * k, pts[0][1] - b * k, '#9eb2d8', 2),
      ) +
        join(b + 1, (i) =>
          line(pts[0][0], pts[0][1] - i * k, pts[0][0] + a * k, pts[0][1] - i * k, '#9eb2d8', 2),
        ) +
        join(path.length, (i) => line(...pts[i], ...pts[i + 1], blue, 6)) +
        (focus ? point(pts[0][0] + k * (a - 1), pts[0][1] - k, 9, gold) : '') +
        point(...pts.at(-1), 6, pink),
    ) +
      noteV('Caminhos guardados · ' + paths.length + '　' + path) +
      (focus
        ? noteV(
            'Passam pelo ponto amarelo · ' +
              paths.filter(through).length +
              '　Evitam · ' +
              paths.filter((p) => !through(p)).length,
          )
        : ''),
    row(
      btn('→', "edit({path:(S.path||'')+'→'})", false, x === a ? 'disabled' : ''),
      btn('↑', "edit({path:(S.path||'')+'↑'})", false, y === b ? 'disabled' : ''),
      btn('Desfazer', 'edit({path:S.path.slice(0,-1)})', false, !path ? 'disabled' : ''),
      btn(
        'Guardar',
        "edit({paths:[...(S.paths||[]),S.path],path:''})",
        false,
        path.length < a + b || paths.includes(path) ? 'disabled' : '',
      ),
    ),
  )
}
const chain = (h) => '<div class="chain">' + h + '</div>'
const shelf = (n, p, k = 0) =>
  '<div class="shelfV">' +
  join(n, (j) => '<i class="' + (j < p ? 'paint' : j >= n - k ? 'pale' : '') + '"></i>') +
  '</div>'
function scalePanel(a, b, k, lab = false) {
  const f = Math.min(288 / (a * (k + 1)), 127 / (k * b))
  return tool(
    'Compare as duas figuras',
    svg(
      box(40, 153 - b * f, a * f, b * f, teal) +
        box(80 + a * f, 153 - b * f * k, a * f * k, b * f * k, blue) +
        txt(40 + (a * f) / 2, 176, a + '×' + b) +
        txt(80 + a * f + (a * f * k) / 2, 176, a * k + '×' + b * k),
    ),
    knob(lab ? 'scale' : 'k', 'Fator', k, 1, 4),
    lab ? fieldA('sideA', 'Base', 1, 5) : '',
    lab ? fieldA('sideB', 'Altura', 1, 5) : '',
  )
}
function labLine(title, labels, fn, lo = -8, hi = 10, v = 1, key = 'x') {
  const x = S[key] ?? v
  return tool(
    title,
    calc(...labels.map((l, j) => [l, typeof fn[j] === 'function' ? show(fn[j](x)) : fn[j]])),
    knob(key, 'Teste', x, lo, hi),
    num(key, 'Valor', x, lo, hi),
  )
}
function show(t) {
  return typeof t === 'number' ? (Number.isFinite(t) ? dec(t) : 'indefinido') : t
}
function traceA(title, fn, label = 'x', v = 0, lo = -6, hi = 8, g = null, extent = 8) {
  const x = S.x ?? v
  return tool(
    title,
    graph(fn, g, x, extent) +
      noteV(label + ' = ' + x + '　f = ' + show(fn(x)) + (g ? '　g = ' + show(g(x)) : '')),
    knob('x', label, x, lo, hi),
    num('x', 'Teste', x, lo, hi),
  )
}
function project(i, j) {
  const s = S,
    a = s.a ?? 3,
    b = s.b ?? 4,
    n = s.n ?? 12,
    k = s.k ?? 1
  let body = ''
  if (i === 10)
    body = tool(
      'Opções em duas etapas · marque as proibidas',
      vmGrid(
        b,
        range(a * b).map((j) =>
          btn(
            letters[Math.floor(j / b)] + ((j % b) + 1),
            "mark('ban'," + j + ')',
            s.ban?.includes(j),
          ),
        ),
      ) + noteV('Excluídas · ' + (s.ban || []).filter((x) => x < a * b).length),
      knob('a', 'Linhas', 3, 1, 5),
      knob('b', 'Colunas', 4, 1, 5),
    )
  if (i === 11) {
    const t = s.mode || 0,
      fn = [(x) => Math.sqrt(x + 2), (x) => Math.abs(x - 1), (x) => x * x - a][t]
    body =
      traceA(
        ['√(x+2) = x', '|x−1| = 2', 'x² − a = 0'][t],
        fn,
        'x',
        -1,
        -6,
        6,
        [(x) => x, () => 2, () => 0][t],
      ) +
      tab(['Raiz', 'Módulo', 'Parâmetro']) +
      (t === 2 ? knob('a', 'a', 3, -3, 9) : '')
  }
  if (i === 12)
    body =
      tool(
        'Fatores de ' + n,
        chain(
          range(n)
            .filter((j) => !(n % (j + 1)))
            .map((j) => chip(j + 1))
            .join(''),
        ) + noteV('Fatoração · ' + factorize(n)),
        knob('n', 'n', 12, 1, 60),
        num('n', 'Investigar', n, 1, 60),
      ) + divLog(n)
  if (i === 13) body = roomModel()
  if (i === 14) {
    const x = s.base ?? 50,
      d = s.delta ?? 2
    body = tool(
      'Produtos em torno de uma base',
      calc(
        ['(' + x + ' − ' + d + ') × (' + x + ' + ' + d + ')', fmt((x - d) * (x + d))],
        [x + '² − ' + d + '²', fmt(x * x - d * d)],
      ),
      num('base', 'Centro', x, 1, 2000),
      num('delta', 'Distância', d, 0, 100),
    )
  }
  if (i === 15) {
    const x = s.base ?? 2000,
      r = s.taxa ?? 5,
      d = s.inc ?? 100
    body = tool(
      'A em verde e B em rosa, do período 0 ao 9',
      seriesChart(x, r, d, k) +
        calc(
          ['A, com parcela fixa', fmt(x + k * d)],
          ['B, com taxa fixa', fmt(x * (1 + r / 100) ** k)],
        ),
      num('base', 'Inicial', x, 1, 10000),
      num('inc', 'Parcela', d, 0, 500),
      num('taxa', 'Taxa (%)', r, 0, 25),
      knob('k', 'Período', 1, 0, 9),
    )
  }
  const prev = data.findIndex((y) => y.i === i && y.j === j - 1)
  return (
    body +
    (j && book.draft[prev]?.ans
      ? '<details class="soft"><summary>Consultar meu registro anterior</summary>' +
        esc(book.draft[prev].ans) +
        '</details>'
      : '')
  )
}
function argument(i) {
  let s = S,
    x = s.x ?? 1,
    [a, b, c, d] = numbers(),
    n = s.n ?? 2,
    k = s.k ?? 2
  if (i === 55)
    return labLine(
      'Três consecutivos',
      ['Números', 'Soma', 'Produto'],
      [(x) => [x, x + 1, x + 2].join(', '), (x) => 3 * x + 3, (x) => x * (x + 1) * (x + 2)],
    )
  if (i <= 59) return balls(i - 53, i - 53)
  if (i <= 63)
    return traceA(
      'Compare y = x² e y = ' + a,
      (t) => t * t,
      'x',
      1,
      -7,
      7,
      () => a,
      Math.max(10, a + 1),
    )
  if (i <= 67)
    return labLine(
      'Eleve ao quadrado para comparar',
      ['x + x', '√x + √x', '(√x + √x)²'],
      [(t) => 2 * t, (t) => 2 * Math.sqrt(t), (t) => 4 * t],
      1,
      60,
      1,
    )
  if (i === 68 || i === 71) return triangleA(i === 71)
  if (i === 69) return labLine('Lados 6, 8 e c', ['6² + 8²', 'c²'], [100, (x) => x * x], 3, 13, 10)
  if (i === 70)
    return tool(
      'Círculos com mesmo centro',
      svg(circle(200, 94, 19 * k, blue) + circle(200, 94, 19, pink)) + noteV('C = 2πr　A = πr²'),
      knob('k', 'Fator do raio', 2, 1, 4),
    )
  if (i === 71) return triangleA(true)
  if (i <= 75) {
    const [title, f] = [
      ['f(x) = (x − 3)² + 5', (t) => (t - 3) ** 2 + 5],
      ['f(x) = (x − 4)² + 2', (t) => (t - 4) ** 2 + 2],
      ['f(x) = 7 − (x − 5)²', (t) => 7 - (t - 5) ** 2],
      ['f(x) = x² − 12x + 40', (t) => t * t - 12 * t + 40],
    ][i - 72]
    return traceA(title, f, 'x', 1, -1, 10, null, 10)
  }
  if (i <= 79) {
    const r = i - 73
    return traceA(
      'P(x) = x² − ' + 2 * r + 'x + ' + r * r,
      (t) => t * t - 2 * r * t + r * r,
      'x',
      1,
      -2,
      9,
      null,
      10,
    )
  }
  if (i === 80) {
    const seq = [1, 2]
    while (seq.length < n) seq.push(sum(seq.slice(-2)) % 3)
    return tool(
      'Resto da soma por 3',
      row(...seq.map((v, j) => chip(v, j >= seq.length - 2 ? '#ffe3a0' : '#e6f2ff'))),
      knob('n', 'Termos', 2, 2, 22),
    )
  }
  if (i === 81)
    return labLine(
      'Passo de n para n + 1',
      ['S(n)', 'S(n) + n + 1', '(n+1)(n+2)/2'],
      [(x) => (x * (x + 1)) / 2, (x) => (x * (x + 1)) / 2 + x + 1, (x) => ((x + 1) * (x + 2)) / 2],
      1,
      20,
    )
  if (i <= 85 || (i >= 124 && i <= 127)) {
    const size = i <= 85 ? 3 : 2,
      sel = s.set || [],
      text = sel.map((k) => letters[k]).join(''),
      key = i <= 85 ? [...text].sort().join('') : text,
      words = s.words || []
    return tool(
      size === 3
        ? 'Forme grupos · confira a restrição sobre A e B'
        : 'Forme códigos · a ordem importa',
      big(text + '·'.repeat(size - sel.length)) +
        chain(
          range(a)
            .map((k) =>
              btn(
                letters[k],
                "mark('set'," + k + ')',
                sel.includes(k),
                sel.length === size && !sel.includes(k) ? 'disabled' : '',
              ),
            )
            .join(''),
        ) +
        noteV('Registrados · ' + words.length + '　' + words.slice(-5).join(' ')),
      btn(
        'Registrar',
        "edit({words:[...(S.words||[]),'" + key + "'],set:[]})",
        false,
        words.includes(key) || sel.length !== size ? 'disabled' : '',
      ),
      btn('Limpar', 'edit({set:[]})'),
    )
  }
  if (i === 86 || i === 87) {
    const dice = i === 86 ? 36 : 6
    return tool(
      i === 86 ? 'Some as faces · marque os pares' : 'Marque a interseção dos eventos',
      vmGrid(
        6,
        range(dice).map((k) =>
          btn(
            dice === 6 ? k + 1 : Math.floor(k / 6) + 1 + '·' + ((k % 6) + 1),
            "mark('marks'," + k + ')',
            s.marks?.includes(k),
          ),
        ),
      ) + noteV('Marcados · ' + (s.marks || []).length),
    )
  }
  if (i === 88) {
    const u = s.u ?? 40
    return tool(
      'Lados fixos · ângulo variável',
      tri(5, 7 * Math.cos(rad(u)), 7 * Math.sin(rad(u))) +
        noteV('BA = 5　BC = 7　Altura = ' + dec(7 * Math.sin(rad(u)))),
      step('u', 'Ângulo (°)', u, 10, 170, 5),
    )
  }
  if (i === 89)
    return tool(
      'Cilindro · altere raio e altura',
      solidArt('cilindro', 2, 2, s.h ?? 6, k) + noteV('Volume · ' + k * k * (s.h ?? 6) + 'π'),
      knob('k', 'Raio', 2, 1, 5),
      knob('h', 'Altura', 6, 1, 8),
    )
  if (i === 90)
    return labLine(
      'Coordenadas da reta',
      ['x', 'y', 'z', 'Plano'],
      [(x) => 1 + x, (x) => x, 0, 'z = 2'],
    )
  if (i === 91)
    return tool(
      'Teste com racionais',
      big('q × f(p/q) = f(p)') + noteV('p = ' + x + '　q = ' + n + '　f(p) = ' + 3 * x),
      knob('x', 'p', 1, -9, 9),
      knob('n', 'q', 2, 1, 9),
    )
  if (i === 92)
    return labLine(
      'Trocas a + 1 e b − 1',
      ['a', 'b', 'Soma'],
      [(x) => 3 + x, (x) => 9 - x, (x) => 12],
      0,
      10,
      0,
    )
  if (i === 93)
    return tool(
      'Toque para retirar ou repor as listras',
      vmGrid(
        4,
        range(4).map((k) =>
          btn(
            svg(
              poly('200,12 78,173 322,173', blue) +
                (s.marks?.includes(k)
                  ? ''
                  : join(5, (j) =>
                      line(182 - 22 * j, 40 + 29 * j, 218 + 22 * j, 40 + 29 * j, blue, 8),
                    )),
            ),
            "mark('marks'," + k + ')',
            s.marks?.includes(k),
          ),
        ),
      ) + noteV('Um cartão sem listras já muda a afirmação?'),
    )
  if (i <= 97) {
    const v = [a, b, c, ...(s.add ? [d] : [])]
    return tool(
      'Observe o efeito do extremo',
      cols(v, v.map(String), v.length - 1) +
        calc(
          ['Média', s.add && !win && i === 95 ? '?' : dec(sum(v) / v.length)],
          ['Mediana', v.length === 3 ? b : !win && (i === 96 || i === 97) ? '?' : dec((b + c) / 2)],
        ),
      btn(s.add ? 'Retirar ' + d : 'Incluir ' + d, 'edit({add:!S.add})'),
    )
  }
  if (i === 98)
    return (
      traceA(
        'x+y = 4 e 2x+2y = ' + (s.alt ? 9 : 8),
        (x) => 4 - x,
        'x',
        0,
        -4,
        6,
        (x) => (s.alt ? 4.5 : 4) - x,
      ) + row(btn('Alterar segunda equação', 'edit({alt:!S.alt})'))
    )
  if (i === 99) {
    const a = s.a ?? 48,
      b = s.b ?? 18,
      r = a % b
    return tool(
      'Algoritmo de Euclides',
      big(a + ' = ' + Math.floor(a / b) + ' × ' + b + ' + ' + r),
      btn('Trocar pelo resto', 'edit({a:' + b + ',b:' + r + '})', false, r ? '' : 'disabled'),
      btn('Recomeçar', 'edit({a:48,b:18})'),
    )
  }
  if (i === 100) return arrangements(4)
  if (i === 101)
    return traceA(
      'Compare √(x²) e x',
      (x) => Math.sqrt(x * x),
      'x',
      1,
      -7,
      7,
      (x) => x,
    )
  if (i <= 105) return digitBoard('0' + (i - 99) + (i - 98))
  if (i <= 109) {
    x = s.x ?? 2
    return tool(
      'Transfira ' + a + ' peças',
      calc(
        ['Maior', 3 * x + ' − ' + a + ' = ' + (3 * x - a)],
        ['Menor', x + ' + ' + a + ' = ' + (x + a)],
      ),
      knob('x', 'Menor no início', 2, Math.ceil(a / 3), 15),
    )
  }
  if (i === 110) {
    const len = s.len ?? 9
    return tool(
      'Conte das duas extremidades',
      chain(
        range(len)
          .map((j) => btn(j + 1, 'edit({sel:' + j + '})', s.sel === j))
          .join(''),
      ) +
        noteV(
          s.sel == null || s.sel >= len
            ? 'Marque uma posição'
            : 'Da esquerda ' + (s.sel + 1) + ' · da direita ' + (len - s.sel),
        ),
      knob('len', 'Pessoas', 9, 5, 16),
    )
  }
  if (i <= 114) {
    const v = i === 111 ? 36 : i === 112 ? 48 : i === 113 ? 60 : (s.total ?? 36)
    return tool(
      'Compare as duas ordens',
      tab(['Metade primeiro', 'Um terço primeiro']) +
        shelf(v, s.mode ? v / 3 : v / 2, s.next ? (s.mode ? v / 3 : v / 6) : 0) +
        noteV(
          'Começo: ' +
            v +
            ' peças. Em rosa, a primeira retirada.' +
            (s.next ? ' Em cinza, a segunda.' : ''),
        ),
      btn('Segunda retirada', 'edit({next:!S.next})', s.next),
      i === 114 ? step('total', 'Peças no começo', v, 12, 96, 12) : '',
    )
  }
  if (i <= 118)
    return tool(
      'Bloco de três posições',
      vmGrid(
        3,
        range(6).map((j) =>
          btn(
            a + j + ' · ' + (j && !win ? '?' : ['★', '●', '■'][(a + j - 1) % 3]),
            "mark('marks'," + j + ')',
            s.marks?.includes(j),
          ),
        ),
      ),
    )
  if (i === 119) return scalePanel(3, 2, k)
  if (i <= 123)
    return tool(
      'Cortes de igual comprimento',
      big(a + ' = ' + Math.floor(a / k) + ' × ' + k + ' + ' + (a % k)) +
        big(b + ' = ' + Math.floor(b / k) + ' × ' + k + ' + ' + (b % k)),
      knob('k', 'Corte (cm)', 2, 1, a),
    )
  if (i <= 130) return testPaths(i - 126, 2)
  if (i === 131)
    return tool(
      'Mesma base e altura',
      svg(box(60, 22, 280, 140, '#aad9f5') + poly('60,162 340,162 ' + (60 + 28 * x) + ',22', pink)),
      knob('x', 'Vértice', 1, 0, 10),
    )
  if (i === 132)
    return tool(
      'Deslocamento de A até C',
      svg(
        poly('94,164 286,164 286,20', blue) +
          txt(74, 170, 'A') +
          txt(308, 170, 'B') +
          txt(308, 24, 'C') +
          point(94 + 19.2 * x, 164 - 14.4 * x, 6, pink) +
          line(94 + 19.2 * x, 164 - 14.4 * x, 286, 164, teal, 2),
      ) + noteV('Ponto na diagonal · (' + dec((4 * x) / 10) + '; ' + dec((3 * x) / 10) + ')'),
      knob('x', 'Décimos', 1, 0, 10),
    )
  if (i === 133) {
    const h = s.h || [2, 1, 1, 2]
    return tool(
      'Toque para variar cada pilha',
      vmGrid(
        2,
        h.map((v, k) =>
          btn(v + ' cubos', 'edit({h:[' + h.map((a, j) => (k === j ? (v + 1) % 3 : a)) + ']})'),
        ),
      ) +
        noteV(
          'Frente · ' +
            Math.max(h[0], h[2]) +
            ', ' +
            Math.max(h[1], h[3]) +
            '　Lado · ' +
            Math.max(...h.slice(0, 2)) +
            ', ' +
            Math.max(...h.slice(2)),
        ),
    )
  }
  if (i <= 137) return venn(a, b, c, Math.max(0, b + c - a))
  if (i <= 141) {
    const q = s.q ?? 2,
      r = s.r ?? 1
    return tool(
      'Grupos de ' + a + ' e o que sobra',
      '<div class="shelfV">' +
        join(q * a + r, (j) =>
          j < q * a
            ? '<i class="' + (Math.floor(j / a) % 2 ? 'paint' : '') + '"></i>'
            : '<i class="pale"></i>',
        ) +
        '</div>' +
        noteV(q + (q === 1 ? ' grupo' : ' grupos') + ' de ' + a + '　Em cinza, o resto: ' + r),
      step('q', 'Grupos', q, 0, 8),
      step('r', 'Resto', r, 0, a + 1),
    )
  }
  if (i === 142)
    return tool(
      'Uma fita, dois padrões',
      shelf(12, 0) +
        bar(12, 12) +
        noteV(
          'Bloco grande com ' +
            (s.k ?? 1) +
            (s.k > 1 ? ' pequenos' : ' pequeno') +
            '　A fita mede ' +
            dec(12 / (s.k ?? 1)),
        ),
      knob('k', 'Tamanho', 1, 1, 6),
    )
  if (i === 143)
    return tool(
      'Intervalos entre datas',
      chain(
        ['28/4', '29/4', '30/4', '1/5', '2/5', '3/5']
          .map((v, j) => btn(v, 'edit({day:' + j + '})', j <= (s.day || 0)))
          .join(''),
      ) +
        noteV(
          win ? '5 passos de um dia' : 'Toque nas datas. Cada passo até a data seguinte é um dia.',
        ),
    )
  if (i === 144) {
    const k = Math.max(1, s.type ?? 1),
      a = [1, 2, 3, 4, 6, 12][k - 1],
      b = 12 / a
    return tool(
      'Retângulos de área 12',
      svg(
        join(12, (j) =>
          box(
            200 - a * 7.5 + (j % a) * 15,
            94 - b * 7.5 + Math.floor(j / a) * 15,
            14,
            14,
            '#aad9f5',
          ),
        ),
      ) + noteV('Dimensões ' + a + ' × ' + b),
      knob('type', 'Formato', 1, 1, 6),
    )
  }
  if (i === 145)
    return labLine(
      'Represente a mesma centena',
      ['Centenas', 'Dezenas', 'Valor'],
      [(x) => 1 - x, (x) => 10 * x, 100],
      0,
      1,
      0,
    )
  if (i === 146)
    return labLine(
      'Decomponha o fator 14',
      ['Primeiro produto', 'Segundo produto'],
      [(x) => '26 × ' + x + ' = ' + 26 * x, (x) => '26 × ' + (14 - x) + ' = ' + 26 * (14 - x)],
      0,
      14,
      10,
    )
  if (i === 147)
    return labLine(
      'Teste a capacidade',
      ['Veículos', 'Lugares', 'Saldo'],
      [(x) => x, (x) => 7 * x, (x) => 7 * x - 1234],
      170,
      180,
      174,
    )
  if (i === 148) {
    const a = s.squares || [8, 1, 6, 3, 5, 7, 4, 9, 2]
    return tool(
      'Troque dois números e observe as somas',
      '<div class="paperBox">' +
        a.map((v, j) => btn(v, 'magicSwap(' + j + ')', s.sel === j)).join('') +
        '</div>' +
        noteV(
          'Linhas ' +
            [0, 3, 6].map((j) => sum(a.slice(j, j + 3))).join(', ') +
            '　Diagonais ' +
            (a[0] + a[4] + a[8]) +
            ' e ' +
            (a[2] + a[4] + a[6]),
        ),
    )
  }
}
function magicSwap(k) {
  if (S.sel == null) return edit({ sel: k })
  const a = S.squares || [8, 1, 6, 3, 5, 7, 4, 9, 2]
  ;[a[k], a[S.sel]] = [a[S.sel], a[k]]
  edit({ squares: a, sel: null })
}
function venn(n, a, b, x) {
  const v = S.overlap ?? x
  return tool(
    'Regiões sem repetição · total ' + n,
    svg(
      circle(150, 95, 78, teal) +
        circle(250, 95, 78, pink) +
        txt(121, 100, a - v) +
        txt(200, 100, v) +
        txt(279, 100, b - v),
    ) + noteV('Somente A · ambos · somente B'),
    knob('overlap', 'Interseção', x, Math.max(0, a + b - n), Math.min(a, b)),
  )
}
function triangleA(mid = false) {
  const x = S.x ?? 4,
    u = 58 + 24 * x
  return tool(
    mid ? 'Una os pontos médios' : 'Investigue o triângulo',
    svg(
      poly('58,151 298,151 ' + u + ',18', blue) +
        line(298, 151, 387, 151, teal) +
        line(...(mid ? [(58 + u) / 2, 84.5, (298 + u) / 2, 84.5] : [u, 18, 178, 151]), pink) +
        txt(178, 175, 'Base'),
    ),
    knob('x', 'Vértice', 4, 0, 10),
  )
}
function classic(i, j) {
  let s = S,
    x = s.x ?? 1,
    v = s.v ?? 2,
    n = s.n ?? 3,
    ti = labLine
  if (i === 0) {
    if (j === 1 || j === 2)
      return ti(
        'Hipótese: p² = 2q²',
        ['p', 'p²', 'Resto por 2', 'Resto por 4'],
        [(x) => x, (x) => x * x, (x) => mod(x * x, 2), (x) => mod(x * x, 4)],
        1,
        16,
      )
    if (j === 3)
      return ti(
        'Multiplique primos e some 1',
        ['Produto', 'Produto + 1', 'Resto por 2'],
        [(x) => 2 * 3 * x, (x) => 2 * 3 * x + 1, 1],
        5,
        13,
        5,
      )
    if (j === 6)
      return ti(
        'Teste um candidato a maior inteiro',
        ['Candidato', 'Sucessor'],
        [(x) => x, (x) => x + 1],
        0,
        100000,
        99,
      )
    if (j === 0 || j === 5) return caseCover()
    if (j === 7)
      return tool(
        'Dois caminhos para “se n² é par, então n é par”',
        tab(['Contrapositiva', 'Absurdo']) +
          (s.mode
            ? [
                'Suponho que n² é par e que n é ímpar.',
                'n ímpar faz n² ímpar.',
                'n² seria par e ímpar ao mesmo tempo. Não pode.',
              ]
            : [
                'Suponho que n é ímpar.',
                'n = 2k + 1 faz n² = 2(2k² + 2k) + 1.',
                'Então n² é ímpar. A prova acabou.',
              ]
          )
            .map((t, k) => '<p class="proofLine"><b>' + (k + 1) + '</b> ' + t + '</p>')
            .join(''),
      )
    return ti(
      'Teste valores de n',
      ['n', 'n²', 'n² + n', 'Resto de n² por 4'],
      [(x) => x, (x) => x * x, (x) => x * x + x, (x) => mod(x * x, 4)],
    )
  }
  if (i === 1) {
    if (j <= 1) return balls(j ? 3 : 12, 2)
    if (j === 2)
      return ti(
        'Construa pares de soma 101',
        ['Escolhido', 'Complemento'],
        [(x) => x, (x) => 101 - x],
        1,
        50,
      )
    if (j === 3) return chess()
    if (j === 4 || j === 5) {
      const a = s.values || range(10).map((i) => i + 1)
      return tool(
        'Toque em dois números para ' + (j === 4 ? 'somar' : 'obter a diferença absoluta'),
        chain(a.map((v, k) => btn(v, 'combine(' + k + ')', s.sel === k)).join('')) +
          noteV('Soma atual · ' + sum(a) + ' · ' + (sum(a) % 2 ? 'ímpar' : 'par')),
        btn('Restaurar', 'edit({values:null,sel:null})'),
      )
    }
    if (j === 6)
      return tool(
        'Selecione graus possíveis de amizade',
        vmGrid(
          5,
          range(10).map((k) => btn(k, "mark('marks'," + k + ')', s.marks?.includes(k))),
        ) + noteV('É possível ter alguém sem amigos e alguém amigo de todos no mesmo grupo?'),
      )
    if (j === 7) {
      const moves = s.jumps || []
      return tool(
        'Partida em 0 · alvo em 1',
        big('Posição ' + sum(moves)) +
          noteV(moves.map((t) => (t === 3 ? '→ 3' : '← 5')).join(' · ')),
        btn('← 5', 'edit({jumps:[...(S.jumps||[]),-5]})'),
        btn('3 →', 'edit({jumps:[...(S.jumps||[]),3]})'),
        btn('Desfazer', 'edit({jumps:S.jumps.slice(0,-1)})', false, moves.length ? '' : 'disabled'),
      )
    }
    return ti(
      'Compare n e n²',
      ['n', 'n²', 'Paridade do quadrado'],
      [(x) => x, (x) => x * x, (x) => ((x * x) % 2 ? 'ímpar' : 'par')],
    )
  }
  if (i === 2) {
    if (j === 0)
      return traceA(
        'Compare x² e 5x',
        (x) => x * x,
        'x',
        0,
        -3,
        6,
        (x) => 5 * x,
        28,
      )
    if (j === 1) return classic(9, 1)
    if (j === 2)
      return ti(
        'Uma implicação sob teste',
        ['x² > 4', 'x > 2'],
        [(x) => (x * x > 4 ? 'sim' : 'não'), (x) => (x > 2 ? 'sim' : 'não')],
        -5,
        5,
        -2,
      )
    if (j === 3) return traceA('f(x) = x² + c', (x) => x * x - v) + knob('v', '−c', 2, -5, 5)
    if (j === 4)
      return ti(
        'Ângulos de um isósceles',
        ['Base', 'Base', 'Vértice'],
        [(x) => x + '°', (x) => x + '°', (x) => 180 - 2 * x + '°'],
        1,
        89,
        60,
      )
    if (j === 5)
      return ti(
        'Compare x e x − 1',
        ['x²', '(x − 1)²'],
        [(x) => x * x, (x) => (x - 1) ** 2],
        -5,
        5,
        -1,
      )
    if (j === 9) return chess()
    return tool(
      'Revisão de uma solução',
      vmGrid(
        1,
        [
          'As hipóteses foram declaradas?',
          'Todos os casos foram tratados?',
          'O resultado foi conferido?',
        ].map((t, j) => btn(t, "mark('marks'," + j + ')', s.marks?.includes(j))),
        'steps',
      ),
    )
  }
  if (i === 3) {
    if (j === 1) return testPaths(3, 4)
    if (j === 3 || j === 7) return arrangements(j === 3 ? 7 : 5)
    if (j === 6)
      return tool(
        'Mesma mesa, pontos de partida diferentes',
        svg(
          circle(200, 95, 52, teal) +
            join(6, (k) =>
              txt(
                200 + 90 * Math.cos((k * Math.PI) / 3),
                100 + 86 * Math.sin((k * Math.PI) / 3),
                letters[(k + x) % 6],
              ),
            ),
        ),
        knob('x', 'Girar', 1, 0, 5),
      )
    if (j === 9)
      return ti(
        'Use o complementar',
        ['Posições', 'Total', 'Sem o 7'],
        [(x) => x, (x) => 10 ** x, (x) => 9 ** x],
        1,
        4,
        2,
      )
    return digitBoard(['BANANA', '', 'ARARA', '', 'AABBB', '1122'][j])
  }
  if (i === 4) {
    if (j === 0)
      return ti(
        'Escolha a unidade',
        ['Número', '4 × soma'],
        [(x) => 10 + x, (x) => 4 * (1 + x)],
        0,
        9,
        0,
      )
    if (j === 1)
      return ti(
        'Substitua d',
        ['5d3', 'Soma dos dígitos', 'Resto por 9'],
        [(x) => 503 + 10 * x, (x) => 8 + x, (x) => (503 + 10 * x) % 9],
        0,
        9,
      )
    if (j === 2)
      return tool(
        'Ative as potências de 2',
        vmGrid(
          4,
          [8, 4, 2, 1].map((t) => btn(t, "mark('bits'," + t + ')', s.bits?.includes(t))),
        ) + noteV('Soma · ' + sum(s.bits || [])),
      )
    if (j === 3)
      return ti(
        'Troque dezena e unidade',
        ['Original', 'Trocado', 'Diferença'],
        [(x) => 10 * x + 3, (x) => 30 + x, (x) => 9 * x - 27],
        1,
        9,
      )
    if (j === 5)
      return ti(
        'Observe a unidade em base 5',
        ['Número', 'Quociente', 'Resto'],
        [(x) => x, (x) => Math.floor(x / 5), (x) => x % 5],
        2000,
        2030,
        2020,
      )
    if (j === 9)
      return (
        ti(
          'Procure uma combinação',
          ['4a', '6b', 'Soma'],
          [(x) => 4 * x, 6 * v, (x) => 4 * x + 6 * v],
        ) + knob('v', 'b', 2, -5, 5)
      )
    return ti(
      'Investigue os algarismos',
      ['Número', 'Soma', 'Resto por 11', 'Ocorrências de 7'],
      [
        (x) => x,
        (x) => sum([...String(x)].map(Number)),
        (x) => x % 11,
        (x) => String(x).split('7').length - 1,
      ],
      j === 4 ? 100 : 1,
      j === 6 ? 100 : 999,
      j === 4 ? 102 : 17,
    )
  }
  if (i === 5) {
    if (j === 0) {
      const units = s.x ?? 10
      return tool(
        'Receita = x(50 − x)',
        svg(
          line(30, 160, 368, 160, blue, 2) +
            line(30, 20, 30, 160, blue, 2) +
            join(50, (t) =>
              line(
                30 + t * 6.6,
                160 - t * (50 - t) * 0.21,
                30 + (t + 1) * 6.6,
                160 - (t + 1) * (49 - t) * 0.21,
                teal,
                3,
              ),
            ) +
            point(30 + units * 6.6, 160 - units * (50 - units) * 0.21, 7, pink) +
            txt(30, 181, 0) +
            txt(360, 181, 50),
        ) + noteV('Preço R$ ' + (50 - units) + '　Receita R$ ' + units * (50 - units)),
        knob('x', 'Unidades', 10, 0, 50),
        num('x', 'x', units, 0, 50),
      )
    }
    if (j === 1) return ti('Entrada e saída', ['x', '2x + 3'], [(x) => x, (x) => 2 * x + 3])
    if (j === 2 || j === 9)
      return ti(
        j === 2 ? 'Custo dos planos em reais' : 'Exemplo de aluguel por dia',
        ['Períodos', 'Plano A', 'Plano B'],
        [
          (x) => x,
          j === 2 ? (x) => 30 + 0.5 * x : (x) => 40 + 10 * x,
          j === 2 ? (x) => 0.8 * x : (x) => 18 * x,
        ],
        0,
        200,
        j === 2 ? 60 : 3,
      )
    if (j === 3)
      return ti(
        'Troque a ordem das operações',
        ['g(f(x))', 'f(g(x))'],
        [(x) => 2 * (x + 1), (x) => 2 * x + 1],
      )
    if (j === 4)
      return ti(
        'Escalas de temperatura',
        ['°C', '°F'],
        [(x) => x, (x) => 1.8 * x + 32],
        -80,
        150,
        0,
      )
    if (j <= 6)
      return traceA('h(t) = −5t² + 20t', (t) => -5 * t * t + 20 * t, 'Tempo', 1, 0, 4, null, 22)
    return ti(
      'Até quando o modelo vale?',
      ['Dias', 'Crescimento (cm)'],
      [(x) => x, (x) => 2 * x],
      1,
      365,
      7,
    )
  }
  if (i === 6) {
    if (j === 9) return scalePanel(3, 2, s.k ?? 2)
    if (j === 1) {
      n = s.n ?? 60
      return tool(
        'Quatro lados iguais',
        svg(
          poly(
            '50,148 190,148 ' +
              (190 + 140 * Math.cos(rad(n))) +
              ',' +
              (148 - 140 * Math.sin(rad(n))) +
              ' ' +
              (50 + 140 * Math.cos(rad(n))) +
              ',' +
              (148 - 140 * Math.sin(rad(n))),
            blue,
          ),
        ),
        step('n', 'Ângulo', s.n ?? 60, 30, 90, 5),
      )
    }
    if (j === 2)
      return ti(
        'Desigualdade triangular',
        ['Terceiro lado', '7 + x > 10', '7 + 10 > x'],
        [(x) => x, (x) => (x + 7 > 10 ? 'sim' : 'não'), (x) => (x < 17 ? 'sim' : 'não')],
        1,
        19,
        4,
      )
    if (j === 4)
      return tool(
        'Conte a partir de um vértice',
        polygonArt(s.n ?? 10) + noteV('Quantas diagonais saem de cada vértice?'),
        knob('n', 'Lados', 10, 3, 12),
      )
    if (j === 5)
      return tool(
        'Compare as diagonais',
        svg(
          box(55, 30, 290, 12 * n, teal) +
            line(55, 30, 345, 30 + 12 * n, blue) +
            line(55, 30 + 12 * n, 345, 30, pink),
        ),
        knob('n', 'Altura', 3, 1, 12),
      )
    if (j === 6)
      return ti('Altura sobre a hipotenusa', ['h²', '4 × 9'], [(x) => x * x, 36], 1, 10, 3)
    return triangleA()
  }
  if (i === 7) {
    if (j === 4)
      return ti(
        'Bernoulli com x = 0,1',
        ['(1 + x)ⁿ', '1 + nx'],
        [(n) => 1.1 ** n, (n) => 1 + 0.1 * n],
        1,
        16,
        2,
      )
    if (j >= 5 && j < 8)
      return ti(
        'Compare os dois crescimentos',
        ['n!', '2ⁿ'],
        [(x) => range(x).reduce((p, k) => p * (k + 1), 1), (x) => 2 ** x],
        1,
        10,
        2,
      )
    const terms = range(n).map((k) =>
      j === 2
        ? (k + 1) * (k + 2)
        : j === 3
          ? 1 / ((k + 1) * (k + 2))
          : j === 9
            ? 2 * k + 1
            : (k + 1) ** 2,
    )
    return tool(
      'Acrescente uma parcela',
      big(terms.map(dec).join(' + ')) + noteV('Soma parcial · ' + dec(sum(terms))),
      knob('n', 'Termos', 3, 1, 9),
    )
  }
  if (i === 8) {
    if (j < 2)
      return ti(
        'Recorrência de Hanói',
        ['H(n−1)', '2H(n−1) + 1'],
        [(n) => 2 ** (n - 1) - 1, (n) => 2 ** n - 1],
        1,
        10,
        2,
      )
    if (j <= 3)
      return ti(
        'Divida em quadrantes',
        ['Lado', 'Casas livres'],
        [(n) => 2 ** n, (n) => 4 ** n - 1],
        1,
        5,
        1,
      )
    if (j <= 6)
      return ti(
        j === 6 ? 'Torneio' : 'Regiões do plano',
        ['n', 'Total'],
        [(x) => x, j === 6 ? (n) => (n * (n - 1)) / 2 : (n) => 1 + (n * (n + 1)) / 2],
        1,
        12,
        3,
      )
    return tool(
      'Dominós · toque para criar uma falha',
      vmGrid(
        6,
        range(6).map((k) => btn(k + 1, 'edit({skip:' + k + '})', k < (s.skip ?? 6))),
      ) + noteV('A cadeia só avança até a primeira falha.'),
      btn('Restaurar', 'edit({skip:6})'),
    )
  }
  if (i === 9) {
    if (j === 1)
      return ti(
        'Teste n² + n + 17',
        ['Valor', 'Fatoração'],
        [(n) => n * n + n + 17, (n) => factorize(n * n + n + 17)],
        0,
        60,
        1,
      )
    if (j === 3 || j === 4)
      return tool(
        'Combine notas de 3 e 5',
        big('3 × ' + x + ' + 5 × ' + v + ' = ' + (3 * x + 5 * v)),
        knob('x', 'Notas de 3', 1, 0, 10),
        knob('v', 'Notas de 5', 2, 0, 10),
      )
    if (j === 6)
      return ti(
        'Números de Fermat',
        ['n', '2^(2ⁿ) + 1'],
        [(x) => x, (x) => 2 ** (2 ** x) + 1],
        0,
        5,
        0,
      )
    if (j === 0 || j === 9)
      return tool('Pontos da circunferência', sumChart(n), knob('n', 'Pontos', 3, 2, 8))
    if (j === 5) {
      const k = s.mode || 0
      return tool(
        'Existe um próximo caso?',
        tab(['Uma soma', 'Uma desigualdade', 'Triângulos']) +
          big(['1 + 2 + … + n', '2ⁿ > n', 'A + B + C = 180°'][k]) +
          noteV(
            [
              'Depois de n = 4 vem n = 5. A soma ganha a parcela 5.',
              'Depois de n = 4 vem n = 5. O lado esquerdo dobra.',
              'Depois do triângulo de lados 3, 4 e 5, qual é o próximo?',
            ][k],
          ),
      )
    }
    if (j === 7) return classic(8, 7)
    return ti(
      'Regras que coincidem só no início',
      ['n', 'A', 'B'],
      [(x) => x, (x) => 2 * x, (x) => 2 * x + range(5).reduce((v, k) => v * (x - k - 1), 1)],
      1,
      9,
      1,
    )
  }
  if (i === 16) {
    if (j === 2) return venn(100, 40, 30, 15)
    if (j === 3)
      return tool(
        'Dez partes de mesma chance',
        svg(
          join(10, (k) =>
            box(22 + k * 36, 62, 32, 56, k < 3 ? '#aad9f5' : k < 8 ? '#f3b8d0' : '#e8eef8'),
          ) + join(8, (k) => txt(38 + k * 36, 96, k < 3 ? 'A' : 'B')),
        ) + noteV('Cada parte vale 0,1. Nenhuma parte é de A e de B ao mesmo tempo.'),
      )
    if (j === 5)
      return tool(
        'A nas colunas azuis, B nas linhas rosas',
        svg(
          join(100, (k) => {
            const A = k % 10 < 5,
              B = k < 40
            return box(
              112 + (k % 10) * 18,
              6 + Math.floor(k / 10) * 18,
              16,
              16,
              A && B ? '#7a4fa3' : A ? '#aad9f5' : B ? '#f3b8d0' : '#e8eef8',
            )
          }),
        ) + noteV('São 100 quadradinhos, cada um vale 0,01. O roxo é A e B ao mesmo tempo.'),
      )
    if (j === 7) {
      const A = s.pa ?? 3,
        B = Math.min(s.pb ?? 5, 10 - A)
      return tool(
        'Dois eventos que nunca acontecem juntos',
        calc(
          ['P(A)', dec(A / 10)],
          ['P(B)', dec(B / 10)],
          ['P(A e B)', '0'],
          ['P(A) × P(B)', dec((A * B) / 100)],
        ) + noteV('Para serem independentes, P(A e B) teria de ser igual a P(A) × P(B).'),
        step('pa', 'A, em décimos', A, 1, 9),
        step('pb', 'B, em décimos', B, 1, 10 - A),
      )
    }
    if (j === 9)
      return tool(
        'Marque os casos favoráveis',
        vmGrid(
          2,
          ['Cara · cara', 'Cara · coroa', 'Coroa · cara', 'Coroa · coroa'].map((v, k) =>
            btn(v, "mark('marks'," + k + ')', s.marks?.includes(k)),
          ),
        ),
      )
    const p = [0.3, 1 / 6, 0, 0, 0.1, 0, 0.8][j],
      t = s.n ?? 2
    return tool(
      'Ensaios independentes',
      calc(
        ['Sem ocorrência', dec((1 - p) ** t)],
        ['Todas', dec(p ** t)],
        ['Exatamente uma', dec(t * p * (1 - p) ** (t - 1))],
      ),
      knob('n', 'Ensaios', 2, 1, 6),
    )
  }
  if (i === 17) {
    if (j === 6 || j === 9)
      return ti(
        'Dois padrões possíveis',
        ['Posição', 'Regra A', 'Regra B'],
        [(x) => x, (x) => 2 ** x, (x) => 2 ** x + (x - 1) * (x - 2) * (x - 3)],
        1,
        8,
        1,
      )
    return ti(
      [
        'Aumento anual',
        'Depósitos',
        'Dobras · milímetros',
        'Lago · fração da área',
        'Duas progressões',
        'Carro · reais',
        '',
        'Crescimento projetado',
      ][j],
      j === 4 || j === 0 ? ['Período', 'A', 'B'] : ['Período', 'Valor'],
      [
        (x) => x,
        [
          (x) => 2000 + 100 * x,
          (x) => (x * (100 + (x - 1) * 10)) / 2,
          (x) => 0.1 * 2 ** x,
          (x) => 2 ** (x - 30),
          (x) => 1 + 3 * (x - 1),
          (x) => 50000 * 0.8 ** x,
          null,
          (x) => 1.2 ** x,
        ][j],
        j === 0 ? (x) => 2000 * 1.05 ** x : (x) => 2 ** (x - 1),
      ],
      1,
      30,
      j === 3 ? 28 : 2,
    )
  }
}
// 21.1: os casos marcados precisam cobrir todos os inteiros.
function caseCover() {
  const cases = {
      Pares: (n) => n % 2 === 0,
      Ímpares: (n) => n % 2 !== 0,
      Positivos: (n) => n > 0,
      Negativos: (n) => n < 0,
      Primos: (n) => [2, 3, 5, 7].includes(n),
      Compostos: (n) => [4, 6, 8].includes(n),
    },
    names = Object.keys(cases),
    marked = S.marks || [],
    list = range(13).map((k) => k - 4),
    inside = (n) => marked.some((k) => cases[names[k]](n)),
    left = list.filter((n) => !inside(n))
  return tool(
    'Marque os casos e veja quem fica de fora',
    vmGrid(
      3,
      names.map((t, k) => btn(t, "mark('marks'," + k + ')', marked.includes(k))),
    ) +
      row(...list.map((n) => chip(n < 0 ? '−' + -n : n, inside(n) ? '#ffe3a0' : '#e6f2ff'))) +
      noteV(
        !marked.length
          ? 'Cada caso marcado pinta os números que ele cobre.'
          : left.length
            ? 'Ainda sem caso: ' + left.map((n) => (n < 0 ? '−' + -n : n)).join('; ')
            : 'Todos estes números têm caso.',
      ),
    btn('Limpar', 'edit({marks:[]})'),
  )
}
function combine(j) {
  const a = S.values || range(10).map((k) => k + 1)
  if (S.sel == null || S.sel === j) return edit({ sel: S.sel === j ? null : j })
  const v = D.j === 4 ? a[j] + a[S.sel] : Math.abs(a[j] - a[S.sel])
  edit({ sel: null, values: [...a.filter((_, k) => k !== j && k !== S.sel), v] })
}
function chess() {
  return tool(
    'Toque nas casas que deseja remover',
    matrix(
      6,
      36,
      (k) => cell(sqColor(k) ? '◆' : '◇', "mark('marks'," + k + ')', S.marks?.includes(k)),
      36,
    ) +
      noteV(
        'Removidas de cada cor · ' +
          [0, 1].map((c) => (S.marks || []).filter((k) => sqColor(k) === c).length).join(' e '),
      ),
  )
}
function sqColor(k) {
  return (k + Math.floor(k / 6)) % 2
}
function recordCode() {
  const u = S.used || [],
    word = u.map((k) => S.alphabet?.[k]).join('')
  if (!word) return
  if (D.i >= 102 && D.i <= 105 && word.startsWith('0'))
    return msg(
      'O zero à esquerda não cria uma centena. Reorganize os algarismos para formar um número de três ordens.',
    )
  if ([104, 105].includes(D.i) && word.at(-1) % 2)
    return msg(word + ' é ímpar. A pergunta pede só os números pares.')
  if (D.i === 3 && D.j === 2 && !word.startsWith('R'))
    return msg('Teste uma palavra que comece com R.')
  if (S.words?.includes(word))
    return msg('Esse caso já está registrado. Troque duas posições e confira se o resultado muda.')
  edit({ used: [], words: [...(S.words || []), word] })
}
function digitBoard(str) {
  const u = S.used || [],
    words = S.words || [],
    names = ['Centena', 'Dezena', 'Unidade'],
    repeats = [103, 105].includes(D.i)
  const boxes =
    '<div class="digitrow">' +
    join(
      str.length,
      (k) =>
        '<div class="' +
        (u[k] != null ? 'placed' : '') +
        '">' +
        (str.length === 3 ? '<span>' + names[k] + '</span>' : '') +
        '<strong>' +
        (str[u[k]] ?? '·') +
        '</strong></div>',
    ) +
    '</div>'
  return tool(
    'Monte e registre casos distintos',
    boxes +
      '<div class="chain digitKeys">' +
      [...str]
        .map((a, k) =>
          btn(
            a,
            "edit({alphabet:'" + str + "',used:[...(S.used||[])," + k + ']})',
            u.includes(k),
            (repeats ? u.length === str.length : u.includes(k)) ? 'disabled' : '',
          ),
        )
        .join('') +
      '</div>' +
      noteV(
        words.length
          ? 'Casos registrados · ' + words.length
          : 'Toque nos símbolos na ordem desejada.',
      ) +
      inventory(str, words) +
      '<div class="shelfLog">' +
      words.map((w) => '<b>' + esc(w) + '</b>').join('') +
      '</div>',
    btn('Desfazer', 'edit({used:S.used.slice(0,-1)})', false, u.length ? '' : 'disabled'),
    btn('Registrar', 'recordCode()', false, u.length === str.length ? '' : 'disabled'),
    btn('Limpar', 'edit({used:[]})', false, u.length ? '' : 'disabled'),
  )
}
function tally(n) {
  const log = S.log || {}
  const divs = range(n)
    .map((k) => k + 1)
    .filter((k) => n % k === 0)
  edit({ log: { ...log, [n]: divs.length } })
}
function divLog(n) {
  const entries = Object.entries(S.log || {})
  return (
    row(btn('Registrar ' + n, 'tally(' + n + ')', false, S.log?.[n] ? 'disabled' : '')) +
    (entries.length
      ? '<div class="logTable"><table><thead><tr><th>n</th><th>Divisores</th><th>Fatores</th></tr></thead><tbody>' +
        entries
          .map(
            ([k, v]) =>
              '<tr><td>' + k + '</td><td>' + v + '</td><td>' + factorize(+k) + '</td></tr>',
          )
          .join('') +
        '</tbody></table></div>'
      : '')
  )
}
function seriesChart(x, r, d, k) {
  const lines = [range(10).map((t) => x + t * d), range(10).map((t) => x * (1 + r / 100) ** t)]
  const top = Math.max(1, ...lines.flat()),
    X = (j) => 50 + j * 35,
    Y = (y) => 146 - (y * 118) / top
  return (
    '<svg class="slopechart" role="img" aria-label="Dois modelos do período zero ao nove" viewBox="0 0 400 178">' +
    line(50, 14, 50, 146, '#92abc4', 2) +
    line(50, 146, 370, 146, '#92abc4', 2) +
    txt(23, 30, Math.round(top)) +
    join(10, (j) => txt(X(j), 167, j)) +
    lines
      .map((list, i) =>
        list
          .map(
            (v, j) =>
              (j ? line(X(j - 1), Y(list[j - 1]), X(j), Y(v), i ? pink : teal, 3) : '') +
              point(X(j), Y(v), j === k ? 6 : 3, i ? pink : teal),
          )
          .join(''),
      )
      .join('') +
    '</svg>'
  )
}
function projectModel(i) {
  if (i < 10 || i > 15 || D.j === 0) return {}
  const prev = book.draft[data.findIndex((y) => y.i === i && y.j === D.j - 1)]?.S
  if (!prev) return {}
  const copy = structuredClone(prev)
  for (const key of [
    'firstTry',
    'before',
    'said',
    'tries',
    'reviewed',
    'lacking',
    'labFeedback',
    'touched',
    'helped',
  ])
    delete copy[key]
  return copy
}
function sumChart(n) {
  const p = range(n).map((k) => {
    const angle = rad((k * 360) / n - 90 + k * k * 0.37)
    return [200 + 78 * Math.cos(angle), 94 + 78 * Math.sin(angle)]
  })
  return svg(
    circle(200, 94, 78, teal) +
      p
        .map(
          ([x, y], k) =>
            p
              .slice(k + 1)
              .map(([u, v]) => line(x, y, u, v, blue, 2))
              .join('') + point(x, y, 5, pink),
        )
        .join(''),
  )
}

function focusReview() {
  const el = get('answer')
  stage.scrollTop = 0
  if (el.getBoundingClientRect().bottom > stage.getBoundingClientRect().bottom)
    stage.scrollTop = Math.max(
      0,
      el.getBoundingClientRect().top - stage.getBoundingClientRect().top - 38,
    )
  el.querySelector('.self button')?.focus({ preventScroll: true })
}
function remapGrid(o) {
  if (D.i === 13) {
    if (o.a != null) o.c = +Math.min(o.a - 0.1, S.c ?? 1).toFixed(1)
    if (o.b != null) o.d = +Math.min(o.b - 0.1, S.d ?? 2).toFixed(1)
  }
  if (D.i !== 10 || !S.ban || (!('b' in o) && !('a' in o))) return
  const w = S.b ?? 4,
    W = o.b ?? w,
    H = o.a ?? S.a ?? 3
  o.ban = S.ban
    .filter((t) => t % w < W && Math.floor(t / w) < H)
    .map((t) => Math.floor(t / w) * W + (t % w))
}
function inventory(str, w) {
  if (D.i < 102 || D.i > 105 || !w.length) return ''
  const starts = [...str].filter((x) => x !== '0')
  return (
    '<div class="inventory">' +
    starts
      .map((n) => {
        const size = w.filter((x) => x.startsWith(n)).length
        return (
          '<span>Centena ' +
          n +
          ' <b>' +
          size +
          ' ' +
          (size === 1 ? 'caso' : 'casos') +
          '</b></span>'
        )
      })
      .join('') +
    '</div>' +
    noteV('Compare as duas últimas posições em cada grupo.')
  )
}
/** O que falta na montagem da prova. `needs` guarda os pares [antes, depois]. */
function proofMiss() {
  const p = D.scene,
    s = S.steps
  if (p.givenSteps)
    return s.length ? p.wrong[s[0]] : 'Toque na linha em que a conta deixa de valer.'
  if (!s.length) return 'Toque nas ideias, uma por uma, na ordem em que uma leva à outra.'
  if (s.length < p.cards.length)
    return 'Você usou ' + s.length + ' de ' + p.cards.length + ' ideias. Ponha todas em ordem.'
  const [a, b] =
    p.needs
      .filter(([a, b]) => s.indexOf(a) > s.indexOf(b))
      .sort((x, y) => s.indexOf(x[1]) - s.indexOf(y[1]))[0] || []
  return b == null
    ? ''
    : 'A ideia que você pôs em ' +
        (s.indexOf(b) + 1) +
        'º lugar usa outra que só veio depois: “' +
        p.cards[a] +
        '”'
}
function proofCheck(p, s) {
  if (!review && !win) return ''
  return noteV(
    p.givenSteps
      ? 'Você marcou a divisão por a − b.'
      : s.every((x, k) => x === k)
        ? 'A sua ordem é a mesma do exemplo.'
        : 'A sua ordem é diferente da do exemplo, e também serve.',
  )
}
function arcMark(x, y, start, end, r, c) {
  const q = (a) => [x + Math.cos(a) * r, y + Math.sin(a) * r].join(' ')
  return (
    '<path d="M' +
    q(start) +
    ' A' +
    r +
    ' ' +
    r +
    ' 0 0 1 ' +
    q(end) +
    '" stroke="' +
    c +
    '" stroke-width="3" fill="none"/>'
  )
}
function revised(i, j) {
  if (i === 133) return profiles()
  if ([42, 53, 54].includes(i)) return truthModel(i)
  if ((i >= 82 && i <= 85) || (i >= 124 && i <= 127)) return collectGroups(i)
  if (i === 86) return diceStudy()
  if (i === 16 && [0, 1, 4, 6].includes(j)) return trials(j)
  if (i === 68 || i === 71) {
    const u = 94 + (S.x ?? 4) * 19,
      alpha = Math.atan2(128, u - 46),
      beta = Math.atan2(128, 308 - u),
      dg = (a) => dec(Math.round((a * 1800) / Math.PI) / 10) + '°'
    const art = poly('46,150 308,150 ' + u + ',22', blue)
    if (i === 68)
      return tool(
        'Ângulo externo em B',
        svg(
          art +
            line(308, 150, 389, 150, teal) +
            arcMark(46, 150, -alpha, 0, 30, teal) +
            arcMark(u, 22, beta, Math.PI - alpha, 28, teal) +
            arcMark(308, 150, beta - Math.PI, 0, 34, pink) +
            txt(46, 174, 'A') +
            txt(308, 174, 'B') +
            txt(u - 20, 21, 'C'),
        ) +
          noteV(
            'A ≈ ' +
              dg(alpha) +
              '　C ≈ ' +
              dg(Math.PI - alpha - beta) +
              '　Externo ≈ ' +
              dg(Math.PI - beta),
          ),
        knob('x', 'Vértice C', 4, 0, 10),
      )
    const m = (46 + u) / 2,
      n = m + 131
    return tool(
      'M e N são os pontos médios',
      svg(
        art +
          line(m, 86, n, 86, pink) +
          point(m, 86, 5, pink) +
          point(n, 86, 5, pink) +
          txt(m - 17, 86, 'M') +
          txt(n + 17, 86, 'N') +
          txt(177, 174, 'Base = 2') +
          txt(m + 65, 112, 'MN = 1'),
      ),
      knob('x', 'Vértice', 4, 0, 10),
    )
  }
  if (i !== 6) return
  if (j === 0) {
    const w = 66 + 16 * (S.half ?? 4),
      a = Math.atan2(w, 124),
      m = 200
    return tool(
      'AD divide o ângulo A em dois iguais',
      svg(
        poly(m - w + ',152 ' + (m + w) + ',152 200,28', blue) +
          line(m, 28, m, 152, pink) +
          [-1, 1]
            .map((s) =>
              line(
                m + (s * w) / 2 - 7,
                90 - (s * w) / 18,
                m + (s * w) / 2 + 7,
                90 + (s * w) / 18,
                teal,
                4,
              ),
            )
            .join('') +
          arcMark(m, 28, Math.PI / 2 - a, Math.PI / 2, 30, pink) +
          arcMark(m, 28, Math.PI / 2, Math.PI / 2 + a, 30, pink) +
          txt(200, 19, 'A') +
          txt(m - w, 176, 'B') +
          txt(m + w, 176, 'C') +
          txt(m, 176, 'D'),
      ) + noteV('AB = AC'),
      knob('half', 'Meia base', 4, 1, 6),
    )
  }
  if (j === 3) {
    const angle = S.angle ?? 30,
      a = (angle * Math.PI) / 180,
      x = 8 * Math.cos(a),
      y = Math.sqrt(25 - (8 * Math.sin(a)) ** 2),
      p = 75,
      B = p + 8 * 23
    let art =
      line(p, 163, B, 163, blue) +
      line(
        p,
        163,
        p + Math.min(330, 155 / Math.sin(a)) * Math.cos(a),
        163 - Math.min(330, 155 / Math.sin(a)) * Math.sin(a),
        '#a3b8c9',
        2,
      ) +
      txt(p, 184, 'A') +
      txt(B, 184, 'B') +
      arcMark(p, 163, -a, 0, 40, teal)
    for (const t of [0, 1]) {
      if (S.only && S.only !== t + 1) continue
      const d = x + (t ? y : -y),
        X = p + 23 * d * Math.cos(a),
        Y = 163 - 23 * d * Math.sin(a),
        c = t ? pink : blue
      art +=
        line(p, 163, X, Y, c, 2) +
        line(X, Y, B, 163, c, 3) +
        point(X, Y, 5, c) +
        txt(X, Y - 10, t ? 'D' : 'C')
    }
    return tool(
      'Dois triângulos com o mesmo ângulo A',
      svg(art) + noteV('AB = 8') + noteV('BC = 5 e BD = 5'),
      step('angle', 'Ângulo A (°)', angle, 20, 38, 2),
      ...['Ambos', 'ABC', 'ABD'].map((s, k) =>
        btn(s, 'edit({only:' + k + '})', (S.only ?? 0) === k),
      ),
    )
  }
  if (j === 6) {
    const h = S.ht ?? 3,
      y = 154 - 13 * h
    return tool(
      'Ajuste h até obter um ângulo reto no topo',
      svg(
        poly('105,154 274,154 157,' + y, blue) +
          line(157, 154, 157, y, pink) +
          line(157, 143, 168, 143, teal) +
          line(168, 143, 168, 154, teal) +
          txt(131, 178, '4') +
          txt(215, 178, '9') +
          txt(172, 156 - h * 6, 'h'),
      ) +
        noteV(
          win
            ? 'h² = 4 × 9 = 36'
            : 'Ângulo no topo ≈ ' +
                dec(((Math.atan(4 / h) + Math.atan(9 / h)) * 180) / Math.PI) +
                '°',
        ),
      knob('ht', 'Altura h', 3, 1, 10),
    )
  }
  if (j === 7) {
    const a = S.angle ?? 89,
      x = 115 + 130 * Math.cos((a * Math.PI) / 180),
      y = 158 - 130 * Math.sin((a * Math.PI) / 180)
    return tool(
      'O que a figura permite afirmar?',
      svg(
        line(115, 158, 302, 158, blue) +
          line(115, 158, x, y, blue) +
          arcMark(115, 158, (-a * Math.PI) / 180, 0, 32, pink) +
          txt(215, 97, S.showAngle ? a + '°' : '?'),
      ),
      btn(S.showAngle ? 'Ocultar medida' : 'Medir', 'edit({showAngle:!S.showAngle})'),
      btn(
        'Outro desenho',
        'edit({angle:' + (a === 89 ? 90 : a === 90 ? 91 : 89) + ',showAngle:false})',
      ),
    )
  }
}
function profiles() {
  const h = S.h || [2, 2, 2, 2],
    f = [Math.max(h[0], h[2]), Math.max(h[1], h[3])],
    l = [Math.max(h[0], h[1]), Math.max(h[2], h[3])]
  const profile = (title, arr) =>
    '<div class="profile">' +
    title +
    '<div>' +
    join(
      4,
      (k) => '<i class="' + (arr[k % 2] >= 2 - Math.floor(k / 2) ? 'filled' : '') + '"></i>',
    ) +
    '</div>' +
    arr.join(' e ') +
    '</div>'
  return tool(
    'Toque na base para variar as alturas',
    '<div class="profiles">' +
      profile('Frente', f) +
      blocks(
        2,
        2,
        2,
        range(8).map((k) => (k < 4 * h[k % 4] ? 1 : 0)),
      ) +
      profile('Lado', l) +
      '</div>' +
      vmGrid(
        2,
        h.map((v, k) =>
          btn(
            ['A', 'B', 'C', 'D'][k] + ' · ' + v,
            'edit({h:[' + h.map((a, j) => (k === j ? (v + 1) % 3 : a)) + ']})',
          ),
        ),
        'piles',
      ) +
      noteV(
        sum(h) +
          ' cubos · ' +
          (f.concat(l).every((v) => v === 2)
            ? 'As duas vistas coincidem com o alvo.'
            : 'Confira as colunas de cada vista.'),
      ),
    btn('Esvaziar', 'edit({h:[0,0,0,0]})'),
    btn('Preencher', 'edit({h:[2,2,2,2]})'),
  )
}
function trialData(j) {
  return {
    0: [0.3, 'Chuva', 'Sem chuva', 2, (k) => k === 0, 'Nenhum dia de chuva'],
    1: [1 / 6, 'Seis', 'Outro', 3, (k) => k >= 1, 'Pelo menos um 6'],
    4: [0.1, 'Falha', 'Funciona', 2, (k) => k >= 1, 'Máquina parada'],
    6: [0.8, 'Acerto', 'Erro', 2, (k) => k === 1, 'Um acerto'],
  }[j]
}
function simulate(j) {
  const [p, , , n, test] = trialData(j)
  let hits = S.hits || 0
  for (let k = 0; k < 100; k++) if (test(range(n).filter(() => Math.random() < p).length)) hits++
  edit({ hits, total: (S.total || 0) + 100 })
}
function trials(j) {
  const [p, y, n, m, hit, label] = trialData(j),
    chosen = S.paths || [],
    a = ['30%', '1/6', 0, 0, '10%', 0, '80%'][j],
    b = ['70%', '5/6', 0, 0, '90%', 0, '20%'][j]
  const cards = range(2 ** m).map((k) =>
    btn(
      range(m)
        .map((t) => ((k >> t) & 1 ? y : n))
        .join(' · '),
      "mark('paths'," + k + ')',
      chosen.includes(k),
    ),
  )
  const report = chosen.length
    ? 'Último caminho · ' +
      range(m)
        .map((t) => ((chosen.at(-1) >> t) & 1 ? a : b))
        .join(' × ')
    : 'Marque os caminhos favoráveis. Eles têm o mesmo peso?'
  return tool(
    label + ' · ' + y + ' ' + a + ' / ' + n + ' ' + b,
    vmGrid(2, cards, 'paths') +
      noteV(report) +
      (S.total
        ? noteV(
            'Frequência observada · ' +
              S.hits +
              ' em ' +
              S.total +
              ' (' +
              dec((S.hits * 100) / S.total) +
              '%)',
          )
        : ''),
    btn('Simular 100 vezes', 'simulate(' + j + ')'),
    btn(
      'Limpar testes',
      'edit({total:0,hits:0,paths:[]})',
      false,
      chosen.length || S.total ? '' : 'disabled',
    ),
  )
}
function diceStudy() {
  const goal = S.goal ?? 7,
    marks = S.marks || [],
    total = (k) => 2 + Math.floor(k / 6) + (k % 6)
  return tool(
    'Dados A e B · marque os pares de soma ' + goal + '',
    vmGrid(
      6,
      range(36).map((k) =>
        btn(
          1 + Math.floor(k / 6) + ', ' + (1 + (k % 6)),
          "mark('marks'," + k + ')',
          marks.includes(k),
          'aria-label="Dado A ' + (1 + Math.floor(k / 6)) + ', dado B ' + (1 + (k % 6)) + '"',
        ),
      ),
      'dicePairs',
    ) +
      noteV(
        'Pares com soma 2: ' +
          marks.filter((k) => total(k) === 2).length +
          '　Pares com soma 7: ' +
          marks.filter((k) => total(k) === 7).length,
      ) +
      (marks.length
        ? noteV(
            'Último par marcado: ' +
              (1 + Math.floor(marks.at(-1) / 6)) +
              ' + ' +
              (1 + (marks.at(-1) % 6)) +
              ' = ' +
              total(marks.at(-1)),
          )
        : ''),
    btn('Soma 2', 'edit({goal:2})', goal === 2),
    btn('Soma 7', 'edit({goal:7})', goal === 7),
    btn('Limpar', 'edit({marks:[]})'),
  )
}
function roomModel() {
  const a = S.a ?? 3,
    b = S.b ?? 4,
    k = S.k ?? 2,
    c = Math.min(a - 0.1, S.c ?? 1),
    d = Math.min(b - 0.1, S.d ?? 2),
    w = Math.min(280 / a, 132 / b),
    x = 200 - (w * a) / 2,
    y = 27,
    X = x + a * w,
    Y = y + b * w,
    u = X - c * w,
    v = y + d * w
  const cut = S.cut ?? true,
    C = cut ? c : 0,
    F = cut ? d : 0
  const unit = (w * k) / 4
  let art =
    '<defs><pattern id="cmgrid" patternUnits="userSpaceOnUse" x="' +
    x +
    '" y="' +
    y +
    '" width="' +
    unit +
    '" height="' +
    unit +
    '"><path d="M0 ' +
    unit +
    'V0H' +
    unit +
    '" fill="none" stroke="#456a87" stroke-width="1"/></pattern></defs>'
  art += poly(
    x +
      ',' +
      y +
      ' ' +
      (cut ? u : x + a * w) +
      ',' +
      y +
      ' ' +
      (cut ? u : X) +
      ',' +
      (cut ? v : y) +
      ' ' +
      X +
      ',' +
      (cut ? v : y) +
      ' ' +
      X +
      ',' +
      Y +
      ' ' +
      x +
      ',' +
      Y,
    teal,
  )
  art +=
    '<rect x="' +
    x +
    '" y="' +
    y +
    '" width="' +
    a * w +
    '" height="' +
    b * w +
    '" fill="url(#cmgrid)"/>'
  if (cut)
    art += S.bySum
      ? line(x, v, u, v, pink, 3)
      : '<path d="M' +
        u +
        ' ' +
        y +
        'H' +
        X +
        'V' +
        v +
        '" stroke-dasharray="5 3" stroke="' +
        pink +
        '" stroke-width="2" fill="none"/>'
  art +=
    txt(200, 19, dec((a * 4) / k) + ' cm') +
    txt(X + 34, y + (b * w) / 2 + 5, dec((b * 4) / k) + ' cm') +
    txt(200, 183, 'Malha de 1 cm · escala 1 : ' + 25 * k)
  const rule = S.bySum
    ? dec(a - C) + ' × ' + dec(F) + ' + ' + dec(a) + ' × ' + dec(b - F)
    : dec(a) + ' × ' + dec(b) + ' − ' + dec(C) + ' × ' + dec(F)
  return tool(
    'Planta da sala · mude as medidas',
    svg(art) + noteV((cut ? rule : dec(a) + ' × ' + dec(b)) + ' = ' + dec(a * b - C * F) + ' m²'),
    num('a', 'Largura', a, 1, 15, 0.1),
    num('b', 'Fundo', b, 1, 15, 0.1),
    flex(
      btn(
        '−',
        'edit({k:' + (k - 1) + '})',
        false,
        k === 1 ? 'disabled' : 'aria-label="Diminuir denominador da escala"',
      ) +
        '<b>1 : ' +
        25 * k +
        '</b>' +
        btn(
          '+',
          'edit({k:' + (k + 1) + '})',
          false,
          k === 8 ? 'disabled' : 'aria-label="Aumentar denominador da escala"',
        ),
    ),
    btn(cut ? 'Sem recorte' : 'Incluir recorte', 'edit({cut:!(' + cut + ')})'),
    ...(cut
      ? [
          num('c', 'Recorte: largura', +c.toFixed(1), 0.1, +(a - 0.1).toFixed(1), 0.1),
          num('d', 'Recorte: fundo', +d.toFixed(1), 0.1, +(b - 0.1).toFixed(1), 0.1),
          btn(S.bySum ? 'Subtrair recorte' : 'Somar partes', 'edit({bySum:!S.bySum})'),
        ]
      : []),
  )
}
function truthModel(i) {
  const { p, q } = S,
    v = (b) => (b ? 'V' : 'F'),
    frase = i === 53,
    [a, b] = frase ? ['P', 'Q'] : ['Helena', 'Júlio']
  if (frase && fraseVale(S))
    ready = 'Nesta linha a frase dá verdadeiro. Procure uma linha em que ela dá falso.'
  if (i === 54 && D.transfer && !combina(S))
    ready = 'Nesta linha uma das falas não combina com quem falou. Procure outra linha.'
  return tool(
    frase ? fraseVF(S).nome : 'Quem fala a verdade e quem mente?',
    vmGrid(
      2,
      [true, false].flatMap((x) =>
        [true, false].map((y) =>
          btn(
            a + ' ' + v(x) + ' · ' + b + ' ' + v(y),
            'edit({p:' + x + ',q:' + y + '})',
            p === x && q === y,
          ),
        ),
      ),
    ) +
      (frase
        ? calc(...[fraseVF(S).um, fraseVF(S).dois, fraseVF(S).fim].map(([a, b]) => [a, v(b)]))
        : calc(
            ...falas(S).map(([quem, , fala, da]) => [
              (quem === 'Helena' ? 'Helena' : 'Júlio') + ' · “' + fala + '”',
              v(da),
            ]),
          )) +
      noteV(
        frase
          ? D.transfer
            ? 'Compare (P ou Q) e P com o “não Q” do fim.'
            : 'Compare (P → Q) e Q com o P do fim.'
          : 'Cada fala precisa dar o mesmo V ou F de quem falou.',
      ) +
      noteV(
        frase
          ? 'V = verdadeiro · F = falso'
          : 'V = fala a verdade ou é verdade · F = mente ou é falso',
      ),
  )
}
function collectGroups(i) {
  const trio = i <= 85,
    count = trio ? i - 75 : i - 119,
    size = trio ? 3 : 2,
    sel = S.set || [],
    txt = sel.map((k) => letters[k]).join(''),
    sort = (w) => [...w].sort().join(''),
    key = trio || i === 126 ? sort(txt) : txt,
    words = S.words || [],
    bad = (w) =>
      i === 84
        ? w.includes('A') === w.includes('B')
        : i === 125
          ? !w.includes('A')
          : i === 127
            ? w.includes('A')
            : trio && w.includes('A') && w.includes('B'),
    forbidden = words.filter(bad).length,
    sets = new Set(words.map(sort)),
    done = sel.length === size
  const feedback = done
    ? words.includes(key)
      ? 'Você já registrou este caso.'
      : trio
        ? bad(key)
          ? i === 84
            ? 'Este trio não tem exatamente uma das duas. Ele entra nos excluídos.'
            : 'A e B juntos. Este trio entra nos excluídos.'
          : 'Esse trio respeita a restrição.'
        : bad(key)
          ? i === 125
            ? 'Este código não usa a letra A.'
            : 'Este código usa a letra A.'
          : i === 126
            ? 'Registre. O par com as letras trocadas é o mesmo.'
            : sets.has(sort(key))
              ? 'A ordem mudou. Compare com o código inverso.'
              : 'Inverta as duas letras depois de registrar.'
    : 'Escolha ' + size + ' letras distintas.'
  const summary = trio
    ? 'Permitidos · ' + (words.length - forbidden) + '　Excluídos · ' + forbidden
    : i === 124
      ? 'Com ordem · ' + words.length + '　Sem ordem · ' + sets.size
      : (i === 126 ? 'Pares' : 'Códigos') + ' registrados · ' + words.length
  const view = trio
    ? words.map((w) => (bad(w) ? '<em>' + esc(w) + '</em>' : esc(w)))
    : S.merged
      ? [...sets].map(esc)
      : words.map(esc)
  return tool(
    {
      84: 'Forme trios com A ou com B, nunca com as duas',
      124: 'Forme códigos e compare com os pares',
      125: 'Forme códigos que usam a letra A',
      126: 'Forme pares: AB e BA são o mesmo',
      127: 'Forme códigos sem a letra A',
    }[i] || 'Forme trios · A e B não podem ficar juntos',
    big(txt + '·'.repeat(size - sel.length)) +
      chain(
        range(count)
          .map((k) =>
            btn(
              letters[k],
              "mark('set'," + k + ')',
              sel.includes(k),
              done && !sel.includes(k) ? 'disabled' : '',
            ),
          )
          .join(''),
      ) +
      noteV(feedback) +
      noteV(summary) +
      (words.length
        ? '<details class="archive"><summary>Registros · ' +
          (trio ? 'riscados são excluídos' : S.merged ? 'pares sem ordem' : 'códigos') +
          '</summary><div>' +
          view.join('　') +
          '</div></details>'
        : ''),
    btn(
      'Registrar',
      "edit({words:[...(S.words||[]),'" + key + "'],set:[]})",
      false,
      words.includes(key) || !done || (!trio && bad(key)) ? 'disabled' : '',
    ),
    btn('Limpar', 'edit({set:[]})', false, sel.length ? '' : 'disabled'),
    ...(i === 124 && words.length
      ? [btn(S.merged ? 'Ver códigos' : 'Agrupar pares', 'groupWords()', S.merged)]
      : []),
  )
}
function groupWords() {
  edit({ merged: !S.merged })
  get('board').querySelector('details.archive').open = true
}
function modelEvidence() {
  const notes = []
  if (D.i === 133) notes.push('Alturas A, B, C, D · ' + (S.h || [2, 2, 2, 2]).join(', '))
  if (D.i === 13)
    notes.push(
      'Escala 1 para ' +
        25 * (S.k ?? 2) +
        (S.cut === false
          ? ' · sem recorte'
          : S.bySum
            ? ' · soma das partes'
            : ' · subtração do recorte'),
    )
  if (D.i === 16 && S.paths?.length)
    notes.push(
      'Caminhos · ' +
        [...get('board').querySelectorAll('.paths button.on')].map((b) => b.innerText).join(' / '),
    )
  if (D.i === 86 && S.marks?.length)
    notes.push(
      'Pares · ' +
        S.marks.map((k) => '(' + (1 + Math.floor(k / 6)) + ', ' + (1 + (k % 6)) + ')').join(' '),
    )
  if (D.lab?.kind === 'proof' && S.steps?.length) {
    const p = D.scene
    notes.push(
      S.steps
        .map(
          (k, t) =>
            (p.givenSteps ? 'Linha marcada · ' : t + 1 + '. ') + (p.givenSteps || p.cards)[k],
        )
        .join(' / '),
    )
  }
  return notes
}

window.addEventListener('message', (event) => {
  if (event.source !== parent || port || !event.ports[0]) return
  port = event.ports[0]
  const { progress, stored, completed } = event.data
  narracao = event.data.narracao === true
  get('audio').hidden = get('readagain').hidden = !narracao
  if (stored && progress?.done && progress.draft && progress.notes && progress.last) book = progress
  book.retests ??= {}
  for (const k of completed) book.done[k] = true
  port.onmessage = (event) => result(event.data)
  menu()
})
// —— Quadros das rodadas novas. Cada um lê os números da pergunta. ——
const quadros = {
  /** Uma conta que se abre linha por linha: [título, cabeçalho, linhas]. */
  contas: () => revela(...D.contas),
  quatroSoma: () => {
    const a = S.a ?? 1,
      b = S.b ?? 1
    return panel(
      'Mude os dois algarismos',
      big(a * 10 + b) +
        linhas(
          ['4 vezes a soma', '4 × ' + (a + b) + ' = ' + 4 * (a + b)],
          a * 10 + b === 4 * (a + b) ? 'São iguais: este serve.' : 'Ainda não são iguais.',
        ),
      regua('a', 'Dezena', a, 1, 9) + regua('b', 'Unidade', b, 0, 9),
    )
  },
  restoDentro: ([r, d, m]) =>
    testar(
      'Os grupos de ' + d + ' já se dividem por ' + m,
      'Grupos de ' + d,
      1,
      0,
      6,
      (q) =>
        svg(fitaPartes([...range(q).map(() => [d, d, blue]), [r, 'sobram ' + r, gold]])) +
        linhas(['Número', q * d + r], 'Reparta o que sobrou em grupos de ' + m + '.'),
      1,
      false,
    ),
  cicloResto: ([b, d, n]) =>
    testar(
      'Multiplique por ' + b + ' e guarde só o resto por ' + d,
      'Expoente',
      1,
      1,
      Math.min(n, 8),
      (k) =>
        row(
          range(k)
            .map((i) => chip(b ** (i + 1) % d))
            .join(''),
        ) +
        linhas(['Expoente ' + k, 'resto ' + (b ** k % d)], 'O expoente da pergunta é ' + n + '.'),
      1,
      false,
    ),
  restosDe: () =>
    testar(
      D.cap,
      'Número',
      D.ini,
      1,
      D.max,
      (n) =>
        tabelaDe(
          ['De quantos em quantos', 'Sobram', 'Tem de sobrar'],
          D.restos.map(([d, r]) => [d, n % d, r]),
        ),
      D.inc ?? 1,
    ),
  palitos: ([n]) =>
    testar(
      'Deixe grupos de 4 para o outro',
      'Você tira',
      0,
      0,
      3,
      (k) =>
        svg(
          range(n)
            .map((i) =>
              box(
                24 + i * 15 + Math.floor(i / 4) * 5,
                46,
                6,
                78,
                i >= n - k ? '#dfe5f0' : [teal, blue][Math.floor(i / 4) % 2],
              ),
            )
            .join(''),
        ) +
        linhas(
          ['Ficam', n - k],
          (n - k) % 4 ? 'Sobra um grupo incompleto.' : 'Só grupos inteiros de 4.',
        ),
    ),
  parMdc: ([s, g]) =>
    testar(
      'Os dois são múltiplos de ' + g,
      'Primeiro ÷ ' + g,
      1,
      1,
      s / g / 2,
      (k) =>
        linhas(
          [k * g + ' + ' + (s - k * g), s],
          ['Maior divisor comum', mdc(k * g, s - k * g) + ' · meta ' + g],
        ),
      1,
      false,
    ),
  mdcPotencias: () => {
    const casos = [
        [6, 4],
        [6, 3],
        [8, 6],
        [9, 6],
        [15, 10],
      ],
      k = S.k ?? 0,
      p = (n) => '2' + sobrescrito(n) + ' − 1'
    return panel(
      'Compare os expoentes',
      tabelaDe(
        ['Os dois números', 'Maior divisor comum'],
        casos.map(([a, b], i) => [
          p(a) + ' e ' + p(b),
          i > k ? '·' : i === 4 ? fecha(31) : mdc(2 ** a - 1, 2 ** b - 1) + ' = ' + p(mdc(a, b)),
        ]),
      ),
      row(
        btn('← Voltar', 'edit({k:' + (k - 1) + '})', false, k ? '' : 'disabled'),
        btn('Próxima linha', 'edit({k:' + (k + 1) + '})', false, k < 4 ? '' : 'disabled'),
      ),
    )
  },
  divisores60: () => {
    const n = S.v ?? 12,
      ds = (x) =>
        range(x)
          .filter((i) => x % (i + 1) === 0)
          .map((i) => i + 1),
      pinta = S.k ?? 0
    return panel(
      'Toque num número de 1 a 60',
      vmGrid(
        10,
        range(60).map((i) =>
          btn(i + 1, 'edit({v:' + (i + 1) + '})', pinta ? ds(i + 1).length % 2 === 1 : i + 1 === n),
        ),
      ) + linhas(['Divisores de ' + n, ds(n).join(', ')], ['Quantos', ds(n).length]),
      btn(
        pinta ? 'Tirar a cor' : 'Pintar os de quantidade ímpar',
        'edit({k:' + (pinta ? 0 : 1) + '})',
        !!pinta,
      ),
    )
  },
  trocaDobro: ([f]) =>
    testar('São ' + 2 * f + ' fichas ao todo', 'Helena começa com', f, f, 2 * f - 1, (h) => {
      const j = 2 * f - h,
        h1 = h - j,
        ok = h1 > 0 && 2 * f - h1 >= h1
      return (
        tabelaDe(
          ['Depois de', 'Helena', 'Júlio'],
          [
            ['começar', h, j],
            ['Helena dar', h1, 2 * j],
            ['Júlio dar', ok ? 2 * h1 : '·', ok ? 2 * j - h1 : '·'],
          ],
        ) + linhas(ok ? '' : 'Assim Júlio não consegue dar o que falta.')
      )
    }),
  tresTorneiras: ([a, b, c]) =>
    testar(
      'Que parte do tanque enche em 1 hora?',
      'Horas',
      1,
      1,
      8,
      (t) =>
        tabelaDe(
          ['Dupla', 'Em 1 hora', 'Em ' + t + ' h'],
          [
            ['A e B', '1/' + a, Math.round((100 * t) / a)],
            ['B e C', '1/' + b, Math.round((100 * t) / b)],
            ['A e C', '1/' + milhar(c), Math.round((100 * t) / c)],
          ].map(([n, u, p]) => [n, u, p + '%']),
        ) + linhas('Somando as três duplas, cada torneira entra 2 vezes.'),
      1,
      false,
    ),
  dilui: ([t, r]) =>
    testar(
      'Cada troca tira ' + r + ' dos ' + t + ' litros',
      'Trocas',
      0,
      0,
      4,
      (k) => {
        const p = t * (1 - r / t) ** k
        return (
          svg(
            box(150, 20, 100, 150, '#dceaf7') +
              box(150, 20 + 150 * (1 - p / t), 100, (150 * p) / t, gold),
          ) +
          linhas(
            ['Suco puro', k === 2 ? fecha(milhar(p) + ' L') : milhar(p) + ' L'],
            'A cada troca fica ' + (t - r) + '/' + t + ' do suco.',
          )
        )
      },
      1,
      false,
    ),
  metades: () =>
    testar(
      'O quadrado tem área 1',
      'Parcelas',
      1,
      0,
      8,
      (k) => {
        let x = 125,
          y = 15,
          w = 150,
          h = 150,
          arte = box(125, 15, 150, 150, '#eef2fa')
        for (let i = 0; i < k; i++) {
          const cor = [teal, blue, gold, pink][i % 4]
          if (i % 2) {
            arte += box(x, y, w, h / 2, cor)
            y += h / 2
            h /= 2
          } else {
            arte += box(x, y, w / 2, h, cor)
            x += w / 2
            w /= 2
          }
        }
        return svg(arte) + linhas(['Ainda falta pintar', k ? '1/' + 2 ** k : 'tudo'])
      },
      1,
      false,
    ),
  mesaOposta: ([a, b]) =>
    testar(
      'Mude o tamanho da mesa',
      'Cadeiras',
      18,
      18,
      30,
      (n) => {
        const f = ((a - 1 + n / 2) % n) + 1
        return (
          relogioDe(n, n % 2 ? [] : [[a - 1, f - 1]], [a - 1, b - 1], 1) +
          linhas(['Em frente à ' + a, n % 2 ? 'ninguém' : f])
        )
      },
      1,
      false,
    ),
  impressoras: ([m, p, t]) => {
    const n = S.a ?? m,
      h = S.b ?? t
    return panel(
      'Mude as máquinas e o tempo',
      linhas(
        ['Pôsteres prontos', milhar((n * h * p) / (m * t))],
        'Cada máquina leva sempre o mesmo tempo num pôster.',
      ),
      regua('a', 'Máquinas', n, 1, 20) + regua('b', 'Minutos', h, t, 100, t),
    )
  },
  domingos: ([n]) =>
    testar(
      'Escolha o dia do 1º domingo',
      '1º domingo: dia',
      3,
      1,
      7,
      (d) =>
        linhas(
          [n + ' ÷ 7', '52 semanas e sobra 1 dia'],
          ['O domingo seguinte', 'dia ' + (d + 7)],
          ['O último domingo', 'dia ' + (d + 7 * Math.floor((n - d) / 7)) + ' de ' + n],
        ),
      1,
      false,
    ),
  vizinhosCem: ([a, b]) =>
    testar(
      'Os dois ficam à mesma distância de 100',
      'Distância',
      1,
      1,
      9,
      (d) =>
        linhas(
          [100 - d + ' × ' + (100 + d), '100² − ' + d + '²'],
          d === b - 100 ? '100² = 10.000' : 'A pergunta tem ' + a + ' e ' + b + '.',
        ),
      1,
      false,
    ),
  parabolaK: () => {
    const [b, lo, hi, x0, x1] = D.par,
      k = S.v ?? D.ini,
      m = D.meio,
      conta = m ? (x) => x * x + k * x + b : (x) => x * x + b * x + k,
      q = m ? k * k - 4 * b : b * b - 4 * k,
      Y0 = 14,
      X = (x) => 40 + (320 * (x - x0)) / (x1 - x0),
      Y = (y) => 150 - ((y + 4) * 130) / Y0,
      P = range(81)
        .map((i) => x0 + ((x1 - x0) * i) / 80)
        .filter((x) => conta(x) <= Y0 - 4)
    return panel(
      'A curva e o eixo x',
      svg(
        line(30, Y(0), 370, Y(0), '#667393', 2) +
          txt(382, Y(0) + 4, 'x') +
          '<polyline points="' +
          P.filter((x) => conta(x) >= -5)
            .map((x) => X(x) + ',' + Y(conta(x)))
            .join(' ') +
          '" fill="none" stroke="' +
          teal +
          '" stroke-width="4"/>',
      ) + linhas(['Pontos no eixo x', q > 0 ? 2 : q ? 0 : 1]),
      regua('v', 'k', k, lo, hi),
    )
  },
  somaTrio: ([, , , , , , n]) =>
    testar(
      'Junte de três em três',
      'Trios',
      1,
      1,
      5,
      (k) =>
        tabelaDe(
          ['Trio', 'Dá'],
          range(k).map((i) => [3 * i + 1 + ' + ' + (3 * i + 2) + ' − ' + (3 * i + 3), 3 * i]),
        ) + linhas('São ' + Math.floor(n / 3) + ' trios até ' + (n - 1) + ', e sobra o ' + n + '.'),
      1,
      false,
    ),
  repete123: ([, n]) =>
    testar(
      'Junte os grupos 1, 2, 3',
      'Grupos',
      1,
      1,
      33,
      (k) =>
        row([1, 2, 3].map((x) => chip(x)).join('')) +
        linhas(
          ['Algarismos usados', 3 * k + ' de ' + n],
          ['Cada grupo soma', 6],
          n - 3 * k < 3 ? 'Falta ' + (n - 3 * k) + ' algarismo.' : '',
        ),
      1,
      false,
    ),
  comProfessor: ([k, a, p]) => {
    const c = (n, r) => (r ? (c(n - 1, r - 1) * n) / r : 1)
    return revela(
      'Tire os grupos que não servem',
      ['Grupos de ' + k, 'Quantos'],
      [
        ['com qualquer pessoa', k + ' entre ' + (a + p) + ': ' + c(a + p, k)],
        ['só com alunos', k + ' entre ' + a + ': ' + c(a, k)],
        ['com algum professor', c(a + p, k) - c(a, k)],
      ],
    )
  },
  duasEquipes: ([n, k]) =>
    testar(
      'Troque as equipes de lugar',
      'Troca',
      0,
      0,
      1,
      (t) =>
        row(
          range(n)
            .map(
              (i) =>
                '<span class="tokenV ' +
                (i < k === !t ? '' : 'dim') +
                '">' +
                letters[i] +
                '</span>',
            )
            .join(''),
        ) +
        linhas(
          ['Escolhidos', t ? 'F, G, H, I, J' : 'A, B, C, D, E'],
          'Escolher uns ou os outros forma a mesma divisão.',
          ['Escolhas de ' + k + ' entre ' + n, 252],
        ),
      1,
      false,
    ),
  duplasDez: ([, n, d]) =>
    testar(
      'Cada dupla tem diferença ' + d,
      'Escolhidos',
      0,
      0,
      n / 2 + 2,
      (k) =>
        svg(
          range(d)
            .map((i) => {
              const u = (i < k ? 1 : 0) + (i < k - d ? 1 : 0)
              return (
                box(22 + i * 36, 40, 32, 46, u > 0 ? (u > 1 ? pink : teal) : '#eef2fa') +
                txt(38 + i * 36, 68, i + 1) +
                box(22 + i * 36, 94, 32, 46, u > 1 ? pink : '#eef2fa') +
                txt(38 + i * 36, 122, i + 1 + d)
              )
            })
            .join(''),
        ) +
        linhas(
          ['Escolhidos', k],
          k > d ? 'Uma dupla ficou completa.' : 'Ainda dá para não completar nenhuma dupla.',
        ),
      1,
      false,
    ),
  restosGaveta: ([d]) =>
    testar(
      'Uma coluna para cada resto por ' + d,
      'Números',
      0,
      0,
      d + 2,
      (k) =>
        svg(
          range(d)
            .map((i) => {
              const u = (i < k ? 1 : 0) + (i < k - d ? 1 : 0)
              return (
                box(30 + i * 58, 30, 50, 110, '#eef2fa') +
                txt(55 + i * 58, 162, 'resto ' + i) +
                range(u)
                  .map((j) => box(36 + i * 58, 104 - j * 36, 38, 30, u > 1 ? pink : teal))
                  .join('')
              )
            })
            .join(''),
        ) +
        linhas(
          ['Números escolhidos', k],
          k > d ? 'Dois têm o mesmo resto.' : 'Ainda dá para cada um ter um resto.',
        ),
      1,
      false,
    ),
  tresConjuntos: ([n, a, b, c, ab, ac, bc, abc]) => {
    const p = S.k ?? 0,
      v = [
        abc,
        ab - abc,
        ac - abc,
        bc - abc,
        a - ab - ac + abc,
        b - ab - bc + abc,
        c - ac - bc + abc,
      ],
      m = (i, etapa) => (p >= etapa ? v[i] : '')
    return panel(
      'Preencha do meio para fora',
      svg(
        circle(165, 74, 56, blue) +
          circle(235, 74, 56, pink) +
          circle(200, 124, 56, gold) +
          txt(90, 40, 'A') +
          txt(310, 40, 'B') +
          txt(275, 172, 'C') +
          txt(200, 95, m(0, 0)) +
          txt(200, 55, m(1, 1)) +
          txt(162, 114, m(2, 1)) +
          txt(238, 114, m(3, 1)) +
          txt(138, 64, m(4, 2)) +
          txt(262, 64, m(5, 2)) +
          txt(200, 158, m(6, 2)),
      ) + linhas(p > 1 ? 'Agora some as sete partes e compare com ' + n + '.' : ''),
      toggleRow('k', ['Os três', 'Só dois', 'Só um'], p),
    )
  },
  quatroPotencia: () =>
    testar(
      '4ᵏ − 1 em grupos de 3',
      'k',
      1,
      1,
      5,
      (k) =>
        tabelaDe(
          ['Conta', 'Grupos de 3'],
          range(k).map((i) => [
            '4' + sobrescrito(i + 1) + ' − 1 = ' + milhar(4 ** (i + 1) - 1),
            milhar((4 ** (i + 1) - 1) / 3),
          ]),
        ) +
        linhas(
          k > 1
            ? 'De uma linha para a outra, o 4' + sobrescrito(k - 1) + ' vira 4 vezes maior.'
            : '',
        ),
      1,
      false,
    ),
  modulo2x: () =>
    testar(
      'Teste um número',
      'x',
      0,
      -5,
      5,
      (x) =>
        tabelaDe(
          ['Lado', 'Vale'],
          [
            ['|x − 3|', Math.abs(x - 3)],
            ['2x', milhar(2 * x)],
          ],
        ) + linhas(Math.abs(x - 3) === 2 * x ? 'Os dois lados são iguais.' : ''),
      1,
      false,
    ),
  maiorDado: ([alvo]) =>
    testar(
      'Cada casa é um par dos dois dados',
      'Maior número',
      1,
      1,
      6,
      (x) =>
        matrix(
          6,
          36,
          (h) => {
            const a = (h % 6) + 1,
              b = Math.floor(h / 6) + 1
            return Math.max(a, b) === x ? '<b>' + a + '·' + b + '</b>' : '<span>·</span>'
          },
          34,
        ) +
        linhas(
          ['Pares em que o maior é ' + x, x === alvo ? fecha(2 * x - 1) : 2 * x - 1],
          ['Pares ao todo', 36],
        ),
      1,
      false,
    ),
  moedaDado: () => {
    const k = S.k ?? 0
    return panel(
      'Primeiro a moeda, depois o resto',
      tabelaDe(
        ['Moeda', 'Depois', 'Resultados'],
        [
          ['Cara · 1/2', 'dado', k ? '1, 2, 3, 4, 5, 6' : '·'],
          ['Coroa · 1/2', 'outra moeda', k ? 'cara, coroa' : '·'],
        ],
      ) +
        linhas(
          k
            ? 'A metade de cada linha se divide por igual entre os resultados dela.'
            : 'Cada linha acontece na metade das vezes.',
        ),
      toggleRow('k', ['Só a moeda', 'Os dois passos'], k),
    )
  },
  duasMaquinas: () => {
    const k = S.k ?? 0
    return panel(
      'Pense em 1.000 peças',
      tabelaDe(
        ['', 'Peças', 'Com defeito'],
        [
          ['1ª máquina', 600, k ? '2% de 600' : '·'],
          ['2ª máquina', 400, k ? '5% de 400' : '·'],
        ],
      ) + linhas(['Peças com defeito', fecha('32 em 1.000')]),
      toggleRow('k', ['Só as peças', 'As com defeito'], k),
    )
  },
  tresPortas: () => {
    const k = S.k ?? 0,
      abre = k === 1 ? 2 : 1
    return panel(
      'Você escolheu a porta 1. Onde está o prêmio?',
      svg(
        range(3)
          .map(
            (i) =>
              box(50 + i * 110, 24, 80, 120, S.w && i === abre ? '#e3e8f2' : i ? blue : pink) +
              txt(90 + i * 110, 166, 'Porta ' + (i + 1)) +
              (i === k ? circle(90 + i * 110, 84, 20, gold) : '') +
              (S.w && i === abre ? txt(90 + i * 110, 88, 'vazia') : ''),
          )
          .join(''),
      ) +
        linhas(
          S.w
            ? k
              ? 'Trocando, você ganha.'
              : 'Trocando, você perde.'
            : 'Abra uma porta vazia para ver a troca.',
        ),
      toggleRow('k', ['Prêmio na 1', 'Prêmio na 2', 'Prêmio na 3'], k) +
        row(
          btn(S.w ? 'Fechar a porta' : 'Abrir uma porta vazia', 'edit({w:' + (S.w ? 0 : 1) + '})'),
        ),
    )
  },
  planilhaMedia: () => {
    const k = S.k ?? 0,
      L = [
        [100, 0.2],
        [50, 0.3],
        [0, 0.5],
      ]
    return panel(
      'Uma linha da planilha por vez',
      tabelaDe(
        ['', 'A · ganho', 'B · chance', 'A * B'],
        L.map(([g, p], i) => [i + 1, g, milhar(p), i < k ? milhar(g * p) : '·']),
      ) + linhas(['C1 soma a última coluna', fecha(35)]),
      row(
        btn('← Voltar', 'edit({k:' + (k - 1) + '})', false, k ? '' : 'disabled'),
        btn('Próxima linha', 'edit({k:' + (k + 1) + '})', false, k < 3 ? '' : 'disabled'),
      ),
    )
  },
  cemClientes: () => {
    const k = S.k ?? 0
    return panel(
      'Pense em 100 clientes',
      matrix(20, 100, (h) => (k && h < 5 ? '<b>●</b>' : '<span>●</span>'), 17) +
        linhas(k ? ['A empresa paga', '5 × R$ 2.000'] : ['A empresa recebe', '100 × R$ 160']),
      toggleRow('k', ['O que ela recebe', 'O que ela paga'], k),
    )
  },
  cascaCubo: ([n]) => {
    const k = S.k ?? 0,
      u = 160 / n
    return panel(
      'Uma camada do meio, vista de cima',
      svg(
        range(n)
          .map((y) =>
            range(n)
              .map((x) =>
                box(
                  120 + x * u,
                  14 + y * u,
                  u - 1.5,
                  u - 1.5,
                  k && x > 0 && y > 0 && x < n - 1 && y < n - 1 ? '#dfe7f5' : pink,
                ),
              )
              .join(''),
          )
          .join(''),
      ) +
        linhas(
          k
            ? 'Os claros não têm tinta. Nas camadas de cima e de baixo, todos têm.'
            : ['Cada camada', n + ' × ' + n + ' cubinhos'],
        ),
      toggleRow('k', ['A camada', 'Quem tem tinta'], k),
    )
  },
  umaFace: ([alvo]) =>
    testar(
      'Teste o tamanho do cubo',
      'Cubinhos na aresta',
      3,
      2,
      10,
      (n) => {
        const u = 150 / n
        return (
          svg(
            range(n)
              .map((y) =>
                range(n)
                  .map((x) =>
                    box(
                      125 + x * u,
                      14 + y * u,
                      u - 2,
                      u - 2,
                      x > 0 && y > 0 && x < n - 1 && y < n - 1 ? gold : '#b9c8e2',
                    ),
                  )
                  .join(''),
              )
              .join(''),
          ) + linhas(['Com 1 face pintada, nas 6 faces', 6 * (n - 2) ** 2 + ' · meta ' + alvo])
        )
      },
      1,
      false,
    ),
  esticaMapa: () =>
    testar(
      'Mude a latitude',
      'Latitude',
      0,
      0,
      75,
      (g) => {
        const e = 1 / Math.cos((g * Math.PI) / 180),
          h = D.guarda ? 1 / e : e,
          t = (x) => milhar(Number(x.toFixed(2))),
          meta = g === D.alvo
        return (
          svg(
            box(76, 72, 36, 36, blue) +
              txt(94, 180, 'No globo') +
              box(280 - 18 * e, 90 - 18 * h, 36 * e, 36 * h, pink) +
              txt(280, 180, 'No mapa'),
          ) +
          linhas(
            ['Largura', '× ' + t(e)],
            ['Altura', D.guarda ? (meta ? fecha('× ' + t(h)) : '× ' + t(h)) : '× ' + t(h)],
            ['Área', D.guarda ? '× 1' : meta ? fecha('× ' + t(e * h)) : '× ' + t(e * h)],
          )
        )
      },
      15,
      false,
    ),
  rotaPolo: () => {
    const k = S.k ?? 0
    return panel(
      'Duas cidades na mesma latitude',
      svg(
        circle(200, 95, 82, blue) +
          '<circle cx="200" cy="95" r="50" fill="none" stroke="#8594ad" stroke-width="2"/>' +
          point(200, 95, 4, gold) +
          txt(200, 84, 'polo') +
          point(157, 120, 7, teal) +
          point(243, 120, 7, teal) +
          (k
            ? line(157, 120, 243, 120, pink, 5)
            : '<path d="M157 120A50 50 0 0 0 243 120" fill="none" stroke="' +
              pink +
              '" stroke-width="5"/>'),
      ) +
        linhas(
          k
            ? 'O caminho mais curto passa por dentro, mais perto do polo.'
            : 'Ficar na mesma latitude dá uma volta maior.',
        ),
      toggleRow('k', ['Pela mesma latitude', 'O mais curto'], k),
    )
  },
}
// —— Fim dos quadros das rodadas novas ——
