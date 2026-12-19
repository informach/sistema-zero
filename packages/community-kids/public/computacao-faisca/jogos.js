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
  leaf = '#16aa72',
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
                [beacon(110, -53, 0.44), hut(105, -54, 0.56), tent(107, -54, 0.52)][i] +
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
    bush(567, 120, 0.55) +
    bush(657, 112, 0.69) +
    flowers(466, 203) +
    pine(768, 212, 0.59, 1) +
    bush(758, 219, 0.53) +
    pine(766, 314, 0.8, 2) +
    bush(769, 321, 0.65) +
    tent(958, 267, 1.13) +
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
function pic(k, on = false) {
  let a = '',
    st = '#233b5b',
    v = on ? '#ffe160' : '#cbddea'
  switch (k) {
    case 'battery':
      a =
        rect(38, 6, 24, 13, 5, navy) +
        rect(23, 14, 54, 79, 12, '#243758') +
        rect(23, 14, 54, 32, 10, '#ffb42d') +
        rect(23, 34, 54, 11, 0, '#ffb42d') +
        line('M42 29H58M50 21V37', navy, 5) +
        line('M43 79H57', white, 5) +
        rect(28, 21, 6, 63, 3, '#ffffff4a')
      break
    case 'light':
      a =
        rect(42, 77, 16, 17, 7, navy) +
        rect(34, 62, 32, 24, 7, '#627b9d') +
        path(
          'M35 69Q34 60 25 50C9 23 31 7 50 7S91 23 75 50Q66 60 65 69Z',
          '#ffdb44',
          '#d9881c',
          3,
        ) +
        line('M45 66L41 43L50 49L59 43L55 66', '#d47a13', 4) +
        line('M29 33Q30 21 43 18', white, 6) +
        line('M37 75H63M39 82H61', st, 4)
      break
    case 'press':
      a =
        el(50, 65, 44, 22, navy) +
        rect(6, 56, 88, 9, 0, navy) +
        el(50, 56, 44, 21, '#5a7191') +
        rect(17, 35, 66, 20, 4, '#c12741') +
        el(50, 54, 33, 16, '#c12741') +
        el(50, 35, 33, 17, '#ff5965') +
        line('M30 32Q34 27 43 27', '#ffb3ae', 6)
      break
    case 'dish':
      a =
        ball(50, 53, 44, '#628fcd') +
        ball(50, 49, 44, '#f9feff') +
        ball(50, 49, 39, '#72baf9') +
        ball(50, 49, 34, white) +
        ball(50, 49, 28, '#cfe2f9') +
        el(50, 52, 27, 24, '#eef7ff')
      break
    case 'mat':
    case 'napkin':
      a =
        rect(8, 11, 84, 82, 6, '#b52752') +
        rect(8, 7, 84, 82, 6, '#ff687f') +
        [24, 49, 74]
          .map(
            (i) => rect(i - 5, 7, 11, 82, 0, '#ffffff70') + rect(8, i - 6, 84, 11, 0, '#ffffff70'),
          )
          .join('') +
        line('M14 13H86V83H14Z', white, 2)
      break
    case 'glass':
      a =
        path('M21 16H79L71 86Q50 97 29 86Z', '#abedff', '#3a86b9', 4) +
        path('M28 43Q45 36 71 43L67 83Q50 91 33 83Z', '#ffb538') +
        el(50, 16, 29, 7, '#ddfaff') +
        line('M32 25L37 72', white, 5)
      break
    case 'fork':
      a =
        line('M50 40V88', '#1d79ce', 14) +
        line('M32 10V31Q32 43 50 43T68 31V10M50 10V43', '#53769b', 10) +
        line('M49 53V84', '#77ccfc', 4)
      break
    case 'cake':
      a =
        el(50, 84, 47, 10, '#6aaadd') +
        rect(10, 44, 80, 39, 7, '#ab5636') +
        rect(10, 62, 80, 8, 0, '#ffd685') +
        rect(9, 40, 82, 16, 6, '#ff8bb2') +
        rect(45, 20, 10, 22, 3, blue) +
        path('M50 0Q29 27 50 23Q66 23 50 0', yellow) +
        [20, 37, 54, 71, 85].map((i) => ball(i, 52, 7, '#ff8bb2')).join('')
      break
    case 'ball':
      a =
        ball(50, 51, 45, '#fa6265') +
        path(
          'M15 24Q47 59 22 86A45 45 0 0 0 60 95Q62 60 40 38Q65 27 93 39Q88 17 64 9Q48 10 36 30Z',
          '#fff9df',
        ) +
        path('M40 38Q60 47 95 50Q95 72 78 87Q64 55 40 38Z', '#4c9bf2') +
        path('M40 36Q28 8 35 8Q17 13 11 28Z', yellow) +
        ball(38, 36, 11, '#fff3c6')
      break
    case 'puzzle':
      a =
        rect(7, 7, 86, 86, 9, blue) +
        path('M7 50H26C10 29 48 28 36 50H50V93H15Q7 93 7 85Z', yellow) +
        path('M50 7H84Q93 7 93 16V50H75C93 72 54 72 65 50H50Z', leaf) +
        path('M50 50H65C54 72 93 72 75 50H93V85Q93 93 85 93H50V75C27 95 27 54 50 65Z', '#fc667a')
      break
    case 'toy':
      a =
        el(50, 69, 31, 25, '#ad612d') +
        ball(26, 77, 15, '#e69954') +
        ball(74, 77, 15, '#e69954') +
        ball(22, 21, 16, '#c57d46') +
        ball(78, 21, 16, '#c57d46') +
        ball(50, 39, 33, '#eea858') +
        el(50, 51, 16, 13, '#fff2ce') +
        ball(39, 34, 4, ink) +
        ball(61, 34, 4, ink) +
        el(50, 45, 7, 5, navy)
      break
    case 'kite':
      a =
        path('M12 34L50 4L88 34L50 78Z', '#fb576a') +
        path('M12 34L50 4V34H88L50 78V34Z', yellow) +
        line('M50 78Q51 90 32 90T13 96', '#164979', 4) +
        path('M21 80L28 97L35 80Z', blue)
      break
    case 'round':
      a = ball(50, 50, 40, '#ff9467') + ball(50, 50, 33, '#ffcf7a')
      break
    case 'square':
      a = rect(10, 10, 80, 80, 7, '#6752d6') + rect(17, 17, 66, 66, 4, '#a58af8')
      break
    case 'table':
      a =
        g(0, 8, 0.85, pic('dish').slice(pic('dish').indexOf('>') + 1, -6)) +
        line('M86 18V80M78 18V40H94V18', navy, 6)
      break
    case 'play':
      return pic('toy')
    case 'book':
      if (!on) {
        a =
          rect(16, 7, 68, 89, 6, '#137181') +
          rect(19, 81, 62, 10, 3, '#fff8d9') +
          rect(16, 5, 68, 78, 6, '#23b69d') +
          rect(26, 5, 4, 78, 0, '#0e897c') +
          rect(37, 20, 39, 24, 4, '#ffdf89') +
          line('M43 29H70M43 36H61', '#ae6724', 3)
        break
      }
      a =
        path('M4 20Q25 13 50 24Q75 13 96 20V89Q74 82 50 92Q26 82 4 89Z', '#147985') +
        path('M8 13Q31 9 50 20Q69 9 92 13V80Q70 77 50 87Q29 77 8 80Z', '#fff1cd', '#f4b349', 3) +
        line(
          'M50 21V84M16 29L39 32M16 43L39 46M16 57L39 60M61 32L84 29M61 46L84 43M61 60L84 57',
          '#cf9565',
          3,
        )
      break
    case 'tv':
      a =
        line('M32 90L42 77M68 90L58 77', navy, 7) +
        rect(3, 13, 94, 69, 9, '#344e70') +
        rect(9, 20, 82, 50, 5, on ? '#74d8fc' : '#122646') +
        (on
          ? ball(69, 36, 10, yellow) + path('M10 66L31 32L63 68L76 53L89 69H10Z', '#3eae7b')
          : line('M22 45L35 32M26 54L44 36', '#30436a', 4)) +
        ball(81, 76, 3, on ? '#43f481' : '#fe7566')
      break
    case 'radio':
      a =
        line('M19 42V20H68V42M67 44L92 5', navy, 6) +
        rect(4, 31, 92, 58, 10, '#e65c40') +
        rect(4, 27, 92, 56, 10, '#fd9657') +
        ball(31, 55, 21, navy) +
        ball(31, 55, 15, '#4a638d') +
        ball(31, 55, 7, navy) +
        rect(58, 39, 30, 10, 3, on ? '#a3ff91' : '#563859') +
        ball(67, 65, 8, white) +
        ball(84, 65, 6, navy) +
        (on
          ? line('M38 19V6L52 3V16', '#7747da', 4) +
            ball(34, 18, 5, '#7747da') +
            ball(48, 15, 5, '#7747da')
          : '')
      break
    case 'lamp':
      a =
        (on ? ball(50, 50, 49, '#fff0a4') : '') +
        rect(45, 45, 10, 39, 3, navy) +
        rect(23, 80, 54, 9, 4, navy) +
        ball(50, 51, 13, v) +
        path('M29 12H71L88 53H12Z', on ? '#ffbf26' : '#6390e7') +
        line('M73 55V70', navy, 3) +
        ball(73, 70, 5, red)
      break
    default:
      return icon(
        {
          adult: 'users',
          send: 'send',
          ask: 'message-circle',
          post: 'image',
          stop: 'lock-keyhole',
          again: 'rotate-ccw',
          selfie: 'camera',
          draw: 'pencil',
        }[k] || 'star',
      )
  }
  return frame(a, 'pic')
}

