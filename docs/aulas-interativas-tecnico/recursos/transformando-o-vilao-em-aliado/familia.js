// Um quadro por vez. O player recebe só escolhas enumeradas, nunca texto livre.
let s = {},
  editado = null
const id = (k, i) => '[data-k="' + k + '"][data-i="' + i + '"]'
const btn = (k, i, t, sel) =>
  '<button type="button" data-k="' +
  k +
  '" data-i="' +
  i +
  '" ' +
  (sel === undefined ? 'class="acao"' : 'aria-pressed="' + sel + '"') +
  '>' +
  t +
  '</button>'
function escolha(k, t, lista, ico = [], tipo = 'escolhas') {
  return (
    '<fieldset><legend>' +
    t +
    '</legend><div class="' +
    tipo +
    '">' +
    lista
      .map((v, i) =>
        btn(
          k,
          i,
          (ico[i] ? '<span class="cena">' + desenhos[ico[i]] + '</span>' : '') +
            '<span>' +
            v +
            '</span>',
          (s[k] ?? (k === 'aba' ? 0 : -1)) === i,
        ),
      )
      .join('') +
    '</div></fieldset>'
  )
}
const abas = (lista) => escolha('aba', 'Escolha uma cena', lista, [], 'modos')
const op = (k, t, lista) => escolha(k, t, lista, [], 'opcoes')
const nota = (t, p, cl = 'nota') =>
  '<div class="' + cl + '"><strong>' + t + '</strong>' + p + '</div>'
const quadro = (fig, t, p) =>
  '<div class="pintura"><i>' +
  desenhos[fig] +
  '</i><div><strong>' +
  t +
  '</strong><p>' +
  p +
  '</p></div></div>'
