import { z } from 'zod'
import { defineExplorador, xexplanation, xint, xnotYet, xok, xshortText, xunique } from './base'

/**
 * Faísca · experiências das AULAS do curso de matemática, grupo 2: A05–A08 (a forma gira, do começo ao destino, montar figuras, fitas com o mesmo começo).
 * Não são jogos de biblioteca: cada aula tem a seção "Faça você" com dois momentos (1 · como no
 * vídeo, 2 · agora outro caso), e cada momento é uma configuração de uma destas mecânicas
 * (`momento: 1 | 2`). Mesmo registro do Explorador (`./index`), mas com bolinhas da Faísca.
 * Arquivo do agente deste grupo: só ele mexe aqui.
 *
 * Os protótipos aprovados (`A05-Gira` … `A08-Fitas`) são a referência das falas, dos números e
 * dos passos. Nenhuma tem botão Conferir: o toque que decide já confere.
 */

const momento = z.union([z.literal(1), z.literal(2)])
/** As cartas de número (bolinhas) para escolher: 2 a 4, de 1 a 9. */
const cartas = z.array(xint(1, 9)).min(2).max(4).refine(xunique).readonly()
const indices = (max: number, length: number) =>
  z.array(xint(0, max)).max(length).refine(xunique).readonly()

const PALAVRAS = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove']
const palavra = (n: number) => PALAVRAS[n] ?? String(n)
const maiuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1)
const mudou = (before: number | null, after: number | null) => after !== null && after !== before

// ── A05 · A forma continua quando gira ──────────────────────────────────────────────────────
/**
 * M1: a figura grande (os cantos numa caixa de 420 × 420). Tocar em cada lado conta 1, 2, 3; o
 * botão Girar (ou arrastar, ou tocar na figura) vira a ponta; “ainda tem quantos lados?” nas
 * cartas. Contar e girar a tela guia sozinha (não há erro); a carta confere.
 * M2: figuras soltas; tocar em todos os triângulos, até os que viraram. A figura que não é
 * triângulo confere na hora (o porquê: os lados piscam contados, ou o círculo sem lado reto).
 */
const ponto = (max: number) => z.tuple([xint(0, max), xint(0, max)]).readonly()
export const AULA_GIRA_FORMAS = ['triangulo', 'quadrado', 'retangulo', 'circulo'] as const
export const AULA_GIRA_CORES = ['laranja', 'azul', 'rosa', 'ciano', 'roxo', 'verde'] as const
const giraFigura = z
  .strictObject({
    forma: z.enum(AULA_GIRA_FORMAS),
    /** Os cantos numa caixa de 200 × 180 (o círculo não tem). */
    pontos: z.array(ponto(200)).min(3).max(4).readonly().optional(),
    cor: z.enum(AULA_GIRA_CORES),
    /** O nome para o leitor de tela (“triângulo deitado”). */
    nome: xshortText,
  })
  .readonly()
const giraConfig = z
  .strictObject({
    mechanic: z.literal('aula_gira'),
    momento,
    /** M1: os cantos da figura grande que gira (numa caixa de 420 × 420). */
    pontos: z.array(ponto(420)).min(3).max(4).readonly().optional(),
    /** M1: as cartas de “ainda tem quantos lados?”. */
    cartas: cartas.optional(),
    /** M2: as figuras soltas, em linhas de três. */
    figuras: z.array(giraFigura).min(3).max(6).readonly().optional(),
    card: z.never().optional(),
  })
  .readonly()
const giraPlay = z
  .strictObject({
    mechanic: z.literal('aula_gira'),
    /** M1: os lados tocados desde o último giro, na ordem (o mesmo lado não conta duas vezes). */
    lados: indices(3, 4),
    /** M1: quantas vezes a figura girou (um quarto de volta cada, para qualquer lado). */
    giro: xint(0, 12),
    /** M1: a carta de “quantos lados”. */
    resposta: xint(1, 9).nullable(),
    /** M2: as figuras tocadas como triângulo, na ordem. */
    achados: indices(5, 6),
  })
  .readonly()
