/** Tudo o que as quatro atividades dizem. Cada resposta tem a cena dela (c), o título (h) e a explicação (p). boa: 1 nas que ajudam. Ninguém lê “errado”. */
const alt = (c, a) => [c[0], { ...c[1], alt: a }]

/* ── aula 2 ── */
const S = { tv: 1, pai: 1 },
  Q = { verde: 1 },
  B = { porta: 1 }
export const A2 = {
  nome: 'O que veio antes?',
  sub: 'A Luna empurra o prato em três dias. Descubra o que pesou em cada um.',
  pra: 'Treinar o olhar pro que aconteceu antes, em vez de ficar só na reação.',
  abre: 'A Luna tem seis anos e fala poucas palavras. Ela empurrou o prato e chorou. Parece birra? Volte a cena, igual a uma câmera.',
  dias: [
    {
      dia: 'Segunda',
      cena: 'Segunda, no jantar, a Luna empurrou o prato.',
      antes: [
        [
          'A televisão tá ligada, baixinho.',
          alt(['luna', { tv: 1, cara: 'calma' }], 'A Luna na mesa, com a televisão ligada'),
        ],
        [
          'O feijão veio por cima do arroz.',
          alt(
            ['luna', { tv: 1, cara: 'duvida', junto: 1 }],
            'O prato da Luna com o feijão por cima do arroz',
          ),
        ],
        [
          'O pai senta do lado dela.',
          alt(['luna', { ...S, cara: 'duvida', junto: 1 }], 'O pai senta do lado da Luna'),
        ],
      ],
      fez: alt(['luna', { ...S, cara: 'brava', junto: 1, empurra: 1 }], 'A Luna empurra o prato'),
      depois: [
        'O pai serve de novo, com tudo separado, e ela come.',
        alt(['luna', { ...S, cara: 'alegre' }], 'A Luna come, com o arroz e o feijão separados'),
      ],
      pistas: [
        {
          t: 'A televisão ligada',
          h: 'Essa pista ficou mais fraca',
          p: 'A televisão continuou ligada, e a Luna comeu. O que mudou foi outra coisa. Repare no prato.',
        },
        {
          t: 'O feijão por cima do arroz',
          boa: 1,
          h: 'Essa pista ficou mais forte',
          p: 'Com tudo separado, ela comeu, mesmo com a televisão ligada e o pai do lado. O que pesou pode ter sido a comida misturada.',
          faz: 'Servir separado. E, quando a comida vier diferente, mostrar pra ela antes.',
        },
        {
          t: 'O pai do lado dela',
          h: 'Essa pista ficou mais fraca',
          p: 'O pai continuou ali, e a Luna comeu tranquila. O que mudou foi outra coisa. Repare no prato.',
        },
      ],
    },
    {
      dia: 'Quarta',
      cena: 'Quarta, no almoço, a Luna empurrou o prato outra vez.',
      antes: [
        [
          'O copo de hoje é o verde.',
          alt(['luna', { ...Q, cara: 'calma' }], 'A Luna com um copo verde na mesa'),
        ],
        [
          'O pai liga o liquidificador.',
          alt(['luna', { ...Q, cara: 'medo', som: 1 }], 'O liquidificador ligado, perto da Luna'),
        ],
        [
          'Ele chama: “Come, filha!”',
          alt(
            ['luna', { ...Q, cara: 'medo', som: 1, fala: 'Come, filha!' }],
            'O pai chama, e a Luna tá com as mãos no rosto',
          ),
        ],
      ],
      fez: alt(['luna', { ...Q, cara: 'brava', som: 1, empurra: 1 }], 'A Luna empurra o prato'),
      depois: [
        'O pai desliga. Ela volta a comer, com o mesmo copo.',
        alt(['luna', { ...Q, cara: 'calma' }], 'O liquidificador desligado, e a Luna calma'),
      ],
      pistas: [
        {
          t: 'O copo verde',
          h: 'Essa pista ficou mais fraca',
          p: 'O copo continuou o verde, e a Luna voltou a comer. Alguma outra coisa mudou. Repare no que parou.',
        },
        {
          t: 'O liquidificador',
          boa: 1,
          h: 'Essa pista ficou mais forte',
          p: 'O barulho parou, e ela voltou a comer a mesma comida, com o mesmo copo.',
          faz: 'Bater o suco antes de chamar a Luna pra mesa.',
        },
        {
          t: 'O pai chamando',
          h: 'Pode ter pesado um pouco',
          p: 'Uma voz a mais, no meio do barulho, incomoda também. Mas ela só voltou a comer quando uma coisa parou. Repare em qual.',
        },
      ],
    },
    {
      dia: 'Sábado',
      cena: 'Sábado, sem barulho e com a comida de sempre, ela empurrou o prato.',
      antes: [
        [
          'O prato é o de sempre, tudo separado.',
          alt(
            ['luna', { ...B, cara: 'alegre', pose: ['baixo', 'baixo'] }],
            'A Luna com o prato de sempre',
          ),
        ],
        [
          'Ela morde, para e põe a mão no rosto.',
          alt(
            ['luna', { ...B, cara: 'triste', pose: ['rosto', 'baixo'], dor: 1 }],
            'A Luna com a mão na bochecha',
          ),
        ],
        [
          'Alguém toca a campainha.',
          alt(
            ['luna', { ...B, cara: 'triste', pose: ['rosto', 'baixo'], sino: 1 }],
            'A campainha toca, e a Luna continua com a mão na bochecha',
          ),
        ],
      ],
      fez: alt(['luna', { ...B, cara: 'brava', empurra: 1 }], 'A Luna empurra o prato'),
      depois: [
        'Ela aceita o iogurte e come devagar, de um lado só.',
        alt(
          ['luna', { ...B, cara: 'triste', pose: ['rosto', 'baixo'], iogurte: 1 }],
          'A Luna come iogurte, com a mão na bochecha',
        ),
      ],
      pistas: [
        {
          t: 'O prato de sempre',
          h: 'Essa pista ficou mais fraca',
          p: 'Essa comida ela conhece e gosta. E repare que o iogurte, que é molinho, ela aceitou.',
        },
        {
          t: 'A mão no rosto',
          boa: 1,
          h: 'Essa pista ficou mais forte',
          p: 'Ela come o que é mole, e de um lado só. Pode ser dor de dente. A Luna não tem como contar, mas mostrou.',
          faz: 'Olhar a boca dela com calma e levar ao dentista. Quando parece dor, o corpo vem primeiro.',
        },
        {
          t: 'A campainha',
          h: 'Essa pista ficou mais fraca',
          p: 'A campainha parou, e ela continuou com a mão no rosto. Volte e veja o que veio antes dela.',
        },
      ],
    },
  ],
  fim: {
    h: 'O mesmo prato empurrado, três pistas diferentes',
    p: 'Um dia só dá uma pista. Quando a mesma coisa aparece em vários dias, ela fica mais forte.',
    l: [
      ['Segunda', 'A comida misturada', 'Servir separado e mostrar antes.'],
      ['Quarta', 'O barulho', 'Bater o suco antes de chamar.'],
      ['Sábado', 'Uma dor', 'Olhar o corpo primeiro.'],
    ],
  },
  casa: {
    h: 'Agora, a câmera é na sua casa',
    s: 'Lembre da última vez que ficou difícil com o Theo.',
    passos: [
      [
        'O que veio logo antes?',
        'Só o que aconteceu, sem explicar.',
        [
          ['barulho', 'Barulho'],
          ['parar', 'Hora de parar'],
          ['mudou', 'Mudança de planos'],
          ['espera', 'Espera'],
          ['naopode', 'Ouviu um não'],
          ['tarefa', 'Tarefa difícil'],
          ['errou', 'Errou ou perdeu'],
          ['dizer', 'Não conseguiu dizer'],
          ['dor', 'Parecia dor'],
        ],
      ],
      [
        'O que ele fez?',
        'Igual a uma câmera, sem falar em birra.',
        [
          ['grito', 'Gritou ou chorou'],
          ['chao', 'Foi pro chão'],
          ['ouvido', 'Tapou os ouvidos'],
          ['bateu', 'Bateu ou jogou'],
          ['fugiu', 'Saiu correndo'],
          ['travou', 'Travou e ficou quieto'],
        ],
      ],
      [
        'O que veio logo depois?',
        'O que mudou em volta dele.',
        [
          ['sair', 'Saiu do lugar'],
          ['acabou', 'A tarefa acabou'],
          ['ganhou', 'Ganhou o que queria'],
          ['perto', 'Alguém chegou perto'],
          ['sozinho', 'Ficou sozinho'],
          ['igual', 'Nada mudou'],
        ],
      ],
    ],
    pronto: 'Você já tem a primeira anotação',
    guarda: 'Guardar no Diário',
    obs: 'O Diário das crises abre quando você concluir esta aula. Ela já vai estar lá.',
    obsAberta: 'Ela vai pro Diário das crises, que já tá aberto pra você.',
    guardou: 'Guardado.',
    /** Com a ferramenta desligada no curso, o botão é este, e a linha do Diário não aparece. */
    guardaSo: 'Guardar',
    /** O Diário pede a hora. Aqui basta o pedaço do dia, e ela vira a hora ao lado. Se cair no futuro, use a hora de agora. */
    quando: {
      t: 'Quando foi?',
      l: ['Hoje', 'Ontem', 'Outro dia'],
      t2: 'Mais ou menos a que horas?',
      l2: [
        ['De manhã', '09:00'],
        ['À tarde', '15:00'],
        ['À noite', '20:00'],
        ['De madrugada', '03:00'],
      ],
    },
    semFilho: 'Pra guardar, diga primeiro quem é o seu filho.',
    semLembrar: 'Não lembro agora',
    pulou: [
      'Tudo bem, fica pra próxima',
      'Quando ficar difícil de novo, repare em três coisas: o que veio antes, o que ele fez e o que veio depois. Depois, volte aqui e marque.',
    ],
  },
}

