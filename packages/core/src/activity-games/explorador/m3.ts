import { z } from 'zod'
import { card, cardSolution, type FaiscaCardOption } from '../comum'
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
} from './base'

/**
 * Explorador · acampamento 3: jogos E09–E12 (balança, ruas, cobrir e área, torres e palitos).
 *
 * Cada mecânica entra nas quatro listas do fim (o nome, a configuração, a jogada e a solução) e
 * na lógica. As listas ficam `as const` para os tipos das uniões em `../schemas` saírem certos.
 * A configuração de cada mecânica tem `card: card.optional()` (de `../comum`) e a solução,
 * `explanation` e `card: cardSolution.optional()`.
 *
 * Cada mecânica tem as três variantes dos protótipos do canvas (`E09-Balanca` … `E12-Crescem`):
 * o objeto (R1), o desenho (R2) e o brinquedo do cartão (R3, só apoio: quem confere é o cartão).
 */

type Stage = z.infer<typeof xstage>
type Issue = [string[], string] | null

const EXTENSO = [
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
  'onze',
  'doze',
  'treze',
  'catorze',
  'quinze',
  'dezesseis',
  'dezessete',
  'dezoito',
  'dezenove',
  'vinte',
]
/** O número falado (“três”), até vinte; depois, o algarismo. */
const extenso = (n: number) => EXTENSO[n] ?? String(n)
const Extenso = (n: number) => {
  const word = extenso(n)
  return word.charAt(0).toUpperCase() + word.slice(1)
}
const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0)

/** O cartão vai só no brinquedo (R3), sempre com cartas de número. */
function cardIssue(config: Readonly<{ stage: Stage; card?: z.infer<typeof card> }>): Issue {
  if ((config.stage === 'brinquedo') !== Boolean(config.card))
    return [['card'], 'O cartão de desafio vai só no brinquedo (rodada 3).']
  if (config.card?.options.some((option) => option.kind !== 'numero'))
    return [['card', 'options'], 'As alternativas deste cartão são números.']
  return null
}

/** O índice da alternativa com esse número, ou `null`. */
function numberAt(options: readonly FaiscaCardOption[], value: number): number | null {
  const index = options.findIndex((option) => option.kind === 'numero' && option.value === value)
  return index >= 0 ? index : null
}

// ── E09 A balança dos pesos escondidos ──────────────────────────────────────────────────────

/** O que fica escondido no prato da esquerda: sacos (R1), melancias (R2), bolas (R3). */
export const EXPLORADOR_PESOS_HIDDEN = ['saco', 'melao', 'bola'] as const
type Escondido = (typeof EXPLORADOR_PESOS_HIDDEN)[number]
const ESCONDIDO: Record<Escondido, { um: string; varios: string; num: string; os: string }> = {
  saco: { um: 'saco', varios: 'sacos', num: 'num saco', os: 'Os sacos são iguais' },
  melao: {
    um: 'melancia',
    varios: 'melancias',
    num: 'numa melancia',
    os: 'As melancias são iguais',
  },
  bola: { um: 'bola', varios: 'bolas', num: 'numa bola', os: 'As bolas são iguais' },
}

const pesosConfig = z
  .strictObject({
    mechanic: z.literal('pesos'),
    stage: xstage,
    hidden: z.enum(EXPLORADOR_PESOS_HIDDEN),
    /** Quantos escondidos iguais no prato da esquerda. */
    count: xint(2, 4),
    /** Objeto: cubos soltos ao lado dos escondidos (tira-se o mesmo dos dois lados). */
    leftCubes: xint(1, 9).optional(),
    /** Objeto e brinquedo: os cubos do prato da direita. */
    rightCubes: xint(1, 24).optional(),
    /** Desenho: a dica travada, um escondido pesa o mesmo que `per` laranjas. */
    per: xint(2, 6).optional(),
    /** Desenho: as laranjas da cesta. */
    basket: xint(1, 12).optional(),
    card: card.optional(),
  })
  .readonly()
const pesosPlay = z
  .strictObject({
    mechanic: z.literal('pesos'),
    /** Objeto: cubos tirados de cada lado [esquerda, direita]; a balança pende se forem diferentes. */
    taken: z.tuple([xint(0, 24), xint(0, 24)]).readonly(),
    /** Objeto (com os sacos abertos) e brinquedo: os cubos postos em cada escondido. */
    fill: z.array(xint(0, 24)).max(4).readonly(),
    /** Desenho: as laranjas postas no prato. */
    pan: xint(0, 12),
  })
  .readonly()
