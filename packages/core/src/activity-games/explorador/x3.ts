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
  xunique,
} from './base'

/**
 * Explorador · experiências das AULAS do curso de matemática (7–8 anos), grupo 3: E10–E13 (os caminhos da malha, cobrir e contar a área, a figura que cresce, o pior caso nas caixas).
 * Não são jogos de biblioteca: cada aula tem a seção "Faça você" com dois momentos (1 · como no
 * vídeo, 2 · agora outro caso), e cada momento é uma configuração de uma destas mecânicas
 * (`aula_exp_*`, `momento: 1 | 2`). Mesmo registro do Explorador (`./index`), com algarismos.
 * Arquivo do agente deste grupo: só ele mexe aqui.
 *
 * As falas, os números e os porquês vêm dos protótipos `E10-Caminhos` … `E13-Caixas` (canvas de
 * 17/12/2026). Nenhum tem botão Conferir: o toque que decide já confere. Rodada com passos: quando
 * o passo atual está certo e falta o próximo, o avaliador devolve `not_yet` com a fala do próximo
 * passo e a marca `etapa-N`; a tela abre o passo seguinte (e a própria jogada o mantém aberto).
 * Errar devolve a fala do erro e as marcas do material (o que treme ou pisca); a tela tira a peça
 * errada no toque seguinte e mantém as certas.
 */

const momento = z.union([z.literal(1), z.literal(2)])

/** As experiências das aulas não têm cartão A–E. */
function semCartao(config: Readonly<{ card?: unknown }>): [string[], string] | null {
  return config.card ? [['card'], 'A experiência da aula não tem cartão.'] : null
}

/**
 * O que acende no material quando a carta errada é tocada (o porquê): os números do caminho, o
 * contorno, uma linha e uma coluna, o número de cada linha, o buraco do pedaço, os saltos.
 */
export const AULA_EXP_X3_MARCAS = [
  'numeros',
  'contorno',
  'linha',
  'linhas',
  'buraco',
  'saltos',
] as const
/** O porquê de cada carta errada (a fala do Zappy) e o que acende no material. */
const porques = z
  .array(
    z
      .strictObject({
        value: xint(0, 999),
        text: z.string().trim().min(1).max(300),
        marca: z.enum(AULA_EXP_X3_MARCAS).optional(),
      })
      .readonly(),
  )
  .max(6)
  .refine((items) => xunique(items.map((item) => item.value)))
  .readonly()
  .optional()
type Porques = z.infer<typeof porques>

const porqueDe = (whys: Porques, value: number) => whys?.find((item) => item.value === value)

/** Os porquês são das cartas erradas que existem. */
function whysIssue(
  cartas: readonly number[] | undefined,
  certo: number | undefined,
  whys: Porques,
): string | null {
  if (!whys?.length) return null
  if (!cartas || certo === undefined) return 'Sem cartas, sem porquês.'
  if (whys.some((item) => item.value === certo || !cartas.includes(item.value)))
    return 'Os porquês são das cartas erradas.'
  return null
}

/** A conferência de uma carta: o porquê da errada (com o que acende) ou `null` se acertou. */
function confereCarta(
  escolha: number,
  certo: number,
  whys: Porques,
  marcas: readonly string[],
  padrao: string,
) {
  if (escolha === certo) return null
  const why = porqueDe(whys, escolha)
  return xnotYet(why?.text ?? padrao, `Carta ${escolha}.`, [
    ...marcas,
    `carta-${escolha}`,
    ...(why?.marca ? [why.marca] : []),
  ])
}

const naLista = (cartas: readonly number[] | undefined, value: number | null) =>
  value === null || Boolean(cartas?.includes(value))
const mudou = (before: number | null, after: number | null) => after !== null && after !== before
const casaMarca = (x: number, y: number) => `casa-${x}-${y}`

// ── E10 · Os caminhos da malha ──────────────────────────────────────────────────────────────
/**
 * A malha de pontos com a partida embaixo à esquerda e a estrela `direita` pontos à direita e
 * `cima` pontos acima. A criança desenha um caminho tocando no próximo ponto vizinho (só para a
 * direita ou para cima; arrastar o lápis também anda). Cada caminho que chega à estrela vai para a
 * galeria (`feitos`); o repetido é recusado (`repetido`, `feito-N` treme). Momento 1: depois do
 * primeiro caminho, “quantos passos?” nas `cartas` (`etapa-2`); o acerto pede outro caminho, com
 * curvas (`etapa-3`). Momento 2: achar `meta` caminhos diferentes (todos).
 *
 * Os caminhos são textos de `R` (direita) e `U` (cima). O passo que volta ou que pula um ponto não
 * entra na jogada: a tela recusa na hora e o Zappy diz o porquê.
 */
const passosTexto = z.string().regex(/^[RU]{0,6}$/)
const caminhosConfig = z
  .strictObject({
    mechanic: z.literal('aula_exp_caminhos'),
    momento,
    /** Quantos passos para a direita até a estrela. */
    direita: xint(1, 3),
    /** Quantos passos para cima até a estrela. */
    cima: xint(1, 3),
    /** Quantos caminhos diferentes a criança guarda (momento 2: todos). */
    meta: xint(1, 20),
    /** Momento 1: as cartas de “quantos passos?”, depois do primeiro caminho. */
    cartas: xoptions.optional(),
    card: card.optional(),
  })
  .readonly()
const caminhosPlay = z
  .strictObject({
    mechanic: z.literal('aula_exp_caminhos'),
    /**
     * Os caminhos que chegaram à estrela, na ordem. O último pode repetir um anterior: o avaliador
     * recusa e a tela o tira no toque seguinte.
     */
    feitos: z.array(passosTexto).max(21).readonly(),
    /** O caminho que está sendo desenhado (ainda sem chegar à estrela). */
    atual: passosTexto,
    /** Momento 1: a carta de “quantos passos?”. */
    resposta: xint(0, 999).nullable(),
  })
  .readonly()
