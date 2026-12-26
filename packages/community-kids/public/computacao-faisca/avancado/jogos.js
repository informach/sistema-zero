// Computação da Faísca, avançado: o que está no palco de cada rodada. A barra, a fala, o pé, as janelas e
// o fim vêm da `computacao-comum/tela.js`; os desenhos, as peças e a abertura, do `../ilhas.js`.
const pic = (k) => svg('0 0 100 100', symbol(k), 'pic')
const violet = '#7542db',
  sky = '#97ddff',
  orange = '#ff8845'
function basePic(k) {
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
    case 'kite':
      return (
        path('M12 34L50 4L88 34L50 78Z', '#fb576a') +
        path('M12 34L50 4V34H88L50 78V34Z', yellow) +
        line('M50 78Q51 90 32 90T13 96', '#164979', 4) +
        path('M21 80L28 97L35 80Z', blue)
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
    default:
      return ''
  }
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
function symbol(k) {
  const ring = (d, c = white, w = 6) => line(d, c, w)
  switch (k) {
    case 'cross':
    case 'bridge':
      return (
        ring('M7 81q10 -7 20 0t22 0t22 0t22 0', '#24b9e7', 9) +
        rect(12, 20, 10, 54, 4, '#ae5c37') +
        rect(78, 20, 10, 54, 4, '#ae5c37') +
        ring('M18 26Q50 58 82 26', '#e44f37', 6) +
        rect(4, 52, 92, 12, 4, '#ef9635') +
        ring('M33 38V52M50 44V52M67 38V52', '#cb6438', 5)
      )
    case 'sand':
      return (
        ball(50, 50, 46, '#7cd879') +
        path('M22 88C-4 45 87 59 42 4L58 4C114 62 23 51 69 92Z', '#ffe096') +
        ring('M44 81Q36 64 54 54', '#d78931', 4) +
        bush(23, 45, 0.44) +
        bush(81, 74, 0.43)
      )
    case 'wait':
      return (
        rect(24, 15, 52, 71, 12, '#9ddff5') +
        path('M28 22H72L60 43L51 51L69 76H30L49 51L39 40Z', '#ffae22') +
        rect(14, 7, 72, 13, 6, violet) +
        rect(14, 78, 72, 13, 6, violet)
      )
    case 'swim':
      return (
        ball(38, 38, 17, '#ffba7f') +
        path('M20 36Q20 17 38 17T56 36Q47 28 38 28T20 36Z', '#2165da') +
        ring('M55 52Q70 38 86 50', '#ffba7f', 10) +
        ring('M6 66q11 -9 22 0t22 0t22 0t22 0M6 84q11 -9 22 0t22 0t22 0t22 0', '#24b9e7', 9)
      )
    case 'gloves':
      return [0, 1]
        .map((i) =>
          g(
            i ? 98 : 2,
            0,
            1,
            '<g transform="scale(' +
              (i ? -1 : 1) +
              ' 1)">' +
              path('M8 74V36Q8 14 22 14T36 36V44Q44 32 46 46Q46 58 36 66V74Z', red, '#a82f42', 3) +
              rect(5, 72, 34, 15, 6, yellow) +
              '</g>',
          ),
        )
        .join('')
    case 'close':
      return (
        rect(14, 5, 72, 90, 5, navy) +
        rect(22, 12, 56, 83, 4, orange) +
        rect(31, 21, 38, 26, 5, '#9fdffa') +
        ball(68, 60, 6, yellow)
      )
    case 'flag':
      return ring('M28 13V90', navy, 8) + path('M31 12L91 32L31 55Z', red) + el(29, 89, 23, 5, navy)
    case 'boots':
      return [0, 40]
        .map((x) =>
          g(
            x,
            0,
            0.96,
            rect(6, 25, 32, 61, 4, yellow) +
              rect(6, 66, 51, 24, 11, yellow) +
              rect(5, 82, 52, 8, 4, navy) +
              rect(4, 22, 36, 11, 4, red),
          ),
        )
        .join('')
    case 'umbrella':
      return (
        ring('M49 13V77Q49 98 66 88L70 81', navy, 7) +
        path('M3 58Q6 16 50 15Q95 18 97 58Q82 46 71 58Q54 46 29 58Q18 47 3 58Z', '#fb5069') +
        path('M29 58Q30 26 50 15Q70 34 71 58Q52 45 29 58Z', yellow)
      )
    case 'hat':
      return (
        path('M6 65Q10 16 45 16Q81 16 82 63Z', blue) +
        path('M28 55Q29 15 45 16Q80 16 82 63Z', '#509afe') +
        path('M6 56H75L96 72Q76 96 6 67Z', '#1242ac') +
        ball(45, 17, 6, navy) +
        ball(60, 40, 10, yellow)
      )
    case 'flower':
      return (
        Array.from(
          { length: 6 },
          (_, i) =>
            '<g transform="rotate(' + i * 60 + ' 50 50)">' + el(50, 26, 15, 22, '#f35c98') + '</g>',
        ).join('') +
        ball(50, 50, 21, yellow) +
        ball(45, 44, 5, '#fff4cb')
      )
    case 'go':
      return basePic('shoe')
    case 'enter':
    case 'exit':
      return (
        rect(11, 5, 60, 90, 5, navy) +
        path('M15 9L49 20V83L15 91Z', orange) +
        ball(38, 50, 5, white) +
        ring('M58 50H94M79 35L94 50L79 65', leaf, 9)
      )
    case 'stop':
    case 'stay':
      return path('M30 6H70L94 30V70L70 94H30L6 70V30Z', red) + rect(20, 43, 60, 14, 7, white)
    case 'hand':
      return (
        path(
          'M28 79L13 49Q11 40 18 42L31 54L29 22Q30 13 37 18L41 39L42 10Q46 4 51 10L53 38L56 15Q61 10 65 16L64 43L69 26Q74 20 77 27L76 59Q76 75 63 81L63 90L33 90Z',
          '#ffc57b',
          '#ab5837',
          3,
        ) + ring('M13 20L6 13M83 13L91 8M86 25L95 24', blue, 5)
      )
    case 'star':
      return path(
        'M50 5L65 33L96 38L74 61L79 94L50 78L21 94L27 61L4 38L36 33Z',
        yellow,
        '#d68318',
        4,
      )
    case 'leaf':
      return (
        path('M23 80Q-16 18 90 9Q95 105 23 80Z', '#38c57d', '#159668', 4) +
        ring('M12 90L69 32M36 69L68 64M44 57V36', '#126648', 6)
      )
    case 'stamp':
    case 'picture':
      return (
        rect(5, 10, 90, 80, 9, blue) +
        rect(12, 17, 76, 66, 5, '#eafaff') +
        g(18, 18, 0.65, symbol('kite'))
      )
    case 'voice':
      return (
        ball(50, 50, 46, violet) +
        [21, 35, 49, 63, 77]
          .map((x, i) =>
            rect(x - 3, 50 - [9, 19, 29, 15, 8][i], 7, [18, 38, 58, 30, 16][i], 4, white),
          )
          .join('')
      )
    case 'name':
      return (
        rect(6, 19, 88, 66, 10, blue) +
        rect(11, 28, 78, 51, 7, '#e0ebff') +
        friend(32, 54, 0.26) +
        ring('M56 43H77M56 57H68', blue, 6) +
        rect(37, 8, 26, 22, 6, navy)
      )
    case 'address':
      return (
        hut(49, 84, 0.6) + path('M75 58Q36 14 75 9Q112 13 75 58Z', red) + ball(75, 26, 9, white)
      )
    case 'adult':
      return (
        friend(40, 47, 0.57, 2) +
        friend(72, 65, 0.4) +
        ball(73, 24, 16, leaf) +
        ring('M65 24L71 30L81 18', white, 5)
      )
    case 'send':
      return (
        path('M5 37L94 7L67 94L45 60L22 79L26 52Z', blue) + ring('M26 52L74 25L45 60', white, 4)
      )
    case 'lock':
      return (
        ring('M26 45V31A24 24 0 0 1 74 31V45', navy, 10) +
        rect(10, 38, 80, 56, 11, yellow) +
        ball(50, 60, 10, navy) +
        rect(46, 58, 8, 22, 4, navy)
      )
    default:
      return basePic(k)
  }
}
const sign = (x, y, k, s = 0.8) =>
  g(
    x,
    y,
    s,
    rect(-53, -52, 106, 112, 19, '#31427336') +
      rect(-53, -56, 106, 106, 17, white) +
      g(-45, -47, 0.9, symbol(k)),
  )
const trace = (d, c, w = 8) => line(d, c, w).replace('<path', '<path stroke-dasharray="3 18"')
function walker(x, y, motion = '', gear = '') {
  return (
    '<g>' +
    (motion ? '<animateMotion dur="1.1s" path="' + motion + '" fill="freeze"/>' : '') +
    g(
      motion ? 0 : x,
      motion ? 0 : y,
      1,
      el(0, -2, 26, 7, '#3b335131') +
        inteira(0, 0, 144) +
        (gear === 'umbrella' ? g(-38, -204, 1.15, symbol('umbrella')) : '') +
        (gear === 'hat' ? g(-24, -165, 0.52, symbol('hat')) : ''),
    ) +
    '</g>'
  )
}
function river(s = {}, t = 'bridge') {
  const up = t === 'bridge' ? !s.down : t === 'repair' && s.started && !s.down
  const sand = t !== 'bridge',
    alt = 'M135 209C94 332 494 362 471 209',
    direct = 'M135 209H471'
  let b =
    meadow() +
    path(
      'M263 160Q310 150 341 160Q378 178 408 360H183Q240 257 223 221Q214 190 263 160Z',
      '#ccfff9',
    ) +
    path(
      'M264 163Q309 154 338 163Q369 180 397 360H196Q247 264 230 220Q222 191 264 163Z',
      '#26b9e8',
    ) +
    line(
      'M243 246q8 5 16 0t16 0M312 263q10 6 20 0t20 0M275 175q8 4 16 0t16 0M270 304q8 6 16 0t16 0M334 337q9 6 18 0t18 0',
      '#adf2ff',
      4,
    ) +
    bush(213, 343, 0.82) +
    bush(399, 348, 0.67)
  if (sand)
    b +=
      path('M160 238H226Q227 274 304 274T374 238H432V360H130Z', '#80ce64') +
      line('M226 238Q227 274 304 274T374 238', '#ccfff9', 6) +
      flowers(228, 325) +
      bush(389, 341, 0.72) +
      line(alt, '#dba95f', 57) +
      line(alt, '#ffe399', 49) +
      trace(alt, s.used?.includes('sand') ? '#0c8d5b' : '#c78b36')
  else b += boat(299, 302, 0.58)
  const half =
    (s.lowering
      ? '<animateTransform attributeName="transform" type="rotate" additive="sum" from="0" to="55" dur="0.48s" fill="freeze"/>'
      : s.raising
        ? '<animateTransform attributeName="transform" type="rotate" additive="sum" from="55" to="0" dur="0.45s" fill="freeze"/>'
        : '') +
    rect(-4, 0, 93, 15, 3, '#924223') +
    Array.from({ length: 6 }, (_, i) => rect(15 * i, -7, 14, 17, 3, '#ffaf50')).join('') +
    line('M0 -5V-42M82 -5V-42', '#96492b', 7) +
    line('M0 -33Q40 -12 82 -33', '#e65a3c', 6)
  b +=
    rect(205, 213, 17, 42, 5, '#975332') +
    rect(384, 213, 17, 42, 5, '#975332') +
    '<g transform="translate(211 210) rotate(' +
    (up ? -55 : 0) +
    ')">' +
    half +
    '</g><g transform="translate(390 210) scale(-1 1) rotate(' +
    (up ? -55 : 0) +
    ')">' +
    half +
    '</g>' +
    g(492, 101, 1.12, symbol('flag')) +
    bush(524, 235, 0.7) +
    flowers(25, 308)
  if (s.used?.includes('bridge') || (s.arrived && t === 'repair' && s.path === 'wait'))
    b += trace(direct, '#0f7254')
  if (s.arrived && s.path === 'sand') b += trace(alt, '#0f7254')
  if (s.used?.length === 1 && !s.motion)
    b += el(134, 210, 33, 10, '#fffbe3') + g(111, 158, 0.48, symbol('shoe'))
  if (up) b += line('M282 146L275 130M301 140V117M318 146L329 129', white, 7)
  return (
    b +
    walker(
      s.arrived ? 471 : t === 'repair' && !s.started ? 89 : 135,
      209,
      s.motion === 'sand'
        ? alt
        : s.motion === 'bridge'
          ? direct
          : s.motion === 'walk'
            ? 'M89 209H135'
            : '',
    )
  )
}
function garden(s = {}, t = 'rain') {
  const rain = t === 'rain',
    d1 = 'M303 310Q42 266 150 155Q194 112 227 162',
    d2 = 'M303 310Q568 266 454 155Q414 112 384 208'
  let b =
    (rain
      ? rect(0, 0, 600, 360, 0, '#769cda') +
        clouds(31, 58, 0.93) +
        clouds(446, 48, 1) +
        Array.from({ length: 21 }, (_, i) =>
          line('M' + ((i * 87) % 590) + ' ' + (8 + ((i * 19) % 71)) + 'l-6 16', '#c4efff', 5),
        ).join('')
      : meadow()) +
    path('M0 139Q100 77 211 120T423 127Q514 80 600 126V360H0Z', '#82d47c') +
    line(d1 + ' ' + d2, '#ffdc94', 52) +
    trace(d1 + ' ' + d2, '#fff8db') +
    bush(47, 161, 1.5) +
    bush(550, 140, 1.45) +
    flowers(33, 273) +
    flowers(550, 282) +
    flowers(207, 213)
  for (const [x, k] of [
    [130, 'sun'],
    [468, 'flower'],
  ]) {
    b +=
      rect(x - 65, 115, 13, 83, 5, '#895435') +
      rect(x + 51, 115, 13, 83, 5, '#895435') +
      rect(x - 75, 100, 150, 32, 12, leaf) +
      sign(x, 109, k, 0.76)
    if (s.used?.includes(k)) b += trace(k === 'sun' ? d1 : d2, '#0e825c')
  }
  if (rain)
    b +=
      el(142, 244, 68, 23, '#3ba7eb') +
      el(145, 239, 52, 14, '#75d6fa') +
      line('M135 235L115 237', white, 5)
  b += el(302, 144, 28, 6, '#3b335131') + inteira(302, 146, 130, 1)
  if (s.arrived)
    return b + (s.used?.at(-1) === 'sun' ? walker(227, 162) : walker(384, 208, '', s.eq))
  return b + walker(303, 310, s.motion === 'sun' ? d1 : s.motion === 'flower' ? d2 : '', s.eq)
}
function doorway(s = {}) {
  // No plano de quatro passos, a pessoa entra e a porta fecha.
  const open = s.phase === 2 || s.phase === 3
  return (
    house(open, s.phase > 0) +
    sign(403, 212, 'bell', 0.79) +
    (s.phase === 1 ? line('M341 194Q323 218 341 238M465 194Q485 218 465 238', violet, 8) : '') +
    (s.phase === 4 ? '' : walker(s.phase === 3 ? 214 : 113, s.phase === 3 ? 300 : 317))
  )
}
function displaySign(x, y, k, size = 1, css = '') {
  return g(x, y, size, '<g class="' + css + '">' + sign(0, 0, k, 1) + '</g>')
}
function inkSpot(x, y, w, h) {
  return (
    rect(x, y, w, h, 19, '#fff8db').replace(
      '<rect',
      '<rect stroke="#596da4" stroke-width="5" stroke-dasharray="11 9"',
    ) + g(x + w / 2 - 34, y + h / 2 - 33, 0.69, '<g class="pressMark">' + symbol('hand') + '</g>')
  )
}
function signals(s = {}, t = 'decode') {
  const on = s.won
  let b =
    meadow() +
    path('M127 282H233L375 362H54Z', '#ffde96') +
    rect(106, 110, 145, 189, 13, navy) +
    rect(118, 119, 120, 180, 6, '#5054ae') +
    rect(89, 293, 183, 19, 7, '#fff6ce') +
    sign(179, 86, 'exit', 0.8)
  const showBoard = t === 'draw' || t === 'decode'
  if (showBoard) {
    b +=
      rect(321, 148, 16, 137, 5, '#b36837') +
      bush(328, 291, 0.66) +
      rect(255, 79, 148, 151, 22, '#f29442')
    if (t === 'draw' && !on)
      b += s.drawing
        ? inkSpot(267, 91, 124, 125)
        : rect(268, 91, 122, 125, 13, white) + line('M302 153H354M328 127V179', '#c7d5ef', 11)
    else if (t === 'decode' && !s.read)
      b +=
        rect(268, 91, 122, 125, 13, white) +
        line('M307 135Q307 113 330 113Q355 114 354 135Q354 148 329 157V166M329 188V190', navy, 11)
    else b += displaySign(329, 157, s.drawing, 1.14, t === 'draw' ? 'inkDrop' : '')
  }
  const x = on ? 177 : 478,
    y = on ? 296 : 324
  b += el(x, y - 2, 34, 8, '#164f5d30') + inteira(x, y, on ? 158 : 182, 1)
  if (t === 'gesture' && s.gesture)
    b += displaySign(345, 137, s.gesture, 1.25, s.gesture === 'hand' ? 'waveA' : 'popA')
  if (t !== 'gesture' && !on)
    b += displaySign(
      474,
      82,
      s.read ? s.drawing : s.gesture,
      0.93,
      s.gesture === 'hand' && !s.read ? 'waveA' : 'popA',
    )
  return b
}
function tablet(s = {}, t = 'stamp') {
  const muted = t === 'choose'
  let b =
    rect(0, 0, 600, 360, 0, '#c6edff') +
    clouds(40, 75, 0.86) +
    clouds(409, 93, 1.15) +
    rect(0, 280, 600, 80, 0, '#f5b85b') +
    friend(431, 157, 1.03, 1) +
    friend(539, 188, 0.79) +
    rect(19, 42, 349, 257, 30, navy) +
    rect(34, 56, 316, 224, 19, '#fff9e5') +
    ball(358, 169, 5, white)
  const k = s.card || (s.won ? 'kite' : '')
  b += g(56, 69, 0.54, symbol(t === 'voice' || s.mode === 'voice' ? 'voice' : 'stamp'))
  if (k && t !== 'voice' && !s.printed && !s.won) b += inkSpot(119, 92, 151, 153)
  else if (k) b += g(116, 90, 1.58, '<g class="inkDrop">' + symbol(k) + '</g>')
  else
    b += rect(127, 106, 127, 127, 18, 'none').replace(
      '<rect',
      '<rect stroke="#98b1cf" stroke-width="5" stroke-dasharray="10 8"',
    )
  if (muted && !s.won)
    b +=
      ball(477, 73, 47, white) +
      path('M446 65H459L474 51V95L459 81H446Z', navy) +
      line('M484 61L505 83M505 61L484 83', red, 7)
  if (s.won) b += sign(469, 247, k, 0.94)
  else if (t === 'voice')
    b += [15, 27, 44, 23, 39, 16]
      .map(
        (h, i) =>
          '<g class="' +
          (s.card ? 'barsA' : '') +
          '" style="animation-delay:-' +
          i * 0.12 +
          's">' +
          rect(388 + i * 21, 258 - h * 0.74, 11, h * 1.48, 5, violet) +
          '</g>',
      )
      .join('')
  return b
}
function secret(s = {}, t = 'safe') {
  const b =
    rect(0, 0, 600, 360, 0, '#ffe6ba') +
    rect(0, 288, 600, 72, 0, '#f2b06e') +
    pine(554, 297, 1.46) +
    bush(529, 302, 1.3) +
    friend(107, 220, 1.2)
  if (t === 'safe')
    return (
      b +
      rect(202, 39, 304, 238, 19, '#b56838') +
      rect(214, 50, 280, 214, 12, '#ffc581') +
      rect(256, 70, 196, 176, 9, white) +
      ball(355, 80, 9, red) +
      (s.won
        ? g(282, 87, 1.48, symbol('kite'))
        : line(
            'M319 148Q319 113 355 113Q398 114 387 148Q382 164 355 171V183M355 208V211',
            '#c5a9e5',
            13,
          ))
    )
  if (t === 'ask')
    return (
      b +
      rect(190, 34, 326, 238, 30, navy) +
      rect(205, 49, 296, 205, 17, '#eaeaff') +
      (s.won
        ? g(275, 80, 1.54, symbol('adult')) + sign(457, 99, 'lock', 0.62)
        : g(239, 80, 1.25, symbol('address')) +
          line('M381 121Q381 81 414 85Q454 89 439 120L415 143V154M415 178V181', navy, 12) +
          (s.halt ? rect(205, 49, 296, 205, 17, '#d7e1f6') + g(280, 75, 1.55, symbol('lock')) : ''))
    )
  return (
    b +
    rect(197, 46, 307, 257, 30, navy) +
    rect(210, 60, 281, 222, 22, '#788bea') +
    rect(235, 81, 230, 105, 17, '#374078') +
    g(306, 180, 0.94, symbol('lock')) +
    (s.used || []).map((k, i) => sign(297 + i * 108, 135, k, 0.84)).join('')
  )
}
function soundEffect(k) {
  try {
    window.audioCtx ??= new AudioContext()
    const a = window.audioCtx
    a.resume()
    const t = a.currentTime
    function beep(f, dur, gain = 0.095, when = 0, end = f) {
      const osc = a.createOscillator(),
        v = a.createGain(),
        start = t + when
      osc.frequency.setValueAtTime(f, start)
      osc.frequency.exponentialRampToValueAtTime(end, start + dur)
      v.gain.setValueAtTime(gain, start)
      v.gain.exponentialRampToValueAtTime(0.0001, start + dur)
      osc.connect(v)
      v.connect(a.destination)
      osc.start(start)
      osc.stop(start + dur + 0.01)
    }
    if (k === 'clap') {
      const buf = a.createBuffer(1, Math.floor(a.sampleRate * 0.18), a.sampleRate),
        arr = buf.getChannelData(0)
      for (let i = 0; i < arr.length; i++) {
        const x = i / a.sampleRate
        arr[i] =
          (Math.random() * 2 - 1) *
          0.45 *
          Math.exp(-33 * x) *
          (x < 0.043 ? Math.sin(x * 215) ** 2 : 1)
      }
      const b = a.createBufferSource(),
        f = a.createBiquadFilter()
      f.type = 'bandpass'
      f.frequency.value = 1250
      b.buffer = buf
      b.connect(f)
      f.connect(a.destination)
      b.start()
    } else if (k === 'foot' || k === 'drum' || k === 'knock') {
      beep(k === 'foot' ? 149 : 230, 0.34, 0.32, 0, 50)
      beep(98, 0.21, 0.13)
      if (k === 'knock') beep(210, 0.3, 0.31, 0.21, 66)
    } else if (k === 'bell') {
      beep(988, 0.58)
      beep(1976, 0.25, 0.04)
      if (id === 2) beep(740, 0.58, 0.25, 0.28)
    } else if (k === 'sun' || k === 'moon') beep(k === 'sun' ? 660 : 440, 0.33)
  } catch {}
}

// ── A rodada ──
const CARTAS = ['ball', 'kite', 'star']
const PASSOS = ['bell', 'wait', 'enter']
/** O plano do sino que vem pronto, com dois passos fora do lugar. */
const TROCADO = ['bell', 'enter', 'wait', 'close']
/** No último plano, a porta também fecha. */
const certo = () => (tipo() === 'fix' ? [...PASSOS, 'close'] : PASSOS)

// Os dois sinais que a criança combinou voltam nas rodadas seguintes.
Object.assign(data, initial.signs)

/** O que só vale enquanto a cena anda ou o plano toca. */
const parado = () => ({ motion: '', lowering: false, raising: false, at: -1 })
function fresh() {
  const t = tipo()
  return {
    used: [],
    picks: t === 'fix' ? [...TROCADO] : [null, null, null],
    tested: false,
    miss: -1,
    phase: 0,
    focus: -1,
    started: false,
    down: false,
    arrived: false,
    path: '',
    eq: '',
    gesture: t === 'gesture' ? '' : data.gesture || 'hand',
    drawing: t === 'draw' ? '' : data.drawing || 'star',
    read: false,
    mode: '',
    card: '',
    printed: false,
    halt: false,
    picked: '',
    ...parado(),
  }
}
/** O rascunho deste navegador, só com o que ainda serve à rodada. */
function guardado({ kind }, v) {
  const um = (nome, ks) => (ks.includes(v[nome]) ? v[nome] : ''),
    feito = (...ks) => ({
      used: (Array.isArray(v.used) ? v.used : []).filter((k) => ks.includes(k)).slice(0, 1),
    }),
    figura = () => ({ card: um('card', CARTAS), printed: v.printed === true }),
    parou = (picks) => {
      const miss = !picks.includes(null) && integer(v.miss, 0, 2) ? v.miss : -1
      return { picks, miss, phase: Math.max(miss, 0), tested: v.tested === true }
    },
    postas = Array.isArray(v.picks) ? v.picks : []
  switch (kind) {
    case 'bridge':
      return { down: v.down === true }
    case 'compare':
      return feito('bridge', 'sand')
    case 'repair':
      return { started: v.started === true, down: v.started === true && v.down === true }
    case 'rain':
      return { eq: um('eq', ['umbrella']) }
    case 'gates':
      return feito('sun', 'flower')
    case 'visit':
      return { phase: integer(v.phase, 1, 2) ? v.phase : 0 }
    case 'order':
      return parou([0, 1, 2].map((i) => (PASSOS.includes(postas[i]) ? postas[i] : null)))
    case 'fix':
      return parou([...postas].sort().join() === [...TROCADO].sort().join() ? postas : [...TROCADO])
    case 'gesture':
      return { gesture: um('gesture', ['hand', 'clap']) }
    case 'draw':
      return { drawing: um('drawing', ['star', 'leaf']) }
    case 'decode':
      return { read: v.read === true }
    case 'choose':
      return v.mode === 'stamp' ? { mode: v.mode, ...figura() } : {}
    case 'stamp':
    case 'voice':
      return figura()
    case 'lock':
      return feito('name', 'address')
    case 'ask':
      return { halt: v.halt === true }
    default:
      return {}
  }
}
const ready = () => tipo() !== 'order' || s.picks.every(Boolean)
const falta = () =>
  ['Falta uma figura no plano.', 'Faltam duas figuras no plano.', 'Faltam três figuras no plano.'][
    s.picks.filter((k) => !k).length - 1
  ]
/** A figura foi escolhida e ainda falta carimbar na tela. */
const comTinta = () => ['stamp', 'choose'].includes(tipo()) && !!s.card && !s.printed

/** Por que o plano parou nesse passo. */
function porque() {
  const [primeiro, segundo, terceiro] = s.picks
  if (s.miss === 0) return primeiro === 'enter' ? cues.tooSoon : cues.noRing
  if (s.miss === 1) return segundo === 'bell' ? cues.doubleBell : cues.fixDoor
  return terceiro === 'close' ? cues.stillOut : cues.goInside
}
/** O que o Zappy pede agora: a pergunta ou o próximo passo. */
function recado() {
  const t = tipo()
  switch (t) {
    case 'bridge':
      return s.down ? cues.down : row()[1]
    case 'repair':
      if (!s.started) return row()[1]
      return s.down ? cues.wait : cues.walkAgain
    case 'compare':
      if (!s.used.length) return row()[1]
      return s.used.includes('bridge') ? cues.otherSand : cues.otherBridge
    case 'gates':
      if (!s.used.length) return row()[1]
      return s.used.includes('sun') ? cues.otherFlower : cues.otherSun
    case 'rain':
      return s.eq ? cues.dry : row()[1]
    case 'visit':
      return [row()[1], cues.ring, cues.opened][s.phase]
    case 'order':
      if (s.miss >= 0) return porque()
      if (ready()) return s.tested ? cues.try : cues.ready
      if (s.tested) return cues.change
      return s.picks.some(Boolean) ? cues.more : row()[1]
    case 'fix':
      if (s.focus >= 0) return cues.swap
      if (s.miss >= 0) return porque()
      return s.tested ? cues.try : row()[1]
    case 'gesture':
      return s.gesture ? cues.readySign : row()[1]
    case 'draw':
      return s.drawing ? cues.readyDraw : row()[1]
    case 'decode':
      return s.read ? cues.read : row()[1]
    case 'lock':
      if (!s.used.length) return row()[1]
      return s.used.includes('address') ? cues.lockName : cues.lockHome
    case 'ask':
      return s.halt ? cues.askHelp : row()[1]
  }
  if (comTinta()) return cues.stampHere
  if (s.card) return t === 'voice' ? cues.sendVoice : cues.sendDrawing
  if (s.mode) return cues.paint
  return t === 'voice' && !initial.narracao ? cues.silentVoice : row()[1]
}
/** As perguntas da rodada: a segunda aparece junto da primeira. */
function perguntas() {
  const t = tipo(),
    q = t === 'voice' && !initial.narracao ? cues.silentVoice : row()[1],
    depois =
      (t === 'rain' && s.eq && cues.dry) ||
      (t === 'decode' && s.read && cues.read) ||
      (t === 'choose' && s.mode && cues.paint) ||
      (t === 'repair' && s.started && cues.walkAgain)
  return depois ? [fala.feita(q), depois] : [q]
}
/** O próximo passo, sem dar a resposta. */
function dica() {
  const [, , pista] = row()
  switch (tipo()) {
    case 'bridge':
      return s.down ? recado() : cues.firstCross
    case 'repair':
      if (!s.started) return pista
      return s.down ? recado() : cues.bridgeHint
    case 'compare':
    case 'gates':
    case 'lock':
      return s.used.length ? recado() : pista
    case 'rain':
      return s.eq ? cues.checkSun : pista
    case 'visit':
      return [pista, cues.waiting, cues.retryOpen][s.phase]
    case 'order':
      return ready() && s.miss < 0 ? cues.playPlan : pista
    case 'fix':
      if (!s.tested) return cues.openFirst
      return s.focus >= 0 ? cues.swap : pista
    case 'gesture':
      return s.gesture ? cues.gestureTip : pista
    case 'draw':
      return s.drawing ? cues.stampTip : pista
    case 'decode':
      return s.read ? cues.leg : cues.legHint
    case 'stamp':
    case 'choose':
      if (comTinta()) return cues.stampTip
      if (s.card) return cues.swapDraw
      return s.mode ? cues.paintTip : pista
    case 'voice':
      if (!initial.narracao) return cues.silentTip
      return s.card ? cues.voiceTip : pista
    case 'ask':
      return s.halt ? cues.helpOnly : cues.stopNow
    default:
      return pista
  }
}
/** O engano mais comum da rodada fica na linha dela, no roteiro. */
const ENGANOS = {
  bridge: { swim: cues.deep },
  weather: { gloves: cues.gloves },
  rain: { boots: cues.bootsRain },
  stamp: { star: cues.notStar },
  voice: { star: cues.voiceStar },
  choose: { ball: cues.notBall, star: cues.notStar },
  safe: { address: cues.showsHome },
  lock: { ball: cues.toy },
}
/** O lugar do palco de que a dica e o engano falam. */
function alvo() {
  const t = tipo()
  if (!guiando()) return ''
  if (t === 'decode' && !s.read) return 'faixa'
  if ((t === 'draw' && s.drawing) || comTinta()) return 'cena'
  return 'opcoes'
}
const guia = (onde) => (alvo() === onde ? ' guia' : '')

// ── O palco ──
/** As figuras de tocar. A que já foi usada fica com a marca, e a escolhida, acesa. */
const escolher = (...ks) =>
  opcoes(
    ks.map((k) => {
      const t = tipo(),
        escolhida = [s.card, t === 'gesture' && s.gesture, t === 'draw' && s.drawing].includes(k),
        usada = s.used.includes(k)
      return peca(
        k,
        (ks.length === 1 && t !== 'repair' ? 'grande ' : '') +
          (usada || (s.won && (escolhida || s.picked === k)) ? 'used' : escolhida ? 'on' : ''),
        { marca: usada ? marcaDeFeito : '' },
      )
    }),
    guia('opcoes'),
  )
/** Os passos de um plano: o que já foi feito, o da vez e o que parou. */
function fila(passos, comando) {
  const feitos = s.won ? passos.length : tipo() === 'repair' ? +s.started : s.phase
  return (
    '<div class="plano">' +
    passos
      .map((k, i) => {
        const parou = s.miss === i,
          // Quem esperou também atravessou a ponte.
          dois = s.won && tipo() === 'repair' && k === 'wait',
          corpo =
            (dois
              ? '<span class="dois">' + pic('wait') + pic('bridge') + '</span>'
              : k
                ? pic(k)
                : '<b>' + (i + 1) + '</b>') +
            (i < feitos
              ? marcaDeFeito
              : comando === 'undo' && k && !busy
                ? '<b class="tirar">' + icon('x') + '</b>'
                : ''),
          cls =
            'vaga' +
            (k ? ' cheia' : '') +
            (i < feitos ? ' feita' : '') +
            (parou ? ' bad' : '') +
            (s.at === i ? ' agora' : '') +
            (s.focus === i ? ' pega' : ''),
          nome = k ? i + 1 + '. ' + label[k] : 'Passo ' + (i + 1)
        if (!comando || !k)
          return (
            '<span class="' + cls + '" role="img" aria-label="' + nome + '">' + corpo + '</span>'
          )
        return btn(
          comando + ':' + i,
          nome + (parou ? ', rever este passo' : ''),
          corpo,
          cls + ' desenho',
          false,
          comando === 'slot' ? 'aria-pressed="' + (s.focus === i) + '"' : '',
        )
      })
      .join(seta) +
    '</div>'
  )
}
/** A faixa verde: os sinais combinados e o que eles querem dizer. */
const faixa = (...sinais) =>
  '<div class="faixa' +
  guia('faixa') +
  '" role="img" aria-label="' +
  sinais.map((k) => label[k]).join(' ou ') +
  ' quer dizer sair">' +
  sinais.map((k) => pic(k)).join('') +
  seta +
  pic('exit') +
  '</div>'
const nota = (desenho, texto) => '<div class="nota">' + desenho + texto + '</div>'
function lado() {
  switch (tipo()) {
    case 'bridge':
      return s.down ? escolher('cross') : escolher('cross', 'wait', 'swim')
    case 'compare':
      return escolher('bridge', 'sand')
    case 'repair':
      return (
        fila(['go', s.path || 'bridge', 'flag']) +
        (s.won || !s.started ? '' : s.down ? escolher('cross') : escolher('wait', 'cross', 'sand'))
      )
    case 'weather':
      return escolher('boots', 'hat', 'gloves')
    case 'rain':
      return s.eq ? escolher('sun', 'flower') : escolher('boots', 'umbrella', 'hat')
    case 'gates':
      return escolher('flower', 'sun')
    case 'visit':
      return s.won ? fila(PASSOS) : escolher('enter', 'bell', 'wait')
    case 'order':
      return s.won
        ? fila(s.picks)
        : fila(s.picks, 'undo') + (ready() ? '' : escolher('enter', 'wait', 'bell'))
    case 'fix':
      return fila(s.picks, s.tested && !s.won ? 'slot' : '')
    case 'gesture':
      return escolher('clap', 'hand')
    case 'draw':
      return faixa(s.gesture) + escolher('star', 'leaf')
    case 'decode':
      return (
        faixa(s.gesture, s.drawing) +
        (s.read ? escolher('stay', 'exit', 'wait') : escolher('leaf', 'sun', 'star'))
      )
    case 'stamp':
      return escolher('ball', 'kite', 'star')
    case 'voice':
      return (
        nota(
          initial.narracao ? icon('volume-2') : '',
          initial.narracao ? 'Ouça e escolha' : 'Escolha o convite',
        ) + escolher('kite', 'star', 'ball')
      )
    case 'choose':
      return s.mode ? escolher('ball', 'kite', 'star') : escolher('voice', 'stamp')
    case 'safe':
      return escolher('name', 'picture', 'address')
    case 'lock':
      return escolher('address', 'picture', 'ball', 'name')
    default:
      return s.halt
        ? escolher('adult')
        : nota(pic('address'), 'Pedido de endereço') + escolher('send', 'stop', 'adult')
  }
}
/** Os lugares da cena que também se tocam. Para o teclado e o leitor de tela, valem as figuras. */
function toques() {
  const t = tipo(),
    onde = (k, x, y, w, h) =>
      btn(
        'cena:' + k,
        label[k] ?? cues.tapBoard,
        '',
        'toque desenho' + (k === 'check' ? guia('cena') : ''),
        false,
        'tabindex="-1" aria-hidden="true" style="left:' +
          x / 6 +
          '%;top:' +
          y / 3.6 +
          '%;width:' +
          w / 6 +
          '%;height:' +
          h / 3.6 +
          '%"',
      )
  if (busy || s.won) return ''
  if (t === 'bridge' || t === 'compare' || (t === 'repair' && s.down))
    return (
      (s.used.includes('bridge')
        ? ''
        : onde(t === 'compare' ? 'bridge' : 'cross', 180, 99, 248, 132)) +
      (t === 'compare' && !s.used.includes('sand') ? onde('sand', 108, 239, 380, 113) : '')
    )
  if (t === 'repair' && s.started) return onde('sand', 106, 239, 380, 113)
  if (t === 'gates' || (t === 'rain' && s.eq))
    return (
      (s.used.includes('sun') ? '' : onde('sun', 36, 51, 181, 196)) +
      (s.used.includes('flower') ? '' : onde('flower', 379, 51, 181, 196))
    )
  if (t === 'visit') return onde('bell', 334, 151, 140, 144) + onde('enter', 149, 128, 162, 178)
  if (t === 'gesture' && s.gesture) return onde('check', 258, 58, 292, 282)
  if (t === 'draw' && s.drawing) return onde('check', 254, 74, 162, 172)
  if (comTinta()) return onde('check', 34, 56, 316, 224)
  return ''
}
/** A cena em palavras. */
function emPalavras() {
  const t = tipo()
  switch (id) {
    case 0:
      return (
        ((t === 'bridge' || (t === 'repair' && s.started)) && !s.down
          ? 'Ponte levantada.'
          : 'Ponte baixa.') + (s.arrived ? ' Chegou à bandeira.' : '')
      )
    case 1:
      return t === 'rain' ? 'Chuva. Poça no caminho do sol.' : 'Sol e caminhos secos.'
    case 2:
      return s.phase === 2 || s.phase === 3 ? 'Porta aberta.' : 'Porta fechada.'
    case 3:
      if (s.won) return 'Debinha na saída.'
      return s.read ? label[s.drawing] : label[s.gesture] || 'Debinha perto da saída.'
    case 4:
      return t === 'choose' ? 'Som desligado.' : 'Tela para o recado.'
    default:
      return t === 'ask' ? 'Mensagem de uma pessoa desconhecida.' : 'Cuidado com seus dados.'
  }
}
const scene = () =>
  mesa(
    pintura([river, garden, doorway, signals, tablet, secret][id](s, tipo()), emPalavras()) +
      toques(),
    lado(),
  )

// ── O que se mexe na cena ──
const anima = () => !matchMedia('(prefers-reduced-motion: reduce)').matches
const seguir = () => tell(recado(), '')
/** Dedé anda por um caminho; `depois` vem quando ele para. */
function andar(caminho, depois) {
  Object.assign(s, { motion: anima() ? caminho : '', arrived: false })
  soundEffect('foot')
  animate(
    () => {
      Object.assign(s, { motion: '', arrived: caminho !== 'walk' })
      if (tipo() === 'compare' || tipo() === 'gates') s.used.push(caminho)
      if (caminho === 'walk') Object.assign(s, { started: true, miss: 1, raising: anima() })
    },
    1,
    depois,
    1130,
    160,
  )
  return true
}
/** O primeiro passo do conserto: quando Dedé chega perto, a ponte sobe. */
const partir = () =>
  andar('walk', () =>
    animate(
      () => {
        s.raising = false
      },
      1,
      seguir,
      470,
      0,
    ),
  )
function baixar() {
  Object.assign(s, { path: 'wait', lowering: anima() })
  soundEffect('foot')
  animate(() => Object.assign(s, { lowering: false, down: true, miss: -1 }), 1, seguir, 520, 160)
  return true
}
/** Mostra cada passo e depois o que ele faz na porta, até o fim ou até o que está fora do lugar. */
function testarPlano() {
  const erro = s.picks.findIndex((k, i) => k !== certo()[i]),
    quantos = erro < 0 ? s.picks.length : erro + 1
  Object.assign(s, { tested: true, miss: -1, phase: 0, focus: -1, at: 0 })
  animate(
    (vez) => {
      const i = vez >> 1
      if (vez % 2) s.at = i + 1
      else if (i !== erro) {
        s.phase = i + 1
        soundEffect(['bell', 'knock', 'foot', 'knock'][i])
      }
    },
    2 * quantos - 1,
    () => {
      s.at = -1
      if (erro < 0) return win()
      s.miss = erro
      persist()
      fail(porque())
    },
    470,
    470,
  )
}
/** Carimbar, mostrar o sinal ou enviar: depende de onde a criança está. */
function check() {
  const t = tipo()
  if (t === 'order' || t === 'fix') return testarPlano()
  if (t === 'gesture' || t === 'draw') {
    const sinal = t === 'draw' ? 'drawing' : 'gesture'
    data[sinal] = s[sinal]
    if (s[sinal] === 'clap') soundEffect('clap')
    return win()
  }
  if (comTinta()) {
    s.printed = true
    soundEffect('foot')
    persist()
    return seguir()
  }
  if (s.card === (t === 'voice' ? 'ball' : 'kite')) return win()
  const errada = s.card
  Object.assign(s, { card: '', printed: false })
  persist()
  errar(errada)
}

// ── As jogadas. `true` diz que a resposta já saiu ──
function errar(k, texto = ENGANOS[tipo()]?.[k] ?? row()[4]) {
  s.picked = ''
  fail(texto, 'pick:' + k)
  return true
}
function acertar() {
  win()
  return true
}
function move(k, a) {
  Object.assign(s, parado())
  const cuidou =
    k === 'go' ? partir() : k === 'undo' ? tirar(a) : k === 'slot' ? inverter(a) : pegar(a)
  if (!cuidou) say = recado()
  return cuidou
}
function tirar(n) {
  s.picks[n] = null
  Object.assign(s, { miss: -1, phase: 0 })
  return false
}
/** O primeiro toque pega o passo; o segundo troca os dois de lugar. */
function inverter(n) {
  const antes = s.focus
  s.focus = antes < 0 ? n : -1
  if (antes >= 0 && antes !== n) {
    ;[s.picks[antes], s.picks[n]] = [s.picks[n], s.picks[antes]]
    Object.assign(s, { miss: -1, phase: 0 })
  }
  return false
}
function pegar(k) {
  const t = tipo()
  if (s.used.includes(k)) {
    tell(t === 'lock' ? recado() : row()[4])
    return true
  }
  s.picked = k
  switch (t) {
    case 'bridge':
    case 'repair':
      if (k === 'wait') return baixar()
      if (k === 'sand') {
        Object.assign(s, { path: 'sand', miss: -1 })
        return andar('sand', win)
      }
      return s.down && k !== 'swim' ? andar('bridge', win) : errar(k)
    case 'compare':
    case 'gates':
      return andar(k, () => {
        if (s.used.length === 2) return win()
        chime(true)
        seguir()
      })
    case 'weather':
      if (k !== 'hat') return errar(k)
      s.eq = k
      return acertar()
    case 'rain':
      if (s.eq) return k === 'sun' ? errar(k, cues.wet) : andar('flower', win)
      if (k !== 'umbrella') return errar(k)
      s.eq = k
      return false
    case 'visit':
      if (k !== PASSOS[s.phase]) return errar(k, [row()[4], cues.waiting, cues.retryOpen][s.phase])
      soundEffect(['bell', 'knock', 'foot'][s.phase++])
      return s.phase === 3 && acertar()
    case 'order':
      s.picks[s.picks.indexOf(null)] = k
      return false
    case 'gesture':
      s.gesture = k
      if (k === 'clap') soundEffect('clap')
      return false
    case 'draw':
      s.drawing = k
      return false
    case 'decode':
      if (s.read) return k === 'exit' ? acertar() : errar(k, cues.leave)
      if (k !== s.drawing) return errar(k)
      s.read = true
      return false
    case 'safe':
      return k === 'picture' ? acertar() : errar(k)
    case 'lock':
      if (k === 'picture' || k === 'ball') return errar(k)
      s.used.push(k)
      soundEffect('knock')
      return s.used.length === 2 && acertar()
    case 'ask':
      if (k === 'adult') return acertar()
      if (k !== 'stop') return errar(k)
      s.halt = true
      return false
  }
  if (t === 'choose' && !s.mode) {
    if (k === 'voice') return errar(k)
    s.mode = k
    return false
  }
  Object.assign(s, { card: k, printed: false })
  return false
}
/** Vai para a conta o que a criança fez. */
function answer(game, round, v) {
  switch (games[game].rounds[round].kind) {
    case 'bridge':
      return v.down && v.arrived ? 'wait-cross' : 'cross'
    case 'compare':
      return [...v.used, 'flag']
    case 'repair':
      return v.started && v.arrived && (v.path === 'sand' || v.down) ? 'safe' : 'cross'
    case 'weather':
      return v.eq
    case 'rain':
      return v.eq + '-' + v.picked
    case 'gates':
      return [...v.used, 'bia']
    case 'visit':
      return PASSOS.slice(0, v.phase)
    case 'order':
    case 'fix':
      return v.picks
    // O primeiro sinal é o escolhido e o outro fica de reserva.
    case 'gesture':
      return [v.gesture, v.gesture === 'hand' ? 'clap' : 'hand', 'show']
    case 'draw':
      return [v.drawing, v.drawing === 'star' ? 'leaf' : 'star', 'print']
    case 'decode':
      return v.read && v.picked === 'exit' ? 'match-exit' : 'stay'
    case 'stamp':
    case 'voice':
      return v.card
    case 'choose':
      return v.mode + '-' + v.card
    case 'lock':
      return [...v.used, 'lock']
    default:
      return v.picked
  }
}

// ── O que este nível tem de seu na tela comum ──
Object.assign(nivel, {
  acao() {
    const t = tipo()
    if (t === 'repair' && !s.started) return { nome: label.go, icone: 'play', comando: 'go' }
    if (t === 'order' || t === 'fix') return { nome: cues.check, icone: 'play' }
    if (t === 'gesture' && s.gesture) return { nome: cues.showGesture, icone: 'hand' }
    if ((t === 'draw' && s.drawing) || comTinta()) return { nome: cues.tapBoard, icone: 'hand' }
    return s.card ? { nome: cues.send, icone: 'send' } : null
  },
  pergunta: perguntas,
  testando: () => perguntas().at(-1),
  dica,
  acerto: () => (tipo() === 'voice' && !initial.narracao ? cues.silentWin : row()[3]),
  // Neste nível a voz diz as figuras assim que a rodada abre.
  decidir: () => true,
  tocou: () => (tipo() === 'voice' && s.card ? cues[s.card] : ''),
  leitura: () => tipo() === 'voice' && s.card && cues[s.card],
  aoAbrir() {
    Object.assign(s, parado())
    s.path = s.down ? 'wait' : ''
    s.arrived = (id === 0 || id === 1) && s.used.length > 0
    if (say === row()[1]) say = recado()
  },
  comando(k, a) {
    if (k !== 'cena' || id < 0 || fim || s.won) return false
    act(a === 'check' ? a : 'pick:' + a)
    return true
  },
  foco(antes) {
    if (root.querySelector('[data-go="' + antes + '"]:enabled')) return null
    return tipo() === 'order' && ready() ? '.main' : '.opcoes button:enabled'
  },
  demos: [
    {
      pecas: ['sand'],
      cenas: [
        () => canvas(river({}, 'compare')),
        () => canvas(river({ used: ['sand'], arrived: true }, 'compare')),
      ],
      passos: [[0, 'Toque em uma figura e veja aonde ela leva!', 1]],
    },
    {
      pecas: ['flower'],
      cenas: [
        () => canvas(garden({}, 'gates')),
        () => canvas(garden({ used: ['flower'], arrived: true }, 'gates')),
      ],
      passos: [[0, 'Toque em uma figura e veja o que acontece!', 1]],
    },
    {
      pecas: ['enter'],
      cenas: [
        () => canvas(doorway({ phase: 0 })),
        () => canvas(house(false, false) + sign(403, 212, 'bell', 0.79) + walker(240, 317)),
      ],
      passos: [[0, 'Toque em uma figura e veja se ela funciona!', 1]],
    },
    {
      pecas: ['clap'],
      cenas: [
        () => canvas(signals({}, 'gesture')),
        () => canvas(signals({ gesture: 'clap' }, 'gesture')),
      ],
      passos: [[0, 'Toque em um sinal. Ele aparece para a Debinha!', 1]],
    },
    {
      pecas: ['star'],
      cenas: [
        () => canvas(tablet({}, 'stamp')),
        () => canvas(tablet({ card: 'star', printed: true }, 'stamp')),
      ],
      passos: [[0, 'Toque no desenho. Ele aparece na tela!', 1]],
    },
    {
      pecas: ['star'],
      cenas: [() => canvas(secret({}, 'lock')), () => canvas(secret({ used: ['star'] }, 'lock'))],
      passos: [[0, 'Toque em uma figura. Ela vai para o cofre!', 1]],
    },
  ],
})

comecar()
