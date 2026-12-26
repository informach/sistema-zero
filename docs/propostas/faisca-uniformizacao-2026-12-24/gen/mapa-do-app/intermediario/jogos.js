// Desenhos do mapa de Computação da Faísca, tirados do app antes de o mapa virar uma peça só (556216eb84).
function seaArt(phone) {
  if (phone)
    return svg(
      '0 0 360 710',
      waves(360, 710, 25) +
        [0, 1, 2]
          .map((i) =>
            g(
              0,
              136 + 224 * i,
              1,
              ground(180, 0, 0.745, 0.655, i) +
                pine(i === 1 ? 303 : 55, -46, 0.64, i % 2) +
                bush(i === 1 ? 67 : 306, -41, 0.5) +
                [
                  beacon(110, -53, 0.44) + musicNote(137, -96, 0.38, violet),
                  hut(105, -54, 0.56),
                  tent(107, -54, 0.52),
                ][i] +
                flowers(i === 1 ? 303 : 49, 39),
            ),
          )
          .join('') +
        boat(27, 247, 0.47) +
        boat(327, 471, 0.48) +
        line('M103 126H257Q350 245 255 350H103Q6 456 103 574H256', white, 5).replace(
          '<path',
          '<path stroke-dasharray="2 10"',
        ),
      'art',
    )
  let s =
    waves(1200, 600, 67) +
    ground(240, 368, 1, 1.15, 0) +
    ground(601, 189, 0.916, 0.99, 1) +
    ground(956, 359, 0.98, 1.14, 2)
  s +=
    pine(54, 327, 0.83, 2) +
    pine(83, 302, 1.1) +
    beacon(174, 262, 1) +
    musicNote(229, 188, 0.89, violet) +
    musicNote(104, 164, 0.59, blue) +
    bush(133, 267, 0.83) +
    bush(211, 262, 0.65) +
    pine(253, 276, 0.66, 2) +
    flowers(73, 381) +
    flowers(391, 317) +
    bush(415, 406, 0.68) +
    pine(56, 410, 0.56) +
    bush(62, 417, 0.48) +
    pine(476, 160, 0.67) +
    pine(527, 114, 1) +
    hut(610, 115, 0.78) +
    g(660, 9, 0.43, symbol('bell')) +
    bush(567, 120, 0.55) +
    bush(657, 112, 0.69) +
    flowers(466, 203) +
    pine(768, 212, 0.59, 1) +
    bush(758, 219, 0.53) +
    pine(779, 322, 0.62, 2) +
    bush(777, 324, 0.54) +
    tent(958, 267, 1.13) +
    g(1034, 164, 0.49, symbol('ball')) +
    bush(897, 270, 0.7) +
    bush(1019, 262, 0.57) +
    pine(1134, 383, 1.1, 2) +
    bush(1122, 392, 0.66) +
    flowers(977, 464) +
    flowers(793, 424)
  s +=
    g(0, 0, 1, boat(570, 448, 0.94), 'class="sailing"') +
    boat(1086, 110, 0.68) +
    clouds(829, 70, 0.8) +
    clouds(370, 130, 0.43) +
    clouds(1111, 202, 0.57)
  s += line(
    'M148 344Q224 430 330 384Q444 319 507 190Q610 185 694 170Q786 212 864 363Q955 393 1062 328',
    white,
    10,
  ).replace('<path', '<path stroke-dasharray="1 18"')
  return svg('0 0 1200 600', s, 'art')
}
const frame = (body, cl = '') => svg('0 0 100 100', body, cl)
const violet = '#7542db',
  sky = '#97ddff',
  orange = '#ff8845'