const giraSolution = z
  .strictObject({
    mechanic: z.literal('aula_gira'),
    /** M1: quantos lados a figura tem. */
    lados: xint(3, 4).optional(),
    /** M2: as figuras que são triângulos. */
    triangulos: indices(5, 6).optional(),
    explanation: xexplanation,
    card: z.never().optional(),
  })
  .readonly()
type GiraConfig = z.infer<typeof giraConfig>

/** As figuras de três lados retos (público: o desenho mostra). */
export function aulaGiraTriangulos(config: Readonly<{ figuras?: GiraConfig['figuras'] }>) {
  return (config.figuras ?? []).flatMap((figura, i) =>
    figura.forma === 'triangulo' && figura.pontos?.length === 3 ? [i] : [],
  )
}

const gira = defineExplorador(
  { config: giraConfig, play: giraPlay, solution: giraSolution },
  {
    label: 'A forma continua quando gira',
    guide: {
      skill: 'Girar não muda os lados de uma figura',
      home: 'Recortem um triângulo de papel. Contem os lados, girem a folha e contem de novo: continuam três.',
    },
    configIssue(config) {
      if (config.momento === 1) {
        if (!config.pontos || !config.cartas)
          return [['pontos'], 'O momento 1 tem a figura que gira e as cartas.']
        if (config.figuras) return [['figuras'], 'As figuras soltas são do momento 2.']
        return null
      }
      if (!config.figuras) return [['figuras'], 'O momento 2 tem as figuras soltas.']
      if (config.pontos || config.cartas)
        return [['pontos'], 'A figura que gira e as cartas são do momento 1.']
      for (const [i, figura] of config.figuras.entries()) {
        const cantos = figura.pontos?.length ?? 0
        const certo = figura.forma === 'circulo' ? 0 : figura.forma === 'triangulo' ? 3 : 4
        if (cantos !== certo)
          return [['figuras', String(i), 'pontos'], 'Os cantos não combinam com a forma.']
      }
      const tri = aulaGiraTriangulos(config).length
      if (!tri || tri === config.figuras.length)
        return [['figuras'], 'Misture triângulos e outras figuras.']
      return null
    },
    solutionIssue(config, solution) {
      if (config.momento === 1) {
        const lados = config.pontos?.length ?? 0
        if (solution.lados !== lados || solution.triangulos)
          return 'Os lados da solução não batem com a figura.'
        if (!config.cartas?.includes(lados))
          return 'A resposta certa precisa estar entre as cartas.'
        return null
      }
      const certos = aulaGiraTriangulos(config)
      const dados = [...(solution.triangulos ?? [])].sort((a, b) => a - b)
      if (solution.lados !== undefined || dados.join() !== certos.join())
        return 'Os triângulos da solução não batem com as figuras.'
      return null
    },
    initialPlay: () => ({ mechanic: 'aula_gira', lados: [], giro: 0, resposta: null, achados: [] }),
    playIssue(config, play) {
      if (config.momento === 1) {
        if (play.achados.length) return 'O momento 1 não tem figuras soltas.'
        if (play.lados.some((lado) => lado >= (config.pontos?.length ?? 0)))
          return 'Lado desconhecido.'
        if (play.resposta !== null && !config.cartas?.includes(play.resposta))
          return 'Carta desconhecida.'
        return null
      }
      if (play.lados.length || play.giro || play.resposta !== null)
        return 'O momento 2 não gira nem tem cartas.'
      if (play.achados.some((i) => i >= (config.figuras?.length ?? 0)))
        return 'Figura desconhecida.'
      return null
    },
    answered: (config, play) =>
      config.momento === 1 ? play.resposta !== null : play.achados.length > 0,
    evaluate(config, solution, play) {
      if (config.momento === 1) {
        const lados = solution.lados ?? 3
        const carta = play.resposta === null ? '' : `; carta ${play.resposta}`
        const resumo = `Contou ${play.lados.length} lados; girou ${play.giro}${carta}.`
        if (play.resposta === null) {
          if (play.giro === 0 && play.lados.length < lados)
            return xnotYet('Toque em cada lado do triângulo. Vamos contar!', resumo, ['etapa-1'])
          if (play.giro === 0)
            return xnotYet(`${maiuscula(palavra(lados))} lados! Agora gire o triângulo.`, resumo, [
              'etapa-2',
            ])
          return xnotYet('A ponta virou para outro lado. Ainda tem quantos lados?', resumo, [
            'etapa-3',
          ])
        }
        if (play.giro === 0) return xnotYet('Primeiro gire o triângulo.', resumo, ['etapa-2'])
        if (play.resposta === lados) return xok(solution.explanation, resumo)
        return xnotYet('Conte de novo tocando nos lados.', resumo, [
          `carta-${play.resposta}`,
          'recontar',
        ])
      }
      const figuras = config.figuras ?? []
      const triangulos = solution.triangulos ?? []
      const nomes = play.achados.map((i) => figuras[i]?.nome ?? String(i))
      const resumo = `Tocou: ${nomes.join(', ') || 'nada'}.`
      const errada = play.achados.find((i) => !triangulos.includes(i))
      if (errada !== undefined) {
        const cantos = figuras[errada]?.pontos?.length ?? 0
        if (!cantos)
          return xnotYet('Esse não tem lado reto.', resumo, [`figura-${errada}`, 'sem-lado'])
        return xnotYet(`Esse tem ${palavra(cantos)} lados.`, resumo, [
          `figura-${errada}`,
          'contar-lados',
        ])
      }
      const faltam = triangulos.length - play.achados.length
      if (faltam <= 0) return xok(solution.explanation, resumo)
      if (!play.achados.length)
        return xnotYet('Toque em todos os triângulos, até os que viraram.', resumo)
      return xnotYet(
        faltam === 1
          ? 'Mais um! Falta um.'
          : `Isso! Três lados: triângulo. Faltam ${palavra(faltam)}.`,
        resumo,
      )
    },
    hasCheckButton: () => false,
    // M1: a carta confere. M2: confere a figura que não é triângulo (o porquê) e o último triângulo.
    decides(config, before, after) {
      if (config.momento === 1) return mudou(before.resposta, after.resposta)
      if (after.achados.length <= before.achados.length) return false
      const triangulos = aulaGiraTriangulos(config)
      const nova = after.achados.at(-1) ?? -1
      if (!triangulos.includes(nova)) return true
      return triangulos.every((i) => after.achados.includes(i))
    },
  },
)

