export const pedidos = {
  nome: 'Qual pedido cabe aqui?',
  sub: 'O Léo, a Bia e o Tito, cada um com o seu jeito de se comunicar.',
  pra: 'Escolher um pedido que a criança consiga fazer mesmo nervosa, e atender na hora.',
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
    obs: 'O pedido já fica no combinado do “Na hora da crise”, que abre na aula 6.',
    obsAberta: 'O pedido já fica no combinado do “Na hora da crise”.',
  },
  questions: [
    {
      scene: {
        src: 'leo/passo-1',
        alt: 'O Léo, bravo, e o pote de massinha no chão',
      },
      tx: 'A tampa da massinha não abre. O Léo tenta, tenta e joga o pote no chão. Ele fala poucas palavras e costuma te puxar pela mão.',
      t: 'O que ele precisava dizer?',
      l: [
        {
          id: 'ajuda',
          t: 'Preciso de ajuda',
          boa: 1,
          h: 'Ele queria abrir o pote',
          p: 'Tentou sozinho até onde deu. Faltou um jeito de chamar você.',
        },
        {
          id: 'pausa',
          t: 'Preciso de uma pausa',
          h: 'Ele ainda queria a massinha',
          p: 'Quem pede pausa quer parar um pouco. O Léo tava tentando continuar.',
        },
        {
          id: 'nervoso',
          t: 'Estou nervoso',
          h: 'Ele ficou nervoso, sim',
          p: 'Só que, com a tampa aberta, o nervoso passava. Qual pedido abre a tampa?',
        },
        {
          id: 'vez',
          t: 'Posso esperar',
          h: 'Não tinha o que esperar',
          p: 'Esse serve quando outra pessoa tá usando. Aqui, a tampa não ia abrir sozinha.',
        },
      ],
    },
    {
      scene: {
        src: 'leo/passo-2',
        alt: 'O Léo calmo, e o pote no chão',
      },
      tx: 'O Léo fala poucas palavras e já te puxa pela mão.',
      t: 'Que jeito de pedir você ensina?',
      l: [
        {
          id: 'falar',
          t: 'Falar “me ajuda, por favor”.',
          h: 'No nervoso, não sai',
          p: 'A fala continua sendo trabalhada. Mas, hoje, ele precisa de um jeito que já consiga.',
          prova: [
            [1, 'Num dia bom, sai um “ajuda”.'],
            [0, 'Com raiva, ele não acha a palavra.'],
          ],
          scene: {
            src: 'leo/passo-2-a',
            alt: 'O Léo bravo, sem conseguir falar',
            speech: '…',
          },
        },
        {
          id: 'geladeira',
          t: 'Apontar pra figura na geladeira.',
          h: 'A figura é boa, mas ficou longe',
          p: 'Se ela estiver do lado dele, funciona. O pedido precisa estar perto na hora em que aperta.',
          prova: [
            [1, 'Na cozinha, ele aponta.'],
            [0, 'Na sala, ele não lembra de ir até lá.'],
          ],
          scene: {
            src: 'leo/passo-2-b',
            alt: 'O Léo na sala, longe da figura que fica na geladeira',
          },
        },
        {
          id: 'entregar',
          t: 'Colocar o pote na sua mão.',
          boa: 1,
          h: 'Esse ele consegue, mesmo nervoso',
          p: 'É só um pedacinho a mais do que ele já faz, que é te puxar pela mão. E qualquer pessoa entende.',
          prova: [
            [1, 'Ele te entrega o pote.'],
            [1, 'Ainda consegue. É um gesto só.'],
          ],
          scene: {
            src: 'leo/passo-2-c',
            alt: 'O Léo entrega o pote na sua mão',
          },
        },
      ],
    },
    {
      scene: {
        src: 'leo/passo-3',
        alt: 'O Léo põe o pote na sua mão e espera',
      },
      tx: 'Dias depois, ele põe o pote na sua mão. Você tá no telefone.',
      t: 'O que você faz?',
      l: [
        {
          id: 'abrir',
          t: 'Abro na mesma hora, sem sair do telefone.',
          boa: 1,
          h: 'Ele juntou uma coisa com a outra',
          p: 'Entregou, e a ajuda veio. É isso que faz ele usar o pedido de novo.',
          scene: {
            src: 'leo/passo-3-a',
            alt: 'O pote aberto e o Léo contente',
          },
        },
        {
          id: 'esperar',
          t: '“Só um minutinho, já abro.”',
          h: 'No começo, um minuto é muito',
          p: 'Ele pediu, e nada aconteceu. Com o pedido ainda novo, responda na hora. A espera se treina em separado.',
          scene: {
            src: 'leo/passo-1',
            alt: 'O Léo joga o pote de novo',
          },
        },
        {
          id: 'exigir',
          t: '“Como é que se fala?”',
          h: 'Ele já tinha falado, com a mão',
          p: 'Pedir mais uma coisa agora ensina que o gesto não vale. Atenda e diga você: “Ajuda! Eu ajudo.”',
          scene: {
            src: 'leo/passo-3-c',
            alt: 'O Léo triste, com o pote no chão',
            speech: 'Como se fala?',
          },
        },
      ],
    },
    {
      scene: {
        src: 'bia/passo-1',
        alt: 'A Bia e a folha de lição rasgada',
      },
      tx: 'A Bia fez duas folhas de lição. Na terceira, que ela sabia fazer, rasgou o papel. Ela fala muito bem, mas as palavras somem quando fica nervosa.',
      t: 'O que ela precisava dizer?',
      l: [
        {
          id: 'ajuda',
          t: 'Preciso de ajuda',
          h: 'Ela sabia fazer a conta',
          p: 'Ajuda serve quando tá difícil. Aqui já tinham sido duas folhas seguidas.',
        },
        {
          id: 'pausa',
          t: 'Preciso de uma pausa',
          boa: 1,
          h: 'Ela já tava cansada',
          p: 'A terceira folha foi a gota que faltava. Uma pausa, antes dela, mudava tudo.',
        },
        {
          id: 'nervoso',
          t: 'Estou nervoso',
          h: 'Ela ficou nervosa, sim',
          p: 'E o que ia ajudar com esse nervoso? Olhe quantas folhas ela já tinha feito.',
        },
        {
          id: 'vez',
          t: 'Posso esperar',
          h: 'Ela já tinha esperado demais',
          p: 'Esse serve quando a vez é de outra pessoa. A Bia precisava parar um pouco.',
        },
      ],
    },
    {
      scene: {
        src: 'bia/passo-2',
        alt: 'A Bia calma, com a folha na mesa',
      },
      tx: 'Num dia calmo, a Bia explica tudo direitinho. No nervoso, as palavras somem.',
      t: 'Que jeito de pedir você ensina?',
      l: [
        {
          id: 'cartao',
          t: 'Mostrar o cartão de pausa.',
          boa: 1,
          h: 'Esse sai, mesmo sem palavra',
          p: 'O cartão fica em cima da mesa, do lado da lição. É só empurrar na sua direção.',
          prova: [
            [1, 'Ela mostra, e você entende.'],
            [1, 'Não precisa falar nada.'],
          ],
          scene: {
            src: 'bia/passo-2-a',
            alt: 'A Bia mostra o cartão de pausa',
          },
        },
        {
          id: 'explicar',
          t: 'Explicar o que tá sentindo.',
          h: 'É comprido demais pra essa hora',
          p: 'Quem fala bem também pode precisar de um jeito mais curto.',
          prova: [
            [1, 'Ela explica direitinho.'],
            [0, 'As palavras somem bem nessa hora.'],
          ],
          scene: {
            src: 'bia/passo-2-b',
            alt: 'A Bia nervosa, sem achar as palavras',
            speech: '…',
          },
        },
        {
          id: 'levantar',
          t: 'Levantar a mão e esperar.',
          h: 'Depende de alguém estar olhando',
          p: 'É curto, e isso é bom. Mas, se você tá de costas, o pedido não chega.',
          prova: [
            [1, 'Você tá olhando e responde.'],
            [0, 'Se ninguém vê logo, ela desiste.'],
          ],
          scene: {
            src: 'bia/passo-2-c',
            alt: 'A Bia com a mão levantada, e ninguém vê',
          },
        },
      ],
    },
    {
      scene: {
        src: 'bia/passo-3',
        alt: 'A Bia grita pausa e joga o cartão',
        speech: 'PAUSA!',
      },
      tx: 'Na semana seguinte, ela grita “PAUSA!” e joga o cartão na mesa.',
      t: 'O que você faz?',
      l: [
        {
          id: 'exigir',
          t: '“Pede direito que eu dou.”',
          h: 'Ela já tinha pedido',
          p: 'No pior momento, ela usou o que aprendeu. O jeito bonito vem depois, com ela calma.',
          scene: {
            src: 'bia/passo-3-a',
            alt: 'A Bia rasga a folha',
          },
        },
        {
          id: 'aceitar',
          t: '“Pausa, tá bom.” E dou a pausa.',
          boa: 1,
          h: 'O pedido funcionou, mesmo gritado',
          p: 'Ela descobriu que o cartão funciona até no pior momento. Combine cinco minutos e volte pra lição com ela.',
          scene: {
            src: 'bia/passo-3-b',
            alt: 'A Bia se acalma, com você do lado',
            speech: 'Pausa, tá bom.',
          },
        },
        {
          id: 'terminar',
          t: '“Falta só essa folha. Termina e descansa.”',
          h: 'Falta pouco pra você, e muito pra ela',
          p: 'Se o pedido só vale às vezes, ela para de usar, e o papel rasgado volta. Cinco minutos agora, e a folha depois.',
          scene: {
            src: 'bia/passo-3-c',
            alt: 'A Bia com as mãos no rosto',
          },
        },
      ],
    },
    {
      scene: {
        src: 'tito/passo-1',
        alt: 'O Tito parado no museu barulhento, olhando pro chão',
      },
      tx: 'Museu cheio. O Tito para no meio da sala e olha pro chão. Você chama, e ele não responde. O aparelho que fala por ele tá na mochila.',
      t: 'O que você faz agora?',
      l: [
        {
          id: 'canto',
          t: '“Tô aqui.” E mostro um canto quieto.',
          boa: 1,
          h: 'Ele foi, no tempo dele',
          p: 'Você diminuiu o barulho e as palavras. Ficar parado e quieto também é uma crise, e ela passa melhor assim.',
          scene: {
            src: 'tito/passo-1-a',
            alt: 'O Tito sentado num banco, num canto quieto',
          },
        },
        {
          id: 'perguntar',
          t: '“O que foi? Tá passando mal? Fala comigo.”',
          h: 'Cada pergunta é mais uma coisa',
          p: 'Ele travou porque já tinha coisa demais. Na crise quieta, a gente pede menos.',
          scene: {
            src: 'tito/passo-1-b',
            alt: 'O Tito se encolhe com as perguntas',
            speech: 'O que foi?',
          },
        },
        {
          id: 'puxar',
          t: 'Puxo pelo braço, pra sair logo dali.',
          h: 'O toque de surpresa assusta',
          p: 'Sair é uma boa ideia. Mostre o caminho e espere ele vir. Puxar, só se tiver perigo.',
          scene: {
            src: 'tito/passo-1-c',
            alt: 'O Tito se assusta com a mão no braço',
          },
        },
      ],
    },
    {
      scene: {
        src: 'tito/passo-2',
        alt: 'O Tito em casa, com o aparelho de falar',
      },
      tx: 'Mais tarde, em casa, ele aponta no aparelho: “muito barulho”.',
      t: 'O que ele precisava dizer lá no museu?',
      l: [
        {
          id: 'ajuda',
          t: 'Preciso de ajuda',
          h: 'Ajuda com o quê?',
          p: 'Podia ser, mas quem ouve não ia saber o que fazer. Tem um pedido que conta o que tava acontecendo com ele.',
        },
        {
          id: 'pausa',
          t: 'Preciso de uma pausa',
          h: 'Esse também servia',
          p: 'Uma pausa do museu ajudava. Mas ela não conta que já tava apertando por dentro, e isso ele quis contar hoje.',
        },
        {
          id: 'nervoso',
          t: 'Estou nervoso',
          boa: 1,
          h: 'Tava apertando por dentro',
          p: 'Por fora, ele só ficou quieto. Com esse pedido, você sabe antes de ele travar.',
        },
        {
          id: 'vez',
          t: 'Posso esperar',
          h: 'Ele já tinha esperado muito',
          p: 'Esse serve quando a vez é de outra pessoa. Ali, o barulho não ia passar.',
        },
      ],
    },
    {
      scene: {
        src: 'tito/passo-3',
        alt: 'O Tito usa o aparelho, contente',
      },
      tx: 'O Tito já usa o aparelho todo dia, em casa e na escola.',
      t: 'Que jeito de pedir você ensina?',
      l: [
        {
          id: 'gesto',
          t: 'Um sinal com a mão, pra não depender do aparelho.',
          h: 'É começar do zero',
          p: 'Pode ser uma ajuda a mais, com calma. Mas ele já tem um jeito que funciona. Comece por ele.',
          prova: [
            [1, 'Ele imita o sinal com você.'],
            [0, 'É novo, e ele não lembra.'],
          ],
          scene: {
            src: 'tito/passo-3-a',
            alt: 'O Tito em dúvida, tentando lembrar do sinal',
          },
        },
        {
          id: 'falar',
          t: 'Falar com a voz, pra ir treinando.',
          h: 'A hora difícil não é hora de treino',
          p: 'O aparelho não atrapalha a fala. Ela continua sendo trabalhada em outro momento.',
          prova: [
            [1, 'Ele até tenta.'],
            [0, 'No barulho, não sai nada.'],
          ],
          scene: {
            src: 'tito/passo-3-b',
            alt: 'O Tito calado, no museu barulhento',
            speech: '…',
          },
        },
        {
          id: 'aparelho',
          t: 'Um botão “tô nervoso”, com o aparelho sempre com ele.',
          boa: 1,
          h: 'É o jeito dele, e agora tá na mão',
          p: 'Combine o botão novo com a fono. E tire o aparelho da mochila, porque na hora ninguém procura.',
          prova: [
            [1, 'Ele acha o botão rapidinho.'],
            [1, 'É um toque só, e tá na mão.'],
          ],
          scene: {
            src: 'tito/passo-3-c',
            alt: 'O Tito no museu, com o aparelho na mão',
          },
        },
      ],
    },
  ],
} as const
