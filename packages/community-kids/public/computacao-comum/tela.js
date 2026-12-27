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
/**
 * Na Faísca e no Explorador quem joga ainda não lê bem: a voz acende a peça que está dizendo, o
 * Voltar pergunta antes de sair, o Desfazer fica junto do plano e não há diário.
 */
const pequenos = /^(faisca|explorador)$/.test(document.documentElement.dataset.band)
/** Na Faísca a placa leva o número da parada, e o botão do pé é maior. */
const naFaisca = document.documentElement.dataset.band === 'faisca'

/** "Dedé" vira `dede`: o nome como chave. */
const semAcento = (nome) => nome.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
/** O retrato de uma pessoa da família, na idade da faixa: a `tela.ts` entrega em `images`. */
const rosto = (nome, cl = 'face') =>
  '<img class="' + cl + '" alt="" src="' + images[semAcento(nome)] + '">'
/** Uma previsão escrita numa janela. O que a pessoa digita vai para `studio.guess`. */
const previsao = (rotulo, algarismos, travada, dica = '') =>
  '<label class="predict">' +
  rotulo +
  ' <input data-estudo="guess" inputmode="numeric" autocomplete="off" maxlength="' +
  algarismos +
  '" value="' +
  esc(studio.guess) +
  '" placeholder="' +
  dica +
  '"' +
  (travada ? ' readonly' : '') +
  '></label>'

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
  /** A classe que dá as cores do assunto: no palco e no que é do jogo dentro das janelas. */
  cor: () => '',
  /** O cenário atrás das peças. */
  lugar: () => 'lab',
  /** Os testes e as anotações, no pé e no fim. A faixa que não tem diário diz `false`. */
  diario: !pequenos,
  /** No Realizador quem joga já é adulto: no lugar de "Para o adulto", o botão é "Meu registro". */
  registro: false,
  /** A ordem das paradas no mapa, quando não é a do roteiro. */
  ordem: () => games.map((_, i) => i),
  /** Os botões do alto do palco: `[comando, nome, desenho]`. */
  noPalco: () => [],
  /** Os botões ao lado de "Próxima rodada", depois do acerto. */
  depois: () => (nivel.peca?.jogo === id && r === 2 ? [minhaPeca()] : []),
  /** O botão principal: `{ nome, icone, comando }`, ou `null` na rodada que responde no toque. */
  acao: () => ({ nome: action(), icone: actionIcon() }),
  /** Um comando que só este nível tem. Devolve `true` quando cuidou dele. */
  comando: () => false,
  /** Um comando da janela aberta. Devolve `true` quando já cuidou do foco. */
  naJanela: () => false,
  /** A pessoa escreveu num campo do laboratório aberto. */
  estudou() {},
  /**
   * O desenho que a pessoa assina e baixa no fim de um jogo: `{ jogo, nome, campo, exemplo, ate,
   * baixar, mais, desenho() }`. O título dela vai em `data.headline`, e a frase, na explicação.
   */
  peca: null,
  /**
   * O que vem antes da primeira rodada, na Faísca ("Veja como joga"): `abrir()`, a `tela()` que a
   * moldura põe e `comando(k)`, que devolve `true` quando cuidou dele. Termina em `jogar()`.
   */
  abertura: null,
  /** A voz acabou ou foi interrompida. */
  calou() {},
  /** A rodada acabou de abrir, com o rascunho ou do zero. */
  aoAbrir() {},
  aoErrar() {},
  aoGanhar() {},
  /** O que o Zappy diz enquanto o teste roda. */
  testando: () => msg.run,
  /** A pergunta à vista. Quando a rodada tem duas, é uma lista, e a feita leva `fala.feita`. */
  pergunta: () => row()[1],
  dica: () => row()[2],
  acerto: () => row()[3],
  /** O nome do que a pessoa tocou: a voz diz antes do recado. */
  tocou: () => '',
  /** O que a voz lê na festa do fim, e a carta ao lado dela. */
  festa: () => [games[id].ask],
  carta: () => (nivel.peca?.jogo === id ? cartaDaPeca() : cartaDoFim()),
  /** A pergunta que o adulto pode fazer depois do jogo `i`. */
  paraPerguntar: (i) => games[i].ask,
  /** O que vai à conta para conferir. */
  responder: () => answer(id, r, s),
  /** O que a voz diz antes da pergunta: o nome da rodada. */
  antes: () => row()[0],
  /** Na rodada de decidir, a voz lê as alternativas já ao abrir. */
  decidir: () => false,
  /** O que o "Ouvir" lê além da pergunta e das alternativas. */
  leitura: () => '',
  /** Pelo teclado, onde o foco vai depois do comando `antes`. */
  foco: () => null,
  /** O que a janela do adulto diz: `ajuda`, `notas`, `botoes()` e o que fica no navegador, em `guarda`. */
  adulto: {
    ajuda:
      'Antes de testar, peça uma previsão. Depois comparem o que aconteceu com o esperado e identifiquem o primeiro ponto de diferença. Usem o diário para explicar a mudança.',
    guarda: 'Os rascunhos e o diário',
    notas: [],
    /** Outras chaves, depois da narração. */
    chaves: () => [],
    /** O nível tem a conferência das habilidades da BNCC. */
    bncc: true,
    botoes: () => [],
  },
  /** Os botões da carta do fim. */
  noFim: () => [],
  /** O que mais o jogo `i` anotou: `{ nome, linhas }`. */
  noDiario: () => [],
  /** Os passos do teste, para o diário. */
  relato: () => [],
  /** Os quadros do "Passo a passo", quando o nível tem um, e o que mais a janela dele oferece. */
  quadros: () => [],
  noPasso: () => [],
  /** Onde a pessoa escreve no diário do jogo `i`: um bloco da moldura ou uma lista deles. */
  anotacao: (i) => ({
    campo: {
      nome: 'anotacao',
      rotulo: 'O que testei e o que mudou',
      valor: data.notes[i] ?? '',
      liga: { 'data-nota': 'notes', 'data-de': i },
    },
    dica: 'Achei que… Quando testei…',
    ate: 500,
  }),
}

