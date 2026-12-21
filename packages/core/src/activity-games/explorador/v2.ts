import { z } from 'zod'
import { card, cardSolution, EXPLORADOR_BOOT_DIRECTIONS, type FaiscaCardOption } from '../comum'
import {
  defineExplorador,
  xachados,
  xconcordou,
  xescolheuPorque,
  xexplanation,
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
  xunique,
  xveredito,
  xwhys,
} from './base'

/**
 * Explorador · Avançado · acampamento 2 (Medir e organizar): jogos V05–V08, com os protótipos do
 * canvas “Matemática · Explorador · Avançado” (`V05-Medidas`, `V06-Giros`, `V07-Codigos`,
 * `V08-Nivelar`).
 *
 * Cada mecânica entra nas quatro listas do fim (o nome, a configuração, a jogada e a solução) e
 * na lógica. As listas ficam `as const` para os tipos das uniões em `../schemas` saírem certos.
 * Peças do Avançado em `./base`: a placa com “Vale sempre” / “Não vale” (contraexemplo: “Vale
 * sempre” decide e devolve o engano, `agree`; “Não vale” só libera o material), os achados e o
 * porquê (três cartões depois do acerto principal: `xporque` na config, `xporqueSolucao` na
 * solução, a escolha na jogada). Cada jogo tem o objeto (R1), o desenho (R2) e o brinquedo do
 * cartão (R3, só apoio: quem confere é o cartão A–E).
 */

// ── Peças comuns do acampamento ──

const porqueDe = (
  whys: readonly Readonly<{ value: number; text: string }>[] | undefined,
  value: number,
) => whys?.find((item) => item.value === value)?.text

const numeroEm = (options: readonly FaiscaCardOption[], value: number) =>
  options.findIndex((option) => option.kind === 'numero' && option.value === value)

/** O cartão só no brinquedo (R3), com as alternativas que o jogo desenha. */
function cartaoIssue(
  config: Readonly<{ stage: string; card?: Readonly<{ options: readonly FaiscaCardOption[] }> }>,
  kinds: readonly FaiscaCardOption['kind'][],
): [string[], string] | null {
  if ((config.stage === 'brinquedo') !== Boolean(config.card))
    return [
      ['card'],
      'O cartão de desafio vem só no brinquedo (rodada 3), e o brinquedo só com ele.',
    ]
  for (const option of config.card?.options ?? [])
    if (!kinds.includes(option.kind))
      return [['card', 'options'], 'Alternativa que este jogo não desenha.']
  return null
}

/** A placa do contraexemplo traz os rótulos do Avançado. */
const placaGeral = (placa: Readonly<{ sim?: string; nao?: string }> | undefined) =>
  Boolean(placa?.sim && placa.nao)

/** O porquê é das cartas erradas (a certa fala a explicação). */
function whysIssue(
  whys: readonly Readonly<{ value: number; text: string }>[] | undefined,
  certo: number,
): string | null {
  return porqueDe(whys, certo) ? 'O porquê é das cartas erradas.' : null
}

// ── V05 Medidas que não brigam ──

/** As duas trilhas do objeto: a de cima (peças amarelas) e a de baixo (azuis). */
export const EXPLORADOR_MEDIDAS_TRILHAS = ['amarela', 'azul'] as const
/** Quantos achados (peças que medem a mesa sem sobrar) fecham o desenho. */
export const EXPLORADOR_MEDIDAS_ACHADOS = 2

const medidasConfig = z
  .strictObject({
    mechanic: z.literal('medidas'),
    stage: xstage,
    /** Objeto e desenho: quantos centímetros mede a mesa. */
    mesa: xint(20, 200).optional(),
    /** Objeto: a peça de cada trilha (em cm): a de cima e a de baixo. */
    pecas: z.array(xint(2, 100)).length(2).refine(xunique).readonly().optional(),
    /** Objeto: a frase geral do Dedé (“Vale sempre” / “Não vale”). */
    placa: xplaca.optional(),
    /** Desenho: as cartas das peças que a criança pode inventar. */
    options: xoptions.optional(),
    /** Brinquedo: a porta medida em palmos pequenos e quantos pequenos cabem num grande. */
    porta: z
      .strictObject({ palmos: xint(2, 12), vezes: xint(2, 4) })
      .readonly()
      .optional(),
    porque: xporque.optional(),
    card: card.optional(),
  })
  .readonly()
const medidasPlay = z
  .strictObject({
    mechanic: z.literal('medidas'),
    /** Objeto: a resposta à placa do Dedé. */
    veredito: xveredito.optional(),
    /** Objeto: quantas peças há em cada trilha (encostadas, a partir do zero). */
    trilhas: z.array(xint(0, 60)).length(2).readonly().optional(),
    porque: xporqueEscolha.optional(),
    /** Desenho: a última carta tocada (as peças dela aparecem na reta). */
    escolha: xint(0, 999).nullable().optional(),
    /** Desenho: as peças que mediram a mesa sem sobrar (“30”). */
    achados: xachados.optional(),
    /** Brinquedo: quantos palmos grandes já cobrem a porta. */
    pai: xint(0, 12).optional(),
  })
  .readonly()
