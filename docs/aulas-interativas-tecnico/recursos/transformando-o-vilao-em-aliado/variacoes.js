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
    'Ele precisa separar uma caixa e uma revista. Já pegou a caixa. O pedido está no seu celular. Chegou uma mensagem por cima do bilhete e ele se distraiu.',
    'Que ajuda faria sentido agora?',
    ['Silenciar os avisos e mostrar o pedido.', 'Anotar os dois itens num papel.'],
    [
      'Ele confere a lista e localiza o que falta. Se ainda não lê, você pode ler com ele ou fazer dois desenhos.',
      'A lista continua à vista e o celular pode sair de cena. Veja se ele encontra o segundo item.',
    ],
    'Que sinal faria você oferecer mais ajuda? E que sinal faria você esperar?',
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
    'O vídeo chegou por mensagem',
    'Seu filho mandou uma gravação de uma manobra de skate. Quando você viu, ele já tinha saído.',
    'Como retomar sem pedir uma explicação?',
    [
      '“Eu achei que ele ia cair naquela última!”',
      '“Vi o vídeo. Quer ver comigo de novo quando chegar?”',
    ],
    [
      'Um detalhe mostra que você viu de verdade. Deixe que ele decida se quer contar alguma coisa.',
      'O convite abre outra chance. Se ele preferir seguir o dia, você pode simplesmente guardar o detalhe.',
    ],
    'Que comentário você faria com as suas palavras?',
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
  if (n === 3 && s.montar === 1) return s.pecaB === 2
  if (n < 6) return mostrar('resposta') || (n === 5 && mostrar('frear'))
  if (n === 6) return s.aba === 1 ? mostrar('ver') : mostrar('tema') && mostrar('fazer')
  if (n === 7) return s.fase === 2
  return s.passo === 4
}
function outraSituacao() {
  const [fig, t, caso, pergunta, opcoes, retorno, reflexao] =
    n === 8 ? imprevistos[s.s0] : variacoes[n]
  const feita = mostrar('adaptar')
  return (
    '<section class="transferir" aria-label="Aplicação em outra situação">' +
    '<h3 tabindex="-1" id="novocaso">E se a situação mudar?</h3>' +
    quadro(fig, t, caso) +
    escolha('adaptar', pergunta, opcoes) +
    (feita
      ? nota('O que muda', retorno[s.adaptar]) + nota('Pra levar pra casa', reflexao, 'fala')
      : ajuda('Experimente uma resposta. Depois, se quiser, compare com a outra.')) +
    acao('variar', n === 8 ? 'Voltar ao meu plano' : 'Voltar à primeira situação', 0) +
    '</section>'
  )
}
