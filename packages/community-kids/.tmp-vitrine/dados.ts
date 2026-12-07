// Dados de exemplo das pranchas (Raio Azul, faixa Explorador) para a vitrine local.
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const curso = (n: number, title: string, done: boolean, lessons: [number, number], subtitle: string | null = null) => ({
  kind: 'course' as const, id: id(n), slug: `curso-${n}`, title, subtitle, coverImageUrl: null, ageBand: 'explorador' as const,
  done, lessons: { done: lessons[0], total: lessons[1] }, activity: null,
})
const atividade = (n: number, title: string, done: boolean) => ({
  kind: 'activity' as const, id: id(n), slug: null, title, subtitle: null, coverImageUrl: null, ageBand: 'explorador' as const,
  done, lessons: null, activity: { libraryId: id(900), revisionId: id(901) },
})
const trilha = (n: number, name: string, objective: string, areaSlug: string | null, ageBand: any, items: any[], goals: string[] = []) => ({
  id: id(n), name, objective, areaSlug, ageBand, goals, items,
  done: items.filter((i) => i.done).length, total: items.length,
})
export const JOGOS = trilha(100, 'Criação de Jogos', 'Faça jogos com personagens que andam, pulam e decidem.', 'criacao-de-jogos', 'explorador', [
  curso(1, 'Moedas no caminho', true, [3, 3]),
  atividade(2, 'A sequência dos símbolos', true),
  curso(3, 'O segredo da cabana', true, [2, 2]),
  curso(4, 'A Chave do Farol', false, [2, 4]),
  curso(5, 'A Ilha do Farol', false, [0, 3], 'a mesma ilha, agora em 3D'),
  curso(6, 'A ponte apressada', false, [0, 2]),
  atividade(7, 'Esperar a vez no jogo de dois', false),
  curso(8, 'O Jardim Secreto', false, [0, 2], 'um jogo todo seu, com tudo o que você aprendeu'),
], ['Fazer o personagem andar quando você toca', 'Juntar moedas e ver o placar mudar', 'Usar "se" para o jogo decidir o que acontece', 'Testar, achar o que deu errado e consertar'])
const MAT = trilha(101, 'Matemática', 'Contar, juntar, trocar e montar lojinhas que fazem conta.', 'matematica', 'explorador', [atividade(20, 'Mercadinho do troco', true), atividade(21, 'Troco certo', false), atividade(22, 'Loja de frutas', false), atividade(23, 'Pesos e medidas', false), atividade(24, 'Feira', false)])
const EMO = trilha(102, 'Emoções e convivência', 'Perder, esperar a vez, pedir ajuda e jogar junto.', 'emocoes-e-convivencia', 'explorador', [atividade(7, 'Esperar a vez no jogo de dois', false), atividade(30, 'Pedir ajuda', true), atividade(31, 'Perder e tentar de novo', true), atividade(32, 'Jogar junto', false)])
const COMP = trilha(103, 'Computação', 'Dar ordens, achar padrões e usar a internet com cuidado.', 'computacao', 'explorador', [atividade(40, 'Ordens para o robô', false), atividade(41, 'Padrões', false), atividade(42, 'Senha segura', false), atividade(43, 'Internet com cuidado', false)])
export const VIEW = {
  band: { band: 'explorador', source: 'age', classEndsOn: null, stale: false },
  official: [JOGOS, COMP, MAT, EMO],
  challenges: { band: 'construtor', items: [
    { ...curso(50, 'Nave Contra Asteroides', false, [0, 4], 'faça a nave desviar e atirar nas pedras do espaço'), ageBand: 'construtor', trackId: id(200), trackName: 'Criação de Jogos · Construtor', trackAreaSlug: 'criacao-de-jogos' },
    { ...curso(51, 'Minha primeira peça', false, [0, 2], 'monte sua primeira peça 3D no Molda'), ageBand: 'construtor', trackId: id(200), trackName: 'Criação de Jogos · Construtor', trackAreaSlug: 'criacao-de-jogos' },
    { ...atividade(52, 'Loja de figurinhas', false), ageBand: 'construtor', trackId: id(201), trackName: 'Matemática · Construtor', trackAreaSlug: 'matematica' },
  ] },
  free: [],
  allAges: [atividade(60, 'Meu nome no jogo', false), curso(61, 'Quando algo estranho aparece', false, [0, 2])],
  review: [
    trilha(110, 'Criação de Jogos · Faísca', 'Os primeiros jogos.', 'criacao-de-jogos', 'faisca', [curso(70, 'Cadê Todo Mundo?', true, [6, 6])]),
    trilha(111, 'Matemática · Faísca', 'Contar e juntar.', 'matematica', 'faisca', [atividade(71, 'Contar', true), atividade(72, 'Juntar', false)]),
  ],
}
export const CATALOG = {
  bands: [],
  areas: [
    ['criacao-de-jogos', 'Criação de Jogos'], ['matematica', 'Matemática'], ['emocoes-e-convivencia', 'Emoções e convivência'], ['computacao', 'Computação'],
  ].map(([slug, name], i) => ({ slug, name, fromBand: 'faisca', toBand: 'realizador', audience: 'learners', sortOrder: i, archived: false })),
}
