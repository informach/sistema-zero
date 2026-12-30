/** Cursos do Família com oferta individual atual ou anterior. A matrícula e o preço vigente vêm dos serviços de acesso e de vendas. */
export const FAMILY_COURSE_RECORDS = [
  {
    slug: 'transformando-o-vilao-em-aliado',
    path: 'vilao-em-aliado',
    title: 'Transformando o vilão em aliado',
    price: 47,
    intro: 'Como transformar parte do tempo de tela em uma experiência de criação em família.',
    topics: ['Assistir, jogar e criar', 'Os primeiros passos na programação', 'Como nasce um jogo'],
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
  },
  {
    slug: 'apoiar-a-preparacao-matematica',
    title: 'Como acompanhar a preparação matemática',
    price: 67,
    intro: 'Ajude a criança a investigar problemas e a explicar o caminho que encontrou.',
    topics: ['Preparação por faixa', 'Canguru, OBMEP e Mirim', 'Perguntas para fazer em casa'],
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
  },
  {
    slug: 'como-ajudar-seu-filho-autista-nas-frustracoes',
    title: 'Como ajudar seu filho autista a lidar com frustrações e evitar crises',
    price: 67,
    intro: 'Conheça formas de acolher a criança e antecipar momentos difíceis.',
    topics: ['Sinais de desconforto', 'Apoios na rotina', 'Acolhimento'],
  },
  {
    slug: 'tecnologia-para-aprender-a-vida-toda',
    title: 'Tecnologia para aprender a vida toda',
    price: 67,
    intro: 'Transforme perguntas do cotidiano em oportunidades de pesquisa e criação.',
    topics: ['Aprender ao longo da vida', 'Escolha de fontes', 'Projetos em família'],
  },
] as const
// Manter os registros históricos para termos, recibos e redirecionamentos.
// Só esta seleção autoriza venda, prévia pública ou convite a comprar.
export const FAMILY_STANDALONE_COURSES: readonly (typeof FAMILY_COURSE_RECORDS)[number][] =
  FAMILY_COURSE_RECORDS.filter(
    ({ slug }) =>
      slug === 'transformando-o-vilao-em-aliado' ||
      slug === 'como-ajudar-seu-filho-autista-nas-frustracoes',
  )
export function standaloneFamilyCourse(slug: string) {
  return FAMILY_STANDALONE_COURSES.find((c) => c.slug === slug)
}
