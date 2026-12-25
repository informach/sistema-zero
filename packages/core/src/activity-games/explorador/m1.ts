import { z } from 'zod'
import { card, cardSolution, EXPLORADOR_SHAPES, type FaiscaCardOption } from '../comum'
import {
  defineExplorador,
  xexplanation,
  xid,
  xint,
  xnotYet,
  xok,
  xoptions,
  xstage,
  xunique,
  xwhys,
} from './base'

/**
 * Explorador · acampamento 1: jogos E01–E04 (dezenas, trem e reta, formas e sólidos, barras).
 * Cada jogo é uma mecânica com as três variantes dos protótipos do canvas: o objeto (R1), o
 * desenho (R2) e o brinquedo do cartão (R3). Onde o protótipo e a spec divergem, vale o protótipo.
 *
 * Cada mecânica entra nas quatro listas do fim (o nome, a configuração, a jogada e a solução) e
 * na lógica. As listas ficam `as const` para os tipos das uniões em `../schemas` saírem certos.
 * As contas que a tela também precisa (o bloco do trem, o tipo de cada forma, o giro da peça)
 * ficam exportadas aqui: são públicas e não dependem da solução.
 */

type Stage = z.infer<typeof xstage>
type Issue = [string[], string] | null

/** As alternativas do cartão são todas de um tipo (o Explorador confere as próprias). */
function cardKindIssue(
  options: readonly FaiscaCardOption[] | undefined,
  kind: FaiscaCardOption['kind'],
  message: string,
): Issue {
  return options?.some((option) => option.kind !== kind) ? [['card', 'options'], message] : null
}

/** O cartão só vai no brinquedo (R3), e o brinquedo só existe com o cartão. */
function cardStageIssue(stage: Stage, hasCard: boolean): Issue {
  if (stage === 'brinquedo' && !hasCard)
    return [['card'], 'O brinquedo do cartão precisa do cartão.']
  if (stage !== 'brinquedo' && hasCard) return [['card'], 'O cartão só vai na rodada do brinquedo.']
  return null
}

const numberAt = (options: readonly FaiscaCardOption[], value: number) => {
  const index = options.findIndex((option) => option.kind === 'numero' && option.value === value)
  return index < 0 ? null : index
}

const NUMBER_WORDS = [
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
] as const
const word = (value: number) => NUMBER_WORDS[value] ?? String(value)
const capital = (text: string) => `${text.charAt(0).toUpperCase()}${text.slice(1)}`

// ── E01 A loja de figurinhas ─────────────────────────────────────────────────────────────

/**
 * Loja (objeto e brinquedo do cartão): figurinhas soltas na mesa e envelopes que fecham com 10.
 * Comparar (desenho): quem já tem mais (fixo) e quem ganha pacotes de dez e soltas da loja.
 */
const figurinhasConfig = z
  .strictObject({
    mechanic: z.literal('figurinhas'),
    stage: xstage,
    /** Loja: as figurinhas soltas na mesa. */
    loose: xint(1, 60).optional(),
    /** Loja: quantos envelopes há (os cheios do começo inclusive). */
    envelopes: xint(1, 6).optional(),
    /** Loja: envelopes que já vêm cheios, com 10 (o cartão: 4 dezenas prontas). */
    full: xint(0, 5).optional(),
    /** Comparar: quanto tem quem já tem mais (Dedé). */
    goal: xint(1, 99).optional(),
    /** Comparar: quanto tem quem ganha da loja (Debinha), antes de ganhar. */
    have: xint(0, 99).optional(),
    /** Comparar: o que a loja tem para dar (pacotes de dez e soltas). */
    shop: z
      .strictObject({ tens: xint(0, 5), ones: xint(0, 12) })
      .readonly()
      .optional(),
    /** Loja da R1: as cartas do número. */
    options: xoptions.optional(),
    /** Loja da R1: antes de contar, “perto de quantas?” (EF02MA02). Palpite não erra. */
    palpite: z.array(xint(1, 999)).min(2).max(4).refine(xunique).readonly().optional(),
    card: card.optional(),
  })
  .readonly()
const figurinhasPlay = z
  .strictObject({
    mechanic: z.literal('figurinhas'),
    /** Loja: quantas figurinhas há em cada envelope (os cheios do começo contam 10). */
    packed: z.array(xint(0, 10)).max(6).readonly().optional(),
    /** Loja: a carta escolhida. */
    answer: xint(0, 999).nullable().optional(),
    /** Loja com palpite: o que a criança achou antes de contar. */
    palpite: xint(1, 999).nullable().optional(),
    /** Comparar: pacotes de dez e soltas que a criança deu. */
    tens: xint(0, 5).optional(),
    ones: xint(0, 12).optional(),
  })
  .readonly()