function impic(k, x, y, scale, on = true) {
  const raw = pic(k, on)
  return g(x, y, scale, raw.slice(raw.indexOf('>') + 1, -6))
}
function tinyPhoto() {
  return (
    rect(2, 12, 96, 76, 8, white, navy) +
    rect(5, 15, 90, 67, 7, '#ace4ff') +
    ball(74, 31, 9, yellow) +
    path('M5 58Q38 39 95 65V82H5Z', '#71c98a') +
    friend(30, 59, 0.29) +
    friend(68, 58, 0.29, 1)
  )
}
function illustrate(k) {
  let a = ''
  switch (k) {
    case 'draw':
      a =
        rect(1, 8, 98, 84, 8, white) +
        rect(7, 14, 86, 72, 5, '#9cdef5') +
        ball(73, 33, 11, yellow) +
        rect(7, 64, 86, 22, 3, '#3aa8dd') +
        el(44, 70, 31, 7, '#71ce91') +
        beacon(43, 69, 0.32) +
        boat(77, 77, 0.24)
      break
    case 'selfie':
    case 'post':
      a = tinyPhoto()
      break
    case 'adult':
      a = friend(40, 47, 0.58, 1) + friend(74, 67, 0.35)
      break
    case 'stop':
      a =
        rect(8, 25, 77, 63, 7, '#ae7224') +
        rect(10, 17, 34, 18, 6, yellow) +
        g(8, 8, 0.77, tinyPhoto()) +
        path('M7 45H98L89 89H12Z', '#ffc541') +
        rect(40, 61, 25, 21, 5, navy) +
        line('M45 61V54Q53 40 60 54V61', navy, 5) +
        ball(53, 71, 3, white)
      break
    case 'send':
      a =
        g(-2, 25, 0.61, tinyPhoto()) +
        path('M25 33L96 6L71 71L57 46Z', '#2c65da') +
        line('M56 45L79 24', white, 4)
      break
    case 'ask':
    case 'again':
      a =
        friend(35, 61, 0.43, 1) +
        rect(45, 7, 54, 44, 12, k === 'ask' ? '#168752' : '#6d3bf5') +
        path('M57 48L51 62L74 48', k === 'ask' ? '#168752' : '#6d3bf5') +
        (k === 'ask'
          ? line('M64 23C63 9 86 15 79 25L72 31V33', white, 4) + ball(72, 41, 2.8, white)
          : line('M65 18V32M79 18V32', white, 4) +
            ball(65, 40, 2.8, white) +
            ball(79, 40, 2.8, white))
      break
  }
  return frame(a, 'decisionArt')
}
function partyScene(lit, radio, invitation = false) {
  const lights = Array.from({ length: 13 }, (_, i) => {
    const x = 12 + 48 * i,
      y = 4 + 51 * Math.sin((Math.PI * x) / 600)
    const c = [yellow, '#ff88ab', '#85eaba', '#a9deff'][i % 4]
    return (
      line('M' + x + ' ' + y + 'v9', ink, 4) +
      (lit ? ball(x, y + 15, 17, c + '42') : '') +
      ball(x, y + 15, 9, lit ? c : '#5479aa')
    )
  }).join('')
  const wall =
    rect(0, 0, 600, 350, 0, lit ? '#6454b5' : '#354077') +
    ball(300, 185, 235, '#ffffff0b') +
    ball(300, 192, 182, '#ffffff0a') +
    line('M0 4Q300 108 600 4', ink, 4) +
    lights
  const seaWindow =
    rect(204, 86, 192, 126, 16, '#483785') +
    rect(204, 79, 192, 126, 16, white) +
    rect(211, 87, 178, 109, 10, '#312d6c') +
    ball(347, 112, 14, '#fff59a') +
    rect(211, 163, 178, 34, 6, '#299ac4') +
    beacon(265, 177, 0.53) +
    boat(341, 182, 0.42)
  const table =
    rect(0, 244, 600, 106, 0, '#a86450') +
    rect(0, 237, 600, 96, 0, '#ffce99') +
    path('M155 237H445L498 350H102Z', '#ff8599') +
    Array.from({ length: 8 }, (_, i) =>
      line('M' + (163 + i * 39) + ' 238L' + (116 + i * 52) + ' 350', '#ffffff4a', 19),
    ).join('') +
    line('M147 262H454M126 302H473M110 340H488', '#ffffff4a', 18) +
    el(300, 285, 92, 24, '#92b0ea') +
    el(300, 279, 92, 24, white) +
    impic('cake', 230, 161, 1.4)
  const notes = radio
    ? g(
        0,
        0,
        1,
        line('M419 142V101L451 94V133M555 117V87L575 99', white, 6) +
          el(413, 141, 11, 8, yellow) +
          el(444, 133, 11, 8, yellow) +
          el(549, 117, 11, 8, '#91eaaa'),
        'class="dance"',
      )
    : ''
  const drawing = invitation
    ? g(
        208,
        64,
        1.84,
        illustrate('draw')
          .replace(/^<svg[^>]+>/, '')
          .slice(0, -6),
      )
    : ''
  const lamp =
    impic('lamp', 5, 116, 1.79, lit) +
    (lit ? path('M54 207L136 207L204 315L-7 315Z', '#fff48655') : '')
  return (
    '<div class="party">' +
    svg(
      '0 0 600 350',
      wall +
        seaWindow +
        drawing +
        table +
        lamp +
        impic('radio', 418, 127, 1.74, radio) +
        notes +
        (invitation ? friend(68, 295, 0.74) + friend(534, 295, 0.74, 1) : ''),
    ) +
    '</div>'
  )
}
function partyStage(s) {
  return (
    '<div class="board partyBoard">' +
    partyScene(...s.values) +
    '<div class="devices">' +
    row()[4]
      .map((k, i) => device(k, s.values[i], i))
      .join('') +
    '</div></div>'
  )
}
let song = []
function music(on) {
  for (const osc of song) {
    try {
      osc.stop()
    } catch {}
  }
  song = []
  if (!on) return
  try {
    window.audioCtx ??= new AudioContext()
    const ctx = window.audioCtx
    ctx.resume()
    ;[392, 523, 659, 587, 523, 0, 440, 523, 587, 659, 784, 0, 659, 523, 392].forEach((hz, i) => {
      if (!hz) return
      const osc = ctx.createOscillator(),
        v = ctx.createGain(),
        t = ctx.currentTime + i * 0.17
      osc.frequency.value = hz
      osc.type = 'triangle'
      osc.connect(v)
      v.connect(ctx.destination)
      v.gain.setValueAtTime(0.039, t)
      v.gain.exponentialRampToValueAtTime(0.0001, t + 0.23)
      osc.start(t)
      osc.stop(t + 0.24)
      song.push(osc)
    })
  } catch {}
}

