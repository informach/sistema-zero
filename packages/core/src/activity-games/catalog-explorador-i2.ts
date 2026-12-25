import type { FaiscaCatalogActivity, FaiscaCatalogRound } from './catalog'
import { pecas, rodadaDoAno } from './explorador/ano-rodadas'
import { EXPLORADOR_INTERMEDIARIO_STOPS } from './explorador-intermediario'
import type { FaiscaCardOption, FaiscaGameConfig, FaiscaGameSolution } from './schemas'

/**
 * Catálogo editorial do Explorador · Intermediário, acampamento 2 (com as soluções). Uso exclusivo
 * do gerador de manifesto, dos testes e da prévia local: nunca importe em código do navegador.
 *
 * I05–I08 seguem os protótipos do canvas (`I05-Metro`, `I06-Robo`, `I07-Combinacoes`,
 * `I08-Pesquisa`): a fala do Zappy, a dica, a festa e o porquê de cada carta são os do protótipo.
 * Desvios já combinados (desvios.json): a R1 do I06 não tem placa (conferir é consertar o programa
 * da Debinha); as fichas do I08 mostram camiseta e fruta, sem desenho de criança.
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

/** Porquês das alternativas erradas, na ordem A–E; a certa fica vazia. */
const reasons = (...items: string[]) => items

/** Porquês das cartas erradas fora do cartão (valor da carta → fala do Zappy). */
const whys = (...items: [number, string][]) => items.map(([value, text]) => ({ value, text }))

/** O que vem da trilha pública: título, habilidade, acampamento e o texto para a família. */
const stop = (number: number) => {
  const item = EXPLORADOR_INTERMEDIARIO_STOPS.find((entry) => entry.number === number)
  if (!item?.skill || !item.home) throw new Error(`Parada ausente: ${number}`)
  return { number, title: item.title, skill: item.skill, island: item.island, home: item.home }
}

