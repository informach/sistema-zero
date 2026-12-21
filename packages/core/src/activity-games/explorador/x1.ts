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
  xwhys,
} from './base'

/**
 * Explorador · experiências das AULAS do curso de matemática (7–8 anos), grupo 1: E01–E04 (as casas do número, os saltos da sequência, as vistas do bloco, a barra da história).
 * Não são jogos de biblioteca: cada aula tem a seção "Faça você" com dois momentos (1 · como no
 * vídeo, 2 · agora outro caso), e cada momento é uma configuração de uma destas mecânicas
 * (`aula_exp_*`, `momento: 1 | 2`). Mesmo registro do Explorador (`./index`), com algarismos.
 * Arquivo do agente deste grupo: só ele mexe aqui.
 *
 * Referência de comportamento, falas e números: os protótipos `E01-Casas`, `E02-Saltos`,
 * `E03-Vistas` e `E04-Barras` (canvas das aulas do Explorador, 17/12/2026). Rodada com dois
 * passos (E02, E03 momento 1): quando o primeiro está certo e falta o segundo, o avaliador devolve
 * `not_yet` com a fala do próximo passo e a marca `etapa-2`; a tela abre o passo seguinte. Os
 * passos que só pedem uma ação, sem certo ou errado (E04: encaixar a parte, tirar as unidades a
 * mais), a própria tela guia. As contas que a tela também precisa (o que o material mostra, a
 * cadeia de saltos certos) ficam exportadas aqui: são públicas, a criança vê tudo no material.
 */

const momento = z.union([z.literal(1), z.literal(2)])

/** As experiências das aulas não têm cartão A–E. */
function semCartao(config: Readonly<{ card?: unknown }>): [string[], string] | null {
  return config.card ? [['card'], 'A experiência da aula não tem cartão.'] : null
}

/** Os campos de um momento não aparecem no outro. */
function sobra(
  config: Readonly<Record<string, unknown>>,
  campos: readonly string[],
  nome: string,
): [string[], string] | null {
  const campo = campos.find((key) => config[key] !== undefined)
  return campo ? [[campo], `${nome} não usa este campo.`] : null
}

const porqueDe = (
  whys: readonly Readonly<{ value: number; text: string }>[] | undefined,
  value: number,
) => whys?.find((item) => item.value === value)?.text

/** Os porquês são das cartas erradas que existem. */
function whysIssue(
  cartas: readonly number[] | undefined,
  certo: number | undefined,
  whys: readonly Readonly<{ value: number }>[] | undefined,
): string | null {
  if (!whys?.length) return null
  if (!cartas) return 'Sem cartas, sem porquês.'
  if (whys.some((item) => item.value === certo || !cartas.includes(item.value)))
    return 'Os porquês são das cartas erradas.'
  return null
}

const PALAVRAS = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove']
const PALAVRAS_F = [
  'zero',
  'uma',
  'duas',
  'três',
  'quatro',
  'cinco',
  'seis',
  'sete',
  'oito',
  'nove',
]
/** O número falado (até nove por extenso; depois, o algarismo). */
const palavra = (n: number) => PALAVRAS[n] ?? String(n)
const palavraF = (n: number) => PALAVRAS_F[n] ?? String(n)
const maiuscula = (texto: string) => `${texto.charAt(0).toUpperCase()}${texto.slice(1)}`

// ── E01 · As casas do número ─────────────────────────────────────────────────────────────

export const CASAS_NOMES = ['centenas', 'dezenas', 'unidades'] as const
/** O que se conta em cada casa no material do vídeo (placas, barras, cubinhos). */
const CASAS_CONTA = ['as placas', 'as barras', 'os cubinhos'] as const
const algarismo = xint(0, 9)
const casaSlot = xint(0, 2).nullable()

/**
 * Três casas (centenas, dezenas, unidades) e três `cartas` de algarismo, embaixo. Momento 1: o
 * `material` do vídeo à esquerda (placas, barras, cubinhos); cada cartão vai para a casa que conta
 * o seu material. Momento 2: sem material, o maior número com os três cartões. Levar = arrastar o
 * cartão até a casa, ou tocar no cartão e depois na casa.
 */
const casasConfig = z
  .strictObject({
    mechanic: z.literal('aula_exp_casas'),
    momento,
    /** Os três cartões, na ordem da bandeja. */
    cartas: z.tuple([algarismo, algarismo, algarismo]).readonly(),
    /** Momento 1: quantas placas, barras e cubinhos o material mostra (até 5 de cada). */
    material: z
      .tuple([xint(1, 5), xint(0, 5), xint(0, 5)])
      .readonly()
      .optional(),
    card: card.optional(),
  })
  .readonly()
const casasPlay = z
  .strictObject({
    mechanic: z.literal('aula_exp_casas'),
    /** O cartão (índice em `cartas`) de cada casa: centenas, dezenas, unidades; `null` = vazia. */
    casas: z.tuple([casaSlot, casaSlot, casaSlot]).readonly(),
  })
  .readonly()