const ajuda = (t) => '<p class="legenda">' + t + '</p>'
const acao = (k, t, i = 0) => '<div class="botoes">' + btn(k, i, t) + '</div>'
const mostrar = (k) => s[k] !== undefined
const par = (a, b, t) =>
  '<div class="pintura" aria-hidden="true"><i>' +
  desenhos[a] +
  '</i><b>' +
  t +
  '</b><i>' +
  desenhos[b] +
  '</i></div>'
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
            'Interrompa contatos suspeitos. Na página 9 há orientações para pedir ajuda.',
            'Mantenham o tempo que já estava combinado.',
          ][s.meta],
      ) +
      ajuda(
        'Na página 3, compare como você costuma agir e o que tentaria agora. Se quiser, diga em voz alta.',
      ) +
      acao('consulta', 'Antes de ligar · Cinco perguntas')
  }
  return h
}
const cenas = {
  2: [
    [
      'O que faltou?',
      'mochila',
      'A toalha já tá na mochila. A menina esqueceu os chinelos e pergunta “Tá tudo aí?”',
      [
        '“Pega os chinelos.”',
        '“Eram duas coisas. Já foi a toalha.”',
        '“Quer olhar os desenhos da lista?”',
      ],
      [
        [
          '“Tá bom!”',
          'Resolve rápido quando é preciso sair. Você lembrou por ela. Numa hora tranquila, vale devolver parte da lembrança.',
        ],
        ['“Não sei, pai. O que era mesmo?”', 'A primeira pista não bastou.'],
        [
          'Ela aponta os chinelos.',
          'A imagem apoia a memória. Ela ainda compara o que está na mochila com a lista.',
        ],
      ],
      [
        '“Pensa mais um pouquinho.”',
        '“E quando sai da água, põe o que no pé?”',
        '“Faltam os chinelos. Pega ali, por favor?”',
      ],
      [
        '“Mas eu já pensei!” Se a pergunta não ajuda, mude a pista ou mostre.',
        '“Ah, os chinelos!” Você deu uma pista diferente. Na próxima vez, espere pra ver se ela lembra.',
        'Ela pega o par e termina de arrumar. Se estão com pressa, resolver agora e tentar de novo em outro dia também vale.',
      ],
      'Ela ainda não lembrou. E agora?',
    ],
    [
      'Na chamada',
      'fala',
      'Enquanto a avó fala, a criança tenta contar uma novidade.',
      ['“Só um pouquinho. Quero ouvir você também.”', '“Deixa que eu conto pra vó.”'],
      [
        [
          'Ela espera e depois conta.',
          'Avise quando chegar a vez dela. Segurar a vontade e lembrar do que queria falar pode ser difícil.',
        ],
        [
          'A avó já sabe.',
          'Se ela queria contar, dê a palavra de volta. “Quer contar pra vó como foi?”',
        ],
      ],
    ],
    [
      'Choveu',
      'chuva',
      'Ela queria piscina e ficou muito chateada quando choveu.',
      ['“Vamos fazer uma cabana agora?”', '“Poxa, você queria muito ir.”'],
      [
        [
          '“Não quero!”',
          'Uma alternativa pode ajudar depois. Dê tempo pra ela ficar triste antes de esperar uma mudança de plano.',
        ],
        [
          '“Eu queria tanto mergulhar...”',
          'Acolher já ajuda a conversa. Quando ela estiver pronta, deixe que sugira o que fazer ou ofereça duas possibilidades.',
        ],
      ],
    ],
  ],
  3: [
    [
      'Na torcida',
      'filme',
      'Antes da curva, Dedé grita “Freia!” num vídeo de uma corrida.',
      ['Ele antecipou um risco.', 'Ele escolheu a hora de frear.'],
      [
        [
          'Uma pista na fala',
          'Ele viu a aproximação da curva e previu que o carro poderia sair. A gravação segue igual.',
        ],
        [
          'Olhe de novo',
          'Dedé estava vendo uma gravação. Ele podia prever a saída da pista, mas o motorista já tinha feito a curva.',
        ],
      ],
    ],
    [
      'Ao volante',
      'jogar',
      'Na partida, ele tira o dedo do acelerador quando o outro carro passa.',
      ['Mudou a pista.', 'Escolheu a hora de desacelerar.'],
      [
        ['Quem desenhou a pista?', 'A curva já estava lá. Ele definiu quando agir.'],
        ['A escolha virou ação', 'Ele decidiu quando soltar o botão e viu até onde o carro foi.'],
      ],
    ],
    [
      'Desenhando',
      'desenho',
      'Ela fez a curva igual ao modelo. Depois resolveu que o caminho ia atravessar uma montanha.',
      ['A montanha foi ideia dela.', 'Todo o caminho veio do manual.'],
      [
        ['Uma decisão nova', 'Ela pode pensar onde fazer a saída e se o desenho ficou claro.'],
        [
          'Procure a diferença',
          'O traço já tinha um modelo. A passagem por dentro da montanha veio da menina.',
        ],
      ],
    ],
    [
      'No tutorial',
      'livro',
      'Ele voltou três vezes ao mesmo trecho da aula de violão. Está tentando acertar a posição dos dedos?',
      ['Se repetiu, é porque já aprendeu.', 'Vou olhar o que ele faz quando volta o vídeo.'],
      [
        [
          'Ainda falta uma pista',
          'Ele pode estar tentando acompanhar ou só ouvindo porque gostou. Repetir, por si só, não mostra o que aprendeu.',
        ],
        [
          'Vale olhar de perto',
          'Se ele mexeu um dedo, tocou e escutou de novo, houve uma tentativa. Você percebeu o que ele estava comparando.',
        ],
      ],
      [
        '“Adoro essa parte.” Ele deixa o violão de lado.',
        '“Agora soou melhor?” Ele mudou um dedo e tocou de novo.',
      ],
      [
        'O vídeo serviu pra curtir a música. “Também gostei dessa parte.” Pode ficar por aí.',
        'Ele está comparando o som. “Ah, agora eu ouvi a diferença. Era isso?” Deixe que ele escolha se quer tentar outra vez.',
      ],
      'É o mesmo vídeo. Escolha um final e depois compare com o outro.',
    ],
  ],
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
      'Anúncio',
      'fone',
      '“Com esse fone você me ouve até no meio do barulho!” O influenciador oferece um cupom. Ele só testou o microfone num quarto quieto.',
      ['“Esse vídeo tem parceria?”', '“Dá pra ouvir como fica na rua?”', '“Então é tudo mentira.”'],
      [
        [
          '“Tem. Tá escrito ali.”',
          'A relação comercial importa. Ainda é preciso procurar uma demonstração independente.',
        ],
        [
          '“Aqui ele nem saiu de casa.”',
          'Vocês distinguiram o que foi mostrado do que foi prometido. Procurem um teste comparável sem clicar na oferta.',
        ],
        [
          '“Mas nem viu o vídeo todo!”',
          'Uma propaganda pode conter dados verdadeiros. Escolham uma afirmação e confiram juntos.',
        ],
      ],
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
          'Interrompa o contato, denuncie, bloqueie e reveja a privacidade. Se já respondeu, acolha. Os canais de ajuda estão na página 9.',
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
}
function conversar() {
  if (n === 3 && s.montar === 1) return duasPistas()
  const lista = cenas[n],
    q = lista[s.aba ?? 0]
  let h =
    (n === 3
      ? '<div class="botoes abrir-pistas">' +
        btn('montar', 1, 'Experimentar as duas pistas') +
        '</div>'
      : '') +
    abas(lista.map((x) => x[0])) +
    quadro(q[1], q[0], q[2])
  if (n === 4 && !s.aba) h += par('aviao2', 'aviao', 'e')
  if (n === 5 && !s.aba) h += testeCurva()
  h += escolha(
    'resposta',
    n === 5 && !s.aba
      ? 'O que dizer ao Dedé sobre a segunda jogada?'
      : n === 3
        ? 'Que decisão você percebeu?'
        : 'O que você faria?',
    q[3],
  )
  if (mostrar('resposta')) {
    const [fala, efeito] = q[4][s.resposta]
    h += nota(fala, efeito)
    if (q[5] && (n !== 2 || s.resposta === 1)) {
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
        h += nota(n === 3 ? 'O que mudou?' : 'Observe a reação', efeitos[s.depois], 'fala')
    }
    if (n === 5 && !s.aba) return h + ajuda('Se ele pedir silêncio, espere o intervalo.')
  }
  return (
    h +
    ajuda(
      n === 3
        ? s.aba === 3
          ? 'A finalidade pode mudar mesmo quando o vídeo é o mesmo.'
          : 'Compare também a cena do tutorial.'
        : 'Experimente outra fala ou outra cena.',
    )
  )
}
const assuntos = ['Dinossauros', 'Aviões', 'Animais', 'Outro interesse']
const propostas = [
  [
    '“Se esse dinossauro fosse se defender de outro bem maior, o que ele ia ter?” Deixe o desenho com ele.',
    '“E se o seu avião tivesse uma asa diferente dessas?” Se ele topar, ofereça papel ou desenho na tela.',
    '“Onde esse bicho ia dormir? Quer desenhar?” Deixe que escolha a entrada e teste se o bicho passa.',
    '“Como seria a sua versão?” Ofereça papel ou tela pra ele mostrar do jeito dele.',
  ],
  [
    '“Será que ele entra em pé nessa caixa?” Se quiserem, construam uma caverna que caiba nele.',
    '“E se essa caixa fosse o hangar? Dá pra guardar o avião sem amassar as asas?”',
    '“Onde ficaria a porta da toca?” Experimentem dobrar uma folha pra fazer a entrada.',
    '“Dá pra montar isso com as caixas que a gente tem?” Olhem de cima e de lado.',
  ],
  [
    '“Quer fazer o dinossauro sumir?” Experimente duas fotos. O que precisa ficar parado?',
    '“Consegue mostrar esse avião de papel pousando em três fotos?” Deixe que ele escolha as posições.',
    '“O que esse bichinho aprontou?” Convide a contar a história com duas fotos de um brinquedo.',
    '“Qual é o truque que você queria tentar?” Duas fotos de um objeto podem bastar.',
  ],
  [
    '“Eu confundo esses dois. Me mostra a diferença?” Se ele quiser, pode gravar uma explicação pra família.',
    '“Como você sabe qual é o grandão?” Ele pode apontar ou desenhar os motores pra explicar.',
    '“Se eu fosse cuidar dele, o que precisava saber?” Deixe que escolha por onde começar.',
    '“Me mostra uma coisa que eu ainda não reparei?” Espere a resposta. Pode ser só um gesto.',
  ],
]
function atelie() {
  let h = abas(['Uma ideia pra casa', 'O recado do mapa'])
  if (!s.aba) {
    h +=
      ajuda('Comece por algo que ele já gosta de fazer, até fora da tela.') +
      escolha('tema', 'Do que ele gosta?', assuntos, ['dino', 'aviao', 'gato', 'coracao']) +
      escolha(
        'fazer',
        'E o que ele adora fazer?',
        ['Desenhar', 'Montar', 'Filmar', 'Explicar'],
        ['desenho', 'modelo', 'filme', 'fala'],
      )
    if (mostrar('tema') && mostrar('fazer'))
      h +=
        nota('Um convite possível', propostas[s.fazer][s.tema]) +
        nota(
          'O que deixar com ele',
          [
            'Ele escolhe o traço. No papel ou na tela, dá pra testar duas versões e escolher uma.',
            'Gire a peça ou o modelo digital. Ele decide se quer mudar o tamanho.',
            'Ele planeja a sequência. Usem só objetos e guardem em privado. Dois desenhos também servem.',
            'Ele escolhe o que mostrar. Escute e conte o que você entendeu.',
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
      'A entrada é o portão azul, junto à árvore. Posicione a seta. Ao passar a vez, só o mapa e as opções de entrada aparecem.',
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
        'Você inventa a rodada',
        'Escolha em segredo onde o filhote está. Tente deixar uma única resposta. Se quiser, chame alguém só depois de preparar as pistas.',
      ) +
      '<h3>Onde você vai esconder?</h3>' +
      grade('carta') +
      combo('p1', 'Primeira pista') +
      combo('p2', 'Segunda pista') +
      (pronto
        ? op('previsao', 'Quantas cartas vão sobrar? (Opcional)', ['Nenhuma', 'Uma', 'Duas']) +
          acao('fase', 'Esconder a resposta e jogar', 1)
        : ajuda('Escolha uma carta e duas pistas. Experimente inclusive repetir uma informação.'))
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
    ? 'O esconderijo escolhido ficou fora das pistas. Volte e confira qual delas excluiu a carta.'
    : possiveis.length === 1
      ? 'Só uma carta atende às duas pistas. Quem seguiu as duas chegou ao esconderijo.'
      : 'Existem duas respostas possíveis. Até um acerto pode ter sido por sorte. Troque só uma pista e compare.'
  return (
    quadro(
      'dino',
      possiveis.length === 0
        ? 'Nenhuma carta serve'
        : possiveis.length === 1
          ? 'Uma carta serve'
          : 'Duas cartas servem',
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
            ['nenhuma carta', 'uma carta', 'duas cartas'][s.previsao] +
            '. ' +
            (possiveis.length === s.previsao
              ? 'Deu o que você esperava. O esconderijo ficou entre as opções?'
              : 'Deu diferente. Em qual pista você esperava outro resultado?'),
        )
      : '') +
    nota(
      'Como o computador conferiu',
      'A primeira pista deixou duas cartas. ' +
        (possiveis.length === 2
          ? 'As duas passaram pela segunda também. Ela não eliminou nenhuma.'
          : possiveis.length === 1
            ? 'Só uma passou pela segunda. A outra saiu porque não atende a “' + nomes[s.p2] + '”.'
            : 'A segunda eliminou as duas. Nenhuma atende às duas condições ao mesmo tempo.'),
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
    nota('Pra quem inventou', feedback, 'fala') +
    acao('fase', 'Mudar uma pista', 0)
  )
}
const roteiro = [
  [
    'Por onde quero começar?',
    ['Proteger um horário', 'Assistir junto', 'Acompanhar um jogo', 'Apoiar uma criação'],
    ['relogio', 'filme', 'jogar', 'desenho'],
  ],
  [
    'Qual momento cabe na rotina?',
    ['Na próxima tarde livre', 'Quando ele me chamar', 'No fim de semana'],
  ],
  [
    'O que quero preservar?',
    ['O horário de dormir', 'O tempo de brincar', 'Um momento em família'],
  ],
  ['Como vou participar?', ['Só acompanhar', 'Fazer um comentário', 'Oferecer uma escolha']],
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
  if (passo < 4) {
    const [pergunta, lista, art] = roteiro[passo]
    return (
      barra +
      ajuda('Passo ' + (passo + 1) + ' de 4 · Pense na cena que guardou na primeira aula.') +
      escolha('s' + passo, pergunta, lista, art) +
      '<div class="botoes">' +
      (passo ? btn('passo', passo - 1, 'Voltar', false) : '') +
      (mostrar('s' + passo)
        ? btn('passo', passo + 1, passo === 3 ? 'Ver meu plano' : 'Continuar')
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
  else if (aberta) area.innerHTML = outraSituacao()
  else {
    area.innerHTML = [
      null,
      tarde,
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
  window.learning?.save({ ed: 2, ...s })
  if (participou) window.learning?.participated?.()
}
area.addEventListener('click', (e) => {
  const el = e.target.closest('button')
  if (!el) return
  const k = el.dataset.k,
    i = +el.dataset.i
  if (mudarConsulta(k, i) || vezNoMapa(k, i)) return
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
  if (k === 'aba' && i !== (s.aba ?? 0) && n !== 6) s = {}
  if (n === 3) {
    if (k === 'rodada') {
      if (!i) delete s.pecaA
      delete s.pecaB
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
  if (k === 'passo' && i < 4) delete s.rever
  s[k] = i
  const acabou =
    k === 'adaptar' ||
    (n === 3 && ((k === 'pecaB' && i === 2) || k === 'apoioPista')) ||
    (k !== 'variar' &&
      ((n === 1 && mostrar('meta') && mostrar('cena')) ||
        (n >= 2 && n <= 5 && ['resposta', 'depois', 'frear'].includes(k)) ||
        (n === 6 && (k === 'ver' || (mostrar('tema') && mostrar('fazer')))) ||
        (n === 7 && s.fase === 2) ||
        (n === 8 && s.passo === 4)))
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
  if (r.ed === 2) {
    const ler = (key, max) => {
      if (Number.isInteger(r[key]) && r[key] >= 0 && r[key] < max) s[key] = r[key]
    }
    if (n === 1) {
      ler('cena', 4)
      ler('meta', 4)
    }
    if (n >= 2 && n <= 5) {
      ler('aba', cenas[n].length)
      const caso = cenas[n][s.aba ?? 0]
      ler('resposta', caso[3].length)
      if (mostrar('resposta') && caso[5]) ler('depois', caso[5].length)
      if (n === 3) lerPista(ler)
      if (n === 5 && !s.aba) ler('frear', 3)
    }
    if (n === 6) {
      ler('aba', 2)
      ler('tema', 4)
      ler('fazer', 4)
      ler('seta', 3)
      ler('ver', 2)
    }
    if (n === 7) {
      ler('carta', 4)
      ler('p1', 5)
      ler('p2', 5)
      ler('palpite', 5)
      ler('previsao', 3)
      if (mostrar('carta') && mostrar('p1') && mostrar('p2'))
        ler('fase', mostrar('palpite') ? 3 : 2)
    }
    if (n === 8) {
      roteiro.forEach((v, i) => {
        ler('s' + i, v[1].length)
      })
      ler('passo', 5)
      ler('rever', desfechos.length)
      for (let i = 0; i < s.passo; i++) if (!mostrar('s' + i)) s.passo = i
    }
    if (temTentativa()) {
      ler('variar', 2)
      ler('adaptar', 2)
    }
  }
  render()
})
render()
