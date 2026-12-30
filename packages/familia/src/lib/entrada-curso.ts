import { standaloneFamilyCourse } from '@sistemazero/core/course/family-standalone-courses'

// As chaves preservam links já enviados. Os títulos identificam a formação, inclusive quando há mais de uma por instrutora.
export const titulosCurtos = {
  vivi: 'Frustrações e crises no autismo',
  helena: 'Transformando o vilão em aliado',
} as const

const cursos = {
  'transformando-o-vilao-em-aliado': {
    name: 'Helena',
    ideia: 'helena',
    temas:
      'jogos videogame telas tecnologia limites combinados criação programação blocos criatividade raciocínio',
    chamada:
      'Seu filho pede “só mais uma fase”? Veja como aproveitar o interesse pelos jogos para explorar estratégias e inventar um jogo juntos.',
    question: 'Quando seu filho pede “só mais uma fase”, o que ele ainda está tentando fazer?',
    cover: '/entrada/40a17f65ba556395.svg',
    picture: '/entrada/71001c507c76fc2c.svg',
    intro: 'Descubra o que prende a atenção do seu filho no jogo.',
    title: 'O que cabe em “só mais uma fase”?',
    context:
      'Você e seu filho combinaram um horário para parar. Perto do fim, ele pede mais uma fase. O que você imagina que ele ainda quer fazer? Escolha uma possibilidade. Você pode experimentar as outras também.',
    choices: [
      [
        'Ele quer descobrir o caminho.',
        'Quando ele terminar, peça que mostre por onde tentou ir primeiro. “O que fez você mudar de caminho?” abre uma conversa sobre as pistas que ele percebeu.',
      ],
      [
        'Ele quer tentar de outro jeito.',
        'Experimente perguntar “O que você mudou dessa vez?”. Comparar duas tentativas pode revelar como ele testa uma ideia.',
      ],
      [
        'Ainda não sei o que o prende.',
        'Na próxima vez, peça que mostre a parte de que mais gosta. Deixe que ele explique antes de sugerir outra maneira de jogar.',
      ],
    ],
    take: 'Dá para manter o horário combinado e, depois, conversar sobre a estratégia que ele estava tentando. A conversa pode continuar com a tela desligada.',
    summaries: {
      'O vilão que não dá para tirar':
        'Pense numa atividade que seu filho adora fazer na tela e guarde essa cena. Você vai revisitá-la no fim do curso, com uma ideia para experimentar dentro do tempo que já combinaram.',
      'Assistir, jogar ou criar':
        'Montar um brinquedo seguindo o manual ou inventar uma construção com as peças disponíveis? A Helena usa esse exemplo para mostrar como as decisões mudam quando a criança cria as próprias regras.',
      'De onde veio essa ideia e por onde começar':
        'Conheça a história do André e veja seis maneiras de encontrar um ponto de partida. O fascínio por dinossauros pode virar o tema de uma fase. O gosto por sequências pode virar a regra do jogo.',
      'Programar não é um bicho de sete cabeças':
        'Uma porta que só abre com a chave e uma bolinha que precisa alcançar a estrela ajudam a entender a lógica dos blocos. Você aprende a olhar o resultado de cada comando e a descobrir em que passo a rota mudou.',
      'Será que meu filho consegue?':
        'Quanto ajudar quando seu filho diz que está difícil? Acompanhe a experiência da Isabela e veja quando demonstrar, fazer junto ou esperar. Descubra também como uma conta ganha sentido quando serve para chegar à estrela.',
      'Como nasce um jogo':
        'No esconde-esconde da Helena, a moita desaparece, o bichinho aparece e o placar continua no zero. Veja por que contar o ponto exige outra regra e como essa descoberta pode virar assunto em casa.',
      'Um plano para criar juntos':
        'Retome a cena da primeira aula. Combinem o tempo, escolham uma ideia e testem duas versões no papel ou na ferramenta que preferirem. Se usarem o Kids, a Helena também mostra como cuidar das permissões e da privacidade.',
    },
  },
  'como-ajudar-seu-filho-autista-nas-frustracoes': {
    name: 'Vivi',
    ideia: 'vivi',
    temas: 'autismo TEA frustração crise choro transições rotina',
    chamada:
      'A brincadeira acabou e veio o choro. Aprenda a reconhecer sinais de frustração, preparar mudanças de rotina e acolher a criança durante uma crise.',
    question:
      'Na hora de guardar o carrinho, Dedé chora. Volte um instante. O que aconteceu logo antes?',
    cover: '/entrada/eb50eae10652a681.svg',
    picture: '/entrada/2afe5a1e78386536.svg',
    intro: 'Observe o que acontece antes do choro.',
    title: 'Volte um instante antes do choro.',
    context:
      'É hora de guardar o carrinho. Dedé começa a chorar. Imagine que você estava ali. Qual destas cenas poderia ter acontecido um instante antes? Escolha uma possibilidade. Você pode experimentar as outras também.',
    choices: [
      [
        'Ele olhou para a porta.',
        'O olhar é uma pista. O que mudou no ambiente naquele instante? Havia um barulho novo ou alguém acabou de entrar?',
      ],
      [
        'Ele segurou o carrinho com força.',
        'Observe o que veio antes desse gesto. Alguém avisou que a brincadeira ia acabar? Ele teve tempo de entender o que viria depois?',
      ],
      [
        'Eu só percebi quando ele chorou.',
        'Tudo bem começar pelo que você lembra. Na próxima vez, tente reparar no que aconteceu logo antes da mudança. Uma observação de cada vez.',
      ],
    ],
    take: 'Um gesto, sozinho, não explica uma crise. Observar o que veio antes pode ajudar a entender de que apoio a criança precisa.',
    summaries: {
      'Crise não é desobediência, é comunicação':
        'Um olhar, um gesto ou uma tentativa de sair da sala podem comunicar uma dificuldade. A Vivi mostra como observar esses sinais mesmo quando faltam palavras.',
      'De onde vem a frustração':
        'Para parar de brincar, seu filho precisa entender o que vem depois e talvez pedir mais tempo. A Vivi explica como o barulho, a surpresa e a dificuldade de se comunicar podem se somar nesse momento.',
      'Antes da crise: de pais reativos a pais estrategistas':
        'Aprenda a antecipar uma mudança, a praticar pequenas esperas durante uma brincadeira e a encontrar com a equipe formas de ajudar seu filho a pedir o que precisa.',
      'Durante a crise: a intervenção inteligente':
        'Por que tantas explicações podem sobrecarregar ainda mais? Conheça cuidados com o espaço e o tom de voz, e entenda por que vale deixar os combinados para depois.',
      'Depois da crise: onde a magia acontece':
        'Veja como acolher o sentimento, retomar um pedido de ajuda e registrar o que aconteceu. Com o tempo, essas observações podem revelar padrões para discutir com a família, a escola e a equipe.',
    },
  },
} as const
export function entradaCurso(slug: string) {
  return Object.hasOwn(cursos, slug) ? cursos[slug as keyof typeof cursos] : null
}
export function cursoDeRetorno(next: string | null) {
  return Object.keys(cursos).find(
    (slug) => next === `/cursos/${slug}` || next === `/cursos/${slug}/comecar`,
  )
}

/** Só os dados públicos da capa. A permissão para estudar continua na página do curso. */
export function boasVindasCurso(next: string | null) {
  const slug = cursoDeRetorno(next)
  if (!slug) return null
  const curso = entradaCurso(slug)
  const oferta = standaloneFamilyCourse(slug)
  return curso && oferta ? { nome: curso.name, capa: curso.cover, titulo: oferta.title } : null
}
