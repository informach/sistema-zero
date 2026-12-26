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
      a = friend(40, 47, 0.58, 2) + friend(74, 67, 0.35)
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

