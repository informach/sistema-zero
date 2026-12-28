import type { FaiscaGameMechanic } from './schemas'

/**
 * A trilha PÚBLICA da Matemática · Faísca · Básico (versão 2): as ilhas e as paradas,
 * sem importar o guia das mecânicas das aulas. Não traz rodada, solução nem o objetivo olímpico
 * (esse fica só nas orientações da equipe). O catálogo privado (`catalog.ts`) usa os mesmos títulos,
 * habilidades e textos; o teste `activity-games.test.ts` confere que os dois não se separam.
 *
 * As telas do Kids reconhecem as paradas pelo título da atividade publicada: se a equipe mudar o
 * título no Admin, a atividade sai da trilha e aparece na lista comum, sem quebrar nada.
 */
export const FAISCA_BASICO_ISLANDS = [
  { number: 1, title: 'Contar e perceber padrões' },
  { number: 2, title: 'Formas, caminhos e medidas' },
  { number: 3, title: 'Tempo, pistas e descobertas' },
] as const

export type FaiscaBasicoStop = Readonly<{
  number: number
  title: string
  mechanic: FaiscaGameMechanic
  island: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8
}>

export const FAISCA_BASICO_STOPS: readonly FaiscaBasicoStop[] = [
  { number: 1, title: 'Cada passarinho no seu ninho', mechanic: 'ninhos', island: 1 },
  { number: 2, title: 'O barquinho dos sapos', mechanic: 'barquinho', island: 1 },
  { number: 3, title: 'A balança das maçãs', mechanic: 'balanca', island: 1 },
  { number: 4, title: 'O colar que se repete', mechanic: 'colar', island: 1 },
  { number: 5, title: 'Gira e encaixa', mechanic: 'encaixe', island: 2 },
  { number: 6, title: 'Zappy volta pra casa', mechanic: 'caminho', island: 2 },
  { number: 7, title: 'Duas peças, um quadrado', mechanic: 'montagem', island: 2 },
  { number: 8, title: 'Qual cobrinha é maior?', mechanic: 'medir', island: 2 },
  { number: 9, title: 'O que vem primeiro?', mechanic: 'sequencia', island: 3 },
  { number: 10, title: 'Quem é o monstrinho?', mechanic: 'pistas', island: 3 },
  { number: 11, title: 'O que vai sair do saquinho?', mechanic: 'sorteio', island: 3 },
  { number: 12, title: 'Mostre do seu jeito', mechanic: 'desenho', island: 3 },
  { number: 13, title: 'Quantos cubinhos?', mechanic: 'cubos3d', island: 3 },
]
