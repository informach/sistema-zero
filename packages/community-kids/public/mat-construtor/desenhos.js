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
function clock(m) {
  const hand = (a, len) =>
    path('M100 100L' + (100 + len * Math.sin(a)) + ' ' + (100 - len * Math.cos(a)))
  return svg(
    200,
    200,
    pt(100, 100, 97, gold) +
      pt(100, 100, 87, 'white') +
      rep(12, (j) =>
        tx(100 + 70 * Math.sin((j * Math.PI) / 6), 106 - 70 * Math.cos((j * Math.PI) / 6), j || 12),
      ) +
      '<g stroke-width="8">' +
      hand((Math.PI * (9 + m / 60)) / 6, 39) +
      '</g><g stroke="#1b5cf3" stroke-width="5">' +
      hand((m * Math.PI) / 30, 57) +
      '</g>' +
      pt(100, 100, 6, red),
  )
}
function block(len, height = 2) {
  return svg(
    320,
    230,
    rep(height, (z) =>
      rep(2, (y) =>
        rep(
          len,
          (x) =>
            '<g transform="translate(' +
            (160 + (x - y - (len - 2) / 2) * 39) +
            ',' +
            (50 + (x + y) * 19 - z * 38) +
            ')">' +
            path('M0 0 39 19 0 38 -39 19Z', z ? '#9fd3ff' : gold) +
            path('M-39 19 0 38V76L-39 57Z', z ? blue : '#ffa048') +
            path('M0 38 39 19V57L0 76Z', z ? '#2864d4' : '#e77821') +
            '</g>',
        ),
      ),
    ),
  )
}
function poly(len, lines = []) {
  const p = range(len).map((j) => [
    120 + 99 * Math.sin((2 * Math.PI * j) / len),
    120 - 99 * Math.cos((2 * Math.PI * j) / len),
  ])
  return svg(
    240,
    240,
    path('M' + p.join('L') + 'Z', '#b2f2dd') +
      lines.map((j) => path('M120 21L' + p[j])).join('') +
      p
        .map(
          ([u, v], j) =>
            pt(u, v, 13, j ? '#263767' : gold) + (j ? tx(u, v + 5, j, 15, 'white') : ''),
        )
        .join(''),
  )
}
function diagram() {
  const [x, y] = data[i][0].match(/\d+/g)?.map(Number) || []
  switch (game) {
    case 0:
      return i === 4
        ? svg(
            370,
            150,
            rep(
              5,
              (j) =>
                '<g transform="translate(' +
                (j * 69 + 5) +
                ' ' +
                (j % 2 ? 70 : 5) +
                ')">' +
                pt(15, 48, 11, mint) +
                pt(46, 48, 14, gold) +
                path('M15 48l14-22 16 22M29 26H13M46 48 37 12H26M15 48H6') +
                pt(7, 50, 8, red) +
                '</g>',
            ),
          )
        : box(
            '5 fileiras',
            rep(5, () => dots(4) + '<br>'),
          )
    case 1:
      return clock(0) + tag('Duração • ' + y + ' min')
    case 2:
      return big(x + ' → ' + (x + 3) + ' → ' + (x + 6) + ' → ?')
    case 3:
      return (
        tag(x + ' cm') +
        svg(
          340,
          62,
          rep(6, (j) => rect(4 + j * 55, 5, 55, 45, j ? mint : gold, 1)) + tx(31, 34, '?'),
        )
      )
    case 4:
      return big(x + ' + □ = ' + y)
    case 5:
      return block(x) + tag(x + ' × 2 × 2')
    case 6:
      return big('↑ &nbsp; ↻ &nbsp; ?')
    case 7:
      return svg(
        230,
        185,
        rect(42, 30, 141, 141, mint) + tx(112, 21, x + ' cm') + tx(208, 100, y + ' cm', 15),
      )
    case 8:
      return (
        big('★ ◆ ● ▲ ■'.split(' ').slice(0, x).join(' ')) + tag(y + ' molduras para cada símbolo')
      )
    case 9:
      return svg(
        275,
        168,
        rep(3, (j) => rep(x + 1, (k) => rect(13 + k * 50, 8 + j * 50, 50, 50, 'white', 2))) +
          pt(38, 133, 13, blue) +
          tx(38 + x * 50, 43, '★', 32),
      )
    case 10:
      return row([x, y, 3].map((v, j) => box('ABC'[j], big(v))).join(''))
    case 11:
      return svg(180, 140, path('M90 9 168 131H12Z', gold) + tx(90, 104, '?', 48))
    case 12:
      return (
        tag('Total • ' + y) +
        svg(
          320,
          85,
          rep(4, (j) => rect(4 + 78 * j, 8, 78, 65, j ? 'white' : gold, 2)) + tx(43, 49, '25%', 23),
        )
      )
    case 13:
      return big('○ '.repeat(x)) + big('● '.repeat(y)) + tag('E com ' + 2 * x + ' claras?')
    case 14:
      return row(dots(x)) + row(rep(y, (j) => box(j + 1, '▱')))
    case 15:
      return big(x + ' pessoas') + row(box('Grupo A', y) + box('Grupo B', '?'))
    case 16:
      return row(box('Centenas', x) + box('Dezenas', y) + box('Unidades', 2))
    case 17:
      return row(rep(x, (j) => box('Caixa ' + (j + 1), dots(y))))
    case 18:
      return big(' ' + x + '<br>+ ' + y + '<hr> ?')
    case 19:
      return svg(
        300,
        140,
        rect(10, 23, 177, 106, blue) +
          rect(187, 23, 92, 106, gold) +
          tx(97, 17, '10') +
          tx(231, 17, y - 10) +
          tx(96, 85, x + ' × 10', 25) +
          tx(232, 85, x + ' × ' + (y - 10), 21),
      )
    case 20:
      return big(x + ' ÷ 7') + tag('Grupos completos')
    case 21:
      return row(rep(x, () => box('1 m', '↔')))
    case 22:
      return big('Seg → +' + x + ' dias') + tag('S • T • Q • Q • S • S • D')
    case 23:
      return row([0, y, y + 1].map((t) => box('Carta', big(t))).join(''))
    case 24:
      return poly(x)
  }
}
