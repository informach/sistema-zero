// A tela dos mapas de Computação do Inventor ao Visionário, montada com as peças do design system
// (`moldura`, que o `documentoDoJogo` põe antes). A `tela.ts` coloca este arquivo depois da fala e
// antes do jogo. A barra, a fala, o pé, as janelas, o fim e a conversa com o mapa da plataforma moram
// aqui, iguais para todos. O `jogos.js` de cada nível cuida do que está no palco: `scene`, `move`,
// `ready`, `falta`, `check`, `answer`, `describe` e o que mais for só dele, dito em `nivel`.

const rep = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
const esc = (t) =>
  String(t)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')

// ── As peças de dentro do palco e das janelas ──
const icon = (k, cl = '') =>
  '<svg class="ic ' +
  cl +
  '" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.45" stroke-linecap="round" stroke-linejoin="round">' +
  icons[k] +
  '</svg>'
const btn = (k, label, html, cls = '', dis = false, extra = '') =>
  '<button type="button" class="' +
  cls +
  '" data-go="' +
  k +
  '" aria-label="' +
  esc(label) +
  '" ' +
  (dis ? 'disabled ' : '') +
  extra +
  '>' +
  html +
  '</button>'
const tool = (k, l, ic, cl = '', off = false) =>
  btn(k, l, icon(ic) + '<span>' + l + '</span>', cl, off)
const choice = (k, l, on, cls = '', off = false, body = l) =>
  btn(
    k,
    l,
    body,
    cls + (on ? ' on' : '') + (bad === k ? ' bad' : ''),
    off,
    'aria-pressed="' + !!on + '"',
  )
const star = (on) => icon('star', on ? 'gold' : '')

/** Um botão da moldura, com o desenho do nível: vai no pé, na carta do fim ou numa janela. */
const botao = (comando, nome, desenho, resto = {}) => ({
  nome,
  papel: 'outro',
  icone: { corpo: icons[desenho] },
  liga: { 'data-go': comando },
  ...resto,
})

// ── O que cada nível diz à tela. O `jogos.js` troca só o que for dele ──
const nivel = {
  /** As classes do palco: é por elas que o CSS do nível conhece o jogo e a rodada. */
  classe: () => 'g' + id + ' r' + r,
  /** O cenário atrás das peças. */
  lugar: 'lab',
  /** Os botões do alto do palco: `[comando, nome, desenho]`. */
  noPalco: () => [],
  /** Os botões ao lado de "Próxima rodada", depois do acerto. */
  depois: () => [],
  /** O botão principal: `{ nome, icone, comando }`. */
  acao: () => ({ nome: action(), icone: actionIcon() }),
  /** Um comando que só este nível tem. Devolve `true` quando cuidou dele. */
  comando: () => false,
  /** O mesmo, com uma janela aberta. */
  naJanela() {},
  /** A rodada acabou de abrir, com o rascunho ou do zero. */
  aoAbrir() {},
  aoErrar() {},
  aoGanhar() {},
  /** O que o Zappy diz enquanto o teste roda. */
  testando: () => msg.run,
  /** O que vai à conta para conferir. */
  responder: () => answer(id, r, s),
  /** O que o "Ouvir" lê além da pergunta e das alternativas. */
  leitura: () => '',
  /** Pelo teclado, onde o foco vai depois do comando `antes`. */
  foco: () => null,
  /** O que a janela do adulto diz: `ajuda`, `notas` e `botoes()`. */
  adulto: { ajuda: '', notas: [], botoes: () => [] },
  /** Os botões da carta do fim. */
  noFim: () => [],
  /** O que mais o jogo `i` anotou: `{ nome, linhas }`. */
  noDiario: () => [],
  /** Os passos do teste, para o diário. */
  passos: () => [],
}

const root = document.querySelector('main'),
  modal = document.querySelector('dialog'),
  palco = document.createElement('div')
// A moldura não mexe por dentro do que tem esta marca.
palco.dataset.fica = ''
modal.setAttribute('aria-labelledby', moldura.titulo)

// Estrelas vêm exclusivamente das tentativas da conta. O diário é local.
const notebook = initial.drafts.notebook ?? {}
let persistent = initial.storage
const clip = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '')
const pages = (value, n) => games.map((_, i) => clip(value?.[i], n))
const integer = (n, min, max) => Number.isInteger(n) && n >= min && n <= max

