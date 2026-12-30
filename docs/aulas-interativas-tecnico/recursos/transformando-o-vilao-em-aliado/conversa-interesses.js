const familia = __FAMILIA__
function falaDe(quem, frase) {
  const p = quem === 'pai'
  return (
    '<div class="voz ' +
    quem +
    '"><span class="mini"><img alt="" src="' +
    familia[quem] +
    '"></span><div><b>' +
    (p ? 'Júlio' : 'Dedé') +
    '</b><span>' +
    textoSeguro(frase) +
    '</span></div></div>'
  )
}
function escolherExemplo(botao) {
  const abas = botao.closest('[role="tablist"]')
  if (!abas) return
  for (const aba of abas.querySelectorAll('[role="tab"]')) {
    const ativa = aba === botao
    aba.tabIndex = ativa ? 0 : -1
    aba.setAttribute('aria-selected', String(ativa))
    document.getElementById(aba.getAttribute('aria-controls')).hidden = !ativa
  }
  botao.focus({ preventScroll: true })
}
area.addEventListener('keydown', (e) => {
  const aba = e.target.closest('[role="tab"]')
  if (!aba || e.altKey || e.ctrlKey || e.metaKey) return
  const botoes = Array.from(aba.closest('[role="tablist"]').querySelectorAll('[role="tab"]'))
  const pos = botoes.indexOf(aba),
    n = botoes.length
  const destino = { ArrowRight: (pos + 1) % n, ArrowLeft: (pos + n - 1) % n, Home: 0, End: n - 1 }[
    e.key
  ]
  if (!Number.isInteger(destino)) return
  e.preventDefault()
  escolherExemplo(botoes[destino])
})
function listaInteresses(ids) {
  if (ids[0] === 8)
    return '<p>Ainda dá pra descobrir o que mais chama a atenção dele. Comece pelo que ele quiser mostrar.</p>'
  const rotulo = (i) => selo(temas[i][1]) + '<span>' + nomeDoTema(i) + '</span>'
  if (ids.length === 1) return '<div class="selados"><span>' + rotulo(ids[0]) + '</span></div>'
  return (
    '<p id="instrucao-temas">Escolha um interesse pra ver o exemplo de conversa.</p>' +
    '<div class="selados" role="tablist" aria-labelledby="instrucao-temas">' +
    ids
      .map(
        (i, pos) =>
          '<button type="button" id="tema-aba-' +
          i +
          '" role="tab" data-k="exemplo" data-i="' +
          i +
          '" aria-selected="' +
          (pos === 0) +
          '" aria-controls="conversa-' +
          i +
          '" tabindex="' +
          (pos === 0 ? 0 : -1) +
          '">' +
          rotulo(i) +
          '<span class="marca-aba" aria-hidden="true">✓</span></button>',
      )
      .join('') +
    '</div>'
  )
}
function exemploConversa(i, pos, ids) {
  const [, ico, , , situacao, abertura, resposta, eco, gancho] = temas[i]
  const escuta =
    {
      carro:
        'O Júlio falou no bumerangue. Com uma palavra do próprio Dedé, mostrou que entendeu a explicação dele.',
      musica:
        'O Júlio contou o que ouviu. O Dedé percebe que aquela parte da música agora tem graça pros dois.',
      janelas:
        'O Júlio contou que estava olhando pra asa. Assim, o Dedé percebeu que conseguiu mostrar ao pai algo que ele ainda não tinha visto.',
      dino: 'O Júlio entrou na brincadeira. Agora o Dedé pode contar como imagina esse dinossauro bem na janela de casa.',
      bola: 'Ao contar o que viu no replay, o Júlio mostrou que a explicação do Dedé mudou o jeito dele de assistir à jogada.',
      instrumento:
        'O Júlio contou o que ouviu quando a flauta parou. O Dedé conseguiu ajudar o pai a ouvir um detalhe que antes passava batido.',
    }[ico] ||
    'O Júlio ouviu a resposta e fez um comentário sobre ela. Assim, o Dedé percebe que o pai está acompanhando e tem espaço pra continuar se quiser.'
  const painel =
    ids.length > 1 ? ' role="tabpanel" tabindex="0" aria-labelledby="tema-aba-' + i + '"' : ''
  return (
    '<div class="conversa-tema" id="conversa-' +
    i +
    '"' +
    painel +
    (pos ? ' hidden' : '') +
    '>' +
    '<section class="ensine"><div class="cenaTitulo">' +
    selo(ico) +
    '<div><small>NA PRÁTICA</small><h4>' +
    nomeDoTema(i) +
    '</h4></div></div>' +
    '<h4>Deixe seu filho te ensinar</h4><p>Olhe junto. Se ficar curioso, pergunte e dê tempo pra ele responder. Pra te explicar, seu filho vai escolher o que contar e como mostrar. Pode ser até com um gesto. Comente o que você entendeu.</p>' +
    '<div class="cena">' +
    textoSeguro(situacao) +
    '</div>' +
    falaDe('pai', abertura) +
    falaDe('filho', resposta) +
    falaDe('pai', eco) +
    '<p class="escuta">' +
    escuta +
    '</p></section>' +
    '<section class="retome"><h4>Volte ao assunto outro dia</h4>' +
    '<p>Se alguma coisa fizer você lembrar da conversa, conte pra ele. É gostoso descobrir que alguém lembrou da gente no meio do dia. E agora vocês já têm um assunto em comum, até com a tela desligada.</p>' +
    '<div class="cena">No dia seguinte, o Júlio lembra da conversa.</div>' +
    falaDe('pai', gancho) +
    '</section>' +
    '</div>'
  )
}
function resultadoConversa() {
  const ids = selecionados()
  const uso =
    s.usos === 256
      ? 'Os hábitos na tela ainda ficam em aberto. Você pode observar aos poucos.'
      : 'Nas telas, ele costuma ' + juntar(marcados().map((n) => rotina[n])) + '.'
  let momento = 'Espere uma pausa e acompanhe o que ele quiser dividir com você.'
  if (s.usos & 33 && s.usos & 64)
    momento =
      'Quando ele quiser dividir um vídeo ou uma música, acompanhe um trecho antes de falar.'
  else if (s.usos & 2)
    momento = 'Se ele estiver jogando, espere uma pausa na partida pra conversar.'
  else if (s.usos & 64) momento = 'Se estiver ouvindo algo, deixe o trecho terminar antes de falar.'
  else if (s.usos & 8)
    momento =
      'Se estiver conversando com alguém, respeite a privacidade dele. Espere que ele queira contar.'
  else if (s.usos & 4)
    momento = 'Se estiver criando alguma coisa, dê tempo pra ele mostrar quando quiser.'
  else if (s.usos & 33)
    momento = 'Se ele chamar você pra ver um vídeo, assista primeiro. Espere uma pausa pra falar.'
  return (
    '<article id="resultado" tabindex="-1" aria-labelledby="tituloMapa"><div class="cabeca">' +
    selo('coracao') +
    '<div><small>O MAPA DA SUA FAMÍLIA</small><h3 id="tituloMapa">Do que seu filho gosta</h3></div></div>' +
    '<section class="resumo">' +
    listaInteresses(ids) +
    '<p>' +
    uso +
    '</p><p>Nas próximas aulas, você vai aprender a aproveitar esses momentos pra ajudar seu filho a se desenvolver. Hoje, dá pra começar com uma conversa.</p></section>' +
    ids.map(exemploConversa).join('') +
    '<section class="tente"><h4>' +
    selo('fala') +
    'Pra experimentar em casa</h4><p>' +
    momento +
    ' Guarde um detalhe pra retomar depois. Se hoje ele só quiser companhia, tudo bem.</p></section><section class="resumo"><h4>Pra guardar este mapa</h4><p>Agora escolha um símbolo pra representar seu filho e indique a faixa de idade dele. Nas próximas aulas, esse símbolo vai ajudar você a reconhecer as respostas dele. Na aula 10, elas vão dar origem ao plano da sua família.</p></section></article>' +
    voltar(0, 'Rever minhas escolhas')
  )
}
