import { z } from 'zod'
import { card, cardSolution } from '../comum'
import {
  defineExplorador,
  xachados,
  xexplanation,
  xint,
  xnotYet,
  xok,
  xshortText,
  xstage,
  xunique,
} from './base'

/**
 * Explorador · Intermediário · acampamento 5 (Tempo e extremos): jogos I17–I18, como os
 * protótipos do canvas (`I17-Virada`, `I18-Melhor`).
 *
 * Cada mecânica entra nas quatro listas do fim (o nome, a configuração, a jogada e a solução) e
 * na lógica. As listas ficam `as const` para os tipos das uniões em `../schemas` saírem certos.
 */

// ── I17 Virar o mês, passar da hora ──

/** Os nomes dos meses (1 = janeiro). */
export const VIRADA_MESES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
] as const
/** Quantos dias tem cada mês (fevereiro com 28). */
export const VIRADA_DIAS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const

/** O mês seguinte (dezembro → janeiro). */
export const viradaSeguinte = (month: number) => (month % 12) + 1
export const viradaNome = (month: number) => VIRADA_MESES[month - 1] ?? ''
export const viradaDiasDo = (month: number) => VIRADA_DIAS[month - 1] ?? 30

/** A hora do relógio como o canvas escreve: 9h45, 10h, 11h10. */
export function viradaHora(total: number): string {
  const h = Math.floor(total / 60)
  const m = total % 60
  return `${h}h${m ? String(m).padStart(2, '0') : ''}`
}

/**
 * O calendário que vira o mês: a folha de hoje e a seguinte. O sapo sai de `today` e pula um dia
 * por vez; depois do último dia a folha vira para o mês seguinte.
 */
const viradaMes = z
  .strictObject({
    /** O mês da folha de hoje (1 = janeiro). */
    month: xint(1, 12),
    /** O dia da semana do dia 1 (0 = domingo). */
    firstWeekday: xint(0, 6),
    today: xint(1, 31),
    /** Daqui a quantos dias (o enunciado: “a viagem é daqui a 10 dias”). */
    jumps: xint(1, 31),
    /** Quem tem data (“A viagem”): entra na pergunta, no botão e nos porquês. */
    event: z.string().trim().min(1).max(40),
  })
  .readonly()
/** O relógio de ponteiros: a hora em que começa e até quantos minutos anda. */
const viradaRelogio = z
  .strictObject({
    hour: xint(0, 23),
    minute: xint(0, 55),
    max: xint(30, 180),
    /** No brinquedo do cartão: até onde andar (está no enunciado do cartão). */
    end: z
      .strictObject({ hour: xint(0, 23), minute: xint(0, 55) })
      .readonly()
      .optional(),
    /** Quem tem horário, na figura do cartão (“A sessão”). */
    event: z.string().trim().min(1).max(40).optional(),
  })
  .readonly()
const viradaData = z.strictObject({ sheet: xint(0, 1), day: xint(1, 31) }).readonly()
const viradaConfig = z
  .strictObject({
    mechanic: z.literal('virada'),
    stage: xstage,
    calendar: viradaMes.optional(),
    clock: viradaRelogio.optional(),
    /** A pergunta escrita ao lado do relógio (“Começa às 9h45 e dura 85 minutos.”). */
    question: xshortText.optional(),
    /** A segunda linha, na cor do acampamento (“A que horas termina?”). */
    ask: xshortText.optional(),
    card: card.optional(),
  })
  .readonly()
const viradaPlay = z
  .strictObject({
    mechanic: z.literal('virada'),
    /** Quantos pulos o sapo deu desde hoje. */
    jumps: xint(0, 62),
    /** Quantos minutos o relógio andou. */
    minutes: xint(0, 180),
    /** O dia que a criança respondeu: a folha (0 = a de hoje, 1 = a seguinte) e o dia. */
    pick: viradaData.nullable(),
  })
  .readonly()
