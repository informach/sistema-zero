// Computação da Faísca, intermediário: o que está no palco de cada rodada. A barra, a fala, o pé, as
// janelas e o fim vêm da `computacao-comum/tela.js`; os desenhos, as peças e a abertura, do `../ilhas.js`.
const pic = (k) => svg('0 0 100 100', symbol(k), 'pic')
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
const canvas = (body) => svg('0 0 600 360', body, 'painting')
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
const CONVITES = ['ball', 'cake']
/** As figuras que cabem nos dois lugares do plano. */
const SONS = {
  duo: ['foot', 'clap'],
  pair: ['foot', 'clap'],
  lights: ['sun', 'moon'],
  send: ['bell', 'clap'],
}
/** O que está no palco para copiar ou completar. */
const MODELOS = {
  duo: ['clap', 'foot'],
  pair: ['clap', 'foot', 'clap', 'foot'],
  swap: ['clap', 'foot', 'clap', 'foot'],
  light: ['sun', 'moon', 'sun', 'moon'],
  foot: ['paw', 'shoe', 'paw', 'shoe'],
  lights: ['moon', 'sun', 'moon', 'sun'],
}
/** A resposta das rodadas de um toque só. */
const CERTAS = {
  light: 'sun',
  foot: 'shoe',
  door: 'bell',
  screen: 'bell',
  visitor: 'knock',
  feet: 'step',
  desk: 'up',
}
const convite = () => (data.invite === 'cake' ? 'cake' : 'ball')
const lanche = () => convite() === 'cake'

/** O que toca agora: `at` é a nota da vez, `sample` o combinado que se ouve e `diff` o que saiu errado. */
const parado = () => ({ at: -1, tocando: null, sample: '', diff: [] })
const fresh = () => ({
  picks: [null, null],
  marked: [],
  used: [],
  change: '',
  card: '',
  rest: false,
  pause: '',
  opened: false,
  lamp: false,
  picked: '',
  ...parado(),
})
/** O rascunho deste navegador, só com o que ainda serve à rodada. */
function guardado({ kind }, v) {
  const lista = (nome) => (Array.isArray(v[nome]) ? v[nome] : []),
    um = (nome, opcoes) => (opcoes.includes(v[nome]) ? v[nome] : ''),
    change = um('change', ['bell', 'drum']),
    rest = v.rest === true
  return {
    picks: [0, 1].map((i) => (SONS[kind]?.includes(lista('picks')[i]) ? v.picks[i] : null)),
    marked: change ? [...new Set(lista('marked').filter((n) => integer(n, 0, 3)))].slice(0, 2) : [],
    used: lista('used')
      .filter((k) => ['tablet', 'keys'].includes(k))
      .slice(0, 1),
    change,
    card: um('card', CONVITES),
    rest,
    pause: rest ? um('pause', ['far', 'stretch']) : '',
    opened: v.opened === true,
    lamp: v.lamp === true,
  }
}
const ready = () =>
  tipo() === 'swap' ? !!s.change && s.marked.length === 2 : s.picks.every(Boolean)
