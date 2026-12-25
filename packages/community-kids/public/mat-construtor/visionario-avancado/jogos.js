function initialBoard() {
  // 22.1 abre fora da linha que derruba a frase: achar essa linha é a tarefa.
  if (D.i === 53) return { ...D.lab, p: true, q: !!D.transfer }
  return structuredClone(D.lab || projectModel(D.i))
}
function firstHint() {
  return guidance()[0]
}
function nextHint() {
  return guidance()[1]
}
function fillAnswer(x) {
  ans = x
  save()
  draw()
}
function evidence() {
  return get('board').querySelector('.meterText')?.innerText || ''
}
const numbers = () => D.q.match(/\d+(?:,\d+)?/g)?.map((x) => Number(x.replace(',', '.'))) || []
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
const gm = (n, a, b) =>
  num(
    n,
    {
      near: 'Próxima',
      far: 'Distante',
      first: 'Ala A',
      a: 'a',
      b: 'b',
      c: 'c',
      p: 'p',
      q: 'q',
      x: 'x',
      y: 'y',
      probe: 'Teste x',
      start: 'Início',
      second: '2º termo',
      ratio: 'Razão',
      position: 'Posição',
      base: 'Base',
      n: 'n',
      input: 'Entrada',
      other: '2º número',
      radius: 'Raio',
      sides: 'Lados',
      angle: 'Ângulo (°)',
      width: 'Largura',
      height: 'Altura',
      depth: 'Fundo',
      cut: 'Corte (%)',
      packing: 'Aresta',
      distance: 'Distância',
      secondSlope: 'Inclinação g',
      secondIntercept: 'Início g',
      exponent: 'Expoente',
      red: 'Fichas R',
      blue: 'Fichas A',
      sum: 'Soma',
      face: 'Face',
    }[n] || n,
    S[n],
    a,
    b,
  )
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
function supportHint() {
  book.aid ??= {}
  const pair = guidance(),
    count = book.aid[id] ?? 0
  const idx = get('feedback').textContent === 'Dica 1 de 2 · ' + pair[0] ? 1 : 0
  if (pair[0] === pair[1])
    pair[1] =
      D.kind === 'ordering'
        ? 'Procure a etapa que depende das informações de todas as outras.'
        : D.o?.length
          ? 'Elimine uma alternativa com um exemplo que a contradiga.'
          : 'Substitua sua previsão nas condições do enunciado e confira o resultado.'
  book.aid[id] = Math.max(count, idx + 1)
  save()
  msg('Dica ' + (idx + 1) + ' de 2 · ' + pair[idx])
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
  const more = []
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

const projectExamples = [
  [
    'Um cardápio com 3 pratos e 2 bebidas permite 3 × 2 = 6 pares.',
    'Se um prato não combina com uma bebida específica, há 6 − 1 = 5 pares.',
    'Nos outros dois pratos cabem duas bebidas e no restrito uma. Assim, 2 + 2 + 1 = 5.',
  ],
  [
    'Exemplos para testar: √(x+2)=x, |x−1|=2 e x²=a. A primeira tem raiz 2, a segunda tem −1 e 3. A terceira depende do sinal de a.',
    'Ao elevar a primeira ao quadrado surge −1 como candidato. No módulo, ignorar a possibilidade negativa perderia −1. Para a negativo não há raiz real.',
    'Na primeira, √1 difere de −1. Na segunda, |−1−1|=2. Na terceira, considere separadamente a positivo, nulo ou negativo.',
  ],
  [
    'Para 12, os pares são 1 e 12, 2 e 6, 3 e 4. São seis divisores. Compare com 16.',
    'Os divisores formam pares. Só num quadrado perfeito há um par de fatores iguais, que deve ser contado uma única vez.',
    '60 = 2² × 3 × 5 tem 3 × 2 × 2 divisores. Para justificar que é o menor até 60, confira a tabela dos números anteriores.',
  ],
  [
    'Um cômodo de 3 m por 4 m mede 6 cm por 8 cm na escala 1 para 50.',
    'Para um recorte de 1 m por 2 m no canto, calcule 3 × 4 − 1 × 2. Compare com a soma das áreas das partes que sobraram.',
    'A contagem de quadrados inteiros subestima uma borda inclinada. Estime as frações e registre a precisão das medidas.',
  ],
  [
    'Em 48 × 52, use (50 − 2)(50 + 2) = 50² − 2² = 2496.',
    'Na distributiva, 48 × 50 + 48 × 2 = 2400 + 96.',
    'Em 37 × 82, a média é 59,5. Trabalhar com seus quadrados pode dar mais trabalho do que a distributiva.',
  ],
  [
    'Para o período zero com 2000, compare A(n)=2000+100n e B(n)=2000 × 1,05ⁿ.',
    'Para n=0,1,2, os valores de A são 2000, 2100 e 2200. Os de B são 2000, 2100 e 2205. Repita até n=9.',
    'Com esses parâmetros, B passa A no período 2. Prever períodos seguintes supõe que a taxa e a parcela se mantenham.',
  ],
]
function localTip() {
  if (D.why || D.kind === 'ordering') return D.hint
  const assisted = preciseHint()
  if (assisted) return assisted
  const { i, j } = D
  if (i >= 102 && i <= 105)
    return 'Escolha primeiro a centena. Fixe essa escolha e troque as duas últimas posições. Depois repita com outra centena.'
  if (i >= 128 && i <= 130)
    return 'Divida a rota em duas partes no ponto amarelo. Cada começo pode ser ligado a cada final.'
  if (i >= 76 && i <= 79)
    return 'Compare o termo constante com o quadrado da metade do coeficiente de x.'
  if (i >= 82 && i <= 85)
    return 'Conte todos os trios. Depois separe aqueles que incluem as duas pessoas incompatíveis.'
  if (i >= 60 && i <= 63)
    return 'Procure interseções dos dois lados do eixo vertical. Que números opostos têm o mesmo quadrado?'
  if (i >= 64 && i <= 67)
    return 'Eleve a resposta proposta ao quadrado. O resultado precisa ser exatamente o radicando.'
  if (i === 1 && j === 7)
    return 'Combine um salto à esquerda com alguns saltos à direita. Quanto falta para chegar ao alvo?'
  if (i === 1 && j === 4)
    return 'Compare a soma de todos os termos antes e depois de apagar um par.'
  if (i === 1 && j === 5)
    return 'Passar da soma à diferença absoluta retira duas vezes o menor termo. O que acontece com a paridade?'
  return {
    18: 'Depois de encaixar o L central, conte as casas indisponíveis em cada quadrante.',
    19: 'Aplique o fator tanto à base quanto à altura antes de comparar as áreas.',
    20: 'Expanda o quadrado ou o cubo da soma e identifique onde aparece o produto.',
    21: 'Teste primeiro os dois extremos. A igualdade faz parte da pergunta?',
    22: 'Antes de elevar ao quadrado, verifique se o lado direito pode ser negativo.',
    23: 'Na divisão por x − a, compare o resto com P(a).',
    24: 'Verifique se a expressão fora da raiz é não negativa em cada candidato.',
    25: 'Conte cada raiz repetida com sua multiplicidade.',
    26: 'Tente expressar y em função de x. Cada par precisa atender às duas condições.',
    27: 'Resolva primeiro em t. Para cada t real, volte a x e confira as raízes.',
    28: 'Quando uma das três parcelas n−1, n−2 e n−3 se anula, o produto desaparece.',
    29: 'Separe a última parcela e compare o total anterior com o novo.',
    30: 'Para mover o maior disco, onde precisam ficar todos os menores?',
    33: 'Use o resto anterior para a próxima multiplicação. Reduza de novo pelo módulo.',
    34: 'Marque as raízes e teste o sinal nos intervalos. Inclua as fronteiras só quando permitido.',
    35: 'Na composição, aplique g primeiro. Na inversa, desfaça a soma antes de desfazer o produto.',
    39: 'Calcule a chance de não sair nenhuma vermelha e use o complementar.',
    40: 'Multiplique o prêmio pela chance de duas vermelhas e desconte o custo de entrada.',
    93: 'Qual é a menor alteração que torna falsa a frase sobre todos os cartões?',
    148: 'Some a linha, a coluna e as duas diagonais que passam pelo centro. Quantas vezes o centro entrou?',
  }[i]
}
for (const d of data) {
  if (d.lab?.kind === 'proof') {
    const scene = d.scene
    d.open = true
    d.rubric = scene.rubric
    d.e = scene.cards.join(' ')
  }
  if (d.i === 16 && d.kind === 'numeric') d.unit = '%'
  if (d.i >= 10 && d.i <= 15) d.e = projectExamples[d.i - 10][d.j]
}
const tool = (title, art, ...controls) => panel(title, art, controls.length ? row(...controls) : '')
const knob = (k, label, v, min = 0, max = 20) => step(k, label, S[k] ?? v, min, max)
const fieldA = (k, label, min = -10, max = 10) => num(k, label, S[k], min, max)
const mod = (a, m) => ((a % m) + m) % m
function guidance() {
  const a = localTip() || tip || prompts[game],
    b =
      (D.hints || []).find(
        (t) =>
          t !== a &&
          !/^(Separe os dados|Represente as quantidades|Procure a relação|Explique por que)/.test(
            t,
          ),
      ) ||
      D.rubric?.[0] ||
      prompts[game]
  return [a, b === a ? 'Compare dois testes no diário. Em que condição sua resposta mudaria?' : b]
}
function responseTip(feedback = '') {
  if (D.kind === 'lab') {
    if (D.i === 18 && S.tilingStep < (4 ** S.tilingPower - 1) / 3)
      return 'Complete a cobertura. Depois conte as peças em L.'
    if (D.i === 37)
      return 'Equilibre as caixas para que a mais cheia tenha a menor ocupação possível. Confira a quantidade.'
    if (D.i === 38 && S.selected.length)
      return 'Se usar marcas, marque todas as distribuições. Para responder pelo cálculo, limpe as marcas.'
    if ([21, 22, 24, 27, 34].includes(D.i))
      return 'Confira os extremos e os sinais. Use ponto e vírgula entre valores e respeite o domínio.'
    return tip || D.hint
  }
  if (D.kind === 'choice' || D.kind === 'ordering') return null
  // O engano conhecido tem recado próprio. O recado geral só diz para que lado o valor saiu.
  if (D.kind === 'numeric' && feedback)
    return feedback.startsWith('Seu valor ficou')
      ? feedback.split('. ')[0] + '. ' + firstHint()
      : feedback
  return firstHint()
}
function responseLabel() {
  if (openQ()) return D.open ? 'Escreva ou explique seu argumento.' : 'Justifique sua conclusão.'
  if (D.unit === '%') return 'Porcentagem (%)'
  if (D.i === 40) return 'Ganho líquido esperado (R$)'
  return D.label
}
function shortQuestion() {
  if (D.q.includes('\n\n')) return D.q.split('\n\n').at(-1)
  return (
    {
      18: 'Remova uma casa e cubra o restante com peças em L. Quantas peças usou?',
      23: 'Ajuste P e D. Calcule a tarefa indicada no painel para a entrada x.',
      26: 'Quantas soluções reais tem o sistema? Para listar pares, use x; y | x; y.',
      34: 'Resolva a inequação em intervalos. Use ]a; b[ para extremos abertos e [a; b] para fechados.',
    }[D.i] || ''
  )
}
function inputSetup() {
  const n = get('num')
  if (!n) return
  if (D.lab)
    n.placeholder =
      {
        21: 'Ex. −1; 2 ou ]−1; 2[',
        22: 'Soluções ou nenhuma',
        24: 'Separe com ;',
        27: 'Separe com ;',
        34: 'Intervalo ou vazio',
        39: 'Fração ou decimal',
        40: 'Ex. 1,25',
      }[D.i] || 'Sua previsão'
  if ([21, 34].includes(D.i))
    n.insertAdjacentHTML(
      'afterend',
      flex(['[', ']', ';', '−', '∞', '∪'].map((x) => btn(x, "insertSymbol('" + x + "')")).join('')),
    )
}
function desk() {
  const { i, j } = D
  tip = prompts[game]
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
  const vals = Array(n * n).fill(-1)
  tiles.slice(0, k).forEach((tile, v) => {
    tile.forEach((p) => {
      vals[p.y * n + p.x] = v
    })
  })
  return tool(
    'Toque para mudar a casa removida',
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
      noteV(k + ' peças colocadas'),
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
          ' movimentos' +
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
      S.disks >= 6 ? 'disabled' : '',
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
  tip = p.rubric[0]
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
    p.givenSteps ? 'Marque a primeira passagem inválida' : 'Toque para ordenar as ideias',
    vmGrid(
      1,
      ix.map((k) =>
        btn(
          (seq.includes(k) ? seq.indexOf(k) + 1 + ' · ' : '') + esc(cards[k]),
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
    if (D.i === 39 ? first || second : first && second) hit++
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

function advancedEquationSummary(state) {
  switch (state.kind) {
    case 'identity':
      return state.target === 'difference-squares'
        ? `a=${state.left}, b=${state.right}; a²−b²=(a−b)(a+b).`
        : `a+b=${state.sum}; ab=${state.product}. Investigar ${state.target === 'cubes' ? 'a³+b³' : state.target === 'difference' ? '(a−b)²' : 'a²+b²'}.`
    case 'absolute':
      return state.target === 'minimum'
        ? `Distâncias |${algebra([1, 'x'], [-state.p, ''])}| + |${algebra([1, 'x'], [-state.q, ''])}|; ponto móvel x = ${algebra([state.probe, ''])}; soma atual ${Math.abs(state.probe - state.p) + Math.abs(state.probe - state.q)}.`
        : `|${algebra([state.a, 'x'], [state.b, ''])}| ${state.target === 'equation' ? '=' : state.target === 'closed' ? '≤' : '<'} ${state.radius}. Módulo é distância, portanto nunca negativo.`
    case 'polynomial':
      return `P(x)=${polynomialText(state.coefficients)}; D(x)=${polynomialText(state.divisor)}; entrada x=${state.input}.`
  }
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
      'Escolha a expressão',
      big(esc(advancedEquationSummary(s))) +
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
      'Módulo como distância',
      big(esc(advancedEquationSummary(s).split('. ')[0])) +
        (s.target === 'minimum'
          ? graph((t) => Math.abs(t - s.p) + Math.abs(t - s.q), null, s.probe, 14)
          : graph(
              (t) => Math.abs(a * t + b),
              () => s.radius,
              s.probe,
              9,
            )) +
        opts('target', { equation: '=', strict: '<', closed: '≤', minimum: 'Mínimo' }),
      ...(s.target === 'minimum'
        ? [f('p', 'p', -6, 6), f('q', 'q', -6, 6), f('probe', 'x', -8, 8)]
        : [
            pick(
              'a',
              [-3, -2, -1, 1, 2, 3].map((v) => [v, 'a=' + v]),
            ),
            f('b', 'b', -6, 6),
            f('radius', 'Raio', 0, 8),
          ]),
    )
  if (i === 22 || i === 24) {
    const root = i === 24 || s.domainKind === 'raiz',
      A = i === 24 ? a : 1,
      B = i === 24 ? b : a,
      C = i === 24 ? c : 0,
      E = i === 24 ? d : b
    return tool(
      'Interseções reais',
      big(
        (root ? '√(' : '|') +
          algebra([A, 'x'], [B, '']) +
          (root ? ')' : '|') +
          ' = ' +
          algebra([C, 'x'], [E, '']),
      ) +
        graph(
          (t) => (root ? Math.sqrt(A * t + B) : Math.abs(A * t + B)),
          (t) => C * t + E,
          s.probe,
          12,
        ),
      ...(i === 22
        ? [
            opts('domainKind', { raiz: 'Raiz', modulo: 'Módulo' }),
            f('a', 'a', -6, 6),
            f('b', 'b', -6, 6),
          ]
        : [
            f('b', 'Dentro da raiz', -12, 12),
            f('c', 'Inclinação', -3, 3),
            f('d', 'Intercepto', -12, 12),
          ]),
    )
  }
  if (i === 23)
    return tool(
      'Coeficientes de P · do constante ao grau 5',
      noteV(esc(advancedEquationSummary(s).split('. ')[0])) +
        row(arrayFields('coefficients', ['1', 'x', 'x²', 'x³', 'x⁴', 'x⁵'], -20, 20)) +
        opts('target', {
          value: 'P(x)',
          degree: 'Grau',
          remainder: 'R(x)',
          quotient: 'Q(x)',
          candidates: 'Candidatos',
          'coefficient-sum': 'Soma dos coeficientes',
        }),
      arrayFields('divisor', ['D: 1', 'D: x', 'D: x²'], -6, 6),
      f('input', 'x', -5, 5),
    )
  if (i === 25)
    return tool(
      'Fatores e raízes',
      big(s.roots.map((r) => '(x' + sig(-r) + ')').join(' ')) +
        graph((t) => s.roots.reduce((v, r) => v * (t - r), 1), null, 0, 6) +
        opts('target', {
          pairs: 'Soma dos produtos aos pares',
          coefficient: 'Coeficiente de x',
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
          ? 'x + y = ' + s.sum + '　xy = ' + s.product
          : 'y = ' + algebra([s.slope, 'x'], [s.intercept, '']) + '　x² + y² = ' + s.radius ** 2,
      ) +
        opts('model', { 'sum-product': 'Soma e produto', 'line-circle': 'Reta e círculo' }) +
        opts('target', { count: 'Quantidade', pairs: 'Pares' }),
      ...(m
        ? [f('sum', 'Soma'), f('product', 'Produto')]
        : [
            f('slope', 'Inclinação', -3, 3),
            f('intercept', 'Intercepto', -6, 6),
            f('radius', 'Raio', 1, 8),
          ]),
    )
  }
  if (i === 27)
    return tool(
      'Substituição em duas etapas',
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
      f('innerLinear', 'k', -4, 4),
      f('b', 'b'),
      f('c', 'c'),
    )
  if (i === 28)
    return tool(
      'B soma (n−1)(n−2)(n−3) à regra A',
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
      'Soma das camadas',
      big(
        range(s.count)
          .map((k) => dec(sumTerm(s, k + 1)))
          .join(' + '),
      ) +
        opts('rule', {
          squares: 'Quadrados',
          products: 'k(k+1)',
          odds: 'Ímpares',
          multiples: 'Múltiplos',
          telescoping: '1 / [k(k+1)]',
        }),
      knob('count', 'Termos', s.count, 1, 10),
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
      'Restos sucessivos',
      big(s.n + '^' + s.exponent + ' (mod ' + s.modulus + ')') +
        row(
          ...range(s.exponent).map((_, j) => {
            v = (v * s.n) % s.modulus
            return chip('k=' + (j + 1) + ' → ' + (j + 1 === s.exponent ? '?' : v))
          }),
        ),
      f('n', 'Base', 1, 60),
      f('exponent', 'Expoente', 1, 9),
      f('modulus', 'Módulo', 2, 12),
    )
  }
  if (i === 34)
    return tool(
      'Estude o sinal',
      big(algebra([a, 'x²'], [b, 'x'], [c, '']) + ' ' + s.relation + ' 0') +
        graph((t) => a * t * t + b * t + c, null, 0, 7) +
        opts('relation', { '<': '<', '≤': '≤', '>': '>', '≥': '≥' }),
      pick(
        'a',
        [-2, -1, 1, 2].map((v) => [v, 'a=' + v]),
      ),
      f('b', 'b'),
      f('c', 'c'),
    )
  if (i === 35)
    return tool(
      'Domínio de f · de −8 a 8',
      big(
        'f(x) = ' +
          algebra([a, 'x'], [b, '']) +
          '　g(x) = ' +
          algebra([s.secondSlope, 'x'], [s.secondIntercept, '']),
      ) +
        opts('operation', { compose: 'f(g(x))', inverse: 'f⁻¹(x)' }) +
        noteV('Entrada x = ' + x),
      f('a', 'a', -4, 4),
      f('b', 'b', -6, 6),
      f('input', 'x', -8, 8),
      f('secondSlope', 'Inclinação g', -4, 4),
      f('secondIntercept', 'Início g', -6, 6),
    )
  if (i === 36)
    return tool(
      'Cota de ' + s.quota + ' fichas por caixa',
      vmGrid(
        s.boxes,
        range(s.boxes).map((j) =>
          chip(letters[j] + ' · ' + (s.quota - 1 + (j === 0 && s.extra ? 1 : 0))),
        ),
      ),
      btn(s.extra ? 'Retirar ficha' : 'Adicionar uma ficha', 'edit({extra:!S.extra})'),
      f('quota', 'Cota', 2, 6),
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
      ) + noteV('Marcados · ' + s.selected.length),
      btn('Limpar marcas', 'edit({selected:[]})'),
    )
  if (i === 39 || i === 40) {
    const k = s.sample
    return tool(
      'Duas retiradas ' + (s.replacement ? 'com' : 'sem') + ' reposição',
      row(
        ...range(s.red + s.blue).map(
          (j) =>
            '<strong class="ball ' +
            (j < s.red ? 'red' : '') +
            '">' +
            (j < s.red ? 'R' : 'A') +
            '</strong>',
        ),
      ) +
        (i === 40
          ? noteV(
              'Prêmio R$ ' + dec(s.prizeCents / 100) + '　Entrada R$ ' + dec(s.ticketCents / 100),
            )
          : '') +
        noteV(
          k
            ? (i === 40 ? 'Duas R' : 'Ao menos uma R') +
                ' em ' +
                k.hit +
                ' de ' +
                k.total +
                ' testes · ' +
                dec((100 * k.hit) / k.total) +
                '%'
            : 'Compare uma amostra com o cálculo exato.',
        ),
      btn('Simular 50 vezes', 'sampleBag()'),
      btn('Zerar', 'edit({sample:null})'),
      btn('Mudar reposição', 'edit({replacement:!S.replacement})'),
      f('red', 'R', 1, 6),
      f('blue', 'A', 1, 6),
    )
  }
  return tool(
    i === 53 ? '((P → Q) e Q) → P' : 'Teste os dois depoimentos',
    vmGrid(
      2,
      [true, false].flatMap((p) =>
        [true, false].map((q) =>
          btn(
            'P ' + (p ? 'V' : 'F') + ' · Q ' + (q ? 'V' : 'F'),
            'edit({p:' + p + ',q:' + q + '})',
            s.p === p && s.q === q,
          ),
        ),
      ),
    ) + noteV('V = verdadeiro · F = falso'),
  )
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
  tip = [
    'Delimite as etapas e liste um caso pequeno.',
    'Confira o domínio antes de manipular a equação.',
    'Anote os pares de fatores. Em qual situação um fator faz par consigo mesmo?',
    'Use a mesma unidade para a medida real e a medida desenhada.',
    'Escreva os números ao redor de uma base comum.',
    'Escolha a mesma unidade de tempo nos dois modelos.',
  ][i - 10]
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
        'Teste n² + n + 41',
        ['Valor', 'Fatoração'],
        [(n) => n * n + n + 41, (n) => factorize(n * n + n + 41)],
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
      8,
      64,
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
  return (k + Math.floor(k / 8)) % 2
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
  for (const key of ['firstTry', 'reviewed', 'lacking', 'labFeedback', 'touched', 'helped'])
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
function proofCheck(p, s) {
  if (!review && !win) return ''
  return noteV(
    p.givenSteps
      ? !s.length
        ? 'Compare as passagens com o exemplo.'
        : s[0] === 3
          ? 'Você marcou a divisão. Quanto vale o divisor?'
          : 'Antes de aceitar a linha ' +
            (s[0] + 1) +
            ', confira onde se divide por uma expressão nula.'
      : s.length === 0
        ? 'Confira se uma etapa depende da anterior.'
        : s.length < p.cards.length
          ? 'Sua sequência usa ' +
            s.length +
            ' de ' +
            p.cards.length +
            ' cartões. Qual ligação falta?'
          : s.every((x, k) => x === k)
            ? 'A ordem coincide com o exemplo. Justifique cada passagem.'
            : 'Sua ordem difere do exemplo. Verifique se cada conclusão usa apenas hipóteses ou resultados anteriores.',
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
    'Planta em metros · confira as medidas no papel',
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
          num('c', 'Larg. recorte', +c.toFixed(1), 0.1, +(a - 0.1).toFixed(1), 0.1),
          num('d', 'Fundo recorte', +d.toFixed(1), 0.1, +(b - 0.1).toFixed(1), 0.1),
          btn(S.bySum ? 'Subtrair recorte' : 'Somar partes', 'edit({bySum:!S.bySum})'),
        ]
      : []),
  )
}
function preciseHint() {
  const hints = [
    {
      2: 'Se o quadrado de um inteiro é par, o que se conclui sobre o inteiro? Aplique a mesma ideia duas vezes.',
      4: 'Liste os restos possíveis, incluindo o zero e parando antes do divisor.',
    },
    {
      0: 'Tente preencher um calendário sem repetir o mês. O que ocorre com a pessoa seguinte?',
      2: 'Forme pares com os extremos da lista. Quantos números é possível escolher evitando todo par completo?',
      6: 'Poderia haver no mesmo grupo alguém sem amigos e alguém amigo de todos?',
    },
    { 3: 'Qual é o grau do polinômio? Cada raiz distinta exige um fator linear.' },
    {
      0: 'Trocar dois As ou dois Ns gera um novo anagrama? Corrija as permutações que contam a mesma palavra.',
      2: 'Fixe R no início e observe em quais posições o outro R pode ficar.',
      4: 'Escolha as duas posições da letra A. Trocar a ordem dessas escolhas muda a sequência?',
      6: 'Fixe uma pessoa como referência para eliminar as rotações da mesa.',
    },
    [
      'Escreva o número como 10 + u e a soma como 1 + u. Compare as duas expressões.',
      'Qual múltiplo de 9 pode ser obtido somando 5, d e 3?',
      'Da direita para a esquerda, as posições valem 1, 2, 4 e 8. Quais posições estão ativas?',
      'Compare 10a + b com 10b + a e coloque a diferença em evidência.',
      'Separe os casos pela centena e distribua a soma restante entre as outras ordens.',
      'O último algarismo na base 5 é o resto da divisão por 5.',
      'Conte o 7 nas unidades e nas dezenas separadamente. Como contar a página 77?',
      'Compare os pesos das posições decimais usando o resto de 10 na divisão por 11.',
    ],
    [
      'Marque os dois zeros da receita. Em que ponto fica o eixo de simetria da parábola?',
      'Desfaça primeiro a última operação aplicada a x.',
      'Compare a diferença por minuto com a taxa fixa do primeiro plano.',
      'Aplique f antes de usar o resultado como entrada de g.',
      'Desfaça a soma de 32 antes de dividir por 1,8.',
      'Fatore a expressão da altura. Descarte o instante do lançamento.',
      'Compare as alturas em instantes simétricos entre a partida e a volta ao chão.',
      'Em que intervalo os dados sustentam a hipótese de crescimento constante?',
    ],
    [
      'Procure um lado comum e compare os ângulos entre ele e os lados iguais.',
      'Mude o ângulo mantendo os lados iguais. O quadrilátero continua sendo um quadrado?',
      'Teste os dois extremos. A igualdade formaria um triângulo ou um segmento?',
      'Compare as medidas AC e AD. O ângulo conhecido está entre os lados de medidas fixas?',
      'Conte as diagonais que partem de cada vértice. Quantas vezes contou cada uma?',
      'Identifique um lado comum e dois ângulos retos. Quais lados opostos têm a mesma medida?',
      'Compare os dois triângulos menores por semelhança. Procure uma proporção que envolva h duas vezes.',
      'Meça dois desenhos quase iguais. O que garante uma medida exata numa prova?',
    ],
    {
      0: 'Some os cinco quadrados e depois substitua n por 5 na fórmula.',
      2: 'Use como n o primeiro fator do último produto.',
      4: 'Calcule apenas 1 + nx. O lado esquerdo tem outro papel.',
      6: 'Faça uma tabela em ordem crescente. Pare na primeira desigualdade estrita.',
    },
    {
      0: 'Cada disco extra exige mover a torre menor duas vezes e o disco maior uma vez.',
      2: 'Calcule o lado antes da área. Desconte a casa vazia e agrupe o restante de três em três.',
      4: 'Uma reta que cruza cinco outras em pontos distintos fica dividida em quantas partes?',
      6: 'Considere apenas os jogos que envolvem o novo time.',
    },
    {
      1: 'Aproxime n + 1 de 41 e procure um fator comum nos termos n(n + 1) e 41.',
      4: 'Procure três valores consecutivos que possam ser pagos. Depois, acrescente uma nota de 3.',
      6: 'Um único número com fator próprio já contradiz a afirmação universal. Identifique seu índice.',
    },
  ]
  hints[16] = [
    'Calcule a chance de um dia sem chuva. O que a independência permite fazer com os dois dias?',
    'Observe o caminho sem nenhum 6. Qual é o evento complementar?',
    'Se somar os grupos, quantas vezes contará as pessoas bilíngues?',
    'Serem exclusivos significa que a interseção é vazia. Como fica a união?',
    'A máquina funciona somente quando as duas peças funcionam. Comece por esse caminho.',
    'Se A ocorre, muda a chance de B? Use essa ideia para obter a interseção.',
    'Separe acerto seguido de erro e erro seguido de acerto. Por que somar esses caminhos?',
    'Compare a interseção de eventos exclusivos com o produto de duas probabilidades positivas.',
    null,
    'Distinga as duas moedas. Quantas ordens produzem uma cara e uma coroa?',
  ]
  hints[17] = {
    1: 'Emparelhe o primeiro e o último depósito. Quantos pares de mesma soma existem?',
    3: 'Volte um dia a partir da cobertura completa e desfaça a duplicação.',
    5: 'Qual fração do preço anterior permanece a cada ano? Aplique o fator três vezes.',
  }
  return (
    hints[D.i]?.[D.j] ||
    {
      42: 'Se P for verdadeiro, a afirmação de Ana também será? Repita para P falso.',
      53: 'Em que situação uma implicação com premissa verdadeira é falsa?',
      54: 'Calcule primeiro o valor de cada fala. Depois compare com a veracidade atribuída a quem falou.',
      68: 'Prolongue um lado e compare o ângulo externo com seu suplementar.',
      71: 'Compare base e altura separadamente antes de multiplicar as razões.',
      86: 'Trocar a ordem dos dados muda o par? Compare (1, 1) com (1, 6).',
      133: 'Retire cubos sem alterar a pilha mais alta de cada linha e coluna. Guarde duas montagens.',
    }[D.i]
  )
}
const projectReview = [
  [
    ['Descrevi as escolhas em cada etapa.', 'Expliquei por que posso multiplicar as quantidades.'],
    ['Identifiquei a restrição.', 'Contei os casos permitidos sem repetir nenhum.'],
    [
      'Listei todos os casos de um exemplo menor.',
      'Comparei a lista com minha estratégia de contagem.',
    ],
  ],
  [
    ['Resolvi as três equações.', 'Indiquei o domínio e os casos do parâmetro.'],
    ['Localizei o passo que pode gerar o erro.', 'Mostrei o efeito desse erro na resposta.'],
    [
      'Substituí os candidatos nas equações originais.',
      'Expliquei quais valores descartei e por quê.',
    ],
  ],
  [
    ['Registrei as fatorações de 1 a 60.', 'Relacionei cada expoente ao número de divisores.'],
    ['Agrupei divisores em pares.', 'Justifiquei quando um fator faz par consigo mesmo.'],
    ['Apresentei um número com 12 divisores.', 'Descartei todos os candidatos menores.'],
  ],
  [
    ['Registrei as medidas com unidade.', 'Mostrei como a escala transforma cada comprimento.'],
    ['Calculei a área somando partes.', 'Conferi o resultado tirando as sobras da figura maior.'],
    [
      'Comparei a contagem da malha com as duas contas.',
      'Estimei o erro e indiquei uma possível causa.',
    ],
  ],
  [
    ['Identifiquei a expressão usada em cada conta.', 'Mostrei quais valores substituí.'],
    ['Refiz a conta por outro método.', 'Comparei os dois resultados.'],
    [
      'Mostrei uma conta sem simplificação imediata.',
      'Expliquei a limitação das identidades que testei.',
    ],
  ],
  [
    ['Defini os valores iniciais e a unidade de tempo.', 'Escrevi o termo geral dos dois modelos.'],
    ['Calculei dez termos de cada sequência.', 'Comparei as séries em um mesmo gráfico.'],
    [
      'Indiquei se houve ultrapassagem e quando.',
      'Expliquei quais dados faltam para prever além do décimo termo.',
    ],
  ],
]
for (const d of data) if (projectReview[d.i - 10]) d.rubric = projectReview[d.i - 10][d.j]
function truthModel(i) {
  const { p, q } = S,
    v = (b) => (b ? 'V' : 'F')
  const title = i === 53 ? '((P → Q) e Q) → P' : 'Teste os dois depoimentos'
  if (i === 53 && !(q && !p))
    ready = 'Nesta linha a frase dá verdadeiro. Procure uma linha em que ela dá falso.'
  return tool(
    title,
    vmGrid(
      2,
      [true, false].flatMap((a) =>
        [true, false].map((b) =>
          btn('P ' + v(a) + ' · Q ' + v(b), 'edit({p:' + a + ',q:' + b + '})', p === a && q === b),
        ),
      ),
    ) +
      (i === 53
        ? calc(['P → Q', v(!p || q)], ['(P → Q) e Q', v((!p || q) && q)], ['P', v(p)])
        : calc(
            ['Fala de Ana', i === 42 ? '¬P = ' + v(!p) : '¬Q = ' + v(!q)],
            ['Fala de Beto', i === 42 ? 'P = ' + v(p) : '¬P e ¬Q = ' + v(!p && !q)],
          )) +
      noteV(
        i === 53
          ? 'Compare a premissa com a conclusão P.'
          : 'As falas de Ana e Beto precisam coincidir com P e Q, respectivamente.',
      ) +
      noteV('V = verdadeiro · F = falso'),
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
            (p.givenSteps ? 'Passagem marcada · ' : t + 1 + '. ') + (p.givenSteps || p.cards)[k],
        )
        .join(' / '),
    )
  }
  return notes
}

window.addEventListener('message', (event) => {
  if (event.source !== parent || port || !event.ports[0]) return
  port = event.ports[0]
  const { progress, stored, completed, labs } = event.data
  narracao = event.data.narracao === true
  get('audio').hidden = get('readagain').hidden = !narracao
  if (stored && progress?.done && progress.draft && progress.notes && progress.last) book = progress
  book.retests ??= {}
  for (const k of completed) book.done[k] = true
  for (const k of labs ?? []) if (data[k]) activeLabs.add(k)
  port.onmessage = (event) => result(event.data)
  menu()
})