function symbol(k) {
  const hand = path(
    'M28 79L13 49Q11 40 18 42L31 54L29 22Q30 13 37 18L41 39L42 10Q46 4 51 10L53 38L56 15Q61 10 65 16L64 43L69 26Q74 20 77 27L76 59Q76 75 63 81L63 90L33 90Z',
    '#ffc57b',
    '#ab5837',
    3,
  )
  switch (k) {
    case 'clap':
      return (
        g(37, 6, 0.77, hand) +
        g(-5, 22, 0.81, hand) +
        line('M25 4L31 15M7 16L17 22M56 5L51 13', blue, 5)
      )
    case 'foot':
    case 'shoe':
      return (
        path(
          'M12 25H48Q54 45 79 48Q94 49 95 70L7 70L10 38Z',
          k === 'foot' ? '#fb5667' : '#2165da',
          navy,
          3,
        ) +
        rect(6, 67, 90, 13, 5, '#e3f5ff') +
        line('M8 78H94', navy, 5) +
        line('M48 35L40 46M58 43L51 54', white, 6) +
        ball(24, 46, 8, yellow)
      )
    case 'bell':
      return (
        ball(50, 80, 13, orange) +
        ball(50, 14, 9, '#ba4e22') +
        path('M14 72Q25 60 24 40Q26 14 50 14Q74 14 76 40Q75 60 86 72Z', yellow, '#bc6218', 4) +
        line('M35 43Q35 30 48 26', '#fff7ac', 6) +
        rect(9, 68, 82, 12, 6, '#f29824') +
        line('M12 33L6 46M88 33L94 46', violet, 5)
      )
    case 'drum':
      return (
        rect(9, 39, 82, 39, 6, red) +
        el(50, 78, 41, 13, '#d63269') +
        line('M11 42L23 79L37 48L50 84L65 48L78 79L89 42', yellow, 5) +
        el(50, 40, 43, 15, navy) +
        el(50, 36, 42, 14, '#fff6c8') +
        line('M10 6L42 36M90 6L59 36', '#b55e27', 6) +
        ball(42, 36, 7, orange) +
        ball(59, 36, 7, orange)
      )
    case 'sun':
      return (
        Array.from(
          { length: 8 },
          (_, i) =>
            '<g transform="rotate(' + i * 45 + ' 50 50)">' + line('M50 4V12', orange, 7) + '</g>',
        ).join('') +
        ball(50, 50, 29, yellow) +
        line('M32 41Q37 33 44 33', '#fff2a5', 6)
      )
    case 'moon':
      return (
        path('M55 7A43 43 0 1 0 93 66Q38 78 55 7Z', '#916df7', '#5739c4', 4) +
        path('M76 10L82 25L97 30L82 35L76 50L70 35L56 30L70 25Z', yellow)
      )
    case 'paw':
      return (
        [
          [15, 45],
          [37, 24],
          [64, 24],
          [86, 45],
        ]
          .map(([x, y]) => el(x, y, 11, 15, '#bb6835'))
          .join('') + path('M20 70Q50 17 80 70C96 99 63 85 50 85S4 99 20 70Z', '#a45332')
      )
    case 'knock':
      return (
        rect(12, 4, 65, 91, 5, '#9f5637') +
        rect(19, 11, 51, 80, 4, '#ef9853') +
        ball(29, 58, 5, yellow) +
        g(43, 29, 0.65, hand) +
        line('M48 41L38 32M57 34L54 23', white, 5)
      )
    case 'step':
      return (
        path('M9 37L26 20H92L77 37Z', '#ffcc50') +
        path('M77 37L92 20V66L77 83Z', '#1a6b94') +
        path('M8 37H78V83H62V60H24V83H8Z', '#319ecd') +
        rect(6, 35, 73, 12, 3, orange)
      )
    case 'up':
    case 'down':
      return (
        ball(50, 50, 46, k === 'up' ? blue : violet) +
        line(k === 'up' ? 'M50 76V24M26 48L50 24L74 48' : 'M50 24V76M26 52L50 76L74 52', white, 10)
      )
    case 'rest':
      return (
        ball(50, 50, 46, '#d7f4e8') +
        pine(44, 86, 0.64) +
        g(54, 8, 0.43, symbol('sun')) +
        bush(59, 89, 0.5)
      )
    case 'video':
      return rect(4, 15, 92, 70, 15, violet) + path('M39 30L70 50L39 70Z', white)
    case 'box':
      return (
        rect(7, 31, 86, 60, 8, '#d86a33') +
        rect(2, 21, 96, 20, 5, orange) +
        rect(36, 41, 29, 16, 3, '#fff2b7') +
        line('M32 31H68', navy, 5)
      )
    case 'cake':
      return (
        el(50, 84, 47, 10, '#6aaadd') +
        rect(10, 44, 80, 39, 7, '#ab5636') +
        rect(10, 62, 80, 8, 0, '#ffd685') +
        rect(9, 40, 82, 16, 6, '#ff8bb2') +
        rect(45, 20, 10, 22, 3, blue) +
        path('M50 0Q29 27 50 23Q66 23 50 0', yellow) +
        [20, 37, 54, 71, 85].map((i) => ball(i, 52, 7, '#ff8bb2')).join('')
      )
    case 'ball':
      return (
        ball(50, 51, 45, '#fa6265') +
        path(
          'M15 24Q47 59 22 86A45 45 0 0 0 60 95Q62 60 40 38Q65 27 93 39Q88 17 64 9Q48 10 36 30Z',
          '#fff9df',
        ) +
        path('M40 38Q60 47 95 50Q95 72 78 87Q64 55 40 38Z', '#4c9bf2') +
        path('M40 36Q28 8 35 8Q17 13 11 28Z', yellow) +
        ball(38, 36, 11, '#fff3c6')
      )
    case 'kite':
      return (
        path('M12 34L50 4L88 34L50 78Z', '#fb576a') +
        path('M12 34L50 4V34H88L50 78V34Z', yellow) +
        line('M50 78Q51 90 32 90T13 96', '#164979', 4) +
        path('M21 80L28 97L35 80Z', blue)
      )
    case 'lamp':
      return (
        ball(50, 50, 49, '#fff0a4') +
        rect(45, 45, 10, 39, 3, navy) +
        rect(23, 80, 54, 9, 4, navy) +
        ball(50, 51, 13, '#ffe160') +
        path('M29 12H71L88 53H12Z', '#ffbf26') +
        line('M73 55V70', navy, 3) +
        ball(73, 70, 5, red)
      )
    default:
      return ''
  }
}
function tile(k) {
  return frame(symbol(k), 'tile')
}
const musicNote = (x, y, s, c) =>
  g(x, y, s, line('M0 0V-35L28 -41V-5', c, 6) + el(-6, 1, 10, 7, c) + el(22, -5, 10, 7, c))