let id = -1,
  r = 0,
  s = {},
  tone = '',
  say = '',
  busy = false,
  gen = 0,
  bad = '',
  keyboard = false,
  studio = null,
  voice = 0,
  speaking = false,
  pending = null,
  saving = false,
  /** Depois da terceira estrela: a festa no lugar do palco. */
  fim = false,
  aviso = null,
  /** A montagem antes de cada toque, para o Desfazer. */
  passos = []
const row = () => games[id].rounds[r]
const after = (i) =>
  games.map((_, j) => (i + 1 + j) % games.length).find((n) => data.stars[n] < 3) ?? -1
const temRodadas = (i) => typeof novas !== 'undefined' && novas.tem(i)
const exemplo = () => games[id].exemplos[r]
const engano = (t) => fala.engano(id + '.' + r, t, row()[2], exemplo())

// ── A voz ──
function voiceUI(v) {
  if (speaking === v) return
  speaking = v
  pintar()
}
function hush() {
  voice++
  if (speaking) port.postMessage({ type: 'stopNarration' })
  voiceUI(false)
}
function speak(...texts) {
  if (!initial.narracao) return
  hush()
  voiceUI(true)
  port.postMessage({ type: 'narrate', id: voice, texts })
}
// Ao abrir a rodada, a fala é curta. O botão Ouvir lê também as alternativas.
function narration(completa = true) {
  if (fim) return [games[id].ask]
  if (s.won) return fala.ler(row()[1], say)
  return fala.ler(
    row()[0],
    row()[1],
    nivel.leitura(),
    completa && fala.opcoes(palco.querySelector('.arena')),
    say,
  )
}

// ── A tela ──
const ouvir = () =>
  initial.narracao
    ? {
        liga: { 'data-go': 'listen' },
        estado: speaking ? 'falando' : 'parado',
        desligado: busy && !speaking,
      }
    : undefined
const DIARIO = {
  nome: 'Diário',
  rotulo: 'Diário de testes',
  figura: 'diario',
  cor: 'laranja',
  liga: { 'data-go': 'journal' },
}

function peDoJogo() {
  const parado = busy || !!pending
  if (fim)
    return {
      botoes: [
        { nome: 'Voltar ao mapa', papel: 'outro', icone: 'mapa', liga: { 'data-go': 'map' } },
        {
          nome: 'Jogar de novo',
          papel: 'outro',
          icone: 'recomecar',
          liga: { 'data-go': 'again' },
        },
      ],
      acao:
        after(id) < 0
          ? undefined
          : { nome: 'Próxima parada', papel: 'seguir', liga: { 'data-go': 'onward' } },
    }
  return {
    dica: {
      nome: 'Dica',
      acao: 'dica',
      desligado: parado || !!s.won,
      liga: { 'data-go': 'hint' },
    },
    botoes: [
      { nome: 'Recomeçar', acao: 'recomecar', desligado: parado, liga: { 'data-go': 'reset' } },
      {
        nome: 'Desfazer',
        acao: 'desfazer',
        desligado: parado || !!s.won || !passos.length,
        liga: { 'data-go': 'back' },
      },
      { ...DIARIO, desligado: parado },
    ],
    acao: acaoDoPe(),
  }
}
function acaoDoPe() {
  if (saving)
    return {
      nome: 'Conferir',
      papel: 'terminar',
      ocupado: 'Guardando',
      liga: { 'data-go': 'check' },
    }
  if (pending) return { nome: 'Tentar de novo', papel: 'denovo', liga: { 'data-go': 'retry' } }
  if (s.won)
    return [
      ...nivel.depois(),
      {
        nome: r === 2 ? 'Ver conquista' : 'Próxima rodada',
        papel: 'seguir',
        classe: 'main',
        liga: { 'data-go': 'next' },
      },
    ]
  const { nome, icone, comando = 'check' } = nivel.acao()
  return {
    nome,
    papel: 'terminar',
    icone: { corpo: icons[icone] },
    classe: 'main',
    ocupado: busy ? 'Testando' : undefined,
    liga: { 'data-go': comando },
  }
}

