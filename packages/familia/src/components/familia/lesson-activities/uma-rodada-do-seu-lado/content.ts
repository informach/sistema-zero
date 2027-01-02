export const observations = [
  [
    'Antes da cesta',
    'Isso. Você nunca jogou e já viu onde ele perde. Pra dar uma pista, basta isso.',
  ],
  [
    'Dentro da cesta',
    'Se tivesse entrado, ele tinha comemorado. Veja a rodada de novo e siga a bola até o fim.',
  ],
  ['Depois da cesta', 'Ela caiu um pouco antes. Veja a rodada de novo, olhando só a bola.'],
] as const
export const phrases = [
  {
    phrase: 'No meio do arremesso: “Mais força! Mais! Agora!”',
    reaction: 'Peraí, eu não consigo!',
    line: 'A bola cai bem antes da cesta. "Ele tentou ouvir e jogar ao mesmo tempo."',
    parts: [
      { who: 'Você', weight: 3, text: 'disse o que fazer no meio da jogada' },
      { who: 'Dedé', weight: 1, text: 'tentou acompanhar' },
    ],
    independent: false,
  },
  {
    phrase: 'Quando a bola para: “Onde ela caiu dessa vez?”',
    reaction: 'Antes da cesta... Então eu vou puxar mais!',
    line: 'Rodadas 2 e 3, como no print 20',
    parts: [
      { who: 'Você', weight: 1, text: 'esperou a bola parar e perguntou onde ela caiu' },
      { who: 'Dedé', weight: 4, text: 'viu o que mudar, testou duas vezes e acertou' },
    ],
    independent: true,
  },
  {
    phrase: 'Quando a bola para: “Dá aqui que eu acerto pra você.”',
    reaction: 'Valeu! Ih... e a próxima fase?',
    line: 'A bola entra. "Entrou. Quem jogou foi você."',
    parts: [
      { who: 'Você', weight: 4, text: 'pegou o tablet e acertou' },
      { who: 'Dedé', weight: 1, text: 'ficou olhando' },
    ],
    independent: false,
  },
] as const
export const genres = [
  {
    label: 'Construção',
    answers: [
      'Que base segura a torre e que peça serve em cada lugar.',
      'A parede cai na frente dele. Aí ele troca a peça e monta de novo.',
      'Depende do jogo. Uns mostram um exemplo, e outros não ajudam em nada. Nesse caso, a pista é sua.',
    ],
    outcome: [
      'Testar uma base, ver se segura e montar outra.',
      'Planejamento. Pensa na base antes de subir a torre.',
      'Num trabalho com várias etapas, pra saber por onde começar.',
    ],
  },
  {
    label: 'Corrida ou esporte',
    answers: [
      'A hora de frear, de virar ou de soltar a bola.',
      'O carro sai da pista ou a bola vai pra fora. Aí ele muda a velocidade ou a força.',
      'Depende do jogo. Uns mostram setas no chão ou têm um treino, e outros não ajudam em nada. Nesse caso, a pista é sua.',
    ],
    outcome: [
      'Repetir a mesma jogada até entender o que mudar.',
      'Controle do impulso. Espera a hora em vez de apertar tudo.',
      'Na prova, pra ler a pergunta até o fim antes de responder.',
    ],
  },
  {
    label: 'Quebra-cabeça e lógica',
    answers: [
      'O que faz as peças combinarem e por onde vale a pena começar.',
      'A peça não encaixa ou o caminho trava. Aí ele volta uma jogada e testa outra ideia.',
      'Depende do jogo. Uns têm um botão de dica, e outros não ajudam em nada. Nesse caso, a pista é sua.',
    ],
    outcome: [
      'Voltar uma jogada e testar outra, sem começar do zero.',
      'Raciocínio. Testa uma ideia, vê o que aconteceu e pensa na próxima.',
      'Num problema de matemática que não sai de primeira.',
    ],
  },
  {
    label: 'Fases e aventura',
    answers: [
      'Pra onde ir, o que cada coisa faz e do que precisa desviar.',
      'Ele volta pro começo da fase. Aí tenta por outro lado.',
      'Depende do jogo. Uns deixam uma placa no caminho, e outros não ajudam em nada. Nesse caso, a pista é sua.',
    ],
    outcome: [
      'Começar a fase de novo quantas vezes precisar.',
      'Persistência. Tenta outra vez, mudando alguma coisa.',
      'Quando uma tarefa não dá certo de primeira e ele precisa continuar.',
    ],
  },
  {
    label: 'Partidas com outras pessoas',
    answers: [
      'O que o outro jogador vai fazer e como combinar com quem tá no time.',
      'O time se desencontra ou a partida acaba. Aí eles combinam de outro jeito.',
      'Depende do jogo. Nesses, a ajuda costuma vir dos outros jogadores. Por isso, saiba com quem ele fala.',
    ],
    outcome: [
      'Jogar com alguém que tá longe e combinar a próxima jogada.',
      'Flexibilidade. Muda o plano quando o outro faz uma coisa que ele não esperava.',
      'Num trabalho em grupo, quando as ideias são diferentes.',
    ],
  },
  {
    label: 'Ele não joga',
    answers: [
      'O que precisa fazer pra continuar. Serve até num aplicativo de desenho.',
      'Alguma coisa muda na tela. Aí ele vê o que aconteceu e tenta de outro jeito.',
      'Depende do aplicativo. Uns mostram um exemplo, e outros não ajudam em nada. Nesse caso, a pista é sua.',
    ],
    outcome: [
      'Testar, desfazer e tentar de outro jeito.',
      'Raciocínio. Testa uma ideia e muda o que não deu certo.',
      'Em qualquer tarefa que não sai de primeira.',
    ],
  },
] as const
