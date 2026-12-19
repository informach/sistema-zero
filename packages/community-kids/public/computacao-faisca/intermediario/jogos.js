const icon = (k, cl = '') =>
  '<svg class="ic ' +
  cl +
  '" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">' +
  (icons[k] || '') +
  '</svg>'
icons.beacon =
  '<path d="M4 22h16M8 22 10 10h4l2 12M7 10h10M9 10V5l3-3 3 3v5M2 4l3 2m14 0 3-2M9 16l6 2"/>'
const star = (yes) => icon('star', yes ? 'gold' : 'empty')
const zappy = (s = 'happy') =>
  '<img class="zappy" alt="Zappy" draggable="false" src="' + images[s] + '">'
const svg = (v, stuff, cl = '') =>
  '<svg aria-hidden="true" viewBox="' +
  v +
  '" class="' +
  cl +
  '" xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round">' +
  stuff +
  '</svg>'
const g = (x, y, s, body, extra = '') =>
  '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')" ' + extra + '>' + body + '</g>'
const el = (x, y, w, h, c) =>
  '<ellipse cx="' + x + '" cy="' + y + '" rx="' + w + '" ry="' + h + '" fill="' + c + '"/>'
const ball = (x, y, r, c) => el(x, y, r, r, c)
const rect = (x, y, w, h, r, c) =>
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
  '"/>'
const path = (d, c, s = 'none', w = 0) =>
  '<path d="' + d + '" fill="' + c + '" stroke="' + s + '" stroke-width="' + w + '"/>'
const line = (d, s, w) => path(d, 'none', s, w)
const white = '#fff',
  ink = '#172845',
  blue = '#2764ed',
  yellow = '#ffc02e',
  red = '#f45858',
  navy = '#293d66'
function pine(x, y, s = 1, c = 0) {
  const b = ['#0c875e', '#009388', '#347dcc'][c],
    h = ['#58ce83', '#45c79b', '#58c6d9'][c]
  return g(
    x,
    y,
    s,
    el(0, 0, 22, 6, '#17365b20') +
      rect(-4, -24, 8, 24, 3, '#925b46') +
      path(
        'M0 -70 Q-4 -70 -9 -60 L-24 -23 Q-28 -13 -17 -12 L17 -12 Q28 -13 24 -23 L9 -60 Q4 -70 0 -70',
        b,
      ) +
      path('M0 -70 Q-4 -70 -9 -60 L-22 -29 Q6 -31 7 -64 Q3 -70 0 -70', h),
  )
}
function bush(x, y, s = 1) {
  return g(
    x,
    y,
    s,
    el(0, 0, 30, 6, '#152f4a20') +
      path('M-28 -1C-34 -17 -19 -22 -14 -16C-12 -40 15 -35 16 -15C32 -26 37 -4 26 -1Z', '#1cab7b') +
      path('M-28 -1Q-30 -15 -14 -15Q3 -5 9 -1Z', '#8dd758') +
      ball(0, -22, 4, '#fff494') +
      ball(20, -11, 4, white),
  )
}
function beacon(x, y, s, light = true) {
  return g(
    x,
    y,
    s,
    el(0, 1, 54, 10, '#193e6930') +
      path('M-33 0L-20 -93H20L33 0Z', '#fffbed') +
      path('M-30 -23L-27 -43H27L30 -23ZM-24 -64L-21 -84H21L24 -64Z', red) +
      path('M10 -93H20L33 0H16Z', '#3c42751f') +
      rect(-10, -21, 20, 21, 8, navy) +
      rect(-10, -11, 20, 12, 1, navy) +
      rect(-6, -60, 12, 15, 6, navy) +
      rect(-23, -125, 46, 38, 5, navy) +
      rect(-16, -120, 32, 28, 4, light ? '#ffd854' : '#b0d0eb') +
      (light ? ball(0, -106, 10, '#fffad1') : '') +
      rect(-34, -94, 68, 9, 4, '#284675') +
      rect(-27, -88, 54, 6, 2, '#52719e') +
      rect(-4, -157, 8, 18, 3, navy) +
      ball(0, -155, 6, yellow) +
      path('M-31 -124Q0 -165 31 -124Z', '#f95453') +
      rect(-33, -129, 66, 8, 4, '#cf3b49'),
  )
}
function hut(x, y, s) {
  return g(
    x,
    y,
    s,
    el(0, 1, 76, 12, '#193e6930') +
      rect(-55, -73, 110, 72, 5, '#ffe7a5') +
      rect(-49, -105, 16, 41, 4, '#bd6052') +
      path('M-69 -60L-28 -114L32 -114L68 -60Z', '#ec5257') +
      path('M-24 -60L28 -109L63 -60Z', '#fff5d1') +
      line('M-24 -60L27 -112L69 -60', '#a33645', 10) +
      line('M-24 -64L27 -116L69 -64', '#ff7060', 9) +
      rect(-65, -66, 44, 8, 4, '#c53a4b') +
      rect(-39, -47, 26, 47, 5, '#12837d') +
      ball(-20, -22, 3, yellow) +
      rect(9, -50, 33, 32, 5, white) +
      rect(13, -46, 25, 24, 3, '#4d9fdd') +
      line('M25 -44V-23M14 -34H37', white, 3) +
      ball(25, -75, 10, '#ffbb33') +
      line('M25 -75V-81M25 -75L30 -74', navy, 3),
  )
}
function tent(x, y, s) {
  return g(
    x,
    y,
    s,
    el(0, 1, 71, 11, '#193e6930') +
      rect(-49, -54, 98, 53, 4, '#ffe7a5') +
      path('M-30 0L0 -49 31 0Z', '#703594') +
      rect(-3, -120, 6, 55, 2, navy) +
      path('M0 -119L40 -109L0 -97Z', '#f64e71') +
      path('M-63 -52Q-17 -78 0 -94Q17 -78 63 -52Z', '#fb6c76') +
      path('M-39 -52L0 -94L-14 -52ZM39 -52L0 -94L14 -52Z', '#fff2cd') +
      Array.from({ length: 5 }, (_, i) =>
        rect(-62 + i * 25, -54, 25, 16, 7, i % 2 ? '#ffcf52' : '#db3860'),
      ).join('') +
      ball(0, -94, 6, yellow),
  )
}
function boat(x, y, s) {
  return g(
    x,
    y,
    s,
    el(0, 3, 56, 7, '#288dbe42') +
      rect(-3, -83, 5, 78, 2, '#835648') +
      path('M4 -76Q33 -52 35 -27H4Z', white) +
      path('M-8 -66L-38 -26H-8Z', '#ffce54') +
      path('M2 -83L24 -77L2 -71Z', red) +
      path('M-50 -19H49Q41 0 28 0H-29Q-42 0 -50 -19Z', '#ce4e51') +
      rect(-52, -22, 103, 8, 4, '#ff875b') +
      line('M-38 -10H38', '#fff2de', 3),
  )
}
function clouds(x, y, s) {
  return g(
    x,
    y,
    s,
    path('M0 0C-6 -19 15 -28 26 -19C26 -55 79 -53 82 -19C102 -31 118 -14 116 0Z', '#ffffffda'),
  )
}
function waves(w, h, n = 24) {
  return Array.from({ length: n }, (_, i) =>
    g(
      (i * 107 + 12) % w,
      (i * 231 + 24) % h,
      0.45 + (i % 4) * 0.16,
      line('M0 0 q10 7 20 0 q10 7 20 0 q10 7 20 0', '#ffffff91', 5),
    ),
  ).join('')
}
function ground(x, y, sx, sy, c) {
  const shore = ['#94bdee', '#72ccad', '#b59ee6'][c],
    land = ['#dbeaff', '#d5f6df', '#eae2ff'][c]
  const d =
    'M-219 18C-221 -42 -195 -91 -123 -113Q-73 -147 7 -135C66 -138 125 -139 168 -91Q225 -59 219 12C232 78 186 108 126 121Q52 151 -22 138C-85 145 -146 121 -170 104Q-226 78 -219 18Z'
  return (
    '<g transform="translate(' +
    x +
    ' ' +
    y +
    ') scale(' +
    sx +
    ' ' +
    sy +
    ')">' +
    path(d, '#a3dfea', '#dffaff', 27) +
    '<g transform="translate(0 12)">' +
    path(d, shore, shore, 7) +
    '</g>' +
    path(d, land, white, 5) +
    line('M-189 43l5 -4 6 6 5 -6M101 -72l5 -5 6 5 7 -5M-35 107l5 -5 6 5 6 -5', shore, 4) +
    '</g>'
  )
}
function flowers(x, y) {
  return [
    [-7, 0],
    [15, -10],
    [0, 15],
    [19, 13],
  ]
    .map(
      ([a, b], i) =>
        ball(x + a, y + b, 6, i % 2 ? '#ff8aac' : '#fff') + ball(x + a, y + b, 2.7, '#ffb324'),
    )
    .join('')
}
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
function friend(x, y, s, n = 0) {
  const hair = n ? '#512f31' : '#363057',
    skin = n ? '#9b5836' : '#ffba7f'
  return g(
    x,
    y,
    s,
    ball(-38, -36, 23, hair) +
      ball(39, -36, 23, hair) +
      ball(0, -18, 59, hair) +
      path('M-56 77Q-55 25 0 24Q55 25 56 77Z', n ? '#ffc132' : '#8466ec') +
      ball(0, -8, 50, skin) +
      el(-23, -48, 32, 19, hair) +
      el(19, -51, 34, 24, hair) +
      ball(-19, -10, 5, ink) +
      ball(19, -10, 5, ink) +
      line('M-9 7Q0 16 9 7', ink, 4) +
      el(-30, 2, 8, 4, '#f57868') +
      el(30, 2, 8, 4, '#f57868'),
  )
}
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
      ? friend(241, 227, 0.9, 1) + rect(178, 294, 129, 11, 1, '#ffe6a3')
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
      line('M255 203L190 152L169 94M343 203L408 152L429 94', '#9b5836', 22) +
      ball(169, 93, 15, '#9b5836') +
      ball(429, 93, 15, '#9b5836') +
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
    line('M240 156L283 176L342 172', '#9b5836', 19) +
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
    line('M188 262L253 231L213 172', '#9b5836', 17) +
    line('M179 177L218 177', '#9b5836', 16)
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

