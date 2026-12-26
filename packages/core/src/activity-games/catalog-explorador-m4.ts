import type { FaiscaCatalogActivity, FaiscaCatalogRound } from './catalog'
import { rodadaDoAno, textos } from './explorador/ano-rodadas'
import { EXPLORADOR_BASICO_STOPS } from './explorador-basico'
import type { FaiscaCardOption, FaiscaGameConfig, FaiscaGameSolution } from './schemas'

/**
 * Catálogo editorial do Explorador · Básico, acampamento 4 (com as soluções). Uso exclusivo do
 * gerador de manifesto, dos testes e da prévia local: nunca importe em código do navegador.
 *
 * Jogos E13–E16 (“Garantir e operar”), como nos protótipos do canvas: R1 o objeto, R2 o desenho,
 * R3 o cartão A–E com o brinquedo para testar. Onde o protótipo e a spec divergem, vale o protótipo.
 */
const round = (
  prompt: string,
  /** A dica; com mais de uma parte na rodada, uma lista: a da primeira, a da segunda… */
  hint: string | readonly string[],
  config: FaiscaGameConfig,
  solution: FaiscaGameSolution,
): FaiscaCatalogRound => ({
  prompt,
  hints: typeof hint === 'string' ? [hint] : hint,
  config,
  solution,
})

/** Uma rodada com o quadro do conteúdo do ano, dentro de um jogo de 1 a 18. */
const doAno = (
  prompt: string,
  hint: string | readonly string[],
  { config, solution }: ReturnType<typeof rodadaDoAno>,
) => round(prompt, hint, config, solution)

const numbers = (...values: number[]): FaiscaCardOption[] =>
  values.map((value) => ({ kind: 'numero', value }))

/** Porquês das cartas erradas fora do cartão (valor da carta → fala do Zappy). */
const whys = (...items: [number, string][]) => items.map(([value, text]) => ({ value, text }))

/** O que vem da trilha pública: título, habilidade, acampamento e o texto para a família. */
const stop = (number: number, slug: string) => {
  const item = EXPLORADOR_BASICO_STOPS.find((entry) => entry.number === number)
  if (!item?.skill || !item.home) throw new Error(`Parada ausente: ${number}`)
  return {
    number,
    slug,
    title: item.title,
    skill: item.skill,
    island: item.island as 4,
    home: item.home,
  }
}

