import { z } from 'zod'
import { card, cardSolution } from '../comum'
import type { FaiscaGameEvaluation } from '../evaluate'
import { defineExplorador, xexplanation, xint, xnotYet, xok, xshortText, xunique } from './base'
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
 * Construtor · experiências das AULAS do curso de matemática (9–10 anos), grupo 2: aulas 6–10
 * (canvas de 18/12/2026). Arquivo do agente deste grupo: só ele mexe aqui.
 *
 * Cada aula tem a seção "Faça você" com dois momentos (1 · como no vídeo, 2 · agora outro caso),
 * e cada momento é uma configuração de uma destas mecânicas (`aula_con_*`, `momento: 1 | 2`), com
 * o kit comum (`./kit-aulas`): o plano no alto, o tema e o registro parcial pelo teclado de toque.
 * Referência de falas, números e porquês: os protótipos `C06-Montar` … `C10-Caminhos`.
 *
 * - `aula_con_montar` (C06): M1, o bloco e as vistas (como o E03), “uma camada = ☐☐” e “2 camadas
 *   de 12 = ☐☐”; M2, o tabuleiro coberto de dominós e “quantos dominós?”.
 * - `aula_con_giros` (C07): a roda que gira um quarto por passo; M1, “12 passos = ☐ voltas + ☐
 *   quartos” e a seta; M2, “quartos desde o início”.
 * - `aula_con_area` (C08): o retângulo em malha com um pedaço num canto (como o E11, momento 2);
 *   a área toda, tirar o pedaço e o que sobra.
 * - `aula_con_tabela` (C09): a tabela dos pares com um proibido (como o E07); todos os pares e os
 *   que podem.
 * - `aula_con_caminhos` (C10): um caminho na malha (como o E10) e o mapa de somas das entradas.
 *
 * Nenhuma tem botão Conferir: o número que entra numa lacuna (o ✓ do teclado), a seta e o porquê
 * decidem. Quando a lacuna está certa e falta o passo seguinte, o avaliador devolve `not_yet` com a
 * fala do passo e a marca `etapa-N` (N = o passo do plano, de 1 em diante); o número errado devolve
 * o porquê da solução e as marcas `lacuna`, `lacuna-<i>`, mais as do material (o que acende ou
 * pisca). Os números certos e os porquês ficam só na solução; a config diz quantas lacunas há e
 * quantos algarismos cabem em cada uma. As contas que a tela também precisa (o que o material
 * mostra) ficam exportadas aqui: são públicas, a criança vê tudo no material.
 */

const momento = z.union([z.literal(1), z.literal(2)])
/** Quantos algarismos cabem em cada lacuna do registro, na ordem em que o teclado as abre. */
const algarismos = z.array(xint(1, 3)).min(1).max(8).readonly()
/** A fala de cada passo seguinte, depois que a lacuna `i` passa (`proximos[i]`). */
const proximos = z.array(xshortText).max(8).readonly().optional()
type Registro = readonly (number | null)[]
type Kit = Readonly<{ previsao?: number | null; porque?: number | null }>

/** As lacunas da solução casam com as da config, e cada número certo cabe na sua lacuna. */
function lacunasIssue(
  registro: readonly number[],
  lacunas: readonly KitLacunaSolucao[],
  certos: readonly number[],
): string | null {
  if (lacunas.length !== registro.length) return 'Uma lacuna da solução para cada lacuna da config.'
  for (const [i, lacuna] of lacunas.entries()) {
    if (lacuna.certo !== certos[i]) return `A lacuna ${i + 1} não fecha com o material.`
    if (String(lacuna.certo).length > (registro[i] ?? 0))
      return `O número certo não cabe na lacuna ${i + 1}.`
  }
  return null
}

/** O registro da jogada cabe nas lacunas da config (quantas e quantos algarismos em cada). */
function registroIssue(registro: Registro, config: readonly number[]): string | null {
  if (registro.length > config.length) return 'Lacunas demais no registro.'
  for (const [i, valor] of registro.entries())
    if (valor !== null && String(valor).length > (config[i] ?? 0))
      return 'Algarismos demais numa lacuna.'
  return null
}

/** Confere só a lacuna `i` (a fala do erro, ou `outro`), com as marcas do material. */
const confere = (
  lacunas: readonly KitLacunaSolucao[],
  registro: Registro,
  i: number,
  extras: readonly string[] = [],
) => kConfereRegistro(lacunas, registro, { desde: i, ate: i + 1, extras })

const preenchidas = (registro: Registro) => registro.filter((valor) => valor !== null).length
const resumo = (registro: Registro) =>
  `Registro: ${registro.map((valor) => (valor === null ? '_' : String(valor))).join(', ') || '_'}.`
/** A conferência decide: um número entrou numa lacuna, ou o porquê do Inventor. */
const decideRegistro = (
  before: Kit & Readonly<{ registro: Registro }>,
  after: Kit & Readonly<{ registro: Registro }>,
) => kDigitou(before.registro, after.registro) || kEscolheuPorque(before, after)

/** Os campos de um momento não aparecem no outro. */
function sobra(
  config: Readonly<Record<string, unknown>>,
  campos: readonly string[],
  nome: string,
): [string[], string] | null {
  const campo = campos.find((key) => config[key] !== undefined)
  return campo ? [[campo], `${nome} não usa este campo.`] : null
}

// ── C06 · Montar sem perder nada (vistas + dominós) ──────────────────────────────────────────

/**
 * Momento 1: o `bloco` (comprimento, largura, altura) em perspectiva, com as vistas (o bloco, de
 * cima, de frente, do lado). Registro “uma camada = ☐☐” e, depois de ver de frente as camadas,
 * “2 camadas de 12 = ☐☐”. A vista é exploração: fica na tela, não na jogada; a camada errada pede
 * `vista-cima` + `realce`, o total errado `vista-frente2` (uma camada só) ou `vista-camadas`.
 * Momento 2: o `tabuleiro` (linhas × colunas) coberto de dominós (`pecas`, deitados `h` ou em pé
 * `v`, pela casa de cima à esquerda). A tela recusa a peça que passa da borda ou fica em cima de
 * outra (a jogada nunca as tem). Coberto: “Quantos dominós?” (o erro faz as peças piscarem:
 * `pisca`). Aceita qualquer cobertura.
 */
const montarPeca = z
  .strictObject({ r: xint(0, 7), c: xint(0, 7), o: z.enum(['h', 'v']) })
  .readonly()
export type MontarPeca = z.infer<typeof montarPeca>
const montarConfig = z
  .strictObject({
    mechanic: z.literal('aula_con_montar'),
    momento,
    /** Momento 1: comprimento, largura e altura do bloco, em cubinhos. */
    bloco: z
      .tuple([xint(2, 8), xint(1, 4), xint(2, 4)])
      .readonly()
      .optional(),
    /** Momento 2: linhas e colunas do tabuleiro (número par de casas). */
    tabuleiro: z
      .tuple([xint(2, 6), xint(2, 8)])
      .readonly()
      .optional(),
    registro: algarismos,
    card: card.optional(),
    ...KIT_CONFIG,
  })
  .readonly()
