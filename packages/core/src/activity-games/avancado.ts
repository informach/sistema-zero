import type { FaiscaTrailStop } from './intermediario'

/**
 * A trilha PÚBLICA da Matemática · Faísca · Avançado (versão 2, proposta do canvas de 16/12/2026):
 * ilhas, paradas e o que cada jogo treina, em palavras para a família. Como no Básico e no
 * Intermediário, não traz rodada, solução nem o objetivo olímpico.
 *
 * O Avançado pede inventar, achar todos (ou o mínimo) e mostrar quando o Zappy erra, sem escrever:
 * o que a criança monta é a explicação, e o próprio jogo confere. `basico` e `intermediario` são os
 * jogos da mesma aula nos outros níveis: a abertura sugere revê-los se a criança travar.
 *
 * A mecânica de cada parada é a da primeira rodada (o Kids reconhece o jogo por título e mecânica).
 */
export const FAISCA_AVANCADO_ISLANDS = [
  { number: 1, title: 'Contar, trocar e inventar' },
  { number: 2, title: 'Formas, caminhos e medidas' },
  { number: 3, title: 'Tempo, pistas e todas as chances' },
] as const

export const FAISCA_AVANCADO_STOPS: readonly FaiscaTrailStop[] = [
  {
    number: 1,
    title: 'Ninguém fica de fora',
    mechanic: 'ninhos',
    island: 1,
    basico: 1,
    intermediario: 1,
    skill: 'O mínimo e mostrar quem sobra',
    home: 'Quantos carros, no mínimo, para ninguém ficar de fora? Brinquem de dividir pessoas em carros ou mesas e perguntem: dá com menos?',
  },
  {
    number: 2,
    title: 'O elevador da Debinha',
    mechanic: 'barquinho',
    island: 1,
    basico: 2,
    intermediario: 2,
    skill: 'Inventar e voltar o filme',
    home: 'Quando há mais de um jeito certo, peça outro. E para saber o começo, volte a história do fim: quem saiu volta a entrar.',
  },
  {
    number: 3,
    title: 'As balanças do mercado',
    mechanic: 'balanca',
    island: 1,
    basico: 3,
    intermediario: 3,
    skill: 'Trocas em cadeia e o menor número',
    home: 'Se uma coisa vale duas, e cada uma dessas vale duas, a primeira vale quatro. Brinquem de trocas: dá para pagar com menos moedas?',
  },
  {
    number: 4,
    title: 'A figura que cresce',
    mechanic: 'malha',
    island: 1,
    basico: 4,
    intermediario: 4,
    skill: 'Padrões que crescem',
    home: 'Descobrir o que muda de uma figura para a outra deixa prever as próximas sem desenhar todas. Pergunte: e a figura dez?',
  },
  {
    number: 5,
    title: 'Quantos quadrados você vê?',
    mechanic: 'molduras',
    island: 2,
    basico: 5,
    intermediario: 5,
    skill: 'Achar todos sem repetir',
    home: 'Contar figuras escondidas pede ordem: primeiro as pequenas, depois as grandes. Pergunte: como você sabe que achou todas?',
  },
  {
    number: 6,
    title: 'O programa com defeito',
    mechanic: 'caminho',
    island: 2,
    basico: 6,
    intermediario: 6,
    skill: 'Consertar e contar caminhos',
    home: 'Achar a única seta errada e depois todos os caminhos treina pensar como quem programa. Peça para a criança mostrar com o dedo.',
  },
  {
    number: 7,
    title: 'Dá ou não dá?',
    mechanic: 'dominos',
    island: 2,
    basico: 7,
    intermediario: 7,
    skill: 'Mostrar que não dá',
    home: 'Às vezes a resposta é: não dá. Cada dominó cobre duas casas, então com um número ímpar de casas sempre sobra uma.',
  },
  {
    number: 8,
    title: 'A régua quebrada',
    mechanic: 'regua',
    island: 2,
    basico: 8,
    intermediario: 8,
    skill: 'Medir de verdade',
    home: 'Medir é contar os pulinhos, não ler o número da ponta. Meçam um lápis com a régua começando no 3 e não no zero.',
  },
  {
    number: 9,
    title: 'Quantas noites faltam?',
    mechanic: 'noites',
    island: 3,
    basico: 9,
    intermediario: 9,
    skill: 'Contar o tempo',
    home: 'Quantas noites até o passeio? Contem as noites, não os dias. E quando há duas respostas certas, procurem as duas.',
  },
  {
    number: 10,
    title: 'A pista que falta',
    mechanic: 'pistas',
    island: 3,
    basico: 10,
    intermediario: 10,
    skill: 'Boas perguntas e pistas que faltam',
    home: 'Uma boa pergunta tira muitos de uma vez. E se ainda há dois jeitos certos, falta pista: não dá para saber.',
  },
  {
    number: 11,
    title: 'As meias no escuro',
    mechanic: 'sorteio',
    island: 3,
    basico: 11,
    intermediario: 11,
    skill: 'Pode, certo, impossível e o azar',
    home: 'Para ter certeza, pense no pior azar. Peguem meias de duas cores numa gaveta e perguntem: quantas tirar para ter um par?',
  },
  {
    number: 12,
    title: 'Todas as bandeiras',
    mechanic: 'combinacoes',
    island: 3,
    basico: 12,
    intermediario: 12,
    skill: 'Todas, sem esquecer nem repetir',
    home: 'Uma tabela mostra quando já estão todas. Brinquem de fotos em fila: quem vai na frente? E depois?',
  },
  {
    number: 13,
    title: 'Visto de cima',
    mechanic: 'cubos3d',
    island: 3,
    basico: 13,
    intermediario: 13,
    skill: 'Desafio extra em 3D',
    home: 'Imaginar como a gente vê de cima, ou se um papel dobra numa caixa, é ver o espaço por dentro. Montem e desmontem uma caixinha.',
  },
]
