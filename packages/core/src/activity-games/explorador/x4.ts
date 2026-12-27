import { z } from 'zod'
import { card, cardSolution } from '../comum'
import { defineExplorador, xexplanation, xint, xnotYet, xok, xoptions, xunique } from './base'

/**
 * Explorador · experiências das AULAS do curso de matemática (7–8 anos), grupo 4: E14–E18 (o código dos símbolos, guardar em caixas, a unidade importa, a linha do tempo, o menor contorno).
 * Não são jogos de biblioteca: cada aula tem a seção "Faça você" com dois momentos (1 · como no
 * vídeo, 2 · agora outro caso), e cada momento é uma configuração de uma destas mecânicas
 * (`aula_exp_*`, `momento: 1 | 2`). Mesmo registro do Explorador (`./index`), com algarismos.
 * Arquivo do agente deste grupo: só ele mexe aqui.
 *
 * Rodadas com passos (E14 M1: tirar dos dois lados e depois quanto vale; E14 M2: a estrela e depois
 * a lua; E15: guardar e depois quantas caixas; E16: os quilos, os pesos e quantos gramas; E17: andar
 * e depois quanto tempo; E18: a lista e depois o menor): quando o passo atual está certo e falta o
 * próximo, o avaliador devolve `not_yet` com a fala do próximo passo e a marca `etapa-N`; a tela
 * abre o passo seguinte. As falas e os números vêm dos protótipos `E14-Codigo` … `E18-Retangulos`.
 */

const momento = z.union([z.literal(1), z.literal(2)])
/** Cartas com números maiores (gramas: 6000, 1700). */
const xcartas = z.array(xint(0, 9999)).min(2).max(5).refine(xunique).readonly()
/** O porquê de cada carta errada (até 9999). */
const xporques = z
  .array(
    z.strictObject({ value: xint(0, 9999), text: z.string().trim().min(1).max(300) }).readonly(),
  )
  .max(6)
  .refine((items) => xunique(items.map((item) => item.value)))
  .readonly()
  .optional()
type Porques = z.infer<typeof xporques>

/** As experiências das aulas não têm cartão A–E. */
function semCartao(config: Readonly<{ card?: unknown }>): [string[], string] | null {
  return config.card ? [['card'], 'A experiência da aula não tem cartão.'] : null
}
const porqueDe = (whys: Porques, value: number) => whys?.find((item) => item.value === value)?.text
/** Os porquês são das cartas erradas que existem. */
function whysIssue(cartas: readonly number[] | undefined, certo: number, whys: Porques) {
  if (!whys?.length) return null
  if (!cartas) return 'Sem cartas, sem porquês.'
  if (whys.some((item) => item.value === certo || !cartas.includes(item.value)))
    return 'Os porquês são das cartas erradas.'
  return null
}
const soma = (values: readonly number[]) => values.reduce((total, value) => total + value, 0)

// ── E14 · O código dos símbolos ──
/**
 * Momento 1 (a balança): duas peças iguais e mais `soltas` cubinhos num prato; `total` cubinhos
 * no outro. Tirar um cubinho de cada lado, um de cada vez (a balança inclina no meio), até sobrarem
 * as duas peças; depois “quanto vale cada peça?” com as `cartas`. Momento 2 (os símbolos): a pista 1
 * é estrela + estrela = `pistas[0]`; a pista 2, estrela + lua = `pistas[1]`. Um cartão das `fichas`
 * na estrela preenche TODAS as estrelas; depois a lua.
 */
export const AULA_CODIGO_PECAS = 2
const codigoConfig = z
  .strictObject({
    mechanic: z.literal('aula_exp_codigo'),
    momento,
    /** Momento 1: os cubinhos ao lado das duas peças. */
    soltas: xint(1, 9).optional(),
    /** Momento 1: os cubinhos do outro prato. */
    total: xint(2, 18).optional(),
    /** Momento 1: “quanto vale cada peça?”. */
    cartas: xoptions.optional(),
    /** Momento 2: os totais das pistas (estrela + estrela, estrela + lua). */
    pistas: z
      .tuple([xint(2, 30), xint(2, 30)])
      .readonly()
      .optional(),
    /** Momento 2: os cartões de número para levar aos símbolos. */
    fichas: xoptions.optional(),
    card: card.optional(),
  })
  .readonly()
const codigoPlay = z
  .strictObject({
    mechanic: z.literal('aula_exp_codigo'),
    /** Momento 1: quantos cubinhos saíram de cada prato (esquerda, direita). */
    tirados: z.tuple([xint(0, 9), xint(0, 18)]).readonly(),
    /** Momento 1: a carta de quanto vale cada peça. */
    resposta: xint(0, 999).nullable(),
    /** Momento 2: o número na estrela (todas) e na lua. */
    estrela: xint(0, 999).nullable(),
    lua: xint(0, 999).nullable(),
  })
  .readonly()