/* ── aula 4 ── */
export const A4 = {
  nome: 'Quanto ele aguenta hoje?',
  sub: 'Treine uma espera com o Beto, de quatro anos.',
  pra: 'Acertar o tamanho da espera e perceber a hora de parar.',
  abre: 'O Beto quer a bolha de sabão. Ontem, ele esperou três segundos e ficou bem.',
  sinais: [
    ['Calmo', { cara: 'alegre' }],
    ['Ainda dá', { cara: 'calma' }],
    ['Ficando difícil', { cara: 'duvida', pula: 1, sinal: 1, pose: ['alto', 'queixo'] }],
    ['Passou do ponto', { cara: 'brava', sinal: 1 }],
  ],
  /** Quantos segundos ele aguenta, em cada dia e com cada ajuda. Quem programa usa esta conta. */
  aguenta: { bom: [12, 5, 6], ruim: [2.5, 1.5, 1.5] },
  /** Em que pedaço desse tempo cada sinal aparece: até 35% calmo, até 60% ainda dá, até 100% ficando difícil, e daí passou do ponto. */
  sinalEm: [0.35, 0.6, 1],
  segundos: { bom: [3, 5, 60], ruim: [1, 5, 0] },
  passo: ['Ir de segundo em segundo', 'Mais um segundo'],
  esperas: {
    bom: {
      t: 'Hoje ele dormiu bem. Quanto você vai pedir?',
      l: ['3 segundos', '5 segundos', '1 minuto'],
    },
    ruim: {
      t: 'Hoje ele dormiu mal e já chorou cedo. Quanto você vai pedir?',
      l: ['1 segundo', '5 segundos', 'Deixo pra amanhã'],
    },
  },
  meio: {
    t: 'O que você faz enquanto ele espera?',
    l: ['Conto nos dedos', 'Explico por quê', 'Fico em silêncio'],
    efeito: [
      'Contar nos dedos mostra quanto falta e dá uma coisa pra ele fazer.',
      'A explicação era mais uma coisa pra ele escutar. Nessa hora, mostrar quanto falta ajuda mais.',
      'Em silêncio, ele não sabia se ia acabar logo. Contar nos dedos mostra quanto falta.',
    ],
  },
  fins: {
    parou: [
      'Você parou na hora certa',
      'O Beto não falhou. A espera é que tava grande. Você entregou com calma, e ele aprendeu que pode confiar.',
      'Volte pros três segundos, que ele já consegue.',
    ],
    passou: [
      'Passou do ponto, e acontece',
      'Agora o treino acabou. Entregue a bolha, fale pouco e fique perto. Ensinar a esperar fica pra outro dia.',
      'Repare no segundo em que ele começou a pular. Era ali.',
    ],
    cedo: [
      'Ele ainda tava tranquilo',
      'Você parou cedo, e não tem problema. Se ele tá calmo, dá pra ir até o tamanho combinado.',
      'Espere aparecer um sinal, ou o fim da conta.',
    ],
    amanha: [
      'Deixar pra amanhã também é treinar direito',
      'Num dia ruim, o copo já tá cheio. Você entrega a bolha e brinca com ele. O treino espera.',
      'Escolha uma hora em que ele tenha dormido e comido bem.',
    ],
    /** No dia ruim, quando um segundo dá certo. */
    pouco: [
      'Um segundo também conta',
      'Num dia difícil, o Beto conseguiu uma espera bem pequena, e você entregou na hora.',
      'Quando ele tiver dormido mal, diminua antes de começar.',
    ],
  },
  /** No dia ruim, a linha “Da próxima vez” de parou e passou troca por esta. */
  fazRuim: 'Num dia assim, peça um segundo ou deixe pra amanhã.',
  /** O que a tela conta depois da espera. n: segundos inteiros. p: o tamanho pedido. m: a ajuda escolhida. */
  conta: {
    deu: (p, m, dificil) =>
      `${p === 3 ? 'Três segundos' : p === 5 ? 'Cinco segundos' : 'Um segundo'}, ${['contando nos dedos', 'com você explicando', 'em silêncio'][m]}. ${dificil ? 'Já tava ficando difícil, mas ele chegou até o fim.' : 'Ele ficou calmo até o fim.'}`,
    parou: (n) => `Você parou em ${n < 2 ? '1 segundo' : `${n} segundos`} e entregou a bolha.`,
    cedo: (n) =>
      n < 1
        ? 'Você parou logo no começo e entregou a bolha.'
        : `Você parou em ${n < 2 ? '1 segundo' : `${n} segundos`}, e ele ainda tava calmo.`,
    passou: (n, p, m) =>
      `Você pediu ${p === 60 ? 'um minuto' : `${p} segundos`}. ${n < 2 ? 'Em 1 segundo' : `Aos ${n} segundos`}, ${['mesmo contando nos dedos', 'no meio da explicação', 'em silêncio'][m]}, ficou demais pra ele.`,
  },
  elogio: {
    t: 'Você entregou na hora combinada. O que você diz?',
    l: [
      {
        t: '“Muito bem, meu amor!”',
        c: ['beto', { cara: 'alegre', solta: 1, alt: 'O Beto sorri no meio das bolhas' }],
        h: 'É gostoso de ouvir',
        p: 'Só que o Beto fica sem saber o que deu certo. Foi a bolha? Foi ficar parado?',
      },
      {
        t: '“Você esperou eu contar! Agora é a sua vez.”',
        boa: 1,
        c: [
          'beto',
          { cara: 'festa', solta: 1, alt: 'O Beto de braços pra cima, no meio das bolhas' },
        ],
        h: 'Agora ele sabe o que conseguiu',
        p: 'Você falou exatamente o que ele fez, na mesma hora. Fica mais fácil fazer de novo amanhã.',
      },
      {
        t: '“Viu como você consegue quando quer?”',
        c: ['beto', { cara: 'duvida', solta: 1, alt: 'O Beto em dúvida, no meio das bolhas' }],
        h: 'Parece elogio, mas pesa',
        p: 'Dá a entender que nos outros dias ele não quis. E o que ele aguenta muda de um dia pro outro.',
      },
    ],
  },
  errou: [
    {
      tx: 'O potinho virou, e a bolha derramou toda. “Estragou!”, grita o Beto.',
      c: [
        'beto',
        {
          cara: 'brava',
          derrama: 1,
          sinal: 1,
          fala: 'Estragou!',
          alt: 'O potinho virado e o Beto bravo',
        },
      ],
      t: 'O que você fala primeiro?',
      l: [
        {
          t: '“Calma, eu compro outro.”',
          c: [
            'beto',
            { cara: 'triste', derrama: 1, lado: 1, alt: 'O Beto triste, olhando a poça' },
          ],
          h: 'Resolve a bolha, e ele continua bravo',
          p: 'Você quis ajudar. Mas ele ainda nem contou o que sentiu, e o problema já foi embora das mãos dele.',
        },
        {
          t: '“Derramou tudo. Você queria muito.”',
          boa: 1,
          c: [
            'beto',
            {
              cara: 'triste',
              derrama: 1,
              lado: 1,
              pose: ['baixo', 'baixo'],
              alt: 'O adulto perto do Beto',
            },
          ],
          h: 'Ele percebe que você entendeu',
          p: 'Você falou o que viu e ficou perto. Não consertou nem discutiu se era grave.',
        },
        {
          t: '“Não foi nada, já passou.”',
          c: [
            'beto',
            {
              cara: 'brava',
              derrama: 1,
              lado: 1,
              sinal: 1,
              alt: 'O Beto mais bravo, do lado da poça',
            },
          ],
          h: 'Pra ele, foi muita coisa',
          p: 'Ele grita de novo, pra mostrar que foi, sim. Falar o que você viu costuma acalmar mais.',
        },
      ],
    },
    {
      tx: 'Ele ainda tá bravo, olhando pro chão.',
      c: [
        'beto',
        { cara: 'triste', derrama: 1, lado: 1, alt: 'O Beto olha pro chão, com você do lado' },
      ],
      t: 'E agora?',
      l: [
        {
          t: 'Encho o potinho pra ele, rapidinho.',
          c: [
            'beto',
            { cara: 'calma', enche: 1, derrama: 1, alt: 'O adulto enche o potinho de novo' },
          ],
          h: 'Ele para de chorar, e você resolveu',
          p: 'Funciona hoje. Mas, da próxima vez, ele vai precisar de você outra vez.',
        },
        {
          t: 'Conto até dez por dentro, do lado dele.',
          boa: 1,
          c: [
            'beto',
            { cara: 'calma', derrama: 1, lado: 1, alt: 'O Beto respira, com você do lado' },
          ],
          h: 'A raiva teve tempo de baixar',
          p: 'A contagem é pra você, pra não sair falando. Ele respirou e olhou pra você.',
        },
        {
          t: '“Olha ali, um passarinho!”',
          c: [
            'beto',
            {
              cara: 'duvida',
              derrama: 1,
              lado: 1,
              fala: 'Passarinho!',
              alt: 'O Beto olha sem entender, e a poça continua ali',
            },
          ],
          h: 'Às vezes distrai, às vezes irrita',
          p: 'Ele olha um segundo e volta pra poça. A raiva continua ali, só que sem ninguém junto.',
        },
      ],
    },
    {
      tx: 'Ele respirou e olhou pra você.',
      c: ['beto', { cara: 'calma', derrama: 1, lado: 1, alt: 'O Beto, mais calmo, olha pra você' }],
      t: 'Que ajuda você oferece?',
      l: [
        {
          t: '“Quer encher de novo ou fazer uma pausa?”',
          boa: 1,
          c: [
            'beto',
            { cara: 'alegre', enche: 1, derrama: 1, alt: 'O Beto escolhe encher o potinho' },
          ],
          h: 'Duas opções curtas, e quem escolhe é ele',
          p: 'O Beto aponta pro potinho. Você segura, e ele enche. “Você ficou bravo e voltou pra bolha.”',
        },
        {
          t: '“Da próxima, segura com as duas mãos.”',
          c: ['beto', { cara: 'triste', derrama: 1, lado: 1, alt: 'O Beto baixa a cabeça' }],
          h: 'A dica é boa, mas veio cedo',
          p: 'Ele acabou de se acalmar, e a dica chega como bronca. Ela funciona melhor amanhã, antes de abrir o potinho.',
        },
        {
          t: '“Deixa que eu seguro daqui pra frente.”',
          c: ['beto', { cara: 'calma', enche: 1, derrama: 1, alt: 'O adulto segura o potinho' }],
          h: 'Não derrama mais, e ele não tenta mais',
          p: 'A ajuda ficou maior do que ele precisava. Ofereça só um pedaço e deixe o resto com ele.',
        },
      ],
    },
  ],
  fim: {
    h: 'O tamanho certo muda com o dia',
    p: 'Diminuir, parar no sinal ou deixar pra amanhã também é treinar direito.',
    l: [
      ['Dia bom', 'Três segundos', 'O que ele já conseguia, contando nos dedos.'],
      ['Dormiu mal', 'Um segundo, ou amanhã', 'O mesmo Beto, com menos fôlego.'],
      ['Deu errado', 'Ficar perto e esperar', 'Depois, duas opções curtas.'],
    ],
  },
  casa: {
    h: 'O tamanho do Theo',
    t1: 'Quanto ele já espera sem ficar difícil?',
    l1: ['Quase nada', 'Uns segundos', 'Um minutinho', 'Não sei'],
    t2: 'O que ele gosta de receber?',
    l2: ['Um brinquedo', 'O lanche', 'A vez no jogo', 'O celular'],
    /** Crianças até 11 anos e, depois da barra, de 12 em diante. */
    frase: {
      'Quase nada': ['É seu! Um… pronto!', 'É seu. Só um segundo.'],
      'Uns segundos': ['É seu! Vamos contar até três?', 'É seu. Me dá três segundos.'],
      'Um minutinho': ['É seu quando a cor acabar.', 'É seu daqui a um minuto. Pode marcar.'],
      'Não sei': ['É seu! Um… pronto!', 'É seu. Só um segundo.'],
    },
    depois: {
      'Um brinquedo':
        'Mostre o brinquedo, conte e entregue na mesma hora. Diga o que ele conseguiu.',
      'O lanche':
        'Deixe o pacote à vista, conte e entregue na mesma hora. Diga o que ele conseguiu.',
      'A vez no jogo': 'Jogue a sua vez bem rapidinho e passe pra ele. Diga o que ele conseguiu.',
      'O celular': 'Mostre o celular, conte e entregue na mesma hora. Diga o que ele conseguiu.',
    },
    repare: 'ele fica tranquilo. Só aumente quando tiver ficado fácil.',
    outras: [
      'Treine com uma coisa que já é dele, num dia em que ele dormiu bem.',
      'Treine na hora do lanche, com o pacote já na sua mão.',
      'Treine num jogo de vez: a sua, e depois a dele.',
    ],
    obs: 'Esse tamanho já fica no “Agora e depois”, no treino da espera.',
  },
}

