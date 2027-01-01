export const situations = [
  {
    label: 'Esquece uma parte do que combinou',
    skill: 'memoria',
    name: 'Memória',
    desc: 'Guardar um pedido enquanto faz outra coisa dá trabalho. Num jogo, ele treina isso sem perceber.',
    texts: [
      'Jogar de novo, com uma coisa a mais pra lembrar em cada rodada.',
      'Guardar uma informação e usar logo depois.',
      'Quando a professora pede três coisas de uma vez.',
    ],
  },
  {
    label: 'Se distrai e eu preciso repetir',
    skill: 'atencao',
    name: 'Atenção',
    desc: 'Com tanta coisa em volta, achar o que importa também se aprende.',
    texts: [
      'Parar a cena e procurar um detalhe com calma.',
      'Achar o que importa no meio de muita coisa.',
      'Na hora de ler a pergunta da prova até o fim.',
    ],
  },
  {
    label: 'Age antes de ouvir até o fim',
    skill: 'freio',
    name: 'Controle do impulso',
    desc: 'A vontade chega antes do freio. Num jogo, ele vê na hora a diferença entre esperar e correr.',
    texts: [
      'Ver na hora o que acontece quando ele espera.',
      'Esperar um instante antes de agir.',
      'Quando o colega ainda tá falando e ele já sabe a resposta.',
    ],
  },
  {
    label: 'Desiste quando algo dá errado',
    skill: 'persistir',
    name: 'Persistência',
    desc: 'Fica mais fácil continuar quando ele sabe o que mudar. Na tela, ele tenta, vê o que aconteceu e muda uma coisa.',
    texts: [
      'Começar de novo na hora, sem perder tudo.',
      'Tentar de novo mudando alguma coisa.',
      'Quando a conta não sai de primeira.',
    ],
  },
  {
    label: 'Se perde na ordem das coisas',
    skill: 'planejar',
    name: 'Planejamento',
    desc: 'O que falta é treino pra escolher por onde começar, e a tela pode ajudar.',
    texts: [
      'Montar, testar e mudar a ordem.',
      'Pensar no que vem primeiro e no que vem depois.',
      'No trabalho com várias etapas.',
    ],
  },
  {
    label: 'Se irrita quando muda o plano',
    skill: 'mudar',
    name: 'Flexibilidade',
    desc: 'Mudar de plano no meio do caminho é difícil até pra gente. Num jogo, o caminho muda toda hora, e ele pode treinar.',
    texts: [
      'Testar outro caminho sem perder o que já fez.',
      'Mudar de ideia quando a situação muda.',
      'Quando o combinado muda de última hora.',
    ],
  },
  {
    label: 'Tem uma ideia e se enrola pra contar',
    skill: 'explicar',
    name: 'Explicar como pensou',
    desc: '{nome} tem a ideia. O que falta é treino pra contar na ordem, e a tela pode ajudar.',
    texts: [
      'Voltar o vídeo no ponto certo e apontar enquanto fala.',
      'Colocar as ideias em ordem.',
      'Na prova, quando a professora pede pra explicar a resposta.',
    ],
  },
  {
    label: 'Me chama antes de tentar resolver',
    skill: 'pensar',
    name: 'Raciocínio',
    desc: 'Chamar você é o caminho mais rápido. Com um desafio do tamanho dele, ele descobre o que já consegue sozinho.',
    texts: [
      'Testar uma ideia e ver na hora o que aconteceu, sem precisar perguntar.',
      'Testar uma ideia e descobrir a resposta.',
      'Na lição de casa, pra começar antes de pedir ajuda.',
    ],
  },
  {
    label: 'Acredita em tudo o que aparece na internet',
    skill: 'pensar',
    name: 'Raciocínio',
    desc: 'Conferir também se aprende. E dá pra treinar na própria tela, com uma coisa que ele adora.',
    texts: [
      'Abrir duas respostas e comparar uma com a outra.',
      'Comparar e conferir antes de acreditar.',
      'Quando chega uma notícia estranha no grupo.',
    ],
  },
  {
    label: 'Fica muito bravo quando perde',
    skill: 'sentir',
    name: 'Lidar com o que sente',
    desc: 'Ficar bravo quando perde acontece com todo mundo. O treino é o que ele faz depois.',
    texts: [
      'Respirar e começar outra partida na hora, sem bronca.',
      'Dar nome pro que sente e escolher o que fazer.',
      'Quando não sabe uma questão e ainda tem a prova inteira pela frente.',
    ],
  },
] as const

export function selectedSkills(ids: number[]) {
  return [...new Set(ids.flatMap((i) => situations[i]?.skill ?? []))]
}
