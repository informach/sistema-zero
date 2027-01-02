export const luna = {
  nome: 'O que veio antes?',
  sub: 'A Luna empurra o prato em três dias. Descubra o que pesou em cada um.',
  pra: 'Treinar o olhar pro que aconteceu antes, em vez de ficar só na reação.',
  abre: 'A Luna tem seis anos e fala poucas palavras. Ela empurrou o prato e chorou. Parece birra? Volte a cena, igual a uma câmera.',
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
    guardaSo: 'Guardar',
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
  questions: [
    {
      dia: 'Segunda',
      cena: 'Segunda, no jantar, a Luna empurrou o prato.',
      reaction: {
        src: 'luna/segunda-ela-fez',
        alt: 'A Luna empurra o prato',
      },
      before: [
        {
          tx: 'A televisão tá ligada, baixinho.',
          scene: {
            src: 'luna/segunda-antes-1',
            alt: 'A Luna na mesa, com a televisão ligada',
          },
        },
        {
          tx: 'O feijão veio por cima do arroz.',
          scene: {
            src: 'luna/segunda-antes-2',
            alt: 'O prato da Luna com o feijão por cima do arroz',
          },
        },
        {
          tx: 'O pai senta do lado dela.',
          scene: {
            src: 'luna/segunda-antes-3',
            alt: 'O pai senta do lado da Luna',
          },
        },
      ],
      scene: {
        src: 'luna/segunda-depois',
        alt: 'A Luna come, com o arroz e o feijão separados',
      },
      tx: 'O pai serve de novo, com tudo separado, e ela come.',
      t: 'Qual pista você investiga?',
      l: [
        {
          id: 'tv',
          t: 'A televisão ligada',
          h: 'Essa pista ficou mais fraca',
          p: 'A televisão continuou ligada, e a Luna comeu. O que mudou foi outra coisa. Repare no prato.',
        },
        {
          id: 'pai',
          t: 'O pai do lado dela',
          h: 'Essa pista ficou mais fraca',
          p: 'O pai continuou ali, e a Luna comeu tranquila. O que mudou foi outra coisa. Repare no prato.',
        },
        {
          id: 'mistura',
          t: 'O feijão por cima do arroz',
          boa: 1,
          h: 'Essa pista ficou mais forte',
          p: 'Com tudo separado, ela comeu, mesmo com a televisão ligada e o pai do lado. O que pesou pode ter sido a comida misturada.',
          faz: 'Servir separado. E, quando a comida vier diferente, mostrar pra ela antes.',
        },
      ],
    },
    {
      dia: 'Quarta',
      cena: 'Quarta, no almoço, a Luna empurrou o prato outra vez.',
      reaction: {
        src: 'luna/quarta-ela-fez',
        alt: 'A Luna empurra o prato',
      },
      before: [
        {
          tx: 'O copo de hoje é o verde.',
          scene: {
            src: 'luna/quarta-antes-1',
            alt: 'A Luna com um copo verde na mesa',
          },
        },
        {
          tx: 'O pai liga o liquidificador.',
          scene: {
            src: 'luna/quarta-antes-2',
            alt: 'O liquidificador ligado, perto da Luna',
          },
        },
        {
          tx: 'Ele chama: “Come, filha!”',
          scene: {
            src: 'luna/quarta-antes-3',
            alt: 'O pai chama, e a Luna tá com as mãos no rosto',
            speech: 'Come, filha!',
          },
        },
      ],
      scene: {
        src: 'luna/quarta-depois',
        alt: 'O liquidificador desligado, e a Luna calma',
      },
      tx: 'O pai desliga. Ela volta a comer, com o mesmo copo.',
      t: 'Qual pista você investiga?',
      l: [
        {
          id: 'copo',
          t: 'O copo verde',
          h: 'Essa pista ficou mais fraca',
          p: 'O copo continuou o verde, e a Luna voltou a comer. Alguma outra coisa mudou. Repare no que parou.',
        },
        {
          id: 'motor',
          t: 'O liquidificador',
          boa: 1,
          h: 'Essa pista ficou mais forte',
          p: 'O barulho parou, e ela voltou a comer a mesma comida, com o mesmo copo.',
          faz: 'Bater o suco antes de chamar a Luna pra mesa.',
        },
        {
          id: 'voz',
          t: 'O pai chamando',
          h: 'Pode ter pesado um pouco',
          p: 'Uma voz a mais, no meio do barulho, incomoda também. Mas ela só voltou a comer quando uma coisa parou. Repare em qual.',
        },
      ],
    },
    {
      dia: 'Sábado',
      cena: 'Sábado, sem barulho e com a comida de sempre, ela empurrou o prato.',
      reaction: {
        src: 'luna/sabado-ela-fez',
        alt: 'A Luna empurra o prato',
      },
      before: [
        {
          tx: 'O prato é o de sempre, tudo separado.',
          scene: {
            src: 'luna/sabado-antes-1',
            alt: 'A Luna com o prato de sempre',
          },
        },
        {
          tx: 'Ela morde, para e põe a mão no rosto.',
          scene: {
            src: 'luna/sabado-antes-2',
            alt: 'A Luna com a mão na bochecha',
          },
        },
        {
          tx: 'Alguém toca a campainha.',
          scene: {
            src: 'luna/sabado-antes-3',
            alt: 'A campainha toca, e a Luna continua com a mão na bochecha',
          },
        },
      ],
      scene: {
        src: 'luna/sabado-depois',
        alt: 'A Luna come iogurte, com a mão na bochecha',
      },
      tx: 'Ela aceita o iogurte e come devagar, de um lado só.',
      t: 'Qual pista você investiga?',
      l: [
        {
          id: 'rosto',
          t: 'A mão no rosto',
          boa: 1,
          h: 'Essa pista ficou mais forte',
          p: 'Ela come o que é mole, e de um lado só. Pode ser dor de dente. A Luna não tem como contar, mas mostrou.',
          faz: 'Olhar a boca dela com calma e levar ao dentista. Quando parece dor, o corpo vem primeiro.',
        },
        {
          id: 'prato',
          t: 'O prato de sempre',
          h: 'Essa pista ficou mais fraca',
          p: 'Essa comida ela conhece e gosta. E repare que o iogurte, que é molinho, ela aceitou.',
        },
        {
          id: 'campainha',
          t: 'A campainha',
          h: 'Essa pista ficou mais fraca',
          p: 'A campainha parou, e ela continuou com a mão no rosto. Volte e veja o que veio antes dela.',
        },
      ],
    },
  ],
} as const
