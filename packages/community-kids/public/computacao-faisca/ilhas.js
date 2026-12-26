// O que é dos três níveis de Computação da Faísca: os desenhos das cenas, o roteiro no formato da tela
// comum e a abertura "Veja como joga". A `tela.ts` põe este arquivo depois da `computacao-comum/tela.js`
// e antes do `jogos.js` de cada nível.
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
// As pessoas das cenas, com o desenho oficial: Dedé, Debinha (n = 1) e Helena (n = 2), a adulta
// de confiança. `friend` é a cabeça e os ombros, para cartões e janelas.
const PESSOAS = [
  ['dede', 114],
  ['debinha', 158],
  ['helenaBusto', 131],
]
function friend(x, y, s, n = 0) {
  const [nome, largura] = PESSOAS[n]
  return g(
    x,
    y,
    s,
    `<image href="${images[nome]}" x="${-largura / 2}" y="-83" width="${largura}" height="160"/>`,
  )
}
/** Dedé ou Debinha (n = 1) de corpo inteiro, com os pés em (x, y). */
function inteira(x, y, altura, n = 0) {
  const largura = altura * (n ? 247 / 640 : 192 / 640)
  return `<image href="${images[n ? 'debinhaInteira' : 'dedeInteiro']}" x="${x - largura / 2}" y="${y - altura}" width="${largura}" height="${altura}"/>`
}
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

// ── O roteiro, no formato da tela comum. O tipo de cada rodada fica em `tipo()` ──
const { figuras: label, prompts, cues, allDone } = roteiro
const games = roteiro.games.map((jogo) => ({
  ...jogo,
  title: jogo.t,
  stops: jogo.steps,
  bncc: jogo.code,
  rounds: jogo.rounds.map(([kind, ...resto], i) =>
    Object.assign([jogo.steps[i], ...resto], { kind }),
  ),
}))
roteiro.evidence = games.map(({ goal }) => [goal])
const msg = { run: prompts.show }
const tipo = () => row().kind

const data = {
  stars: [...initial.stars],
  last: initial.last,
  auto: initial.auto !== false,
  drafts: {},
  invite: initial.invite,
}
function save() {
  port.postMessage({ type: 'draft', last: data.last, drafts: data.drafts, auto: data.auto })
}
/**
 * Os rascunhos deste navegador que ainda servem. Cada nível tem o seu `guardado(rodada, v)`, que
 * devolve só o que reconhece, ou `undefined`. Os antigos vinham sem o `s`.
 */