export const EXPLORADOR_I2_ACTIVITIES: readonly FaiscaCatalogActivity[] = [
  {
    ...stop(5),
    slug: 'a-fita-do-metro-e-o-troco',
    rounds: [
      doAno(
        'Pague 7 reais e 50 centavos com estas notas e moedas.',
        [
          'Comece pela nota de 5 reais. Quanto ainda falta?',
          'Junte 50 centavos e mais 50 centavos. Quanto dá?',
        ],
        rodadaDoAno(
          {
            tipo: 'medidas',
            desenho: 'dinheiro',
            alvo: 750,
            rotulo: '7 reais e 50 centavos',
            pecas: pecas(
              [500, '5 reais'],
              [200, '2 reais'],
              [100, '1 real'],
              [50, '50 centavos'],
              [25, '25 centavos'],
            ),
          },
          'Isso! 100 centavos formam 1 real: são 2 moedas de 50 centavos.',
          {
            depois: 'Quantas moedas de 50 centavos formam 1 real?',
            cartas: [
              ['2', ''],
              ['4', 'Quatro são as moedas de 25 centavos.'],
              ['50', 'Cinquenta é o valor de uma moeda. Conte as moedas.'],
            ],
          },
        ),
      ),
      round(
        'O lanche custa 37 reais. A Debinha pagou com 50. O Dedé, no caixa, deu 13 de troco. Está certo?',
        'Complete primeiro até o 40.',
        {
          mechanic: 'metro',
          stage: 'desenho',
          troco: { preco: 37, pago: 50 },
          placa: { quem: 'dede', texto: 'o troco é 13 reais.' },
        },
        {
          mechanic: 'metro',
          porque: 'Isso! Agora mostre: conte do 37 até o 50 com as moedas.',
          falaCerta: true,
          explanation: 'Três até o 40, dez até o 50: o troco é 13 reais. O Dedé acertou!',
        },
      ),
      round(
        'Uma fita mede 3 metros. Outra mede 335 centímetros. Quantos centímetros uma tem a mais?',
        'Troque os metros por centímetros: 3 metros são 300. Depois compare.',
        {
          mechanic: 'metro',
          stage: 'brinquedo',
          comparar: { metros: 3, centimetros: 335 },
          card: {
            options: numbers(332, 35, 65, 638, 5),
            toyPrompt: 'Toque em Trocar metros por centímetros. Depois toque no pedaço que sobra.',
          },
        },
        {
          mechanic: 'metro',
          explanation: 'Isso! 3 metros são 300 centímetros. De 300 até 335 são 35.',
          card: {
            answer: 1,
            reasons: reasons(
              'Fez 335 menos 3. Mas 3 metros são 300 centímetros!',
              '',
              'De 335 até 400 são 65. Mas 3 metros são 300 centímetros.',
              'Somou. A pergunta é quanto uma tem a mais.',
              'Olhou só o último algarismo.',
            ),
          },
        },
      ),
    ],
  },
  {
    ...stop(6),
    slug: 'o-robo-e-as-voltas',
    rounds: [
      round(
        'A Debinha fez este programa para chegar à biblioteca. Ele tem um erro. Toque no cartão errado para trocar e aperte Andar.',
        'Siga o robô com o dedo. Para que lado ele precisa virar?',
        {
          mechanic: 'voltas',
          stage: 'objeto',
          lado: 5,
          robot: { at: [0, 4], facing: 'cima' },
          goal: [3, 1],
          program: ['frente', 'frente', 'frente', 'esquerda', 'frente', 'frente', 'frente'],
        },
        { mechanic: 'voltas', explanation: 'Era a direita DO ROBÔ. Agora ele chega!' },
      ),
      round(
        'Repete quantas vezes: frente, vira à esquerda, frente, vira à direita? Escolha para o robô chegar à bandeira.',
        'Uma repetição é um degrau. Conte os degraus.',
        {
          mechanic: 'voltas',
          stage: 'desenho',
          lado: 6,
          robot: { at: [0, 5], facing: 'direita' },
          goal: [4, 1],
          repeat: ['frente', 'esquerda', 'frente', 'direita'],
          options: [3, 4, 5, 6],
        },
        {
          mechanic: 'voltas',
          answer: 4,
          whys: whys(
            [3, 'Parou um degrau antes.'],
            [5, 'Subiu demais: passou da bandeira.'],
            [6, 'Bateu no teto.'],
          ),
          explanation: 'Cada repetição sobe um degrau. Quatro degraus!',
        },
      ),
      round(
        'A seta aponta para cima. A cada passo, ela gira um quarto de volta para a direita. Para onde ela aponta depois de 15 passos?',
        'A cada 4 passos a seta dá uma volta inteira e volta para cima.',
        {
          mechanic: 'voltas',
          stage: 'brinquedo',
          seta: { from: 'cima', passos: 15 },
          card: {
            options: [
              { kind: 'seta', arrow: 'cima' },
              { kind: 'seta', arrow: 'direita' },
              { kind: 'seta', arrow: 'baixo' },
              { kind: 'seta', arrow: 'esquerda' },
              { kind: 'seta', arrow: 'diagonal' },
            ],
            toyPrompt:
              'Toque em Um passo e conte. A cada 4 passos, uma volta inteira. Com 15, toque em Pronto.',
          },
        },
        {
          mechanic: 'voltas',
          explanation: 'Isso! 15 passos são 3 voltas inteiras e mais 3 quartos: esquerda.',
          card: {
            answer: 3,
            reasons: reasons(
              'Com 16 passos ela volta para cima. São 15.',
              'Essa é com 1 passo, ou 13.',
              'Essa é com 14 passos.',
              '',
              'Um quarto de volta nunca deixa a seta torta.',
            ),
          },
        },
      ),
    ],
  },
  {
    ...stop(7),
    slug: 'todas-as-combinacoes',
    rounds: [
      round(
        'Forme todos os números de dois algarismos com cartas diferentes. Guarde cada um no álbum.',
        'Ponha o 1 na frente e ache os dois números. Depois o 4.',
        { mechanic: 'combinar', stage: 'objeto', digits: [1, 4, 7] },
        {
          mechanic: 'combinar',
          explanation: 'Seis números: cada carta vai duas vezes na frente.',
        },
      ),
      round(
        'Cada lanche tem um pão, um recheio e um suco. Toque nos galhos da árvore. Quantos lanches diferentes?',
        'Toque no pão para ver os recheios.',
        {
          mechanic: 'combinar',
          stage: 'desenho',
          arvore: {
            paes: ['frances', 'forma'],
            recheios: ['queijo', 'presunto', 'ovo'],
            sucos: ['laranja', 'uva'],
          },
          options: [7, 12, 6, 10],
        },
        {
          mechanic: 'combinar',
          whys: whys(
            [7, 'Somou. Cada pão vai com cada recheio, e cada um com cada suco!'],
            [6, 'Esqueceu os sucos: cada lanche tem 2 jeitos.'],
            [10, 'Faltam galhos: complete a árvore.'],
          ),
          explanation: 'Dois pães, cada um com 3 recheios, cada um com 2 sucos: 12 lanches.',
        },
      ),
      round(
        'Há 5 adesivos e 3 molduras. O adesivo de estrela não pode ir na moldura redonda. Quantos quadros diferentes?',
        'Cada adesivo vai com cada moldura. Só um par é proibido.',
        {
          mechanic: 'combinar',
          stage: 'brinquedo',
          quadros: {
            adesivos: ['estrela', 'coracao', 'lua', 'bola', 'losango'],
            molduras: ['redonda', 'quadrada', 'triangular'],
            proibida: [0, 0],
          },
          card: {
            options: numbers(15, 14, 8, 12, 13),
            toyPrompt:
              'Toque em cada casa da tabela para acender o quadro. A casa riscada é proibida.',
          },
        },
        {
          mechanic: 'combinar',
          explanation: 'Isso! 5 vezes 3 são 15, menos o par proibido: 14.',
          card: {
            answer: 1,
            reasons: reasons(
              'Esqueceu o par proibido.',
              '',
              'Somou 5 e 3. Cada adesivo vai com cada moldura!',
              'Tirou a estrela inteira: ela ainda vai nas outras molduras.',
              'Tirou dois: só um par é proibido.',
            ),
          },
        },
      ),
    ],
  },
  {
    ...stop(8),
    slug: 'a-pesquisa-da-escola',
    rounds: [
      round(
        'Ponha cada ficha na tabela: a camiseta diz a turma, a fruta diz a coluna.',
        [
          'Olhe a camiseta para achar a turma. Depois procure a coluna da fruta.',
          'Some cada coluna antes de comparar.',
        ],
        {
          mechanic: 'pesquisa',
          stage: 'objeto',
          // A ordem das 14 fichas do protótipo: A maçã 3, banana 2, uva 2; B maçã 1, banana 4, uva 2.
          fichas: [
            [0, 0],
            [1, 1],
            [0, 2],
            [1, 0],
            [0, 1],
            [1, 2],
            [1, 1],
            [0, 0],
            [1, 1],
            [0, 2],
            [1, 2],
            [0, 0],
            [1, 1],
            [0, 1],
          ],
          compara: [1, 0],
          options: [2, 1, 6, 4],
        },
        {
          mechanic: 'pesquisa',
          whys: whys(
            [1, 'Na turma A a maçã ganha por 1. Some as duas turmas!'],
            [6, 'Seis são os votos da banana.'],
            [4, 'Quatro são os votos da maçã.'],
          ),
          explanation: 'Banana 6, maçã 4: a banana ganhou por 2.',
        },
      ),
      round(
        'As plantas mediram 12, 5 e 7 centímetros. Ponha em ordem, da menor para a maior. Quanto mede a do meio?',
        'Ache a menor e ponha no começo.',
        { mechanic: 'pesquisa', stage: 'desenho', plantas: [12, 5, 7], options: [7, 8, 12, 5] },
        {
          mechanic: 'pesquisa',
          whys: whys(
            [5, 'Cinco estava no meio antes de arrumar. Ponha em ordem primeiro!'],
            [8, 'Oito seria repartir igual. A pergunta é a do meio.'],
            [12, 'Doze é a maior.'],
          ),
          explanation: 'Em ordem: 5, 7, 12. A do meio mede 7.',
        },
      ),
      round(
        'Na turma há 30 crianças. Quantas meninas escolheram jogo?',
        'Some as casas que aparecem e veja quanto falta até 30.',
        {
          mechanic: 'pesquisa',
          stage: 'brinquedo',
          turma: { total: 30, meninas: [5, 4, null], meninos: [6, 3, 7] },
          card: {
            options: numbers(7, 25, 5, 14, 30),
            toyPrompt:
              'Toque em cada casa da tabela: ela salta na reta. Depois toque no pedaço que falta até 30.',
          },
        },
        {
          mechanic: 'pesquisa',
          explanation: 'Isso! As casas somam 25. De 25 até 30 faltam 5.',
          card: {
            answer: 2,
            reasons: reasons(
              'Sete são os meninos do jogo.',
              'Vinte e cinco são as casas que aparecem. Falta tirar do 30.',
              '',
              'Catorze são todas as meninas. Tire a bola e a pipa.',
              'Trinta é a turma toda.',
            ),
          },
        },
      ),
    ],
  },
]