const root = document.querySelector('main'),
  modal = document.querySelector('dialog')
const { games, label, names, profile, themes, allDone, prompts, mapVoice, cues } = roteiro
const data = { stars: [...initial.stars], last: initial.last, drafts: initial.drafts }
let storage = initial.storage
const save = () => port.postMessage({ type: 'draft', last: data.last, drafts: data.drafts })
let id = 0,
  r = 0,
  view = 'map',
  state = {},
  say = '',
  tone = '',
  audio = new Audio(),
  seq = 0,
  busy = false,
  auto = true,
  playing = 0
let keyboard = false,
  releaseVoice = null
const game = () => games[id],
  row = () => game().rounds[r],
  current = () => (data.stars[data.last] < 3 ? data.last : data.stars.findIndex((a) => a < 3))
const total = () => data.stars.reduce((a, b) => a + b, 0)
function stopVoice() {
  playing++
  if (releaseVoice) {
    releaseVoice()
    releaseVoice = null
  }
  document.querySelectorAll('.spoken').forEach((el) => {
    el.classList.remove('spoken')
  })
  if (window.speechSynthesis?.speaking) window.speechSynthesis.cancel()
  audio.pause()
  showVoice(false)
}
async function speak(...msg) {
  stopVoice()
  const n = playing

  showVoice(true)
  for (const m of msg) {
    if (n !== playing) break
    if (!voices[m]) continue
    const focus = Array.from(
      document.querySelectorAll('.cards .piece,.basket,.node,.actions .big'),
    ).find(
      (b) => b.getAttribute('aria-label') === m || b.querySelector('.spotName')?.textContent === m,
    )
    focus?.classList.add('spoken')
    audio.src = voices[m]
    try {
      await new Promise((resolve, reject) => {
        releaseVoice = resolve
        audio.onended = resolve
        audio.onerror = reject
        audio.onpause = () => {
          if (n !== playing || audio.ended) resolve()
        }
        audio.play().catch(reject)
      })
    } catch {
      if (n === playing && 'speechSynthesis' in window) {
        const u = new SpeechSynthesisUtterance(m)
        u.lang = 'pt-BR'
        speechSynthesis.speak(u)
      }
    }
    if (n === playing) focus?.classList.remove('spoken')
  }
  if (n === playing) {
    releaseVoice = null
    showVoice(false)
  }
}
const btn = (go, name, inner, cls = '', attrs = '') =>
  `<button type="button" class="${cls}" data-go="${go}" aria-label="${name}" ${attrs}>${inner}</button>`
