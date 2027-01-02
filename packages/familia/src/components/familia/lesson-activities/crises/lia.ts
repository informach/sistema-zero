export const lia = {
  nome: 'Treino da hora difícil',
  sub: 'Uma festa de aniversário, com a Lia, de seis anos. Você decide o que fazer.',
  pra: 'Ensaiar com calma o que você vai precisar fazer com o coração disparado.',
  fases: ['Calma', 'Subindo', 'No auge', 'Voltando'],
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
  questions: [
    {
      scene: {
        src: 'lia/momento-1',
        alt: 'A Lia anda de um lado pro outro, perto da caixa de som',
      },
      tx: 'O som tá alto. A Lia anda de um lado pro outro e já perguntou quatro vezes que horas vocês vão embora.',
      t: 'O que você faz?',
      l: [
        {
          id: 'aguardar',
          t: '“Só até o parabéns, filha. Falta pouquinho.”',
          h: 'Pra ela, esse pouquinho é muito',
          p: 'Ela tapa os ouvidos e pergunta de novo. O barulho continua, e ela não sabe quanto falta.',
          scene: {
            src: 'lia/momento-1-a',
            alt: 'A Lia com as mãos no rosto, perto do som',
          },
        },
        {
          id: 'varanda',
          t: 'Chamo ela pra varanda, onde tá mais quieto.',
          boa: 1,
          h: 'Você ouviu antes do grito',
          p: 'Andar sem parar e repetir a pergunta já eram sinais. Com menos barulho, ela respira um pouco.',
          scene: {
            src: 'lia/momento-1-b',
            alt: 'A Lia na varanda, mais calma',
          },
        },
        {
          id: 'brincar',
          t: '“O que foi? Por que você não vai brincar?”',
          h: 'Ela já tava contando, do jeito dela',
          p: 'Responder ficou difícil, e a pergunta virou mais uma coisa. Diminua primeiro. A conversa fica pra depois.',
          scene: {
            src: 'lia/momento-1-c',
            alt: 'A Lia irritada com a pergunta',
            speech: 'O que foi?',
          },
        },
      ],
      fase: 'Subindo',
    },
    {
      scene: {
        src: 'lia/momento-2',
        alt: 'A tia chega de braços abertos, e a Lia fica em dúvida',
      },
      tx: 'Na varanda, ela tá melhor. Aí chega a tia, de braços abertos: “Cadê o meu abraço?”',
      t: 'O que você faz?',
      l: [
        {
          id: 'obedecer',
          t: '“Dá um abraço na tia, Lia. É rapidinho.”',
          h: 'Ela obedece, e o corpo endurece',
          p: 'A tia fica feliz, e a Lia gasta a calma que tinha juntado. Um tchauzinho com a mão já valia.',
          scene: {
            src: 'lia/momento-2-a',
            alt: 'A Lia abraça sem querer',
          },
        },
        {
          id: 'permitir',
          t: 'Deixo. Abraço não faz mal.',
          h: 'De surpresa, até carinho pesa',
          p: 'Tem criança que gosta e tem criança que não aguenta o toque nessa hora. Quem diz é ela.',
          scene: {
            src: 'lia/momento-2-b',
            alt: 'A Lia assustada com o abraço',
          },
        },
        {
          id: 'proteger',
          t: '“Tia, ela tá descansando. Daqui a pouco a gente vai.”',
          boa: 1,
          h: 'Você falou por ela',
          p: 'A Lia continua na varanda, e a tia entendeu. Você protegeu a calma dela com uma frase só.',
          scene: {
            src: 'lia/momento-2-c',
            alt: 'Você fica entre a Lia e a tia',
          },
        },
      ],
      fase: 'Subindo',
    },
    {
      scene: {
        src: 'lia/momento-3',
        alt: 'A Lia no chão, perto da mesa do bolo, e as crianças olhando',
      },
      tx: 'Na volta, um balão estoura do lado dela. A Lia tá no chão e grita. A mesa do bolo fica bem perto.',
      t: 'O que vem primeiro?',
      l: [
        {
          id: 'espaco',
          t: 'Afasto a mesa e peço espaço pras crianças.',
          boa: 1,
          h: 'O lugar ficou mais seguro',
          p: 'Ela ainda grita, e é assim mesmo. O balão ninguém controla. O que tá em volta dela, você cuidou.',
          scene: {
            src: 'lia/momento-3-a',
            alt: 'A Lia no chão, com espaço em volta dela',
          },
        },
        {
          id: 'toque',
          t: 'Abraço bem forte, pra ela se sentir segura.',
          h: 'Ela se debate mais',
          p: 'Apertar pode machucar e assustar. Segurar, só num perigo de verdade, e soltar logo que passar.',
          scene: {
            src: 'lia/momento-3-b',
            alt: 'A Lia se debate, com você muito perto',
          },
        },
        {
          id: 'dizer',
          t: '“Foi só um balão, filha. Olha, já passou.”',
          h: 'A frase não chega',
          p: 'No auge, ela não consegue juntar as palavras. E a mesa continua do lado dela.',
          scene: {
            src: 'lia/momento-3-c',
            alt: 'A Lia no chão, e a fala não chega',
            speech: 'Já passou…',
          },
        },
      ],
      fase: 'No auge',
    },
    {
      scene: {
        src: 'lia/momento-4',
        alt: 'A avó chega perto da Lia, que tá no chão',
      },
      tx: 'O som já tá desligado. A avó chega e pergunta alto: “O que essa menina tem?”',
      t: 'O que você diz pra avó?',
      l: [
        {
          id: 'discutir',
          t: '“Ela é autista. Eu já expliquei isso mil vezes.”',
          h: 'Dá pra entender o cansaço',
          p: 'Só que a conversa esquenta do lado dela e vira mais barulho. Explicar fica pra outro dia.',
          scene: {
            src: 'lia/momento-4-a',
            alt: 'A conversa fica alta, perto da Lia',
          },
        },
        {
          id: 'calar',
          t: 'Não respondo e continuo com a Lia.',
          h: 'Você cuidou de quem precisava',
          p: 'Só que a avó continua ali, perguntando. Com uma frase pronta, ela ajuda em vez de ficar em volta.',
          scene: {
            src: 'lia/momento-4-b',
            alt: 'A avó continua ali, esperando resposta',
          },
        },
        {
          id: 'pedir',
          t: '“Ela tá em crise. Só precisa de um espacinho, por favor.”',
          boa: 1,
          h: 'Uma vez, e acabou',
          p: 'A avó foi cuidar das outras crianças. Você não deve explicação agora. Só tem uma pessoa pra cuidar.',
          scene: {
            src: 'lia/momento-4-c',
            alt: 'A Lia no chão, sem ninguém em volta',
          },
        },
      ],
      fase: 'No auge',
    },
    {
      scene: {
        src: 'lia/momento-4-pra-lia',
        alt: 'Você abaixado, a um passo da Lia',
      },
      tx: 'A avó saiu. Você se abaixa, de lado, a um passo da Lia.',
      t: 'E pra Lia, o que você diz?',
      l: [
        {
          id: 'presenca',
          t: '“Tô aqui.” E espero.',
          boa: 1,
          h: 'Duas palavras e a sua calma',
          p: 'Ela não para na mesma hora, porque a crise tem um tempo. Mas ela sabe que não tá sozinha.',
          scene: {
            src: 'lia/momento-4-pra-lia-a',
            alt: 'A Lia chora mais baixo, com você do lado',
            speech: 'Tô aqui.',
          },
        },
        {
          id: 'bolo',
          t: '“Se você levantar, ganha o primeiro pedaço de bolo.”',
          h: 'Ela não tá escolhendo ficar ali',
          p: 'Prêmio pede uma cabeça que consiga comparar. Agora, ela não tem como. O bolo pode vir depois, sem troca.',
          scene: {
            src: 'lia/momento-4-pra-lia-b',
            alt: 'A Lia grita de novo',
          },
        },
        {
          id: 'perguntar',
          t: '“O que aconteceu? Me conta.”',
          h: 'Ela ainda não consegue contar',
          p: 'A pergunta é carinhosa e vai ser boa amanhã. Agora, menos palavra ajuda mais.',
          scene: {
            src: 'lia/momento-4-pra-lia-c',
            alt: 'A Lia não responde',
            speech: 'Me conta?',
          },
        },
      ],
      fase: 'No auge',
    },
    {
      scene: {
        src: 'lia/momento-5',
        alt: 'A Lia sentada, cansada, na sala quieta',
      },
      tx: 'O choro parou. A Lia tá encostada na parede, com cara de cansada.',
      t: 'E agora?',
      l: [
        {
          id: 'festa',
          t: '“Vamos lá cantar o parabéns?”',
          h: 'Por fora acabou, por dentro não',
          p: 'A festa tá igualzinha, com o som e os balões. Voltar agora pode começar tudo de novo.',
          scene: {
            src: 'lia/momento-5-a',
            alt: 'A Lia de volta pro barulho da festa',
          },
        },
        {
          id: 'agua',
          t: 'Ofereço água e fico do lado, sem falar nada.',
          boa: 1,
          h: 'O corpo dela tá voltando',
          p: 'Ela bebe, encosta em você e fecha os olhos. A conversa pode ser mais tarde, ou amanhã.',
          scene: {
            src: 'lia/momento-5-b',
            alt: 'A Lia calma, com um copo de água e você do lado',
          },
        },
        {
          id: 'conversar',
          t: 'Aproveito que ela acalmou e converso sobre o que houve.',
          h: 'A conversa é boa, mas tá cedo',
          p: 'Ela baixa a cabeça. Primeiro, água e descanso. Quando ela procurar um brinquedo ou chegar perto, aí dá.',
          scene: {
            src: 'lia/momento-5-c',
            alt: 'A Lia baixa a cabeça',
            speech: 'Vamos conversar?',
          },
        },
      ],
      fase: 'Voltando',
    },
  ],
} as const