const casasSolution = z
  .strictObject({
    mechanic: z.literal('aula_exp_casas'),
    /** O número que as casas formam (532; o maior: 540). */
    numero: xint(100, 999),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type CasasConfig = z.infer<typeof casasConfig>
type CasasPlay = z.infer<typeof casasPlay>

const digitos = (n: number) => [Math.floor(n / 100) % 10, Math.floor(n / 10) % 10, n % 10] as const
/** O maior número de três algarismos com os cartões (cada um uma vez). */
export function casasMaior(cartas: readonly number[]): number {
  const [a = 0, b = 0, c = 0] = [...cartas].sort((x, y) => y - x)
  return a * 100 + b * 10 + c
}
/**
 * O cartão posto na casa `casa` é um erro que se vê sem conferir o número todo: no momento 1, não
 * é o que o material daquela casa conta; no momento 2, o zero nas centenas.
 */
export function casasErrada(config: CasasConfig, casa: number, cartao: number | null): boolean {
  if (cartao === null) return false
  const valor = config.cartas[cartao]
  if (config.material) return valor !== config.material[casa]
  return casa === 0 && valor === 0
}
const cheias = (play: CasasPlay) => play.casas.every((cartao) => cartao !== null)

const casas = defineExplorador(
  { config: casasConfig, play: casasPlay, solution: casasSolution },
  {
    label: 'Aula 1 · As casas do número',
    guide: {
      skill: 'Valor de cada algarismo pela casa que ocupa',
      home: 'Escrevam três algarismos em papeizinhos e montem números trocando a ordem: qual é o maior? Por que o maior cartão vai na casa das centenas?',
    },
    configIssue(config) {
      const cartao = semCartao(config)
      if (cartao) return cartao
      if (config.momento === 1) {
        if (!config.material) return [['material'], 'O momento 1 mostra o material do vídeo.']
        const a = [...config.cartas].sort()
        const b = [...config.material].sort()
        if (a.some((valor, i) => valor !== b[i]))
          return [['cartas'], 'Os cartões são as quantidades do material.']
        return null
      }
      if (config.material) return [['material'], 'O momento 2 não tem material.']
      if (config.cartas.every((valor) => valor === 0))
        return [['cartas'], 'O maior número precisa de um cartão sem zero.']
      return null
    },
    solutionIssue(config, solution) {
      if (config.material) {
        const [c, d, u] = config.material
        return solution.numero === c * 100 + d * 10 + u
          ? null
          : 'O número é o que o material mostra.'
      }
      return solution.numero === casasMaior(config.cartas)
        ? null
        : 'O número é o maior com os três cartões.'
    },
    initialPlay: () => ({ mechanic: 'aula_exp_casas', casas: [null, null, null] }),
    playIssue(_config, play) {
      const postos = play.casas.filter((cartao) => cartao !== null)
      return xunique(postos) ? null : 'Um cartão está em duas casas.'
    },
    answered: (_config, play) => play.casas.some((cartao) => cartao !== null),
    evaluate(config, solution, play) {
      const valores = play.casas.map((cartao) =>
        cartao === null ? null : (config.cartas[cartao] ?? null),
      )
      const numero = valores.map((valor) => (valor === null ? '_' : String(valor))).join('')
      const summary = `Casas ${numero}.`
      const certo = digitos(solution.numero)
      if (config.material) {
        const erradas = [0, 1, 2].filter((c) => valores[c] != null && valores[c] !== certo[c])
        const c = erradas[0]
        if (c !== undefined)
          return xnotYet(
            `Na casa das ${CASAS_NOMES[c]} vai quantas há: conte ${CASAS_CONTA[c]}.`,
            summary,
            [`casa-${c}`, ...erradas.map((k) => `volta-${k}`)],
          )
        if (!cheias(play)) return xnotYet('Isso. E o próximo cartão?', summary)
        return xok(solution.explanation, summary)
      }
      if (valores[0] === 0)
        return xnotYet('Zero na frente não vale: o número precisa de três algarismos.', summary, [
          'casa-0',
          'volta-0',
        ])
      if (!cheias(play)) return xnotYet('E os outros cartões?', summary)
      const valor = Number(numero)
      if (valor === solution.numero) return xok(solution.explanation, summary)
      // Os cartões tremem; a casa das centenas certa fica, os outros voltam para a bandeja.
      if (valores[0] !== certo[0])
        return xnotYet(
          `${valor} não é o maior. A casa das centenas vale mais: ponha nela o maior cartão.`,
          summary,
          ['treme', 'volta-0', 'volta-1', 'volta-2'],
        )
      return xnotYet(
        `${valor} não é o maior. A dezena vale mais que a unidade: o ${certo[1]} rende mais nas dezenas.`,
        summary,
        ['treme', 'volta-1', 'volta-2'],
      )
    },
    hasCheckButton: () => false,
    // Confere quando as três casas enchem, e na hora o erro que se vê (o cartão que não é o do
    // material; o zero nas centenas). O cartão certo numa casa só avança (a tela diz “Isso”).
    decides(config, before, after) {
      const novas = [0, 1, 2].filter(
        (c) => after.casas[c] !== null && after.casas[c] !== before.casas[c],
      )
      if (!novas.length) return false
      if (cheias(after)) return true
      return novas.some((c) => casasErrada(config, c, after.casas[c] ?? null))
    },
  },
)

// ── E02 · Os saltos da sequência ─────────────────────────────────────────────────────────

export const SALTOS_FIGURAS = ['estrela', 'circulo', 'quadrado'] as const
export type SaltosFigura = (typeof SALTOS_FIGURAS)[number]
const saltosFigura = z.enum(SALTOS_FIGURAS)
/** Como o Zappy fala cada figura. */
export const SALTOS_NOMES: Readonly<Record<SaltosFigura, string>> = {
  estrela: 'estrela',
  circulo: 'círculo',
  quadrado: 'quadrado',
}
const ARTIGO: Readonly<Record<SaltosFigura, string>> = {
  estrela: 'a',
  circulo: 'o',
  quadrado: 'o',
}

/**
 * Momento 1: a reta de 0 a `ate`, o sapo no `inicio` (o 1º termo) e as casas dos `termos`. Cada
 * pulo (tocar em “+salto”, tocar no sapo ou arrastá-lo até onde chega) preenche o termo seguinte;
 * depois, “qual é o último termo?” com as `cartas`. Momento 2: a fila de `mostra` cartões com o
 * `bloco` de figuras que se repete e o cartão `posicao`, coberto, ao longe. Primeiro tocar no bloco
 * (as figuras do começo), depois escolher a figura que fica na `posicao`.
 */
const saltosConfig = z
  .strictObject({
    mechanic: z.literal('aula_exp_saltos'),
    momento,
    /** Momento 1: onde a sequência começa (o 1º termo). */
    inicio: xint(0, 20).optional(),
    /** Momento 1: de quanto em quanto ela cresce. */
    salto: xint(1, 5).optional(),
    /** Momento 1: quantos termos (o último é a pergunta). */
    termos: xint(3, 5).optional(),
    /** Momento 1: o fim da reta numérica. */
    ate: xint(10, 20).optional(),
    /** Momento 1: as cartas da pergunta “qual é o último termo?”. */
    cartas: xoptions.optional(),
    /** Momento 2: as figuras do bloco que se repete, na ordem. */
    bloco: z.array(saltosFigura).min(2).max(3).refine(xunique).readonly().optional(),
    /** Momento 2: quantos cartões da fila aparecem (blocos inteiros). */
    mostra: xint(6, 9).optional(),
    /** Momento 2: a posição perguntada, coberta ao longe. */
    posicao: xint(10, 99).optional(),
    card: card.optional(),
  })
  .readonly()
const saltosPlay = z
  .strictObject({
    mechanic: z.literal('aula_exp_saltos'),
    /** Momento 1: onde o sapo chegou a cada pulo (o último pode ser o pulo errado). */
    chegadas: z.array(xint(0, 20)).max(5).readonly(),
    /** Momento 1: a carta escolhida. */
    resposta: xint(0, 999).nullable(),
    /** Momento 2: os cartões tocados como o bloco (índices na fila). */
    marcados: z.array(xint(0, 8)).max(9).refine(xunique).readonly(),
    /** Momento 2: a figura escolhida para a posição perguntada. */
    figura: saltosFigura.nullable(),
  })
  .readonly()
const saltosSolution = z
  .strictObject({
    mechanic: z.literal('aula_exp_saltos'),
    /** Momento 1: o último termo. */
    termo: xint(0, 999).optional(),
    whys: xwhys,
    /** Momento 2: a figura da posição perguntada. */
    figura: saltosFigura.optional(),
    /** Momento 2: o porquê das figuras erradas. */
    porques: z
      .array(z.strictObject({ figura: saltosFigura, text: xshortText }).readonly())
      .max(2)
      .readonly()
      .optional(),
    /** A fala do segundo passo (a pergunta depois dos pulos; as posições que fecham o bloco). */
    proximo: xshortText,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type SaltosConfig = z.infer<typeof saltosConfig>
type SaltosPlay = z.infer<typeof saltosPlay>

/** Os pulos certos, do começo até o primeiro errado (o que a reta mostra como feito). */
export function saltosCadeia(config: SaltosConfig, chegadas: readonly number[]): number[] {
  const salto = config.salto ?? 1
  const certos: number[] = []
  let pos = config.inicio ?? 0
  for (const chegada of chegadas) {
    if (chegada !== pos + salto) break
    certos.push(chegada)
    pos = chegada
  }
  return certos
}
/** Quantos pulos levam do 1º ao último termo. */
export const saltosPulos = (config: SaltosConfig) => (config.termos ?? 1) - 1
/** A figura de uma posição da fila (1, 2, 3…). */
export function saltosFiguraNa(config: SaltosConfig, posicao: number): SaltosFigura | null {
  const bloco = config.bloco ?? []
  return bloco.length ? (bloco[(posicao - 1) % bloco.length] ?? null) : null
}
const blocoMarcado = (config: SaltosConfig, play: SaltosPlay) => {
  const k = config.bloco?.length ?? 0
  return k > 0 && play.marcados.length === k && play.marcados.every((i) => i < k)
}
const pulosFeitos = (config: SaltosConfig, chegadas: readonly number[]) =>
  chegadas.length === saltosPulos(config) &&
  saltosCadeia(config, chegadas).length === chegadas.length

const saltos = defineExplorador(
  { config: saltosConfig, play: saltosPlay, solution: saltosSolution },
  {
    label: 'Aula 2 · Os saltos da sequência',
    guide: {
      skill: 'Contar os saltos de uma sequência e achar o bloco que se repete',
      home: 'Comecem no 5 e pulem de 3 em 3 numa fita com números: quantos pulos até o 4º termo? Depois façam uma fila de figuras que se repete e marquem cada bloco.',
    },
    configIssue(config) {
      const cartao = semCartao(config)
      if (cartao) return cartao
      if (config.momento === 1) {
        const { inicio, salto, termos, ate, cartas } = config
        if (
          inicio === undefined ||
          salto === undefined ||
          termos === undefined ||
          ate === undefined ||
          !cartas
        )
          return [['inicio'], 'O momento 1 tem a reta, o salto, os termos e as cartas.']
        const fim = inicio + salto * (termos - 1)
        if (fim > ate) return [['ate'], 'O último termo precisa caber na reta.']
        if (!cartas.includes(fim)) return [['cartas'], 'O último termo precisa estar nas cartas.']
        return sobra(config, ['bloco', 'mostra', 'posicao'], 'O momento 1')
      }
      const { bloco, mostra, posicao } = config
      if (!bloco || mostra === undefined || posicao === undefined)
        return [['bloco'], 'O momento 2 tem o bloco, a fila e a posição.']
      if (mostra % bloco.length) return [['mostra'], 'A fila mostra blocos inteiros.']
      if (posicao <= mostra) return [['posicao'], 'A posição perguntada fica depois da fila.']
      return sobra(config, ['inicio', 'salto', 'termos', 'ate', 'cartas'], 'O momento 2')
    },
    solutionIssue(config, solution) {
      if (config.momento === 1) {
        const fim = (config.inicio ?? 0) + (config.salto ?? 0) * saltosPulos(config)
        if (solution.termo !== fim) return 'O termo é o começo mais os saltos.'
        if (solution.figura || solution.porques?.length) return 'O momento 1 não tem figura.'
        return whysIssue(config.cartas, solution.termo, solution.whys)
      }
      const certa = saltosFiguraNa(config, config.posicao ?? 1)
      if (solution.figura !== certa) return 'A figura é a da posição no bloco que se repete.'
      if (solution.termo !== undefined || solution.whys?.length)
        return 'O momento 2 não tem cartas.'
      const porques = solution.porques ?? []
      if (
        !xunique(porques.map((item) => item.figura)) ||
        porques.some((item) => item.figura === certa || !config.bloco?.includes(item.figura))
      )
        return 'Os porquês são das figuras erradas do bloco.'
      return null
    },
    initialPlay: () => ({
      mechanic: 'aula_exp_saltos',
      chegadas: [],
      resposta: null,
      marcados: [],
      figura: null,
    }),
    playIssue(config, play) {
      if (config.momento === 1) {
        if (play.marcados.length || play.figura !== null) return 'O momento 1 não tem fila.'
        if (play.chegadas.length > saltosPulos(config)) return 'Pulos demais.'
        if (play.chegadas.some((n) => n > (config.ate ?? 0))) return 'Fora da reta.'
        // Só o último pulo pode ser o errado (a tela devolve o sapo antes do próximo).
        if (saltosCadeia(config, play.chegadas).length < play.chegadas.length - 1)
          return 'Pulo depois de um pulo errado.'
        if (play.resposta !== null && !config.cartas?.includes(play.resposta))
          return 'Carta desconhecida.'
        return null
      }
      if (play.chegadas.length || play.resposta !== null) return 'O momento 2 não tem reta.'
      if (play.marcados.some((i) => i >= (config.mostra ?? 0))) return 'Cartão desconhecido.'
      if (play.figura !== null && !config.bloco?.includes(play.figura))
        return 'Figura desconhecida.'
      return null
    },
    answered: (_config, play) =>
      play.chegadas.length > 0 ||
      play.resposta !== null ||
      play.marcados.length > 0 ||
      play.figura !== null,
    evaluate(config, solution, play) {
      if (config.momento === 1) {
        const salto = config.salto ?? 1
        let pos = config.inicio ?? 0
        for (const chegada of play.chegadas) {
          if (chegada !== pos + salto)
            return xnotYet(
              `O salto é de ${salto} em ${salto}. Conte de ${palavra(salto)} em ${palavra(salto)} a partir do ${pos}.`,
              `Pulou do ${pos} para o ${chegada}.`,
              [`ruim-${chegada}`],
            )
          pos = chegada
        }
        const pulos = saltosPulos(config)
        if (play.chegadas.length < pulos)
          return xnotYet(
            `Toque em +${salto}. O sapo pula ${palavra(salto)} casas de cada vez.`,
            `Pulou ${play.chegadas.length} de ${pulos}.`,
            ['etapa-1'],
          )
        const r = play.resposta
        if (r === null) return xnotYet(solution.proximo, `Chegou no ${pos}.`, ['etapa-2'])
        if (r === solution.termo) return xok(solution.explanation, `Carta ${r}.`)
        // Os arcos ganham os números 1º, 2º, 3º (marca `saltos`): o porquê está no desenho.
        return xnotYet(
          porqueDe(solution.whys, r) ??
            (r > (solution.termo ?? 0)
              ? `Do 1º ao ${pulos + 1}º termo são ${pulos} saltos, não ${pulos + 1}.`
              : 'Conte os saltos no desenho.'),
          `Carta ${r}.`,
          ['etapa-2', 'saltos', `carta-${r}`],
        )
      }
      const bloco = config.bloco ?? []
      const k = bloco.length
      const primeira = bloco[0] ?? 'estrela'
      const fora = play.marcados.find((i) => i >= k)
      if (fora !== undefined)
        return xnotYet(
          fora % k === 0
            ? `${maiuscula(`${ARTIGO[primeira]} ${SALTOS_NOMES[primeira]}`)} voltou: aqui o bloco recomeça. Toque nos primeiros.`
            : `Esse é de outro bloco. Toque nos ${k} primeiros.`,
          `Tocou a posição ${fora + 1}.`,
          [`fila-${fora}`],
        )
      if (play.marcados.length < k)
        return xnotYet(
          play.figura === null
            ? `${maiuscula(bloco.map((f) => SALTOS_NOMES[f]).join(', '))}... Toque no bloco que se repete.`
            : 'Primeiro toque no bloco que se repete.',
          `Marcou ${play.marcados.length} de ${k}.`,
          ['etapa-1'],
        )
      if (play.figura === null) return xnotYet(solution.proximo, 'Marcou o bloco.', ['etapa-2'])
      const nome = SALTOS_NOMES[play.figura]
      if (play.figura === solution.figura)
        return xok(solution.explanation, `Escolheu ${nome}, a posição ${config.posicao}.`)
      return xnotYet(
        solution.porques?.find((item) => item.figura === play.figura)?.text ??
          `Conte os blocos até o ${config.posicao}.`,
        `Escolheu ${nome}.`,
        ['etapa-2', `figura-${play.figura}`],
      )
    },
    hasCheckButton: () => false,
    // O pulo errado confere na hora; os certos só andam até o último termo, que abre a pergunta.
    // No momento 2, o cartão de fora do bloco e o bloco completo conferem; a figura também.
    decides(config, before, after) {
      if (config.momento === 1) {
        if (after.resposta !== null && after.resposta !== before.resposta) return true
        // O pulo novo (depois de um errado, a tela troca o errado pelo novo).
        if (after.chegadas.join() === before.chegadas.join()) return false
        const certos = saltosCadeia(config, after.chegadas).length
        return certos < after.chegadas.length || pulosFeitos(config, after.chegadas)
      }
      if (after.figura !== null && after.figura !== before.figura) return true
      const k = config.bloco?.length ?? 0
      const novos = after.marcados.filter((i) => !before.marcados.includes(i))
      if (novos.some((i) => i >= k)) return true
      return novos.length > 0 && blocoMarcado(config, after)
    },
  },
)

// ── E03 · As vistas do bloco ─────────────────────────────────────────────────────────────

/**
 * Momento 1: o `bloco` de cubinhos (comprimento, largura, altura) em perspectiva, e os botões de
 * vista (o bloco, de cima, de frente, do lado). Duas perguntas: “uma camada?” (cartas `camada`) e
 * “o bloco todo?” (`cartas`). Momento 2: as `colunas` (alturas) apoiadas na mesa, com as vistas
 * de cima e de frente (tocar numa coluna de frente conta os cubinhos dela) e as `cartas`.
 * A vista que a criança escolhe é exploração: fica na tela, não na jogada.
 */
const vistasConfig = z
  .strictObject({
    mechanic: z.literal('aula_exp_vistas'),
    momento,
    /** Momento 1: comprimento, largura e altura do bloco, em cubinhos. */
    bloco: z
      .tuple([xint(2, 5), xint(1, 3), xint(2, 3)])
      .readonly()
      .optional(),
    /** Momento 1: as cartas de “quantos cubinhos tem uma camada?”. */
    camada: xoptions.optional(),
    /** Momento 2: a altura de cada coluna, da esquerda para a direita. */
    colunas: z.array(xint(1, 6)).min(2).max(3).readonly().optional(),
    /** As cartas da pergunta final (o bloco todo; quantos cubinhos há). */
    cartas: xoptions,
    card: card.optional(),
  })
  .readonly()
const vistasPlay = z
  .strictObject({
    mechanic: z.literal('aula_exp_vistas'),
    /** Momento 1: a carta de “uma camada?”. */
    camada: xint(0, 999).nullable(),
    /** A carta da pergunta final. */
    resposta: xint(0, 999).nullable(),
  })
  .readonly()
const vistasSolution = z
  .strictObject({
    mechanic: z.literal('aula_exp_vistas'),
    /** Momento 1: quantos cubinhos tem uma camada. */
    camada: xint(1, 99).optional(),
    /** Momento 1: o porquê das cartas erradas da camada. */
    whysCamada: xwhys,
    /** Quantos cubinhos há ao todo. */
    total: xint(1, 999),
    whys: xwhys,
    /** Momento 1: a fala do segundo passo (“Isso! Uma camada tem 10. E o bloco todo?”). */
    proximo: xshortText.optional(),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type VistasConfig = z.infer<typeof vistasConfig>

/** Quantos cubinhos tem uma camada do bloco (o que se vê de cima). */
export function vistasCamada(config: VistasConfig): number {
  const [c = 0, l = 0] = config.bloco ?? []
  return c * l
}
const soma = (valores: readonly number[]) => valores.reduce((a, b) => a + b, 0)

const vistas = defineExplorador(
  { config: vistasConfig, play: vistasPlay, solution: vistasSolution },
  {
    label: 'Aula 3 · As vistas do bloco',
    guide: {
      skill: 'Contar cubinhos por camadas e por colunas, olhando de vários lados',
      home: 'Montem um bloco com cubos ou caixinhas e olhem de cima, de frente e do lado. Quantos há numa camada? Quantas camadas? Há cubos escondidos atrás?',
    },
    configIssue(config) {
      const cartao = semCartao(config)
      if (cartao) return cartao
      if (config.momento === 1) {
        if (!config.bloco || !config.camada)
          return [['bloco'], 'O momento 1 tem o bloco e as cartas da camada.']
        if (!config.camada.includes(vistasCamada(config)))
          return [['camada'], 'A camada precisa estar nas cartas.']
        const [c, l, a] = config.bloco
        if (!config.cartas.includes(c * l * a))
          return [['cartas'], 'O total precisa estar nas cartas.']
        return sobra(config, ['colunas'], 'O momento 1')
      }
      if (!config.colunas) return [['colunas'], 'O momento 2 tem as colunas.']
      if (!config.cartas.includes(soma(config.colunas)))
        return [['cartas'], 'O total precisa estar nas cartas.']
      return sobra(config, ['bloco', 'camada'], 'O momento 2')
    },
    solutionIssue(config, solution) {
      if (config.momento === 1) {
        const [c = 0, l = 0, a = 0] = config.bloco ?? []
        if (solution.camada !== c * l) return 'A camada é comprimento vezes largura.'
        if (solution.total !== c * l * a) return 'O total são as camadas juntas.'
        if (!solution.proximo) return 'Falta a fala do segundo passo.'
        return (
          whysIssue(config.camada, solution.camada, solution.whysCamada) ??
          whysIssue(config.cartas, solution.total, solution.whys)
        )
      }
      if (solution.total !== soma(config.colunas ?? [])) return 'O total é a soma das colunas.'
      if (solution.camada !== undefined || solution.whysCamada?.length || solution.proximo)
        return 'O momento 2 tem uma pergunta só.'
      return whysIssue(config.cartas, solution.total, solution.whys)
    },
    initialPlay: () => ({ mechanic: 'aula_exp_vistas', camada: null, resposta: null }),
    playIssue(config, play) {
      if (config.momento === 2 && play.camada !== null) return 'O momento 2 não pergunta a camada.'
      if (play.camada !== null && !config.camada?.includes(play.camada))
        return 'Carta desconhecida.'
      if (play.resposta !== null && !config.cartas.includes(play.resposta))
        return 'Carta desconhecida.'
      return null
    },
    answered: (_config, play) => play.camada !== null || play.resposta !== null,
    evaluate(config, solution, play) {
      const r = play.resposta
      if (config.momento === 1) {
        const camada = solution.camada ?? 0
        const k = play.camada
        if (k === null)
          return xnotYet('Quantos cubinhos tem uma camada?', 'Sem camada.', ['etapa-1'])
        // A camada errada: a vista de cima acende e conta de 1 em 1.
        if (k !== camada)
          return xnotYet(
            porqueDe(solution.whysCamada, k) ?? 'Veja de cima: essa é uma camada. Conte de 1 em 1.',
            `Camada ${k}.`,
            ['vista-cima', 'contar', `carta-${k}`],
          )
        if (r === null)
          return xnotYet(solution.proximo ?? 'E o bloco todo?', 'Camada certa.', ['etapa-2'])
        if (r === solution.total) return xok(solution.explanation, `Camada ${k}, bloco ${r}.`)
        // Uma camada só: de frente aparecem as camadas. Outro número: as camadas se separam e
        // aparecem os cubinhos escondidos.
        const umaSo = r === camada
        return xnotYet(
          porqueDe(solution.whys, r) ??
            (umaSo
              ? `Essa é uma camada só. Olhe de frente: são ${palavraF(config.bloco?.[2] ?? 2)} camadas.`
              : 'Você contou só as faces que aparecem. Tem cubinho escondido atrás.'),
          `Bloco ${r}.`,
          ['etapa-2', umaSo ? 'vista-frente2' : 'vista-camadas', `carta-${r}`],
        )
      }
      const colunas = config.colunas ?? []
      if (r === null) return xnotYet('Quantos cubinhos há ao todo?', 'Sem carta.')
      if (r === solution.total) return xok(solution.explanation, `Carta ${r}.`)
      const alta = Math.max(...colunas)
      const tipo =
        r === alta
          ? 'alta'
          : r === alta * colunas.length
            ? 'todas'
            : r === colunas.length
              ? 'topo'
              : 'outro'
      const marcas = {
        alta: ['vista-frente', `coluna-${colunas.indexOf(alta)}`],
        todas: ['vista-frente', 'fantasmas'],
        topo: ['vista-cima'],
        outro: ['vista-frente'],
      }[tipo]
      const fala = {
        alta: `${alta} é a coluna mais alta.`,
        todas: `Nem todas têm ${alta}. Some cada coluna.`,
        topo: 'De cima você só vê o topo.',
        outro: 'Toque em cada coluna e some os cubinhos.',
      }[tipo]
      return xnotYet(porqueDe(solution.whys, r) ?? fala, `Carta ${r}.`, [...marcas, `carta-${r}`])
    },
    hasCheckButton: () => false,
    // Cada carta confere na hora (as vistas e as colunas tocadas só mostram).
    decides: (_config, before, after) =>
      (after.camada !== null && after.camada !== before.camada) ||
      (after.resposta !== null && after.resposta !== before.resposta),
  },
)

// ── E04 · A barra da história ────────────────────────────────────────────────────────────

/**
 * A barra de cima mostra o `total` em quadradinhos; embaixo, um trilho do mesmo comprimento.
 * Momento 1: levar a barra da `parte` para o começo do trilho (a tela guia: só ela encaixa) e
 * completar com uma das `pecas`. Momento 2: [peça ?][peça ?]… e o bloco `extra`; tirar o `extra`
 * das duas barras (a tela guia) e escolher nas `cartas` quanto vale cada uma das `iguais` peças.
 */
const barrasConfig = z
  .strictObject({
    mechanic: z.literal('aula_exp_barras'),
    momento,
    /** A barra de cima (o todo). */
    total: xint(3, 12),
    /** Momento 1: a parte conhecida (a barra que vai para o começo do trilho). */
    parte: xint(1, 11).optional(),
    /** Momento 1: as barras para completar, na ordem da bandeja. */
    pecas: z.array(xint(1, 11)).min(2).max(3).refine(xunique).readonly().optional(),
    /** Momento 2: quantas peças iguais escondidas. */
    iguais: xint(2, 3).optional(),
    /** Momento 2: as unidades a mais, no fim do trilho. */
    extra: xint(1, 10).optional(),
    /** Momento 2: as cartas de “quanto vale cada peça?”. */
    cartas: xoptions.optional(),
    card: card.optional(),
  })
  .readonly()
const barrasPlay = z
  .strictObject({
    mechanic: z.literal('aula_exp_barras'),
    /** O primeiro passo: a parte encaixou no começo (momento 1) ou o extra saiu (momento 2). */
    encaixou: z.boolean(),
    /** A barra que completa (momento 1) ou a carta de cada peça (momento 2). */
    escolha: xint(0, 12).nullable(),
  })
  .readonly()
const barrasSolution = z
  .strictObject({
    mechanic: z.literal('aula_exp_barras'),
    /** O número escondido (o que completa; quanto vale cada peça). */
    resposta: xint(1, 12),
    whys: xwhys,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type BarrasConfig = z.infer<typeof barrasConfig>

/** O que se escolhe no segundo passo: as barras do momento 1 ou as cartas do momento 2. */
export const barrasOpcoes = (config: BarrasConfig): readonly number[] =>
  (config.momento === 1 ? config.pecas : config.cartas) ?? []
/** Quanto o trilho fica ocupado com a escolha (a parte e a barra; as peças iguais juntas). */
export const barrasOcupa = (config: BarrasConfig, escolha: number) =>
  config.momento === 1 ? (config.parte ?? 0) + escolha : (config.iguais ?? 1) * escolha
/** Até onde vai o trilho no segundo passo (o todo; sem o extra). */
export const barrasFim = (config: BarrasConfig) =>
  config.momento === 1 ? config.total : config.total - (config.extra ?? 0)

const barras = defineExplorador(
  { config: barrasConfig, play: barrasPlay, solution: barrasSolution },
  {
    label: 'Aula 4 · A barra da história',
    guide: {
      skill: 'Desenhar a relação com barras antes de fazer a conta',
      home: 'Recortem tiras de papel quadriculado: uma de 8 e uma de 5. Alinhem pelo começo: quanto sobra? Depois tentem duas tiras iguais e mais 4 que dão 12.',
    },
    configIssue(config) {
      const cartao = semCartao(config)
      if (cartao) return cartao
      if (config.momento === 1) {
        const { parte, pecas, total } = config
        if (parte === undefined || !pecas)
          return [['parte'], 'O momento 1 tem a parte e as barras para completar.']
        if (total > 8) return [['total'], 'O trilho do momento 1 cabe até 8.']
        if (parte >= total) return [['parte'], 'A parte é menor que o todo.']
        if (!pecas.includes(total - parte))
          return [['pecas'], 'A barra que completa precisa estar na bandeja.']
        if (soma(pecas) > 10) return [['pecas'], 'As barras cabem na bandeja até 10 quadradinhos.']
        return sobra(config, ['iguais', 'extra', 'cartas'], 'O momento 1')
      }
      const { iguais, extra, cartas, total } = config
      if (iguais === undefined || extra === undefined || !cartas)
        return [['iguais'], 'O momento 2 tem as peças iguais, o extra e as cartas.']
      const resto = total - extra
      if (resto <= 0 || resto % iguais) return [['extra'], 'Sem o extra, as peças são iguais.']
      if (!cartas.includes(resto / iguais))
        return [['cartas'], 'O valor de cada peça precisa estar nas cartas.']
      if (cartas.some((valor) => valor * iguais > total))
        return [['cartas'], 'As peças da carta cabem no trilho.']
      return sobra(config, ['parte', 'pecas'], 'O momento 2')
    },
    solutionIssue(config, solution) {
      const certo =
        config.momento === 1
          ? config.total - (config.parte ?? 0)
          : (config.total - (config.extra ?? 0)) / (config.iguais ?? 1)
      if (solution.resposta !== certo)
        return config.momento === 1
          ? 'A resposta é o que falta para o todo.'
          : 'A resposta é o resto repartido entre as peças.'
      return whysIssue(barrasOpcoes(config), solution.resposta, solution.whys)
    },
    initialPlay: () => ({ mechanic: 'aula_exp_barras', encaixou: false, escolha: null }),
    playIssue(config, play) {
      if (play.escolha !== null && !barrasOpcoes(config).includes(play.escolha))
        return config.momento === 1 ? 'Barra desconhecida.' : 'Carta desconhecida.'
      if (config.momento === 1 && play.escolha !== null && !play.encaixou)
        return 'Primeiro a parte no trilho.'
      return null
    },
    answered: (_config, play) => play.encaixou || play.escolha !== null,
    evaluate(config, solution, play) {
      const e = play.escolha
      if (config.momento === 1 && !play.encaixou)
        return xnotYet(
          `Leve a barra de ${config.parte} para o começo do trilho.`,
          'O trilho está vazio.',
          ['etapa-1'],
        )
      if (config.momento === 2 && !play.encaixou)
        return e === null
          ? xnotYet(`Tire as ${config.extra} unidades.`, 'O extra está no trilho.', ['etapa-1'])
          : xnotYet(`Primeiro tire as ${config.extra} unidades.`, `Carta ${e} antes de tirar.`, [
              'etapa-1',
              'extra',
              `carta-${e}`,
            ])
      const fim = barrasFim(config)
      if (e === null)
        return xnotYet(
          config.momento === 1
            ? `Que barra completa até o ${config.total}?`
            : `Reparta o ${fim} em ${palavraF(config.iguais ?? 2)} peças iguais.`,
          'Primeiro passo feito.',
          ['etapa-2'],
        )
      if (e === solution.resposta) return xok(solution.explanation, `Escolheu ${e}.`)
      // A escolha se desenha no trilho: passa do fim (vermelho) ou deixa um buraco tracejado.
      const passou = barrasOcupa(config, e) > fim
      const iguais = config.iguais ?? 2
      const fala =
        config.momento === 1
          ? passou
            ? `Passou do ${fim}.`
            : 'Ficou espaço vazio.'
          : passou
            ? `${maiuscula(palavraF(iguais))} de ${e} dá ${iguais * e}.`
            : `${maiuscula(palavraF(iguais))} de ${e} dá ${iguais * e}, sobra espaço.`
      return xnotYet(porqueDe(solution.whys, e) ?? fala, `Escolheu ${e}.`, [
        'etapa-2',
        passou ? 'passou' : 'buraco',
        config.momento === 1 ? `peca-${e}` : `carta-${e}`,
      ])
    },
    hasCheckButton: () => false,
    // A barra que completa (ou a carta) decide; encaixar a parte e tirar o extra a tela guia.
    decides: (_config, before, after) => after.escolha !== null && after.escolha !== before.escolha,
  },
)

export const X1_MECHANICS = [
  'aula_exp_casas',
  'aula_exp_saltos',
  'aula_exp_vistas',
  'aula_exp_barras',
] as const
export const X1_CONFIGS = [casasConfig, saltosConfig, vistasConfig, barrasConfig] as const
export const X1_PLAYS = [casasPlay, saltosPlay, vistasPlay, barrasPlay] as const
export const X1_SOLUTIONS = [casasSolution, saltosSolution, vistasSolution, barrasSolution] as const
export const X1_LOGICA = {
  aula_exp_casas: casas,
  aula_exp_saltos: saltos,
  aula_exp_vistas: vistas,
  aula_exp_barras: barras,
} as const
