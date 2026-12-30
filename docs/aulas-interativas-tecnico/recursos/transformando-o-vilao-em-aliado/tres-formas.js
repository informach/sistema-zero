const tresFormas = [
  ['Juntos', 'fala'],
  ['Uma pista', 'busca'],
  ['Jogo orientado', 'jogar'],
]
const mochilaDeCasa = [
  'O que faltou?',
  'mochila',
  'A toalha já tá na mochila. Seu filho esqueceu os chinelos e pergunta “Tá tudo aí?”',
  [
    '“Pega os chinelos.”',
    '“Eram duas coisas. Já foi a toalha.”',
    '“Quer olhar os desenhos da lista?”',
  ],
  [
    [
      '“Tá bom!”',
      'Resolve rápido quando é preciso sair. Você lembrou pela criança. Numa hora tranquila, vale devolver parte da lembrança.',
    ],
    ['“Não sei, pai. O que era mesmo?”', 'A primeira pista não bastou.'],
    [
      'A criança aponta os chinelos.',
      'A imagem apoia a memória. A criança ainda compara o que está na mochila com a lista.',
    ],
  ],
  [
    '“Pensa mais um pouquinho.”',
    '“Quando você sai da água, o que põe no pé?”',
    '“Faltam os chinelos. Pega ali, por favor?”',
  ],
  [
    '“Mas eu já pensei!” Se a pergunta não ajuda, mude a pista ou mostre.',
    '“Ah, os chinelos!” Você deu uma pista diferente. Na próxima vez, espere pra ver se ela lembra.',
    'A criança pega o par e termina de arrumar. Se estão com pressa, resolver agora e tentar de novo em outro dia também vale.',
  ],
  'A criança ainda não lembrou. E agora?',
]
function umaPista() {
  const [, fig, caso, frases, efeitos, alternativas, reacoes, pergunta] = mochilaDeCasa
  let h =
    quadro(fig, 'Uma pista de cada vez', caso) +
    op('pistaCasa', 'O que você diria em casa?', frases)
  if (mostrar('pistaCasa')) {
    const [fala, efeito] = efeitos[s.pistaCasa]
    h += nota(fala, efeito, 'fala')
    if (s.pistaCasa === 1) {
      h += op('outraPista', pergunta, alternativas)
      if (mostrar('outraPista')) h += nota('E agora?', reacoes[s.outraPista])
    }
    if (s.pistaCasa !== 1 || mostrar('outraPista'))
      h +=
        ajuda(
          'O que ainda ficou pra criança lembrar? Varie a ajuda conforme a idade, o cansaço e a pressa.',
        ) + acao('irCena', 'Ver como o jogo pode ajudar', 2)
  }
  return h + btn('emCasa', 0, 'Voltar à estrada', false)
}
function participar() {
  const i = s.aba ?? 0
  if (s.montar === 1) return duasPistas()
  let h = faixaDeCenas(tresFormas, 'O mesmo caminho, três formas de ajudar')
  if (i === 1 && s.emCasa) return h + umaPista()
  const retorno = mostrar('resposta')
  const figura = retorno && i === 0 ? 2 : 1
  h +=
    '<figure class="pista-familia">' +
    circuito(true, figura) +
    '<figcaption>' +
    (figura === 2
      ? 'A curva liga as duas pontas.'
      : 'O carro seguiu reto. A chegada ficou lá embaixo.') +
    '</figcaption></figure>'
  if (i === 2)
    return (
      h +
      nota(
        'E quando o jogo já dá uma pista?',
        'Experimente duas versões. Veja em qual delas você precisa planejar o caminho e como dá pra conferir uma tentativa.',
        'fala',
      ) +
      acao('montar', 'Experimentar as duas pistas', 1) +
      ajuda('Já tem uma atividade em mente? Veja o que ela permite ao seu filho fazer.') +
      abrirPainel()
    )
  if (!i) {
    h += op('resposta', '“Pai, me ajuda?” Vocês têm um tempo juntos. O que você diria?', [
      '“É essa que vira pra baixo, olha.”',
      '“Eu sigo daqui do carro. Você começa na bandeira?”',
    ])
    if (retorno)
      h +=
        nota(
          'A estrada ficou pronta',
          s.resposta === 1
            ? '“Pai, seu dedo tá aqui do lado e o meu tá embaixo. Já sei qual é!” Vocês dividiram o problema. Ele imaginou e escolheu a curva.'
            : '“Essa, pai? Foi!” Mostrar resolve e pode ajudar a aprender a encaixar. Dá pra ajudar a planejar sem escolher por ele? Experimente a outra fala.',
          'fala',
        ) + acao('irCena', 'E se eu der só uma pista?', 1)
  } else {
    h += op('resposta', 'Você só tem um minuto. Ele já sabe encaixar. Qual pista pode ajudar?', [
      '“Tenta outra vez, filho.”',
      '“Começa na bandeira e volta com o dedo. Onde parou?”',
    ])
    if (retorno)
      h +=
        nota(
          s.resposta ? '“Ah, tem que virar lá embaixo!”' : '“Mas eu já tentei, pai!”',
          s.resposta
            ? 'Você deu um ponto de partida. Ele ainda precisa escolher a curva e testar. Se quiser tentar sozinho, espere. Se travar, voltem a fazer juntos.'
            : 'Ele quer tentar, mas ainda não sabe o que observar. Uma pista mais específica pode ajudar. Experimente a outra frase.',
          'fala',
        ) + acao('emCasa', 'Experimentar com a mochila', 1)
  }
  return h
}
function restaurarFormas(ler, antigo) {
  if (!antigo) {
    ler('aba', 3)
    if (s.aba !== 2) ler('resposta', 2)
    if (s.aba === 1) {
      ler('emCasa', 2)
      ler('pistaCasa', 3)
      if (s.pistaCasa === 1) ler('outraPista', 3)
    }
  }
  lerPista(ler)
  ler('dicaJogo', 2)
  ler('especial', 2)
  restaurarPainel(ler)
  if (s.montar || s.especial) s.aba = 2
}
