// A segunda situação mantém o objetivo e muda uma condição. O responsável decide como se adaptar.
const variacoes = [
  null,
  [
    'relogio',
    'É ao vivo',
    'Vocês costumam sair de bicicleta antes de ver o vídeo. Hoje, seu filho combinou de torcer com o avô num jogo ao vivo, bem na hora do passeio.',
    'Como você protegeria o encontro e o passeio?',
    ['“Dá pra sair um pouco mais cedo?”', '“Vamos gravar pra ver depois?”'],
    [
      'Se couber, o passeio muda de hora e os dois ainda torcem juntos. Confira o horário de terminar também.',
      'O vídeo fica guardado, mas o encontro com o avô pode se perder. Quem sabe vocês combinam de assistir juntos a um trecho em outro horário?',
    ],
    'Na sua casa, o que precisa ter hora certa? O que pode mudar?',
  ],
  [
    'livro',
    'O bilhete da escola',
    'Ele leu “traga uma caixa e uma revista”. Quando foi pegar a caixa, chegou uma mensagem por cima do bilhete. Ao voltar, lembrou do segundo item.',
    'O que ele precisou manter na cabeça?',
    ['O que ainda faltava separar.', 'Quem mandou a mensagem.'],
    [
      'Ele guardou uma parte do pedido enquanto fazia outra coisa. É a memória de trabalho entrando em ação.',
      'O aviso chamou a atenção. Pra terminar de separar o material, ele ainda precisava se lembrar da revista.',
    ],
    'Na sua rotina, quando seu filho precisa se lembrar de uma coisa enquanto faz outra?',
  ],
  [
    'desenho',
    'Uma receita no celular',
    'Sua filha abriu um vídeo de receita. Uma hora ela volta no trecho da cobertura. Depois rabisca três bolos.',
    'O que você já consegue afirmar?',
    ['Ela inventou três receitas.', 'Ela voltou no vídeo e fez três desenhos.'],
    [
      'Talvez sejam receitas novas, talvez sejam cópias. “Posso ver o que você desenhou?” pode esclarecer.',
      'Isso você viu. Se ela quiser mostrar, repare se mudou a cobertura, a ordem ou só o desenho.',
    ],
    'No lugar da corrida, agora é uma receita. O que ficou nas mãos dela?',
  ],
  [
    'fala',
    'Você não viu o vídeo',
    'Sua filha viu um vídeo sobre vulcões enquanto você trabalhava. Você não sabe nada do que passou nele.',
    'Como pedir pra ela te explicar?',
    [
      '“Eu nunca entendi por que o vulcão explode. Você me explica?”',
      '“Me conta o vídeo inteiro, do começo.”',
    ],
    [
      'Você não precisa saber a resposta. Ela ensina, você escuta e pergunta do que ficou curioso.',
      'Contar tudo de uma vez é difícil. Se ela travar, escolha um pedacinho. “De onde sai a lava?”',
    ],
    'Que pergunta você faria sobre o último vídeo que seu filho viu?',
  ],
  [
    'jogar',
    'A equipe ainda está jogando',
    'Desta vez, sua filha joga com amigos. Faltam cinco minutos pra sair. A rodada acabou e a próxima levaria quinze.',
    'O que dá pra combinar sem atrasar?',
    ['“Avisa a turma e vamos guardar?”', '“Começa e sai no meio quando eu chamar.”'],
    [
      'A pausa entre partidas permite despedida sem abandonar uma equipe. Ajude a combinar outro horário, se couber.',
      'O aviso cuida do horário, mas a rodada ficaria pela metade. Vale usar o intervalo de agora pra se despedir.',
    ],
    'O que você combinaria antes de começar na próxima vez?',
  ],
  [
    'fala',
    'Ele pediu ajuda',
    'Na chamada, ele para e sussurra “Pai, me ajuda a contar?”',
    'Como entrar na história?',
    ['Contar tudo de uma vez.', 'Oferecer o começo e combinar quem continua.'],
    [
      'A história chegou à avó. Pergunte se ele quer acrescentar alguma coisa.',
      '“Eu conto onde foi e você conta o que aconteceu, pode ser?” Ele pode preferir que você conte tudo.',
    ],
    'Que sinal seu filho usa quando quer que você participe?',
  ],
  [
    'busca',
    'Dois resultados diferentes',
    'O amigo testou em casa e o outro avião foi mais longe.',
    'O que comparar primeiro?',
    [
      'A quantidade de curtidas de cada vídeo.',
      'As dobras, a largada e quantas tentativas fizeram.',
    ],
    [
      'Popularidade não explica o resultado. Olhem como cada teste foi feito.',
      'Se as condições mudaram, os dois relatos podem ser verdadeiros. Anotem uma diferença e investiguem.',
    ],
    'Que dúvida do seu filho merece ficar em aberto até aparecer uma pista melhor?',
  ],
  [
    'modelo',
    'A porta da casinha',
    'Seu filho modelou uma casa. De frente a porta parece enorme. De lado o boneco não passa.',
    'Como ajudar sem redesenhar a casa?',
    [
      '“Quer virar a casa pra gente olhar de lado?”',
      '“Quer que eu segure o boneco enquanto você testa?”',
    ],
    [
      'O novo ângulo pode revelar o que está apertado. Espere que ele escolha se muda a abertura ou o boneco.',
      'Você ajuda a fazer o teste. Ele continua decidindo o que precisa mudar no projeto.',
    ],
    'No mapa você testou uma seta. O que funcionou como teste na casinha?',
  ],
  [
    'busca',
    'Duas caixas azuis',
    'A pista é “o brinquedo está na caixa azul”. Tem duas caixas azuis. Você abriu a certa de primeira.',
    'O acerto mostra que a pista funciona?',
    ['“Deu certo, vamos pra próxima!”', '“Olha, eu também podia ter aberto essa.”'],
    [
      'Pode ter sido sorte. Que tal colocar as caixas lado a lado pra quem inventou perceber a dúvida?',
      'Você mostrou uma segunda resposta sem dar a nova pista. Deixe que a criança escolha um detalhe que diferencie as duas.',
    ],
    'Como você conferiria a nova pista com alguém que ainda não viu a resposta?',
  ],
]
const imprevistos = [
  [
    'relogio',
    'O dia ficou mais curto',
    'A volta pra casa atrasou. Agora o vídeo que vocês escolheram vai passar da hora de dormir.',
    'O que muda no plano?',
    ['Guardar o vídeo e escolher outro horário.', 'Procurar um trecho menor.'],
    [
      'Explique por que mudou e, se puder, combinem quando vão retomar.',
      'Se já começou o horário sem telas, guarde até o trecho curto. Um pedaço da história pode ser contado de memória.',
    ],
    'Que frase você usaria pra manter o limite sem culpar ninguém?',
  ],
  [
    'filme',
    'Ela só quer assistir',
    'Você separou tempo pra conversar. Sua filha chega cansada e pede pra ver o desenho quietinha.',
    'O que ainda cabe hoje?',
    ['Sentar ao lado, se ela quiser.', 'Deixar a conversa pra outra hora.'],
    [
      'Ficar perto em silêncio também é companhia. O horário combinado ainda vale.',
      'Se ela quiser retomar amanhã, lembre uma coisa do desenho. Se não, deixe passar.',
    ],
    'O que te mostrou que era hora de ouvir?',
  ],
  [
    'jogar',
    'Sem plateia hoje',
    'Você combinou de ver uma rodada. Na hora do jogo, seu filho pede pra ficar só com o time.',
    'Como você responderia?',
    [
      '“Tá bom. Me conta depois se quiser.”',
      '“Quer que eu volte no intervalo só pra avisar a hora?”',
    ],
    [
      'Você deixou a conversa aberta. Continue acompanhando contatos e horários de acordo com a idade.',
      'Combine o aviso sem interromper a rodada. Se o horário já estiver claro, talvez ele nem precise do lembrete.',
    ],
    'Como você pode respeitar o espaço dele e continuar cuidando da segurança?',
  ],
  [
    'fala',
    'A ligação caiu',
    'Seu filho estava contando uma novidade. A chamada caiu e ninguém conseguiu voltar.',
    'O que cabe agora?',
    ['Sugerir um áudio curto.', 'Esperar outra oportunidade.'],
    [
      'Deixe ele decidir se quer gravar. Confira junto o contato antes de enviar.',
      'Se ele preferir, guardem uma pista do que queria contar.',
    ],
    'Como saber se ele quer continuar?',
  ],
  [
    'busca',
    'A resposta ficou pra depois',
    'A busca acabou em propaganda. Está na hora de sair.',
    'Como fechar?',
    ['Anotar a dúvida e combinar quando voltar.', 'Usar a primeira resposta porque está tarde.'],
    [
      'Uma pergunta em aberto também é um resultado honesto.',
      'A pressa é uma boa razão pra parar. Marquem o que ainda precisa ser conferido.',
    ],
    'Que outra fonte vocês poderiam consultar fora da tela?',
  ],
  [
    'mapa',
    'O projeto ficou pra amanhã',
    'Você esperou pra ver o desenho pronto. A criança cansou no meio e o tempo combinado acabou.',
    'Como retomar sem terminar por ela?',
    ['Guardar uma cópia do jeito que está.', 'Perguntar onde ela quer recomeçar.'],
    [
      'Se ela precisar, ajude a salvar. A decisão de voltar ao desenho continua com ela.',
      'Se ela estiver cansada demais pra responder, guarde o trabalho. Uma pausa já resolve por hoje.',
    ],
    'Na próxima vez, qual parte você pode apoiar e qual fica com ela?',
  ],
]
function temTentativa() {
  if (n === 1) return mostrar('cena') && mostrar('meta')
  if (n === 3 && s.aba === 1 && s.emCasa) return mostrar('pistaCasa')
  if (n === 3 && s.montar === 1) return s.pecaB === 2
  if (n < 8) return mostrar('resposta') || (n === 5 && mostrar('frear'))
  if (n === 8) return s.aba === 1 ? mostrar('ver') : mostrar('tema') && mostrar('fazer')
  if (n === 9) return s.fase === 2
  return s.passo === roteiro.length
}
function outraSituacao() {
  const [fig, t, caso, pergunta, opcoes, retorno, reflexao] =
    n === 10 ? imprevistos[s.s0] : variacoes[n]
  const feita = mostrar('adaptar')
  return (
    '<section class="transferir" aria-label="Aplicação em outra situação">' +
    '<h3 tabindex="-1" id="novocaso">E se a situação mudar?</h3>' +
    quadro(fig, t, caso) +
    escolha('adaptar', pergunta, opcoes) +
    (feita
      ? nota('O que muda', retorno[s.adaptar]) + nota('Pra levar pra casa', reflexao, 'fala')
      : ajuda('Experimente uma resposta. Depois, se quiser, compare com a outra.')) +
    acao('variar', n === 10 ? 'Voltar ao meu plano' : 'Voltar à primeira situação', 0) +
    '</section>'
  )
}