/** O que falta antes de conferir ou enviar. */
function falta() {
  const t = tipo(),
    n = s.picks.filter(Boolean).length
  if (t === 'swap') {
    if (!s.change) return 'Falta escolher o sino ou o tambor.'
    return s.marked.length ? 'Falta marcar mais um lugar.' : 'Falta marcar dois lugares.'
  }
  if (t === 'pair') return 'Falta escolher um par.'
  if (t === 'lights') return n ? 'Falta uma luz.' : 'Faltam duas luzes.'
  return n ? 'Falta um som.' : 'Faltam dois sons.'
}
const PLANOS = ['duo', 'pair', 'lights', 'swap']
/** O que o Zappy pede agora: a pergunta ou o próximo passo. */
function recado() {
  const t = tipo()
  if (t === 'save' && s.card) return s.card === 'ball' ? cues.saveBall : cues.saveCake
  if (t === 'send') {
    if (ready()) return cues.readySend
    if (s.picks.some(Boolean)) return cues.one
    return lanche() ? cues.sendCake : cues.sendBall
  }
  if (PLANOS.includes(t) && ready()) return cues.ready
  if (t === 'swap' && s.change) {
    if (s.change === 'drum') return s.marked.length ? cues.drumAgain : cues.drumPredict
    return s.marked.length ? cues.bellAgain : cues.predict
  }
  if (t === 'rest' && s.rest) {
    if (!s.pause) return cues.breakAsk
    return s.pause === 'far' ? cues.restFar : cues.restMove
  }
  if (t === 'read' && s.opened) return cues.read
  if (t === 'both' && s.used.length) return s.used.includes('keys') ? cues.pad : cues.keyboard
  if (s.picks.some(Boolean)) return t === 'lights' ? cues.nextSun : cues.nextFoot
  return row()[1]
}
/** As perguntas da rodada: a segunda aparece junto da primeira. */
function perguntas() {
  const t = tipo(),
    [, q] = row()
  if (t === 'send') return [lanche() ? cues.sendCake : cues.sendBall]
  const depois =
    (t === 'save' && s.card && (s.card === 'ball' ? cues.saveBall : cues.saveCake)) ||
    (t === 'swap' && s.change && (s.change === 'drum' ? cues.drumPredict : cues.predict)) ||
    (t === 'rest' && s.rest && cues.breakAsk) ||
    (t === 'read' && s.opened && cues.read)
  return depois ? [fala.feita(q), depois] : [q]
}
/** O próximo passo, sem dar a resposta. */
function dica() {
  const t = tipo()
  if (t === 'swap' && s.change) return cues.predictTip
  if (t === 'rest' && s.rest) return s.pause ? recado() : cues.pauseTip
  if (t === 'read' && s.opened) return lanche() ? cues.hintCake : cues.hintBall
  if (t === 'save' && s.card) return cues.keep
  if (t === 'send') return lanche() ? cues.forCake : cues.forBall
  if (t === 'both' && s.used.length) return recado()
  if (String(bad).startsWith('undo:')) return cues.retry
  return row()[2]
}
/** O lugar do palco de que a dica e o engano falam. */
function alvo() {
  const t = tipo()
  if (!guiando()) return ''
  if (t === 'send') return 'combinado'
  if (t === 'both') return s.used.includes('tablet') ? 'keys' : 'tablet'
  if (t === 'keys') return 'keys'
  if (t === 'foot' || t === 'light') return 'buraco'
  if (id === 0) return 'partitura'
  if ((t === 'read' && !s.opened) || (t === 'save' && s.card)) return 'caixa'
  return 'opcoes'
}
const guia = (onde) => (alvo() === onde ? ' guia' : '')

// ── O palco ──
const pintura = (desenho, nome) =>
  '<div role="img" aria-label="' + nome + '">' + canvas(desenho) + '</div>'
const escolher = (...ks) =>
  opcoes(
    ks.map((k) => peca(k, s.won && s.picked === k ? 'used' : '')),
    guia('opcoes'),
  )
const duasVoltas = '<b class="voltas" aria-label="Duas voltas">' + icon('repeat-2') + '2×</b>'