const root = document.querySelector('main'),
  modal = document.querySelector('dialog')
const { games, label, names, profile, themes, allDone, prompts, mapVoice, cues } = roteiro
const data = {
  stars: [...initial.stars],
  last: initial.last,
  drafts: initial.drafts,
  invite: initial.invite,
}
let storage = initial.storage
const save = () => port.postMessage({ type: 'draft', last: data.last, drafts: data.drafts })
let id = 0,
  r = 0,
  view = 'map',
  state = {},
  say = '',
  tone = '',
  seq = 0,
  busy = false,
  auto = true,
  playing = 0
let keyboard = false,
  phrases = []
const game = () => games[id],
  row = () => game().rounds[r],
  current = () => (data.stars[data.last] < 3 ? data.last : data.stars.findIndex((a) => a < 3))
const total = () => data.stars.reduce((a, b) => a + b, 0)
function highlight(m) {
  document.querySelectorAll('.spoken').forEach((el) => {
    el.classList.remove('spoken')
  })
  if (!m) return
  const focus = Array.from(document.querySelectorAll('.pickable,.node,.actions .big')).find(
    (b) => b.getAttribute('aria-label') === m || b.querySelector('.spotName')?.textContent === m,
  )
  focus?.classList.add('spoken')
}
function stopVoice() {
  if (phrases.length) port.postMessage({ type: 'stopNarration' })
  playing++
  phrases = []
  highlight()
  showVoice(false)
}
function speak(...msg) {
  stopVoice()
  if (!initial.narracao) return
  phrases = msg.filter(Boolean)
  showVoice(true)
  port.postMessage({ type: 'narrate', id: playing, texts: phrases })
}
const btn = (go, name, inner, cls = '', attrs = '') =>
  `<button type="button" class="${cls}" data-go="${go}" aria-label="${name}" ${attrs}>${inner}</button>`