/** Põe na tela o que mudou em volta do palco. As peças do jogo ficam como estão. */
function pintar() {
  if (id < 0) return
  const parado = busy || !!pending
  const { pergunta, resposta } = fala.partes(row()[1], say, tone)
  moldura.por(
    root,
    moldura.tela({
      onde,
      nome: games[id].title,
      voltar: { liga: { 'data-go': 'map' }, rotulo: 'Voltar ao mapa', desligado: saving },
      rodadas: {
        feitas: [0, 1, 2].map((n) => data.stars[id] > n),
        agora: fim ? null : r + 1,
        abrir: (rodada) => ({ 'data-go': 'round:' + (rodada - 1) }),
        fechada: (rodada) => parado || rodada - 1 > data.stars[id],
      },
      apoios:
        fim || s.won
          ? []
          : [
              {
                nome: 'Ver exemplo',
                nomeNoPe: 'Exemplo',
                papel: 'outro',
                icone: 'ver',
                desligado: parado,
                liga: { 'data-go': 'exemplo' },
              },
            ],
      adulto: { liga: { 'data-go': 'adult' }, desligado: parado },
      ...(fim
        ? { fim: { cena, ouvir: ouvir(), carta: cartaDoFim() } }
        : {
            fala: {
              zappy: images[s.won ? 'celebrating' : tone ? 'thinking' : 'speaking'],
              pergunta,
              resposta,
              ouvir: ouvir(),
            },
            lugar: nivel.lugar,
            palco: '<div data-fica></div>',
            solto: true,
            aviso,
          }),
      ...peDoJogo(),
    }),
  )
  const vaga = root.querySelector('[data-fica]')
  if (vaga && vaga !== palco) vaga.replaceWith(palco)
}

function render() {
  const antes = document.activeElement?.dataset.go
  if (root.hidden) {
    root.hidden = false
    port.postMessage({ type: 'jogo' })
  }
  pintar()
  const parado = busy || !!pending
  palco.className = 'do-jogo palco ' + nivel.classe() + (s.won ? ' won' : '')
  const botoes = parado ? [] : nivel.noPalco()
  palco.innerHTML =
    '<div class="alto"><h2 tabindex="-1">' +
    row()[0] +
    '</h2>' +
    botoes.map(([k, nome, desenho]) => tool(k, nome, desenho)).join('') +
    '</div><div class="arena">' +
    scene() +
    '</div>'
  // `source` só mostra de onde veio a informação: continua ligado depois do acerto.
  if (s.won || parado)
    for (const b of palco.querySelectorAll('.arena :is(button:not(.source), input)'))
      b.disabled = true
  fit()
  if (keyboard && !busy) focar(antes)
}
function focar(antes) {
  const seletor = antes && nivel.foco(antes)
  const el =
    root.querySelector(s.won ? '.main' : '.bad:enabled') ||
    (seletor && root.querySelector(seletor)) ||
    root.querySelector('[data-go="' + antes + '"]:enabled') ||
    root.querySelector('.arena button:enabled') ||
    root.querySelector('.main:enabled')
  el?.focus({ preventScroll: true })
  if (el?.closest('.arena')) el.scrollIntoView({ block: 'nearest' })
}

/** As peças crescem na tela grande e encolhem até caber; depois disso, quem rola é o palco. */
function fit() {
  const a = palco.querySelector('.arena')
  if (!a?.clientHeight) return
  // No tablet em pé quem toca é o dedo: a peça encolhe menos.
  const menor = innerWidth < innerHeight ? 0.9 : 0.8
  let z = Math.min(1.3, Math.max(1, Math.min(a.clientWidth / 1100, a.clientHeight / 540)))
  a.style.setProperty('--fit', z)
  for (let i = 0; i < 6 && z > menor && a.scrollHeight > a.clientHeight + 1; i++) {
    z = Math.max(menor, (z * a.clientHeight) / (a.scrollHeight + 3))
    a.style.setProperty('--fit', z)
  }
}
window.addEventListener('resize', fit)

function tell(t, kind = 'tip', mark = '') {
  say = t
  tone = kind
  bad = mark
  render()
  if (data.auto && t !== msg.run) speak(...[].concat(t))
}