/* ── aula 5 ── */
export const PEDIDOS = [
  'Preciso de ajuda',
  'Preciso de uma pausa',
  'Estou nervoso',
  'Posso esperar',
]
export const A5 = {
  nome: 'Qual pedido cabe aqui?',
  sub: 'O Léo, a Bia e o Tito, cada um com o seu jeito de se comunicar.',
  pra: 'Escolher um pedido que a criança consiga fazer mesmo nervosa, e atender na hora.',
  gente: [
    {
      n: 'Léo',
      i: '4 anos',
      passos: [
        {
          tx: 'A tampa da massinha não abre. O Léo tenta, tenta e joga o pote no chão. Ele fala poucas palavras e costuma te puxar pela mão.',
          c: ['leo', { cara: 'brava', alt: 'O Léo, bravo, e o pote de massinha no chão' }],
          t: 'O que ele precisava dizer?',
          l: [
            {
              t: 0,
              boa: 1,
              h: 'Ele queria abrir o pote',
              p: 'Tentou sozinho até onde deu. Faltou um jeito de chamar você.',
            },
            {
              t: 1,
              h: 'Ele ainda queria a massinha',
              p: 'Quem pede pausa quer parar um pouco. O Léo tava tentando continuar.',
            },
            {
              t: 2,
              h: 'Ele ficou nervoso, sim',
              p: 'Só que, com a tampa aberta, o nervoso passava. Qual pedido abre a tampa?',
            },
            {
              t: 3,
              h: 'Não tinha o que esperar',
              p: 'Esse serve quando outra pessoa tá usando. Aqui, a tampa não ia abrir sozinha.',
            },
          ],
        },
        {
          tx: 'O Léo fala poucas palavras e já te puxa pela mão.',
          c: ['leo', { cara: 'calma', alt: 'O Léo calmo, e o pote no chão' }],
          t: 'Que jeito de pedir você ensina?',
          l: [
            {
              t: 'Falar “me ajuda, por favor”.',
              c: ['leo', { cara: 'brava', fala: '…', alt: 'O Léo bravo, sem conseguir falar' }],
              h: 'No nervoso, não sai',
              p: 'A fala continua sendo trabalhada. Mas, hoje, ele precisa de um jeito que já consiga.',
              prova: [
                [1, 'Num dia bom, sai um “ajuda”.'],
                [0, 'Com raiva, ele não acha a palavra.'],
              ],
            },
            {
              t: 'Colocar o pote na sua mão.',
              boa: 1,
              c: ['leo', { cara: 'calma', entrega: 1, alt: 'O Léo entrega o pote na sua mão' }],
              h: 'Esse ele consegue, mesmo nervoso',
              p: 'É só um pedacinho a mais do que ele já faz, que é te puxar pela mão. E qualquer pessoa entende.',
              prova: [
                [1, 'Ele te entrega o pote.'],
                [1, 'Ainda consegue. É um gesto só.'],
              ],
            },
            {
              t: 'Apontar pra figura na geladeira.',
              c: [
                'leo',
                {
                  cara: 'brava',
                  geladeira: 1,
                  longe: 1,
                  x: 60,
                  alt: 'O Léo na sala, longe da figura que fica na geladeira',
                },
              ],
              h: 'A figura é boa, mas ficou longe',
              p: 'Se ela estiver do lado dele, funciona. O pedido precisa estar perto na hora em que aperta.',
              prova: [
                [1, 'Na cozinha, ele aponta.'],
                [0, 'Na sala, ele não lembra de ir até lá.'],
              ],
            },
          ],
        },
        {
          tx: 'Dias depois, ele põe o pote na sua mão. Você tá no telefone.',
          c: ['leo', { cara: 'duvida', entrega: 1, alt: 'O Léo põe o pote na sua mão e espera' }],
          t: 'O que você faz?',
          l: [
            {
              t: 'Abro na mesma hora, sem sair do telefone.',
              boa: 1,
              c: ['leo', { cara: 'alegre', aberto: 1, alt: 'O pote aberto e o Léo contente' }],
              h: 'Ele juntou uma coisa com a outra',
              p: 'Entregou, e a ajuda veio. É isso que faz ele usar o pedido de novo.',
            },
            {
              t: '“Só um minutinho, já abro.”',
              c: ['leo', { cara: 'brava', alt: 'O Léo joga o pote de novo' }],
              h: 'No começo, um minuto é muito',
              p: 'Ele pediu, e nada aconteceu. Com o pedido ainda novo, responda na hora. A espera se treina em separado.',
            },
            {
              t: '“Como é que se fala?”',
              c: [
                'leo',
                {
                  cara: 'triste',
                  fala: 'Como se fala?',
                  lado: 1,
                  alt: 'O Léo triste, com o pote no chão',
                },
              ],
              h: 'Ele já tinha falado, com a mão',
              p: 'Pedir mais uma coisa agora ensina que o gesto não vale. Atenda e diga você: “Ajuda! Eu ajudo.”',
            },
          ],
        },
      ],
    },
    {
      n: 'Bia',
      i: '8 anos',
      passos: [
        {
          tx: 'A Bia fez duas folhas de lição. Na terceira, que ela sabia fazer, rasgou o papel. Ela fala muito bem, mas as palavras somem quando fica nervosa.',
          c: [
            'bia',
            {
              cara: 'triste',
              folha: 2,
              pose: ['rosto', 'rosto'],
              alt: 'A Bia e a folha de lição rasgada',
            },
          ],
          t: 'O que ela precisava dizer?',
          l: [
            {
              t: 0,
              h: 'Ela sabia fazer a conta',
              p: 'Ajuda serve quando tá difícil. Aqui já tinham sido duas folhas seguidas.',
            },
            {
              t: 1,
              boa: 1,
              h: 'Ela já tava cansada',
              p: 'A terceira folha foi a gota que faltava. Uma pausa, antes dela, mudava tudo.',
            },
            {
              t: 2,
              h: 'Ela ficou nervosa, sim',
              p: 'E o que ia ajudar com esse nervoso? Olhe quantas folhas ela já tinha feito.',
            },
            {
              t: 3,
              h: 'Ela já tinha esperado demais',
              p: 'Esse serve quando a vez é de outra pessoa. A Bia precisava parar um pouco.',
            },
          ],
        },
        {
          tx: 'Num dia calmo, a Bia explica tudo direitinho. No nervoso, as palavras somem.',
          c: ['bia', { cara: 'calma', folha: 1, alt: 'A Bia calma, com a folha na mesa' }],
          t: 'Que jeito de pedir você ensina?',
          l: [
            {
              t: 'Explicar o que tá sentindo.',
              c: [
                'bia',
                {
                  cara: 'brava',
                  folha: 1,
                  fala: '…',
                  sinal: 1,
                  alt: 'A Bia nervosa, sem achar as palavras',
                },
              ],
              h: 'É comprido demais pra essa hora',
              p: 'Quem fala bem também pode precisar de um jeito mais curto.',
              prova: [
                [1, 'Ela explica direitinho.'],
                [0, 'As palavras somem bem nessa hora.'],
              ],
            },
            {
              t: 'Mostrar o cartão de pausa.',
              boa: 1,
              c: [
                'bia',
                { cara: 'calma', folha: 1, cartao: 1, alt: 'A Bia mostra o cartão de pausa' },
              ],
              h: 'Esse sai, mesmo sem palavra',
              p: 'O cartão fica em cima da mesa, do lado da lição. É só empurrar na sua direção.',
              prova: [
                [1, 'Ela mostra, e você entende.'],
                [1, 'Não precisa falar nada.'],
              ],
            },
            {
              t: 'Levantar a mão e esperar.',
              c: [
                'bia',
                {
                  cara: 'triste',
                  folha: 1,
                  pose: ['alto', 'baixo'],
                  alt: 'A Bia com a mão levantada, e ninguém vê',
                },
              ],
              h: 'Depende de alguém estar olhando',
              p: 'É curto, e isso é bom. Mas, se você tá de costas, o pedido não chega.',
              prova: [
                [1, 'Você tá olhando e responde.'],
                [0, 'Se ninguém vê logo, ela desiste.'],
              ],
            },
          ],
        },
        {
          tx: 'Na semana seguinte, ela grita “PAUSA!” e joga o cartão na mesa.',
          c: [
            'bia',
            {
              cara: 'brava',
              folha: 1,
              cartao: 2,
              fala: 'PAUSA!',
              ff: '#FFE4DC',
              alt: 'A Bia grita pausa e joga o cartão',
            },
          ],
          t: 'O que você faz?',
          l: [
            {
              t: '“Pede direito que eu dou.”',
              c: [
                'bia',
                { cara: 'brava', folha: 2, lado: 1, sinal: 1, alt: 'A Bia rasga a folha' },
              ],
              h: 'Ela já tinha pedido',
              p: 'No pior momento, ela usou o que aprendeu. O jeito bonito vem depois, com ela calma.',
            },
            {
              t: '“Pausa, tá bom.” E dou a pausa.',
              boa: 1,
              c: [
                'bia',
                {
                  cara: 'calma',
                  cartao: 1,
                  lado: 1,
                  fala: 'Pausa, tá bom.',
                  alt: 'A Bia se acalma, com você do lado',
                },
              ],
              h: 'O pedido funcionou, mesmo gritado',
              p: 'Ela descobriu que o cartão funciona até no pior momento. Combine cinco minutos e volte pra lição com ela.',
            },
            {
              t: '“Falta só essa folha. Termina e descansa.”',
              c: [
                'bia',
                {
                  cara: 'triste',
                  folha: 1,
                  lado: 1,
                  pose: ['rosto', 'rosto'],
                  alt: 'A Bia com as mãos no rosto',
                },
              ],
              h: 'Falta pouco pra você, e muito pra ela',
              p: 'Se o pedido só vale às vezes, ela para de usar, e o papel rasgado volta. Cinco minutos agora, e a folha depois.',
            },
          ],
        },
      ],
    },
    {
      n: 'Tito',
      i: '14 anos',
      passos: [
        {
          tx: 'Museu cheio. O Tito para no meio da sala e olha pro chão. Você chama, e ele não responde. O aparelho que fala por ele tá na mochila.',
          c: [
            'tito',
            {
              cara: 'triste',
              som: 1,
              mochila: 1,
              alt: 'O Tito parado no museu barulhento, olhando pro chão',
            },
          ],
          t: 'O que você faz agora?',
          l: [
            {
              t: '“O que foi? Tá passando mal? Fala comigo.”',
              c: [
                'tito',
                {
                  cara: 'medo',
                  som: 1,
                  mochila: 1,
                  fala: 'O que foi?',
                  alt: 'O Tito se encolhe com as perguntas',
                },
              ],
              h: 'Cada pergunta é mais uma coisa',
              p: 'Ele travou porque já tinha coisa demais. Na crise quieta, a gente pede menos.',
            },
            {
              t: '“Tô aqui.” E mostro um canto quieto.',
              boa: 1,
              c: [
                'tito',
                {
                  cara: 'calma',
                  banco: 1,
                  lado: 1,
                  alt: 'O Tito sentado num banco, num canto quieto',
                },
              ],
              h: 'Ele foi, no tempo dele',
              p: 'Você diminuiu o barulho e as palavras. Ficar parado e quieto também é uma crise, e ela passa melhor assim.',
            },
            {
              t: 'Puxo pelo braço, pra sair logo dali.',
              c: [
                'tito',
                { cara: 'medo', som: 1, puxa: 1, alt: 'O Tito se assusta com a mão no braço' },
              ],
              h: 'O toque de surpresa assusta',
              p: 'Sair é uma boa ideia. Mostre o caminho e espere ele vir. Puxar, só se tiver perigo.',
            },
          ],
        },
        {
          tx: 'Mais tarde, em casa, ele aponta no aparelho: “muito barulho”.',
          c: [
            'tito',
            { casa: 1, cara: 'calma', aparelho: 1, alt: 'O Tito em casa, com o aparelho de falar' },
          ],
          t: 'O que ele precisava dizer lá no museu?',
          l: [
            {
              t: 0,
              h: 'Ajuda com o quê?',
              p: 'Podia ser, mas quem ouve não ia saber o que fazer. Tem um pedido que conta o que tava acontecendo com ele.',
            },
            {
              t: 1,
              h: 'Esse também servia',
              p: 'Uma pausa do museu ajudava. Mas ela não conta que já tava apertando por dentro, e isso ele quis contar hoje.',
            },
            {
              t: 2,
              boa: 1,
              h: 'Tava apertando por dentro',
              p: 'Por fora, ele só ficou quieto. Com esse pedido, você sabe antes de ele travar.',
            },
            {
              t: 3,
              h: 'Ele já tinha esperado muito',
              p: 'Esse serve quando a vez é de outra pessoa. Ali, o barulho não ia passar.',
            },
          ],
        },
        {
          tx: 'O Tito já usa o aparelho todo dia, em casa e na escola.',
          c: [
            'tito',
            { casa: 1, cara: 'alegre', aparelho: 1, alt: 'O Tito usa o aparelho, contente' },
          ],
          t: 'Que jeito de pedir você ensina?',
          l: [
            {
              t: 'Um botão “tô nervoso”, com o aparelho sempre com ele.',
              boa: 1,
              c: [
                'tito',
                { cara: 'calma', aparelho: 1, alt: 'O Tito no museu, com o aparelho na mão' },
              ],
              h: 'É o jeito dele, e agora tá na mão',
              p: 'Combine o botão novo com a fono. E tire o aparelho da mochila, porque na hora ninguém procura.',
              prova: [
                [1, 'Ele acha o botão rapidinho.'],
                [1, 'É um toque só, e tá na mão.'],
              ],
            },
            {
              t: 'Um sinal com a mão, pra não depender do aparelho.',
              c: [
                'tito',
                { cara: 'duvida', som: 1, alt: 'O Tito em dúvida, tentando lembrar do sinal' },
              ],
              h: 'É começar do zero',
              p: 'Pode ser uma ajuda a mais, com calma. Mas ele já tem um jeito que funciona. Comece por ele.',
              prova: [
                [1, 'Ele imita o sinal com você.'],
                [0, 'É novo, e ele não lembra.'],
              ],
            },
            {
              t: 'Falar com a voz, pra ir treinando.',
              c: [
                'tito',
                { cara: 'triste', som: 1, fala: '…', alt: 'O Tito calado, no museu barulhento' },
              ],
              h: 'A hora difícil não é hora de treino',
              p: 'O aparelho não atrapalha a fala. Ela continua sendo trabalhada em outro momento.',
              prova: [
                [1, 'Ele até tenta.'],
                [0, 'No barulho, não sai nada.'],
              ],
            },
          ],
        },
      ],
    },
  ],
  fim: {
    h: 'O melhor pedido é o que sai na hora difícil',
    p: 'Nos três, ele nasceu do que a criança já fazia. E alguém respondeu na hora.',
    l: [
      ['Léo', 'Põe o pote na sua mão', 'Preciso de ajuda.'],
      ['Bia', 'Mostra o cartão', 'Preciso de uma pausa.'],
      ['Tito', 'Aperta o botão', 'Estou nervoso.'],
    ],
  },
  casa: {
    h: 'O primeiro pedido do Theo',
    t1: 'O que ele mais precisa pedir?',
    l1: ['Ajuda', 'Pausa', 'Tô nervoso', 'Posso esperar'],
    t2: 'O que ele dá conta de fazer no nervoso?',
    l2: ['Falar uma palavra', 'Entregar uma figura', 'Fazer um gesto', 'Usar o aparelho'],
    frase: {
      Ajuda: 'Ajuda! Claro que eu ajudo!',
      Pausa: 'Pausa, tá bom.',
      'Tô nervoso': 'Entendi, você tá nervoso. Tô aqui.',
      'Posso esperar': 'Combinado. Eu te aviso na sua vez.',
    },
    depois: {
      Ajuda: 'Treine com uma coisa dura de abrir, como o zíper da mochila. Ajude na mesma hora.',
      Pausa: 'Treine no meio de uma brincadeira. Ele pede, e você para na mesma hora.',
      'Tô nervoso': 'Mostre você primeiro. Quando ficar nervoso, use o mesmo sinal na frente dele.',
      'Posso esperar': 'Treine com uma espera bem curtinha, do tamanho que ele já consegue.',
    },
    como: {
      'Falar uma palavra': 'Uma palavra só já vale.',
      'Entregar uma figura': 'Deixe a figura sempre perto dele, e não só na cozinha.',
      'Fazer um gesto': 'Use o mesmo gesto, com todo mundo da casa.',
      'Usar o aparelho': 'Combine o botão com a fono e deixe o aparelho sempre com ele.',
    },
    repare: 'ele pede sem você apontar pra nada.',
    /** “Outra ideia” troca a linha “Depois” por esta, e volta pra primeira. */
    outras: {
      Ajuda: 'Treine com um pote que ele não abre sozinho, na hora do lanche. Ajude na mesma hora.',
      Pausa: 'Treine no meio da lição, antes de ele cansar. Ele pede, e vocês param um pouquinho.',
      'Tô nervoso':
        'Treine vendo um desenho: “Olha, ele ficou nervoso.” E mostre o sinal que vocês combinaram.',
      'Posso esperar':
        'Treine num jogo de vez: a sua, bem rapidinha, e depois a dele. Avise quando chegar a vez dele.',
    },
    jaUsa:
      'Se ele já usa figura ou aparelho, continue com o mesmo e leve o pedido novo pra quem acompanha ele.',
    /** O número da aula vem do curso. */
    obs: 'O pedido já fica no combinado do “Na hora da crise”, que abre na aula 6.',
    obsAberta: 'O pedido já fica no combinado do “Na hora da crise”.',
  },
}

