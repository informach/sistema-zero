// Computação da Faísca, básico: o que está no palco de cada rodada. A barra, a fala, o pé, as janelas e
// o fim vêm da `computacao-comum/tela.js`; os desenhos de todos os níveis e a abertura, do `ilhas.js`.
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
function chat(txt, goal, ok) {
  const ask = id === 4 && r === 0
  return `<div class="chat"><div class="msg${guiando() ? ' guia' : ''}">${ask ? icon('shield-question') : frame(friend(50, 52, 0.56, 1))}<b>${txt}</b></div>
 <div class="polaroid ${ok ? 'safe' : ''}">${svg('0 0 300 159', rect(0, 0, 300, 159, 9, '#a2dff9') + ball(236, 36, 22, yellow) + clouds(10, 55, 0.65) + path('M0 108Q71 53 169 105Q233 56 300 74V160H0Z', '#6fc798') + (ok && id === 5 ? beacon(150, 144, 0.84) + bush(84, 142, 0.84) + bush(204, 144, 0.78) : friend(96, 104, 0.76) + friend(201, 106, 0.8, 1)))}${ok ? icon(id === 5 ? 'pencil' : goal === 'ask' ? 'message-circle' : 'lock-keyhole') : ''}</div></div>`
}

// ── A rodada ──
/** O que só o teste mostra: a figura da vez, a que não deu certo e as peças que o plano já pôs. */
const parado = () => ({
  at: -1,
  wrong: -1,
  lit: false,
  light: r < 2,
  battery: tipo() === 'plan' && r === 2,
})
function fresh() {
  const kind = tipo()
  return {
    filled: kind === 'plan' ? [null, null] : [],
    values: kind === 'switch' ? [...row()[5]] : [],
    picked: '',
    probe: false,
    book: false,
    done: 0,
    ...(id === 0 ? parado() : {}),
  }
}
/** O rascunho deste navegador, se ainda servir à rodada. */
function guardado({ kind, 4: itens = [], 5: alvo = [], 6: prontos }, v) {
  const { filled, values, done } = v
  if (kind === 'probe') return { probe: v.probe === true, battery: v.probe && v.battery === true }
  if (kind === 'find') return { book: v.book === true }
  if (kind === 'sort') return integer(done, 0, alvo.length - 1) ? { done } : undefined
  if (kind === 'switch')
    return Array.isArray(values) &&
      values.length === itens.length &&
      values.every((ligado) => ligado === 0 || ligado === 1)
      ? { values: [...values] }
      : undefined
  if (kind === 'table')
    return Array.isArray(filled) &&
      filled.length + prontos < alvo.length &&
      filled.every((k, i) => alvo[i + prontos] === k)
      ? { filled: [...filled] }
      : undefined
  if (kind === 'plan')
    return Array.isArray(filled) &&
      filled.length === 2 &&
      filled.every((k) => k === null || itens.includes(k))
      ? { filled: [...filled] }
      : undefined
  return {}
}
const ready = () => tipo() !== 'plan' || s.filled.every(Boolean)
const falta = () =>
  s.filled.some(Boolean) ? 'Falta uma figura no plano.' : 'Faltam duas figuras no plano.'

/** O próximo passo, sem dar a resposta. */
function dica() {
  const [, , pista, , itens, alvo] = row()
  switch (tipo()) {
    case 'probe':
      return s.probe && !s.battery ? cues.empty : cues.tap
    case 'plan':
      if (s.wrong >= 0 && s.filled.includes('battery') && s.filled.includes('light'))
        return cues.need
      if (s.wrong >= 0)
        return s.filled[0] === 'press' && s.filled[1] === (r === 1 ? 'battery' : 'light')
          ? cues.order
          : cues.extra
      if (ready()) return cues.ready
      return s.filled.some(Boolean) ? pista : cues.first
    case 'table':
      return s.filled.length ? cues.another : pista
    case 'sort':
      return cues[itens[alvo[s.done][1]]]
    case 'switch':
      return cues.lever
    default:
      return pista
  }
}

