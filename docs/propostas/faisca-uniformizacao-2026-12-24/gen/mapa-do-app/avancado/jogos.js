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
                  beacon(110, -53, 0.44) + g(127, -112, 0.28, symbol('flag')),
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
    g(217, 156, 0.64, symbol('bridge')) +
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
    g(1034, 164, 0.52, symbol('kite')) +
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
function tile(k) {
  return frame(symbol(k), 'tile')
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
const canvas = (body, name = '') => svg('0 0 600 360', body, 'painting ' + name)
icons.bridge =
  '<path d="M2 8v12M22 8v12M2 15h20M2 9q10 8 20 0M7 12v3M17 12v3M4 20q2 -2 4 0t4 0t4 0t4 0"/>'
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
  const on = s.correct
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
  const k = s.card || (s.correct ? 'kite' : '')
  b += g(56, 69, 0.54, symbol(t === 'voice' || s.mode === 'voice' ? 'voice' : 'stamp'))
  if (k && t !== 'voice' && !s.printed && !s.correct && s.card && s.r !== undefined)
    b += inkSpot(119, 92, 151, 153)
  else if (k) b += g(116, 90, 1.58, '<g class="inkDrop">' + symbol(k) + '</g>')
  else
    b += rect(127, 106, 127, 127, 18, 'none').replace(
      '<rect',
      '<rect stroke="#98b1cf" stroke-width="5" stroke-dasharray="10 8"',
    )
  if (muted && !s.correct)
    b +=
      ball(477, 73, 47, white) +
      path('M446 65H459L474 51V95L459 81H446Z', navy) +
      line('M484 61L505 83M505 61L484 83', red, 7)
  if (s.correct) b += sign(469, 247, k, 0.94)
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
      (s.correct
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
      (s.correct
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
function picture(i, s = {}, t) {
  return [river, garden, doorway, signals, tablet, secret][i](s, t)
}
function poster(i) {
  return canvas(
    picture(
      i,
      [{}, {}, { phase: 1 }, { gesture: 'hand' }, { card: 'kite' }, { used: ['address', 'name'] }][
        i
      ],
      ['bridge', 'rain', 'visit', 'gesture', 'stamp', 'lock'][i],
    ),
  )
}

// Os sinais confirmados acompanham a tentativa. O rascunho só guarda passos ainda em edição.
data.gesture = initial.signs?.gesture
data.drawing = initial.signs?.drawing
function answer() {
  const s = state
  switch (kind()) {
    case 'bridge':
      return s.down && s.arrived ? 'wait-cross' : 'cross'
    case 'compare':
      return [...s.used, 'flag']
    case 'repair':
      return s.started && s.arrived && (s.path === 'sand' || s.down) ? 'safe' : 'cross'
    case 'weather':
      return s.eq
    case 'rain':
      return [s.eq, s.selected].join('-')
    case 'gates':
      return [...s.used, 'bia']
    case 'visit':
    case 'order':
    case 'fix':
      return s.picks
    // O primeiro sinal é o escolhido e o outro fica de reserva.
    case 'gesture':
      return [s.gesture, s.gesture === 'hand' ? 'clap' : 'hand', 'show']
    case 'draw':
      return [s.drawing, s.drawing === 'star' ? 'leaf' : 'star', 'print']
    case 'decode':
      return s.read && s.selected === 'exit' ? 'match-exit' : 'stay'
    case 'stamp':
    case 'voice':
      return s.card
    case 'choose':
      return s.mode + '-' + s.card
    case 'lock':
      return [...s.used, 'lock']
    default:
      return s.selected
  }
}
