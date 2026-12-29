import type { FaiscaCatalogActivity, FaiscaCatalogRound } from './catalog'
import { EXPLORADOR_INTERMEDIARIO_STOPS } from './explorador-intermediario'
import type { FaiscaCardOption, FaiscaGameConfig, FaiscaGameSolution } from './schemas'

/**
 * Catálogo editorial do Explorador · Intermediário, acampamento 5 (com as soluções). Uso exclusivo
 * do gerador de manifesto, dos testes e da prévia local: nunca importe em código do navegador.
 *
 * I17 e I18 seguem os protótipos do canvas (`I17-Virada`, `I18-Melhor`): as falas, as dicas, os
 * porquês e os números são os deles.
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

/** Porquês das alternativas erradas, na ordem A–E; a certa fica vazia. */
const reasons = (...items: string[]) => items

/** O que vem da trilha pública: título, habilidade, acampamento e o texto para a família. */
const stop = (number: number) => {
  const item = EXPLORADOR_INTERMEDIARIO_STOPS.find((entry) => entry.number === number)
  if (!item?.skill || !item.home) throw new Error(`Parada ausente: ${number}`)
  return { number, title: item.title, skill: item.skill, island: item.island, home: item.home }
}

export const EXPLORADOR_I5_ACTIVITIES: readonly FaiscaCatalogActivity[] = [
  {
    ...stop(17),
    slug: 'virar-o-mes-passar-da-hora',
    rounds: [
      round(
        'Hoje é 26 de abril. A viagem é daqui a 10 dias. Faça o sapo pular. Em que dia ela cai?',
        'Abril acaba no 30. Depois vem o 1º de maio.',
        {
          mechanic: 'virada',
          stage: 'objeto',
          // Abril tem 30 dias e o dia 1 é quarta.
          calendar: { month: 4, firstWeekday: 3, today: 26, jumps: 10, event: 'A viagem' },
          ask: 'Em que dia ela cai?',
        },
        {
          mechanic: 'virada',
          date: { sheet: 1, day: 6 },
          explanation: 'Quatro pulos até o 30 de abril, mais seis em maio: dia 6!',
        },
      ),
      round(
        'O passeio começa às 9h45 e dura 85 minutos. Ande com o relógio. A que horas termina?',
        'Primeiro chegue às 10h: são 15 minutos.',
        {
          mechanic: 'virada',
          stage: 'desenho',
          clock: { hour: 9, minute: 45, max: 180 },
          question: 'Começa às 9h45 e dura 85 minutos.',
          ask: 'A que horas termina?',
        },
        {
          mechanic: 'virada',
          minutes: 85,
          explanation: 'Quinze minutos até as 10h, mais setenta: 11h10.',
        },
      ),
      round(
        'A sessão começa às 8h35 e termina às 10h10. Quantos minutos ela dura?',
        'Das 8h35 até as 9h são 25 minutos. Depois conte até as 10h.',
        {
          mechanic: 'virada',
          stage: 'brinquedo',
          clock: {
            hour: 8,
            minute: 35,
            max: 180,
            end: { hour: 10, minute: 10 },
            event: 'A sessão',
          },
          question: 'Começa às 8h35 e termina às 10h10.',
          ask: 'Quantos minutos?',
          card: {
            options: numbers(175, 95, 85, 125, 35),
            toyPrompt:
              'O relógio está em 8h35. Ande com o ponteiro até as 10h10 e veja os minutos.',
          },
        },
        {
          mechanic: 'virada',
          explanation: 'Isso! 25 até as 9h, 60 até as 10h e mais 10: 95 minutos.',
          card: {
            answer: 1,
            reasons: reasons(
              'Fez conta de número comum. Uma hora tem 60 minutos, não 100!',
              '',
              'Das 8h35 às 9h são 25 minutos, não 15.',
              'Passou. Das 8h35 às 10h35 já são 120 minutos, e ela termina antes.',
              'Olhou só os minutos.',
            ),
          },
        },
      ),
    ],
  },
  {
    ...stop(18),
    slug: 'nenhum-e-melhor',
    rounds: [
      round(
        'Forme o maior número par com as cartas 3, 8 e 5. Arraste ou toque na carta e depois na casa.',
        'Um número par termina em 0, 2, 4, 6 ou 8.',
        { mechanic: 'melhor', stage: 'objeto', goal: 'par', cards: [3, 8, 5] },
        {
          mechanic: 'melhor',
          answer: 538,
          explanation: 'Par termina em 8. O maior que sobra é 538.',
        },
      ),
      round(
        'Com 12 quadradinhos, faça todos os retângulos. Mude a largura e guarde cada um no álbum.',
        [
          'Tente larguras 1, 2, 3…',
          'Compare quantos palitos cada retângulo do álbum tem em volta.',
        ],
        { mechanic: 'melhor', stage: 'desenho', goal: 'retangulos', area: 12 },
        {
          mechanic: 'melhor',
          answer: 14,
          explanation: 'Contornos 26, 16 e 14. O 3 por 4 é o menor, e não falta nenhum!',
        },
      ),
      round(
        'Com as cartas 5, 0, 2 e 7, faço o maior e o menor número de três algarismos. Qual é a diferença entre eles?',
        'O maior: cartas grandes na frente. O menor não começa com zero.',
        {
          mechanic: 'melhor',
          stage: 'brinquedo',
          goal: 'diferenca',
          cards: [5, 0, 2, 7],
          card: {
            options: numbers(727, 752, 547, 205, 482),
            toyPrompt: 'Monte o maior número na fileira de cima e o menor na de baixo.',
          },
        },
        {
          mechanic: 'melhor',
          answer: 547,
          explanation: 'Isso! 752 menos 205 dá 547.',
          card: {
            answer: 2,
            reasons: reasons(
              'O menor não começa com zero: é 205, não 25.',
              'Esse é só o maior.',
              '',
              'Esse é só o menor.',
              'O menor é 205, não 270.',
            ),
          },
        },
      ),
    ],
  },
]
