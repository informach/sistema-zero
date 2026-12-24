import type { FaiscaGameMechanic } from './schemas'

/**
 * A trilha PÚBLICA da Matemática · Faísca · Intermediário (versão 2): ilhas, paradas e o que cada
 * jogo treina, em palavras para a família. Como no Básico, não traz rodada, solução nem o objetivo
 * olímpico. Aqui o “o que treina” vai por parada, porque a mesma mecânica do Básico ganha um passo
 * a mais: o Intermediário junta duas condições.
 *
 * `basico` é o número do jogo do Básico da mesma aula: a abertura sugere revê-lo se a criança travar.
 */
export const FAISCA_INTERMEDIARIO_ISLANDS = [
  { number: 1, title: 'Contar e combinar' },
  { number: 2, title: 'Formas, caminhos e medidas' },
  { number: 3, title: 'Tempo, pistas e escolhas' },
] as const

export type FaiscaTrailStop = Readonly<{
  number: number
  title: string
  mechanic: FaiscaGameMechanic
  island: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8
  /** A parada do baú: o desafio que junta as ilhas (só na Educação financeira). */
  desafio?: true
  /** O que treina, quando difere do guia da mecânica. */
  skill?: string
  home?: string
  /** O jogo do Básico da mesma aula. */
  basico?: number
  /** O jogo do Intermediário da mesma aula (só nas paradas do Avançado). */
  intermediario?: number
}>

export const FAISCA_INTERMEDIARIO_STOPS: readonly FaiscaTrailStop[] = [
  {
    number: 1,
    title: 'Duas minhocas para cada filhote',
    mechanic: 'ninhos',
    island: 1,
    basico: 1,
    skill: 'Contar de dois em dois',
    home: 'Quando cada um ganha dois, contar de dois em dois é mais rápido e seguro. Pergunte: quantos faltam para todos comerem?',
  },
  {
    number: 2,
    title: 'O ônibus da Debinha',
    mechanic: 'barquinho',
    island: 1,
    basico: 2,
    skill: 'Entra, sai e volta o filme',
    home: 'Prever a viagem e depois voltar o filme treina pensar de trás para frente. Pergunte: e antes de a gente entrar, quantos havia?',
  },
  {
    number: 3,
    title: 'A balança da melancia',
    mechanic: 'balanca',
    island: 1,
    basico: 3,
    skill: 'Trocar uma coisa por outra',
    home: 'Se uma melancia pesa como três maçãs, dá para trocar uma pela outra. Brinquem de trocas: uma moeda grande vale quantas pequenas?',
  },
  {
    number: 4,
    title: 'O trem das figuras',
    mechanic: 'colar',
    island: 1,
    basico: 4,
    skill: 'Padrões longe da vista',
    home: 'Achar o pedaço que se repete permite saber o que vem lá longe, sem desenhar tudo. Pergunte: e no vagão dez, o que vai?',
  },
  {
    number: 5,
    title: 'A borboleta do espelho',
    mechanic: 'espelho',
    island: 2,
    basico: 5,
    skill: 'Espelho e simetria',
    home: 'No espelho, a figura fica virada, não copiada. Dobrem um papel, façam um furinho e abram juntos para ver.',
  },
  {
    number: 6,
    title: 'Zappy passa pela maçã',
    mechanic: 'caminho',
    island: 2,
    basico: 6,
    skill: 'Caminhos com paradas',
    home: 'Chegar passando por um lugar obriga a planejar o caminho inteiro. Peça para a criança mostrar com o dedo antes de montar as setas.',
  },
  {
    number: 7,
    title: 'A peça que sobra',
    mechanic: 'montagem',
    island: 2,
    basico: 7,
    skill: 'Escolher as peças que servem',
    home: 'Nem toda peça serve: contar os quadradinhos ajuda a escolher antes de testar. Pergunte: por que essa sobrou?',
  },
  {
    number: 8,
    title: 'Medir com dois blocos',
    mechanic: 'medir',
    island: 2,
    basico: 8,
    skill: 'Medir com blocos diferentes',
    home: 'Seis pequenos podem ser menos que quatro grandes: o número depende do bloco. Meçam a mesa com palmos de tamanhos diferentes.',
  },
  {
    number: 9,
    title: 'A roda dos dias',
    mechanic: 'roda',
    island: 3,
    basico: 9,
    skill: 'Dias da semana em roda',
    home: 'Os dias andam em roda: depois de sábado vem domingo de novo. Pergunte: se ontem foi domingo, que dia é amanhã?',
  },
  {
    number: 10,
    title: 'Quem mora em cada casa?',
    mechanic: 'casas',
    island: 3,
    basico: 10,
    skill: 'Juntar duas pistas',
    home: 'Usar duas pistas ao mesmo tempo, inclusive as que dizem “não”, é o coração da lógica. Pergunte: o que essa pista proíbe?',
  },
  {
    number: 11,
    title: 'Os dois saquinhos',
    mechanic: 'sorteio',
    island: 3,
    basico: 11,
    skill: 'Comparar chances',
    home: 'Mais estrelas que luas é mais chance, não certeza. Brinquem com dois saquinhos de verdade e pensem: e se der azar?',
  },
  {
    number: 12,
    title: 'Todas as roupas do Zappy',
    mechanic: 'combinacoes',
    island: 3,
    basico: 12,
    skill: 'Combinar sem esquecer nenhuma',
    home: 'Arrumar as escolhas numa tabela ajuda a não esquecer e a não repetir. Montem juntos todas as combinações de lanche da semana.',
  },
  {
    number: 13,
    title: 'Quantos faltam para o cubão?',
    mechanic: 'cubos3d',
    island: 3,
    basico: 13,
    skill: 'Desafio extra em 3D',
    home: 'Contar o que falta, inclusive o escondido, pede imaginar o espaço. Montem um cubo com blocos e tirem alguns: quantos faltam?',
  },
]
