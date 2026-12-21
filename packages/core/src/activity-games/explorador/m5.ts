import { z } from 'zod'
import { card, cardSolution } from '../comum'
import {
  defineExplorador,
  xexplanation,
  xint,
  xnotYet,
  xok,
  xoptions,
  xshortText,
  xstage,
  xunique,
  xwhys,
} from './base'

/**
 * Explorador · acampamento 5: jogos E17–E18 (calendário e relógio, cartas D/U).
 *
 * Cada mecânica entra nas quatro listas do fim (o nome, a configuração, a jogada e a solução) e
 * na lógica. As listas ficam `as const` para os tipos das uniões em `../schemas` saírem certos.
 * A configuração de cada mecânica tem `card: card.optional()` (de `../comum`) e a solução,
 * `explanation` e `card: cardSolution.optional()`.
 */

const NOMES_DOS_DIAS = [
  'domingo',
  'segunda',
  'terça',
  'quarta',
  'quinta',
  'sexta',
  'sábado',
] as const

/** O dia da semana (0 = domingo) de um dia do mês. */
const diaDaSemana = (firstWeekday: number, day: number) => (((firstWeekday + day - 1) % 7) + 7) % 7

const porqueDe = (
  whys: readonly Readonly<{ value: number; text: string }>[] | undefined,
  value: number,
) => whys?.find((item) => item.value === value)?.text

// ── E17 Semanas e relógios ──
/**
 * O calendário do mês: 7 colunas (domingo a sábado), o sapo começa em `today` e pula um dia por
 * vez. Com `party` a pergunta é “quantos dias até a festa?” (cartas de número); com `jumps`, “que
 * dia da semana é depois de N pulos?” (cartas de dia da semana).
 */
const calendarioMes = z
  .strictObject({
    days: xint(28, 31),
    /** O dia da semana do dia 1 (0 = domingo). */
    firstWeekday: xint(0, 6),
    /** Hoje: o círculo e a casa de onde o sapo sai. */
    today: xint(1, 31),
    /** O dia da festa (o bolo). */
    party: xint(1, 31).optional(),
    /** Quantos pulos a pergunta pede (“daqui a 9 dias”). */
    jumps: xint(1, 30).optional(),
  })
  .readonly()
/** O relógio de ponteiros: a hora em que começa e até quantos minutos o ponteiro anda. */
const calendarioRelogio = z
  .strictObject({ hour: xint(1, 12), minute: xint(0, 55), max: xint(30, 180) })
  .readonly()
const calendarioConfig = z
  .strictObject({
    mechanic: z.literal('calendario'),
    stage: xstage,
    calendar: calendarioMes.optional(),
    clock: calendarioRelogio.optional(),
    /** A pergunta escrita no brinquedo (o Zappy fala junto). */
    question: xshortText,
    /** A segunda linha da pergunta, na cor do acampamento (“Que horas termina?”). */
    ask: xshortText.optional(),
    /** Cartas de número: quantos pulos (com `party`). */
    options: xoptions.optional(),
    /** Cartas de dia da semana (0 = domingo), com `jumps`. */
    weekdays: z.array(xint(0, 6)).min(2).max(4).refine(xunique).readonly().optional(),
    card: card.optional(),
  })
  .readonly()
const calendarioPlay = z
  .strictObject({
    mechanic: z.literal('calendario'),
    /** O dia em que o sapo está (0 no relógio). */
    day: xint(0, 31),
    /** Quantos minutos o ponteiro grande já andou (0 no calendário). */
    minutes: xint(0, 180),
    /** A carta escolhida: o número de pulos ou o dia da semana. */
    pick: xint(0, 999).nullable(),
  })
  .readonly()