const montarPlay = z
  .strictObject({
    mechanic: z.literal('aula_con_montar'),
    registro: kregistro,
    /** Momento 2: os dominós, na ordem em que entraram. */
    pecas: z.array(montarPeca).max(24).readonly(),
    ...KIT_JOGADA,
  })
  .readonly()
const montarSolution = z
  .strictObject({
    mechanic: z.literal('aula_con_montar'),
    lacunas: kregistroSolucao,
    proximos,
    explanation: xexplanation,
    card: cardSolution.optional(),
    ...KIT_SOLUCAO,
  })
  .readonly()
type MontarConfig = z.infer<typeof montarConfig>

/** As duas casas (linha, coluna) que o dominó cobre. */
export function montarCasas(peca: MontarPeca): readonly (readonly [number, number])[] {
  return peca.o === 'h'
    ? [
        [peca.r, peca.c],
        [peca.r, peca.c + 1],
      ]
    : [
        [peca.r, peca.c],
        [peca.r + 1, peca.c],
      ]
}
/** As casas cobertas (`linha × colunas + coluna`). */
export function montarOcupadas(pecas: readonly MontarPeca[], colunas: number): Set<number> {
  const ocupadas = new Set<number>()
  for (const peca of pecas) for (const [r, c] of montarCasas(peca)) ocupadas.add(r * colunas + c)
  return ocupadas
}
/** Onde a peça cai: cabe, passa da borda ou fica em cima de outra. */
export function montarCabe(
  tabuleiro: readonly [number, number],
  pecas: readonly MontarPeca[],
  peca: MontarPeca,
): 'cabe' | 'borda' | 'em-cima' {
  const [linhas, colunas] = tabuleiro
  const casas = montarCasas(peca)
  if (casas.some(([r, c]) => r >= linhas || c >= colunas)) return 'borda'
  const ocupadas = montarOcupadas(pecas, colunas)
  return casas.some(([r, c]) => ocupadas.has(r * colunas + c)) ? 'em-cima' : 'cabe'
}
/**
 * Um jeito de cobrir as casas livres com dominós (a lista das peças que faltam), ou `null` se
 * sobra um buraco que nenhum dominó cobre. Busca pela primeira casa livre, como no protótipo.
 */
export function montarCobertura(
  tabuleiro: readonly [number, number],
  pecas: readonly MontarPeca[],
): MontarPeca[] | null {
  const [linhas, colunas] = tabuleiro
  const total = linhas * colunas
  const busca = (ocupadas: Set<number>): MontarPeca[] | null => {
    let k = 0
    while (k < total && ocupadas.has(k)) k++
    if (k === total) return []
    const r = Math.floor(k / colunas)
    const c = k % colunas
    for (const o of ['h', 'v'] as const) {
      const peca = { r, c, o }
      const casas = montarCasas(peca)
      if (casas.some(([a, b]) => a >= linhas || b >= colunas || ocupadas.has(a * colunas + b)))
        continue
      const proximas = new Set(ocupadas)
      for (const [a, b] of casas) proximas.add(a * colunas + b)
      const resto = busca(proximas)
      if (resto) return [peca, ...resto]
    }
    return null
  }
  return busca(montarOcupadas(pecas, colunas))
}
/** O tabuleiro está todo coberto. */
export const montarCoberto = (tabuleiro: readonly [number, number], pecas: readonly MontarPeca[]) =>
  montarOcupadas(pecas, tabuleiro[1]).size === tabuleiro[0] * tabuleiro[1]

function montarCertos(config: MontarConfig): number[] {
  if (config.momento === 1) {
    const [c = 0, l = 0, a = 0] = config.bloco ?? []
    return [c * l, c * l * a]
  }
  const [linhas = 0, colunas = 0] = config.tabuleiro ?? []
  return [(linhas * colunas) / 2]
}

