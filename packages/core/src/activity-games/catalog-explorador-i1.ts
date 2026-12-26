import type { FaiscaCatalogActivity, FaiscaCatalogRound } from './catalog'
import { vistasSilhueta } from './explorador/i1'
import { EXPLORADOR_INTERMEDIARIO_STOPS } from './explorador-intermediario'
import type { FaiscaCardOption, FaiscaGameConfig, FaiscaGameSolution } from './schemas'

/**
 * Catálogo editorial do Explorador · Intermediário, acampamento 1 (com as soluções). Uso exclusivo
 * do gerador de manifesto, dos testes e da prévia local: nunca importe em código do navegador.
 *
 * Os números, as falas, as dicas e os porquês vêm dos protótipos do canvas (`I01`…`I04`): o
 * `prompt` é a fala do Zappy na rodada, a dica é a do protótipo e, no cartão, a pergunta, o
 * convite do brinquedo e os porquês de cada alternativa.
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

const numbers = (...values: number[]): FaiscaCardOption[] =>
  values.map((value) => ({ kind: 'numero', value }))

/** A silhueta de colunas do cartão das vistas (alternativa `figura`). */
const silhueta = (...columns: number[]): FaiscaCardOption => ({
  kind: 'figura',
  cells: vistasSilhueta(columns),
  label: `colunas ${columns.join(', ')}`,
})

/** Porquês das alternativas erradas, na ordem A–E; a certa fica vazia. */
const reasons = (...items: string[]) => items

const stop = (number: number) => {
  const item = EXPLORADOR_INTERMEDIARIO_STOPS.find((entry) => entry.number === number)
  if (!item?.skill || !item.home) throw new Error(`Parada ausente: ${number}`)
  return { number, title: item.title, skill: item.skill, island: item.island, home: item.home }
}

