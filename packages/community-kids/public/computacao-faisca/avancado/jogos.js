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
function map() {
  pending = null
  seq++
  busy = false
  stopVoice()
  view = 'map'
  theme(2)
  const next = current(),
    target = next < 0 ? 0 : next
  say = next < 0 ? allDone : data.stars[target] || data.drafts[target] ? cues.welcome : mapVoice
  root.className = 'world'
  const pos = [
    [148, 344],
    [330, 384],
    [507, 190],
    [678, 166],
    [864, 363],
    [1062, 328],
  ]
  const buttons = games
    .map((a, i) => {
      const n = data.stars[i],
        here = next === i
      return `<li class="spot ${here ? 'here' : ''}" style="--x:${pos[i][0] / 12}%;--y:${pos[i][1] / 6}%;--mx:${(i % 2 === 0 ? 103 : 257) / 3.6}%;--my:${(126 + Math.floor(i / 2) * 224) / 7.1}%;--col:${themes[a.c][0]};--dk:${themes[a.c][1]}">${btn('open:' + i, 'Parada ' + (i + 1) + ': ' + a.t + ', ' + n + ' de 3 estrelas', `<span class="circle">${icon(a.icon)}${here ? zappy('happy') : ''}<b>${i + 1}</b></span>${stars(n)}<span class="spotName">${a.t}</span>`, 'node', here ? 'aria-current="step"' : '')}</li>`
    })
    .join('')
  root.innerHTML = `<header>${back()}<h1 class="subject"><i>${logo()}</i>Computação</h1><div class="badge">Faísca <span>•</span> Avançado</div><div class="space"></div><div class="btn score" aria-label="${total()} de 18 estrelas">${star(true)} ${total()} <small>/ 18</small></div>${sound()}</header>
 <div class="worldbody"><section class="ocean" aria-label="Mapa da biblioteca de Computação">${seaArt(false).replace('class="art"', 'class="art wide"')}${seaArt(true).replace('class="art"', 'class="art narrow" preserveAspectRatio="none"')}
 <div class="invitation">${next < 0 ? zappy('celebrating') : ''}${btn('open:' + target, next < 0 ? 'Jogar de novo' : 'Ir para ' + games[target].t, '<span><small>' + (next < 0 ? 'Todas as estrelas!' : data.stars[target] || data.drafts[target] ? 'Continuar' : total() ? 'Próxima parada' : 'Vamos brincar?') + '</small>' + (next < 0 ? 'Jogar de novo' : games[target].t) + '</span>' + icon('arrow-right'), 'islandPlay')}</div>
 <ol>${buttons}</ol>${names.map((t, i) => `<span class="floatName" style="--c:${themes[i][0]};--j:${i}">${t}</span>`).join('')}
 </section></div>
 <footer class="legend">${names
   .concat('Desafio final')
   .map((n, i) => `<span style="background:${themes[i][0]}">${n}</span>`)
   .join('')}</footer>`
  window.scrollTo(0, 0)
}
function openInfo() {
  stopVoice()
  const a = game()
  const about = `<h2>Para o adulto</h2><p class="meta">${a.t} · BNCC ${a.code}</p><h3>O que a criança pratica</h3><p>${a.goal}</p><h3>Como brincar junto</h3><p>${a.adult}</p><h3>O que observar</h3><p>${a.see}</p><p>Você pode tocar nas figuras por ela. Deixe que ela decida, apontando, falando ou fazendo gestos.</p><p class="meta">${storage ? 'As estrelas ficam na conta. Os passos em andamento ficam neste navegador.' : 'As estrelas ficam na conta. Os passos em andamento ficam só nesta sessão.'} Elas indicam as rodadas concluídas. Observe também se a criança consegue repetir a ideia em outra situação.</p>`
  modal.innerHTML = btn('close', 'Fechar', icon('x'), 'btn close') + about
  modal.setAttribute('aria-labelledby', 'dialog-title')
  modal.querySelector('h2').id = 'dialog-title'
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
  modal.querySelector('.close').focus()
}
function finish() {
  stopVoice()
  seq++
  view = 'finish'
  const i = data.stars.findIndex((v, n) => v < 3 && n > id),
    next = i < 0 ? data.stars.findIndex((v) => v < 3) : i
  say = next === -1 ? allDone : cues.done
  root.innerHTML = `${topBar(null)}<div class="panel finish">${stars(3)}${zappy('celebrating')}<h2>${next < 0 ? 'Todas as estrelas!' : 'Você fez o jogo todo!'}</h2><p>${next < 0 ? '18 estrelas na sua trilha!' : 'Três rodadas, três estrelas.'}</p>${next !== -1 ? btn('open:' + next, 'Próxima parada: ' + games[next].t, `<span><small>Próxima parada · ${next + 1}</small>${games[next].t}</span>${icon('arrow-right')}`, 'btn primary big') : ''}<div>${btn('map', 'Voltar ao mapa', icon('map') + 'Voltar ao mapa', 'btn')}${btn('replay', 'Jogar de novo', icon('rotate-ccw') + 'Jogar de novo', 'btn')}</div></div>`
  if (auto) speak(say, ...(next === -1 ? [] : ['Próxima parada', games[next].t]))
  window.scrollTo(0, 0)
}
const kind = () => row()[0],
  // O último plano do sino tem mais um passo: fechar a porta.
  plano = () => ['bell', 'wait', 'enter', ...(kind() === 'fix' ? ['close'] : [])],
  trocado = ['bell', 'enter', 'wait', 'close']