export const EXPLORADOR_M4_ACTIVITIES: readonly FaiscaCatalogActivity[] = [
  // ── E13 Tirar sem olhar ──
  {
    ...stop(13, 'tirar-sem-olhar'),
    rounds: [
      round(
        'No saco há 3 bolas vermelhas e 4 azuis. Quantas tirar, sem olhar, para ter CERTEZA de pegar uma azul?',
        'E se saírem todas as vermelhas primeiro?',
        {
          mechanic: 'semolhar',
          stage: 'objeto',
          thing: 'bola',
          place: 'saco',
          items: [
            { color: 'vermelha', count: 3 },
            { color: 'azul', count: 4 },
          ],
          want: 'azul',
          max: 7,
        },
        {
          mechanic: 'semolhar',
          count: 4,
          explanation: 'Mesmo com azar, a quarta é azul! As 3 vermelhas saem antes.',
        },
      ),
      round(
        'Na gaveta escura há muitas meias azuis e vermelhas. Quantas tirar para ter CERTEZA de um par da mesma cor?',
        'Só há duas cores. Com azar, uma de cada. E a próxima?',
        {
          mechanic: 'semolhar',
          stage: 'desenho',
          thing: 'meia',
          place: 'gaveta',
          items: [
            { color: 'azul', count: null },
            { color: 'vermelha', count: null },
          ],
          want: 'par',
          max: 6,
        },
        {
          mechanic: 'semolhar',
          count: 3,
          explanation: 'Com azar, a terceira sempre faz par! As duas primeiras são diferentes.',
        },
      ),
      round(
        'Numa caixa há 5 bolas verdes e 2 amarelas. Quantas tirar, sem olhar, para ter certeza de pegar uma amarela?',
        'Quantas verdes podem sair antes da amarela?',
        {
          mechanic: 'semolhar',
          stage: 'brinquedo',
          thing: 'bola',
          place: 'caixa',
          items: [
            { color: 'verde', count: 5 },
            { color: 'amarela', count: 2 },
          ],
          want: 'amarela',
          max: 7,
          card: {
            options: numbers(2, 3, 6, 7, 1),
            toyPrompt: 'Escolha quantas tirar e toque em Tirar com azar.',
          },
        },
        {
          mechanic: 'semolhar',
          count: 6,
          explanation: 'Isso! Seis. Com azar, as 5 verdes saem antes. A sexta é amarela.',
          card: {
            answer: 2,
            reasons: [
              'Com azar, as duas primeiras são verdes.',
              'Ainda podem vir só verdes.',
              '',
              'Com 7 funciona, mas dá com menos.',
              'Pode vir amarela, mas não é certeza.',
            ],
          },
        },
      ),
    ],
  },
  // ── E14 O código dos símbolos ──
  {
    ...stop(14, 'o-codigo-dos-simbolos'),
    rounds: [
      doAno(
        'Na roleta, 1 é A, 2 é B, 3 é L e 4 é O. Que palavra é 2, 4, 3, 1?',
        [
          'Ache o número 2 na roleta. Que letra está com ele?',
          'Comece pela letra L. Que número está com ela na roleta?',
        ],
        rodadaDoAno(
          { tipo: 'ordenar', itens: textos('A', 'B', 'L', 'O'), roleta: [2, 4, 3, 1] },
          'Isso! O código 2, 4, 3, 1 é BOLA. E LOBO é 3, 4, 2, 4: a letra O aparece duas vezes.',
          {
            certo: [1, 3, 2, 0],
            depois: 'O código escreveu BOLA. Agora faça o contrário: que código escreve LOBO?',
            cartas: [
              ['3, 4, 2, 1', 'Esse escreve LOBA. Olhe a última letra.'],
              ['3, 4, 2, 4', ''],
              ['4, 2, 4, 3', 'Esse começa com O. LOBO começa com L.'],
            ],
          },
        ),
      ),
      round(
        'Cada símbolo vale sempre o mesmo. Mude os valores até as três pistas ficarem verdes.',
        'Comece pela pista dos três quadrados: três números iguais que dão 9.',
        {
          mechanic: 'codigo',
          stage: 'desenho',
          symbols: ['quadrado', 'triangulo', 'bola'],
          clues: [
            { terms: [0, 0, 0], total: 9 },
            { terms: [0, 1], total: 7 },
            { terms: [1, 2], total: 6 },
          ],
        },
        {
          mechanic: 'codigo',
          values: [3, 4, 2],
          explanation: 'O cofre abriu! Quadrado 3, triângulo 4, bolinha 2.',
        },
      ),
      round(
        'Coração mais coração dá 10. Coração mais estrela dá 8. Quanto vale a estrela?',
        'Dois corações dão 10: cada um vale 5. E 5 mais quanto dá 8?',
        {
          mechanic: 'codigo',
          stage: 'brinquedo',
          symbols: ['coracao', 'estrela'],
          clues: [
            { terms: [0, 0], total: 10 },
            { terms: [0, 1], total: 8 },
          ],
          ask: 1,
          card: {
            options: numbers(5, 3, 8, 2, 13),
            toyPrompt: 'Mude os valores até as duas pistas ficarem verdes.',
          },
        },
        {
          mechanic: 'codigo',
          values: [5, 3],
          explanation: 'Isso! O coração vale 5, e 5 mais 3 dá 8.',
          card: {
            answer: 1,
            reasons: [
              'Cinco é o coração.',
              '',
              'Oito é a pista toda.',
              'Com 2, coração mais estrela daria 7, não 8.',
              'Somou. A estrela é o que falta para 8.',
            ],
          },
        },
      ),
    ],
  },
  // ── E15 As caixas da fábrica ──
  {
    ...stop(15, 'as-caixas-da-fabrica'),
    rounds: [
      round(
        'Ponha 6 biscoitos em cada bandeja. Depois conte quantos são ao todo.',
        [
          'Toque nos biscoitos: eles vão para a bandeja que ainda não tem 6. Depois conte de 6 em 6.',
          'Conte de 6 em 6: um número para cada bandeja.',
        ],
        {
          mechanic: 'bandejas',
          stage: 'objeto',
          total: 24,
          size: 6,
          start: 4,
          max: 4,
          ask: 'todos',
          options: [24, 10, 18],
        },
        {
          mechanic: 'bandejas',
          answer: 24,
          whys: whys(
            [10, 'Dez é 4 mais 6. São 4 bandejas com 6 em cada uma.'],
            [18, 'Dezoito são só 3 bandejas. Falta a última!'],
          ),
          explanation: 'Isso! Quatro bandejas de 6: 24 biscoitos.',
        },
      ),
      round(
        'São 23 biscoitos e cada caixa leva 4. Encha as caixas.',
        'Encha as caixas. Os que sobram também precisam de uma caixa!',
        {
          mechanic: 'bandejas',
          stage: 'desenho',
          total: 23,
          size: 4,
          start: 5,
          max: 6,
          ask: 'caixas',
          options: [5, 6, 3],
        },
        {
          mechanic: 'bandejas',
          answer: 6,
          whys: whys(
            [5, 'E os 3 que sobraram? Eles também precisam de caixa.'],
            [3, 'Três são os biscoitos que sobram. Conte as caixas.'],
          ),
          explanation: 'Isso! Cinco caixas cheias e mais uma para os 3 que sobraram: 6 caixas.',
        },
      ),
      round(
        'Dezessete biscoitos em caixas de 5. Quantas caixas, no mínimo, para guardar todos?',
        'Encha as caixas de 5. Sobrou algum? Ele precisa de caixa também.',
        {
          mechanic: 'bandejas',
          stage: 'brinquedo',
          total: 17,
          size: 5,
          start: 3,
          max: 4,
          ask: 'caixas',
          card: {
            options: numbers(3, 4, 2, 12, 22),
            toyPrompt: 'Guarde os 17 biscoitos nas caixas de 5. Pegue mais caixas se precisar.',
          },
        },
        {
          mechanic: 'bandejas',
          answer: 4,
          explanation: 'Isso! Três caixas cheias e mais uma para os 2 que sobram: 4 caixas.',
          card: {
            answer: 1,
            reasons: [
              'Ficam 2 biscoitos de fora!',
              '',
              'Duas caixas guardam só 10.',
              'Doze é tirar 5 de 17.',
              'Somou 17 e 5.',
            ],
          },
        },
      ),
    ],
  },
  // ── E16 A unidade importa ──
  {
    ...stop(16, 'a-unidade-importa'),
    rounds: [
      round(
        'Qual jarra guarda mais suco? Encha cada uma com copos e conte.',
        'Encha as duas jarras com copos e conte. Qual levou mais copos?',
        {
          mechanic: 'jarras',
          stage: 'objeto',
          jars: [
            { shape: 'alta', cups: 5 },
            { shape: 'baixa', cups: 7 },
          ],
        },
        {
          mechanic: 'jarras',
          answer: 1,
          explanation: 'Isso! A baixa leva 7 copos e a alta só 5.',
        },
      ),
      round(
        'A mesa mede 6 palitos. E com borrachas, quantas?',
        'Cubra a mesa com borrachas e conte. Em cada palito cabem 2 borrachas.',
        {
          mechanic: 'jarras',
          stage: 'desenho',
          length: 6,
          per: 2,
          small: 'borracha',
          options: [3, 6, 12],
        },
        {
          mechanic: 'jarras',
          answer: 12,
          whys: whys(
            [3, 'Borracha é menor: precisa de MAIS borrachas.'],
            [6, 'Seis são os palitos. A borracha é metade do palito: precisa de mais.'],
          ),
          explanation: 'Isso! Cada palito vale 2 borrachas: 12 borrachas.',
        },
      ),
      round(
        'Uma fita mede 4 palitos. Cada palito tem o tamanho de 2 clipes. Quantos clipes mede a fita?',
        'Toque em cada palito para trocar por 2 clipes. Depois conte os clipes.',
        {
          mechanic: 'jarras',
          stage: 'brinquedo',
          length: 4,
          per: 2,
          small: 'clipe',
          card: {
            options: numbers(2, 6, 8, 4, 16),
            toyPrompt: 'Toque em cada palito para trocar por 2 clipes. Depois conte os clipes.',
          },
        },
        {
          mechanic: 'jarras',
          answer: 8,
          explanation: 'Isso! Quatro palitos, dois clipes em cada: 8 clipes.',
          card: {
            answer: 2,
            reasons: [
              'Repartiu. Clipe é menor: precisa de mais.',
              'Somou 4 e 2.',
              '',
              'Quatro são os palitos.',
              'Dobrou duas vezes.',
            ],
          },
        },
      ),
    ],
  },
]