/* ── aula 6 ── */
const F = { chao: 1 }
export const A6 = {
  nome: 'Treino da hora difícil',
  sub: 'Uma festa de aniversário, com a Lia, de seis anos. Você decide o que fazer.',
  pra: 'Ensaiar com calma o que você vai precisar fazer com o coração disparado.',
  fases: ['Calma', 'Subindo', 'No auge', 'Voltando'],
  momentos: [
    {
      fase: 1,
      tx: 'O som tá alto. A Lia anda de um lado pro outro e já perguntou quatro vezes que horas vocês vão embora.',
      c: [
        'lia',
        { cara: 'duvida', anda: 1, alt: 'A Lia anda de um lado pro outro, perto da caixa de som' },
      ],
      t: 'O que você faz?',
      l: [
        {
          t: '“Só até o parabéns, filha. Falta pouquinho.”',
          c: ['lia', { cara: 'medo', sinal: 1, alt: 'A Lia com as mãos no rosto, perto do som' }],
          h: 'Pra ela, esse pouquinho é muito',
          p: 'Ela tapa os ouvidos e pergunta de novo. O barulho continua, e ela não sabe quanto falta.',
        },
        {
          t: 'Chamo ela pra varanda, onde tá mais quieto.',
          boa: 1,
          c: ['lia', { fora: 1, cara: 'calma', adulto: 1, alt: 'A Lia na varanda, mais calma' }],
          h: 'Você ouviu antes do grito',
          p: 'Andar sem parar e repetir a pergunta já eram sinais. Com menos barulho, ela respira um pouco.',
        },
        {
          t: '“O que foi? Por que você não vai brincar?”',
          c: ['lia', { cara: 'brava', fala: 'O que foi?', alt: 'A Lia irritada com a pergunta' }],
          h: 'Ela já tava contando, do jeito dela',
          p: 'Responder ficou difícil, e a pergunta virou mais uma coisa. Diminua primeiro. A conversa fica pra depois.',
        },
      ],
    },
    {
      fase: 1,
      tx: 'Na varanda, ela tá melhor. Aí chega a tia, de braços abertos: “Cadê o meu abraço?”',
      c: [
        'lia',
        {
          fora: 1,
          cara: 'duvida',
          tia: 1,
          alt: 'A tia chega de braços abertos, e a Lia fica em dúvida',
        },
      ],
      t: 'O que você faz?',
      l: [
        {
          t: '“Dá um abraço na tia, Lia. É rapidinho.”',
          c: ['lia', { fora: 1, cara: 'triste', tia: 2, alt: 'A Lia abraça sem querer' }],
          h: 'Ela obedece, e o corpo endurece',
          p: 'A tia fica feliz, e a Lia gasta a calma que tinha juntado. Um tchauzinho com a mão já valia.',
        },
        {
          t: 'Deixo. Abraço não faz mal.',
          c: [
            'lia',
            { fora: 1, cara: 'medo', tia: 2, sinal: 1, alt: 'A Lia assustada com o abraço' },
          ],
          h: 'De surpresa, até carinho pesa',
          p: 'Tem criança que gosta e tem criança que não aguenta o toque nessa hora. Quem diz é ela.',
        },
        {
          t: '“Tia, ela tá descansando. Daqui a pouco a gente vai.”',
          boa: 1,
          c: ['lia', { fora: 1, cara: 'calma', adulto: 1, alt: 'Você fica entre a Lia e a tia' }],
          h: 'Você falou por ela',
          p: 'A Lia continua na varanda, e a tia entendeu. Você protegeu a calma dela com uma frase só.',
        },
      ],
    },
    {
      fase: 2,
      respira: 1,
      tx: 'Na volta, um balão estoura do lado dela. A Lia tá no chão e grita. A mesa do bolo fica bem perto.',
      c: [
        'lia',
        {
          ...F,
          estouro: 1,
          olham: 1,
          alt: 'A Lia no chão, perto da mesa do bolo, e as crianças olhando',
        },
      ],
      t: 'O que vem primeiro?',
      l: [
        {
          t: 'Abraço bem forte, pra ela se sentir segura.',
          c: [
            'lia',
            { ...F, sinal: 1, olham: 1, adulto: 2, alt: 'A Lia se debate, com você muito perto' },
          ],
          h: 'Ela se debate mais',
          p: 'Apertar pode machucar e assustar. Segurar, só num perigo de verdade, e soltar logo que passar.',
        },
        {
          t: 'Afasto a mesa e peço espaço pras crianças.',
          boa: 1,
          c: ['lia', { ...F, semMesa: 1, alt: 'A Lia no chão, com espaço em volta dela' }],
          h: 'O lugar ficou mais seguro',
          p: 'Ela ainda grita, e é assim mesmo. O balão ninguém controla. O que tá em volta dela, você cuidou.',
        },
        {
          t: '“Foi só um balão, filha. Olha, já passou.”',
          c: [
            'lia',
            { ...F, olham: 1, fala: 'Já passou…', alt: 'A Lia no chão, e a fala não chega' },
          ],
          h: 'A frase não chega',
          p: 'No auge, ela não consegue juntar as palavras. E a mesa continua do lado dela.',
        },
      ],
    },
    {
      fase: 2,
      tx: 'O som já tá desligado. A avó chega e pergunta alto: “O que essa menina tem?”',
      c: [
        'lia',
        {
          ...F,
          cara: 'brava',
          som: 0,
          semMesa: 1,
          avo: 1,
          alt: 'A avó chega perto da Lia, que tá no chão',
        },
      ],
      t: 'O que você diz pra avó?',
      l: [
        {
          t: '“Ela é autista. Eu já expliquei isso mil vezes.”',
          c: [
            'lia',
            {
              ...F,
              cara: 'brava',
              som: 0,
              semMesa: 1,
              avo: 1,
              sinal: 1,
              alt: 'A conversa fica alta, perto da Lia',
            },
          ],
          h: 'Dá pra entender o cansaço',
          p: 'Só que a conversa esquenta do lado dela e vira mais barulho. Explicar fica pra outro dia.',
        },
        {
          t: '“Ela tá em crise. Só precisa de um espacinho, por favor.”',
          boa: 1,
          c: [
            'lia',
            {
              ...F,
              cara: 'triste',
              som: 0,
              semMesa: 1,
              alt: 'A Lia no chão, sem ninguém em volta',
            },
          ],
          h: 'Uma vez, e acabou',
          p: 'A avó foi cuidar das outras crianças. Você não deve explicação agora. Só tem uma pessoa pra cuidar.',
        },
        {
          t: 'Não respondo e continuo com a Lia.',
          c: [
            'lia',
            {
              ...F,
              cara: 'triste',
              som: 0,
              semMesa: 1,
              avo: 1,
              alt: 'A avó continua ali, esperando resposta',
            },
          ],
          h: 'Você cuidou de quem precisava',
          p: 'Só que a avó continua ali, perguntando. Com uma frase pronta, ela ajuda em vez de ficar em volta.',
        },
      ],
      depois: {
        tx: 'A avó saiu. Você se abaixa, de lado, a um passo da Lia.',
        c: [
          'lia',
          {
            ...F,
            cara: 'triste',
            som: 0,
            semMesa: 1,
            adulto: 1,
            alt: 'Você abaixado, a um passo da Lia',
          },
        ],
        t: 'E pra Lia, o que você diz?',
        l: [
          {
            t: '“Se você levantar, ganha o primeiro pedaço de bolo.”',
            c: [
              'lia',
              {
                ...F,
                cara: 'brava',
                som: 0,
                semMesa: 1,
                adulto: 1,
                sinal: 1,
                alt: 'A Lia grita de novo',
              },
            ],
            h: 'Ela não tá escolhendo ficar ali',
            p: 'Prêmio pede uma cabeça que consiga comparar. Agora, ela não tem como. O bolo pode vir depois, sem troca.',
          },
          {
            t: '“Tô aqui.” E espero.',
            boa: 1,
            c: [
              'lia',
              {
                ...F,
                cara: 'triste',
                som: 0,
                semMesa: 1,
                adulto: 1,
                pose: ['baixo', 'baixo'],
                fala: 'Tô aqui.',
                fx: 300,
                alt: 'A Lia chora mais baixo, com você do lado',
              },
            ],
            h: 'Duas palavras e a sua calma',
            p: 'Ela não para na mesma hora, porque a crise tem um tempo. Mas ela sabe que não tá sozinha.',
          },
          {
            t: '“O que aconteceu? Me conta.”',
            c: [
              'lia',
              {
                ...F,
                cara: 'triste',
                som: 0,
                semMesa: 1,
                adulto: 1,
                fala: 'Me conta?',
                fx: 300,
                alt: 'A Lia não responde',
              },
            ],
            h: 'Ela ainda não consegue contar',
            p: 'A pergunta é carinhosa e vai ser boa amanhã. Agora, menos palavra ajuda mais.',
          },
        ],
      },
    },
    {
      fase: 3,
      tx: 'O choro parou. A Lia tá encostada na parede, com cara de cansada.',
      c: [
        'lia',
        {
          ...F,
          cara: 'triste',
          som: 0,
          semMesa: 1,
          pose: ['baixo', 'baixo'],
          alt: 'A Lia sentada, cansada, na sala quieta',
        },
      ],
      t: 'E agora?',
      l: [
        {
          t: 'Ofereço água e fico do lado, sem falar nada.',
          boa: 1,
          c: [
            'lia',
            {
              ...F,
              cara: 'calma',
              som: 0,
              semMesa: 1,
              agua: 1,
              adulto: 1,
              pose: ['baixo', 'baixo'],
              alt: 'A Lia calma, com um copo de água e você do lado',
            },
          ],
          h: 'O corpo dela tá voltando',
          p: 'Ela bebe, encosta em você e fecha os olhos. A conversa pode ser mais tarde, ou amanhã.',
        },
        {
          t: '“Vamos lá cantar o parabéns?”',
          c: [
            'lia',
            { cara: 'medo', som: 1, sinal: 1, alt: 'A Lia de volta pro barulho da festa' },
          ],
          h: 'Por fora acabou, por dentro não',
          p: 'A festa tá igualzinha, com o som e os balões. Voltar agora pode começar tudo de novo.',
        },
        {
          t: 'Aproveito que ela acalmou e converso sobre o que houve.',
          c: [
            'lia',
            {
              ...F,
              cara: 'triste',
              som: 0,
              semMesa: 1,
              adulto: 1,
              fala: 'Vamos conversar?',
              fx: 250,
              alt: 'A Lia baixa a cabeça',
            },
          ],
          h: 'A conversa é boa, mas tá cedo',
          p: 'Ela baixa a cabeça. Primeiro, água e descanso. Quando ela procurar um brinquedo ou chegar perto, aí dá.',
        },
      ],
    },
  ],
  respira: {
    t: 'Antes de chegar perto, respire',
    p: 'Puxe o ar devagar… e solte mais devagar ainda. Uma vez já ajuda.',
    b: 'Já respirei',
  },
  fim: {
    h: 'A crise veio, e a Lia não passou por ela sozinha',
    p: 'Ela teve o tempo dela, e nenhuma resposta sua ia desligar a crise. Mesmo com tudo certo, ela pode subir.',
    l: [
      ['Subindo', 'Notar os sinais e diminuir o barulho.'],
      ['No auge', 'Deixar o lugar seguro e falar pouco.'],
      ['Voltando', 'Água, descanso e nenhuma pergunta.'],
    ],
  },
  casa: {
    h: 'Os sinais do Theo',
    t1: 'Como você percebe que tá subindo?',
    l1: [
      'Anda de um lado pro outro',
      'Repete a pergunta',
      'Tapa os ouvidos',
      'Balança o corpo',
      'Fica parado demais',
      'Não sei ainda',
    ],
    t2: 'O que costuma ajudar?',
    l2: ['Ir pro quarto', 'Fone', 'Ficar perto', 'Apertar a almofada', 'Água', 'Não sei ainda'],
    frase: 'Tô aqui.',
    depois: [
      'Combine com quem mora com você: nessa hora, um fala e o outro cuida do lugar.',
      'Olhe a sala da sua casa hoje. O que você tiraria de perto primeiro?',
      'Deixe pronta a frase da rua: “Ele tá em crise. Só precisa de um espacinho, por favor.”',
    ],
    repare: 'aparece um sinal que você ainda não tinha notado.',
    obs: 'O que você marcou já vai estar no “Na hora da crise”, que abre quando você concluir esta aula.',
    obsAberta: 'O que você marcou já fica no “Na hora da crise”.',
  },
}

/* A resposta que ajuda troca de lugar, pra ninguém acertar pela posição. */
const poe = (l, i) => {
  const k = l.findIndex((a) => a.boa)
  l.splice(i, 0, l.splice(k, 1)[0])
}
;[2, 1, 0].forEach((i, d) => {
  poe(A2.dias[d].pistas, i)
})
poe(A4.elogio.l, 2)
;[0, 2, 1].forEach((i, k) => {
  poe(A4.errou[k].l, i)
})
;[
  [1, 2, 0],
  [2, 0, 1],
  [0, 1, 2],
].forEach((v, g) => {
  v.forEach((i, k) => {
    if (A5.gente[g].passos[k].l.length === 3) poe(A5.gente[g].passos[k].l, i)
  })
})
;[1, 2, 0, 2, 1].forEach((i, k) => {
  poe(A6.momentos[k].l, i)
})
poe(A6.momentos[3].depois.l, 0)
