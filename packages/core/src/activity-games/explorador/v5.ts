import { z } from 'zod'
import { card, cardSolution } from '../comum'
import type { FaiscaGameEvaluation } from '../evaluate'
import {
  defineExplorador,
  exploradorPrimeiroAPlaca,
  xachados,
  xconcordaCom,
  xconcordou,
  xescolheuPorque,
  xexplanation,
  xfalaCerta,
  xint,
  xnotYet,
  xok,
  xoptions,
  xplaca,
  xporque,
  xporqueAvalia,
  xporqueEscolha,
  xporqueIssue,
  xporqueSolucao,
  xshortText,
  xstage,
  xveredito,
  xwhys,
} from './base'
import {
  melhorChave,
  melhorContorno,
  melhorLados,
  melhorRetangulos,
  viradaDiasDo,
  viradaNome,
  viradaSeguinte,
} from './i5'

/**
 * Explorador · Avançado · acampamento 5 (Tempo e extremos): jogos V17–V18, como os protótipos do
 * canvas “Matemática · Explorador · Avançado” (`V17-DiasDatas`, `V18-Contorno`).
 *
 * Cada mecânica entra nas quatro listas do fim (o nome, a configuração, a jogada e a solução) e
 * na lógica. As listas ficam `as const` para os tipos das uniões em `../schemas` saírem certos.
 */

const picked = (before: number | null | undefined, after: number | null | undefined) =>
  after != null && after !== before
const whyOf = (whys: readonly { value: number; text: string }[] | undefined, value: number) =>
  whys?.find((item) => item.value === value)?.text
const PALAVRAS = [
  'zero',
  'um',
  'dois',
  'três',
  'quatro',
  'cinco',
  'seis',
  'sete',
  'oito',
  'nove',
  'dez',
]
const extenso = (n: number) => PALAVRAS[n] ?? String(n)
const maiuscula = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
/** “38, 22 e 18”. */
const lista = (itens: readonly string[]) =>
  itens.length > 1 ? `${itens.slice(0, -1).join(', ')} e ${itens.at(-1)}` : (itens[0] ?? '')
/**
 * Quando o acerto principal pede o porquê (sem escolha ainda), o Zappy comenta o que o material
 * mostrou antes da pergunta (“Cinco pulos! Mas são 6 datas. Por que…”).
 */
const comPrefixo = (
  prefixo: string,
  avaliacao: FaiscaGameEvaluation,
  escolha: number | null,
): FaiscaGameEvaluation =>
  escolha === null && avaliacao.result === 'not_yet'
    ? { ...avaliacao, feedback: `${prefixo} ${avaliacao.feedback}` }
    : avaliacao

// ── V17 Dias e datas ─────────────────────────────────────────────────────────────────────

/** Uma data do calendário: o mês (1 = janeiro) e o dia. */
const diasdatasData = z.strictObject({ month: xint(1, 12), day: xint(1, 31) }).readonly()
type DiasdatasData = z.infer<typeof diasdatasData>

/**
 * Calendário (objeto e brinquedo do cartão): os dois meses lado a lado (no celular, só as duas
 * últimas semanas do 1º e as duas primeiras do 2º), a bandeira da partida e a da chegada; o
 * sapinho pula de dia em dia (tocar no dia seguinte ou “Pular um dia”), com o arco e o número de
 * cada pulo. Na chegada aparecem as cartas. Reta (desenho): os dias em volta da virada do mês;
 * “Pular até o fim do mês” e “Pular até a chegada” desenham os dois arcos; depois, as cartas.
 */
const diasdatasConfig = z
  .strictObject({
    mechanic: z.literal('diasdatas'),
    stage: xstage,
    /** A partida e a chegada (a chegada no mês seguinte ao da partida). */
    partida: diasdatasData,
    chegada: diasdatasData,
    /** Calendário: o dia da semana do dia 1 do mês da partida (0 = domingo). */
    firstWeekday: xint(0, 6).optional(),
    /** Objeto: a frase geral do Dedé (“Vale sempre” / “Não vale”). */
    placa: xplaca.optional(),
    /** As cartas de algarismos (objeto e desenho), que aparecem na chegada. */
    options: xoptions.optional(),
    porque: xporque.optional(),
    /** Brinquedo do cartão: quem tem as datas, na figura (“A festa”). */
    evento: z.string().trim().min(1).max(40).optional(),
    card: card.optional(),
  })
  .readonly()