// ── A rodada ──
function persist() {
  if (s.won) return
  data.last = id
  data.drafts[id] = { r, s: { ...s, playing: false } }
  save()
}
function enter(n) {
  id = n
  const d = data.drafts[n]
  r = data.stars[n] % 3
  if (d && [0, 1, 2].includes(d.r) && d.r <= data.stars[n]) r = d.r
  abrirRodada(d?.r === r ? d.s : null)
}
function abrirRodada(estado) {
  passos = []
  start(estado)
}
function start(estado, calada = false) {
  gen++
  busy = fim = false
  aviso = null
  hush()
  bad = tone = ''
  say = row()[1]
  s = { ...(temRodadas(id) ? novas.estado() : fresh()), ...estado }
  nivel.aoAbrir()
  persist()
  render()
  if (keyboard) (palco.querySelector('.bad:enabled') || palco.querySelector('h2')).focus()
  if (!calada && data.auto) speak(...narration(false))
}
function log(ok, t) {
  const passosDoTeste = nivel.passos()
  data.log.push({
    id,
    r,
    ok,
    t,
    move: describe() + (passosDoTeste.length ? ' · ' + passosDoTeste.join(' / ') : ''),
  })
  data.log = data.log.slice(-90)
  save()
}
function fail(t = feedback(), k = '') {
  nivel.aoErrar(t, k)
  log(false, t)
  tell(engano(t), 'oops', k)
}
function win() {
  if (data.stars[id] > r) return award()
  pending = { type: 'submit', game: id, round: r, answer: nivel.responder(), helped: !!s.helped }
  submit()
}
function submit() {
  saving = true
  busy = true
  say = 'Guardando a estrela…'
  tone = bad = ''
  render()
  port.postMessage(pending)
}
function award() {
  nivel.aoGanhar()
  s.won = true
  passos = []
  aviso = null
  data.stars[id] = Math.max(data.stars[id], r + 1)
  delete data.drafts[id]
  if (data.stars[id] > r + 1 && r < 2) data.drafts[id] = { r: r + 1, s: null }
  log(true, row()[3])
  tell(row()[3], 'yes')
}
async function animate(fn, count, done, ms = 430) {
  const tag = ++gen
  busy = true
  bad = ''
  tone = ''
  say = nivel.testando()
  render()
  for (let i = 0; i < count; i++) {
    await new Promise((resolve) =>
      setTimeout(resolve, matchMedia('(prefers-reduced-motion: reduce)').matches ? 65 : ms),
    )
    if (tag !== gen) return
    fn(i)
    render()
  }
  busy = false
  persist()
  done()
}
function desfazer() {
  const antes = passos.pop()
  if (antes) start({ ...JSON.parse(antes), helped: s.helped }, true)
}
function recomecar() {
  const antes = JSON.stringify(s)
  start({ helped: s.helped }, true)
  if (JSON.stringify(s) === antes) return
  passos.push(antes)
  aviso = {
    icone: 'recomecar',
    texto: 'A rodada voltou ao começo.',
    acao: { nome: 'Desfazer', liga: { 'data-go': 'back' } },
  }
  pintar()
  if (data.auto) speak(aviso.texto)
}
/** Um toque numa peça do palco. */
function mexer(k, a, b) {
  aviso = null
  tone = bad = ''
  say = row()[1]
  delete s.feedback
  const antes = JSON.stringify(s)
  passos.push(antes)
  const cuidou = move(k, a, b)
  if (!busy && JSON.stringify(s) === antes) passos.pop()
  if (cuidou) return pintar()
  persist()
  render()
  if (data.auto && say !== row()[1]) speak(...[].concat(say))
}

// ── Os comandos: todo botão diz o seu em `data-go` ──
function act(cmd) {
  const [k, a, b] = cmd.split(':')
  if (saving) return
  if (pending) {
    if (k === 'retry') return submit()
    if (k !== 'map' && k !== 'listen') return
    if (k === 'map') pending = null
  }
  if (k === 'listen') return speaking ? hush() : speak(...narration())
  hush()
  if (modal.open) return comandoDaJanela(cmd)
  if (k === 'map') return map()
  if (busy) return
  if (k === 'onward') return enter(after(id))
  if (k === 'again' || k === 'round') {
    r = k === 'round' ? +a : 0
    const d = data.drafts[id]
    return abrirRodada(d?.r === r ? d.s : null)
  }
  if (janelas[k]) return show(k)
  if (nivel.comando(k, +a, +b)) return
  if (id < 0 || fim) return
  if (k === 'reset') return recomecar()
  if (s.won) {
    if (k !== 'next') return
    if (r === 2) return terminar()
    r++
    return abrirRodada(null)
  }
  if (k === 'back') return desfazer()
  if (k === 'hint' || k === 'exemplo') {
    s.helped = true
    persist()
    return tell(k === 'hint' ? row()[2] : exemplo(), 'tip', bad)
  }
  if (k === 'check') {
    aviso = null
    if (!ready()) return tell(falta(), 'info')
    delete s.feedback
    return check()
  }
  mexer(k, +a, +b)
}
document.addEventListener('pointerdown', () => (keyboard = false))
document.addEventListener('keydown', (e) => {
  keyboard = true
  if (e.key === 'Escape' && !modal.open && id >= 0) act('map')
})
document.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-go]')
  if (b && !b.disabled) act(b.dataset.go)
})
// O que a pessoa escreve no diário e no fim: `data-nota` diz a lista, `data-de`, o jogo.
document.addEventListener('input', ({ target }) => {
  const { nota, de } = target.dataset
  if (!nota) return
  data[nota][de] = target.value
  save()
})