/** As figuras do palco, que se copiam, se completam ou, na troca do som, se marcam. */
function partitura() {
  const t = tipo(),
    marcando = t === 'swap' && s.change,
    buraco = { light: 2, foot: 3 }[t] ?? -1
  return (
    '<div class="partitura' +
    (t === 'light' || t === 'lights' ? ' luzes' : '') +
    guia('partitura') +
    '">' +
    MODELOS[t]
      .map((k, i) => {
        const marcada = marcando && s.marked.includes(i),
          vazia = i === buraco && !s.won,
          mostra = marcada ? s.change : k,
          cls =
            'nota' +
            (s.at === i ? ' agora' : '') +
            (vazia ? ' buraco' + guia('buraco') : '') +
            (marcada ? ' marcada' : '') +
            (s.won ? ' acesa' : '') +
            (s.diff.includes(i) ? ' errada' : '')
        if (marcando)
          return btn(
            'mark:' + i,
            'Lugar ' + (i + 1) + ', ' + label[mostra],
            pic(mostra),
            cls + ' desenho',
            false,
            'aria-pressed="' + marcada + '"',
          )
        return (
          '<span class="' +
          cls +
          '" role="img" aria-label="' +
          (vazia ? 'Qual figura?' : label[mostra]) +
          '">' +
          (vazia ? '?' : pic(mostra)) +
          '</span>'
        )
      })
      .join('') +
    '</div>'
  )
}
/** O par que vai tocar duas vezes, na troca do som. */
const par = () =>
  '<div class="plano">' +
  (s.change && !s.won
    ? btn(
        'change',
        cues.change,
        pic(s.change) + '<b class="tirar">' + icon('rotate-ccw') + '</b>',
        'vaga desenho cheia',
      )
    : '<span class="vaga cheia">' + pic(s.change || 'clap') + '</span>') +
  seta +
  '<span class="vaga cheia">' +
  pic('foot') +
  '</span>' +
  duasVoltas +
  '</div>'
/** Quantos lugares já foram marcados. */
const lugaresMarcados = () =>
  '<div class="marcados">' +
  pic(s.change) +
  [0, 1]
    .map((i) => (s.marked.length > i ? '<b class="feita">' + icon('check') + '</b>' : '<b>?</b>'))
    .join('') +
  '</div>'