const sound = () =>
  btn('listen', 'Ouvir', icon('volume-2') + '<span>Ouvir</span>', 'btn sunny listen')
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
  music(false)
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
    [694, 170],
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
  root.innerHTML = `<header>${back()}<h1 class="subject"><i>${logo()}</i>Computação</h1><div class="badge">Faísca <span>•</span> Básico</div><div class="space"></div><div class="btn score" aria-label="${total()} de 18 estrelas">${star(true)} ${total()} <small>/ 18</small></div>${sound()}</header>
 <div class="worldbody"><section class="ocean" aria-label="Mapa da biblioteca de Computação">${seaArt(false).replace('class="art"', 'class="art wide"')}${seaArt(true).replace('class="art"', 'class="art narrow"')}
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
  const about = `<h2>Para o adulto</h2><p class="meta">${a.t} · BNCC ${a.code}</p><h3>O que a criança pratica</h3><p>${a.goal}</p><h3>Como brincar junto</h3><p>${a.adult}</p><h3>O que observar</h3><p>${a.see}</p><p>Você pode tocar ou mover as peças por ela. Deixe que ela decida, apontando, falando ou fazendo gestos.</p><p class="meta">${storage ? 'As estrelas ficam salvas na conta. Os passos em andamento ficam neste navegador.' : 'As estrelas ficam na conta. Os passos em andamento ficam só nesta sessão.'} Elas indicam as rodadas concluídas. Observe também se a criança consegue repetir a ideia em outra situação.</p>`
  modal.innerHTML = btn('close', 'Fechar', icon('x'), 'btn close') + about
  if (!modal.open) modal.showModal()
}
function storeStep() {
  if (view !== 'game' || busy || data.stars[id] === 3) return
  if (state.correct) {
    delete data.drafts[id]
    save()
    return
  }
  const { filled, probe, battery, done, values, book, helped } = state
  if (
    filled.some(Boolean) ||
    probe ||
    done ||
    book ||
    helped ||
    values.some((v, i) => v !== row()[5][i])
  )
    data.drafts[id] = { r, filled, probe, battery, done, values, book, helped }
  else delete data.drafts[id]
  save()
}
function restoreStep() {
  const d = data.drafts[id],
    [kind, , , , items, goal, offset] = row()
  if (!d || d.r !== r || !Array.isArray(d.filled)) return
  if (kind === 'probe') {
    state.probe = !!d.probe
    state.battery = state.probe && !!d.battery
  }
  if (kind === 'find') state.book = !!d.book
  if (kind === 'sort' && Number.isInteger(d.done) && d.done >= 0 && d.done < goal.length)
    state.done = d.done
  if (
    kind === 'switch' &&
    Array.isArray(d.values) &&
    d.values.length === items.length &&
    d.values.every((v) => v === 0 || v === 1)
  )
    state.values = d.values
  if (
    kind === 'table' &&
    d.filled.length + offset < goal.length &&
    d.filled.every((v, i) => goal[i + offset] === v)
  )
    state.filled = d.filled.slice()
  if (
    kind === 'plan' &&
    d.filled.length === 2 &&
    d.filled.every((k) => k === null || items.includes(k))
  )
    state.filled = d.filled.slice()
}
function start(resume = false) {
  pending = null
  stopVoice()
  view = 'game'
  seq++
  busy = false
  tone = ''
  const line = row(),
    kind = line[0]
  state = {
    filled: kind === 'plan' ? [null, null] : [],
    picked: '',
    probe: false,
    lit: false,
    done: 0,
    values: [...(kind === 'switch' ? line[5] : [])],
    at: -1,
    correct: false,
    attempt: 0,
  }
  if (kind === 'plan' && r === 2) state.battery = true
  if (kind === 'probe' || (kind === 'plan' && r === 1)) state.light = true
  if (data.stars[id] < 3) {
    data.last = id
    save()
  }
  if (resume) restoreStep()
  state.helped = Boolean(data.drafts[id]?.helped)
  say = instruction()
  render()
  window.scrollTo(0, 0)
  if (auto) narrate()
}
function narrate() {
  const [kind, , , , items, goal, fixed] = row()
  if (!state.correct && kind === 'choice') return speak(fixed, say, ...items.map((t) => label[t]))
  if (!state.correct && kind === 'sort')
    return speak(say, label[goal[state.done][0]], ...items.map((t) => label[t]))
  speak(say)
}
function instruction() {
  const kind = row()[0]
  if (kind === 'probe' && state.probe) return state.battery ? prompts.half : prompts.probe
  if (kind === 'plan' && state.filled.every(Boolean)) return cues.ready
  return row()[1]
}
function options(list, picked = '', large = false) {
  const kind = row()[0]
  return (
    '<div class="cards ' +
    (large ? 'choice' : '') +
    '">' +
    list
      .map((k) => {
        const used =
          kind === 'plan'
            ? state.filled.includes(k)
            : kind === 'table' &&
              row()[5]
                .slice(0, row()[6] + state.filled.length)
                .includes(k)
        const chosen = picked === k
        const mark = used
          ? '<b class="mark">' +
            (kind === 'plan' ? state.filled.indexOf(k) + 1 : icon('check')) +
            '</b>'
          : ''
        const cls =
          'piece ' +
          (used ? 'used ' : '') +
          (chosen && tone === 'error' ? 'retry ' : chosen && state.correct ? 'chosen ' : '')
        return btn(
          'pick:' + k,
          label[k],
          (large ? illustrate(k) : pic(k, chosen)) + '<span>' + label[k] + '</span>' + mark,
          cls,
          used ? 'aria-pressed="true"' : '',
        )
      })
      .join('') +
    '</div>'
  )
}
function device(k, on, idx) {
  const word = (on ? 'Ligad' : 'Desligad') + (k === 'tv' ? 'a' : 'o')
  return btn(
    'device:' + idx,
    label[k] + (k === 'book' ? '' : ', ' + word),
    pic(k, on) +
      (k === 'book' ? '<span>Livro</span>' : `<span class="onoff">${icon('power')}${word}</span>`),
    'piece device ' + (on ? 'on' : ''),
    k === 'book' ? '' : `aria-pressed="${!!on}"`,
  )
}
function stageContent() {
  const [kind, , , , items, goal, fixed] = row()
  const s = state
  if (kind === 'probe' || kind === 'plan') {
    const desk = `<div class="parts" role="img" aria-label="${s.light ? 'Com lâmpada' : 'Sem lâmpada'}, ${s.battery ? 'com pilha' : 'sem pilha'}. Luz ${s.lit ? 'acesa' : 'apagada'}">${['light', 'battery'].map((k) => `<div class="part ${!s[k] ? 'missing' : ''}">${pic(k)}${!s[k] ? '<b>?</b>' : ''}</div>`).join('')}</div>`
    const box =
      kind === 'probe'
        ? s.probe && !s.battery
          ? options(['battery', 'light'], s.picked)
          : btn('press', 'Apertar o botão vermelho', pic('press') + 'Apertar', 'push')
        : `<div class="slots">${[0, 1].map((num) => btn('undo:' + num, 'Passo ' + (num + 1) + (s.filled[num] ? ', retirar ' + label[s.filled[num]] : ', vazio'), s.filled[num] ? pic(s.filled[num]) + (busy || s.correct ? '' : '<span class="remover">' + icon('x') + '</span>') : String(num + 1), 'slot ' + (s.filled[num] ? 'has ' : '') + (s.wrong === num ? 'fix ' : '') + (s.at === num ? 'now' : ''), s.filled[num] ? '' : 'disabled')).join(s.filled.every(Boolean) && !busy && !s.correct ? btn('swap', cues.swap, icon('arrow-right') + icon('arrow-left'), 'swap') : icon('arrow-right'))}</div>${options(items)}`
    return `<div class="board sea"><div class="scenery">${sea(s.lit)}${desk}</div><div class="tools">${box}</div></div>`
  }
  if (kind === 'table') {
    const places = goal.slice(0, fixed).concat(s.filled)
    return `<div class="board table"><div class="scenery">${dining(places)}</div><div class="tools"><div class="recipe" role="img" aria-label="Plano: ${goal.map((k) => label[k]).join(', ')}. ${places.length} de ${goal.length} passos feitos.">${goal.map((k, i) => `<span class="${i < places.length ? 'built' : i === places.length && (tone === 'error' || tone === 'tip') ? 'guide' : ''}">${pic(k)}${i < places.length ? icon('check') : ''}</span>`).join(icon('arrow-right'))}</div>${options(items, s.picked)}</div></div>`
  }
  if (kind === 'sort') {
    const k = goal[s.done]?.[0]
    return `<div class="sort"><div class="stack ${k && ['ball', 'dish'].includes(k) ? 'roundShape' : ''}">${k ? pic(k) + '<b>' + label[k] + '</b>' : star(true)}<div class="dots">${goal.map((_, i) => `<i class="${i < s.done ? 'filled' : ''}"></i>`).join('')}</div></div><div class="bins">${items
      .map((key, i) =>
        btn(
          'sort:' + i,
          label[key],
          `<div class="lid">${pic(key)}${label[key]}</div><div class="bin">${goal
            .slice(0, s.done)
            .filter((t) => t[1] === i)
            .map((t) => pic(t[0]))
            .join('')}</div>`,
          'basket ' + (s.bad === i ? 'shake' : ''),
        ),
      )
      .join('')}</div></div>`
  }
  if (kind === 'switch' && id === 5) return partyStage(s)
  if (kind === 'choice' && id === 5 && s.correct) return partyScene(true, true, true)
  if (kind === 'find' || kind === 'switch')
    return `<div class="devices">${(kind === 'find' ? ['book', 'tv'] : items).map((k, i) => device(k, kind === 'find' ? (i ? s.correct : s.book) : s.values[i], i)).join('')}</div>`
  if (kind === 'choice')
    return `<div class="board privacy"><div class="situation">${chat(fixed, goal, s.correct)}</div>${options(items, s.picked, true)}</div>`
}
function render() {
  storeStep()
  const kind = row()[0],
    button = kind === 'plan' || kind === 'switch'
  const right = state.correct
  root.innerHTML = `${topBar(r + (right ? 1 : 0))}
 <div class="prompt">${btn('repeat', right ? 'Ouvir o resultado' : 'Ouvir a pergunta de novo', zappy(right ? 'celebrating' : tone === 'error' ? 'thinking' : 'speaking'), 'mascot')}<div class="bubble ${tone}" role="status" aria-live="polite">${say}</div></div>
 <section aria-label="Rodada ${r + 1} de 3" class="panel playground ${right ? 'win' : ''}"><div class="inner" ${busy || right ? 'inert' : ''}>${stageContent()}</div>${right ? '<div class="earned">' + star(true) + '</div>' : ''}</section>
 <footer class="actions">${right ? btn('next', r === 2 ? 'Ver as estrelas' : 'Próxima rodada', (r === 2 ? 'Ver as estrelas' : 'Próxima rodada') + icon('arrow-right'), 'btn primary big') : btn('hint', 'Dica', icon('lightbulb') + '<span>Dica</span>', 'btn sunny') + btn('restart', 'Recomeçar', icon('rotate-ccw') + '<span>Recomeçar</span>', 'btn rose') + (button ? btn('check', 'Conferir', icon('check') + 'Conferir', 'btn primary big', kind === 'plan' && !state.filled.every(Boolean) ? 'disabled' : '') : '')}</footer>`
  if (tone === 'tip' || tone === 'error') {
    const target =
      kind === 'probe'
        ? state.probe && !state.battery
          ? '.missing'
          : '.push'
        : kind === 'plan'
          ? say === cues.order
            ? '.swap'
            : '.slot.fix,.slot:not(.has)'
          : kind === 'sort'
            ? '.stack>.pic'
            : kind === 'switch'
              ? '.device:nth-child(' +
                (row()[6].findIndex((v, i) => v !== state.values[i]) + 1) +
                ')'
              : kind === 'choice'
                ? '.msg'
                : null
    if (target) root.querySelector(target)?.classList.add('guide')
  }
  if (saving) {
    root.querySelector('footer').innerHTML = '<span role="status">Guardando sua estrela…</span>'
    root.querySelector('header .back').disabled = true
  } else if (pending) {
    root.querySelector('.inner').inert = true
    root.querySelector('footer').innerHTML = btn(
      'retry',
      'Tentar salvar de novo',
      icon('rotate-ccw') + 'Tentar salvar de novo',
      'btn primary',
    )
  } else if (busy)
    root.querySelectorAll('.actions button').forEach((b) => {
      b.disabled = true
    })
  if (keyboard && !busy && !modal.open) {
    const focus = right
      ? '.actions [data-go="next"]'
      : tone === 'error'
        ? '.swap.guide,.device.guide,.slot.fix'
        : null
    if (focus) root.querySelector(focus)?.focus({ preventScroll: true })
  }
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

function sea(lit = false) {
  return svg(
    '0 0 600 350',
    rect(0, 0, 600, 350, 0, '#465caa') +
      ball(465, 74, 37, '#fff8d4') +
      ball(478, 65, 33, '#465caa') +
      clouds(32, 73, 0.8) +
      clouds(318, 132, 0.7) +
      clouds(512, 150, 0.72) +
      [1, 2, 3, 4, 5, 6, 7]
        .map((i) => ball(32 + i * 61, 20 + ((i * 109) % 133), 3, white))
        .join('') +
      path(
        'M0 212Q50 170 116 207Q200 152 300 211Q409 171 450 209Q538 159 600 196V300H0Z',
        '#3a74aa',
      ) +
      rect(0, 214, 600, 150, 0, '#2caede') +
      g(0, 222, 1, waves(580, 122, 16)) +
      (lit ? path('M190 115L600 76V262Z', '#fffcae94') + ball(190, 115, 59, '#fffa914d') : '') +
      el(183, 264, 157, 30, '#1689b5') +
      el(183, 252, 152, 33, '#f9c46c') +
      el(183, 244, 146, 31, '#7fd18e') +
      pine(90, 238, 1.1, 1) +
      pine(127, 244, 0.78) +
      beacon(190, 248, 1.28, lit) +
      bush(251, 249, 0.95) +
      bush(98, 256, 0.8) +
      flowers(147, 262) +
      g(0, 0, 1, boat(lit ? 414 : 497, 278, 1.36), lit ? 'class="landed"' : ''),
    'seaView',
  )
}
function dining(places) {
  return `<div class="dining">${svg(
    '0 0 580 360',
    rect(0, 0, 580, 360, 0, '#ffedcd') +
      rect(0, 0, 580, 78, 0, '#cbeef8') +
      clouds(32, 30, 0.83) +
      clouds(470, 43, 0.67) +
      path('M0 50Q180 8 320 71Q482 15 580 34V100H0Z', '#8cd8aa') +
      rect(0, 76, 580, 284, 0, '#d48752') +
      rect(0, 76, 580, 269, 22, '#ffd49a') +
      [1, 2, 3].map((i) => line('M0 ' + (75 + i * 67) + 'h580', '#f3ba75', 3)).join('') +
      path('M0 4Q290 112 580 4', 'none', navy, 3) +
      Array.from({ length: 11 }, (_, i) => {
        const x = 30 + i * 52,
          y = 5 + 215 * (x / 580) * (1 - x / 580)
        return path('M' + x + ' ' + y + 'l14 27 16 -27Z', [yellow, blue, red, leaf][i % 4])
      }).join(''),
  )}${places.map((k) => `<div class="food f${k}">${pic(k)}</div>`).join('')}</div>`
}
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
function chat(txt, goal, ok) {
  const ask = id === 4 && r === 0
  return `<div class="chat"><div class="msg">${ask ? icon('shield-question') : frame(friend(50, 52, 0.56, 1))}<b>${txt}</b></div>
 <div class="polaroid ${ok ? 'safe' : ''}">${svg('0 0 300 159', rect(0, 0, 300, 159, 9, '#a2dff9') + ball(236, 36, 22, yellow) + clouds(10, 55, 0.65) + path('M0 108Q71 53 169 105Q233 56 300 74V160H0Z', '#6fc798') + (ok && id === 5 ? beacon(150, 144, 0.84) + bush(84, 142, 0.84) + bush(204, 144, 0.78) : friend(96, 104, 0.76) + friend(201, 106, 0.8, 1)))}${ok ? icon(id === 5 ? 'pencil' : goal === 'ask' ? 'message-circle' : 'lock-keyhole') : ''}</div></div>`
}
function poster(i) {
  if (i === 0) return sea(true)
  if (i === 1 || i === 5)
    return dining(i === 1 ? ['mat', 'dish', 'glass'] : ['mat', 'dish', 'cake'])
  if (i === 4) return chat('Posso mostrar?', null, false)
  return `<div class="toys">${(i === 2 ? ['ball', 'napkin', 'puzzle', 'dish'] : ['tv', 'radio', 'lamp']).map((k) => pic(k, true)).join('')}</div>`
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
// Envia o que a criança fez, nunca uma indicação de acerto.
function answer() {
  const [kind, , , , items] = row()
  switch (kind) {
    case 'probe':
      return state.picked
    case 'plan':
      return items.length === 2 ? [...state.filled] : state.filled.join('-')
    case 'find':
      return state.picked
    case 'switch':
      return 's' + state.values.join('')
    case 'sort':
      return 's' + state.sorted.join('')
    case 'choice':
      return state.picked
    case 'table':
      return [...state.filled]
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
  tell(row()[3], 'pass')
}
function fail(m) {
  busy = false
  chime(false)
  tell(m, 'error')
}
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms))
async function check() {
  const s = state,
    [kind, , , , items] = row()
  if (kind === 'switch') {
    const index = row()[6].findIndex((v, i) => v !== s.values[i])
    if (index === -1) success()
    else fail({ tv: cues.tv, lamp: cues.light, radio: cues.music }[items[index]])
  } else if (kind === 'plan' && s.filled.every(Boolean)) {
    const guard = ++seq
    busy = true
    s.battery = r === 2
    s.light = r === 1
    s.lit = false
    for (const [index, k] of s.filled.entries()) {
      s.at = index
      s.wrong = -1
      if (k === 'press') s.lit = !!(s.battery && s.light)
      else if (s[k]) {
        s.wrong = index
        fail(s.filled.includes('light') ? cues.need : cues.extra)
        return
      } else s[k] = true
      tell(prompts.show, '', false)
      await wait(matchMedia('(prefers-reduced-motion:reduce)').matches ? 220 : 780)
      if (guard !== seq) return
      if (k === 'press' && !s.lit) {
        s.wrong = 0
        if (s.filled[1] === (r === 2 ? 'light' : 'battery')) fail(cues.order)
        else {
          s.wrong = 1
          fail(cues.extra)
        }
        return
      }
    }
    if (s.lit) success()
    else fail(cues.half)
  }
}
function handle(action) {
  const [cmd, k] = action.split(':'),
    i = Number(k)
  if (cmd === 'listen') {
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
    if (state.correct) return speak(row()[3])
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
    music(false)
    port.postMessage({ type: 'exit' })
    return
  }
  if (cmd === 'retry' && pending) return submit()
  if (cmd === 'map') return map()
  if (cmd === 'open') return enter(i)
  if (cmd === 'close') {
    modal.close()
    return
  }
  if (cmd === 'adult') {
    music(false)
    return openInfo()
  }
  if (cmd === 'replay') {
    r = 0
    return start()
  }
  if (cmd === 'play' || cmd === 'restart') {
    music(false)
    return start(cmd === 'play')
  }
  if (busy) return
  if (cmd === 'next' && state.correct) {
    music(false)
    if (r === 2) return finish()
    r++
    return start()
  }
  if (view !== 'game' || state.correct) return
  const s = state,
    [kind, , , , items, goal, fixed] = row()
  if (cmd === 'hint') {
    s.helped = true
    let m = row()[2]
    if (kind === 'probe') m = s.battery ? prompts.half : s.probe ? cues.empty : row()[1]
    if (kind === 'plan')
      m =
        s.wrong >= 0 && s.filled.includes('battery') && s.filled.includes('light')
          ? cues.need
          : s.wrong >= 0
            ? s.filled[0] === 'press' && s.filled[1] === (r === 1 ? 'battery' : 'light')
              ? cues.order
              : cues.extra
            : s.filled.every(Boolean)
              ? cues.ready
              : s.filled.some(Boolean)
                ? m
                : cues.first
    if (kind === 'table' && s.filled.length) m = cues.another
    if (kind === 'sort') m = cues[items[goal[s.done][1]]]
    if (kind === 'switch') m = cues.lever
    return tell(m, 'tip')
  }
  if (cmd === 'check') return check()
  if (cmd === 'press' && kind === 'probe') {
    if (s.battery) {
      s.lit = true
      s.picked = 'battery'
      return success()
    }
    s.probe = true
    tell(prompts.probe)
    return
  }
  if (cmd === 'undo' || cmd === 'swap') {
    if (cmd === 'swap') s.filled.reverse()
    else s.filled[i] = null
    resetPlan()
    return tell(instruction(), '', false)
  }
  function resetPlan() {
    s.battery = r === 2
    s.light = r === 1
    s.at = -1
    s.wrong = -1
    s.lit = false
  }
  if (cmd === 'device') {
    if (kind === 'find') {
      s.picked = i ? 'tv' : 'book'
      if (!i) {
        s.book = true
        fail(prompts.read)
      } else success()
      return
    }
    s.values[i] = 1 - s.values[i]
    if (items[i] === 'radio') music(s.values[i])
    tell(instruction(), '', false)
    return
  }
  if (cmd === 'sort') {
    const [, dest] = goal[s.done]
    if (dest !== i) {
      s.bad = i
      fail(cues[items[dest]])
      return
    }
    s.bad = -1
    s.sorted ??= goal.slice(0, s.done).map(([, dest]) => dest)
    s.sorted.push(i)
    s.done++
    if (s.done === goal.length) return success()
    tell(instruction(), '', false)
    if (auto) speak(label[goal[s.done][0]])
    return
  }
  if (cmd === 'pick') {
    s.picked = k
    if (kind === 'probe') {
      if (k !== 'battery') return fail(prompts.present)
      s.battery = true
      return tell(prompts.half)
    }
    if (kind === 'plan') {
      if (s.filled.includes(k)) {
        s.filled[s.filled.indexOf(k)] = null
      } else if (s.filled.includes(null)) s.filled[s.filled.indexOf(null)] = k
      else if (s.wrong >= 0) s.filled[s.wrong] = k
      else return tell(cues.full, 'tip')
      resetPlan()
      tell(instruction(), '', false)
      if (auto && s.filled.includes(k))
        speak(label[k], ...(s.filled.every(Boolean) ? [cues.ready] : []))
    }
    if (kind === 'table') {
      if (k !== goal[s.filled.length + fixed])
        return fail(goal.slice(0, s.filled.length + fixed).includes(k) ? cues.used : prompts.order)
      s.filled.push(k)
      if (s.filled.length + fixed === goal.length) return success()
      tell(instruction(), '', false)
      if (auto) speak(label[k])
    }
    if (kind === 'choice') {
      if (k === goal) return success()
      fail(row()[7])
    }
  }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-go]')
  if (!b || b.disabled) return
  keyboard = e.detail === 0
  const act = b.dataset.go
  handle(act)
  if (keyboard && !modal.open && !busy && !['adult', 'close', 'shelf', 'resetAsk'].includes(act)) {
    const next =
      root.querySelector('.actions [data-go="next"]') ||
      (view === 'map'
        ? root.querySelector('.node[aria-current=step],.islandPlay')
        : view === 'finish'
          ? root.querySelector('.finish button')
          : view === 'intro'
            ? root.querySelector('[data-go="play"]')
            : root.querySelector('.swap.guide,.device.guide,.slot.fix') ||
              root.querySelector('[data-go="' + act + '"]:enabled') ||
              root.querySelector('.inner button:enabled'))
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