// ── A06 · Do começo até o destino ───────────────────────────────────────────────────────────
/**
 * Uma fileira de pedras no rio; a Debinha está na pedra do começo. “Avance N espaços”: arrastar a
 * Debinha (ou tocar na pedra) até onde ela chega. Ela pula pedra por pedra contando os passos e só
 * então confere; a pedra do começo não é passo.
 */
const passosConfig = z
  .strictObject({
    mechanic: z.literal('aula_passos'),
    momento,
    /** Quantas pedras na fileira. */
    pedras: xint(3, 9),
    /** A pedra do começo (0 = a primeira). */
    inicio: xint(0, 7),
    /** Quantos espaços avançar (a placa com os pezinhos). */
    passos: xint(1, 8),
    card: z.never().optional(),
  })
  .readonly()
const passosPlay = z
  .strictObject({
    mechanic: z.literal('aula_passos'),
    /** A pedra onde a criança deixou a Debinha. */
    pedra: xint(0, 8).nullable(),
  })
  .readonly()
const passosSolution = z
  .strictObject({
    mechanic: z.literal('aula_passos'),
    /** A pedra onde ela chega (o começo mais os passos). */
    chegada: xint(0, 8),
    explanation: xexplanation,
    card: z.never().optional(),
  })
  .readonly()

/** “um passo”, “dois passos”… */
export const aulaPassosTexto = (k: number) => (k === 1 ? 'um passo' : `${palavra(k)} passos`)