function musica() {
  const t = tipo(),
    fundo = { foot: trailArt, light: () => lightsArt(s.won, s.at) }[t === 'lights' ? 'light' : t],
    cena =
      canvas((fundo ?? stageBg)()) +
      partitura() +
      (id === 0 && !s.won && !(t === 'swap' && s.change)
        ? btn('model', cues.listen, icon('play') + 'Modelo', 'modelo')
        : '')
  let lado = ''
  if (t === 'duo' || t === 'lights')
    lado =
      '<div class="plano">' +
      lugares(s.picks, ready() && s.picks[0] !== s.picks[1] && !busy && !s.won ? trocar() : seta) +
      (t === 'lights' ? duasVoltas : '') +
      '</div>' +
      escolher(...SONS[t])
  else if (t === 'pair')
    lado = [
      ['foot', 'clap'],
      ['clap', 'foot'],
    ]
      .map((dois, i) => {
        const escolhido = s.picks[0] === dois[0]
        return btn(
          'pair:' + i,
          dois.map((k) => label[k]).join(', ') + ', duas vezes',
          dois.map((k) => pic(k)).join('') + duasVoltas,
          'par' +
            (escolhido ? (s.won ? ' used' : ' on') : '') +
            (bad === 'pair:' + i ? ' bad' : ''),
          false,
          'aria-pressed="' + escolhido + '"',
        )
      })
      .join('')
  else if (t === 'swap') lado = par() + (s.change ? lugaresMarcados() : escolher('bell', 'drum'))
  else lado = escolher(...(t === 'light' ? ['moon', 'sun'] : ['shoe', 'paw']))
  if (s.tocando)
    lado +=
      '<div class="fita">' +
      s.tocando
        .map((k, i) => '<span class="' + (s.at === i ? 'agora' : '') + '">' + pic(k) + '</span>')
        .join('') +
      '</div>'
  return mesa(cena, lado)
}
/** O tablet, que se toca na tela, e o computador, que se toca nas teclas. */
function maquina(qual) {
  const teclado = qual === 'keys',
    tocou = s.used.includes(qual) || s.won,
    errou = [s.at, bad].includes(qual + ':bell'),
    soa = tocou ? 'drum' : errou ? 'bell' : '',
    teclas = (teclado ? ['drum', 'bell'] : ['bell', 'drum'])
      .map((k) => peca(k, tocou && k === 'drum' ? 'used' : '', { comando: qual + ':' + k }))
      .join('')
  return (
    '<div role="group" aria-label="' +
    label[qual] +
    '" class="maquina ' +
    qual +
    '"><div class="nome' +
    (tocou ? ' tocou' : '') +
    '">' +
    icon(teclado ? 'keyboard' : 'monitor') +
    label[qual] +
    (tocou ? icon('check') : '') +
    '</div><div class="visor' +
    (soa ? ' soa' : '') +
    (teclado ? '' : guia(qual)) +
    '">' +
    (teclado
      ? btn('monitor', 'Tela do computador', soa ? pic(soa) : icon('music'), 'monitor desenho')
      : teclas) +
    '</div>' +
    (teclado ? '<div class="teclado' + guia(qual) + '">' + teclas + '</div>' : '') +
    '</div>'
  )
}
function casa() {
  const t = tipo(),
    cena = pintura(
      house(s.won, s.lamp) + (s.at >= 0 ? ringing() : ''),
      s.won
        ? 'Debinha abriu a porta.'
        : s.lamp
          ? 'A luz acendeu. A porta continua fechada.'
          : 'A porta está fechada.',
    ),
    botoes = escolher(
      ...{ door: ['lamp', 'bell'], screen: ['bell', 'lamp'], visitor: ['lamp', 'knock'] }[t],
    )
  return t === 'door'
    ? mesa(cena + '<div class="campainha">' + botoes + '</div>')
    : mesa(cena, '<div class="telinha">' + botoes + '</div>')
}
function cantinho() {
  const t = tipo(),
    altura = t === 'desk' ? (s.won ? 58 : bad ? 109 : 97) : 66,
    cena = pintura(
      (s.pause === 'far' ? farArt() : room(r > 0 || s.won, altura, !!s.pause)) +
        (t === 'desk' && !s.won ? eyeLine() : ''),
      s.pause
        ? 'Debinha no jardim.'
        : t === 'feet' && !s.won
          ? 'Debinha está com os pés no ar.'
          : t === 'desk' && !s.won
            ? 'Debinha está com a tela baixa.'
            : 'Debinha com apoio nos pés e a tela na altura do olhar.',
    )
  if (s.pause) return mesa(cena)
  if (s.rest)
    return mesa(
      cena,
      opcoes(
        ['far', 'stretch'].map((k) =>
          peca(k, 'pausa', {
            comando: 'pause:' + k,
            nome: cues[k],
            desenho: canvas(k === 'far' ? farArt() : room(true, 58, true)),
          }),
        ),
        guia('opcoes'),
      ),
    )
  return mesa(
    cena,
    escolher(...{ feet: ['ball', 'step'], desk: ['up', 'down'], rest: ['video', 'rest'] }[t]),
  )
}
const recibo = (...ks) =>
  '<div class="recibo">' + ks.map((k) => pic(k)).join('') + icon('check') + '</div>'
