"""Diálogos fictícios. Na primeira aula, as escolhas do adulto são lembranças, sem resposta certa."""
CASOS = {
    1: {
      "hoje": ["Ver vídeos curtos", "Ver desenhos ou séries", "Jogar", "Ver alguém jogar", "Outra coisa que ele adora"],
      "preocupacao": ["É difícil desligar", "Qualquer tempinho vira tempo de tela", "Está faltando tempo pra outras coisas", "Queria ter mais opções pra oferecer", "Minha preocupação é outra"]
    },
    3: {
      "label": "Qual cena parece com a sua?",
      "ask": "Escolha o que você diria e veja uma resposta possível.",
      "cases": [
        [
          "5 a 7 anos",
          "Sua filha desenhou uma casa de cabeça pra baixo. Ela te entrega a folha.",
          [
            [
              "Opa, tá de ponta-cabeça. Deixa eu virar pra você.",
              "“Não, é a casa do morcego!”",
              "Você já ia virar a folha. E agora?",
              [
                [
                  "Ah, é por isso! Por onde ele entra?",
                  "Você devolveu a folha e deixou ela contar o resto. Espere pra ver onde ela aponta."
                ],
                [
                  "Ah, entendi. Me dá o lápis que eu faço o morcego.",
                  "Talvez ela já tenha um plano pro morcego. Que tal perguntar “você já sabe onde ele vai dormir?”"
                ]
              ]
            ],
            [
              "Essa casa é de quem?",
              "“Adivinha! Ele dorme assim, ó.” Ela vira a cabeça de lado.",
              "O que você faz com a pista?",
              [
                [
                  "Ah, já sei! É um morcego?",
                  "Agora ela pode confirmar, dar outra pista ou inventar mais um bicho."
                ],
                [
                  "Mas a porta não tinha que ficar embaixo?",
                  "E se a porta estiver no lugar certo pra quem mora ali? “Me mostra como ele entra?” pode render outra pista."
                ]
              ]
            ]
          ]
        ],
        [
          "8 a 10 anos",
          "“Pai, vem ver a fase que eu fiz!” Faltam dois minutos pra sua reunião.",
          [
            [
              "Tenho dois minutinhos. Dá pra ver agora?",
              "“Ah, pai, só pra chegar no castelo já demora mais que isso.”",
              "E agora?",
              [
                [
                  "Depois do jantar eu sento aqui com você. Pode ser?",
                  "Se prometeu, lembre de voltar. “Cadê aquele castelo que você ia me mostrar?” já é um bom começo."
                ],
                [
                  "Então corre, vai, que eu já vou entrar na reunião.",
                  "Ele queria te mostrar o caminho. Veja se dá pra combinar outra hora e assistir sem pressa."
                ]
              ]
            ],
            [
              "Você fez sozinho ou pegou pronto?",
              "“Ah, deixa pra lá.”",
              "Ele já tá fechando o jogo. Como você continua?",
              [
                [
                  "Peraí, eu nem vi ainda. Ainda quer me mostrar?",
                  "Se ele não quiser mais, respeite. Você pode voltar ao assunto mais tarde."
                ],
                [
                  "Ué, eu só perguntei. Fez ou não fez?",
                  "Ele te chamou pra mostrar a fase. Talvez a pergunta sobre quem fez possa esperar."
                ]
              ]
            ]
          ]
        ],
        [
          "11 a 13 anos",
          "Seu filho tá numa chamada com os amigos. Quando você chega, ele vira a tela.",
          [
            [
              "Quem tá aí? Deixa eu dar um oi!",
              "“Mãe, agora não, por favor.”",
              "Ele voltou a olhar pra tela. E você?",
              [
                [
                  "Tá bom, já tô saindo.",
                  "Dá pra encerrar por aqui. Ele pode querer te mostrar o jogo em outro momento."
                ],
                [
                  "Ai, filho, é só um oi!",
                  "Pra você é rapidinho. Pra ele, a conversa com os amigos foi interrompida. Dá pra sair e conversar depois."
                ]
              ]
            ],
            [
              "Quando vocês acabarem, me ensina aquele lance?",
              "“Hoje eu só quero jogar com o pessoal.”",
              "Ele recusou o convite. E agora?",
              [
                [
                  "Beleza. Tô lá na sala.",
                  "Você aceitou a resposta. Se precisar lembrar a hora de sair, esse combinado continua valendo."
                ],
                [
                  "Então grava um pedacinho pra eu ver depois.",
                  "Agora ele tem outra tarefa e pode gravar os amigos sem querer. O convite pode terminar no primeiro “hoje não”."
                ]
              ]
            ]
          ]
        ]
      ]
    },
    5: {
      "label": "O que aconteceu?",
      "ask": "Tente responder como você responderia em casa.",
      "cases": [
        [
          "Travou",
          "O robô bateu duas vezes na caixa. Ela empurra a folha. “Faz pra mim? Eu já tentei!”",
          [
            [
              "Dá aqui que eu faço rapidinho.",
              "“Então faz o resto também?”",
              "O robô pode até chegar, mas o controle ficou na sua mão. Mostre só uma curva em outra folha e veja se ela quer tentar no caminho dela."
            ],
            [
              "Me mostra até onde foi do jeito que você queria?",
              "“Até aqui. Eu já mudei essa seta e ele continua batendo.”",
              "Ela mostra a última casa antes da batida. O que você fala?",
              [
                [
                  "Quer ver como eu fiz a curva no meu?",
                  "Se ela quiser, mostre um passo no seu caminho. Depois pergunte “e aí no seu, dá pra fazer assim?”"
                ],
                [
                  "Ah, já vi! É só ir pra cima.",
                  "Às vezes a resposta escapa antes mesmo de ela terminar de falar. Deixe ela testar e escolher o próximo passo."
                ]
              ]
            ]
          ]
        ],
        [
          "Comparação",
          "“Meu irmão já acabou e eu ainda tô aqui. Sou muito ruim nisso.”",
          [
            [
              "Que isso, filho, você é superinteligente!",
              "“Então por que eu nunca termino primeiro?”",
              "Ele ainda tá chateado. Tente começar por aí. “Você queria ter acabado também, né?”"
            ],
            [
              "Poxa, você queria ter acabado junto com ele, né?",
              "“É. E ele fica vindo aqui ver se eu já terminei.”",
              "Como você continua?",
              [
                [
                  "Deixa que eu falo com ele. Quer que eu fique aqui um pouco?",
                  "Você pode cuidar da interrupção. Se ele quiser, comparem o desenho de hoje com o de ontem."
                ],
                [
                  "Vou chamar seu irmão pra te ensinar.",
                  "Pode ser uma boa ajuda em outro momento. Agora ele acabou de contar que as visitas do irmão estão incomodando."
                ]
              ]
            ]
          ]
        ],
        [
          "Chega por hoje",
          "Deu a hora de parar. Falta uma etapa. Seu filho já começou a guardar as coisas.",
          [
            [
              "Quer marcar onde parou pra gente não esquecer?",
              "“Tá. Me passa o lápis?”",
              "Uma seta basta. Se amanhã ele quiser continuar, já sabe de onde partir."
            ],
            [
              "Ah, só falta essa parte! Vamos acabar logo?",
              "“Mas você falou que era pra parar!”",
              "Dessa vez foi você que pediu mais uma. Dá pra voltar atrás. “É mesmo. Vamos guardar.”"
            ]
          ]
        ]
      ]
    },
    7: [
      [
        "Quando vocês têm um tempinho juntos?",
        [
          "Depois do lanche",
          "Quando a gente chegar em casa",
          "No sábado"
        ]
      ],
      [
        "O que você quer chamar seu filho pra fazer?",
        [
          "vamos ver se eu consigo levar o robô até o copo?",
          "vamos jogar aquele jogo do farol?",
          "vamos mudar o final daquela história que você me contou?",
          "vamos inventar uma pista com um atalho?",
          "quer fazer um vídeo em que o gato de brinquedo some?",
          "quer me mostrar o que você desenhou?"
        ]
      ],
      [
        "Como você quer entrar na brincadeira?",
        [
          "Você me mostra primeiro. Depois eu tento.",
          "Se eu tiver uma ideia, te pergunto antes se você quer ouvir.",
          "Eu fico aqui com você. Se quiser uma mão, me chama."
        ]
      ],
      [
        "Quando vocês vão parar?",
        [
          "Quando eu chamar pro banho, a gente guarda, tá?",
          "Vou pôr cinco minutos aqui no celular. Quando tocar, a gente para.",
          "Quando der a hora de sair, eu te aviso. A gente marca onde parou."
        ]
      ],
      [
        "Depois, o que você quer perguntar?",
        [
          "Quer brincar de novo outro dia?",
          "Da próxima vez, o que você faria diferente?"
        ]
      ]
    ],
}

