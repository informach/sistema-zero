// A tela dos 15 mapas de Matemática, montada com as peças do design system (`moldura`, que o
// `gameDocument` põe antes). O jogo de cada nível cuida do que está no palco: `#board`, `#question`,
// `#instruction`, `#answer` e `#tray`. A barra, a fala, o pé, as janelas, o fim e a conversa com o mapa
// da plataforma moram aqui, iguais para todos.

// Do Inventor em diante quem desenha é `draw`, e as respostas moram em `book.done`.
const doConstrutor = typeof draw !== 'function'
const palco = document.querySelector('#play article')
// A moldura não mexe por dentro do que tem esta marca.
palco.dataset.fica = ''
const tela = {
  /** O que o Zappy responde embaixo da pergunta: `{ tipo, texto }`. */
  resposta: null,
  /** O que o botão principal diz: `{ nome, papel, icone }`. */
  acao: null,
  conferindo: false,
  impedimento: null,
  /** Depois da terceira estrela: a festa no lugar do palco. */
  fim: false,
  aviso: null,
  /** O exemplo aberto: `{ passo, total, fala }`. Na primeira vez no jogo, com `abertura`. */
  exemplo: null,
  /** No Construtor, o outro caso da mesma rodada: `{ nome, caso }`. */
  maisUm: null,
}
/** No Construtor, a pergunta do caso: o `render` de cada nível escreve aqui. */
let pergunta = ''
const MAIS = { corpo: '<path d="M5 12h14"/><path d="M12 5v14"/>' }
const limpo = (texto) =>
  String(texto ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('"', '&quot;')

const perguntaDaTela = () =>
  doConstrutor
    ? pergunta
    : typeof ask === 'function'
      ? ask()
      : typeof asked === 'function'
        ? asked()
        : D.q
const rodadasDoJogo = () => games[game].slice(1, 4)
const rodadaFeita = (ids) => (doConstrutor ? ids.some(complete) : ids.every(passed))
const rodadaAberta = () =>
  doConstrutor ? round : rodadasDoJogo().findIndex((ids) => ids.includes(id))
// Um lugar por assunto do mapa, para a pessoa ver que mudou de ilha.
const FUNDOS = ['lab', 'praca', 'oficina', 'feira', 'sala']
// Alguns jogos têm cenário próprio, mesmo quando mudam de posição no mapa.
const cenarios = new Map([
  ['A mesa de pesquisa', 'sala'],
  ['O mosaico de duas cores', 'atelie'],
  ['O peso escondido', 'feira'],
  ['Balança de valores', 'lab'],
  ['Dados e amostras', 'lab'],
  ['Oficina de peças', 'atelie'],
  ['Equações em teste', 'lab'],
  ['Dados e chances', 'lab'],
  ['Oficina de sólidos', 'oficina'],
  ['Equações e sistemas', 'lab'],
  ['Oficina 3D', 'oficina'],
  ['Leitura de dados', 'lab'],
])
const lugarDoJogo = () =>
  cenarios.get(games[game][0]) ?? FUNDOS[Math.floor((game * FUNDOS.length) / games.length)]

const ouvir = (onclick) => (narracao ? { liga: { id: 'audio', onclick } } : undefined)
const VOLTAR_AO_MAPA = {
  nome: 'Voltar ao mapa',
  nomeCurto: 'Mapa',
  papel: 'outro',
  icone: 'mapa',
  liga: { onclick: 'menu()' },
}

function peDoJogo() {
  const { exemplo } = tela
  if (tela.fim)
    return {
      botoes: [
        VOLTAR_AO_MAPA,
        {
          nome: 'Jogar de novo',
          nomeCurto: 'De novo',
          papel: 'outro',
          icone: 'recomecar',
          liga: { onclick: 'jogarDeNovo()' },
        },
      ],
      acao: podeSeguir()
        ? { nome: 'Próxima parada', papel: 'seguir', liga: { onclick: 'proximaParada()' } }
        : undefined,
    }
  if (exemplo?.abertura) return {}
  if (exemplo)
    return {
      botoes: [
        {
          nome: 'Passo anterior',
          papel: 'outro',
          icone: 'voltar',
          desligado: exemplo.passo === 0,
          liga: { onclick: 'verPasso(-1)' },
        },
        {
          nome: 'Próximo passo',
          papel: 'outro',
          icone: 'seguir',
          desligado: exemplo.passo === exemplo.total - 1,
          liga: { onclick: 'verPasso(1)' },
        },
        {
          nome: 'Ver de novo',
          papel: 'outro',
          icone: 'recomecar',
          liga: { onclick: 'verPasso(0)' },
        },
      ],
      acao: {
        nome: 'Minha vez',
        papel: 'seguir',
        icone: 'seguir',
        iconeNoFim: true,
        liga: { id: 'check', onclick: 'fecharExemplo()' },
      },
    }
  return {
    dica: {
      nome: 'Dica',
      acao: 'dica',
      desligado: ganhou(),
      liga: { id: 'bulb', onclick: 'pedirDica()' },
    },
    botoes: [
      {
        nome: 'Recomeçar',
        acao: 'recomecar',
        liga: { id: 'retry', onclick: 'recomecar()' },
      },
      {
        nome: 'Desfazer',
        acao: 'desfazer',
        desligado: ganhou() || !passos.length,
        liga: { id: 'undo', onclick: 'desfazer()' },
      },
      ...(doConstrutor
        ? []
        : [
            {
              nome: 'Diário',
              figura: 'diario',
              cor: 'laranja',
              liga: { id: 'pocket', onclick: 'diary()' },
            },
          ]),
    ],
    acao: tela.conferindo
      ? { nome: 'Conferir', papel: 'terminar', ocupado: 'Conferindo', liga: { id: 'check' } }
      : [
          ...(doConstrutor && won && tela.maisUm
            ? [
                {
                  nome: tela.maisUm.nome,
                  papel: 'outro',
                  icone: MAIS,
                  liga: { onclick: `enter(game,round,${tela.maisUm.caso},false,true)` },
                },
              ]
            : []),
          ...(tela.resposta?.rever
            ? [
                {
                  nome: 'Tentar de novo',
                  papel: 'denovo',
                  liga: { id: 'check', onclick: 'reverResposta()' },
                },
              ]
            : tela.acao
              ? [{ ...tela.acao, liga: { id: 'check', onclick: 'verify()' } }]
              : []),
        ],
  }
}

function apoiosDaBarra() {
  if (tela.fim || tela.exemplo) return []
  const calculadora = typeof calculator === 'function'
  return [
    ...(temExemplo && !ganhou()
      ? [
          {
            nome: 'Ver exemplo',
            nomeNoPe: 'Exemplo',
            papel: 'outro',
            icone: 'ver',
            liga: { onclick: 'abrirExemplo()' },
          },
        ]
      : []),
    ...(calculadora
      ? [
          {
            nome: 'Calculadora',
            papel: 'outro',
            icone: 'calculadora',
            liga: { onclick: 'calculator()' },
          },
        ]
      : []),
  ]
}

const ganhou = () => (doConstrutor ? won : win)
const respostaDita = () => tela.resposta?.texto ?? ''

/** O nome do botão principal nesta hora. Depois do acerto ele leva adiante. */
function dizerAcao(nome) {
  tela.acao = ganhou()
    ? { nome, papel: nome === 'Próxima rodada' ? 'terminar' : 'seguir' }
    : { nome, papel: doConstrutor && trial ? 'outro' : 'terminar' }
  pintar()
}
/** Para onde o botão leva: outra etapa, outra rodada ou a pergunta do fim. */
function seguinte() {
  if (lastStep()) return 'Desafio final'
  const etapas = all(game)
  const proxima = [...etapas.slice(etapas.indexOf(id) + 1), ...etapas].find((k) => !passed(k))
  return rodadasDoJogo()[rodadaAberta()].includes(proxima) ? 'Continuar' : 'Próxima rodada'
}
/** Enquanto a resposta vai e volta, ninguém mexe no jogo. */
function travar(sim) {
  if (sim) tela.resposta = null
  tela.conferindo = palco.inert = sim
  pintar()
}
const jeitoDoZappy = () =>
  tela.resposta?.tipo === 'certa'
    ? moldura.imagens.zappy.celebrating
    : tela.resposta
      ? moldura.imagens.zappy.speaking
      : moldura.imagens.zappy.thinking

/** Põe na tela o que mudou. O palco fica como está: quem mexe nele é o jogo. */
function pintar() {
  if (game < 0 || get('play').hidden) return
  if (tela.impedimento) return mostrarImpedimento(tela.impedimento)
  const { exemplo, resposta } = tela
  const falha = resposta?.tipo === 'falha' && !exemplo
  const recado = tela.conferindo ? 'Estou conferindo.' : falha ? resposta.texto : null
  const aviso =
    falha && resposta.semInternet
      ? '<svg aria-hidden="true" class="sem-internet" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="m2 2 20 20M8.5 5.3A16 16 0 0 1 22 9M2 9a16 16 0 0 1 3-2m8 3a11 11 0 0 1 5.5 2.4m-13 0A11 11 0 0 1 9 10.5M9 16a5 5 0 0 1 5-0.7M12 20h.01"/></svg>'
      : ''
  moldura.por(
    get('tela'),
    moldura.tela({
      onde: moldura.onde,
      nome: games[game][0],
      voltar: { liga: { id: 'back', onclick: 'menu()' }, rotulo: 'Voltar ao mapa' },
      rodadas: {
        feitas: rodadasDoJogo().map(rodadaFeita),
        agora: rodadaAberta() + 1,
        abrir: (rodada) => ({ onclick: `jump(${rodada - 1})` }),
        fechada: () => tela.conferindo || !!exemplo,
      },
      apoios: apoiosDaBarra(),
      adulto: {
        liga: { id: 'adultButton', onclick: 'adult()' },
        registro: moldura.onde.faixa === 'Realizador',
      },
      ...(tela.fim
        ? {
            fim: {
              cena: moldura.imagens.cena,
              ouvir: ouvir('lerFim()'),
              frase: tela.fraseFinal,
              carta: doConstrutor
                ? undefined
                : [
                    { cru: `<div id="ponte" class="do-jogo" data-fica>${bridge()}</div>` },
                    {
                      botoes: [
                        {
                          nome: 'Diário de testes',
                          figura: 'diario',
                          cor: 'laranja',
                          liga: { onclick: 'diary()' },
                        },
                      ],
                    },
                  ],
            },
          }
        : exemplo?.abertura
          ? abertura(exemplo)
          : {
              fala: {
                zappy: exemplo ? moldura.imagens.zappy.speaking : jeitoDoZappy(),
                pergunta: `<span id="normal" tabindex="-1"${falha ? ' data-falha' : ''}${recado ? ' role="status"' : ''}>${limpo(exemplo ? exemplo.fala : (recado ?? perguntaDaTela()))}</span>`,
                resposta:
                  exemplo || recado
                    ? null
                    : resposta && {
                        tipo: resposta.tipo,
                        texto: `<span id="feedback">${limpo(resposta.texto)}</span>`,
                      },
                ouvir: ouvir('speak()'),
              },
              lugar: lugarDoJogo(),
              palco: '<article data-fica></article>',
              solto: true,
              aviso: exemplo
                ? { icone: 'ver', texto: `Exemplo, passo ${exemplo.passo + 1} de ${exemplo.total}` }
                : tela.aviso,
            }),
      ...peDoJogo(),
    }),
  )
  const vaga = get('tela').querySelector('article[data-fica]')
  if (vaga && vaga !== palco) {
    palco.hidden = false
    vaga.replaceWith(palco)
  }
}

/** A primeira vez no jogo: o convite, e o exemplo numa tela pequena. */
function abertura({ passo, total, fala }) {
  const ultimo = passo === total - 1
  const { convite, abertura } = moldura.abertura({
    crianca: /^(Construtor|Inventor)$/.test(moldura.onde.faixa),
    vamos: { id: 'check', onclick: 'fecharExemplo()' },
    telinha: {
      palco: '<article data-fica></article>',
      titulo: `Exemplo, passo ${passo + 1} de ${total}`,
      legenda: limpo(fala),
      ...(ultimo
        ? { deNovo: { onclick: 'verPasso(0)' } }
        : { proximo: { onclick: 'verPasso(1)' } }),
    },
  })
  return {
    fala: {
      zappy: moldura.imagens.zappy.speaking,
      pergunta: `<span id="normal" tabindex="-1">${convite}</span>`,
      ouvir: ouvir('speak()'),
    },
    lugar: lugarDoJogo(),
    abertura,
  }
}

/** O que o Zappy responde. `como`: 1 ou nada quando ainda não deu, 2 ou `true` no acerto. */
function msg(texto, como = 0) {
  tela.resposta =
    texto === perguntaDaTela()
      ? null
      : { tipo: como === true || como === 2 ? 'certa' : 'quase', texto }
  pintar()
}
// Voltar à montagem não apaga o que a criança fez nem reenvia uma resposta sem alterações.
function reverResposta() {
  if (!tela.resposta?.rever) return
  tela.resposta = null
  pintar()
  const resposta = [...palco.querySelectorAll('input:not(:disabled), textarea:not(:disabled)')]
    .filter((el) => el.getClientRects().length)
    .at(-1)
  const onde = resposta ?? palco.querySelector('button:enabled') ?? get('normal')
  onde?.focus()
}
function pedirDica() {
  if (doConstrutor) {
    helped = true
    msg(proxima(dicas))
    remember()
  } else showHint()
  if (tela.resposta?.tipo === 'quase') tela.resposta.tipo = 'dica'
  pintar()
}

// ── Ver exemplo ──
// Um caso parecido, com outro número, resolvido em três passos. O desenho é o do próprio jogo: só
// enquanto desenha, ele recebe o caso do exemplo; depois volta tudo o que era da criança. Por isso o
// exemplo não muda a resposta nem a montagem dela. Cada nível guarda os seus no `exemplos.js`. No
// Realizador o exemplo é escrito, um para cada pergunta: o caso e, depois, a conta explicada.
const temExemplo = typeof exemplos !== 'undefined' || typeof workedData === 'function'
function exemploDaVez() {
  if (typeof exemplos !== 'undefined') return exemplos[game]
  const [nome, q, conta, explica] = workedData()
  const cartao = (resto = '') =>
    `<div class="exemploEscrito"><h2>${limpo(nome)}</h2><p>${limpo(q)}</p>${resto}</div>`
  return {
    passos: [
      { fala: 'Leia o caso e pense por onde começar.', quadro: cartao() },
      { fala: explica, quadro: cartao(`<strong>${limpo(conta)}</strong>`) },
    ],
  }
}

/** Do Inventor ao Realizador, o desenho é o texto que `tool` (ou `desk`) devolve. */
function desenhoDoExemplo(caso, passo) {
  const real = [D, S, win, review, ready, detail, options, ans]
  const instrumento =
    typeof desk === 'function' ? desk : typeof revisedTool === 'function' ? revisedTool : tool
  D = { ...data[caso.como], ...caso.dados, q: caso.q }
  try {
    S = structuredClone(typeof initialBoard === 'function' ? initialBoard() : D.lab || {})
    Object.assign(S, structuredClone(passo.tela ?? {}))
    win = !!passo.fim
    review = false
    ans = ''
    return passo.desenho ? passo.desenho() : instrumento()
  } finally {
    ;[D, S, win, review, ready, detail, options, ans] = real
  }
}
/** No Construtor, `render` escreve direto no quadro: a linha do caso muda só enquanto ele desenha. */
function desenhoDoExemploNoConstrutor(caso, passo) {
  const real = [i, s, picked, choice, won, trial]
  const linha = data[caso.como]
  i = caso.como
  data[i] = [caso.q, ...linha.slice(1)]
  try {
    s = { ...structuredClone(initial()), ...structuredClone(passo.tela ?? {}) }
    picked = choice = null
    won = false
    // Fora do cartão de desafio, que esconde o brinquedo.
    trial = true
    get('board').className = 'board'
    if (passo.desenho) return passo.desenho()
    render()
    return get('board').innerHTML
  } finally {
    data[i] = linha
    ;[i, s, picked, choice, won, trial] = real
  }
}
function mostrarPasso(n) {
  const caso = exemploDaVez()
  const passo = caso.passos[n]
  Object.assign(tela.exemplo, { passo: n, fala: passo.fala })
  const desenho = doConstrutor ? desenhoDoExemploNoConstrutor : desenhoDoExemplo
  get('board').innerHTML = passo.quadro ?? desenho(caso, passo)
  get('board').inert = true
  get('question').textContent = ''
  // O exemplo escrito já traz a pergunta no quadro.
  get('instruction').textContent = passo.quadro ? '' : caso.q
  get('answer').innerHTML = get('tray').innerHTML = ''
  pintar()
}
/** -1 volta um passo, 1 avança e 0 recomeça. */
function verPasso(para) {
  const { passo, total } = tela.exemplo
  mostrarPasso(para ? Math.min(total - 1, Math.max(0, passo + para)) : 0)
  send({ type: 'stopNarration' })
}
function abrirExemplo(abertura = false) {
  if (tela.conferindo) return
  // Ver o exemplo conta como ajuda, igual à dica. O da abertura não: ele aparece para todo mundo.
  if (!abertura) {
    if (doConstrutor) {
      if (!won) helped = true
      remember()
    } else {
      if (typeof exemploVisto === 'function') exemploVisto()
      else if (!win) S.helped = true
      save()
    }
  }
  tela.exemplo = {
    abertura,
    passo: 0,
    total: exemploDaVez().passos.length,
    // O que estava na tela volta quando o exemplo fecha.
    antes: { resposta: tela.resposta, aviso: tela.aviso, rolagem: palco.scrollTop },
  }
  get('play').classList.add('comExemplo')
  send({ type: 'stopNarration' })
  mostrarPasso(0)
  palco.scrollTop = 0
  get('check').focus({ preventScroll: true })
}
function fecharExemplo() {
  const { resposta, aviso, rolagem } = tela.exemplo.antes
  tela.exemplo = null
  get('play').classList.remove('comExemplo')
  send({ type: 'stopNarration' })
  if (!doConstrutor) draw()
  else {
    render()
    if (won) finish(book.cases[i].detail)
  }
  Object.assign(tela, { resposta, aviso })
  pintar()
  palco.scrollTop = rolagem
  get('check')?.focus({ preventScroll: true })
}

// ── Desfazer: cada toque que muda a montagem ou a resposta vira um passo ──
let passos = [],
  ultimo = null,
  refazendo = false
// O que o jogo anota na montagem e não é peça: ajuda pedida, frases já ditas, conferências.
const ANOTACAO =
  /^(helped|told|errors|tipped|touched|reviewed|lacking|asked|firstTry|labFeedback|slips?|feitas)$/
const montagem = () =>
  doConstrutor
    ? { s, picked, choice }
    : { S: Object.fromEntries(Object.entries(S).filter(([nome]) => !ANOTACAO.test(nome))), ans }
const deQuem = () => (doConstrutor ? `${i} ${trial}` : id)
function anotarPasso() {
  if (refazendo || ganhou()) return
  const agora = { de: deQuem(), texto: JSON.stringify(montagem()) }
  if (ultimo?.de !== agora.de) passos = []
  else if (ultimo.texto !== agora.texto) {
    // Digitar é um passo só, não um por letra.
    const digitando = document.activeElement?.matches?.('input, textarea')
    if (!digitando || !ultimo.digitando) passos.push(ultimo.texto)
    agora.digitando = digitando
    if (tela.resposta?.rever) tela.resposta = null
    tela.aviso = null
  } else return
  ultimo = agora
  pintar()
}
function desfazer() {
  const texto = passos.pop()
  if (!texto) return
  const antes = JSON.parse(texto)
  refazendo = true
  tela.aviso = tela.resposta = null
  if (doConstrutor) {
    ;({ s, picked, choice } = antes)
    change()
  } else {
    const anotado = Object.entries(S).filter(([nome]) => ANOTACAO.test(nome))
    S = { ...antes.S, ...Object.fromEntries(anotado) }
    ans = antes.ans
    draw()
    save()
  }
  refazendo = false
  ultimo = { de: deQuem(), texto }
  pintar()
}
function recomecar() {
  const antes = JSON.stringify(montagem())
  const havia = passos
  refazendo = true
  again()
  refazendo = false
  const agora = JSON.stringify(montagem())
  ultimo = { de: deQuem(), texto: agora }
  passos = antes === agora ? havia : [...havia, antes]
  if (antes !== agora)
    tela.aviso = {
      icone: 'recomecar',
      texto: 'A rodada voltou ao começo.',
      acao: { nome: 'Desfazer', liga: { onclick: 'desfazer()' } },
    }
  pintar()
}

// ── A conversa com a plataforma, que desenha o mapa ──
function contaDoMapa() {
  const paradas = games.map(([nome, ...listas], g) => {
    const estrelas = totalDone(g)
    const emRevisao = !doConstrutor && !!book.retests?.[g]
    const falta = !doConstrutor && estrelas === 3 && isActive(g) && !emRevisao
    const rodadas = listas.slice(0, 3)
    const aberta = doConstrutor
      ? book.last[g]?.[0]
      : book.last[g] && rodadas.findIndex((ids) => !ids.every(complete))
    return {
      nome,
      estrelas,
      rodada: estrelas < 3 && aberta >= 0 ? aberta + 1 : emRevisao ? 1 : null,
      serve: typeof purpose === 'undefined' ? undefined : purpose[g],
      falta: falta ? 'Falta o desafio final' : undefined,
    }
  })
  const recente = book.recent?.[0]
  return { paradas, ultima: recente == null ? null : recente + 1 }
}
function menu() {
  if (tela.exemplo) fecharExemplo()
  send({ type: 'stopNarration' })
  if (typeof closeCalculator === 'function') closeCalculator()
  if (library.open) library.close()
  get('play').hidden = true
  send({ type: 'mapa', ...contaDoMapa() })
}
/** Um jogo vai aparecer: a festa do fim e o exemplo saem, e o palco volta. */
function abrirTela() {
  tela.impedimento = null
  Object.assign(tela, { resposta: null, fim: false, aviso: null, conferindo: false })
  if (!get('play').hidden) return pintar()
  get('play').hidden = false
  pintar()
  send({ type: 'jogo' })
}

// O palco continua montado para que a volta ao mapa não destrua o que foi feito.
function mostrarImpedimento(tipo) {
  const mudou = tipo === 'mudou'
  const crianca = ['Construtor', 'Inventor'].includes(moldura.onde.faixa)
  const titulo = mudou ? 'Este jogo foi trocado por um novo' : 'Este jogo ainda não abre'
  const motivo = mudou
    ? 'As suas estrelas continuam guardadas.'
    : crianca
      ? 'Chame um adulto para ver isso com você.'
      : 'Ele não está liberado para você agora.'
  tela.leituraDoImpedimento = `${titulo}. ${motivo}`
  const acoes = []
  if (!mudou && crianca)
    acoes.push({
      nome: 'Chamar um adulto',
      papel: 'adulto',
      icone: 'adulto',
      liga: { onclick: 'chamarNoJogo()' },
    })
  acoes.push(
    mudou ? { ...VOLTAR_AO_MAPA, nome: 'Ir para o mapa', papel: 'seguir' } : VOLTAR_AO_MAPA,
  )
  if (get('tela').contains(palco)) {
    palco.hidden = true
    get('play').append(palco)
  }
  moldura.por(
    get('tela'),
    moldura.tela({
      onde: moldura.onde,
      nome: games[game][0],
      lugar: lugarDoJogo(),
      voltar: { liga: { id: 'back', onclick: 'menu()' }, rotulo: 'Voltar ao mapa' },
      adulto: {
        liga: { id: 'adultButton', onclick: 'adult()' },
        registro: moldura.onde.faixa === 'Realizador',
      },
      impedimento: {
        titulo,
        motivo,
        zappy: moldura.imagens.zappy.thinking,
        acoes,
        ouvir: ouvir('lerImpedimento()'),
      },
    }),
  )
}
function lerImpedimento() {
  if (tela.impedimento) send({ type: 'narrate', text: tela.leituraDoImpedimento })
}
function chamarNoJogo() {
  abrirJanela({
    titulo: 'Chame um adulto',
    simbolo: { rosto: moldura.imagens.helena },
    conteudo: [{ cru: '<p>Um adulto vai ver com você.</p>' }],
    acoes: [
      {
        nome: 'Um adulto está aqui',
        papel: 'seguir',
        icone: 'adulto',
        liga: { onclick: 'library.close()' },
      },
    ],
  })
}
const VERSAO_NOVA = {
  icone: 'info',
  texto: 'Este jogo ganhou uma versão nova. Você continua nesta, com tudo o que já fez.',
}
const versoesVistas = new Set()
function avisarDaVersao() {
  if (versoesVistas.has(game)) return
  versoesVistas.add(game)
  const aviso = { ...VERSAO_NOVA }
  tela.aviso = aviso
  pintar()
  setTimeout(() => {
    if (tela.aviso !== aviso) return
    tela.aviso = null
    pintar()
  }, 6000)
}
/** O que chega da plataforma depois da primeira mensagem. */
function receber({ data }) {
  if (data?.type === 'voltar') return menu()
  if (data?.type === 'janela') {
    // A partir do mapa não existe rodada aberta. A ficha consulta o pedido,
    // ou a última parada visitada, sem criar uma nova tentativa.
    if (!get('play').hidden) return
    const indice = data.jogo ?? book.recent?.[0]
    game = Number.isInteger(indice) && games[indice] ? indice : 0
    try {
      if (data.qual === 'adult') return adult()
      if (data.qual === 'journal' && !doConstrutor) return diary()
    } catch (erro) {
      console.error(erro)
    }
    send({ type: 'janela', aberta: false })
    return
  }
  if (data?.type === 'jogar') {
    try {
      abrirJogo(data.jogo + 1)
    } catch (erro) {
      get('play').hidden = true
      console.error(erro)
      send({ type: 'falhou' })
    }
  } else if (data?.type === 'storageUnavailable') storageUnavailable()
  else if (data?.error && tela.conferindo) {
    if (data.impedimento === 'mudou' || data.impedimento === 'fechado') {
      tela.impedimento = data.impedimento
      travar(false)
      get('back')?.focus()
      return
    }
    // Um envio sem confirmação não corrige a rodada. A resposta e a montagem ficam para o reenvio.
    tela.resposta = {
      tipo: 'falha',
      semInternet: navigator.onLine === false,
      texto:
        navigator.onLine === false
          ? 'Estamos sem internet. A sua resposta continua aqui.'
          : 'Não consegui guardar. Toque em Conferir de novo.',
    }
    travar(false)
  } else {
    const rever = tela.conferindo && data?.passed === false && !data.error
    result(data)
    if (rever && tela.resposta?.tipo === 'quase' && !ganhou()) {
      tela.resposta.rever = true
      pintar()
    }
    if (data?.novaVersao && !data.error && !tela.fim) avisarDaVersao()
  }
}
const abrirJogo = (numero) => {
  const jogo = numero - 1
  if (!Number.isInteger(numero) || !games[jogo]) return
  const primeiraVez = !book.last[jogo] && !games[jogo].slice(1, 4).flat().some(complete)
  resumeGame(jogo)
  if (primeiraVez && temExemplo) abrirExemplo(true)
}
// O jogo pedido no endereço (`?jogo=NN`), depois que o nível leu a primeira mensagem.
window.addEventListener('message', ({ source, data }) => {
  if (source === parent) abrirJogo(data?.jogo)
})

// ── As janelas ──
const VOLTAR_AO_JOGO = {
  nome: 'Voltar ao jogo',
  papel: 'outro',
  icone: 'voltar',
  liga: { onclick: 'library.close()' },
}
library.setAttribute('aria-labelledby', moldura.titulo)
let janelaAberta = false
new MutationObserver(() => {
  const aberta = !!document.querySelector('dialog[open]')
  if (aberta !== janelaAberta) send({ type: 'janela', aberta })
  janelaAberta = aberta
}).observe(document.body, {
  attributes: true,
  attributeFilter: ['open'],
  childList: true,
  subtree: true,
})

function abrirJanela({ acoes = [VOLTAR_AO_JOGO], ...janela }) {
  const { classe, html } = moldura.janela({
    fechar: { onclick: 'library.close()' },
    acoes,
    ...janela,
  })
  library.className = classe
  library.innerHTML = html
  if (!library.open) library.showModal()
  library.scrollTop = 0
}
/** Uma janela com o que só aquele nível tem, já em HTML. */
function openBox(html, titulo = 'Para ler com calma') {
  abrirJanela({
    largura: 'larga',
    titulo,
    conteudo: [{ cru: `<div class="do-jogo">${html}</div>` }],
  })
}

/** "4 de 12 etapas concluídas. O que foi montado fica guardado neste navegador." */
function contaDasEtapas() {
  const etapas = rodadasDoJogo().flat()
  const feitas = etapas.filter(complete).length
  const guarda = typeof canSave === 'undefined' ? typeof stored === 'undefined' || stored : canSave
  return `${feitas} de ${etapas.length} ${doConstrutor ? 'casos resolvidos' : 'etapas concluídas'}. ${
    guarda
      ? 'O que foi montado fica guardado neste navegador.'
      : 'O que foi montado vale só até fechar o jogo.'
  }`
}

function adult() {
  send({ type: 'stopNarration' })
  if (moldura.onde.faixa === 'Realizador') return makeReport()
  abrirJanela({
    titulo: 'Para o adulto',
    simbolo: { rosto: moldura.imagens.helena },
    conteudo: [
      {
        linhas: [
          ...(doConstrutor
            ? [
                {
                  titulo: 'O que se aprende',
                  texto: limpo(lessons[game]),
                  icone: 'aprender',
                  cor: 'roxo',
                },
                {
                  titulo: 'Como ajudar',
                  texto: limpo(questions[game]),
                  icone: 'ajudar',
                  cor: 'rosa',
                },
              ]
            : [
                {
                  titulo: 'Como ajudar',
                  texto:
                    'Peça uma previsão antes do teste. Mudem uma coisa por vez e comparem com o que ficou no diário. Dá para explicar em voz alta.',
                  icone: 'ajudar',
                  cor: 'rosa',
                },
                {
                  titulo: 'Para perguntar',
                  texto: limpo(bridges[game][0]),
                  icone: 'perguntar',
                  cor: 'azul',
                },
              ]),
          { titulo: 'Até agora', texto: contaDasEtapas(), icone: 'conferir', cor: 'verde' },
        ],
      },
      ...(doConstrutor ? rodadasDoJogo().map(casosDaRodada) : []),
    ],
  })
}
/** No Construtor o adulto escolhe um caso para ver junto. */
function casosDaRodada(ids, r) {
  return {
    recolhido: `Rodada ${r + 1}: ${ids.filter(complete).length} de ${ids.length}`,
    aberto: r === round,
    dentro: [
      {
        itens: ids.map((caso, v) => {
          const { complete: feito, helped: apoio } = book.cases[caso] ?? {}
          return {
            titulo: `${feito ? 'Resolvido' : `Caso ${v + 1}`}${apoio ? ', com ajuda' : ''}`,
            texto: limpo(data[caso][0]),
            botao: {
              nome: 'Abrir',
              papel: 'outro',
              icone: 'continuar',
              liga: { onclick: `library.close();enter(game,${r},${v},false,true)` },
            },
          }
        }),
      },
    ],
  }
}

function chooseCase() {
  abrirJanela({
    titulo: 'Casos da rodada',
    frase: games[game][0],
    simbolo: { icone: 'conferir', cor: 'verde' },
    conteudo: casosDaRodada(rodadasDoJogo()[round], round).dentro,
  })
}

function anotarNoDiario(campo, valor) {
  book.notes[game][campo] = valor
  save()
}
function diary() {
  book.notes[game] ??= {}
  const n = book.notes[game]
  abrirJanela({
    titulo: 'Diário de testes',
    frase: games[game][0],
    simbolo: { icone: 'diario', cor: 'laranja' },
    conteudo: [
      ...(typeof brief === 'function' && !get('play').hidden && !tela.fim
        ? [{ cru: `<div class="do-jogo">${brief()}</div>` }]
        : []),
      { cru: `<div id="records" class="do-jogo">${snapshots()}</div>` },
      ...perguntasDoDiario().map((rotulo, j) => ({
        campo: {
          nome: `diario-${j}`,
          rotulo,
          valor: n[j] ?? '',
          liga: { oninput: `anotarNoDiario(${j},this.value)` },
        },
        ate: 750,
      })),
      { texto: 'Escreva só se quiser. O diário fica neste navegador.', discreto: true },
      ...(typeof reportV === 'function'
        ? [
            {
              botoes: [
                {
                  nome: 'Revisar meu registro',
                  papel: 'outro',
                  icone: 'projeto',
                  liga: { onclick: 'makeReport()' },
                },
              ],
            },
          ]
        : []),
    ],
  })
}

/** O registro do Visionário e do Realizador: o que a pessoa testou e concluiu, em texto. */
function makeReport() {
  book.notes[game] ??= {}
  abrirJanela({
    titulo: 'Meu registro',
    frase: games[game][0],
    simbolo: { icone: 'projeto', cor: 'azul' },
    conteudo: [
      {
        linhas: [
          { titulo: 'Neste jogo', texto: contaDasEtapas(), icone: 'conferir', cor: 'verde' },
          ...(typeof purpose === 'undefined'
            ? []
            : [
                {
                  titulo: 'O que você treina',
                  texto: limpo(purpose[game]),
                  icone: 'aprender',
                  cor: 'roxo',
                },
              ]),
        ],
      },
      { cru: `<div class="memoV">${limpo(reportV(book.notes[game]).join('\n\n'))}</div>` },
      { texto: 'Releia e explique a decisão com as suas palavras.', discreto: true },
      {
        botoes: [
          {
            nome: 'Abrir o diário',
            figura: 'diario',
            cor: 'laranja',
            liga: { onclick: 'diary()' },
          },
          {
            nome: 'Baixar texto',
            papel: 'outro',
            icone: 'baixar',
            liga: { onclick: 'exportMemo()' },
          },
        ],
      },
    ],
  })
}
function exportMemo() {
  const texto = library.querySelector('.memoV').innerText
  send({ type: 'exportDiary', game: game + 1, text: texto })
}

// ── O fim do jogo ──
function mostrarFim() {
  if (!doConstrutor) book.notes[game] ??= {}
  if (library.open) library.close()
  // No Construtor a explicação do último acerto fica sob as estrelas.
  tela.fraseFinal = doConstrutor && tela.resposta?.tipo === 'certa' ? tela.resposta.texto : ''
  Object.assign(tela, { fim: true, resposta: null, aviso: null })
  pintar()
  prepararPonte()
  get('tela').querySelector('.kz-fim h2')?.focus({ preventScroll: true })
}
// Onde a pergunta final pede um argumento, a próxima parada espera por ele.
const podeSeguir = () => doConstrutor || typeof defend !== 'function' || !!book.notes[game]?.solved
function proximaParada() {
  if (typeof nextGame === 'function') return nextGame()
  if (game === games.length - 1) menu()
  else resumeGame(game + 1)
}
function jogarDeNovo() {
  if (doConstrutor) enter(game, 0, version)
  else if (typeof solveAgain === 'function') solveAgain()
  else replayGame()
}
function lerFim() {
  send({
    type: 'narrate',
    text: `Você fez o jogo todo! ${get('ponte')?.innerText ?? tela.fraseFinal}`.slice(0, 2000),
  })
}

/** A pergunta do fim volta como estava, com o que a pessoa já escolheu. */
function prepararPonte() {
  if (doConstrutor) return
  if (typeof syncFinal === 'function') return syncFinal()
  const n = book.notes[game]
  if (typeof judge === 'function' && (n.solved || n.tried)) judge(order(game))
}