/** Tocar num combinado faz ouvir os dois sons dele. */
const combinado = (desenho, som) => {
  const agora = (i) => (s.sample === som && s.at === i ? 'agora' : ''),
    deste = desenho === convite()
  return btn(
    'sample:' + som,
    desenho === 'ball' ? cues.forBall : cues.forCake,
    pic(desenho) +
      icon('arrow-right') +
      [0, 1].map((i) => '<span class="' + agora(i) + '">' + pic(som) + '</span>').join('') +
      icon('volume-2'),
    'combinado' + (deste ? ' deste' + guia('combinado') : ''),
  )
}
function enviar() {
  if (s.won)
    return mesa(
      pintura(picnic(true, convite(), true), lanche() ? cues.receivedCake : row()[3]),
      recibo(...s.picks),
    )
  return mesa(
    '<div class="combinados"><div class="pedido">' +
      pic(convite()) +
      '<b>' +
      (lanche() ? 'Lanche' : 'Jogar bola') +
      '</b></div>' +
      combinado('ball', 'clap') +
      combinado('cake', 'bell') +
      '</div>',
    '<div class="plano">' +
      lugares(s.picks, seta, s.sample ? -1 : s.at) +
      '</div>' +
      escolher(...SONS.send),
  )
}
function caixa() {
  const guardando = tipo() === 'save'
  let cena = pintura(
    picnic(
      guardando ? !!s.card && !s.won : s.opened,
      s.won ? convite() : guardando ? s.card : null,
      false,
    ),
    s.won ? 'Convite guardado.' : s.opened ? 'Caixa aberta.' : 'Caixa de recados.',
  )
  if (!s.won && (guardando ? s.card : !s.opened)) {
    const nome = guardando ? cues.save : cues.box
    cena = btn(
      guardando ? 'keep' : 'unbox',
      nome,
      cena + '<span>' + icon(guardando ? 'check' : 'hand') + nome + '</span>',
      'caixa desenho' + guia('caixa'),
    )
  }
  if (s.won) return mesa(cena, recibo(convite()))
  if (guardando)
    return mesa(
      cena,
      opcoes(
        ['cake', 'ball'].map((k) => peca(k, s.card === k ? 'on' : '')),
        guia('opcoes'),
      ),
    )
  return s.opened ? mesa(cena, escolher(...CONVITES)) : mesa(cena)
}
function scene() {
  const t = tipo()
  if (id < 2) return musica()
  if (id === 2) return casa()
  if (id === 3)
    return (
      '<div class="maquinas">' +
      (t === 'both' ? ['tablet', 'keys'] : [t]).map(maquina).join('') +
      '</div>'
    )
  if (id === 4) return cantinho()
  return t === 'send' ? enviar() : caixa()
}

// ── Os sons, um de cada vez ──
/** Toca a lista e acende a nota da vez; `depois` vem quando o último som acaba. */
function tocar(sons, depois, ms = 560) {
  const nota = (i) => {
    s.at = i < sons.length ? i : -1
    if (i < sons.length) soundEffect(sons[i])
  }
  nota(0)
  return animate((i) => nota(i + 1), sons.length, depois, ms, ms)
}
function ouvirModelo() {
  Object.assign(s, parado())
  tocar(MODELOS[tipo()], () => {
    say = recado()
    render()
  })
}
function ouvirCombinado(som) {
  Object.assign(s, parado(), { sample: som })
  tocar(
    [som, som],
    () => {
      s.sample = ''
      tell(som === 'bell' ? cues.forCake : cues.forBall, 'info')
    },
    540,
  )
}
function tocarPlano() {
  const t = tipo(),
    modelo = MODELOS[t],
    sons =
      t === 'swap'
        ? [s.change, 'foot', s.change, 'foot']
        : t === 'duo'
          ? s.picks
          : [...s.picks, ...s.picks],
    // Na troca do som, o que se confere são os lugares que a criança marcou.
    previsto = t === 'swap' ? modelo.map((k, i) => (s.marked.includes(i) ? s.change : k)) : modelo,
    diff = sons.flatMap((k, i) => (k === previsto[i] ? [] : [i]))
  Object.assign(s, parado(), { tocando: sons })
  tocar(sons, () => {
    s.tocando = null
    if (!diff.length) return win()
    if (t === 'swap') s.diff = diff
    fail(
      t !== 'swap' && s.picks[0] === s.picks[1] ? cues.same : row()[4],
      t === 'pair'
        ? 'pair:' + (s.picks[0] === 'clap' ? 1 : 0)
        : t === 'swap'
          ? ''
          : 'undo:' + (diff[0] % 2),
    )
  })
}
function tocarRecado() {
  const certo = lanche() ? 'bell' : 'clap',
    errado = s.picks.findIndex((k) => k !== certo)
  Object.assign(s, parado())
  tocar(
    [...s.picks],
    () => {
      if (errado < 0) return win()
      fail(
        s.picks[0] !== s.picks[1] ? cues.mixed : lanche() ? cues.badCake : cues.badBall,
        'undo:' + errado,
      )
    },
    540,
  )
}
const check = () => (tipo() === 'send' ? tocarRecado() : tocarPlano())

