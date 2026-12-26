import type { FaiscaCatalogActivity, FaiscaCatalogRound } from './catalog'
import { rodadaDoAno, textos } from './explorador/ano-rodadas'
import { EXPLORADOR_BASICO_STOPS } from './explorador-basico'
import type { FaiscaCardOption, FaiscaGameConfig, FaiscaGameSolution } from './schemas'

/**
 * Catálogo editorial do Explorador · Básico, acampamento 5 (com as soluções). Uso exclusivo do
 * gerador de manifesto, dos testes e da prévia local: nunca importe em código do navegador.
 *
 * E17 e E18 seguem os protótipos do canvas (`E17-Calendario`, `E18-MaiorNumero`). Desvio já
 * combinado: o mês do E17 tem 30 dias e começa no domingo (hoje, dia 3, é terça).
 */
const round = (
  prompt: string,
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
const days = (...values: number[]): FaiscaCardOption[] =>
  values.map((day) => ({ kind: 'dia', day }))

/** Porquês das alternativas erradas, na ordem A–E; a certa fica vazia. */
const reasons = (...items: string[]) => items

/** Porquês das cartas erradas fora do cartão (valor da carta → fala do Zappy). */
const whys = (...items: [number, string][]) => items.map(([value, text]) => ({ value, text }))

/** O que vem da trilha pública: título, habilidade, acampamento e o texto para a família. */
const stop = (number: number) => {
  const item = EXPLORADOR_BASICO_STOPS.find((entry) => entry.number === number)
  if (!item?.skill || !item.home) throw new Error(`Parada ausente: ${number}`)
  return { number, title: item.title, skill: item.skill, island: item.island, home: item.home }
}

/** O mês do calendário: 30 dias, o dia 1 é domingo. */
const MES = { days: 30, firstWeekday: 0 } as const

export const EXPLORADOR_M5_ACTIVITIES: readonly FaiscaCatalogActivity[] = [
  {
    ...stop(17),
    slug: 'semanas-e-relogios',
    rounds: [
      doAno(
        'Ontem foi terça. Leve cada dia da semana para o lugar dele.',
        [
          'Comece pela terça: ela vai em “ontem”. Que dia vem depois dela?',
          'Conte os dias que ainda vão passar: do 3 para o 4 é um dia.',
        ],
        rodadaDoAno(
          {
            tipo: 'separar',
            itens: textos('quarta', 'sexta', 'segunda', 'quinta', 'terça'),
            destinos: textos('anteontem', 'ontem', 'hoje', 'amanhã', 'depois de amanhã'),
            pistas: ['Ontem foi terça.'],
            unico: true,
          },
          'Isso! Faltam 7 dias. Uma semana tem 7 dias: a festa também cai na quarta.',
          {
            certo: [2, 4, 0, 3, 1],
            porItem: [
              'Ontem foi terça. Que dia vem logo depois da terça?',
              'Depois de amanhã é o segundo dia depois de hoje.',
              'Anteontem é o dia antes de ontem.',
              'Amanhã é o dia que vem logo depois de hoje.',
              'A pista diz onde fica a terça.',
            ],
            depois: 'Hoje é quarta, dia 3. A festa é no dia 10. Quantos dias faltam?',
            cartas: [
              ['7', ''],
              ['8', 'Contou o dia de hoje. Conte só os dias que faltam.'],
              ['10', 'Dez é o dia da festa. Conte do 3 até o 10.'],
            ],
          },
        ),
      ),
      round(
        'A aula começa às 9h30 e dura meia hora. Gire o ponteiro grande. Que horas termina?',
        'Meia hora é metade da volta do ponteiro grande: 30 minutos.',
        {
          mechanic: 'calendario',
          stage: 'desenho',
          clock: { hour: 9, minute: 30, max: 90 },
          question: 'A aula começa às 9h30 e dura meia hora.',
          ask: 'Que horas termina?',
        },
        {
          mechanic: 'calendario',
          answer: 30,
          whys: whys([60, 'Isso é uma hora inteira. Meia hora é metade da volta.']),
          explanation: 'Isso! Meia hora depois das 9h30 são 10h.',
        },
      ),
      round(
        'Hoje é quarta-feira. Que dia será daqui a 9 dias?',
        'Sete pulos voltam para a quarta. Faltam mais dois.',
        {
          mechanic: 'calendario',
          stage: 'brinquedo',
          calendar: { ...MES, today: 4, jumps: 9 },
          question: 'Depois de 9 pulos, que dia da semana é?',
          weekdays: [4, 5, 6],
          card: {
            options: days(4, 5, 3, 6, 0),
            toyPrompt: 'Hoje é quarta, dia 4. Faça o sapo pular 9 dias e escolha o dia da semana.',
          },
        },
        {
          mechanic: 'calendario',
          answer: 5,
          explanation: 'Isso! Sete dias voltam à quarta, mais dois: sexta-feira.',
          card: {
            answer: 1,
            reasons: reasons(
              'Contou o dia de hoje como pulo.',
              '',
              'Essa é com 7 dias.',
              'Sábado é daqui a 10 dias. Contou um pulo a mais.',
              'Domingo é daqui a 11 dias. Contou dois pulos a mais.',
            ),
          },
        },
      ),
    ],
  },
  {
    ...stop(18),
    slug: 'o-maior-numero-possivel',
    rounds: [
      round(
        'Forme o maior número com duas cartas. Ponha uma carta em cada casa.',
        'A casa das dezenas vale mais. Que carta vai lá?',
        { mechanic: 'algarismos', stage: 'objeto', cards: [3, 8, 5], goal: 'maior', showAll: true },
        {
          mechanic: 'algarismos',
          answer: 85,
          explanation: 'Oitenta e cinco é o maior: nenhum número passa dele.',
        },
      ),
      round(
        'Agora forme o menor número de dois algarismos.',
        'Nas dezenas, a menor carta que não é zero.',
        { mechanic: 'algarismos', stage: 'desenho', cards: [0, 6, 2], goal: 'menor' },
        {
          mechanic: 'algarismos',
          answer: 20,
          whys: whys([26, 'Você formou 26. Dá para ser menor: ponha o zero nas unidades.']),
          explanation: 'Vinte! O zero fica nas unidades.',
        },
      ),
      round(
        'Com as cartas 4, 0 e 7, qual é o maior número de dois algarismos?',
        'A maior carta vai nas dezenas. Depois, a maior que sobrou.',
        {
          mechanic: 'algarismos',
          stage: 'brinquedo',
          cards: [4, 0, 7],
          goal: 'maior',
          card: {
            options: numbers(70, 47, 74, 40, 407),
            toyPrompt: 'Forme o maior número com as cartas 4, 0 e 7.',
          },
        },
        {
          mechanic: 'algarismos',
          answer: 74,
          whys: whys([70, 'Sobrou o 4, que é maior que o 0.']),
          explanation: 'Isso! O 7 nas dezenas e o 4 nas unidades: 74.',
          card: {
            answer: 2,
            reasons: reasons(
              'Sobrou o 4, que é maior que o 0.',
              'A maior carta vai nas dezenas.',
              '',
              'Dá para ser maior.',
              'Esse tem três algarismos.',
            ),
          },
        },
      ),
    ],
  },
]