function restore() {
  for (const [i, { rounds }] of games.entries()) {
    const d = initial.drafts[i]
    if (!integer(d?.r, 0, 2) || d.r > data.stars[i]) continue
    const montagem = d.s === null ? null : guardado(rounds[d.r], d.s ?? d)
    if (montagem === undefined) continue
    data.drafts[i] = { r: d.r, s: montagem && { ...montagem, helped: (d.s ?? d).helped === true } }
  }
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

/** A dica e o engano mostram a peça de que falam. */
const guiando = () => tone === 'tip' || tone === 'oops'

// ── As peças do palco, iguais nos três níveis. Cada `jogos.js` tem o seu `pic(k, on)` ──
/** Uma figura para tocar. */
const peca = (
  k,
  cls = '',
  { on = false, desenho = pic(k, on), marca = '', comando = 'pick:' + k, nome = label[k] } = {},
) =>
  btn(
    comando,
    nome,
    desenho + '<span>' + nome + '</span>' + marca,
    'peca ' + cls + (bad === comando ? ' bad' : ''),
    false,
    /\b(on|used)\b/.test(cls) ? 'aria-pressed="true"' : '',
  )
const opcoes = (pecas, cls = '') => '<div class="opcoes ' + cls + '">' + pecas.join('') + '</div>'
/** A cena e, ao lado dela, o que se toca. */
const mesa = (cena, lado) =>
  '<div class="mesa' +
  (lado ? '' : ' so') +
  '"><div class="cena">' +
  cena +
  '</div>' +
  (lado ? '<div class="lado">' + lado + '</div>' : '') +
  '</div>'
const seta = icon('arrow-right', 'seta')
const marcaDeFeito = '<b class="marca">' + icon('check') + '</b>'
/** Troca a ordem das duas figuras do plano. */
const trocar = () =>
  btn(
    'swap',
    cues.swap,
    icon('arrow-right') + icon('arrow-left'),
    'trocar' + (bad === 'swap' ? ' bad' : ''),
  )
/** Os lugares de um plano: tocar numa figura posta a devolve. `agora` é o passo da vez no teste. */
function lugares(postas, entre, agora = -1) {
  const livre = guiando() ? postas.indexOf(null) : -1
  return postas
    .map((k, n) =>
      btn(
        'undo:' + n,
        'Passo ' + (n + 1) + (k ? ', retirar ' + label[k] : ', vazio'),
        k
          ? pic(k) + (busy || s.won ? '' : '<b class="tirar">' + icon('x') + '</b>')
          : '<b>' + (n + 1) + '</b>',
        'vaga desenho' +
          (k ? ' cheia' : '') +
          (bad === 'undo:' + n ? ' bad' : '') +
          (agora === n ? ' agora' : '') +
          (livre === n ? ' guia' : ''),
        !k,
      ),
    )
    .join(entre)
}

// ── "Veja como joga": a mão toca nas peças e a cena responde, como na rodada ──
// O exemplo mostra o gesto com outra peça, nunca a resposta da criança.
const MAO =
  '<svg viewBox="0 0 24 24" aria-hidden="true" stroke="#0f1a33" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path fill="#ffce88" d="M6 14V4a2 2 0 0 1 4 0v5a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L6 14Z"/><path fill="none" d="M10 9v2M14 10v1M18 11v1"/></svg>'
const CHAMADA = {
  'Vamos!': 'Agora é a sua vez! Toque em Vamos!',
  'Continuar o jogo': 'Agora é a sua vez! Toque em Continuar o jogo!',
  'Jogar de novo': 'Agora é a sua vez! Toque em Jogar de novo!',
}
/** O que a mão está fazendo, em palavras. */
let legenda = '',
  /** A demonstração acabou: o botão chama a criança. */
  suaVez = false,
  aoCalar = null
const espera = (ms) => new Promise((pronto) => setTimeout(pronto, ms))
const comecarPor = () =>
  data.stars[id] === 3
    ? 'Jogar de novo'
    : data.stars[id] || data.drafts[id]?.s
      ? 'Continuar o jogo'
      : 'Vamos!'

/** Fala e espera a voz calar. Sem voz, espera só o tempo de ver. */
function dizer(comVoz, textos, minimo) {
  const ver = espera(minimo)
  if (!comVoz || !initial.narracao) return ver
  speak(...textos)
  const calou = new Promise((pronto) => {
    aoCalar = pronto
  })
  return Promise.all([ver, Promise.race([calou, espera(9000)])])
}
/** O jogo da telinha é desenhado num tamanho só e reduzido até caber nela. */
function encaixar() {
  const quadro = palco.querySelector('.quadro')
  if (!quadro?.offsetHeight) return
  quadro.style.scale = Math.min(
    1.25,
    (palco.clientWidth - 24) / quadro.offsetWidth,
    (palco.clientHeight - 24) / quadro.offsetHeight,
  )
}
window.addEventListener('resize', encaixar)
const mostrarCena = (n) => {
  palco.querySelector('.cena').innerHTML = nivel.demos[id].cenas[n]()
}
async function demonstrar(comVoz, antes = []) {
  hush()
  const vez = ++gen,
    parou = () => vez !== gen,
    { pecas, passos } = nivel.demos[id]
  suaVez = false
  legenda = passos[0][1]
  palco.className = 'do-jogo palco demo'
  palco.innerHTML =
    '<div class="quadro"><div class="arena"><div class="mesa"><div class="cena"></div><div class="lado"><div class="opcoes">' +
    pecas.map(nivel.pecaDaDemo).join('') +
    '</div></div></div></div></div><span class="mao" aria-hidden="true">' +
    MAO +
    '</span>'
  mostrarCena(0)
  pintar()
  encaixar()
  const mao = palco.querySelector('.mao'),
    ir = (x, y) => {
      mao.style.translate = x + 'px ' + y + 'px'
    }
  ir(palco.clientWidth - 70, palco.clientHeight - 70)
  await dizer(comVoz, antes, 700)
  for (const [n, texto, cena] of passos) {
    if (parou()) return
    legenda = texto
    pintar()
    encaixar()
    const peca = palco.querySelector('.opcoes').children[n],
      a = palco.getBoundingClientRect(),
      b = peca.getBoundingClientRect()
    mao.classList.add('andando')
    ir(b.left - a.left + b.width / 2 - 10, b.top - a.top + b.height / 2 - 4)
    const voz = dizer(comVoz, [texto], 0)
    await espera(950)
    if (parou()) return
    mao.classList.add('tocando')
    await espera(260)
    if (parou()) return
    mao.classList.remove('tocando')
    peca.classList.add('on')
    mostrarCena(cena)
    await Promise.all([voz, espera(1500)])
  }
  if (!parou()) chamar(comVoz)
}
function chamar(comVoz) {
  const { passos } = nivel.demos[id]
  suaVez = true
  legenda = passos.at(-1)[1]
  mostrarCena(passos.at(-1)[2])
  palco.querySelector('.mao')?.remove()
  pintar()
  encaixar()
  if (comVoz) speak(CHAMADA[comecarPor()])
}

Object.assign(nivel, {
  /** O palco da Faísca é branco. */
  lugar: () => undefined,
  acao: () => null,
  antes: () => '',
  calou: () => aoCalar?.(),
  aoErrar: () => chime(false),
  aoGanhar(guardado) {
    // O que a criança escolheu e volta numa rodada seguinte.
    Object.assign(data, guardado?.signs)
    chime(true)
  },
  festa() {
    const proxima = after(id)
    return proxima < 0 ? [allDone] : [prompts.done, 'Próxima parada', games[proxima].title]
  },
  carta: () => undefined,
  /** Como a peça aparece no "Veja como joga". */
  pecaDaDemo: (k) => '<div class="peca">' + pic(k) + '<span>' + label[k] + '</span></div>',
  abertura: {
    abrir() {
      demonstrar(data.auto, [games[id].title, games[id].home])
      if (keyboard) root.querySelector('[data-go=play]').focus()
    },
    tela() {
      const nome = comecarPor()
      return {
        adulto: { liga: { 'data-go': 'adult' } },
        fala: {
          zappy: images[suaVez ? 'celebrating' : 'happy'],
          pergunta: suaVez ? CHAMADA[nome] : games[id].home,
          ouvir: ouvir(),
        },
        abertura: {
          telinha: { palco: '<div data-fica></div>', legenda, deNovo: { 'data-go': 'demo' } },
          acao: {
            nome,
            papel: 'seguir',
            icone: nome === 'Jogar de novo' ? 'recomecar' : undefined,
            liga: { 'data-go': 'play' },
          },
          chamando: suaVez,
          mao: MAO,
        },
      }
    },
    comando(k) {
      const falando = speaking
      gen++
      hush()
      if (k === 'play') jogar()
      else if (k === 'demo') demonstrar(data.auto)
      else if (k === 'listen' && !falando) demonstrar(true, [games[id].title, games[id].home])
      else {
        chamar(false)
        return k === 'listen'
      }
      return true
    },
  },
})
nivel.adulto = {
  ...nivel.adulto,
  ajuda:
    'Você pode tocar ou mover as peças por ela. Deixe que ela decida, apontando, falando ou fazendo gestos.',
  guarda: 'Os passos em andamento',
  bncc: false,
  notas: [
    'As estrelas indicam as rodadas concluídas. Observe também se a criança consegue repetir a ideia em outra situação.',
  ],
}