const diasdatasPlay = z
  .strictObject({
    mechanic: z.literal('diasdatas'),
    /** O que a criança disse da placa. */
    veredito: xveredito,
    /** Calendário: quantos pulos o sapinho deu desde a partida. */
    pulos: xint(0, 62),
    /** Reta: 0 = na partida, 1 = no fim do mês, 2 = na chegada. */
    etapa: xint(0, 2),
    /** A carta escolhida. */
    answer: xint(0, 999).nullable(),
    porque: xporqueEscolha,
  })
  .readonly()
const diasdatasSolution = z
  .strictObject({
    mechanic: z.literal('diasdatas'),
    /** Quantos dias passaram (os pulos). */
    answer: xint(1, 62).optional(),
    /** A fala de cada carta errada. */
    whys: xwhys,
    /** O porquê de “Vale sempre” (o engano do Dedé). */
    agree: xshortText.optional(),
    /** A fala da placa é verdadeira. */
    falaCerta: xfalaCerta,
    porque: xporqueSolucao.optional(),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type DiasdatasConfig = z.infer<typeof diasdatasConfig>

export const diasdatasNome = (data: DiasdatasData) => `${data.day} de ${viradaNome(data.month)}`

/** Os dias que passam da partida à chegada: os pulos (a chegada no mesmo mês ou no seguinte). */
export function diasdatasPulos(partida: DiasdatasData, chegada: DiasdatasData): number {
  if (chegada.month === partida.month) return chegada.day - partida.day
  return viradaDiasDo(partida.month) - partida.day + chegada.day
}

/** A data depois de `pulos` pulos desde a partida (vira o mês depois do último dia). */
export function diasdatasDepois(partida: DiasdatasData, pulos: number): DiasdatasData {
  const dias = viradaDiasDo(partida.month)
  const dia = partida.day + pulos
  return dia <= dias
    ? { month: partida.month, day: dia }
    : { month: viradaSeguinte(partida.month), day: dia - dias }
}

/**
 * O que a carta errada acende no material: `datas` (contou as datas: uma a mais), `ultimo`
 * (faltou um pulo), `mes` (fez a conta dos dias como número comum: o mês virou) ou `chegada`.
 */
export function diasdatasMarca(config: DiasdatasConfig, certo: number, n: number): string {
  if (n === certo + 1) return 'datas'
  if (n === certo - 1) return 'ultimo'
  if (n === Math.abs(config.partida.day - config.chegada.day)) return 'mes'
  return 'chegada'
}

/** A semana (linha do calendário) de um dia, com o dia 1 em `inicio` (0 = domingo). */
const semana = (inicio: number, dia: number) => Math.floor((inicio + dia - 1) / 7)

const diasdatas = defineExplorador(
  { config: diasdatasConfig, play: diasdatasPlay, solution: diasdatasSolution },
  {
    label: 'Dias e datas',
    guide: {
      skill: 'Dias são pulos, não datas',
      home: 'No calendário da cozinha: “Faltam quantos dias para o aniversário?”. Contem os pulos juntos.',
    },
    configIssue(config) {
      const { partida, chegada } = config
      if (partida.day > viradaDiasDo(partida.month))
        return [['partida', 'day'], 'A partida fora do mês.']
      if (chegada.month !== viradaSeguinte(partida.month))
        return [['chegada', 'month'], 'A chegada é no mês seguinte ao da partida.']
      if (chegada.day > viradaDiasDo(chegada.month))
        return [['chegada', 'day'], 'A chegada fora do mês.']
      if (config.card && config.stage !== 'brinquedo')
        return [['card'], 'O cartão é só na rodada do brinquedo.']
      if (config.stage === 'brinquedo') {
        if (!config.card) return [['card'], 'A rodada do brinquedo tem o cartão.']
        if (config.card.options.some((option) => option.kind !== 'numero'))
          return [['card'], 'As alternativas são números.']
        if (config.options || config.placa || config.porque)
          return [['options'], 'O brinquedo do cartão é só o calendário.']
        if (!config.evento) return [['evento'], 'A figura do cartão diz de quem são as datas.']
      } else if (!config.options) return [['options'], 'Faltam as cartas.']
      else if (config.evento) return [['evento'], 'O evento é da figura do cartão.']
      if (config.stage === 'desenho') {
        if (config.placa || config.firstWeekday !== undefined)
          return [['placa'], 'A reta não tem placa nem calendário.']
        // A reta: três dias antes da partida e três depois da chegada, até 8 pontos em cada mês.
        if (partida.day < 4 || viradaDiasDo(partida.month) - partida.day > 4 || chegada.day > 4)
          return [['partida'], 'A reta mostra os últimos dias de um mês e os primeiros do outro.']
        return null
      }
      if (config.stage === 'objeto' && !config.placa)
        return [['placa'], 'O calendário da rodada tem a placa do Dedé.']
      const inicio = config.firstWeekday
      if (inicio === undefined) return [['firstWeekday'], 'O calendário precisa do dia 1.']
      // No celular aparecem só as duas últimas semanas do 1º mês e as duas primeiras do 2º.
      const dias = viradaDiasDo(partida.month)
      if (semana(inicio, partida.day) < semana(inicio, dias) - 1)
        return [['partida', 'day'], 'A partida fica nas duas últimas semanas do mês.']
      if (semana((inicio + dias) % 7, chegada.day) > 1)
        return [['chegada', 'day'], 'A chegada fica nas duas primeiras semanas do mês.']
      return null
    },
    solutionIssue(config, solution) {
      const porque = xporqueIssue(config, solution)
      if (porque) return porque
      if (config.stage === 'brinquedo')
        return solution.answer === undefined && !solution.whys?.length && !solution.agree
          ? null
          : 'O cartão não tem cartas nem placa.'
      const certo = diasdatasPulos(config.partida, config.chegada)
      if (solution.answer !== certo) return 'A resposta não bate com os pulos.'
      if (!config.options?.includes(certo)) return 'A resposta precisa estar nas cartas.'
      if (solution.whys?.some((why) => why.value === certo || !config.options?.includes(why.value)))
        return 'Os porquês são das cartas erradas.'
      if (Boolean(config.placa) !== Boolean(solution.agree))
        return 'A placa precisa do porquê de “Vale sempre”.'
      return null
    },
    cardExpected(config, options) {
      const certo = diasdatasPulos(config.partida, config.chegada)
      const index = options.findIndex(
        (option) => option.kind === 'numero' && option.value === certo,
      )
      return index >= 0 ? index : null
    },
    initialPlay: () => ({
      mechanic: 'diasdatas',
      veredito: null,
      pulos: 0,
      etapa: 0,
      answer: null,
      porque: null,
    }),
    playIssue(config, play) {
      if (play.pulos > diasdatasPulos(config.partida, config.chegada))
        return 'O sapinho passou da chegada.'
      if (config.stage === 'desenho' ? play.pulos > 0 : play.etapa > 0)
        return 'Pulos e etapas são de materiais diferentes.'
      if (play.answer !== null && !config.options?.includes(play.answer))
        return 'Carta desconhecida.'
      if (play.veredito !== null && !config.placa) return 'Esta rodada não tem placa.'
      return null
    },
    answered: (_config, play) => play.answer !== null || play.veredito !== null,
    evaluate(config, solution, play) {
      if (config.stage === 'brinquedo')
        return xnotYet('Escolha uma das cartas, de A até E.', 'Brinquedo.')
      const certo = solution.answer ?? diasdatasPulos(config.partida, config.chegada)
      const answer = play.answer
      if (answer === null) {
        if (config.placa && play.veredito === null)
          return xnotYet(exploradorPrimeiroAPlaca(config.placa), 'Sem resposta à placa.')
        if (play.veredito === 'certo')
          return xconcordaCom(
            solution,
            solution.agree ?? 'Será? Pule de dia em dia.',
            'Concordou com a placa.',
          )
        if (config.stage === 'desenho')
          return xnotYet(
            play.etapa < 2
              ? `Primeiro até o fim de ${viradaNome(config.partida.month)}. Depois o resto.`
              : 'Escolha nas cartas quantos dias ao todo.',
            `Etapa ${play.etapa}.`,
          )
        return xnotYet(
          play.pulos < certo
            ? `Pule de dia em dia até a chegada, no ${diasdatasNome(config.chegada)}.`
            : 'Escolha nas cartas quantos dias se passaram.',
          `${play.pulos} pulos.`,
        )
      }
      const summary =
        config.stage === 'desenho' ? `Carta ${answer}.` : `Carta ${answer}. ${play.pulos} pulos.`
      if (answer === certo)
        return comPrefixo(
          `${maiuscula(extenso(certo))} pulos! Mas são ${certo + 1} datas.`,
          xporqueAvalia(config, solution, play.porque, xok(solution.explanation, summary)),
          play.porque,
        )
      return xnotYet(
        whyOf(solution.whys, answer) ?? 'Conte os pulos, não os quadradinhos.',
        summary,
        [`carta-${answer}`, diasdatasMarca(config, certo, answer)],
      )
    },
    hasCheckButton: () => false,
    // “Vale sempre”, a carta e o porquê decidem (conferem na hora).
    decides: (_config, before, after) =>
      xconcordou(before, after) ||
      picked(before.answer, after.answer) ||
      xescolheuPorque(before, after),
  },
)

// ── V18 Ninguém tem contorno menor ───────────────────────────────────────────────────────

/** A frase de quem afirma, sem botões (“A Debinha achou o 3 por 6… Prove: ache todos.”). */
const perimetroAviso = z
  .strictObject({ quem: z.enum(['dede', 'debinha']), texto: xshortText })
  .readonly()
/** A malha do desenho: colunas e linhas. */
const perimetroGrade = z.strictObject({ w: xint(2, 5), h: xint(2, 5) }).readonly()

/**
 * Retângulos (objeto e brinquedo do cartão): `area` quadradinhos; − e + mudam a largura; o que
 * fecha um retângulo vai para o álbum com o contorno contado em palitos (o deitado é o mesmo). No
 * objeto, “Achei todos” confere a lista e pede o porquê. Malha (desenho): o retângulo `grade`,
 * com os palitos numerados; a placa do Dedé (“tirar um quadradinho sempre diminui o contorno”);
 * tocar num quadradinho da borda tira (e recontam-se os palitos). O do canto derruba a frase.
 */
const perimetroConfig = z
  .strictObject({
    mechanic: z.literal('perimetro'),
    stage: xstage,
    /** Retângulos: quantos quadradinhos. */
    area: xint(4, 24).optional(),
    /** Objeto: a frase da Debinha (sem botões). */
    aviso: perimetroAviso.optional(),
    /** Malha: o retângulo de onde se tira um quadradinho. */
    grade: perimetroGrade.optional(),
    /** Malha: a frase geral do Dedé (“Vale sempre” / “Não vale”). */
    placa: xplaca.optional(),
    porque: xporque.optional(),
    card: card.optional(),
  })
  .readonly()
const perimetroPlay = z
  .strictObject({
    mechanic: z.literal('perimetro'),
    /** Retângulos: a largura de agora. */
    largura: xint(1, 24),
    /** Retângulos: os guardados no álbum (`3x6`: o lado menor primeiro). */
    album: xachados,
    /** Objeto: tocou em “Achei todos”. */
    achei: z.boolean(),
    /** Malha: o que a criança disse da placa. */
    veredito: xveredito,
    /** Malha: o quadradinho tirado (o índice, linha por linha), ou nenhum. */
    tirado: xint(0, 24).nullable(),
    porque: xporqueEscolha,
  })
  .readonly()
const perimetroSolution = z
  .strictObject({
    mechanic: z.literal('perimetro'),
    /** Objeto: o menor contorno. */
    answer: xint(4, 99).optional(),
    /** Malha: o porquê de “Vale sempre” (o engano do Dedé). */
    agree: xshortText.optional(),
    porque: xporqueSolucao.optional(),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type PerimetroGrade = z.infer<typeof perimetroGrade>

/** Os retângulos com `area` quadradinhos (`1x18`, `2x9`, `3x6`: o lado menor primeiro). */
export const perimetroRetangulos = (area: number) => melhorRetangulos(area)
export const perimetroChave = (largura: number, area: number) =>
  melhorChave(largura, area / largura)
export const perimetroLados = (key: string) => melhorLados(key)
export const perimetroDoRetangulo = (key: string) => melhorContorno(key)

const naGrade = (grade: PerimetroGrade, c: number, r: number, tirado: number | null) =>
  c >= 0 && c < grade.w && r >= 0 && r < grade.h && r * grade.w + c !== tirado
/** Na borda da malha (só esses saem). */
export function perimetroBorda(grade: PerimetroGrade, i: number) {
  const c = i % grade.w
  const r = Math.floor(i / grade.w)
  return c === 0 || c === grade.w - 1 || r === 0 || r === grade.h - 1
}
/** Num canto da malha. */
export function perimetroCanto(grade: PerimetroGrade, i: number) {
  const c = i % grade.w
  const r = Math.floor(i / grade.w)
  return (c === 0 || c === grade.w - 1) && (r === 0 || r === grade.h - 1)
}
/** O contorno em palitos da malha sem o quadradinho `tirado`. */
export function perimetroContorno(grade: PerimetroGrade, tirado: number | null): number {
  let n = 0
  for (let r = 0; r < grade.h; r++)
    for (let c = 0; c < grade.w; c++) {
      if (!naGrade(grade, c, r, tirado)) continue
      for (const [dc, dr] of [
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0],
      ] as const)
        if (!naGrade(grade, c + dc, r + dr, tirado)) n++
    }
  return n
}

const perimetro = defineExplorador(
  { config: perimetroConfig, play: perimetroPlay, solution: perimetroSolution },
  {
    label: 'Ninguém tem contorno menor',
    guide: {
      skill: 'Provar que é o menor',
      home: 'Com 12 tampinhas ou quadrados de papel, montem todos os retângulos e contem os contornos com palitos.',
    },
    configIssue(config) {
      if (config.card && config.stage !== 'brinquedo')
        return [['card'], 'O cartão é só na rodada do brinquedo.']
      if (config.stage === 'desenho') {
        if (!config.grade || !config.placa)
          return [['grade'], 'A malha precisa do retângulo e da placa do Dedé.']
        if (config.area || config.aviso) return [['area'], 'A malha não tem álbum.']
        return null
      }
      if (config.grade || config.placa) return [['grade'], 'Os retângulos não têm malha.']
      const area = config.area
      if (!area) return [['area'], 'Faltam os quadradinhos.']
      const n = perimetroRetangulos(area).length
      if (n < 2 || n > 4) return [['area'], 'O álbum tem lugar para 2, 3 ou 4 retângulos.']
      if (config.stage === 'objeto') {
        if (!config.aviso) return [['aviso'], 'O objeto tem a frase da Debinha.']
        return null
      }
      if (!config.card) return [['card'], 'A rodada do brinquedo tem o cartão.']
      if (config.card.options.some((option) => option.kind !== 'numero'))
        return [['card'], 'As alternativas são números.']
      if (config.aviso || config.porque) return [['aviso'], 'O brinquedo do cartão é só o álbum.']
      return null
    },
    solutionIssue(config, solution) {
      const porque = xporqueIssue(config, solution)
      if (porque) return porque
      if (config.stage === 'objeto') {
        const menor = Math.min(...perimetroRetangulos(config.area ?? 0).map(perimetroDoRetangulo))
        if (solution.answer !== menor) return 'O menor contorno não bate com os retângulos.'
      } else if (solution.answer !== undefined) return 'Só o objeto tem o menor contorno.'
      if (Boolean(config.placa) !== Boolean(solution.agree))
        return 'A placa precisa do porquê de “Vale sempre”.'
      return null
    },
    cardExpected(config, options) {
      const n = perimetroRetangulos(config.area ?? 0).length
      const index = options.findIndex((option) => option.kind === 'numero' && option.value === n)
      return index >= 0 ? index : null
    },
    initialPlay: () => ({
      mechanic: 'perimetro',
      largura: 1,
      album: [],
      achei: false,
      veredito: null,
      tirado: null,
      porque: null,
    }),
    playIssue(config, play) {
      const grade = config.grade
      if (grade) {
        if (play.largura !== 1 || play.album.length || play.achei) return 'A malha não tem álbum.'
        if (
          play.tirado !== null &&
          (play.tirado >= grade.w * grade.h || !perimetroBorda(grade, play.tirado))
        )
          return 'Só sai quadradinho da borda.'
        return null
      }
      if (play.tirado !== null || play.veredito !== null) return 'Os retângulos não têm malha.'
      const area = config.area ?? 0
      if (play.largura > area) return 'Largura maior que os quadradinhos.'
      const validos = perimetroRetangulos(area)
      if (play.album.some((key) => !validos.includes(key))) return 'Retângulo desconhecido.'
      if (play.achei && config.stage !== 'objeto') return 'Só o objeto tem “Achei todos”.'
      return null
    },
    answered: (_config, play) => play.achei || play.veredito !== null || play.tirado !== null,
    evaluate(config, solution, play) {
      if (config.stage === 'brinquedo')
        return xnotYet('Escolha uma das cartas, de A até E.', 'Brinquedo.')
      const grade = config.grade
      if (grade) {
        if (play.veredito === null && play.tirado === null)
          return xnotYet(exploradorPrimeiroAPlaca(config.placa), 'Sem resposta à placa.')
        const antes = perimetroContorno(grade, null)
        if (play.tirado === null)
          return play.veredito === 'certo'
            ? xnotYet(solution.agree ?? 'Será? Tire um quadradinho.', 'Concordou com a placa.')
            : xnotYet('Tire um quadradinho da borda e veja o contorno.', 'Nada tirado.')
        const agora = perimetroContorno(grade, play.tirado)
        const summary = `Tirou o quadradinho ${play.tirado + 1}: contorno ${agora}.`
        if (agora > antes)
          return xnotYet(`Esse aumentou para ${agora}! Tente um do canto.`, summary, ['contorno'])
        if (agora < antes)
          return xnotYet(`O contorno diminuiu para ${agora}. Tente um do canto.`, summary, [
            'contorno',
          ])
        return comPrefixo(
          `Tirou um, e o contorno ficou ${agora}!`,
          xporqueAvalia(config, solution, play.porque, xok(solution.explanation, summary)),
          play.porque,
        )
      }
      const todos = perimetroRetangulos(config.area ?? 0)
      const faltam = todos.filter((key) => !play.album.includes(key))
      const summary = `${play.album.length} de ${todos.length} no álbum.`
      if (faltam.length)
        return play.achei
          ? xnotYet('Falta largura: tente 1, 2, 3…', summary, ['album'])
          : xnotYet(
              'Mude a largura e guarde cada retângulo. Quando achar todos, toque em “Achei todos”.',
              summary,
            )
      if (!play.achei) return xnotYet('Achou todos? Toque em “Achei todos”.', summary)
      const contornos = lista(todos.map((key) => String(perimetroDoRetangulo(key))))
      return comPrefixo(
        `Contornos ${contornos}.`,
        xporqueAvalia(config, solution, play.porque, xok(solution.explanation, summary)),
        play.porque,
      )
    },
    hasCheckButton: () => false,
    // “Vale sempre”, “Achei todos”, tirar um quadradinho e o porquê decidem (conferem na hora).
    decides: (_config, before, after) =>
      xconcordou(before, after) ||
      xescolheuPorque(before, after) ||
      (after.achei && !before.achei) ||
      (after.tirado !== null && after.tirado !== before.tirado),
  },
)

export const V5_MECHANICS = ['diasdatas', 'perimetro'] as const
export const V5_CONFIGS = [diasdatasConfig, perimetroConfig] as const
export const V5_PLAYS = [diasdatasPlay, perimetroPlay] as const
export const V5_SOLUTIONS = [diasdatasSolution, perimetroSolution] as const
export const V5_LOGICA = { diasdatas, perimetro } as const