/** No Explorador, `roteiro.missions` diz o prêmio de cada jogo e a pergunta para conversar. */
const conquista = () => [
  ...roteiro.missions[id],
  ...(data.stars.every((n) => n === 3) ? [roteiro.done] : []),
]
if (roteiro.missions) {
  Object.assign(nivel, {
    /** O desenho do prêmio. */
    premio: () => '',
    festa: conquista,
    carta() {
      const [titulo, ...textos] = conquista()
      return [
        { cru: '<div class="do-jogo premio">' + nivel.premio() + '</div>' },
        { titulo },
        ...textos.map((texto) => ({ texto })),
      ]
    },
    paraPerguntar: (i) => roteiro.missions[i][1],
  })
  Object.assign(nivel.adulto, {
    ajuda:
      'Antes de testar, convide a criança a apontar o que vai acontecer. Depois, peça que mostre uma mudança. Vale responder com gestos, fala ou desenho.',
    guarda: 'As jogadas em andamento',
    notas: initial.narracao
      ? ['O botão Ouvir continua disponível com a narração automática desligada.']
      : [],
  })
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
  /** A abertura que está na tela: a do nível ou a do exemplo. */
  abrindo = null,
  /** Depois da terceira estrela: a festa no lugar do palco. */
  fim = false,
  aviso = null,
  /** A montagem antes de cada toque, para o Desfazer. */
  passos = [],
  /** As frases que a voz está lendo. */
  lidos = [],
  /** A pessoa acabou de voltar a um jogo começado. */
  voltando = false
const row = () => games[id].rounds[r]
/** A próxima parada do mapa que ainda tem estrela para ganhar. */
const after = (i) => {
  const ordem = nivel.ordem(),
    daqui = ordem.indexOf(i) + 1
  return [...ordem.slice(daqui), ...ordem.slice(0, daqui)].find((n) => data.stars[n] < 3) ?? -1
}
const temRodadas = (i) => typeof novas !== 'undefined' && novas.tem(i)
const exemplo = () => games[id].exemplos?.[r]
const engano = (t) =>
  fala.engano([id, r, [].concat(nivel.pergunta()).length].join('.'), t, nivel.dica(), exemplo())
/** Um comando leva número ou nome: `pick:2`, `pick:R`. */
const valor = (x) => (Number.isNaN(+x) ? x : +x)

// ── A voz ──
function voiceUI(v) {
  if (speaking === v) return
  speaking = v
  acender()
  pintar()
  if (modal.open && falada) moldura.por(modal, montarJanela().html)
  if (!v) nivel.calou()
}
/** Marca a peça do palco que a voz está dizendo. */
function acender(texto) {
  if (!pequenos) return
  palco.querySelector('.falando')?.classList.remove('falando')
  if (!texto) return
  for (const el of palco.querySelectorAll('.arena :is(button, [role=group])'))
    if ((el.dataset.voice || el.getAttribute('aria-label') || el.textContent) === texto)
      return el.classList.add('falando')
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
  lidos = texts
  port.postMessage({ type: 'narrate', id: voice, texts })
}
// Ao abrir a rodada, a fala é curta. O botão Ouvir lê também as alternativas.
function narration(completa = true) {
  if (modal.open && falada) return falada
  if (fim) return nivel.festa()
  if (s.won) return fala.ler(nivel.pergunta(), say)
  return fala.ler(
    nivel.antes(),
    nivel.pergunta(),
    nivel.leitura(),
    (completa || nivel.decidir()) && fala.opcoes(palco.querySelector('.arena')),
    say,
    completa && pequenos && nivel.acao()?.nome,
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
        {
          nome: 'Voltar ao mapa',
          nomeCurto: 'Mapa',
          papel: 'outro',
          icone: 'mapa',
          liga: { 'data-go': 'map' },
        },
        {
          nome: 'Jogar de novo',
          nomeCurto: 'De novo',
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
      ...(pequenos
        ? []
        : [
            {
              nome: 'Desfazer',
              acao: 'desfazer',
              desligado: parado || !!s.won || !passos.length,
              liga: { 'data-go': 'back' },
            },
          ]),
      ...(nivel.diario ? [{ ...DIARIO, desligado: parado }] : []),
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
        desligado: busy,
        liga: { 'data-go': 'next' },
      },
    ]
  const acao = nivel.acao()
  if (!acao) return
  const { nome, icone, comando = 'check' } = acao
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
  const primeiraTela = root.hidden
  root.hidden = false
  const barra = {
    onde,
    nome: games[id].title,
    numero: naFaisca ? id + 1 : undefined,
    voltar: { liga: { 'data-go': 'map' }, rotulo: 'Voltar ao mapa', desligado: saving },
  }
  if (abrindo) moldura.por(root, moldura.tela({ ...barra, ...abrindo.tela() }))
  else pintarRodada(barra)
  const vaga = root.querySelector('[data-fica]')
  if (vaga && vaga !== palco) vaga.replaceWith(palco)
  if (primeiraTela) port.postMessage({ type: 'jogo' })
}
function pintarRodada(barra) {
  const parado = busy || !!pending
  const { pergunta, resposta } = fala.partes(nivel.pergunta(), say, tone)
  moldura.por(
    root,
    moldura.tela({
      ...barra,
      rodadas: {
        feitas: [0, 1, 2].map((n) => data.stars[id] > n),
        agora: r + 1,
        abrir: (rodada) => ({ 'data-go': 'round:' + (rodada - 1) }),
        fechada: (rodada) => parado || rodada - 1 > data.stars[id],
      },
      apoios:
        fim || s.won || !games[id].exemplos
          ? []
          : [
              {
                nome: pequenos ? 'Ver como' : 'Ver exemplo',
                nomeNoPe: pequenos ? 'Ver como' : 'Exemplo',
                papel: 'outro',
                icone: 'ver',
                desligado: parado,
                liga: { 'data-go': 'exemplo' },
              },
            ],
      adulto: { liga: { 'data-go': 'adult' }, desligado: parado, registro: nivel.registro },
      ...(fim
        ? { fim: { cena, ouvir: ouvir(), carta: nivel.carta() } }
        : {
            fala: {
              zappy: images[s.won ? 'celebrating' : tone ? 'thinking' : 'speaking'],
              pergunta,
              resposta,
              ouvir: ouvir(),
            },
            lugar: nivel.lugar(),
            palco: '<div data-fica></div>',
            solto: true,
            aviso,
          }),
      ...peDoJogo(),
      acaoGrande: naFaisca,
    }),
  )
}

function render() {
  const antes = document.activeElement?.dataset.go
  pintar()
  const parado = busy || !!pending
  palco.inert = abrindo === COM_EXEMPLO
  palco.className = 'do-jogo palco ' + nivel.cor() + ' ' + nivel.classe() + (s.won ? ' won' : '')
  const botoes = parado ? [] : nivel.noPalco()
  palco.innerHTML =
    '<div class="alto"><h2 tabindex="-1">' +
    row()[0] +
    '</h2>' +
    botoes.map(([k, nome, desenho]) => tool(k, nome, desenho)).join('') +
    '</div><div class="arena">' +
    scene() +
    '</div>'
  // `source` só mostra de onde veio a informação, e `livre` abre uma janela: continuam ligados
  // depois do acerto.
  if (s.won || parado)
    for (const b of palco.querySelectorAll('.arena :is(button:not(.source, .livre), input)'))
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
    root.querySelector('.arena button:enabled:not([tabindex="-1"])') ||
    root.querySelector('.main:enabled')
  el?.focus({ preventScroll: true })
  if (el?.closest('.arena')) el.scrollIntoView({ block: 'nearest' })
}

/** As peças crescem na tela grande e encolhem até caber. Devolve quanto ainda passa da altura. */
function encaixar(a, menor, lado = false) {
  if (lado) a.dataset.lado = 'sim'
  else delete a.dataset.lado
  let z = Math.min(1.3, Math.max(1, Math.min(a.clientWidth / 1100, a.clientHeight / 540)))
  a.style.setProperty('--fit', z)
  for (let i = 0; i < 6 && z > menor && a.scrollHeight > a.clientHeight + 1; i++) {
    z = Math.max(menor, (z * a.clientHeight) / (a.scrollHeight + 3))
    a.style.setProperty('--fit', z)
  }
  return a.scrollHeight - a.clientHeight
}
/** Quantas peças ficaram com o conteúdo maior que elas. */
const apertadas = (a) =>
  [...a.querySelectorAll(':scope > *, button')].filter((e) => e.scrollWidth > e.clientWidth + 1)
    .length
/** Os jeitos de caber no tablet em pé, do melhor para o último: a menor peça e se vai lado a lado. */
const JEITOS = [
  [0.9, false],
  [0.9, true],
  [0.8, false],
  [0.8, true],
]
let jeito = { onde: '', qual: 0 }
/** O que não couber de jeito nenhum rola dentro do palco. */
function fit() {
  const a = palco.querySelector('.arena')
  if (!a?.clientHeight) return
  if (!pequenos) moldura.caber(palco)
  if (abrindo === COM_EXEMPLO) {
    a.style.removeProperty('--fit')
    a.toggleAttribute('data-lado', a.clientWidth > a.clientHeight)
    return moldura.caber(palco, a, ...a.children)
  }
  if (innerWidth < 640 || innerWidth > innerHeight)
    return encaixar(a, innerWidth < innerHeight ? 0.9 : 0.8)
  // Na mesma rodada a arrumação só muda quando deixa de caber.
  const onde = [id, r, innerWidth, innerHeight].join()
  if (jeito.onde !== onde) jeito = { onde, qual: 0 }
  if (encaixar(a, ...JEITOS[jeito.qual]) <= 4) return
  let menosSobra = Infinity,
    aperto = Infinity
  for (const [qual, medidas] of JEITOS.entries()) {
    const sobra = encaixar(a, ...medidas),
      agora = apertadas(a)
    if (!qual) aperto = agora
    if (agora > aperto || sobra >= menosSobra) continue
    menosSobra = sobra
    jeito.qual = qual
    if (sobra <= 4) return
  }
  encaixar(a, ...JEITOS[jeito.qual])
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
const DE_VOLTA = [
  'Você parou na rodada 1. Vamos seguir?',
  'Você parou na rodada 2. Vamos seguir?',
  'Você parou na rodada 3. Vamos seguir?',
]
function persist() {
  if (s.won) return
  data.last = id
  data.drafts[id] = { r, s: { ...s, playing: false } }
  save()
}
function enter(n) {
  const primeiraVez = !data.stars[n] && !data.drafts[n]
  id = n
  if (nivel.abertura) {
    abrindo = nivel.abertura
    fim = false
    return abrindo.abrir()
  }
  jogar(!pequenos && primeiraVez && games[n].exemplos ? COM_EXEMPLO : null)
}
/**
 * A primeira vez num jogo, do Construtor em diante: o exemplo na fala do Zappy e a rodada 1 numa tela
 * pequena, só para olhar. Depois disso o jogo abre onde a pessoa parou.
 */
const COM_EXEMPLO = {
  tela() {
    const { convite, abertura } = moldura.abertura({
      crianca: /^(construtor|inventor)$/.test(document.documentElement.dataset.band),
      vamos: { 'data-go': 'play' },
      nomes: games[id].rounds.map(([nome]) => nome),
      telinha: { titulo: 'A primeira rodada', palco: '<div data-fica></div>' },
    })
    return {
      rodadas: {
        feitas: [false, false, false],
        agora: 1,
        abrir: () => ({}),
        fechada: () => true,
      },
      adulto: { liga: { 'data-go': 'adult' }, registro: nivel.registro },
      fala: {
        zappy: images.speaking,
        pergunta: convite,
        resposta: { tipo: 'dica', texto: exemplo() },
        ouvir: ouvir(),
      },
      lugar: nivel.lugar(),
      abertura,
    }
  },
  comando(k) {
    if (k === 'listen') {
      if (speaking) hush()
      else speak(exemplo())
      return true
    }
    if (k !== 'play') return false
    hush()
    abrindo = null
    render()
    if (data.auto) speak(...narration(false))
    return true
  },
}
/** Abre a rodada em que a pessoa parou. */
function jogar(abertura = null) {
  const d = data.drafts[id]
  abrindo = abertura
  voltando = !!d?.s || data.stars[id] % 3 > 0
  r = data.stars[id] % 3
  if (d && [0, 1, 2].includes(d.r) && d.r <= data.stars[id]) r = d.r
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
  say = voltando && pequenos ? DE_VOLTA[r] : row()[1]
  voltando = false
  s = { ...(temRodadas(id) ? novas.estado() : fresh()), ...estado }
  nivel.aoAbrir()
  persist()
  render()
  if (keyboard) (palco.querySelector('.bad:enabled') || palco.querySelector('h2')).focus()
  if (!calada && data.auto) speak(...(abrindo ? [exemplo()] : narration(false)))
}
function log(ok, t) {
  if (!nivel.diario) return save()
  const relato = nivel.relato()
  data.log.push({
    id,
    r,
    ok,
    t,
    move: describe() + (relato.length ? ' · ' + relato.join(' / ') : ''),
  })
  data.log = data.log.slice(-160)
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
/** Guardada a estrela, a conta devolve o que a criança escolheu para as próximas rodadas. */
function award(guardado) {
  nivel.aoGanhar(guardado)
  s.won = true
  passos = []
  aviso = null
  data.stars[id] = Math.max(data.stars[id], r + 1)
  delete data.drafts[id]
  if (data.stars[id] > r + 1 && r < 2) data.drafts[id] = { r: r + 1, s: null }
  log(true, nivel.acerto())
  tell(nivel.acerto(), 'yes')
}
/** `parado` é o tempo de cada passo para quem pediu menos movimento. */
async function animate(fn, count, done, ms = 430, parado = 65) {
  const tag = ++gen
  busy = true
  bad = ''
  tone = ''
  say = nivel.testando()
  render()
  for (let i = 0; i < count; i++) {
    await new Promise((resolve) =>
      setTimeout(resolve, matchMedia('(prefers-reduced-motion: reduce)').matches ? parado : ms),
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
  moldura.mostrar(root)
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
  if (!data.auto) return
  const partes = [nivel.tocou(k, a, b), say === row()[1] ? '' : say].flat().filter(Boolean)
  if (partes.length) speak(...partes)
}

// ── Os comandos: todo botão diz o seu em `data-go` ──
function act(cmd) {
  const [k, a, b] = cmd.split(':')
  if (saving) return
  if (abrindo && !modal.open && abrindo.comando(k)) return
  if (k === 'listen') return speaking ? hush() : speak(...narration())
  if (modal.open) {
    hush()
    return comandoDaJanela(cmd)
  }
  if (pending) {
    if (k === 'retry') return submit()
    if (k !== 'map') return
  }
  hush()
  if (k === 'map') {
    if (!pequenos || fim || s.won || abrindo) return map()
    // Quem sai no meio do teste volta para a montagem.
    if (busy) start({ ...s }, true)
    return show('sair')
  }
  if (busy) return
  if (k === 'onward') return enter(after(id))
  if (k === 'again' || k === 'round') {
    r = k === 'round' ? +a : 0
    const d = data.drafts[id]
    return abrirRodada(d?.r === r ? d.s : null)
  }
  if (janelas[k]) return show(k)
  if (nivel.comando(k, valor(a), valor(b))) return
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
    tell(k === 'hint' ? nivel.dica() : exemplo(), 'tip', bad)
    // A mesma dica pedida outra vez não muda o balão, mas a criança quer vê-lo.
    return moldura.mostrar(root)
  }
  if (k === 'check') {
    aviso = null
    if (!ready()) {
      tell(falta(), 'info')
      return moldura.mostrar(root)
    }
    delete s.feedback
    return check()
  }
  mexer(k, valor(a), valor(b))
}
document.addEventListener('pointerdown', () => (keyboard = false))
document.addEventListener('keydown', (e) => {
  keyboard = true
  if (e.key !== 'Escape' || e.defaultPrevented) return
  // O navegador nem sempre envia cancel ao diálogo dentro do quadro.
  // Não deixe o mesmo Escape fechar também a janela de baixo.
  if (modal.open) {
    e.preventDefault()
    act('close')
  } else if (id >= 0) act('map')
})
document.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-go]')
  if (b && !b.disabled) act(b.dataset.go)
})
// O que a pessoa escreve: `data-nota` diz onde guardar em `data` (e `data-de`, de qual jogo);
// `data-estudo` é o campo do laboratório aberto.
document.addEventListener('input', ({ target }) => {
  const { nota, de, estudo } = target.dataset
  if (estudo && studio) {
    if (target.inputMode === 'numeric') target.value = target.value.replace(/[^0-9]/g, '')
    studio[estudo] = target.value
    nivel.estudou()
  }
  if (!nota) return
  if (de === undefined) data[nota] = target.value
  else data[nota][de] = target.value
  save()
  const previa = modal.querySelector('.previa')
  if (previa) previa.innerHTML = nivel.peca.desenho()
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
  ate: nivel.peca?.jogo === i ? nivel.peca.ate : 420,
  linhasDoCampo: 2,
})
const ondeFica = () =>
  persistent ? 'Fica no diário deste navegador.' : 'Vale só até fechar o jogo.'
function cartaDoFim() {
  const botoes = [...nivel.noFim(), ...(nivel.diario ? [DIARIO] : [])]
  return [
    { titulo: 'Desafio para explicar' },
    { texto: games[id].ask },
    ...(nivel.diario ? [explicacao(id), { texto: ondeFica(), discreto: true }] : []),
    ...(botoes.length ? [{ botoes }] : []),
  ]
}
function terminar() {
  fim = true
  aviso = null
  pintar()
  root.querySelector('.kz-fim h2')?.focus({ preventScroll: true })
  if (data.auto) speak(...nivel.festa())
}

// ── A conversa com a plataforma, que desenha o mapa ──
function map() {
  gen++
  busy = fim = false
  aviso = null
  hush()
  fecharJanelas()
  pending = null
  abrindo = null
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
    try {
      if (!games[reply.jogo]) throw new Error('Jogo não encontrado')
      enter(reply.jogo)
    } catch (erro) {
      root.hidden = true
      console.error(erro)
      port.postMessage({ type: 'falhou' })
    }
    return
  }
  if (reply.type === 'voltar') return map()
  if (reply.type === 'janela') {
    if (janelas[reply.qual]) show(reply.qual)
    return
  }
  if (reply.type === 'voice') {
    if (reply.id !== voice) return
    if (reply.done) voiceUI(false)
    else acender(lidos[reply.index])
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
    award(reply)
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
let janela = '',
  /** O que a voz lê na janela aberta, quando ela tem o seu Ouvir. */
  falada = null
/** As que ficaram embaixo, com o estado de cada uma: fechar esta volta para a anterior. */
const anteriores = []
const FECHAR = { 'data-go': 'close' }
/**
 * As janelas do nível entram aqui: cada uma devolve o que a `moldura.janela` pede ou, no lugar do
 * `conteudo`, o `cru` (o HTML que só aquele jogo tem). Com `textos`, a janela tem o Ouvir ao lado do
 * título (a lista vazia é da janela que tem os seus próprios botões de ouvir); com `voltar: false`, só as ações dela.
 */
const janelas = {
  sair: querParar,
  adult: paraOAdulto,
  journal: diario,
  matrix: conferencia,
  inspect: passoAPasso,
}

function show(qual) {
  hush()
  const mesma = modal.open && janela === qual
  const rolagem = mesma ? modal.scrollTop : 0
  janela = qual
  const { classe, html } = montarJanela()
  modal.className = classe
  modal.innerHTML = html
  if (!modal.open) {
    modal.showModal()
    port.postMessage({ type: 'janela', aberta: true, central: naFaisca && qual === 'adult' })
  }
  modal.scrollTop = rolagem
  if (keyboard && !mesma) modal.querySelector('.kz-janela__fechar').focus({ preventScroll: true })
}
/** O desenho que só aquele jogo tem, com o CSS do nível. */
const casca = (cru, classe) =>
  '<div class="do-jogo ' + nivel.cor() + ' ' + classe + '">' + cru + '</div>'
function montarJanela() {
  const {
    cru,
    classe = janela,
    conteudo,
    acoes = [],
    textos,
    voltar = true,
    ...resto
  } = janelas[janela]()
  falada = textos ?? null
  return moldura.janela({
    fechar: FECHAR,
    conteudo: conteudo ?? (cru ? [{ cru: casca(cru, classe) }] : []),
    acoes: [
      ...acoes,
      ...(voltar
        ? [
            {
              nome: anteriores.length ? 'Voltar' : id < 0 ? 'Voltar ao mapa' : 'Voltar ao jogo',
              papel: 'outro',
              icone: 'voltar',
              liga: FECHAR,
            },
          ]
        : []),
    ],
    ouvir: falada?.length ? ouvir() : undefined,
    ...resto,
  })
}
function fechar() {
  falada = null
  const antes = anteriores.pop()
  studio = antes?.studio ?? null
  if (antes) return show(antes.janela)
  modal.close()
  janela = ''
  port.postMessage({ type: 'janela', aberta: false })
}
/** Fecha tudo de uma vez, sem voltar para a janela de baixo. */
function fecharJanelas() {
  anteriores.length = 0
  if (modal.open) fechar()
}
modal.oncancel = (e) => {
  e.preventDefault()
  act('close')
}
function comandoDaJanela(cmd) {
  const [k, a, b] = cmd.split(':')
  if (k === 'close') return fechar()
  if (k === 'map') return map()
  if (k === 'export') return saveJournal()
  if (janela === 'inspect' && studio?.frames && /Frame$/.test(k)) {
    studio.pos += k === 'nextFrame' ? 1 : -1
    return show('inspect')
  }
  if (k === 'auto') {
    data.auto = !data.auto
    save()
    show('adult')
  } else if (janelas[k]) {
    if (k !== janela) anteriores.push({ janela, studio })
    studio = null
    return show(k)
  } else if (janela === 'peca' && k === 'baixarPeca') {
    baixarPeca()
    return
  } else if (janela === 'peca' && k === 'ampliar') {
    studio = { grande: !studio?.grande }
    show('peca')
  } else if (nivel.comando(k, valor(a), valor(b)) || nivel.naJanela(k, valor(a), valor(b))) return
  if (keyboard && modal.open)
    (
      modal.querySelector('[data-go="' + cmd + '"]:enabled') ||
      modal.querySelector('.do-jogo button:enabled') ||
      modal.querySelector('.kz-janela__fechar')
    ).focus()
}

const GUARDADO = [
  'O jogo fica guardado na rodada 1.',
  'O jogo fica guardado na rodada 2.',
  'O jogo fica guardado na rodada 3.',
]
function querParar() {
  const titulo = 'Quer parar agora?'
  return {
    largura: 'comum',
    titulo,
    frase: GUARDADO[r],
    textos: [titulo, GUARDADO[r]],
    zappy: images.thinking,
    voltar: false,
    acoes: [
      { nome: 'Continuar jogando', papel: 'seguir', icone: 'continuar', liga: FECHAR },
      { nome: 'Parar', papel: 'outro', icone: 'parar', liga: { 'data-go': 'map' } },
    ],
  }
}

// ── O teste livre do Arquiteto Avançado e do Visionário: prever, mexer e anotar ──
const AJUDA_DO_TESTE =
  'Peça uma previsão antes de testar. Em Simular, mude uma condição por vez. Use Anotar no diário para comparar os testes. As simulações são opcionais e não valem estrelas.'
/** O número que a pessoa muda no teste. */
const medidor = (nome, valor, noMenor, noMaior) =>
  '<div class="medidor" role="group" aria-label="' +
  nome +
  '"><strong>' +
  nome +
  '</strong>' +
  tool('decrease', 'Diminuir', 'minus', '', noMenor) +
  '<output>' +
  valor +
  '</output>' +
  tool('increase', 'Aumentar', 'plus', '', noMaior) +
  '</div>'
/** `studio.outcome` é o que o teste deu; `visto` diz que o desenho já conta isso. */
function testeLivre({ titulo, pergunta, corpo, visto = false }) {
  const { owner, guess, outcome, last } = studio
  const antes = data.experiments.findLast((x) => x.id === owner)?.text
  return {
    largura: 'larga',
    titulo,
    frase: 'Teste livre, sem estrelas.',
    conteudo: [
      { texto: pergunta },
      {
        campo: {
          nome: 'previsao',
          rotulo: 'Minha previsão (opcional)',
          valor: guess,
          liga: { 'data-estudo': 'guess' },
        },
        dica: 'Se eu mudar…',
        ate: 180,
        linhasDoCampo: 1,
      },
      {
        cru: casca(
          corpo +
            (visto ? '' : '<div role="status" class="note">' + outcome + '</div>') +
            (last === outcome
              ? '<small>Teste anotado no diário.</small>'
              : antes && antes !== outcome
                ? '<p class="previous"><b>Último registro</b><br>' + esc(antes) + '</p>'
                : ''),
          'lab',
        ),
      },
    ],
    acoes: [botao('capture', 'Anotar no diário', 'notebook-pen')],
  }
}
function anotarTeste() {
  const { owner, outcome, last } = studio,
    guess = studio.guess.trim()
  if (guess || last !== outcome) {
    data.experiments.push({
      id: owner,
      text: (guess ? 'Previsão · ' + guess + ' / Resultado · ' : '') + outcome,
    })
    data.experiments = data.experiments.slice(-100)
  }
  studio.last = outcome
  studio.guess = ''
  save()
}

/** O que a pessoa anotou no laboratório do jogo `i`, para o diário. */
function noLaboratorio(i) {
  const linhas = data.experiments.filter((x) => x.id === i).map((x) => x.text)
  return linhas.length ? [{ nome: 'Laboratório', linhas }] : []
}

// ── A peça que a pessoa assina e baixa: o infográfico e o gráfico do Visionário ──
const minhaPeca = () => botao('peca', nivel.peca.nome, 'chart-no-axes-column')
const cartaDaPeca = () => [
  { titulo: nivel.peca.nome },
  { texto: 'Escreva o seu título e a sua frase. Eles aparecem no arquivo que você baixa.' },
  { botoes: [minhaPeca(), DIARIO] },
]
janelas.peca = () => {
  const { jogo, nome, campo, exemplo, baixar, mais = [], desenho } = nivel.peca
  const { grande, falhou } = studio ?? {}
  return {
    largura: 'larga',
    titulo: nome,
    frase: 'O seu título e a sua frase aparecem no arquivo.',
    conteudo: [
      {
        campo: {
          nome: 'titulo-da-peca',
          rotulo: campo,
          valor: data.headline,
          liga: { 'data-nota': 'headline' },
        },
        dica: exemplo,
        ate: 32,
        linhasDoCampo: 1,
      },
      { texto: games[jogo].ask },
      { ...explicacao(jogo), dica: 'Uma leitura possível…' },
      {
        cru: casca(
          '<div class="previa' +
            (grande ? ' grande' : '') +
            '" role="region" aria-label="Prévia" tabindex="0">' +
            desenho() +
            '</div>' +
            tool('ampliar', grande ? 'Reduzir a prévia' : 'Ampliar a prévia', 'search'),
          'peca',
        ),
      },
      { texto: 'Evite nomes e informações pessoais.', discreto: true },
    ],
    acoes: [botao('baixarPeca', falhou ? 'Tentar baixar de novo' : baixar, 'download'), ...mais],
  }
}
async function baixarPeca() {
  try {
    port.postMessage({ type: 'manual', png: await emPNG(nivel.peca.desenho()) })
  } catch {
    if (janela !== 'peca') return
    studio = { ...studio, falhou: true }
    show('peca')
  }
}
/** O desenho em PNG, `vezes` maior. */
async function emPNG(desenho, vezes = 1) {
  const url = URL.createObjectURL(new Blob([desenho], { type: 'image/svg+xml;charset=utf-8' }))
  try {
    const imagem = new Image()
    imagem.src = url
    await imagem.decode()
    const tela = document.createElement('canvas')
    tela.width = imagem.naturalWidth * vezes
    tela.height = imagem.naturalHeight * vezes
    tela.getContext('2d').drawImage(imagem, 0, 0, tela.width, tela.height)
    const png = await new Promise((resolve) => tela.toBlob(resolve, 'image/png'))
    if (!png) throw Error('O navegador não montou a imagem.')
    return png
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** O teste por dentro, um quadro por vez. */
function passoAPasso() {
  studio ??= { pos: 0, frames: nivel.quadros() }
  const { frames, pos } = studio
  return {
    largura: 'larga',
    titulo: 'Passo a passo',
    frase: `${games[id].title}, passo ${pos + 1} de ${frames.length}`,
    cru: '<div aria-live="polite">' + frames[pos] + '</div>',
    acoes: [
      {
        nome: 'Anterior',
        papel: 'outro',
        icone: 'voltar',
        desligado: !pos,
        liga: { 'data-go': 'prevFrame' },
      },
      {
        nome: 'Próximo',
        papel: 'outro',
        icone: 'seguir',
        iconeNoFim: true,
        desligado: pos === frames.length - 1,
        liga: { 'data-go': 'nextFrame' },
      },
      ...nivel.noPasso(),
    ],
  }
}

const linhasDoJogo = (i) => ({
  linhas: [
    ...(roteiro.evidence
      ? [
          {
            titulo: 'O que se aprende',
            texto: roteiro.evidence[i].join('<br>'),
            icone: 'aprender',
            cor: 'roxo',
          },
        ]
      : []),
    { titulo: 'Como ajudar', texto: games[i].adult, icone: 'ajudar', cor: 'rosa' },
    games[i].see
      ? { titulo: 'O que observar', texto: games[i].see, icone: 'ver', cor: 'azul' }
      : {
          titulo: 'Para perguntar',
          texto: nivel.paraPerguntar(i),
          icone: 'perguntar',
          cor: 'azul',
        },
    { titulo: 'Na BNCC', texto: games[i].bncc, icone: 'caderno', cor: 'cinza' },
  ],
})
function fichaDaFaisca() {
  const jogo = games[id]
  const feitas = data.stars[id]
  const rodadas = feitas === 1 ? '1 rodada feita de 3' : `${feitas} de 3 rodadas feitas`
  const tempo = persistent ? ' Se sair no meio, você pode voltar depois.' : ''
  return {
    linhas: [
      { titulo: 'O que a criança aprende', texto: esc(jogo.goal), icone: 'aprender', cor: 'roxo' },
      { titulo: 'Como ajudar', texto: esc(jogo.adult), icone: 'ajudar', cor: 'rosa' },
      { titulo: 'O que observar', texto: esc(jogo.see), icone: 'ver', cor: 'azul' },
      {
        titulo: 'Rodadas e tempo',
        texto: `${rodadas}. Cerca de cinco minutos, sem nota.${tempo}`,
        icone: 'info',
        cor: 'cinza',
      },
    ],
  }
}

function paraOAdulto() {
  const outros = games.map((_, i) => i).filter((i) => i !== id)
  const habilidades = {
    nome: 'Conferir as habilidades da BNCC',
    papel: 'outro',
    icone: 'caderno',
    liga: { 'data-go': 'matrix' },
  }
  const botoes = [...(nivel.adulto.bncc ? [habilidades] : []), ...nivel.adulto.botoes()]
  // Na Faísca a ficha ocupa o centro da tela. Nas demais faixas,
  // a gaveta deixa o jogo à vista enquanto o adulto acompanha a rodada.
  const mapa = id < 0
  const detalhes = [
    ...(mapa
      ? []
      : [
          ...(naFaisca ? [{ texto: `Na BNCC · ${esc(games[id].bncc)}` }] : []),
          { texto: nivel.adulto.ajuda },
          { recolhido: 'As outras paradas', dentro: outros.map(umaParada) },
        ]),
    ...botoes.map((um) => ({ botoes: [um] })),
    ...nivel.adulto.notas.map((texto) => ({ texto, discreto: true })),
    {
      texto:
        'As estrelas ficam na conta. ' +
        (persistent
          ? nivel.adulto.guarda + ' ficam neste navegador.'
          : nivel.diario
            ? 'Baixe o diário antes de sair.'
            : nivel.adulto.guarda + ' duram até fechar a página.'),
      discreto: true,
    },
  ]
  const faixa = `Para ${idade}. São ${games.length} paradas, com três rodadas em cada uma.`
  return {
    titulo: 'Para o adulto',
    largura: mapa || naFaisca ? 'larga' : 'gaveta',
    simbolo: mapa ? undefined : { rosto: images.helena },
    conteudo: [
      ...(mapa
        ? [
            {
              cru: `<span class="adulto-do-mapa"><b>${esc(roteiro.title)}.</b> ${esc(faixa)}</span>`,
            },
            { titulo: 'Como acompanhar' },
            { texto: nivel.adulto.ajuda },
          ]
        : [naFaisca ? fichaDaFaisca() : linhasDoJogo(id)]),
      ...(initial.narracao
        ? [
            {
              chave: {
                nome: 'narrar',
                rotulo: mapa ? 'Narração automática' : 'Narrar as rodadas automaticamente',
                ligada: data.auto,
                liga: { 'data-go': 'auto' },
              },
            },
          ]
        : []),
      ...nivel.adulto.chaves(),
      ...(mapa
        ? [{ titulo: 'O que cada parada treina' }, ...outros.map(umaParada), ...detalhes]
        : [{ recolhido: 'Mais orientações', dentro: detalhes }]),
    ],
  }
}
function umaParada(i) {
  const nome = `${i + 1}. ${games[i].title}`
  const saldo = `${data.stars[i]} de 3 estrelas`
  const ficha = linhasDoJogo(i)
  if (id >= 0) return { recolhido: `${nome}: ${saldo}`, dentro: [ficha] }
  return {
    recolhido: nome,
    aberto: i === 0,
    dentro: [
      ...ficha.linhas.map(({ titulo, texto }) => ({ texto: `<b>${titulo}</b> · ${texto}` })),
      { texto: saldo, discreto: true },
    ],
  }
}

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
      ...[].concat(nivel.anotacao(pagina)),
      ...(nivel.peca?.jogo === pagina && data.stars[pagina] === 3
        ? [{ botoes: [minhaPeca()] }]
        : []),
      ...(data.stars[pagina] === 3 ? [{ texto: games[pagina].ask }, explicacao(pagina)] : []),
      ...nivel.noDiario(pagina).map(({ nome, linhas }) => ({
        recolhido: linhas.length > 1 ? `${nome}: ${linhas.length} testes` : nome,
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
/** Como a conferência chama os mapas que ela já abre filtrados, do básico ao avançado. */
const NA_CONFERENCIA = {
  inventor: ['inventor', 'orbita', 'horta'],
  arquiteto: ['festival', 'estudio', 'mostra'],
  visionario: ['dados', 'cidade', 'sustentavel'],
}
function mostrarConferencia(html) {
  const aviso = modal.querySelector('.matrix p')
  if (!aviso) return
  if (!html) {
    aviso.textContent = 'Não foi possível abrir a conferência agora.'
    return
  }
  const { band } = document.documentElement.dataset,
    noNivel = semAcento(onde.nivel)
  const mapa = NA_CONFERENCIA[band]?.[['basico', 'intermediario', 'avancado'].indexOf(noNivel)]
  const quadro = document.createElement('iframe')
  quadro.title = 'Conferência da BNCC'
  quadro.setAttribute('sandbox', 'allow-scripts')
  quadro.srcdoc = html
    .replace('/*fontes*/', () => document.getElementById('fontes').textContent)
    // Do Explorador: a janela `busca` abre direto na prática de pesquisa.
    .replace('/*pratica*/', String(janela === 'busca'))
    .replace(
      '<html lang="pt-BR">',
      '<html lang="pt-BR" data-faixa="' + (mapa ?? band) + '" data-nivel="' + noNivel + '">',
    )
  aviso.replaceWith(quadro)
}
window.addEventListener('message', ({ source, data: dados }) => {
  if (
    dados?.type === 'observacoes' &&
    source === modal.querySelector('.matrix iframe')?.contentWindow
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
