import type { FaiscaCatalogActivity, FaiscaCatalogRound } from './catalog'
import { rodadaDoAno, textos } from './explorador/ano-rodadas'
import { EXPLORADOR_AVANCADO_STOPS } from './explorador-avancado'
import type { FaiscaCardOption, FaiscaGameConfig, FaiscaGameSolution } from './schemas'

/**
 * Catálogo editorial do Explorador · Avançado, acampamento 2 (com as soluções). Uso exclusivo do
 * gerador de manifesto, dos testes e da prévia local: nunca importe em código do navegador.
 *
 * V05–V08 seguem os protótipos revisados do canvas (`V05-Medidas`, `V06-Giros`, `V07-Codigos`,
 * `V08-Nivelar`): a fala do Zappy, a dica, a placa, o porquê e o porquê de cada carta são os do
 * protótipo (a posição do porquê certo também).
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
  const item = EXPLORADOR_AVANCADO_STOPS.find((entry) => entry.number === number)
  if (!item?.skill || !item.home) throw new Error(`Parada ausente: ${number}`)
  return { number, title: item.title, skill: item.skill, island: item.island, home: item.home }
}

/** A placa do contraexemplo: a frase geral e os botões do Avançado. */
const geral = (quem: 'dede' | 'debinha', texto: string) => ({
  quem,
  texto,
  sim: 'Vale sempre',
  nao: 'Não vale',
})

