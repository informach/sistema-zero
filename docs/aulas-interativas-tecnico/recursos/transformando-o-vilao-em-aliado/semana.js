// As linhas seguem as quatro escolhas de início. As colunas acompanham os desfechos após a experiência em casa.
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
    'Mostre o que entendeu e deixe o próximo ajuste com ele. “Agora eu entraria pelo portão azul.”',
    'Ajude a guardar uma cópia. Na volta, pergunte por onde ele quer recomeçar. Nem tudo precisa ficar pronto hoje.',
    'Aceite se ele quiser manter o projeto só pra ele. Deixe o material disponível sem pedir uma apresentação.',
    'Se você acabou fazendo por ele, devolva a decisão. “Eu me empolguei aqui. Qual versão você quer guardar?”',
    'O que coube no lugar da tela? Um desenho, uma construção com caixas ou uma conversa já podem ter sido o projeto inteiro.',
    'Descubra o que travou. Segurar o papel pode bastar. Se for uma ferramenta, demonstre numa cópia e devolva o original.',
  ],
]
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
    'Combinar onde salvar antes de começar.',
  ][cena]
  const observar = [
    'Ele percebeu que estava chegando a hora? O limite continua comigo.',
    'Que detalhe ele me mostrou? Se quiser ouvir em silêncio, eu espero.',
    'O que mudou na tentativa dele? Se ele preferir, a conversa fica pra depois.',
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
    '<p>' +
    acaoDoAdulto +
    '</p><p id="minhafala"></p><p><b>Pra observar</b><br>' +
    observar +
    '</p></div>' +
    '<label for="texto">Diga do seu jeito</label><textarea id="texto" rows="2" maxlength="155"></textarea>' +
    ajuda(
      'A frase fica só nesta tela. Guarde uma captura do cartão, selecione e copie ou anote na página 15.',
    ) +
    '<div class="botoes">' +
    btn('copiar', 0, 'Selecionar cartão') +
    btn('passo', 0, 'Rever escolhas', false) +
    '</div>' +
    op('rever', 'Depois de tentar, como foi?', desfechos) +
    (mostrar('rever') ? nota('Para a próxima vez', respostasDaSemana[cena][s.rever]) : '')
  )
}
