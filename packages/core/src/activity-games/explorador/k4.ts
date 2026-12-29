import { z } from 'zod'
import { card, cardSolution } from '../comum'
import type { FaiscaGameEvaluation } from '../evaluate'
import { defineExplorador, xexplanation, xint, xnotYet, xok, xunique } from './base'
import {
  KIT_CONFIG,
  KIT_JOGADA,
  KIT_SOLUCAO,
  type KitLacunaSolucao,
  kAvalia,
  kConfereRegistro,
  kDigitou,
  kEscolheuPorque,
  kitIssue,
  kitJogadaInicial,
  kitPlayIssue,
  kregistro,
  kregistroSolucao,
} from './kit-aulas'

/**
 * Construtor · experiências das AULAS do curso de matemática (9–10 anos), grupo 4: aulas 16–20
 * (canvas de 18/12/2026): os dois aros, o código dos símbolos, guardar em caixas, o quadro das
 * trocas e o retângulo dos produtos. Arquivo do agente deste grupo: só ele mexe aqui.
 *
 * Cada momento tem o plano no alto e o registro parcial (`registro`: as lacunas que a criança
 * completa pelo teclado de toque). A config diz quantas lacunas há e quantos algarismos cada uma
 * mostra (`lacunas`); o teclado aceita até `k4TecladoMax` (um algarismo a mais nas lacunas de um,
 * como no protótipo, para o erro de dois algarismos ter o seu porquê). Os números certos e os
 * porquês ficam só na solução.
 *
 * Passos (como no `x3.ts`): quando o passo atual está certo e falta o próximo, o avaliador devolve
 * `not_yet` com a fala do próximo passo e a marca `etapa-N` (N = o passo do plano em que a
 * criança está, de 1 a 3); a tela abre a lacuna seguinte. O número errado devolve a fala dele e as
 * marcas `lacuna`, `lacuna-<i>` e as do material. As falas e os números vêm dos protótipos
 * `C16-Aros` … `C20-Produtos` (`gen-aulas-con/c16.py` … `c20.py`).
 */

const momento = z.union([z.literal(1), z.literal(2)])
/**
 * `semAntecipar: true` (guardar, trocas e produtos; o Arquiteto liga, revisão de 22/12/2026): as
 * falas fixas não dizem o número de uma lacuna ainda vazia nem a conta que dá esse número (o produto
 * das caixas cheias antes da sobra, a sobra na caixa a mais, as fichas de uma coluna, o corte
 * certo); dizem o que conferir. Ausente = como antes.
 */
const semAntecipar = z.literal(true)
/** Quantos algarismos cada lacuna do registro mostra, na ordem em que o teclado as abre. */
const klacunas = z.array(xint(1, 5)).min(1).max(8).readonly()
/** O teclado aceita pelo menos 2 algarismos (o erro “11” numa lacuna de um algarismo). */
export const k4TecladoMax = (digitos: number) => Math.max(digitos, 2)

/** As experiências das aulas não têm cartão A–E. */
function semCartao(config: Readonly<{ card?: unknown }>): [string[], string] | null {
  return config.card ? [['card'], 'A experiência da aula não tem cartão.'] : null
}
type Registro = readonly (number | null)[]
const soma = (values: readonly number[]) => values.reduce((total, value) => total + value, 0)

/** A solução tem uma resposta por lacuna, que cabe nela e é a conta do material. */
function registroIssue(
  lacunas: readonly number[],
  registro: readonly KitLacunaSolucao[],
  certos: readonly number[],
): string | null {
  if (registro.length !== lacunas.length) return 'Uma resposta para cada lacuna do registro.'
  for (const [i, lacuna] of registro.entries()) {
    if (String(lacuna.certo).length > k4TecladoMax(lacunas[i] ?? 1))
      return 'O número certo precisa caber na lacuna.'
    if (lacuna.certo !== certos[i]) return `A lacuna ${i + 1} não confere com o material.`
  }
  return null
}

/** O registro da jogada cabe na config e é preenchido na ordem (sem pular lacuna). */
function registroPlayIssue(
  lacunas: readonly number[],
  registro: Registro,
  emOrdem = true,
): string | null {
  if (registro.length > lacunas.length) return 'Lacunas demais no registro.'
  if (registro.some((v, i) => v !== null && String(v).length > k4TecladoMax(lacunas[i] ?? 1)))
    return 'Algarismos demais numa lacuna.'
  if (emOrdem && registro.some((v, i) => v !== null && registro.slice(0, i).includes(null)))
    return 'Complete o registro na ordem.'
  return null
}
const preencheu = (registro: Registro) => registro.some((v) => v !== null)
/** A fala de um número errado calculada pelo material (não dá para listar todos). */
const errou = (fala: string, indice: number, valor: number, extras: readonly string[] = []) =>
  xnotYet(fala, `Lacuna ${indice + 1}: ${valor}.`, ['lacuna', `lacuna-${indice}`, ...extras])
const certoDe = (registro: readonly KitLacunaSolucao[], i: number) => registro[i]?.certo ?? -1

// ── C16 · Os dois aros ──────────────────────────────────────────────────────────────────────
/**
 * Dois aros que se cruzam: `a` usam A, `b` usam B e `ab` usam os dois. 1º o cartão “`ab` usam A e
 * B” vai para uma região (`regiao`: 0 só A, 1 A e B, 2 só B); só o meio serve. Depois o registro:
 * com 3 lacunas, “só A = a − ab”, “só B = b − ab” e “pelo menos um = só A + ab + só B”; com 1, só
 * o total (momento 2: uma etapa de apoio a menos).
 */
const arosConfig = z
  .strictObject({
    mechanic: z.literal('aula_con_aros'),
    momento,
    a: xint(1, 99),
    b: xint(1, 99),
    ab: xint(1, 98),
    /** O que cada aro reúne ("skate" e "patins"). Sem nomes, valem A e B. */
    nomes: z
      .tuple([z.string().min(2).max(10), z.string().min(2).max(10)])
      .readonly()
      .optional(),
    lacunas: klacunas,
    ...KIT_CONFIG,
    card: card.optional(),
  })
  .readonly()