const medidasSolution = z
  .strictObject({
    mechanic: z.literal('medidas'),
    /** Desenho: o porquê das peças que não medem a mesa. */
    whys: xwhys,
    /** Objeto: o engano de “Vale sempre”. */
    agree: xshortText.optional(),
    porque: xporqueSolucao.optional(),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type MedidasConfig = z.infer<typeof medidasConfig>

/** A peça mede a mesa certinho (sem sobrar nem faltar)? */
export const exploradorMedidasFecha = (mesa: number, peca: number) => peca > 0 && mesa % peca === 0
/** Quantas peças cabem numa trilha até passar da mesa (a última é a que passa). */
export const exploradorMedidasMax = (mesa: number, peca: number) => Math.floor(mesa / peca) + 1

const medidasAchados = (config: MedidasConfig, achados: readonly string[] | undefined) =>
  (achados ?? []).map(Number).filter((n) => exploradorMedidasFecha(config.mesa ?? 0, n))

const medidas = defineExplorador(
  { config: medidasConfig, play: medidasPlay, solution: medidasSolution },
  {
    label: 'Medidas que não brigam',
    guide: {
      skill: 'Unidade maior, número menor',
      home: 'Meçam a mesma mesa com palmos de cada pessoa da casa e comparem os números.',
    },
    configIssue(config) {
      const cartao = cartaoIssue(config, ['numero'])
      if (cartao) return cartao
      if (config.stage === 'objeto') {
        if (!config.mesa || !config.pecas || !config.placa || !config.porque)
          return [['pecas'], 'O objeto tem a mesa, as duas peças, a placa e o porquê.']
        if (config.options || config.porta) return [['options'], 'O objeto não tem cartas.']
        if (!placaGeral(config.placa))
          return [['placa'], 'A placa traz “Vale sempre” e “Não vale”.']
        const mesa = config.mesa
        if (config.pecas.some((peca) => !exploradorMedidasFecha(mesa, peca)))
          return [['pecas'], 'As duas peças medem a mesa certinho.']
        return null
      }
      if (config.stage === 'desenho') {
        if (!config.mesa || !config.options || config.pecas || config.placa || config.porta)
          return [['options'], 'O desenho tem a mesa e as cartas das peças.']
        const mesa = config.mesa
        if (
          config.options.filter((n) => exploradorMedidasFecha(mesa, n)).length <
          EXPLORADOR_MEDIDAS_ACHADOS
        )
          return [['options'], 'Pelo menos duas cartas medem a mesa certinho.']
        return null
      }
      if (!config.porta || config.mesa || config.pecas || config.options || config.placa)
        return [['porta'], 'O brinquedo é a porta com os palmos.']
      if (config.porta.palmos % config.porta.vezes)
        return [['porta'], 'Os palmos grandes cobrem a porta certinho.']
      return null
    },
    solutionIssue(config, solution) {
      const porque = xporqueIssue(config, solution)
      if (porque) return porque
      if (config.stage === 'objeto') {
        if (!solution.agree) return 'Falta o engano de “Vale sempre”.'
      } else if (solution.agree) return 'Só o objeto tem a placa.'
      const mesa = config.mesa ?? 0
      for (const why of solution.whys ?? []) {
        if (!config.options?.includes(why.value)) return 'O porquê fala de uma carta que não há.'
        if (exploradorMedidasFecha(mesa, why.value)) return 'O porquê é das peças que não medem.'
      }
      return null
    },
    cardExpected: (config, options) =>
      config.porta ? numeroEm(options, config.porta.palmos / config.porta.vezes) : null,
    initialPlay(config) {
      if (config.stage === 'objeto')
        return { mechanic: 'medidas', veredito: null, trilhas: [0, 0], porque: null }
      if (config.stage === 'desenho') return { mechanic: 'medidas', escolha: null, achados: [] }
      return { mechanic: 'medidas', pai: 0 }
    },
    playIssue(config, play) {
      const mesa = config.mesa ?? 0
      if (play.trilhas) {
        if (!config.pecas) return 'Só o objeto tem as trilhas.'
        const pecas = config.pecas
        if (play.trilhas.some((n, i) => n > exploradorMedidasMax(mesa, pecas[i] ?? 1)))
          return 'Peças demais na trilha.'
      }
      if (play.escolha != null && !config.options?.includes(play.escolha))
        return 'Carta desconhecida.'
      for (const key of play.achados ?? []) {
        const n = Number(key)
        if (!config.options?.includes(n) || !exploradorMedidasFecha(mesa, n))
          return 'Achado que não mede a mesa.'
      }
      if (play.pai !== undefined && config.porta && play.pai > config.porta.palmos)
        return 'Palmos demais.'
      return null
    },
    answered(config, play) {
      if (config.stage === 'objeto') return play.veredito != null
      if (config.stage === 'desenho') return play.escolha != null
      return false
    },
    evaluate(config, solution, play) {
      if (config.stage === 'brinquedo')
        return xnotYet('Escolha uma das cartas, de A até E.', 'Brinquedo.')
      const mesa = config.mesa ?? 0
      if (config.stage === 'desenho') {
        const achados = medidasAchados(config, play.achados)
        if (achados.length >= EXPLORADOR_MEDIDAS_ACHADOS) {
          const [a = 0, b = 0] = achados.slice(0, 2).sort((x, y) => x - y)
          return xok(
            `Peça de ${a} cabe ${mesa / a} vezes; de ${b}, ${mesa / b} vezes. Peça maior, número menor!`,
            `Peças de ${a} e de ${b}.`,
          )
        }
        const n = play.escolha ?? null
        if (n !== null && !exploradorMedidasFecha(mesa, n))
          return xnotYet(
            porqueDe(solution.whys, n) ?? 'Essa peça não fecha a mesa.',
            `Peça de ${n}.`,
            ['passa', `carta-${n}`],
          )
        const [um] = achados
        if (um)
          return xnotYet(
            `Peça de ${um}: ${mesa / um} peças. Ache outra peça que também dê certo.`,
            '1 achado.',
          )
        return xnotYet('Toque numa carta para medir a mesa com aquela peça.', 'Sem carta.')
      }
      if (play.veredito == null)
        return xnotYet('Primeiro responda: o que o Dedé diz vale sempre?', 'Sem resposta à placa.')
      const pecas = config.pecas ?? []
      const trilhas = play.trilhas ?? [0, 0]
      const resumo = `Trilhas: ${trilhas.join(' e ')}.`
      const passou = trilhas.findIndex((n, i) => n * (pecas[i] ?? 0) > mesa)
      if (passou >= 0)
        return xnotYet('Passou da mesa: tire a última.', resumo, ['passou', `trilha-${passou}`])
      if (trilhas.every((n, i) => n * (pecas[i] ?? 0) === mesa))
        return xporqueAvalia(config, solution, play.porque, xok(solution.explanation, resumo))
      if (play.veredito === 'certo')
        return xnotYet(solution.agree ?? 'Meça com as duas peças.', 'Disse que vale sempre.', [
          'trilhas',
        ])
      return xnotYet('Encha as duas trilhas até o fim da mesa, sem sobrar.', resumo, ['trilhas'])
    },
    hasCheckButton: () => false,
    decides(config, before, after) {
      if (config.stage === 'desenho') {
        const n = after.escolha ?? null
        if (n === null || n === (before.escolha ?? null)) return false
        if (!exploradorMedidasFecha(config.mesa ?? 0, n)) return true
        const count = after.achados?.length ?? 0
        return count > (before.achados?.length ?? 0) && count >= EXPLORADOR_MEDIDAS_ACHADOS
      }
      if (config.stage !== 'objeto') return false
      if (xconcordou(before, after) || xescolheuPorque(before, after)) return true
      const mesa = config.mesa ?? 0
      const pecas = config.pecas ?? []
      const total = (trilhas: readonly number[] | undefined) =>
        (trilhas ?? [0, 0]).map((n, i) => n * (pecas[i] ?? 0))
      const antes = total(before.trilhas)
      const agora = total(after.trilhas)
      // Passou da mesa numa trilha, ou as duas chegaram ao fim agora.
      if (agora.some((cm, i) => cm > mesa && (antes[i] ?? 0) <= mesa)) return true
      return agora.every((cm) => cm === mesa) && !antes.every((cm) => cm === mesa)
    },
  },
)

// ── V06 A ordem dos giros ──

/** Os dois passos da bota: girar um quarto de volta (como o relógio) e espelhar (espelho em pé). */
export const EXPLORADOR_GIROS_PASSOS = ['girar', 'espelhar'] as const
export type ExploradorGirosPasso = (typeof EXPLORADOR_GIROS_PASSOS)[number]
type Direcao = (typeof EXPLORADOR_BOOT_DIRECTIONS)[number]
/** A bota: para onde vai o bico e se passou pelo espelho (o calcanhar trocou de lado). */
export type ExploradorGirosBota = Readonly<{ aponta: Direcao; espelhada: boolean }>
/** As repetições que fecham o quadrado do robô (quatro quartos de volta). */
export const EXPLORADOR_GIROS_CICLO = 4

const giroPasso = z.enum(EXPLORADOR_GIROS_PASSOS)
const giroSequencia = z.array(giroPasso).min(1).max(3).readonly()
const giroDirecao = z.enum(EXPLORADOR_BOOT_DIRECTIONS)
const giroCasa = z.tuple([xint(0, 6), xint(0, 6)]).readonly()

/** Um quarto de volta para a direita (a ordem de `EXPLORADOR_BOOT_DIRECTIONS` é a do relógio). */
export const exploradorGirosVira = (direcao: Direcao, quartos = 1): Direcao =>
  EXPLORADOR_BOOT_DIRECTIONS[(EXPLORADOR_BOOT_DIRECTIONS.indexOf(direcao) + quartos + 400) % 4] ??
  direcao
const ESPELHO: Readonly<Record<Direcao, Direcao>> = {
  cima: 'cima',
  baixo: 'baixo',
  direita: 'esquerda',
  esquerda: 'direita',
}

/** A bota depois dos passos, a partir do bico em `inicio` (sem espelho). */
export function exploradorGirosBota(
  inicio: Direcao,
  passos: readonly ExploradorGirosPasso[],
): ExploradorGirosBota {
  let bota: ExploradorGirosBota = { aponta: inicio, espelhada: false }
  for (const passo of passos)
    bota =
      passo === 'girar'
        ? { aponta: exploradorGirosVira(bota.aponta), espelhada: bota.espelhada }
        : { aponta: ESPELHO[bota.aponta], espelhada: !bota.espelhada }
  return bota
}
const mesmaBota = (a: ExploradorGirosBota, b: ExploradorGirosBota) =>
  a.aponta === b.aponta && a.espelhada === b.espelhada

const PASSO_XY: Readonly<Record<Direcao, readonly [number, number]>> = {
  cima: [0, -1],
  direita: [1, 0],
  baixo: [0, 1],
  esquerda: [-1, 0],
}
/** Os cantos do robô que repete “anda N, vira à direita”: depois de 0, 1, 2 e 3 repetições. */
export function exploradorGirosCantos(
  robo: Readonly<{ at: readonly [number, number]; facing: Direcao }>,
  anda: number,
): [number, number][] {
  const cantos: [number, number][] = [[robo.at[0], robo.at[1]]]
  let [x, y] = robo.at
  let facing = robo.facing
  for (let i = 1; i < EXPLORADOR_GIROS_CICLO; i++) {
    const [dx, dy] = PASSO_XY[facing]
    x += dx * anda
    y += dy * anda
    facing = exploradorGirosVira(facing)
    cantos.push([x, y])
  }
  return cantos
}

const girosConfig = z
  .strictObject({
    mechanic: z.literal('giros'),
    stage: xstage,
    /** Objeto e brinquedo: para onde aponta o bico da bota no começo. */
    bota: giroDirecao.optional(),
    /** Objeto: os dois caminhos (A e B), cada um com os passos na ordem dos botões. */
    caminhos: z.array(giroSequencia).length(2).readonly().optional(),
    /** Objeto: a frase geral da Debinha (“Vale sempre” / “Não vale”). */
    placa: xplaca.optional(),
    /** Desenho: a malha (lado × lado), o robô, quanto anda em cada repetição e a pergunta. */
    malha: xint(3, 7).optional(),
    robo: z.strictObject({ at: giroCasa, facing: giroDirecao }).readonly().optional(),
    anda: xint(1, 3).optional(),
    /** Desenho: depois de quantas repetições o robô está onde? */
    vezes: xint(5, 999).optional(),
    /** Brinquedo: os passos do cartão, na ordem. */
    sequencia: giroSequencia.optional(),
    porque: xporque.optional(),
    card: card.optional(),
  })
  .readonly()
const girosPlay = z
  .strictObject({
    mechanic: z.literal('giros'),
    /** Objeto: a resposta à placa da Debinha. */
    veredito: xveredito.optional(),
    /** Objeto: quantos passos de cada caminho já foram feitos (na ordem dos botões). */
    feitos: z.array(xint(0, 3)).length(2).readonly().optional(),
    porque: xporqueEscolha.optional(),
    /** Desenho: as repetições já feitas (até fechar o quadrado). */
    reps: xint(0, EXPLORADOR_GIROS_CICLO).optional(),
    /** Desenho: a carta-figura (0 no começo, 1 um lado depois, 2 do outro lado, 3 um lado antes). */
    canto: xint(0, 3).nullable().optional(),
    /** Brinquedo: quantos passos do cartão já foram feitos. */
    passos: xint(0, 3).optional(),
  })
  .readonly()
const girosSolution = z
  .strictObject({
    mechanic: z.literal('giros'),
    /** Objeto: o engano de “Vale sempre”. */
    agree: xshortText.optional(),
    /** Desenho: o porquê das cartas erradas (o começo pisca com 4, 8, 12…). */
    erro: xshortText.optional(),
    porque: xporqueSolucao.optional(),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type GirosConfig = z.infer<typeof girosConfig>

/** As botas do fim dos dois caminhos. */
const girosFins = (config: GirosConfig) =>
  (config.caminhos ?? []).map((caminho) => exploradorGirosBota(config.bota ?? 'direita', caminho))
const girosCompletos = (config: GirosConfig, feitos: readonly number[] | undefined) =>
  (config.caminhos ?? []).length === 2 &&
  (config.caminhos ?? []).every((caminho, i) => (feitos?.[i] ?? 0) >= caminho.length)

const giros = defineExplorador(
  { config: girosConfig, play: girosPlay, solution: girosSolution },
  {
    label: 'A ordem dos giros',
    guide: {
      skill: 'Girar e espelhar; ciclos de 4',
      home: 'Com um sapato de verdade e um espelho: girem e espelhem em ordens diferentes e comparem.',
    },
    configIssue(config) {
      const cartao = cartaoIssue(config, ['bota'])
      if (cartao) return cartao
      if (config.stage === 'objeto') {
        if (!config.bota || !config.caminhos || !config.placa || !config.porque)
          return [['caminhos'], 'O objeto tem a bota, os dois caminhos, a placa e o porquê.']
        if (config.malha || config.sequencia) return [['malha'], 'O objeto não tem malha.']
        if (!placaGeral(config.placa))
          return [['placa'], 'A placa traz “Vale sempre” e “Não vale”.']
        const [a, b] = girosFins(config)
        if (!a || !b || mesmaBota(a, b))
          return [['caminhos'], 'Os dois caminhos dão botas diferentes (o caso que derruba).']
        return null
      }
      if (config.stage === 'desenho') {
        const { malha, robo, anda } = config
        if (!malha || !robo || !anda || !config.vezes)
          return [['malha'], 'O desenho tem a malha, o robô, quanto anda e a pergunta.']
        if (config.bota || config.caminhos || config.placa || config.sequencia)
          return [['bota'], 'O desenho é só o robô na malha.']
        const fora = exploradorGirosCantos(robo, anda).some(
          ([x, y]) => x < 0 || y < 0 || x >= malha || y >= malha,
        )
        if (fora) return [['robo'], 'O quadrado do robô cabe na malha.']
        return null
      }
      if (!config.bota || !config.sequencia || config.caminhos || config.malha || config.placa)
        return [['sequencia'], 'O brinquedo é a bota com os passos do cartão.']
      return null
    },
    solutionIssue(config, solution) {
      const porque = xporqueIssue(config, solution)
      if (porque) return porque
      if ((config.stage === 'objeto') !== Boolean(solution.agree))
        return 'O engano de “Vale sempre” é só do objeto.'
      if ((config.stage === 'desenho') !== Boolean(solution.erro))
        return 'O porquê das cartas erradas é só do desenho.'
      return null
    },
    cardExpected(config, options) {
      if (!config.bota || !config.sequencia) return null
      const fim = exploradorGirosBota(config.bota, config.sequencia)
      return options.findIndex(
        (option) =>
          option.kind === 'bota' &&
          option.aponta === fim.aponta &&
          option.espelhada === fim.espelhada,
      )
    },
    initialPlay(config) {
      if (config.stage === 'objeto')
        return { mechanic: 'giros', veredito: null, feitos: [0, 0], porque: null }
      if (config.stage === 'desenho') return { mechanic: 'giros', reps: 0, canto: null }
      return { mechanic: 'giros', passos: 0 }
    },
    playIssue(config, play) {
      if (play.feitos) {
        const caminhos = config.caminhos
        if (!caminhos) return 'Só o objeto tem os caminhos.'
        if (play.feitos.some((n, i) => n > (caminhos[i]?.length ?? 0)))
          return 'Passos demais no caminho.'
      }
      if (play.canto != null && (play.reps ?? 0) < EXPLORADOR_GIROS_CICLO)
        return 'As cartas vêm depois de o quadrado fechar.'
      if (play.passos !== undefined && play.passos > (config.sequencia?.length ?? 0))
        return 'Passos demais.'
      return null
    },
    answered(config, play) {
      if (config.stage === 'objeto') return play.veredito != null
      if (config.stage === 'desenho') return play.canto != null
      return false
    },
    evaluate(config, solution, play) {
      if (config.stage === 'brinquedo')
        return xnotYet('Escolha uma das cartas, de A até E.', 'Brinquedo.')
      if (config.stage === 'desenho') {
        const reps = play.reps ?? 0
        if (reps < EXPLORADOR_GIROS_CICLO)
          return xnotYet(
            'Toque em Uma repetição até o robô voltar ao começo.',
            `${reps} repetições.`,
          )
        const canto = play.canto ?? null
        if (canto === null)
          return xnotYet(
            `Escolha a carta: onde ele está depois de ${config.vezes ?? 0}?`,
            'Sem carta.',
          )
        if (canto === (config.vezes ?? 0) % EXPLORADOR_GIROS_CICLO)
          return xok(solution.explanation, `Canto ${canto}.`)
        return xnotYet(solution.erro ?? 'Quantas repetições voltam ao começo?', `Canto ${canto}.`, [
          'comeco',
          `carta-${canto}`,
        ])
      }
      if (play.veredito == null)
        return xnotYet(
          `Primeiro responda: o que ${config.placa?.quem === 'dede' ? 'o Dedé' : 'a Debinha'} diz vale sempre?`,
          'Sem resposta à placa.',
        )
      const feitos = play.feitos ?? [0, 0]
      const resumo = `Caminhos: ${feitos.join(' e ')} passos.`
      if (girosCompletos(config, feitos))
        return xporqueAvalia(config, solution, play.porque, xok(solution.explanation, resumo))
      if (play.veredito === 'certo')
        return xnotYet(
          solution.agree ?? 'Faça os dois caminhos e compare.',
          'Disse que vale sempre.',
          ['caminhos'],
        )
      const [a] = config.caminhos ?? []
      return xnotYet(
        (feitos[0] ?? 0) < (a?.length ?? 0)
          ? 'Termine o caminho A.'
          : 'Agora termine o caminho B e compare.',
        resumo,
        ['caminhos'],
      )
    },
    hasCheckButton: () => false,
    decides(config, before, after) {
      if (config.stage === 'desenho')
        return after.canto != null && after.canto !== (before.canto ?? null)
      if (config.stage !== 'objeto') return false
      if (xconcordou(before, after) || xescolheuPorque(before, after)) return true
      return girosCompletos(config, after.feitos) && !girosCompletos(config, before.feitos)
    },
  },
)

// ── V07 Códigos sem repetir ──

/** As letras das fichas (as primeiras `letras` entram no jogo). */
export const EXPLORADOR_CODIGOS_LETRAS = ['A', 'B', 'C', 'D', 'E'] as const
/** Quantos códigos de duas letras diferentes (a ordem importa: AB e BA são dois). */
export const exploradorCodigosTotal = (letras: number) => letras * (letras - 1)
/** O código ao contrário (o par dele na dupla sem ordem). */
export const exploradorCodigoPar = (codigo: string) => `${codigo[1] ?? ''}${codigo[0] ?? ''}`
/** A chave da dupla sem ordem (as duas letras em ordem alfabética: “AB” para AB e BA). */
export const exploradorCodigoDupla = (codigo: string) => {
  const par = exploradorCodigoPar(codigo)
  return codigo < par ? codigo : par
}
/** Um código de duas letras diferentes, com as letras do jogo. */
export function exploradorCodigoValido(letras: number, codigo: string) {
  const usadas = EXPLORADOR_CODIGOS_LETRAS.slice(0, letras) as readonly string[]
  return (
    codigo.length === 2 &&
    codigo[0] !== codigo[1] &&
    usadas.includes(codigo[0] ?? '') &&
    usadas.includes(codigo[1] ?? '')
  )
}

const codigosConfig = z
  .strictObject({
    mechanic: z.literal('codigos'),
    stage: xstage,
    /** Quantas letras (fichas) há: A, B, C… (a tabela é letras × letras, com a diagonal riscada). */
    letras: xint(3, 5),
    /** Desenho: a pergunta da etapa 2: com quantas letras (são letras × (letras − 1) códigos). */
    outras: xint(3, 9).optional(),
    options: xoptions.optional(),
    porque: xporque.optional(),
    card: card.optional(),
  })
  .readonly()
const codigosPlay = z
  .strictObject({
    mechanic: z.literal('codigos'),
    /** Objeto: os códigos guardados na tabela (“AB”). */
    tabela: xachados.optional(),
    /** Objeto: quantas vezes tocou em “Achei todos”. */
    achei: xint(0, 99).optional(),
    porque: xporqueEscolha.optional(),
    /** Desenho: as duplas ligadas (a chave em ordem alfabética: “AB” liga AB e BA). */
    pares: xachados.optional(),
    answer: xint(0, 999).nullable().optional(),
    /** Brinquedo: as linhas acesas (a letra da frente: 0 = A). */
    linhas: z.array(xint(0, 4)).max(5).refine(xunique).readonly().optional(),
  })
  .readonly()
const codigosSolution = z
  .strictObject({
    mechanic: z.literal('codigos'),
    whys: xwhys,
    porque: xporqueSolucao.optional(),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type CodigosConfig = z.infer<typeof codigosConfig>

/** As duplas sem ordem da etapa 2 (a resposta das cartas). */
const codigosDuplas = (config: CodigosConfig) => exploradorCodigosTotal(config.outras ?? 0) / 2
const tabelaCheia = (config: CodigosConfig, tabela: readonly string[] | undefined) =>
  (tabela ?? []).filter((codigo) => exploradorCodigoValido(config.letras, codigo)).length >=
  exploradorCodigosTotal(config.letras)
const paresCheios = (config: CodigosConfig, pares: readonly string[] | undefined) =>
  (pares ?? []).length >= exploradorCodigosTotal(config.letras) / 2

const codigos = defineExplorador(
  { config: codigosConfig, play: codigosPlay, solution: codigosSolution },
  {
    label: 'Códigos sem repetir',
    guide: {
      skill: 'A regra de multiplicar escolhas',
      home: 'A criança pode inventar códigos de duas letras com as iniciais de três personagens. Quantas dá para fazer sem repetir letra?',
    },
    configIssue(config) {
      const cartao = cartaoIssue(config, ['numero'])
      if (cartao) return cartao
      if (config.stage === 'objeto') {
        if (!config.porque) return [['porque'], 'O objeto tem o porquê.']
        if (config.outras || config.options) return [['options'], 'O objeto não tem cartas.']
        if (config.letras > 4) return [['letras'], 'A tabela do objeto vai até 4 letras.']
        return null
      }
      if (config.stage === 'desenho') {
        if (!config.outras || !config.options || config.porque)
          return [['outras'], 'O desenho tem a pergunta da etapa 2 e as cartas.']
        if (config.letras > 4) return [['letras'], 'A tabela do desenho vai até 4 letras.']
        if (!config.options.includes(codigosDuplas(config)))
          return [['options'], 'Falta a carta com as duplas.']
        return null
      }
      if (config.outras || config.options || config.porque)
        return [['letras'], 'O brinquedo é só a tabela das letras.']
      return null
    },
    solutionIssue(config, solution) {
      const porque = xporqueIssue(config, solution)
      if (porque) return porque
      if (config.stage === 'desenho') return whysIssue(solution.whys, codigosDuplas(config))
      return solution.whys?.length ? 'Só o desenho tem cartas.' : null
    },
    cardExpected: (config, options) =>
      config.stage === 'brinquedo'
        ? numeroEm(options, exploradorCodigosTotal(config.letras))
        : null,
    initialPlay(config) {
      if (config.stage === 'objeto')
        return { mechanic: 'codigos', tabela: [], achei: 0, porque: null }
      if (config.stage === 'desenho') return { mechanic: 'codigos', pares: [], answer: null }
      return { mechanic: 'codigos', linhas: [] }
    },
    playIssue(config, play) {
      if ((play.tabela ?? []).some((codigo) => !exploradorCodigoValido(config.letras, codigo)))
        return 'Código que não vale.'
      for (const dupla of play.pares ?? [])
        if (!exploradorCodigoValido(config.letras, dupla) || exploradorCodigoDupla(dupla) !== dupla)
          return 'Dupla desconhecida.'
      if (play.answer != null) {
        if (!config.options?.includes(play.answer)) return 'Carta desconhecida.'
        if (!paresCheios(config, play.pares)) return 'As cartas vêm com as duplas ligadas.'
      }
      if ((play.linhas ?? []).some((linha) => linha >= config.letras))
        return 'Linha fora da tabela.'
      return null
    },
    answered(config, play) {
      if (config.stage === 'objeto') return (play.tabela?.length ?? 0) > 0 || (play.achei ?? 0) > 0
      if (config.stage === 'desenho') return play.answer != null
      return false
    },
    evaluate(config, solution, play) {
      if (config.stage === 'brinquedo')
        return xnotYet('Escolha uma das cartas, de A até E.', 'Brinquedo.')
      if (config.stage === 'desenho') {
        if (!paresCheios(config, play.pares))
          return xnotYet(
            'Ligue cada código com o seu par: AB com BA.',
            `${play.pares?.length ?? 0} duplas.`,
          )
        const n = play.answer ?? null
        if (n === null)
          return xnotYet(
            `Escolha nas cartas: quantas duplas com ${config.outras ?? 0} letras?`,
            'Sem carta.',
          )
        if (n === codigosDuplas(config)) return xok(solution.explanation, `Carta ${n}.`)
        return xnotYet(
          porqueDe(solution.whys, n) ?? 'Cada dupla aparece duas vezes.',
          `Carta ${n}.`,
          [`carta-${n}`],
        )
      }
      const tabela = play.tabela ?? []
      const resumo = `${tabela.length} códigos.`
      if (tabelaCheia(config, tabela))
        return xporqueAvalia(config, solution, play.porque, xok(solution.explanation, resumo))
      return xnotYet('Ainda tem casa vazia na tabela.', resumo, ['vazias'])
    },
    hasCheckButton: () => false,
    decides(config, before, after) {
      if (config.stage === 'desenho')
        return after.answer != null && after.answer !== (before.answer ?? null)
      if (config.stage !== 'objeto') return false
      if (xescolheuPorque(before, after)) return true
      if ((after.achei ?? 0) > (before.achei ?? 0)) return true
      return tabelaCheia(config, after.tabela) && !tabelaCheia(config, before.tabela)
    },
  },
)

// ── V08 Nivelar ou pegar a do meio ──

const soma = (valores: readonly number[]) => valores.reduce((total, v) => total + v, 0)
/** A “nivelada” (repartir igual: a média, só para a equipe). */
export const exploradorNivelada = (valores: readonly number[]) =>
  valores.length ? soma(valores) / valores.length : 0
/** A “do meio” (pôr em ordem e pegar o meio: a mediana, só para a equipe; quantidade ímpar). */
export const exploradorDoMeio = (valores: readonly number[]) =>
  [...valores].sort((a, b) => a - b)[Math.floor(valores.length / 2)] ?? 0
/** As torres da etapa 2 do objeto: a que cresce troca de altura. */
export const exploradorNivelarCrescidas = (
  torres: readonly number[],
  cresce: Readonly<{ torre: number; para: number }>,
) => torres.map((altura, i) => (i === cresce.torre ? cresce.para : altura))
/** As colunas do desenho depois de `toques` vezes “+mais na maior” (a maior é a última). */
export const exploradorNivelarColunas = (
  plantas: readonly number[],
  mais: number,
  toques: number,
) => plantas.map((altura, i) => (i === plantas.length - 1 ? altura + mais * toques : altura))

const nivelarConfig = z
  .strictObject({
    mechanic: z.literal('nivelar'),
    stage: xstage,
    /** Objeto: as três torres de cubos das plantas (etapa 1: nivelar). */
    torres: z.array(xint(1, 40)).length(3).readonly().optional(),
    /** Objeto: a planta que cresce na etapa 2 (a maior) e quanto passa a medir. */
    cresce: z
      .strictObject({ torre: xint(0, 2), para: xint(2, 40) })
      .readonly()
      .optional(),
    /** Objeto: a frase geral do Dedé na etapa 2 (“Vale sempre” / “Não vale”). */
    placa: xplaca.optional(),
    /** Desenho: as colunas das plantas (em cm), da menor para a maior. */
    plantas: z.array(xint(1, 60)).length(5).readonly().optional(),
    /** Desenho: quanto a maior cresce em cada toque e quantos toques antes da pergunta. */
    mais: xint(1, 20).optional(),
    toques: xint(1, 4).optional(),
    /** Desenho: a pergunta: e se a maior medir isto? */
    maior: xint(2, 999).optional(),
    options: xoptions.optional(),
    /** Brinquedo: as notas soltas na bandeja (quantidade ímpar). */
    notas: z.array(xint(0, 99)).length(5).refine(xunique).readonly().optional(),
    porque: xporque.optional(),
    card: card.optional(),
  })
  .readonly()
const nivelarPlay = z
  .strictObject({
    mechanic: z.literal('nivelar'),
    /** Objeto, etapa 1: a altura de cada torre depois de passar cubos. */
    alturas: z.array(xint(0, 120)).length(3).readonly().optional(),
    /** Objeto: as torres ficaram niveladas e a planta cresceu (a etapa 2, que o brinquedo abre). */
    segunda: z.boolean().optional(),
    veredito: xveredito.optional(),
    /** Objeto, etapa 2: tocou em “Nivelar de novo” e em “Pôr em ordem”. */
    nivelou: z.boolean().optional(),
    ordem: z.boolean().optional(),
    porque: xporqueEscolha.optional(),
    /** Desenho: quantas vezes tocou em “+10 na maior”. */
    toques: xint(0, 4).optional(),
    answer: xint(0, 999).nullable().optional(),
    /** Brinquedo: a nota (índice) em cada lugar da fila, e se tocou no lugar do meio. */
    lugar: z.array(xint(0, 4).nullable()).length(5).readonly().optional(),
    meio: z.boolean().optional(),
  })
  .readonly()
const nivelarSolution = z
  .strictObject({
    mechanic: z.literal('nivelar'),
    whys: xwhys,
    /** Objeto: o engano de “Vale sempre”. */
    agree: xshortText.optional(),
    porque: xporqueSolucao.optional(),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type NivelarConfig = z.infer<typeof nivelarConfig>

/** As colunas da pergunta do desenho (a maior trocada pela `maior`). */
const nivelarPergunta = (config: NivelarConfig) =>
  (config.plantas ?? []).map((altura, i, todas) =>
    i === todas.length - 1 ? (config.maior ?? altura) : altura,
  )
const inteira = (valores: readonly number[]) => soma(valores) % valores.length === 0

const nivelar = defineExplorador(
  { config: nivelarConfig, play: nivelarPlay, solution: nivelarSolution },
  {
    label: 'Nivelar ou pegar a do meio',
    guide: {
      skill: 'Média e mediana sem conta',
      home: 'Com pilhas de moedas de alturas diferentes: deixem todas iguais (nivelar) e depois achem a do meio.',
    },
    configIssue(config) {
      const cartao = cartaoIssue(config, ['numero'])
      if (cartao) return cartao
      if (config.stage === 'objeto') {
        const { torres, cresce } = config
        if (!torres || !cresce || !config.placa || !config.porque)
          return [['torres'], 'O objeto tem as torres, a que cresce, a placa e o porquê.']
        if (config.plantas || config.notas || config.options)
          return [['plantas'], 'O objeto é só as torres.']
        if (!placaGeral(config.placa))
          return [['placa'], 'A placa traz “Vale sempre” e “Não vale”.']
        if (!inteira(torres)) return [['torres'], 'As torres nivelam num número inteiro.']
        if (torres.every((altura) => altura === torres[0]))
          return [['torres'], 'As torres começam desiguais.']
        const crescidas = exploradorNivelarCrescidas(torres, cresce)
        if ((torres[cresce.torre] ?? 0) < Math.max(...torres) || cresce.para <= Math.max(...torres))
          return [['cresce'], 'A maior é a que cresce.']
        if (!inteira(crescidas)) return [['cresce'], 'A nova nivelada é um número inteiro.']
        return null
      }
      if (config.stage === 'desenho') {
        const { plantas, mais, toques, maior } = config
        if (!plantas || !mais || !toques || !maior || !config.options)
          return [['plantas'], 'O desenho tem as colunas, o “+” na maior, a pergunta e as cartas.']
        if (config.torres || config.placa || config.notas || config.porque)
          return [['torres'], 'O desenho é só o gráfico.']
        if (plantas.some((altura, i) => i > 0 && altura <= (plantas[i - 1] ?? 0)))
          return [['plantas'], 'As colunas vêm da menor para a maior.']
        for (let k = 0; k <= toques; k++)
          if (!inteira(exploradorNivelarColunas(plantas, mais, k)))
            return [['mais'], 'A nivelada de cada toque é um número inteiro.']
        if (maior <= (plantas.at(-1) ?? 0) + mais * toques || !inteira(nivelarPergunta(config)))
          return [['maior'], 'A maior da pergunta passa das outras e nivela num inteiro.']
        if (!config.options.includes(exploradorDoMeio(nivelarPergunta(config))))
          return [['options'], 'Falta a carta com a do meio.']
        return null
      }
      if (!config.notas || config.torres || config.plantas || config.placa || config.porque)
        return [['notas'], 'O brinquedo são as notas e os lugares da fila.']
      return null
    },
    solutionIssue(config, solution) {
      const porque = xporqueIssue(config, solution)
      if (porque) return porque
      if ((config.stage === 'objeto') !== Boolean(solution.agree))
        return 'O engano de “Vale sempre” é só do objeto.'
      if (config.stage === 'desenho')
        return whysIssue(solution.whys, exploradorDoMeio(nivelarPergunta(config)))
      return solution.whys?.length ? 'Só o desenho tem cartas.' : null
    },
    cardExpected: (config, options) =>
      config.notas ? numeroEm(options, exploradorDoMeio(config.notas)) : null,
    initialPlay(config) {
      if (config.stage === 'objeto')
        return {
          mechanic: 'nivelar',
          alturas: config.torres ?? [0, 0, 0],
          segunda: false,
          veredito: null,
          nivelou: false,
          ordem: false,
          porque: null,
        }
      if (config.stage === 'desenho') return { mechanic: 'nivelar', toques: 0, answer: null }
      return { mechanic: 'nivelar', lugar: [null, null, null, null, null], meio: false }
    },
    playIssue(config, play) {
      if (play.alturas) {
        if (!config.torres) return 'Só o objeto tem as torres.'
        if (soma(play.alturas) !== soma(config.torres))
          return 'Os cubos só passam de uma torre a outra.'
        if (play.segunda && play.alturas.some((altura) => altura !== play.alturas?.[0]))
          return 'A etapa 2 vem com as torres niveladas.'
      }
      if (!play.segunda && (play.veredito != null || play.nivelou || play.ordem))
        return 'A placa e os botões vêm na etapa 2.'
      if ((play.toques ?? 0) > (config.toques ?? 0)) return 'Toques demais.'
      if (play.answer != null) {
        if (!config.options?.includes(play.answer)) return 'Carta desconhecida.'
        if ((play.toques ?? 0) < (config.toques ?? 0)) return 'A pergunta vem depois dos toques.'
      }
      const postas = (play.lugar ?? []).filter((nota) => nota !== null)
      if (!xunique(postas)) return 'A mesma nota em dois lugares.'
      return null
    },
    answered(config, play) {
      if (config.stage === 'objeto')
        return (
          Boolean(play.segunda) ||
          (play.alturas ?? []).some((altura, i) => altura !== config.torres?.[i])
        )
      if (config.stage === 'desenho') return play.answer != null
      return false
    },
    evaluate(config, solution, play) {
      if (config.stage === 'brinquedo')
        return xnotYet('Escolha uma das cartas, de A até E.', 'Brinquedo.')
      if (config.stage === 'desenho') {
        const toques = play.toques ?? 0
        if (toques < (config.toques ?? 0))
          return xnotYet('Toque em +10 na maior e olhe as plaquinhas.', `${toques} toques.`)
        const n = play.answer ?? null
        if (n === null) return xnotYet('Escolha nas cartas: quanto fica a do meio?', 'Sem carta.')
        const pergunta = nivelarPergunta(config)
        if (n === exploradorDoMeio(pergunta)) return xok(solution.explanation, `Carta ${n}.`)
        const fila = [...pergunta].sort((a, b) => a - b).indexOf(n)
        const marca =
          n === exploradorNivelada(pergunta) ? 'nivelada' : fila >= 0 ? `coluna-${fila}` : 'meio'
        return xnotYet(porqueDe(solution.whys, n) ?? 'Olhe a do meio.', `Carta ${n}.`, [
          marca,
          `carta-${n}`,
        ])
      }
      const torres = config.torres ?? []
      if (!play.segunda) {
        const alturas = play.alturas ?? torres
        if (alturas.every((altura) => altura === alturas[0]))
          return xnotYet(
            `Niveladas! A nivelada é ${exploradorNivelada(torres)}. A do meio é ${exploradorDoMeio(torres)}.`,
            'Niveladas.',
          )
        const alta = alturas.indexOf(Math.max(...alturas))
        return xnotYet(
          'Ainda tem torre mais alta. Passe um cubo dela para a mais baixa.',
          `Torres: ${alturas.join(', ')}.`,
          ['alta', `torre-${alta}`],
        )
      }
      if (play.veredito == null)
        return xnotYet('Primeiro responda: o que o Dedé diz vale sempre?', 'Sem resposta à placa.')
      if (play.nivelou && play.ordem)
        return xporqueAvalia(
          config,
          solution,
          play.porque,
          xok(solution.explanation, 'Nivelou e pôs em ordem.'),
        )
      if (play.veredito === 'certo')
        return xnotYet(
          solution.agree ?? 'Nivele de novo e olhe a do meio.',
          'Disse que vale sempre.',
          ['botoes'],
        )
      return xnotYet('Toque em Nivelar de novo e em Pôr em ordem.', 'Falta um botão.', ['botoes'])
    },
    // O objeto tem Conferir (a 1ª etapa: “ainda tem torre mais alta”); o resto confere no toque.
    hasCheckButton: (config) => config.stage === 'objeto',
    decides(config, before, after) {
      if (config.stage === 'desenho')
        return after.answer != null && after.answer !== (before.answer ?? null)
      if (config.stage !== 'objeto') return false
      if (xconcordou(before, after) || xescolheuPorque(before, after)) return true
      return Boolean(after.nivelou && after.ordem) && !(before.nivelou && before.ordem)
    },
  },
)

export const V2_MECHANICS = ['medidas', 'giros', 'codigos', 'nivelar'] as const
export const V2_CONFIGS = [medidasConfig, girosConfig, codigosConfig, nivelarConfig] as const
export const V2_PLAYS = [medidasPlay, girosPlay, codigosPlay, nivelarPlay] as const
export const V2_SOLUTIONS = [
  medidasSolution,
  girosSolution,
  codigosSolution,
  nivelarSolution,
] as const
export const V2_LOGICA = { medidas, giros, codigos, nivelar } as const