export const EXPLORADOR_V2_ACTIVITIES: readonly FaiscaCatalogActivity[] = [
  {
    ...stop(5),
    slug: 'medidas-que-nao-brigam',
    rounds: [
      round(
        'A mesa deu 12 peças de 10 e 8 peças de 15. O Dedé diz: um dos dois errou. Está certo?',
        [
          'Encha a trilha de cima com as amarelas. Depois a de baixo.',
          'Compare as duas peças: qual cobre mais mesa de cada vez?',
        ],
        {
          mechanic: 'medidas',
          stage: 'objeto',
          mesa: 120,
          pecas: [10, 15],
          placa: { quem: 'dede', texto: 'os números são diferentes, então um dos dois errou.' },
          porque: {
            pergunta: 'Por que com a peça maior o número é menor?',
            itens: [
              'A Debinha contou errado',
              'Peça maior cobre mais: precisa de menos',
              'Porque 15 é ímpar',
            ],
          },
        },
        {
          mechanic: 'medidas',
          agree: 'Será? Meça com as duas peças.',
          porque: {
            certo: 1,
            falas: [
              'Conte as azuis: são 8 e chegam ao fim.',
              'Doze de 10 e oito de 15: as duas chegam ao fim da mesa. Ninguém errou!',
              'Ímpar ou par não importa: importa o tamanho da peça.',
            ],
          },
          explanation: 'Doze de 10 e oito de 15: as duas chegam ao fim da mesa. Ninguém errou!',
        },
      ),
      round(
        'Invente uma peça que meça a mesa de 120 centímetros certinho, sem sobrar. Toque numa carta.',
        'Conte de 20 em 20 até 120.',
        { mechanic: 'medidas', stage: 'desenho', mesa: 120, options: [20, 25, 30, 35, 40] },
        {
          mechanic: 'medidas',
          whys: whys(
            [25, 'Com 25, quatro peças dão 100 e a quinta passa da mesa.'],
            [35, 'Com 35, três dão 105 e a quarta passa.'],
          ),
          explanation: 'Peça maior, número menor: as duas medem a mesa.',
        },
      ),
      round(
        'A porta mede 8 palmos do Dedé. O palmo do pai é o dobro. Quantos palmos do pai mede a porta?',
        'Um palmo do pai cobre dois palmos do Dedé.',
        {
          mechanic: 'medidas',
          stage: 'brinquedo',
          porta: { palmos: 8, vezes: 2 },
          card: {
            options: numbers(16, 8, 4, 10, 6),
            toyPrompt: 'Toque em Palmo do pai. Cada palmo do pai cobre dois do Dedé.',
          },
        },
        {
          mechanic: 'medidas',
          explanation: 'Isso! Palmo maior, número menor: 4 palmos do pai.',
          card: {
            answer: 2,
            reasons: reasons(
              'Palmo maior, número menor: são menos palmos.',
              'Com outro palmo, o número muda.',
              '',
              'Não é 8 + 2: um palmo do pai cobre dois do Dedé.',
              'Não é 8 − 2: dois palmos do Dedé fazem um do pai.',
            ),
          },
        },
      ),
    ],
  },
  {
    ...stop(6),
    slug: 'a-ordem-dos-giros',
    rounds: [
      round(
        'A Debinha diz: girar e espelhar dá igual a espelhar e girar. Está certo?',
        [
          'Faça o caminho A até o fim. Depois o B.',
          'Para ser sempre igual, todos os casos precisam dar igual.',
        ],
        {
          mechanic: 'giros',
          stage: 'objeto',
          bota: 'direita',
          caminhos: [
            ['girar', 'espelhar'],
            ['espelhar', 'girar'],
          ],
          placa: { quem: 'debinha', texto: 'girar e espelhar dá igual a espelhar e girar.' },
          porque: {
            pergunta: 'O que mostra que a Debinha errou?',
            itens: [
              'Precisa dar diferente em todos',
              'A bota é que está torta',
              'Um caso deu diferente: já basta',
            ],
          },
        },
        {
          mechanic: 'giros',
          agree: 'Será? Faça os dois caminhos e compare.',
          porque: {
            certo: 2,
            falas: [
              'Não precisa: um caso diferente já mostra que não é igual.',
              'Com um círculo daria igual. A bota mostra para onde virou.',
              'Girar e espelhar: bico para baixo. Espelhar e girar: bico para cima. Não é igual!',
            ],
          },
          explanation:
            'Girar e espelhar: bico para baixo. Espelhar e girar: bico para cima. Não é igual!',
        },
      ),
      round(
        'O robô repete: anda 2 e vira à direita. Toque em Uma repetição até ele voltar ao começo.',
        'Quantas repetições para voltar ao começo?',
        {
          mechanic: 'giros',
          stage: 'desenho',
          malha: 5,
          robo: { at: [0, 4], facing: 'cima' },
          anda: 2,
          vezes: 100,
        },
        {
          mechanic: 'giros',
          erro: '4 repetições voltam ao começo. 100 dá para repartir em quadrados inteiros?',
          explanation: '4 repetições fecham o quadrado. 100 é 25 quadrados: volta ao começo!',
        },
      ),
      round(
        'Gire a bota um quarto de volta, como o relógio, e depois espelhe no espelho em pé. Como fica?',
        'Primeiro gire como o ponteiro do relógio. Depois troque esquerda e direita.',
        {
          mechanic: 'giros',
          stage: 'brinquedo',
          bota: 'direita',
          sequencia: ['girar', 'espelhar'],
          card: {
            options: [
              { kind: 'bota', aponta: 'cima', espelhada: true },
              { kind: 'bota', aponta: 'esquerda', espelhada: true },
              { kind: 'bota', aponta: 'baixo', espelhada: true },
              { kind: 'bota', aponta: 'direita', espelhada: false },
              { kind: 'bota', aponta: 'direita', espelhada: true },
            ],
            toyPrompt: 'Toque em Girar e depois em Espelhar, na ordem do cartão.',
          },
        },
        {
          mechanic: 'giros',
          explanation: 'Isso! Girar e depois espelhar: bico para baixo.',
          card: {
            answer: 2,
            reasons: reasons(
              'Essa é espelhar primeiro e girar depois: a ordem trocou.',
              'Essa é só espelhar: faltou girar.',
              '',
              'Assim ela não mexeu.',
              'Espelho em pé troca esquerda e direita, não cima e baixo.',
            ),
          },
        },
      ),
    ],
  },
  {
    ...stop(7),
    slug: 'codigos-sem-repetir',
    rounds: [
      round(
        'Forme todos os códigos de duas letras diferentes. AB e BA são diferentes. Guarde cada um na tabela.',
        [
          'Comece pelos códigos com A na frente: AB, AC, AD.',
          'Conte os códigos que começam com A. Quantas letras podem ficar na frente?',
        ],
        {
          mechanic: 'codigos',
          stage: 'objeto',
          letras: 4,
          porque: {
            pergunta: 'Por que são 12?',
            itens: [
              '4 letras na frente; 3 atrás de cada',
              'Porque tentei bastante',
              '4 letras vezes 4',
            ],
          },
        },
        {
          mechanic: 'codigos',
          porque: {
            certo: 0,
            falas: [
              'Quatro linhas com 3 códigos cada: 12. A tabela mostra que não falta nenhum.',
              'A tabela é que prova: está cheia.',
              'Assim valeria AA. As letras são diferentes.',
            ],
          },
          explanation:
            'Quatro linhas com 3 códigos cada: 12. A tabela mostra que não falta nenhum.',
        },
      ),
      round(
        'E se a ordem não importar? AB e BA viram a mesma dupla. Toque num código e depois no seu par.',
        ['Ache o espelho do código: AB e BA.', 'Cada dupla aparece em dois códigos: AB e BA.'],
        { mechanic: 'codigos', stage: 'desenho', letras: 4, outras: 5, options: [10, 20, 25, 5] },
        {
          mechanic: 'codigos',
          whys: whys(
            [20, '20 são os códigos com ordem. Sem ordem, AB e BA são uma dupla só.'],
            [25, 'Assim valeriam AA, BB… e com ordem.'],
            [5, '5 são as letras.'],
          ),
          explanation:
            'Cada dupla aparece duas vezes: 20 é o dobro de 10. Vale para qualquer número de letras!',
        },
      ),
      round(
        'Com A, B, C, D e E, quantos códigos de duas letras diferentes? AB e BA são diferentes.',
        'Cada letra na frente tem as outras 4 atrás.',
        {
          mechanic: 'codigos',
          stage: 'brinquedo',
          letras: 5,
          card: {
            options: numbers(20, 10, 25, 9, 5),
            toyPrompt: 'Toque na letra da frente de cada linha para acender os códigos dela.',
          },
        },
        {
          mechanic: 'codigos',
          explanation: 'Isso! Cinco letras na frente e 4 atrás de cada: 20 códigos.',
          card: {
            answer: 0,
            reasons: reasons(
              '',
              'Esse é sem ordem. Aqui AB e BA são diferentes.',
              'Assim valeria AA. As letras são diferentes.',
              'Não é 5 + 4: são 4 atrás de CADA letra.',
              'Cinco são só as letras.',
            ),
          },
        },
      ),
    ],
  },
  {
    ...stop(8),
    slug: 'nivelar-ou-pegar-a-do-meio',
    rounds: [
      round(
        'As plantas mediram 7, 12 e 5 cubos. Nivele as torres: toque numa torre alta e depois numa baixa.',
        [
          'Passe cubos da torre de 12 para a de 5.',
          'Nivele de novo. Depois olhe quem ficou no meio da fila.',
          'Olhe a fila em ordem. Onde fica a planta que cresceu?',
        ],
        {
          mechanic: 'nivelar',
          stage: 'objeto',
          torres: [7, 12, 5],
          cresce: { torre: 1, para: 36 },
          placa: geral('dede', 'se uma planta muda, a nivelada e a do meio sempre mudam juntas.'),
          porque: {
            pergunta: 'Por que a do meio não mudou?',
            itens: [
              'Porque 36 é muito grande',
              'A grande continua no fim da fila',
              'Porque o Dedé errou a conta',
            ],
          },
        },
        {
          mechanic: 'nivelar',
          agree: 'Será? Nivele de novo e olhe a do meio.',
          porque: {
            certo: 1,
            falas: [
              'Ela é grande, e mesmo assim o meio não muda.',
              'A nivelada pulou de 8 para 16. A do meio ficou 7!',
              'Não é conta: a do meio depende da ordem da fila.',
            ],
          },
          explanation: 'A nivelada pulou de 8 para 16. A do meio ficou 7!',
        },
      ),
      doAno(
        'De manhã fez 18 graus. À tarde, 26. Leve o termômetro até o número bem no meio dos dois.',
        [
          'Ande um grau para cima do 18 e um para baixo do 26, até os dois se encontrarem.',
          'Comece no 18 e conte os graus até o 26.',
        ],
        rodadaDoAno(
          {
            tipo: 'reta',
            desenho: 'termometro',
            min: 10,
            max: 30,
            marcas: 5,
            inicio: 10,
            alvo: 22,
            saltos: [5, 1],
            mostraAlvo: false,
            pontos: [
              { valor: 18, nome: 'de manhã' },
              { valor: 26, nome: 'à tarde' },
            ],
          },
          'Isso! De 18 até 26 são 8 graus. O meio fica 4 graus acima do 18: no 22.',
          {
            depois: 'O meio é 22 graus. Quantos graus a temperatura subiu da manhã até a tarde?',
            cartas: [
              ['4', 'Quatro é só até o meio. Vá do 18 até o 26.'],
              ['8', ''],
              ['44', 'Somou os dois. Subir é ir do 18 até o 26.'],
            ],
          },
        ),
      ),
      doAno(
        'A Debinha tem 9 reais, o Dedé tem 2 e o Zappy tem 7. Eles juntam e repartem igual. Quanto cada um recebe?',
        'Primeiro junte o dinheiro dos três. Depois reparta em 3 partes iguais.',
        rodadaDoAno(
          { tipo: 'partes', figura: 'moeda', total: 18, partes: 3 },
          'Isso! 9 mais 2 mais 7 são 18 reais. 18 repartido em 3 dá 6 para cada um.',
          {
            cartao: {
              cena: {
                fileiras: [
                  textos('Debinha: 9 reais'),
                  textos('Dedé: 2 reais'),
                  textos('Zappy: 7 reais'),
                ],
              },
              brinquedo: 'Aqui estão todas as moedas juntas. Reparta entre os três.',
              opcoes: [
                [3, 'Três são os amigos. A pergunta é sobre os reais.'],
                [6, ''],
                [7, 'Sete é o que o Zappy tinha. Junte tudo antes de repartir.'],
                [9, 'Nove é o que a Debinha tinha. Junte tudo antes de repartir.'],
                [18, 'Esse é o dinheiro dos três juntos. Falta repartir.'],
              ],
            },
          },
        ),
      ),
    ],
  },
]