CASOS[3]["cases"].append([
  "14 a 17 anos",
  "“Mãe, dá uma olhada nessa abertura que eu fiz pro trabalho? Só não mexe em nada ainda.”",
  [
    [
      "Claro. Quer que eu repare em alguma coisa?",
      "“Vê se dá pra entender o assunto sem eu explicar.”",
      "Você terminou de assistir. O que diria?",
      [
        [
          "Eu entendi que é sobre o bairro. Era isso?",
          "Ele pode comparar o que você entendeu com a ideia que queria passar. A edição continua com ele."
        ],
        [
          "Já sei, põe o título maior.",
          "Pode ser uma boa ideia. Ele pediu primeiro pra saber o que você entendeu."
        ]
      ]
    ],
    [
      "Me dá aqui que eu já arrumo.",
      "“Ah, deixa. Eu vejo com o pessoal.”",
      "Como você retomaria a conversa?",
      [
        [
          "Foi mal, você pediu só pra eu olhar. Se ainda quiser, tô aqui.",
          "Ele escolhe se mostra agora, depois ou se prefere falar com a turma."
        ],
        [
          "Mas é rapidinho!",
          "Ele pediu pra você só olhar. Dá pra retomar com “Tá bom. Quer que eu repare em alguma coisa?”"
        ]
      ]
    ]
  ]
])