// O recado de cada engano. O engano mais comum da rodada fica na linha dela, no roteiro.
const enganos = {
  bridge: { swim: cues.deep },
  weather: { gloves: cues.gloves },
  rain: { boots: cues.bootsRain },
  stamp: { star: cues.notStar },
  voice: { star: cues.voiceStar },
  choose: { ball: cues.notBall, star: cues.notStar },
  safe: { address: cues.showsHome },
  lock: { ball: cues.toy },
}
const engano = (k) => enganos[kind()]?.[k] ?? row()[4]
const resultLine = () => (kind() === 'voice' && !initial.narracao ? cues.silentWin : row()[3])
const failedStep = (s = state) => {
  if (s.miss === 0) return s.picks[0] === 'enter' ? cues.tooSoon : cues.noRing
  if (s.miss === 1) return s.picks[1] === 'bell' ? cues.doubleBell : cues.fixDoor
  return s.picks[2] === 'close' ? cues.stillOut : cues.goInside
}
const hasInk = () => ['stamp', 'choose'].includes(kind()) && state.card && !state.printed
const needsDemo = () =>
  (kind() === 'gesture' && state.gesture) || (kind() === 'draw' && state.drawing) || hasInk()

function start(resume = false) {
  pending = null
  stopVoice()
  seq++
  view = 'game'
  busy = false
  tone = ''
  const t = kind()
  state = {
    r,
    used: [],
    picks: t === 'fix' ? [...trocado] : [],
    phase: 0,
    focus: -1,
    at: -1,
    miss: -1,
    gesture: data.gesture || 'hand',
    drawing: data.drawing || 'star',
  }
  if (t === 'gesture') state.gesture = ''
  if (t === 'draw') state.drawing = ''
  if (data.stars[id] < 3) {
    data.last = id
    const d = data.drafts[id]
    state.helped = !!(d?.r === r && d.helped)
    if (resume && d && d.r === r && Array.isArray(d.used) && Array.isArray(d.picks)) {
      const safe = (k) => typeof k === 'string' && Object.hasOwn(label, k)
      state.used = d.used.filter(safe)
      state.picks = d.picks.filter((k) => plano().includes(k)).slice(0, plano().length)
      for (const key of ['started', 'down', 'halt', 'read', 'tested', 'arrived', 'printed'])
        state[key] = !!d[key]
      for (const key of ['eq', 'mode', 'card', 'path']) if (safe(d[key])) state[key] = d[key]
      if (t === 'gesture' && ['hand', 'clap'].includes(d.gesture)) state.gesture = d.gesture
      if (t === 'draw' && ['star', 'leaf'].includes(d.drawing)) state.drawing = d.drawing
      if (t === 'fix' && state.picks.length !== 4) state.picks = [...trocado]
      if (t === 'order' && state.picks.length < 3) state.tested = false
      if (t === 'visit' && [1, 2].includes(d.phase)) state.picks = plano().slice(0, d.phase)
      if ([1, 2].includes(d.phase)) state.phase = d.phase
      if ([0, 1, 2, 3].includes(d.miss)) state.miss = d.miss
    }
    save()
  }
  say = instruction()
  render()
  window.scrollTo(0, 0)
  if (auto) narrate()
}
function instruction() {
  const s = state,
    t = kind()
  if (s.down) return t === 'repair' ? cues.wait : cues.down
  if (t === 'repair' && s.started) return cues.walkAgain
  if (t === 'compare' && s.used.length)
    return s.used.includes('bridge') ? cues.otherSand : cues.otherBridge
  if (t === 'gates' && s.used.length)
    return s.used.includes('sun') ? cues.otherFlower : cues.otherSun
  if (t === 'rain' && s.eq) return cues.dry
  if (t === 'visit' && s.phase) return s.phase === 1 ? cues.ring : cues.opened
  if (t === 'order' && s.focus >= 0) return cues.change
  if (t === 'fix' && s.focus >= 0) return cues.swap
  if (t === 'order' || t === 'fix') {
    if (s.miss >= 0) return failedStep()
    if (s.tested) return cues.try
    if (t === 'order' && s.picks.length) return s.picks.length === 3 ? cues.ready : cues.more
  }
  if (t === 'decode' && s.read) return cues.read
  if (t === 'gesture' && s.gesture) return cues.readySign
  if (t === 'draw' && s.drawing) return cues.readyDraw
  if (hasInk()) return cues.stampHere
  if (s.card) return t === 'voice' ? cues.sendVoice : cues.sendDrawing
  if (s.mode === 'stamp') return cues.paint
  if (t === 'lock' && s.used.length)
    return s.used.includes('address') ? cues.lockName : cues.lockHome
  if (t === 'ask' && s.halt) return cues.askHelp
  if (t === 'voice' && !initial.narracao) return cues.silentVoice
  return row()[1]
}
/** As perguntas da rodada: a segunda aparece junto da primeira. */
function ask() {
  const t = kind(),
    s = state,
    q = t === 'voice' && !initial.narracao ? cues.silentVoice : row()[1]
  const depois =
    t === 'rain' && s.eq
      ? cues.dry
      : t === 'decode' && s.read
        ? cues.read
        : t === 'choose' && s.mode
          ? cues.paint
          : t === 'repair' && s.started
            ? cues.walkAgain
            : ''
  return depois ? [fala.feita(q), depois] : [q]
}
/** A pergunta, as alternativas e o recado. */
function narrate() {
  if (state.correct) return speak(...fala.ler(ask(), say))
  const nomes = [...root.querySelectorAll('.opt:enabled,.doit:enabled')].map((el) =>
    el.getAttribute('aria-label'),
  )
  speak(...fala.ler(ask(), kind() === 'voice' && cues[state.card], nomes, say))
}
// "Veja como joga" de cada parada.
const pecaDaDemo = (k) =>
  '<div class="pickable opt">' + tile(k) + '<span>' + label[k] + '</span></div>'
