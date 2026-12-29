import { EXPLORADOR_ANO_ISLANDS, paradasDoAno } from './explorador-ano'
import type { FaiscaTrailStop } from './intermediario'

/**
 * A trilha PÚBLICA da Matemática · Explorador · Básico (versão 2, proposta do canvas de
 * 16/12/2026): os oito acampamentos do curso “Detetives dos números e das formas” e as 32
 * paradas, uma por aula. Como na Faísca, não traz rodada, solução nem o objetivo olímpico.
 *
 * Cada jogo sobe do objeto ao desenho e ao número: a rodada 1 mexe nas peças, a rodada 2 mostra o
 * mesmo problema desenhado e a rodada 3 é o cartão de desafio A–E, no formato da prova. Números em
 * algarismos, até 100; nada de teclado.
 */
export const EXPLORADOR_BASICO_ISLANDS = [
  { number: 1, title: 'Contar, comparar e transformar' },
  { number: 2, title: 'Medir e organizar' },
  { number: 3, title: 'Igualdades e caminhos' },
  { number: 4, title: 'Garantir e operar' },
  { number: 5, title: 'Tempo, extremos e números grandes' },
  ...EXPLORADOR_ANO_ISLANDS,
] as const

export const EXPLORADOR_BASICO_STOPS: readonly FaiscaTrailStop[] = [
  {
    number: 1,
    title: 'A loja de figurinhas',
    mechanic: 'figurinhas',
    island: 1,
    skill: 'Dezenas e unidades',
    home: 'Dez soltas viram um pacote de dez. Em 34, o 3 conta pacotes e o 4 conta soltas. Arrumem moedas, palitos ou figurinhas de dez em dez.',
  },
  {
    number: 2,
    title: 'O trem que se repete',
    mechanic: 'trem',
    island: 1,
    skill: 'O pedaço que se repete',
    home: 'Achar o pedaço que recomeça deixa prever o que vem muito depois. Pergunte: qual figura está no vagão 12, sem desenhar todos?',
  },
  {
    number: 3,
    title: 'Gira, olha e reconhece',
    mechanic: 'formas',
    island: 1,
    skill: 'Formas em qualquer posição',
    home: 'Girar não muda a forma; virar no espelho muda. Recortem um L de papel e girem na mesa para comparar.',
  },
  {
    number: 4,
    title: 'Desenhe a história',
    mechanic: 'historia',
    island: 1,
    skill: 'Problemas com barras',
    home: 'Desenhar barras alinhadas mostra quem tem mais e quanto a mais. Peça para a criança desenhar a história antes de fazer a conta.',
  },
  {
    number: 5,
    title: 'A fita e a régua',
    mechanic: 'fitas',
    island: 2,
    skill: 'Medir do mesmo começo',
    home: 'Para comparar, as duas coisas começam do mesmo lugar. Meçam objetos com uma régua começando do 2 e contem os espaços.',
  },
  {
    number: 6,
    title: 'Para onde o robô vai?',
    mechanic: 'robo',
    island: 2,
    skill: 'A direita de quem anda',
    home: 'A direita do robô depende de para onde ele olha. A criança pode desenhar comandos para o robô e seguir suas próprias setas.',
  },
  {
    number: 7,
    title: 'Sem esquecer, sem repetir',
    mechanic: 'album',
    island: 2,
    skill: 'Contar com tabela',
    home: 'Uma tabela ajuda a contar todas as combinações sem esquecer nem repetir. Montem roupas de boneco e anotem numa tabela.',
  },
  {
    number: 8,
    title: 'A tabela da turma',
    mechanic: 'grafico',
    island: 2,
    skill: 'Ler gráficos e tabelas',
    home: 'A legenda diz quanto vale cada figura. A criança pode inventar votos, montar um gráfico e contar quem ganhou e por quanto.',
  },
  {
    number: 9,
    title: 'A balança dos pesos escondidos',
    mechanic: 'pesos',
    island: 3,
    skill: 'Tirar o mesmo dos dois lados',
    home: 'Tirar o mesmo dos dois lados deixa a balança reta e ajuda a achar o que está escondido. Brinquem com uma balança de cabide.',
  },
  {
    number: 10,
    title: 'Caminhos na cidade',
    mechanic: 'ruas',
    island: 3,
    skill: 'Caminhos curtos',
    home: 'Há vários caminhos do mesmo tamanho até um lugar. Desenhem o quarteirão de casa e contem os caminhos mais curtos.',
  },
  {
    number: 11,
    title: 'Cobrir sem buraco',
    mechanic: 'cobrir',
    island: 3,
    skill: 'Compor figuras e contar área',
    home: 'Contar quadradinhos diz qual figura ocupa mais lugar, mesmo quando uma parece maior. Montem figuras com peças e contem.',
  },
  {
    number: 12,
    title: 'Padrões que crescem',
    mechanic: 'torres',
    island: 3,
    skill: 'Figuras que crescem',
    home: 'Uma tabela de figura e quantidade mostra quanto cresce de uma para outra. Montem torres com blocos e anotem.',
  },
  {
    number: 13,
    title: 'Tirar sem olhar',
    mechanic: 'semolhar',
    island: 4,
    skill: 'O pior caso',
    home: 'Para ter certeza, pense no azar: o que sai primeiro se der tudo errado? Brinquem com meias ou balas num saco.',
  },
  {
    number: 14,
    title: 'O código dos símbolos',
    mechanic: 'codigo',
    island: 4,
    skill: 'Símbolos com valor',
    home: 'O mesmo símbolo vale sempre o mesmo número. Inventem códigos com figurinhas e descubram juntos quanto vale cada uma.',
  },
  {
    number: 15,
    title: 'As caixas da fábrica',
    mechanic: 'bandejas',
    island: 4,
    skill: 'Grupos iguais e o que sobra',
    home: 'Os que sobram também precisam de lugar. Guardem brinquedos em caixas iguais e contem quantas caixas usaram.',
  },
  {
    number: 16,
    title: 'A unidade importa',
    mechanic: 'jarras',
    island: 4,
    skill: 'A unidade de medida',
    home: 'Medir com uma coisa menor dá um número maior. Meçam a mesa com palmos e com canetas e comparem.',
  },
  {
    number: 17,
    title: 'Semanas e relógios',
    mechanic: 'calendario',
    island: 5,
    skill: 'Calendário e duração',
    home: 'Para contar dias, não se conta o dia de partida. Usem o calendário da casa para contar quantos dias faltam para um passeio.',
  },
  {
    number: 18,
    title: 'O maior número possível',
    mechanic: 'algarismos',
    island: 5,
    skill: 'O maior e o menor',
    home: 'A maior carta vai nas dezenas. A criança pode tirar duas cartas de 0 a 9 e formar o maior número possível.',
  },
  ...paradasDoAno('basico'),
]
