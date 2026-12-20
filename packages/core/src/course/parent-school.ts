/** Demonstrações públicas originais. Não incluem mídia, apostila nem progresso das aulas pagas. */
export const PARENT_SCHOOL = [
  {
    slug: 'transformando-o-vilao-em-aliado',
    path: 'vilao-em-aliado',
    title: 'Transformando o vilão em aliado',
    price: 47,
    intro: 'Como transformar parte do tempo de tela em uma experiência de criação em família.',
    topics: ['Assistir, jogar e criar', 'Os primeiros passos na programação', 'Como nasce um jogo'],
    sample: 'Da partida à criação',
    example:
      'Depois de uma partida, peça que seu filho escolha uma regra para mudar. Se o personagem pudesse pular duas vezes, o que ficaria mais fácil? Desenhem uma fase no papel e testem a ideia movendo uma moeda. Ao prever e testar o efeito da regra, a criança já está tomando decisões de quem cria jogos.',
  },
  {
    slug: 'pensar-tambem-se-treina',
    title: 'Pensar também se treina',
    price: 97,
    intro:
      'Aprenda a apoiar o planejamento, a atenção e a mudança de estratégia em situações reais, dos 5 aos 17 anos.',
    topics: [
      'O que a prática pode melhorar',
      'Memória de trabalho, controle e flexibilidade',
      'Um plano de prática para a semana',
    ],
    sample: 'Uma pista de cada vez',
    example:
      'Na hora de preparar a mochila, pergunte o que precisa estar pronto amanhã. Se a criança se perder, ofereça uma pista, como consultar o horário. Depois, espere. Ao repetir a tarefa, observe qual parte ela iniciou sozinha e qual apoio ainda foi útil. Para adolescentes, combinem antes se querem ajuda. Uma tentativa isolada não mede a capacidade de ninguém.',
  },
  {
    slug: 'apoiar-a-preparacao-matematica',
    title: 'Como acompanhar a preparação matemática',
    price: 67,
    intro: 'Ajude a criança a investigar problemas e a explicar o caminho que encontrou.',
    topics: ['Preparação por faixa', 'Canguru, OBMEP e Mirim', 'Perguntas para fazer em casa'],
    sample: 'Mais de um caminho',
    example:
      'Separem doze tampinhas em fileiras iguais. Quantas maneiras diferentes vocês conseguem montar? Antes de sugerir outra, perguntem como a criança sabe que não sobrou nenhuma. Compare três fileiras de quatro com duas de seis. Desenhar as tentativas ajuda a perceber o que muda e o que continua igual.',
  },
  {
    slug: 'educacao-financeira-realizador-responsaveis',
    title: 'Educação financeira em família',
    price: 67,
    intro: 'Converse sobre escolhas, orçamento e prioridades com exemplos do cotidiano.',
    topics: [
      'Desejos e necessidades',
      'Planejamento com valores fictícios',
      'Como acompanhar decisões em família',
    ],
    sample: 'Uma feira de faz de conta',
    example:
      'Com dez moedas de papel, escolham entre um lanche de seis, um livro de sete e uma fruta de três. Há mais de uma combinação possível. Pergunte do que a criança abriu mão e por quê. Se o livro passar a custar oito, o que muda no plano? Usem valores inventados para preservar a privacidade da família.',
  },
  {
    slug: 'como-ajudar-seu-filho-autista-nas-frustracoes',
    title: 'Como ajudar seu filho autista a lidar com frustrações e evitar crises',
    price: 67,
    intro: 'Conheça formas de acolher a criança e antecipar momentos difíceis.',
    topics: ['Sinais de desconforto', 'Apoios na rotina', 'Acolhimento'],
    sample: 'Uma transição mais previsível',
    example:
      'Antes de sair de casa, mostre a sequência do passeio com imagens ou palavras familiares. Combine uma forma de pedir pausa e respeite o sinal escolhido. Observe se o apoio foi útil para aquela criança. Adapte a proposta com os profissionais que já acompanham sua família.',
  },
  {
    slug: 'tecnologia-para-aprender-a-vida-toda',
    title: 'Tecnologia para aprender a vida toda',
    price: 67,
    intro: 'Transforme perguntas do cotidiano em oportunidades de pesquisa e criação.',
    topics: ['Aprender ao longo da vida', 'Escolha de fontes', 'Projetos em família'],
    sample: 'Quem está dizendo isso?',
    example:
      'Escolham uma curiosidade que surgiu em um vídeo. Procurem juntos quem publicou a informação, em que data e qual foi a fonte. Comparem com uma segunda publicação independente. O que vocês já conseguem explicar e o que ainda precisam investigar?',
  },
] as const
export function parentSchoolCourse(slug: string) {
  return PARENT_SCHOOL.find((c) => c.slug === slug)
}