const demos = [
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
    cenas: [() => canvas(tablet({}, 'stamp')), () => canvas(tablet({ card: 'star' }, 'stamp'))],
    passos: [[0, 'Toque no desenho. Ele aparece na tela!', 1]],
  },
  {
    pecas: ['star'],
    cenas: [() => canvas(secret({}, 'lock')), () => canvas(secret({ used: ['star'] }, 'lock'))],
    passos: [[0, 'Toque em uma figura. Ela vai para o cofre!', 1]],
  },
]
function opt(k) {
  const done = state.used.includes(k)
  return btn(
    'pick:' + k,
    label[k],
    tile(k) + '<span>' + label[k] + '</span>' + (done ? '<i>' + icon('check') + '</i>' : ''),
    'pickable opt ' +
      (done ? 'did ' : '') +
      (state.bad === k ? 'oops ' : '') +
      (state.card === k ||
      (kind() === 'gesture' && state.gesture === k) ||
      (kind() === 'draw' && state.drawing === k)
        ? 'chosen'
        : ''),
    done ? 'disabled' : '',
  )
}
const deck = (...ks) => '<div class="variants">' + ks.map(opt).join('') + '</div>'
const doIt = (k, ic = 'play', action = 'run') => btn(action, k, icon(ic) + k, 'btn primary doit')
function strip(values, edit = false) {
  return (
    '<div class="stepsA">' +
    values
      .map((k, i) => {
        const crossed = kind() === 'repair' && k === 'wait' && state.correct
        const finished =
          kind() === 'repair' ? state.correct || (state.started && i === 0) : state.phase > i
        const stamp =
          state.at === i ? 'play' : finished ? 'check' : state.miss === i ? 'rotate-ccw' : ''
        const content =
          (crossed
            ? '<span class="crossed">' + tile('wait') + tile('bridge') + '</span>'
            : k
              ? tile(k)
              : '<b>' + (i + 1) + '</b>') +
          (stamp ? '<i class="st-' + stamp + '">' + icon(stamp) + '</i>' : '')
        const cl =
          'stepA ' +
          (state.focus === i ? 'chosen ' : '') +
          (state.miss === i ? 'oops ' : '') +
          (state.at === i ? 'chosen' : '')
        return (
          (i ? icon('chevron-right') : '') +
          (edit && k
            ? btn(
                'slot:' + i,
                i + 1 + '. ' + label[k] + (state.miss === i ? ', rever este passo' : ''),
                content,
                cl,
                'aria-pressed="' + (state.focus === i) + '"',
              )
            : '<div class="' +
              cl +
              '" role="img" aria-label="' +
              (label[k] || 'Passo ' + (i + 1)) +
              '">' +
              content +
              '</div>')
        )
      })
      .join('') +
    '</div>'
  )
}
function controls() {
  const s = state,
    t = kind()
  switch (t) {
    case 'bridge':
      return s.down ? deck('cross') : deck('cross', 'wait', 'swim')
    case 'compare':
      return deck('bridge', 'sand')
    case 'repair':
      return (
        strip(['go', s.path || 'bridge', 'flag']) +
        (s.correct
          ? ''
          : !s.started
            ? doIt(label.go)
            : s.down
              ? deck('cross')
              : deck('wait', 'cross', 'sand'))
      )
    case 'weather':
      return deck('boots', 'hat', 'gloves')
    case 'rain':
      return s.eq ? deck('sun', 'flower') : deck('boots', 'umbrella', 'hat')
    case 'gates':
      return deck('flower', 'sun')
    case 'visit':
      return s.correct ? strip(plano()) : deck('enter', 'bell', 'wait')
    case 'order':
      return s.correct
        ? strip(plano())
        : strip(
            [0, 1, 2].map((i) => s.picks[i]),
            true,
          ) +
            (s.picks.length < 3 || s.focus >= 0 ? deck('enter', 'wait', 'bell') : doIt(cues.check))
    case 'fix':
      return s.correct
        ? strip(plano())
        : strip(s.picks, s.tested) + (s.focus < 0 ? doIt(cues.check) : '')
    case 'gesture':
      return deck('clap', 'hand') + (s.gesture ? doIt(cues.showGesture, 'hand', 'demo') : '')
    case 'draw':
      return (
        (s.drawing ? '' : strip([s.gesture, 'exit'])) +
        deck('star', 'leaf') +
        (s.drawing ? doIt(cues.tapBoard, 'hand', 'demo') : '')
      )
    case 'decode':
      return (
        '<div class="codeA" role="img" aria-label="' +
        label[s.gesture] +
        ' ou ' +
        label[s.drawing] +
        ' quer dizer sair">' +
        tile(s.gesture) +
        tile(s.drawing) +
        icon('arrow-right') +
        tile('exit') +
        '</div>' +
        (s.correct ? '' : s.read ? deck('stay', 'exit', 'wait') : deck('leaf', 'sun', 'star'))
      )
    case 'stamp':
    case 'voice':
    case 'choose':
      if (t === 'choose' && !s.mode) return deck('voice', 'stamp')
      return (
        (t === 'voice'
          ? '<div class="soundA">' +
            (initial.narracao ? icon('volume-2') + ' Ouça e escolha' : 'Escolha o convite') +
            '</div>'
          : '') +
        deck(...(t === 'voice' ? ['kite', 'star', 'ball'] : ['ball', 'kite', 'star'])) +
        (s.card
          ? hasInk()
            ? doIt(cues.tapBoard, 'hand', 'demo')
            : doIt(cues.send, 'send', 'post')
          : '')
      )
    case 'safe':
      return deck('name', 'picture', 'address')
    case 'lock':
      return deck('address', 'picture', 'ball', 'name')
    case 'ask':
      return s.halt
        ? deck('adult')
        : '<div class="questionA">' +
            tile('address') +
            'Pedido de endereço</div>' +
            deck('send', 'stop', 'adult')
  }
}
function onScene() {
  const t = kind(),
    s = state
  if (s.correct || busy) return ''
  const hit = (k, x, y, w, h, a = 'pick:' + k) =>
    btn(
      a,
      label[k] || k,
      '',
      'hotA',
      'tabindex="-1" aria-hidden="true" style="left:' +
        x / 6 +
        '%;top:' +
        y / 3.6 +
        '%;width:' +
        w / 6 +
        '%;height:' +
        h / 3.6 +
        '%"',
    ).replace('data-go=', 'data-scene=')
  if (t === 'bridge' || t === 'compare' || (t === 'repair' && s.down))
    return (
      (s.used.includes('bridge')
        ? ''
        : hit(t === 'compare' ? 'bridge' : 'cross', 180, 99, 248, 132)) +
      (t === 'compare' && !s.used.includes('sand') ? hit('sand', 108, 239, 380, 113) : '')
    )
  if (t === 'repair' && s.started) return hit('sand', 106, 239, 380, 113)
  if (t === 'gates' || (t === 'rain' && s.eq))
    return (
      (s.used.includes('sun') ? '' : hit('sun', 36, 51, 181, 196)) +
      (s.used.includes('flower') ? '' : hit('flower', 379, 51, 181, 196))
    )
  if (t === 'visit') return hit('bell', 334, 151, 140, 144) + hit('enter', 149, 128, 162, 178)
  if (t === 'gesture' && s.gesture) return hit(cues.showGesture, 258, 58, 292, 282, 'demo')
  if (t === 'draw' && s.drawing) return hit(cues.tapBoard, 254, 74, 162, 172, 'demo')
  if (hasInk()) return hit(cues.tapBoard, 34, 56, 316, 224, 'demo')
  return ''
}
function stageContent() {
  const s = state,
    t = kind()
  const keep = ['order', 'fix', 'repair', 'compare', 'gates', 'decode', 'visit'].includes(t)
  const ctrl = s.correct && !keep ? '' : controls()
  const alt = [
    ((t === 'bridge' && !s.down) || (t === 'repair' && s.started && !s.down)
      ? 'Ponte levantada.'
      : 'Ponte baixa.') + (s.arrived ? ' Chegou à bandeira.' : ''),
    t === 'rain' ? 'Chuva. Poça no caminho do sol.' : 'Sol e caminhos secos.',
    s.phase === 2 || s.phase === 3 ? 'Porta aberta.' : 'Porta fechada.',
    s.correct
      ? 'Debinha na saída.'
      : s.read
        ? label[s.drawing]
        : label[s.gesture] || 'Debinha perto da saída.',
    t === 'choose' ? 'Som desligado.' : 'Tela para o recado.',
    t === 'ask' ? 'Mensagem de uma pessoa desconhecida.' : 'Cuidado com seus dados.',
  ][id]
  return (
    '<div class="activity voyage v-' +
    t +
    ' ' +
    (needsDemo() ? 'waitingA ' : '') +
    (ctrl ? '' : 'solo') +
    '"><div class="illustration"><div role="img" aria-label="' +
    alt +
    '">' +
    canvas(picture(id, s, t)) +
    '</div>' +
    onScene() +
    '</div>' +
    (ctrl ? '<div class="control">' + ctrl + '</div>' : '') +
    '</div>'
  )
}
function render() {
  const right = state.correct
  if (!busy && !pending && !right && data.stars[id] < 3 && state.changed) {
    data.drafts[id] = { ...state, focus: -1, at: -1, bad: '', motion: '' }
    save()
  }
  root.innerHTML = `${topBar(r + (right ? 1 : 0))}
 <div class="prompt">${btn('repeat', right ? 'Ouvir o resultado' : 'Ouvir a pergunta de novo', zappy(right ? 'celebrating' : tone === 'error' ? 'thinking' : 'speaking'), 'mascot')}${balao()}</div>
 <section aria-label="Rodada ${r + 1} de 3" class="panel playground ${tone === 'tip' ? 'hintA' : ''} ${right ? 'win' : ''}"><div class="inner" ${busy || right ? 'inert' : ''}>${stageContent()}</div>${right ? '<div class="earned">' + star(true) + '</div>' : ''}</section>
 <footer class="actions">${right ? btn('next', r === 2 ? 'Ver as estrelas' : 'Próxima rodada', (r === 2 ? 'Ver as estrelas' : 'Próxima rodada') + icon('arrow-right'), 'btn primary big') : btn('hint', 'Dica', icon('lightbulb') + '<span>Dica</span>', 'btn sunny') + btn('restart', 'Recomeçar', icon('rotate-ccw') + '<span>Recomeçar</span>', 'btn rose')}</footer>`
  if (saving || pending) {
    root.querySelector('.inner').inert = true
    root.querySelector('header .back').disabled = saving
    root.querySelector('footer').innerHTML = saving
      ? '<span role="status">Guardando sua estrela…</span>'
      : btn(
          'retry',
          'Tentar salvar de novo',
          icon('rotate-ccw') + 'Tentar salvar de novo',
          'btn primary',
        )
    if (!saving && keyboard) root.querySelector('[data-go="retry"]').focus()
    return
  }
  if (busy)
    root.querySelectorAll('.actions button,.adult,.listen,.mascot').forEach((b) => {
      b.disabled = true
    })
  if (keyboard && !busy && !modal.open) {
    const next = right
      ? '.actions [data-go="next"]'
      : state.focus >= 0 && kind() === 'order'
        ? '.opt'
        : state.miss >= 0 && ['fix', 'order'].includes(kind())
          ? '.stepA.oops'
          : root.querySelector('.control .doit')
            ? '.control .doit'
            : '.control .opt:not(:disabled),.control button.stepA:not(.chosen)'
    root.querySelector(next)?.focus({ preventScroll: true })
  }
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

const goOn = () => tell(instruction())
const motionOK = () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches
function tip() {
  const s = state,
    t = kind()
  if (s.halt) return cues.helpOnly
  if (t === 'ask') return cues.stopNow
  if (t === 'rain' && s.eq) return cues.checkSun
  if (t === 'visit' && s.phase) return s.phase === 1 ? cues.waiting : cues.retryOpen
  if (t === 'bridge' && !s.down) return cues.firstCross
  if (s.down || s.used.length) return instruction()
  if (t === 'repair' && s.started) return cues.bridgeHint
  if (t === 'fix' && !s.tested) return cues.openFirst
  if (t === 'fix' && s.focus >= 0) return cues.swap
  if (t === 'order' && s.focus >= 0) return row()[2]
  if (t === 'order' && s.picks.length === 3 && s.miss < 0) return cues.playPlan
  if (t === 'gesture' && s.gesture) return cues.gestureTip
  if ((t === 'draw' && s.drawing) || hasInk()) return cues.stampTip
  if (t === 'decode') return s.read ? cues.leg : cues.legHint
  if (t === 'choose' && s.mode) return s.card ? cues.swapDraw : cues.paintTip
  if (t === 'voice' && !initial.narracao) return cues.silentTip
  if (t === 'voice' && s.card) return cues.voiceTip
  if (t === 'stamp' && s.printed) return cues.swapDraw
  return row()[2]
}
async function travel(k) {
  const n = seq,
    s = state
  s.motion = motionOK() ? k : ''
  s.arrived = false
  busy = true
  tone = ''
  render()
  soundEffect('foot')
  await wait(motionOK() ? 1130 : 160)
  if (seq !== n) return
  busy = false
  s.motion = ''
  if (k === 'walk') {
    s.started = true
    s.miss = 1
    if (motionOK()) {
      busy = true
      s.raising = true
      render()
      await wait(470)
      if (n !== seq) return
      s.raising = false
      busy = false
    }
    return goOn()
  }
  s.arrived = true
  if (kind() === 'compare' || kind() === 'gates') {
    s.used.push(k)
    if (s.used.length < 2) {
      chime(true)
      return goOn()
    }
  }
  return success()
}
async function lower() {
  const n = seq
  busy = true
  state.lowering = motionOK()
  render()
  soundEffect('foot')
  await wait(520)
  if (n !== seq) return
  state.lowering = false
  state.down = true
  state.miss = -1
  busy = false
  goOn()
}
async function testOrder() {
  const s = state,
    n = seq
  s.miss = -1
  s.phase = 0
  busy = true
  s.tested = true
  tone = ''
  for (let i = 0; i < plano().length; i++) {
    s.at = i
    render()
    await wait(450)
    if (n !== seq) return
    if (s.picks[i] !== plano()[i]) {
      s.miss = i
      s.at = -1
      return fail(failedStep())
    }
    s.phase++
    soundEffect(['bell', 'knock', 'foot', 'knock'][i])
    render()
    await wait(490)
    if (n !== seq) return
  }
  s.at = -1
  return success()
}
function handle(action) {
  const [cmd, k] = action.split(':'),
    i = Number(k)
  if (cmd === 'listen') {
    if (busy) return
    if (document.querySelector('.voicing')) {
      auto = false
      stopVoice()
      return
    }
    auto = true
    if (view === 'intro') demonstrar([game().t, say], 'Vamos!')
    else if (view === 'map') speak(say, ...games.map((g) => g.t))
    else if (view === 'game') narrate()
    else speak(say)
    return
  }
  if (cmd === 'repeat' && pending) return speak(say)
  if (cmd === 'repeat') {
    auto = true
    if (!busy) narrate()
    return
  }
  stopVoice()
  if (saving) return
  if (cmd === 'exit') {
    port.postMessage({ type: 'exit' })
    return
  }
  if (cmd === 'retry' && pending) return submit()
  if (cmd === 'map') return map()
  if (pending) return
  if (cmd === 'open') return enter(i)
  if (cmd === 'close') {
    modal.close()
    return
  }
  if (cmd === 'adult') return openInfo()
  if (cmd === 'replay') {
    r = 0
    return start()
  }
  if (cmd === 'demo' && view === 'intro') return demonstrar([], 'Vamos!')
  if (cmd === 'play' || cmd === 'restart') {
    if (cmd === 'restart') {
      data.drafts[id] = { r, helped: !!state.helped }
      save()
    }
    return start(cmd === 'play')
  }
  if (busy) return
  if (cmd === 'next' && state.correct) {
    if (r === 2) return finish()
    r++
    return start()
  }
  if (view !== 'game' || state.correct) return
  const s = state,
    t = kind()
  if (cmd === 'hint') {
    s.changed = true
    s.helped = true
    return tell(tip(), 'tip')
  }
  s.bad = ''
  s.changed = true
  const wrong = (message = engano(k)) => {
    s.bad = k
    fail(message)
  }
  if (cmd === 'run') return t === 'repair' ? travel('walk') : testOrder()
  if (cmd === 'demo') {
    if (t === 'gesture' && s.gesture) {
      data.gesture = s.gesture
      if (s.gesture === 'clap') soundEffect('clap')
      return success()
    }
    if (t === 'draw' && s.drawing) {
      data.drawing = s.drawing
      return success()
    }
    if (hasInk()) {
      s.printed = true
      soundEffect('foot')
      return goOn()
    }
    return
  }
  if (cmd === 'slot') {
    if (t === 'fix') {
      if (!s.tested) return
      if (s.focus < 0) {
        s.focus = i
        return goOn()
      }
      if (s.focus !== i) {
        ;[s.picks[s.focus], s.picks[i]] = [s.picks[i], s.picks[s.focus]]
        s.miss = -1
        s.tested = true
        s.phase = 0
      }
      s.focus = -1
      return goOn()
    }
    s.focus = s.focus === i ? -1 : i
    return goOn()
  }
  if (cmd === 'post') {
    if (!s.card || hasInk()) return
    if (s.card !== (t === 'voice' ? 'ball' : 'kite')) {
      s.bad = s.card
      s.card = ''
      s.printed = false
      return fail(engano(s.bad))
    }
    return success()
  }
  if (cmd !== 'pick' || s.used.includes(k)) return
  s.selected = k
  switch (t) {
    case 'bridge':
    case 'repair':
      if (k === 'wait') {
        s.path = 'wait'
        return lower()
      }
      if (k === 'sand') {
        s.path = 'sand'
        s.miss = -1
        return travel('sand')
      }
      if (!s.down || k === 'swim') return wrong()
      return travel('bridge')
    case 'compare':
    case 'gates':
      return travel(k)
    case 'weather':
    case 'rain':
      if (s.eq) return k === 'sun' ? wrong(cues.wet) : travel(k)
      if (k !== (t === 'weather' ? 'hat' : 'umbrella')) return wrong()
      s.eq = k
      return t === 'weather' ? success() : goOn()
    case 'visit':
      if (k !== plano()[s.phase])
        return wrong(s.phase === 1 ? cues.waiting : s.phase === 2 ? cues.retryOpen : row()[4])
      s.picks.push(k)
      soundEffect(['bell', 'knock', 'foot'][s.phase++])
      return s.phase === 3 ? success() : goOn()
    case 'order':
      if (s.focus >= 0) s.picks[s.focus] = k
      else s.picks.push(k)
      s.miss = s.focus = -1
      s.phase = 0
      return goOn()
    case 'gesture':
      s.gesture = k
      if (k === 'clap') soundEffect('clap')
      return goOn()
    case 'draw':
      s.drawing = k
      return goOn()
    case 'decode':
      if (s.read) return k === 'exit' ? success() : wrong(cues.leave)
      if (k !== s.drawing) return wrong()
      s.read = true
      return goOn()
    case 'stamp':
    case 'voice':
    case 'choose':
      if (t === 'choose' && !s.mode) {
        if (k === 'voice') return wrong()
        s.mode = k
        return goOn()
      }
      s.printed = false
      s.card = k
      tell(instruction(), '', false)
      if (t === 'voice' && initial.narracao) speak(cues[k])
      else if (auto) speak(instruction())
      return
    case 'safe':
      return k === 'picture' ? success() : wrong()
    case 'lock':
      if (k === 'picture' || k === 'ball') return wrong()
      s.used.push(k)
      soundEffect('knock')
      return s.used.length === 2 ? success() : goOn()
    case 'ask':
      if (k === 'stop') {
        s.halt = true
        return goOn()
      }
      return k === 'adult' ? success() : wrong()
  }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-go],button[data-scene]')
  if (!b || b.disabled || b.closest('[inert]')) return
  keyboard = e.detail === 0
  const act = b.dataset.go || b.dataset.scene
  handle(act)
  if (!keyboard || modal.open || busy || ['adult', 'close', 'listen'].includes(act)) return
  const first =
    view === 'map'
      ? '.node[aria-current=step],.islandPlay'
      : view === 'finish'
        ? '.finish button'
        : view === 'intro'
          ? '[data-go="play"]'
          : null
  if (first)
    root
      .querySelector(view === 'map' && act === 'map' ? '.node[data-go="open:' + id + '"]' : first)
      ?.focus()
  else if (state.focus >= 0 && kind() === 'fix')
    root.querySelectorAll('.stepA')[state.focus]?.focus()
})
modal.addEventListener('click', (e) => {
  if (e.target === modal && e.target.getBoundingClientRect().top > e.clientY) modal.close()
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !saving && !modal.open && view !== 'map') {
    map()
    root.querySelector('.node[data-go="open:' + id + '"]')?.focus()
  }
})
map()