const arosPlay = z
  .strictObject({
    mechanic: z.literal('aula_con_aros'),
    /** Onde o cartão dos dois foi posto: 0 só A, 1 A e B, 2 só B. */
    regiao: xint(0, 2).nullable(),
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
const arosSolution = z
  .strictObject({
    mechanic: z.literal('aula_con_aros'),
    registro: kregistroSolucao,
    explanation: xexplanation,
    ...KIT_SOLUCAO,
    card: cardSolution.optional(),
  })
  .readonly()

/** O nome de cada região dos aros (também o `aria-label` da tela). */
export const K4_REGIOES_AROS = ['só A', 'A e B', 'só B'] as const
export const regioesDosAros = ({
  nomes,
}: Pick<z.infer<typeof arosConfig>, 'nomes'>): readonly [string, string, string] =>
  nomes ? [`só ${nomes[0]}`, 'os dois', `só ${nomes[1]}`] : K4_REGIOES_AROS

const aros = defineExplorador(
  { config: arosConfig, play: arosPlay, solution: arosSolution },
  {
    label: 'Aula 16 · Os dois aros',
    guide: {
      skill: 'Contar a união de dois conjuntos sem contar o meio duas vezes',
      home: 'Perguntem em casa quem gosta de suco e quem gosta de leite. Desenhem dois círculos que se cruzam: quem gosta dos dois fica no meio. Quantos gostam de pelo menos um?',
    },
    configIssue(config) {
      const cartao = semCartao(config)
      if (cartao) return cartao
      if (config.ab >= config.a || config.ab >= config.b)
        return [['ab'], 'Os que usam os dois são menos que os de cada aro.']
      if (config.lacunas.length !== 3 && config.lacunas.length !== 1)
        return [['lacunas'], 'O registro tem 3 lacunas (só A, só B, total) ou só o total.']
      return null
    },
    solutionIssue(config, solution) {
      const soA = config.a - config.ab
      const soB = config.b - config.ab
      const total = soA + config.ab + soB
      return (
        kitIssue(config, solution) ??
        registroIssue(
          config.lacunas,
          solution.registro,
          config.lacunas.length === 3 ? [soA, soB, total] : [total],
        )
      )
    },
    initialPlay: (config) => ({
      mechanic: 'aula_con_aros',
      regiao: null,
      registro: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      if (play.regiao !== 1 && preencheu(play.registro)) return 'Primeiro ponha o cartão no meio.'
      return registroPlayIssue(config.lacunas, play.registro)
    },
    answered: (_config, play) => play.regiao !== null || preencheu(play.registro),
    evaluate(config, solution, play) {
      return kAvalia(config, solution, play, avaliaAros(config, solution, play))
    },
    hasCheckButton: () => false,
    // Pôr o cartão numa região, um número no ✓ e o porquê decidem.
    decides: (_config, before, after) =>
      kEscolheuPorque(before, after) ||
      kDigitou(before.registro, after.registro) ||
      (after.regiao !== null && after.regiao !== before.regiao),
  },
)

function avaliaAros(
  config: z.infer<typeof arosConfig>,
  solution: z.infer<typeof arosSolution>,
  play: z.infer<typeof arosPlay>,
): FaiscaGameEvaluation {
  const { a, b, ab } = config
  const [nomeA, nomeB] = config.nomes ?? ['A', 'B']
  if (play.regiao === null)
    return xnotYet(`Onde ficam os ${ab} que usam os dois? Toque na região.`, 'Cartão fora.')
  if (play.regiao !== 1)
    return xnotYet(
      'Quem usa os dois fica dentro dos dois aros.',
      `Cartão em ${regioesDosAros(config)[play.regiao]}.`,
      [`regiao-${play.regiao}`],
    )
  const conferido = kConfereRegistro(solution.registro, play.registro)
  if (conferido.tipo === 'errado') return conferido.avaliacao
  if (conferido.tipo === 'certo')
    return xok(solution.explanation, `Pelo menos um: ${play.registro.at(-1)}.`)
  const [soA, soB] = play.registro
  if (config.lacunas.length === 1)
    return xnotYet(
      `Isso: os ${ab} no meio. Quantos usam pelo menos um? Digite o total.`,
      'Meio certo; falta o total.',
      ['etapa-3'],
    )
  if (conferido.indice === 0)
    return xnotYet(
      `Isso: os ${ab} ficam no meio. Quantos usam só ${nomeA}? ${a} − ${ab}.`,
      `Meio certo; falta só ${nomeA}.`,
      ['etapa-2'],
    )
  if (conferido.indice === 1)
    return xnotYet(
      `Isso: ${soA} só ${nomeA}. E só ${nomeB}? ${b} − ${ab}.`,
      `Só ${nomeA} certo; falta só ${nomeB}.`,
      ['etapa-2'],
    )
  return xnotYet(
    `Isso: ${soB} só ${nomeB}. Agora todos: ${soA} + ${ab} + ${soB}.`,
    `Só ${nomeB} certo; falta o total.`,
    ['etapa-3'],
  )
}

// ── C17 · O código dos símbolos ─────────────────────────────────────────────────────────────
/**
 * Momento 1 (a balança do E14, `x4.ts`): duas peças iguais e mais `soltas` cubinhos num prato,
 * `total` no outro. Tirar um cubinho de cada lado, um de cada vez (`tirados`); depois o registro
 * “total − soltas = ☐☐”, “resto ÷ 2 = ☐” e a conferência “cada + cada + soltas = ☐☐”.
 * Momento 2 (os símbolos): estrela + estrela = `pistas[0]`; estrela + lua = `pistas[1]`; a 3ª
 * pista, lua + lua + estrela = ☐☐. O registro é a estrela, a lua e a pista 3: o valor digitado
 * aparece em TODAS as cópias do símbolo.
 */
const codigoConfig = z
  .strictObject({
    mechanic: z.literal('aula_con_codigo'),
    momento,
    /** Momento 1: os cubinhos ao lado das duas peças. */
    soltas: xint(1, 9).optional(),
    /** Momento 1: os cubinhos do outro prato. */
    total: xint(2, 30).optional(),
    /** Momento 2: os totais das pistas 1 (estrela + estrela) e 2 (estrela + lua). */
    pistas: z
      .tuple([xint(2, 40), xint(2, 40)])
      .readonly()
      .optional(),
    lacunas: klacunas,
    ...KIT_CONFIG,
    card: card.optional(),
  })
  .readonly()
const codigoPlay = z
  .strictObject({
    mechanic: z.literal('aula_con_codigo'),
    /** Momento 1: quantos cubinhos saíram de cada prato (o das peças, o do total). */
    tirados: z.tuple([xint(0, 9), xint(0, 9)]).readonly(),
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
const codigoSolution = z
  .strictObject({
    mechanic: z.literal('aula_con_codigo'),
    registro: kregistroSolucao,
    explanation: xexplanation,
    ...KIT_SOLUCAO,
    card: cardSolution.optional(),
  })
  .readonly()

/** Os símbolos das três pistas do momento 2 (a tela desenha nesta ordem). */
export const K4_PISTAS_CODIGO = [
  ['estrela', 'estrela'],
  ['estrela', 'lua'],
  ['lua', 'lua', 'estrela'],
] as const

const codigo = defineExplorador(
  { config: codigoConfig, play: codigoPlay, solution: codigoSolution },
  {
    label: 'Aula 17 · O código dos símbolos',
    guide: {
      skill: 'Descobrir o número escondido e conferir em todas as relações',
      home: 'Inventem pistas com dois símbolos: estrela mais estrela dá 12; estrela mais lua dá 10. Quanto vale cada um? Confiram numa terceira pista.',
    },
    configIssue(config) {
      const cartao = semCartao(config)
      if (cartao) return cartao
      if (config.lacunas.length !== 3) return [['lacunas'], 'O registro tem 3 lacunas.']
      const { soltas, total, pistas } = config
      if (soltas !== undefined || total !== undefined) {
        if (soltas === undefined || total === undefined || pistas)
          return [['soltas'], 'A balança tem soltas e total, sem pistas.']
        const resto = total - soltas
        if (resto <= 0 || resto % 2) return [['total'], 'O resto se reparte nas duas peças.']
        if (total > 18) return [['total'], 'No máximo 18 cubinhos no prato.']
        return null
      }
      if (!pistas) return [['pistas'], 'O momento tem a balança ou as pistas.']
      if (pistas[0] % 2) return [['pistas'], 'Duas estrelas iguais dão um total par.']
      if (pistas[1] <= pistas[0] / 2) return [['pistas'], 'A lua vale mais que zero.']
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      if (config.pistas) {
        const [p1, p2] = config.pistas
        const estrela = p1 / 2
        const lua = p2 - estrela
        return registroIssue(config.lacunas, solution.registro, [estrela, lua, 2 * lua + estrela])
      }
      const soltas = config.soltas ?? 0
      const resto = (config.total ?? 0) - soltas
      return registroIssue(config.lacunas, solution.registro, [resto, resto / 2, resto + soltas])
    },
    initialPlay: (config) => ({
      mechanic: 'aula_con_codigo',
      tirados: [0, 0],
      registro: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      const [e, d] = play.tirados
      if (config.pistas) {
        if (e || d) return 'O momento dos símbolos não tem a balança.'
      } else {
        const soltas = config.soltas ?? 0
        if (e > soltas || d > soltas) return 'Tirou cubinhos demais.'
        if (Math.abs(e - d) > 1) return 'Tire um de cada lado, um de cada vez.'
        if (preencheu(play.registro) && (e < soltas || d < soltas))
          return 'Primeiro tire dos dois lados.'
      }
      return registroPlayIssue(config.lacunas, play.registro)
    },
    answered: (_config, play) =>
      play.tirados[0] > 0 || play.tirados[1] > 0 || preencheu(play.registro),
    evaluate(config, solution, play) {
      const jogo = config.pistas
        ? avaliaSimbolos(config.pistas, solution, play.registro)
        : avaliaBalanca(config.soltas ?? 0, config.total ?? 0, solution, play)
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // O último cubinho que iguala os dois lados, um número no ✓ e o porquê decidem.
    decides(config, before, after) {
      const s = config.soltas ?? 0
      const tirou = (play: typeof after) =>
        !config.pistas && play.tirados[0] === s && play.tirados[1] === s
      return (
        kEscolheuPorque(before, after) ||
        kDigitou(before.registro, after.registro) ||
        (tirou(after) && !tirou(before))
      )
    },
  },
)

function avaliaBalanca(
  soltas: number,
  total: number,
  solution: z.infer<typeof codigoSolution>,
  play: z.infer<typeof codigoPlay>,
): FaiscaGameEvaluation {
  const resto = total - soltas
  const cada = resto / 2
  const [e, d] = play.tirados
  if (e < soltas || d < soltas)
    return xnotYet(
      e === d
        ? `Tire ${soltas} cubinhos dos dois lados, um de cada vez.`
        : 'A balança inclinou. Tire o mesmo do outro lado.',
      `Tirou ${e} e ${d}.`,
      e === d ? [] : [e > d ? 'prato-1' : 'prato-0'],
    )
  const conferido = kConfereRegistro(solution.registro, play.registro)
  if (conferido.tipo === 'errado') return conferido.avaliacao
  if (conferido.tipo === 'certo') return xok(solution.explanation, `Conferiu ${total}.`)
  if (conferido.indice === 0)
    return xnotYet(
      `Tirou ${soltas} dos dois lados. Complete o registro: ${total} menos ${soltas} é igual a quanto?`,
      'Tirou dos dois lados; falta o registro.',
      ['etapa-1'],
    )
  if (conferido.indice === 1)
    return xnotYet(
      `Isso: 2 peças valem ${resto}. Agora reparta: ${resto} dividido por 2.`,
      `${total} − ${soltas} = ${resto}; falta repartir.`,
      ['etapa-2'],
    )
  return xnotYet(
    `${cada} e ${cada} dá ${resto}. Agora confira: as duas peças e mais ${soltas} dão quanto?`,
    `Cada peça ${cada}; falta conferir.`,
    ['etapa-3'],
  )
}

function avaliaSimbolos(
  pistas: readonly [number, number],
  solution: z.infer<typeof codigoSolution>,
  registro: Registro,
): FaiscaGameEvaluation {
  const [p1, p2] = pistas
  const [estrela = null, lua = null, p3 = null] = registro
  if (estrela === null)
    return xnotYet(
      'Cada símbolo esconde um número. Quanto vale a estrela? Olhe a pista 1.',
      'Estrela vazia.',
    )
  if (estrela !== certoDe(solution.registro, 0))
    return errou(`${estrela} mais ${estrela} dá ${2 * estrela}, não ${p1}.`, 0, estrela, [
      'pista-0',
    ])
  if (lua === null)
    return xnotYet(
      `${estrela} mais ${estrela} dá ${p1}! A estrela vale ${estrela} em todas as pistas. E a lua?`,
      `Estrela ${estrela}; falta a lua.`,
      ['etapa-2'],
    )
  if (lua !== certoDe(solution.registro, 1))
    return errou(`${estrela} mais ${lua} dá ${estrela + lua}, não ${p2}.`, 1, lua, ['pista-1'])
  if (p3 === null)
    return xnotYet(
      `${estrela} mais ${lua} dá ${p2}! A lua vale ${lua}. Agora a pista 3, com os mesmos valores.`,
      `Estrela ${estrela}, lua ${lua}; falta a pista 3.`,
      ['etapa-3'],
    )
  const conferido = kConfereRegistro(solution.registro, registro, { desde: 2, extras: ['pista-2'] })
  if (conferido.tipo === 'errado') return conferido.avaliacao
  return xok(solution.explanation, `Estrela ${estrela}, lua ${lua}, pista 3: ${p3}.`)
}

// ── C18 · Guardar em caixas ─────────────────────────────────────────────────────────────────
/**
 * O jogo do E15 (`x4.ts`): `pecas` peças no montinho e `caixas` caixas vazias onde cabem `cabe`.
 * Tocar numa caixa a enche; arrastar ou tocar numa peça leva uma; uma caixa de cada vez. Com 2
 * lacunas (momento 1): quando já não cabe outra caixa cheia, “sobra ☐”; a sobra vai para outra
 * caixa; “caixas: ☐”. Com 1 lacuna (momento 2, sem o registro da sobra): “caixas: ☐” assim que
 * não cabe outra caixa cheia (a sobra pode ficar fora: a resposta certa a guarda).
 */
const guardarConfig = z
  .strictObject({
    mechanic: z.literal('aula_con_guardar'),
    momento,
    pecas: xint(2, 60),
    cabe: xint(2, 6),
    caixas: xint(2, 9),
    lacunas: klacunas,
    semAntecipar: semAntecipar.optional(),
    ...KIT_CONFIG,
    card: card.optional(),
  })
  .readonly()
const guardarPlay = z
  .strictObject({
    mechanic: z.literal('aula_con_guardar'),
    /** Quantas peças há em cada caixa. */
    caixas: z.array(xint(0, 6)).max(9).readonly(),
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
const guardarSolution = z
  .strictObject({
    mechanic: z.literal('aula_con_guardar'),
    registro: kregistroSolucao,
    explanation: xexplanation,
    ...KIT_SOLUCAO,
    card: cardSolution.optional(),
  })
  .readonly()

/** As caixas cheias que cabem (as outras peças são a sobra). */
export const k4CaixasCheias = (pecas: number, cabe: number) => Math.floor(pecas / cabe)

const guardar = defineExplorador(
  { config: guardarConfig, play: guardarPlay, solution: guardarSolution },
  {
    label: 'Aula 18 · Guardar em caixas',
    guide: {
      skill: 'Escolher a operação e interpretar o resto: a sobra também precisa de caixa',
      home: 'Guardem 23 brinquedos em potes onde cabem 4. Quantos potes ficam cheios? Sobra algum? Quantos potes são precisos, no mínimo?',
    },
    configIssue(config) {
      const cartao = semCartao(config)
      if (cartao) return cartao
      if (Math.ceil(config.pecas / config.cabe) > config.caixas)
        return [['caixas'], 'Faltam caixas para guardar todas.']
      if (config.pecas % config.cabe === 0) return [['pecas'], 'A conta precisa de uma sobra.']
      if (config.lacunas.length !== 2 && config.lacunas.length !== 1)
        return [['lacunas'], 'O registro tem a sobra e as caixas, ou só as caixas.']
      return null
    },
    solutionIssue(config, solution) {
      const caixas = Math.ceil(config.pecas / config.cabe)
      const sobra = config.pecas % config.cabe
      return (
        kitIssue(config, solution) ??
        registroIssue(
          config.lacunas,
          solution.registro,
          config.lacunas.length === 2 ? [sobra, caixas] : [caixas],
        )
      )
    },
    initialPlay: (config) => ({
      mechanic: 'aula_con_guardar',
      caixas: Array<number>(config.caixas).fill(0),
      registro: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      if (play.caixas.length !== config.caixas) return 'Caixas desconhecidas.'
      if (play.caixas.some((q) => q > config.cabe)) return 'Caixa cheia demais.'
      if (soma(play.caixas) > config.pecas) return 'Peças demais.'
      if (play.caixas.filter((q) => q > 0 && q < config.cabe).length > 1)
        return 'Termine de encher a caixa que você começou.'
      const cheias = play.caixas.filter((q) => q === config.cabe).length
      if (preencheu(play.registro) && cheias < k4CaixasCheias(config.pecas, config.cabe))
        return 'Primeiro encha as caixas.'
      return registroPlayIssue(config.lacunas, play.registro)
    },
    answered: (_config, play) => soma(play.caixas) > 0 || preencheu(play.registro),
    evaluate(config, solution, play) {
      return kAvalia(config, solution, play, avaliaGuardar(config, solution, play))
    },
    hasCheckButton: () => false,
    // A caixa cheia que deixa só a sobra, a última peça guardada, um número no ✓ e o porquê
    // decidem; encher caixa por caixa é a tela que guia.
    decides(config, before, after) {
      const q = k4CaixasCheias(config.pecas, config.cabe)
      const cheias = (play: typeof after) => play.caixas.filter((n) => n === config.cabe).length
      return (
        kEscolheuPorque(before, after) ||
        kDigitou(before.registro, after.registro) ||
        (cheias(after) === q && cheias(before) < q) ||
        (soma(after.caixas) === config.pecas && soma(before.caixas) < config.pecas)
      )
    },
  },
)

function avaliaGuardar(
  config: z.infer<typeof guardarConfig>,
  solution: z.infer<typeof guardarSolution>,
  play: z.infer<typeof guardarPlay>,
): FaiscaGameEvaluation {
  const { pecas, cabe } = config
  const q = k4CaixasCheias(pecas, cabe)
  const sobra = pecas - q * cabe
  const cheias = play.caixas.filter((n) => n === cabe).length
  const pilha = pecas - soma(play.caixas)
  if (cheias < q)
    return xnotYet(
      `Guarde as ${pecas} peças. Cabem ${cabe} em cada caixa. Toque numa caixa para encher.`,
      `${cheias} caixas cheias.`,
    )
  const comSobra = config.lacunas.length === 2
  const ultima = config.lacunas.length - 1
  if (comSobra) {
    const conferido = kConfereRegistro(solution.registro, play.registro, {
      ate: 1,
      extras: pilha > 0 ? ['pilha'] : [],
    })
    if (conferido.tipo === 'errado') return conferido.avaliacao
    if (conferido.tipo === 'falta')
      return xnotYet(
        config.semAntecipar
          ? 'Não cabe mais nenhuma caixa cheia. Quantas peças sobraram? Escreva no registro.'
          : `${q} caixas cheias: ${q} × ${cabe} = ${q * cabe}. Quantas peças sobraram? Escreva no registro.`,
        `${q} cheias; falta a sobra.`,
        ['etapa-2'],
      )
    if (pilha > 0)
      return xnotYet(
        sobra === 1
          ? 'Sobrou uma. E ela? Ela também precisa de caixa.'
          : `Sobraram ${sobra}. E elas? Elas também precisam de caixa.`,
        'Sobra certa; falta guardar a sobra.',
        ['etapa-2', 'pilha'],
      )
  }
  const resposta = play.registro[ultima] ?? null
  if (resposta === null)
    return pilha > 0
      ? xnotYet(
          `Não dá mais uma caixa cheia. Quantas caixas para guardar todas as ${pecas}?`,
          `${q} cheias; falta quantas caixas.`,
          ['etapa-2'],
        )
      : xnotYet(
          comSobra
            ? 'Todas guardadas! Quantas caixas você usou? Escreva no registro.'
            : 'Todas guardadas! Quantas caixas você usou?',
          'Guardou todas; falta quantas caixas.',
          ['etapa-3'],
        )
  const certo = certoDe(solution.registro, ultima)
  if (resposta === certo) return xok(solution.explanation, `Caixas: ${resposta}.`)
  // O que desmente o número treme: a sobra fora, a caixa da sobra (contou só as cheias) ou uma
  // vazia (contou demais).
  const aberta = play.caixas.findIndex((n) => n > 0 && n < cabe)
  const vazia = play.caixas.indexOf(0)
  const mostra =
    resposta < certo
      ? pilha > 0
        ? ['pilha']
        : aberta >= 0
          ? [`caixa-${aberta}`]
          : []
      : resposta <= config.caixas && vazia >= 0
        ? [`caixa-${vazia}`]
        : []
  if (!comSobra && pilha === 0 && resposta === certo - 1)
    return errou(
      config.semAntecipar
        ? 'A caixa da sobra também conta.'
        : `A caixa com as ${sobra} da sobra também conta.`,
      ultima,
      resposta,
      mostra,
    )
  const conferido = kConfereRegistro(solution.registro, play.registro, {
    desde: ultima,
    extras: mostra,
  })
  return conferido.tipo === 'errado'
    ? conferido.avaliacao
    : xok(solution.explanation, `Caixas: ${resposta}.`)
}

// ── C19 · O quadro das trocas ───────────────────────────────────────────────────────────────
/**
 * O quadro de ordens M C D U com as fichas de `a` e, embaixo, a conta armada `a − b`. Tocar numa
 * ordem troca 1 ficha dela por 10 da ordem à direita (`trocas[j]` = quantas fichas da ordem j
 * foram trocadas). Com 5 lacunas (momento 1): o resultado de cada coluna, das unidades para a
 * esquerda, e a conferência “resultado + b = ☐☐☐☐”. Com 2 (momento 2, sem as lacunas por coluna):
 * o resultado inteiro e a conferência.
 */
const trocasConfig = z
  .strictObject({
    mechanic: z.literal('aula_con_trocas'),
    momento,
    a: xint(1000, 9999),
    b: xint(1, 9999),
    lacunas: klacunas,
    semAntecipar: semAntecipar.optional(),
    ...KIT_CONFIG,
    card: card.optional(),
  })
  .readonly()
const trocasPlay = z
  .strictObject({
    mechanic: z.literal('aula_con_trocas'),
    /** Quantas fichas de cada ordem (M, C, D, U) viraram 10 da ordem à direita. */
    trocas: z.tuple([xint(0, 9), xint(0, 19), xint(0, 19), z.literal(0)]).readonly(),
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
const trocasSolution = z
  .strictObject({
    mechanic: z.literal('aula_con_trocas'),
    registro: kregistroSolucao,
    explanation: xexplanation,
    ...KIT_SOLUCAO,
    card: cardSolution.optional(),
  })
  .readonly()

/** As ordens, da maior para a menor. */
export const K4_ORDENS = ['milhares', 'centenas', 'dezenas', 'unidades'] as const
export const K4_ORDEM_UMA = ['milhar', 'centena', 'dezena', 'unidade'] as const
/** Os 4 algarismos de um número (M, C, D, U). */
export const k4Algarismos = (n: number): [number, number, number, number] => [
  Math.floor(n / 1000) % 10,
  Math.floor(n / 100) % 10,
  Math.floor(n / 10) % 10,
  n % 10,
]
/** As fichas de cada ordem depois das trocas. */
export const k4Quadro = (a: number, trocas: readonly number[]) =>
  k4Algarismos(a).map((n, j) => n - (trocas[j] ?? 0) + 10 * (j > 0 ? (trocas[j - 1] ?? 0) : 0))
const maiuscula = (texto: string) => `${texto.charAt(0).toUpperCase()}${texto.slice(1)}`

const trocas = defineExplorador(
  { config: trocasConfig, play: trocasPlay, solution: trocasSolution },
  {
    label: 'Aula 19 · O quadro das trocas',
    guide: {
      skill: 'Subtrair trocando 1 de uma ordem por 10 da ordem de baixo, e conferir somando',
      home: 'Com moedas de 1 e notas de 10, paguem 7 de 32: falta unidade, então troquem uma nota por dez moedas. Depois somem o que pagaram com o que sobrou.',
    },
    configIssue(config) {
      const cartao = semCartao(config)
      if (cartao) return cartao
      if (config.b >= config.a) return [['b'], 'Tira-se um número menor.']
      if (config.lacunas.length !== 5 && config.lacunas.length !== 2)
        return [['lacunas'], 'O registro tem as 4 colunas e a soma, ou o resultado e a soma.']
      return null
    },
    solutionIssue(config, solution) {
      const res = config.a - config.b
      const [m, c, d, u] = k4Algarismos(res)
      return (
        kitIssue(config, solution) ??
        registroIssue(
          config.lacunas,
          solution.registro,
          config.lacunas.length === 5 ? [u, d, c, m, config.a] : [res, config.a],
        )
      )
    },
    initialPlay: (config) => ({
      mechanic: 'aula_con_trocas',
      trocas: [0, 0, 0, 0],
      registro: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      const quadro = k4Quadro(config.a, play.trocas)
      if (quadro.some((n) => n < 0)) return 'Trocou uma ficha que não havia.'
      if (quadro.some((n) => n > 19)) return 'Fichas demais numa ordem.'
      return registroPlayIssue(config.lacunas, play.registro)
    },
    answered: (_config, play) =>
      play.direta != null || play.trocas.some((n) => n > 0) || preencheu(play.registro),
    evaluate(config, solution, play) {
      const jogo =
        config.lacunas.length === 5
          ? avaliaColunas(config, solution, play)
          : avaliaResultado(config, solution, play.registro)
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // Um número no ✓ e o porquê decidem; trocar fichas no quadro é a tela que guia.
    decides: (_config, before, after) =>
      kEscolheuPorque(before, after) || kDigitou(before.registro, after.registro),
  },
)

function avaliaColunas(
  config: z.infer<typeof trocasConfig>,
  solution: z.infer<typeof trocasSolution>,
  play: z.infer<typeof trocasPlay>,
): FaiscaGameEvaluation {
  const B = k4Algarismos(config.b)
  const q = k4Quadro(config.a, play.trocas)
  const etapa = () => (q.every((n, j) => n >= (B[j] ?? 0)) ? 'etapa-2' : 'etapa-1')
  for (let i = 0; i < 4; i++) {
    const c = 3 - i
    const topo = q[c] ?? 0
    const tira = B[c] ?? 0
    const v = play.registro[i] ?? null
    if (v === null) {
      if (i === 0)
        return xnotYet(
          `Comece pelas unidades: ${topo} − ${tira}. Escreva o resultado embaixo da conta.`,
          'Nada ainda.',
        )
      return topo < tira
        ? xnotYet(
            `${maiuscula(K4_ORDENS[c] ?? '')}: ${topo} − ${tira} não dá. Falta: troque uma ficha da ordem de cima.`,
            `Coluna ${c}: falta trocar.`,
            [etapa()],
          )
        : xnotYet(`Isso. Agora ${c === 0 ? 'os' : 'as'} ${K4_ORDENS[c]}.`, `Coluna ${c}.`, [
            etapa(),
          ])
    }
    if (topo < tira)
      return errou(`Não dá para tirar ${tira} de ${topo}. Troque primeiro.`, i, v, [
        `ordem-${c - 1}`,
      ])
    if (v === certoDe(solution.registro, i)) continue
    if ((play.trocas[c] ?? 0) > 0 && v === topo + 1 - tira)
      return errou(
        config.semAntecipar
          ? 'Depois de trocar, a ordem fica com uma a menos. Conte as fichas dela no quadro.'
          : `Depois de trocar, a ordem fica com uma a menos: são ${topo}.`,
        i,
        v,
        [`ordem-${c}`],
      )
    return errou(
      config.semAntecipar
        ? `Confira no quadro quantas fichas há ${c === 0 ? 'nos' : 'nas'} ${K4_ORDENS[c]} agora e tire as da conta de baixo.`
        : `Confira no quadro: são ${topo} ${K4_ORDENS[c]}; tire ${tira}.`,
      i,
      v,
      [`ordem-${c}`],
    )
  }
  const res = config.a - config.b
  const conferido = kConfereRegistro(solution.registro, play.registro, { desde: 4 })
  if (conferido.tipo === 'errado') return conferido.avaliacao
  if (conferido.tipo === 'falta')
    return xnotYet(
      `${res}! Agora confira: some ${res} com o que foi tirado, ${config.b}.`,
      `Resultado ${res}; falta conferir.`,
      ['etapa-3'],
    )
  return xok(solution.explanation, `${res} + ${config.b} = ${config.a}.`)
}

function avaliaResultado(
  config: z.infer<typeof trocasConfig>,
  solution: z.infer<typeof trocasSolution>,
  registro: Registro,
): FaiscaGameEvaluation {
  const conferido = kConfereRegistro(solution.registro, registro)
  if (conferido.tipo === 'errado') return conferido.avaliacao
  if (conferido.tipo === 'certo')
    return xok(solution.explanation, `${registro[0]} + ${config.b} = ${config.a}.`)
  if (conferido.indice === 0)
    return xnotYet(
      `Agora ${config.a} − ${config.b}, sem ajuda por coluna. Troque no quadro e escreva o resultado.`,
      'Nada ainda.',
    )
  const res = registro[0] ?? 0
  return xnotYet(
    `${res}! Agora confira: some ${res} com ${config.b}.`,
    `Resultado ${res}; falta conferir.`,
    ['etapa-3'],
  )
}

// ── C20 · O retângulo dos produtos ──────────────────────────────────────────────────────────
/**
 * Um retângulo `largura` × `altura`. 1º cortar cada lado em dezenas e unidades (botões
 * `cortesLargura` / `cortesAltura`, um deles certo); 2º as 4 regiões (0 dezenas × dezenas,
 * 1 unidades × dezenas, 2 dezenas × unidades, 3 unidades × unidades): as `prontas` já vêm com a
 * área; nas outras, a criança toca (`foco`) e digita; 3º a soma das quatro áreas. O registro tem
 * 5 lacunas: as áreas das 4 regiões (as prontas ficam vazias) e a soma; as áreas, em qualquer
 * ordem.
 */
const kcorte = z.tuple([xint(1, 98), xint(1, 98)]).readonly()
const kcortes = z
  .array(kcorte)
  .min(2)
  .max(3)
  .refine((itens) => xunique(itens))
  .readonly()
const produtosConfig = z
  .strictObject({
    mechanic: z.literal('aula_con_produtos'),
    momento,
    largura: xint(11, 99),
    altura: xint(11, 99),
    cortesLargura: kcortes,
    cortesAltura: kcortes,
    /** As regiões que já vêm com a área (momento 1: duas). */
    prontas: z
      .array(xint(0, 3))
      .max(3)
      .refine((itens) => xunique(itens))
      .readonly(),
    /** A malha fraca, com a escala igual nos dois lados (sem ela, as unidades engrossam). */
    malha: z.boolean().optional(),
    /** A ordem das áreas na linha da soma (padrão 0, 1, 2, 3). */
    ordem: z
      .tuple([xint(0, 3), xint(0, 3), xint(0, 3), xint(0, 3)])
      .readonly()
      .optional(),
    lacunas: klacunas,
    semAntecipar: semAntecipar.optional(),
    ...KIT_CONFIG,
    card: card.optional(),
  })
  .readonly()
const produtosPlay = z
  .strictObject({
    mechanic: z.literal('aula_con_produtos'),
    /** O botão de corte tocado em cada lado (índice), ou ainda nada. */
    corteLargura: xint(0, 2).nullable(),
    corteAltura: xint(0, 2).nullable(),
    /** A região aberta no teclado agora. */
    foco: xint(0, 3).nullable(),
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
const produtosSolution = z
  .strictObject({
    mechanic: z.literal('aula_con_produtos'),
    registro: kregistroSolucao,
    explanation: xexplanation,
    ...KIT_SOLUCAO,
    card: cardSolution.optional(),
  })
  .readonly()

/** Dezenas e unidades de um lado. */
export const k4Partes = (lado: number): [number, number] => [lado - (lado % 10), lado % 10]
/** O índice do corte em dezenas e unidades entre os botões (-1 se não há). */
export const k4CorteCerto = (lado: number, cortes: readonly (readonly [number, number])[]) => {
  const [d, u] = k4Partes(lado)
  return cortes.findIndex(([x, y]) => x === d && y === u)
}
/** As medidas de uma região: a largura (dezenas ou unidades) e a altura. */
export const k4Regiao = (largura: number, altura: number, i: number) => {
  const w = k4Partes(largura)[i % 2] ?? 0
  const h = k4Partes(altura)[Math.floor(i / 2)] ?? 0
  return { w, h }
}

const produtos = defineExplorador(
  { config: produtosConfig, play: produtosPlay, solution: produtosSolution },
  {
    label: 'Aula 20 · O retângulo dos produtos',
    guide: {
      skill: 'Multiplicar decompondo os fatores em dezenas e unidades (as quatro áreas)',
      home: 'Desenhem um retângulo de 23 por 12 em papel quadriculado. Cortem 23 em 20 e 3, e 12 em 10 e 2. Calculem as quatro áreas e somem.',
    },
    configIssue(config) {
      const cartao = semCartao(config)
      if (cartao) return cartao
      const lados = [
        ['cortesLargura', config.largura, config.cortesLargura],
        ['cortesAltura', config.altura, config.cortesAltura],
      ] as const
      for (const [campo, lado, cortes] of lados) {
        if (lado % 10 === 0) return [[campo], 'O lado precisa ter dezenas e unidades.']
        if (cortes.some(([x, y]) => x + y !== lado))
          return [[campo], 'Cada corte soma o lado inteiro.']
        if (k4CorteCerto(lado, cortes) < 0)
          return [[campo], 'O corte em dezenas e unidades precisa estar entre os botões.']
      }
      if (config.prontas.length > 2) return [['prontas'], 'A criança faz pelo menos duas áreas.']
      if (config.ordem && !xunique(config.ordem)) return [['ordem'], 'Cada área uma vez na soma.']
      if (config.lacunas.length !== 5) return [['lacunas'], 'O registro tem as 4 áreas e a soma.']
      return null
    },
    solutionIssue(config, solution) {
      const areas = [0, 1, 2, 3].map((i) => {
        const { w, h } = k4Regiao(config.largura, config.altura, i)
        return w * h
      })
      return (
        kitIssue(config, solution) ??
        registroIssue(config.lacunas, solution.registro, [...areas, soma(areas)])
      )
    },
    initialPlay: (config) => ({
      mechanic: 'aula_con_produtos',
      corteLargura: null,
      corteAltura: null,
      foco: null,
      registro: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      if (play.corteLargura !== null && play.corteLargura >= config.cortesLargura.length)
        return 'Corte desconhecido.'
      if (play.corteAltura !== null && play.corteAltura >= config.cortesAltura.length)
        return 'Corte desconhecido.'
      if (play.foco !== null && config.prontas.includes(play.foco))
        return 'Essa área já vem pronta.'
      if (play.registro.some((v, i) => v !== null && config.prontas.includes(i)))
        return 'Essa área já vem pronta.'
      const cortou =
        play.corteLargura === k4CorteCerto(config.largura, config.cortesLargura) &&
        play.corteAltura === k4CorteCerto(config.altura, config.cortesAltura)
      if ((preencheu(play.registro) || play.foco !== null) && !cortou)
        return 'Primeiro corte os dois lados.'
      const somaFeita = (play.registro[4] ?? null) !== null
      const todas = [0, 1, 2, 3].every(
        (i) => config.prontas.includes(i) || (play.registro[i] ?? null) !== null,
      )
      if (somaFeita && !todas) return 'Primeiro as quatro áreas.'
      return registroPlayIssue(config.lacunas, play.registro, false)
    },
    answered: (_config, play) =>
      play.direta != null ||
      play.corteLargura !== null ||
      play.corteAltura !== null ||
      preencheu(play.registro),
    evaluate(config, solution, play) {
      return kAvalia(config, solution, play, avaliaProdutos(config, solution, play))
    },
    hasCheckButton: () => false,
    // Um corte tocado, um número no ✓ e o porquê decidem; abrir uma região, não.
    decides: (_config, before, after) =>
      kEscolheuPorque(before, after) ||
      kDigitou(before.registro, after.registro) ||
      (after.corteLargura !== null && after.corteLargura !== before.corteLargura) ||
      (after.corteAltura !== null && after.corteAltura !== before.corteAltura),
  },
)

function avaliaProdutos(
  config: z.infer<typeof produtosConfig>,
  solution: z.infer<typeof produtosSolution>,
  play: z.infer<typeof produtosPlay>,
): FaiscaGameEvaluation {
  const { largura, altura } = config
  const lados = [
    { campo: 'largura', lado: largura, cortes: config.cortesLargura, toque: play.corteLargura },
    { campo: 'altura', lado: altura, cortes: config.cortesAltura, toque: play.corteAltura },
  ] as const
  if (play.corteLargura === null && play.corteAltura === null)
    return xnotYet(
      `O retângulo mede ${largura} por ${altura}. Corte cada lado em dezenas e unidades.`,
      'Sem cortes.',
    )
  for (const { campo, lado, cortes, toque } of lados) {
    if (toque === null || toque === k4CorteCerto(lado, cortes)) continue
    const [d, u] = k4Partes(lado)
    return xnotYet(
      config.momento === 1 && !config.semAntecipar
        ? `Corte em dezenas e unidades: ${d} e ${u}.`
        : `Corte em dezenas e unidades: quantas dezenas inteiras cabem no ${lado}?`,
      `Corte ${toque + 1} no lado ${lado}.`,
      [`corte-${campo}-${toque}`],
    )
  }
  const feito = lados.find((l) => l.toque !== null)
  if (feito && lados.some((l) => l.toque === null)) {
    const [d, u] = k4Partes(feito.lado)
    return xnotYet(
      `${feito.lado} = ${d} + ${u}. Agora corte o outro lado.`,
      `Cortou ${feito.lado}.`,
      ['etapa-1'],
    )
  }
  const areas = [0, 1, 2, 3].map((i) => {
    const { w, h } = k4Regiao(largura, altura, i)
    return {
      i,
      w,
      h,
      area: w * h,
      pronta: config.prontas.includes(i),
      valor: play.registro[i] ?? null,
    }
  })
  // A área errada: a do foco primeiro (a que acabou de entrar), senão a primeira.
  const erradas = areas.filter((g) => !g.pronta && g.valor !== null && g.valor !== g.area)
  const errada = erradas.find((g) => g.i === play.foco) ?? erradas[0]
  if (errada && errada.valor !== null) {
    const { w, h, valor: v, i } = errada
    const fala =
      v === w + h
        ? `${w} + ${h} soma os lados. A área é ${w} vezes ${h}.`
        : w >= 10 && v === (w / 10) * h
          ? `O ${w} vale ${w}, não ${w / 10}. Confira: ${w} vezes ${h}.`
          : h >= 10 && v === (h / 10) * w
            ? `O ${h} vale ${h}, não ${h / 10}. Confira: ${w} vezes ${h}.`
            : `Confira: ${h} fileiras de ${w}.`
    return errou(fala, i, v, [`regiao-${i}`])
  }
  if (areas.some((g) => !g.pronta && g.valor === null)) {
    const foco = areas.find((g) => g.i === play.foco && !g.pronta && g.valor !== null)
    if (foco)
      return xnotYet(
        `Isso! ${foco.w} × ${foco.h} = ${foco.valor}. Toque noutro retângulo.`,
        `Área ${foco.i + 1} certa.`,
        ['etapa-2'],
      )
    const prontas = areas.filter((g) => g.pronta).map((g) => g.area)
    return xnotYet(
      prontas.length
        ? `Quatro retângulos! ${prontas.join(' e ')} já estão feitos. Toque num outro e escreva a área.`
        : 'Quatro retângulos! Toque num deles e escreva a área.',
      'Cortou os dois lados.',
      ['etapa-2'],
    )
  }
  const total = play.registro[4] ?? null
  if (total === null)
    return xnotYet('As quatro áreas estão prontas. Agora some todas.', 'Falta a soma.', ['etapa-3'])
  // A soma de só dois cantos: os dois retângulos do meio tremem.
  const cantos = (areas[0]?.area ?? 0) + (areas[3]?.area ?? 0)
  const meio = total === cantos ? ['regiao-1', 'regiao-2'] : []
  const conferido = kConfereRegistro(solution.registro, play.registro, { desde: 4, extras: meio })
  if (conferido.tipo === 'errado') return conferido.avaliacao
  return xok(solution.explanation, `Soma ${total}.`)
}

export const K4_MECHANICS = [
  'aula_con_aros',
  'aula_con_codigo',
  'aula_con_guardar',
  'aula_con_trocas',
  'aula_con_produtos',
] as const
export const K4_CONFIGS = [
  arosConfig,
  codigoConfig,
  guardarConfig,
  trocasConfig,
  produtosConfig,
] as const
export const K4_PLAYS = [arosPlay, codigoPlay, guardarPlay, trocasPlay, produtosPlay] as const
export const K4_SOLUTIONS = [
  arosSolution,
  codigoSolution,
  guardarSolution,
  trocasSolution,
  produtosSolution,
] as const
export const K4_LOGICA = {
  aula_con_aros: aros,
  aula_con_codigo: codigo,
  aula_con_guardar: guardar,
  aula_con_trocas: trocas,
  aula_con_produtos: produtos,
} as const