const passos = defineExplorador(
  { config: passosConfig, play: passosPlay, solution: passosSolution },
  {
    label: 'Do começo até o destino',
    guide: {
      skill: 'Contar os passos, e não o lugar de partida',
      home: 'Numa fila de almofadas, a criança fica na primeira e avança dois pulos: “um passo, dois passos”. A almofada do começo não conta.',
    },
    configIssue(config) {
      if (config.inicio + config.passos >= config.pedras)
        return [['passos'], 'A Debinha precisa chegar numa pedra da fileira.']
      return null
    },
    solutionIssue(config, solution) {
      if (solution.chegada !== config.inicio + config.passos)
        return 'A chegada não é o começo mais os passos.'
      return null
    },
    initialPlay: () => ({ mechanic: 'aula_passos', pedra: null }),
    playIssue(config, play) {
      if (play.pedra !== null && play.pedra >= config.pedras) return 'Pedra fora da fileira.'
      return null
    },
    answered: (_config, play) => play.pedra !== null,
    evaluate(config, solution, play) {
      const pedir = `Avance ${palavra(config.passos)} espaços: leve a Debinha até onde ela chega.`
      if (play.pedra === null) return xnotYet(pedir, 'Sem pedra.')
      const k = play.pedra - config.inicio
      const resumo = `Pedra ${play.pedra + 1}: ${k} passos.`
      if (play.pedra === solution.chegada) return xok(solution.explanation, resumo)
      const pedra = `pedra-${play.pedra}`
      if (k === 0)
        return xnotYet('Essa é a pedra do começo. Aqui ela ainda não deu nenhum passo.', resumo, [
          'comeco',
        ])
      if (k < 0) return xnotYet('A Debinha só anda para a frente.', resumo, [pedra])
      if (k === config.passos - 1)
        return xnotYet(
          `Daqui ela deu só ${aulaPassosTexto(k)}. A pedra do começo não é passo.`,
          resumo,
          [pedra, 'comeco'],
        )
      if (k > config.passos)
        return xnotYet(
          `Aqui já são ${aulaPassosTexto(k)}. Era para avançar ${palavra(config.passos)}.`,
          resumo,
          [pedra, 'passou'],
        )
      return xnotYet(
        `Aqui são só ${aulaPassosTexto(k)}. Era para avançar ${palavra(config.passos)}.`,
        resumo,
        [pedra],
      )
    },
    hasCheckButton: () => false,
    decides: (_config, before, after) => mudou(before.pedra, after.pedra),
  },
)

// ── A07 · Peças que formam outra figura ─────────────────────────────────────────────────────
/**
 * Uma malha com o lugar tracejado (o retângulo a cobrir) e as peças retangulares na bandeja.
 * Arrastar encaixa na malha; tocar escolhe, tocar de novo gira, tocar numa casa leva a peça. Confere
 * a cada mudança que deixa uma peça em cima da outra, fora da borda, ou cobre tudo sem buraco.
 */
export const AULA_MONTAR_CORES = ['laranja', 'azul', 'rosa', 'verde'] as const
const montarConfig = z
  .strictObject({
    mechanic: z.literal('aula_montar'),
    momento,
    /** A malha: colunas e linhas. */
    grade: z.tuple([xint(2, 6), xint(2, 5)]).readonly(),
    /** O lugar tracejado: canto (x, y) e tamanho (w × h) em casas. */
    alvo: z.strictObject({ x: xint(0, 5), y: xint(0, 4), w: xint(1, 6), h: xint(1, 5) }).readonly(),
    /** As peças na bandeja, como começam (largura × altura em casas). */
    pecas: z
      .array(
        z.strictObject({ w: xint(1, 3), h: xint(1, 3), cor: z.enum(AULA_MONTAR_CORES) }).readonly(),
      )
      .min(1)
      .max(4)
      .readonly(),
    card: z.never().optional(),
  })
  .readonly()
const montarPeca = z
  .strictObject({
    /** A casa do canto de cima à esquerda, ou `null` na bandeja. */
    casa: z
      .tuple([xint(0, 5), xint(0, 4)])
      .readonly()
      .nullable(),
    /** Girou um quarto de volta (troca largura e altura). */
    girada: z.boolean(),
  })
  .readonly()