CASOS[5]["cases"].append([
  "Largou o lápis",
  "Há seis setas na mesa. Sua filha olha pro mapa e larga o lápis. “Não sei nem por onde começar.”",
  [
    [
      "Vamos escolher só a primeira?",
      "“Essa aqui?” Ela aponta pra uma seta que leva à caixa.",
      "O que você faz antes de trocar a seta?",
      [
        [
          "Vamos ver aonde ela leva?",
          "Se ela topar, movam a peça. Deixe que ela escolha a próxima tentativa."
        ],
        [
          "Não, pega a outra.",
          "Você poupou uma batida, mas escolheu por ela. Pode devolver a vez na próxima casa."
        ]
      ]
    ],
    [
      "Quer deixar pra outra hora?",
      "“Quero. Mas não desmancha, tá?”",
      "A mesa precisa ficar livre pro jantar.",
      [
        [
          "Bora marcar no papel onde ele tá?",
          "Ela pode voltar ao mesmo ponto. Se estiver cansada, você pode fazer a marca."
        ],
        [
          "Só mais uma, vai.",
          "Você perguntou se ela queria parar. Vale respeitar a resposta e guardar o jogo."
        ]
      ]
    ]
  ]
])

# Acrescentar ao fim conserva os índices salvos pelas famílias. A nova situação abre a aula.
CASOS[3]['inicial']=len(CASOS[3]['cases'])
CASOS[3]['cases'].append([
  "Um assunto em comum",
  "Ontem seu filho falou que o Léo não estava mais jogando com ele. Hoje, na hora do lanche, ele conta “Pai, o Léo guardou um lugar pra mim no time!”",
  [
    ["Ah, vocês voltaram a jogar juntos?",
     "“É. A gente tinha brigado. Achei que ele nem ia me chamar.”",
     "Ele fica quietinho. E você?",
     [
       ["Que bom que ele lembrou de você, filho.",
        "“Ele até me esperou sair da aula!” Você lembrou do amigo e ouviu o que importava naquele dia. Se a conversa parar aqui, tudo bem."],
       ["Mas quem começou a briga?",
        "“Ah, pai, já passou.” Ele queria dividir a alegria de voltar pro time. Dá pra retomar com “Você ficou feliz de ele ter te chamado, né?”."]
     ]],
    ["E aí, ganharam?",
     "“A gente perdeu feio! Mas o Léo me chamou de novo pra amanhã.”",
     "Ele voltou a falar do amigo. E agora?",
     [
       ["Ah, o Léo de quem você me falou ontem?",
        "“Ele mesmo! A gente fez as pazes.” Você não precisou conhecer o jogo pra acompanhar a história. Amanhã, dá pra perguntar “E aí, deu pra jogar com o Léo?”"],
       ["Então amanhã vocês treinam mais.",
        "“Pai, eu só tava com saudade de jogar com ele.” Você pode dizer “Agora entendi. Que bom que vocês voltaram a jogar juntos!” e deixar ele continuar se quiser."]
     ]],
    ["Peraí, deixa eu fechar a torneira pra te ouvir.",
     "Quando você se vira, ele já tá saindo. “Depois eu conto, tá?”",
     "Mais tarde vocês se encontram. Como retomar?",
     [
       ["E o Léo, filho? O que você ia me contar?",
        "“Ele me chamou pro time!” Dê espaço pra ele contar. Se a resposta for curta, vale só comemorar junto."],
       ["Pode ir falando que eu tô ouvindo.",
        "Dessa vez foi ele que precisou sair. Quando ele voltar, dá pra dizer “Fiquei curioso pra saber do Léo”."]
     ]]
  ]
])
CASOS[7][1][1].append("você me conta como foi jogar com o pessoal hoje?")