const montar = defineExplorador(
  { config: montarConfig, play: montarPlay, solution: montarSolution },
  {
    label: 'Construtor · Aula 6 · Montar sem perder nada',
    guide: {
      skill:
        'Compor e decompor: contar um bloco por camadas e cobrir um tabuleiro sem buraco nem sobreposição',
      home: 'Montem um bloco com cubinhos ou caixinhas: quantos numa camada? Quantas camadas? Depois cubram um papel quadriculado de 4 por 6 com peças de 2 quadradinhos: quantas peças?',
    },
    configIssue(config) {
      if (config.card) return [['card'], 'A experiência da aula não tem cartão.']
      if (config.momento === 1) {
        if (!config.bloco) return [['bloco'], 'O momento 1 tem o bloco.']
        if (config.registro.length !== 2)
          return [['registro'], 'O momento 1 tem duas lacunas: a camada e o bloco todo.']
        return sobra(config, ['tabuleiro'], 'O momento 1')
      }
      if (!config.tabuleiro) return [['tabuleiro'], 'O momento 2 tem o tabuleiro.']
      if ((config.tabuleiro[0] * config.tabuleiro[1]) % 2)
        return [['tabuleiro'], 'O tabuleiro precisa ter um número par de casas.']
      if (config.registro.length !== 1)
        return [['registro'], 'O momento 2 tem uma lacuna: quantos dominós.']
      return sobra(config, ['bloco'], 'O momento 2')
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      const lacunas = lacunasIssue(config.registro, solution.lacunas, montarCertos(config))
      if (lacunas) return lacunas
      if (config.momento === 1 && !solution.proximos?.[0])
        return 'Falta a fala do segundo passo (quantas camadas).'
      return null
    },
    initialPlay: (config) => ({
      mechanic: 'aula_con_montar',
      registro: [],
      pecas: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play) ?? registroIssue(play.registro, config.registro)
      if (kit) return kit
      if (config.momento === 1) {
        if (play.pecas.length) return 'O momento 1 não tem dominós.'
        if (play.registro[1] != null && play.registro[0] == null) return 'Primeiro a camada.'
        return null
      }
      const tabuleiro = config.tabuleiro ?? [2, 2]
      for (const [i, peca] of play.pecas.entries())
        if (montarCabe(tabuleiro, play.pecas.slice(0, i), peca) !== 'cabe')
          return 'Dominó fora do tabuleiro ou em cima de outro.'
      if (preenchidas(play.registro) && !montarCoberto(tabuleiro, play.pecas))
        return 'Primeiro cubra o tabuleiro.'
      return null
    },
    answered: (_config, play) => preenchidas(play.registro) > 0,
    evaluate(config, solution, play) {
      const lacunas = solution.lacunas
      const reg = play.registro
      let jogo: FaiscaGameEvaluation = xok(solution.explanation, resumo(reg))
      if (config.momento === 1) {
        const [c = 0, l = 0] = config.bloco ?? []
        const camada = confere(lacunas, reg, 0, ['vista-cima', 'realce'])
        const bloco = confere(lacunas, reg, 1, [
          'etapa-2',
          reg[1] === c * l ? 'vista-frente2' : 'vista-camadas',
        ])
        if (camada.tipo === 'falta')
          jogo = xnotYet('Quantos cubinhos tem uma camada? Use as vistas.', resumo(reg), [
            'etapa-1',
          ])
        else if (camada.tipo === 'errado') jogo = camada.avaliacao
        else if (bloco.tipo === 'falta')
          jogo = xnotYet(solution.proximos?.[0] ?? 'Quantas camadas há?', resumo(reg), ['etapa-2'])
        else if (bloco.tipo === 'errado') jogo = bloco.avaliacao
      } else {
        const tabuleiro = config.tabuleiro ?? [2, 2]
        const pecas = `${play.pecas.length} dominós. ${resumo(reg)}`
        const conta = confere(lacunas, reg, 0, ['etapa-2', 'pisca'])
        if (!montarCoberto(tabuleiro, play.pecas))
          jogo = xnotYet(
            'Cubra o tabuleiro com dominós. Toque numa casa para pôr uma peça.',
            pecas,
            ['etapa-1'],
          )
        else if (conta.tipo === 'falta')
          jogo = xnotYet('Tudo coberto, sem buraco! Quantos dominós você usou?', pecas, ['etapa-2'])
        else if (conta.tipo === 'errado') jogo = conta.avaliacao
      }
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // O número no registro (o ✓) decide; as vistas e os dominós a tela guia.
    decides: (_config, before, after) => decideRegistro(before, after),
  },
)

// ── C07 · A roda que gira ────────────────────────────────────────────────────────────────────

/**
 * A roda com a seta, que gira um quarto de volta (horário) por passo, até `alvo` passos (a tela
 * não deixa passar; “+1 volta” anda 4 de uma vez). Momento 1: “12 passos = ☐ voltas + ☐ quartos”
 * e, depois, “para onde a seta aponta?” (`direcao`: 0 cima, 1 direita, 2 baixo, 3 esquerda; a
 * errada treme: `seta-<i>`). Momento 2: só “quartos desde o início = ☐”.
 */
export const GIROS_DIRECOES = ['cima', 'a direita', 'baixo', 'a esquerda'] as const
const girosConfig = z
  .strictObject({
    mechanic: z.literal('aula_con_giros'),
    momento,
    /** Quantos passos (quartos de volta) a roda dá. */
    alvo: xint(4, 40),
    registro: algarismos,
    card: card.optional(),
    ...KIT_CONFIG,
  })
  .readonly()
const girosPlay = z
  .strictObject({
    mechanic: z.literal('aula_con_giros'),
    /** Os passos já dados (quartos de volta). */
    passos: xint(0, 40),
    registro: kregistro,
    /** Momento 1: para onde a seta aponta, ou ainda nada. */
    direcao: xint(0, 3).nullable(),
    ...KIT_JOGADA,
  })
  .readonly()
const girosSolution = z
  .strictObject({
    mechanic: z.literal('aula_con_giros'),
    lacunas: kregistroSolucao,
    proximos,
    /** Momento 1: para onde a seta aponta no fim. */
    direcao: xint(0, 3).optional(),
    explanation: xexplanation,
    card: cardSolution.optional(),
    ...KIT_SOLUCAO,
  })
  .readonly()
type GirosConfig = z.infer<typeof girosConfig>

/** O porquê da seta errada: quantos quartos a mais ela seria. */
export function girosFalaSeta(escolha: number, certa: number): string {
  const a = (escolha - certa + 4) % 4
  const quanto = a === 1 ? 'seria 1 quarto' : `seriam ${a} quartos`
  return `Para ${GIROS_DIRECOES[escolha] ?? ''} ${quanto} a mais. Sobraram ${certa}.`
}
const girosCertos = (config: GirosConfig) =>
  config.momento === 1 ? [Math.floor(config.alvo / 4), config.alvo % 4] : [config.alvo % 4]

const giros = defineExplorador(
  { config: girosConfig, play: girosPlay, solution: girosSolution },
  {
    label: 'Construtor · Aula 7 · A roda que gira',
    guide: {
      skill: 'Girar de quarto em quarto: tirar as voltas inteiras e ver o que sobra',
      home: 'Ponham uma seta de papel num prato e girem de quarto em quarto. Depois de 4 quartos, a seta volta ao começo. E depois de 10 quartos, para onde ela aponta?',
    },
    configIssue(config) {
      if (config.card) return [['card'], 'A experiência da aula não tem cartão.']
      const quantas = config.momento === 1 ? 2 : 1
      if (config.registro.length !== quantas)
        return [
          ['registro'],
          config.momento === 1
            ? 'O momento 1 tem duas lacunas: as voltas e os quartos.'
            : 'O momento 2 tem uma lacuna: os quartos desde o início.',
        ]
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      const lacunas = lacunasIssue(config.registro, solution.lacunas, girosCertos(config))
      if (lacunas) return lacunas
      if (config.momento === 1) {
        if (solution.direcao !== config.alvo % 4) return 'A seta aponta para o que sobra.'
        if ((solution.proximos?.length ?? 0) < 2) return 'Faltam as falas dos quartos e da seta.'
      } else if (solution.direcao !== undefined) return 'O momento 2 não pergunta a seta.'
      return null
    },
    initialPlay: (config) => ({
      mechanic: 'aula_con_giros',
      passos: 0,
      registro: [],
      direcao: null,
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play) ?? registroIssue(play.registro, config.registro)
      if (kit) return kit
      if (play.passos > config.alvo) return 'Passou dos passos.'
      if (preenchidas(play.registro) && play.passos < config.alvo) return 'Primeiro gire a roda.'
      if (play.direcao !== null) {
        if (config.momento === 2) return 'O momento 2 não pergunta a seta.'
        if (preenchidas(play.registro) < config.registro.length) return 'Primeiro o registro.'
      }
      return null
    },
    answered: (_config, play) => preenchidas(play.registro) > 0 || play.direcao !== null,
    evaluate(config, solution, play) {
      const reg = play.registro
      const lacunas = solution.lacunas
      const texto = `${play.passos} de ${config.alvo} passos. ${resumo(reg)}`
      let jogo: FaiscaGameEvaluation = xok(solution.explanation, texto)
      const primeira = confere(lacunas, reg, 0, ['etapa-2'])
      if (play.passos < config.alvo)
        jogo = xnotYet(
          `Dê ${config.alvo} passos com o botão +1 quarto.`,
          texto,
          play.passos < 4 ? ['etapa-1'] : ['etapa-2'],
        )
      else if (primeira.tipo === 'falta')
        jogo = xnotYet(
          config.momento === 1
            ? `${config.alvo} passos! Complete o registro: quantas voltas inteiras?`
            : `${config.alvo} passos! Quantos quartos desde o início? Use o teclado.`,
          texto,
          ['etapa-2'],
        )
      else if (primeira.tipo === 'errado') jogo = primeira.avaliacao
      else if (config.momento === 1) {
        const quartos = confere(lacunas, reg, 1, ['etapa-3'])
        const certa = solution.direcao ?? 0
        if (quartos.tipo === 'falta')
          jogo = xnotYet(solution.proximos?.[0] ?? 'E os quartos que sobram?', texto, ['etapa-3'])
        else if (quartos.tipo === 'errado') jogo = quartos.avaliacao
        else if (play.direcao === null)
          jogo = xnotYet(solution.proximos?.[1] ?? 'Para onde a seta aponta?', texto, [
            'etapa-3',
            'setas',
          ])
        else if (play.direcao !== certa)
          jogo = xnotYet(girosFalaSeta(play.direcao, certa), `${texto} Seta ${play.direcao}.`, [
            'etapa-3',
            'setas',
            `seta-${play.direcao}`,
          ])
      }
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // O número no registro e a seta decidem; girar a roda a tela guia.
    decides: (_config, before, after) =>
      decideRegistro(before, after) || (after.direcao !== null && after.direcao !== before.direcao),
  },
)

// ── C08 · Tirar um pedaço ────────────────────────────────────────────────────────────────────

/**
 * O retângulo de `colunas` × `linhas` em malha, com o `pedaco` num canto. Tirar o pedaço = arrastar
 * para fora, tocar nele ou tocar na bandeja “fora” (`tirou`); fica o buraco tracejado. As lacunas
 * do registro são as `contas`, na ordem: `total` (a área toda, antes de tirar) e `sobra` (o que
 * sobra, depois de tirar; sempre a última).
 *
 * As marcas do porquê: `linhas` (o número de cada linha), `buraco` (o buraco pisca: era antes de
 * tirar, tirar diminui), `contorno` (a borda fica vermelha: contou o contorno). `diminui` (solução)
 * é a fala de qualquer sobra maior que a área toda.
 *
 * O contorno do Inventor (I12, “Área e contorno”): com `contorno: true` (desligado por padrão: o
 * Construtor não o usa), a borda da figura fica pintada e um contador mostra o contorno, antes e
 * depois de tirar o pedaço (`areaContorno`; tirar um canto não muda o contorno, a borda só muda de
 * lugar). Não é uma lacuna: a criança não digita o contorno, só o vê; o registro continua o mesmo.
 * O número do contorno digitado como área acende a borda (`contorno`), como no Construtor.
 *
 * O contorno medido do Realizador (R17, “Contorno e área”): com `mede: 'contorno'` (desligado por
 * padrão; pede `contorno: true` e o pedaço num canto), as lacunas perguntam o contorno, não a área:
 * `total` é o contorno do retângulo (“6 + 4 + 6 + 4 = ☐☐”) e `sobra`, o contorno depois de tirar
 * o canto (“sem o canto = ☐☐”; a borda só dobra para dentro, o número fica). O contador mostra
 * “?” até a lacuna do momento estar certa. O erro acende a borda (`contorno`) ou, depois de
 * tirar, a borda nova (`borda-nova`); a área que sobra digitada como contorno acende a borda.
 */
export const AREA_CONTAS = ['total', 'sobra'] as const
export type AreaConta = (typeof AREA_CONTAS)[number]
const areaConfig = z
  .strictObject({
    mechanic: z.literal('aula_con_area'),
    momento,
    colunas: xint(2, 10),
    linhas: xint(2, 10),
    /** O pedaço que sai: o quadradinho de cima à esquerda (x, y), a largura e a altura. */
    pedaco: z
      .strictObject({ x: xint(0, 9), y: xint(0, 9), w: xint(1, 9), h: xint(1, 9) })
      .readonly(),
    /** O que cada lacuna do registro pergunta, na ordem (a `sobra` fecha). */
    contas: z.array(z.enum(AREA_CONTAS)).min(1).max(4).refine(xunique).readonly(),
    registro: algarismos,
    /** Inventor: a borda pintada e o contador do contorno (desligado por padrão). */
    contorno: z.literal(true).optional(),
    /** Realizador: as lacunas medem o contorno, não a área (desligado por padrão). */
    mede: z.literal('contorno').optional(),
    card: card.optional(),
    ...KIT_CONFIG,
  })
  .readonly()
const areaPlay = z
  .strictObject({
    mechanic: z.literal('aula_con_area'),
    /** Tirou o pedaço do retângulo. */
    tirou: z.boolean(),
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
const areaSolution = z
  .strictObject({
    mechanic: z.literal('aula_con_area'),
    lacunas: kregistroSolucao,
    proximos,
    /** A fala de uma sobra maior que a área toda (“Tirar diminui.”). */
    diminui: xshortText.optional(),
    explanation: xexplanation,
    card: cardSolution.optional(),
    ...KIT_SOLUCAO,
  })
  .readonly()
type AreaConfig = z.infer<typeof areaConfig>

/** As lacunas do registro, na ordem. */
export const areaContas = (config: Pick<AreaConfig, 'contas'>): readonly AreaConta[] =>
  config.contas
/** A área do retângulo todo, a do pedaço, a que sobra e o contorno do retângulo. */
export function areaMedidas(config: Pick<AreaConfig, 'colunas' | 'linhas' | 'pedaco'>) {
  const total = config.colunas * config.linhas
  const pedaco = config.pedaco.w * config.pedaco.h
  return { total, pedaco, sobra: total - pedaco, contorno: 2 * (config.colunas + config.linhas) }
}
/** O quadradinho (coluna, linha) é do pedaço. */
const noPedaco = (pedaco: AreaConfig['pedaco'], c: number, l: number) =>
  c >= pedaco.x && c < pedaco.x + pedaco.w && l >= pedaco.y && l < pedaco.y + pedaco.h
/**
 * Os lados de quadradinho da borda da figura, cada um de (x1, y1) a (x2, y2) em quadradinhos: o
 * retângulo todo ou, depois de tirar, o que sobra (a borda contorna o buraco). Quantos são = o
 * contorno; a tela os desenha.
 */
export function areaBorda(
  config: Pick<AreaConfig, 'colunas' | 'linhas' | 'pedaco'>,
  tirou: boolean,
): readonly (readonly [number, number, number, number])[] {
  const dentro = (c: number, l: number) =>
    c >= 0 &&
    l >= 0 &&
    c < config.colunas &&
    l < config.linhas &&
    !(tirou && noPedaco(config.pedaco, c, l))
  const lados: (readonly [number, number, number, number])[] = []
  for (let l = 0; l < config.linhas; l++)
    for (let c = 0; c < config.colunas; c++) {
      if (!dentro(c, l)) continue
      if (!dentro(c, l - 1)) lados.push([c, l, c + 1, l])
      if (!dentro(c, l + 1)) lados.push([c, l + 1, c + 1, l + 1])
      if (!dentro(c - 1, l)) lados.push([c, l, c, l + 1])
      if (!dentro(c + 1, l)) lados.push([c + 1, l, c + 1, l + 1])
    }
  return lados
}
/** O contorno da figura, antes ou depois de tirar o pedaço (o do Inventor, `contorno: true`). */
export const areaContorno = (
  config: Pick<AreaConfig, 'colunas' | 'linhas' | 'pedaco'>,
  tirou: boolean,
) => areaBorda(config, tirou).length
/** A fala de quando o pedaço sai e falta o que sobra (com o contorno, ela o mostra). */
export function areaFalaTirou(config: AreaConfig): string {
  if (config.mede === 'contorno')
    return 'O canto saiu: a área diminuiu. Siga a borda nova: quanto mede o contorno agora?'
  const { total, pedaco, contorno } = areaMedidas(config)
  if (!config.contorno || !areaContas(config).includes('total'))
    return 'O pedaço saiu. Quantos quadradinhos sobram?'
  const depois = areaContorno(config, true)
  return `O pedaço saiu. Olhe o contorno: ${depois === contorno ? 'ainda' : 'agora'} ${depois}. E a área: ${total} − ${pedaco} dá quanto?`
}
/** A fala de quando a criança tenta tirar o pedaço antes do registro de antes de tirar. */
export function areaFalaAntes(config: Pick<AreaConfig, 'colunas' | 'linhas' | 'mede'>): string {
  const { colunas: c, linhas: l } = config
  return config.mede === 'contorno'
    ? `Primeiro o contorno: complete ${c} + ${l} + ${c} + ${l} no registro.`
    : `Primeiro a área toda: complete ${l} × ${c} no registro.`
}
/** O número certo de cada conta (a área ou, com `mede: 'contorno'`, o contorno). */
function areaCerto(config: AreaConfig, conta: AreaConta): number {
  if (config.mede === 'contorno') return areaContorno(config, conta === 'sobra')
  const medidas = areaMedidas(config)
  return conta === 'total' ? medidas.total : medidas.sobra
}
/** O passo do plano (1 a 3) de cada conta: a área toda, (tirar o pedaço,) o que sobra. */
const AREA_ETAPA: Readonly<Record<AreaConta, number>> = { total: 1, sobra: 3 }
/** O que acende no material quando o número da conta está errado. */
function areaMarca(config: AreaConfig, conta: AreaConta, valor: number | null | undefined) {
  if (config.mede === 'contorno')
    return conta === 'total' || valor === areaMedidas(config).sobra ? 'contorno' : 'borda-nova'
  if (conta === 'total' || valor == null) return 'linhas'
  const { total, contorno } = areaMedidas(config)
  if (valor === contorno || (config.contorno && valor === areaContorno(config, true)))
    return 'contorno'
  if (valor >= total) return 'buraco'
  return areaContas(config).includes('total') ? 'buraco' : 'linhas'
}

const area = defineExplorador(
  { config: areaConfig, play: areaPlay, solution: areaSolution },
  {
    label: 'Construtor · Aula 8 · Tirar um pedaço',
    guide: {
      skill: 'Área de uma figura: a área toda menos o pedaço que saiu (e não o contorno)',
      home: 'Num papel quadriculado, desenhem um retângulo de 5 por 7 e pintem um pedaço de 3 por 2 num canto. Quantos quadradinhos tem o retângulo? E sem o pedaço?',
    },
    configIssue(config) {
      if (config.card) return [['card'], 'A experiência da aula não tem cartão.']
      const contas = areaContas(config)
      if (config.registro.length !== contas.length)
        return [['registro'], 'Uma lacuna para cada conta.']
      if (contas.at(-1) !== 'sobra') return [['contas'], 'O registro fecha com o que sobra.']
      const { x, y, w, h } = config.pedaco
      if (x + w > config.colunas || y + h > config.linhas)
        return [['pedaco'], 'O pedaço fica dentro do retângulo.']
      if (w * h >= config.colunas * config.linhas)
        return [['pedaco'], 'O pedaço é menor que o retângulo.']
      if (config.mede === 'contorno') {
        if (!config.contorno) return [['mede'], 'Medir o contorno pede o contador do contorno.']
        if ((x !== 0 && x + w !== config.colunas) || (y !== 0 && y + h !== config.linhas))
          return [['pedaco'], 'Para medir o contorno, o pedaço sai de um canto.']
      }
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      const contas = areaContas(config)
      const certos = contas.map((conta) => areaCerto(config, conta))
      const lacunas = lacunasIssue(config.registro, solution.lacunas, certos)
      if (lacunas) return lacunas
      const tirar = contas.indexOf('sobra')
      if (tirar > 0 && !solution.proximos?.[tirar - 1])
        return 'Falta a fala que pede para tirar o pedaço.'
      if (config.mede === 'contorno' && solution.diminui)
        return 'Medindo o contorno, tirar não diminui: sem a fala `diminui`.'
      return null
    },
    initialPlay: (config) => ({
      mechanic: 'aula_con_area',
      tirou: false,
      registro: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play) ?? registroIssue(play.registro, config.registro)
      if (kit) return kit
      const contas = areaContas(config)
      const tirar = contas.indexOf('sobra')
      if (play.tirou && contas.slice(0, tirar).some((_, i) => play.registro[i] == null))
        return config.mede === 'contorno' ? 'Primeiro o contorno.' : 'Primeiro a área toda.'
      if (!play.tirou && play.registro.slice(tirar).some((valor) => valor != null))
        return 'Primeiro tire o pedaço.'
      return null
    },
    answered: (_config, play) => play.tirou || preenchidas(play.registro) > 0,
    evaluate(config, solution, play) {
      const reg = play.registro
      const texto = `${play.tirou ? 'Tirou o pedaço. ' : ''}${resumo(reg)}`
      const { total } = areaMedidas(config)
      let jogo: FaiscaGameEvaluation = xok(solution.explanation, texto)
      for (const [i, conta] of areaContas(config).entries()) {
        const etapa = `etapa-${AREA_ETAPA[conta]}`
        if (conta === 'sobra' && !play.tirou) {
          jogo = xnotYet(
            (i > 0 ? solution.proximos?.[i - 1] : undefined) ??
              'Tire o pedaço: arraste para fora ou toque nele.',
            texto,
            ['etapa-2'],
          )
          break
        }
        const valor = reg[i] ?? null
        const comFala = solution.lacunas[i]?.erros?.some((erro) => erro.valor === valor)
        if (
          conta === 'sobra' &&
          solution.diminui &&
          config.mede !== 'contorno' &&
          valor !== null &&
          valor > total &&
          !comFala
        ) {
          jogo = xnotYet(solution.diminui, `Lacuna ${i + 1}: ${valor}.`, [
            'lacuna',
            `lacuna-${i}`,
            etapa,
            'buraco',
          ])
          break
        }
        const conferida = confere(solution.lacunas, reg, i, [
          etapa,
          areaMarca(config, conta, valor),
        ])
        if (conferida.tipo === 'falta') {
          jogo = xnotYet(
            conta !== 'total'
              ? areaFalaTirou(config)
              : config.mede === 'contorno'
                ? `Quanto mede o contorno do retângulo de ${config.colunas} por ${config.linhas}? Complete o registro.`
                : `Quantos quadradinhos tem o retângulo todo, de ${config.linhas} por ${config.colunas}?`,
            texto,
            [etapa],
          )
          break
        }
        if (conferida.tipo === 'errado') {
          jogo = conferida.avaliacao
          break
        }
      }
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // O número no registro decide; tirar o pedaço a tela guia (e fala).
    decides: (_config, before, after) => decideRegistro(before, after),
  },
)

// ── C09 · A tabela dos pares ─────────────────────────────────────────────────────────────────

/**
 * A tabela: uma linha por símbolo, uma coluna por moldura, e a casa `proibido` com o X e o
 * cadeado. Tocar numa casa faz o par; tocar no símbolo testa cada moldura (a linha toda, pulando
 * o proibido); a tela recusa o repetido e o proibido. Com a tabela pronta, as lacunas das
 * `contas`: `todos` (os pares da tabela toda, até o proibido) e `podem` (sem o proibido; a última).
 * As casas da jogada são `linha × molduras + coluna`.
 *
 * As marcas do porquê: `contas-todas` (quantas casas cada linha tem), `contas` (quantos pares
 * cada linha pode), `proibido` (o X pisca).
 *
 * Opções do Realizador, desligadas por padrão (os outros cursos não mudam): a 6ª moldura
 * (`pentagono`, R18), o 5º símbolo (`raio`, R30) e a tabela sem par proibido (`proibido: null`,
 * R30): todo par vale, o registro é só “5 × 3 = ☐☐” (`contas: ['todos']`, o passo 2 do plano) e
 * as falas dizem “Aqui todo par vale” e “5 linhas de 3”.
 */
export const TABELA_SIMBOLOS = ['estrela', 'lua', 'coracao', 'gota', 'raio'] as const
export const TABELA_MOLDURAS = [
  'circulo',
  'quadrado',
  'triangulo',
  'losango',
  'hexagono',
  'pentagono',
] as const
export const TABELA_CONTAS = ['todos', 'podem'] as const
export type TabelaConta = (typeof TABELA_CONTAS)[number]
const tabelaConfig = z
  .strictObject({
    mechanic: z.literal('aula_con_tabela'),
    momento,
    simbolos: z.array(z.enum(TABELA_SIMBOLOS)).min(2).max(5).refine(xunique).readonly(),
    molduras: z.array(z.enum(TABELA_MOLDURAS)).min(2).max(6).refine(xunique).readonly(),
    /** O par proibido (linha, coluna); `null`: todo par vale (Realizador R30). */
    proibido: z
      .tuple([xint(0, 4), xint(0, 5)])
      .readonly()
      .nullable(),
    /** O que cada lacuna do registro pergunta, na ordem (`podem` fecha). */
    contas: z.array(z.enum(TABELA_CONTAS)).min(1).max(2).refine(xunique).readonly(),
    registro: algarismos,
    card: card.optional(),
    ...KIT_CONFIG,
  })
  .readonly()
const tabelaPlay = z
  .strictObject({
    mechanic: z.literal('aula_con_tabela'),
    /**
     * As casas feitas, na ordem (`linha × molduras + coluna`). Até a tabela maior que a config
     * aceita, 5 × 6 (o Visionário 12 usa a 5 × 5; antes o teto era 20 casas e a 5 × 5 não jogava).
     */
    casas: z.array(xint(0, 29)).max(30).refine(xunique).readonly(),
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
const tabelaSolution = z
  .strictObject({
    mechanic: z.literal('aula_con_tabela'),
    lacunas: kregistroSolucao,
    proximos,
    explanation: xexplanation,
    card: cardSolution.optional(),
    ...KIT_SOLUCAO,
  })
  .readonly()
type TabelaConfig = z.infer<typeof tabelaConfig>

/** A casa da tabela na jogada. */
export const tabelaCasa = (
  config: Readonly<{ molduras: readonly unknown[] }>,
  linha: number,
  coluna: number,
) => linha * config.molduras.length + coluna
/** As contas da tabela: as casas todas e os pares permitidos. */
export function tabelaContas(config: Pick<TabelaConfig, 'simbolos' | 'molduras' | 'proibido'>) {
  const todas = config.simbolos.length * config.molduras.length
  return { todas, permitidos: todas - (config.proibido ? 1 : 0) }
}
/** A fala do começo (a tabela vazia): sem proibido, “Aqui todo par vale.” */
export const tabelaFalaComeco = (config: Pick<TabelaConfig, 'proibido'>) =>
  config.proibido
    ? 'Toque num símbolo para testar cada moldura. A casa do cadeado é proibida.'
    : 'Toque num símbolo para testar cada moldura. Aqui todo par vale.'
/** A fala da tabela cheia, que abre o registro. */
export function tabelaFalaPronta(
  config: Pick<TabelaConfig, 'simbolos' | 'molduras' | 'proibido' | 'contas'>,
) {
  // Sem a conta pronta (“5 linhas de 3… 5 × 3 é igual a quanto?”): o registro já a mostra.
  if (!config.proibido) return 'Tabela pronta. Complete o registro: quantos pares ao todo?'
  return config.contas[0] === 'todos'
    ? 'Tabela pronta. Registro: quantos pares há ao todo, contando o proibido?'
    : 'Tabela pronta. Quantos pares podem ser feitos?'
}
/** O passo do plano (1 a 3): todos os pares, tirar o proibido, contar. */
const TABELA_ETAPA: Readonly<Record<TabelaConta, number>> = { todos: 1, podem: 2 }
/** Sem proibido, a conta de todos é o passo 2 do plano (“5 × 3”). */
const tabelaEtapa = (config: TabelaConfig, conta: TabelaConta) =>
  config.proibido ? TABELA_ETAPA[conta] : 2
function tabelaMarca(config: TabelaConfig, conta: TabelaConta, valor: number | null | undefined) {
  if (conta === 'todos') return ['contas-todas']
  const { todas, permitidos } = tabelaContas(config)
  if (valor === todas) return ['proibido']
  // Com o registro de todos os pares, “10 − 1” tirou um a mais: o proibido pisca. Sem ele, a
  // tabela mostra quantos pares cada linha pode.
  if (!config.contas.includes('todos')) return ['contas']
  return valor === permitidos - 1 ? ['proibido'] : []
}

const tabela = defineExplorador(
  { config: tabelaConfig, play: tabelaPlay, solution: tabelaSolution },
  {
    label: 'Construtor · Aula 9 · A tabela dos pares',
    guide: {
      skill: 'Contar pelo complementar: todos os pares da tabela menos o proibido',
      home: 'Com 3 camisetas e 4 bermudas, quantas roupas dá para montar? E se uma camiseta não combina com uma bermuda? Contem todas e tirem a proibida.',
    },
    configIssue(config) {
      if (config.card) return [['card'], 'A experiência da aula não tem cartão.']
      if (config.registro.length !== config.contas.length)
        return [['registro'], 'Uma lacuna para cada conta.']
      if (!config.proibido)
        return config.contas.length === 1 && config.contas[0] === 'todos'
          ? null
          : [['contas'], 'Sem par proibido, o registro conta todos os pares.']
      const [i, j] = config.proibido
      if (i >= config.simbolos.length || j >= config.molduras.length)
        return [['proibido'], 'O par proibido fica dentro da tabela.']
      if (config.contas.at(-1) !== 'podem')
        return [['contas'], 'O registro fecha com os que podem.']
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      const { todas, permitidos } = tabelaContas(config)
      const certos = config.contas.map((conta) => (conta === 'todos' ? todas : permitidos))
      const lacunas = lacunasIssue(config.registro, solution.lacunas, certos)
      if (lacunas) return lacunas
      if (config.contas.length > 1 && !solution.proximos?.[0])
        return 'Falta a fala do passo seguinte.'
      return null
    },
    initialPlay: (config) => ({
      mechanic: 'aula_con_tabela',
      casas: [],
      registro: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play) ?? registroIssue(play.registro, config.registro)
      if (kit) return kit
      const { todas, permitidos } = tabelaContas(config)
      if (play.casas.some((casa) => casa >= todas)) return 'Casa desconhecida.'
      if (config.proibido) {
        const [i, j] = config.proibido
        if (play.casas.includes(tabelaCasa(config, i, j))) return 'Esse par é proibido.'
      }
      if (preenchidas(play.registro) && play.casas.length < permitidos)
        return 'Primeiro encha a tabela.'
      return null
    },
    answered: (_config, play) => preenchidas(play.registro) > 0,
    evaluate(config, solution, play) {
      const reg = play.registro
      const { permitidos } = tabelaContas(config)
      const texto = `${play.casas.length} de ${permitidos} pares. ${resumo(reg)}`
      let jogo: FaiscaGameEvaluation = xok(solution.explanation, texto)
      if (play.casas.length < permitidos)
        jogo = xnotYet(tabelaFalaComeco(config), texto, ['etapa-1'])
      else
        for (const [i, conta] of config.contas.entries()) {
          const etapa = `etapa-${tabelaEtapa(config, conta)}`
          const conferida = confere(solution.lacunas, reg, i, [
            etapa,
            ...tabelaMarca(config, conta, reg[i]),
          ])
          if (conferida.tipo === 'falta') {
            const fala =
              i > 0 ? (solution.proximos?.[i - 1] ?? 'E agora?') : tabelaFalaPronta(config)
            jogo = xnotYet(fala, texto, [etapa])
            break
          }
          if (conferida.tipo === 'errado') {
            jogo = conferida.avaliacao
            break
          }
        }
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // O número no registro decide; encher a tabela a tela guia.
    decides: (_config, before, after) => decideRegistro(before, after),
  },
)

// ── C10 · O mapa dos caminhos ────────────────────────────────────────────────────────────────

/**
 * A malha de pontos (x para a direita, y para cima) da partida (0, 0) até a estrela (`direita`,
 * `cima`). Com `caminho` (momento 1), primeiro a criança desenha UM caminho tocando pontos
 * vizinhos (só → e ↑; a tela recusa o resto, como no E10). Depois, o mapa de somas: a linha de
 * baixo e a coluna da esquerda já têm 1; os pontos `dados` já vêm somados; os de `toque` somam
 * sozinhos quando tocados (a tela mostra a soma); os `pontos` a criança digita (a última lacuna é a
 * estrela). Cada ponto = a entrada de baixo + a da esquerda.
 *
 * A soma errada devolve as marcas `lacuna`, `lacuna-<i>` (o ponto `pontos[i]`) e `entradas` (as
 * duas entradas dele piscam).
 */
const ponto = z.tuple([xint(0, 6), xint(0, 3)]).readonly()
const listaDePontos = (max: number) => z.array(ponto).max(max).readonly()
const caminhosConfig = z
  .strictObject({
    mechanic: z.literal('aula_con_caminhos'),
    momento,
    /** Quantos passos para a direita até a estrela. */
    direita: xint(2, 6),
    /** Quantos passos para cima até a estrela. */
    cima: xint(1, 3),
    /** Momento 1: primeiro um caminho, depois o mapa. */
    caminho: z.literal(true).optional(),
    /** Os pontos que já vêm somados (fora das bordas). */
    dados: listaDePontos(12),
    /** Os pontos que somam sozinhos com um toque. */
    toque: listaDePontos(12),
    /** Os pontos que a criança digita (uma lacuna cada; a estrela é a última). */
    pontos: z.array(ponto).min(1).max(8).readonly(),
    registro: algarismos,
    card: card.optional(),
    ...KIT_CONFIG,
  })
  .readonly()
const caminhosPlay = z
  .strictObject({
    mechanic: z.literal('aula_con_caminhos'),
    /** Momento 1: o caminho desenhado (`R` direita, `U` cima). */
    caminho: z.string().regex(/^[RU]{0,9}$/),
    /** Os pontos de `toque` já somados (índices), na ordem. */
    tocados: z.array(xint(0, 11)).max(12).refine(xunique).readonly(),
    /** O número digitado em cada um dos `pontos`. */
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
const caminhosSolution = z
  .strictObject({
    mechanic: z.literal('aula_con_caminhos'),
    lacunas: kregistroSolucao,
    explanation: xexplanation,
    card: cardSolution.optional(),
    ...KIT_SOLUCAO,
  })
  .readonly()
type CaminhosConfig = z.infer<typeof caminhosConfig>
export type CaminhosPonto = readonly [number, number]

/** Quantos caminhos (só → e ↑) chegam ao ponto (x, y): a soma das entradas, desde o 1. */
export function caminhosSoma(x: number, y: number): number {
  let total = 1
  for (let k = 1; k <= y; k++) total = (total * (x + k)) / k
  return Math.round(total)
}
/** As entradas do ponto: a de baixo e a da esquerda. */
export const caminhosEntradas = (p: CaminhosPonto): readonly [CaminhosPonto, CaminhosPonto] => [
  [p[0], p[1] - 1],
  [p[0] - 1, p[1]],
]
export const caminhosIgual = (a: CaminhosPonto, b: CaminhosPonto) => a[0] === b[0] && a[1] === b[1]
/** Quantos passos de cada tipo o caminho tem. */
export function caminhosConta(caminho: string) {
  const direita = [...caminho].filter((passo) => passo === 'R').length
  return { direita, cima: caminho.length - direita }
}
/** O caminho chegou à estrela. */
export const caminhosChegou = (config: Pick<CaminhosConfig, 'direita' | 'cima'>, caminho: string) =>
  caminho.length === config.direita + config.cima &&
  caminhosConta(caminho).direita === config.direita
/** O ponto já tem número: borda, dado, tocado ou digitado (os digitados contam só se `conta`). */
export function caminhosTemNumero(
  config: Pick<CaminhosConfig, 'dados' | 'toque' | 'pontos'>,
  tocados: readonly number[],
  registro: Registro,
  p: CaminhosPonto,
  conta: (k: number) => boolean = (k) => registro[k] != null,
): boolean {
  if (p[0] < 0 || p[1] < 0) return false
  if (p[0] === 0 || p[1] === 0) return true
  if (config.dados.some((q) => caminhosIgual(q, p))) return true
  const t = config.toque.findIndex((q) => caminhosIgual(q, p))
  if (t >= 0) return tocados.includes(t)
  const k = config.pontos.findIndex((q) => caminhosIgual(q, p))
  return k >= 0 && conta(k)
}

const caminhos = defineExplorador(
  { config: caminhosConfig, play: caminhosPlay, solution: caminhosSolution },
  {
    label: 'Construtor · Aula 10 · O mapa dos caminhos',
    guide: {
      skill: 'Contar caminhos curtos somando as entradas de cada ponto (o mapa de somas)',
      home: 'Desenhem uma malha de 4 por 3 pontos. Ponham 1 na linha de baixo e na coluna da esquerda; em cada outro ponto, somem o número de baixo com o da esquerda. Quantos caminhos chegam ao canto?',
    },
    configIssue(config) {
      if (config.card) return [['card'], 'A experiência da aula não tem cartão.']
      const fora = (p: CaminhosPonto) =>
        p[0] < 1 || p[1] < 1 || p[0] > config.direita || p[1] > config.cima
      const todos = [...config.dados, ...config.toque, ...config.pontos]
      if (todos.some(fora)) return [['pontos'], 'Os pontos ficam dentro da malha, fora das bordas.']
      if (!xunique(todos)) return [['pontos'], 'Cada ponto entra uma vez só.']
      if (todos.length !== config.direita * config.cima)
        return [['pontos'], 'Todos os pontos de dentro têm número: dado, por toque ou digitado.']
      const ultimo = config.pontos.at(-1)
      if (!ultimo || !caminhosIgual(ultimo, [config.direita, config.cima]))
        return [['pontos'], 'A estrela é a última lacuna.']
      if (config.registro.length !== config.pontos.length)
        return [['registro'], 'Uma lacuna para cada ponto digitado.']
      if (config.momento === 1 && !config.caminho)
        return [['caminho'], 'O momento 1 começa com um caminho.']
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      const certos = config.pontos.map(([x, y]) => caminhosSoma(x, y))
      return lacunasIssue(config.registro, solution.lacunas, certos)
    },
    initialPlay: (config) => ({
      mechanic: 'aula_con_caminhos',
      caminho: '',
      tocados: [],
      registro: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play) ?? registroIssue(play.registro, config.registro)
      if (kit) return kit
      const conta = caminhosConta(play.caminho)
      if (!config.caminho && play.caminho) return 'Este momento não desenha caminho.'
      if (conta.direita > config.direita || conta.cima > config.cima)
        return 'O caminho sai da malha.'
      const somando = play.tocados.length > 0 || preenchidas(play.registro) > 0
      if (somando && config.caminho && !caminhosChegou(config, play.caminho))
        return 'Primeiro o caminho.'
      if (play.tocados.some((t) => t >= config.toque.length)) return 'Ponto desconhecido.'
      const tem = (p: CaminhosPonto) => caminhosTemNumero(config, play.tocados, play.registro, p)
      const semEntrada = (p: CaminhosPonto) => !caminhosEntradas(p).every(tem)
      if (play.tocados.some((t) => semEntrada(config.toque[t] ?? [0, 0])))
        return 'Falta número numa entrada.'
      if (config.pontos.some((p, k) => play.registro[k] != null && semEntrada(p)))
        return 'Falta número numa entrada.'
      return null
    },
    answered: (_config, play) => play.tocados.length > 0 || preenchidas(play.registro) > 0,
    evaluate(config, solution, play) {
      const reg = play.registro
      const texto = `Caminho ${play.caminho || '_'}; ${play.tocados.length} tocados. ${resumo(reg)}`
      const antes = config.caminho ? 1 : 0
      const estrela: CaminhosPonto = [config.direita, config.cima]
      let jogo: FaiscaGameEvaluation = xok(solution.explanation, texto)
      let errada: FaiscaGameEvaluation | null = null
      for (const [k, p] of config.pontos.entries()) {
        if (reg[k] == null) continue
        const etapa = `etapa-${antes + (caminhosIgual(p, estrela) ? 2 : 1)}`
        const conferida = confere(solution.lacunas, reg, k, ['entradas', etapa])
        if (conferida.tipo === 'errado') {
          errada = conferida.avaliacao
          break
        }
      }
      const faltam = [
        ...config.toque.filter((_, t) => !play.tocados.includes(t)),
        ...config.pontos.filter((_, k) => reg[k] == null),
      ]
      if (config.caminho && !caminhosChegou(config, play.caminho))
        jogo = xnotYet(
          'Primeiro um caminho: leve o lápis até a estrela. Só vale para a direita ou para cima.',
          texto,
          ['etapa-1'],
        )
      else if (errada) jogo = errada
      else if (faltam.length === 1 && caminhosIgual(faltam[0] ?? [0, 0], estrela))
        jogo = xnotYet('Isso! Agora a estrela.', texto, [`etapa-${antes + 2}`])
      else if (faltam.length)
        jogo = xnotYet(
          preenchidas(reg) || play.tocados.length
            ? 'Isso! Toque noutro ponto vazio.'
            : 'Quantos caminhos ao todo? Some as entradas. Toque num ponto vazio.',
          texto,
          [`etapa-${antes + 1}`],
        )
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // O número digitado num ponto decide; o caminho e os toques que somam, a tela guia.
    decides: (_config, before, after) => decideRegistro(before, after),
  },
)

export const K2_MECHANICS = [
  'aula_con_montar',
  'aula_con_giros',
  'aula_con_area',
  'aula_con_tabela',
  'aula_con_caminhos',
] as const
export const K2_CONFIGS = [
  montarConfig,
  girosConfig,
  areaConfig,
  tabelaConfig,
  caminhosConfig,
] as const
export const K2_PLAYS = [montarPlay, girosPlay, areaPlay, tabelaPlay, caminhosPlay] as const
export const K2_SOLUTIONS = [
  montarSolution,
  girosSolution,
  areaSolution,
  tabelaSolution,
  caminhosSolution,
] as const
export const K2_LOGICA = {
  aula_con_montar: montar,
  aula_con_giros: giros,
  aula_con_area: area,
  aula_con_tabela: tabela,
  aula_con_caminhos: caminhos,
} as const