const montarPlay = z
  .strictObject({
    mechanic: z.literal('aula_montar'),
    pecas: z.array(montarPeca).max(4).readonly(),
  })
  .readonly()
const montarSolution = z
  .strictObject({
    mechanic: z.literal('aula_montar'),
    explanation: xexplanation,
    card: z.never().optional(),
  })
  .readonly()
type MontarConfig = z.infer<typeof montarConfig>
type MontarPlay = z.infer<typeof montarPlay>

/** O tamanho da peça `i` como está (girada troca largura e altura). */
export function aulaMontarTamanho(config: MontarConfig, play: MontarPlay, i: number) {
  const peca = config.pecas[i]
  if (!peca) return { w: 1, h: 1 }
  return play.pecas[i]?.girada ? { w: peca.h, h: peca.w } : { w: peca.w, h: peca.h }
}

/** As casas da malha (`"x,y"`) que a peça `i` cobre (nenhuma na bandeja). */
export function aulaMontarCasas(config: MontarConfig, play: MontarPlay, i: number) {
  const casa = play.pecas[i]?.casa
  if (!casa) return []
  const { w, h } = aulaMontarTamanho(config, play, i)
  const casas: string[] = []
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) casas.push(`${casa[0] + x},${casa[1] + y}`)
  return casas
}

/**
 * Como está a montagem (público: a tela pinta o vermelho e o laranja na hora): as casas com duas
 * peças, as fora do lugar tracejado e as do lugar ainda vazias.
 */
export function aulaMontarEstado(config: MontarConfig, play: MontarPlay) {
  const conta = new Map<string, number>()
  config.pecas.forEach((_, i) => {
    for (const casa of aulaMontarCasas(config, play, i)) conta.set(casa, (conta.get(casa) ?? 0) + 1)
  })
  const { x, y, w, h } = config.alvo
  const alvo = new Set<string>()
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) alvo.add(`${x + i},${y + j}`)
  const dupla = [...conta].filter(([, n]) => n > 1).map(([casa]) => casa)
  const fora = [...conta.keys()].filter((casa) => !alvo.has(casa) && !dupla.includes(casa))
  const faltam = [...alvo].filter((casa) => !conta.has(casa))
  const situacao: 'dupla' | 'fora' | 'cheio' | 'montando' = dupla.length
    ? 'dupla'
    : fora.length
      ? 'fora'
      : faltam.length
        ? 'montando'
        : 'cheio'
  return { dupla, fora, faltam, situacao }
}