const codigoSolution = z
  .strictObject({
    mechanic: z.literal('aula_exp_codigo'),
    /** Momento 1: quanto vale cada peça. */
    cada: xint(0, 999).optional(),
    /** Momento 2: os valores dos símbolos. */
    estrela: xint(0, 999).optional(),
    lua: xint(0, 999).optional(),
    whys: xporques,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()

const codigo = defineExplorador(
  { config: codigoConfig, play: codigoPlay, solution: codigoSolution },
  {
    label: 'Aula 14 · O código dos símbolos',
    guide: {
      skill: 'Descobrir o número escondido mantendo a igualdade',
      home: 'Com dois montes iguais de tampinhas, tirem o mesmo dos dois lados e vejam que continuam iguais. Depois inventem pistas: estrela mais estrela dá 12; quanto vale a estrela?',
    },
    configIssue(config) {
      const cartao = semCartao(config)
      if (cartao) return cartao
      if (config.momento === 1) {
        const { soltas, total, cartas } = config
        if (soltas === undefined || total === undefined || !cartas)
          return [['soltas'], 'O momento 1 tem soltas, total e cartas.']
        if (config.pistas || config.fichas)
          return [['pistas'], 'O momento 1 não tem pistas nem fichas.']
        const resto = total - soltas
        if (resto <= 0 || resto % AULA_CODIGO_PECAS)
          return [['total'], 'Tirando as soltas, o resto se reparte nas duas peças.']
        if (!cartas.includes(resto / AULA_CODIGO_PECAS))
          return [['cartas'], 'O valor de cada peça precisa estar nas cartas.']
        return null
      }
      const { pistas, fichas } = config
      if (!pistas || !fichas) return [['pistas'], 'O momento 2 tem pistas e fichas.']
      if (config.soltas !== undefined || config.total !== undefined || config.cartas)
        return [['soltas'], 'O momento 2 não tem a balança.']
      if (pistas[0] % 2) return [['pistas'], 'Duas estrelas iguais dão um total par.']
      const estrela = pistas[0] / 2
      const lua = pistas[1] - estrela
      if (lua < 0) return [['pistas'], 'A lua não pode ser negativa.']
      if (!fichas.includes(estrela) || !fichas.includes(lua))
        return [['fichas'], 'Os valores da estrela e da lua precisam estar nas fichas.']
      return null
    },
    solutionIssue(config, solution) {
      if (config.momento === 1) {
        const resto = (config.total ?? 0) - (config.soltas ?? 0)
        if (solution.cada !== resto / AULA_CODIGO_PECAS)
          return 'Cada peça vale o resto repartido nas duas.'
        if (solution.estrela !== undefined || solution.lua !== undefined)
          return 'O momento 1 não tem símbolos.'
        return whysIssue(config.cartas, solution.cada, solution.whys)
      }
      const [p1, p2] = config.pistas ?? [0, 0]
      if (solution.estrela !== p1 / 2 || solution.lua !== p2 - p1 / 2)
        return 'A estrela é a metade da pista 1; a lua, o que falta na pista 2.'
      if (solution.cada !== undefined || solution.whys?.length)
        return 'O momento 2 não tem cartas de resposta.'
      return null
    },
    initialPlay: () => ({
      mechanic: 'aula_exp_codigo',
      tirados: [0, 0],
      resposta: null,
      estrela: null,
      lua: null,
    }),
    playIssue(config, play) {
      const [e, d] = play.tirados
      if (config.momento === 1) {
        const soltas = config.soltas ?? 0
        if (e > soltas || d > soltas) return 'Tirou cubinhos demais.'
        if (Math.abs(e - d) > 1) return 'Tire um de cada lado, um de cada vez.'
        if (play.resposta !== null && (e < soltas || d < soltas))
          return 'Primeiro tire dos dois lados.'
        if (play.resposta !== null && !config.cartas?.includes(play.resposta))
          return 'Carta desconhecida.'
        if (play.estrela !== null || play.lua !== null) return 'O momento 1 não tem símbolos.'
        return null
      }
      if (e || d || play.resposta !== null) return 'O momento 2 não tem a balança.'
      const fichas = config.fichas ?? []
      if ([play.estrela, play.lua].some((value) => value !== null && !fichas.includes(value)))
        return 'Ficha desconhecida.'
      if (play.lua !== null && play.estrela === null) return 'Comece pela estrela.'
      return null
    },
    answered: (config, play) =>
      config.momento === 1
        ? play.tirados[0] === config.soltas && play.tirados[1] === config.soltas
        : play.estrela !== null,
    evaluate(config, solution, play) {
      if (config.momento === 1) {
        const soltas = config.soltas ?? 0
        const resto = (config.total ?? 0) - soltas
        const [e, d] = play.tirados
        if (e < soltas || d < soltas)
          return xnotYet(
            e === d
              ? 'Tire um cubinho de cada lado, até as peças ficarem sozinhas.'
              : 'A balança inclinou. Tire o mesmo do outro lado.',
            `Tirou ${e} e ${d}.`,
            e === d ? [] : [e > d ? 'prato-1' : 'prato-0'],
          )
        const r = play.resposta
        if (r === null)
          return xnotYet(
            'Ficaram só as peças. Quanto vale cada uma?',
            'Tirou dos dois lados; falta a carta.',
            ['etapa-2'],
          )
        if (r === solution.cada) return xok(solution.explanation, `Carta ${r}.`)
        return xnotYet(
          porqueDe(solution.whys, r) ?? `Duas peças de ${r} dão ${2 * r}, não ${resto}.`,
          `Carta ${r}.`,
          ['etapa-2', `carta-${r}`],
        )
      }
      const [p1, p2] = config.pistas ?? [0, 0]
      const v = play.estrela
      if (v === null) return xnotYet('Leve um cartão para a estrela.', 'Estrela vazia.')
      if (v !== solution.estrela)
        return xnotYet(`${v} mais ${v} dá ${2 * v}, não ${p1}.`, `Estrela ${v}.`, [
          'pista-0',
          'simbolo-estrela',
        ])
      const l = play.lua
      if (l === null)
        return xnotYet(
          `${v} mais ${v} dá ${p1}! A estrela vale ${v} nas duas pistas. Agora a lua.`,
          `Estrela ${v}; falta a lua.`,
          ['etapa-2'],
        )
      if (l !== solution.lua)
        return xnotYet(`${v} mais ${l} dá ${v + l}, não ${p2}.`, `Estrela ${v}, lua ${l}.`, [
          'etapa-2',
          'pista-1',
          'simbolo-lua',
        ])
      return xok(solution.explanation, `Estrela ${v}, lua ${l}.`)
    },
    hasCheckButton: () => false,
    // O último cubinho que iguala os dois lados, a carta, a estrela e a lua decidem.
    decides(config, before, after) {
      if (config.momento === 1) {
        const s = config.soltas ?? 0
        const tirou = (play: typeof after) => play.tirados[0] === s && play.tirados[1] === s
        return (
          (tirou(after) && !tirou(before)) ||
          (after.resposta !== null && after.resposta !== before.resposta)
        )
      }
      return (
        (after.estrela !== null && after.estrela !== before.estrela) ||
        (after.lua !== null && after.lua !== before.lua)
      )
    },
  },
)

// ── E15 · Guardar em caixas ──
/**
 * `pecas` peças num montinho e `caixas` caixas vazias onde cabem `cabe`. Tocar numa caixa a enche
 * (até `cabe`); arrastar uma peça leva uma. Uma caixa de cada vez: só abre outra depois de encher a
 * começada. Com todas guardadas, “quantas caixas?” com as `cartas`; com `pergunta: 'cheias'`, “quantas
 * ficam cheias?” (a sobra não conta).
 */
const guardarConfig = z
  .strictObject({
    mechanic: z.literal('aula_exp_guardar'),
    momento,
    pecas: xint(2, 36),
    cabe: xint(2, 5),
    caixas: xint(2, 8),
    pergunta: z.literal('cheias').optional(),
    cartas: xoptions,
    card: card.optional(),
  })
  .readonly()
const guardarPlay = z
  .strictObject({
    mechanic: z.literal('aula_exp_guardar'),
    /** Quantas peças há em cada caixa. */
    caixas: z.array(xint(0, 5)).max(8).readonly(),
    resposta: xint(0, 999).nullable(),
  })
  .readonly()
const guardarSolution = z
  .strictObject({
    mechanic: z.literal('aula_exp_guardar'),
    /** A menor quantidade de caixas; com `pergunta: 'cheias'`, quantas ficam cheias. */
    caixas: xint(1, 8),
    whys: xporques,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()

/** Quantas caixas são precisas (a sobra também precisa de caixa). */
export const aulaGuardarCaixas = (pecas: number, cabe: number) => Math.ceil(pecas / cabe)
const guardarResposta = (config: z.infer<typeof guardarConfig>) =>
  config.pergunta === 'cheias'
    ? Math.floor(config.pecas / config.cabe)
    : aulaGuardarCaixas(config.pecas, config.cabe)

const guardar = defineExplorador(
  { config: guardarConfig, play: guardarPlay, solution: guardarSolution },
  {
    label: 'Aula 15 · Guardar em caixas',
    guide: {
      skill: 'Dividir com resto: a pergunta decide o que fazer com a sobra',
      home: 'Guardem 17 brinquedos em potes onde cabem 3: encham um pote de cada vez. Quantos potes? E os que sobraram, onde vão?',
    },
    configIssue(config) {
      const cartao = semCartao(config)
      if (cartao) return cartao
      const precisa = aulaGuardarCaixas(config.pecas, config.cabe)
      if (precisa > config.caixas) return [['caixas'], 'Faltam caixas para guardar todas.']
      if (!config.cartas.includes(guardarResposta(config)))
        return [['cartas'], 'A quantidade de caixas precisa estar nas cartas.']
      return null
    },
    solutionIssue(config, solution) {
      if (solution.caixas !== guardarResposta(config))
        return config.pergunta === 'cheias'
          ? 'A resposta é a quantidade de caixas cheias.'
          : 'A resposta é a menor quantidade de caixas.'
      return whysIssue(config.cartas, solution.caixas, solution.whys)
    },
    initialPlay: (config) => ({
      mechanic: 'aula_exp_guardar',
      caixas: Array<number>(config.caixas).fill(0),
      resposta: null,
    }),
    playIssue(config, play) {
      if (play.caixas.length !== config.caixas) return 'Caixas desconhecidas.'
      if (play.caixas.some((q) => q > config.cabe)) return 'Caixa cheia demais.'
      if (soma(play.caixas) > config.pecas) return 'Peças demais.'
      if (play.caixas.filter((q) => q > 0 && q < config.cabe).length > 1)
        return 'Termine de encher a caixa que você começou.'
      if (play.resposta !== null) {
        if (soma(play.caixas) < config.pecas) return 'Primeiro guarde todas.'
        if (!config.cartas.includes(play.resposta)) return 'Carta desconhecida.'
      }
      return null
    },
    answered: (config, play) => soma(play.caixas) === config.pecas,
    evaluate(config, solution, play) {
      const guardadas = soma(play.caixas)
      if (guardadas < config.pecas)
        return xnotYet(
          'Guarde todas as peças. Toque numa caixa para encher.',
          `Guardou ${guardadas} de ${config.pecas}.`,
        )
      const r = play.resposta
      if (r === null)
        return xnotYet(
          config.pergunta === 'cheias'
            ? 'Todas guardadas! Quantas caixas ficaram cheias?'
            : 'Todas guardadas! Quantas caixas você usou?',
          'Guardou todas.',
          ['etapa-2'],
        )
      if (r === solution.caixas) return xok(solution.explanation, `Carta ${r}.`)
      // O que desmente a carta treme: a caixa da sobra (contou só as cheias) ou uma vazia.
      const sobra = play.caixas.findIndex((q) => q > 0 && q < config.cabe)
      const vazia = play.caixas.indexOf(0)
      const mostra =
        (config.pergunta === 'cheias' ? r > solution.caixas : r < solution.caixas) && sobra >= 0
          ? [`caixa-${sobra}`]
          : r > solution.caixas && r <= config.caixas && vazia >= 0
            ? [`caixa-${vazia}`]
            : []
      return xnotYet(
        porqueDe(solution.whys, r) ??
          (config.pergunta === 'cheias'
            ? `Conte só as caixas com ${config.cabe} peças.`
            : r < solution.caixas
              ? 'Conte todas as caixas com peças.'
              : 'Conte só as caixas com peças.'),
        `Carta ${r}.`,
        ['etapa-2', `carta-${r}`, ...mostra],
      )
    },
    hasCheckButton: () => false,
    // A última peça guardada e a carta decidem; encher caixa por caixa é o componente que guia.
    decides: (config, before, after) =>
      (soma(after.caixas) === config.pecas && soma(before.caixas) < config.pecas) ||
      (after.resposta !== null && after.resposta !== before.resposta),
  },
)

// ── E16 · A unidade importa ──
/**
 * A caixa aguenta `kg` quilos e já tem `ja` gramas; a balança de ponteiro mostra de `escala` a
 * `escala + 1000` gramas. 1º “`kg` kg são quantos gramas?” (`cartasKg`), que acende a linha do
 * limite; 2º pôr `pesos` (arrastar ou tocar) até o ponteiro chegar ao limite (passar faz o peso
 * voltar); 3º “quantos gramas você pôs?” (`cartas`).
 */
const unidadeConfig = z
  .strictObject({
    mechanic: z.literal('aula_exp_unidade'),
    momento,
    kg: xint(1, 9),
    ja: xint(0, 9999),
    escala: xint(0, 9000),
    cartasKg: xcartas,
    /** Os pesos que dá para pôr (100 g, 50 g). */
    pesos: z.array(xint(10, 500)).min(1).max(3).refine(xunique).readonly(),
    cartas: xcartas,
    card: card.optional(),
  })
  .readonly()
const unidadePlay = z
  .strictObject({
    mechanic: z.literal('aula_exp_unidade'),
    /** A carta dos quilos em gramas. */
    gramas: xint(0, 9999).nullable(),
    /** Os pesos postos na caixa, na ordem. */
    pesos: z.array(xint(10, 500)).max(30).readonly(),
    resposta: xint(0, 9999).nullable(),
  })
  .readonly()
const unidadeSolution = z
  .strictObject({
    mechanic: z.literal('aula_exp_unidade'),
    /** `kg` em gramas. */
    gramas: xint(1000, 9000),
    /** Quantos gramas faltavam até o limite. */
    falta: xint(1, 9999),
    whys: xporques,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()

const unidade = defineExplorador(
  { config: unidadeConfig, play: unidadePlay, solution: unidadeSolution },
  {
    label: 'Aula 16 · A unidade importa',
    guide: {
      skill: 'Trocar quilos por gramas antes de fazer a conta',
      home: 'No mercado, olhem um pacote de 1 kg e um de 500 g: quantos de 500 g fazem 1 kg? Um quilo são mil gramas. Se já há 700 g na sacola, quanto falta para 1 kg?',
    },
    configIssue(config) {
      const cartao = semCartao(config)
      if (cartao) return cartao
      const limite = config.kg * 1000
      if (config.escala + 1000 !== limite)
        return [['escala'], 'A escala vai de mil gramas abaixo do limite até o limite.']
      if (config.ja <= config.escala || config.ja >= limite)
        return [['ja'], 'O que já está na caixa fica dentro da escala, abaixo do limite.']
      const menor = Math.min(...config.pesos)
      if ((limite - config.ja) % menor) return [['pesos'], 'Os pesos precisam fechar o limite.']
      if (!config.cartasKg.includes(limite))
        return [['cartasKg'], 'Os quilos em gramas precisam estar nas cartas.']
      if (!config.cartas.includes(limite - config.ja))
        return [['cartas'], 'O que falta precisa estar nas cartas.']
      return null
    },
    solutionIssue(config, solution) {
      if (solution.gramas !== config.kg * 1000) return 'Um quilo são mil gramas.'
      if (solution.falta !== solution.gramas - config.ja)
        return 'O que falta é o limite menos o que já estava.'
      return whysIssue(config.cartas, solution.falta, solution.whys)
    },
    initialPlay: () => ({ mechanic: 'aula_exp_unidade', gramas: null, pesos: [], resposta: null }),
    playIssue(config, play) {
      const limite = config.kg * 1000
      if (play.gramas !== null && !config.cartasKg.includes(play.gramas))
        return 'Carta desconhecida.'
      if (play.pesos.some((peso) => !config.pesos.includes(peso))) return 'Peso desconhecido.'
      if (play.pesos.length && play.gramas !== limite) return 'Primeiro troque os quilos.'
      if (config.ja + soma(play.pesos) > limite) return 'Passou do limite.'
      if (play.resposta !== null) {
        if (config.ja + soma(play.pesos) < limite) return 'Primeiro chegue ao limite.'
        if (!config.cartas.includes(play.resposta)) return 'Carta desconhecida.'
      }
      return null
    },
    answered: (_config, play) => play.gramas !== null,
    evaluate(config, solution, play) {
      const limite = config.kg * 1000
      const g = play.gramas
      if (g === null)
        return xnotYet(`${config.kg} kg são quantos gramas?`, 'Falta trocar os quilos.')
      if (g !== solution.gramas)
        return xnotYet(
          g < 1000
            ? `Um quilo são mil gramas. ${g} g não chega nem a um quilo.`
            : 'Um quilo são mil gramas. Conte de mil em mil.',
          `Carta ${g}.`,
          [`carta-${g}`],
        )
      const agora = config.ja + soma(play.pesos)
      if (agora < limite)
        return xnotYet(
          `${config.kg} kg são ${limite} g: a linha vermelha. Ponha pesos até chegar nela.`,
          `Trocou os quilos; ${agora} g.`,
          ['etapa-2'],
        )
      const r = play.resposta
      if (r === null)
        return xnotYet(`Chegou em ${limite} g! Quantos gramas você pôs?`, 'Chegou ao limite.', [
          'etapa-3',
        ])
      if (r === solution.falta) return xok(solution.explanation, `Carta ${r}.`)
      // O saco que já estava treme (contou o que já estava); senão, os pesos postos.
      const doSaco = r === config.ja || r === config.ja - config.escala
      return xnotYet(
        porqueDe(solution.whys, r) ?? 'Some de novo os pesos que você pôs.',
        `Carta ${r}.`,
        ['etapa-3', `carta-${r}`, doSaco ? 'saco' : 'pesos'],
      )
    },
    hasCheckButton: () => false,
    // A carta dos quilos, o peso que chega ao limite e a carta final decidem.
    decides(config, before, after) {
      const limite = config.kg * 1000
      const chegou = (play: typeof after) => config.ja + soma(play.pesos) === limite
      return (
        (after.gramas !== null && after.gramas !== before.gramas) ||
        (chegou(after) && !chegou(before)) ||
        (after.resposta !== null && after.resposta !== before.resposta)
      )
    },
  },
)

// ── E17 · A linha do tempo ──
/**
 * Momento 1 (a linha do tempo): o evento começa em `inicio` (minutos do dia) e anda `blocos`
 * pedaços de `passo` minutos (“+15 min”, ou tocar no pedaço seguinte); a linha do `marco` (10h)
 * acende ao passar. Depois “quanto tempo passa das 10h?”. Momento 2 (o calendário): o mês tem
 * `dias` dias e começa no dia da semana `primeiro` (0 = domingo); hoje é `hoje`, a festa é na
 * `festa`. Anda uma casa por toque; depois “quantos dias até a festa?”.
 */
const tempoConfig = z
  .strictObject({
    mechanic: z.literal('aula_exp_tempo'),
    momento,
    /** Momento 1: o começo, em minutos do dia (9h45 = 585). */
    inicio: xint(0, 1439).optional(),
    passo: xint(5, 60).optional(),
    blocos: xint(2, 8).optional(),
    /** Momento 1: a hora que divide o intervalo (10h = 600). */
    marco: xint(0, 1439).optional(),
    /** Momento 2: o calendário. */
    dias: xint(28, 31).optional(),
    primeiro: xint(0, 6).optional(),
    hoje: xint(1, 31).optional(),
    festa: xint(1, 31).optional(),
    cartas: xoptions,
    card: card.optional(),
  })
  .readonly()
const tempoPlay = z
  .strictObject({
    mechanic: z.literal('aula_exp_tempo'),
    /** Quantos pedaços (ou dias) o marcador andou. */
    andou: xint(0, 31),
    resposta: xint(0, 999).nullable(),
  })
  .readonly()
const tempoSolution = z
  .strictObject({
    mechanic: z.literal('aula_exp_tempo'),
    resposta: xint(0, 999),
    whys: xporques,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()

/** A hora falada e escrita como no protótipo: 9h45, 10h, 11h15. */
export function aulaHora(minutos: number): string {
  const m = minutos % 60
  return `${Math.floor(minutos / 60)}h${m ? String(m).padStart(2, '0') : ''}`
}
type TempoConfig = z.infer<typeof tempoConfig>
/** Quantos passos até o fim: os pedaços (momento 1) ou os dias até a festa (momento 2). */
export function aulaTempoPassos(config: TempoConfig): number {
  return config.momento === 1 ? (config.blocos ?? 0) : (config.festa ?? 0) - (config.hoje ?? 0)
}

const tempo = defineExplorador(
  { config: tempoConfig, play: tempoPlay, solution: tempoSolution },
  {
    label: 'Aula 17 · A linha do tempo',
    guide: {
      skill: 'Contar intervalos de tempo sem contar a casa de partida',
      home: 'No calendário da casa, marquem hoje e um dia especial. Andem com o dedo uma casa por dia, contando só os movimentos. No relógio: das 9h45 até as 10h, quantos minutos?',
    },
    configIssue(config) {
      const cartao = semCartao(config)
      if (cartao) return cartao
      if (config.momento === 1) {
        const { inicio, passo, blocos, marco } = config
        if (inicio === undefined || passo === undefined || blocos === undefined || !marco)
          return [['inicio'], 'O momento 1 tem início, passo, blocos e marco.']
        if (config.hoje !== undefined || config.festa !== undefined)
          return [['hoje'], 'O momento 1 não tem calendário.']
        const fim = inicio + passo * blocos
        if (fim > 1439) return [['blocos'], 'O evento acaba no mesmo dia.']
        if (marco <= inicio || marco >= fim || (marco - inicio) % passo)
          return [['marco'], 'O marco cai numa divisa de pedaços, dentro do evento.']
        if (!config.cartas.includes(fim - marco))
          return [['cartas'], 'O tempo depois do marco precisa estar nas cartas.']
        return null
      }
      const { dias, primeiro, hoje, festa } = config
      if (dias === undefined || primeiro === undefined || hoje === undefined || !festa)
        return [['hoje'], 'O momento 2 tem dias, primeiro, hoje e festa.']
      if (config.inicio !== undefined || config.blocos !== undefined)
        return [['inicio'], 'O momento 2 não tem a linha do tempo.']
      if (festa <= hoje || festa > dias || festa - hoje > 14)
        return [['festa'], 'A festa vem depois de hoje, no mesmo mês.']
      if (!config.cartas.includes(festa - hoje))
        return [['cartas'], 'Os dias até a festa precisam estar nas cartas.']
      return null
    },
    solutionIssue(config, solution) {
      const certo =
        config.momento === 1
          ? (config.inicio ?? 0) + (config.passo ?? 0) * (config.blocos ?? 0) - (config.marco ?? 0)
          : (config.festa ?? 0) - (config.hoje ?? 0)
      if (solution.resposta !== certo)
        return config.momento === 1
          ? 'A resposta é o tempo depois do marco.'
          : 'A resposta são os movimentos até a festa.'
      return whysIssue(config.cartas, solution.resposta, solution.whys)
    },
    initialPlay: () => ({ mechanic: 'aula_exp_tempo', andou: 0, resposta: null }),
    playIssue(config, play) {
      const fim = aulaTempoPassos(config)
      if (play.andou > fim) return 'Andou além do fim.'
      if (play.resposta !== null) {
        if (play.andou < fim) return 'Primeiro ande até o fim.'
        if (!config.cartas.includes(play.resposta)) return 'Carta desconhecida.'
      }
      return null
    },
    answered: (config, play) => play.andou === aulaTempoPassos(config),
    evaluate(config, solution, play) {
      const fim = aulaTempoPassos(config)
      const r = play.resposta
      if (config.momento === 1) {
        const inicio = config.inicio ?? 0
        const passo = config.passo ?? 15
        const marco = config.marco ?? 0
        if (play.andou < fim)
          return xnotYet(`Toque em +${passo} min para andar.`, `Andou ${play.andou} de ${fim}.`)
        const total = passo * fim
        if (r === null)
          return xnotYet(
            `A sessão terminou às ${aulaHora(inicio + total)}. Quantos minutos de sessão vieram depois das ${aulaHora(marco)}?`,
            'Andou tudo; falta a carta.',
            ['etapa-2'],
          )
        if (r === solution.resposta) return xok(solution.explanation, `Carta ${r}.`)
        // Os pedaços que a carta contou tremem: o evento todo, ou só os de antes do marco.
        const antes = (marco - inicio) / passo
        const blocos =
          r === total
            ? Array.from({ length: fim }, (_, i) => `bloco-${i}`)
            : r === marco - inicio
              ? Array.from({ length: antes }, (_, i) => `bloco-${i}`)
              : []
        return xnotYet(
          porqueDe(solution.whys, r) ?? `Conte só os pedaços depois das ${aulaHora(marco)}.`,
          `Carta ${r}.`,
          ['etapa-2', `carta-${r}`, ...blocos],
        )
      }
      const hoje = config.hoje ?? 1
      if (play.andou < fim)
        return xnotYet('Ande uma casa por toque até a festa.', `Andou ${play.andou} de ${fim}.`)
      if (r === null)
        return xnotYet('Chegou na festa! Quantos dias até a festa?', 'Chegou; falta a carta.', [
          'etapa-2',
        ])
      if (r === solution.resposta) return xok(solution.explanation, `Carta ${r}.`)
      return xnotYet(
        porqueDe(solution.whys, r) ??
          (r > fim ? 'A casa de partida não é um movimento.' : 'Conte os movimentos no rastro.'),
        `Carta ${r}.`,
        ['etapa-2', `carta-${r}`, ...(r === fim + 1 ? [`dia-${hoje}`] : [])],
      )
    },
    hasCheckButton: () => false,
    // O último passo (chegar ao fim) e a carta decidem; andar é o componente que guia.
    decides(config, before, after) {
      const fim = aulaTempoPassos(config)
      return (
        (after.andou === fim && before.andou < fim) ||
        (after.resposta !== null && after.resposta !== before.resposta)
      )
    },
  },
)

// ── E18 · O menor contorno ──
/**
 * `quadradinhos` quadradinhos e o controle de linhas (1 a `linhasMax`). Com as linhas que fecham
 * retângulo, “Guardar” põe o retângulo na lista e conta o contorno; o mesmo retângulo deitado já
 * está na lista. Com todos na lista, tocar no de menor contorno.
 */
const retangulosConfig = z
  .strictObject({
    mechanic: z.literal('aula_exp_retangulos'),
    momento,
    quadradinhos: xint(4, 24),
    linhasMax: xint(2, 8),
    card: card.optional(),
  })
  .readonly()
const lado = xint(1, 24)
const retangulosPlay = z
  .strictObject({
    mechanic: z.literal('aula_exp_retangulos'),
    /** As linhas do controle agora. */
    linhas: xint(1, 8),
    /** Os retângulos guardados, na ordem: [linhas, colunas]. */
    lista: z
      .array(z.tuple([lado, lado]).readonly())
      .max(8)
      .readonly(),
    /** A linha da lista tocada como a de menor contorno. */
    escolha: xint(0, 7).nullable(),
  })
  .readonly()
const retangulosSolution = z
  .strictObject({
    mechanic: z.literal('aula_exp_retangulos'),
    /** O menor contorno. */
    contorno: xint(4, 50),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()

/** Os retângulos com `n` quadradinhos, sem repetir o deitado: [linhas, colunas], linhas ≤ colunas. */
export function aulaRetangulos(n: number): [number, number][] {
  const out: [number, number][] = []
  for (let r = 1; r * r <= n; r++) if (n % r === 0) out.push([r, n / r])
  return out
}
/** O contorno de um retângulo de quadradinhos. */
export const aulaContorno = ([r, c]: readonly [number, number]) => 2 * (r + c)
/** O mesmo retângulo, em pé ou deitado. */
export const aulaMesmoRetangulo = (a: readonly [number, number], b: readonly [number, number]) =>
  (a[0] === b[0] && a[1] === b[1]) || (a[0] === b[1] && a[1] === b[0])

const retangulos = defineExplorador(
  { config: retangulosConfig, play: retangulosPlay, solution: retangulosSolution },
  {
    label: 'Aula 18 · O menor contorno',
    guide: {
      skill: 'Conferir todas as escolhas antes de dizer qual é a melhor',
      home: 'Com 12 tampinhas, montem todos os retângulos (1 fila de 12, 2 de 6, 3 de 4) e contem a volta de cada um. Qual tem a menor volta? Como sabemos que não há outro melhor?',
    },
    configIssue(config) {
      const cartao = semCartao(config)
      if (cartao) return cartao
      const todos = aulaRetangulos(config.quadradinhos)
      if (todos.length < 2) return [['quadradinhos'], 'Precisa dar mais de um retângulo.']
      if (todos.some(([r]) => r > config.linhasMax))
        return [['linhasMax'], 'O controle precisa alcançar todos os retângulos.']
      if (config.linhasMax > config.quadradinhos)
        return [['linhasMax'], 'Não há mais linhas que quadradinhos.']
      return null
    },
    solutionIssue(config, solution) {
      const menor = Math.min(...aulaRetangulos(config.quadradinhos).map(aulaContorno))
      return solution.contorno === menor ? null : 'A resposta é o menor contorno.'
    },
    initialPlay: () => ({ mechanic: 'aula_exp_retangulos', linhas: 1, lista: [], escolha: null }),
    playIssue(config, play) {
      if (play.linhas > config.linhasMax) return 'Linhas demais.'
      if (play.lista.some(([r, c]) => r * c !== config.quadradinhos || r > config.linhasMax))
        return 'Esse retângulo não tem os quadradinhos todos.'
      if (play.lista.some((a, i) => play.lista.some((b, j) => j < i && aulaMesmoRetangulo(a, b))))
        return 'Esse já está na lista.'
      if (play.escolha !== null && play.escolha >= play.lista.length) return 'Linha desconhecida.'
      return null
    },
    answered: (_config, play) => play.lista.length > 0,
    evaluate(config, solution, play) {
      const total = aulaRetangulos(config.quadradinhos).length
      const ultimo = play.lista.at(-1)
      if (!ultimo) return xnotYet('Mude as linhas e guarde cada retângulo.', 'Lista vazia.')
      const completa = play.lista.length >= total
      const e = play.escolha
      if (e !== null && !completa)
        return xnotYet(
          'Antes, confira todas as escolhas.',
          `Escolheu com ${play.lista.length} de ${total}.`,
        )
      if (e === null)
        return completa
          ? xnotYet(
              `Contorno ${aulaContorno(ultimo)}. Todos na lista! Qual tem o menor contorno? Toque nele.`,
              'Lista completa.',
              ['etapa-2'],
            )
          : xnotYet(
              `Contorno ${aulaContorno(ultimo)}. Tem outro retângulo? Mude as linhas.`,
              `Guardou ${play.lista.length} de ${total}.`,
            )
      const escolhido = play.lista[e]
      const summary = `Escolheu ${escolhido?.join(' × ')}.`
      if (escolhido && aulaContorno(escolhido) === solution.contorno)
        return xok(solution.explanation, summary)
      return xnotYet('Compare os números do contorno.', summary, ['etapa-2', `linha-${e}`])
    },
    hasCheckButton: () => false,
    // “Guardar” um retângulo novo e o toque numa linha da lista decidem; mudar as linhas, não.
    decides: (_config, before, after) =>
      after.lista.length > before.lista.length ||
      (after.escolha !== null && after.escolha !== before.escolha),
  },
)

export const X4_MECHANICS = [
  'aula_exp_codigo',
  'aula_exp_guardar',
  'aula_exp_unidade',
  'aula_exp_tempo',
  'aula_exp_retangulos',
] as const
export const X4_CONFIGS = [
  codigoConfig,
  guardarConfig,
  unidadeConfig,
  tempoConfig,
  retangulosConfig,
] as const
export const X4_PLAYS = [codigoPlay, guardarPlay, unidadePlay, tempoPlay, retangulosPlay] as const
export const X4_SOLUTIONS = [
  codigoSolution,
  guardarSolution,
  unidadeSolution,
  tempoSolution,
  retangulosSolution,
] as const
export const X4_LOGICA = {
  aula_exp_codigo: codigo,
  aula_exp_guardar: guardar,
  aula_exp_unidade: unidade,
  aula_exp_tempo: tempo,
  aula_exp_retangulos: retangulos,
} as const