const calendarioSolution = z
  .strictObject({
    mechanic: z.literal('calendario'),
    /** Os pulos até a festa, os minutos que passam ou o dia da semana (0 = domingo). */
    answer: xint(0, 999),
    whys: xwhys,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type CalendarioConfig = z.infer<typeof calendarioConfig>

/** A resposta que o calendário garante (os pulos, o dia da semana); `null` no relógio. */
function calendarioCerto(config: CalendarioConfig): number | null {
  const mes = config.calendar
  if (!mes) return null
  if (mes.party !== undefined) return mes.party - mes.today
  if (mes.jumps !== undefined) return diaDaSemana(mes.firstWeekday, mes.today + mes.jumps)
  return null
}

/** Como dizer a duração que a pergunta pede. */
function duracao(minutes: number): string {
  if (minutes === 30) return 'Meia hora são 30 minutos: metade da volta.'
  if (minutes === 60) return 'Uma hora são 60 minutos: a volta inteira.'
  if (minutes === 15) return 'Um quarto de hora são 15 minutos.'
  return `Precisa passar ${minutes} minutos.`
}

const calendario = defineExplorador(
  { config: calendarioConfig, play: calendarioPlay, solution: calendarioSolution },
  {
    label: 'Semanas e relógios',
    guide: {
      skill: 'Calendário e duração',
      home: 'Para contar dias, não se conta o dia de partida. Usem o calendário da casa para contar quantos dias faltam para um passeio.',
    },
    configIssue(config) {
      const mes = config.calendar
      const relogio = config.clock
      if (!mes === !relogio) return [['calendar'], 'Use o calendário ou o relógio, um deles.']
      if (config.card && config.stage !== 'brinquedo')
        return [['card'], 'O cartão é só na rodada do brinquedo.']
      if (config.stage === 'brinquedo' && !config.card)
        return [['card'], 'A rodada do brinquedo tem o cartão.']
      if (relogio) {
        if (relogio.minute % 5 || relogio.max % 5)
          return [['clock'], 'O ponteiro anda de 5 em 5 minutos.']
        if (config.options || config.weekdays)
          return [['options'], 'O relógio não tem cartas: gira o ponteiro.']
        if (config.card?.options.some((option) => option.kind === 'dia'))
          return [['card'], 'Dias da semana só no calendário.']
        return null
      }
      if (!mes) return null
      if (mes.today > mes.days) return [['calendar', 'today'], 'Hoje precisa estar no mês.']
      if ((mes.party === undefined) === (mes.jumps === undefined))
        return [['calendar'], 'Pergunte pela festa ou pelos pulos, um deles.']
      if (mes.party !== undefined) {
        if (mes.party <= mes.today || mes.party > mes.days)
          return [['calendar', 'party'], 'A festa vem depois de hoje, no mês.']
        if (!config.options || config.weekdays)
          return [['options'], 'Quantos dias até a festa: cartas de número.']
        if (config.card?.options.some((option) => option.kind !== 'numero'))
          return [['card'], 'Quantos dias: alternativas de número.']
      }
      if (mes.jumps !== undefined) {
        if (mes.today + mes.jumps > mes.days)
          return [['calendar', 'jumps'], 'O sapo precisa caber no mês.']
        if (!config.weekdays || config.options)
          return [['weekdays'], 'Que dia da semana: cartas de dia.']
        if (config.card?.options.some((option) => option.kind !== 'dia'))
          return [['card'], 'Que dia da semana: alternativas de dia.']
      }
      return null
    },
    solutionIssue(config, solution) {
      if (config.clock) {
        if (solution.answer <= 0 || solution.answer > config.clock.max || solution.answer % 5)
          return 'Os minutos da resposta precisam caber no relógio, de 5 em 5.'
        if (solution.whys?.some((item) => item.value === solution.answer || item.value % 5))
          return 'Os porquês são de minutos errados, de 5 em 5.'
        return null
      }
      const certo = calendarioCerto(config)
      if (certo !== solution.answer) return 'A resposta não bate com o calendário.'
      const cartas: readonly number[] = config.options ?? config.weekdays ?? []
      if (!cartas.includes(certo)) return 'A resposta certa precisa estar entre as cartas.'
      if (solution.whys?.some((item) => item.value === certo || !cartas.includes(item.value)))
        return 'Os porquês são das cartas erradas.'
      return null
    },
    cardExpected(config, options) {
      const certo = calendarioCerto(config)
      if (certo === null) return null
      const index = options.findIndex((option) =>
        config.calendar?.jumps !== undefined
          ? option.kind === 'dia' && option.day === certo
          : option.kind === 'numero' && option.value === certo,
      )
      return index >= 0 ? index : null
    },
    initialPlay: (config) => ({
      mechanic: 'calendario',
      day: config.calendar?.today ?? 0,
      minutes: 0,
      pick: null,
    }),
    playIssue(config, play) {
      const mes = config.calendar
      if (mes) {
        if (play.day < mes.today || play.day > mes.days) return 'O sapo saiu do mês.'
        if (play.minutes) return 'O calendário não tem ponteiro.'
        const cartas: readonly number[] = config.options ?? config.weekdays ?? []
        if (play.pick !== null && !cartas.includes(play.pick)) return 'Carta desconhecida.'
        return null
      }
      if (play.day || play.pick !== null) return 'O relógio não tem sapo nem cartas.'
      if (play.minutes > (config.clock?.max ?? 0) || play.minutes % 5)
        return 'O ponteiro anda de 5 em 5 minutos.'
      return null
    },
    answered: (config, play) => (config.clock ? play.minutes > 0 : play.pick !== null),
    evaluate(config, solution, play) {
      if (config.clock) {
        const minutes = play.minutes
        if (minutes === solution.answer) return xok(solution.explanation, `${minutes} minutos.`)
        if (minutes === 0)
          return xnotYet(
            'Toque em mais 5 minutos para girar o ponteiro grande.',
            'O ponteiro não andou.',
          )
        return xnotYet(
          porqueDe(solution.whys, minutes) ??
            `Passaram ${minutes} minutos. ${duracao(solution.answer)}`,
          `${minutes} minutos.`,
          ['arco'],
        )
      }
      const mes = config.calendar
      if (play.pick === null) return xnotYet('Escolha uma carta.', 'Sem carta.')
      const pulos = play.day - (mes?.today ?? 0)
      if (play.pick === solution.answer)
        return xok(solution.explanation, `Carta ${play.pick}. ${pulos} pulos.`)
      const carta = `carta-${play.pick}`
      if (mes?.jumps !== undefined) {
        const nome = NOMES_DOS_DIAS[play.pick] ?? ''
        return xnotYet(
          porqueDe(solution.whys, play.pick) ??
            (pulos === mes.jumps
              ? 'Olhe em que coluna o sapo parou.'
              : `Faça o sapo dar ${mes.jumps} pulos e olhe a coluna.`),
          `Carta ${nome}. ${pulos} pulos.`,
          [carta],
        )
      }
      // O erro mostra onde olhar: a casa de partida (contou o hoje) ou a festa (o dia, não os pulos).
      const marks = [carta]
      if (mes && play.pick === solution.answer + 1) marks.push(`dia-${mes.today}`)
      if (mes?.party !== undefined && play.pick === mes.party) marks.push(`dia-${mes.party}`)
      return xnotYet(
        porqueDe(solution.whys, play.pick) ??
          `Conte só os pulos do sapo, do dia ${mes?.today} até o dia ${mes?.party}.`,
        `Carta ${play.pick}. ${pulos} pulos.`,
        marks,
      )
    },
    hasCheckButton: (config) => Boolean(config.clock),
    // No calendário, escolher a carta já confere (pular de novo devolve a carta).
    decides: (config, before, after) =>
      !config.clock && after.pick !== null && after.pick !== before.pick,
  },
)

// ── E18 O maior número possível ──
const algarismosConfig = z
  .strictObject({
    mechanic: z.literal('algarismos'),
    stage: xstage,
    /** As cartas de algarismo na bandeja (todas diferentes, ao menos uma que não é zero). */
    cards: z.array(xint(0, 9)).min(2).max(4).refine(xunique).readonly(),
    /** Formar o maior ou o menor número de dois algarismos (dezena e unidade). */
    goal: z.enum(['maior', 'menor']),
    /** Depois de acertar, o quadro com todos os números possíveis (a prova de que não há melhor). */
    showAll: z.boolean().optional(),
    card: card.optional(),
  })
  .readonly()
const algarismosPlay = z
  .strictObject({
    mechanic: z.literal('algarismos'),
    /** A carta (índice em `cards`) na dezena e na unidade. */
    places: z.tuple([xint(0, 3).nullable(), xint(0, 3).nullable()]).readonly(),
  })
  .readonly()
const algarismosSolution = z
  .strictObject({
    mechanic: z.literal('algarismos'),
    answer: xint(10, 99),
    whys: xwhys,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()

/** O maior ou o menor número de dois algarismos com as cartas (sem zero na frente). */
function extremo(cards: readonly number[], goal: 'maior' | 'menor'): number {
  const sorted = [...cards].sort((a, b) => (goal === 'maior' ? b - a : a - b))
  const tens = sorted.find((value) => value !== 0) ?? 0
  const rest = [...sorted]
  rest.splice(rest.indexOf(tens), 1)
  return tens * 10 + (rest[0] ?? 0)
}

const algarismos = defineExplorador(
  { config: algarismosConfig, play: algarismosPlay, solution: algarismosSolution },
  {
    label: 'O maior número possível',
    guide: {
      skill: 'O maior e o menor',
      home: 'A maior carta vai nas dezenas. A criança pode tirar duas cartas de 0 a 9 e formar o maior número possível.',
    },
    configIssue(config) {
      if (config.cards.every((value) => value === 0))
        return [['cards'], 'Precisa de uma carta que não é zero.']
      if (config.card && config.stage !== 'brinquedo')
        return [['card'], 'O cartão é só na rodada do brinquedo.']
      if (config.stage === 'brinquedo' && !config.card)
        return [['card'], 'A rodada do brinquedo tem o cartão.']
      if (config.card?.options.some((option) => option.kind !== 'numero'))
        return [['card'], 'As alternativas são números.']
      if (config.showAll && config.cards.length > 3)
        return [['showAll'], 'O quadro mostra até seis números (três cartas).']
      return null
    },
    solutionIssue(config, solution) {
      if (solution.answer !== extremo(config.cards, config.goal))
        return `A resposta não é o ${config.goal} número com as cartas.`
      if (solution.whys?.some((item) => item.value === solution.answer))
        return 'Os porquês são dos números errados.'
      return null
    },
    cardExpected(config, options) {
      const certo = extremo(config.cards, config.goal)
      const index = options.findIndex(
        (option) => option.kind === 'numero' && option.value === certo,
      )
      return index >= 0 ? index : null
    },
    initialPlay: () => ({ mechanic: 'algarismos', places: [null, null] }),
    playIssue(config, play) {
      const [tens, units] = play.places
      if ([tens, units].some((index) => index !== null && index >= config.cards.length))
        return 'Carta desconhecida.'
      if (tens !== null && tens === units) return 'A mesma carta em duas casas.'
      return null
    },
    answered: (_config, play) => play.places.every((index) => index !== null),
    evaluate(config, solution, play) {
      const [tens, units] = play.places
      if (tens === null || units === null)
        return xnotYet('Ponha uma carta em cada casa: dezena e unidade.', 'Casa vazia.', [
          ...(tens === null ? ['casa-0'] : []),
          ...(units === null ? ['casa-1'] : []),
        ])
      const d = config.cards[tens] ?? 0
      const u = config.cards[units] ?? 0
      const n = d * 10 + u
      const summary = `Formou ${d}${u}.`
      if (n === solution.answer) return xok(solution.explanation, summary)
      if (d === 0)
        return xnotYet('Zero na frente não faz número de dois algarismos.', summary, ['casa-0'])
      const tensRight = d === Math.floor(solution.answer / 10)
      const mark = tensRight ? 'casa-1' : 'casa-0'
      const why = porqueDe(solution.whys, n)
      if (why) return xnotYet(why, summary, [mark])
      if (config.goal === 'maior')
        return xnotYet(
          tensRight
            ? `Você formou ${n}. Quase! Nas unidades, ponha a maior que sobrou.`
            : `Você formou ${n}. Dá para ser maior? Ponha a maior carta nas dezenas.`,
          summary,
          [mark],
        )
      return xnotYet(
        tensRight
          ? `Você formou ${n}. Dá para ser menor: ${
              config.cards.includes(0)
                ? 'ponha o zero nas unidades.'
                : 'nas unidades, a menor que sobrou.'
            }`
          : `Você formou ${n}. Dá para ser menor: nas dezenas, a menor carta que não é zero.`,
        summary,
        [mark],
      )
    },
    hasCheckButton: () => true,
  },
)

export const M5_MECHANICS = ['calendario', 'algarismos'] as const
export const M5_CONFIGS = [calendarioConfig, algarismosConfig] as const
export const M5_PLAYS = [calendarioPlay, algarismosPlay] as const
export const M5_SOLUTIONS = [calendarioSolution, algarismosSolution] as const
export const M5_LOGICA = { calendario, algarismos } as const
