import { z } from 'zod'
import type { FaiscaGameEvaluation } from '../evaluate'
import { defineExplorador, xexplanation, xint, xnotYet, xok } from './base'
import {
  K_LACUNA_OUTRO,
  KIT_CONFIG,
  KIT_JOGADA,
  KIT_SOLUCAO,
  type KitLacunaSolucao,
  kAvalia,
  kDigitou,
  kEscolheuPorque,
  kitIssue,
  kitJogadaInicial,
  kitPlayIssue,
  klacuna,
  kregistro,
  kregistroSolucao,
} from './kit-aulas'

/**
 * Inventor · experiências NOVAS das aulas do curso de matemática (11–12 anos), grupo 2: I10 a malha
 * e a distância, I13 a pirâmide no prisma, I16 a urna (canvas de 18/12/2026). Arquivo do agente
 * deste grupo: só ele mexe aqui.
 *
 * Cada aula tem a seção "Faça você" com dois momentos (`momento: 1 | 2`): 1 · como no vídeo (o
 * exemplo da Parte 4, com o registro parcial) e 2 · agora outro caso (a verificação do roteiro,
 * com uma etapa de apoio a menos). Todas usam o kit comum (`./kit-aulas`): o plano, o tema, o
 * registro pelo teclado de toque e o passo do Inventor (prever antes; “Por quê?” depois).
 *
 * As falas, os números e os porquês vêm dos protótipos `I10-Malha`, `I13-Piramide` e `I16-Urna`
 * (`gen-aulas-inv/i10.py`, `i13.py`, `i16.py`). Nenhum tem botão Conferir: o toque que decide já
 * confere. Quando o passo atual está certo e falta o próximo, o avaliador devolve `not_yet` com a
 * fala do próximo passo e a marca `etapa-N` (N = o passo do plano, de 1 em diante). O número
 * errado de uma lacuna devolve o porquê dele (da solução), as marcas `lacuna` e `lacuna-<i>` e o
 * que acende no material (`realce`). As ações que só guiam (andar um passo dentro da malha, pôr
 * uma camada, despejar uma vez, tocar numa peça B) a tela confere sozinha, como no protótipo.
 *
 * A config diz quantas lacunas há, quantas caixas cada uma mostra e quantos algarismos cabem; os
 * números certos e os porquês ficam só na solução.
 */