const figurinhasSolution = z
  .strictObject({
    mechanic: z.literal('figurinhas'),
    /** Loja: o número da mesa. Comparar: o total que as duas crianças ficam tendo. */
    answer: xint(0, 999),
    /** O porquê das cartas erradas (loja da R1). */
    whys: xwhys,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type FigurinhasConfig = z.infer<typeof figurinhasConfig>
type FigurinhasPlay = z.infer<typeof figurinhasPlay>

/** O que o Zappy diz do palpite, depois da conta: qual das três quantidades ficava mais perto. */
function doPalpite(config: FigurinhasConfig, play: FigurinhasPlay, total: number): string {
  if (!config.palpite || play.palpite == null) return ''
  const perto = config.palpite.reduce((a, b) => (Math.abs(b - total) < Math.abs(a - total) ? b : a))
  return play.palpite === perto
    ? ` Seu palpite foi bom: ${total} é perto de ${perto}.`
    : ` Seu palpite foi ${play.palpite}. Agora você viu: ${total} é perto de ${perto}.`
}

/** Quanto a criança da direita tem depois de ganhar (comparar). */
export function figurinhasTotal(config: FigurinhasConfig, play: FigurinhasPlay): number {
  return (config.have ?? 0) + (play.tens ?? 0) * 10 + (play.ones ?? 0)
}

const figurinhas = defineExplorador(
  { config: figurinhasConfig, play: figurinhasPlay, solution: figurinhasSolution },
  {
    label: 'A loja de figurinhas',
    guide: {
      skill: 'Dezenas e unidades',
      home: 'Dez soltas viram um pacote de dez. Em 34, o 3 conta pacotes e o 4 conta soltas. Arrumem moedas, palitos ou figurinhas de dez em dez.',
    },
    configIssue(config) {
      const stageIssue = cardStageIssue(config.stage, Boolean(config.card))
      if (stageIssue) return stageIssue
      const kind = cardKindIssue(config.card?.options, 'numero', 'O cartão da loja usa números.')
      if (kind) return kind
      if (config.stage === 'desenho') {
        if (config.goal === undefined || config.have === undefined || !config.shop)
          return [['goal'], 'Comparar precisa de quanto cada criança tem e da loja.']
        if (config.have >= config.goal) return [['have'], 'Quem ganha precisa ter menos.']
        if (config.shop.tens * 10 + config.shop.ones < config.goal - config.have)
          return [['shop'], 'A loja não tem figurinhas que bastem.']
        return null
      }
      if (config.loose === undefined || config.envelopes === undefined)
        return [['loose'], 'A loja precisa das figurinhas e dos envelopes.']
      const full = config.full ?? 0
      if (full >= config.envelopes) return [['full'], 'Falta um envelope aberto.']
      if (config.stage === 'objeto' && !config.options?.length)
        return [['options'], 'A loja da R1 escolhe o número nas cartas.']
      if (config.palpite && config.stage !== 'objeto')
        return [['palpite'], 'O palpite só vai na loja da R1.']
      return null
    },
    solutionIssue(config, solution) {
      if (config.stage === 'desenho')
        return solution.answer === config.goal ? null : 'No fim as duas crianças têm o mesmo.'
      const total = (config.loose ?? 0) + (config.full ?? 0) * 10
      if (solution.answer !== total) return 'O número é o das figurinhas da loja.'
      if (config.options && !config.options.includes(solution.answer))
        return 'A carta certa precisa estar entre as cartas.'
      if (solution.whys?.some((item) => !config.options?.includes(item.value)))
        return 'O porquê fala de uma carta que não existe.'
      return null
    },
    cardExpected(config, options) {
      if (config.stage !== 'brinquedo') return null
      return numberAt(options, (config.loose ?? 0) + (config.full ?? 0) * 10)
    },
    initialPlay(config) {
      if (config.stage === 'desenho') return { mechanic: 'figurinhas', tens: 0, ones: 0 }
      const full = config.full ?? 0
      return {
        mechanic: 'figurinhas',
        packed: Array.from({ length: config.envelopes ?? 1 }, (_, i) => (i < full ? 10 : 0)),
        answer: null,
        ...(config.palpite ? { palpite: null } : {}),
      }
    },
    playIssue(config, play) {
      if (config.stage === 'desenho') {
        if (play.packed !== undefined || play.answer !== undefined)
          return 'Comparar não tem envelopes.'
        if (
          (play.tens ?? 0) > (config.shop?.tens ?? 0) ||
          (play.ones ?? 0) > (config.shop?.ones ?? 0)
        )
          return 'A loja não tem tudo isso.'
        return null
      }
      if (play.tens !== undefined || play.ones !== undefined) return 'A loja não dá pacotes.'
      const packed = play.packed ?? []
      const full = config.full ?? 0
      if (packed.length !== config.envelopes) return 'Os envelopes não conferem.'
      if (packed.some((count, i) => i < full && count !== 10)) return 'O envelope cheio mudou.'
      const stored = packed.reduce((sum, count) => sum + count, 0) - full * 10
      if (stored > (config.loose ?? 0)) return 'Mais figurinhas do que havia na mesa.'
      if (play.answer != null && !config.options?.includes(play.answer))
        return 'Carta desconhecida.'
      if (play.palpite != null && !config.palpite?.includes(play.palpite))
        return 'Palpite desconhecido.'
      return null
    },
    answered(config, play) {
      if (config.stage === 'desenho') return (play.tens ?? 0) + (play.ones ?? 0) > 0
      return play.answer != null
    },
    evaluate(config, solution, play) {
      if (config.stage === 'desenho') {
        const goal = config.goal ?? 0
        const total = figurinhasTotal(config, play)
        if (total === goal) return xok(solution.explanation, `Igualou em ${total}.`)
        if (total < goal)
          return xnotYet(
            `Debinha tem ${total}. Dedé tem ${goal}. Ainda falta.`,
            `Ficou com ${total}.`,
            ['debinha'],
          )
        return xnotYet(
          `Passou! Agora Debinha tem ${total}. Toque numa peça dela para devolver.`,
          `Passou: ${total}.`,
          ['debinha'],
        )
      }
      const answer = play.answer ?? null
      if (answer === null) return xnotYet('Escolha o número nas cartas.', 'Sem carta.')
      if (answer === solution.answer)
        return xok(`${solution.explanation}${doPalpite(config, play, answer)}`, `Carta ${answer}.`)
      const why = solution.whys?.find((item) => item.value === answer)?.text
      const tens = Math.floor(solution.answer / 10)
      // Trocou dezenas e unidades (43, 7): os envelopes acendem; esqueceu as soltas (30): elas.
      const marks = [`carta-${answer}`, answer === tens * 10 ? 'soltas' : 'envelopes']
      // Quem respondeu sem guardar nada ainda não viu os envelopes cheios.
      const guardou = (play.packed ?? []).some((count, i) => i >= (config.full ?? 0) && count > 0)
      if (!guardou && (config.loose ?? 0) >= 10)
        return xnotYet(
          'Guarde primeiro de 10 em 10. Depois conte os envelopes cheios.',
          `Carta ${answer}.`,
          marks,
        )
      return xnotYet(
        why ?? 'Olhe de novo: os envelopes cheios vêm antes das soltas.',
        `Carta ${answer}.`,
        marks,
      )
    },
    hasCheckButton: (config) => config.stage === 'desenho',
    decides(config, before, after) {
      if (config.stage === 'desenho')
        return (
          figurinhasTotal(config, after) === config.goal &&
          figurinhasTotal(config, before) !== config.goal
        )
      return after.answer != null && after.answer !== before.answer
    },
  },
)

// ── E02 O trem que se repete ─────────────────────────────────────────────────────────────

const shape = z.enum(EXPLORADOR_SHAPES)
export type TremShape = z.infer<typeof shape>

/**
 * Trem (objeto e brinquedo do cartão): os vagões, os primeiros já com figura, e as figuras da
 * plataforma. Reta (desenho): o sapo pula de `step` em `step` até `end`; os números escondidos
 * viram buracos e as cartas vão neles.
 */
const tremConfig = z
  .strictObject({
    mechanic: z.literal('trem'),
    stage: xstage,
    /** Trem: quantos vagões ao todo. */
    cars: xint(4, 16).optional(),
    /** Trem: as figuras dos primeiros vagões (já prontos). */
    given: z.array(shape).min(2).max(12).readonly().optional(),
    /** Trem: as figuras da plataforma. */
    tray: z.array(shape).min(2).max(5).refine(xunique).readonly().optional(),
    /** Reta: o pulo do sapo, o fim da reta e os números escondidos (os buracos). */
    line: z
      .strictObject({
        step: xint(1, 10),
        end: xint(10, 100),
        hidden: z.array(xint(1, 100)).min(1).max(4).refine(xunique).readonly(),
        /** O sapo sai do fim e volta até o zero: a sequência que diminui (EF02MA09). */
        volta: z.literal(true).optional(),
      })
      .readonly()
      .optional(),
    /** Reta: as cartas para os buracos. */
    options: xoptions.optional(),
    card: card.optional(),
  })
  .readonly()
const tremPlay = z
  .strictObject({
    mechanic: z.literal('trem'),
    /** Trem: a figura de cada vagão (os prontos inclusive). */
    wagons: z.array(shape.nullable()).max(16).readonly().optional(),
    /** Reta: a carta em cada buraco. */
    holes: z.array(xint(0, 100).nullable()).max(4).readonly().optional(),
  })
  .readonly()
const tremSolution = z
  .strictObject({
    mechanic: z.literal('trem'),
    /** Trem: o pedaço que se repete. */
    pattern: z.array(shape).min(1).max(6).readonly().optional(),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type TremConfig = z.infer<typeof tremConfig>
type TremPlay = z.infer<typeof tremPlay>

/** O menor pedaço que recomeça nos vagões prontos (aparece pelo menos duas vezes). */
export function tremBlock(given: readonly TremShape[]): readonly TremShape[] | null {
  for (let size = 1; size * 2 <= given.length; size++)
    if (given.every((item, i) => item === given[i % size])) return given.slice(0, size)
  return null
}

export const TREM_SHAPE_NAMES: Record<TremShape, string> = {
  estrela: 'estrela',
  bola: 'bola',
  quadrado: 'quadrado',
  triangulo: 'triângulo',
  coracao: 'coração',
}

const tremHoleWrong = (config: TremConfig, play: TremPlay, index: number) => {
  const value = play.holes?.[index]
  return value != null && value !== config.line?.hidden[index]
}

const trem = defineExplorador(
  { config: tremConfig, play: tremPlay, solution: tremSolution },
  {
    label: 'O trem que se repete',
    guide: {
      skill: 'O pedaço que se repete',
      home: 'Achar o pedaço que recomeça deixa prever o que vem muito depois. Pergunte: qual figura está no vagão 12, sem desenhar todos?',
    },
    configIssue(config) {
      const stageIssue = cardStageIssue(config.stage, Boolean(config.card))
      if (stageIssue) return stageIssue
      const kind = cardKindIssue(config.card?.options, 'forma', 'O cartão do trem usa figuras.')
      if (kind) return kind
      if (config.stage === 'desenho') {
        const line = config.line
        if (!line || !config.options) return [['line'], 'A reta precisa do pulo e das cartas.']
        if (line.hidden.some((value) => value % line.step || value > line.end))
          return [['line', 'hidden'], 'Os buracos ficam nos pulos do sapo.']
        if (line.volta && line.end % line.step)
          return [['line', 'end'], 'Para voltar, o fim da reta também é um pulo do sapo.']
        if (line.hidden.some((value) => !config.options?.includes(value)))
          return [['options'], 'Cada buraco precisa da sua carta.']
        if (config.options.length > 4) return [['options'], 'No máximo quatro cartas.']
        return null
      }
      if (!config.cars || !config.given || !config.tray)
        return [['cars'], 'O trem precisa dos vagões e da plataforma.']
      if (config.given.length >= config.cars) return [['given'], 'Falta vagão para completar.']
      if (!tremBlock(config.given)) return [['given'], 'O pedaço precisa aparecer duas vezes.']
      if (config.given.some((item) => !config.tray?.includes(item)))
        return [['tray'], 'Toda figura do trem precisa estar na plataforma.']
      return null
    },
    solutionIssue(config, solution) {
      if (config.stage === 'desenho') return solution.pattern ? 'A reta não tem pedaço.' : null
      const pattern = solution.pattern
      if (!pattern) return 'O trem precisa do pedaço que se repete.'
      if (pattern.join() !== tremBlock(config.given ?? [])?.join())
        return 'O pedaço é o menor que recomeça nos vagões prontos.'
      return null
    },
    cardExpected(config, options) {
      const block = tremBlock(config.given ?? [])
      if (config.stage !== 'brinquedo' || !block || !config.cars) return null
      const last = block[(config.cars - 1) % block.length]
      const index = options.findIndex((option) => option.kind === 'forma' && option.shape === last)
      return index < 0 ? null : index
    },
    initialPlay(config) {
      if (config.stage === 'desenho')
        return { mechanic: 'trem', holes: (config.line?.hidden ?? []).map(() => null) }
      const given = config.given ?? []
      return {
        mechanic: 'trem',
        wagons: Array.from({ length: config.cars ?? 0 }, (_, i) => given[i] ?? null),
      }
    },
    playIssue(config, play) {
      if (config.stage === 'desenho') {
        const holes = play.holes ?? []
        if (play.wagons !== undefined || holes.length !== config.line?.hidden.length)
          return 'Os buracos não conferem.'
        const used = holes.filter((value) => value !== null)
        if (used.some((value) => !config.options?.includes(value))) return 'Carta desconhecida.'
        if (new Set(used).size !== used.length) return 'A mesma carta em dois buracos.'
        return null
      }
      const wagons = play.wagons ?? []
      if (play.holes !== undefined || wagons.length !== config.cars)
        return 'Os vagões não conferem.'
      if (config.given?.some((item, i) => wagons[i] !== item)) return 'Um vagão pronto mudou.'
      if (wagons.some((item) => item !== null && !config.tray?.includes(item)))
        return 'Figura fora da plataforma.'
      return null
    },
    answered(config, play) {
      if (config.stage === 'desenho') return (play.holes ?? []).some((value) => value !== null)
      return (play.wagons ?? []).slice(config.given?.length ?? 0).some((item) => item !== null)
    },
    evaluate(config, solution, play) {
      if (config.stage === 'desenho') {
        const line = config.line
        const holes = play.holes ?? []
        if (!line) return xnotYet('Arraste uma carta para cada buraco.', 'Sem reta.')
        const wrong = holes.findIndex((_, i) => tremHoleWrong(config, play, i))
        if (wrong >= 0) {
          const value = holes[wrong] ?? 0
          const target = line.hidden[wrong] ?? 0
          const count = line.volta
            ? `Volte ${word(line.step)} a partir do ${target + line.step}.`
            : `Conte ${word(line.step)} a partir do ${target - line.step}.`
          const feedback =
            value % line.step
              ? `O sapo pula de ${word(line.step)} em ${word(line.step)}, não de um em um. ${count}`
              : value > target === !line.volta
                ? `Esse vem depois. ${count}`
                : `Esse vem antes. ${count}`
          return xnotYet(feedback, `Pôs ${value} no lugar do ${target}.`, [
            `buraco-${wrong}`,
            `carta-${value}`,
          ])
        }
        if (holes.some((value) => value === null))
          return xnotYet('Arraste uma carta para cada buraco.', 'Falta buraco.')
        return xok(solution.explanation, `Buracos: ${holes.join(', ')}.`)
      }
      const wagons = play.wagons ?? []
      const pattern = solution.pattern ?? tremBlock(config.given ?? []) ?? []
      const empty = wagons.flatMap((item, i) => (item === null ? [`vagao-${i}`] : []))
      if (empty.length)
        return xnotYet(
          `Ainda falta vagão. O trem vai até o ${wagons.length}.`,
          `${empty.length} vagões vazios.`,
          empty,
        )
      const wrong = wagons.findIndex((item, i) => item !== pattern[i % pattern.length])
      if (wrong >= 0)
        return xnotYet(
          `Olhe o pedaço que recomeça: ${pattern.map((item) => TREM_SHAPE_NAMES[item]).join(', ')}.`,
          `Errou o vagão ${wrong + 1}.`,
          [`vagao-${wrong}`],
        )
      return xok(solution.explanation, 'Trem completo.')
    },
    hasCheckButton: (config) => config.stage === 'objeto',
    decides(config, before, after) {
      if (config.stage !== 'desenho') return false
      const holes = after.holes ?? []
      const changed = holes.findIndex(
        (value, i) => value !== null && value !== (before.holes ?? [])[i],
      )
      if (changed < 0) return false
      // A carta errada já responde (treme no buraco); a certa espera o outro buraco.
      return tremHoleWrong(config, after, changed) || holes.every((value) => value !== null)
    },
  },
)

// ── E03 Gira, olha e reconhece ───────────────────────────────────────────────────────────

const point = z.tuple([xint(0, 150), xint(0, 150)]).readonly()
const gridCell = z.tuple([xint(0, 6), xint(0, 6)]).readonly()
const gridCells = z.array(gridCell).min(1).max(8).refine(xunique).readonly()
const SOLIDS = ['cubo', 'cilindro', 'cone'] as const
export type FormasSolid = (typeof SOLIDS)[number]
export type FormasPoint = readonly [number, number]
export type FormasCell = readonly [number, number]
export const FORMAS_COLORS = [
  'amarelo',
  'azul',
  'verde',
  'rosa',
  'roxo',
  'vermelho',
  'laranja',
] as const

/**
 * Varal (objeto): as formas penduradas (vértices numa caixa de 150 × 150, já girados). Carimbos
 * (desenho): os sólidos e as marcas de tinta no papel. Giro (brinquedo do cartão): a peça modelo,
 * em casas; as peças para comparar são as alternativas do cartão.
 */
const formasConfig = z
  .strictObject({
    mechanic: z.literal('formas'),
    stage: xstage,
    /** Varal: cada forma (cor e vértices). */
    shapes: z
      .array(
        z
          .strictObject({
            id: xid,
            color: z.enum(FORMAS_COLORS),
            points: z.array(point).min(3).max(6).readonly(),
          })
          .readonly(),
      )
      .min(2)
      .max(8)
      .readonly()
      .optional(),
    /** Carimbos: os sólidos (o tamanho é o da base, que carimba). */
    solids: z
      .array(z.strictObject({ kind: z.enum(SOLIDS), size: xint(40, 140) }).readonly())
      .min(2)
      .max(4)
      .readonly()
      .optional(),
    /** Carimbos: as marcas de tinta no papel. */
    stamps: z
      .array(
        z
          .strictObject({
            id: xid,
            shape: z.enum(['quadrado', 'circulo']),
            size: xint(40, 140),
          })
          .readonly(),
      )
      .min(2)
      .max(4)
      .readonly()
      .optional(),
    /** Giro: a peça modelo, em casas [coluna, linha]. */
    model: gridCells.optional(),
    card: card.optional(),
  })
  .readonly()
const formasPlay = z
  .strictObject({
    mechanic: z.literal('formas'),
    /** Varal: as formas guardadas na caixa, na ordem em que entraram. */
    inBox: z.array(xid).max(8).refine(xunique).readonly().optional(),
    /** Carimbos: a marca onde cada sólido foi posto (na ordem dos sólidos). */
    stamped: z.array(xid.nullable()).max(4).readonly().optional(),
    /** Giro: quantos quartos de volta o modelo girou. */
    turns: xint(0, 3).optional(),
  })
  .readonly()
const formasSolution = z
  .strictObject({
    mechanic: z.literal('formas'),
    /** Varal: as formas que são quadrados. */
    squares: z.array(xid).max(8).readonly().optional(),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type FormasConfig = z.infer<typeof formasConfig>

export type FormasKind = 'quadrado' | 'retangulo' | 'losango' | 'triangulo' | 'outra'

const sides = (points: readonly FormasPoint[]) =>
  points.map((p, i) => {
    const q = points[(i + 1) % points.length] ?? p
    return Math.hypot(q[0] - p[0], q[1] - p[1])
  })

/** O canto é reto (com folga para os vértices arredondados). */
export function formasRightCorner(points: readonly FormasPoint[], index: number): boolean {
  const n = points.length
  const v = points[index]
  const a = points[(index + n - 1) % n]
  const b = points[(index + 1) % n]
  if (!v || !a || !b) return false
  const ax = a[0] - v[0]
  const ay = a[1] - v[1]
  const bx = b[0] - v[0]
  const by = b[1] - v[1]
  return Math.abs((ax * bx + ay * by) / (Math.hypot(ax, ay) * Math.hypot(bx, by))) < 0.06
}

/** As classes de lado (lados iguais têm a mesma classe): os risquinhos da tela. */
export function formasSideClasses(points: readonly FormasPoint[]): number[] {
  const classes: number[] = []
  return sides(points).map((length) => {
    let k = classes.findIndex((other) => Math.abs(other - length) <= Math.max(2, other * 0.03))
    if (k < 0) {
      classes.push(length)
      k = classes.length - 1
    }
    return k
  })
}

/** O que a forma é, pela medida (lados iguais e cantos retos). */
export function formasKind(points: readonly FormasPoint[]): FormasKind {
  if (points.length === 3) return 'triangulo'
  if (points.length !== 4) return 'outra'
  const equal = new Set(formasSideClasses(points)).size === 1
  const right = points.every((_, i) => formasRightCorner(points, i))
  if (equal && right) return 'quadrado'
  if (equal) return 'losango'
  if (right) return 'retangulo'
  return 'outra'
}

/** A forma está girada (nenhum lado em pé nem deitado). */
const tilted = (points: readonly FormasPoint[]) =>
  points.every((p, i) => {
    const q = points[(i + 1) % points.length] ?? p
    return Math.abs(q[0] - p[0]) > 2 && Math.abs(q[1] - p[1]) > 2
  })

type Solid = Readonly<{ kind: FormasSolid; size: number }>
type Stamp = Readonly<{ shape: 'quadrado' | 'circulo'; size: number }>

/** O que cada sólido carimba: o cubo, um quadrado; o cilindro e o cone, um círculo. */
export const formasPrint = (solid: Solid): Stamp => ({
  shape: solid.kind === 'cubo' ? 'quadrado' : 'circulo',
  size: solid.size,
})

export const FORMAS_SOLID_NAMES: Record<FormasSolid, string> = {
  cubo: 'cubo',
  cilindro: 'cilindro',
  cone: 'cone',
}

/** O nome da marca: “quadrado”, “círculo grande”, “círculo pequeno”. */
export function formasStampName(stamps: readonly Stamp[], stamp: Stamp): string {
  if (stamp.shape === 'quadrado') return 'quadrado'
  const sizes = stamps.filter((item) => item.shape === 'circulo').map((item) => item.size)
  if (sizes.length < 2) return 'círculo'
  return stamp.size >= Math.max(...sizes) ? 'círculo grande' : 'círculo pequeno'
}

const stampOf = (config: FormasConfig, id: string | null | undefined) =>
  config.stamps?.find((stamp) => stamp.id === id)

/** O sólido deixa exatamente esta marca. */
export function formasFits(solid: Solid, stamp: Stamp): boolean {
  const print = formasPrint(solid)
  return print.shape === stamp.shape && print.size === stamp.size
}

/** Gira a peça um quarto de volta (no sentido do relógio), encostada no canto. */
export function formasTurn(cells: readonly FormasCell[]): FormasCell[] {
  const height = Math.max(...cells.map(([, y]) => y)) + 1
  return cells.map(([x, y]) => [height - 1 - y, x] as const)
}
/** Vira a peça no espelho (direita ↔ esquerda). */
export function formasMirror(cells: readonly FormasCell[]): FormasCell[] {
  const width = Math.max(...cells.map(([x]) => x)) + 1
  return cells.map(([x, y]) => [width - 1 - x, y] as const)
}
/** A chave da peça, encostada no canto (para comparar duas peças na mesma posição). */
export function formasKey(cells: readonly FormasCell[]): string {
  const minX = Math.min(...cells.map(([x]) => x))
  const minY = Math.min(...cells.map(([, y]) => y))
  return cells
    .map(([x, y]) => `${x - minX},${y - minY}`)
    .sort()
    .join('|')
}
/** O modelo girado `turns` quartos de volta. */
export function formasTurned(cells: readonly FormasCell[], turns: number): FormasCell[] {
  let now = [...cells]
  for (let i = 0; i < turns % 4; i++) now = formasTurn(now)
  return now
}
/** Quantos quartos de volta levam o modelo até a peça (`null`: girar não chega). */
export function formasTurnsTo(
  model: readonly FormasCell[],
  piece: readonly FormasCell[],
): number | null {
  for (let turns = 0; turns < 4; turns++)
    if (formasKey(formasTurned(model, turns)) === formasKey(piece)) return turns
  return null
}

const formas = defineExplorador(
  { config: formasConfig, play: formasPlay, solution: formasSolution },
  {
    label: 'Gira, olha e reconhece',
    guide: {
      skill: 'Formas em qualquer posição',
      home: 'Girar não muda a forma; virar no espelho muda. Recortem um L de papel e girem na mesa para comparar.',
    },
    configIssue(config) {
      const stageIssue = cardStageIssue(config.stage, Boolean(config.card))
      if (stageIssue) return stageIssue
      const kind = cardKindIssue(config.card?.options, 'figura', 'O cartão do giro usa peças.')
      if (kind) return kind
      if (config.stage === 'objeto') {
        const shapes = config.shapes
        if (!shapes) return [['shapes'], 'O varal precisa das formas.']
        if (!xunique(shapes.map((item) => item.id))) return [['shapes'], 'Formas repetidas.']
        if (!xunique(shapes.map((item) => item.color))) return [['shapes'], 'Uma cor por forma.']
        if (!shapes.some((item) => formasKind(item.points) === 'quadrado'))
          return [['shapes'], 'O varal precisa de quadrados.']
        return null
      }
      if (config.stage === 'desenho') {
        const { solids, stamps } = config
        if (!solids || !stamps || solids.length !== stamps.length)
          return [['solids'], 'Um sólido para cada marca.']
        if (!xunique(solids.map((item) => item.kind))) return [['solids'], 'Sólidos repetidos.']
        if (!xunique(stamps.map((item) => item.id))) return [['stamps'], 'Marcas repetidas.']
        // Cada sólido tem uma marca só dele (o cilindro e o cone, círculos de tamanhos diferentes).
        if (solids.some((solid) => stamps.filter((stamp) => formasFits(solid, stamp)).length !== 1))
          return [['stamps'], 'Cada sólido precisa de uma marca só dele.']
        return null
      }
      if (!config.model) return [['model'], 'O giro precisa da peça modelo.']
      return null
    },
    solutionIssue(config, solution) {
      if (config.stage !== 'objeto') return solution.squares ? 'Só o varal tem quadrados.' : null
      const squares = (config.shapes ?? [])
        .filter((item) => formasKind(item.points) === 'quadrado')
        .map((item) => item.id)
      const listed = solution.squares ?? []
      return listed.length === squares.length && squares.every((id) => listed.includes(id))
        ? null
        : 'Os quadrados da solução não são os do varal.'
    },
    cardExpected(config, options) {
      if (config.stage !== 'brinquedo' || !config.model) return null
      const model = config.model
      const right = options.flatMap((option, index) =>
        option.kind === 'figura' && formasTurnsTo(model, option.cells) !== null ? [index] : [],
      )
      return right.length === 1 ? (right[0] ?? null) : null
    },
    initialPlay(config) {
      if (config.stage === 'objeto') return { mechanic: 'formas', inBox: [] }
      if (config.stage === 'desenho')
        return { mechanic: 'formas', stamped: (config.solids ?? []).map(() => null) }
      return { mechanic: 'formas', turns: 0 }
    },
    playIssue(config, play) {
      if (config.stage === 'objeto') {
        if (play.stamped !== undefined || play.turns !== undefined) return 'O varal só tem a caixa.'
        if ((play.inBox ?? []).some((id) => !config.shapes?.some((item) => item.id === id)))
          return 'Forma desconhecida.'
        return null
      }
      if (config.stage === 'desenho') {
        const stamped = play.stamped ?? []
        if (play.inBox !== undefined || play.turns !== undefined)
          return 'Os carimbos só têm marcas.'
        if (stamped.length !== config.solids?.length) return 'Os sólidos não conferem.'
        const used = stamped.filter((id) => id !== null)
        if (used.some((id) => !stampOf(config, id))) return 'Marca desconhecida.'
        if (new Set(used).size !== used.length) return 'Dois sólidos na mesma marca.'
        return null
      }
      return play.inBox !== undefined || play.stamped !== undefined ? 'O giro só gira.' : null
    },
    answered(config, play) {
      if (config.stage === 'objeto') return (play.inBox ?? []).length > 0
      if (config.stage === 'desenho') return (play.stamped ?? []).some((id) => id !== null)
      return (play.turns ?? 0) > 0
    },
    evaluate(config, solution, play) {
      if (config.stage === 'objeto') {
        const shapes = config.shapes ?? []
        const inBox = play.inBox ?? []
        const squares = solution.squares ?? []
        const wrong = inBox
          .map((id) => shapes.find((item) => item.id === id))
          .find((item) => item && !squares.includes(item.id))
        if (wrong) {
          const kind = formasKind(wrong.points)
          const feedback =
            kind === 'triangulo'
              ? 'Essa forma tem só 3 lados.'
              : kind === 'losango'
                ? 'Os lados são iguais, mas os cantos são tortos. Quadrado tem cantos retos.'
                : 'Os lados não são todos iguais. Veja os risquinhos.'
          return xnotYet(feedback, 'Guardou uma forma que não é quadrado.', [wrong.id])
        }
        if (!inBox.length)
          return xnotYet('A caixa está vazia. Leve os quadrados para a caixa.', 'Caixa vazia.')
        const missing = shapes.filter(
          (item) => squares.includes(item.id) && !inBox.includes(item.id),
        )
        if (missing.length) {
          const shown = missing.find((item) => tilted(item.points)) ?? missing[0]
          return xnotYet(
            'Girar não muda a forma. Falta um quadrado.',
            `Faltou ${missing.length === 1 ? 'um quadrado' : `${missing.length} quadrados`}.`,
            shown ? [shown.id] : [],
          )
        }
        return xok(solution.explanation, `${inBox.length} quadrados na caixa.`)
      }
      if (config.stage === 'desenho') {
        const solids = config.solids ?? []
        const stamps = config.stamps ?? []
        const stamped = play.stamped ?? []
        const wrong = solids.findIndex((solid, i) => {
          const stamp = stampOf(config, stamped[i])
          return stamp !== undefined && !formasFits(solid, stamp)
        })
        const wrongSolid = solids[wrong]
        const wrongStamp = stampOf(config, stamped[wrong])
        if (wrongSolid && wrongStamp) {
          const own = stamps.find((stamp) => formasFits(wrongSolid, stamp)) ?? wrongStamp
          const name = FORMAS_SOLID_NAMES[wrongSolid.kind]
          const here = formasStampName(stamps, wrongStamp)
          return xnotYet(
            `O ${name} deixa um ${formasStampName(stamps, own)}. Essa marca é um ${here}.`,
            `Pôs o ${name} no ${here}.`,
            [`marca-${wrongStamp.id}`, `solido-${wrongSolid.kind}`],
          )
        }
        if (stamped.some((id) => id === null))
          return xnotYet('Leve cada sólido para a marca dele.', 'Falta sólido.')
        return xok(solution.explanation, 'Cada sólido na sua marca.')
      }
      return xnotYet('Gire o modelo e escolha no cartão.', 'Brinquedo do cartão.')
    },
    hasCheckButton: (config) => config.stage === 'objeto',
    decides(config, before, after) {
      if (config.stage !== 'desenho') return false
      const stamped = after.stamped ?? []
      const changed = stamped.findIndex((id, i) => id !== null && id !== (before.stamped ?? [])[i])
      const solid = config.solids?.[changed]
      const stamp = stampOf(config, stamped[changed])
      if (!solid || !stamp) return false
      // O sólido na marca errada já responde (carimba o que ele deixaria); o certo espera os outros.
      return !formasFits(solid, stamp) || stamped.every((id) => id !== null)
    },
  },
)

// ── E04 Desenhe a história ───────────────────────────────────────────────────────────────

/**
 * Faixas (objeto): Debinha tem `first`; Dedé tem `more` a mais; a criança dá balas ao Dedé do pote.
 * Barras (desenho): juntos têm `total` e Dedé tem `more` a mais; a criança ajusta a Debinha.
 * Caixas (brinquedo do cartão): `boxes` caixas iguais e `loose` balas soltas somam `total`.
 */
const historiaConfig = z
  .strictObject({
    mechanic: z.literal('historia'),
    stage: xstage,
    /** Faixas: as balas da Debinha. */
    first: xint(1, 12).optional(),
    /** Faixas e barras: quantas o Dedé tem a mais. */
    more: xint(1, 10).optional(),
    /** Barras e caixas: o total de balas. */
    total: xint(2, 22).optional(),
    /** Caixas: as balas soltas. */
    loose: xint(0, 12).optional(),
    /** Caixas: quantas caixas iguais. */
    boxes: xint(2, 3).optional(),
    /** O fim do controle (a faixa do Dedé, a Debinha, a caixa). */
    max: xint(2, 16),
    card: card.optional(),
  })
  .readonly()
const historiaPlay = z
  .strictObject({
    mechanic: z.literal('historia'),
    /** Faixas: as balas do Dedé. Barras: as da Debinha. Caixas: as de cada caixa. */
    count: xint(0, 16),
  })
  .readonly()
const historiaSolution = z
  .strictObject({
    mechanic: z.literal('historia'),
    /** Faixas: as balas do Dedé. Barras: as da Debinha. Caixas: as de cada caixa. */
    answer: xint(0, 16),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type HistoriaConfig = z.infer<typeof historiaConfig>

/** O que a história pede, pela conta das barras. */
function historiaExpected(config: HistoriaConfig): number | null {
  if (config.stage === 'objeto') return (config.first ?? 0) + (config.more ?? 0)
  if (config.stage === 'desenho') {
    const rest = (config.total ?? 0) - (config.more ?? 0)
    return rest > 0 && rest % 2 === 0 ? rest / 2 : null
  }
  const boxes = config.boxes ?? 2
  const rest = (config.total ?? 0) - (config.loose ?? 0)
  return rest > 0 && rest % boxes === 0 ? rest / boxes : null
}

/** O que as barras juntas dão: Debinha + Dedé (desenho) ou as caixas + as soltas (brinquedo). */
export function historiaSum(config: HistoriaConfig, count: number): number {
  if (config.stage === 'desenho') return count * 2 + (config.more ?? 0)
  if (config.stage === 'brinquedo') return count * (config.boxes ?? 2) + (config.loose ?? 0)
  return count
}

const historia = defineExplorador(
  { config: historiaConfig, play: historiaPlay, solution: historiaSolution },
  {
    label: 'Desenhe a história',
    guide: {
      skill: 'Problemas com barras',
      home: 'Desenhar barras alinhadas mostra quem tem mais e quanto a mais. Peça para a criança desenhar a história antes de fazer a conta.',
    },
    configIssue(config) {
      const stageIssue = cardStageIssue(config.stage, Boolean(config.card))
      if (stageIssue) return stageIssue
      const kind = cardKindIssue(config.card?.options, 'numero', 'O cartão das balas usa números.')
      if (kind) return kind
      if (config.stage === 'objeto' && (config.first === undefined || config.more === undefined))
        return [['first'], 'As faixas precisam da Debinha e de quanto o Dedé tem a mais.']
      if (config.stage === 'desenho' && (config.total === undefined || config.more === undefined))
        return [['total'], 'As barras precisam do total e de quanto o Dedé tem a mais.']
      if (
        config.stage === 'brinquedo' &&
        (config.total === undefined || config.loose === undefined)
      )
        return [['total'], 'As caixas precisam do total e das soltas.']
      const expected = historiaExpected(config)
      if (expected === null) return [['total'], 'A história não fecha em números inteiros.']
      if (expected > config.max) return [['max'], 'O controle precisa chegar na resposta.']
      return null
    },
    solutionIssue(config, solution) {
      return solution.answer === historiaExpected(config)
        ? null
        : 'A resposta não fecha a história.'
    },
    cardExpected(config, options) {
      const expected = historiaExpected(config)
      return config.stage === 'brinquedo' && expected !== null ? numberAt(options, expected) : null
    },
    initialPlay: (config) => ({ mechanic: 'historia', count: config.stage === 'objeto' ? 0 : 1 }),
    playIssue(config, play) {
      if (play.count > config.max) return 'Passou do fim do controle.'
      if (config.stage !== 'objeto' && play.count < 1) return 'O controle começa no 1.'
      return null
    },
    // O controle começa no 1 (desenho, brinquedo); a faixa do Dedé, vazia (objeto).
    answered: (config, play) => play.count > (config.stage === 'objeto' ? 0 : 1),
    evaluate(config, solution, play) {
      const n = play.count
      if (config.stage === 'objeto') {
        const first = config.first ?? 0
        const more = config.more ?? 0
        const summary = `Dedé com ${n}.`
        if (n === solution.answer) return xok(solution.explanation, summary)
        if (n === 0) return xnotYet('Dê balas a Dedé. Toque no pote.', summary)
        if (n === more)
          return xnotYet(
            `${capital(word(more))} é só a parte a mais. Dedé também tem as ${word(first)}!`,
            summary,
            ['oito'],
          )
        if (n < first)
          return xnotYet('Dedé tem MAIS que Debinha: a faixa dele passa da dela.', summary, [
            'linha',
          ])
        if (n === first)
          return xnotYet(`Agora Dedé tem o mesmo que Debinha. Ele tem ${more} a mais!`, summary, [
            'linha',
          ])
        if (n < first + more)
          return xnotYet(`Depois da linha de Debinha, Dedé tem só ${n - first}. Faltam.`, summary, [
            'mais',
          ])
        return xnotYet(
          `Passou! Depois da linha de Debinha, Dedé tem ${n - first}. Toque numa bala para devolver.`,
          summary,
          ['mais'],
        )
      }
      const sum = historiaSum(config, n)
      const total = config.total ?? 0
      if (sum === total) return xok(solution.explanation, `Juntos ${sum}.`)
      if (sum > total)
        return xnotYet(`Passou de ${total}. Toque no menos.`, `Juntos ${sum}.`, ['passou'])
      return xnotYet(
        config.stage === 'desenho'
          ? `Juntos têm ${sum}. Ainda não chegou no ${total}. Ponha mais balas para Debinha.`
          : `Juntos dá ${sum}. Ainda não chegou no ${total}.`,
        `Juntos ${sum}.`,
        ['falta'],
      )
    },
    hasCheckButton: (config) => config.stage !== 'brinquedo',
    decides(config, before, after) {
      if (config.stage !== 'desenho') return false
      const total = config.total ?? 0
      return (
        historiaSum(config, after.count) === total && historiaSum(config, before.count) !== total
      )
    },
  },
)

export const M1_MECHANICS = ['figurinhas', 'trem', 'formas', 'historia'] as const
export const M1_CONFIGS = [figurinhasConfig, tremConfig, formasConfig, historiaConfig] as const
export const M1_PLAYS = [figurinhasPlay, tremPlay, formasPlay, historiaPlay] as const
export const M1_SOLUTIONS = [
  figurinhasSolution,
  tremSolution,
  formasSolution,
  historiaSolution,
] as const
export const M1_LOGICA = { figurinhas, trem, formas, historia } as const