const viradaSolution = z
  .strictObject({
    mechanic: z.literal('virada'),
    /** O calendário: o dia em que cai. */
    date: viradaData.optional(),
    /** O relógio: quantos minutos andar. */
    minutes: xint(5, 180).optional(),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type ViradaConfig = z.infer<typeof viradaConfig>
type ViradaMes = z.infer<typeof viradaMes>

/** Onde o sapo está depois de `jumps` pulos: a folha e o dia. */
export function viradaPosicao(mes: ViradaMes, jumps: number) {
  const dias = viradaDiasDo(mes.month)
  const dia = mes.today + jumps
  return dia <= dias ? { sheet: 0, day: dia } : { sheet: 1, day: dia - dias }
}
/** Quantos pulos até um dia (negativo antes de hoje). */
export function viradaPulosAte(mes: ViradaMes, sheet: number, day: number) {
  return sheet === 0 ? day - mes.today : viradaDiasDo(mes.month) - mes.today + day
}
/** O máximo de pulos: até o fim da folha seguinte. */
export const viradaMaxPulos = (mes: ViradaMes) =>
  viradaDiasDo(mes.month) - mes.today + viradaDiasDo(viradaSeguinte(mes.month))

const inicioDo = (clock: NonNullable<ViradaConfig['clock']>) => clock.hour * 60 + clock.minute
const fimDo = (clock: NonNullable<ViradaConfig['clock']>) =>
  clock.end ? clock.end.hour * 60 + clock.end.minute - inicioDo(clock) : null
const minusculo = (text: string) => text.charAt(0).toLowerCase() + text.slice(1)
const maiusculo = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

const virada = defineExplorador(
  { config: viradaConfig, play: viradaPlay, solution: viradaSolution },
  {
    label: 'Virar o mês, passar da hora',
    guide: {
      skill: 'Datas que viram o mês e durações',
      home: 'No relógio de ponteiros da casa: “o desenho começa agora e dura 45 minutos; que horas acaba?”.',
    },
    configIssue(config) {
      const mes = config.calendar
      const relogio = config.clock
      if (!mes === !relogio) return [['calendar'], 'Use o calendário ou o relógio, um deles.']
      if (config.card && config.stage !== 'brinquedo')
        return [['card'], 'O cartão é só na rodada do brinquedo.']
      if (config.stage === 'brinquedo' && !config.card)
        return [['card'], 'A rodada do brinquedo tem o cartão.']
      if (config.card?.options.some((option) => option.kind !== 'numero'))
        return [['card'], 'As alternativas são números.']
      if (mes) {
        if (mes.today > viradaDiasDo(mes.month)) return [['calendar', 'today'], 'Hoje fora do mês.']
        if (mes.jumps > viradaMaxPulos(mes))
          return [['calendar', 'jumps'], 'O sapo precisa caber nas duas folhas.']
        if (config.card) return [['card'], 'O brinquedo do cartão é o relógio.']
        return null
      }
      if (!relogio) return null
      if (!config.question) return [['question'], 'O relógio tem a pergunta escrita.']
      if (relogio.minute % 5 || relogio.max % 5)
        return [['clock'], 'O relógio anda de 5 em 5 minutos.']
      const fim = fimDo(relogio)
      if (relogio.end && !config.card) return [['clock', 'end'], 'O fim é do brinquedo do cartão.']
      if (config.card && fim === null) return [['clock', 'end'], 'O brinquedo precisa do fim.']
      if (fim !== null && (fim <= 0 || fim > relogio.max || fim % 5))
        return [['clock', 'end'], 'O fim precisa caber no relógio, de 5 em 5.']
      return null
    },
    solutionIssue(config, solution) {
      const mes = config.calendar
      if (mes) {
        const alvo = viradaPosicao(mes, mes.jumps)
        if (solution.minutes !== undefined) return 'O calendário não tem minutos.'
        if (solution.date?.sheet !== alvo.sheet || solution.date.day !== alvo.day)
          return 'O dia da resposta não bate com o calendário.'
        return null
      }
      if (solution.date) return 'O relógio não tem data.'
      if (config.card) return null
      const max = config.clock?.max ?? 0
      if (solution.minutes === undefined || solution.minutes > max || solution.minutes % 5)
        return 'Os minutos da resposta precisam caber no relógio, de 5 em 5.'
      return null
    },
    cardExpected(config, options) {
      const fim = config.clock ? fimDo(config.clock) : null
      if (fim === null) return null
      const index = options.findIndex((option) => option.kind === 'numero' && option.value === fim)
      return index >= 0 ? index : null
    },
    initialPlay: () => ({ mechanic: 'virada', jumps: 0, minutes: 0, pick: null }),
    playIssue(config, play) {
      const mes = config.calendar
      if (mes) {
        if (play.minutes) return 'O calendário não tem ponteiro.'
        if (play.jumps > viradaMaxPulos(mes)) return 'O sapo saiu das folhas.'
        const pick = play.pick
        if (pick) {
          const dias = viradaDiasDo(pick.sheet ? viradaSeguinte(mes.month) : mes.month)
          if (pick.day > dias) return 'Esse dia não existe no mês.'
        }
        return null
      }
      if (play.jumps || play.pick) return 'O relógio não tem sapo.'
      if (play.minutes > (config.clock?.max ?? 0) || play.minutes % 5)
        return 'O relógio anda de 5 em 5 minutos.'
      return null
    },
    answered: (config, play) => (config.clock ? play.minutes > 0 : play.pick !== null),
    evaluate(config, solution, play) {
      const mes = config.calendar
      if (mes) {
        const pick = play.pick
        const evento = minusculo(mes.event)
        if (!pick)
          return xnotYet(
            `Pule com o sapo e toque em “${mes.event} é aqui!”.`,
            `Sem resposta. ${play.jumps} pulos.`,
          )
        const alvo = solution.date ?? viradaPosicao(mes, mes.jumps)
        const proximo = viradaSeguinte(mes.month)
        const nomeDe = (sheet: number) => viradaNome(sheet ? proximo : mes.month)
        const summary = `Respondeu ${pick.day} de ${nomeDe(pick.sheet)}. ${play.jumps} pulos.`
        if (pick.sheet === alvo.sheet && pick.day === alvo.day)
          return xok(solution.explanation, summary)
        const dia = `dia-${pick.sheet}-${pick.day}`
        if (alvo.sheet === 1 && pick.sheet === 0)
          return xnotYet(
            `${maiusculo(viradaNome(mes.month))} tem ${viradaDiasDo(mes.month)} dias: ${evento} cai em ${viradaNome(proximo)}.`,
            summary,
            ['mes', dia],
          )
        const falta = viradaPulosAte(mes, pick.sheet, pick.day) - mes.jumps
        if (falta === -1) return xnotYet('Contou o dia de hoje como pulo.', summary, ['pulos', dia])
        if (falta === 1) return xnotYet('Pulou um a mais.', summary, ['pulos', dia])
        return xnotYet(
          falta < 0
            ? `Ainda faltam pulos: ${evento} é daqui a ${mes.jumps} dias.`
            : `Passou: são só ${mes.jumps} pulos.`,
          summary,
          ['pulos', dia],
        )
      }
      const m = play.minutes
      const alvo = solution.minutes ?? 0
      const agora = config.clock ? viradaHora(inicioDo(config.clock) + m) : ''
      const summary = `${m} minutos: ${agora}.`
      if (m === alvo) return xok(solution.explanation, summary)
      return xnotYet(
        m < alvo ? `Passaram só ${m} minutos. Faltam ${alvo - m}.` : `Passou: já são ${m} minutos.`,
        summary,
        ['arco'],
      )
    },
    hasCheckButton: (config) => Boolean(config.clock),
    // No calendário, responder (“A viagem é aqui!” ou tocar num dia) já confere.
    decides: (config, before, after) =>
      !config.clock &&
      after.pick !== null &&
      (before.pick?.sheet !== after.pick.sheet || before.pick?.day !== after.pick.day),
  },
)

// ── I18 Nenhum é melhor ──

/** Uma fileira de três casas (centenas, dezenas, unidades): o índice da carta em `cards`. */
const melhorFileira = z.tuple([xint(0, 3).nullable(), xint(0, 3).nullable(), xint(0, 3).nullable()])
const melhorConfig = z
  .strictObject({
    mechanic: z.literal('melhor'),
    stage: xstage,
    /**
     * par: o maior número par com as cartas (uma fileira); retangulos: todos os retângulos com
     * `area` quadradinhos e o de menor contorno; diferenca: o maior e o menor (duas fileiras).
     */
    goal: z.enum(['par', 'retangulos', 'diferenca']),
    /** As cartas de algarismo (todas diferentes). */
    cards: z.array(xint(0, 9)).min(3).max(4).refine(xunique).readonly().optional(),
    /** Quantos quadradinhos (os retângulos). */
    area: xint(4, 24).optional(),
    card: card.optional(),
  })
  .readonly()
const melhorPlay = z
  .strictObject({
    mechanic: z.literal('melhor'),
    /** As fileiras de casas: uma (par) ou duas (o maior em cima, o menor embaixo). */
    rows: z.array(melhorFileira.readonly()).max(2).readonly(),
    /** A largura do retângulo na malha. */
    width: xint(1, 24),
    /** Os retângulos guardados no álbum (`3x4`: o lado menor primeiro). */
    album: xachados,
    /** O retângulo do álbum escolhido como o de menor contorno. */
    pick: z.string().trim().min(1).max(12).nullable(),
  })
  .readonly()
const melhorSolution = z
  .strictObject({
    mechanic: z.literal('melhor'),
    /** par: o número; retangulos: o menor contorno; diferenca: maior − menor. */
    answer: xint(0, 999),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type MelhorConfig = z.infer<typeof melhorConfig>

/** Os números de três algarismos com as cartas (sem zero na frente), do maior para o menor. */
export function melhorNumeros(cards: readonly number[]): number[] {
  const out = new Set<number>()
  cards.forEach((c, i) => {
    if (c === 0) return
    cards.forEach((d, j) => {
      if (j === i) return
      cards.forEach((u, k) => {
        if (k !== i && k !== j) out.add(c * 100 + d * 10 + u)
      })
    })
  })
  return [...out].sort((a, b) => b - a)
}
/** Os pares, do maior para o menor. */
export const melhorPares = (cards: readonly number[]) =>
  melhorNumeros(cards).filter((n) => n % 2 === 0)

/** Os retângulos com `area` quadradinhos: a chave `3x4` (o lado menor primeiro). */
export function melhorRetangulos(area: number): string[] {
  const out: string[] = []
  for (let a = 1; a * a <= area; a++) if (area % a === 0) out.push(`${a}x${area / a}`)
  return out
}
export function melhorLados(key: string): [number, number] {
  const [a, b] = key.split('x').map(Number)
  return [a ?? 0, b ?? 0]
}
export const melhorChave = (w: number, h: number) => `${Math.min(w, h)}x${Math.max(w, h)}`
export const melhorContorno = (key: string) => {
  const [a, b] = melhorLados(key)
  return 2 * (a + b)
}

/** A resposta que as cartas ou os quadradinhos garantem. */
function melhorCerto(config: MelhorConfig): number | null {
  if (config.goal === 'retangulos') {
    const contornos = melhorRetangulos(config.area ?? 0).map(melhorContorno)
    return contornos.length ? Math.min(...contornos) : null
  }
  const cards = config.cards ?? []
  if (config.goal === 'par') return melhorPares(cards)[0] ?? null
  const todos = melhorNumeros(cards)
  const maior = todos[0]
  const menor = todos.at(-1)
  return maior === undefined || menor === undefined ? null : maior - menor
}

/** O número de uma fileira cheia (`null` com casa vazia). */
export function melhorValor(
  cards: readonly number[],
  fileira: readonly (number | null)[] | undefined,
): number | null {
  if (!fileira?.length || fileira.some((i) => i === null)) return null
  return fileira.reduce<number>((total, i) => total * 10 + (cards[i ?? 0] ?? 0), 0)
}

const melhor = defineExplorador(
  { config: melhorConfig, play: melhorPlay, solution: melhorSolution },
  {
    label: 'Nenhum é melhor',
    guide: {
      skill: 'Maior, menor e todos os casos',
      home: 'Com 12 tampinhas, montem todos os retângulos possíveis e contem o contorno.',
    },
    configIssue(config) {
      if (config.card && config.stage !== 'brinquedo')
        return [['card'], 'O cartão é só na rodada do brinquedo.']
      if (config.stage === 'brinquedo' && !config.card)
        return [['card'], 'A rodada do brinquedo tem o cartão.']
      if (config.card?.options.some((option) => option.kind !== 'numero'))
        return [['card'], 'As alternativas são números.']
      if (config.goal === 'retangulos') {
        if (!config.area || config.cards) return [['area'], 'Os retângulos têm só a área.']
        if (config.area > 12) return [['area'], 'A malha cabe até 12 quadradinhos.']
        return null
      }
      if (!config.cards || config.area) return [['cards'], 'Este jogo usa cartas.']
      if (config.goal === 'par') {
        if (config.cards.length !== 3) return [['cards'], 'O maior par usa três cartas.']
        if (!melhorPares(config.cards).length) return [['cards'], 'Precisa de uma carta par.']
      }
      if (melhorNumeros(config.cards).length < 2)
        return [['cards'], 'Precisa de cartas que não são zero.']
      return null
    },
    solutionIssue(config, solution) {
      if (melhorCerto(config) !== solution.answer) return 'A resposta não bate com as cartas.'
      return null
    },
    cardExpected(config, options) {
      const certo = melhorCerto(config)
      const index = options.findIndex(
        (option) => option.kind === 'numero' && option.value === certo,
      )
      return index >= 0 ? index : null
    },
    initialPlay: (config) => ({
      mechanic: 'melhor',
      rows:
        config.goal === 'par'
          ? [[null, null, null]]
          : config.goal === 'diferenca'
            ? [
                [null, null, null],
                [null, null, null],
              ]
            : [],
      width: 1,
      album: [],
      pick: null,
    }),
    playIssue(config, play) {
      if (config.goal === 'retangulos') {
        if (play.rows.length) return 'Os retângulos não têm cartas.'
        if (play.width > (config.area ?? 0)) return 'Largura fora da malha.'
        const validos = melhorRetangulos(config.area ?? 0)
        if (play.album.some((key) => !validos.includes(key))) return 'Retângulo desconhecido.'
        if (play.pick !== null && !play.album.includes(play.pick)) return 'Fora do álbum.'
        return null
      }
      if (play.rows.length !== (config.goal === 'par' ? 1 : 2)) return 'Fileiras erradas.'
      if (play.album.length || play.pick !== null) return 'As cartas não têm álbum.'
      const n = config.cards?.length ?? 0
      for (const fileira of play.rows) {
        const usadas = fileira.filter((i) => i !== null)
        if (usadas.some((i) => i >= n)) return 'Carta desconhecida.'
        if (!xunique(usadas)) return 'A mesma carta em duas casas.'
      }
      return null
    },
    answered: (config, play) =>
      config.goal === 'retangulos'
        ? play.pick !== null
        : play.rows.length > 0 && play.rows.every((fileira) => fileira.every((i) => i !== null)),
    evaluate(config, solution, play) {
      if (config.goal === 'retangulos') {
        const todos = melhorRetangulos(config.area ?? 0)
        const faltam = todos.filter((key) => !play.album.includes(key))
        if (faltam.length)
          return xnotYet(
            'Ainda falta retângulo no álbum. Tente larguras 1, 2, 3…',
            `${play.album.length} de ${todos.length} no álbum.`,
          )
        const pick = play.pick
        if (!pick) return xnotYet('Toque no retângulo de menor contorno, no álbum.', 'Sem escolha.')
        const [a, b] = melhorLados(pick)
        const contorno = melhorContorno(pick)
        const summary = `Escolheu ${a} por ${b} (contorno ${contorno}).`
        if (contorno === solution.answer) return xok(solution.explanation, summary)
        const maior = Math.max(...todos.map(melhorContorno))
        return xnotYet(
          contorno === maior
            ? `Esse tem o maior contorno: ${contorno}.`
            : `Contorno ${contorno}: tem um menor.`,
          summary,
          [`album-${pick}`],
        )
      }
      const cards = config.cards ?? []
      const vazias = play.rows.flatMap((fileira, l) =>
        fileira.flatMap((i, k) => (i === null ? [`casa-${l}-${k}`] : [])),
      )
      if (config.goal === 'par') {
        const n = melhorValor(cards, play.rows[0])
        if (n === null) return xnotYet('Ponha as três cartas nas casas.', 'Casa vazia.', vazias)
        const summary = `Formou ${n}.`
        if (n === solution.answer) return xok(solution.explanation, summary)
        const u = n % 10
        if (u % 2 === 0) return xnotYet('É par, mas dá para ser maior.', summary, ['casa-0-0'])
        if (n === melhorNumeros(cards)[0])
          return xnotYet(`É o maior, mas não é par: termina em ${u}.`, summary, ['casa-0-2'])
        return xnotYet(`Não é par: termina em ${u}.`, summary, ['casa-0-2'])
      }
      const maior = melhorValor(cards, play.rows[0])
      const menor = melhorValor(cards, play.rows[1])
      if (maior === null || menor === null)
        return xnotYet('Ponha três cartas em cada fileira.', 'Casa vazia.', vazias)
      const todos = melhorNumeros(cards)
      const summary = `Maior ${maior}, menor ${menor}.`
      if (maior !== todos[0])
        return xnotYet('Dá para fazer um maior: as cartas maiores na frente.', summary, [
          'fileira-0',
        ])
      if (cards[play.rows[1]?.[0] ?? 0] === 0)
        return xnotYet('O menor não começa com zero: zero na frente não vale.', summary, [
          'fileira-1',
        ])
      if (menor !== todos.at(-1))
        return xnotYet('Dá para fazer um menor: a menor carta que não é zero na frente.', summary, [
          'fileira-1',
        ])
      return xok(solution.explanation, `${summary} Diferença ${maior - menor}.`)
    },
    hasCheckButton: (config) => config.goal !== 'retangulos',
    // Nos retângulos, tocar no álbum (com todos achados) já confere.
    decides: (config, before, after) =>
      config.goal === 'retangulos' && after.pick !== null && after.pick !== before.pick,
  },
)

export const I5_MECHANICS = ['virada', 'melhor'] as const
export const I5_CONFIGS = [viradaConfig, melhorConfig] as const
export const I5_PLAYS = [viradaPlay, melhorPlay] as const
export const I5_SOLUTIONS = [viradaSolution, melhorSolution] as const
export const I5_LOGICA = { virada, melhor } as const