// ── O palco ──
/** O farol com o lugar da lâmpada e o da pilha. */
function farol() {
  const falta = guiando() && tipo() === 'probe' && s.probe && !s.battery
  return (
    sea(s.lit) +
    '<div class="encaixes" role="img" aria-label="' +
    (s.light ? 'Com lâmpada' : 'Sem lâmpada') +
    ', ' +
    (s.battery ? 'com pilha' : 'sem pilha') +
    '. Luz ' +
    (s.lit ? 'acesa' : 'apagada') +
    '">' +
    ['light', 'battery']
      .map((k) =>
        s[k]
          ? '<div class="encaixe">' + pic(k) + '</div>'
          : '<div class="encaixe vazio' + (falta ? ' guia' : '') + '">' + pic(k) + '<b>?</b></div>',
      )
      .join('') +
    '</div>'
  )
}
const apertar = () =>
  btn(
    'press',
    'Apertar o botão vermelho',
    pic('press') + '<span>Apertar</span>',
    'peca grande' + (guiando() ? ' guia' : ''),
  )
function plano() {
  return (
    '<div class="plano">' +
    lugares(s.filled, ready() && !busy && !s.won ? trocar() : seta, s.at) +
    '</div>' +
    opcoes(
      row()[4].map((k) => {
        const n = s.filled.indexOf(k)
        return peca(k, n < 0 ? '' : 'on', {
          marca: n < 0 ? '' : '<b class="marca">' + (n + 1) + '</b>',
        })
      }),
    )
  )
}
function receita() {
  const [, , , , itens, alvo, prontos] = row(),
    postas = alvo.slice(0, prontos).concat(s.filled)
  return mesa(
    dining(postas),
    '<div class="plano" role="img" aria-label="Plano: ' +
      alvo.map((k) => label[k]).join(', ') +
      '. ' +
      postas.length +
      ' de ' +
      alvo.length +
      ' passos feitos.">' +
      alvo
        .map((k, i) =>
          i < postas.length
            ? '<span class="vaga feita">' + pic(k) + marcaDeFeito + '</span>'
            : '<span class="vaga' +
              (guiando() && i === postas.length ? ' guia' : '') +
              '">' +
              pic(k) +
              '</span>',
        )
        .join(seta) +
      '</div>' +
      opcoes(
        itens.map((k) => (postas.includes(k) ? peca(k, 'used', { marca: marcaDeFeito }) : peca(k))),
      ),
  )
}
function separar() {
  const [, , , , caixas, objetos] = row(),
    [k] = objetos[s.done] ?? []
  return (
    '<div class="separar"><div class="vez">' +
    (k
      ? '<span class="' +
        (guiando() ? 'guia' : '') +
        '">' +
        pic(k) +
        '</span><b>' +
        label[k] +
        '</b>'
      : star(true)) +
    '<div class="bolinhas">' +
    objetos.map((_, i) => '<i class="' + (i < s.done ? 'cheia' : '') + '"></i>').join('') +
    '</div></div><div class="caixas">' +
    caixas
      .map((nome, i) =>
        btn(
          'sort:' + i,
          label[nome],
          '<span class="tampa">' +
            pic(nome) +
            '<span>' +
            label[nome] +
            '</span></span><span class="dentro">' +
            objetos
              .slice(0, s.done)
              .filter(([, caixa]) => caixa === i)
              .map(([dentro]) => pic(dentro))
              .join('') +
            '</span>',
          'caixa' + (bad === 'sort:' + i ? ' bad' : ''),
        ),
      )
      .join('') +
    '</div></div>'
  )
}
function aparelho(k, ligado, i) {
  const estado = (ligado ? 'Ligad' : 'Desligad') + (k === 'tv' ? 'a' : 'o'),
    comum = k === 'book',
    guia = guiando() && tipo() === 'switch' && row()[6].findIndex((v, n) => v !== s.values[n]) === i
  return btn(
    'device:' + i,
    label[k] + (comum ? '' : ', ' + estado),
    pic(k, ligado) +
      (comum
        ? '<span>Livro</span>'
        : '<span class="estado">' + icon('power') + '<span>' + estado + '</span></span>'),
    'peca aparelho' + (ligado ? ' on' : '') + (guia || bad === 'device:' + i ? ' bad' : ''),
    false,
    'data-voice="' + label[k] + '"' + (comum ? '' : ' aria-pressed="' + !!ligado + '"'),
  )
}
const aparelhos = (lista) => '<div class="aparelhos">' + lista.join('') + '</div>'
function scene() {
  const [, , , , itens, alvo, recado] = row()
  switch (tipo()) {
    case 'probe':
      return mesa(
        farol(),
        s.probe && !s.battery ? opcoes(['battery', 'light'].map((k) => peca(k))) : apertar(),
      )
    case 'plan':
      return mesa(farol(), plano())
    case 'table':
      return receita()
    case 'sort':
      return separar()
    case 'find':
      return aparelhos([aparelho('book', s.book, 0), aparelho('tv', s.won, 1)])
    case 'switch': {
      const lista = aparelhos(itens.map((k, i) => aparelho(k, s.values[i], i)))
      return id === 5 ? mesa(partyScene(...s.values), lista) : lista
    }
    default:
      if (id === 5 && s.won) return partyScene(true, true, true)
      return mesa(
        chat(recado, alvo, s.won),
        opcoes(
          itens.map((k) =>
            peca(k, s.won && s.picked === k ? 'used deitada' : 'deitada', {
              desenho: illustrate(k),
            }),
          ),
          'em-pe',
        ),
      )
  }
}