// ── As jogadas. `true` diz que a resposta já saiu ──
function move(k, a) {
  Object.assign(s, parado())
  const cuidou = jogada(k, a)
  if (!cuidou) say = recado()
  return cuidou
}
function jogada(k, a) {
  switch (k) {
    case 'returned':
      win()
      return true
    case 'keep':
      data.invite = s.card
      win()
      return true
    case 'pause':
      s.pause = a
      return false
    case 'unbox':
      s.opened = true
      return false
    case 'swap':
      s.picks.reverse()
      return false
    case 'change':
      s.change = ''
      s.marked = []
      return false
    case 'undo':
      s.picks[a] = null
      return false
    case 'pair':
      s.picks = a ? ['clap', 'foot'] : ['foot', 'clap']
      return false
    case 'mark':
      if (s.marked.includes(a)) s.marked = s.marked.filter((i) => i !== a)
      else if (s.marked.length < 2) {
        s.marked.push(a)
        soundEffect(s.change)
      } else {
        tell(cues.move)
        return true
      }
      return false
    case 'keys':
    case 'tablet':
      return usar(k, a)
    default:
      return pegar(a)
  }
}
function usar(qual, k) {
  if (s.used.includes(qual)) return false
  const comando = qual + ':' + k
  soundEffect(k)
  if (k === 'drum') s.used.push(qual)
  s.at = comando
  animate(
    () => {
      s.at = -1
    },
    1,
    () => {
      if (k === 'bell') fail(row()[4], comando)
      else if (tipo() === 'both' && s.used.length < 2) tell(recado(), '')
      else win()
    },
    420,
    420,
  )
  return true
}
function pegar(k) {
  const t = tipo()
  if (SONS[t]) {
    const vaga = s.picks.indexOf(null)
    if (vaga < 0) {
      tell(t === 'send' ? cues.chooseAgain : cues.full)
      return true
    }
    s.picks[vaga] = k
    soundEffect(k)
    return false
  }
  if (t === 'save') {
    s.card = k
    return false
  }
  if (t === 'swap') {
    s.change = k
    soundEffect(k)
    return false
  }
  if (k === 'rest') {
    s.rest = true
    return false
  }
  s.picked = k
  if (k === 'lamp') {
    s.lamp = !s.lamp
    persist()
    fail(s.lamp ? row()[4] : cues.lightOff, 'pick:lamp')
  } else if (t === 'read') {
    if (k === convite()) win()
    else fail(lanche() ? cues.lostCake : cues.lostBall, 'pick:' + k)
  } else if (k !== CERTAS[t]) fail(row()[4], 'pick:' + k)
  else if (id === 2) tocar([k], win, k === 'bell' ? 840 : 490)
  else win()
  return true
}
/** Vai para a conta o que a criança fez. Na troca do som, é a previsão que ela marcou. */
function answer(game, round, { picks, marked, used, rest, pause, card, picked }) {
  switch (games[game].rounds[round].kind) {
    case 'duo':
    case 'pair':
    case 'lights':
    case 'send':
      return picks.join('-')
    case 'swap':
      return (
        'p' +
        [...marked]
          .sort()
          .map((i) => i + 1)
          .join('')
      )
    case 'tablet':
    case 'keys':
    case 'both':
      return [...used].sort().join('-')
    case 'rest':
      return rest && pause ? 'rest' : null
    case 'save':
      return card
    default:
      return picked
  }
}

// ── O que este nível tem de seu na tela comum ──
/** Uma fila de cartões sobre um fundo, para a telinha do "Veja como joga". */
const fila = (fundo, ...ks) =>
  canvas(
    fundo +
      ks
        .map((k, j) =>
          g(
            79 + 114 * j,
            145,
            1,
            rect(0, 3, 99, 104, 18, '#c7bdfa') +
              rect(0, 0, 99, 98, 18, white) +
              (k ? symbol(k) : ''),
          ),
        )
        .join(''),
  )