/** As peças cobrem o lugar tracejado de algum jeito (girando ou não)? Busca pequena. */
function montarTemJeito(config: MontarConfig): boolean {
  const { w, h } = config.alvo
  const cheio = Array.from({ length: h }, () => Array<boolean>(w).fill(false))
  const usadas = config.pecas.map(() => false)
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
    for (const [k, peca] of config.pecas.entries()) {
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

const montar = defineExplorador(
  { config: montarConfig, play: montarPlay, solution: montarSolution },
  {
    label: 'Peças que formam outra figura',
    guide: {
      skill: 'Juntar peças sem buraco e sem sobrepor',
      home: 'Com dois retângulos de papel iguais, montem um retângulo maior. Perguntem: ficou buraco? Uma ficou em cima da outra?',
    },
    configIssue(config) {
      const [cols, rows] = config.grade
      const { x, y, w, h } = config.alvo
      if (x + w > cols || y + h > rows) return [['alvo'], 'O lugar tracejado sai da malha.']
      const area = config.pecas.reduce((soma, peca) => soma + peca.w * peca.h, 0)
      if (area !== w * h) return [['pecas'], 'As peças precisam ter a área do lugar tracejado.']
      if (config.pecas.some((peca) => Math.max(peca.w, peca.h) > Math.min(cols, rows)))
        return [['pecas'], 'Cada peça precisa caber na malha, em pé e deitada.']
      if (!montarTemJeito(config)) return [['pecas'], 'As peças não cobrem o lugar tracejado.']
      return null
    },
    initialPlay: (config) => ({
      mechanic: 'aula_montar',
      pecas: config.pecas.map(() => ({ casa: null, girada: false })),
    }),
    playIssue(config, play) {
      if (play.pecas.length !== config.pecas.length) return 'As peças não batem com a bandeja.'
      const [cols, rows] = config.grade
      for (const [i, peca] of play.pecas.entries()) {
        if (!peca.casa) continue
        const { w, h } = aulaMontarTamanho(config, play, i)
        if (peca.casa[0] + w > cols || peca.casa[1] + h > rows) return 'Peça fora da malha.'
      }
      return null
    },
    answered: (_config, play) => play.pecas.some((peca) => peca.casa !== null),
    evaluate(config, solution, play) {
      const estado = aulaMontarEstado(config, play)
      const postas = play.pecas.filter((peca) => peca.casa).length
      const giradas = play.pecas.filter((peca) => peca.girada).length
      const resumo = `${postas} de ${config.pecas.length} peças na malha; ${giradas} giradas.`
      const casas = (lista: readonly string[]) =>
        lista.map((casa) => `casa-${casa.replace(',', '-')}`)
      if (estado.situacao === 'dupla')
        return xnotYet('Uma ficou em cima da outra. Olhe o vermelho.', resumo, [
          'dupla',
          ...casas(estado.dupla),
        ])
      if (estado.situacao === 'fora')
        return xnotYet('Saiu da borda. Cubra só o lugar tracejado.', resumo, [
          'fora',
          ...casas(estado.fora),
        ])
      if (estado.situacao === 'montando')
        return xnotYet(
          postas < config.pecas.length
            ? 'Ponha todas as peças no lugar tracejado.'
            : 'Ficou buraco. Cubra todo o lugar tracejado.',
          resumo,
          ['buraco', ...casas(estado.faltam)],
        )
      return xok(solution.explanation, resumo)
    },
    hasCheckButton: () => false,
    // Confere cada mudança que deixa uma peça em cima da outra, fora da borda, ou cobre tudo.
    decides(config, before, after) {
      if (JSON.stringify(before.pecas) === JSON.stringify(after.pecas)) return false
      return aulaMontarEstado(config, after).situacao !== 'montando'
    },
  },
)

// ── A08 · Comparar com o mesmo começo ───────────────────────────────────────────────────────
/**
 * Duas fitas e a linha de partida. M1: a fita mais curta começa bem à frente (parece maior);
 * encostar as duas na linha (arrastar ou tocar) abre o passo 2 (`etapa-2`): tocar na mais
 * comprida. M2: as fitas já na linha; medir com blocos iguais (arrastar do montinho ou tocar na
 * fita) abre as cartas (`etapa-2`): quantos blocos a mais a maior tem.
 */
/** Até onde a mesa vai, em blocos, a partir da linha de partida. */
export const AULA_FITAS_MESA = 11
export const AULA_FITAS_CORES = ['verde', 'rosa'] as const
const fitasConfig = z
  .strictObject({
    mechanic: z.literal('aula_fitas'),
    momento,
    /** As duas fitas, de cima para baixo: quantos blocos cobre, onde começa e a cor. */
    fitas: z
      .array(
        z
          .strictObject({
            tamanho: xint(1, 9),
            /** Quantos blocos depois da linha de partida ela começa. */
            inicio: xint(0, 10),
            cor: z.enum(AULA_FITAS_CORES),
          })
          .readonly(),
      )
      .length(2)
      .readonly(),
    /** M2: as cartas de “quantos blocos a mais?”. */
    cartas: cartas.optional(),
    card: z.never().optional(),
  })
  .readonly()
const fitasPlay = z
  .strictObject({
    mechanic: z.literal('aula_fitas'),
    /** Onde cada fita começa, em décimos de bloco depois da linha (0 = encostada). */
    onde: z.array(xint(0, 100)).length(2).readonly(),
    /** M1: a fita tocada como a mais comprida. */
    escolha: xint(0, 1).nullable(),
    /** M2: quantos blocos debaixo de cada fita. */
    blocos: z.array(xint(0, 9)).length(2).readonly(),
    /** M2: a carta de “quantos a mais”. */
    resposta: xint(1, 9).nullable(),
  })
  .readonly()
const fitasSolution = z
  .strictObject({
    mechanic: z.literal('aula_fitas'),
    /** M1: a fita mais comprida (0 = a de cima). */
    maisComprida: xint(0, 1).optional(),
    /** M2: quantos blocos a maior tem a mais. */
    diferenca: xint(1, 8).optional(),
    explanation: xexplanation,
    card: z.never().optional(),
  })
  .readonly()
type FitasConfig = z.infer<typeof fitasConfig>
type FitasPlay = z.infer<typeof fitasPlay>

/** As duas fitas encostadas na linha de partida. */
export const aulaFitasAlinhadas = (play: Readonly<{ onde: readonly number[] }>) =>
  play.onde.every((onde) => onde === 0)
/** As duas fitas medidas: os blocos chegam à ponta de cada uma. */
export const aulaFitasMedidas = (config: FitasConfig, play: FitasPlay) =>
  config.fitas.every((fita, i) => play.blocos[i] === fita.tamanho)

const fitas = defineExplorador(
  { config: fitasConfig, play: fitasPlay, solution: fitasSolution },
  {
    label: 'Comparar com o mesmo começo',
    guide: {
      skill: 'Comparar comprimentos com o mesmo começo',
      home: 'Comparem dois lápis ou dois barbantes: primeiro encostem as pontas na mesma linha, depois olhem qual vai mais longe.',
    },
    configIssue(config) {
      const [a, b] = config.fitas
      if (!a || !b) return [['fitas'], 'São duas fitas.']
      if (a.tamanho === b.tamanho) return [['fitas'], 'As fitas têm tamanhos diferentes.']
      if (config.fitas.some((fita) => fita.inicio + fita.tamanho > AULA_FITAS_MESA))
        return [['fitas'], 'A fita sai da mesa.']
      if (config.momento === 1) {
        if (config.cartas) return [['cartas'], 'As cartas são do momento 2.']
        if (a.inicio === 0 && b.inicio === 0)
          return [['fitas'], 'No momento 1 as fitas começam fora da linha.']
        return null
      }
      if (!config.cartas) return [['cartas'], 'O momento 2 tem as cartas.']
      if (config.fitas.some((fita) => fita.inicio !== 0))
        return [['fitas'], 'No momento 2 as fitas já começam na linha.']
      return null
    },
    solutionIssue(config, solution) {
      const [a, b] = config.fitas
      if (!a || !b) return null
      if (config.momento === 1) {
        if (solution.maisComprida !== (a.tamanho > b.tamanho ? 0 : 1))
          return 'A mais comprida da solução não bate com as fitas.'
        return null
      }
      const diferenca = Math.abs(a.tamanho - b.tamanho)
      if (solution.diferenca !== diferenca) return 'A diferença não bate com as fitas.'
      if (!config.cartas?.includes(diferenca))
        return 'A resposta certa precisa estar entre as cartas.'
      return null
    },
    initialPlay: (config) => ({
      mechanic: 'aula_fitas',
      onde: config.fitas.map((fita) => fita.inicio * 10),
      escolha: null,
      blocos: [0, 0],
      resposta: null,
    }),
    playIssue(config, play) {
      if (
        config.fitas.some((fita, i) => (play.onde[i] ?? 0) > (AULA_FITAS_MESA - fita.tamanho) * 10)
      )
        return 'A fita saiu da mesa.'
      if (config.momento === 1) {
        if (play.blocos.some(Boolean) || play.resposta !== null)
          return 'O momento 1 não tem blocos nem cartas.'
        return null
      }
      if (!aulaFitasAlinhadas(play) || play.escolha !== null)
        return 'No momento 2 as fitas não mudam.'
      if (config.fitas.some((fita, i) => (play.blocos[i] ?? 0) > fita.tamanho))
        return 'Bloco além da ponta da fita.'
      if (play.resposta !== null && !config.cartas?.includes(play.resposta))
        return 'Carta desconhecida.'
      return null
    },
    answered: (config, play) =>
      // O passo que abre o próximo também é enviado (o servidor recusa jogada sem resposta).
      config.momento === 1
        ? play.escolha !== null || aulaFitasAlinhadas(play)
        : play.resposta !== null || aulaFitasMedidas(config, play),
    evaluate(config, solution, play) {
      const [a, b] = config.fitas
      if (!a || !b) return xnotYet('Olhe as fitas.', 'Sem fitas.')
      if (config.momento === 1) {
        const tocou =
          play.escolha === null ? '' : `; tocou na de ${config.fitas[play.escolha]?.tamanho}`
        const resumo = `${aulaFitasAlinhadas(play) ? 'As duas na linha' : 'Fora da linha'}${tocou}.`
        if (!aulaFitasAlinhadas(play))
          return xnotYet('Encoste as duas fitas na linha de partida.', resumo, ['etapa-1'])
        if (play.escolha === null)
          return xnotYet('As duas começam na linha. Agora toque na fita mais comprida.', resumo, [
            'etapa-2',
          ])
        if (play.escolha === solution.maisComprida) return xok(solution.explanation, resumo)
        const tocada = config.fitas[play.escolha]
        const outra = config.fitas[1 - play.escolha]
        return xnotYet(
          tocada && outra && tocada.inicio > outra.inicio
            ? 'Essa acaba antes. Ela parecia maior porque começava mais à frente.'
            : 'Essa acaba antes. Com o mesmo começo, olhe onde cada ponta chega.',
          resumo,
          [`fita-${play.escolha}`, 'fantasma'],
        )
      }
      const carta = play.resposta === null ? '' : `; carta ${play.resposta}`
      const resumo = `Blocos ${play.blocos.join(' e ')}${carta}.`
      if (!aulaFitasMedidas(config, play))
        return xnotYet('Meça as fitas: ponha blocos debaixo de cada uma.', resumo, ['etapa-1'])
      const maior = a.tamanho > b.tamanho ? 0 : 1
      if (play.resposta === null)
        return xnotYet(
          `${maiuscula(palavra(a.tamanho))} e ${palavra(b.tamanho)}. Quantos blocos a ${maior === 1 ? 'segunda' : 'primeira'} fita tem a mais?`,
          resumo,
          ['etapa-2'],
        )
      if (play.resposta === solution.diferenca) return xok(solution.explanation, resumo)
      const grande = Math.max(a.tamanho, b.tamanho)
      const marcas = [`carta-${play.resposta}`, 'guia']
      if (play.resposta === grande)
        return xnotYet(
          `${maiuscula(palavra(grande))} é a fita toda. Quanto ela tem a mais? Olhe depois da linha vermelha.`,
          resumo,
          marcas,
        )
      return xnotYet(
        `Olhe depois da linha vermelha: conte só os blocos que passam da ${maior === 1 ? 'primeira' : 'segunda'} fita.`,
        resumo,
        marcas,
      )
    },
    hasCheckButton: () => false,
    // M1: encostar a última fita na linha (abre o passo 2) e tocar numa fita. M2: o último bloco
    // que mede as duas (abre as cartas) e a carta.
    decides(config, before, after) {
      if (config.momento === 1)
        return (
          (aulaFitasAlinhadas(after) && !aulaFitasAlinhadas(before)) ||
          mudou(before.escolha, after.escolha)
        )
      return (
        (aulaFitasMedidas(config, after) && !aulaFitasMedidas(config, before)) ||
        mudou(before.resposta, after.resposta)
      )
    },
  },
)

export const A2_MECHANICS = ['aula_gira', 'aula_passos', 'aula_montar', 'aula_fitas'] as const
export const A2_CONFIGS = [giraConfig, passosConfig, montarConfig, fitasConfig] as const
export const A2_PLAYS = [giraPlay, passosPlay, montarPlay, fitasPlay] as const
export const A2_SOLUTIONS = [giraSolution, passosSolution, montarSolution, fitasSolution] as const
export const A2_LOGICA = {
  aula_gira: gira,
  aula_passos: passos,
  aula_montar: montar,
  aula_fitas: fitas,
} as const