const pesosSolution = z
  .strictObject({
    mechanic: z.literal('pesos'),
    /** Objeto e brinquedo: o peso de um escondido, em cubos. Desenho: as laranjas que equilibram. */
    answer: xint(1, 99),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type PesosConfig = z.infer<typeof pesosConfig>
type PesosPlay = z.infer<typeof pesosPlay>

/** Os cubos que vão para dentro dos escondidos (os da direita que ficaram na balança). */
export function exploradorPesosCubes(config: PesosConfig, play: PesosPlay): number {
  if (config.stage === 'objeto') return (config.rightCubes ?? 0) - play.taken[1]
  return config.rightCubes ?? 0
}
/** Os escondidos já se abrem: no objeto, quando só eles ficaram à esquerda e a balança está reta. */
export function exploradorPesosOpen(config: PesosConfig, play: PesosPlay): boolean {
  if (config.stage === 'brinquedo') return true
  if (config.stage !== 'objeto') return false
  return play.taken[0] === (config.leftCubes ?? 0) && play.taken[1] === play.taken[0]
}

const pesos = defineExplorador(
  { config: pesosConfig, play: pesosPlay, solution: pesosSolution },
  {
    label: 'A balança dos pesos escondidos',
    guide: {
      skill: 'Tirar o mesmo dos dois lados',
      home: 'Tirar o mesmo dos dois lados deixa a balança reta e ajuda a achar o que está escondido. Brinquem com uma balança de cabide.',
    },
    configIssue(config) {
      const issue = cardIssue(config)
      if (issue) return issue
      const { leftCubes: left, rightCubes: right, per, basket } = config
      if (config.stage === 'desenho') {
        if (!per || !basket || left !== undefined || right !== undefined)
          return [['per'], 'No desenho vão a dica (`per`) e a cesta de laranjas, sem cubos.']
        if (basket < config.count * per)
          return [['basket'], 'A cesta precisa de laranjas para equilibrar.']
        return null
      }
      if (per !== undefined || basket !== undefined)
        return [['per'], 'Dica e cesta de laranjas só no desenho.']
      if (!right) return [['rightCubes'], 'Faltam os cubos da direita.']
      if (config.stage === 'objeto') {
        if (!left || left >= right) return [['leftCubes'], 'Faltam os cubos soltos da esquerda.']
        if ((right - left) % config.count)
          return [['rightCubes'], 'Os cubos que sobram precisam repartir igual.']
        return null
      }
      if (left !== undefined) return [['leftCubes'], 'No brinquedo só os escondidos à esquerda.']
      if (right % config.count) return [['rightCubes'], 'Os cubos precisam repartir igual.']
      return null
    },
    solutionIssue(config, solution) {
      const right = config.rightCubes ?? 0
      const expected =
        config.stage === 'objeto'
          ? (right - (config.leftCubes ?? 0)) / config.count
          : config.stage === 'desenho'
            ? config.count * (config.per ?? 0)
            : right / config.count
      return solution.answer === expected ? null : 'A resposta não bate com a balança.'
    },
    cardExpected: (config, options) =>
      config.stage === 'brinquedo'
        ? numberAt(options, (config.rightCubes ?? 0) / config.count)
        : null,
    initialPlay: (config) => ({
      mechanic: 'pesos',
      taken: [0, 0],
      fill: Array.from({ length: config.count }, () => 0),
      pan: 0,
    }),
    playIssue(config, play) {
      if (play.fill.length !== config.count) return 'Um lugar para cada escondido.'
      if (play.taken[0] > (config.leftCubes ?? 0) || play.taken[1] > (config.rightCubes ?? 0))
        return 'Tirou cubos que não existem.'
      if (Math.abs(play.taken[0] - play.taken[1]) > 1) return 'Só um cubo fica fora de cada vez.'
      if (sum(play.fill) > 0 && !exploradorPesosOpen(config, play))
        return 'Os escondidos ainda estão fechados.'
      if (sum(play.fill) > exploradorPesosCubes(config, play)) return 'Cubos demais.'
      if (play.pan > (config.basket ?? 0)) return 'Laranjas demais.'
      return null
    },
    answered: (config, play) =>
      config.stage === 'desenho'
        ? play.pan > 0
        : play.taken[0] + play.taken[1] + sum(play.fill) > 0,
    evaluate(config, solution, play) {
      const nome = ESCONDIDO[config.hidden]
      if (config.stage === 'desenho') {
        const per = config.per ?? 0
        const summary = `${play.pan} laranjas no prato.`
        if (play.pan === solution.answer) return xok(solution.explanation, summary)
        if (play.pan === per && config.count > 1)
          return xnotYet(
            `${Extenso(per)} laranjas equilibram uma melancia só. Quantas melancias há no prato?`,
            summary,
            [`escondido-${config.count - 1}`],
          )
        if (play.pan < solution.answer)
          return xnotYet(
            'O lado das melancias ainda está mais pesado. Ponha mais laranjas.',
            summary,
          )
        return xnotYet('Passou! Agora o lado das laranjas desceu.', summary)
      }
      const [left, right] = play.taken
      if (config.stage === 'objeto') {
        if (left !== right)
          return xnotYet('A balança não está igual. Devolva o cubo.', 'Tirou de um lado só.', [
            'balanca',
          ])
        if (left < (config.leftCubes ?? 0))
          return xnotYet(
            `Tire cubos dos dois lados até ficar só os ${nome.varios}.`,
            `Tirou ${left} de cada lado.`,
          )
      }
      const total = exploradorPesosCubes(config, play)
      const used = sum(play.fill)
      const filled = `${Extenso(config.count)} ${nome.varios} com ${play.fill.join(' e ')}.`
      if (!used) return xnotYet(`Toque ${nome.num} para pôr um cubo dentro.`, 'Ainda não repartiu.')
      if (used < total) return xnotYet('Ainda há cubos na balança. Reparta todos.', filled)
      if (play.fill.some((value) => value !== play.fill[0]))
        return xnotYet(
          `${nome.os}: o mesmo em cada um${config.hidden === 'bola' ? 'a' : ''}. Reparta de novo.`,
          filled,
          play.fill.map((_, index) => `escondido-${index}`),
        )
      if (play.fill[0] !== solution.answer)
        return xnotYet('Olhe a balança de novo, com calma.', filled)
      return xok(
        solution.explanation,
        config.stage === 'objeto' ? `Tirou ${left} de cada lado. ${filled}` : filled,
      )
    },
    hasCheckButton: (config) => config.stage !== 'brinquedo',
  },
)

// ── E10 Caminhos na cidade ──────────────────────────────────────────────────────────────────

const ponto = z.tuple([xint(0, 7), xint(0, 7)]).readonly()
const caminho = z.array(ponto).min(1).max(40).readonly()
type Ponto = readonly [number, number]

const ruasConfig = z
  .strictObject({
    mechanic: z.literal('ruas'),
    stage: xstage,
    /** Cruzamentos na horizontal e na vertical (a malha tem `cols - 1` × `rows - 1` quadras). */
    cols: xint(2, 6),
    rows: xint(2, 5),
    /** De onde o Zappy sai e aonde chega ([coluna, linha], linha 0 em cima). */
    start: ponto,
    goal: ponto,
    /** Só vale ir para a direita e para cima. */
    only: z.boolean(),
    /** Ruas em obras: os dois cruzamentos de cada pedaço fechado. */
    works: z
      .array(z.tuple([ponto, ponto]).readonly())
      .max(6)
      .readonly(),
    /** `caminhos`: guardar `ways` caminhos diferentes; `curto`: chegar pelo caminho mais curto. */
    ask: z.enum(['caminhos', 'curto']),
    ways: xint(1, 6),
    card: card.optional(),
  })
  .readonly()
const ruasPlay = z
  .strictObject({
    mechanic: z.literal('ruas'),
    /** O caminho que a criança está desenhando, do começo até onde chegou. */
    path: caminho,
    /** Os caminhos que chegaram e ficaram guardados (só em `caminhos`). */
    found: z.array(caminho).max(6).readonly(),
  })
  .readonly()
const ruasSolution = z
  .strictObject({
    mechanic: z.literal('ruas'),
    /** Quantos quarteirões tem o caminho mais curto. */
    steps: xint(1, 30),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type RuasConfig = z.infer<typeof ruasConfig>

const igual = (a: Ponto, b: Ponto) => a[0] === b[0] && a[1] === b[1]
/** O pedaço de rua entre dois cruzamentos está em obras? (o índice, ou -1) */
export function exploradorRuasWork(config: RuasConfig, a: Ponto, b: Ponto): number {
  return config.works.findIndex(
    ([p, q]) => (igual(p, a) && igual(q, b)) || (igual(p, b) && igual(q, a)),
  )
}
const dentro = (config: RuasConfig, [x, y]: Ponto) =>
  x >= 0 && y >= 0 && x < config.cols && y < config.rows
/** O menor número de quarteirões do começo ao fim, sem passar nas obras (ou `null`). */
export function exploradorRuasShortest(config: RuasConfig): number | null {
  const key = (p: Ponto) => `${p[0]},${p[1]}`
  const dist = new Map<string, number>([[key(config.start), 0]])
  const fila: Ponto[] = [config.start]
  while (fila.length) {
    const p = fila.shift() as Ponto
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const q: Ponto = [p[0] + dx, p[1] + dy]
      if (!dentro(config, q) || dist.has(key(q)) || exploradorRuasWork(config, p, q) >= 0) continue
      dist.set(key(q), (dist.get(key(p)) ?? 0) + 1)
      fila.push(q)
    }
  }
  return dist.get(key(config.goal)) ?? null
}
/** Quantos caminhos só para a direita e para cima levam do começo ao fim. */
export function exploradorRuasCount(config: RuasConfig): number {
  const dx = config.goal[0] - config.start[0]
  const dy = config.start[1] - config.goal[1]
  if (dx < 0 || dy < 0) return 0
  let total = 1
  for (let i = 1; i <= dy; i++) total = (total * (dx + i)) / i
  return Math.round(total)
}
/** O passo é permitido? `null` se pode; senão o porquê (o mesmo que a tela fala). */
export function exploradorRuasStep(config: RuasConfig, from: Ponto, to: Ponto): string | null {
  const dx = to[0] - from[0]
  const dy = to[1] - from[1]
  if (!dentro(config, to) || Math.abs(dx) + Math.abs(dy) !== 1)
    return 'Ande um quarteirão por vez: toque num cruzamento vizinho.'
  if (config.only && (dx < 0 || dy > 0)) return 'Só vale para a direita ou para cima.'
  if (exploradorRuasWork(config, from, to) >= 0) return 'Rua em obras! Desvie por outra rua.'
  return null
}
/** As setas do caminho (→ ↑ ← ↓), para comparar e para o resumo do adulto. */
export function exploradorRuasKey(path: readonly Ponto[]): string {
  return path
    .slice(1)
    .map((p, i) => {
      const q = path[i] as Ponto
      return p[0] > q[0] ? '→' : p[0] < q[0] ? '←' : p[1] < q[1] ? '↑' : '↓'
    })
    .join('')
}
/** O caminho chegou ao fim? */
export function exploradorRuasArrived(config: RuasConfig, path: readonly Ponto[]): boolean {
  return path.length > 1 && igual(path[path.length - 1] as Ponto, config.goal)
}

const ruas = defineExplorador(
  { config: ruasConfig, play: ruasPlay, solution: ruasSolution },
  {
    label: 'Caminhos na cidade',
    guide: {
      skill: 'Caminhos curtos',
      home: 'Há vários caminhos do mesmo tamanho até um lugar. Desenhem o quarteirão de casa e contem os caminhos mais curtos.',
    },
    configIssue(config) {
      const issue = cardIssue(config)
      if (issue) return issue
      if (!dentro(config, config.start) || !dentro(config, config.goal))
        return [['start'], 'O começo e o fim ficam na malha.']
      if (igual(config.start, config.goal)) return [['goal'], 'O fim é outro cruzamento.']
      for (const [index, [a, b]] of config.works.entries())
        if (
          !dentro(config, a) ||
          !dentro(config, b) ||
          Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) !== 1
        )
          return [['works', String(index)], 'A obra fecha um pedaço de rua entre vizinhos.']
      if (exploradorRuasShortest(config) === null) return [['works'], 'Não dá para chegar.']
      if (config.ask === 'caminhos') {
        if (!config.only || config.works.length)
          return [['only'], 'Contar caminhos é só para a direita e para cima, sem obras.']
        const total = exploradorRuasCount(config)
        if (!total || config.ways > total) return [['ways'], 'Não há tantos caminhos diferentes.']
      } else if (config.ways !== 1) return [['ways'], 'O caminho mais curto é um só.']
      return null
    },
    solutionIssue: (config, solution) =>
      solution.steps === exploradorRuasShortest(config)
        ? null
        : 'O caminho mais curto não tem esse tamanho.',
    cardExpected: (config, options) =>
      config.ask === 'caminhos' ? numberAt(options, exploradorRuasCount(config)) : null,
    initialPlay: (config) => ({ mechanic: 'ruas', path: [config.start], found: [] }),
    playIssue(config, play) {
      for (const path of [play.path, ...play.found]) {
        if (!igual(path[0] as Ponto, config.start)) return 'O caminho começa no Zappy.'
        const seen = new Set<string>()
        for (const [i, p] of path.entries()) {
          if (seen.has(`${p[0]},${p[1]}`)) return 'O caminho passou duas vezes no mesmo lugar.'
          seen.add(`${p[0]},${p[1]}`)
          if (i && exploradorRuasStep(config, path[i - 1] as Ponto, p)) return 'Passo proibido.'
        }
      }
      if (play.found.some((path) => !exploradorRuasArrived(config, path)))
        return 'Caminho guardado sem chegar.'
      if (config.ask === 'curto' && play.found.length) return 'Aqui não se guardam caminhos.'
      return null
    },
    answered: (_config, play) => play.path.length > 1 || play.found.length > 0,
    evaluate(config, solution, play) {
      const lugar = config.stage === 'brinquedo' ? 'o B' : 'a padaria'
      if (config.ask === 'curto') {
        const steps = play.path.length - 1
        const summary = `Caminho ${exploradorRuasKey(play.path) || 'vazio'} (${steps}).`
        if (!exploradorRuasArrived(config, play.path))
          return xnotYet(
            steps
              ? `Ainda não chegou. Continue o caminho até ${lugar}.`
              : 'Toque no cruzamento ao lado do Zappy para começar.',
            summary,
          )
        if (steps > solution.steps)
          return xnotYet(
            `Chegou com ${steps}! Mas dá com menos quarteirões. Toque no caminho para voltar.`,
            summary,
          )
        return xok(solution.explanation, summary)
      }
      const keys = play.found.map(exploradorRuasKey)
      const summary = keys.length ? `Caminhos ${keys.join(', ')}.` : 'Nenhum caminho guardado.'
      const dup = keys.findIndex((key, index) => keys.indexOf(key) !== index)
      if (dup >= 0)
        return xnotYet('Esse caminho já tem! Faça outro diferente.', summary, [
          `achado-${keys.indexOf(keys[dup] as string)}`,
        ])
      if (play.found.length < config.ways)
        return xnotYet(
          play.found.length
            ? 'Guardei! Agora ache outro caminho diferente.'
            : `Leve o Zappy até ${lugar}. Toque nos cruzamentos.`,
          summary,
        )
      return xok(solution.explanation, summary)
    },
    hasCheckButton: () => false,
    decides(config, before, after) {
      if (config.ask === 'caminhos')
        return after.found.length > before.found.length && after.found.length >= config.ways
      return (
        exploradorRuasArrived(config, after.path) &&
        exploradorRuasKey(after.path) !== exploradorRuasKey(before.path)
      )
    },
  },
)

// ── E11 Cobrir sem buraco ───────────────────────────────────────────────────────────────────

const casa = z.tuple([xint(0, 9), xint(0, 9)]).readonly()
const casas = z.array(casa).min(1).max(30).refine(xunique).readonly()
type Casa = readonly [number, number]
export const EXPLORADOR_COBRIR_CORES = ['azul', 'laranja', 'amarelo', 'verde', 'rosa'] as const
const nome = z.string().trim().min(1).max(40)

const cobrirConfig = z
  .strictObject({
    mechanic: z.literal('cobrir'),
    stage: xstage,
    /** A malha [colunas, linhas]. */
    board: z.tuple([xint(2, 8), xint(2, 6)]).readonly(),
    /** Objeto: as casas da figura a cobrir. */
    target: casas.optional(),
    /** Objeto: as peças, como estão na bandeja (girar muda as casas). */
    pieces: z
      .array(
        z
          .strictObject({
            id: xid,
            name: nome,
            color: z.enum(EXPLORADOR_COBRIR_CORES),
            cells: casas,
          })
          .readonly(),
      )
      .min(1)
      .max(4)
      .readonly()
      .optional(),
    /** Desenho: as duas figuras para comparar (cada uma na sua malha). */
    figures: z
      .array(
        z
          .strictObject({ name: nome, color: z.enum(EXPLORADOR_COBRIR_CORES), cells: casas })
          .readonly(),
      )
      .length(2)
      .readonly()
      .optional(),
    /** Brinquedo: as casas que saíram da malha (o pedaço recortado). */
    cut: casas.optional(),
    /** Brinquedo: as cartas de número, depois de contar. */
    options: xoptions.optional(),
    card: card.optional(),
  })
  .readonly()
const cobrirPlay = z
  .strictObject({
    mechanic: z.literal('cobrir'),
    /** Objeto: quantos quartos de volta cada peça girou. */
    turns: z.array(xint(0, 3)).max(4).readonly(),
    /** Objeto: onde está o canto de cima, à esquerda, de cada peça (`null` = na bandeja). */
    at: z.array(casa.nullable()).max(4).readonly(),
    /** Desenho e brinquedo: os quadradinhos contados, na ordem [figura, índice da casa]. */
    counted: z
      .array(z.tuple([xint(0, 1), xint(0, 47)]).readonly())
      .max(60)
      .readonly(),
    /** Desenho: a figura escolhida. */
    pick: xint(0, 1).nullable(),
    /** Brinquedo: a carta de número. */
    answer: xint(0, 999).nullable(),
  })
  .readonly()
const cobrirSolution = z
  .strictObject({
    mechanic: z.literal('cobrir'),
    /** Objeto: as casas cobertas; desenho: a figura que ocupa mais lugar; brinquedo: as que sobram. */
    answer: xint(0, 48),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type CobrirConfig = z.infer<typeof cobrirConfig>
type CobrirPlay = z.infer<typeof cobrirPlay>

const tamanho = (cells: readonly Casa[]): [number, number] => [
  Math.max(...cells.map(([x]) => x)) + 1,
  Math.max(...cells.map(([, y]) => y)) + 1,
]
/** As casas da peça depois de `turns` quartos de volta (no sentido do relógio), no canto. */
export function exploradorCobrirTurn(cells: readonly Casa[], turns: number): Casa[] {
  let out: Casa[] = cells.map(([x, y]) => [x, y])
  for (let k = 0; k < turns % 4; k++) {
    const [, h] = tamanho(out)
    out = out.map(([x, y]) => [h - 1 - y, x])
  }
  const minX = Math.min(...out.map(([x]) => x))
  const minY = Math.min(...out.map(([, y]) => y))
  return out.map(([x, y]) => [x - minX, y - minY])
}
/** As casas da malha que a peça `index` ocupa (ou `null`, se está na bandeja). */
export function exploradorCobrirCells(
  config: CobrirConfig,
  play: CobrirPlay,
  index: number,
): Casa[] | null {
  const piece = config.pieces?.[index]
  const at = play.at[index]
  if (!piece || !at) return null
  return exploradorCobrirTurn(piece.cells, play.turns[index] ?? 0).map(([x, y]) => [
    at[0] + x,
    at[1] + y,
  ])
}
const casaId = ([x, y]: Casa) => `casa-${x}-${y}`

const cobrir = defineExplorador(
  { config: cobrirConfig, play: cobrirPlay, solution: cobrirSolution },
  {
    label: 'Cobrir sem buraco',
    guide: {
      skill: 'Compor figuras e contar área',
      home: 'Contar quadradinhos diz qual figura ocupa mais lugar, mesmo quando uma parece maior. Montem figuras com peças e contem.',
    },
    configIssue(config) {
      const issue = cardIssue(config)
      if (issue) return issue
      const [cols, rows] = config.board
      const fora = (cells?: readonly Casa[]) => cells?.some(([x, y]) => x >= cols || y >= rows)
      if (config.stage === 'objeto') {
        if (!config.target || !config.pieces || config.figures || config.cut || config.options)
          return [['target'], 'No objeto vão a figura e as peças.']
        if (fora(config.target)) return [['target'], 'A figura cabe na malha.']
        if (sum(config.pieces.map((piece) => piece.cells.length)) !== config.target.length)
          return [['pieces'], 'As peças cobrem a figura sem sobrar.']
        if (!xunique(config.pieces.map((piece) => piece.id)))
          return [['pieces'], 'Cada peça tem o seu nome.']
        return null
      }
      if (config.stage === 'desenho') {
        if (!config.figures || config.target || config.pieces || config.cut || config.options)
          return [['figures'], 'No desenho vão as duas figuras.']
        if (config.figures.some((figure) => fora(figure.cells)))
          return [['figures'], 'As figuras cabem na malha.']
        const [a, b] = config.figures
        if (a?.cells.length === b?.cells.length)
          return [['figures'], 'Uma figura ocupa mais lugar que a outra.']
        return null
      }
      if (!config.cut || !config.options || config.target || config.pieces || config.figures)
        return [['cut'], 'No brinquedo vão o pedaço recortado e as cartas.']
      if (fora(config.cut)) return [['cut'], 'O pedaço recortado fica na malha.']
      return null
    },
    solutionIssue(config, solution) {
      const [cols, rows] = config.board
      const [a, b] = config.figures ?? []
      const expected =
        config.stage === 'objeto'
          ? (config.target?.length ?? 0)
          : config.stage === 'desenho'
            ? (a?.cells.length ?? 0) > (b?.cells.length ?? 0)
              ? 0
              : 1
            : cols * rows - (config.cut?.length ?? 0)
      if (solution.answer !== expected) return 'A resposta não bate com a figura.'
      if (config.stage === 'brinquedo' && !config.options?.includes(expected))
        return 'A carta certa precisa estar entre as cartas.'
      return null
    },
    cardExpected: (config, options) =>
      config.stage === 'brinquedo'
        ? numberAt(options, config.board[0] * config.board[1] - (config.cut?.length ?? 0))
        : null,
    initialPlay: (config) => ({
      mechanic: 'cobrir',
      turns: (config.pieces ?? []).map(() => 0),
      at: (config.pieces ?? []).map(() => null),
      counted: [],
      pick: null,
      answer: null,
    }),
    playIssue(config, play) {
      const pieces = config.pieces ?? []
      if (play.turns.length !== pieces.length || play.at.length !== pieces.length)
        return 'Um lugar para cada peça.'
      const [cols, rows] = config.board
      for (const index of pieces.keys())
        if (exploradorCobrirCells(config, play, index)?.some(([x, y]) => x >= cols || y >= rows))
          return 'A peça saiu da malha.'
      if (!xunique(play.counted)) return 'Contou o mesmo quadradinho duas vezes.'
      for (const [figure, index] of play.counted) {
        const size =
          config.stage === 'desenho'
            ? (config.figures?.[figure]?.cells.length ?? 0)
            : figure === 0 && config.stage === 'brinquedo'
              ? cols * rows
              : 0
        if (index >= size) return 'Quadradinho desconhecido.'
        if (config.stage === 'brinquedo') {
          const x = index % cols
          const y = Math.floor(index / cols)
          if (config.cut?.some(([cx, cy]) => cx === x && cy === y))
            return 'Esse pedaço saiu: não conta.'
        }
      }
      if (play.answer !== null && !config.options?.includes(play.answer))
        return 'Carta desconhecida.'
      return null
    },
    answered: (config, play) =>
      config.stage === 'objeto'
        ? play.at.some(Boolean)
        : config.stage === 'desenho'
          ? play.pick !== null
          : play.answer !== null,
    evaluate(config, solution, play) {
      if (config.stage === 'desenho') {
        const figures = config.figures ?? []
        if (play.pick === null)
          return xnotYet('Toque em Esta embaixo da figura que ocupa mais lugar.', 'Sem escolha.')
        const chosen = figures[play.pick]
        const other = figures[1 - play.pick]
        const summary = `Escolheu a ${chosen?.name ?? ''}; contou ${play.counted.length} quadradinhos.`
        if (play.pick === solution.answer) return xok(solution.explanation, summary)
        return xnotYet(
          `A ${chosen?.name} parece maior, mas conte os quadradinhos: ela tem ${chosen?.cells.length}, a ${other?.name} tem ${other?.cells.length}.`,
          summary,
          ['contar', `figura-${play.pick}`],
        )
      }
      if (config.stage === 'brinquedo') {
        const summary = `Contou ${play.counted.length}; carta ${play.answer ?? 'nenhuma'}.`
        if (play.answer === solution.answer) return xok(solution.explanation, summary)
        return xnotYet('Conte só os quadradinhos cheios.', summary)
      }
      const pieces = config.pieces ?? []
      const target = new Set((config.target ?? []).map((cell) => `${cell[0]},${cell[1]}`))
      const count = new Map<string, number>()
      let placed = 0
      for (const index of pieces.keys()) {
        const cells = exploradorCobrirCells(config, play, index)
        if (!cells) continue
        placed++
        for (const [x, y] of cells) count.set(`${x},${y}`, (count.get(`${x},${y}`) ?? 0) + 1)
      }
      const toCell = (key: string) => key.split(',').map(Number) as unknown as Casa
      const summary = `${placed} de ${pieces.length} peças no retângulo.`
      if (!placed) return xnotYet('Leve uma peça para o retângulo tracejado.', summary)
      const double = [...count].filter(([, n]) => n > 1).map(([key]) => toCell(key))
      if (double.length) return xnotYet('Ficou peça em cima de outra.', summary, double.map(casaId))
      const out = [...count.keys()].filter((key) => !target.has(key)).map(toCell)
      if (out.length)
        return xnotYet('Um pedaço ficou para fora do retângulo.', summary, out.map(casaId))
      const holes = [...target].filter((key) => !count.has(key)).map(toCell)
      if (holes.length)
        return xnotYet(
          placed < pieces.length
            ? 'Olhe o buraco piscando! Falta peça.'
            : 'Olhe o buraco piscando! Mude uma peça de lugar.',
          summary,
          holes.map((cell) => `buraco-${cell[0]}-${cell[1]}`),
        )
      return xok(solution.explanation, summary)
    },
    hasCheckButton: (config) => config.stage === 'objeto',
    decides: (config, before, after) =>
      config.stage === 'desenho' && after.pick !== null && after.pick !== before.pick,
  },
)

// ── E12 Padrões que crescem ─────────────────────────────────────────────────────────────────

const torresConfig = z
  .strictObject({
    mechanic: z.literal('torres'),
    stage: xstage,
    /** Quantas figuras já aparecem prontas (1, 2, 3…). */
    shown: xint(2, 4),
    /** A figura que a criança monta (objeto, desenho) ou descobre (brinquedo). */
    target: xint(3, 8),
    /** Quantos na figura 1 (cubos, palitos, bolinhas) e quanto cada figura ganha. */
    start: xint(1, 9),
    step: xint(1, 5),
    /** Objeto: os cubos da cesta. */
    basket: xint(1, 20).optional(),
    /** Desenho e brinquedo: as cartas de número, depois de montar ou de chegar na figura. */
    options: xoptions.optional(),
    card: card.optional(),
  })
  .readonly()
const torresPlay = z
  .strictObject({
    mechanic: z.literal('torres'),
    /** Objeto: os cubos postos na figura nova. */
    count: xint(0, 20),
    /** Desenho: os palitos postos (índices dos lugares tracejados; ver `exploradorTorresSticks`). */
    sticks: z.array(xint(0, 30)).max(31).refine(xunique).readonly(),
    /** Brinquedo: até que figura já apareceu (o botão “Próxima figura”). */
    figs: xint(1, 8),
    /** Desenho e brinquedo: a carta escolhida. */
    answer: xint(0, 999).nullable(),
  })
  .readonly()
const torresSolution = z
  .strictObject({
    mechanic: z.literal('torres'),
    /** Quantos na figura `target`. */
    answer: xint(1, 99),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type TorresConfig = z.infer<typeof torresConfig>

/** Quantos na figura `n` (a figura 1 tem `start`; cada uma ganha `step`). */
export const exploradorTorresValue = (config: TorresConfig, n: number) =>
  config.start + config.step * (n - 1)
/**
 * Os lugares de palito da casinha de `n` quadrados: em cima `0..n-1`, embaixo `n..2n-1` e os em pé
 * `2n..3n` (da esquerda para a direita). São `3n + 1`.
 */
export function exploradorTorresSticks(n: number) {
  return {
    total: 3 * n + 1,
    top: (i: number) => i,
    bottom: (i: number) => n + i,
    side: (j: number) => 2 * n + j,
  }
}

const torres = defineExplorador(
  { config: torresConfig, play: torresPlay, solution: torresSolution },
  {
    label: 'Padrões que crescem',
    guide: {
      skill: 'Figuras que crescem',
      home: 'Uma tabela de figura e quantidade mostra quanto cresce de uma para outra. Montem torres com blocos e anotem.',
    },
    configIssue(config) {
      const issue = cardIssue(config)
      if (issue) return issue
      if (config.target <= config.shown)
        return [['target'], 'A figura nova vem depois das prontas.']
      if (config.stage === 'objeto') {
        if (!config.basket || config.options)
          return [['basket'], 'No objeto vai a cesta de cubos, sem cartas.']
        if (config.target !== config.shown + 1) return [['target'], 'Monta-se a figura seguinte.']
        if (config.basket < exploradorTorresValue(config, config.target))
          return [['basket'], 'A cesta precisa de cubos para a figura.']
        return null
      }
      if (config.basket !== undefined || !config.options)
        return [['options'], 'Aqui vão as cartas, sem cesta.']
      if (config.stage === 'desenho') {
        if (config.start !== 4 || config.step !== 3)
          return [['start'], 'A casinha de palitos começa com 4 e ganha 3.']
        if (config.target !== config.shown + 1) return [['target'], 'Monta-se a figura seguinte.']
      }
      return null
    },
    solutionIssue(config, solution) {
      const expected = exploradorTorresValue(config, config.target)
      if (solution.answer !== expected) return 'A resposta não bate com o padrão.'
      if (config.stage !== 'objeto' && !config.options?.includes(expected))
        return 'A carta certa precisa estar entre as cartas.'
      return null
    },
    cardExpected: (config, options) =>
      config.stage === 'brinquedo'
        ? numberAt(options, exploradorTorresValue(config, config.target))
        : null,
    initialPlay: (config) => ({
      mechanic: 'torres',
      count: 0,
      sticks: [],
      figs: config.shown,
      answer: null,
    }),
    playIssue(config, play) {
      if (play.count > (config.basket ?? 0)) return 'Cubos demais.'
      const total = config.stage === 'desenho' ? exploradorTorresSticks(config.target).total : 0
      if (play.sticks.some((stick) => stick >= total)) return 'Lugar de palito desconhecido.'
      if (play.figs < config.shown || play.figs > config.target) return 'Figura fora da fila.'
      if (play.answer !== null && !config.options?.includes(play.answer))
        return 'Carta desconhecida.'
      return null
    },
    answered: (config, play) =>
      config.stage === 'objeto'
        ? play.count > 0
        : config.stage === 'desenho'
          ? play.sticks.length > 0 || play.answer !== null
          : play.answer !== null,
    evaluate(config, solution, play) {
      const target = config.target
      if (config.stage === 'objeto') {
        const n = play.count
        const summary = `Figura ${target} com ${n} cubos.`
        if (!n)
          return xnotYet(
            `Ponha cubos na figura ${target}. Toque nos cubos da cesta.`,
            'Nenhum cubo.',
          )
        if (n === solution.answer) return xok(solution.explanation, summary)
        if (n === solution.answer - 1)
          return xnotYet(
            `De uma figura para a outra chegam ${extenso(config.step).toUpperCase()} cubos. Olhe os amarelos!`,
            summary,
            ['novos'],
          )
        if (n < solution.answer)
          return xnotYet(
            `Falta. Cada figura ganha ${extenso(config.step)} cubos a mais que a anterior. Olhe os amarelos!`,
            summary,
            ['novos'],
          )
        return xnotYet(
          `Passou! Cada figura ganha só ${extenso(config.step)} cubos. Toque na torre para tirar.`,
          summary,
          ['novos'],
        )
      }
      if (config.stage === 'desenho') {
        const lugares = exploradorTorresSticks(target)
        const missing = Array.from({ length: lugares.total }, (_, i) => i).filter(
          (i) => !play.sticks.includes(i),
        )
        const summary = `${play.sticks.length} palitos; carta ${play.answer ?? 'nenhuma'}.`
        if (missing.length === lugares.total)
          return xnotYet('Toque nos tracejados para pôr os palitos.', summary)
        if (missing.length)
          return xnotYet(
            missing.length === 1
              ? 'Falta um palito: olhe o lugar piscando.'
              : 'Faltam palitos: olhe os lugares piscando.',
            summary,
            missing.map((i) => `palito-${i}`),
          )
        if (play.answer === null)
          return xnotYet(
            `${Extenso(target)} quadrados! Quantos palitos você usou? Escolha a carta.`,
            summary,
          )
        if (play.answer === solution.answer) return xok(solution.explanation, summary)
        if (play.answer === config.start * target)
          return xnotYet(
            `${Extenso(target)} vezes ${extenso(config.start)} seria ${play.answer}. Mas os quadrados vizinhos dividem um palito!`,
            summary,
            Array.from({ length: target - 1 }, (_, j) => `palito-${lugares.side(j + 1)}`),
          )
        return xnotYet('Conte de novo, um palito de cada vez.', summary)
      }
      const summary = `Chegou na figura ${play.figs}; carta ${play.answer ?? 'nenhuma'}.`
      if (play.answer === solution.answer) return xok(solution.explanation, summary)
      const passo = extenso(config.step)
      return xnotYet(
        `Comece do ${exploradorTorresValue(config, config.shown)} e conte de ${passo} em ${passo}.`,
        summary,
      )
    },
    hasCheckButton: (config) => config.stage !== 'brinquedo',
    decides: (config, before, after) =>
      config.stage === 'desenho' && after.answer !== null && after.answer !== before.answer,
  },
)

export const M3_MECHANICS = ['pesos', 'ruas', 'cobrir', 'torres'] as const
export const M3_CONFIGS = [pesosConfig, ruasConfig, cobrirConfig, torresConfig] as const
export const M3_PLAYS = [pesosPlay, ruasPlay, cobrirPlay, torresPlay] as const
export const M3_SOLUTIONS = [pesosSolution, ruasSolution, cobrirSolution, torresSolution] as const
export const M3_LOGICA = { pesos, ruas, cobrir, torres } as const