Object.assign(nivel, {
  acao() {
    if (tipo() === 'send') return { nome: cues.send, icone: 'mail' }
    if (tipo() === 'rest' && s.pause)
      return { nome: cues.back, icone: 'heart', comando: 'returned' }
    return PLANOS.includes(tipo()) ? { nome: 'Conferir', icone: 'check' } : null
  },
  pergunta: perguntas,
  testando: () => perguntas().at(-1),
  dica,
  acerto() {
    if (tipo() === 'swap' && s.change === 'drum') return cues.drumWin
    if (tipo() === 'send' && lanche()) return cues.receivedCake
    if (tipo() === 'read') return lanche() ? cues.recoveredCake : cues.recoveredBall
    return row()[3]
  },
  decidir() {
    const t = tipo()
    return (
      t === 'feet' ||
      (t === 'save' && !s.card) ||
      (t === 'swap' && !s.change) ||
      (t === 'rest' && !s.pause)
    )
  },
  leitura: () => tipo() === 'send' && !s.won && cues.listenCard,
  aoAbrir() {
    // No envio, a pergunta depende do convite que a criança guardou. Na pausa já escolhida, quem
    // volta precisa saber o que fazer.
    if (say === row()[1] || s.pause) say = recado()
  },
  comando(k, a) {
    if (id < 0 || fim || s.won || !['model', 'sample', 'monitor'].includes(k)) return false
    if (k === 'model') ouvirModelo()
    else if (k === 'sample') ouvirCombinado(a)
    else tell(cues.screen)
    return true
  },
  foco(antes) {
    const t = tipo()
    if (t === 'swap' && s.change && antes.startsWith('pick:')) return '.partitura button'
    if (antes === 'pick:rest') return '.opcoes button'
    if (antes === 'unbox') return '.opcoes button'
    return t === 'save' && s.card ? '.caixa' : null
  },
  demos: [
    {
      pecas: ['bell', 'drum'],
      cenas: [
        () => fila(stageBg(), '', ''),
        () => fila(stageBg(), 'drum', ''),
        () => fila(stageBg(), 'drum', 'bell'),
      ],
      passos: [
        [1, 'Toque em um som. Ele entra na batida!', 1],
        [0, 'Depois, toque no próximo.', 2],
      ],
    },
    {
      pecas: ['ball', 'cake'],
      cenas: [
        () => fila(lightsArt(true, -1), 'ball', 'cake', 'ball', ''),
        () => fila(lightsArt(true, -1), 'ball', 'cake', 'ball', 'cake'),
      ],
      passos: [[1, 'Olhe a fila e toque no que vem depois!', 1]],
    },
    {
      pecas: ['lamp'],
      cenas: [() => canvas(house(false, false)), () => canvas(house(false, true))],
      passos: [[0, 'Toque na figura e veja o que ela faz!', 1]],
    },
    {
      pecas: ['bell'],
      cenas: [
        () => canvas(stageBg() + g(220, 105, 1.65, symbol('bell'))),
        () =>
          canvas(
            stageBg() +
              g(220, 105, 1.65, symbol('bell')) +
              musicNote(167, 230, 1.4, yellow) +
              musicNote(420, 208, 1.15, '#80faca'),
          ),
      ],
      passos: [[0, 'Toque na figura. O aparelho faz o som!', 1]],
    },
    {
      pecas: ['down'],
      cenas: [() => canvas(room(true, 66, false)), () => canvas(room(true, 109, false))],
      passos: [[0, 'Toque na figura e veja o que muda!', 1]],
    },
    {
      pecas: ['kite'],
      cenas: [() => canvas(picnic(true, null, false)), () => canvas(picnic(true, 'kite', false))],
      passos: [[0, 'Toque no desenho. Ele vai para a caixa!', 1]],
    },
  ],
})

/** Nas teclas do computador, a barra de espaço também toca o tambor. */
document.addEventListener('keydown', (e) => {
  const livre = id >= 0 && !abrindo && !fim && !busy && !pending && !modal.open && !s.won
  if (e.code !== 'Space' || !livre || !['keys', 'both'].includes(tipo())) return
  if (e.target.closest('button:not(.monitor)')) return
  e.preventDefault()
  if (!e.repeat) act('keys:drum')
})

comecar()
