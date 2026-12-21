function fit() {
  const panel = document.querySelector('article'),
    content = get('inside')
  const cs = getComputedStyle(panel)
  const h = panel.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)
  const w = panel.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
  if (h < 10 || w < 10) return
  function fits(z) {
    content.style.zoom = z
    const box = content.getBoundingClientRect()
    return box.height <= h + 1 && content.scrollWidth * z <= w + 1
  }
  const top = panel.scrollTop
  panel.classList.remove('room')
  if (fits(1)) return
  let lo = 0.25,
    hi = 1
  for (let k = 0; k < 6; k++) {
    const test = (lo + hi) / 2
    if (fits(test)) lo = test
    else hi = test
  }
  if (lo < 0.83) {
    content.style.zoom = 0.83
    panel.classList.add('room')
    panel.scrollTop = top
  } else content.style.zoom = lo
}
new ResizeObserver(fit).observe(document.querySelector('article'))
document.fonts.ready.then(fit)
function stats() {
  solved = games[game].slice(1, 4).map((ids) => ids.some(complete))
  get('no').innerText = game + 1
  progress.innerHTML =
    '<div class=stars>' +
    range(3)
      .map(
        (j) =>
          (j ? '<i class="' + (j <= round ? 'done' : '') + '"></i>' : '') +
          '<button aria-label="Rodada ' +
          (j + 1) +
          '" class="' +
          (solved[j] ? 'won ' : '') +
          (j === round ? 'current' : '') +
          '" aria-current="' +
          (j === round ? 'step' : 'false') +
          '" onclick="jump(' +
          j +
          ')"><svg viewBox="0 0 24 24"><path d="m12 2 3.1 6.6 7.2 1-5.2 5.1 1.3 7.1-6.4-3.4-6.4 3.4 1.3-7.1-5.2-5.1 7.2-1Z"/></svg></button>',
      )
      .join('') +
    '</div>'
}
const svg = (w, h, inside) =>
    '<svg class=art viewBox="0 0 ' +
    w +
    ' ' +
    h +
    '" fill="none" stroke="#172541" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    inside +
    '</svg>',
  rep = (n, f) => range(n).map(f).join(''),
  rect = (x, y, w, h, c, r = 5) =>
    '<rect x="' +
    x +
    '" y="' +
    y +
    '" width="' +
    w +
    '" height="' +
    h +
    '" rx="' +
    r +
    '" fill="' +
    c +
    '"/>',
  pt = (x, y, r, c) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/>',
  tx = (x, y, t, size = 18, c = '#172541') =>
    '<text x="' +
    x +
    '" y="' +
    y +
    '" fill="' +
    c +
    '" stroke="none" text-anchor="middle" font-family="Baloo" font-weight="800" font-size="' +
    size +
    '">' +
    t +
    '</text>',
  path = (d, c = 'none') => '<path d="' + d + '" fill="' + c + '"/>',
  gold = '#ffc02e',
  blue = '#5e9bff',
  red = '#ff8469',
  mint = '#44d4b1'
const cards = (h) => '<div class=cards>' + h + '</div>',
  cap = (t) => '<div class=caption>' + t + '</div>',
  note = (t) => '<div class=hintline>' + t + '</div>',
  mat = (h) => '<div class=mat>' + h + '</div>',
  num = (t, on = false) => '<span class="tileNum ' + (on ? 'hot' : '') + '">' + t + '</span>',
  grid = (x, h, w = 52) =>
    '<div class=cells style="grid-template-columns:repeat(' +
    x +
    ',minmax(0,' +
    w +
    'px));width:100%">' +
    h +
    '</div>'
const tap = (t, action, on = false, extra = '') => btn(t, action + ';change()', on, extra)
function counter(label, key, max = 30, step = 1, min = 0) {
  return cards(
    tap(
      '−',
      's.' + key + '=Math.max(' + min + ',s.' + key + '-' + step + ')',
      false,
      'aria-label="Diminuir ' + label + '"',
    ) +
      num(s[key] + ' ' + label) +
      tap(
        '+',
        's.' + key + '=Math.min(' + max + ',s.' + key + '+' + step + ')',
        false,
        'aria-label="Aumentar ' + label + '"',
      ),
  )
}
const paint = (x, y, c) =>
  grid(
    x,
    rep(x * y, (j) =>
      btn(
        s.a.includes(j) ? '✓' : '·',
        'toggle(' + j + ')',
        s.a.includes(j),
        'aria-label="Casa ' + (j + 1) + '"',
      ),
    ),
    c,
  )