function garland() {
  return (
    line('M0 12Q300 122 600 12', ink, 4) +
    Array.from({ length: 13 }, (_, i) => {
      const x = i * 46 + 24,
        y = 12 + (x * (600 - x)) / 1636
      return g(
        x,
        y,
        1,
        rect(-5, 0, 10, 13, 3, ink) +
          ball(0, 18, 17, '#ffffff30') +
          ball(0, 18, 10, [yellow, '#ff7f99', '#8dfad3'][i % 3]) +
          ball(-2, 15, 3, white),
      )
    }).join('')
  )
}
function stageBg() {
  return (
    rect(0, 0, 600, 360, 0, '#243474') +
    path('M120 0H207L327 360H24ZM373 0H470L575 360H288Z', '#8692ff47') +
    rect(0, 290, 600, 70, 0, '#9150be') +
    el(300, 302, 230, 33, '#b07fe2') +
    path('M0 0H92Q85 134 36 224L64 360H0ZM600 0H508Q515 134 564 224L536 360H600Z', '#fc537b') +
    line('M0 225L36 221M600 225L564 221', yellow, 16) +
    garland() +
    musicNote(98, 140, 0.62, '#99e5ff') +
    musicNote(491, 137, 0.69, '#ffe983')
  )
}
function meadow() {
  return (
    rect(0, 0, 600, 360, 0, sky) +
    clouds(45, 76, 0.83) +
    clouds(359, 62, 0.7) +
    ball(526, 61, 36, '#ffe787') +
    path('M0 216Q115 120 307 210Q505 120 600 218V352H0Z', '#84dca8') +
    rect(0, 241, 600, 130, 0, '#80ce64') +
    pine(50, 238, 1.24) +
    pine(555, 237, 1) +
    bush(568, 264, 1.16) +
    bush(64, 271, 1.2) +
    flowers(32, 294) +
    flowers(555, 322) +
    flowers(509, 291)
  )
}
function house(ok, lamp) {
  return (
    meadow() +
    rect(124, 98, 364, 198, 6, '#ffe6a3') +
    rect(150, 32, 40, 78, 6, '#be5a4b') +
    path('M92 108L168 23H435L522 108Z', red) +
    rect(91, 101, 432, 16, 6, '#be4257') +
    rect(170, 130, 144, 170, 12, '#f8924c') +
    rect(178, 139, 128, 161, 7, ok ? '#4a3681' : '#ac562a') +
    (ok
      ? inteira(278, 298, 146, 1)
      : rect(187, 148, 110, 152, 5, '#ca6f36') +
        rect(197, 158, 90, 61, 6, '#9fdffa') +
        ball(275, 245, 9, yellow)) +
    rect(159, 297, 165, 15, 4, '#b36248') +
    rect(148, 312, 189, 17, 4, '#ffe1a0') +
    rect(364, 132, 82, 32, 8, navy) +
    (lamp ? ball(405, 148, 55, '#fff69b7d') : '') +
    rect(371, 138, 68, 20, 5, lamp ? '#fffc9a' : '#abc8e1')
  )
}
function room(support, height, walk) {
  if (walk)
    return (
      meadow() +
      line('M269 246L249 301M329 246L348 301', blue, 29) +
      rect(216, 292, 49, 24, 11, red) +
      rect(335, 292, 49, 24, 11, red) +
      friend(299, 149, 1.25, 1) +
      line('M255 203L190 152L169 94M343 203L408 152L429 94', '#edb38b', 22) +
      ball(169, 93, 15, '#edb38b') +
      ball(429, 93, 15, '#edb38b') +
      g(136, 216, 0.75, symbol('ball')) +
      g(448, 175, 0.88, symbol('kite'))
    )
  return (
    rect(0, 0, 600, 360, 0, '#ffebd8') +
    rect(0, 285, 600, 75, 0, '#e6b28a') +
    rect(30, 24, 165, 132, 12, white) +
    rect(40, 34, 145, 111, 6, sky) +
    ball(80, 67, 20, yellow) +
    clouds(102, 85, 0.62) +
    bush(147, 145, 1.15) +
    line('M112 30V150M40 96H190', white, 8) +
    el(272, 316, 233, 29, '#c57b67') +
    rect(137, 125, 22, 103, 10, violet) +
    rect(139, 208, 131, 22, 10, violet) +
    line('M167 221L149 313M242 221L258 313', navy, 13) +
    line('M192 190H264V252', '#3c4caf', 26) +
    rect(250, 243, 51, 23, 11, '#ba2647') +
    line('M209 188H289V253', '#2660c1', 35) +
    rect(272, 247, 59, 25, 11, red) +
    friend(210, 113, 1.04, 1) +
    line('M240 156L283 176L342 172', '#edb38b', 19) +
    rect(354, 187, 17, 128, 5, '#ab6551') +
    rect(519, 187, 17, 128, 5, '#ab6551') +
    rect(334, 175, 222, 20, 6, orange) +
    rect(453, height + 40, 17, 135 - height, 4, navy) +
    rect(418, 165, 86, 10, 5, navy) +
    g(
      400,
      height,
      0.8,
      rect(0, 0, 147, 86, 9, navy) + rect(8, 8, 131, 68, 4, sky) + g(48, 13, 0.56, symbol('sun')),
    ) +
    (support
      ? rect(263, 270, 83, 14, 5, yellow) +
        rect(267, 284, 13, 34, 3, blue) +
        rect(329, 284, 13, 34, 3, blue)
      : '')
  )
}
function picnic(open, card, ok) {
  return (
    meadow() +
    path('M111 227H474L537 341H58Z', '#ff7791') +
    line('M94 264H494M78 305H516M220 229L198 340M370 229L387 341', '#fff7e693', 13) +
    (ok
      ? friend(305, 167, 1.22, 1) + g(263, 216, 1.06, symbol(card || 'ball'))
      : open
        ? rect(213, 103, 174, 119, 12, '#b0552b') +
          rect(225, 113, 150, 94, 10, '#67382c') +
          rect(208, 217, 185, 80, 12, orange) +
          rect(269, 238, 63, 22, 5, '#ffdf83') +
          (card ? g(248, 82, 1.05, rect(0, 0, 100, 105, 12, white) + symbol(card)) : '')
        : g(193, 95, 2.1, symbol('box')))
  )
}
const canvas = (body, name = '') => svg('0 0 600 360', body, 'painting ' + name)
function poster(i) {
  if (i < 2)
    return canvas(
      (i ? lightsArt(true, -1) : stageBg()) +
        [i ? 'moon' : 'clap', i ? 'sun' : 'foot', i ? 'moon' : 'clap', i ? 'sun' : 'foot']
          .map((k, j) =>
            g(
              79 + 114 * j,
              145,
              1,
              rect(0, 3, 99, 104, 18, '#c7bdfa') + rect(0, 0, 99, 98, 18, white) + symbol(k),
            ),
          )
          .join(''),
    )
  if (i === 2)
    return canvas(
      house(true, true) + g(361, 172, 0.9, rect(0, 0, 100, 100, 13, white) + symbol('bell')),
    )
  if (i === 3)
    return canvas(
      stageBg() +
        g(220, 105, 1.65, symbol('drum')) +
        musicNote(167, 230, 1.4, yellow) +
        musicNote(420, 208, 1.15, '#80faca'),
    )
  if (i === 4) return canvas(room(true, 66, false))
  return canvas(picnic(true, 'ball', false))
}
function farArt() {
  return (
    meadow() +
    path('M0 131Q90 40 217 148Q306 50 426 136Q512 86 600 130V213H0Z', '#79bbb5') +
    rect(0, 157, 600, 90, 0, '#53b0dc') +
    g(0, 160, 1, waves(600, 79, 14)) +
    boat(376, 201, 0.65) +
    beacon(482, 162, 0.64) +
    bush(528, 269, 1.8) +
    friend(159, 235, 1.12, 1) +
    line('M188 262L253 231L213 172', '#edb38b', 17) +
    line('M179 177L218 177', '#edb38b', 16)
  )
}
function ringing() {
  return line('M138 129Q109 158 136 185M119 110Q72 155 114 204M339 170Q361 199 338 224', white, 10)
}
function eyeLine() {
  return (
    line('M262 99H426', '#3564ac', 5).replace('<path', '<path stroke-dasharray="5 12"') +
    ball(431, 99, 7, blue)
  )
}
function trailArt() {
  return (
    meadow() +
    path('M-10 280Q174 125 366 200T620 198', '#edcb8e', '#f9e3ac', 117) +
    flowers(461, 315) +
    bush(55, 298, 1.15) +
    bush(560, 309, 0.92) +
    g(256, 62, 0.52, symbol('paw'))
  )
}
function lightsArt(ok, at) {
  return (
    rect(0, 0, 600, 360, 0, '#272367') +
    ball(303, 212, 174, '#5b4fb349') +
    path('M0 288Q155 252 294 304Q448 250 600 278V360H0Z', '#5242a0') +
    pine(31, 317, 1.77, 1) +
    pine(566, 320, 1.6, 2) +
    bush(490, 339, 0.8) +
    bush(108, 335, 0.72) +
    flowers(158, 330) +
    flowers(451, 307) +
    garland() +
    [96, 205, 395, 504]
      .map(
        (x, i) =>
          line('M' + x + ' 54V157', '#fff5cf', 5) +
          ball(x, 140, 13, yellow) +
          (ok || i === at ? ball(x, 193, 82, '#ffe69038') : ''),
      )
      .join('') +
    Array.from({ length: 13 }, (_, i) => ball(25 + i * 45, 22 + ((i * 43) % 115), 2.6, white)).join(
      '',
    )
  )
}

