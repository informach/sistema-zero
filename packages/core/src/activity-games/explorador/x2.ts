import { z } from 'zod'
import { card, cardSolution } from '../comum'
import {
  defineExplorador,
  xexplanation,
  xint,
  xnotYet,
  xok,
  xoptions,
  xunique,
  xwhys,
} from './base'

/**
 * Explorador · experiências das AULAS do curso de matemática (7–8 anos), grupo 2: E05–E09 (a fita na régua, a direita de quem anda, a tabela das combinações, a tabela e o gráfico, a balança).
 * Não são jogos de biblioteca: cada aula tem a seção "Faça você" com dois momentos (1 · como no
 * vídeo, 2 · agora outro caso), e cada momento é uma configuração de uma destas mecânicas
 * (`aula_exp_*`, `momento: 1 | 2`). Mesmo registro do Explorador (`./index`), com algarismos.
 * Arquivo do agente deste grupo: só ele mexe aqui.
 *
 * Os protótipos aprovados (`E05-Regua` … `E09-Balanca`) são a referência das falas, dos números e
 * dos passos. Nenhum tem botão Conferir: o toque que decide já confere. Os passos que só pedem uma
 * ação (trocar o metro, encher a tabela, somar as barras, tirar da balança) o componente guia; o
 * avaliador confere a jogada inteira e, quando um passo certo abre o próximo, devolve `etapa-N`.
 */

const momento = z.union([z.literal(1), z.literal(2)])
const ids = (max: number) =>
  z
    .array(xint(0, max))
    .max(max + 1)
    .refine(xunique)
    .readonly()
const mudou = (before: number | null, after: number | null) => after !== null && after !== before

/** As experiências das aulas não têm cartão A–E. */
function semCartao(config: Readonly<{ card?: unknown }>): [string[], string] | null {
  return config.card ? [['card'], 'A experiência da aula não tem cartão.'] : null
}

const porqueDe = (
  whys: readonly Readonly<{ value: number; text: string }>[] | undefined,
  value: number,
) => whys?.find((item) => item.value === value)?.text

/** Os porquês são das cartas erradas que existem. */
function whysIssue(
  cartas: readonly number[] | undefined,
  certo: number,
  whys: readonly Readonly<{ value: number }>[] | undefined,
): string | null {
  if (!whys?.length) return null
  if (!cartas) return 'Sem cartas, sem porquês.'
  if (whys.some((item) => item.value === certo || !cartas.includes(item.value)))
    return 'Os porquês são das cartas erradas.'
  return null
}

/** A resposta certa precisa estar entre as cartas, e os porquês são das erradas. */
function respostaIssue(
  cartas: readonly number[] | undefined,
  certo: number,
  solution: Readonly<{ resposta?: number; whys?: readonly Readonly<{ value: number }>[] }>,
): string | null {
  if (solution.resposta !== certo) return `A resposta é ${certo}.`
  if (!cartas?.includes(certo)) return 'A resposta certa precisa estar entre as cartas.'
  return whysIssue(cartas, certo, solution.whys)
}

const carta = (resposta: number | null) => (resposta === null ? '' : ` Carta ${resposta}.`)

// ── E05 · A fita na régua ──────────────────────────────────────────────────────────────────
/**
 * M1: a régua de 0 a `regua` cm e a fita do `inicio` ao `fim`. Primeiro a previsão (as cartas);
 * com a certa, o passo 2 (`etapa-2`): levar a fita até o zero (arrastar ou tocar) para conferir.
 * M2: a fita de cima tem `metros` barras de 1 m; a de baixo mede `centimetros`. Tocar em cada
 * metro troca por 100 cm (o componente guia); depois, a diferença nas cartas.
 */
const reguaConfig = z
  .strictObject({
    mechanic: z.literal('aula_exp_regua'),
    momento,
    /** M1: a régua vai de 0 até `regua` cm. */
    regua: xint(6, 10).optional(),
    /** M1: as marcas da régua onde a fita começa e termina. */
    inicio: xint(1, 9).optional(),
    fim: xint(2, 10).optional(),
    /** M2: a fita de cima, em metros (uma barra de 1 m cada). */
    metros: xint(1, 4).optional(),
    /** M2: a fita de baixo, em centímetros (mais que os metros, menos que um metro a mais). */
    centimetros: xint(101, 499).optional(),
    cartas: xoptions,
    card: card.optional(),
  })
  .readonly()
const reguaPlay = z
  .strictObject({
    mechanic: z.literal('aula_exp_regua'),
    /** M1: a marca onde a fita começa agora (a criança a leva até o zero). */
    fita: xint(0, 9).nullable(),
    /** M2: as barras de 1 m já trocadas por 100 cm, na ordem. */
    trocados: ids(3),
    resposta: xint(0, 999).nullable(),
  })
  .readonly()
