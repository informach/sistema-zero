// Um assunto por vez. O texto opcional só aparece nesta abertura da atividade.
const temas = [
  [
    'Animais',
    'tenis',
    '“O que você achou mais engraçado nesse bicho?”',
    'Faça uma pausa antes de o bicho aparecer. Que pista dá pra descobrir só pelo som?',
    'Um de vocês imita um bicho e o outro adivinha. Troquem de vez.',
    'Convide seu filho a desenhar um esconderijo pro gato. Quem quiser procura.',
  ],
  [
    'Dinossauros',
    'dino',
    '“Como você sabe qual é esse?”',
    'Se aparecerem dois dinossauros, deixe seu filho apontar uma diferença.',
    'Escolha um dinossauro em segredo. Seu filho faz perguntas até descobrir qual é.',
    'Ele pode inventar uma pegada no papel e mostrar como seria o dono dela.',
  ],
  [
    'Esporte',
    'bola',
    '“O que você viu nessa jogada que eu perdi?”',
    'Reparem em quem está sem a bola. O que essa pessoa fez?',
    'Se ele quiser, assuma o papel de narrador enquanto ele escolhe a estratégia.',
    'Ele pode desenhar duas posições pra mesma jogada e escolher qual gostaria de tentar.',
  ],
  [
    'Música',
    'musica',
    '“Qual é a parte que você sempre quer ouvir de novo?”',
    'Escutem até a parte preferida. Deixe que ele avise quando ela estiver chegando.',
    'Um faz uma batida na mesa, o outro repete e muda um som.',
    'Convide seu filho a escolher sons de casa pra contar uma história curta.',
  ],
  [
    'Jogos',
    'jogar',
    '“Quando acabar essa rodada, você me mostra o que tentou?”',
    'Num trecho de uma partida, o que chamou a atenção dele? Espere que ele mostre.',
    'Entre duas rodadas, pergunte se ele quer repetir a ideia ou tentar outra.',
    'Se ele pudesse mudar uma regra da brincadeira, o que mudaria? Experimentem no papel.',
  ],
  [
    'Desenhos e histórias',
    'quadrinhos',
    '“Quem você queria que entrasse nessa história?”',
    'No fim do episódio, deixe que ele conte só a cena de que mais gostou.',
    'Um de vocês dá uma pista sobre um personagem. O outro tenta adivinhar.',
    'Seu filho pode desenhar uma cena que aconteceria depois do final.',
  ],
  [
    'Aviões e veículos',
    'aviao2',
    '“Me mostra o que você reparou nesse aí?”',
    'Se houver dois modelos, deixe que ele aponte o detalhe que mais chamou a atenção.',
    'Escolham um veículo na imagem. Deem pistas sem dizer o nome.',
    'Ele pode inventar um trajeto e desenhar um mapa pra alguém tentar seguir.',
  ],
  [
    'Outro assunto',
    'coracao',
    '“O que você mais gosta nisso?”',
    'Quando aparecer algo de que ele gosta, espere pra ver qual detalhe ele comenta.',
    'Escolham algo desse assunto e deem pistas pra outra pessoa adivinhar.',
    'Se ele quiser mostrar uma ideia, deixe que escolha entre contar, desenhar ou demonstrar.',
  ],
  [
    'Ainda vou descobrir',
    'busca',
    'Por enquanto, só repare no que ele volta a procurar.',
    'Veja o que ele decide rever. Pode ser uma cena de poucos segundos.',
    'Que brincadeira ele quer repetir? Acompanhe uma rodada, se for bem-vindo.',
    'Observe o que ele inventa com o que já tem por perto. Pode ser uma história ou uma construção.',
  ],
]
const passos = [
  [
    'uso',
    'Quando ele pega uma tela, o que costuma fazer?',
    'Pense na última vez. Escolha uma cena pra começar.',
    'Na tela',
    [
      ['Assistir', 'filme'],
      ['Jogar', 'jogar'],
      ['Desenhar ou inventar', 'desenho'],
      ['Conversar com alguém', 'fala'],
      ['Pesquisar', 'busca'],
      ['Ainda vou observar', 'coracao'],
    ],
  ],
  [
    'tema',
    'Que assunto desperta a curiosidade dele?',
    'Se vierem vários, escolha um hoje. Você pode refazer o mapa.',
    'Assunto',
    temas,
  ],
  [
    'mostra',
    'O que ele quer dividir com você?',
    'Às vezes, ele só vira a tela pro seu lado. Isso também conta.',
    'O que ele mostra',
    [
      ['Uma cena engraçada', 'tenis'],
      ['Uma descoberta', 'busca'],
      ['Uma conquista', 'estrela'],
      ['Uma ideia dele', 'desenho'],
      ['Prefere fazer sozinho', 'fone'],
      ['Ainda não sei', 'coracao'],
    ],
  ],
  [
    'papo',
    'Quando ele se anima pra contar alguma coisa, do que fala?',
    'Vale lembrar uma conversa no caminho da escola ou algo que ele apontou.',
    'Na conversa',
    [
      ['O que aconteceu', 'quadrinhos'],
      ['Como funciona', 'robo'],
      ['Quem estava lá', 'fala'],
      ['O que quer tentar', 'blocos'],
      ['Prefere mostrar', 'mapa'],
      ['Ainda não percebi', 'busca'],
    ],
  ],
  [
    'fora',
    'E longe da tela, o que ele procura?',
    'Não precisa ter relação com o que você marcou antes.',
    'Fora da tela',
    [
      ['Brincar e se mexer', 'bola'],
      ['Desenhar ou montar', 'blocos'],
      ['Ouvir ou contar histórias', 'livro'],
      ['Explorar a natureza', 'agua'],
      ['Ficar com a turma', 'fala'],
      ['Outra coisa', 'coracao'],
      ['Ainda vou observar', 'busca'],
    ],
  ],
]
const entrada = [
  'Espere o fim de uma cena.',
  'Espere uma pausa na partida.',
  'Espere que ele termine o que está fazendo.',
  'Respeite a conversa. Depois, se ele quiser, ouça o que ele tem pra contar.',
  'Espere que ele encontre o que estava procurando.',
  'Comece acompanhando um momento da rotina.',
]
const proximidade = [
  'Se ele chamar, ria junto. Deixe a pergunta pra depois, se couber.',
  'Deixe ele mostrar primeiro o que descobriu.',
  'Comemore com ele antes de perguntar como conseguiu.',
  'Dê espaço pra ele apresentar a ideia do jeito dele.',
  'Se ele preferir ficar sozinho, respeite. Dá pra retomar o assunto em outra hora.',
  'Não precisa puxar assunto. Veja se ele aponta ou comenta alguma coisa.',
]
const sinais = [
  'Observe a ordem em que ele conta a história.',
  'Repare em como ele explica um detalhe.',
  'Veja quem ele faz questão de incluir.',
  'Escute o que ele pretende fazer primeiro.',
  'Um gesto ou desenho pode contar mais que uma resposta falada.',
  'Observe sem pedir que ele explique.',
]
const fora = [
  'no meio de uma brincadeira',
  'enquanto ele desenha ou monta algo',
  'quando vocês estiverem ouvindo uma história',
  'durante um passeio',
  'quando ele voltar de um encontro com a turma',
  'em outra hora do dia',
  'num momento comum da rotina',
]
const temTentativa = () => s.passo === passos.length
let assuntoLivre = ''
function etapa() {
  const [k, q, dica, , opcoes] = passos[s.passo]
  let h =
    '<div class="andamento"><span>Passo ' +
    (s.passo + 1) +
    ' de 5</span><progress max="5" value="' +
    (s.passo + 1) +
    '"></progress></div>' +
    '<h3 id="pergunta" tabindex="-1">' +
    q +
    '</h3>' +
    ajuda(dica) +
    '<div class="temas" role="group" aria-labelledby="pergunta">' +
    opcoes
      .map(([nome, ico], i) =>
        btn(
          k,
          i,
          '<span class="selo">' + desenhos[ico] + '</span><span>' + nome + '</span>',
          s[k] === i,
        ),
      )
      .join('') +
    '</div>'
  if (k === 'tema' && s.tema === 7)
    h +=
      '<label class="outro" for="assunto">Se quiser, escreva o assunto</label><input id="assunto" maxlength="48" autocomplete="off" aria-describedby="aviso"><p id="aviso" class="legenda">Sem nomes nem dados pessoais. Este texto some ao fechar ou recarregar.</p>'
  h += '<div class="botoes">' + (s.passo ? btn('passo', s.passo - 1, 'Voltar') : '')
  if (mostrar(k)) h += btn('passo', s.passo + 1, s.passo === 4 ? 'Ver meu mapa' : 'Continuar')
  return h + '</div>'
}
function mapa() {
  const tema = temas[s.tema]
  const via = s.via ?? (s.uso <= 2 ? s.uso : 0)
  const nome = s.tema === 7 && assuntoLivre.trim() ? '<span id="livre"></span>' : tema[0]
  const semPergunta = s.tema === 8 || s.mostra >= 4
  const sugestao = semPergunta
    ? proximidade[s.mostra]
    : entrada[s.uso] + ' ' + proximidade[s.mostra]
  const inicio = semPergunta ? sinais[s.papo] : tema[2]
  return (
    '<article id="resultado" tabindex="-1" aria-labelledby="tituloMapa">' +
    '<div class="cabeca"><i>' +
    desenhos[tema[1]] +
    '</i><div><small>MEU MAPA</small><h3 id="tituloMapa">' +
    nome +
    '</h3></div></div>' +
    '<dl>' +
    passos
      .filter(([k]) => k !== 'tema')
      .map(
        ([k, , , rotulo, op]) => '<div><dt>' + rotulo + '</dt><dd>' + op[s[k]][0] + '</dd></div>',
      )
      .join('') +
    '</dl>' +
    '<div class="primeiro"><h3>' +
    (semPergunta ? 'Uma pista pra observar' : 'Se ele quiser conversar') +
    '</h3><p>' +
    sugestao +
    '</p><strong>' +
    inicio +
    '</strong></div>' +
    '<p class="longe">Experimente reparar também ' +
    fora[s.fora] +
    '. ' +
    (semPergunta ? 'Pode ser que apareça outro interesse.' : sinais[s.papo]) +
    '</p>' +
    '<h3 id="ideia">Uma ideia pra outro dia</h3>' +
    '<div class="vias" role="group" aria-labelledby="ideia">' +
    ['Assistir', 'Jogar', 'Criar'].map((v, i) => btn('via', i, v, i === via)).join('') +
    '</div>' +
    '<p id="sugestao">' +
    tema[3 + via] +
    '</p></article>' +
    ajuda(
      'Se só quiserem se divertir, tudo bem. Guarde uma cena na página 3 da apostila ou faça uma captura do mapa. Nas aulas 4 a 7, volte ao assunto que escolheu.',
    ) +
    '<div class="voltarMapa">' +
    btn('passo', 0, 'Rever minhas escolhas') +
    '</div>' +
    '<div class="variar">' +
    btn('variar', 1, 'E se a situação mudar?') +
    '</div>' +
    '<div class="consulta-extra">' +
    ajuda('Quer conferir os cuidados antes de usar a tela?') +
    btn('consulta', 0, 'Antes de ligar · Cinco perguntas') +
    '</div>'
  )
}
function imprevisto() {
  const respostas = [
    'Se der pra antecipar o passeio, o neto e o avô ainda podem torcer juntos. O encontro entre eles faz parte do interesse pela partida.',
    'O jogo fica gravado. O que ele queria era torcer junto com o avô? Pergunte antes de trocar o combinado.',
  ]
  return (
    '<section class="transferir"><h3 id="novocaso" tabindex="-1">E se a situação mudar?</h3>' +
    quadro(
      'bola',
      'A partida com o avô',
      'Hoje a partida ao vivo que ele combinou de ver com o avô vai passar bem na hora do passeio de bicicleta.',
    ) +
    escolha('adaptar', 'O que você diria?', [
      '“Dá pra sair de bicicleta mais cedo?”',
      '“Vamos gravar pra ver depois?”',
    ]) +
    (mostrar('adaptar')
      ? nota('O que pode estar em jogo', respostas[s.adaptar]) +
        nota(
          'No mapa da sua casa',
          'Pode ser o jogo, a companhia ou os dois. O que seu filho gostaria de preservar?',
          'fala',
        )
      : '') +
    acao('variar', 'Voltar ao meu mapa', 0) +
    '</section>'
  )
}
function render(foco) {
  area.innerHTML = consulta
    ? consultar()
    : s.variar
      ? imprevisto()
      : temTentativa()
        ? mapa()
        : etapa()
  if (consulta) area.querySelector(id('sair', 0)).textContent = 'Voltar ao meu mapa'
  const campo = area.querySelector('#assunto')
  if (campo) {
    campo.value = assuntoLivre
    campo.oninput = () => {
      assuntoLivre = campo.value
    }
  }
  const livre = area.querySelector('#livre')
  if (livre) livre.textContent = assuntoLivre.trim()
  if (!foco) return
  const alvo = area.querySelector(foco)
  alvo?.focus({ preventScroll: true })
  alvo?.scrollIntoView({ block: 'nearest' })
}
function salvar(foco, participou = false) {
  render(foco)
  window.learning?.save({ ed: 4, ...s })
  if (participou) window.learning?.participated?.()
}
area.addEventListener('click', (e) => {
  const el = e.target.closest('button')
  if (!el) return
  const k = el.dataset.k,
    i = Number(el.dataset.i)
  if (mudarConsulta(k, i)) return
  if (k === passos[s.passo]?.[0]) {
    if (s[k] !== i) {
      delete s.adaptar
      if (k === 'uso' || k === 'tema') delete s.via
      if (k === 'tema') assuntoLivre = ''
    }
    s[k] = i
    salvar(k === 'tema' && i === 7 ? '#assunto' : id(k, i))
    document.getElementById('atualizacao').textContent =
      'Escolha registrada. ' + (s.passo === 4 ? 'Ver meu mapa' : 'Continuar')
  } else if (k === 'passo') {
    if (i > s.passo && !mostrar(passos[s.passo][0])) return
    s.passo = i
    salvar(temTentativa() ? '#resultado' : '#pergunta', temTentativa())
  } else if (k === 'via') {
    s.via = i
    salvar(id(k, i))
    document.getElementById('atualizacao').textContent = area.querySelector('#sugestao').textContent
  } else if (k === 'variar') {
    s.variar = i
    salvar(i ? '#novocaso' : id(k, 1))
  } else if (k === 'adaptar') {
    s.adaptar = i
    salvar(id(k, i), true)
    document.getElementById('atualizacao').textContent = area.querySelector('.nota').innerText
  }
})
function inicio() {
  consulta = null
  s = { passo: 0 }
  assuntoLivre = ''
}
document.getElementById('reset').onclick = () => {
  inicio()
  salvar('#pergunta')
  document.getElementById('atualizacao').textContent = 'Prática reiniciada.'
}
addEventListener('learning:restore', (e) => {
  inicio()
  const r = e.detail ?? {}
  if (r.ed === 4) {
    const ler = (k, t) => {
      if (Number.isInteger(r[k]) && r[k] >= 0 && r[k] < t) s[k] = r[k]
    }
    ler('passo', 6)
    for (const [k, , , , op] of passos) {
      ler(k, op.length)
      if (!mostrar(k)) break
    }
    const falta = passos.findIndex(([k]) => !mostrar(k))
    if (falta >= 0) s.passo = Math.min(s.passo, falta)
    if (temTentativa()) {
      ler('variar', 2)
      ler('adaptar', 2)
      ler('via', 3)
    }
  }
  render()
})
inicio()
render()
