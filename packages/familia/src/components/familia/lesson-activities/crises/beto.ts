export const beto = {
  nome: 'Quanto ele aguenta hoje?',
  sub: 'Treine uma espera com o Beto, de quatro anos.',
  pra: 'Acertar o tamanho da espera e perceber a hora de parar.',
  abre: 'O Beto quer a bolha de sabão. Ontem, ele esperou três segundos e ficou bem.',
  sinais: [
    [
      'Calmo',
      {
        cara: 'alegre',
      },
    ],
    [
      'Ainda dá',
      {
        cara: 'calma',
      },
    ],
    [
      'Ficando difícil',
      {
        cara: 'duvida',
        pula: 1,
        sinal: 1,
        pose: ['alto', 'queixo'],
      },
    ],
    [
      'Passou do ponto',
      {
        cara: 'brava',
        sinal: 1,
      },
    ],
  ],
  aguenta: {
    bom: [12, 5, 6],
    ruim: [2.5, 1.5, 1.5],
  },
  sinalEm: [0.35, 0.6, 1],
  segundos: {
    bom: [3, 5, 60],
    ruim: [1, 5, 0],
  },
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
    pouco: [
      'Um segundo também conta',
      'Num dia difícil, o Beto conseguiu uma espera bem pequena, e você entregou na hora.',
      'Quando ele tiver dormido mal, diminua antes de começar.',
    ],
  },
  fazRuim: 'Num dia assim, peça um segundo ou deixe pra amanhã.',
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
  questions: [
    {
      scene: {
        src: 'beto/recebeu-calmo',
        alt: 'O Beto recebe a bolha',
      },
      tx: '',
      t: 'Você entregou na hora combinada. O que você diz?',
      l: [
        {
          id: 'carinho',
          t: '“Muito bem, meu amor!”',
          h: 'É gostoso de ouvir',
          p: 'Só que o Beto fica sem saber o que deu certo. Foi a bolha? Foi ficar parado?',
          scene: {
            src: 'beto/elogio-a',
            alt: 'O Beto sorri no meio das bolhas',
          },
        },
        {
          id: 'vontade',
          t: '“Viu como você consegue quando quer?”',
          h: 'Parece elogio, mas pesa',
          p: 'Dá a entender que nos outros dias ele não quis. E o que ele aguenta muda de um dia pro outro.',
          scene: {
            src: 'beto/elogio-b',
            alt: 'O Beto em dúvida, no meio das bolhas',
          },
        },
        {
          id: 'descricao',
          t: '“Você esperou eu contar! Agora é a sua vez.”',
          boa: 1,
          h: 'Agora ele sabe o que conseguiu',
          p: 'Você falou exatamente o que ele fez, na mesma hora. Fica mais fácil fazer de novo amanhã.',
          scene: {
            src: 'beto/elogio-c',
            alt: 'O Beto de braços pra cima, no meio das bolhas',
          },
        },
      ],
    },
    {
      scene: {
        src: 'beto/derramou-1',
        alt: 'O potinho virado e o Beto bravo',
        speech: 'Estragou!',
      },
      tx: 'O potinho virou, e a bolha derramou toda. “Estragou!”, grita o Beto.',
      t: 'O que você fala primeiro?',
      l: [
        {
          id: 'acolher',
          t: '“Derramou tudo. Você queria muito.”',
          boa: 1,
          h: 'Ele percebe que você entendeu',
          p: 'Você falou o que viu e ficou perto. Não consertou nem discutiu se era grave.',
          scene: {
            src: 'beto/derramou-1-a',
            alt: 'O adulto perto do Beto',
          },
        },
        {
          id: 'comprar',
          t: '“Calma, eu compro outro.”',
          h: 'Resolve a bolha, e ele continua bravo',
          p: 'Você quis ajudar. Mas ele ainda nem contou o que sentiu, e o problema já foi embora das mãos dele.',
          scene: {
            src: 'beto/derramou-1-b',
            alt: 'O Beto triste, olhando a poça',
          },
        },
        {
          id: 'negar',
          t: '“Não foi nada, já passou.”',
          h: 'Pra ele, foi muita coisa',
          p: 'Ele grita de novo, pra mostrar que foi, sim. Falar o que você viu costuma acalmar mais.',
          scene: {
            src: 'beto/derramou-1-c',
            alt: 'O Beto mais bravo, do lado da poça',
          },
        },
      ],
    },
    {
      scene: {
        src: 'beto/derramou-1-b',
        alt: 'O Beto olha pro chão, com você do lado',
      },
      tx: 'Ele ainda tá bravo, olhando pro chão.',
      t: 'E agora?',
      l: [
        {
          id: 'encher',
          t: 'Encho o potinho pra ele, rapidinho.',
          h: 'Ele para de chorar, e você resolveu',
          p: 'Funciona hoje. Mas, da próxima vez, ele vai precisar de você outra vez.',
          scene: {
            src: 'beto/derramou-2-a',
            alt: 'O adulto enche o potinho de novo',
          },
        },
        {
          id: 'distrair',
          t: '“Olha ali, um passarinho!”',
          h: 'Às vezes distrai, às vezes irrita',
          p: 'Ele olha um segundo e volta pra poça. A raiva continua ali, só que sem ninguém junto.',
          scene: {
            src: 'beto/derramou-2-b',
            alt: 'O Beto olha sem entender, e a poça continua ali',
            speech: 'Passarinho!',
          },
        },
        {
          id: 'aguardar',
          t: 'Conto até dez por dentro, do lado dele.',
          boa: 1,
          h: 'A raiva teve tempo de baixar',
          p: 'A contagem é pra você, pra não sair falando. Ele respirou e olhou pra você.',
          scene: {
            src: 'beto/derramou-2-c',
            alt: 'O Beto respira, com você do lado',
          },
        },
      ],
    },
    {
      scene: {
        src: 'beto/derramou-2-c',
        alt: 'O Beto, mais calmo, olha pra você',
      },
      tx: 'Ele respirou e olhou pra você.',
      t: 'Que ajuda você oferece?',
      l: [
        {
          id: 'dica',
          t: '“Da próxima, segura com as duas mãos.”',
          h: 'A dica é boa, mas veio cedo',
          p: 'Ele acabou de se acalmar, e a dica chega como bronca. Ela funciona melhor amanhã, antes de abrir o potinho.',
          scene: {
            src: 'beto/derramou-1-b',
            alt: 'O Beto baixa a cabeça',
          },
        },
        {
          id: 'decidir',
          t: '“Quer encher de novo ou fazer uma pausa?”',
          boa: 1,
          h: 'Duas opções curtas, e quem escolhe é ele',
          p: 'O Beto aponta pro potinho. Você segura, e ele enche. “Você ficou bravo e voltou pra bolha.”',
          scene: {
            src: 'beto/derramou-3-b',
            alt: 'O Beto escolhe encher o potinho',
          },
        },
        {
          id: 'assumir',
          t: '“Deixa que eu seguro daqui pra frente.”',
          h: 'Não derrama mais, e ele não tenta mais',
          p: 'A ajuda ficou maior do que ele precisava. Ofereça só um pedaço e deixe o resto com ele.',
          scene: {
            src: 'beto/derramou-3-c',
            alt: 'O adulto segura o potinho, e o Beto só olha',
          },
        },
      ],
    },
  ],
  wait: [
    {
      src: 'beto/espera-calmo',
      alt: 'O Beto: calmo',
    },
    {
      src: 'beto/dormiu-mal-calmo',
      alt: 'O Beto, com sono: calmo',
    },
    {
      src: 'beto/espera-ainda-da',
      alt: 'O Beto: ainda dá',
    },
    {
      src: 'beto/dormiu-mal-ainda-da',
      alt: 'O Beto, com sono: ainda dá',
    },
    {
      src: 'beto/espera-ficando-dificil',
      alt: 'O Beto: ficando difícil',
    },
    {
      src: 'beto/dormiu-mal-ficando-dificil',
      alt: 'O Beto, com sono: ficando difícil',
    },
    {
      src: 'beto/espera-passou-do-ponto',
      alt: 'O Beto: passou do ponto',
    },
    {
      src: 'beto/dormiu-mal-passou-do-ponto',
      alt: 'O Beto, com sono: passou do ponto',
    },
    {
      src: 'beto/dormiu-mal-comeco',
      alt: 'O Beto com cara de sono',
    },
    {
      src: 'beto/recebeu-calmo',
      alt: 'O Beto recebe a bolha',
    },
    {
      src: 'beto/dormiu-mal-recebeu',
      alt: 'O Beto com sono, brincando com a bolha',
    },
  ],
} as const