// ── As jogadas. `true` diz que a resposta já saiu ──
function move(k, a) {
  const [, , , , itens, alvo, prontos, engano] = row()
  if (k === 'press') {
    if (s.battery) {
      s.lit = true
      s.picked = 'battery'
      win()
      return true
    }
    s.probe = true
    say = prompts.probe
  }
  if (k === 'undo' || k === 'swap') {
    if (k === 'swap') s.filled.reverse()
    else s.filled[a] = null
    Object.assign(s, parado())
    if (ready()) say = cues.ready
  }
  if (k === 'device') {
    if (tipo() === 'find') {
      s.picked = a ? 'tv' : 'book'
      s.book = !a
      if (a) win()
      else {
        persist()
        fail(prompts.read)
      }
      return true
    }
    s.values[a] = 1 - s.values[a]
    if (itens[a] === 'radio') music(s.values[a])
  }
  if (k === 'sort') {
    if (alvo[s.done][1] !== a) {
      fail(prompts.box[itens[a]], 'sort:' + a)
      return true
    }
    s.done++
    if (s.done === alvo.length) {
      win()
      return true
    }
  }
  return k === 'pick' && escolher(a, alvo, prontos, engano)
}
function escolher(k, alvo, prontos, engano) {
  const errou = (t) => {
    fail(t, 'pick:' + k)
    return true
  }
  switch (tipo()) {
    case 'probe':
      if (k !== 'battery') return errou(prompts.present)
      s.battery = true
      say = prompts.half
      return false
    case 'plan': {
      const onde = s.filled.indexOf(k),
        vaga = s.filled.indexOf(null)
      if (onde >= 0) s.filled[onde] = null
      else if (vaga >= 0) s.filled[vaga] = k
      else if (s.wrong >= 0) s.filled[s.wrong] = k
      else {
        tell(cues.full)
        return true
      }
      Object.assign(s, parado())
      if (ready()) say = cues.ready
      return false
    }
    case 'table': {
      const feitos = s.filled.length + prontos
      if (k !== alvo[feitos])
        return errou(alvo.slice(0, feitos).includes(k) ? cues.used : prompts.order)
      s.filled.push(k)
      if (feitos + 1 < alvo.length) return false
      break
    }
    default:
      s.picked = k
      if (k !== alvo) return errou(engano)
  }
  win()
  return true
}
function check() {
  if (tipo() === 'switch') {
    const i = row()[6].findIndex((v, n) => v !== s.values[n])
    if (i < 0) return win()
    return fail({ tv: cues.tv, lamp: cues.light, radio: cues.music }[row()[4][i]], 'device:' + i)
  }
  const quadros = testar(s.filled)
  Object.assign(s, parado())
  // O último quadro fica um instante na tela antes da resposta.
  return animate(
    (i) => i < quadros.length && Object.assign(s, quadros[i].s),
    quadros.length + 1,
    () => {
      const { erro, marca } = quadros.at(-1)
      s.at = -1
      if (erro) fail(erro, marca)
      else win()
    },
    600,
    220,
  )
}
/** O que acontece a cada figura do plano, até a luz acender ou até a que não deu certo. */
function testar(plano) {
  const quadros = [],
    { light, battery } = parado(),
    farol = { light, battery }
  for (const [at, k] of plano.entries()) {
    let erro = '',
      wrong = -1
    if (k === 'press') {
      if (!farol.light || !farol.battery) {
        const depois = plano[1] === (r === 2 ? 'light' : 'battery')
        wrong = depois ? 0 : 1
        erro = depois ? cues.early : cues.twice
      }
    } else if (farol[k]) {
      wrong = at
      erro = plano.includes('light') ? cues.noPress : cues.twice
    } else farol[k] = true
    quadros.push({
      s: { at, wrong, ...farol, lit: k === 'press' && !erro },
      erro,
      marca: erro === cues.early ? 'swap' : 'undo:' + wrong,
    })
    if (erro) break
  }
  return quadros
}
/** Vai para a conta o que a criança fez, nunca uma indicação de acerto. */
function answer(game, round, { filled, picked, values }) {
  const { kind, 4: itens, 5: alvo } = games[game].rounds[round]
  switch (kind) {
    case 'plan':
      return itens.length === 2 ? [...filled] : filled.join('-')
    case 'table':
      return [...filled]
    case 'switch':
      return 's' + values.join('')
    case 'sort':
      // Cada objeto só entra na caixa dele: a ordem das caixas é a dos objetos guardados.
      return 's' + alvo.map(([, caixa]) => caixa).join('')
    default:
      return picked
  }
}