// ── O fim do jogo ──
const explicacao = (i) => ({
  campo: {
    nome: 'explicacao',
    rotulo: 'Minha explicação (opcional)',
    valor: data.answers[i] ?? '',
    liga: { 'data-nota': 'answers', 'data-de': i },
  },
  dica: 'Eu testaria…',
  ate: 420,
  linhasDoCampo: 2,
})
const ondeFica = () =>
  persistent ? 'Fica no diário deste navegador.' : 'Vale só até fechar o jogo.'
const cartaDoFim = () => [
  { titulo: 'Desafio para explicar' },
  { texto: games[id].ask },
  explicacao(id),
  { texto: ondeFica(), discreto: true },
  { botoes: [...nivel.noFim(), DIARIO] },
]
function terminar() {
  fim = true
  aviso = null
  pintar()
  root.querySelector('.kz-fim h2')?.focus({ preventScroll: true })
  if (data.auto) speak(games[id].ask)
}

// ── A conversa com a plataforma, que desenha o mapa ──
function map() {
  gen++
  busy = fim = false
  aviso = null
  hush()
  if (modal.open) modal.close()
  janela = ''
  anteriores.length = 0
  studio = null
  id = -1
  bad = ''
  s = {}
  root.hidden = true
  const comecou = data.drafts[data.last] || data.stars[data.last]
  port.postMessage({
    type: 'mapa',
    ultima: comecou ? data.last + 1 : null,
    paradas: games.map(({ title, stops, area }, i) => {
      const estrelas = data.stars[i],
        rascunho = data.drafts[i]
      const aberta = rascunho?.s ? rascunho.r : estrelas % 3
      return {
        nome: title,
        estrelas,
        rodada: rascunho?.s || estrelas % 3 ? aberta + 1 : null,
        rodadas: stops,
        serve: area,
      }
    }),
  })
}
port.onmessage = ({ data: reply }) => {
  if (reply.type === 'jogar') {
    if (games[reply.jogo]) enter(reply.jogo)
    return
  }
  if (reply.type === 'janela') {
    if (janelas[reply.qual]) show(reply.qual)
    return
  }
  if (reply.type === 'voice') {
    if (reply.id === voice && reply.done) voiceUI(false)
    return
  }
  if (reply.type === 'storage') {
    persistent = false
    return
  }
  if (reply.type === 'bncc') return mostrarConferencia(reply.html)
  if (!saving || reply.game !== id || reply.round !== r) return
  busy = saving = false
  if (reply.saved) {
    pending = null
    award()
  } else if (reply.invalid) {
    pending = null
    start({ helped: s.helped }, true)
    tell('O jogo mudou. Vamos refazer esta rodada?', 'oops')
  } else {
    tell('Não consegui guardar a estrela. Vamos tentar de novo?', 'oops')
    if (keyboard) root.querySelector('[data-go=retry]').focus()
  }
}

// ── As janelas ──
let janela = ''
/** As que ficaram embaixo: fechar esta volta para a anterior. */
const anteriores = []
const FECHAR = { 'data-go': 'close' }
/**
 * As janelas do nível entram aqui: cada uma devolve o que a `moldura.janela` pede ou, no lugar do
 * `conteudo`, o `cru` (o HTML que só aquele jogo tem).
 */
const janelas = { adult: paraOAdulto, journal: diario, matrix: conferencia }

