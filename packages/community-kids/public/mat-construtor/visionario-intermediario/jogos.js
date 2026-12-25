function initialBoard() {
  return structuredClone(D.lab || {})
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
  if (D.i === 269 && !D.j)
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
  const lines = ['Matemática · Visionário · Intermediário', games[game][0], bridges[game][0]]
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
function inputSetup() {
  const x = get('num')
  if (!x) return
  if (D.i === 76 && S.target === 'type') {
    x.placeholder = 'Máximo ou mínimo'
    return
  }
  x.placeholder =
    {
      55: 'Ex. x < 3',
      57: 'Ex. 1; 4',
      58: 'Ex. 2; 5',
      63: 'Algarismos da base',
      68: 'Ex. −1; 4',
      69: 'Valor ou todos',
      72: 'Ex. −1; 4',
      73: 'Ex. −1; 4',
      79: 'Total de filas',
    }[D.i] ||
    (/chance|probabilidade/i.test(D.q) && !/(denominador|numerador)/i.test(D.q)
      ? 'Ex. 2/5'
      : D.lab
        ? 'Sua previsão'
        : 'Sua resposta')
  const value = get('board').querySelector('[data-send]')?.dataset.send
  if (value && ans !== value)
    x.insertAdjacentHTML(
      'afterend',
      '<button type="button" class="fromPanel" data-v="' +
        esc(value) +
        '" onclick="useModel(this)">Usar ' +
        esc(value) +
        '</button>',
    )
}
const send = (v) => '<span data-send="' + esc(v) + '"></span>'
function guidance() {
  const pair = hintPair()
  if (pair[0] === pair[1])
    pair[1] =
      D.kind === 'ordering'
        ? 'Procure a etapa que depende das informações de todas as outras.'
        : D.o?.length
          ? 'Elimine uma alternativa com um exemplo que a contradiga.'
          : 'Substitua sua previsão nas condições do enunciado e confira o resultado.'
  return pair
}
function hintPair() {
  const clean = (D.hints || [])
    .filter(
      (h) =>
        !/^Separe os dados|^Represente as quantidades|^Procure a relação|^Explique por que a ideia/.test(
          h,
        ),
    )
    .map((h) => h.replace(/^Retome a ideia da missão. /, ''))
  if (D.lab) return [labHint[D.i - 49], prompts[game] + (D.hint ? ' ' + D.hint : '')]
  if (D.i === 269)
    return [
      tip,
      D.j === 1
        ? 'Na peça 4, localize a coluna de três cubos. Reserve uma aresta inteira para ela.'
        : D.j
          ? 'Compare de frente e de cima depois de mudar as fileiras.'
          : 'Compare o total com o número de posições de uma camada vezes a altura.',
    ]
  const extra = taskHint[D.t]
  if (extra) return [clean[0] || tip || prompts[game], extra]
  const h1 = clean[0] || tip || prompts[game],
    h2 = clean[1] || (D.lab && D.hint) || tip || prompts[game]
  return [h1, h2 === h1 ? prompts[game] : h2]
}
function responseTip() {
  const focus = feedbackError()
  if (focus) return focus
  if (D.lab && [79, 81].includes(D.i))
    return D.i === 79
      ? 'Confira todas as filas com A, nas duas posições. Marque apenas as válidas e conte-as.'
      : 'Confira as cartas marcadas e o denominador. Use apenas as cartas que respeitam a condição.'
  if (D.lab && D.i === 87)
    return 'As duas pistas já valem no painel. Ao lado de qual nome está o gato?'
  if (D.lab && D.i === 89)
    return 'As duas pistas já valem no painel. Quem está no 2º lugar da fila?'
  if (D.lab && [57, 68, 69, 72, 73].includes(D.i))
    return 'Liste cada solução real uma vez, separando valores com ponto e vírgula. Observe também se as curvas coincidem ou não se cruzam.'
  if (D.i === 55)
    return 'Indique o sentido da desigualdade junto com o limite, por exemplo x > 2. Ao dividir por um negativo, inverta o sinal.'
  if (D.i === 58)
    return 'Escreva primeiro x e depois y, separados por ponto e vírgula. Substitua nas duas linhas.'
  if (D.t === 'divisao-euclidiana' && number(ans) >= 7)
    return 'O resto precisa ser menor do que o divisor 7. Confira o que sobra depois dos grupos completos.'
  if (D.t === 'semelhanca' && number(ans) === 2 * numbers().at(-1))
    return 'Você dobrou um lado. O que acontece com a outra dimensão?'
  return null
}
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
function desk() {
  tip = prompts[game]
  if (D.kind === 'ordering') return orderTool()
  if (D.i === 269) return workshop(D.j)
  if (D.lab) return labDesk()
  return improve(D.i, D.j) ?? task()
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
/**
 * Triângulo com a base embaixo. O lado `a` fica sempre em frente ao canto A, e assim com os outros.
 * `corners`: letras da esquerda, da direita e do topo. `sides`: nomes da base, do lado que sobe da
 * esquerda e do que sobe da direita. `angles`: o que escrever nos cantos da esquerda e da direita.
 * `height`: mostra a altura em rosa.
 */
function tri(
  base,
  x,
  h,
  { corners = ['B', 'A', 'C'], sides = [], angles = [], height = true } = {},
) {
  const k = Math.min(292 / (Math.max(base, x) - Math.min(0, x)), 127 / h),
    sx = 200 - (k * (Math.max(base, x) + Math.min(0, x))) / 2,
    L = [sx, 154],
    R = [sx + k * base, 154],
    T = [sx + k * x, 154 - k * h]
  // O nome do lado vai do lado de fora. Se a altura passa rente a ele, vai para dentro.
  const name = (p, q, far, t, gap) => {
    if (!t) return ''
    const mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2],
      size = Math.hypot(q[0] - p[0], q[1] - p[1])
    let n = [(p[1] - q[1]) / size, (q[0] - p[0]) / size]
    if (
      n[0] * (far[0] - mid[0]) + n[1] * (far[1] - mid[1]) > 0 !==
      (gap > 0 && gap < 22 + 8 * t.length)
    )
      n = [-n[0], -n[1]]
    const d = 11 + Math.abs(n[0]) * t.length * 4
    return txt(mid[0] + n[0] * d, mid[1] + n[1] * d + 5, t)
  }
  const mark = ([X, Y], way, turn, t) => {
    if (!t) return ''
    const at = (r, z) => X + way * r * Math.cos(z) + ' ' + (Y - r * Math.sin(z)),
      [tx, ty] = at(
        turn > 1.6 ? 34 : Math.min(110, Math.max(42, 15 / Math.tan(turn / 2))),
        turn / 2,
      ).split(' ')
    return (
      '<path d="M' +
      at(23, 0) +
      'A23 23 0 0 ' +
      (way > 0 ? 0 : 1) +
      ' ' +
      at(23, turn) +
      '" fill="none" stroke="#bb7200" stroke-width="3"/>' +
      txt(tx, +ty + 5, t)
    )
  }
  return svg(
    poly([L, R, T].map((p) => p.join(',')).join(' '), blue) +
      (height ? line(...T, T[0], 154, pink, 2) : '') +
      mark(L, 1, Math.atan2(h, x), angles[0]) +
      mark(R, -1, Math.atan2(h, base - x), angles[1]) +
      txt((L[0] + R[0]) / 2, 178, sides[0] ?? 'Base ' + dec(base)) +
      name(L, T, R, sides[1], height ? (-k * x) / 2 : 0) +
      name(R, T, L, sides[2], height ? (k * (x - base)) / 2 : 0) +
      txt(T[0], T[1] - 11, corners[2]) +
      txt(sx - 14, 158, corners[0]) +
      txt(R[0] + 14, 158, corners[1]),
  )
}
/** O triângulo menor e, ao lado, o maior cortado em triângulos iguais a ele. */
function similarArt(n) {
  const w = Math.min(64, 210 / n),
    h = Math.min(58, 148 / n),
    // Um triângulo com a ponta em (x, y); `down` é o de cabeça para baixo.
    one = (x, y, down) =>
      poly(
        down
          ? [x - w / 2, y, x + w / 2, y, x, y + h].join(' ')
          : [x, y, x - w / 2, y + h, x + w / 2, y + h].join(' '),
        down ? teal : blue,
      ),
    X = 268,
    Y = 86 - (n * h) / 2
  return svg(
    one(66, 86 - h / 2) +
      join(
        n,
        (r) =>
          join(r + 1, (c) => one(X + (c - r / 2) * w, Y + r * h)) +
          join(r, (c) => one(X + (c - (r - 1) / 2) * w, Y + r * h, true)),
      ) +
      txt(66, 184, 'Menor') +
      txt(X, 184, 'Maior'),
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
/** Retângulo a × b em quadradinhos, com o recorte c × d no canto de cima. */
function squares(a, b, c, d, cut) {
  const u = Math.min(270 / a, 166 / b),
    X = 200 - (a * u) / 2,
    Y = 95 - (b * u) / 2
  return svg(
    join(a * b, (j) => {
      const x = j % a,
        y = Math.floor(j / a)
      return box(X + x * u, Y + y * u, u - 2, u - 2, cut && x < c && y < d ? gold : blue)
    }),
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
    noteV(a.slice(Math.max(0, v - 6), v).join(' · ') + (v < n ? ' · ?' : '')) +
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

const labHint = [
  'A razão entre as larguras é a mesma que entre as distâncias ao vértice.',
  'Subtraia as coordenadas em cada eixo. A hipotenusa dá a distância direta.',
  'Qual entrada anula x − p? Teste esse valor em P.',
  'Aumente o expoente até encontrar duas potências que cerquem o alvo.',
  'Expanda os fatores e observe o sinal do termo em x.',
  'Um retângulo de lados x e p aparece em duas posições.',
  'Isole o termo em x. Verifique o sinal do número pelo qual vai dividir.',
  'Compare o valor de (−1) elevado a um expoente par e a um ímpar.',
  'Cada cruzamento com o eixo horizontal dá uma raiz. Conte uma raiz dupla apenas uma vez.',
  'Some as duas equações para eliminar y. Depois teste o par.',
  'A posição inicial exige zero multiplicações. Conte as etapas seguintes.',
  'No modo Soma, acumule os valores desde o primeiro termo até a posição escolhida.',
  'Registre os dois últimos termos antes de calcular o próximo.',
  'Faça uma tabela com a posição e o termo. Compare as duas últimas posições.',
  'Anote cada resto ao dividir pela base e leia os restos do último para o primeiro.',
  'Decomponha ambos em primos. No MDC compare os menores expoentes, no MMC os maiores.',
  'Para cada fator primo de expoente e, há e + 1 escolhas, contando o expoente zero.',
  'Multiplique a entrada pela inclinação e acrescente o valor inicial.',
  'Compare a distância ao quadrado do ponto ao centro com o quadrado do raio.',
  'Iguale as duas expressões e teste cada solução nas duas curvas.',
  'Retas com o mesmo coeficiente angular podem ser distintas ou coincidir. Confira os termos constantes.',
  'Compare a altura do gráfico com zero na entrada indicada.',
  'A diferença dentro dos parênteses é calculada antes da potência.',
  'Procure valores de x para os quais a saída é zero. Confira se estão no intervalo.',
  'Aproxime o gráfico do eixo horizontal. Procure cruzamentos e pontos de tangência.',
  'Olhe primeiro para a regra. Uma raiz quadrada exige radicando não negativo.',
  'Siga cada entrada até sua saída. Procure uma entrada associada a duas saídas diferentes.',
  'Use −b/(2a) para localizar o eixo de simetria. Teste essa entrada para obter a altura.',
  'Troque as duas pessoas de lugar. O resultado muda quando existem cargos?',
  'Distribua uma ficha em cada caixa antes de começar a repetir.',
  'Separe as filas que começam por A das filas que terminam em A.',
  'Um único ingresso permite uma escolha. Verifique se faz sentido combinar as alas.',
  'Primeiro restrinja o baralho à condição. Só então identifique as cartas favoráveis.',
  'Reconte as fichas depois da primeira retirada. Ela voltou à urna?',
  'A chance de duas fichas R depende de quantas R restam após a primeira.',
  'Considere apenas a diagonal da soma dada. Nela, conte os pares que contêm a face indicada.',
  'Cada casa representa um par ordenado. Conte as casas com a soma que interessa.',
  'Considere as duas ordens possíveis para retirar fichas de cores diferentes.',
  'Posicione primeiro o animal indicado com certeza. Elimine as possibilidades incompatíveis.',
  'Calcule cada lado da equivalência separadamente. Compare os dois valores.',
  'Monte a fila com uma pista e confira se a outra continua valendo.',
  'A tangente do ângulo de elevação relaciona a altura à distância horizontal.',
  'Compare o cateto oposto com a hipotenusa e preserve a precisão até o fim.',
  'Obtenha a altura multiplicando o lado inclinado pelo seno do ângulo.',
  'O raio até o ponto de contato é perpendicular ao segmento tangente.',
  'Para arcos e setores, use a fração de volta. Para o ângulo inscrito, compare com o central.',
  'A altura divide a base em dois segmentos. Use Pitágoras nos dois triângulos.',
  'Identifique se conhece dois lados e o ângulo entre eles ou um par de ângulos e um lado.',
  'Conte os triângulos que partem de um vértice. Para um ângulo regular divida a soma pelo número de lados.',
  'Identifique o lado oposto e o adjacente ao ângulo A. Compare a razão pedida.',
  'Conte os cubos inteiros em cada dimensão antes de multiplicar as quantidades.',
  'Conte as mudanças de direção do contorno amarelo. Observe quando ele passa por um vértice.',
  'Relacione as bases e faces laterais. Confira se incluiu também as faces ocultas.',
  'Identifique a área da base e a altura. Compare o sólido com o prisma ou cilindro correspondente.',
]
const taskHint = {
  decimal:
    'Compare os valores que um mesmo algarismo pode representar quando ocupa a centena ou a unidade.',
  'trocas-posicionais':
    'Some sua diferença ao segundo número. Se passar do primeiro, diminua a estimativa.',
  'multiplicar-decompor':
    'Multiplique cada parte de um lado por cada uma das duas partes do outro. Marque quatro regiões.',
  'divisao-euclidiana':
    'Se sobram sete ou mais unidades, cabe mais um grupo. Se o resultado ficou negativo, retire um grupo.',
  divisibilidade:
    'Escreva o número como 5k + 2. Observe qual parcela é divisível por 5 após a transformação.',
  ciclo:
    'Procure o múltiplo de três mais próximo que não ultrapasse a posição. Qual símbolo fecha o ciclo?',
  mdc: 'Marque os múltiplos de um dos intervalos. Procure o primeiro número positivo que aparece nas duas listas.',
  'quadrados-magicos': 'Distribua a soma dos nove números em três linhas com o mesmo total.',
  fracoes:
    'Na segunda retirada, o inteiro que você deve considerar é apenas o que restou da primeira.',
  operacoes:
    'Uma única peça que fique de fora exige mais uma caixa. Compare duas quantidades consecutivas de caixas.',
  'medidas-unidades': 'Um quilograma tem mil gramas. Calcule a diferença na mesma unidade.',
  calendario:
    'Descubra quantos minutos faltam para as 10h e subtraia esse intervalo da duração total.',
  proporcao:
    'A escala indica quantos centímetros reais correspondem a 1 cm no mapa. Depois divida por 100 para converter em metros.',
  recorrencia: 'O terceiro termo soma o primeiro e o segundo. Qual par produz o quarto?',
  sistemas: 'Subtraia o valor do pacote menor do valor do pacote maior. Qual ingresso sobra?',
  equacao: 'Tire a diferença da soma: sobram dois números iguais ao menor.',
  igualdade: 'Retire as unidades avulsas do total. Quantas partes iguais ainda restam?',
  algoritmos:
    'Para desfazer as operações, comece pela última. Subtraia a parcela adicionada e desfaça a duplicação.',
  funcao: 'Encontre uma entrada em que as alturas dos dois gráficos coincidam.',
  funcional: 'Escreva a entrada como uma soma de unidades. Use a regra várias vezes.',
  polinomio: 'Dividir por x − 2 equivale a procurar o valor constante que sobra quando x vale 2.',
  fila: 'Converta a posição da direita em uma posição da esquerda. Exclua os dois extremos da contagem.',
  gavetas:
    'Coloque três peças em cada caixa. Ainda há alguma caixa que pode receber uma peça sem formar um grupo de quatro?',
  contagem: 'Multiplique o número de linhas pelo de colunas e retire o único par proibido.',
  caminhos: 'Escolha quais posições da sequência serão ocupadas pelos dois passos para cima.',
  combinatoria:
    'Fixe a quantidade da caixa A. Varie a da caixa B e deixe o restante em C. Depois aumente A em um.',
  'repeticao-combinatoria':
    'Escreva uma sequência com as peças e dois separadores. As posições dos separadores determinam os três grupos.',
  conjuntos: 'Quem usa os dois serviços entra duas vezes na soma. Desconte uma vez a interseção.',
  dados: 'Ordene as três medidas. A mediana deixa uma medida de cada lado.',
  probabilidade:
    'Depois de retirar uma peça A, reduza em um tanto o total de peças quanto o de peças A.',
  condicional:
    'Conte quantos resultados não têm nenhuma cara. Compare essa chance com a de obter pelo menos uma.',
  coordenadas:
    'Eleve cada deslocamento ao quadrado. A distância é a raiz da soma desses quadrados.',
  semelhanca: 'A razão linear atua na base e na altura. Aplique o fator duas vezes.',
  pitagoras: 'Retire o quadrado do lado conhecido do quadrado da diagonal antes de extrair a raiz.',
  area: 'Calcule os dois produtos separadamente e só então retire do maior a parte recortada.',
  extremos: 'Procure pares de fatores de 12. Compare as somas dos lados antes de dobrá-las.',
  angulos:
    'Cada triângulo acrescenta 180 graus. Quantos triângulos você obtém de um mesmo vértice?',
  circulo: 'O setor de 90 graus é um quarto do disco. Ao dividir por π sobra apenas o coeficiente.',
  trigonometria:
    'Calcule a altura com o seno do ângulo entre os lados. Multiplique pela base e divida por dois.',
  cubos: 'Conte as camadas sem esquecer as posições escondidas. Compare com a soma das alturas.',
  espacial: 'A pirâmide preenche um terço do prisma com a mesma base e a mesma altura.',
  analitica3d: 'Some os três coeficientes de t e compare o produto com o valor pedido no plano.',
  'oficina-pecas':
    'Na montagem, experimente primeiro a peça 4 junto a uma aresta externa. Encaixe a menor peça por último.',
}
// Representações para o palco isolado. O Core avalia a resposta e os dois estados fora do iframe.
function graphModel(i, { a, b, c, shape }) {
  if (i === 66 || i === 69 || (i === 74 && shape === 'linear'))
    return [(x) => a * x + b, a + 'x' + sig(b)]
  if (i === 74)
    return [
      (x) => (x < b ? undefined : a * Math.sqrt(x - b) + c),
      a + '·√(x' + sig(-b) + ')' + sig(c),
    ]
  if (i === 71) return [(x) => a * (x - b) ** 2 + c, a + '·(x' + sig(-b) + ')²' + sig(c)]
  return [(x) => a * x * x + b * x + c, a + 'x²' + sig(b) + 'x' + sig(c)]
}
function countCases(s) {
  if (s.kind === 'tree')
    return [
      ...range(s.first).map((i) => 'A' + (i + 1)),
      ...range(s.second).map((i) => 'B' + (i + 1)),
    ].map((id) => ({ id, label: id }))
  const people = range(s.size).map((i) => letters[i])
  return people.flatMap((a, j) =>
    people
      .filter((b, k) => (s.ordered ? a !== b : k > j))
      .map((b) => ({ id: a + b, label: a + ' → ' + b })),
  )
}
function cardOutcomes(s) {
  return [
    ['copas', 'Copas', '♥'],
    ['ouros', 'Ouros', '♦'],
    ['paus', 'Paus', '♣'],
    ['espadas', 'Espadas', '♠'],
  ].flatMap(([suit, name, symbol], j) =>
    range(s.ranks).map((i) => ({
      id: suit + '-' + (i + 1),
      rank: i + 1,
      symbol,
      red: j < 2,
      label: i + 1 + ' de ' + name,
    })),
  )
}
function triangleMeasures(i, { a, b, c, angle, secondAngle, distance, law }) {
  const rad = (degrees) => (degrees * Math.PI) / 180,
    u = rad(angle)
  if (i === 90) return { base: distance, x: 0, height: distance * Math.tan(u) }
  if (i === 91) return { base: b * Math.cos(u), x: 0, height: b * Math.sin(u), third: b }
  if (i === 98) return { base: b, x: 0, height: a }
  if (i === 95 || (i === 96 && law === 'senos')) {
    if (i === 96) {
      b = (a * Math.sin(rad(secondAngle))) / Math.sin(u)
      c = (a * Math.sin(rad(180 - angle - secondAngle))) / Math.sin(u)
    }
    const x = (b * b + c * c - a * a) / (2 * c)
    return { base: c, x, height: Math.sqrt(Math.max(0, b * b - x * x)) }
  }
  return { base: a, x: b * Math.cos(u), height: b * Math.sin(u) }
}
/** Letras e nomes dos lados nos laboratórios: `a` em frente a A, `b` em frente a B, `c` em frente a C. */
function labTriangle(i, { a, b, c, angle, secondAngle, distance, law }) {
  if (i === 90) return { sides: ['Distância ' + distance], angles: ['', angle + '°'] }
  if (i === 91) return { sides: ['', '', 'Hipotenusa'], angles: ['', angle + '°'] }
  if (i === 98) return { sides: ['b = ' + b, 'a = ' + a, ''] }
  if (i === 95) return { corners: ['A', 'B', 'C'], sides: ['c = ' + c, 'b = ' + b, 'a = ' + a] }
  if (i === 96 && law === 'senos')
    return {
      corners: ['A', 'B', 'C'],
      sides: ['c', 'b = ?', 'a = ' + a],
      height: false,
      angles: [angle + '°', secondAngle + '°'],
    }
  return {
    corners: ['C', 'B', 'A'],
    sides: ['a = ' + a, 'b = ' + b, i === 96 ? 'c = ?' : 'c'],
    height: i !== 96,
    angles: [angle + '°'],
  }
}
function validModel(i, s) {
  if (i === 75) return s.pairs.every((p) => Math.abs(p.x) <= 4 && Math.abs(p.y) <= 4)
  if (i === 96 && s.law === 'senos') return s.angle + s.secondAngle < 180
  if (i === 100) return s.normalX + s.normalY + s.normalZ > 0
  return true
}
const solidNames = {
  bloco: 'Bloco retangular',
  cilindro: 'Cilindro',
  cone: 'Cone',
  piramide: 'Pirâmide de base retangular',
  esfera: 'Esfera',
  'prisma-triangular': 'Prisma de base triangular retângula',
  tetraedro: 'Tetraedro regular',
}
function cuboidSection(state) {
  const normal = { x: state.normalX, y: state.normalY, z: state.normalZ }
  const norm = Math.hypot(normal.x, normal.y, normal.z)
  if (norm === 0) throw new Error('Escolha uma direção não nula para o plano.')
  const dot = (point) => point.x * normal.x + point.y * normal.y + point.z * normal.z
  const offset =
    ((normal.x * state.width + normal.y * state.depth + normal.z * state.height) * state.cut) / 100
  const vertices = Array.from({ length: 8 }, (_, mask) => ({
    x: mask & 1 ? state.width : 0,
    y: mask & 2 ? state.depth : 0,
    z: mask & 4 ? state.height : 0,
  }))
  const points = []
  const add = (point) => {
    if (
      !points.some(
        (existing) =>
          Math.hypot(point.x - existing.x, point.y - existing.y, point.z - existing.z) <
          0.000000001,
      )
    )
      points.push(point)
  }
  vertices.forEach((from, index) => {
    for (const bit of [1, 2, 4]) {
      if (index & bit) continue
      const to = vertices[index | bit]
      if (!to) continue
      const a = dot(from) - offset
      const b = dot(to) - offset
      if (Math.abs(a) < 0.000000001) add(from)
      if (Math.abs(b) < 0.000000001) add(to)
      if (a * b < 0) {
        const fraction = a / (a - b)
        add({
          x: from.x + (to.x - from.x) * fraction,
          y: from.y + (to.y - from.y) * fraction,
          z: from.z + (to.z - from.z) * fraction,
        })
      }
    }
  })
  if (points.length < 3) return points
  const center = points.reduce(
    (sum, point) => ({
      x: sum.x + point.x / points.length,
      y: sum.y + point.y / points.length,
      z: sum.z + point.z / points.length,
    }),
    { x: 0, y: 0, z: 0 },
  )
  const first = points[0]
  if (!first) return []
  const ux = first.x - center.x
  const uy = first.y - center.y
  const uz = first.z - center.z
  const uLength = Math.hypot(ux, uy, uz)
  const u = { x: ux / uLength, y: uy / uLength, z: uz / uLength }
  const v = {
    x: (normal.y * u.z - normal.z * u.y) / norm,
    y: (normal.z * u.x - normal.x * u.z) / norm,
    z: (normal.x * u.y - normal.y * u.x) / norm,
  }
  const angle = (point) =>
    Math.atan2(
      (point.x - center.x) * v.x + (point.y - center.y) * v.y + (point.z - center.z) * v.z,
      (point.x - center.x) * u.x + (point.y - center.y) * u.y + (point.z - center.z) * u.z,
    )
  return points.sort((a, b) => angle(a) - angle(b))
}

function labDesk() {
  const { i, transfer: f } = D,
    s = S,
    { a, b, c, p, q, angle: u, radius: r, distance: d } = s,
    x = s.test ?? 0
  const model = (t, h, ctrl) => panel(t, h, row(ctrl))
  tip = D.hint || prompts[game]
  if (i === 49) {
    const y = 24 + (140 * s.near) / s.far,
      w = (142 * s.near) / s.far
    return model(
      'Paralelas e segmentos',
      svg(
        line(200, 24, 58, 164, blue) +
          line(200, 24, 342, 164, blue) +
          line(200 - w, y, 200 + w, y, teal, 5) +
          line(58, 164, 342, 164, teal, 5) +
          txt(200, y - 8, s.sideA) +
          txt(200, 183, '?') +
          txt(42, y, s.near) +
          txt(32, 168, s.far),
      ),
      num('sideA', 'Largura', s.sideA, 1, 5) +
        gm('near', 1, Math.min(s.far - 1, 5)) +
        gm('far', s.near + 1, 10),
    )
  }
  if (i === 50) {
    const m = s.start,
      n = s.target,
      k = s.which ? 'target' : 'start',
      z = s[k]
    return panel(
      'A (' + m.x + ', ' + m.y + ')  ·  B (' + n.x + ', ' + n.y + ')',
      planePlot(m.x, m.y, n.x, n.y) +
        noteV('Pelos eixos · ' + (Math.abs(n.x - m.x) + Math.abs(n.y - m.y)) + ' unidades'),
      tab(['Mover A', 'Mover B'], 'which') +
        row(
          ...[
            [0, 1, '↑'],
            [-1, 0, '←'],
            [1, 0, '→'],
            [0, -1, '↓'],
          ].map(([dx, dy, t]) =>
            btn(t, 'edit({' + k + ':{x:' + (z.x + dx) + ',y:' + (z.y + dy) + '}})'),
          ),
        ),
    )
  }
  if (i === 51 || i === 57) {
    const fn = (t) => a * t * t + b * t + c
    return model(
      i === 51 ? 'Divisor  x − (' + p + ')' : 'Procure os zeros',
      graph(fn, null, s.probe) +
        noteV(
          'P(x) = ' + a + 'x²' + sig(b) + 'x' + sig(c) + '  ·  P(' + s.probe + ') = ' + fn(s.probe),
        ),
      gm('b', -8, 8) + gm('c', -12, 12) + (i === 51 ? gm('p', -5, 5) : '') + gm('probe', -8, 8),
    )
  }
  if (i === 52)
    return model(
      'Alvo · ' + a + 'ˣ = ' + b,
      cols(
        range(5).map((i) => a ** i),
        range(5),
        s.probe,
      ) + noteV('Expoente ' + s.probe + ' → ' + dec(a ** s.probe)),
      gm('a', 2, 5) + gm('b', 1, 30) + gm('probe', -3, 6),
    )
  if (i === 53)
    return model(
      'Compare a forma fatorada',
      graph((t) => (t - p) * (t - q), null, p) +
        noteV('(x − ' + p + ')(x − ' + q + ')  =  x²' + sig(-p - q) + 'x' + sig(p * q)),
      gm('p', 1, 6) + gm('q', 1, 6),
    )
  if (i === 54)
    return model(
      'Quadrado de lado x + ' + p,
      svg(
        box(113, 10, 92, 92, blue) +
          box(210, 10, p * 12, 92, teal) +
          box(113, 107, 92, p * 12, teal) +
          box(210, 107, p * 12, p * 12, gold),
      ) + noteV('Azul · x²　 Verde · ' + p + 'x por região　 Amarelo · ' + p + '²'),
      step('p', 'p', p, 1, 6),
    )
  if (i === 55)
    return model(
      'Teste os dois lados',
      big(a + 'x' + sig(b) + ' &lt; ' + c) +
        calc(['Esquerda', a * s.probe + b], ['Direita', c]) +
        noteV(
          a * s.probe + b < c
            ? 'A desigualdade vale neste ponto.'
            : 'A desigualdade não vale neste ponto.',
        ),
      choice('a', 'a = 2', 2) + choice('a', 'a = −2', -2) + gm('probe', -10, 10),
    )
  if (i === 56)
    return model(
      'Divisor x − (' + s.root + ')',
      big('P(x) = x<sup>' + s.exponent + '</sup> − 1') +
        calc(['Potência par', '(−1)² = 1'], ['Potência ímpar', '(−1)³ = −1']),
      step('exponent', 'Expoente', s.exponent, 1, 120),
    )
  if (i === 58) {
    const y = s.testY ?? 1
    return model(
      'Interseção das duas retas',
      graph(
        (t) => c - t,
        (t) => t - s.f,
        s.probe,
      ) + calc(['x + y = ' + c, s.probe + y], ['x − y = ' + s.f, s.probe - y]),
      gm('probe', -10, 10) + num('testY', 'Teste y', y, -10, 10),
    )
  }
  if (i <= 62) {
    const pg = i < 61
    return panel(
      (s.showSum ? 'Soma até ' : 'Termo na posição ') + s.position,
      sequenceArt(
        s.start,
        pg ? s.start * s.ratio : s.second,
        s.position,
        pg ? 'pg' : 'rec',
        s.ratio,
      ),
      row(gm('start', 1, 8), pg ? gm('ratio', 1, 3) : gm('second', 1, 10), gm('position', 3, 12)) +
        (i === 60
          ? pick('showSum', [
              [false, 'Termo'],
              [true, 'Soma'],
            ])
          : ''),
    )
  }
  if (i === 63) {
    let z = s.n,
      vals = []
    while (z) {
      vals.push(z + ' ÷ ' + s.base + ' → ' + Math.floor(z / s.base) + ' · resto ' + (z % s.base))
      z = Math.floor(z / s.base)
    }
    return model(
      'Divisões sucessivas',
      noteV(vals.slice(0, (s.v ?? 0) + 1).join('<br>')) +
        btn(
          'Próxima divisão',
          'edit({v:' + (1 + (s.v ?? 0)) + '})',
          false,
          s.v >= vals.length - 1 || vals.length === 1 ? 'disabled' : '',
        ),
      gm('n', 2, 120) + gm('base', 2, 9),
    )
  }
  if (i === 64 || i === 65)
    return model(
      i === 65 ? 'Investigue os divisores' : 'Compare os fatores primos',
      big(s.n + ' = ' + factorize(s.n)) +
        (i === 64
          ? big(s.other + ' = ' + factorize(s.other)) +
            pick('findLcm', [
              [false, 'MDC'],
              [true, 'MMC'],
            ])
          : noteV('Resto ao dividir por ' + (s.div ?? 2) + ' · ' + (s.n % (s.div ?? 2)))),
      gm('n', 2, 120) + (i === 64 ? gm('other', 2, 90) : num('div', 'Divisor', s.div ?? 2, 1, 120)),
    )
  if (i === 67) {
    const z = s.secondIntercept
    return model(
      'Centro (' + a + ', ' + b + ') · raio ' + c,
      svg(
        line(30, 95, 370, 95, '#abb9d5') +
          line(200, 12, 200, 178, '#abb9d5') +
          [-12, -8, -4, 4, 8, 12]
            .map(
              (t) =>
                line(200 + t * 11, 91, 200 + t * 11, 99, '#abb9d5', 2) + txt(200 + t * 11, 113, t),
            )
            .join('') +
          [-4, 4]
            .map(
              (t) =>
                line(196, 95 - t * 11, 204, 95 - t * 11, '#abb9d5', 2) + txt(184, 100 - t * 11, t),
            )
            .join('') +
          circle(200 + a * 11, 95 - b * 11, c * 11, blue) +
          point(200 + a * 11, 95 - b * 11, 4, blue) +
          point(200 + s.input * 11, 95 - z * 11, 6, pink),
      ) + noteV('Ponto P (' + s.input + ', ' + z + ')'),
      num('a', 'Centro x', a, -4, 4) +
        num('b', 'Centro y', b, -2, 2) +
        num('c', 'Raio', c, 1, 5) +
        num('input', 'x de P', s.input, -8, 8) +
        num('secondIntercept', 'y de P', z, -6, 6),
    )
  }
  if (i <= 74) {
    const [f, desc] = graphModel(i, s),
      g = [68, 69].includes(i) ? (t) => s.secondSlope * t + s.secondIntercept : null
    return model(
      'Domínio de −8 a 8 · verifique restrições',
      graph(f, g, s.input) +
        noteV(
          'f(x) = ' +
            desc +
            (g ? '　 g(x) = ' + s.secondSlope + 'x' + sig(s.secondIntercept) : '') +
            '<br>x = ' +
            s.input +
            '　 f(x) = ' +
            (f(s.input) == null ? 'fora do domínio' : dec(f(s.input))) +
            (g ? '　 g(x) = ' + dec(g(s.input)) : ''),
        ),
      gm('a', -4, 4) +
        gm('b', -6, 6) +
        ([66, 69].includes(i) || (i === 74 && s.shape === 'linear') ? '' : gm('c', -8, 8)) +
        gm('input', -8, 8) +
        (g ? gm('secondSlope', -4, 4) + gm('secondIntercept', -6, 6) : ''),
    )
  }
  if (i === 75) {
    const k = s.sel ?? 0,
      v = s.pairs[k]
    return panel(
      'Toque em um par para editá-lo',
      svg(
        line(58, 95, 342, 95, '#8191b5', 2) +
          line(200, 7, 200, 183, '#8191b5', 2) +
          s.pairs
            .map(({ x, y }, j) =>
              point(200 + 28 * x, 95 - 19 * y, j === k ? 8 : 5, j === k ? pink : blue),
            )
            .join(''),
      ) +
        vmGrid(
          2,
          s.pairs.map(({ x, y }, j) => btn(x + ' → ' + y, 'edit({sel:' + j + '})', j === k)),
        ) +
        noteV('Entradas · ' + [...new Set(s.pairs.map((z) => z.x))].join(', ')),
      row(
        ...['x', 'y'].map(
          (key) =>
            btn(key + ' −', 'changePair(' + k + ",'" + key + "',-1)") +
            btn(key + ' +', 'changePair(' + k + ",'" + key + "',1)"),
        ),
      ),
    )
  }
  if (i === 76)
    return model(
      'f(x) = ' + a + 'x²' + sig(b) + 'x' + sig(c),
      graph((t) => a * t * t + b * t + c, null, -b / (2 * a), 12) +
        opts('target', { x: 'Entrada x', y: 'Altura y', type: 'Máximo ou mínimo' }),
      pick(
        'a',
        [-3, -2, -1, 1, 2, 3].map((n) => [n, 'a = ' + n]),
      ) +
        gm('b', -6, 6) +
        gm('c', -8, 8),
    )
  if (i === 78)
    return panel(
      'Mova cada ficha para a próxima caixa',
      vmGrid(
        s.boxes,
        range(s.boxes).map((k) =>
          chip(letters[k] + ' · ' + s.positions.filter((j) => j === k).length),
        ),
      ) +
        vmGrid(
          5,
          s.positions.map((v, k) =>
            btn(
              k + 1 + ' → ' + letters[v],
              'edit({positions:S.positions.map((v,j)=>j===' + k + '?(v+1)%S.boxes:v)})',
            ),
          ),
        ) +
        noteV('Tente evitar a primeira repetição.'),
    )
  if (i <= 80) {
    const list = countCases(s)
    if (i === 79 && !s.selected.length)
      ready = 'Falta marcar as filas no painel. Toque em cada fila que tem a pessoa A.'
    return panel(
      i === 80
        ? 'Atrações das duas alas'
        : i === 79
          ? 'Marque todas as filas permitidas'
          : 'Equipes ou cargos?',
      vmGrid(
        5,
        list.map(({ id, label }) =>
          btn(
            id,
            "mark('selected','" + id + "')",
            s.selected.includes(id),
            'aria-label="' + esc(label) + '"',
          ),
        ),
      ) +
        noteV('Marcados · ' + s.selected.length) +
        (s.selected.length ? send(s.selected.length) : ''),
      i === 77
        ? row(
            btn('Com cargos', 'edit({ordered:true,selected:[]})', s.ordered),
            btn('Sem cargos', 'edit({ordered:false,selected:[]})', !s.ordered),
          )
        : i === 80
          ? row(gm('first', 2, 5), num('second', 'Ala B', s.second, 2, 5))
          : '',
    )
  }
  if (i === 81) {
    if (!s.selected.length) ready = 'Falta marcar as cartas no painel. Toque em cada carta pedida.'
    return panel(
      f ? 'Vermelha ou par · só cartas pares' : 'Vermelha e par · baralho completo',
      vmGrid(
        s.ranks,
        cardOutcomes(s).map((v) =>
          cell(
            v.symbol + ' ' + v.rank,
            "mark('selected','" + v.id + "')",
            s.selected.includes(v.id),
            v.red ? 'red' : '',
            v.label,
          ),
        ),
      ) + noteV('Marcadas · ' + s.selected.length + '　 Total · ' + 4 * s.ranks),
    )
  }
  if (i === 84 || i === 85) {
    const n = s.faces
    return model(
      'Cada casa mostra a soma de dois dados',
      vmGrid(
        n,
        range(n * n).map((k) => {
          const a = (k % n) + 1,
            b = 1 + Math.floor(k / n)
          return cell(
            a + b,
            "mark('marks'," + k + ')',
            s.marks?.includes(k),
            a + b === s.sum ? 'flagged' : '',
            a + ' e ' + b + ' · soma ' + (a + b),
          )
        }),
      ) + noteV('Selecionadas · ' + (s.marks || []).length),
      gm('sum', 2, 12) + (i === 84 ? gm('face', 1, 6) : ''),
    )
  }
  if ([82, 83, 86].includes(i)) {
    const n = s.red + s.blue
    return model(
      s.replacement ? 'Com reposição' : 'Sem reposição',
      flex(dots(s.red, 0, 'R') + dots(s.blue, 1, 'A')) +
        calc(
          ['Após R', s.red - Number(!s.replacement) + ' R · ' + s.blue + ' A'],
          ['Após A', s.red + ' R · ' + (s.blue - Number(!s.replacement)) + ' A'],
        ) +
        noteV('Início · ' + n + ' fichas'),
      gm('red', 1, 6) +
        gm('blue', 1, 6) +
        (i === 83 ? '' : btn('Trocar reposição', 'edit({replacement:!S.replacement})')),
    )
  }
  if (i === 87 || i === 89) {
    const pets = i === 87,
      k = pets ? 'pets' : 'order',
      names = pets ? D.o : ['1º', '2º', '3º'],
      has = (name) => s.pets[D.o.indexOf(name)],
      place = (name) => s.order.indexOf(name),
      both = pets
        ? f
          ? has('Fábio') !== 'cão' && has('Duda') === 'peixe'
          : has('Ana') !== 'gato' && has('Bruno') === 'peixe'
        : f
          ? place('Panda') < place('Raposa') && place('Raposa') < place('Gato')
          : place('Gato') < place('Panda') && place('Panda') < place('Raposa')
    if (!both)
      ready =
        (pets ? 'Falta montar o painel' : 'Falta montar a fila') +
        ': as duas pistas ainda não valem juntas. Troque os animais de lugar.'
    return panel(
      'Troque os elementos de posição',
      noteV(
        pets
          ? f
            ? 'Fábio não tem o cão. Duda tem o peixe.'
            : 'Ana não tem o gato. Bruno tem o peixe.'
          : f
            ? 'Panda antes de Raposa. Gato depois de Raposa.'
            : 'Gato antes de Panda. Raposa depois de Panda.',
      ) + big(s[k].map((v, j) => names[j] + ' · ' + v).join('<br>')),
      row(
        ...[
          [0, 1],
          [1, 2],
          [0, 2],
        ].map(([u, v]) => btn(u + 1 + ' ↔ ' + (v + 1), "swapAt('" + k + "'," + u + ',' + v + ')')),
      ),
    )
  }
  if (i === 88) return logicTool()
  if (i === 94)
    return panel(
      'Medidas do círculo',
      circleChoice(r, u) +
        opts('circleMetric', {
          circumference: 'Contorno',
          area: 'Área',
          arc: 'Arco',
          sector: 'Setor',
          inscribed: 'Ângulo inscrito',
        }),
      row(gm('radius', 1, 10), gm('angle', 10, 350)),
    )
  if (i === 97) return angleChoice()
  if (i === 93) {
    const L = Math.min(176, (76 * d) / r),
      R = (L * r) / d,
      X = 146 + (R * R) / L,
      Y = 96 - Math.sqrt(R * R - (X - 146) ** 2)
    return model(
      'Raio e tangente',
      svg(
        circle(146, 96, R, blue) +
          line(146, 96, 146 + L, 96, blue) +
          line(146, 96, X, Y, teal) +
          line(X, Y, 146 + L, 96, pink) +
          point(146 + L, 96) +
          txt(164 + L, 101, 'P'),
      ) + noteV('Raio ' + r + ' · distância ao centro ' + d),
      gm('radius', 1, Math.min(d - 1, 10)) + gm('distance', r + 1, 25),
    )
  }
  if (i <= 98) {
    const m = triangleMeasures(i, s),
      sen = i === 96 && s.law === 'senos'
    const ctrl =
      i === 90
        ? gm('distance', 2, 25) + gm('angle', 15, 85)
        : i === 91
          ? pick('angle', [
              [30, '30°'],
              [45, '45°'],
              [60, '60°'],
            ]) + num('b', 'Hipotenusa', b, 1, 20)
          : i === 98
            ? opts('ratio', { seno: 'Seno', cosseno: 'Cosseno', tangente: 'Tangente' }) +
              row(gm('a', 1, 15), gm('b', 1, 15))
            : i === 95
              ? gm('a', Math.abs(b - c) + 1, Math.min(20, b + c - 1)) +
                gm('b', Math.abs(a - c) + 1, Math.min(20, a + c - 1)) +
                gm('c', Math.abs(a - b) + 1, Math.min(30, a + b - 1))
              : gm('a', 1, 20) +
                (sen ? num('secondAngle', 'B (°)', s.secondAngle, 15, 179 - u) : gm('b', 1, 20)) +
                gm('angle', 15, sen ? 179 - s.secondAngle : 150)
    return panel(
      i === 90
        ? 'Altura da torre'
        : i === 91
          ? 'Seno de ' + u + '°'
          : i === 95
            ? 'Três lados'
            : i === 98
              ? 'Ângulo de referência em A'
              : sen
                ? 'Lado a oposto a A'
                : 'Ângulo entre os lados',
      tri(m.base, m.x, m.height, labTriangle(i, s)) +
        (i === 96 ? opts('law', { cossenos: 'Cossenos', senos: 'Senos' }) : '') +
        noteV(
          i === 98
            ? 'Oposto ' + a + ' · adjacente ' + b + ' · hipotenusa ' + dec(Math.hypot(a, b))
            : i === 91
              ? 'Hipotenusa ' + dec(m.third) + ' · oposto ' + dec(m.height)
              : i === 90
                ? 'Elevação ' + u + '°'
                : sen
                  ? 'A = ' + u + '° · B = ' + s.secondAngle + '°'
                  : i === 95
                    ? 'Lados ' + [a, b, c].join(' · ')
                    : 'Ângulo incluído ' + u + '°',
        ),
      row(ctrl),
    )
  }
  return solidLab()
}
function changePair(i, k, d) {
  const pairs = structuredClone(S.pairs)
  pairs[i][k] += d
  edit({ pairs })
}
function solidLab() {
  const { width: w, height: h, depth: d, radius: r, shape: t } = S,
    i = D.i
  const dims = row(gm('width', 1, 8), gm('depth', 1, 8), gm('height', 1, 8))
  if (i === 100 || i === 99) {
    let scale = Math.min(290 / (w + d), 148 / (h + 0.35 * (w + d))),
      xy = ({ x, y, z }) => [
        200 + scale * (x - y - (w - d) / 2),
        94 + scale * (0.35 * (x + y - (w + d) / 2) - z + h / 2),
      ],
      edges = ''
    for (let m = 0; m < 8; m++)
      for (const j of [1, 2, 4])
        if (!(m & j)) {
          const p = (v) => xy({ x: v & 1 ? w : 0, y: v & 2 ? d : 0, z: v & 4 ? h : 0 })
          edges += line(...p(m), ...p(m | j), blue, 2)
        }
    const z =
      i === 100
        ? '<polygon points="' +
          cuboidSection(S)
            .map((v) => xy(v).join(','))
            .join(' ') +
          '" fill="#ffc62aab" stroke="#af7000" stroke-width="3"/>'
        : point(...xy({ x: S.spaceX, y: S.spaceY, z: S.spaceZ }), 7, pink) +
          txt(xy({ x: 1, y: 1, z: 1 })[0] + 15, xy({ x: 1, y: 1, z: 1 })[1] + 5, 'P')
    return panel(
      'Bloco · ' + w + ' × ' + d + ' × ' + h + ' cm',
      svg(
        edges +
          (i === 99 ? layerBoxes(xy, w, d, h) : '') +
          z +
          (i === 99
            ? point(...xy({ x: 0, y: 0, z: 0 }), 4, blue) +
              txt(xy({ x: 0, y: 0, z: 0 })[0] - 15, xy({ x: 0, y: 0, z: 0 })[1], 'O')
            : ''),
      ) +
        (i === 99
          ? noteV('P (1, 1, 1) · cubos de aresta ' + S.packing + ' cm') +
            step(
              'stackLevel',
              'Camadas',
              Math.min(S.stackLevel || 0, Math.floor(h / S.packing)),
              0,
              Math.floor(h / S.packing),
            )
          : ''),
      i === 100
        ? row(
            gm('cut', 0, 100),
            num('normalX', 'Direção x', S.normalX, 0, 3),
            num('normalY', 'Direção y', S.normalY, 0, 3),
            num('normalZ', 'Direção z', S.normalZ, 0, 3),
          )
        : dims + step('packing', 'Aresta', S.packing, 1, 6),
    )
  }
  const examine = {
    bloco: 'Três pares de faces retangulares',
    cilindro: 'Duas bases circulares e a lateral retangular',
    esfera: 'Uma superfície curva contínua',
    cone: 'Uma base circular e um setor de raio igual à geratriz',
    piramide: 'Base retangular e quatro triângulos laterais',
    'prisma-triangular': 'Dois triângulos retângulos e três faces retangulares',
  }[t]
  const round = ['cilindro', 'cone', 'esfera'].includes(t)
  return panel(
    solidNames[t] + ' · cm',
    solidArt(t, w, d, h, r) +
      (i === 101 ? noteV(examine) : '') +
      opts('shape', {
        bloco: 'Bloco',
        cilindro: 'Cilindro',
        cone: 'Cone',
        esfera: 'Esfera',
        piramide: 'Pirâmide',
        'prisma-triangular': 'Prisma triangular',
      }),
    round ? row(gm('radius', 1, 6), t === 'esfera' ? '' : gm('height', 1, 8)) : dims,
  )
}
function logicTool() {
  const p = S.p ?? true,
    q = S.q ?? false,
    v = (t) => (t ? 'V' : 'F')
  let rows = [
    ['P', p],
    ['Q', q],
    ['P e Q', p && q],
    ['P ou Q', p || q],
    ['P ⇒ Q', !p || q],
    ['Q ⇒ P', !q || p],
  ]
  if (D.i === 88)
    rows = [
      ['P', p],
      ['Q', q],
      ['não (P e Q)', !(p && q)],
      ['não P ou não Q', !p || !q],
    ]
  return panel(
    'Teste uma linha da tabela',
    calc(...rows.map(([t, x]) => [t, v(x)])) + noteV('V · verdadeiro　 F · falso'),
    row(
      btn('P = ' + v(p), 'edit({p:' + !p + '})', p),
      btn('Q = ' + v(q), 'edit({q:' + !q + '})', q),
    ),
  )
}
function arrangements(n) {
  const s = S,
    marks = s.saved || [],
    p = s.pos ?? 0,
    q = s.q ?? 0,
    k = n - p - q,
    line = [p, q, k].join(' · ')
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
        point(...pts.at(-1), 7, pink),
    ) + noteV('Caminhos guardados · ' + paths.length + '　' + path),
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
function task() {
  let { t, i, j, q } = D,
    s = S,
    ns = numbers(),
    [a, b, c, d] = ns,
    v = s.v ?? 1,
    k = s.k ?? 0,
    m = s.marks || [],
    u = s.used || []
  const tryX = (title, expr, txt = prompts[game], lo = 0, hi = 100, start = 1, inc = 1) =>
    tester(title, 'Teste', start, lo, hi, expr, txt, inc)
  switch (t) {
    case 'decimal': {
      const digits = [a, c, b],
        z = u.map((v) => digits[v]).join('')
      return panel(
        'Monte o maior número',
        '<div class="placesVm">' +
          ['Centenas', 'Dezenas', 'Unidades']
            .map(
              (t, i) =>
                '<div class="' +
                (z[i] ? 'placed' : '') +
                '">' +
                t +
                '<strong>' +
                (z[i] || '·') +
                '</strong></div>',
            )
            .join('') +
          '</div>' +
          noteV(
            !z
              ? 'Escolha o algarismo das centenas.'
              : z
                  .split('')
                  .map((v, i) => v + ' × ' + [100, 10, 1][i])
                  .join(' + '),
          ) +
          (z.length === 3 ? send(z) : ''),
        '<div class="flex digitPadVm">' +
          digits
            .map((x, j) =>
              btn(
                x,
                'edit({used:[...(S.used||[]),' + j + ']})',
                u.includes(j),
                u.includes(j) || (!x && !u.length) ? 'disabled' : '',
              ),
            )
            .join('') +
          btn('Desfazer', 'edit({used:S.used.slice(0,-1)})', false, !u.length ? 'disabled' : '') +
          '</div>',
      )
    }
    case 'trocas-posicionais': {
      const x = s.x ?? 2000
      return panel(
        'Confira pela soma',
        big(a + ' − ' + b + ' = ?') +
          calc(['Minha diferença', x], ['Soma de volta', b + x]) +
          noteV('Compare a soma com ' + a + '.') +
          send(x),
        row(
          num('x', 'Diferença', x, 0, 9999),
          ...[-100, -10, -1, 1, 10, 100].map((v) =>
            btn(v > 0 ? '+' + v : v, 'edit({x:' + Math.max(0, x + v) + '})'),
          ),
        ),
      )
    }
    case 'multiplicar-decompor': {
      const vals = [
        [20, 10],
        [a - 20, 10],
        [20, b - 10],
        [a - 20, b - 10],
      ]
      return panel(
        'Recomponha a área',
        vmGrid(
          2,
          vals.map(([x, y], i) =>
            btn(
              x + ' × ' + y + (m.includes(i) ? ' = ' + x * y : ''),
              "mark('marks'," + i + ')',
              m.includes(i),
            ),
          ),
        ) +
          noteV('Toque nas regiões para incluir cada produto.') +
          big('Subtotal · ' + sum(m.map((j) => vals[j][0] * vals[j][1]))),
      )
    }
    case 'divisao-euclidiana':
      return tryX(
        'Aproxime sem ultrapassar',
        (x) => a + ' − ' + b + ' × ' + x + ' = ' + (a - b * x),
        'Ajuste o quociente até sobrar menos de ' + b + '.',
        0,
        250,
        150,
      )
    case 'divisibilidade':
      return tryX(
        'Construa números de resto 2',
        (x) => 'n = 5 × ' + x + ' + 2 = ' + (5 * x + 2),
        'Triplique o número escolhido e acrescente uma unidade.',
      )
    case 'ciclo':
      return panel(
        'Localize o término de cada ciclo',
        vmGrid(
          3,
          range(9).map((j) =>
            btn(
              k * 3 + j + 1 + ' · ' + ['★', '●', '■'][j % 3],
              'edit({pick:' + j + '})',
              s.pick === j,
            ),
          ),
        ) + noteV('Ciclos anteriores · ' + k),
        step('k', 'Ciclos', k, 0, 17) +
          row(btn('Avançar 10 ciclos', 'edit({k:Math.min(17,(S.k||0)+10)})')),
      )
    case 'mdc':
      return panel(
        'Toques de cada sinal em segundos',
        vmGrid(
          4,
          range(8).map((i) =>
            btn(a * (i + 1), 'edit({x:' + a * (i + 1) + '})', s.x === a * (i + 1)),
          ),
        ) +
          vmGrid(
            4,
            range(8).map((i) =>
              btn(b * (i + 1), 'edit({x:' + b * (i + 1) + '})', s.x === b * (i + 1)),
            ),
          ) +
          noteV('Selecione um tempo e procure coincidências nas duas listas.') +
          (s.x ? send(s.x) : ''),
      )
    case 'invariante':
      return panel(
        'Teste as jogadas',
        big((s.v ?? 5) + ' peças') + noteV('Restos por 2 · início 1 · agora ' + (v % 2)),
        row(
          btn('Retirar 2', 'edit({v:(S.v??5)-2})', false, s.v < 2 ? 'disabled' : ''),
          btn('Adicionar 2', 'edit({v:(S.v??5)+2})'),
        ),
      )
    case 'quadrados-magicos':
      return panel(
        'Compare linhas e colunas',
        vmGrid(
          3,
          [8, 1, 6, 3, 5, 7, 4, 9, 2].map((x, i) =>
            btn(x, "mark('marks'," + i + ')', m.includes(i)),
          ),
        ) + noteV('Soma dos marcados · ' + sum(m.map((j) => [8, 1, 6, 3, 5, 7, 4, 9, 2][j]))),
        btn('Limpar marcas', 'edit({marks:[]})'),
      )
    case 'fracoes':
      return panel(
        'Separe a quantidade em sextos',
        strip(6) +
          noteV('Cada parte vale ' + a / 6 + ' peças.') +
          calc(
            ['Retiradas', ((s.pa || []).length * a) / 6],
            ['Restantes', a - ((s.pa || []).length * a) / 6],
          ),
        btn('Retirar metade', 'edit({pa:[0,1,2]})'),
      )
    case 'operacoes':
      return panel(
        'Simule a capacidade',
        flex(join(v, () => chip(b))) + noteV(v * b + ' vagas para ' + a + ' peças'),
        step('v', 'Caixas', v, 1, 12),
      )
    case 'medidas-unidades':
      return tryX(
        'Teste uma carga em gramas',
        (x) => b + ' + ' + x + ' = ' + (b + x) + ' g',
        'Limite da caixa · ' + a * 1000 + ' g',
        0,
        2000,
        100,
      )
    case 'calendario': {
      const x = 585 + (s.min ?? 0)
      return panel(
        'Avance no relógio',
        big(Math.floor(x / 60) + 'h' + String(x % 60).padStart(2, '0')) +
          noteV(x - 585 + ' minutos desde 9h45'),
        row(
          ...[-15, -5, 5, 15, 30].map((j) =>
            btn((j > 0 ? '+' : '') + j + ' min', 'edit({min:' + Math.max(0, x - 585 + j) + '})'),
          ),
        ),
      )
    }
    case 'proporcao':
      return tryX(
        'Do mapa para a realidade',
        (x) => x + ' cm → ' + x * b + ' cm',
        'Compare a medida em centímetros com o mesmo valor em metros.',
        1,
        10,
      )
    case 'recorrencia':
      return panel('Some os dois termos anteriores', sequenceArt(1, ns[3], 5, 'rec'))
    case 'inducao':
      return tryX(
        'Do caso k ao próximo quadrado',
        (x) => x + '² + ' + (2 * x + 1) + ' = ' + sq(x + 1),
        'Que expressão representa o próximo número ímpar em qualquer etapa?',
        1,
        20,
      )
    case 'radicais':
    case 'potencias':
      return panel(
        'Compare quadrados consecutivos',
        calc([v + '²', sq(v)], [v + 1 + '²', sq(v + 1)]) +
          noteV('Número investigado · ' + a) +
          send(v),
        step('v', 'Lado', v, 1, 14),
      )
    case 'sistemas':
      return tryX(
        'Escolha o preço do inteiro',
        (x) => 'Inteiro ' + x + ' · reduzido ' + (b - x) + '<br>Pacote maior · ' + (b + x),
        'Compare o valor encontrado com o custo dos três ingressos.',
        0,
        b,
      )
    case 'equacao':
      return tryX(
        'Um total e duas partes',
        (x) =>
          fmt(x) +
          ' + ' +
          (a < x ? '(' + fmt(a - x) + ')' : fmt(a - x)) +
          ' = ' +
          fmt(a) +
          '<br>Diferença · ' +
          fmt(Math.abs(2 * x - a)),
        'Ajuste uma parte e observe a diferença.',
        a < b ? -10 : 0,
        a < b ? 15 : a,
        1,
        Number.isInteger(a) ? 1 : 0.5,
      )
    case 'igualdade':
    case 'algoritmos':
      return tryX(
        'Teste a entrada',
        (x) => x + ' → ' + 2 * x + ' → ' + (2 * x + a),
        'Dobre a entrada e acrescente ' + a + '. Compare com ' + b + '.',
      )
    case 'funcional':
      return tryX(
        'Teste somas de parcelas iguais',
        (x) => x + ' × f(1) = ' + x + ' × ' + b + ' = ' + x * b,
        'Compare os inteiros positivos com os múltiplos de f(1).',
        1,
        12,
      )
    case 'funcao':
      return panel(
        'Desloque x até o encontro',
        graph(
          (x) => a * x + b,
          (x) => x + c,
          v,
          24,
        ) +
          calc(['f(' + v + ')', a * v + b], ['g(' + v + ')', v + c]) +
          send(v),
        step('v', 'x', v, -3, 12),
      )
    case 'polinomio':
      return tryX(
        'Substitua a entrada em P',
        (x) => '(' + x + ')³ + ' + a + ' × ' + x + ' + ' + b + ' = ' + (x ** 3 + a * x + b),
        'Que entrada anula o divisor?',
        -8,
        8,
        0,
      )
    case 'logica':
      return panel(
        'Procure um cartão que teste a recíproca',
        vmGrid(
          2,
          ['△ listrado', '△ liso', '□ listrado', '□ liso'].map((t, j) =>
            btn(t, 'edit({test:' + j + '})', s.test === j),
          ),
        ) +
          noteV(
            s.test == null
              ? 'Selecione um cartão.'
              : s.test === 1
                ? 'Esse cartão viola a regra.'
                : 'Esse cartão é compatível com a regra.',
          ),
      )
    case 'fila':
      return panel(
        'Conte as posições entre A e B',
        vmGrid(
          5,
          range(a).map((j) =>
            btn(
              j === b - 1 ? 'A' : j === a - c ? 'B' : j + 1,
              "mark('marks'," + j + ')',
              m.includes(j),
              j === b - 1 || j === a - c ? 'disabled' : '',
            ),
          ),
        ) +
          noteV('Marcadas · ' + m.length) +
          send(m.length),
      )
    case 'gavetas': {
      const n = ns.at(-1),
        bins = s.bins || Array(n).fill(0)
      return panel(
        'Distribua peças sem formar um grupo de quatro',
        vmGrid(
          3,
          bins.map((v, j) => btn(letters[j] + ' · ' + v, 'addBox(' + n + ',' + j + ')', v >= 4)),
        ) + noteV('Peças usadas · ' + sum(bins)),
        row(
          btn('Três em cada', 'edit({bins:Array(' + n + ').fill(3)})'),
          btn('Zerar', 'edit({bins:null})'),
        ),
      )
    }
    case 'contagem':
      return panel(
        'Marque cada par permitido',
        vmGrid(
          a,
          range(a * b).map((j) =>
            btn(
              j ? letters[Math.floor(j / b)] + ((j % b) + 1) : '×',
              "mark('marks'," + j + ')',
              m.includes(j),
              !j ? 'disabled' : '',
            ),
          ),
        ) +
          noteV('Marcados · ' + m.length) +
          send(m.length),
      )
    case 'caminhos':
      return testPaths(a, b)
    case 'combinatoria':
    case 'repeticao-combinatoria':
      return arrangements(a)
    case 'conjuntos':
      return panel(
        'Separe os grupos sem repetir pessoas',
        svg(
          circle(150, 94, 76, blue) +
            circle(250, 94, 76, pink) +
            txt(112, 100, a - k) +
            txt(200, 100, k) +
            txt(288, 100, b - k),
        ) + noteV('Só A · ambos · só B'),
        step('k', 'Em ambos', k, 0, Math.min(a, b)),
      )
    case 'dados':
      return panel(
        'Marque o valor central',
        cols([a, b, c], ['A', 'B', 'C'], s.sel ?? -1) +
          noteV('Compare quantos valores ficam de cada lado.'),
        row(...[a, b, c].map((x, j) => btn(x, 'edit({sel:' + j + '})', s.sel === j))) +
          (s.sel != null ? send(ns[s.sel]) : ''),
      )
    case 'probabilidade':
      return panel(
        'Retire uma peça sem devolver',
        flex(dots(a - (k === 1), 0, 'A') + dots(b - (k === 2), 1, 'B')) +
          calc(['Antes', a + ' A · ' + b + ' B'], ['Restantes', a + b - Number(!!k)]),
        tab(['Início', 'Saiu A', 'Saiu B'], 'k'),
      )
    case 'condicional':
      return panel(
        'Marque os pares com pelo menos uma cara',
        vmGrid(
          2,
          ['Cara · cara', 'Cara · coroa', 'Coroa · cara', 'Coroa · coroa'].map((x, i) =>
            btn(x, "mark('marks'," + i + ')', m.includes(i)),
          ),
        ) +
          big(m.length + ' / 4') +
          send(m.length + '/4'),
      )
    case 'coordenadas':
      ;[c, d] = q.match(/\d+/g).map(Number).slice(-2)
      return panel(
        'Dois deslocamentos e uma diagonal',
        planePlot(0, 0, c, d) +
          calc(['Horizontal', c], ['Vertical', d]) +
          (k ? big(c + '² + ' + d + '² = ' + (c * c + d * d)) : ''),
        tab(['Projeções', 'Quadrados'], 'k'),
      )
    case 'semelhanca':
      return panel(
        'Cubra o triângulo grande',
        similarArt(s.v ?? a) +
          noteV('Cada triângulo pequeno tem área ' + b + '. Quantos cobrem o grande?'),
        step('v', 'Fator linear', s.v ?? a, 1, 4),
      )
    case 'pitagoras':
      return tryX(
        'Compare com a diagonal',
        (x) => a + '² + ' + x + '² = ' + (a * a + x * x),
        'O quadrado da diagonal vale ' + b * b + '.',
        1,
        100,
        10,
      )
    case 'area':
      return panel(
        'Recorte de um canto',
        squares(a, b, c, d, k) + noteV('Painel ' + a + ' × ' + b + ' · recorte ' + c + ' × ' + d),
        tab(['Painel inteiro', 'Destacar recorte'], 'k'),
      )
    case 'extremos': {
      const n = [1, 2, 3, 4, 6, 12][k]
      return panel(
        'Mude a largura e preserve a área',
        svg(
          join(12, (j) =>
            box(
              200 + ((j % n) - n / 2) * Math.min(26, n * 14),
              95 + (Math.floor(j / n) - 6 / n) * Math.min(26, n * 14),
              Math.min(26, n * 14) - 2,
              Math.min(26, n * 14) - 2,
              blue,
            ),
          ),
        ) + noteV('Retângulo ' + n + ' × ' + 12 / n),
        tab(['1', '2', '3', '4', '6', '12'], 'k'),
      )
    }
    case 'angulos':
      return panel(
        'Triangulação a partir de um vértice',
        polygonArt(s.n ?? a),
        step('n', 'Lados', s.n ?? a, 3, 12),
      )
    case 'circulo':
      return panel(
        'Fração de uma volta',
        sector(a, 90 * (k + 1)),
        tab(['90°', '180°', '270°'], 'k'),
      )
    case 'trigonometria':
      return panel(
        'Altura por projeção',
        tri(a, b * Math.cos(rad(c)), b * Math.sin(rad(c)), {
          corners: ['C', 'B', 'A'],
          sides: ['a = ' + a, 'b = ' + b, ''],
          angles: [c + '°'],
        }) +
          noteV(
            'Lados ' +
              a +
              ' e ' +
              b +
              ' · ' +
              c +
              '°' +
              (k ? ' · altura ' + dec(b * Math.sin(rad(c))) : ''),
          ),
        tab(['Triângulo', 'Exibir altura'], 'k'),
      )
    case 'cubos': {
      const h = s.h ?? c
      return panel(
        'Conte uma camada por vez',
        blocks(
          3,
          1,
          h,
          range(3 * h).map((i) => (Math.floor(i / 3) < ns[i % 3] ? 1 + (i % 3) : 0)),
        ) + noteV('Alturas · ' + [a, b, c].join(', ')),
        step('h', 'Até a camada', h, 1, c),
      )
    }
    case 'espacial':
      return panel(
        'Compare com o prisma de mesma base',
        solidArt(k ? 'bloco' : 'piramide', 4, 4, b, 0) +
          noteV('Base ' + a + ' · altura ' + b + ' · esquema sem escala'),
        tab(['Pirâmide', 'Prisma'], 'k'),
      )
    case 'analitica3d':
      return panel(
        'Percorra a reta',
        big('(' + v + ', ' + v * 2 + ', ' + v * 3 + ')') +
          calc(['x + y + z', 6 * v], ['Plano', ns.at(-1)]) +
          send(v),
        step('v', 't', v, 0, 10),
      )
  }
  return custom(i, j) ?? practice(i, j)
}
function addBox(n, j) {
  const bins = S.bins || Array(n).fill(0)
  bins[j]++
  edit({ bins })
}
function practice(i, j) {
  let s = S,
    q = D.q,
    v = s.v ?? 1,
    k = s.k ?? 0,
    x = s.x ?? 1,
    y = s.y ?? 2,
    ns = numbers(),
    [a, b, c, d] = ns
  const demo = (t, h, controls) => panel(t, h, controls),
    XY = row(num('x', 'x', x, -99, 99), num('y', 'y', y, -99, 99))
  if (i === 32 && j < 8) {
    if (j === 5)
      return tester(
        'Idades em cinco anos',
        'Filho hoje',
        8,
        0,
        25,
        (x) => 'Filho ' + (x + 5) + ' · pai ' + (55 - x),
        'Compare a idade do pai com o triplo da idade do filho.',
      )
    const names = [
        ['Ana', 'Bruno', 'Caio'],
        ['Ana', 'Bia', 'Caio', 'Dudu'],
        ['Ana', 'Bia', 'Caio', 'Dudu'],
        ['1', '2', '3', '4', '5'],
        ['Bolas', 'Cubos', 'Mista'],
        [],
        ['Vermelho', 'Azul', 'Verde', 'Amarelo'],
        ['A', 'B', 'C'],
      ][j],
      a = s.list || names
    return panel(
      j === 0
        ? 'Ordem dos donos · gato, cão, peixe'
        : j === 3
          ? 'Do mais leve ao mais pesado'
          : 'Teste uma ordem',
      vmGrid(
        a.length,
        a.map((name, u) => btn(name, 'reorder(' + u + ')', s.pos === u)),
      ) +
        noteV('Escolha dois elementos para trocar de lugar.') +
        noteV(a.join(' → ')),
    )
  }
  if (i < 3 || (i >= 30 && i <= 35)) {
    if (/todos|todo |cada|existe|algum/i.test(q))
      return panel(
        'Teste uma afirmação sobre o grupo',
        vmGrid(
          4,
          range(8).map((j) =>
            btn(
              letters[j] + (s.marks?.includes(j) ? ' ✓' : ' ·'),
              "mark('marks'," + j + ')',
              s.marks?.includes(j),
            ),
          ),
        ) +
          noteV('Marque quem atende à condição.') +
          calc(['Atendem', s.marks?.length || 0], ['Não atendem', 8 - (s.marks?.length || 0)]),
      )
    return logicTool()
  }
  if (i <= 8) {
    const n =
        s.n ??
        {
          3: [10, 5, 3, 5, 26, 4, 9, 3],
          4: [10, 8, 12, 7, 15, 6, 5, 5],
          7: [12, 6, 6],
          8: [14, 2, 6],
        }[i]?.[j] ??
        Math.min(a || 6, 15),
      r =
        s.r ??
        { 3: [4, 3, 3, 3, 3, 4, 3, 2], 4: [3, 3, 2, 2, 2, 3, 2, 5], 7: [3, 2, 3], 8: [4, 2, 4] }[
          i
        ]?.[j] ??
        Math.min(3, n),
      mode = s.mode ?? (i === 3 ? [0, 1, 0, 1, 0, 1, 0, 1][j] : 2)
    const fac = (n) => (n ? fac(n - 1) * n : 1),
      factors = range(r).map((k) => (mode ? n - k : n)),
      den = mode === 2 ? fac(r) : 1
    return demo(
      'Compare formas de contar',
      big(factors.join(' × ') + (mode === 2 ? ' ÷ ' + den : '')) +
        noteV(
          'Casos · ' + Math.round(factors.reduce((a, b) => a * b, 1) / den).toLocaleString('pt-BR'),
        ) +
        toggleRow('mode', ['Repetir', 'Ordenar', 'Escolher'], mode),
      row(num('n', 'Opções', n, r, 30), num('r', 'Vagas', r, 1, Math.min(n, 9))),
    )
  }
  if (i <= 12) {
    if ((i === 10 && j !== 9) || (j === 1 && i > 10)) {
      const [m, b, n, d] =
        i === 11
          ? [4, -9, 1, 6]
          : i === 12
            ? [-1, 11, 2, -7]
            : [
                [1, 1, 3, -5],
                [2, 1, 2, 1],
                [20, 0, 10, 30],
                [-1, 5, 1, -1],
                [1, 2, 3, -1],
                [-1, 6, 0, 0],
                [1, 2, -1, 6],
                [2, 3, 2, 7],
              ][j]
      return twoLines(m, b, n, d)
    }
    const pts =
      q
        .replaceAll('−', '-')
        .match(/\(-?\d+,\s*-?\d+\)/g)
        ?.map((v) => v.match(/-?\d+/g).map(Number)) || []
    const [A, B] = [pts[0] || [0, 0], pts[1] || [4, 3]],
      X = s.x ?? B[0],
      Y = s.y ?? B[1]
    return demo(
      'Plano de teste · A (' + A.join(', ') + ')',
      planePlot(...A, X, Y) + calc(['Δx', X - A[0]], ['Δy', Y - A[1]]),
      row(num('x', 'Bₓ', X, -50, 50), num('y', 'Bᵧ', Y, -50, 50)),
    )
  }
  if (i === 13) {
    const eq = [
      [
        ['2x + 3y', 2 * x + 3 * y],
        ['x − y', x - y],
      ],
      [
        ['x + y', x + y],
        ['xy', x * y],
      ],
      [
        ['x + 1', x + 1],
        ['x² + y²', x * x + y * y],
      ],
      [
        ['x + 2y', x + 2 * y],
        ['2x + 4y', 2 * x + 4 * y],
      ],
      null,
      [
        ['x + y', x + y],
        ['2x + 2y', 2 * x + 2 * y],
      ],
      [
        ['x² − y²', x * x - y * y],
        ['x − y', x - y],
      ],
    ][j]
    return demo('Substitua o par nas expressões', calc(...eq), XY)
  }
  if (i === 14 || (i === 15 && j === 2)) {
    const n = s.n ?? (i === 15 ? 2 : [3, 2, 4, 10, 2, 3, 2, 2][j] || 2)
    return demo(
      'Da potência ao logaritmo',
      big(n + '<sup>' + v + '</sup> = ' + dec(n ** v)) +
        noteV('log na base ' + n + ' de ' + dec(n ** v) + ' ≈ ' + v),
      row(num('n', 'Base', n, 2, 10), num('v', 'Expoente', v, -3, 9, 0.5)),
    )
  }
  if (i === 15 || (i === 23 && j !== 9)) {
    const [a, b, c] =
      i === 15
        ? [1, -10, s.c ?? 1]
        : j === 3
          ? [-2, 8, 0]
          : j === 4
            ? [1, -10, 16]
            : j === 5
              ? [1, 4, s.c ?? 1]
              : j === 6
                ? [-1, 10, 0]
                : [1, -6, 5]
    const f = (t) => a * t * t + b * t + c
    return demo(
      'Investigue a simetria',
      graph(f, null, x, j === 6 ? 28 : 12) +
        noteV('f(t) = ' + a + 't²' + sig(b) + 't' + sig(c)) +
        calc(['f(' + x + ')', f(x)], ['f(' + (x + 1) + ')', f(x + 1)]),
      row(num('x', 'Entrada', x, -10, 10), i === 15 || j === 5 ? num('c', 'k', c, -6, 30) : ''),
    )
  }
  if (i === 16 || i === 17) {
    const t =
        s.shape ??
        (/esfera/.test(q)
          ? 'esfera'
          : /cilindro/.test(q)
            ? 'cilindro'
            : /cone/.test(q)
              ? 'cone'
              : /pirâmide/.test(q)
                ? 'piramide'
                : 'bloco'),
      w = s.w ?? 3,
      h = s.h ?? (i === 17 && j === 9 ? 3 : 4)
    return demo(
      'Modelo de teste · ' + solidNames[t],
      solidArt(t, w, w, h, w) + toggleShape(t),
      row(
        num('w', ['bloco', 'piramide'].includes(t) ? 'Base quadrada · lado' : 'Raio', w, 1, 6),
        t === 'esfera' ? '' : num('h', 'Altura', h, 1, 8),
      ),
    )
  }
  if (i <= 20) {
    const z = s.n ?? Math.min(9999, Math.max(2, a || 12))
    return demo(
      'Investigue um inteiro',
      big(z + ' = ' + factorize(z)) + calc(['Quociente', Math.floor(z / y)], ['Resto', z % y]),
      row(num('n', 'Inteiro', z, 2, 9999), num('y', 'Divisor', y, 1, 999)),
    )
  }
  if ((i === 21 && [3, 7].includes(j)) || i === 23 || (i === 24 && j === 0)) {
    if (i === 24)
      return tester(
        'Teste o radicando',
        'Entrada',
        3,
        -10,
        15,
        (t) => t + ' − 7 = ' + (t - 7),
        'A raiz quadrada real exige um radicando não negativo.',
      )
    return demo(
      'Mude as saídas de uma relação',
      vmGrid(
        3,
        [1, 2, 3].map((t, u) =>
          btn(t + ' → ' + (s.out?.[u] ?? [4, 4, 5][u]), 'outputAt(' + u + ')'),
        ),
      ) + noteV('Toque nas setas. Dois números podem chegar à mesma saída?'),
      btn(s.extra ? 'Remover 1 → 9' : 'Incluir 1 → 9', 'edit({extra:!S.extra})', s.extra),
    )
  }
  if (i === 21 || i === 24) {
    const f =
      i === 24
        ? (t) => (t - 3) ** 2 + 1
        : [
            (t) => 3 * t - 5,
            (t) => t * t - 2 * t,
            (t) => 2 * t + 1,
            null,
            (t) => 1 / (t - 3),
            (t) => t * t + 1,
            (t) => (t + 2) ** 2,
          ][j]
    return demo(
      'Observe a saída em cada entrada',
      graph(f, null, x, 16) + big(x + ' → ' + (Number.isFinite(f(x)) ? dec(f(x)) : 'indefinida')),
      step('x', 'Entrada', x, -12, 12),
    )
  }
  if (i === 22) {
    const args = [
      [1, 3, 0, 11],
      [-2, 7, 0, 1],
      [3, 5, 0, 35],
      [-1, 2, 0, 0],
      [2, -6, 0, 0],
      [3, 1, 3, -4],
      [-8, 200, 0, 40],
      [1, 2, -1, 6],
    ][j]
    return twoLines(...args)
  }
  if (i === 25 && j === 5) {
    const n = s.tri ?? 0,
      A = [80, 164],
      B = [320, 164],
      C = [270, 24],
      E = [110, 24],
      t = 0.6,
      Q = [A[0] + (C[0] - A[0]) * t, A[1] + (C[1] - A[1]) * t],
      face = (p, q, on, c) => (on ? poly([p, q, Q].map((v) => v.join(',')).join(' '), c) : '')
    return demo(
      'Trapézio de bases 4 e 6',
      svg(
        poly([A, B, C, E].map((v) => v.join(',')).join(' '), blue) +
          face(A, B, n !== 1, gold) +
          face(E, C, n !== 0, pink) +
          line(...A, ...C, teal) +
          line(...E, ...B, teal) +
          point(...Q, 5, blue) +
          txt(Q[0] + 20, Q[1] + 5, 'P') +
          txt(200, 184, '6') +
          txt(190, 17, '4'),
      ) + noteV('Bases paralelas. Compare os ângulos dos dois triângulos.'),
      toggleRow('tri', ['Base 6', 'Base 4', 'Os dois'], n),
    )
  }
  if (i === 25) {
    const n = s.n ?? 2
    return demo(
      'Amplie sem deformar',
      svg(
        poly('40,125 108,125 40,74', blue) +
          poly('157,160 ' + (157 + 50 * n) + ',160 157,' + (160 - 37.5 * n), teal),
      ) + calc(['Fator dos lados', n], ['Fator de área', n * n]),
      step('n', 'Razão', n, 1, 4),
    )
  }
  if (i === 26) {
    const h = s.h ?? 5,
      w = s.w ?? 6,
      u = s.u ?? 2
    return demo(
      'Desloque o vértice sobre uma paralela',
      tri(w, u, h) + noteV('Altura perpendicular · ' + h),
      row(
        num('w', 'Base', w, 1, 18),
        num('h', 'Altura', h, 1, 18),
        num('u', 'Projeção', u, -10, 18),
      ),
    )
  }
  if (i === 27) {
    if (j === 9)
      return demo(
        'Lados iguais e ângulos diferentes',
        svg(
          poly(
            85 +
              20 * k +
              ',28 ' +
              (225 + 20 * k) +
              ',28 225,' +
              (28 + Math.sqrt(19600 - 400 * k * k)) +
              ' 85,' +
              (28 + Math.sqrt(19600 - 400 * k * k)),
            teal,
          ),
        ) + noteV('Os quatro lados preservam o comprimento.'),
        step('k', 'Deslocamento', k, 0, 6),
      )
    return demo(
      'Altere o ângulo central',
      sector(s.r ?? (j === 4 ? 6 : 4), s.angle ?? (j === 4 ? 60 : 90)),
      row(
        num('r', 'Raio', s.r ?? (j === 4 ? 6 : 4), 1, 12),
        num('angle', 'Ângulo', s.angle ?? (j === 4 ? 60 : 90), 5, 355),
      ),
    )
  }
  if (i === 28 || i === 29) {
    if (j === 2 && s.v == null) v = 3
    const f =
      [
        (t) => t * t,
        (t) => 1 + (t * (t + 1)) / 2,
        (t) => (t * (t - 3)) / 2,
        (t) => (t * (t + 1)) / 2,
        (t) => (t * (t - 1)) / 2,
        (t) => 2 ** (t - 1),
        (t) => 2 ** t - 1,
      ][j] || ((t) => t * t)
    if (i === 29 && j === 0)
      return panel(
        'Marque os índices alcançados',
        vmGrid(
          5,
          range(15).map((z) => btn(z + 1, "mark('marks'," + z + ')', s.marks?.includes(z))),
        ) + noteV('Comece em 2. Cada passo avança duas posições.'),
      )
    if (i === 28 && j === 5) return circleRegions()
    return demo(
      'Teste casos antes de generalizar',
      cols(
        range(6).map((t) => f(v + t)),
        range(6).map((t) => v + t),
      ) + noteV('Primeiro índice · ' + v),
      step('v', 'Início', v, j === 2 ? 3 : 1, 12),
    )
  }
  if (i <= 39) {
    if (i === 37 || (i === 38 && j === 2) || (i === 39 && j === 2)) {
      const u = s.x ?? (j === 0 ? 101 : 8),
        v = s.y ?? (j === 0 ? 99 : 3)
      return demo(
        'Duas formas de calcular',
        calc(
          ['x + y', u + v],
          ['x − y', u - v],
          ['x² − y²', u * u - v * v],
          ['(x + y)(x − y)', (u + v) * (u - v)],
        ),
        row(num('x', 'x', u, -2000, 2000), num('y', 'y', v, -2000, 2000)),
      )
    }
    return demo(
      'Compare um par de raízes',
      graph((t) => (t - x) * (t - y), null, x) +
        noteV('P(t) = (t − ' + x + ')(t − ' + y + ')') +
        calc(['Soma', x + y], ['Produto', x * y]),
      XY,
    )
  }
  if (i <= 43) {
    if (/dado|moeda/.test(q)) {
      const n = /moeda/.test(q) ? 2 : 6
      return demo(
        'Marque os resultados favoráveis',
        vmGrid(
          n,
          range(n * n).map((j) =>
            btn(
              n === 2 ? ['CC', 'CK', 'KC', 'KK'][j] : Math.floor(j / n) + 1 + '·' + ((j % n) + 1),
              "mark('marks'," + j + ')',
              s.marks?.includes(j),
            ),
          ),
        ) +
          noteV(
            (n === 2 ? 'Dois lançamentos · C cara, K coroa · ' : '') +
              (s.marks?.length || 0) +
              ' de ' +
              n * n,
          ),
        btn('Limpar', 'edit({marks:[]})'),
      )
    }
    if (i === 43 && j === 0)
      return panel(
        '12 pessoas com bicicleta',
        svg(
          join(12, (z) => {
            const X = 65 + (z % 6) * 54,
              Y = z < 6 ? 34 : 122,
              both = z < 5
            return (
              circle(X, Y, 13, both ? pink : blue) +
              poly(
                [X - 18, Y + 50, X - 13, Y + 18, X + 13, Y + 18, X + 18, Y + 50].join(' '),
                both ? pink : blue,
              ) +
              (both ? txt(X, Y + 41, 'P') : '')
            )
          }),
        ) + noteV('P · também tem patins'),
      )
    if (i === 41 && j === 2) {
      const pairs = range(5).flatMap((u) => range(4 - u).map((w) => [u + 1, u + w + 2]))
      return panel(
        'Marque os pares de lugares vizinhos',
        flex(join(5, (u) => chip(u + 1))) +
          noteV('Ana e Bia ocupam dois destes cinco lugares.') +
          vmGrid(
            5,
            pairs.map((p, u) =>
              btn(p.join(' e '), "mark('marks'," + u + ')', s.marks?.includes(u)),
            ),
          ) +
          noteV('Marcados · ' + (s.marks?.length || 0) + ' de 10 pares'),
        btn('Limpar', 'edit({marks:[]})'),
      )
    }
    if (i === 41 && j === 6) {
      const n = s.picks ?? 1,
        ways = [60, 1770, 34220, 487635, 5461512],
        above = range(n).map((z) => 60 - z)
      return panel(
        'Quantos cartões diferentes?',
        big(n + (n > 1 ? ' números' : ' número')) +
          noteV(
            n === 1
              ? 'Um cartão para cada número.'
              : n < 6 || win
                ? above.join(' × ') +
                  ' ÷ ' +
                  range(n).reduce((t, z) => t * (z + 1), 1) +
                  ' (ordens dos ' +
                  n +
                  ')'
                : 'Trocar a ordem dos 6 números muda o cartão?',
          ) +
          big(n < 6 || win ? (ways[n - 1] ?? 50063860).toLocaleString('pt-BR') : '?'),
        step('picks', 'Números no cartão', n, 1, 6),
      )
    }
    const good = s.g ?? Math.max(1, Math.min(30, a || 3)),
      total = s.n ?? Math.max(10, good + b || 10, good)
    return demo(
      'Compare casos equiprováveis',
      bar(good, total, 'Casos') +
        big(good + ' de ' + total + ' ≈ ' + dec((100 * good) / total) + '%'),
      row(num('g', 'Favoráveis', good, 0, total), num('n', 'Possíveis', total, good || 1, 1000000)),
    )
  }
  if (i === 44 || i === 45) {
    const p = i === 45 && j !== 9,
      first = s.first ?? (j === 0 && p ? 3 : 1),
      r = s.r ?? (p ? 2 : 1),
      n = s.n ?? 8
    return demo(
      p ? 'Multiplicação constante' : 'Acréscimo constante',
      sequenceArt(first, p ? first * r : first + r, n, p ? 'pg' : 'pa', r),
      row(
        num('first', 'Início', first, 1, 100),
        num('r', 'Razão', r, p ? 0.5 : 1, 8, p ? 0.5 : 1),
        num('n', 'Termos', n, 3, 20),
      ),
    )
  }
  let A = s.a ?? (j === 0 ? a : 5),
    B = s.b ?? (j === 0 ? b : 7),
    u = s.angle ?? (j === 0 ? c : 60)
  if (i === 48) {
    A = s.a ?? (j === 1 ? 4 : 6)
    B = s.b ?? (j === 1 ? 4 : 10)
    u = s.angle ?? (j === 1 ? 120 : 30)
  }
  return demo(
    'Compare lados e ângulo incluído',
    tri(A, B * Math.cos(rad(u)), B * Math.sin(rad(u)), {
      corners: ['A', 'B', 'C'],
      sides: ['c = ' + A, 'b = ' + B, 'a'],
      height: j !== 1,
      angles: [u + '°'],
    }) + calc(['sen ' + u + '°', dec(Math.sin(rad(u)))], ['cos ' + u + '°', dec(Math.cos(rad(u)))]),
    row(
      num('a', 'Lado 1', A, 1, 50),
      num('b', 'Lado 2', B, 1, 50),
      num('angle', 'Ângulo', u, 5, 175),
    ),
  )
}
/** 6.3: pontos na circunferência ligados dois a dois. O 6º número só aparece depois do acerto. */
function circleRegions() {
  const n = win ? 6 : Math.min(5, S.dots ?? 3),
    pts = [8, 62, 131, 184, 251, 303]
      .slice(0, n)
      .map((t) => [200 + 82 * Math.cos(rad(t)), 95 - 82 * Math.sin(rad(t))])
  return panel(
    'Ligue os pontos de um círculo',
    svg(
      circle(200, 95, 82, blue) +
        pts.flatMap((p, j) => pts.slice(j + 1).map((q) => line(...p, ...q, teal, 2))).join('') +
        pts.map((p) => point(...p, 5, pink)).join(''),
    ) +
      vmGrid(
        6,
        [1, 2, 4, 8, 16, win ? 31 : '?'].map((v, j) =>
          chip(j + 1 + ' · ' + v, j + 1 === n ? gold : undefined),
        ),
      ) +
      noteV(
        win
          ? 'Com 6 pontos são 31 regiões, não 32.'
          : 'Com ' + n + (n > 1 ? ' pontos' : ' ponto') + ', conte as regiões do círculo.',
      ),
    win ? '' : step('dots', 'Pontos', n, 1, 5),
  )
}
function twoLines(a, b, c, d) {
  const m = S.m ?? a,
    n = S.n ?? b,
    t = S.t ?? c,
    r = S.r ?? d,
    x = S.x ?? 1
  return panel(
    'Compare as duas retas',
    graph(
      (v) => m * v + n,
      (v) => t * v + r,
      x,
      Math.max(10, Math.abs(b), Math.abs(d)),
    ) + calc([m + 'x' + sig(n), m * x + n], [t + 'x' + sig(r), t * x + r]),
    row(
      num('m', 'a', m, -30, 30),
      num('n', 'b', n, -200, 200),
      num('t', 'c', t, -30, 30),
      num('r', 'd', r, -200, 200),
      num('x', 'x', x, -50, 50),
    ),
  )
}
function toggleShape(shape) {
  return flex(
    ['bloco', 'cilindro', 'cone', 'piramide', 'esfera']
      .map((t) =>
        btn(
          t === 'bloco' ? 'Bloco' : solidNames[t].split(' ')[0],
          "edit({shape:'" + t + "'})",
          shape === t,
        ),
      )
      .join(''),
  )
}
function reorder(u) {
  const list = [...get('board').querySelectorAll('.vmGrid button')].map((b) => b.textContent)
  if (S.pos == null) return edit({ pos: u })
  ;[list[u], list[S.pos]] = [list[S.pos], list[u]]
  edit({ list, pos: null })
}
function outputAt(k) {
  const out = S.out || [4, 4, 5]
  out[k] = (out[k] % 5) + 1
  edit({ out })
}
function custom(i, j) {
  const s = S,
    x = s.x ?? 1,
    y = s.y ?? 2,
    v = s.v ?? 1,
    k = s.k ?? 0
  if ((i === 7 && j === 2) || (i === 6 && j === 9)) {
    const arr = s.letters || [...'BANANA']
    return panel(
      'Permute as letras de BANANA',
      vmGrid(
        6,
        arr.map((v, j) => btn(v, 'swapLetters(' + j + ')', s.pos === j)),
      ) +
        noteV('Escolha duas letras. O que muda se elas forem iguais?') +
        calc(['Disposições registradas', s.words?.length || 0], ['Atual', arr.join('')]),
      btn(
        'Registrar palavra',
        "edit({words:[...(S.words||[]),'" + arr.join('') + "']})",
        false,
        s.words?.includes(arr.join('')) ? 'disabled' : '',
      ),
    )
  }
  if ((i === 3 && [2, 3, 4, 7].includes(j)) || (i === 6 && j === 0)) {
    const list =
      i === 6
        ? [
            ['Início', 5],
            ['Final', 5],
            ['Meio', 8],
          ]
        : {
            2: [
              ['Entradas', 3],
              ['Pratos', 4],
              ['Sobremesas', 2],
            ],
            3: [
              ['Unidades', 2],
              ['Centenas', 4],
              ['Dezenas', 3],
            ],
            4: [
              ['Letras', 26 ** 3],
              ['Dígitos', 100],
            ],
            7: [
              ['Ida A–B', 3],
              ['Ida B–C', 2],
              ['Volta C–B', 1],
              ['Volta B–A', 2],
            ],
          }[j]
    return panel(
      'Escolhas em etapas',
      vmGrid(
        2,
        list.map(([key, val], n) =>
          btn(
            key + (s.marks?.includes(n) ? ' · ' + val : ''),
            "mark('marks'," + n + ')',
            s.marks?.includes(n),
          ),
        ),
      ) +
        noteV('Revele os fatores e justifique cada quantidade.') +
        big(
          'Produto parcial · ' +
            (s.marks || []).reduce((p, n) => p * list[n][1], 1).toLocaleString('pt-BR'),
        ),
    )
  }
  if ((i === 5 && [0, 4].includes(j)) || (i === 8 && j === 1)) {
    const n = i === 8 ? 4 : 3,
      r = i === 5 && j === 0 ? 10 : 2
    return panel(
      'Conte o complemento',
      calc(['Opções por posição', r], ['Sem o símbolo escolhido', r - 1]) +
        big(r + '<sup>' + v + '</sup> − ' + (r - 1) + '<sup>' + v + '</sup>') +
        noteV('Compare com o total de ' + n + ' posições do enunciado.'),
      step('v', 'Posições', v, 1, 5),
    )
  }
  if (i === 9 && j === 4)
    return panel(
      'Teste P no eixo horizontal',
      calc(['PA²', (x - 1) ** 2 + 9], ['PB²', (x - 5) ** 2 + 1]) + noteV('P = (' + x + ', 0)'),
      step('x', 'x', x, -5, 9),
    )
  if ((i === 11 || i === 12) && j === 2) {
    const a = i === 11 ? 5 : -3,
      b = i === 11 ? -2 : 7
    return panel(
      'Centro e raio',
      big('(x' + sig(-a) + ')² + (y' + sig(-b) + ')² = ' + v * v) +
        noteV('Centro (' + a + ', ' + b + ') · altere o raio.'),
      step('v', 'Raio', v, 1, 12),
    )
  }
  if (i === 13 && [4, 7].includes(j))
    return j === 4
      ? tester(
          'Do primeiro ao terceiro',
          'Primeiro',
          1,
          1,
          10,
          (t) => t + ' + ' + 2 * t + ' + ' + 3 * t + ' = ' + 6 * t,
          'Qual soma coincide com o total informado?',
        )
      : panel(
          'Reta e parábola',
          graph(
            (t) => t * t,
            (t) => 2 * t - 1,
            x,
          ) + calc(['x²', x * x], ['2x − 1', 2 * x - 1]),
          step('x', 'x', x, -5, 5),
        )
  if (i === 15 && j === 1)
    return panel(
      'Compare distâncias até zero',
      graph(
        (t) => Math.abs(2 * t - 3),
        () => 7,
        x,
        10,
      ) + big('|2 × (' + x + ') − 3| = ' + Math.abs(2 * x - 3)),
      step('x', 'x', x, -8, 8),
    )
  if ((i === 19 && j === 2) || (i === 20 && j === 2)) {
    const a = i === 20 ? 2 : x,
      b = y
    return panel(
      'Troque dezenas e unidades',
      calc(
        ['Número', 10 * a + b],
        ['Invertido', 10 * b + a],
        ['Soma dos algarismos', a + b],
        ['Diferença', 9 * (a - b)],
      ),
      row(i === 19 ? num('x', 'Dezena', a, 1, 9) : '', num('y', 'Unidade', b, 0, 9)),
    )
  }
  if ((i === 19 && j === 1) || (i === 20 && j === 1)) {
    const a = i === 19 ? 84 : 14,
      b = i === 19 ? 126 : 20,
      n = s.n ?? 2
    return panel(
      i === 19 ? 'Cortes sem sobra' : 'Tempos de coincidência',
      calc([a + ' · resto', i === 19 ? a % n : n % a], [b + ' · resto', i === 19 ? b % n : n % b]) +
        noteV('Compare os dois restos com zero.'),
      num('n', i === 19 ? 'Comprimento' : 'Minutos', n, 1, 300),
    )
  }
  if (i === 24 && j === 1)
    return panel(
      'Receita no intervalo permitido',
      graph((t) => (t >= 0 && t <= 14 ? -t * t + 14 * t : NaN), null, x, 50) +
        big('R(' + x + ') = ' + (-x * x + 14 * x)),
      step('x', 'x', x, 0, 14),
    )
  if (i === 29 && j === 1)
    return tester(
      'Compare somas consecutivas',
      'n',
      5,
      1,
      12,
      (n) =>
        'S(' +
        n +
        ') = ' +
        (5 * n * (n + 1)) / 2 +
        '<br>S(' +
        (n + 1) +
        ') = ' +
        (5 * (n + 1) * (n + 2)) / 2,
      'Qual parcela aparece apenas na segunda soma?',
    )
  if (i === 29 && j === 2)
    return panel(
      'Crescimento da árvore',
      calc(['Vértices', v], ['Arestas', v - 1]),
      step('v', 'Vértices', v, 1, 30),
    )
  if ((i === 38 || i === 39) && j === 0) {
    const f = (t) => (i === 38 ? t ** 3 - 4 * t + 9 : t ** 3 + y * t + 2)
    return panel(
      'Resto pela substituição',
      graph(f, null, x, 12) + noteV('P(' + x + ') = ' + f(x)),
      row(num('x', 'x', x, -10, 10), i === 39 ? num('y', 'k', y, -10, 10) : ''),
    )
  }
  if ((i === 40 && j === 7) || (i === 41 && j === 5) || (i === 42 && j === 0)) {
    const n = i === 40 ? 6 : i === 41 ? 16 : 24,
      m = s.marks || []
    return panel(
      i === 40
        ? 'Selecione as faces em comum'
        : i === 41
          ? 'Quatro lançamentos · C cara, K coroa'
          : 'Marque os múltiplos de 3',
      vmGrid(
        n === 16 ? 4 : 6,
        range(n).map((t) =>
          btn(
            i === 41
              ? t.toString(2).padStart(4, '0').replaceAll('0', 'C').replaceAll('1', 'K')
              : t + 1,
            "mark('marks'," + t + ')',
            m.includes(t),
          ),
        ),
      ) + noteV('Marcados · ' + m.length + ' de ' + n),
    )
  }
  if ((i === 42 && j === 1) || (i === 43 && j === 1)) {
    const u = s.u ?? (i === 42 ? 45 : 20),
      v = s.v ?? (i === 42 ? 35 : 10),
      both = i === 42 ? 15 : (u * v) / 100
    return panel(
      'Interseção e união',
      calc(
        ['P(A)', u + '%'],
        ['P(B)', v + '%'],
        ['P(A e B)', dec(both) + '%'],
        ['Soma antes do ajuste', u + v + '%'],
      ) +
        noteV(
          i === 42
            ? 'Desconte a região comum uma vez.'
            : 'Como os sensores são independentes, multiplique as probabilidades para obter a interseção.',
        ),
      row(num('u', 'A (%)', u, i === 42 ? 15 : 1, 50), num('v', 'B (%)', v, i === 42 ? 15 : 1, 50)),
    )
  }
  if (i === 44) {
    const n = s.n ?? [100, 20, 50, 15, 8, 10, 5, 7][j],
      a = s.a ?? [1, 3, 1, 12, 5, 2, 1, 3][j],
      r = s.r ?? [1, 4, 2, 2, 3, 1, 3, 3][j]
    return panel(
      'Forme pares com os extremos',
      calc(
        ['Primeiro', a],
        ['Último', a + r * (n - 1)],
        ['Segundo', a + r],
        ['Penúltimo', a + r * (n - 2)],
      ) + noteV('A soma do primeiro com o último coincide com a do segundo com o penúltimo?'),
      row(
        num('a', 'Início', a, 1, 100),
        num('r', 'Razão', r, 1, 12),
        num('n', 'Termos', n, 3, 120),
      ),
    )
  }
  if (i === 45 && [4, 6].includes(j))
    return tester(
      j === 4 ? 'Altura após cada quique' : 'Crescimento acumulado',
      j === 4 ? 'Quiques' : 'Anos',
      1,
      0,
      16,
      (t) => (j === 4 ? dec(81 / 3 ** t) + ' metros' : dec(100 * 1.1 ** t) + '% do valor inicial'),
      j === 4 ? 'Divida por 3 a cada salto.' : 'A cada ano, aplique o aumento ao novo valor.',
    )
  if (i === 48 && j === 0)
    return tester(
      'Triângulos proporcionais',
      'Escala',
      1,
      1,
      8,
      (t) => 'Hipotenusa ' + 13 * t + ' · adjacente ' + 12 * t,
      'O cosseno é constante quando ambos os lados mudam pelo mesmo fator.',
    )
}
function swapLetters(u) {
  const list = S.letters || [...'BANANA']
  if (S.pos == null) return edit({ pos: u })
  ;[list[u], list[S.pos]] = [list[S.pos], list[u]]
  edit({ letters: list, pos: null })
}

function responseLabel() {
  const unit =
    D.unit === 'π'
      ? 'Coeficiente de π'
      : D.unit === '%'
        ? 'Porcentagem (%)'
        : D.unit
          ? 'Resposta em ' + D.unit
          : ''
  if (D.lab && D.label && D.label !== 'Sua resposta' && D.i !== 78 && D.i !== 79) return D.label
  if (D.format || unit) return [D.format, unit].filter(Boolean).join(' · ')
  if (D.i === 79) return 'Quantas filas você marcou?'
  if (D.i === 78) return 'Mínimo para garantir uma repetição'
  if (D.i === 58) return 'Par ordenado · x e y'
  if (D.i === 76 && S.target === 'type') return 'Máximo ou mínimo?'
  if (D.kind === 'lab' && !options.length && D.label === 'Sua resposta')
    return 'Qual é sua previsão?'
  if (D.fraction) return 'Use uma fração exata'
  return D.label
}
function cleanAnswer(x) {
  let t = String(x).trim().replaceAll('−', '-')
  if (D.unit === 'π') t = t.replace(/\s*π$/i, '')
  if (D.unit === 'graus') t = t.replace(/\s*(°|graus?)$/i, '')
  if (['s', 'm', 'g', 'min', '%'].includes(D.unit) && t.toLowerCase().endsWith(D.unit))
    t = t.slice(0, -D.unit.length)
  return t.trim()
}
/** O decimal escrito é a resposta exata arredondada ou cortada? (`errors` guarda quatro casas dela.) */
function rounded() {
  const near = D.errors?.find((m) => m.feedback.includes('só que arredondado'))?.value,
    [, places] = /^-?\d*[.,](\d+)$/.exec(cleanAnswer(ans)) || []
  if (near == null || !places) return false
  if (places.length > 4) return Math.abs(number(cleanAnswer(ans)) - near) < 1e-4
  const k = 10 ** places.length,
    x = Math.trunc(number(cleanAnswer(ans)) * k + 1e-9)
  return x === Math.round(near * k) || x === Math.trunc(near * k + 1e-9)
}
function feedbackError() {
  const x = number(cleanAnswer(ans))
  if (D.errors?.length && Number.isFinite(x)) {
    const known = D.errors.find((m) => Math.abs(m.value - x) < 1e-10)
    if (known) return known.feedback
  }
  if (D.unit === '%' && x > 0 && x < 1)
    return 'Você escreveu a chance entre 0 e 1. Como ela fica em porcentagem?'
  if (D.format === 'Denominador' && String(ans).includes('/'))
    return 'A pergunta pede apenas o denominador. Simplifique a fração e registre o número de baixo.'
  if (rounded()) return 'O valor está certo, só que arredondado. Escreva em fração.'
  if (D.miss) return D.miss
  if (D.i === 269 && D.j === 0)
    return 'Some as unidades das cinco peças. Compare o total com três camadas de nove posições.'
  if (D.i === 78)
    return 'A pergunta pede a primeira repetição garantida. Tente ocupar todas as caixas com apenas uma ficha em cada uma.'
  if ([77, 80].includes(D.i) && S.selected.length)
    return 'Se marcar casos, complete a lista. Para responder apenas pelo cálculo, limpe as marcas.'
  if (D.kind === 'lab' && ![55, 57, 58, 68, 69, 72, 73, 79, 81, 87, 89].includes(D.i))
    return labHint[D.i - 49]
  return ''
}
function supportHint() {
  book.aid ??= {}
  const pair = guidance(),
    count = book.aid[id] ?? 0
  const idx = get('feedback').textContent === 'Dica 1 de 2 · ' + pair[0] ? 1 : 0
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
  if (D.kind === 'pieces') return boardText()
  if (D.nets) more.push('Arranjo ' + D.nets[S.net ?? 0].label + ' · dobra ' + (S.fold ?? 0) + '°')
  if (D.t === 'decimal')
    more.push(
      'Número montado · ' +
        [...board.querySelectorAll('.placesVm strong')].map((n) => n.innerText).join(''),
    )
  if (D.i === 84 || D.i === 85)
    more.push(
      'Pares marcados · ' +
        (S.marks || [])
          .map((t) => [1 + Math.floor(t / S.faces), 1 + (t % S.faces)].join(' e '))
          .join(', '),
    )
  if (S.sample?.total)
    more.push(
      'Amostra · ' +
        S.sample.hit +
        ' favoráveis em ' +
        S.sample.valid +
        ' casos elegíveis de ' +
        S.sample.total,
    )
  if (D.i === 78) more.push(S.positions.map((v, j) => j + 1 + '→' + letters[v]).join(', '))
  if (D.i === 50)
    more.push(
      'A (' + S.start.x + ', ' + S.start.y + ') a B (' + S.target.x + ', ' + S.target.y + ')',
    )
  if (D.i === 87) more.push(S.pets.join(', '))
  if (D.i === 89) more.push(S.order.join(' → '))
  if (S.words) more.push(S.words.join(', '))
  if (S.paths) more.push(S.paths.join(', '))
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
    if (!r?.ans || d.kind !== 'justification' || !complete(k)) continue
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
function trialRows() {
  if (![82, 83, 84, 85, 86].includes(D.i)) return ''
  const r = S.sample || { total: 0, valid: 0, hit: 0 }
  return (
    '<div class="sampleBar">' +
    btn('Simular 50 vezes', 'experiment()') +
    (r.total ? btn('Zerar', 'edit({sample:null})') : '') +
    '</div>' +
    noteV(
      r.total
        ? (r.valid
            ? 'Frequência · ' +
              r.hit +
              ' de ' +
              r.valid +
              ' (' +
              dec((100 * r.hit) / r.valid) +
              '%)'
            : 'A condição ainda não ocorreu.') +
            ' · ' +
            r.total +
            ' testes no total'
        : 'Compare uma amostra com a chance exata.',
    )
  )
}
function experiment() {
  const r = { ...(S.sample || { total: 0, valid: 0, hit: 0 }) }
  for (let z = 0; z < 50; z++) {
    let hit = false
    r.total++
    if ([84, 85].includes(D.i)) {
      const a = 1 + Math.floor(Math.random() * S.faces),
        b = 1 + Math.floor(Math.random() * S.faces)
      if (D.i === 84 && a + b !== S.sum) continue
      hit = D.i === 84 ? a === S.face || b === S.face : a + b === S.sum
    } else {
      const n = S.red + S.blue,
        first = Math.random() * n < S.red
      if (D.i === 82 && first) continue
      const second =
        Math.random() * (n - Number(!S.replacement)) < S.red - Number(first && !S.replacement)
      hit = D.i === 82 ? second : D.i === 83 ? first && second : first !== second
    }
    r.valid++
    if (hit) r.hit++
  }
  edit({ sample: r })
}
function annotate() {
  selfCheck()
  revealSuccess()
  const b = get('board')
  if ([82, 83, 84, 85, 86].includes(D.i) && !win) b.insertAdjacentHTML('beforeend', trialRows())
  if ([77, 80].includes(D.i) && S.selected.length)
    b.insertAdjacentHTML('beforeend', btn('Limpar marcas', 'edit({selected:[]})'))
  if (D.i === 32 && D.j === 6) b.classList.add('bookSort')
  else b.classList.remove('bookSort')
  if (b.classList.contains('bookSort'))
    b.querySelectorAll('.vmGrid button').forEach((n) => {
      n.dataset.color = n.innerText.trim()
    })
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
    if (D.unit === '%') n.placeholder = 'Ex. 12,5%'
    if (D.format === 'Denominador') n.placeholder = 'Número inteiro'
    if (D.unit === 'π') n.placeholder = 'Somente o coeficiente'
    if (D.unit === 'graus') n.placeholder = 'Ângulo em graus'
    if (D.fraction) n.placeholder = 'Ex. 3/8'
  }
}

function shortQuestion() {
  if (!D.lab) return ''
  if ([66, 71, 74].includes(D.i))
    return 'Qual é f(x) na entrada indicada? Confira o domínio. Se a entrada for inválida, responda “fora do domínio”.'
  return (
    {
      76: 'Altere os coeficientes e determine o que foi pedido sobre o vértice da parábola.',
      90: 'Qual é a altura da torre acima da linha de visão horizontal? Use a distância e o ângulo indicados.',
      94: 'Ajuste o raio e o ângulo central. Calcule a medida escolhida, usando três casas decimais se precisar.',
      96: 'Com a lei dos senos, encontre b. Com a dos cossenos, encontre o terceiro lado. Use três casas decimais se precisar.',
      98: 'Calcule a razão escolhida para o ângulo A. O lado a é o oposto, e b é o adjacente.',
    }[D.i] || ''
  )
}
function circleChoice(r, u) {
  if (S.circleMetric !== 'inscribed') return sector(r, u)
  const pt = (t) => [200 + 78 * Math.cos(rad(t)), 96 + 78 * Math.sin(rad(t))],
    a = pt(-90),
    b = pt(u - 90),
    p = pt(u / 2 + 90)
  return svg(
    circle(200, 96, 78, blue) +
      line(200, 96, ...a, pink) +
      line(200, 96, ...b, pink) +
      line(...a, ...p, teal) +
      line(...b, ...p, teal) +
      point(...p, 5, teal) +
      txt(54, 94, u + '°'),
  )
}
function angleChoice() {
  const missing = S.polygonMetric === 'missing',
    a = S.firstAngle,
    b = S.secondAngle
  return panel(
    missing ? 'Descubra o ângulo C' : 'Polígono regular',
    (missing
      ? tri(
          1,
          (Math.sin(rad(a)) * Math.cos(rad(b))) / Math.sin(rad(180 - a - b)),
          (Math.sin(rad(a)) * Math.sin(rad(b))) / Math.sin(rad(180 - a - b)),
        ) + noteV('A = ' + a + '° · B = ' + b + '°')
      : polygonArt(S.sides)) +
      opts('polygonMetric', {
        sum: 'Soma interna',
        regular: 'Um interno',
        exterior: 'Um externo',
        missing: 'Ângulo que falta',
      }),
    missing
      ? row(
          num('firstAngle', 'A (°)', a, 10, Math.min(150, 179 - b)),
          num('secondAngle', 'B (°)', b, 10, Math.min(150, 179 - a)),
        )
      : step('sides', 'Lados', S.sides, 3, 12),
  )
}
function layerBoxes(xy, w, d, h) {
  const u = S.packing,
    n = Math.min(S.stackLevel || 0, Math.floor(h / u)),
    p = (x, y, z) => xy({ x: x * u, y: y * u, z: z * u }).join(',')
  let a = ''
  for (let z = 0; z < n; z++)
    for (let y = 0; y < Math.floor(d / u); y++)
      for (let x = 0; x < Math.floor(w / u); x++) {
        const A = p(x, y, z + 1),
          B = p(x + 1, y, z + 1),
          C = p(x + 1, y + 1, z + 1),
          D = p(x, y + 1, z + 1),
          E = p(x + 1, y, z),
          F = p(x + 1, y + 1, z),
          G = p(x, y + 1, z)
        for (const [t, c] of [
          [[B, C, F, E], blue],
          [[C, D, G, F], teal],
          [[A, B, C, D], '#81d6ef'],
        ])
          a +=
            '<polygon points="' +
            t.join(' ') +
            '" fill="' +
            c +
            '" stroke="white" stroke-width=".8"/>'
      }
  return a
}

function netModel() {
  const active = S.net ?? 0,
    fold = S.fold ?? 0,
    net = D.nets[active]
  function flat(n) {
    const w = 1 + Math.max(...n.cells.map((a) => a[0])),
      h = 1 + Math.max(...n.cells.map((a) => a[1])),
      u = Math.min(22, 105 / w, 80 / h)
    return (
      '<svg viewBox="0 0 120 92" aria-hidden="true">' +
      n.cells
        .map(
          ([x, y]) =>
            '<rect x="' +
            (60 + u * (x - w / 2)) +
            '" y="' +
            (46 + u * (y - h / 2)) +
            '" width="' +
            u +
            '" height="' +
            u +
            '" stroke="currentColor" stroke-width="1.6" fill="currentColor" fill-opacity=".18"/>',
        )
        .join('') +
      '</svg>'
    )
  }
  const angle = rad(fold),
    c = Math.cos(angle),
    s = Math.sin(angle)
  const add = (a, b) => a.map((t, j) => t + b[j]),
    mul = (a, v) => a.map((t) => t * v)
  const root = active === 0 ? 2 : 1,
    queue = [root],
    state = []
  state[root] = [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ]
  while (queue.length) {
    const n = queue.shift(),
      [center, u, v, norm] = state[n],
      [a, b] = net.cells[n]
    net.cells.forEach(([x, y], j) => {
      const dx = x - a,
        dy = y - b
      if (Math.abs(dx) + Math.abs(dy) !== 1 || state[j]) return
      const axis = dx ? u : v,
        t = dx || dy,
        move = add(mul(axis, c), mul(norm, t * s)),
        next = add(mul(norm, c), mul(axis, -t * s))
      state[j] = [add(center, mul(add(axis, move), t * 0.5)), dx ? move : u, dx ? v : move, next]
      queue.push(j)
    })
  }
  const project = ([x, y, z]) => [x - y * 0.57, 0.37 * x + 0.65 * y - z, 0.57 * x + y + 0.86 * z]
  const shapes = state
    .map(([p, u, v], idx) => ({
      idx,
      z: project(p)[2],
      corners: [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([x, y]) => project(add(p, add(mul(u, x / 2), mul(v, y / 2))))),
    }))
    .sort((a, b) => a.z - b.z)
  const corners = shapes.flatMap((t) => t.corners),
    [xmin, ymin] = [0, 1].map((i) => Math.min(...corners.map((p) => p[i]))),
    [xmax, ymax] = [0, 1].map((i) => Math.max(...corners.map((p) => p[i]))),
    z = Math.min(308 / (xmax - xmin), 163 / (ymax - ymin))
  const shape = svg(
    shapes
      .map(
        (t) =>
          '<polygon points="' +
          t.corners
            .map(([x, y]) =>
              [200 + (x - (xmin + xmax) / 2) * z, 95 + (y - (ymin + ymax) / 2) * z].join(','),
            )
            .join(' ') +
          '" fill="' +
          (t.idx === root ? gold : [blue, teal, '#7146cf'][t.idx % 3]) +
          '" fill-opacity=".82" stroke="white" stroke-width="2"/>',
      )
      .join(''),
  )
  const text =
    fold === 0
      ? 'Escolha um arranjo e teste as dobras.'
      : fold < 90
        ? 'A face amarela serve de base. Observe como as vizinhas se aproximam.'
        : [
            'Confira se cada face ocupa uma direção diferente.',
            'O bloco 2 × 2 força dobras incompatíveis. Observe a ligação entre as duas fileiras.',
            'Observe se as extremidades da faixa ocupam o mesmo lugar.',
          ][active]
  return panel(
    'Seis quadrados · arranjo ' + net.label,
    vmGrid(
      3,
      D.nets.map((n, j) =>
        btn(
          flat(n) + n.label,
          'edit({net:' + j + ',fold:0})',
          active === j,
          'aria-label="Examinar ' +
            n.label +
            ' · ' +
            ['cruz com extensão', 'retângulo de três por dois', 'faixa reta'][j] +
            '"',
        ),
      ),
      'netOptions',
    ) +
      (fold === 0 ? '' : shape) +
      noteV(text),
    pick('fold', [
      [0, 'Plano'],
      [45, 'Dobrar 45°'],
      [90, 'Dobrar 90°'],
    ]),
  )
}
function coordsPanel(j) {
  const vs = [
    [
      [0, 0],
      [4, 0],
      [2, 3],
    ],
    [
      [0, 0],
      [4, 0],
      [4, 3],
    ],
    null,
    [
      [-1, 3],
      [2, 5],
      [5, 7],
    ],
    [
      [0, 0],
      [3, 0],
      [3, 4],
      [0, 4],
    ],
    [
      [0, 0],
      [2, 1],
      [4, 2],
    ],
  ][j - 2]
  const k = S.segment ?? 0,
    labels = j === 5 ? 'AMB' : 'ABCD',
    pts = vs.map(([x, y]) => [115 + 26 * x, 164 - y * (j === 5 ? 19 : 32)]),
    a = k,
    b = (k + 1) % pts.length
  const view = svg(
    line(38, 164, 355, 164, '#94a4bf', 1) +
      line(115, 12, 115, 180, '#94a4bf', 1) +
      pts
        .map(([x, y], t) =>
          line(x, y, ...pts[(t + 1) % pts.length], t === k ? pink : blue, t === k ? 5 : 2),
        )
        .join('') +
      pts
        .map(
          ([x, y], t) =>
            point(x, y, 5, teal) +
            txt(
              x + (x < 148 ? -25 : 26),
              y > 150 ? y + 17 : y - 7,
              labels[t] + ' (' + vs[t].join(',') + ')',
            ),
        )
        .join(''),
  )
  return panel(
    'Inspecione os segmentos',
    view + calc(['Δx', vs[b][0] - vs[a][0]], ['Δy', vs[b][1] - vs[a][1]]),
    toggleRow(
      'segment',
      pts.map((p, j) => labels[j] + labels[(j + 1) % pts.length]),
      k,
    ),
  )
}
function areaTools(j) {
  const k = S.percent ?? 50,
    r = k / 100,
    u = 70 + 260 * r
  if (j === 1 || j === 9 || j === 5)
    return panel(
      'Mova M ao longo da base',
      svg(
        poly('70,149 160,22 330,149', blue) +
          poly('70,149 160,22 ' + u + ',149', teal) +
          line(160, 22, u, 149, teal) +
          txt(160, 16, 'A') +
          txt(57, 164, 'B') +
          txt(344, 164, 'C') +
          txt(u, 170, 'M'),
      ) + noteV('BM · ' + k + '% da base　 MC · ' + (100 - k) + '%'),
      step('percent', 'BM (%)', k, 10, 90, 10),
    )
  if (j === 2) {
    const cut = S.cuts ?? 0
    return panel(
      'Quadrado de lado 10',
      svg(
        box(120, 15, 160, 160, blue) +
          join(
            4,
            (t) =>
              '<path transform="rotate(' +
              t * 90 +
              ' 200 95)" d="M120 15h48l-48 48Z" fill="' +
              (t < cut ? '#fff' : gold) +
              '" stroke="#fff" stroke-width="2"/>',
          ),
      ) + noteV('Cantos retirados · ' + cut + ' de 4　 Catetos · 3 e 3'),
      step('cuts', 'Recortes', cut, 0, 4),
    )
  }
  if (j === 3)
    return panel(
      'Duplique o trapézio',
      svg(
        poly('33,158 63,34 182,34 212,158', blue) +
          (S.twice ? poly('182,34 361,34 331,158 212,158', teal) : '') +
          txt(121, 25, 8) +
          txt(121, 178, 12) +
          line(63, 34, 63, 158, pink, 2) +
          txt(79, 99, 5),
      ) +
        noteV(
          S.twice
            ? 'A altura se mantém. Compare as duas bases com a do paralelogramo.'
            : 'Encaixe uma cópia após um giro de meia-volta.',
        ),
      btn(S.twice ? 'Separar' : 'Juntar cópia girada', 'edit({twice:!S.twice})', S.twice),
    )
  if (j === 4) {
    const n = S.dm ?? 6,
      x = 86 + 19 * n
    return panel(
      'Ponto M em CD',
      svg(
        poly('86,18 314,18 314,170 86,170', blue) +
          poly('86,18 86,170 ' + x + ',170', teal) +
          txt(69, 21, 'A') +
          txt(331, 21, 'B') +
          txt(331, 174, 'C') +
          txt(69, 174, 'D') +
          txt(x, 186, 'M'),
      ) + noteV('AD = 8　 DM = ' + n + '　 MC = ' + (12 - n)),
      step('dm', 'DM', n, 1, 11),
    )
  }
  if (j === 6)
    return panel(
      'Diagonais perpendiculares',
      svg(
        poly('20,95 200,20 380,95 200,170', blue) +
          (S.show ? line(20, 95, 380, 95, pink) + line(200, 20, 200, 170, teal) : ''),
      ) + noteV('Diagonal maior · 24　 Diagonal menor · 10'),
      btn(S.show ? 'Ocultar diagonais' : 'Traçar diagonais', 'edit({show:!S.show})', S.show),
    )
  if (j === 7) {
    const x = (S.offset ?? 4) * 10
    return panel(
      'Varie a inclinação',
      svg(
        poly('56,157 ' + (56 + x) + ',32 ' + (284 + x) + ',32 284,157', blue) +
          line(56, 157, 284 + x, 32, teal) +
          line(56 + x, 32, 284, 157, pink),
      ) + noteV('Compare as bases e as alturas dos triângulos opostos.'),
      step('offset', 'Deslocamento (cm)', x / 10, 0, 8),
    )
  }
}
function circleTools(j) {
  const x = S.n ?? (j === 1 ? 80 : 50),
    t = rad(x),
    u = 200 + 76 * Math.cos(t),
    v = 95 - 76 * Math.sin(t)
  if (j === 1 || j === 3) {
    const z = j === 1 ? [200, 171] : [124, 95]
    return panel(
      j === 1 ? 'Dois ângulos sobre o mesmo arco' : 'Mova C sobre a circunferência',
      svg(
        circle(200, 95, 76, blue) +
          line(276, 95, ...z, teal) +
          line(...z, u, v, teal) +
          line(276, 95, u, v, teal) +
          point(u, v, 5, pink) +
          (j === 1
            ? line(200, 95, 276, 95, pink) + line(200, 95, u, v, pink)
            : txt(107, 101, 'A') + txt(294, 101, 'B') + txt(u, v - 9, 'C')),
      ) + noteV(j === 1 ? 'Ângulo central · ' + x + '°' : 'AB é um diâmetro fixo.'),
      step('n', 'Ângulo central', x, 10, 170, 10),
    )
  }
  if (j === 2)
    return tester(
      'Distância acumulada',
      'Voltas',
      1,
      1,
      100,
      (v) => '2 × 3,14 × 0,5 × ' + v + ' m',
      'O comprimento de uma volta é o perímetro da roda.',
    )
  if (j === 5) {
    const d = (S.dist ?? 18) * 10,
      dx = 3600 / d,
      dy = Math.sqrt(3600 - dx * dx)
    return panel(
      'Desloque o ponto externo',
      svg(
        circle(130, 95, 60, blue) +
          [-1, 1]
            .map(
              (s, j) =>
                line(130 + d, 95, 130 + dx, 95 + s * dy, teal) +
                line(130, 95, 130 + dx, 95 + s * dy, pink, 2) +
                txt(144 + dx, 99 + s * (dy + 9), j ? 'B' : 'A'),
            )
            .join('') +
          point(130 + d, 95) +
          txt(145 + d, 99, 'P'),
      ) + noteV('Raio · 6 cm. Compare os segmentos PA e PB.'),
      step('dist', 'Distância de P ao centro (cm)', d / 10, 8, 22, 2),
    )
  }
  if (j === 6)
    return panel(
      'Disco inscrito em um quadrado',
      svg(
        box(120, 15, 160, 160, gold) +
          '<circle cx="200" cy="95" r="80" fill="white" stroke="' +
          blue +
          '" stroke-width="2"/>' +
          txt(200, 104, '') +
          (S.show ? line(120, 95, 280, 95, pink) + txt(200, 82, '4') : ''),
      ) + noteV('A região amarela fica fora do disco.'),
      btn('Comparar diâmetro e lado', 'edit({show:!S.show})', S.show),
    )
  if (j === 0 || j === 7) {
    const a = S.rad ?? 3
    return panel(
      'Compare o raio e a área',
      svg(
        circle(200, 94, 6.8 * a, blue) + line(200, 94, 200 + 6.8 * a, 94, pink) + point(200, 94),
      ) + noteV('r = ' + a + '　 Área = ' + a + '² × π'),
      step('rad', 'Raio', a, 1, 12),
    )
  }
}
function anglesLab(i, j) {
  const pair = {
    46: [
      [5, 8, 60],
      [5, 8, 90],
      null,
      [7, 8, 120],
      [3, 5, 120],
      null,
      [3, 8, 60],
      [4, 7, 60],
      null,
      [5, 8, 90],
    ],
    47: [
      [6, 10, 30],
      [4, 4, 60],
      [8, 5, 30],
      [5, 7, 60],
      null,
      [5, 7, 30],
      [20, 30, 45],
      [5, 7, 60],
      null,
      [5, 7, 30],
    ],
  }[i][j]
  if (i === 46 && [2, 5, 7].includes(j)) {
    const a = S.A ?? 30,
      b = S.B ?? 90
    return panel(
      'Compare os lados opostos',
      tri(
        (4 * Math.sin(rad(180 - a - b))) / Math.sin(rad(a)),
        4 * Math.cos(rad(b)),
        4 * Math.sin(rad(b)),
        { sides: ['', 'a = 4', 'b = ?'], angles: [b + '°', a + '°'] },
      ) +
        noteV('A = ' + a + '°　 B = ' + b + '°　 a = 4') +
        big('4 / sen A = b / sen B'),
      row(num('A', 'A (°)', a, 10, 179 - b), num('B', 'B (°)', b, 10, 179 - a)),
    )
  }
  if (i === 47 && j === 4) {
    const k = S.count ?? 1,
      pts = range(6).map((t) => [200 + 79 * Math.cos(rad(t * 60)), 95 + 79 * Math.sin(rad(t * 60))])
    return panel(
      'Decomponha o hexágono regular',
      svg(
        poly(pts.map((z) => z.join(',')).join(' '), blue) +
          join(k, (t) =>
            poly('200,95 ' + pts[t].join(',') + ' ' + pts[(t + 1) % 6].join(','), teal),
          ),
      ) + noteV('Triângulos equiláteros de lado 2'),
      step('count', 'Partes', k, 1, 6),
    )
  }
  if (!pair) return
  const [a, b, u] = pair,
    t = S.degrees ?? u,
    op = Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(rad(t)))
  const h = b * Math.sin(rad(t)),
    dx = b * Math.cos(rad(t)),
    // 30.x: a² = b² + c² − 2bc · cos A. O cosseno do lado 7 (30.2) e as áreas (31.x) usam o canto C.
    names =
      i === 46 && j !== 4
        ? {
            corners: ['A', 'B', 'C'],
            sides: ['c = ' + a, 'b = ' + b, [0, 6].includes(j) ? 'a = ?' : 'a'],
            height: false,
            angles: [t + '°'],
          }
        : {
            corners: ['C', 'B', 'A'],
            sides: ['a = ' + a, 'b = ' + b, 'c'],
            height: i !== 46,
            angles: [t + '°'],
          }
  const view =
    i === 47 && j === 2
      ? svg(
          poly(
            '40,155 256,155 ' +
              (256 + dx * 23) +
              ', ' +
              (155 - h * 23) +
              ' ' +
              (40 + dx * 23) +
              ',' +
              (155 - h * 23),
            blue,
          ) + line(40 + dx * 23, 155, 40 + dx * 23, 155 - h * 23, pink, 2),
        )
      : tri(a, dx, h, names)
  return panel(
    'Lados ' + a + ' e ' + b + ' · ângulo de ' + t + '°',
    view +
      calc(
        i === 46
          ? ['Lado oposto ≈', [0, 6].includes(j) && !win ? '?' : dec(op)]
          : ['Altura ≈', dec(h)],
        [i === 46 ? 'Cosseno ≈' : 'Seno ≈', dec(i === 46 ? Math.cos(rad(t)) : Math.sin(rad(t)))],
      ),
    pick('degrees', [
      [30, '30°'],
      [45, '45°'],
      [60, '60°'],
      [90, '90°'],
      [120, '120°'],
      [150, '150°'],
    ]),
  )
}

function improve(i, j) {
  const { t, q } = D,
    s = S,
    v = s.val ?? 1,
    k = s.index ?? 0,
    marks = s.marks || [],
    z = s.z ?? 3
  if (D.nets) return netModel()
  if (i === 9 && [2, 3, 5, 6, 7].includes(j)) return coordsPanel(j)
  if (i === 26) return areaTools(j)
  if (i === 27) return circleTools(j)
  if (i === 46 || i === 47) return anglesLab(i, j)
  if (i === 12 && j === 0)
    return panel(
      'Ponto sobre o eixo horizontal',
      planePlot(0, 6, z, 0) + calc(['Projeção vertical', 6], ['Projeção horizontal', z]),
      step('z', 'x', z, 1, 12),
    )
  if (i === 10 && j === 9)
    return panel(
      'Trace as projeções',
      planePlot(0, 0, v, z) + noteV('Os deslocamentos horizontal e vertical são perpendiculares.'),
      row(step('val', 'Δx', v, 1, 8), step('z', 'Δy', z, 1, 8)),
    )
  if ((i === 0 && [2, 5].includes(j)) || (i === 1 && j === 2)) {
    const odd = i === 0 && j === 2
    return panel(
      odd ? 'Marque os ímpares que falham no teste' : 'Marque as soluções de x² = x',
      vmGrid(
        odd ? 5 : 4,
        range(odd ? 10 : 7).map((l) => {
          const n = odd ? 2 * l + 1 : l - 3
          return btn(odd ? n : n + ' → ' + n * n, "mark('marks'," + l + ')', marks.includes(l))
        }),
      ) +
        noteV(
          odd
            ? 'Um primo tem exatamente dois divisores positivos.'
            : 'A seta liga cada inteiro ao seu quadrado.',
        ) +
        noteV('Selecionados · ' + marks.length) +
        (i === 0 ? send(marks.length) : ''),
      btn('Limpar', 'edit({marks:[]})'),
    )
  }
  if ((i === 2 && j === 1) || (i === 35 && j === 1))
    return tester(
      'Procure um sucessor',
      'Inteiro',
      10,
      -100000,
      100000,
      (n) => n + ' + 1 = ' + (n + 1),
      'O que acontece se você aumentar muito o número que escolheu?',
    )
  if ((i === 30 && [2, 4, 6].includes(j)) || (i === 33 && j === 6)) {
    const three = j === 2 || i === 33,
      inputs = three ? 8 : 4
    return panel(
      three ? 'Combinações de A, B e C' : 'Combinações de A e B',
      vmGrid(
        2,
        range(inputs).map((n) => {
          const [a, b, c] = range(3).map((k) => !!(n & (1 << k))),
            label = [a, b, ...(three ? [c] : [])].map((t) => (t ? 'V' : 'F')).join(' · ')
          return btn(
            label +
              (marks.includes(n)
                ? three
                  ? ' ✓'
                  : ' → ' + ((j === 4 ? a || b : !a || b) ? 'V' : 'F')
                : ''),
            "mark('marks'," + n + ')',
            marks.includes(n),
          )
        }),
      ) + noteV('Linhas marcadas · ' + marks.length),
      btn('Limpar', 'edit({marks:[]})'),
    )
  }
  if ((i === 31 && [3, 6].includes(j)) || (i === 5 && j === 1)) {
    const [a, b, n] = i === 5 ? [18, 15, 30] : j === 3 ? [18, 20, 30] : [70, 60, 100],
      h = s.overlap ?? (i === 5 ? 8 : 0),
      used = a + b - h
    return panel(
      'Compare os dois grupos',
      svg(
        circle(150, 94, 76, blue) +
          circle(250, 94, 76, pink) +
          txt(112, 100, a - h) +
          txt(200, 100, h) +
          txt(288, 100, b - h),
      ) +
        noteV('Só A · ambos · só B') +
        noteV(
          used > n
            ? 'O total ultrapassa ' + n + '. Aumente a interseção.'
            : 'União · ' + used + ' de ' + n,
        ),
      step('overlap', 'Em ambos', h, 0, Math.min(a, b)),
    )
  }
  if ((i === 3 && j === 6) || (i === 6 && [2, 7].includes(j))) {
    const n = i === 3 ? 3 : 4,
      values = n === 3 ? [9, 9, 9] : [9, 9, 8, 7]
    return panel(
      'Quantas opções por posição?',
      vmGrid(
        n,
        values.map((v, j) =>
          btn(
            j + 1 + 'ª<br>' + (marks.includes(j) ? v : '?'),
            "mark('marks'," + j + ')',
            marks.includes(j),
          ),
        ),
      ) +
        noteV('Toque nas posições para conferir os fatores.') +
        noteV(
          n === 3
            ? 'Exclua o zero de todas as casas.'
            : 'O zero só pode aparecer depois da primeira casa. Os algarismos usados saem da lista.',
        ),
    )
  }
  if ((i === 4 && j === 2) || (i === 28 && j === 2)) {
    const n = i === 4 ? 12 : 6,
      pts = range(n).map((t) => [
        200 + 82 * Math.cos(rad((t * 360) / n)),
        95 + 82 * Math.sin(rad((t * 360) / n)),
      ])
    return panel(
      'Diagonais a partir de um vértice',
      svg(
        poly(pts.map((p) => p.join(',')).join(' '), blue) +
          join(n - 3, (j) => line(...pts[k], ...pts[(k + j + 2) % n], teal, 2)) +
          point(...pts[k], 6, pink),
      ) + noteV('Cada diagonal liga dois vértices não vizinhos.'),
      btn('Mudar vértice', 'edit({index:' + ((k + 1) % n) + '})'),
    )
  }
  if (i === 5 && [2, 5].includes(j)) {
    const [n, a, b] = j === 2 ? [1000, 2, 5] : [100, 3, 5]
    return panel(
      'Conte as interseções',
      calc(
        ['Múltiplos de ' + a, Math.floor(n / a)],
        ['Múltiplos de ' + b, Math.floor(n / b)],
        ['Divisíveis por ambos', Math.floor(n / (a * b))],
        ['Até', n],
      ) + noteV('Compare os dois primeiros grupos. Onde há repetição?'),
      toggleRow('index', ['Primeiro grupo', 'Segundo grupo', 'Ambos'], k) +
        noteV(
          'Exemplos · ' +
            range(5)
              .map((j) => [a, b, a * b][k] * (j + 1))
              .join(', '),
        ),
    )
  }
  if (i === 6 && j === 5) {
    const h = s.h ?? 1,
      w = s.w ?? 1
    return panel(
      'Escolha o tamanho do retângulo',
      svg(
        join(9, (t) =>
          box(
            110 + (t % 3) * 60,
            5 + Math.floor(t / 3) * 60,
            58,
            58,
            t % 3 < w && t < 3 * h ? blue : '#d3e1f1',
          ),
        ),
      ) + noteV('Posições possíveis · ' + (4 - w) + ' × ' + (4 - h)),
      row(step('w', 'Base', w, 1, 3), step('h', 'Altura', h, 1, 3)),
    )
  }
  if ((i === 8 && j === 2) || (i === 6 && j === 4)) {
    const n = i === 8 ? 6 : 10
    return panel(
      i === 8 ? 'Escolha as posições das fichas brancas' : 'Escolha as posições dos dois erros',
      vmGrid(
        n === 6 ? 3 : 5,
        range(n).map((j) =>
          btn(
            1 + j,
            "mark('marks'," + j + ')',
            marks.includes(j),
            marks.length >= 2 && !marks.includes(j) ? 'disabled' : '',
          ),
        ),
      ) +
        noteV(
          'Posições · ' +
            (marks
              .map((j) => 1 + j)
              .sort((a, b) => a - b)
              .join(' e ') || 'nenhuma'),
        ) +
        noteV('Trocar a ordem de seleção muda a sequência?'),
      btn('Limpar', 'edit({marks:[]})'),
    )
  }
  if ((i === 16 && [0, 2, 4, 7].includes(j)) || (i === 17 && [2, 4, 6, 7].includes(j)))
    return spatialModel(i, j)
  if (i === 18 && j === 2)
    return panel(
      'Fatores de 5 em 25!',
      vmGrid(
        5,
        range(25).map((n) => btn(n + 1, "mark('marks'," + n + ')', marks.includes(n))),
      ) + noteV('Marque os múltiplos de 5. Algum deles contém mais de um fator 5?'),
      btn('Limpar', 'edit({marks:[]})'),
    )
  if (i === 25 && j === 3)
    return panel(
      'Perímetros correspondentes',
      tri(10, 2.5, 2.5 * Math.sqrt(3)) + noteV('Compare as hipotenusas e simplifique a razão.'),
      step('factorDiv', 'Divisor', S.factorDiv ?? 1, 1, 5) +
        big(dec(10 / (S.factorDiv ?? 1)) + ' para ' + dec(25 / (S.factorDiv ?? 1))),
    )
  if (i === 25 && [1, 2, 4, 6].includes(j)) {
    const [a, b, c, unit] = {
      1: [4, 6, 10, 'm'],
      2: [10, 15, 4, ''],
      3: [10, 1, 25, ''],
      4: [1, 50000, 3, 'cm'],
      6: [10, 15, 24, 'cm'],
    }[j]
    const factor = s.factor ?? 1
    return panel(
      'Escalas equivalentes',
      calc(
        ['Referência', a + ' → ' + b],
        ['Meta', c + ' → ?'],
        ['Primeira medida', dec(a * factor) + ' ' + unit],
        ['Segunda medida', dec(b * factor) + ' ' + unit],
      ) + noteV('Ajuste as duas medidas pelo mesmo fator.'),
      row(
        num('factor', 'Fator', factor, 0.1, 5, 0.1),
        btn('− 0,1', 'edit({factor:' + Math.max(0.1, Math.round((factor - 0.1) * 10) / 10) + '})'),
        btn('+ 0,1', 'edit({factor:' + Math.min(5, Math.round((factor + 0.1) * 10) / 10) + '})'),
      ),
    )
  }
  if (i === 36 && [2, 6, 9].includes(j)) {
    if (j === 9)
      return tester(
        'Compare com a soma dos coeficientes',
        'x',
        0,
        -10,
        10,
        (t) => '2x² − 3x + 5 = ' + (2 * t * t - 3 * t + 5),
        'Em qual entrada cada potência de x vale 1?',
      )
    return j === 2
      ? panel(
          'Marque os produtos de raízes distintas',
          vmGrid(
            3,
            ['1 × 2', '1 × 3', '2 × 3'].map((label, t) =>
              btn(label, "mark('marks'," + t + ')', marks.includes(t)),
            ),
          ) + noteV('Pares selecionados · ' + marks.length),
        )
      : tester(
          'Produto das três raízes',
          'Produto das outras',
          1,
          -20,
          20,
          (t) => '2 × (' + t + ') = ' + 2 * t,
          'Compare com o oposto do termo constante do polinômio mônico.',
        )
  }
  if (i === 37 && [1, 2, 3, 4, 5, 7].includes(j)) {
    if (j === 3)
      return tester(
        'Procure divisores de 1.023',
        'Divisor',
        2,
        1,
        1023,
        (x) => 'Resto · ' + (1023 % x),
        'Experimente os divisores que aparecem nas alternativas.',
      )
    if (j === 4)
      return tester(
        'Fatores simétricos em torno de 1.000',
        'Distância',
        2,
        1,
        99,
        (x) => 1000 - x + ' × ' + (1000 + x) + ' = 1.000² − ' + x + '²',
        'Quanto falta para um milhão?',
      )
    if (j === 5)
      return tester(
        'Três inteiros consecutivos',
        'n',
        3,
        -40,
        40,
        (t) => '(' + (t - 1) + ') × (' + t + ') × (' + (t + 1) + ') = ' + (t ** 3 - t),
        'Procure um fator par e um múltiplo de 3.',
      )
    const a = s.ax ?? 3,
      b = s.bx ?? 4
    if (j === 1)
      return tester(
        'Quadrado de uma soma',
        'x + 1/x',
        3,
        2,
        12,
        (t) => t + '² = x² + 2 + 1/x²',
        'Qual parcela vem do produto de x pelo seu inverso?',
      )
    return panel(
      j === 7 ? 'Quadrado da diferença' : 'Cubo da soma',
      calc(
        ['a + b', a + b],
        ['ab', a * b],
        ...(j === 7
          ? [
              ['(a − b)²', (a - b) ** 2],
              ['a² − 2ab + b²', a * a - 2 * a * b + b * b],
            ]
          : [
              ['(a + b)³', (a + b) ** 3],
              ['a³ + b³', a ** 3 + b ** 3],
            ]),
      ),
      row(num('ax', 'a', a, -10, 10), num('bx', 'b', b, -10, 10)),
    )
  }
  if (
    (i === 40 && [2, 3, 5, 6].includes(j)) ||
    (i === 41 && [0, 1, 3, 4, 7].includes(j)) ||
    (i === 42 && j === 2)
  )
    return probabilityModel(i, j)
  if (i === 45 && [0, 1, 2, 3, 5, 7].includes(j)) {
    const [first, r, n] = {
      0: [3, 2, 8],
      1: [2, 2, 4],
      2: [1, 2, 10],
      3: [100, 2, 9],
      5: [1, 3, 3],
      7: [2, 3, 3],
    }[j]
    const a = s.startAt ?? first,
      b = s.ratioAt ?? r
    return panel(
      'PG · ' + n + ' termos',
      sequenceArt(a, a * b, n, 'pg', b) +
        noteV(
          j === 3
            ? 'O primeiro termo corresponde à hora zero.'
            : 'Compare a posição com o número de multiplicações.',
        ),
      row(num('startAt', '1º termo', a, 1, 100), num('ratioAt', 'Razão', b, 1, 4)),
    )
  }
  if (i === 14 && j === 9)
    return tester(
      'Substitua y por x²',
      'x',
      0,
      -4,
      4,
      (t) => 'y = ' + t * t + '　 y² − 5y + 4 = ' + (t ** 4 - 5 * t * t + 4),
      'Compare entradas opostas. Cada y positivo dá quantos valores reais de x?',
    )
  if (t === 'multiplicar-decompor') {
    const [a, b] = numbers(),
      w = 290 / a,
      h = 146 / b,
      values = [
        [0, 0, 20, 10],
        [20, 0, a - 20, 10],
        [0, 10, 20, b - 10],
        [20, 10, a - 20, b - 10],
      ]
    return panel(
      'Reconstrua o retângulo por partes',
      svg(
        values
          .map(
            ([x, y, u, v], k) =>
              box(
                55 + x * w,
                22 + y * h,
                w * u - 3,
                h * v - 3,
                marks.includes(k) ? teal : '#c3d7f6',
              ) + txt(55 + (x + u / 2) * w, 28 + (y + v / 2) * h, letters[k]),
          )
          .join(''),
      ) +
        vmGrid(
          2,
          values.map(([, , u, v], k) =>
            btn(letters[k] + ' · ' + u + ' × ' + v, "mark('marks'," + k + ')', marks.includes(k)),
          ),
        ) +
        noteV('Subtotal · ' + sum(marks.map((k) => values[k][2] * values[k][3]))),
    )
  }
  if (t === 'calendario') {
    const m = 585 + (s.time ?? 0),
      a = rad((m % 60) * 6 - 90),
      b = rad((m % 720) / 2 - 90)
    return panel(
      'Acompanhe a passagem da hora',
      svg(
        circle(200, 94, 85, blue) +
          join(12, (n) =>
            txt(200 + 69 * Math.sin(rad(n * 30)), 99 - 69 * Math.cos(rad(n * 30)), n || 12),
          ) +
          line(200, 94, 200 + 42 * Math.cos(b), 94 + 42 * Math.sin(b), blue, 6) +
          line(200, 94, 200 + 59 * Math.cos(a), 94 + 59 * Math.sin(a), pink, 4) +
          point(200, 94),
      ) +
        noteV(
          Math.floor(m / 60) +
            'h' +
            String(m % 60).padStart(2, '0') +
            ' · ' +
            (m - 585) +
            ' min desde 9h45',
        ),
      row(
        ...[-15, -5, 5, 15, 30].map((t) =>
          btn(
            (t > 0 ? '+' : '') + t + ' min',
            'edit({time:' + (m - 585 + t) + '})',
            false,
            m + t < 585 || m + t > 765 ? 'disabled' : '',
          ),
        ),
      ),
    )
  }
}
function spatialModel(i, j) {
  const s = S
  if (i === 17 && j === 7) {
    const n = s.lvl ?? 6,
      x = n * 8,
      y = 171 - 12 * n
    return panel(
      'Altura da água no cone',
      svg(
        poly('200,171 104,27 296,27', blue) +
          poly('200,171 ' + (200 - x) + ',' + y + ' ' + (200 + x) + ',' + y, teal) +
          line(200, y, 200, 171, pink) +
          txt(326, 95, 'h = 12'),
      ) + noteV('Altura relativa · ' + n + '/12　 Raio relativo · ' + n + '/12'),
      step('lvl', 'Água', n, 1, 12),
    )
  }
  if (i === 17 && j === 6) {
    const n = s.layers ?? 1
    return panel(
      'Camadas de cubos de 2 cm',
      blocks(5, 5, n) + noteV('Em cada aresta cabem 10 ÷ 2 cubos.'),
      step('layers', 'Camadas', n, 1, 5),
    )
  }
  if (i === 17 && j === 4)
    return panel(
      'Caixa de 2 m × 1,5 m × 1 m',
      blocks(4, 3, 2) + noteV('Cada cubo tem aresta de 0,5 m.'),
      btn(s.u ? 'Usar metros' : 'Usar centímetros', 'edit({u:!S.u})', s.u) +
        noteV(s.u ? '200 × 150 × 100 cm' : '2 × 1,5 × 1 m'),
    )
  if (j === 4 || i === 17) {
    const h = i === 17 ? 10 : 5,
      top = i === 17 ? 200 : 211
    return panel(
      'Pirâmide de base quadrada',
      svg(
        poly('84,137 185,174 311,129 211,102', teal) +
          poly('84,137 185,174 ' + top + ',18', blue) +
          poly('185,174 311,129 ' + top + ',18', blue) +
          line(top, 18, i === 17 ? 200 : 134, i === 17 ? 136 : 156, pink, 3) +
          (i === 17 ? txt(214, 92, h) : txt(145, 87, h)) +
          txt(260, 170, 6),
      ) +
        noteV(
          i === 17
            ? 'A altura liga o vértice ao plano da base.'
            : 'O segmento rosa é a altura da face lateral.',
        ),
      btn(s.show ? 'Ocultar medidas' : 'Examinar partes', 'edit({show:!S.show})') +
        (s.show
          ? noteV(
              i === 17
                ? 'Base · 6 × 6　 altura · 10'
                : 'Quatro triângulos de base 6 e altura 5, mais a base quadrada.',
            )
          : ''),
    )
  }
  const a = j === 2 ? 2 : j === 0 ? 5 : 3,
    b = j === 2 ? 3 : a,
    h = j === 2 ? 4 : a,
    p = s.pair ?? 0
  return panel(
    'Bloco de ' + a + ' × ' + b + ' × ' + h,
    blocks(a, b, h) +
      noteV('Examine um par de faces opostas.') +
      big(['2 × ' + a + ' × ' + b, '2 × ' + b + ' × ' + h, '2 × ' + a + ' × ' + h][p]),
    toggleRow('pair', ['Bases', 'Laterais', 'Frente e fundo'], p),
  )
}
function probabilityModel(i, j) {
  const s = S,
    m = s.marks || []
  if (i === 40 && j === 5)
    return panel(
      'Setores equiprováveis',
      vmGrid(
        4,
        range(8).map((t) => btn(t + 1, "mark('marks'," + t + ')', m.includes(t))),
      ) + noteV('Marque os primos · ' + m.length + ' de 8'),
    )
  if (i === 40 && j === 6)
    return panel(
      'Dezenas e unidades',
      vmGrid(
        5,
        range(10).map((t) => btn(t, 'edit({ten:' + t + '})', s.ten === t)),
      ) +
        noteV('Primeiro dígito · ' + (s.ten ?? 'escolha acima')) +
        noteV(
          s.ten != null
            ? range(10)
                .map((t) => (t === s.ten ? '<b>[' + t + t + ']</b>' : '' + s.ten + t))
                .join('　')
            : 'Qual unidade repete a dezena?',
        ),
    )
  if (i === 40 && j === 3)
    return panel(
      'Reis e copas',
      calc(['Reis', 4], ['Copas', 13]) +
        noteV('Quantos reis já estão entre as copas?') +
        noteV('Cartas contadas · ' + (17 - (s.over ?? 0))),
      step('over', 'Sobreposição', s.over ?? 0, 0, 4),
    )
  if (i === 41 && j === 1)
    return panel(
      'Teste o evento complementar',
      big('12/12 × 11/12 × 10/12') +
        noteV('Aniversários em meses distintos') +
        noteV(s.more ? 'Compare esse produto com 1.' : 'Considere uma pessoa por vez.'),
      btn('Calcular produto', 'edit({more:true})') + (s.more ? big(dec((11 * 10) / 144)) : ''),
    )
  if (i === 41 && j === 3)
    return tester(
      'Acertos independentes',
      'Questões',
      1,
      1,
      4,
      (n) => '1 / 5<sup>' + n + '</sup>',
      'Cada questão tem cinco alternativas e uma correta.',
    )
  const [x, y, name] =
    i === 42
      ? [4, 3, ['Vermelha', 'Azul']]
      : i === 40
        ? [5, 3, ['Vermelha', 'Azul']]
        : j === 4
          ? [4, 48, ['Ás', 'Outra carta']]
          : j === 0
            ? [6, 4, ['Menina', 'Menino']]
            : [4, 2, ['Branca', 'Preta']]
  const k = s.firstDraw ?? 0
  return panel(
    i === 40 ? 'Uma retirada' : 'Retiradas sem reposição',
    calc([name[0], x - Number(k === 1)], [name[1], y - Number(k === 2)]) +
      noteV('Restam ' + (x + y - Number(!!k)) + ' possibilidades.'),
    toggleRow('firstDraw', ['Início', ...name], k),
  )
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