// ── O que este nível tem de seu na tela comum ──
const brinquedos = (...ks) =>
  '<div class="brinquedos">' + ks.map(([k, on]) => pic(k, on)).join('') + '</div>'
Object.assign(nivel, {
  acao: () => (['plan', 'switch'].includes(tipo()) ? { nome: 'Conferir', icone: 'check' } : null),
  antes: () => tipo() === 'choice' && row()[6],
  decidir: () => ['choice', 'sort'].includes(tipo()),
  leitura: () => tipo() === 'sort' && !s.won && label[row()[5][s.done][0]],
  // A pergunta do lugar vazio aparece junto da primeira.
  pergunta() {
    const [, pergunta] = row()
    if (tipo() !== 'probe' || !s.probe) return pergunta
    return s.won
      ? fala.feita(pergunta)
      : [fala.feita(pergunta), s.battery ? prompts.half : prompts.probe]
  },
  dica,
  tocou(k, a) {
    if (k === 'sort') return label[row()[5][s.done][0]]
    return k === 'pick' && tipo() !== 'probe' && s.filled.includes(a) && label[a]
  },
  aoAbrir: () => music(false),
  pecaDaDemo: (k) =>
    '<div class="peca' +
    (k === 'press' ? ' grande">' : '">') +
    pic(k) +
    '<span>' +
    (k === 'press' ? 'Apertar' : label[k]) +
    '</span></div>',
  demos: [
    {
      pecas: ['press'],
      cenas: [() => sea(false), () => sea(true)],
      passos: [[0, 'Toque no botão e veja o que acontece no farol!', 1]],
    },
    {
      pecas: ['glass', 'cake'],
      cenas: [() => dining([]), () => dining(['glass']), () => dining(['glass', 'cake'])],
      passos: [
        [0, 'Toque em uma peça. Ela vai para a mesa!', 1],
        [1, 'Depois, toque na próxima.', 2],
      ],
    },
    {
      pecas: ['play', 'table'],
      cenas: [() => brinquedos(['cake'], ['lamp', true]), () => brinquedos(['lamp', true])],
      passos: [[1, 'Olhe a peça e toque na caixa dela.', 1]],
    },
    {
      pecas: ['lamp'],
      cenas: [() => brinquedos(['lamp', false]), () => brinquedos(['lamp', true])],
      passos: [
        [0, 'Toque no aparelho. Ele liga!', 1],
        [0, 'Toque de novo. Ele desliga!', 0],
      ],
    },
    {
      pecas: ['book', 'ball'],
      cenas: [() => chat('Vamos jogar bola?', null, false)],
      passos: [[1, 'Ouça o recado e toque no que você escolher.', 0]],
    },
    {
      pecas: ['lamp'],
      cenas: [() => partyScene(false, false), () => partyScene(true, false)],
      passos: [[0, 'Toque no aparelho e veja a festa mudar!', 1]],
    },
  ],
})

comecar()
