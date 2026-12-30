// As linhas seguem as seis escolhas de início. As colunas acompanham os desfechos após a experiência em casa.
const desfechos = [
  'Quero repetir',
  'Não coube',
  'Ele não quis',
  'Houve conflito',
  'Ficamos sem tela',
  'Pediu ajuda',
]
const respostasDaSemana = [
  [
    'Se ele já se antecipou ao aviso, espere um pouco antes de lembrar na próxima vez. Confira se o horário continua funcionando.',
    'Olhem quanto dura a atividade antes de começar. Se já está tarde, guardem a ideia pra outro dia.',
    'Ele pode não querer parar. Acolha a vontade e cumpra o limite. “Eu sei que você queria mais. Amanhã dá pra continuar daqui.”',
    'Quando estiverem tranquilos, combinem um final que vocês consigam reconhecer. “É quando acabam os créditos. O próximo fica pra amanhã.”',
    'O que coube no lugar da tela? Se deu pra brincar, conversar ou descansar, decidam que horário querem proteger de novo.',
    'Mostre uma vez como pausar e guardar o ponto. Na próxima, fique perto e deixe que ele tente.',
  ],
  [
    'Retome amanhã um detalhe do vídeo. “Hoje eu olhei pra asa do avião, igual você me mostrou.” Espere pra ver se ele quer contar mais.',
    'Peça que ele separe só a parte que queria mostrar. Se nem isso couber, diga quando pode ver e volte como prometeu.',
    'Não insista. Se ele quiser só assistir, mantenha os cuidados combinados. Você pode aceitar o próximo convite em silêncio.',
    'Se a pergunta atrapalhou, vale reparar. “Foi mal, falei bem na hora que você queria ouvir.” Espere o fim do trecho.',
    'O que coube no lugar da tela? Talvez dê pra lembrar do cachorro da história ou olhar um avião na rua, se surgir o assunto.',
    'Se ele quer mostrar uma diferença e não acha a palavra, convide a apontar. “Me mostra onde você viu?” Um gesto já basta.',
  ],
  [
    'Compare a nova tentativa com a anterior. “Dessa vez você esperou o outro carro passar.” Deixe ele dizer se foi de propósito.',
    'Se a partida não tem pausa e o horário apertou, procurem outro momento. Dá pra ouvir depois qual foi a jogada favorita.',
    'Se não quer plateia, deixe a conversa pro intervalo ou pra outro dia. Os cuidados com contatos e horário continuam.',
    'Dê espaço pra ele se acalmar. Depois, descubra se foi a derrota, a interrupção ou algo que já vinha acontecendo. Mantenha o horário.',
    'O que coube no lugar da tela? Se ele ainda quiser contar da partida, ouça sem precisar abrir o jogo.',
    '“Quer uma pista ou quer que eu mostre na minha vez?” Se ele escolher a pista, aponte só um detalhe e espere a tentativa.',
  ],
  [
    'Retome um detalhe que ele contou e dê espaço pra ouvir a outra pessoa.',
    'Se os horários não bateram, um áudio pode esperar pela resposta.',
    'Aceite um aceno ou deixe a conversa pra outra hora.',
    'Se houve interrupção, volte a quem estava falando. “Você tava me contando o quê?”',
    'Contem uma história de costas um pro outro. O que ficou difícil explicar?',
    '“Quer que eu conte como começou e você conta o resto?”',
  ],
  [
    'Escolham outra pergunta dele e pensem onde procurar.',
    'Anotem a pergunta pra retomar com calma.',
    'Não transforme a curiosidade em cobrança. Você pode voltar ao assunto se ele pedir.',
    'Troque a disputa por uma dúvida em comum. “Como a gente confere?”',
    'Procurem num livro ou façam um teste simples com o que já têm.',
    'Ajude a abrir uma fonte confiável e deixe que ele mostre a pista.',
  ],
  [
    'Mostre o que entendeu e deixe o próximo ajuste com ele. “Agora eu entraria pelo portão azul.”',
    'Ajude a guardar uma cópia. Na volta, pergunte por onde ele quer recomeçar. Nem tudo precisa ficar pronto hoje.',
    'Aceite se ele quiser manter o projeto só pra ele. Deixe o material disponível sem pedir uma apresentação.',
    'Se você acabou fazendo por ele, devolva a decisão. “Eu me empolguei aqui. Qual versão você quer guardar?”',
    'O que coube no lugar da tela? Um desenho, uma construção com caixas ou uma conversa já podem ter sido o projeto inteiro.',
    'Descubra o que travou. Segurar o papel pode bastar. Se for uma ferramenta, demonstre numa cópia e devolva o original.',
  ],
]
function apoioNaRotina(cena) {
  if (!mostrar('s4'))
    return ajuda('Em Rever escolhas, você pode adaptar este plano ao tempo que tem.')
  const juntos = [
    'Combinem a hora de guardar. Você avisa quando chegar e ajuda a encerrar.',
    'Vejam um trecho juntos. Espere pra descobrir o que chamou a atenção dele.',
    'Acompanhe uma rodada. Deixe que ele escolha quando mudar de estratégia.',
    'Participem da chamada juntos e deixem que ele conte do jeito dele.',
    'Olhem duas fontes juntos. Deixe que ele aponte qual responde à dúvida.',
    'Façam versões diferentes da mesma ideia e mostrem um pro outro.',
  ][cena]
  const parte = [
    'Escolha um ponto de parada e esteja presente pra ajudar a desligar.',
    'Separe um trecho adequado que dê tempo de pensar antes de mostrar a resposta.',
    'Escolha uma rodada curta em que dê pra mudar uma jogada e ver o resultado.',
    'Combine com um familiar conhecido um recado curto, sem expor dados pessoais.',
    'Separe duas fontes adequadas. Peça que ele mostre onde encontrou a resposta.',
    'Escolha um desafio com exemplo, espaço pra inventar e um jeito de testar a ideia.',
  ][cena]
  const momentos = [
    juntos,
    parte + ' Reserve um momento pra ouvir o que ele percebeu.',
    parte + ' Ajude a começar ou combine uma hora pra ele mostrar uma tentativa.',
    'Se der tempo, façam juntos. Se o dia apertar, guarde esta ideia pra outra hora. ' + parte,
    'Se hoje só der pra uma coisa, comece por aqui. ' +
      parte +
      ' Se faltar tempo, deixe pra outro dia.',
  ]
  const tempo = roteiro[4][1][s.s4]
  return (
    '<div class="tempo-familia"><strong>' +
    tempo +
    '</strong><p>' +
    momentos[s.s4] +
    '</p>' +
    (s.s4 === 0 ? '' : ajuda('Com os menores ou se ele precisar de você, fiquem juntos.')) +
    '</div>'
  )
}
function cartaoDaSemana() {
  const [cena, hora, limite, apoio] = [s.s0, s.s1, s.s2, s.s3]
  const titulo = roteiro[0][1][cena]
  const cuidado = [
    'A última hora antes de dormir fica sem telas.',
    'Primeiro, a brincadeira ou o passeio.',
    'Durante a refeição, todos guardam os aparelhos.',
  ][limite]
  const ponto = [
    'Combinar a hora de parar antes de começar.',
    'Escolher um trecho que termine a tempo.',
    'Ver se a partida cabe inteira ou tem pausa.',
    'Combinar um horário com alguém da família e perguntar se ele quer participar.',
    'Escolher uma pergunta e combinar quando parar a busca.',
    'Combinar onde salvar antes de começar.',
  ][cena]
  const observar = [
    'Ele percebeu que estava chegando a hora? O limite continua comigo.',
    'Que detalhe ele me mostrou? Se quiser ouvir em silêncio, eu espero.',
    'O que mudou na tentativa dele? Se ele preferir, a conversa fica pra depois.',
    'O que ele escolheu contar ou mostrar? Deixei tempo pra resposta?',
    'O que ele viu que fez diferença na resposta? O que ainda falta saber?',
    'Que escolha foi dele? Posso ajudar com a ferramenta e deixar a ideia com ele.',
  ][cena]
  const acaoDoAdulto = [
    [
      'Ficar por perto na hora de encerrar.',
      'Dar o aviso no momento combinado.',
      'Deixar que ele escolha quem desliga.',
    ],
    [
      'Sentar junto e ouvir.',
      'Comentar só um detalhe que eu vi.',
      'Deixar que ele escolha o trecho.',
    ],
    [
      'Perguntar se posso ver a partida.',
      'Comentar uma tentativa no intervalo.',
      'Descobrir se ele quer uma pista.',
    ],
    [
      'Esperar a vez dele.',
      'Lembrar o que o outro não viu.',
      'Deixar que ele escolha como participar.',
    ],
    [
      'Acompanhar a busca.',
      'Comentar o que faltou na comparação.',
      'Oferecer duas maneiras de conferir.',
    ],
    [
      'Esperar que ele queira mostrar.',
      'Contar o que entendi do desenho ou projeto.',
      'Perguntar de que ajuda ele precisa.',
    ],
  ][cena][apoio]
  const icon = roteiro[0][2][cena]
  return (
    '<div class="resultado" id="bilhete"><h3><i aria-hidden="true">' +
    desenhos[icon] +
    '</i>' +
    titulo +
    '</h3>' +
    '<p><b>' +
    roteiro[1][1][hora] +
    '</b><br>' +
    ponto +
    ' ' +
    cuidado +
    '</p>' +
    apoioNaRotina(cena) +
    '<p>' +
    acaoDoAdulto +
    '</p><p id="minhafala"></p><p><b>Pra observar</b><br>' +
    observar +
    '</p></div>' +
    '<label for="texto">Diga do seu jeito</label><textarea id="texto" rows="2" maxlength="155"></textarea>' +
    ajuda(
      'A frase fica só nesta tela. Guarde uma captura do cartão, selecione e copie ou anote na página 17.',
    ) +
    '<div class="botoes">' +
    btn('copiar', 0, 'Selecionar cartão') +
    btn('passo', 0, 'Rever escolhas', false) +
    '</div>' +
    op('rever', 'Depois de tentar, como foi?', desfechos) +
    (mostrar('rever') ? nota('Para a próxima vez', respostasDaSemana[cena][s.rever]) : '')
  )
}