const caminhosSolution = z
  .strictObject({
    mechanic: z.literal('aula_exp_caminhos'),
    /** Momento 1: quantos passos tem cada caminho. */
    passos: xint(2, 6).optional(),
    whys: porques,
    /** Momento 1: a fala do acerto da carta, que pede outro caminho. */
    proximo: xshortText.optional(),
    /** A fala do caminho repetido. */
    repetido: xshortText,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type CaminhosConfig = z.infer<typeof caminhosConfig>

/** Quantos caminhos diferentes há (só para a direita e para cima): combinações. */
export function aulaExpCaminhosTotal(direita: number, cima: number): number {
  let total = 1
  for (let k = 1; k <= cima; k++) total = (total * (direita + k)) / k
  return Math.round(total)
}
/** Quantos passos de cada tipo o caminho tem. */
export function aulaExpCaminhosConta(caminho: string) {
  const direita = [...caminho].filter((passo) => passo === 'R').length
  return { direita, cima: caminho.length - direita }
}
/** O caminho chegou à estrela (com os passos certos de cada tipo). */
function caminhoCompleto(config: CaminhosConfig, caminho: string) {
  const conta = aulaExpCaminhosConta(caminho)
  return conta.direita === config.direita && conta.cima === config.cima
}
/** Os caminhos da galeria, sem o repetido (na ordem em que entraram). */
export function aulaExpCaminhosGaleria(feitos: readonly string[]): string[] {
  return [...new Set(feitos)]
}

const caminhos = defineExplorador(
  { config: caminhosConfig, play: caminhosPlay, solution: caminhosSolution },
  {
    label: 'Aula 10 · Os caminhos da malha',
    guide: {
      skill: 'Contar os passos de um caminho e achar todos os caminhos curtos',
      home: 'Num papel quadriculado, marquem a partida e uma estrela 2 casas para a direita e 2 para cima. Desenhem caminhos diferentes, só para a direita ou para cima, e contem os passos de cada um: sempre 4.',
    },
    configIssue(config) {
      const cartao = semCartao(config)
      if (cartao) return cartao
      const total = aulaExpCaminhosTotal(config.direita, config.cima)
      if (config.meta > total) return [['meta'], 'Não há tantos caminhos diferentes.']
      if (config.momento === 1) {
        if (!config.cartas) return [['cartas'], 'O momento 1 pergunta quantos passos.']
        if (!config.cartas.includes(config.direita + config.cima))
          return [['cartas'], 'O número de passos precisa estar nas cartas.']
        if (config.meta < 2) return [['meta'], 'O momento 1 pede outro caminho.']
        return null
      }
      if (config.cartas) return [['cartas'], 'O momento 2 não tem cartas.']
      return null
    },
    solutionIssue(config, solution) {
      if (!config.cartas)
        return solution.passos !== undefined || solution.proximo || solution.whys?.length
          ? 'Sem cartas, sem resposta de passos.'
          : null
      if (solution.passos !== config.direita + config.cima)
        return 'Os passos são os da direita mais os de cima.'
      if (!solution.proximo) return 'Falta a fala que pede outro caminho.'
      return whysIssue(config.cartas, solution.passos, solution.whys)
    },
    initialPlay: () => ({ mechanic: 'aula_exp_caminhos', feitos: [], atual: '', resposta: null }),
    playIssue(config, play) {
      if (play.feitos.some((caminho) => !caminhoCompleto(config, caminho)))
        return 'Caminho que não chega à estrela.'
      if (!xunique(play.feitos.slice(0, -1))) return 'Caminho repetido na galeria.'
      const conta = aulaExpCaminhosConta(play.atual)
      if (
        conta.direita > config.direita ||
        conta.cima > config.cima ||
        caminhoCompleto(config, play.atual)
      )
        return 'O caminho em andamento sai da malha.'
      if (!naLista(config.cartas, play.resposta)) return 'Carta desconhecida.'
      if (config.cartas) {
        if (play.resposta !== null && !play.feitos.length) return 'Primeiro o caminho.'
        if (play.feitos.length > 1 && play.resposta === null) return 'Primeiro a pergunta.'
      }
      return null
    },
    answered: (_config, play) => play.feitos.length > 0,
    evaluate(config, solution, play) {
      const galeria = aulaExpCaminhosGaleria(play.feitos)
      const ultimo = play.feitos.at(-1)
      const repetiu = ultimo !== undefined && play.feitos.indexOf(ultimo) < play.feitos.length - 1
      const resumo = `${galeria.length} de ${config.meta} caminhos${repetiu ? '; repetiu um' : ''}.`
      const comeco = 'Leve o lápis até a estrela. Só vale para a direita ou para cima.'
      const etapa: string[] = []
      if (config.cartas) {
        if (!play.feitos.length) return xnotYet(comeco, resumo)
        const r = play.resposta
        if (r === null)
          return xnotYet('Chegou na estrela! Quantos passos tem o caminho?', resumo, ['etapa-2'])
        const errada = confereCarta(
          r,
          solution.passos ?? config.direita + config.cima,
          solution.whys,
          ['etapa-2'],
          'Cada risco é um passo: conte os números do caminho.',
        )
        if (errada) return errada
        if (play.feitos.length === 1)
          return xnotYet(solution.proximo ?? 'Agora faça outro caminho.', `Carta ${r}. ${resumo}`, [
            'etapa-3',
          ])
        etapa.push('etapa-3')
      }
      if (ultimo !== undefined && repetiu)
        return xnotYet(solution.repetido, resumo, [
          ...etapa,
          'repetido',
          `feito-${galeria.indexOf(ultimo)}`,
        ])
      if (galeria.length >= config.meta) return xok(solution.explanation, resumo)
      if (!galeria.length) return xnotYet(comeco, resumo)
      return xnotYet(
        galeria.length === 1
          ? 'Guardado! Agora um caminho diferente.'
          : 'Mais um guardado! Tem outro diferente?',
        resumo,
        [...etapa, 'guardou'],
      )
    },
    hasCheckButton: () => false,
    // Chegar à estrela (um caminho a mais na galeria) e a carta decidem; cada passo, não.
    decides: (_config, before, after) =>
      after.feitos.length > before.feitos.length || mudou(before.resposta, after.resposta),
  },
)

// ── E11 · Cobrir e contar a área ───────────────────────────────────────────────────────────
/**
 * O retângulo de `colunas` × `linhas` quadradinhos. Momento 1: cobrir com as `pecas` (arrastar
 * encaixa na grade; tocar escolhe, tocar de novo gira, tocar num quadradinho leva). Passar da
 * borda ou pôr uma em cima da outra confere na hora (marcas `fora`/`dupla` e as `casa-x-y`);
 * coberto, os quadradinhos ganham 1 a N e vem “qual é a área?” (`etapa-2`). Momento 2: o `pedaco`
 * num canto; “quantos ao todo?” (`cartas`), tirar o pedaço (`etapa-2`, arrastar para fora ou
 * tocar) e “quantos sobram?” (`cartasSobra`, `etapa-3`).
 */
export const AULA_EXP_AREA_CORES = ['azul', 'laranja', 'amarela', 'verde', 'rosa'] as const
const areaConfig = z
  .strictObject({
    mechanic: z.literal('aula_exp_area'),
    momento,
    colunas: xint(2, 8),
    linhas: xint(2, 8),
    /** Momento 1: as peças, como começam na bandeja (largura × altura em quadradinhos). */
    pecas: z
      .array(
        z
          .strictObject({ w: xint(1, 4), h: xint(1, 4), cor: z.enum(AULA_EXP_AREA_CORES) })
          .readonly(),
      )
      .min(1)
      .max(4)
      .readonly()
      .optional(),
    /** Momento 2: o pedaço que sai, num canto do retângulo. */
    pedaco: z
      .strictObject({ x: xint(0, 7), y: xint(0, 7), w: xint(1, 7), h: xint(1, 7) })
      .readonly()
      .optional(),
    /** As cartas da área (momento 1) ou do retângulo todo (momento 2). */
    cartas: xoptions,
    /** Momento 2: as cartas de “quantos sobram?”. */
    cartasSobra: xoptions.optional(),
    card: card.optional(),
  })
  .readonly()
const areaPeca = z
  .strictObject({
    /** O quadradinho do canto de cima à esquerda, ou `null` na bandeja. */
    casa: z
      .tuple([xint(0, 7), xint(0, 7)])
      .readonly()
      .nullable(),
    /** Girou um quarto de volta (troca largura e altura). */
    girada: z.boolean(),
  })
  .readonly()
const areaPlay = z
  .strictObject({
    mechanic: z.literal('aula_exp_area'),
    /** Momento 1: onde está cada peça. */
    pecas: z.array(areaPeca).max(4).readonly(),
    /** A carta da área (momento 1) ou do retângulo todo (momento 2). */
    area: xint(0, 999).nullable(),
    /** Momento 2: tirou o pedaço. */
    tirou: z.boolean(),
    /** Momento 2: a carta de “quantos sobram?”. */
    sobra: xint(0, 999).nullable(),
  })
  .readonly()
const areaSolution = z
  .strictObject({
    mechanic: z.literal('aula_exp_area'),
    /** A área do retângulo todo. */
    area: xint(1, 999),
    whys: porques,
    /** Momento 2: a fala do acerto do todo, que pede para tirar o pedaço. */
    proximo: xshortText.optional(),
    /** Momento 2: quantos quadradinhos sobram. */
    sobra: xint(0, 999).optional(),
    whysSobra: porques,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type AreaConfig = z.infer<typeof areaConfig>
type AreaPlay = z.infer<typeof areaPlay>

/** O tamanho da peça `i` como está (girada troca largura e altura). */
export function aulaExpAreaTamanho(config: AreaConfig, play: AreaPlay, i: number) {
  const peca = config.pecas?.[i]
  if (!peca) return { w: 1, h: 1 }
  return play.pecas[i]?.girada ? { w: peca.h, h: peca.w } : { w: peca.w, h: peca.h }
}
/** Os quadradinhos (`[x, y]`) que a peça `i` cobre, até os de fora da borda (nenhum na bandeja). */
export function aulaExpAreaCasas(config: AreaConfig, play: AreaPlay, i: number) {
  const casa = play.pecas[i]?.casa
  if (!casa) return []
  const { w, h } = aulaExpAreaTamanho(config, play, i)
  const casas: [number, number][] = []
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) casas.push([casa[0] + x, casa[1] + y])
  return casas
}
/**
 * Como está a cobertura (público: a tela desenha o vermelho na hora): os quadradinhos fora da
 * borda, os com duas peças e os ainda vazios.
 */
export function aulaExpAreaEstado(config: AreaConfig, play: AreaPlay) {
  const conta = new Map<string, number>()
  const fora: [number, number][] = []
  config.pecas?.forEach((_, i) => {
    for (const [x, y] of aulaExpAreaCasas(config, play, i)) {
      if (x >= config.colunas || y >= config.linhas) fora.push([x, y])
      else conta.set(`${x},${y}`, (conta.get(`${x},${y}`) ?? 0) + 1)
    }
  })
  const dupla = [...conta]
    .filter(([, n]) => n > 1)
    .map(([casa]) => casa.split(',').map(Number) as [number, number])
  const faltam: [number, number][] = []
  for (let y = 0; y < config.linhas; y++)
    for (let x = 0; x < config.colunas; x++) if (!conta.has(`${x},${y}`)) faltam.push([x, y])
  const situacao: 'fora' | 'dupla' | 'montando' | 'cheio' = fora.length
    ? 'fora'
    : dupla.length
      ? 'dupla'
      : faltam.length
        ? 'montando'
        : 'cheio'
  return { fora, dupla, faltam, situacao }
}

/** As peças cobrem o retângulo de algum jeito (girando ou não)? Busca pequena. */
function areaTemJeito(config: AreaConfig): boolean {
  const pecas = config.pecas ?? []
  const { colunas: w, linhas: h } = config
  const cheio = Array.from({ length: h }, () => Array<boolean>(w).fill(false))
  const usadas = pecas.map(() => false)
  const livre = (px: number, py: number, pw: number, ph: number) => {
    if (px + pw > w || py + ph > h) return false
    for (let j = 0; j < ph; j++)
      for (let i = 0; i < pw; i++) if (cheio[py + j]?.[px + i]) return false
    return true
  }
  const marca = (px: number, py: number, pw: number, ph: number, valor: boolean) => {
    for (let j = 0; j < ph; j++) {
      const linha = cheio[py + j]
      if (linha) for (let i = 0; i < pw; i++) linha[px + i] = valor
    }
  }
  const busca = (): boolean => {
    let vazio: readonly [number, number] | null = null
    for (let j = 0; j < h && !vazio; j++)
      for (let i = 0; i < w && !vazio; i++) if (!cheio[j]?.[i]) vazio = [i, j]
    if (!vazio) return usadas.every(Boolean)
    const [vx, vy] = vazio
    for (const [k, peca] of pecas.entries()) {
      if (usadas[k]) continue
      for (const [pw, ph] of [
        [peca.w, peca.h],
        [peca.h, peca.w],
      ] as const) {
        if (!livre(vx, vy, pw, ph)) continue
        marca(vx, vy, pw, ph, true)
        usadas[k] = true
        if (busca()) return true
        usadas[k] = false
        marca(vx, vy, pw, ph, false)
      }
    }
    return false
  }
  return busca()
}

const area = defineExplorador(
  { config: areaConfig, play: areaPlay, solution: areaSolution },
  {
    label: 'Aula 11 · Cobrir e contar a área',
    guide: {
      skill: 'Cobrir sem buraco e sem passar da borda; contar a área por linhas',
      home: 'Cubram um retângulo de papel quadriculado com recortes, sem buraco e sem sobrepor. Depois contem os quadradinhos por linhas: 4 linhas de 3 são 12. Recortem um pedaço e perguntem: quantos sobram?',
    },
    configIssue(config) {
      const cartao = semCartao(config)
      if (cartao) return cartao
      const total = config.colunas * config.linhas
      if (!config.cartas.includes(total))
        return [['cartas'], 'A área do retângulo precisa estar nas cartas.']
      if (config.momento === 1) {
        if (!config.pecas || config.pedaco || config.cartasSobra)
          return [['pecas'], 'O momento 1 tem peças e não tem pedaço.']
        if (config.colunas > 4 || config.linhas > 4)
          return [['colunas'], 'O retângulo de cobrir cabe até 4 por 4.']
        const soma = config.pecas.reduce((s, peca) => s + peca.w * peca.h, 0)
        if (soma !== total) return [['pecas'], 'As peças precisam ter a área do retângulo.']
        if (!areaTemJeito(config)) return [['pecas'], 'As peças não cobrem o retângulo.']
        return null
      }
      const pedaco = config.pedaco
      if (!pedaco || !config.cartasSobra || config.pecas)
        return [['pedaco'], 'O momento 2 tem o pedaço e as cartas do que sobra.']
      if (pedaco.x + pedaco.w > config.colunas || pedaco.y + pedaco.h > config.linhas)
        return [['pedaco'], 'O pedaço sai do retângulo.']
      if (pedaco.w * pedaco.h >= total) return [['pedaco'], 'O pedaço é menor que o retângulo.']
      const canto =
        (pedaco.x === 0 || pedaco.x + pedaco.w === config.colunas) &&
        (pedaco.y === 0 || pedaco.y + pedaco.h === config.linhas)
      if (!canto) return [['pedaco'], 'O pedaço fica num canto.']
      if (!config.cartasSobra.includes(total - pedaco.w * pedaco.h))
        return [['cartasSobra'], 'O que sobra precisa estar nas cartas.']
      return null
    },
    solutionIssue(config, solution) {
      const total = config.colunas * config.linhas
      if (solution.area !== total) return 'A área é linhas vezes colunas.'
      const issue = whysIssue(config.cartas, solution.area, solution.whys)
      if (issue) return issue
      if (!config.pedaco)
        return solution.sobra !== undefined || solution.proximo || solution.whysSobra?.length
          ? 'O momento 1 não tem o que sobra.'
          : null
      if (solution.sobra !== total - config.pedaco.w * config.pedaco.h)
        return 'O que sobra é o todo menos o pedaço.'
      if (!solution.proximo) return 'Falta a fala que pede para tirar o pedaço.'
      return whysIssue(config.cartasSobra, solution.sobra, solution.whysSobra)
    },
    initialPlay: (config) => ({
      mechanic: 'aula_exp_area',
      pecas: (config.pecas ?? []).map(() => ({ casa: null, girada: false })),
      area: null,
      tirou: false,
      sobra: null,
    }),
    playIssue(config, play) {
      if (play.pecas.length !== (config.pecas?.length ?? 0)) return 'As peças não batem.'
      if (
        play.pecas.some(
          (peca) => peca.casa && (peca.casa[0] >= config.colunas || peca.casa[1] >= config.linhas),
        )
      )
        return 'Peça com o canto fora do retângulo.'
      if (!naLista(config.cartas, play.area)) return 'Carta desconhecida.'
      if (config.pecas) {
        if (play.tirou || play.sobra !== null) return 'O momento 1 não tem pedaço.'
        if (play.area !== null && aulaExpAreaEstado(config, play).situacao !== 'cheio')
          return 'Primeiro cubra o retângulo.'
        return null
      }
      if (play.tirou && play.area === null) return 'Primeiro conte o retângulo todo.'
      if (!naLista(config.cartasSobra, play.sobra)) return 'Carta desconhecida.'
      if (play.sobra !== null && !play.tirou) return 'Primeiro tire o pedaço.'
      return null
    },
    answered: (config, play) =>
      config.pecas ? play.pecas.some((peca) => peca.casa !== null) : play.area !== null,
    evaluate(config, solution, play) {
      if (config.pecas) {
        const estado = aulaExpAreaEstado(config, play)
        const postas = play.pecas.filter((peca) => peca.casa).length
        const resumo = `${postas} de ${config.pecas.length} peças no retângulo.`
        const casas = (lista: readonly [number, number][]) => lista.map(([x, y]) => casaMarca(x, y))
        if (estado.situacao === 'fora')
          return xnotYet('Passou da borda. A peça precisa ficar dentro do retângulo.', resumo, [
            'fora',
            ...casas(estado.fora),
          ])
        if (estado.situacao === 'dupla')
          return xnotYet(
            'Uma ficou em cima da outra. Cada quadradinho recebe uma peça só.',
            resumo,
            ['dupla', ...casas(estado.dupla)],
          )
        if (estado.situacao === 'montando')
          return xnotYet(
            postas < config.pecas.length
              ? 'Cubra o retângulo com as peças: sem buraco e sem passar da borda.'
              : 'Ficou buraco. Cubra todo o retângulo.',
            resumo,
          )
        if (play.area === null)
          return xnotYet('Coberto, sem buraco! Qual é a área do retângulo?', resumo, ['etapa-2'])
        return (
          confereCarta(
            play.area,
            solution.area,
            solution.whys,
            ['etapa-2'],
            'Conte os quadradinhos de dentro.',
          ) ?? xok(solution.explanation, `Coberto. Carta ${play.area}.`)
        )
      }
      if (play.area === null)
        return xnotYet('Quantos quadradinhos tem o retângulo todo?', 'Sem carta.')
      const todo = confereCarta(
        play.area,
        solution.area,
        solution.whys,
        [],
        'Conte as linhas: cada uma tem os mesmos quadradinhos.',
      )
      if (todo) return todo
      if (!play.tirou)
        return xnotYet(solution.proximo ?? 'Agora tire o pedaço.', `Todo ${play.area}.`, [
          'etapa-2',
        ])
      if (play.sobra === null)
        return xnotYet('Tirou o pedaço! Quantos quadradinhos sobram?', 'Tirou o pedaço.', [
          'etapa-3',
        ])
      return (
        confereCarta(
          play.sobra,
          solution.sobra ?? 0,
          solution.whysSobra,
          ['etapa-3'],
          'Conte os que ficaram.',
        ) ?? xok(solution.explanation, `Todo ${play.area}; sobram ${play.sobra}.`)
      )
    },
    hasCheckButton: () => false,
    // Momento 1: a peça que passa da borda, que fica em cima de outra ou que fecha a cobertura, e
    // a carta. Momento 2: as cartas e o pedaço que sai.
    decides(config, before, after) {
      if (mudou(before.area, after.area) || mudou(before.sobra, after.sobra)) return true
      if (after.tirou && !before.tirou) return true
      if (!config.pecas || JSON.stringify(before.pecas) === JSON.stringify(after.pecas))
        return false
      return aulaExpAreaEstado(config, after).situacao !== 'montando'
    },
  },
)

// ── E12 · A figura que cresce ──────────────────────────────────────────────────────────────
/**
 * Momento 1: as figuras 1 a `figuras` desenhadas com quadradinhos (a figura 1 é `base`; a cada
 * figura chegam as peças de `chega`, andando `anda` colunas) e a tabela figura × peças. A criança
 * monta a figura seguinte: a anterior copiada em cinza e as casas tracejadas do que chega; leva
 * peças do montinho (`montinho`) para as casas (arrastar ou tocar e tocar). Pôr na parte antiga
 * (`velha`) ou fora das tracejadas confere na hora (a `casa-c-r` treme).
 * Momento 2: a figura distante. “Quantos saltos da figura 1 até a `alvo`?” (`cartasSaltos`); o
 * acerto abre os saltos (`etapa-2`): cada toque em “+passo” anda um salto; no último, “quantas
 * peças?” (`cartas`, `etapa-3`).
 */
const celula = z.tuple([xint(0, 11), xint(0, 3)]).readonly()
const crescerConfig = z
  .strictObject({
    mechanic: z.literal('aula_exp_crescer'),
    momento,
    /** Momento 1: as peças da figura 1 (coluna, linha; a linha 0 é a de baixo). */
    base: z.array(celula).min(1).max(8).refine(xunique).readonly().optional(),
    /** Momento 1: as peças que chegam da figura 1 para a 2 (nas seguintes, andam `anda` colunas). */
    chega: z.array(celula).min(1).max(4).refine(xunique).readonly().optional(),
    anda: xint(1, 4).optional(),
    /** Momento 1: quantas figuras aparecem prontas (a seguinte é a que a criança monta). */
    figuras: xint(2, 3).optional(),
    /** Momento 1: quantas peças há no montinho. */
    montinho: xint(1, 6).optional(),
    /** Momento 2: a figura 1 tem `inicio` peças e cada figura tem `passo` a mais. */
    inicio: xint(1, 99).optional(),
    passo: xint(1, 9).optional(),
    /** Momento 2: a figura distante. */
    alvo: xint(3, 10).optional(),
    /** Momento 2: as cartas de “quantos saltos?”. */
    cartasSaltos: xoptions.optional(),
    /** Momento 2: as cartas de “quantas peças?”. */
    cartas: xoptions.optional(),
    card: card.optional(),
  })
  .readonly()
const crescerPlay = z
  .strictObject({
    mechanic: z.literal('aula_exp_crescer'),
    /** Momento 1: as casas onde a criança pôs peças, na ordem. */
    postas: z.array(celula).max(6).refine(xunique).readonly(),
    /** Momento 2: a carta de “quantos saltos?”. */
    quantosSaltos: xint(0, 999).nullable(),
    /** Momento 2: os saltos dados (toques em “+passo”). */
    saltos: xint(0, 9),
    /** Momento 2: a carta de “quantas peças?”. */
    resposta: xint(0, 999).nullable(),
  })
  .readonly()
const crescerSolution = z
  .strictObject({
    mechanic: z.literal('aula_exp_crescer'),
    /** Momento 2: quantos saltos da figura 1 até a distante. */
    saltos: xint(1, 9).optional(),
    whysSaltos: porques,
    /** Momento 2: a fala do acerto dos saltos, que pede para saltar. */
    proximo: xshortText.optional(),
    /** Momento 2: quantas peças tem a figura distante. */
    resposta: xint(1, 999).optional(),
    whys: porques,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type CrescerConfig = z.infer<typeof crescerConfig>
type Celula = readonly [number, number]

const mesma = (a: Celula, b: Celula) => a[0] === b[0] && a[1] === b[1]
const tem = (lista: readonly Celula[], c: Celula) => lista.some((item) => mesma(item, c))

/** As peças da figura `n` (momento 1): a base e, a cada figura, as que chegam, andando. */
export function aulaExpCrescerFigura(config: CrescerConfig, n: number): Celula[] {
  const figura: Celula[] = [...(config.base ?? [])]
  for (let k = 0; k < n - 1; k++)
    for (const [c, r] of config.chega ?? []) figura.push([c + k * (config.anda ?? 0), r])
  return figura
}
/** As peças que chegam para a figura `n` (as que a anterior não tinha). */
export function aulaExpCrescerNovas(config: CrescerConfig, n: number): Celula[] {
  if (n < 2) return []
  return (config.chega ?? []).map(([c, r]) => [c + (n - 2) * (config.anda ?? 0), r] as const)
}
/** A malha da figura que a criança monta: uma coluna e uma linha a mais que ela. */
export function aulaExpCrescerMalha(config: CrescerConfig) {
  const figura = aulaExpCrescerFigura(config, (config.figuras ?? 1) + 1)
  return {
    colunas: Math.max(0, ...figura.map(([c]) => c)) + 2,
    linhas: Math.max(0, ...figura.map(([, r]) => r)) + 2,
  }
}

const crescer = defineExplorador(
  { config: crescerConfig, play: crescerPlay, solution: crescerSolution },
  {
    label: 'Aula 12 · A figura que cresce',
    guide: {
      skill: 'Separar o que ficou igual do que chegou e contar uma figura distante sem desenhar',
      home: 'Montem figuras com tampinhas: 5, depois 8, depois 11. O que ficou igual e o que chegou? Para a figura 10, contem os saltos de 3 em 3 a partir do começo, sem montar tudo.',
    },
    configIssue(config) {
      const cartao = semCartao(config)
      if (cartao) return cartao
      if (config.momento === 1) {
        const { base, chega, anda, figuras, montinho } = config
        if (!base || !chega || !anda || !figuras || !montinho)
          return [['base'], 'O momento 1 tem a figura 1, o que chega, quanto anda e o montinho.']
        if (config.inicio || config.passo || config.alvo || config.cartas || config.cartasSaltos)
          return [['alvo'], 'O momento 1 não tem a figura distante.']
        if (!xunique(aulaExpCrescerFigura(config, figuras + 1)))
          return [['chega'], 'As peças que chegam caem em cima de outras.']
        const malha = aulaExpCrescerMalha(config)
        if (malha.colunas > 10 || malha.linhas > 4)
          return [['chega'], 'A figura montada cabe em 9 colunas e 3 linhas.']
        if (montinho < chega.length) return [['montinho'], 'O montinho tem as peças que chegam.']
        return null
      }
      const { inicio, passo, alvo, cartas, cartasSaltos } = config
      if (!inicio || !passo || !alvo || !cartas || !cartasSaltos)
        return [['alvo'], 'O momento 2 tem o começo, o passo, a figura distante e as cartas.']
      if (config.base || config.chega || config.anda || config.figuras || config.montinho)
        return [['base'], 'O momento 2 não monta figura.']
      if (!cartasSaltos.includes(alvo - 1))
        return [['cartasSaltos'], 'Os saltos precisam estar nas cartas.']
      if (!cartas.includes(inicio + (alvo - 1) * passo))
        return [['cartas'], 'As peças da figura distante precisam estar nas cartas.']
      return null
    },
    solutionIssue(config, solution) {
      if (config.momento === 1)
        return solution.saltos !== undefined ||
          solution.resposta !== undefined ||
          solution.proximo ||
          solution.whys?.length ||
          solution.whysSaltos?.length
          ? 'O momento 1 não tem cartas.'
          : null
      const { inicio = 0, passo = 0, alvo = 0 } = config
      if (solution.saltos !== alvo - 1) return 'Da figura 1 até a distante são alvo − 1 saltos.'
      if (solution.resposta !== inicio + (alvo - 1) * passo)
        return 'A figura distante tem o começo mais os saltos.'
      if (!solution.proximo) return 'Falta a fala que pede os saltos.'
      return (
        whysIssue(config.cartasSaltos, solution.saltos, solution.whysSaltos) ??
        whysIssue(config.cartas, solution.resposta, solution.whys)
      )
    },
    initialPlay: () => ({
      mechanic: 'aula_exp_crescer',
      postas: [],
      quantosSaltos: null,
      saltos: 0,
      resposta: null,
    }),
    playIssue(config, play) {
      if (config.momento === 1) {
        const malha = aulaExpCrescerMalha(config)
        if (play.postas.some(([c, r]) => c >= malha.colunas || r >= malha.linhas))
          return 'Casa fora da malha.'
        if (play.postas.length > (config.montinho ?? 0)) return 'Peças demais.'
        if (play.quantosSaltos !== null || play.saltos || play.resposta !== null)
          return 'O momento 1 não tem saltos.'
        return null
      }
      if (play.postas.length) return 'O momento 2 não monta figura.'
      if (!naLista(config.cartasSaltos, play.quantosSaltos)) return 'Carta desconhecida.'
      if (!naLista(config.cartas, play.resposta)) return 'Carta desconhecida.'
      const total = (config.alvo ?? 1) - 1
      if (play.saltos > total) return 'Passou da figura distante.'
      if (play.saltos > 0 && play.quantosSaltos === null) return 'Primeiro os saltos.'
      if (play.resposta !== null && play.saltos < total) return 'Primeiro chegue à figura.'
      return null
    },
    answered: (config, play) =>
      config.momento === 1 ? play.postas.length > 0 : play.quantosSaltos !== null,
    evaluate(config, solution, play) {
      if (config.momento === 1) {
        const figuras = config.figuras ?? 1
        const velhas = aulaExpCrescerFigura(config, figuras)
        const novas = aulaExpCrescerNovas(config, figuras + 1)
        const certas = play.postas.filter((casa) => tem(novas, casa)).length
        const resumo = `${certas} de ${novas.length} peças novas.`
        const ruim = play.postas.find((casa) => !tem(novas, casa))
        if (ruim)
          return tem(velhas, ruim)
            ? xnotYet(`Essa parte já estava na figura ${figuras}. Ponha só o que chega.`, resumo, [
                casaMarca(ruim[0], ruim[1]),
                'velha',
              ])
            : xnotYet(`Chegam ${novas.length} de cada vez. Olhe as casas tracejadas.`, resumo, [
                casaMarca(ruim[0], ruim[1]),
              ])
        if (certas < novas.length)
          return xnotYet(
            `Monte a figura ${figuras + 1}. Leve as peças que chegam para as casas tracejadas.`,
            resumo,
          )
        return xok(solution.explanation, resumo)
      }
      const q = play.quantosSaltos
      if (q === null)
        return xnotYet(`Quantos saltos da figura 1 até a ${config.alvo ?? ''}?`, 'Sem carta.')
      const saltos = solution.saltos ?? 0
      const errouSaltos = confereCarta(
        q,
        saltos,
        solution.whysSaltos,
        [],
        'Conte os saltos, não as figuras.',
      )
      if (errouSaltos) return errouSaltos
      if (play.saltos < saltos)
        return xnotYet(
          solution.proximo ?? 'Agora dê os saltos.',
          `${play.saltos} de ${saltos} saltos.`,
          ['etapa-2'],
        )
      if (play.resposta === null)
        return xnotYet(
          `Chegou na figura ${config.alvo ?? ''}! Quantas peças ela tem?`,
          `${saltos} saltos.`,
          ['etapa-3'],
        )
      return (
        confereCarta(
          play.resposta,
          solution.resposta ?? 0,
          solution.whys,
          ['etapa-3'],
          'Olhe a última figura da faixa.',
        ) ?? xok(solution.explanation, `${saltos} saltos. Carta ${play.resposta}.`)
      )
    },
    hasCheckButton: () => false,
    // Momento 1: a peça fora das casas tracejadas e a que completa a figura. Momento 2: as cartas
    // e o último salto.
    decides(config, before, after) {
      if (
        mudou(before.quantosSaltos, after.quantosSaltos) ||
        mudou(before.resposta, after.resposta)
      )
        return true
      if (config.momento === 2) {
        const total = (config.alvo ?? 0) - 1
        return after.saltos === total && before.saltos < total
      }
      if (after.postas.length <= before.postas.length) return false
      const novas = aulaExpCrescerNovas(config, (config.figuras ?? 1) + 1)
      const ultima = after.postas.at(-1)
      if (ultima && !tem(novas, ultima)) return true
      return after.postas.filter((casa) => tem(novas, casa)).length === novas.length
    },
  },
)

// ── E13 · O pior caso nas caixas ───────────────────────────────────────────────────────────
/**
 * `caixas` caixas abertas e um montinho de `pecas` peças. O pior caso: pôr peças sem deixar mais
 * que `limite` numa caixa (momento 1: sem repetir; momento 2: sem deixar 4). Pôr a mais numa caixa
 * enquanto outra ainda tem menos confere na hora (`caixa-N` treme; `espalhar` acende as que têm
 * menos). Com todas no limite, a próxima peça faz alguma passar: no momento 1 é a festa; no 2
 * (com `cartas`) vem “quantas peças garantem?” (`etapa-2`). Arrastar a peça, tocar na peça e na
 * caixa, ou só tocar na caixa (põe a primeira peça do montinho).
 */
const caixasConfig = z
  .strictObject({
    mechanic: z.literal('aula_exp_caixas'),
    momento,
    caixas: xint(2, 6),
    /** No pior caso, até quantas peças cada caixa fica sem garantir (1: sem repetir). */
    limite: xint(1, 4),
    /** Quantas peças há no montinho. */
    pecas: xint(3, 16),
    /** Momento 2: as cartas de “quantas peças garantem?”. */
    cartas: xoptions.optional(),
    card: card.optional(),
  })
  .readonly()
const caixasPlay = z
  .strictObject({
    mechanic: z.literal('aula_exp_caixas'),
    /** As peças postas, na ordem: qual peça e em que caixa. */
    postas: z
      .array(z.strictObject({ peca: xint(0, 15), caixa: xint(0, 5) }).readonly())
      .max(16)
      .refine((items) => xunique(items.map((item) => item.peca)))
      .readonly(),
    /** Momento 2: a carta. */
    resposta: xint(0, 999).nullable(),
  })
  .readonly()
const caixasSolution = z
  .strictObject({
    mechanic: z.literal('aula_exp_caixas'),
    /** A fala do erro: pôs a mais numa caixa enquanto outra tinha menos. */
    espalhar: xshortText,
    /** Momento 2: a fala da pergunta, depois da peça que garante. */
    proximo: xshortText.optional(),
    /** Momento 2: quantas peças garantem (caixas × limite + 1). */
    resposta: xint(1, 999).optional(),
    whys: porques,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type CaixasConfig = z.infer<typeof caixasConfig>
type CaixasPostas = z.infer<typeof caixasPlay>['postas']

/** Quantas peças há em cada caixa. */
export function aulaExpCaixasConta(config: CaixasConfig, postas: CaixasPostas): number[] {
  const conta = Array<number>(config.caixas).fill(0)
  for (const { caixa } of postas) conta[caixa] = (conta[caixa] ?? 0) + 1
  return conta
}
/** As caixas que passaram do limite enquanto outra ainda tem menos (o erro de não espalhar). */
export function aulaExpCaixasCheias(config: CaixasConfig, postas: CaixasPostas): number[] {
  const conta = aulaExpCaixasConta(config, postas)
  if (!conta.some((n) => n < config.limite)) return []
  return conta.flatMap((n, caixa) => (n > config.limite ? [caixa] : []))
}

const caixas = defineExplorador(
  { config: caixasConfig, play: caixasPlay, solution: caixasSolution },
  {
    label: 'Aula 13 · O pior caso nas caixas',
    guide: {
      skill: 'Pensar no pior caso para ter certeza (o princípio das gavetas)',
      home: 'Com 5 potes e 6 tampinhas, tentem não repetir pote: a 6ª sempre repete. Depois, com 4 potes, quantas tampinhas garantem 4 num pote? Espalhem o máximo antes de responder.',
    },
    configIssue(config) {
      const cartao = semCartao(config)
      if (cartao) return cartao
      const garante = config.caixas * config.limite + 1
      if (garante > 16) return [['limite'], 'O pior caso cabe até 16 peças.']
      if (config.pecas < garante) return [['pecas'], 'O montinho tem peças para garantir.']
      if (config.momento === 1)
        return config.cartas ? [['cartas'], 'O momento 1 não tem cartas.'] : null
      if (!config.cartas) return [['cartas'], 'O momento 2 pergunta quantas peças garantem.']
      if (!config.cartas.includes(garante))
        return [['cartas'], 'A quantidade que garante precisa estar nas cartas.']
      return null
    },
    solutionIssue(config, solution) {
      if (!config.cartas)
        return solution.resposta !== undefined || solution.proximo || solution.whys?.length
          ? 'Sem cartas, sem resposta.'
          : null
      if (solution.resposta !== config.caixas * config.limite + 1)
        return 'Garante: todas no limite e mais uma.'
      if (!solution.proximo) return 'Falta a fala da pergunta.'
      return whysIssue(config.cartas, solution.resposta, solution.whys)
    },
    initialPlay: () => ({ mechanic: 'aula_exp_caixas', postas: [], resposta: null }),
    playIssue(config, play) {
      if (play.postas.some(({ peca, caixa }) => peca >= config.pecas || caixa >= config.caixas))
        return 'Peça ou caixa desconhecida.'
      const garante = config.caixas * config.limite + 1
      if (play.postas.length > garante) return 'Depois da peça que garante, não se põe mais.'
      if (aulaExpCaixasCheias(config, play.postas.slice(0, -1)).length)
        return 'Só a última peça pode passar do limite.'
      if (!naLista(config.cartas, play.resposta)) return 'Carta desconhecida.'
      if (play.resposta !== null && play.postas.length < garante) return 'Primeiro ponha as peças.'
      return null
    },
    answered: (_config, play) => play.postas.length > 0,
    evaluate(config, solution, play) {
      const conta = aulaExpCaixasConta(config, play.postas)
      const total = play.postas.length
      const resumo = `${total} peças: ${conta.join(', ')}.`
      const cheias = aulaExpCaixasCheias(config, play.postas)
      if (cheias.length)
        return xnotYet(solution.espalhar, resumo, [
          ...cheias.map((caixa) => `caixa-${caixa}`),
          'espalhar',
        ])
      const pior = config.caixas * config.limite
      if (total < pior)
        return xnotYet(
          config.limite === 1
            ? 'Ponha as peças sem deixar duas na mesma caixa.'
            : `Ponha peças sem deixar ${config.limite + 1} numa caixa.`,
          resumo,
        )
      if (total === pior)
        return xnotYet(
          config.limite === 1
            ? 'Uma em cada caixa. E esta?'
            : `Todas com ${config.limite}. E a próxima peça?`,
          resumo,
          ['proxima'],
        )
      if (!config.cartas) return xok(solution.explanation, resumo)
      if (play.resposta === null)
        return xnotYet(solution.proximo ?? 'Quantas peças garantem?', resumo, ['etapa-2'])
      return (
        confereCarta(
          play.resposta,
          solution.resposta ?? 0,
          solution.whys,
          ['etapa-2'],
          'Pense no pior caso: todas no limite, e mais uma.',
        ) ?? xok(solution.explanation, `${resumo} Carta ${play.resposta}.`)
      )
    },
    hasCheckButton: () => false,
    // A peça que passa do limite cedo (o erro) e a que garante decidem; a carta também.
    decides(config, before, after) {
      if (mudou(before.resposta, after.resposta)) return true
      if (after.postas.length <= before.postas.length) return false
      return (
        aulaExpCaixasCheias(config, after.postas).length > 0 ||
        after.postas.length === config.caixas * config.limite + 1
      )
    },
  },
)

export const X3_MECHANICS = [
  'aula_exp_caminhos',
  'aula_exp_area',
  'aula_exp_crescer',
  'aula_exp_caixas',
] as const
export const X3_CONFIGS = [caminhosConfig, areaConfig, crescerConfig, caixasConfig] as const
export const X3_PLAYS = [caminhosPlay, areaPlay, crescerPlay, caixasPlay] as const
export const X3_SOLUTIONS = [
  caminhosSolution,
  areaSolution,
  crescerSolution,
  caixasSolution,
] as const
export const X3_LOGICA = {
  aula_exp_caminhos: caminhos,
  aula_exp_area: area,
  aula_exp_crescer: crescer,
  aula_exp_caixas: caixas,
} as const