function show(qual) {
  hush()
  const mesma = modal.open && janela === qual
  const rolagem = mesma ? modal.scrollTop : 0
  janela = qual
  const { cru, conteudo, acoes = [], ...resto } = janelas[qual]()
  const { classe, html } = moldura.janela({
    fechar: FECHAR,
    conteudo: conteudo ?? [{ cru: '<div class="do-jogo ' + qual + '">' + cru + '</div>' }],
    acoes: [
      ...acoes,
      {
        nome: anteriores.length ? 'Voltar' : id < 0 ? 'Voltar ao mapa' : 'Voltar ao jogo',
        papel: 'outro',
        icone: 'voltar',
        liga: FECHAR,
      },
    ],
    ...resto,
  })
  modal.className = classe
  modal.innerHTML = html
  if (!modal.open) {
    modal.showModal()
    port.postMessage({ type: 'janela', aberta: true })
  }
  modal.scrollTop = rolagem
  if (keyboard && !mesma) modal.querySelector('.kz-janela__fechar').focus({ preventScroll: true })
}
function fechar() {
  studio = null
  const antes = anteriores.pop()
  if (antes) return show(antes)
  modal.close()
  janela = ''
  port.postMessage({ type: 'janela', aberta: false })
}
modal.oncancel = (e) => {
  e.preventDefault()
  act('close')
}
function comandoDaJanela(cmd) {
  const [k, a, b] = cmd.split(':')
  if (k === 'close') return fechar()
  if (k === 'export') return saveJournal()
  if (k === 'auto') {
    data.auto = !data.auto
    save()
    show('adult')
  } else if (janelas[k]) {
    if (k !== janela) anteriores.push(janela)
    return show(k)
  } else if (!nivel.comando(k, +a, +b)) nivel.naJanela(k, +a, +b)
  if (keyboard && modal.open)
    (
      modal.querySelector('[data-go="' + cmd + '"]:enabled') ||
      modal.querySelector('.do-jogo button:enabled') ||
      modal.querySelector('.kz-janela__fechar')
    ).focus()
}

const linhasDoJogo = (i) => ({
  linhas: [
    {
      titulo: 'O que se aprende',
      texto: evidence[i].join('<br>'),
      icone: 'aprender',
      cor: 'roxo',
    },
    { titulo: 'Como ajudar', texto: games[i].adult, icone: 'ajudar', cor: 'rosa' },
    { titulo: 'Para perguntar', texto: games[i].ask, icone: 'perguntar', cor: 'azul' },
    { titulo: 'Na BNCC', texto: games[i].bncc, icone: 'caderno', cor: 'cinza' },
  ],
})
function paraOAdulto() {
  const outros = games.map((_, i) => i).filter((i) => i !== id)
  return {
    titulo: 'Para o adulto',
    frase: `Para ${idade}. São ${games.length} paradas, com três rodadas em cada uma.`,
    simbolo: { rosto: images.helena },
    conteudo: [
      ...(id < 0 ? [] : [{ titulo: games[id].title }, linhasDoJogo(id)]),
      ...(initial.narracao
        ? [
            {
              chave: {
                nome: 'narrar',
                rotulo: 'Narrar as rodadas automaticamente',
                ligada: data.auto,
                liga: { 'data-go': 'auto' },
              },
            },
          ]
        : []),
      { texto: nivel.adulto.ajuda },
      ...(id < 0
        ? outros.map(umaParada)
        : [{ recolhido: 'As outras paradas', dentro: outros.map(umaParada) }]),
      {
        botoes: [
          {
            nome: 'Conferir as habilidades da BNCC',
            papel: 'outro',
            icone: 'caderno',
            liga: { 'data-go': 'matrix' },
          },
          ...nivel.adulto.botoes(),
        ],
      },
      ...nivel.adulto.notas.map((texto) => ({ texto, discreto: true })),
      {
        texto: persistent
          ? 'As estrelas ficam na conta. Os rascunhos e o diário ficam neste navegador.'
          : 'As estrelas ficam na conta. Baixe o diário antes de sair.',
        discreto: true,
      },
    ],
  }
}
const umaParada = (i) => ({
  recolhido: `${i + 1}. ${games[i].title}: ${data.stars[i]} de 3 estrelas`,
  dentro: [linhasDoJogo(i)],
})