const reguaSolution = z
  .strictObject({
    mechanic: z.literal('aula_exp_regua'),
    /** M1: quanto a fita mede; M2: a diferença em centímetros. */
    resposta: xint(1, 999),
    whys: xwhys,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type ReguaConfig = z.infer<typeof reguaConfig>

/** A resposta certa, pela config: a medida da fita (M1) ou a diferença (M2). */
export function aulaExpReguaCerta(config: ReguaConfig): number {
  if (config.momento === 1) return (config.fim ?? 0) - (config.inicio ?? 0)
  return (config.centimetros ?? 0) - (config.metros ?? 0) * 100
}

const regua = defineExplorador(
  { config: reguaConfig, play: reguaPlay, solution: reguaSolution },
  {
    label: 'Aula 5 · A fita na régua',
    guide: {
      skill: 'Medir do começo ao fim e comparar na mesma unidade',
      home: 'Meçam um lápis com a régua começando fora do zero: onde começa, onde termina? Depois estiquem 1 metro de fita métrica e vejam que são 100 centímetros.',
    },
    configIssue(config) {
      const cartao = semCartao(config)
      if (cartao) return cartao
      if (config.momento === 1) {
        const { regua: total, inicio, fim } = config
        if (total === undefined || inicio === undefined || fim === undefined)
          return [['inicio'], 'O momento 1 tem a régua, o começo e o fim da fita.']
        if (config.metros !== undefined || config.centimetros !== undefined)
          return [['metros'], 'O momento 1 não tem metros.']
        if (inicio >= fim || fim > total) return [['fim'], 'A fita fica dentro da régua.']
        if (!config.cartas.includes(fim - inicio))
          return [['cartas'], 'A medida da fita precisa estar nas cartas.']
        return null
      }
      const { metros, centimetros } = config
      if (metros === undefined || centimetros === undefined)
        return [['metros'], 'O momento 2 tem os metros e os centímetros.']
      if (config.regua !== undefined || config.inicio !== undefined || config.fim !== undefined)
        return [['regua'], 'O momento 2 não tem a régua.']
      if (centimetros <= metros * 100 || centimetros >= (metros + 1) * 100)
        return [['centimetros'], 'A fita de baixo passa dos metros por menos de um metro.']
      if (!config.cartas.includes(centimetros - metros * 100))
        return [['cartas'], 'A diferença precisa estar nas cartas.']
      return null
    },
    solutionIssue: (config, solution) =>
      respostaIssue(config.cartas, aulaExpReguaCerta(config), solution),
    initialPlay: (config) => ({
      mechanic: 'aula_exp_regua',
      fita: config.momento === 1 ? (config.inicio ?? 0) : null,
      trocados: [],
      resposta: null,
    }),
    playIssue(config, play) {
      if (play.resposta !== null && !config.cartas.includes(play.resposta))
        return 'Carta desconhecida.'
      if (config.momento === 1) {
        if (play.fita === null) return 'Cadê a fita?'
        if (play.trocados.length) return 'O momento 1 não troca metros.'
        if (play.fita + aulaExpReguaCerta(config) > (config.regua ?? 0))
          return 'A fita saiu da régua.'
        if (play.fita !== config.inicio && play.resposta === null)
          return 'Primeiro a previsão, depois a fita.'
        return null
      }
      if (play.fita !== null) return 'O momento 2 não tem a régua.'
      if (play.trocados.some((metro) => metro >= (config.metros ?? 0))) return 'Metro desconhecido.'
      if (play.resposta !== null && play.trocados.length < (config.metros ?? 0))
        return 'Primeiro troque os metros.'
      return null
    },
    answered: (_config, play) => play.resposta !== null,
    evaluate(config, solution, play) {
      const r = play.resposta
      if (config.momento === 1) {
        const inicio = config.inicio ?? 0
        const resumo = `Fita no ${play.fita ?? inicio}.${carta(r)}`
        if (r === null) return xnotYet('Quanto mede a fita?', resumo)
        if (r !== solution.resposta) {
          // Só o começo: a marca do começo treme. Senão (só o fim): os centímetros da fita
          // acendem, contando 1, 2, 3.
          const mostra = r === inicio ? 'inicio' : 'vaos'
          return xnotYet(
            porqueDe(solution.whys, r) ??
              'Conte os espaços de 1 cm entre o começo e o fim da fita.',
            resumo,
            [`carta-${r}`, mostra],
          )
        }
        if (play.fita !== 0)
          return xnotYet('Leve a fita até o zero para conferir.', resumo, ['etapa-2'])
        return xok(solution.explanation, resumo)
      }
      const metros = config.metros ?? 0
      const centimetros = config.centimetros ?? 0
      const resumo = `Trocou ${play.trocados.length} de ${metros} metros.${carta(r)}`
      if (play.trocados.length < metros)
        return xnotYet('Toque em cada metro para trocar por 100 centímetros.', resumo, ['etapa-1'])
      if (r === null)
        return xnotYet(`${metros} m são ${metros * 100} cm. Qual é a diferença?`, resumo, [
          'etapa-2',
        ])
      if (r === solution.resposta) return xok(solution.explanation, resumo)
      // Tirou o número dos metros do de centímetros: as barras de metro e o contador tremem.
      // Senão, as marcas 400 e 435 aparecem no pedaço que sobra.
      const mostra = r === centimetros - metros ? 'metros' : 'marcos'
      return xnotYet(
        porqueDe(solution.whys, r) ??
          `Olhe o pedaço que sobra: de ${metros * 100} até ${centimetros}.`,
        resumo,
        [`carta-${r}`, mostra],
      )
    },
    hasCheckButton: () => false,
    // A carta decide; no M1, também a fita que chega ao zero. Trocar os metros, o componente guia.
    decides: (config, before, after) =>
      mudou(before.resposta, after.resposta) ||
      (config.momento === 1 && after.fita === 0 && before.fita !== 0),
  },
)

// ── E06 · A direita de quem anda ───────────────────────────────────────────────────────────
/**
 * M1: a malha `colunas` × `linhas`, a Debinha na partida (o canto de baixo, à esquerda) e a
 * estrela `direita` passos para a direita e `cima` para cima. Setas → e ↑ e “desfazer” (o
 * componente recusa o passo que afasta da estrela); ao chegar, “quantos passos?” nas cartas.
 * M2: o Dedé no cruzamento vira para a direita DELE, em cada pedido (`frente`: de frente para nós;
 * `costas`). Tocar numa das 4 setas; o pedido certo abre o próximo (`etapa-2`).
 */
export const AULA_EXP_SETAS = ['cima', 'baixo', 'esq', 'dir'] as const
export type AulaExpSeta = (typeof AULA_EXP_SETAS)[number]
export const AULA_EXP_OLHARES = ['frente', 'costas'] as const
export type AulaExpOlhar = (typeof AULA_EXP_OLHARES)[number]

/** A seta da tela que é a direita do Dedé: de frente para nós, a da esquerda; de costas, a da direita. */
export const aulaExpDireitaDele = (olhar: AulaExpOlhar): AulaExpSeta =>
  olhar === 'frente' ? 'esq' : 'dir'

const direitaConfig = z
  .strictObject({
    mechanic: z.literal('aula_exp_direita'),
    momento,
    /** M1: a malha; a partida fica no canto de baixo, à esquerda. */
    colunas: xint(3, 6).optional(),
    linhas: xint(2, 4).optional(),
    /** M1: onde está a estrela, a partir da partida. */
    direita: xint(1, 5).optional(),
    cima: xint(1, 3).optional(),
    /** M1: as cartas de “quantos passos?”. */
    cartas: xoptions.optional(),
    /** M2: para onde o Dedé olha em cada pedido. */
    pedidos: z.array(z.enum(AULA_EXP_OLHARES)).min(1).max(2).readonly().optional(),
    card: card.optional(),
  })
  .readonly()
const direitaPlay = z
  .strictObject({
    mechanic: z.literal('aula_exp_direita'),
    /** M1: os passos dados, na ordem. */
    passos: z
      .array(z.enum(['dir', 'cima']))
      .max(8)
      .readonly(),
    /** M1: a carta de “quantos passos?”. */
    resposta: xint(0, 999).nullable(),
    /** M2: a seta tocada em cada pedido (a do pedido atual pode estar errada). */
    setas: z.array(z.enum(AULA_EXP_SETAS)).max(2).readonly(),
  })
  .readonly()
const direitaSolution = z
  .strictObject({
    mechanic: z.literal('aula_exp_direita'),
    /** M1: quantos passos. */
    resposta: xint(1, 99).optional(),
    whys: xwhys,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type DireitaConfig = z.infer<typeof direitaConfig>
type DireitaPlay = z.infer<typeof direitaPlay>

/** Onde a Debinha está depois dos passos (colunas para a direita, linhas para cima). */
export function aulaExpDireitaPosicao(passos: readonly ('dir' | 'cima')[]) {
  const dir = passos.filter((passo) => passo === 'dir').length
  return { dir, cima: passos.length - dir }
}
const chegou = (config: DireitaConfig, play: DireitaPlay) => {
  const agora = aulaExpDireitaPosicao(play.passos)
  return agora.dir === config.direita && agora.cima === config.cima
}

function pedirVirada(olhar: AulaExpOlhar, agora: boolean): string {
  const quem = agora ? 'Agora o' : 'O'
  if (olhar === 'frente')
    return `${quem} Dedé está de frente para nós. Ele vai virar para a direita DELE. Para onde ele vai?`
  return `${quem} Dedé está de costas. Ele vira para a direita DELE. Para onde?`
}
const elogioVirada = (olhar: AulaExpOlhar) =>
  olhar === 'frente'
    ? 'Isso! De frente para nós, a direita dele fica do nosso lado esquerdo.'
    : 'Isso! De costas, a direita dele é igual à nossa.'
function porqueVirada(olhar: AulaExpOlhar, escolha: AulaExpSeta): string {
  if (escolha === 'dir' || escolha === 'esq')
    return olhar === 'frente'
      ? 'Essa é a direita da tela. O Dedé está de frente para nós: a direita dele fica do outro lado.'
      : 'Essa é a esquerda dele. Agora ele está de costas para nós. Veja a mão direita dele.'
  // De frente para nós ele olha para baixo na tela; de costas, para cima.
  const frenteDele = olhar === 'frente' ? 'baixo' : 'cima'
  return escolha === frenteDele
    ? 'Essa é para a frente dele. Ele vai virar, não seguir reto.'
    : 'Essa é para trás dele. Ele vai virar para um lado.'
}

const direita = defineExplorador(
  { config: direitaConfig, play: direitaPlay, solution: direitaSolution },
  {
    label: 'Aula 6 · A direita de quem anda',
    guide: {
      skill: 'Contar os passos de um caminho e achar a direita de quem anda',
      home: 'Brinquem de robô: quatro passos para a frente, vire à direita. Depois fiquem de frente um para o outro e levantem a mão direita: ficam do mesmo lado?',
    },
    configIssue(config) {
      const cartao = semCartao(config)
      if (cartao) return cartao
      if (config.momento === 1) {
        const { colunas, linhas, direita: dir, cima, cartas } = config
        if (
          colunas === undefined ||
          linhas === undefined ||
          dir === undefined ||
          cima === undefined ||
          !cartas
        )
          return [['colunas'], 'O momento 1 tem a malha, a estrela e as cartas.']
        if (config.pedidos) return [['pedidos'], 'O momento 1 não tem o Dedé.']
        if (dir >= colunas || cima >= linhas) return [['direita'], 'A estrela fica na malha.']
        if (!cartas.includes(dir + cima))
          return [['cartas'], 'Os passos até a estrela precisam estar nas cartas.']
        return null
      }
      if (!config.pedidos) return [['pedidos'], 'O momento 2 tem os pedidos do Dedé.']
      if (
        config.colunas !== undefined ||
        config.linhas !== undefined ||
        config.direita !== undefined ||
        config.cima !== undefined ||
        config.cartas
      )
        return [['colunas'], 'O momento 2 não tem a malha nem cartas.']
      return null
    },
    solutionIssue(config, solution) {
      if (config.momento === 2)
        return solution.resposta !== undefined || solution.whys?.length
          ? 'O momento 2 não tem cartas.'
          : null
      return respostaIssue(config.cartas, (config.direita ?? 0) + (config.cima ?? 0), solution)
    },
    initialPlay: () => ({ mechanic: 'aula_exp_direita', passos: [], resposta: null, setas: [] }),
    playIssue(config, play) {
      if (config.momento === 1) {
        if (play.setas.length) return 'O momento 1 não tem o Dedé.'
        const agora = aulaExpDireitaPosicao(play.passos)
        if (agora.dir > (config.direita ?? 0) || agora.cima > (config.cima ?? 0))
          return 'Esse passo afasta da estrela.'
        if (play.resposta !== null) {
          if (!config.cartas?.includes(play.resposta)) return 'Carta desconhecida.'
          if (!chegou(config, play)) return 'Primeiro chegue à estrela.'
        }
        return null
      }
      if (play.passos.length || play.resposta !== null) return 'O momento 2 não tem a malha.'
      const pedidos = config.pedidos ?? []
      if (play.setas.length > pedidos.length) return 'Pedidos demais.'
      // Os pedidos anteriores já foram acertados: só o atual pode estar errado.
      if (
        play.setas.some(
          (escolha, i) =>
            i < play.setas.length - 1 && escolha !== aulaExpDireitaDele(pedidos[i] ?? 'frente'),
        )
      )
        return 'Primeiro acerte o pedido anterior.'
      return null
    },
    answered: (config, play) =>
      config.momento === 1 ? play.resposta !== null : play.setas.length > 0,
    evaluate(config, solution, play) {
      if (config.momento === 1) {
        const agora = aulaExpDireitaPosicao(play.passos)
        const resumo = `${agora.dir} para a direita e ${agora.cima} para cima.${carta(play.resposta)}`
        if (!chegou(config, play))
          return xnotYet('Leve a Debinha até a estrela. Um passo de cada vez.', resumo, ['etapa-1'])
        const r = play.resposta
        if (r === null) return xnotYet('Quantos passos ela deu?', resumo, ['etapa-2'])
        if (r === solution.resposta) return xok(solution.explanation, resumo)
        // Contou só os da direita: os de cima piscam; só os de cima: os da direita; senão, todos
        // os números do caminho.
        const mostra = r === config.direita ? 'cima' : r === config.cima ? 'dir' : 'passos'
        return xnotYet(porqueDe(solution.whys, r) ?? 'Conte os números do caminho.', resumo, [
          `carta-${r}`,
          mostra,
        ])
      }
      const pedidos = config.pedidos ?? []
      const k = play.setas.length
      const resumo = `Setas: ${play.setas.join(', ') || 'nenhuma'}.`
      if (k === 0) return xnotYet(pedirVirada(pedidos[0] ?? 'frente', false), resumo)
      const i = k - 1
      const olhar = pedidos[i] ?? 'frente'
      const escolha = play.setas[i] ?? 'cima'
      const etapa = i > 0 ? [`etapa-${i + 1}`] : []
      if (escolha !== aulaExpDireitaDele(olhar))
        return xnotYet(porqueVirada(olhar, escolha), resumo, [
          ...etapa,
          `seta-${escolha}`,
          ...(escolha === 'dir' || escolha === 'esq' ? ['mao'] : []),
        ])
      const proximo = pedidos[k]
      if (proximo)
        return xnotYet(`${elogioVirada(olhar)} ${pedirVirada(proximo, true)}`, resumo, [
          `etapa-${k + 1}`,
        ])
      return xok(solution.explanation, resumo)
    },
    hasCheckButton: () => false,
    // M1: a carta decide (andar, o componente guia). M2: cada seta tocada decide.
    decides(config, before, after) {
      if (config.momento === 1) return mudou(before.resposta, after.resposta)
      return (
        after.setas.length > 0 &&
        (after.setas.length !== before.setas.length ||
          after.setas.some((escolha, i) => escolha !== before.setas[i]))
      )
    },
  },
)

// ── E07 · A tabela das combinações ─────────────────────────────────────────────────────────
/**
 * Uma tabela: uma linha por símbolo, uma coluna por moldura. Tocar numa casa faz o par; tocar no
 * símbolo faz a linha toda (o componente guia e recusa o par repetido ou o proibido). Com a
 * tabela cheia, “quantos pares?” nas cartas. `proibido` (M2): a casa do cadeado, que fica fora.
 * As casas da jogada são `linha × molduras + coluna`.
 */
export const AULA_EXP_SIMBOLOS = ['estrela', 'lua', 'coracao', 'gota', 'raio'] as const
export const AULA_EXP_MOLDURAS = ['circulo', 'quadrado', 'triangulo', 'losango'] as const
export type AulaExpSimbolo = (typeof AULA_EXP_SIMBOLOS)[number]
export type AulaExpMoldura = (typeof AULA_EXP_MOLDURAS)[number]

const tabelaConfig = z
  .strictObject({
    mechanic: z.literal('aula_exp_tabela'),
    momento,
    simbolos: z.array(z.enum(AULA_EXP_SIMBOLOS)).min(2).max(5).refine(xunique).readonly(),
    molduras: z.array(z.enum(AULA_EXP_MOLDURAS)).min(2).max(4).refine(xunique).readonly(),
    /** O par proibido (linha, coluna): vem com o X e o cadeado. */
    proibido: z
      .tuple([xint(0, 4), xint(0, 3)])
      .readonly()
      .optional(),
    cartas: xoptions,
    card: card.optional(),
  })
  .readonly()
const tabelaPlay = z
  .strictObject({
    mechanic: z.literal('aula_exp_tabela'),
    /** As casas feitas, na ordem (`linha × molduras + coluna`). */
    casas: ids(19),
    resposta: xint(0, 999).nullable(),
  })
  .readonly()
const tabelaSolution = z
  .strictObject({
    mechanic: z.literal('aula_exp_tabela'),
    /** Quantos pares podem ser feitos. */
    resposta: xint(1, 99),
    whys: xwhys,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type TabelaConfig = z.infer<typeof tabelaConfig>

/** A casa da tabela na jogada. */
export const aulaExpTabelaCasa = (
  config: Readonly<{ molduras: readonly unknown[] }>,
  linha: number,
  coluna: number,
) => linha * config.molduras.length + coluna
/** A casa proibida, ou `null`. */
export const aulaExpTabelaProibida = (config: TabelaConfig) =>
  config.proibido ? aulaExpTabelaCasa(config, config.proibido[0], config.proibido[1]) : null
/** Quantos pares a tabela cheia tem (sem o proibido). */
export const aulaExpTabelaTotal = (config: TabelaConfig) =>
  config.simbolos.length * config.molduras.length - (config.proibido ? 1 : 0)

const tabela = defineExplorador(
  { config: tabelaConfig, play: tabelaPlay, solution: tabelaSolution },
  {
    label: 'Aula 7 · A tabela das combinações',
    guide: {
      skill: 'Contar pares com uma tabela, sem esquecer nem repetir',
      home: 'Com 3 camisetas e 2 bermudas, quantas roupas diferentes dá para montar? Façam uma tabela: uma linha por camiseta, uma coluna por bermuda.',
    },
    configIssue(config) {
      const cartao = semCartao(config)
      if (cartao) return cartao
      const p = config.proibido
      if (p && (p[0] >= config.simbolos.length || p[1] >= config.molduras.length))
        return [['proibido'], 'O par proibido fica dentro da tabela.']
      if (!config.cartas.includes(aulaExpTabelaTotal(config)))
        return [['cartas'], 'O total de pares precisa estar nas cartas.']
      return null
    },
    solutionIssue: (config, solution) =>
      respostaIssue(config.cartas, aulaExpTabelaTotal(config), solution),
    initialPlay: () => ({ mechanic: 'aula_exp_tabela', casas: [], resposta: null }),
    playIssue(config, play) {
      const casas = config.simbolos.length * config.molduras.length
      if (play.casas.some((casa) => casa >= casas)) return 'Casa desconhecida.'
      if (play.casas.includes(aulaExpTabelaProibida(config) ?? -1)) return 'Esse par é proibido.'
      if (play.resposta !== null) {
        if (!config.cartas.includes(play.resposta)) return 'Carta desconhecida.'
        if (play.casas.length < aulaExpTabelaTotal(config)) return 'Primeiro encha a tabela.'
      }
      return null
    },
    answered: (_config, play) => play.resposta !== null,
    evaluate(config, solution, play) {
      const total = aulaExpTabelaTotal(config)
      const resumo = `${play.casas.length} de ${total} pares.${carta(play.resposta)}`
      if (play.casas.length < total)
        return xnotYet(
          'Toque numa casa para fazer o par. Ou toque no símbolo para testar cada moldura.',
          resumo,
          ['etapa-1'],
        )
      const r = play.resposta
      if (r === null)
        return xnotYet(
          config.proibido
            ? 'Pronto, só o proibido ficou fora. Quantos pares podem ser feitos?'
            : 'A tabela está cheia. Quantos pares diferentes?',
          resumo,
          ['etapa-2'],
        )
      if (r === solution.resposta) return xok(solution.explanation, resumo)
      // A tabela toda (com o proibido): o cadeado pisca; senão, o número de pares de cada linha.
      const todas = config.simbolos.length * config.molduras.length
      const mostra = config.proibido && r === todas ? 'proibido' : 'contas'
      return xnotYet(porqueDe(solution.whys, r) ?? 'Conte os pares de cada linha.', resumo, [
        `carta-${r}`,
        mostra,
      ])
    },
    hasCheckButton: () => false,
    // A carta decide; encher a tabela, o componente guia.
    decides: (_config, before, after) => mudou(before.resposta, after.resposta),
  },
)

// ── E08 · A tabela e o gráfico ─────────────────────────────────────────────────────────────
/**
 * A tabela das frutas (à esquerda) e o gráfico de barras ligado a ela. M1: tocar em cada barra
 * junta no total (o componente guia; o total fica escondido até o acerto); depois, as cartas.
 * M2: `chegam` frutas de uma linha. Primeiro tocar na barra que vai mudar (a errada confere na
 * hora); a certa abre o passo 2 (`etapa-2`): tocar +1 na linha, uma vez para cada fruta (o
 * componente guia); depois, “e o total agora?” (`etapa-3`).
 */
export const AULA_EXP_FRUTAS = ['maca', 'banana', 'uva'] as const
export type AulaExpFruta = (typeof AULA_EXP_FRUTAS)[number]
/** O nome de cada fruta (singular e plural), como o Zappy fala. */
export const AULA_EXP_FRUTA_NOMES: Readonly<Record<AulaExpFruta, readonly [string, string]>> = {
  maca: ['maçã', 'maçãs'],
  banana: ['banana', 'bananas'],
  uva: ['uva', 'uvas'],
}
/** A barra mais alta que o gráfico mostra. */
export const AULA_EXP_GRAFICO_MAX = 7

const graficoConfig = z
  .strictObject({
    mechanic: z.literal('aula_exp_grafico'),
    momento,
    /** As linhas da tabela (e as barras), de cima para baixo. */
    linhas: z
      .array(
        z
          .strictObject({ fruta: z.enum(AULA_EXP_FRUTAS), quantas: xint(1, AULA_EXP_GRAFICO_MAX) })
          .readonly(),
      )
      .length(3)
      .refine((linhas) => xunique(linhas.map((linha) => linha.fruta)))
      .readonly(),
    /** M2: chegam `quantas` frutas da `linha`. */
    chegam: z
      .strictObject({ linha: xint(0, 2), quantas: xint(1, 3) })
      .readonly()
      .optional(),
    cartas: xoptions,
    card: card.optional(),
  })
  .readonly()
const graficoPlay = z
  .strictObject({
    mechanic: z.literal('aula_exp_grafico'),
    /** M1: as barras já somadas, na ordem. */
    somadas: ids(2),
    /** M2: a barra que a criança prevê que vai mudar. */
    prevista: xint(0, 2).nullable(),
    /** M2: quantas vezes tocou +1 na linha que recebe as frutas. */
    mais: xint(0, 3),
    resposta: xint(0, 999).nullable(),
  })
  .readonly()
const graficoSolution = z
  .strictObject({
    mechanic: z.literal('aula_exp_grafico'),
    /** O total (M1) ou o total depois que as frutas chegam (M2). */
    resposta: xint(1, 99),
    whys: xwhys,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type GraficoConfig = z.infer<typeof graficoConfig>

/** O total da tabela antes de chegar fruta. */
export const aulaExpGraficoTotal = (config: Readonly<{ linhas: readonly { quantas: number }[] }>) =>
  config.linhas.reduce((soma, linha) => soma + linha.quantas, 0)
const graficoCerto = (config: GraficoConfig) =>
  aulaExpGraficoTotal(config) + (config.momento === 2 ? (config.chegam?.quantas ?? 0) : 0)
const nomeDa = (config: GraficoConfig, i: number, plural: boolean) =>
  AULA_EXP_FRUTA_NOMES[config.linhas[i]?.fruta ?? 'maca'][plural ? 1 : 0]

const grafico = defineExplorador(
  { config: graficoConfig, play: graficoPlay, solution: graficoSolution },
  {
    label: 'Aula 8 · A tabela e o gráfico',
    guide: {
      skill: 'Ler tabela e gráfico juntos e somar as frequências',
      home: 'Contem as frutas da fruteira por tipo, façam uma tabela e um gráfico com tampinhas empilhadas. Se chegar mais uma banana, qual pilha muda?',
    },
    configIssue(config) {
      const cartao = semCartao(config)
      if (cartao) return cartao
      if (config.momento === 1) {
        if (config.chegam) return [['chegam'], 'No momento 1 não chega fruta.']
      } else {
        const chegam = config.chegam
        if (!chegam) return [['chegam'], 'O momento 2 diz que frutas chegam.']
        const linha = config.linhas[chegam.linha]
        if (!linha || linha.quantas + chegam.quantas > AULA_EXP_GRAFICO_MAX)
          return [['chegam'], 'A barra que cresce cabe no gráfico.']
      }
      if (!config.cartas.includes(graficoCerto(config)))
        return [['cartas'], 'O total precisa estar nas cartas.']
      return null
    },
    solutionIssue: (config, solution) =>
      respostaIssue(config.cartas, graficoCerto(config), solution),
    initialPlay: () => ({
      mechanic: 'aula_exp_grafico',
      somadas: [],
      prevista: null,
      mais: 0,
      resposta: null,
    }),
    playIssue(config, play) {
      if (play.resposta !== null && !config.cartas.includes(play.resposta))
        return 'Carta desconhecida.'
      if (config.momento === 1) {
        if (play.prevista !== null || play.mais) return 'No momento 1 não chega fruta.'
        if (play.resposta !== null && play.somadas.length < config.linhas.length)
          return 'Primeiro some as barras.'
        return null
      }
      const chegam = config.chegam
      if (!chegam) return 'Sem frutas chegando.'
      if (play.somadas.length) return 'No momento 2 não se somam barras.'
      if (play.mais > chegam.quantas) return `Chegaram só ${chegam.quantas}.`
      if (play.mais && play.prevista !== chegam.linha) return 'Primeiro a barra que muda.'
      if (play.resposta !== null && play.mais < chegam.quantas) return 'Primeiro as que chegaram.'
      return null
    },
    answered: (config, play) =>
      config.momento === 1 ? play.resposta !== null : play.prevista !== null,
    evaluate(config, solution, play) {
      const r = play.resposta
      const certo = solution.resposta
      if (config.momento === 1) {
        const resumo = `Somou ${play.somadas.length} barras.${carta(r)}`
        if (play.somadas.length < config.linhas.length)
          return xnotYet('Toque em cada barra para juntar no total.', resumo, ['etapa-1'])
        if (r === null) return xnotYet('Qual é o total?', resumo, ['etapa-2'])
        if (r === certo) return xok(solution.explanation, resumo)
        return xnotYet(
          porqueDe(solution.whys, r) ??
            (r < certo ? 'Faltou uma barra. Some as três.' : `${r} é demais. Some as três barras.`),
          resumo,
          [`carta-${r}`, 'total'],
        )
      }
      const chegam = config.chegam ?? { linha: 0, quantas: 1 }
      const resumo = `Previu a barra ${play.prevista === null ? '—' : play.prevista + 1}; +1 ${play.mais} vezes.${carta(r)}`
      if (play.prevista === null)
        return xnotYet(
          `Chegaram ${chegam.quantas} ${nomeDa(config, chegam.linha, chegam.quantas > 1)}. Qual barra vai mudar? Toque nela.`,
          resumo,
          ['etapa-1'],
        )
      if (play.prevista !== chegam.linha)
        return xnotYet(
          `As ${nomeDa(config, play.prevista, true)} não mudaram: chegaram ${nomeDa(config, chegam.linha, true)}.`,
          resumo,
          [`barra-${play.prevista}`],
        )
      const nome = nomeDa(config, chegam.linha, false)
      if (play.mais < chegam.quantas)
        return xnotYet(
          `Isso, a da ${nome}. Agora toque +1 na linha da ${nome}, uma vez para cada ${nome}.`,
          resumo,
          ['etapa-2'],
        )
      if (r === null) return xnotYet('E o total agora?', resumo, ['etapa-3'])
      if (r === certo) return xok(solution.explanation, resumo)
      return xnotYet(
        porqueDe(solution.whys, r) ??
          (r < certo
            ? `${r} era antes. Chegaram mais ${chegam.quantas}.`
            : `Chegaram ${chegam.quantas}, não ${r - aulaExpGraficoTotal(config)}.`),
        resumo,
        ['etapa-3', `carta-${r}`, 'total'],
      )
    },
    hasCheckButton: () => false,
    // A barra prevista (M2) e a carta decidem; somar as barras e tocar +1, o componente guia.
    decides: (_config, before, after) =>
      mudou(before.prevista, after.prevista) || mudou(before.resposta, after.resposta),
  },
)

// ── E09 · A balança ────────────────────────────────────────────────────────────────────────
/**
 * A balança de pratos, equilibrada: no prato da esquerda, `quantas` peças iguais (`grande` ou
 * `caixa` “?”) e `soltas` pequenas; no da direita, `direita` pequenas. O valor de cada peça igual
 * sai da própria balança: (`direita` − `soltas`) ÷ `quantas`. Tirar peças (arrastar para fora ou
 * tocar): o componente guia e inclina o braço; recusa tirar do lado que já subiu e tirar a caixa.
 * Pronto quando a balança fica igual de novo com um grande só (M1) ou só as caixas (M2); depois,
 * as cartas: quanto vale uma peça.
 *
 * As peças da jogada: `0…quantas−1` são as iguais; depois as `soltas`; depois as da direita.
 */
export const AULA_EXP_INCOGNITAS = ['grande', 'caixa'] as const
const balancaConfig = z
  .strictObject({
    mechanic: z.literal('aula_exp_balanca'),
    momento,
    /** As peças iguais do prato da esquerda: grandes (saem) ou caixas “?” (ficam). */
    incognita: z.enum(AULA_EXP_INCOGNITAS),
    quantas: xint(2, 3),
    /** Pequenas junto das peças iguais, no prato da esquerda. */
    soltas: xint(0, 4),
    /** Pequenas no prato da direita. */
    direita: xint(2, 12),
    cartas: xoptions,
    card: card.optional(),
  })
  .readonly()
const balancaPlay = z
  .strictObject({
    mechanic: z.literal('aula_exp_balanca'),
    /** As peças tiradas, na ordem. */
    fora: ids(18),
    resposta: xint(0, 999).nullable(),
  })
  .readonly()
const balancaSolution = z
  .strictObject({
    mechanic: z.literal('aula_exp_balanca'),
    /** Quanto vale uma peça igual, em pequenas. */
    resposta: xint(1, 12),
    whys: xwhys,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type BalancaConfig = Readonly<{
  incognita: (typeof AULA_EXP_INCOGNITAS)[number]
  quantas: number
  soltas: number
  direita: number
}>

/** Quanto vale uma peça igual (a balança começa equilibrada). */
export const aulaExpBalancaValor = (config: BalancaConfig) =>
  (config.direita - config.soltas) / config.quantas
/** O prato de cada peça. */
export const aulaExpBalancaLado = (config: BalancaConfig, peca: number): 'esquerda' | 'direita' =>
  peca < config.quantas + config.soltas ? 'esquerda' : 'direita'
/** Quantas peças a balança tem. */
export const aulaExpBalancaPecas = (config: BalancaConfig) =>
  config.quantas + config.soltas + config.direita

/** Os pesos (em pequenas) de cada prato e se a balança está pronta para a pergunta. */
export function aulaExpBalanca(config: BalancaConfig, fora: readonly number[]) {
  const valor = aulaExpBalancaValor(config)
  let esquerda = 0
  let direita = 0
  let iguais = 0
  let soltas = 0
  for (let peca = 0; peca < aulaExpBalancaPecas(config); peca++) {
    if (fora.includes(peca)) continue
    if (peca < config.quantas) {
      esquerda += valor
      iguais++
    } else if (peca < config.quantas + config.soltas) {
      esquerda += 1
      soltas++
    } else direita += 1
  }
  const igual = esquerda === direita
  // Os grandes saem: pronto com um só. As caixas ficam: pronto quando só elas sobram à esquerda.
  const pronto = igual && soltas === 0 && (config.incognita === 'caixa' || iguais === 1)
  return { esquerda, direita, igual, pronto, iguais, soltas }
}

/**
 * Por que essa peça não sai agora (ou `null`, se sai): `pronto` (a balança já está pronta),
 * `fora` (já saiu), `caixa` (a caixa fica) ou `subiu` (o lado dela já está mais leve).
 */
export function aulaExpBalancaRecusa(
  config: BalancaConfig,
  fora: readonly number[],
  peca: number,
): 'pronto' | 'caixa' | 'fora' | 'subiu' | null {
  const agora = aulaExpBalanca(config, fora)
  if (agora.pronto) return 'pronto'
  if (fora.includes(peca)) return 'fora'
  if (peca < config.quantas && config.incognita === 'caixa') return 'caixa'
  const lado = aulaExpBalancaLado(config, peca)
  if (lado === 'esquerda' ? agora.esquerda < agora.direita : agora.direita < agora.esquerda)
    return 'subiu'
  return null
}

/** A pergunta depois de a balança ficar pronta. */
export const aulaExpBalancaPergunta = (config: BalancaConfig) =>
  config.incognita === 'grande' ? 'Quanto vale um grande?' : 'Quanto vale cada caixa?'

const balanca = defineExplorador(
  { config: balancaConfig, play: balancaPlay, solution: balancaSolution },
  {
    label: 'Aula 9 · A balança',
    guide: {
      skill: 'Tirar o mesmo dos dois lados de uma igualdade',
      home: 'Com objetos iguais nas duas mãos: tirem um de cada lado e vejam que continua igual. Dois pacotes iguais e 4 tampinhas pesam como 12 tampinhas: quanto vale cada pacote?',
    },
    configIssue(config) {
      const cartao = semCartao(config)
      if (cartao) return cartao
      const valor = aulaExpBalancaValor(config)
      if (!Number.isInteger(valor) || valor < 2)
        return [['direita'], 'As peças iguais valem um número inteiro de pequenas (2 ou mais).']
      if (config.incognita === 'grande' && config.soltas)
        return [['soltas'], 'Os grandes ficam sozinhos no prato.']
      if (config.incognita === 'caixa' && !config.soltas)
        return [['soltas'], 'As caixas vêm com pequenas junto.']
      if (!config.cartas.includes(valor))
        return [['cartas'], 'O valor da peça precisa estar nas cartas.']
      return null
    },
    solutionIssue: (config, solution) =>
      respostaIssue(config.cartas, aulaExpBalancaValor(config), solution),
    initialPlay: () => ({ mechanic: 'aula_exp_balanca', fora: [], resposta: null }),
    playIssue(config, play) {
      if (play.fora.some((peca) => peca >= aulaExpBalancaPecas(config))) return 'Peça desconhecida.'
      for (let k = 0; k < play.fora.length; k++) {
        const recusa = aulaExpBalancaRecusa(config, play.fora.slice(0, k), play.fora[k] ?? 0)
        if (recusa) return `Essa peça não sai (${recusa}).`
      }
      if (play.resposta !== null) {
        if (!config.cartas.includes(play.resposta)) return 'Carta desconhecida.'
        if (!aulaExpBalanca(config, play.fora).pronto) return 'Primeiro deixe a balança pronta.'
      }
      return null
    },
    answered: (_config, play) => play.resposta !== null,
    evaluate(config, solution, play) {
      const agora = aulaExpBalanca(config, play.fora)
      const r = play.resposta
      const resumo = `${agora.esquerda} contra ${agora.direita}; tirou ${play.fora.length}.${carta(r)}`
      if (!agora.pronto)
        return agora.igual
          ? xnotYet('Tire o mesmo dos dois lados.', resumo, ['etapa-1'])
          : xnotYet('A balança inclinou. Tire o mesmo dos dois lados.', resumo, [
              'etapa-1',
              'inclinada',
            ])
      if (r === null) return xnotYet(aulaExpBalancaPergunta(config), resumo, ['etapa-2'])
      if (r === solution.resposta) return xok(solution.explanation, resumo)
      return xnotYet(porqueDe(solution.whys, r) ?? 'Conte as pequenas que equilibram.', resumo, [
        `carta-${r}`,
        'direita',
      ])
    },
    hasCheckButton: () => false,
    // A carta decide; tirar peças, o componente guia (e inclina o braço).
    decides: (_config, before, after) => mudou(before.resposta, after.resposta),
  },
)

export const X2_MECHANICS = [
  'aula_exp_regua',
  'aula_exp_direita',
  'aula_exp_tabela',
  'aula_exp_grafico',
  'aula_exp_balanca',
] as const
export const X2_CONFIGS = [
  reguaConfig,
  direitaConfig,
  tabelaConfig,
  graficoConfig,
  balancaConfig,
] as const
export const X2_PLAYS = [reguaPlay, direitaPlay, tabelaPlay, graficoPlay, balancaPlay] as const
export const X2_SOLUTIONS = [
  reguaSolution,
  direitaSolution,
  tabelaSolution,
  graficoSolution,
  balancaSolution,
] as const
export const X2_LOGICA = {
  aula_exp_regua: regua,
  aula_exp_direita: direita,
  aula_exp_tabela: tabela,
  aula_exp_grafico: grafico,
  aula_exp_balanca: balanca,
} as const
