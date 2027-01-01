function tarde() {
  const situ = ['Vídeos sem fim', 'Um desenho', 'Uma partida', 'Uma chamada ou projeto']
  const risco = [
    'O horário de dormir',
    'A brincadeira ou o passeio',
    'Conteúdo e contatos',
    'Queria aproveitar melhor',
  ]
  let h =
    quadro(
      'relogio',
      'Pense em ontem',
      'Qual cena você reconhece? Se houver algo que preocupa, comece pelo cuidado.',
    ) +
    escolha('cena', 'O que ele estava fazendo?', situ, ['filme', 'gato', 'jogar', 'modelo']) +
    escolha('meta', 'O que merece atenção primeiro?', risco, ['meias', 'casa', 'escudo', 'fala'])
  if (mostrar('cena') && mostrar('meta')) {
    const ajuste = [
      [
        'Escolha um vídeo antes de abrir o aplicativo e desligue a sequência automática se puder.',
        'Vejam quanto dura um episódio. Deixem o seguinte pra outro dia.',
        'Confiram se a partida tem pausa. Se não cabe inteira, combinem outro horário.',
        'Combinem a despedida ou onde salvar o projeto antes de começar.',
      ],
      [
        'Salvem o vídeo pra ver na volta.',
        'Escolham um episódio pra ver na volta.',
        'Escolham uma rodada curta só se der tempo de terminar e sair.',
        'Marquem a chamada em outro horário ou guardem uma cópia da ideia.',
      ],
      [
        'Escolha você o canal e veja um trecho antes. Evite a sequência de sugestões.',
        'Confira a classificação, o tema e se os anúncios combinam com a idade.',
        'Veja os contatos, restrinja o chat e confira se as compras exigem autorização.',
        'Confirme quem recebe o convite. Guardem a criação em privado, sem nome, rosto ou endereço.',
      ],
      [
        'Veja um trecho que ele separou. “Foi essa parte que você queria me mostrar?”',
        'Diga o que você acha que vai acontecer e dê tempo pra ele comentar, se quiser.',
        'Espere o intervalo. “Como foi que você saiu daquela?”',
        'Pergunte se ele quer mostrar o que fez. Espere que ele escolha o detalhe.',
      ],
    ][s.meta][s.cena]
    h +=
      nota(
        'Uma mudança possível',
        ajuste +
          ' ' +
          [
            'Deixem a última hora antes de dormir sem tela e o aparelho fora do quarto.',
            'Se for ao vivo, vejam se dá pra antecipar o passeio.',
            'Interrompa contatos suspeitos e peça ajuda. O Disque 100 recebe denúncias.',
            'Mantenham o tempo que já estava combinado.',
          ][s.meta],
      ) +
      ajuda('Compare como você costuma agir e o que tentaria agora. Se quiser, diga em voz alta.') +
      acao('consulta', 'Antes de ligar · Cinco perguntas')
  }
  return h
}
function faixaDeCenas(opcoes, titulo) {
  return escolha(
    'aba',
    titulo,
    opcoes.map((v) => v[0]),
    opcoes.map((v) => v[1]),
    'rotas-familia',
  )
}
const cenas = {
  4: [
    [
      'Aviões',
      'aviao',
      '“É outro avião, pai!” Você não percebeu a diferença.',
      [
        '“Pra mim é igualzinho. Onde você tá olhando?”',
        '“Ah, tá. Agora me fala o nome de cada um.”',
        'Olhar pra onde ele aponta.',
      ],
      [
        [
          '“Ó, os motores!”',
          'Ele mostrou a diferença que percebeu. Compare o mesmo lado dos dois aviões.',
        ],
        [
          '“Sei lá, pai.”',
          'O nome dos aviões era outra pergunta. Volte ao detalhe que ele quis mostrar.',
        ],
        ['Ele toca na asa.', 'Um gesto já dá uma pista de como ele comparou os aviões.'],
      ],
      ['“Agora eu vi. Tava olhando pro bico!”', '“E o que mais é diferente?”'],
      [
        'Vocês podem só continuar vendo o vídeo. Outro dia, conte se reparou nisso de novo.',
        'Se ele estiver empolgado, deixe que mostre. Se quiser ouvir, a pergunta pode esperar.',
      ],
    ],
    [
      'A meia',
      'meias',
      'A menina procura uma meia amarela no desenho. O cachorro passa com um pano amarelo. Sua filha aponta.',
      [
        '“Aposto que ele pegou a meia!”',
        '“Ih, olha o que ele tá levando...”',
        'Esperar pra ouvir.',
      ],
      [
        [
          '“Pai, eu ia falar!”',
          'Contar seu palpite também pode ser divertido. Se ela ia responder, deixe a próxima cena com ela.',
        ],
        ['“É a mesma cor da meia!”', 'Ela encontrou uma pista. Esperem o final para conferir.'],
        [
          '“Acho que ele levou pra caminha!”',
          'Uma pausa deu espaço pra ela antecipar o final. Se ficar em silêncio, aproveitem juntos.',
        ],
      ],
    ],
    [
      'O polvo',
      'polvo',
      'Seu filho viu sozinho um vídeo que mostra como o polvo muda de cor. Agora vocês estão jantando.',
      [
        '“O que você aprendeu hoje?”',
        '“Como é que o polvo muda de cor?”',
        '“Eu vi que ele tem uns saquinhos de cor na pele.”',
      ],
      [
        [
          '“Nada.”',
          'A pergunta ficou parecendo prova. Pergunte de uma coisa que apareceu no vídeo.',
        ],
        [
          '“Ele estica uns saquinhos na pele e a cor aparece!”',
          'Ele lembrou, organizou as ideias e explicou com as palavras dele.',
        ],
        [
          '“É, eu vi também.”',
          'Dessa vez, quem explicou foi você. Faça uma pergunta e deixe a explicação com ele.',
        ],
      ],
      ['“Eu também não sei. Vamos procurar no vídeo?”', '“Deixa que eu te conto essa parte.”'],
      [
        'Ele volta pro vídeo já sabendo o que procurar. Depois, peça pra explicar tudo do começo.',
        'Ele fica sabendo, mas não procurou. Se ele topar, achem juntos esse pedaço no vídeo.',
      ],
      'E se ele não souber dizer como a cor some?',
    ],
    [
      'Sem convite',
      'gato',
      'Você chega perto. Antes que diga qualquer coisa, ouve “Mas ainda falta um tempão!”',
      ['“Eu sei. Ouvi você rindo. Posso ver?”', '“Toda vez que eu chego você fala isso!”'],
      [
        [
          '“Hoje eu queria ver sozinho.”',
          'Você perguntou e ele respondeu. Será que dá pra respeitar o espaço dele?',
        ],
        [
          '“Ué, você sempre vem mandar desligar.”',
          'Pode ser uma chance de reconhecer o costume e tentar de outro jeito.',
        ],
      ],
      ['“Tudo bem. Se quiser me mostrar depois, me chama.”', '“Mas só quero ver um pouquinho!”'],
      [
        'Ele pode continuar vendo o vídeo. O combinado sobre o horário vale do mesmo jeito.',
        'Insistir pode fazer o convite parecer uma ordem. Vale deixar pra outra hora.',
      ],
      'Como você responderia?',
    ],
  ],
  5: [
    [
      'A curva',
      'volta',
      'Compare as jogadas 1 e 2 do Dedé. Depois, tente você.',
      ['“Me dá que eu passo.”', '“Dessa vez você foi mais longe na curva.”', '“Quer uma pausa?”'],
      [
        [
          '“Mas eu queria tentar!”',
          'Você pode demonstrar na sua vez, se ele pedir. Dê a próxima escolha de volta.',
        ],
        [
          '“Vou soltar um pouco antes ainda.”',
          'Você percebeu uma estratégia nova mesmo sem vitória. Ele propôs o próximo teste.',
        ],
        [
          '“Só um pouquinho.”',
          'Uma pausa pode ser boa. Se o tempo acabou, guarde a ideia pra outro dia.',
        ],
      ],
    ],
    [
      'A saída',
      'relogio',
      'Vocês saem em vinte minutos. A partida em equipe pode levar meia hora e não tem pausa.',
      ['“Começa. Depois a gente vê.”', '“Qual dá pra terminar e ainda calçar o tênis?”'],
      [
        [
          'Chegou a hora no meio da rodada.',
          'Com uma equipe dependendo dele, a saída pode ficar difícil. Combine outra modalidade ou outro horário antes de começar.',
        ],
        [
          '“A curta. Ou chamo eles depois.”',
          'A criança conhece o jogo. O adulto mantém a responsabilidade pelo horário.',
        ],
      ],
    ],
    [
      'O contato',
      'escudo',
      '“Um cara do jogo pediu meu número pra me dar uma coisa.”',
      [
        '“Ainda bem que você me contou. Não manda nada.”',
        '“Eu avisei. Agora você perdeu o celular.”',
      ],
      [
        [
          'Protejam juntos',
          'Interrompa o contato, denuncie, bloqueie e reveja a privacidade. Se já respondeu, acolha. O Disque 100 recebe denúncias.',
        ],
        [
          'Pode ficar mais difícil pedir ajuda',
          'Interrompa o contato agora. Agradeça por ter contado. Proteja, denuncie e procure apoio se necessário. Combinados vêm depois.',
        ],
      ],
    ],
    [
      'A mochila',
      'coracao',
      'Ele largou a mochila. “Pai, posso jogar? Hoje nem me escolheram pro time.”',
      [
        '“Tá bom, vai jogar pra esquecer.”',
        '“Poxa, filho. Quer me contar como foi?”',
        '“Quer sentar aqui um pouco?”',
      ],
      [
        [
          '“E posso ficar até mais tarde?”',
          'Ele pode gostar de jogar e ainda precisar de acolhimento. Volte ao que ele contou. “Deve ter sido chato ficar de fora. Quer companhia?” O horário continua o mesmo.',
        ],
        [
          '“Eu fiquei lá esperando e ninguém me chamou.”',
          'Escute o que aconteceu antes de tentar resolver. “E depois, filho?” Se ele preferir parar por aí, respeite.',
        ],
        [
          '“Quero. Mas não quero falar.”',
          'Dá pra ficar junto em silêncio. Decidam sobre o jogo depois, dentro do horário. O que mais costuma ajudar seu filho a se acalmar?',
        ],
      ],
    ],
  ],
  6: [
    [
      'Na chamada',
      'chamada',
      'Seu filho diz “Vó, eu tirei o Pedro!” Ela pergunta quem é. Seu filho olha pra você.',
      [
        '“Mãe, foi no amigo secreto da escola.”',
        '“Filho, conta pra vó o que teve hoje na escola.”',
        'Esperar um pouco.',
      ],
      [
        [
          '“Deixa eu contar!”',
          'Você resolveu a dúvida. Ainda dá pra devolver a vez. “Conta você, filho. Como foi?”',
        ],
        [
          '“A gente sorteou os nomes. O Pedro é meu melhor amigo!”',
          'A pista trouxe o começo da história. Ele decidiu o que contar sobre o amigo.',
        ],
        [
          'Ele olha de novo pra você.',
          'Talvez queira uma ajuda. “Quer começar ou quer que eu dê uma pista?”',
        ],
      ],
      ['“Peraí. A vó tava falando, né?”', '“E o presente? Conta logo!”'],
      [
        'Ele ouve o que ela tem pra contar e pode responder. Esperar a vez também se aprende vendo você esperar.',
        'Talvez ele nem tenha decidido o presente. Dê tempo pra ouvir o que a avó disse.',
      ],
      'A avó começa a contar uma história. Seu filho quer falar junto. E aí?',
    ],
    [
      'Só por áudio',
      'fala',
      'Ele escuta o próprio áudio. “É aqui, ó!” Quando gravou, estava apontando pro convite.',
      ['“Vamos ouvir de olhos fechados?”', '“Vou gravar outro pra você.”'],
      [
        [
          '“Ih! Ela não tá vendo!”',
          'Dá pra dizer o que faltou ou pedir ajuda. O adulto confere o contato e cuida dos dados antes de enviar.',
        ],
        [
          'Você ganhou tempo.',
          'Se ele quiser participar, ofereça a última parte do recado pra ele completar.',
        ],
      ],
    ],
    [
      'Sem vontade',
      'coracao',
      'Na chamada, ele esconde o rosto. A tia pede um beijo.',
      ['“Dá só um beijinho pra ela.”', '“Tudo bem, filho. Se quiser, dá tchau daqui.”'],
      [
        ['Ele vira de costas.', 'Ele já indicou o que quer. Você pode se despedir sem insistir.'],
        [
          'Ele acena e sai.',
          'Um gesto também comunica. Em casa, permita que ele escolha se e como participa.',
        ],
      ],
    ],
  ],
  7: [
    [
      'Duas fontes',
      'aviao',
      'Qual é o avião mais rápido do mundo? O vídeo mostra só o avião preto. A página do museu mostra dois, com a velocidade de cada um.',
      [
        'O vídeo prova que o avião preto é o mais rápido.',
        'Dos dois que o museu mostrou, o de foguete foi mais rápido.',
        'O de foguete ganha de qualquer avião.',
      ],
      [
        [
          'Faltou ver os outros aviões.',
          'O vídeo só mostrou um. Pra saber quem é o mais rápido, precisa comparar.',
        ],
        [
          'Você falou só do que dá pra ver.',
          'O museu mostrou a velocidade dos dois. Se aparecer um terceiro, a resposta pode mudar.',
        ],
        ['De qualquer um?', 'O museu mostrou dois. Pra falar de todos, ainda falta procurar.'],
      ],
      [
        'Ver outro vídeo do mesmo canal.',
        'Procurar outro lugar que também tenha comparado os aviões.',
      ],
      [
        'É a mesma pessoa falando de novo. Falta alguém que tenha comparado.',
        'Se os dois lugares dizem a mesma coisa, dá pra confiar mais. Se discordam, vocês têm uma pergunta nova.',
      ],
      'Como vocês poderiam conferir em casa?',
    ],
    [
      'Resposta da IA',
      'robo',
      'A resposta parece ótima, mas o link que veio junto não abre. Seu filho quer usar a frase no trabalho.',
      [
        '“Quem mais explica isso? Vamos olhar juntos?”',
        '“Pergunta de novo. Se repetir, tá certo.”',
      ],
      [
        [
          'Uma fonte que dá pra conferir',
          'Abra uma página de quem estuda o assunto. Procurem a passagem que sustenta a frase. Se não acharem, a dúvida continua.',
        ],
        [
          'A mesma origem pode repetir o erro.',
          'Busquem outra fonte com autoria identificada. Com os menores, o adulto conduz a busca.',
        ],
      ],
    ],
    [
      'Pesquisa da escola',
      'livro',
      'A pergunta é onde vive o tubarão-azul. Um trecho mostra o animal na água. O outro identifica a espécie e descreve seu habitat.',
      ['Mostrar a foto do tubarão na água.', 'Ler a descrição e conferir quem publicou.'],
      [
        ['Mar ou rio?', 'Os dois têm água. O que ainda falta descobrir?'],
        [
          '“Como você contaria isso pra mim?”',
          'Deixe a criança explicar com as próprias palavras e guardar a fonte que consultou.',
        ],
      ],
    ],
  ],
}
function abrirPainel() {
  return (
    '<div class="acesso-painel">' +
    btn('especial', 1, n === 3 ? 'Cinco perguntas' : 'Criar um jogo', false) +
    '</div>'
  )
}
function conversar() {
  if (n === 2) return reconhecer()
  if (n === 3) return participar()
  const lista = cenas[n],
    q = lista[s.aba ?? 0]
  let h = (n === 5 ? abrirPainel() : '') + abas(lista.map((x) => x[0])) + quadro(q[1], q[0], q[2])
  if (n === 7 && !s.aba)
    h +=
      '<figure style="margin:12px 0;padding:12px 14px;border-radius:16px;background:#f1f6ff" aria-label="Página do museu. A velocidade de cada avião.">' +
      '<figcaption>Página do museu · a maior velocidade de cada um</figcaption>' +
      [
        ['#c4d3ea', 'Avião preto, sem foguete', '3.529 km/h', 48.5],
        ['#ffb258', 'Avião de foguete', '7.274 km/h', 100],
      ]
        .map(
          ([cor, nome, km, largura]) =>
            '<div><b>' +
            nome +
            '</b><span style="display:block;box-sizing:border-box;width:' +
            largura +
            '%;border:2px solid #14335b;border-radius:12px;padding:4px 10px;color:#102d54;white-space:nowrap;background:' +
            cor +
            '">' +
            km +
            '</span></div>',
        )
        .join('') +
      '</figure>'
  if (n === 4 && !s.aba) h += par('aviao2', 'aviao', 'e')
  if (n === 5 && !s.aba) h += testeCurva()
  h += escolha(
    'resposta',
    n === 5 && !s.aba
      ? 'O que dizer ao Dedé sobre a segunda jogada?'
      : n === 7 && !s.aba
        ? 'O que dá pra afirmar?'
        : 'O que você faria?',
    q[3],
  )
  if (mostrar('resposta')) {
    const [fala, efeito] = q[4][s.resposta]
    h += nota(fala, efeito)
    if (n === 6)
      h += ajuda(
        'Na próxima conversa em família, repare se seu filho quer tempo, uma pista ou só companhia.',
      )
    if (n === 7)
      h += ajuda('Experimente com uma dúvida do seu filho. “Onde você viu isso? Me mostra?”')
    if (q[5]) {
      const refazer = n === 4 && !s.aba && s.resposta === 1
      const reparar = n === 4 && s.aba === 3 && s.resposta === 1
      const opcoes = reparar
        ? [
            '“É, faço isso mesmo. Hoje só vim ver se você queria companhia.”',
            '“Mas eu tenho que lembrar, né?”',
          ]
        : refazer
          ? [
              '“Eu também não sei o nome. Me mostra onde você viu a diferença?”',
              '“Tudo bem. Vamos ver o pouso.”',
            ]
          : q[5]
      const efeitos = reparar
        ? [
            'Você reconheceu o que costuma acontecer. Se ele abrir espaço, sente perto. Se preferir ficar só, aceite.',
            'O aviso continua importante. Se ainda falta tempo, separe o aviso do convite.',
          ]
        : refazer
          ? [
              '“Olha aqui, pai, debaixo da asa!” Agora vocês têm uma coisa pra olhar juntos.',
              'Você tirou a pressão de responder. Se ele quiser retomar o assunto, dê espaço.',
            ]
          : q[6]
      h += escolha('depois', q[7] || 'E a conversa, como continua?', opcoes)
      if (mostrar('depois'))
        h += nota(n === 7 ? 'Como conferir' : 'Observe a reação', efeitos[s.depois], 'fala')
    }
    if (n === 5 && !s.aba) return h + ajuda('Se ele pedir silêncio, espere o intervalo.')
  }
  return h + ajuda('Experimente outra fala ou outra cena.')
}
const assuntos = ['Dinossauros', 'Aviões', 'Animais', 'Outro interesse']
// Aula 8: tudo aqui se cria na tela. O convite diz em qual aparelho e o que a tela deixa fazer.
const propostas = [
  [
    '“Se esse dinossauro fosse se defender de outro bem maior, o que ele ia ter?” Abra o programa de desenho e deixe a tela com ele.',
    '“E se o seu avião tivesse uma asa que ninguém nunca viu?” Ele desenha na tela, com o dedo.',
    '“Onde esse bicho ia dormir?” Ele desenha a toca na tela, escolhe a entrada e vê se o bicho passa.',
    '“Como seria a sua versão?” Ele desenha na tela, do jeito dele.',
  ],
  [
    '“Onde esse dinossauro ia morar?” Ele monta a caverna num programa de blocos e vê se cabe um bicho grande.',
    '“Como ia ser a garagem desse avião?” Num programa de blocos, ele testa se a asa passa na porta.',
    '“Onde ficaria a porta da toca?” Ele monta na tela, gira e olha por dentro.',
    '“Dá pra montar isso na tela?” Ele junta as peças e olha de cima e de lado.',
  ],
  [
    '“Quer fazer o dinossauro sumir?” Gravem com o celular, pausem, tirem o boneco e continuem gravando.',
    '“Consegue mostrar esse avião pousando em três fotos?” Ele escolhe as posições e passa as fotos no celular.',
    '“O que esse bichinho aprontou?” Ele conta a história num vídeo curto, com um bicho de brinquedo.',
    '“Qual é o truque que você queria tentar?” Gravem com o celular e vejam na hora como ficou.',
  ],
  [
    '“Eu confundo esses dois. Me mostra a diferença?” Ele grava uma explicação no celular, só pra família.',
    '“Como você sabe qual é o grandão?” Ele abre uma foto na tela e aponta os motores pra explicar.',
    '“Se eu fosse cuidar dele, o que precisava saber?” Ele grava um vídeo curto com o que acha mais importante.',
    '“Me mostra uma coisa que eu ainda não reparei?” Ele escolhe a imagem, aumenta e te explica.',
  ],
]
function atelie() {
  let h = abas(['Uma ideia pra casa', 'O recado do mapa'])
  if (!s.aba) {
    h +=
      ajuda('Escolha uma coisa que ele já gosta. O convite é pra criar na tela.') +
      escolha('tema', 'Do que ele gosta?', assuntos, ['dino', 'aviao', 'gato', 'coracao']) +
      escolha(
        'fazer',
        'O que ele quer fazer na tela?',
        ['Desenhar', 'Montar', 'Filmar', 'Explicar'],
        ['desenhotela', 'modelo', 'videotela', 'fala'],
      )
    if (mostrar('tema') && mostrar('fazer'))
      h +=
        nota('Um convite possível', propostas[s.fazer][s.tema]) +
        nota(
          'O que deixar com ele',
          [
            'O traço, a cor e a ideia são dele. Na tela, ele pode copiar o desenho, mudar a cópia e escolher um dos dois.',
            'Ele decide o tamanho e o lugar de cada peça. Na tela, dá pra mudar e olhar de novo sem desmontar tudo.',
            'Ele planeja a ordem. Filmem só objetos e deixem o vídeo guardado em casa. Não deu certo? É só gravar outra vez.',
            'Ele escolhe o que mostrar. Assista e conte o que você entendeu.',
          ][s.fazer],
          'fala',
        ) +
        ajuda('Se não quiser fazer agora, tudo bem. Ouvir a ideia também conta.')
    return h
  }
  return (
    h +
    quadro(
      'mapa',
      'Qual é a entrada?',
      'Este mapa vai pro celular dos convidados. A entrada é o portão azul, junto à árvore. Posicione a seta. Ao passar a vez, só o mapa e as opções de entrada aparecem.',
    ) +
    testarMapa()
  )
}
const lugares = ['Árvore com água', 'Pedra com água', 'Árvore sem água', 'Pedra sem água']
const imgs = ['arvorerio', 'pedrario', 'arvore', 'pedra']
const nomes = ['Com água', 'Sem água', 'Atrás da árvore', 'Atrás da pedra', 'Na fileira de cima']
const regras = [
  [0, 1],
  [2, 3],
  [0, 2],
  [1, 3],
  [0, 1],
]
function filhote() {
  const autoria = s.fase ?? 0,
    pronto = mostrar('carta') && mostrar('p1') && mostrar('p2')
  const pista = nomes[s.p1] + ' · ' + nomes[s.p2]
  const possiveis = pronto ? regras[s.p1].filter((x) => regras[s.p2].includes(x)) : []
  const combo = (k, t) => op(k, t, nomes)
  const grade = (key) =>
    '<div class="cartas">' +
    lugares.map((v, i) => btn(key, i, desenhos[imgs[i]] + v, s[key] === i)).join('') +
    '</div>'
  if (autoria === 0)
    return (
      quadro(
        'dino',
        'Agora quem cria o jogo é você',
        'Escolha em segredo onde o filhote está. Tente deixar uma única resposta. Se quiser, chame alguém só depois de preparar as pistas.',
      ) +
      '<h3>Onde você vai esconder?</h3>' +
      grade('carta') +
      combo('p1', 'Primeira pista') +
      combo('p2', 'Segunda pista') +
      (pronto
        ? op('previsao', 'Quantos lugares vão sobrar? (Opcional)', ['Nenhum', 'Um', 'Dois']) +
          acao('fase', 'Esconder a resposta e jogar', 1)
        : ajuda('Escolha um lugar e duas pistas. Experimente inclusive repetir uma informação.'))
    )
  if (autoria === 1)
    return (
      quadro('busca', 'Sua vez de jogar', pista) +
      ajuda('Escolha um lugar que sirva. Se nenhum servir, você pode dizer isso também.') +
      grade('palpite') +
      btn('palpite', 4, 'Nenhum lugar', s.palpite === 4) +
      (mostrar('palpite') ? acao('fase', 'Conferir as pistas', 2) : '') +
      acao('fase', 'Voltar à edição', 0)
    )
  const certa = possiveis.includes(s.carta),
    achou = s.carta === s.palpite
  const feedback = !certa
    ? 'O esconderijo escolhido ficou fora das pistas. Volte e confira qual delas excluiu esse lugar.'
    : possiveis.length === 1
      ? 'Só um lugar atende às duas pistas. Quem seguiu as duas chegou ao esconderijo.'
      : 'Existem duas respostas possíveis. Até um acerto pode ter sido por sorte. Troque só uma pista e compare.'
  return (
    quadro(
      'dino',
      possiveis.length === 0
        ? 'Nenhum lugar serve'
        : possiveis.length === 1
          ? 'Um lugar serve'
          : 'Dois lugares servem',
      pista,
    ) +
    '<div class="cartas">' +
    lugares
      .map(
        (v, i) =>
          '<span class="lugar ' +
          (possiveis.includes(i) ? 'ok' : '') +
          '">' +
          desenhos[imgs[i]] +
          v +
          '<b>' +
          (possiveis.includes(i)
            ? 'Serve'
            : regras[s.p1].includes(i)
              ? 'Saiu na pista 2'
              : 'Saiu na pista 1') +
          '</b></span>',
      )
      .join('') +
    '</div>' +
    (mostrar('previsao')
      ? ajuda(
          'Sua previsão foi ' +
            ['nenhum lugar', 'um lugar', 'dois lugares'][s.previsao] +
            '. ' +
            (possiveis.length === s.previsao
              ? 'Deu o que você esperava. O esconderijo ficou entre as opções?'
              : 'Deu diferente. Em qual pista você esperava outro resultado?'),
        )
      : '') +
    nota(
      'Como o computador conferiu',
      'A primeira pista deixou dois lugares. ' +
        (possiveis.length === 2
          ? 'Os dois passaram pela segunda também. Ela não eliminou nenhum.'
          : possiveis.length === 1
            ? 'Só um passou pela segunda. O outro saiu porque não atende a “' + nomes[s.p2] + '”.'
            : 'A segunda eliminou os dois. Nenhum atende às duas condições ao mesmo tempo.'),
    ) +
    nota(
      'O filhote estava aqui',
      lugares[s.carta] +
        '. Seu palpite foi ' +
        (lugares[s.palpite] ?? 'nenhum lugar') +
        '. ' +
        (achou
          ? certa
            ? 'Você encontrou o filhote. '
            : 'Você acertou o lugar mesmo com uma pista que o exclui. '
          : possiveis.includes(s.palpite)
            ? 'Sua escolha também combina com as pistas. '
            : !possiveis.length && s.palpite === 4
              ? 'Você percebeu que as pistas se contradizem. '
              : ''),
    ) +
    nota('Pra quem criou', feedback, 'fala') +
    nota(
      'O que você acabou de exercitar',
      'Você planejou, imaginou o que a outra pessoa ia entender, testou e viu o que mudar. Seu filho faz tudo isso quando cria o próprio jogo.',
      'estrela',
    ) +
    acao('fase', 'Mudar uma pista', 0)
  )
}
const roteiro = [
  [
    'Por onde quero começar?',
    [
      'Proteger um horário',
      'Assistir junto',
      'Acompanhar um jogo',
      'Conversar pela tela',
      'Pesquisar juntos',
      'Apoiar uma criação',
    ],
    ['relogio', 'filme', 'jogar', 'chamada', 'busca', 'desenho'],
  ],
  [
    'Qual momento cabe na rotina?',
    ['Na próxima tarde livre', 'Quando ele me chamar', 'No fim de semana'],
  ],
  [
    'O que quero preservar?',
    ['O horário de dormir', 'O tempo de brincar', 'Um momento em família'],
  ],
  [
    'Como vou participar?',
    ['Só acompanhar', 'Fazer um comentário', 'Oferecer uma escolha'],
    ['coracao', 'fala', 'chave'],
  ],
  [
    'Quanto consigo acompanhar nesta semana?',
    [
      'Posso fazer quase tudo junto',
      'Consigo reservar alguns momentos',
      'Consigo ajudar no começo ou no fim',
      'Depende do dia',
      'Tenho pouquíssimo tempo',
    ],
    ['coracao', 'relogio', 'volta', 'mapa', 'convite'],
  ],
]
const falas = [
  [
    '“Vamos guardar aqui. Posso ficar um pouquinho com você?”',
    '“Na última vez a gente se enrolou. Hoje eu vou te avisar antes de acabar.”',
    '“Vamos guardar agora. Você quer desligar ou quer que eu desligue?”',
  ],
  [
    '“Vem cá, agora eu posso ver o que você me mandou.”',
    '“Olha só! Nem tinha reparado nessa parte.”',
    '“Qual parte você quer me mostrar?”',
  ],
  [
    '“Posso ver uma rodada?”',
    '“Vi que dessa vez você fez diferente.”',
    '“Quer uma pista ou prefere tentar de novo?”',
  ],
  [
    '“Tô aqui se quiser ajuda.”',
    '“Acho que a vó não viu essa parte.”',
    '“Você quer contar ou quer que eu comece?”',
  ],
  [
    '“Vamos procurar juntos?”',
    '“Esse aqui só mostrou um avião.”',
    '“A gente procura outra fonte ou testa aqui?”',
  ],
  [
    '“Quando quiser me mostrar, eu quero ver.”',
    '“Olhando daqui, eu entendi que é por ali. Era isso?”',
    '“Quer que eu te mostre como faz ou só segure aqui?”',
  ],
]
function plano() {
  const passo = s.passo ?? 0
  const barra =
    '<div aria-hidden="true" class="progresso">' +
    roteiro.map((_, i) => '<i class="' + (passo >= i ? 'feito' : '') + '"></i>').join('') +
    '</div>'
  if (passo < roteiro.length) {
    const [pergunta, lista, art] = roteiro[passo]
    return (
      barra +
      ajuda(
        'Passo ' +
          (passo + 1) +
          ' de ' +
          roteiro.length +
          (passo === 4
            ? ' · Pense numa semana comum.'
            : ' · Pense na cena que guardou na primeira aula.'),
      ) +
      escolha('s' + passo, pergunta, lista, art) +
      '<div class="botoes">' +
      (passo ? btn('passo', passo - 1, 'Voltar', false) : '') +
      (mostrar('s' + passo)
        ? btn('passo', passo + 1, passo === roteiro.length - 1 ? 'Ver meu plano' : 'Continuar')
        : '') +
      '</div>'
    )
  }
  return barra + cartaoDaSemana()
}
function render(focus) {
  const extra = temTentativa()
  const aberta = extra && s.variar === 1
  if (recebendo) area.innerHTML = testarMapa()
  else if (consulta) area.innerHTML = consultar()
  else if (s.especial === 1) area.innerHTML = painelDaFamilia()
  else if (aberta) area.innerHTML = outraSituacao()
  else {
    area.innerHTML = [
      null,
      tarde,
      conversar,
      conversar,
      conversar,
      conversar,
      conversar,
      conversar,
      atelie,
      filhote,
      plano,
    ][n]()
    if (extra)
      area.innerHTML +=
        '<div class="variar">' + btn('variar', 1, 'E se a situação mudar?') + '</div>'
  }
  const ta = document.getElementById('texto')
  if (ta) {
    const atualizar = () => (document.getElementById('minhafala').textContent = ta.value)
    ta.value = editado ?? falas[s.s0][s.s3]
    atualizar()
    ta.oninput = () => {
      editado = ta.value
      atualizar()
    }
  }
  if (focus) {
    const el = area.querySelector(focus) ?? area.querySelector('button')
    el?.focus({ preventScroll: true })
  }
}
function salvar(focus, participou) {
  render(focus)
  const msg =
    area.querySelector('.transferir .nota') ||
    area.querySelector('.fala:last-of-type') ||
    area.querySelector('.nota') ||
    area.querySelector('legend') ||
    area.querySelector('.pintura')
  document.getElementById('atualizacao').textContent = msg?.innerText || ''
  window.learning?.save({ ed: n === 2 || n === 3 ? 5 : n === 10 ? 4 : n >= 6 ? 3 : 2, ...s })
  if (participou) window.learning?.participated?.()
}
if (n === 3 || n === 5)
  addEventListener('message', (e) => {
    if (e.source !== parent || e.data !== 'abrir-recurso' || s.especial === 1) return
    if (n === 3) {
      s.aba = 2
      delete s.variar
      delete s.resposta
    }
    agirNoPainel('especial', 1)
    render()
  })