/** O jogo que o diário mostra. */
let pagina = 0
document.addEventListener('change', ({ target }) => {
  if (target.dataset.escolhe !== 'pagina') return
  pagina = +target.value
  show('journal')
})
function diario() {
  if (!modal.open || !modal.querySelector('[data-escolhe]')) pagina = id < 0 ? data.last : id
  const testes = data.log.filter((v) => v.id === pagina).reverse()
  return {
    titulo: 'Diário de testes',
    frase: 'Anote a sua hipótese e compare com o resultado.',
    simbolo: { icone: 'diario', cor: 'laranja' },
    conteudo: [
      {
        lista: { nome: 'pagina', rotulo: 'Parada', liga: { 'data-escolhe': 'pagina' } },
        opcoes: games.map(({ title }, i) => ({
          valor: String(i),
          nome: title,
          escolhida: i === pagina,
        })),
      },
      {
        campo: {
          nome: 'anotacao',
          rotulo: 'O que testei e o que mudou',
          valor: data.notes[pagina] ?? '',
          liga: { 'data-nota': 'notes', 'data-de': pagina },
        },
        dica: 'Achei que… Quando testei…',
        ate: 500,
      },
      ...(data.stars[pagina] === 3 ? [{ texto: games[pagina].ask }, explicacao(pagina)] : []),
      ...nivel.noDiario(pagina).map(({ nome, linhas }) => ({
        recolhido: `${nome}: ${linhas.length} ${linhas.length === 1 ? 'teste' : 'testes'}`,
        dentro: linhas.toReversed().map((linha) => ({ texto: esc(linha) })),
      })),
      testes.length
        ? {
            itens: testes.map((v) => ({
              titulo: 'Rodada ' + (v.r + 1) + ': ' + (v.ok ? 'concluída' : 'para rever'),
              texto: esc(v.move) + '<br>' + esc(v.t),
            })),
          }
        : { texto: 'Os testes desta parada vão aparecer aqui.' },
      { texto: 'Evite dados pessoais. ' + ondeFica(), discreto: true },
    ],
    acoes: [
      { nome: 'Baixar diário', papel: 'outro', icone: 'baixar', liga: { 'data-go': 'export' } },
    ],
  }
}

function saveJournal() {
  const estrelas = data.stars.reduce((a, b) => a + b, 0)
  const linhas = [roteiro.label, roteiro.title, `${estrelas} de ${games.length * 3} estrelas`]
  for (const [i, { title, ask }] of games.entries()) {
    linhas.push('', title, data.notes[i] || '')
    if (data.answers[i]) linhas.push(ask, data.answers[i])
    for (const { nome, linhas: testes } of nivel.noDiario(i)) linhas.push(nome, ...testes)
    for (const v of data.log.filter((v) => v.id === i))
      linhas.push('Rodada ' + (v.r + 1) + ': ' + (v.ok ? 'concluída' : 'para rever'), v.move, v.t)
  }
  port.postMessage({ type: 'diario', text: linhas.join('\n') })
}

/** A conferência das habilidades é um documento à parte, que a plataforma manda pronto. */
function conferencia() {
  port.postMessage({ type: 'bncc' })
  return {
    largura: 'inteira',
    titulo: 'Conferência da BNCC',
    cru: '<p>Abrindo a conferência…</p>',
  }
}
function mostrarConferencia(html) {
  const aviso = janela === 'matrix' && modal.querySelector('.matrix p')
  if (!aviso) return
  if (!html) {
    aviso.textContent = 'Não foi possível abrir a conferência agora.'
    return
  }
  const quadro = document.createElement('iframe')
  quadro.title = 'Conferência da BNCC'
  quadro.setAttribute('sandbox', 'allow-scripts')
  quadro.srcdoc = html
    .replace('/*fontes*/', () => document.getElementById('fontes').textContent)
    .replace(
      '<html lang="pt-BR">',
      '<html lang="pt-BR" data-faixa="' + document.documentElement.dataset.band + '">',
    )
  aviso.replaceWith(quadro)
}
window.addEventListener('message', ({ source, data: dados }) => {
  if (
    dados?.type === 'observacoes' &&
    janela === 'matrix' &&
    source === modal.querySelector('iframe')?.contentWindow
  )
    port.postMessage({ type: 'observacoes', text: dados.text })
})

/** A última linha de cada `jogos.js`. */
function comecar() {
  restore()
  document.fonts.ready.then(fit)
  map()
  if (games[initial.jogo]) enter(initial.jogo)
}