const fruit = (type, x, y, r = 1) =>
  '<g transform="translate(' +
  x +
  ' ' +
  y +
  ') scale(' +
  r +
  ')" stroke-width="2.4">' +
  path('M0 -12Q-2 -26 6 -29') +
  path('M0 -22Q-13 -34 -19 -26Q-13 -15 0 -22', '#51b562') +
  (type === 0
    ? path(
        'M-10 -12Q-9 -23 0 -22Q10 -21 11 -9C10 -2 25 5 19 17C14 30 -15 30 -20 14Q-22 6 -15 -1Z',
        '#c4de47',
      )
    : type === 1
      ? path('M0 -13C-20 -24 -30 -6 -17 16Q-10 28 0 23Q15 30 21 6C27 -12 13 -22 0 -13', '#ff6560')
      : type === 2
        ? '<ellipse cy="3" rx="17" ry="21" fill="#9056c4"/>'
        : pt(0, 3, 19, '#ffa626')) +
  '<ellipse cx="-8" cy="3" rx="4" ry="7" fill="white" opacity=".6" stroke="none"/></g>'
function beam(l, r, text, fill) {
  const dy = Math.max(-25, Math.min(25, (r - l) * 7))
  return svg(
    390,
    180,
    rect(139, 159, 112, 13, '#8ea5cb') +
      path('M166 159L195 70L224 159Z', gold) +
      path('M62 ' + (74 - dy) + ' L328 ' + (74 + dy)) +
      pt(195, 74, 10, '#ffad28') +
      [0, 1]
        .map((j) => {
          const y = 74 + (j ? dy : -dy)
          return (
            '<g transform="translate(' +
            (j ? 328 : 62) +
            ' ' +
            y +
            ')">' +
            path('M-57 4Q-52 25 0 25Q52 25 57 4Z', j ? '#c7dbff' : '#85dbc6') +
            path('M-58 4H58') +
            (j ? (String(fill).startsWith('<') ? fill : tx(0, -12, fill, 22)) : text) +
            '</g>'
          )
        })
        .join(''),
  )
}
function lineGrid(x, y, robot = false) {
  let [px, py] = i === 145 ? [1, 1] : i === 148 || i === 151 ? [2, 0] : i === 84 ? [7, 2] : [0, 0],
    trace = [[px, py]]
  let blocks = i === 55 ? ['0,1'] : i === 280 ? ['1,0', '1,1'] : [],
    dirs = [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ]
  for (let j of s.a) {
    px += dirs[j][0]
    py += dirs[j][1]
    trace.push([px, py])
  }
  let unit = Math.min(64, 338 / x, 195 / y),
    X = (u) => 24 + u * unit,
    Y = (v) => 24 + (y - v) * unit
  let h =
    rep(x + 1, (k) => path('M' + X(k) + ' 24V' + Y(0))) +
    rep(y + 1, (k) => path('M24 ' + Y(k) + 'H' + X(x)))
  h += rep(x + 1, (k) =>
    rep(y + 1, (j) =>
      pt(
        X(k),
        Y(j),
        blocks.includes(k + ',' + j) ? 13 : 4,
        blocks.includes(k + ',' + j) ? '#24324b' : 'white',
      ),
    ),
  )
  if (i === 50) h += pt(X(1), Y(1), 10, '#eb447f')
  if (robot || i === 43)
    h +=
      rep(x + 1, (k) => tx(X(k), Y(0) + 28, 'ABCDEFGHIJ'[k], 16)) +
      rep(y + 1, (k) => tx(8, Y(k) + 5, k + 1, 15))
  h +=
    '<polyline points="' +
    trace.map(([u, v]) => X(u) + ',' + Y(v)).join(' ') +
    '" stroke="#1b63ee" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>'
  if (!robot || i === 46 || i === 81) h += tx(X(x), Y(y) - 8, '★', 23, '#cf8200')
  h +=
    pt(X(px), Y(py), 13, gold) +
    pt(X(px) - 5, Y(py) - 2, 1.5, '#12284b') +
    pt(X(px) + 5, Y(py) - 2, 1.5, '#12284b')
  let controls =
    dirs
      .map(([u, v], j) =>
        tap(
          '→↑←↓'[j],
          's.a.push(' + j + ')',
          false,
          px + u < 0 ||
            px + u > x ||
            py + v < 0 ||
            py + v > y ||
            blocks.includes(px + u + ',' + (py + v)) ||
            (!robot && game === 6 && j > 1)
            ? 'disabled'
            : '',
        ),
      )
      .join('') + tap('↶', 's.a.pop()')
  let end = px === x && py === y,
    route = s.a.join('')
  if (game === 6) {
    controls += tap(
      'Guardar',
      "s.b.push(s.a.join(''));s.a=[]",
      false,
      end && (i !== 50 || trace.some(([u, v]) => u === 1 && v === 1)) && !s.b.includes(route)
        ? ''
        : 'disabled',
    )
  } else if (i >= 278 && i <= 281) {
    if (!end) need = 'Leve a ficha até a estrela. Desfaça um passo se precisar.'
    correct =
      i === 278 ? s.a.length * 2 : i === 281 ? s.a.reduce((a, j) => a + 1 + (j % 2), 0) : s.a.length
    why =
      i === 281
        ? 'Some 1 por passo horizontal e 2 por passo vertical.'
        : 'Você registrou ' + s.a.length + ' passos' + (i === 278 ? ' de 2 m cada.' : '.')
  }
  return (
    svg(X(x) + 24, Y(0) + 36, h) +
    cards(controls) +
    note(
      game === 6
        ? 'Rotas guardadas · ' +
            s.b.length +
            (s.b.length
              ? '　' +
                s.b
                  .slice(-3)
                  .map((t) => [...t].map((j) => '→↑'[j]).join(''))
                  .join(' / ')
              : '')
        : 'Passos · ' +
            s.a.length +
            '　' +
            s.a
              .slice(-12)
              .map((j) => '→↑←↓'[j])
              .join(''),
    )
  )
}
function tape(parts, total) {
  return (
    '<div class=tape>' +
    parts
      .map(
        ([w, col, t]) =>
          '<span style="width:' + (100 * w) / total + '%;background:' + col + '">' + t + '</span>',
      )
      .join('') +
    '</div>'
  )
}
function clockAt(t) {
  let c = 112,
    hand = (v, r) => 'M112 112L' + (c + r * Math.sin(v)) + ' ' + (c - r * Math.cos(v))
  return svg(
    224,
    224,
    pt(c, c, 107, '#fff') +
      rep(60, (j) =>
        pt(
          c + Math.sin((j * Math.PI) / 30) * 96,
          c - Math.cos((j * Math.PI) / 30) * 96,
          j % 5 ? 0.6 : 2,
          j % 5 ? 'white' : blue,
        ),
      ) +
      rep(12, (j) =>
        tx(
          c + Math.sin((j * Math.PI) / 6) * 78,
          c - Math.cos((j * Math.PI) / 6) * 78 + 6,
          j || 12,
          18,
        ),
      ) +
      '<g stroke-width="6" stroke-linecap="round">' +
      path(hand((t * Math.PI) / 360, 49)) +
      '<path d="' +
      hand((t * Math.PI) / 30, 71) +
      '" stroke="#1b5cf3"/></g>' +
      pt(c, c, 7, gold),
  )
}
function cubes(heights) {
  let out = ''
  heights.forEach((n, k) => {
    for (let j = 0; j < n; j++)
      out +=
        '<g transform="translate(' +
        (36 + k * 60) +
        ' ' +
        (180 - j * 31) +
        ')">' +
        rect(0, -30, 40, 31, blue, 1) +
        path('M0 -30l15 -11h40l-15 11Z', '#bde5ff') +
        path('M40 -30l15 -11v31l-15 11Z', '#3073d5') +
        '</g>'
  })
  let extra = Math.max(0, Math.max(...heights) - 5) * 31
  return svg(
    72 + heights.length * 60,
    200 + extra,
    '<g transform="translate(0 ' + extra + ')">' + out + '</g>',
  )
}
function chooseSteps(labels) {
  return (
    '<div class=notes>' +
    labels
      .map((t, j) =>
        btn(
          (s.a.includes(j) ? s.a.indexOf(j) + 1 + ' · ' : '') + t,
          'toggle(' + j + ')',
          s.a.includes(j),
        ),
      )
      .join('') +
    '</div>'
  )
}
function selectMark(values) {
  return cards(values.map((t, j) => btn(t, 'toggle(' + j + ')', s.a.includes(j))).join(''))
}
function table(labels, rows) {
  return grid(
    labels.length,
    labels.map((x) => '<b>' + x + '</b>').join('') +
      rows
        .map(
          (r, j) =>
            '<b>' +
            r[0] +
            '</b>' +
            r
              .slice(1)
              .map((v, k) => btn(v, 'toggle(' + (j * 10 + k) + ')', s.a.includes(j * 10 + k)))
              .join(''),
        )
        .join(''),
    106,
  )
}
function chooseCase() {
  const ids = games[game][round + 1]
  library.className = 'adult'
  library.innerHTML =
    '<div class=panelHead><div><small>Rodada ' +
    (round + 1) +
    ' · ' +
    ids.filter(complete).length +
    ' de ' +
    ids.length +
    ' concluídos</small><h2>' +
    games[game][0] +
    '</h2></div>' +
    btn('×', 'library.close()', false, 'aria-label="Fechar"') +
    '</div><section><h3>Escolha um caso</h3><div class=caseList>' +
    ids
      .map((id, j) =>
        btn(
          '<small>' +
            (complete(id) ? '✓ ' : '') +
            'Caso ' +
            (j + 1) +
            (id === i ? ' · atual' : book.cases[id] && !complete(id) ? ' · em andamento' : '') +
            '</small>' +
            data[id][0].split('\n\n').at(-1),
          'library.close();enter(game,round,' + j + ',false,true)',
          id === i,
        ),
      )
      .join('') +
    '</div></section><div class=panelFoot>' +
    btn('Voltar', 'library.close()') +
    btn('Para o adulto', 'library.close();adult()') +
    '</div>'
  library.showModal()
  library.scrollTop = 0
}
