import type { FaiscaTrailStop } from './intermediario'

/**
 * A trilha do Básico da Educação financeira da Faísca (5 e 6 anos): quatro ilhas com duas paradas
 * cada (Pagar, Escolher, Guardar, Planejar) e o baú, o Desafio da Faísca, que junta as quatro.
 * As moedinhas valem 1 e as quantidades ficam até 8. Nada de dinheiro de verdade nem de dívida.
 */
export const FAISCA_FINANCAS_BASICO_ISLANDS: readonly Readonly<{
  number: number
  title: string
}>[] = [
  { number: 1, title: 'Pagar' },
  { number: 2, title: 'Escolher' },
  { number: 3, title: 'Guardar' },
  { number: 4, title: 'Planejar' },
  { number: 5, title: 'Desafio da Faísca' },
]

export const FAISCA_FINANCAS_BASICO_STOPS: readonly FaiscaTrailStop[] = [
  {
    number: 1,
    title: 'Troca-troca',
    mechanic: 'mercado',
    island: 1,
    skill: 'Uma moedinha por coisa',
    home: 'Brinquem de troca: cada tampinha vale uma fruta. Pergunte: quantas coisas deu para levar?',
  },
  {
    number: 2,
    title: 'Mercadinho do piquenique',
    mechanic: 'mercado',
    island: 1,
    skill: 'Ver se dá para pagar',
    home: 'No mercado, mostre o preço de duas coisas e pergunte: com estas moedinhas, dá para levar as duas?',
  },
  {
    number: 3,
    title: 'Preciso agora?',
    mechanic: 'mochila',
    island: 2,
    skill: 'Preciso ou quero',
    home: 'Antes de sair, arrumem a bolsa juntos. Pergunte: isto a gente precisa agora ou só quer?',
  },
  {
    number: 4,
    title: 'Duas barracas',
    mechanic: 'mercado',
    island: 2,
    skill: 'Comparar preços',
    home: 'A mesma coisa pode custar diferente em dois lugares. Comparem dois preços e escolham onde sobra mais.',
  },
  {
    number: 5,
    title: 'Cofrinho da bola',
    mechanic: 'cofrinho',
    island: 3,
    skill: 'Guardar para algo maior',
    home: 'Escolham juntos algo que custa mais e guardem um pouco por dia. Contem: quantos dias faltam?',
  },
  {
    number: 6,
    title: 'Agora ou depois?',
    mechanic: 'cofrinho',
    island: 3,
    skill: 'Esperar para ganhar mais',
    home: 'Ofereça uma escolha: uma coisa pequena agora ou uma maior depois. Conversem sobre o que valeu mais.',
  },
  {
    number: 7,
    title: 'Cada moedinha num lugar',
    mechanic: 'potes',
    island: 4,
    skill: 'Dividir em potes',
    home: 'Três potes em casa (lanche, brincar e guardar) mostram para onde vai cada moedinha. Dividam juntos.',
  },
  {
    number: 8,
    title: 'Lista do lanche',
    mechanic: 'mercado',
    island: 4,
    skill: 'Seguir a lista',
    home: 'Façam uma lista com desenhos antes de comprar. No caminho, pergunte: isto está na lista?',
  },
  {
    number: 9,
    title: 'Desafio da Faísca',
    mechanic: 'mercado',
    island: 5,
    desafio: true,
    skill: 'Juntar tudo',
    home: 'Agora a criança paga, escolhe, guarda e planeja. Peça para contar como pensou em cada rodada.',
  },
]