area.addEventListener('click', (e) => {
  const el = e.target.closest('button')
  if (!el) return
  const k = el.dataset.k === 'irCena' ? 'aba' : el.dataset.k,
    i = +el.dataset.i
  if (n === 2 && k === 'pedido') {
    s = { pedido: i }
    salvar('button', false)
    area.scrollIntoView({ block: 'nearest' })
    return
  }
  if (n === 2 && k === 'troca') {
    s.troca = i
    salvar(id('resposta', 0), false)
    return
  }
  if (n === 3 && k === 'emCasa') {
    s.emCasa = i
    salvar(i ? id('pistaCasa', 0) : id('resposta', 0), false)
    area.scrollIntoView({ block: 'nearest' })
    return
  }
  if (n === 3 && k === 'pistaCasa') delete s.outraPista
  if (mudarConsulta(k, i) || vezNoMapa(k, i)) return
  if ((n === 3 || n === 5) && (k === 'especial' || s.especial === 1)) {
    const participou = agirNoPainel(k, i)
    const alvo =
      s.especial !== 1
        ? id('especial', 1)
        : k === 'tenteCasa'
          ? '#devolutiva'
          : k === 'foco'
            ? id(k, i)
            : k.startsWith('olhar') || k === 'figuraCasa' || k === 'metaCasa' || k === 'apoioCasa'
              ? id(k, i)
              : '#painel'
    salvar(alvo, participou)
    const msg = area.querySelector(k === 'foco' ? '#ideia' : '#devolutiva')
    if (msg) document.getElementById('atualizacao').textContent = msg.innerText
    if (
      k === 'especial' ||
      k === 'pergunta' ||
      k === 'jogando' ||
      k === 'vezCasa' ||
      k === 'novaCasa'
    )
      area.querySelector(alvo)?.scrollIntoView({ block: 'nearest' })
    return
  }
  if (k === 'copiar') {
    const r = document.createRange()
    r.selectNodeContents(document.getElementById('bilhete'))
    const selecao = getSelection()
    selecao.removeAllRanges()
    selecao.addRange(r)
    document.getElementById('atualizacao').textContent =
      'Cartão selecionado. Use Copiar para guardar.'
    return
  }
  if (k === 'aba' && i !== (s.aba ?? 0) && n !== 8) {
    if (n === 3 || n === 5) {
      if (n === 3) delete s.emCasa
      for (const key of ['resposta', 'depois', 'frear', 'variar', 'adaptar']) delete s[key]
    } else s = {}
  }
  if (n === 3) {
    if (k === 'rodada') {
      if (!i) delete s.pecaA
      delete s.pecaB
      delete s.dicaJogo
      delete s.apoioPista
    }
    if (k === 'pecaB' && i !== s.pecaB) delete s.apoioPista
  }
  if (k === 's0' && i !== s.s0) delete s.adaptar
  if (k === 'resposta') delete s.depois
  if (k === 'seta') delete s.ver
  if (['p1', 'p2', 'carta'].includes(k) && s[k] !== i) delete s.previsao
  if (k === 'fase' && i !== 2) delete s.palpite
  if ((k === 's0' || k === 's3') && s[k] !== i) editado = null
  if (k === 'passo' && i < roteiro.length) delete s.rever
  s[k] = i
  const acabou =
    k === 'adaptar' ||
    (n === 3 && ['outraPista', 'pistaCasa'].includes(k)) ||
    (n === 3 && ((k === 'pecaB' && i === 2) || k === 'apoioPista')) ||
    (k !== 'variar' &&
      ((n === 1 && mostrar('meta') && mostrar('cena')) ||
        (n >= 2 && n <= 7 && ['resposta', 'depois', 'frear'].includes(k)) ||
        (n === 8 && (k === 'ver' || (mostrar('tema') && mostrar('fazer')))) ||
        (n === 9 && s.fase === 2) ||
        (n === 10 && s.passo === roteiro.length)))
  if (el.dataset.k === 'irCena') {
    salvar(id('aba', i), false)
    area.scrollIntoView({ block: 'nearest' })
    return
  }
  if (k === 'montar' || k === 'rodada') {
    const alvo = s.montar === 1 ? '#rodada' : id('montar', 1)
    salvar(alvo, false)
    area.querySelector(alvo)?.scrollIntoView({ block: 'nearest' })
    return
  }
  salvar(
    k === 'variar'
      ? i
        ? '#novocaso'
        : id('variar', 1)
      : k === 'fase' || k === 'passo'
        ? 'button'
        : id(k, i),
    acabou,
  )
  if (k === 'variar')
    area.querySelector(i ? '#novocaso' : id('variar', 1))?.scrollIntoView({ block: 'nearest' })
})
document.getElementById('reset').onclick = () => {
  recebendo = false
  leituraPortao = null
  consulta = null
  s = {}
  editado = null
  salvar('button', false)
  document.getElementById('atualizacao').textContent = 'Prática reiniciada.'
}
addEventListener('learning:restore', (event) => {
  const r = event.detail ?? {}
  recebendo = false
  leituraPortao = null
  consulta = null
  s = {}
  editado = null
  if (
    r.ed === (n >= 6 ? 3 : 2) ||
    (n === 10 && r.ed === 4) ||
    ((n === 2 || n === 3) && r.ed === 5)
  ) {
    const ler = (key, max) => {
      if (Number.isInteger(r[key]) && r[key] >= 0 && r[key] < max) s[key] = r[key]
    }
    if (n === 1) {
      ler('cena', 4)
      ler('meta', 4)
    }
    // As perguntas antigas eram diferentes. Conservar os jogos e reflexões já preenchidos.
    if (n === 2 && r.ed === 5) restaurarRotina(ler)
    if (n === 3) restaurarFormas(ler, r.ed !== 5)
    if (n >= 4 && n <= 7) {
      ler('aba', cenas[n].length)
      const caso = cenas[n][s.aba ?? 0]
      ler('resposta', caso[3].length)
      if (mostrar('resposta') && caso[5]) ler('depois', caso[5].length)
      if (n === 5) {
        ler('especial', 2)
        restaurarPainel(ler)
      }
      if (n === 5 && !s.aba) ler('frear', 3)
    }
    if (n === 8) {
      ler('aba', 2)
      ler('tema', 4)
      ler('fazer', 4)
      ler('seta', 3)
      ler('ver', 2)
    }
    if (n === 9) {
      ler('carta', 4)
      ler('p1', 5)
      ler('p2', 5)
      ler('palpite', 5)
      ler('previsao', 3)
      if (mostrar('carta') && mostrar('p1') && mostrar('p2'))
        ler('fase', mostrar('palpite') ? 3 : 2)
    }
    if (n === 10) {
      roteiro.forEach((v, i) => {
        ler('s' + i, v[1].length)
      })
      ler('passo', roteiro.length + 1)
      ler('rever', desfechos.length)
      // Quem já fez a edição de quatro passos conserva o cartão, sem presumir disponibilidade.
      if (r.ed === 3 && s.passo === 4) s.passo = roteiro.length
      for (let i = 0; i < s.passo; i++) {
        if (!mostrar('s' + i) && !(i === 4 && s.passo === roteiro.length)) s.passo = i
      }
    }
    if (temTentativa()) {
      ler('variar', 2)
      ler('adaptar', 2)
    }
  }
  render()
})
render()
