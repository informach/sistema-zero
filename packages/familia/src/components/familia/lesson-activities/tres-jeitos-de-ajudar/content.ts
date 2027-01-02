export const week = [
  {
    day: 'Segunda, 18h',
    scene: 'Você tá no ônibus, e chega uma mensagem do Dedé.',
    message: '',
    method: 1,
    question: 'O que você responde?',
    next: 'Ir pra quarta',
    summary: 'Você no ônibus, e o barco da fase vira toda hora.',
    allows: 'Tentar a mesma fase quantas vezes quiser',
    skill: 'raciocínio',
    concepts: [
      'Tentar a mesma fase quantas vezes quiser.',
      'Raciocínio. Ligou o lado das caixas com o barco que virava.',
      'Quando precisa explicar por que uma coisa aconteceu.',
    ],
    hints: [
      'Do ônibus, não dá pra sentar com ele. Uma pista por mensagem cabe, e ele continua tentando.',
      '',
      'Ele já tá no meio do jogo. Uma pista resolve. A atividade que orienta é boa pra deixar escolhida antes.',
    ],
    choices: [
      {
        phrase: '“Tira umas caixas do barco.”',
        reaction: 'Tá. Passou! Ih, agora virou na outra fase.',
        parts: [
          { who: 'Você', weight: 4, text: 'contou o que mudar' },
          { who: 'Dedé', weight: 1, text: 'tirou as caixas' },
        ],
        line: 'Você contou o que mudar, e ele fez.',
        independent: false,
      },
      {
        phrase: '“Repara onde ficam as caixas na hora em que ele vira.”',
        reaction: 'Todas do mesmo lado! Vou espalhar!',
        parts: [
          { who: 'Você', weight: 1, text: 'mandou uma pista por mensagem' },
          { who: 'Dedé', weight: 4, text: 'achou o motivo e arrumou as caixas' },
        ],
        line: 'A pista foi por mensagem.',
        independent: true,
      },
      {
        phrase: '“Pede pra sua irmã passar essa fase pra você.”',
        reaction: 'Ela passou! Só que eu não vi como.',
        parts: [
          { who: 'Você', weight: 1, text: 'mandou pedir ajuda' },
          { who: 'A irmã', weight: 3, text: 'passou a fase' },
          { who: 'Dedé', weight: 1, text: 'esperou' },
        ],
        line: 'A irmã passou a fase, e ele não viu como.',
        independent: false,
      },
    ],
  },
  {
    day: 'Quarta, 20h',
    scene: 'O Dedé tá num jogo de construir. Você tá terminando o jantar e tem um minutinho.',
    message: 'Ih, a minha ponte caiu de novo!',
    method: 1,
    question: 'O que você diz?',
    next: 'Ir pra sexta',
    summary: 'Um minutinho, e a ponte caiu.',
    allows: 'Derrubar e montar de novo na hora',
    skill: 'flexibilidade',
    concepts: [
      'Derrubar a ponte e montar de novo na hora, sem perder o resto.',
      'Flexibilidade. Largou a ponte que não parava em pé e montou de outro jeito.',
      'Quando a conta não fecha e ele precisa achar onde errou.',
    ],
    hints: [
      'Com a panela no fogo, você tem um minutinho. Uma pista cabe. Fazer junto fica pra depois do jantar.',
      '',
      'Ele já tá no jogo que escolheu. Uma pista rápida ajuda sem tirar ele dali.',
    ],
    choices: [
      {
        phrase: '“Faltou um pé ali no meio, filho.”',
        reaction: 'Ah, tá. Pronto!',
        parts: [
          { who: 'Você', weight: 4, text: 'viu o que faltava e contou' },
          { who: 'Dedé', weight: 1, text: 'pôs a peça no lugar' },
        ],
        line: 'Você contou o que faltava, e ele pôs a peça.',
        independent: false,
      },
      {
        phrase: '“Tenta de novo, vai!”',
        reaction: 'Já tentei! Caiu igual!',
        parts: [
          { who: 'Você', weight: 1, text: 'animou e voltou pra panela' },
          { who: 'Dedé', weight: 1, text: 'montou do mesmo jeito' },
        ],
        line: 'Você animou, e ele ainda não sabia o que mudar.',
        independent: false,
      },
      {
        phrase: '“Olha embaixo do pedaço que caiu. O que tava segurando ele?”',
        reaction: 'Nada! Faltou um pé aqui. Deixa que eu ponho!',
        parts: [
          { who: 'Você', weight: 1, text: 'mostrou onde olhar e voltou pra panela' },
          { who: 'Dedé', weight: 4, text: 'viu o que faltava, decidiu o conserto e testou' },
        ],
        line: 'Você mostrou onde olhar e voltou pra panela.',
        independent: true,
      },
    ],
  },
  {
    day: 'Sexta, 16h',
    scene: 'Você tá numa reunião em casa, e o Dedé quer aprender a desenhar um dragão.',
    message: '',
    method: 2,
    question: 'Qual atividade você deixa com ele?',
    next: 'Ir pra sábado',
    summary: 'Reunião em casa, e ele quer aprender a desenhar um dragão.',
    allows: 'Rever a parte da asa até entender',
    skill: 'criatividade',
    concepts: [
      'Rever a parte da asa até entender e desenhar junto.',
      'Criatividade. A asa a aula ensinou. O dragão foi ele que inventou.',
      'Quando precisa começar um texto ou um cartaz do zero.',
    ],
    hints: [
      'Da reunião, não dá pra sentar com ele. Uma atividade que orienta cuida dessa parte, e depois você vê.',
      'Pra dar uma pista, você precisa ver onde ele parou. Da reunião, fica difícil. Uma atividade que orienta já traz as pistas.',
      '',
    ],
    choices: [
      {
        phrase: 'Um aplicativo que faz o dragão pronto',
        reaction: 'Olha! Saiu um dragão. Posso fazer outro?',
        parts: [
          { who: 'Você', weight: 1, text: 'escolheu a atividade' },
          { who: 'A atividade', weight: 4, text: 'fez o dragão inteiro' },
          { who: 'Dedé', weight: 1, text: 'apertou o botão' },
        ],
        line: 'O aplicativo fez o dragão, e ele apertou o botão.',
        independent: false,
      },
      {
        phrase: 'Uma aula que ensina a asa e deixa o resto com ele',
        reaction: 'Olha o meu dragão! Ele solta fogo pelo nariz!',
        parts: [
          { who: 'Você', weight: 1, text: 'escolheu a atividade e quis ver depois' },
          { who: 'A atividade', weight: 1, text: 'ensinou a asa, uma parte de cada vez' },
          { who: 'Dedé', weight: 3, text: 'aprendeu a asa e inventou o resto do dragão' },
        ],
        line: 'Uma aula ensinou a asa. O dragão foi ele que inventou.',
        independent: true,
      },
      {
        phrase: 'Um dragão já desenhado, pra ele pintar',
        reaction: 'Pintei de verde! Agora eu queria aprender a fazer o meu.',
        parts: [
          { who: 'Você', weight: 1, text: 'escolheu a atividade' },
          { who: 'A atividade', weight: 3, text: 'trouxe o dragão desenhado' },
          { who: 'Dedé', weight: 1, text: 'escolheu as cores' },
        ],
        line: 'O desenho já veio pronto, e ele escolheu as cores.',
        independent: false,
      },
    ],
  },
  {
    day: 'Sábado, 10h',
    scene: 'Tem tempo de sobra. O Dedé quer montar uma cidade no jogo e não sabe por onde começar.',
    message: 'Eu quero uma cidade bem grandona! O que eu faço primeiro?',
    method: 0,
    question: 'Vocês sentaram juntos. O que você diz?',
    next: 'Ver a semana inteira',
    summary: 'Tempo de sobra, e ele não sabe como começar a cidade do jogo.',
    allows: 'Mudar a rua de lugar sem começar do zero',
    skill: 'planejamento',
    concepts: [
      'Mudar a rua de lugar sem começar do zero.',
      'Planejamento. Pensou no que vinha primeiro e no que vinha depois.',
      'Num trabalho com várias etapas, pra saber por onde começar.',
    ],
    hints: [
      '',
      'Uma pista também serve. Só que hoje tem tempo de sobra, e ele ainda nem começou. Dá pra sentar e dividir o desafio.',
      'Também dá. Hoje você tem tempo, e ele quer começar agora. Aproveite pra fazer junto.',
    ],
    choices: [
      {
        phrase: '“Deixa que eu começo, e você olha.”',
        reaction: 'Tá... Já posso mexer?',
        parts: [
          { who: 'Você', weight: 4, text: 'fez a rua e escolheu o lugar' },
          { who: 'Dedé', weight: 1, text: 'ficou olhando' },
        ],
        line: 'Você começou a cidade, e ele ficou olhando.',
        independent: false,
      },
      {
        phrase: '“Eu faço a rua. Por onde você quer que ela passe?”',
        reaction: 'Do lado do rio! Aí a gente põe uma ponte!',
        parts: [
          { who: 'Você', weight: 2, text: 'fez a rua que ele pediu' },
          { who: 'Dedé', weight: 3, text: 'escolheu o lugar e inventou a ponte' },
        ],
        line: 'Você fez a rua, e ele escolheu por onde ela passa.',
        independent: true,
      },
      {
        phrase: '“Faz do jeito que você quiser, filho!”',
        reaction: 'Mas eu não sei por onde começar...',
        parts: [
          { who: 'Você', weight: 1, text: 'deixou tudo com ele' },
          { who: 'Dedé', weight: 1, text: 'ficou sem saber o que fazer primeiro' },
        ],
        line: 'A cidade ficou só com ele, e ele não sabia por onde começar.',
        independent: false,
      },
    ],
  },
] as const
export const days = [
  {
    label: 'Com tempo',
    line: 'Num dia com tempo, sente junto e divida o desafio. Quem decide é ele.',
    phrase: '“Qual parte você quer tentar primeiro?”',
    after: 'Deixe ele escolher, mesmo que você fosse começar por outra.',
    watch: 'ele escolhe e já sai tentando.',
  },
  {
    label: 'Corrido',
    line: 'Num dia corrido, comece pela pista. Ela cabe em um minuto.',
    phrase: '“O que você já tentou? Onde foi que parou?”',
    after: 'Conte até dez antes de falar de novo.',
    watch: 'ele acha a saída enquanto te explica. Acontece muito.',
  },
  {
    label: 'Sem poder parar',
    line: 'Num dia sem poder parar, deixe uma atividade que orienta e pergunte depois.',
    phrase: '“O que você descobriu hoje que eu ainda não sei?”',
    after: 'Pergunte no fim do dia, na hora que der.',
    watch: 'ele corre pra te mostrar na tela.',
  },
] as const
export const methods = [
  ['amizade', 'Fazer junto', 'Dividir o desafio com ele'],
  ['busca', 'Dar uma pista', 'Mostrar onde olhar e deixar com ele'],
  ['jogar', 'Escolher uma atividade que orienta', 'A própria atividade dá as pistas'],
] as const