export const EXPLORADOR_I1_ACTIVITIES: readonly FaiscaCatalogActivity[] = [
  {
    ...stop(1),
    slug: 'a-fabrica-das-centenas',
    rounds: [
      round(
        'Guarde tudo do jeito da fábrica: dez soltas fecham um envelope, dez envelopes fecham uma caixa. Quantas figurinhas são?',
        'Primeiro feche envelopes com as soltas. Depois, dez envelopes fecham uma caixa.',
        {
          mechanic: 'centenas',
          stage: 'objeto',
          boxes: 1,
          envelopes: 12,
          loose: 23,
          options: [243, 143, 342, 36],
        },
        {
          mechanic: 'centenas',
          answer: 243,
          whys: [
            { value: 143, text: 'E os dez envelopes a mais? Eles fecham mais uma caixa!' },
            { value: 342, text: 'Trocou a ordem: as caixas vêm primeiro, são as centenas.' },
            { value: 36, text: 'Contou pacotes como soltas. Uma caixa vale cem!' },
          ],
          explanation: 'Duas caixas, quatro envelopes e três soltas: 243!',
        },
      ),
      round(
        'A fábrica tinha 245 figurinhas. Chegaram 38. O Dedé diz que agora são 273. Está certo?',
        'Treze pontos não cabem nas unidades: dez viram uma barra.',
        {
          mechanic: 'centenas',
          stage: 'desenho',
          have: 245,
          add: 38,
          placa: { quem: 'dede', texto: 'agora são 273.' },
          options: [283, 273, 383, 213],
        },
        {
          mechanic: 'centenas',
          answer: 283,
          whys: [
            { value: 273, text: 'Esse é o do Dedé. Faltou trocar dez pontos por uma barra.' },
            { value: 383, text: 'Dez pontos viram uma barra, não um quadrado.' },
            { value: 213, text: 'Conte as barras: agora são 8.' },
          ],
          agree: 'Confira no quadro: junte os pontos.',
          explanation: 'O Dedé esqueceu a troca: 13 pontos viram 1 barra e 3 pontos. São 283!',
        },
      ),
      round(
        'Com as cartas 0, 5 e 6, qual é o maior número de três algarismos?',
        'A maior carta vai nas centenas. O zero, onde vale menos.',
        {
          mechanic: 'centenas',
          stage: 'brinquedo',
          digits: [0, 5, 6],
          card: {
            options: numbers(560, 506, 650, 605, 65),
            toyPrompt: 'Ponha as cartas nas casas: centenas, dezenas e unidades. Depois confira.',
          },
        },
        {
          mechanic: 'centenas',
          explanation: 'Isso! 650: seis centenas, cinco dezenas e zero unidade.',
          card: {
            answer: 2,
            reasons: reasons(
              'A maior carta vai nas centenas.',
              'Zero no meio deixa menor.',
              '',
              'Seis na frente, certo! Mas o 5 vale mais nas dezenas que o 0.',
              'Esse tem só dois algarismos.',
            ),
          },
        },
      ),
    ],
  },
  {
    ...stop(2),
    slug: 'o-trem-que-entra-no-tunel',
    rounds: [
      round(
        'Estrela, bola, bola… O trem entra no túnel. Quantas estrelas há nos 20 primeiros vagões? Engate até a bandeira.',
        'Engate blocos inteiros até perto da bandeira. Depois, vagão por vagão.',
        {
          mechanic: 'tunel',
          stage: 'objeto',
          pattern: ['estrela', 'bola', 'bola'],
          shown: 6,
          cars: 6,
          track: 24,
          flag: 20,
          ask: 'estrela',
          options: [6, 7, 10, 20],
        },
        {
          mechanic: 'tunel',
          answer: 7,
          whys: [
            { value: 6, text: 'Faltou a estrela do vagão 19.' },
            { value: 10, text: 'Aqui só um em cada três é estrela.' },
            { value: 20, text: 'Vinte são todos os vagões.' },
          ],
          explanation: 'Seis blocos dão 18 vagões e 6 estrelas. O 19 é mais uma: 7!',
        },
      ),
      round(
        'Em cada jogada, o sapo pula 10 e escorrega 2. O Dedé diz: depois de 4 jogadas, ele está no 32. Está certo?',
        'Uma jogada é ir 10 e voltar 2.',
        {
          mechanic: 'tunel',
          stage: 'desenho',
          jump: 10,
          slip: 2,
          plays: 4,
          end: 40,
          placa: { quem: 'dede', texto: 'depois de 4 jogadas, o sapo está no 32.' },
          options: [32, 40, 36, 8],
        },
        {
          mechanic: 'tunel',
          answer: 32,
          whys: [
            { value: 40, text: 'Faltaram os escorregões: em cada jogada ele volta 2.' },
            { value: 36, text: 'Foram 4 escorregões, não 2.' },
            { value: 8, text: 'Oito é quanto ele anda em cada jogada.' },
          ],
          agree: 'Isso! Agora mostre: faça as 4 jogadas.',
          falaCerta: true,
          explanation: 'Cada jogada anda 8. Quatro jogadas: 32. O Dedé acertou!',
        },
      ),
      round(
        'Estrela, bola, quadrado se repetem. Em qual vagão há um quadrado?',
        'Cada bloco termina num quadrado: 3, 6, 9… Continue de 3 em 3.',
        {
          mechanic: 'tunel',
          stage: 'brinquedo',
          pattern: ['estrela', 'bola', 'quadrado'],
          shown: 6,
          cars: 6,
          track: 27,
          ask: 'quadrado',
          window: [19, 25],
          card: {
            options: numbers(22, 23, 21, 20, 25),
            toyPrompt: 'Engate blocos. Depois toque num vagão do 19 ao 25 para ver a figura.',
          },
        },
        {
          mechanic: 'tunel',
          explanation: 'Isso! Sete blocos de três: o vagão 21 fecha um bloco, é quadrado.',
          card: {
            answer: 2,
            reasons: reasons(
              'No 22 o bloco recomeça: é estrela.',
              'O 23 é bola.',
              '',
              'O 20 é bola: os quadrados estão no 3, 6, 9…',
              'O 25 é estrela: o bloco fecha no 24.',
            ),
          },
        },
      ),
    ],
  },
  {
    ...stop(3),
    slug: 'olhe-de-frente-olhe-de-cima',
    rounds: [
      round(
        'Toque nas casas da planta para pôr cubos. Monte uma construção que, de frente, fique assim.',
        'De frente, cada coluna mostra só a torre mais alta.',
        { mechanic: 'vistas', stage: 'objeto', target: [2, 3, 1], max: 3 },
        {
          mechanic: 'vistas',
          explanation: 'Dois jeitos, a mesma vista! A fileira de trás pode se esconder.',
        },
      ),
      round(
        'Três torres em fila, vistas de um canto. A Debinha contou 15 cubos. Está certo?',
        'Conte uma torre de cada vez.',
        {
          mechanic: 'vistas',
          stage: 'desenho',
          towers: [5, 6, 7],
          placa: { quem: 'debinha', texto: 'contei 15 cubos.' },
          options: [18, 15, 7, 21],
        },
        {
          mechanic: 'vistas',
          answer: 18,
          whys: [
            { value: 15, text: 'Esse é o da Debinha: tem cubos escondidos atrás.' },
            { value: 7, text: 'Sete é só a torre mais alta.' },
            { value: 21, text: 'Assim seriam três torres de 7.' },
          ],
          agree: 'Separe as torres e conte cada uma.',
          explanation: 'Cinco, seis e sete: 18. A Debinha contou só os cubos que aparecem.',
        },
      ),
      round(
        'Na vista de cima, cada número diz quantos cubos há ali. Qual é a vista de frente?',
        'Em cada coluna, olhe o maior número: a torre mais alta é a que aparece.',
        {
          mechanic: 'vistas',
          stage: 'brinquedo',
          plan: [1, 3, 2, 3, 1, 1],
          card: {
            options: [
              silhueta(1, 3, 2),
              silhueta(4, 4, 3),
              silhueta(3, 3, 2),
              silhueta(2, 3, 3),
              silhueta(3, 1, 1),
            ],
            toyPrompt: 'Esta é a construção da planta. Toque em Olhar de frente.',
          },
        },
        {
          mechanic: 'vistas',
          explanation: 'Isso! Em cada coluna aparece a torre mais alta: 3, 3 e 2.',
          card: {
            answer: 2,
            reasons: reasons(
              'Essa é só a fileira da frente. A de trás aparece por cima.',
              'Somou as fileiras. De frente, a mais alta esconde a outra.',
              '',
              'Essa é a vista de trás: ficou ao contrário.',
              'Essa é só a fileira de trás.',
            ),
          },
        },
      ),
    ],
  },
  {
    ...stop(4),
    slug: 'historias-em-dois-passos',
    rounds: [
      round(
        'O Dedé é o 3º da esquerda. A Debinha é a 4ª da direita. Arraste as etiquetas para os lugares deles.',
        'Primeiro ache o Dedé e a Debinha. Depois conte só quem está entre.',
        {
          mechanic: 'doispassos',
          stage: 'objeto',
          line: 15,
          dede: 3,
          debinha: 4,
          options: [6, 7, 8, 9],
        },
        {
          mechanic: 'doispassos',
          answer: 8,
          whys: [
            { value: 7, text: 'Conte as luzes entre os dois de novo.' },
            { value: 9, text: 'Contou um dos dois junto. Entre eles não conta nenhum.' },
            { value: 6, text: 'Tirou o Dedé e a Debinha duas vezes.' },
          ],
          explanation: 'Três de um lado, quatro do outro: sobram 8 no meio.',
        },
      ),
      round(
        'A Debinha tem 35 figurinhas. O Dedé tem 12 a mais que ela. Primeiro monte a barra do Dedé.',
        [
          'Primeiro descubra quanto o Dedé tem.',
          'Junte primeiro as dezenas das duas barras. Depois, as unidades.',
        ],
        {
          mechanic: 'doispassos',
          stage: 'desenho',
          lia: 35,
          more: 12,
          options: [82, 47, 70, 59],
        },
        {
          mechanic: 'doispassos',
          answer: 82,
          whys: [
            { value: 47, text: 'Esse é só o Dedé. A pergunta é dos dois juntos.' },
            { value: 70, text: 'Contou 35 duas vezes. O Dedé tem 12 a mais que a Debinha.' },
            { value: 59, text: 'O Dedé tem 35 e mais 12. Aqui ele só entrou com uma parte.' },
          ],
          explanation: 'Primeiro o Dedé: 47. Depois juntos: 82.',
        },
      ),
      round(
        'Três caixas iguais e mais 5 balas somam 26 balas. Quantas balas há em cada caixa?',
        'Tire as 5 balas soltas. O que sobra se reparte nas 3 caixas.',
        {
          mechanic: 'doispassos',
          stage: 'brinquedo',
          boxes: 3,
          loose: 5,
          total: 26,
          card: {
            options: numbers(21, 7, 31, 10, 8),
            toyPrompt: 'Use menos e mais: as três caixas mudam juntas. Chegue na marca do 26.',
          },
        },
        {
          mechanic: 'doispassos',
          explanation: 'Isso! 26 menos 5 dá 21. Repartindo em 3 caixas: 7 em cada.',
          card: {
            answer: 1,
            reasons: reasons(
              'Vinte e um são as três caixas juntas.',
              '',
              'Somou 26 e 5: as 5 balas saem.',
              'Repartiu em duas: são três caixas.',
              'Com 8 em cada caixa, daria 29.',
            ),
          },
        },
      ),
    ],
  },
]