const momento = z.union([z.literal(1), z.literal(2)])
const PALAVRAS_F = ['zero', 'uma', 'duas', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito']
const palavraF = (n: number) => PALAVRAS_F[n] ?? String(n)
const maiuscula = (texto: string) => `${texto.charAt(0).toUpperCase()}${texto.slice(1)}`
const algarismos = (n: number) => String(n).length
const temNumero = (valores: readonly (number | null)[]) => valores.some((v) => v !== null)
const valorEm = (registro: readonly (number | null)[], i: number) => registro[i] ?? null

// ── O registro parcial (comum às três) ────────────────────────────────────────────────────

/**
 * Uma lacuna do registro como a tela a desenha: `caixas` de algarismo à vista (crescem se a
 * criança digitar mais) e até `max` algarismos (o protótipo deixa digitar o erro provável, como
 * 1600 numa lacuna de 2 caixas).
 */
export const n2Lacuna = z
  .strictObject({ caixas: xint(1, 5), max: xint(1, 5) })
  .readonly()
  .refine((lacuna) => lacuna.caixas <= lacuna.max, { message: 'Mais caixas que algarismos.' })
export type N2Lacuna = z.infer<typeof n2Lacuna>

/**
 * O que acende no material quando a lacuna `lacuna` recebe `valor` (sem `valor`: qualquer outro
 * número errado). A marca entra junto de `lacuna` e `lacuna-<i>`.
 */
const realce = z
  .array(
    z
      .strictObject({
        lacuna: xint(0, 7),
        valor: xint(0, 99_999).optional(),
        marca: z.string().regex(/^[a-z][a-z0-9-]{0,23}$/),
      })
      .readonly(),
  )
  .max(16)
  .readonly()
type Realce = z.infer<typeof realce>

/** As lacunas da config cabem os números certos (a conta vem dos dados públicos). */
function lacunasIssue(
  lacunas: readonly N2Lacuna[],
  certos: readonly number[],
): [string[], string] | null {
  if (lacunas.length !== certos.length) return [['lacunas'], 'Lacunas fora do registro da aula.']
  if (certos.some((certo, i) => algarismos(certo) > (lacunas[i]?.max ?? 0)))
    return [['lacunas'], 'O número certo não cabe na lacuna.']
  return null
}

/** A solução tem uma lacuna para cada lacuna da config, com os números certos, e realces do material. */
function registroSolucaoIssue(
  solucao: readonly KitLacunaSolucao[],
  certos: readonly number[],
  lacunas: readonly N2Lacuna[],
  realces: Realce | undefined,
  marcas: readonly string[],
  mensagem: string,
): string | null {
  if (solucao.length !== certos.length) return 'Uma lacuna da solução para cada lacuna da tela.'
  if (solucao.some((lacuna, i) => lacuna.certo !== certos[i])) return mensagem
  for (const [i, lacuna] of solucao.entries())
    if (lacuna.erros?.some((erro) => algarismos(erro.valor) > (lacunas[i]?.max ?? 0)))
      return 'Os erros previstos cabem na lacuna.'
  if (realces?.some((item) => item.lacuna >= solucao.length || !marcas.includes(item.marca)))
    return 'Cada realce é de uma lacuna e de uma parte do material.'
  return null
}

/** O registro da jogada cabe nas lacunas da config. */
function registroPlayIssue(
  registro: readonly (number | null)[],
  lacunas: readonly N2Lacuna[],
): string | null {
  if (registro.length > lacunas.length) return 'Lacunas demais no registro.'
  for (const [i, valor] of registro.entries())
    if (valor !== null && algarismos(valor) > (lacunas[i]?.max ?? 0))
      return 'Algarismos demais numa lacuna.'
  return null
}

type Lacuna =
  | Readonly<{ tipo: 'certo' }>
  | Readonly<{ tipo: 'falta' }>
  | Readonly<{ tipo: 'errado'; avaliacao: FaiscaGameEvaluation }>

/**
 * Confere a lacuna `indice`: vazia, certa ou errada. A fala do erro: o porquê previsto (solução),
 * senão a `regra` da aula (ex. “19 × 19 = 361”), senão `outro`, senão o porquê genérico. Marcas:
 * `extras`, `lacuna`, `lacuna-<i>` e o realce do material.
 */
function confereLacuna(
  solucao: readonly KitLacunaSolucao[],
  registro: readonly (number | null)[],
  indice: number,
  realces: Realce | undefined,
  extras: readonly string[],
  regra?: (valor: number) => string | null,
): Lacuna {
  const lacuna = solucao[indice]
  const valor = valorEm(registro, indice)
  if (valor === null) return { tipo: 'falta' }
  if (!lacuna || valor === lacuna.certo) return { tipo: 'certo' }
  const fala =
    lacuna.erros?.find((erro) => erro.valor === valor)?.fala ??
    regra?.(valor) ??
    lacuna.outro ??
    K_LACUNA_OUTRO
  const daLacuna = realces?.filter((item) => item.lacuna === indice) ?? []
  const marca = (
    daLacuna.find((item) => item.valor === valor) ??
    daLacuna.find((item) => item.valor === undefined)
  )?.marca
  return {
    tipo: 'errado',
    avaliacao: xnotYet(fala, `Lacuna ${indice + 1}: ${valor}.`, [
      ...extras,
      'lacuna',
      `lacuna-${indice}`,
      ...(marca ? [marca] : []),
    ]),
  }
}

// ── I10 · A malha e a distância ───────────────────────────────────────────────────────────

/** Quantos quadrados a malha tem em cada eixo. */
export const INV_MALHA_QUADRADOS = 5
/** O que acende no material no número errado: os dois lados pela malha, ou os quadrados. */
export const INV_MALHA_REALCES = ['malha', 'quad'] as const

/**
 * A malha com eixos x e y, de `INV_MALHA_QUADRADOS` quadrados, cada um valendo `unidade` (os
 * rótulos). A em (0, 0); B em `alvo` (em quadrados). Botões “→ unidade” e “↑ unidade” andam um
 * quadrado; os passos antigos ficam marcados fraquinhos; “desfazer” volta um. Passar de B em x ou
 * em y avisa (“Passou: x de B é 12.”); chegar ao par trocado, (16, 12), explica o par (x, y) e a
 * tela volta o ponto para A. Em B aparece o triângulo com os lados e os quadrados sobre eles.
 * Registro: com 2 lacunas (momento 1), “12 × 12 + 16 × 16 = ☐☐☐” e “AB = ☐☐”; com 1 (momento 2),
 * só “AB = ☐☐”.
 */
const malhaConfig = z
  .strictObject({
    mechanic: z.literal('aula_inv_malha'),
    momento,
    /** Quanto vale cada quadrado da malha. */
    unidade: xint(1, 20),
    /** B, em quadrados: [para a direita, para cima]. */
    alvo: z.tuple([xint(1, INV_MALHA_QUADRADOS), xint(1, INV_MALHA_QUADRADOS)]).readonly(),
    /** 2 lacunas: a soma dos quadrados e AB; 1: só AB. */
    lacunas: z.array(n2Lacuna).min(1).max(2).readonly(),
    ...KIT_CONFIG,
    /** As experiências das aulas não têm cartão A–E. */
    card: z.never().optional(),
  })
  .readonly()
const malhaPlay = z
  .strictObject({
    mechanic: z.literal('aula_inv_malha'),
    /** Os passos do ponto, na ordem: `x` = um quadrado para a direita, `y` = um para cima. */
    caminho: z.string().regex(/^[xy]{0,10}$/),
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
const malhaSolution = z
  .strictObject({
    mechanic: z.literal('aula_inv_malha'),
    registro: kregistroSolucao,
    realce: realce.optional(),
    explanation: xexplanation,
    ...KIT_SOLUCAO,
    card: z.never().optional(),
  })
  .readonly()
type MalhaConfig = z.infer<typeof malhaConfig>

/** Onde o ponto está (em quadrados), pelos passos. */
export function invMalhaPonto(caminho: string): [number, number] {
  let x = 0
  let y = 0
  for (const passo of caminho) {
    if (passo === 'x') x++
    else y++
  }
  return [x, y]
}
/** Os lados do triângulo (o x e o y de B, nas unidades da malha). */
export const invMalhaLados = (config: Readonly<{ unidade: number; alvo: readonly number[] }>) =>
  [(config.alvo[0] ?? 0) * config.unidade, (config.alvo[1] ?? 0) * config.unidade] as const
/** A distância AB, quando é inteira (a hipotenusa); senão `null`. */
export function invMalhaDistancia(
  config: Readonly<{ unidade: number; alvo: readonly number[] }>,
): number | null {
  const [a, b] = invMalhaLados(config)
  const c = Math.round(Math.sqrt(a * a + b * b))
  return c * c === a * a + b * b ? c : null
}
const malhaCertos = (config: MalhaConfig) => {
  const [a, b] = invMalhaLados(config)
  const c = invMalhaDistancia(config) ?? 0
  return config.lacunas.length === 2 ? [a * a + b * b, c] : [c]
}
/** A regra do número errado em AB: o quadrado dele, perto ou longe de AB × AB. */
export function invMalhaQuadErro(valor: number, alvo: number): string {
  if (valor > 0 && valor < 100 && valor * valor !== alvo)
    return `${valor} × ${valor} = ${valor * valor}${valor * valor < alvo ? `. Ainda falta para ${alvo}.` : `. Passou de ${alvo}.`}`
  return `Procure o número que, vezes ele mesmo, dá ${alvo}.`
}

const malha = defineExplorador(
  { config: malhaConfig, play: malhaPlay, solution: malhaSolution },
  {
    label: 'Inventor · Aula 10 · A malha e a distância',
    guide: {
      skill:
        'Localizar um ponto pelo par (x, y), um eixo de cada vez, e achar a distância pela soma dos quadrados dos lados',
      home: 'Num papel quadriculado, marquem A = (0, 0) e B = (3, 4) andando primeiro para a direita e depois para cima. Meçam a reta AB com uma régua: dá 5 quadrados, e não 7. Por quê? 3 × 3 + 4 × 4 = 5 × 5.',
    },
    configIssue(config) {
      const [ax, ay] = config.alvo
      if (ax === ay) return [['alvo'], 'B fora da diagonal: o par trocado precisa ser outro ponto.']
      if (invMalhaDistancia(config) === null)
        return [['alvo'], 'A distância AB precisa ser um número inteiro.']
      return lacunasIssue(config.lacunas, malhaCertos(config))
    },
    solutionIssue(config, solution) {
      return (
        kitIssue(config, solution) ??
        registroSolucaoIssue(
          solution.registro,
          malhaCertos(config),
          config.lacunas,
          solution.realce,
          INV_MALHA_REALCES,
          'O registro é a soma dos quadrados dos lados e a distância AB.',
        )
      )
    },
    initialPlay: (config) => ({
      mechanic: 'aula_inv_malha',
      caminho: '',
      registro: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      const [x, y] = invMalhaPonto(play.caminho)
      if (x > INV_MALHA_QUADRADOS || y > INV_MALHA_QUADRADOS) return 'A malha acaba antes.'
      const emB = x === config.alvo[0] && y === config.alvo[1]
      if (temNumero(play.registro) && !emB) return 'Primeiro leve o ponto até B.'
      if (
        config.lacunas.length === 2 &&
        valorEm(play.registro, 1) !== null &&
        valorEm(play.registro, 0) === null
      )
        return 'Primeiro a soma dos quadrados.'
      return registroPlayIssue(play.registro, config.lacunas)
    },
    answered: (_config, play) => play.caminho.length > 0 || temNumero(play.registro),
    evaluate(config, solution, play) {
      const u = config.unidade
      const [ax, ay] = config.alvo
      const [x, y] = invMalhaPonto(play.caminho)
      const par = (px: number, py: number) => `(${px * u}, ${py * u})`
      const summary = `Ponto em ${par(x, y)}.`
      const [la, lb] = invMalhaLados(config)
      const jogo = ((): FaiscaGameEvaluation => {
        if (x === ay && y === ax)
          return xnotYet(
            `O par é (x, y): primeiro ${la} para a direita, depois ${lb} para cima.`,
            summary,
            ['trocou', 'etapa-1'],
          )
        if (x > ax) return xnotYet(`Passou: x de B é ${la}. Use desfazer.`, summary, ['etapa-1'])
        if (y > ay) return xnotYet(`Passou: y de B é ${lb}. Use desfazer.`, summary, ['etapa-1'])
        if (x !== ax || y !== ay)
          return xnotYet(
            `Leve o ponto até B = ${par(ax, ay)}. Primeiro x, para a direita; depois y, para cima.`,
            summary,
            ['etapa-1'],
          )
        const soma = la * la + lb * lb
        const quadErro = (v: number) => invMalhaQuadErro(v, soma)
        if (config.lacunas.length === 1) {
          const ab = confereLacuna(
            solution.registro,
            play.registro,
            0,
            solution.realce,
            ['etapa-2'],
            quadErro,
          )
          if (ab.tipo === 'falta')
            return xnotYet(
              `Chegou em B! Os lados medem ${la} e ${lb}. Quanto mede a reta AB?`,
              summary,
              ['etapa-2'],
            )
          if (ab.tipo === 'errado') return ab.avaliacao
          return xok(solution.explanation, `${summary} AB certo.`)
        }
        const quadrados = confereLacuna(solution.registro, play.registro, 0, solution.realce, [
          'etapa-2',
        ])
        if (quadrados.tipo === 'falta')
          return xnotYet(
            `Chegou em B! Os lados medem ${la} e ${lb}. Some os quadrados: ${la * la} + ${lb * lb}.`,
            summary,
            ['etapa-2'],
          )
        if (quadrados.tipo === 'errado') return quadrados.avaliacao
        const ab = confereLacuna(
          solution.registro,
          play.registro,
          1,
          solution.realce,
          ['etapa-3'],
          quadErro,
        )
        if (ab.tipo === 'falta')
          return xnotYet(
            `Isso: AB × AB = ${soma}. Que número vezes ele mesmo dá ${soma}?`,
            summary,
            ['etapa-3'],
          )
        if (ab.tipo === 'errado') return ab.avaliacao
        return xok(solution.explanation, `${summary} Registro certo.`)
      })()
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // Andar até B, passar de B ou chegar ao par trocado decide; andar dentro do caminho e
    // desfazer, a tela guia. Cada número do teclado e o porquê também decidem.
    decides(config, before, after) {
      if (after.caminho.length > before.caminho.length) {
        const [x, y] = invMalhaPonto(after.caminho)
        const [ax, ay] = config.alvo
        if (x > ax || y > ay || (x === ax && y === ay)) return true
      }
      return kDigitou(before.registro, after.registro) || kEscolheuPorque(before, after)
    },
  },
)

// ── I13 · A pirâmide no prisma ────────────────────────────────────────────────────────────

/** O que acende no material no número errado: a área da base, ou o prisma inteiro. */
export const INV_PIRAMIDE_REALCES = ['base', 'prisma'] as const

/**
 * Um prisma (bloco) de base `largura` × `profundidade` e `altura` camadas, em perspectiva, ao lado
 * de uma pirâmide de areia com a MESMA base e a MESMA altura. 1º: “+1 camada” monta o prisma
 * (com 2 lacunas, momento 1, o registro “30 × 2 = ☐☐”). 2º: o prisma vira uma caixa vazia e cada
 * “despejar” enche um terço com a pirâmide (3 enchem). 3º: “60 ÷ 3 = ☐☐” (momento 1) ou o volume
 * da pirâmide direto (momento 2, 1 lacuna).
 */
const piramideConfig = z
  .strictObject({
    mechanic: z.literal('aula_inv_piramide'),
    momento,
    /** A base, em cubinhos: largura (frente) e profundidade. */
    largura: xint(2, 10),
    profundidade: xint(2, 10),
    /** A altura: quantas camadas. */
    altura: xint(1, 3),
    /** 2 lacunas: o prisma e a pirâmide; 1: só o volume da pirâmide. */
    lacunas: z.array(n2Lacuna).min(1).max(2).readonly(),
    ...KIT_CONFIG,
    card: z.never().optional(),
  })
  .readonly()
const piramidePlay = z
  .strictObject({
    mechanic: z.literal('aula_inv_piramide'),
    /** Quantas camadas do prisma já foram postas. */
    camadas: xint(0, 3),
    /** Quantas vezes a pirâmide foi despejada no prisma (3 enchem). */
    despejos: xint(0, 3),
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
const piramideSolution = z
  .strictObject({
    mechanic: z.literal('aula_inv_piramide'),
    registro: kregistroSolucao,
    realce: realce.optional(),
    explanation: xexplanation,
    ...KIT_SOLUCAO,
    card: z.never().optional(),
  })
  .readonly()
type PiramideConfig = z.infer<typeof piramideConfig>

/** A área da base (cubinhos de uma camada). */
export const invPiramideBase = (config: Readonly<{ largura: number; profundidade: number }>) =>
  config.largura * config.profundidade
const piramideCertos = (config: PiramideConfig) => {
  const prisma = invPiramideBase(config) * config.altura
  return config.lacunas.length === 2 ? [prisma, prisma / 3] : [prisma / 3]
}

const piramide = defineExplorador(
  { config: piramideConfig, play: piramidePlay, solution: piramideSolution },
  {
    label: 'Inventor · Aula 13 · A pirâmide no prisma',
    guide: {
      skill:
        'Achar o volume da pirâmide: o prisma de mesma base e mesma altura (base × altura) dividido por 3',
      home: 'Façam um copo em forma de pirâmide e uma caixa de mesma base e altura (papel cartão). Quantas pirâmides de arroz enchem a caixa? Três. Por isso o volume da pirâmide é base × altura ÷ 3.',
    },
    configIssue(config) {
      if ((invPiramideBase(config) * config.altura) % 3)
        return [['altura'], 'O prisma precisa se dividir em 3 partes iguais.']
      return lacunasIssue(config.lacunas, piramideCertos(config))
    },
    solutionIssue(config, solution) {
      return (
        kitIssue(config, solution) ??
        registroSolucaoIssue(
          solution.registro,
          piramideCertos(config),
          config.lacunas,
          solution.realce,
          INV_PIRAMIDE_REALCES,
          'O registro é o prisma (base × altura) e a pirâmide, um terço dele.',
        )
      )
    },
    initialPlay: (config) => ({
      mechanic: 'aula_inv_piramide',
      camadas: 0,
      despejos: 0,
      registro: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      if (play.camadas > config.altura) return 'O prisma tem só as camadas da altura.'
      const pronto = play.camadas === config.altura
      const dois = config.lacunas.length === 2
      if (temNumero(play.registro) && !pronto) return 'Primeiro monte o prisma.'
      if (play.despejos > 0 && (!pronto || (dois && valorEm(play.registro, 0) === null)))
        return 'Primeiro o prisma, depois a pirâmide.'
      const ultima = config.lacunas.length - 1
      if (valorEm(play.registro, ultima) !== null && play.despejos < 3)
        return 'Primeiro encha o prisma com a pirâmide.'
      return registroPlayIssue(play.registro, config.lacunas)
    },
    answered: (_config, play) => play.camadas > 0 || temNumero(play.registro),
    evaluate(config, solution, play) {
      const base = invPiramideBase(config)
      const prisma = base * config.altura
      const camadasTxt = `${maiuscula(palavraF(config.altura))} camadas de ${base}`
      const summary = `${play.camadas} camadas, ${play.despejos} despejos.`
      const jogo = ((): FaiscaGameEvaluation => {
        if (play.camadas < config.altura)
          return xnotYet(
            `Monte o prisma de base ${base} e altura ${config.altura}, uma camada por vez.`,
            summary,
            ['etapa-1'],
          )
        const dois = config.lacunas.length === 2
        if (dois) {
          const lacuna = confereLacuna(solution.registro, play.registro, 0, solution.realce, [
            'etapa-1',
          ])
          if (lacuna.tipo === 'falta')
            return xnotYet(
              `${camadasTxt}. Complete o registro: ${base} × ${config.altura} = ?`,
              summary,
              ['etapa-1'],
            )
          if (lacuna.tipo === 'errado') return lacuna.avaliacao
        }
        if (play.despejos < 3)
          return xnotYet(
            dois
              ? `Isso: ${prisma} cubinhos. Agora o prisma é uma caixa vazia. Despeje a pirâmide.`
              : `${camadasTxt}: o prisma está pronto. Agora o prisma é uma caixa vazia. Despeje a pirâmide cheia de areia.`,
            summary,
            ['etapa-2'],
          )
        const ultima = dois ? 1 : 0
        const volume = confereLacuna(solution.registro, play.registro, ultima, solution.realce, [
          'etapa-3',
        ])
        if (volume.tipo === 'falta')
          return xnotYet(
            dois
              ? `Três pirâmides encheram o prisma! Complete: ${prisma} ÷ 3 = ?`
              : 'Três pirâmides encheram o prisma. Qual é o volume da pirâmide?',
            summary,
            ['etapa-3'],
          )
        if (volume.tipo === 'errado') return volume.avaliacao
        return xok(solution.explanation, `${summary} Volume certo.`)
      })()
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // A última camada e o 3º despejo decidem (abrem o registro ou o próximo passo); a 1ª camada
    // e os primeiros despejos, a tela guia. Cada número do teclado e o porquê também decidem.
    decides: (config, before, after) =>
      (after.camadas === config.altura && before.camadas < config.altura) ||
      (after.despejos === 3 && before.despejos < 3) ||
      kDigitou(before.registro, after.registro) ||
      kEscolheuPorque(before, after),
  },
)

// ── I16 · A urna ──────────────────────────────────────────────────────────────────────────

/** Uma fração: [numerador, denominador]. */
const fracao = z.tuple([xint(0, 99), xint(1, 99)]).readonly()
/** A fração da jogada: o que a criança digitou em cima e embaixo, ou ainda nada. */
const fracaoJogada = z.tuple([klacuna, klacuna]).readonly()
/**
 * A fração na solução: a certa (vale também qualquer fração igual, como 1/21 por 2/42), os erros
 * previstos com o porquê (`igual`: vale para qualquer fração igual àquela, como 2/4 por 1/2) e o
 * porquê de qualquer outra.
 */
const fracaoSolucao = z
  .strictObject({
    certo: fracao,
    erros: z
      .array(
        z
          .strictObject({
            fracao,
            igual: z.boolean().optional(),
            fala: z.string().trim().min(1).max(300),
          })
          .readonly(),
      )
      .max(6)
      .readonly()
      .optional(),
    outro: z.string().trim().min(1).max(300).optional(),
  })
  .readonly()
type FracaoSolucao = z.infer<typeof fracaoSolucao>

/**
 * Uma urna transparente com as peças `urna` (A amarelas, B azuis, na ordem em que aparecem). As
 * frações são lacunas de fração (numerador em cima, denominador embaixo; o teclado preenche uma
 * de cada vez). 1º: “1ª ser A: ☐/☐” (com `primeiraPronta`, ela já vem escrita). 2º: tirar uma A
 * (tocar nela, arrastar para fora ou o botão “tirar uma A”): a peça sai e não volta; tocar numa B
 * a tela recusa. “2ª ser A: ☐/☐”. 3º: “as duas: ☐/☐” (o produto; vale qualquer fração igual).
 * Na fração errada, as marcas `fracao` e `fracao-<k>` (k = 0, 1, 2): ela treme e a tela a limpa.
 */
const urnaConfig = z
  .strictObject({
    mechanic: z.literal('aula_inv_urna'),
    momento,
    /** As peças da urna, na ordem em que aparecem (de baixo para cima, 3 por fileira). */
    urna: z.string().regex(/^[AB]{3,12}$/),
    /** A 1ª fração já vem escrita (uma etapa de apoio a menos). */
    primeiraPronta: z.boolean(),
    ...KIT_CONFIG,
    card: z.never().optional(),
  })
  .readonly()
const urnaPlay = z
  .strictObject({
    mechanic: z.literal('aula_inv_urna'),
    /** A peça A que saiu da urna (índice em `urna`), ou ainda nenhuma. */
    tirada: xint(0, 11).nullable(),
    /** As três frações (a 1ª, a 2ª, as duas). */
    fracoes: z.tuple([fracaoJogada, fracaoJogada, fracaoJogada]).readonly(),
    ...KIT_JOGADA,
  })
  .readonly()
const urnaSolution = z
  .strictObject({
    mechanic: z.literal('aula_inv_urna'),
    fracoes: z.tuple([fracaoSolucao, fracaoSolucao, fracaoSolucao]).readonly(),
    explanation: xexplanation,
    ...KIT_SOLUCAO,
    card: z.never().optional(),
  })
  .readonly()
type FracaoJogada = z.infer<typeof fracaoJogada>

/** Quantas A, quantas B e quantas peças ao todo. */
export function invUrnaConta(urna: string): Readonly<{ a: number; b: number; total: number }> {
  const a = [...urna].filter((peca) => peca === 'A').length
  return { a, b: urna.length - a, total: urna.length }
}
/** As frações da urna: a 1ª A, a 2ª A depois de uma A sair, e o produto. */
export function invUrnaFracoes(
  urna: string,
): readonly [readonly [number, number], readonly [number, number], readonly [number, number]] {
  const { a, total } = invUrnaConta(urna)
  return [
    [a, total],
    [a - 1, total - 1],
    [a * (a - 1), total * (total - 1)],
  ]
}
/** As duas frações são iguais (n/d = m/e). */
export const invFracaoIgual = (x: readonly number[], y: readonly number[]) =>
  (x[0] ?? 0) * (y[1] ?? 0) === (y[0] ?? 0) * (x[1] ?? 0)
/** A fração da jogada está completa (em cima e embaixo). */
export const invUrnaCheia = (par: readonly (number | null)[]): par is readonly [number, number] =>
  par[0] != null && par[1] != null

/** O porquê da fração errada `par` na fração `k` (os erros previstos, a regra do produto, outro). */
function urnaFala(
  solucao: readonly FracaoSolucao[],
  k: number,
  par: readonly [number, number],
): string {
  const sol = solucao[k]
  const prevista = sol?.erros?.find((erro) =>
    erro.igual
      ? invFracaoIgual(par, erro.fracao)
      : erro.fracao[0] === par[0] && erro.fracao[1] === par[1],
  )
  if (prevista) return prevista.fala
  if (k === 2) {
    const [a1, b1] = solucao[0]?.certo ?? [0, 1]
    const [a2, b2] = solucao[1]?.certo ?? [0, 1]
    const [n, d] = par
    if (n === a1 + a2 && d === b1 + b2)
      return `Não se somam frações aqui: multiplique. Em cima ${a1} × ${a2}, embaixo ${b1} × ${b2}.`
    if (n === a1 * a2) return `Em cima está certo. Embaixo também multiplica: ${b1} × ${b2}.`
    if (d === b1 * b2) return `Embaixo está certo. Em cima também multiplica: ${a1} × ${a2}.`
    return `Multiplique: em cima ${a1} × ${a2}, embaixo ${b1} × ${b2}.`
  }
  return sol?.outro ?? K_LACUNA_OUTRO
}

const SEM_FRACAO: FracaoJogada = [null, null]

const urna = defineExplorador(
  { config: urnaConfig, play: urnaPlay, solution: urnaSolution },
  {
    label: 'Inventor · Aula 16 · A urna',
    guide: {
      skill:
        'Calcular a chance de duas retiradas sem reposição: a urna muda depois da 1ª, e as duas chances se multiplicam',
      home: 'Ponham 2 tampinhas amarelas e 5 azuis num saco. Qual a chance de tirar uma amarela? 2 em 7. Tirem uma amarela e não devolvam: e agora? 1 em 6. As duas seguidas: 2/7 × 1/6.',
    },
    configIssue(config) {
      const { a, b } = invUrnaConta(config.urna)
      if (a < 2) return [['urna'], 'A urna precisa de pelo menos duas A.']
      if (b < 1) return [['urna'], 'A urna precisa de alguma B.']
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      const certas = invUrnaFracoes(config.urna)
      for (const [k, sol] of solution.fracoes.entries()) {
        const certa = certas[k] ?? [0, 1]
        const bate =
          k < 2
            ? sol.certo[0] === certa[0] && sol.certo[1] === certa[1]
            : invFracaoIgual(sol.certo, certa)
        if (!bate)
          return 'As frações certas são as da urna: a 1ª A, a 2ª A sem reposição e o produto.'
        if (sol.erros?.some((erro) => invFracaoIgual(erro.fracao, sol.certo)))
          return 'Um erro previsto não pode ser igual à fração certa.'
      }
      return null
    },
    initialPlay: (config) => ({
      mechanic: 'aula_inv_urna',
      tirada: null,
      fracoes: [SEM_FRACAO, SEM_FRACAO, SEM_FRACAO],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      const [f1, f2, f3] = play.fracoes
      if (play.fracoes.some((par) => par[1] === 0)) return 'Embaixo não pode ficar 0.'
      if (play.fracoes.some((par) => par.some((v) => v !== null && v > 99)))
        return 'Algarismos demais numa fração.'
      if (config.primeiraPronta && (f1[0] !== null || f1[1] !== null))
        return 'A 1ª fração já vem escrita.'
      if (play.tirada !== null) {
        if (config.urna[play.tirada] !== 'A') return 'A peça que sai é uma A.'
        if (!config.primeiraPronta && !invUrnaCheia(f1)) return 'Primeiro a chance da 1ª retirada.'
      }
      if ((f2[0] !== null || f2[1] !== null) && play.tirada === null)
        return 'Primeiro tire uma A da urna.'
      if ((f3[0] !== null || f3[1] !== null) && !invUrnaCheia(f2)) return 'Primeiro a 2ª retirada.'
      return null
    },
    answered: (_config, play) =>
      play.tirada !== null || play.fracoes.some((par) => par[0] !== null || par[1] !== null),
    evaluate(config, solution, play) {
      const { a, b, total } = invUrnaConta(config.urna)
      const summary = `${play.fracoes
        .map((par) => `${par[0] ?? '?'}/${par[1] ?? '?'}`)
        .join(', ')}; ${play.tirada === null ? 'nenhuma peça fora' : 'uma A fora'}.`
      const confere = (k: 0 | 1 | 2, etapa: string, falta: string): FaiscaGameEvaluation | null => {
        const par = play.fracoes[k]
        const sol = solution.fracoes[k]
        if (!invUrnaCheia(par)) return xnotYet(falta, summary, [etapa])
        if (invFracaoIgual(par, sol.certo)) return null
        return xnotYet(urnaFala(solution.fracoes, k, par), summary, [
          etapa,
          'fracao',
          `fracao-${k}`,
        ])
      }
      const jogo = ((): FaiscaGameEvaluation => {
        if (!config.primeiraPronta) {
          const primeira = confere(
            0,
            'etapa-1',
            'Na urna há peças A e B. Qual é a chance de a 1ª ser A? Complete a fração.',
          )
          if (primeira) return primeira
          if (play.tirada === null)
            return xnotYet(`Isso: ${a} A em ${total} peças. Agora tire uma A da urna.`, summary, [
              'etapa-2',
            ])
        } else if (play.tirada === null)
          return xnotYet(
            `Agora ${a} A e ${b} B. A 1ª ser A: ${a}/${total}. Tire uma A da urna.`,
            summary,
            ['etapa-1'],
          )
        const segunda = confere(
          1,
          'etapa-2',
          'A A saiu e não volta. Qual é a chance de a 2ª ser A?',
        )
        if (segunda) return segunda
        const duas = confere(2, 'etapa-3', 'E as duas seguidas? Multiplique as duas frações.')
        if (duas) return duas
        return xok(solution.explanation, summary)
      })()
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // Tirar a A decide (abre a 2ª fração); cada fração completa (em cima e embaixo) e o porquê
    // também. Escrever só em cima, a tela guia (o teclado vai para baixo).
    decides(_config, before, after) {
      if (after.tirada !== null && before.tirada === null) return true
      const completou = after.fracoes.some((par, k) => {
        const antes = before.fracoes[k] ?? SEM_FRACAO
        return invUrnaCheia(par) && (par[0] !== antes[0] || par[1] !== antes[1])
      })
      return completou || kEscolheuPorque(before, after)
    },
  },
)

export const N2_MECHANICS = ['aula_inv_malha', 'aula_inv_piramide', 'aula_inv_urna'] as const
export const N2_CONFIGS = [malhaConfig, piramideConfig, urnaConfig] as const
export const N2_PLAYS = [malhaPlay, piramidePlay, urnaPlay] as const
export const N2_SOLUTIONS = [malhaSolution, piramideSolution, urnaSolution] as const
export const N2_LOGICA = {
  aula_inv_malha: malha,
  aula_inv_piramide: piramide,
  aula_inv_urna: urna,
} as const