const sound = () =>
  !initial.narracao
    ? ''
    : btn('listen', 'Ouvir', icon('volume-2') + '<span>Ouvir</span>', 'btn sunny listen')
function showVoice(on) {
  const b = document.querySelector('.listen')
  if (!b) return
  const caption = on ? 'Parar' : 'Ouvir'
  b.setAttribute('aria-label', caption)
  b.innerHTML = icon(on ? 'pause' : 'volume-2') + '<span>' + caption + '</span>'
  b.classList.toggle('voicing', on)
}
const back = () =>
  btn(
    view === 'map' ? 'exit' : 'map',
    view === 'map' ? 'Voltar' : 'Voltar ao mapa',
    icon('arrow-left'),
    'btn back',
  )
const adult = () =>
  btn('adult', 'Para o adulto', icon('users') + '<span>Para o adulto</span>', 'btn adult')
const stars = (n, now = false) =>
  `<span class="stars" role="img" aria-label="${n} de 3 estrelas">${[0, 1, 2].map((i) => star(i < n).replace('class="ic', 'class="ic ' + (now && i === n ? 'activeStar' : ''))).join('')}</span>`
function theme(c) {
  themes[c].forEach((v, i) => {
    document.body.style.setProperty(['--color', '--deep', '--pale', '--edge'][i], v)
  })
}
function logo() {
  return frame(
    rect(6, 12, 88, 64, 13, '#683bf4') +
      rect(14, 20, 72, 47, 6, '#dfeaff') +
      rect(42, 74, 16, 11, 2, '#683bf4') +
      rect(28, 82, 44, 8, 4, '#683bf4') +
      line('M35 35L25 45L35 55M65 35L75 45L65 55', blue, 6) +
      line('M54 31L46 57', '#ee649b', 5),
  )
}
function map() {
  pending = null
  seq++
  busy = false
  stopVoice()
  view = 'map'
  theme(2)
  const next = current(),
    target = next < 0 ? 5 : next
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
  root.innerHTML = `<header>${back()}<h1 class="subject"><i>${logo()}</i>Computação</h1><div class="badge">Faísca <span>•</span> Intermediário</div><div class="space"></div><div class="btn score" aria-label="${total()} de 18 estrelas">${star(true)} ${total()} <small>/ 18</small></div>${sound()}</header>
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
function topBar(n) {
  return `<header>${back()}<h1 class="subject"><i>${id + 1}</i><span><small>${profile}</small>${game().t}</span></h1><div class="space"></div>${n == null ? '' : stars(n, !state.correct)}${adult()}${sound()}</header>`
}
function enter(i) {
  stopVoice()
  seq++
  busy = false
  id = i
  view = 'intro'
  r = data.stars[id] % 3
  theme(game().c)
  const a = game()
  say = a.home
  root.className = 'inside'
  root.innerHTML = `${topBar(null)}<section class="intro panel"><div class="poster">${poster(i)}<div class="speech">${zappy('speaking')}<p>${say}</p></div></div>
 <div class="plan"><h2>Assim é o jogo</h2><div class="roundList">${a.steps.map((t, j) => `<div><b>${j < data.stars[i] ? star(true) : j + 1}</b>${t}</div>`).join('')}</div>
 ${btn('play', data.stars[i] === 3 ? 'Jogar de novo' : r || data.drafts[i] ? 'Continuar o jogo' : 'Vamos!', icon('play') + (data.stars[i] === 3 ? 'Jogar de novo' : r || data.drafts[i] ? 'Continuar o jogo' : 'Vamos!'), 'btn primary big')}</div></section>${adult()}`
  window.scrollTo(0, 0)
  if (auto)
    speak(
      a.t,
      say,
      data.stars[i] === 3 ? 'Jogar de novo' : r || data.drafts[i] ? 'Continuar o jogo' : 'Vamos!',
    )
}
function openInfo() {
  stopVoice()
  const a = game()
  const about = `<h2>Para o adulto</h2><p class="meta">${a.t} · BNCC ${a.code}</p><h3>O que a criança pratica</h3><p>${a.goal}</p><h3>Como brincar junto</h3><p>${a.adult}</p><h3>O que observar</h3><p>${a.see}</p><p>Você pode tocar ou mover as peças por ela. Deixe que ela decida, apontando, falando ou fazendo gestos.</p><p class="meta">${storage ? 'As estrelas ficam na conta. Os passos em andamento ficam neste navegador.' : 'As estrelas ficam na conta. Os passos em andamento ficam só nesta sessão.'} Elas indicam as rodadas concluídas. Observe também se a criança consegue repetir a ideia em outra situação.</p>`
  modal.innerHTML = btn('close', 'Fechar', icon('x'), 'btn close') + about
  modal.setAttribute('aria-labelledby', 'dialog-title')
  modal.querySelector('h2').id = 'dialog-title'
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
  modal.querySelector('.close').focus()
}
const kind = () => row()[0],
  isPlan = () => ['duo', 'pair', 'lights', 'swap'].includes(kind())
const model = () =>
  ({
    duo: ['clap', 'foot'],
    pair: ['clap', 'foot', 'clap', 'foot'],
    swap: ['clap', 'foot', 'clap', 'foot'],
    light: ['sun', 'moon', 'sun', 'moon'],
    foot: ['paw', 'shoe', 'paw', 'shoe'],
    lights: ['moon', 'sun', 'moon', 'sun'],
  })[kind()]
function storeStep() {
  if (view !== 'game' || busy || data.stars[id] === 3 || state.correct) return
  const { picks, marked, change, used, opened, rest, card, pause, lamp, helped } = state
  if (
    picks.length ||
    marked.length ||
    change ||
    used.length ||
    opened ||
    rest ||
    card ||
    lamp ||
    helped
  )
    data.drafts[id] = { r, picks, marked, change, used, opened, rest, card, pause, lamp, helped }
  else delete data.drafts[id]
  save()
}
function start(resume = false) {
  pending = null
  stopVoice()
  seq++
  view = 'game'
  busy = false
  tone = ''
  state = {
    picks: [],
    marked: [],
    change: false,
    used: [],
    opened: false,
    rest: false,
    correct: false,
    at: -1,
  }
  if (data.stars[id] < 3) {
    data.last = id
    const d = data.drafts[id]
    state.helped = !!d?.helped
    if (resume && d && d.r === r && [d.picks, d.marked, d.used].every(Array.isArray)) {
      const pool =
        kind() === 'lights'
          ? ['moon', 'sun']
          : kind() === 'send'
            ? ['bell', 'clap']
            : ['clap', 'foot']
      state.picks = d.picks.slice(0, 2).map((k) => (pool.includes(k) ? k : null))
      state.marked = [...new Set(d.marked.filter((n) => [0, 1, 2, 3].includes(n)))].slice(0, 2)
      state.used = d.used.filter((k) => ['tablet', 'keys'].includes(k)).slice(0, 1)
      state.change = d.change === 'drum' ? 'drum' : d.change ? 'bell' : false
      state.card = ['ball', 'cake'].includes(d.card) ? d.card : null
      state.pause = ['far', 'stretch'].includes(d.pause) ? d.pause : null
      for (const k of ['opened', 'rest', 'lamp']) state[k] = d[k] === true
      if (state.rest && !state.pause) state.pause = 'stretch'
    }
    save()
  }
  say = instruction()
  render()
  window.scrollTo(0, 0)
  if (auto) narrate()
}
const invite = () => (data.invite === 'cake' ? 'cake' : 'ball')
const party = () => invite() === 'cake'
function instruction() {
  const t = kind(),
    s = state
  if (t === 'save' && s.card) return s.card === 'ball' ? cues.saveBall : cues.saveCake
  if (t === 'send')
    return canRun()
      ? cues.readySend
      : s.picks.some(Boolean)
        ? cues.one
        : party()
          ? cues.sendCake
          : cues.sendBall
  if (isPlan() && canRun()) return cues.ready
  if (t === 'swap' && s.change)
    return s.change === 'drum'
      ? s.marked.length
        ? cues.drumAgain
        : cues.drumPredict
      : s.marked.length
        ? cues.bellAgain
        : cues.predict
  if (t === 'rest' && s.rest)
    return !s.pause ? cues.breakAsk : s.pause === 'far' ? cues.restFar : cues.restMove
  if (t === 'read' && s.opened) return cues.read
  if (t === 'both' && s.used.length) return s.used.includes('keys') ? cues.pad : cues.keyboard
  if (s.picks.some(Boolean)) return t === 'lights' ? cues.nextSun : cues.nextFoot
  return row()[1]
}
function narrate() {
  if (state.correct || tone) return speak(say)
  const t = kind()
  if (t === 'send' && !state.picks.some(Boolean)) return speak(say, cues.listenCard)
  if (t === 'save' && !state.card) return speak(say, label.cake, label.ball)
  if (t === 'swap' && !state.change) return speak(say, label.bell, label.drum)
  if (t === 'rest' && !state.rest) return speak(say, label.video, label.rest)
  if (t === 'rest' && !state.pause) return speak(say, cues.far, cues.stretch)
  if (t === 'feet') return speak(say, label.ball, label.step)
  speak(say)
}
function canRun() {
  return kind() === 'swap'
    ? !!state.change && state.marked.length === 2
    : state.picks.filter(Boolean).length === 2
}
const choice = (k, action = 'pick', name = label[k], extra = '') =>
  btn(
    action + ':' + k,
    name,
    tile(k) + '<span>' + name + '</span>',
    'pickable ' +
      extra +
      (state.bad === action + ':' + k ? ' oops' : '') +
      (state.selected === k && !state.bad ? ' good' : ''),
  )
const deck = (arr) => '<div class="deck">' + arr.map((k) => choice(k)).join('') + '</div>'
const board = (scene, ctrl, cl = '') =>
  '<div class="activity ' +
  cl +
  '"><div class="illustration">' +
  scene +
  '</div><div class="control">' +
  ctrl +
  '</div></div>'
const wrap = (body, name) =>
  '<div class="picture" role="img" aria-label="' + name + '">' + canvas(body) + '</div>'
function planLine(repeat = false) {
  const s = state
  const slot = (i) => {
    const v = s.picks[i]
    return btn(
      'remove:' + i,
      v ? 'Retirar ' + label[v] : 'Lugar ' + (i + 1),
      v ? tile(v) + '<i>' + icon('x') + '</i>' : i + 1,
      'pocket ' + (v ? 'full ' : '') + (s.off === i ? 'mismatch' : ''),
      v ? '' : 'disabled',
    )
  }
  const flip = canRun() && s.picks[0] !== s.picks[1] && kind() !== 'send' && !s.correct
  return (
    '<div class="planline">' +
    slot(0) +
    (flip ? btn('reverse', cues.swap, icon('repeat-2'), 'flip') : icon('arrow-right')) +
    slot(1) +
    (repeat ? twice() : '') +
    '</div>'
  )
}
const twice = () => '<b class="twice" aria-label="Duas voltas">' + icon('repeat-2') + '2×</b>'
function melody() {
  const s = state,
    t = kind(),
    list = model(),
    missing = t === 'light' ? 2 : t === 'foot' ? 3 : -1
  const mark = t === 'swap' && s.change
  const panels = list
    .map((k, i) => {
      const picked = s.marked.includes(i)
      const v = mark && picked ? s.change : i === missing && !s.correct ? '' : k
      const cls =
        'note' +
        (s.at === i ? ' glow' : '') +
        (i === missing && !s.correct ? ' hole' : '') +
        (mark && picked ? ' chosenNote' : '') +
        (s.correct ? ' litNote' : '') +
        (s.diff?.includes(i) ? ' mismatch' : '')
      if (mark)
        return btn(
          'mark:' + i,
          'Lugar ' + (i + 1) + ', ' + label[v],
          tile(v),
          cls,
          'aria-pressed="' + picked + '"',
        )
      return (
        '<span class="' +
        cls +
        '" role="img" aria-label="' +
        (label[v] || 'Qual figura?') +
        '">' +
        (v ? tile(v) : '?') +
        '</span>'
      )
    })
    .join('')
  const left =
    '<div class="concert ' +
    t +
    '">' +
    canvas(
      t === 'foot'
        ? trailArt()
        : t === 'lights' || t === 'light'
          ? lightsArt(s.correct, s.at)
          : stageBg(),
    ) +
    '<div class="scoreline ' +
    (list.length === 2 ? 'short' : '') +
    '">' +
    panels +
    '</div>' +
    (id === 0 && !mark ? btn('model', cues.listen, icon('play') + 'Modelo', 'model') : '') +
    '</div>'
  let right = ''
  if (t === 'duo' || t === 'lights') {
    right = planLine(t === 'lights') + deck(t === 'duo' ? ['foot', 'clap'] : ['sun', 'moon'])
  } else if (t === 'pair') {
    right =
      '<div class="pairGroup">' +
      [
        ['foot', 'clap'],
        ['clap', 'foot'],
      ]
        .map((p, i) =>
          btn(
            'pair:' + i,
            p.map((x) => label[x]).join(', ') + ', duas vezes',
            tile(p[0]) + tile(p[1]) + twice(),
            'duet ' + (s.picks[0] === p[0] ? 'selected' : ''),
            'aria-pressed="' + (s.picks[0] === p[0]) + '"',
          ),
        )
        .join('') +
      '</div>'
  } else if (t === 'swap') {
    right =
      '<div class="planline">' +
      (mark && !s.correct
        ? btn(
            'change',
            cues.change,
            tile(s.change) + '<i>' + icon('rotate-ccw') + '</i>',
            'pocket full',
          )
        : '<span class="pocket full">' + tile(s.change || 'clap') + '</span>') +
      icon('arrow-right') +
      '<span class="pocket full">' +
      tile('foot') +
      '</span>' +
      twice() +
      '</div>' +
      (mark
        ? '<div class="prediction">' +
          tile(s.change) +
          [0, 1]
            .map(
              (i) =>
                '<span class="' +
                (s.marked.length > i ? 'done' : '') +
                '">' +
                (s.marked.length > i ? icon('check') : '?') +
                '</span>',
            )
            .join('') +
          '</div>'
        : deck(['bell', 'drum']))
  } else right = deck(t === 'light' ? ['moon', 'sun'] : ['shoe', 'paw'])
  if (s.playing && !s.preview)
    right +=
      '<div class="ticker">' +
      s.playing
        .map((k, i) => '<span class="' + (s.at === i ? 'pulse' : '') + '">' + tile(k) + '</span>')
        .join('') +
      '</div>'
  return board(left, right, 'rhythm')
}
function machines() {
  const list = kind() === 'both' ? ['tablet', 'keys'] : [kind()]
  return (
    '<div class="machines ' +
    (list.length === 1 ? 'single' : '') +
    '">' +
    list
      .map((k) => {
        const isKey = k === 'keys',
          done = state.used.includes(k),
          on = done || state.correct,
          active = on ? 'drum' : state.bad?.startsWith(k + ':') ? 'bell' : ''
        const keys = (isKey ? ['drum', 'bell'] : ['bell', 'drum'])
          .map((n) => choice(n, k, label[n], on && n === 'drum' ? 'good' : ''))
          .join('')
        return (
          '<div role="group" aria-label="' +
          label[k] +
          '" class="machine ' +
          k +
          (done ? ' played' : '') +
          '"><div class="cap">' +
          icon(isKey ? 'keyboard' : 'monitor') +
          label[k] +
          (on ? icon('check') : '') +
          '</div><div class="deviceScreen ' +
          (active ? 'hit' : '') +
          '">' +
          (isKey
            ? btn('monitor', 'Tela do computador', active ? tile(active) : icon('music'), 'monitor')
            : keys) +
          '</div>' +
          (isKey ? '<div class="keytray">' + keys + '</div>' : '') +
          '</div>'
        )
      })
      .join('') +
    '</div>'
  )
}
function stageContent() {
  const s = state,
    ok = s.correct,
    t = kind()
  if (id < 2) return melody()
  if (id === 2) {
    const wall = t === 'door'
    const controls = deck(
      t === 'visitor' ? ['lamp', 'knock'] : wall ? ['lamp', 'bell'] : ['bell', 'lamp'],
    )
    const base = wrap(
      house(ok, s.lamp) + (busy ? ringing() : ''),
      ok
        ? 'Bia abriu a porta.'
        : s.lamp
          ? 'A luz acendeu. A porta continua fechada.'
          : 'A porta está fechada.',
    )
    if (wall)
      return (
        '<div class="houseScene">' + base + '<div class="doorplate">' + controls + '</div></div>'
      )
    return board(base, '<div class="remote">' + controls + '</div>')
  }
  if (id === 3) return machines()
  if (id === 4) {
    const garden =
      s.pause === 'far'
        ? farArt()
        : room(r > 0 || ok, t === 'desk' ? (ok ? 58 : s.bad ? 109 : 97) : 66, !!s.pause)
    const view = wrap(
      garden + (t === 'desk' && !s.correct ? eyeLine() : ''),
      s.pause
        ? 'Bia no jardim.'
        : t === 'feet' && !ok
          ? 'Bia está com os pés no ar.'
          : t === 'desk' && !ok
            ? 'Bia está com a tela baixa.'
            : 'Bia com apoio nos pés e a tela na altura do olhar.',
    )
    const tools =
      t === 'feet'
        ? deck(['ball', 'step'])
        : t === 'desk'
          ? deck(['up', 'down'])
          : !s.rest
            ? deck(['video', 'rest'])
            : s.pause
              ? btn('returned', 'Voltei!', icon('heart') + 'Voltei!', 'btn primary big')
              : '<div class="pauseOptions">' +
                ['far', 'stretch']
                  .map((k) =>
                    btn(
                      'pause:' + k,
                      cues[k],
                      canvas(k === 'far' ? farArt() : room(true, 58, true)) + cues[k],
                      'pickable',
                    ),
                  )
                  .join('') +
                '</div>'
    return board(view, tools, s.rest ? 'outdoors' : '')
  }
  if (t === 'send') {
    const rules = [
      ['ball', 'clap'],
      ['cake', 'bell'],
    ]
      .map(([a, b]) =>
        btn(
          'sample:' + b,
          a === 'ball' ? cues.forBall : cues.forCake,
          tile(a) + icon('arrow-right') + tile(b) + tile(b) + icon('volume-2'),
          'rule ' + (a === invite() ? 'current' : ''),
        ),
      )
      .join('')
    const scene =
      '<div class="codes"><div class="target">' +
      tile(invite()) +
      '<span>' +
      (party() ? 'Lanche' : 'Jogar bola') +
      '</span></div>' +
      rules +
      '</div>'
    if (ok)
      return board(
        wrap(picnic(true, invite(), true), party() ? cues.receivedCake : row()[3]),
        '<div class="receipt">' + tile(s.picks[0]) + tile(s.picks[1]) + icon('check') + '</div>',
        'message',
      )
    return board(scene, planLine() + deck(['bell', 'clap']), 'message')
  }
  const save = t === 'save'
  let box = wrap(
    picnic(save ? !!s.card && !ok : s.opened, save && !ok ? s.card : ok ? invite() : null, false),
    ok ? 'Convite guardado.' : s.opened ? 'Caixa aberta.' : 'Caixa de recados.',
  )
  if (!ok && ((save && s.card) || (!save && !s.opened)))
    box = btn(
      save ? 'keep' : 'unbox',
      save ? cues.save : cues.box,
      box + '<span>' + icon(save ? 'check' : 'hand') + (save ? cues.save : cues.box) + '</span>',
      'pressBox unbox',
    )
  const tools = ok
    ? '<div class="receipt">' + tile(invite()) + icon('check') + '</div>'
    : save
      ? '<div class="deck">' +
        ['cake', 'ball']
          .map((k) => choice(k, 'pick', label[k], s.card === k ? 'selected' : ''))
          .join('') +
        '</div>'
      : s.opened
        ? deck(['ball', 'cake'])
        : ''
  return board(box, tools, tools ? 'mailBox' : 'mailBox closed')
}
function render() {
  storeStep()
  const kind = row()[0],
    sending = kind === 'send',
    button = isPlan() || sending
  const right = state.correct
  root.innerHTML = `${topBar(r + (right ? 1 : 0))}
 <div class="prompt">${btn('repeat', right ? 'Ouvir o resultado' : 'Ouvir a pergunta de novo', zappy(right ? 'celebrating' : tone === 'error' ? 'thinking' : 'speaking'), 'mascot')}<div class="bubble ${tone}" role="status" aria-live="polite">${say}</div></div>
 <section aria-label="Rodada ${r + 1} de 3" class="panel playground ${right ? 'win' : ''}"><div class="inner" ${busy || right ? 'inert' : ''}>${stageContent()}</div>${right ? '<div class="earned">' + star(true) + '</div>' : ''}</section>
 <footer class="actions">${right ? btn('next', r === 2 ? 'Ver as estrelas' : 'Próxima rodada', (r === 2 ? 'Ver as estrelas' : 'Próxima rodada') + icon('arrow-right'), 'btn primary big') : btn('hint', 'Dica', icon('lightbulb') + '<span>Dica</span>', 'btn sunny') + btn('restart', 'Recomeçar', icon('rotate-ccw') + '<span>Recomeçar</span>', 'btn rose') + (button ? btn('check', sending ? cues.send : 'Conferir', sending ? icon('send') + cues.send : icon('check') + 'Conferir', 'btn primary big', !canRun() ? 'disabled' : '') : '')}</footer>`
  if (tone === 'tip' || tone === 'error') {
    const target =
      kind === 'send'
        ? '.rule.current'
        : kind === 'both'
          ? '.machine:not(.played) .pickable'
          : kind === 'keys'
            ? '.keytray'
            : kind === 'swap' && state.change
              ? '.scoreline'
              : kind === 'read' && !state.opened
                ? '.unbox'
                : kind === 'save' && state.card
                  ? '.pressBox'
                  : id < 2
                    ? '.hole,.scoreline'
                    : '.deck,.pauseOptions'
    if (target) root.querySelector(target)?.classList.add('guide')
  }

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
  } else if (busy)
    root.querySelectorAll('.actions button,.adult,.listen').forEach((b) => {
      b.disabled = true
    })
  if (keyboard && !busy && !modal.open) {
    const focus = right
      ? '.actions [data-go="next"]'
      : tone === 'error'
        ? '.mismatch,.inner button:not(:disabled)'
        : null
    if (focus) root.querySelector(focus)?.focus({ preventScroll: true })
  }
  if (view === 'game' && !busy && tone !== 'pass' && say === cues.ready)
    root.querySelector('[data-go=check]')?.classList.add('ready')
  if (right && root.querySelector('.actions').getBoundingClientRect().top > innerHeight - 30)
    root.querySelector('.actions').scrollIntoView({ block: 'end' })
}
function finish() {
  stopVoice()
  seq++
  view = 'finish'
  const i = data.stars.findIndex((v, n) => v < 3 && n > id),
    next = i < 0 ? data.stars.findIndex((v) => v < 3) : i
  say = next === -1 ? allDone : prompts.done
  root.innerHTML = `${topBar(null)}<div class="panel finish">${stars(3)}${zappy('celebrating')}<h2>${next < 0 ? 'Todas as estrelas!' : 'Você fez o jogo todo!'}</h2><p>${next < 0 ? '18 estrelas na sua trilha!' : 'Três rodadas, três estrelas.'}</p>${next !== -1 ? btn('open:' + next, 'Próxima parada: ' + games[next].t, `<span><small>Próxima parada · ${next + 1}</small>${games[next].t}</span>${icon('arrow-right')}`, 'btn primary big') : ''}<div>${btn('map', 'Voltar ao mapa', icon('map') + 'Voltar ao mapa', 'btn')}${btn('replay', 'Jogar de novo', icon('rotate-ccw') + 'Jogar de novo', 'btn')}</div></div>`
  if (auto) speak(say, ...(next === -1 ? [] : ['Próxima parada', games[next].t]))
  window.scrollTo(0, 0)
}

function chime(ok) {
  try {
    window.audioCtx ??= new AudioContext()
    const z = window.audioCtx
    z.resume()
    const t = z.currentTime
    ;(ok ? [523, 659, 784] : [360, 300]).forEach((hz, i) => {
      const osc = z.createOscillator(),
        v = z.createGain()
      osc.frequency.value = hz
      osc.type = 'sine'
      osc.connect(v)
      v.connect(z.destination)
      v.gain.setValueAtTime(0.045, t + i * 0.1)
      v.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.1 + 0.23)
      osc.start(t + i * 0.1)
      osc.stop(t + i * 0.1 + 0.26)
    })
  } catch {}
}
function tell(m, style = '', voice = true) {
  say = m
  tone = style
  render()
  if (auto && voice) speak(m)
}
// A previsão é a posição marcada pela criança, não o som que o palco executa.
function answer() {
  switch (kind()) {
    case 'duo':
    case 'pair':
    case 'lights':
    case 'send':
      return state.picks.join('-')
    case 'swap':
      return (
        'p' +
        [...state.marked]
          .sort()
          .map((x) => x + 1)
          .join('')
      )
    case 'tablet':
    case 'keys':
    case 'both':
      return [...state.used].sort().join('-')
    case 'rest':
      return state.rest && state.pause ? 'rest' : null
    case 'save':
      return state.card
    default:
      return state.selected
  }
}
let saving = false,
  pending = null
function success() {
  if (data.stars[id] > r) return award()
  pending = { type: 'submit', game: id, round: r, answer: answer(), helped: !!state.helped }
  submit()
}
function submit() {
  saving = true
  busy = true
  render()
  port.postMessage(pending)
}
port.onmessage = ({ data: msg }) => {
  if (msg.type === 'voice') {
    if (msg.id !== playing) return
    highlight(phrases[msg.index])
    if (msg.done) {
      phrases = []
      showVoice(false)
    }
    return
  }
  if (msg.type === 'storage') {
    storage = false
    return
  }
  if (!saving || !pending || msg.game !== id || msg.round !== r) return
  saving = false
  busy = false
  if (msg.saved) {
    pending = null
    award()
  } else if (msg.invalid) {
    pending = null
    start()
    tell('O jogo mudou. Vamos refazer esta rodada?', 'error', false)
  } else tell('Não consegui guardar a estrela. Vamos tentar de novo?', 'error', false)
}
function award() {
  delete data.drafts[id]
  busy = false
  state.correct = true
  data.stars[id] = Math.max(r + 1, data.stars[id])
  save()
  chime(true)
  tell(resultLine(), 'pass')
}
function fail(m) {
  busy = false
  chime(false)
  tell(m, 'error')
}
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms))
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

const resultLine = () =>
  kind() === 'swap' && state.change === 'drum'
    ? cues.drumWin
    : kind() === 'send' && party()
      ? cues.receivedCake
      : kind() === 'read'
        ? party()
          ? cues.recoveredCake
          : cues.recoveredBall
        : row()[3]
function tip() {
  const s = state,
    t = kind()
  if (t === 'swap' && s.change) return cues.predictTip
  if (t === 'rest' && s.rest) return s.pause ? instruction() : cues.breakAsk
  if (t === 'read' && s.opened) return party() ? cues.hintCake : cues.hintBall
  if (t === 'save' && s.card) return cues.keep
  if (t === 'send') return party() ? cues.forCake : cues.forBall
  if (t === 'both' && s.used.length) return instruction()
  if (s.off >= 0) return cues.retry
  return row()[2]
}
async function playLoop(preview = false) {
  const t = kind(),
    s = state,
    n = seq
  const target = model()
  const notes = preview
    ? target
    : t === 'swap'
      ? [s.change, 'foot', s.change, 'foot']
      : t === 'duo'
        ? s.picks
        : [...s.picks, ...s.picks]
  const compared =
    t === 'swap' ? target.map((v, i) => (s.marked.includes(i) ? s.change : v)) : target
  const diff = notes.map((v, i) => (v !== compared[i] ? i : -1)).filter((i) => i >= 0)
  busy = true
  tone = ''
  s.playing = notes
  s.preview = preview
  s.diff = []
  s.off = -1
  for (let i = 0; i < notes.length; i++) {
    if (n !== seq) return
    s.at = i
    render()
    soundEffect(notes[i])
    await wait(560)
  }
  if (n !== seq) return
  s.at = -1
  s.playing = null
  busy = false
  if (preview) {
    render()
    if (keyboard) root.querySelector('.model')?.focus()
    return
  }
  if (!diff.length) return success()
  if (t === 'swap') s.diff = diff
  else if (t !== 'pair') s.off = diff[0] % 2
  fail(t !== 'swap' && s.picks[0] === s.picks[1] ? cues.same : row()[4])
}
async function effect(k) {
  const n = seq
  busy = true
  state.selected = k
  render()
  soundEffect(k)
  await wait(k === 'bell' ? 840 : 490)
  if (n === seq) success()
}
async function signalNotes(sample = '') {
  const n = seq,
    s = state
  const desired = party() ? 'bell' : 'clap'
  const notes = sample ? [sample, sample] : s.picks.slice()
  busy = true
  s.off = -1
  tone = ''
  render()
  const strip = sample ? root.querySelector('[data-go="sample:' + sample + '"]') : null
  for (let i = 0; i < 2; i++) {
    if (n !== seq) return
    const light = strip
      ? strip.querySelectorAll('.tile')[i + 1]
      : root.querySelectorAll('.pocket')[i]
    light?.classList.add('pulse')
    soundEffect(notes[i])
    await wait(540)
    light?.classList.remove('pulse')
  }
  if (n !== seq) return
  busy = false
  if (sample) {
    render()
    if (auto) speak(sample === 'bell' ? cues.forCake : cues.forBall)
    if (keyboard) root.querySelector('[data-go="sample:' + sample + '"]')?.focus()
    return
  }
  if (notes.every((k) => k === desired)) return success()
  s.off = notes.findIndex((k) => k !== desired)
  fail(notes[0] !== notes[1] ? cues.mixed : party() ? cues.badCake : cues.badBall)
}
async function playDevice(cmd, k) {
  const s = state,
    n = seq
  if (s.used.includes(cmd)) return tell(instruction())
  busy = true
  const bad = k === 'bell'
  if (bad) s.bad = cmd + ':bell'
  else s.used.push(cmd)
  tone = ''
  render()
  soundEffect(k)
  await wait(420)
  if (n !== seq) return
  busy = false
  if (bad) return fail(row()[4])
  if (kind() === 'both' && s.used.length < 2) {
    tell(instruction())
    if (keyboard) root.querySelector('.machine:not(.played) .pickable')?.focus()
    return
  }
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
    if (view === 'intro') speak(game().t, say)
    else if (view === 'map') speak(say, ...games.map((g) => g.t))
    else if (view === 'game') narrate()
    else speak(say)
    return
  }
  if (cmd === 'repeat' && pending) return speak(say)
  if (cmd === 'repeat') {
    auto = true
    if (state.correct) return speak(resultLine())
    if (busy) return
    say = instruction()
    tone = ''
    render()
    narrate()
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
  if (cmd === 'adult') {
    return openInfo()
  }
  if (cmd === 'replay') {
    r = 0
    return start()
  }
  if (cmd === 'play' || cmd === 'restart') {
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
    s.helped = true
    return tell(tip(), 'tip')
  }
  s.bad = ''
  s.selected = ''
  s.off = -1
  s.diff = []
  if (cmd === 'model') return playLoop(true)
  if (cmd === 'sample') return signalNotes(k)
  if (cmd === 'monitor') return tell(cues.screen, 'tip')
  if (cmd === 'check' && canRun()) return t === 'send' ? signalNotes() : playLoop()
  if (cmd === 'returned' && s.pause) return success()
  if (cmd === 'pause') {
    s.pause = k
    return tell(instruction())
  }
  if (cmd === 'keep' && s.card) {
    data.invite = s.card
    return success()
  }
  if (cmd === 'unbox') {
    s.opened = true
    return tell(instruction())
  }
  if (cmd === 'reverse') {
    s.picks.reverse()
    return tell(instruction())
  }
  if (cmd === 'change') {
    s.change = false
    s.marked = []
    return tell(instruction())
  }
  if (cmd === 'remove') {
    s.picks[i] = null
    if (!s.picks.some(Boolean)) s.picks = []
    return tell(instruction(), '', false)
  }
  if (cmd === 'pair') {
    s.picks = i ? ['clap', 'foot'] : ['foot', 'clap']
    return tell(instruction())
  }
  if (cmd === 'mark') {
    if (s.marked.includes(i)) s.marked.splice(s.marked.indexOf(i), 1)
    else if (s.marked.length < 2) {
      s.marked.push(i)
      soundEffect(s.change)
    } else return tell(cues.move, 'tip')
    return tell(instruction())
  }
  if (cmd === 'keys' || cmd === 'tablet') return playDevice(cmd, k)
  if (cmd !== 'pick') return
  if (t === 'duo' || t === 'lights' || t === 'send') {
    if (canRun()) return tell(t === 'send' ? cues.chooseAgain : cues.full, 'tip')
    if (s.picks.includes(null)) s.picks[s.picks.indexOf(null)] = k
    else s.picks.push(k)
    soundEffect(k)
    return tell(instruction(), '', canRun())
  }
  if (t === 'save') {
    s.card = k
    return tell(instruction())
  }
  if (t === 'read') {
    if (k === invite()) {
      s.selected = k
      return success()
    }
    s.bad = action
    return fail(party() ? cues.lostCake : cues.lostBall)
  }
  if (t === 'swap') {
    s.change = k
    soundEffect(k)
    return tell(instruction())
  }
  if (t === 'rest' && k === 'rest') {
    s.rest = true
    return tell(cues.breakAsk)
  }
  if (id === 2 && k === 'lamp') {
    s.lamp = !s.lamp
    s.bad = action
    return fail(s.lamp ? row()[4] : cues.lightOff)
  }
  const answer = {
    light: 'sun',
    foot: 'shoe',
    door: 'bell',
    screen: 'bell',
    visitor: 'knock',
    feet: 'step',
    desk: 'up',
  }[t]
  if (id === 2 && k === answer) return effect(k)
  if (answer === k) {
    s.selected = k
    return success()
  }
  s.bad = action
  fail(row()[4])
}
document.addEventListener('keydown', (e) => {
  if (
    e.code !== 'Space' ||
    modal.open ||
    view !== 'game' ||
    busy ||
    pending ||
    state.correct ||
    !['keys', 'both'].includes(kind()) ||
    (e.target.closest('button') && !e.target.closest('.monitor'))
  )
    return
  e.preventDefault()
  if (!e.repeat) {
    keyboard = true
    handle('keys:drum')
  }
})
document.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-go]')
  if (!b || b.disabled) return
  keyboard = e.detail === 0
  const act = b.dataset.go
  handle(act)
  if (keyboard && !modal.open && !busy && !['adult', 'close'].includes(act)) {
    const next =
      root.querySelector('.actions [data-go="next"]') ||
      (view === 'map'
        ? root.querySelector('.node[aria-current=step],.islandPlay')
        : view === 'finish'
          ? root.querySelector('.finish button')
          : view === 'intro'
            ? root.querySelector('[data-go="play"]')
            : root.querySelector('.mismatch') ||
              root.querySelector('[data-go="' + act + '"]:enabled') ||
              root.querySelector('.inner button:enabled'))
    if (view === 'game' && !state.correct) {
      const preferred =
        act === 'pick:bell' || act === 'pick:drum'
          ? '.scoreline button'
          : act === 'pick:rest'
            ? '.pauseOptions button'
            : act === 'unbox'
              ? '.deck button'
              : act === 'pick:ball' || act === 'pick:cake'
                ? '.pressBox'
                : null
      const button = preferred ? root.querySelector(preferred) : null
      if (button) return button.focus()
    }
    if (next) next.focus()
  }
})
modal.addEventListener('click', (e) => {
  if (e.target === modal && e.target.getBoundingClientRect().top > e.clientY) modal.close()
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !saving && !modal.open && view !== 'map') {
    map()
    root.querySelector('.node[aria-current=step],.islandPlay')?.focus()
  }
})
map()
