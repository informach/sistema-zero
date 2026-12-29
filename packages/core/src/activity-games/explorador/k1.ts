import { z } from 'zod'
import { card, cardSolution } from '../comum'
import type { FaiscaGameEvaluation } from '../evaluate'
import { defineExplorador, xexplanation, xint, xnotYet, xok, xshortText, xunique } from './base'
import {
  KIT_CONFIG,
  KIT_JOGADA,
  KIT_SOLUCAO,
  type KitLacunaSolucao,
  type KitRegistroConferido,
  kAvalia,
  kConfereRegistro,
  kDigitou,
  kEscolheuPorque,
  kitIssue,
  kitJogadaInicial,
  kitPlayIssue,
  kRegistroPlayIssue,
  kregistro,
  kregistroSolucao,
} from './kit-aulas'
import { casasMaior, SALTOS_FIGURAS, SALTOS_NOMES, type SaltosFigura } from './x1'
import { aulaExpBalanca, aulaExpBalancaPecas, aulaExpBalancaRecusa } from './x2'

/**
 * Construtor · experiências das AULAS do curso de matemática (9–10 anos), grupo 1: aulas 1–5
 * (canvas de 18/12/2026). Arquivo do agente deste grupo: só ele mexe aqui.
 *
 * Cada aula tem a seção "Faça você" com dois momentos (1 · como no vídeo, 2 · agora outro caso),
 * e cada momento é uma configuração de uma destas mecânicas (`aula_con_*`, `momento: 1 | 2`):
 * as casas do número (C01, o brinquedo do E01), a duração na linha do tempo (C02, nova), a posição
 * no ciclo (C03, o do E02 momento 2), a barra que se reparte (C04, nova) e a balança (C05, a do
 * E09). Todas usam o kit comum (`./kit-aulas`): o plano, o tema, o registro parcial pelo teclado
 * de toque e, no Inventor, a previsão e o porquê.
 *
 * Referência de comportamento, falas e números: os protótipos `C01-Casas` … `C05-Balanca`
 * (`gen-aulas-con/c01.py` … `c05.py`). Nenhum tem botão Conferir: o toque que decide já confere.
 * Passos: quando o passo atual está certo e falta o próximo, o avaliador devolve `not_yet` com a
 * fala do próximo passo e a marca `etapa-N` (N = o passo do plano, de 1 a 3). O número errado de
 * uma lacuna devolve a fala do erro (da solução), as marcas `lacuna` e `lacuna-<i>` e o que acende
 * no material (`realce` da solução). As ações que só guiam (andar na linha, cortar a barra, tirar
 * peças da balança) a tela confere sozinha, como no protótipo.
 *
 * A config diz quantas lacunas há e quantos algarismos cabem em cada uma (`lacunas`); os números
 * certos e os porquês ficam só na solução.
 */

const momento = z.union([z.literal(1), z.literal(2)])

/** As experiências das aulas não têm cartão A–E. */
function semCartao(config: Readonly<{ card?: unknown }>): [string[], string] | null {
  return config.card ? [['card'], 'A experiência da aula não tem cartão.'] : null
}

const PALAVRAS = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove']
const PALAVRAS_F = ['zero', 'uma', 'duas', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito']
/** O número falado (até nove por extenso; depois, o algarismo). */
const palavra = (n: number) => PALAVRAS[n] ?? String(n)
const palavraF = (n: number) => PALAVRAS_F[n] ?? String(n)
const maiuscula = (texto: string) => `${texto.charAt(0).toUpperCase()}${texto.slice(1)}`

// ── O registro parcial (comum às cinco) ─────────────────────────────────────────────────────

/** Quantos algarismos cabem em cada lacuna do registro, na ordem em que o teclado as abre. */
const lacunas = z.array(xint(1, 5)).min(1).max(8).readonly()
type Lacunas = readonly number[] | undefined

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

/** O registro da solução cabe nas lacunas da config, e os realces são do material. */
function registroIssue(
  quantos: Lacunas,
  registro: readonly KitLacunaSolucao[] | undefined,
  realces: Realce | undefined,
  marcas: readonly string[],
): string | null {
  const n = quantos?.length ?? 0
  if ((registro?.length ?? 0) !== n) return 'O registro tem uma resposta para cada lacuna.'
  for (const [i, lacuna] of (registro ?? []).entries()) {
    const max = quantos?.[i] ?? 0
    if (String(lacuna.certo).length > max) return 'O número certo cabe na lacuna.'
    if (lacuna.erros?.some((erro) => String(erro.valor).length > max))
      return 'Os erros previstos cabem na lacuna.'
  }
  if (realces?.some((item) => item.lacuna >= n || !marcas.includes(item.marca)))
    return 'Cada realce é de uma lacuna e de uma parte do material.'
  return null
}

/** O registro da jogada cabe nas lacunas (quantas e quantos algarismos). */
function registroPlayIssue(
  quantos: Lacunas,
  valores: readonly (number | null)[] | undefined,
): string | null {
  const issue = kRegistroPlayIssue(valores, quantos?.length ?? 0)
  if (issue) return issue
  if (valores?.some((valor, i) => valor !== null && String(valor).length > (quantos?.[i] ?? 0)))
    return 'Algarismos demais numa lacuna.'
  return null
}

/** Confere o registro (`kConfereRegistro`) e põe o realce do material no número errado. */
function confere(
  registro: readonly KitLacunaSolucao[] | undefined,
  valores: readonly (number | null)[] | undefined,
  realces: Realce | undefined,
  opcoes: Readonly<{ desde?: number; ate?: number; extras?: readonly string[] }> = {},
): KitRegistroConferido {
  if (!registro?.length) return { tipo: 'certo' }
  const conferido = kConfereRegistro(registro, valores, opcoes)
  if (conferido.tipo !== 'errado') return conferido
  const valor = valores?.[conferido.indice] ?? null
  const daLacuna = realces?.filter((item) => item.lacuna === conferido.indice) ?? []
  const marca = (
    daLacuna.find((item) => item.valor === valor) ??
    daLacuna.find((item) => item.valor === undefined)
  )?.marca
  if (!marca) return conferido
  const avaliacao = conferido.avaliacao
  return {
    ...conferido,
    avaliacao: { ...avaliacao, marks: [...(avaliacao.marks ?? []), marca] },
  }
}

const temNumero = (valores: readonly (number | null)[]) => valores.some((v) => v !== null)

// ── C01 · As casas do número ────────────────────────────────────────────────────────────────

const algarismo = xint(0, 9)
const casaSlot = xint(0, 2).nullable()
/** Por que o cartão não fica naquela casa (momento 1: o maior número, casa a casa). */
export const CON_CASAS_PORQUE = [
  'Para o maior número, a centena recebe o maior cartão.',
  'A dezena vale mais que a unidade: ela leva o maior que sobrou.',
  'Na unidade fica o menor.',
] as const
const ZERO_NA_FRENTE = 'Zero na frente não vale: o número precisa de três algarismos.'

/**
 * O E01 com o passo do Construtor: as casas centenas, dezenas e unidades e três `cartas`
 * embaixo; forma-se o maior número. Momento 1 (`momento: 1`): cada cartão é conferido na casa (o
 * errado volta, com o porquê); montado, o registro “400 + 30 + 0 = ☐☐☐” pelo teclado (`lacunas`:
 * uma, de 3 algarismos). Momento 2: só o zero na frente volta na hora; com as três casas cheias,
 * o jogo confere o número (como o E01). Levar = arrastar o cartão, ou tocar nele e depois na casa.
 */
const casasConfig = z
  .strictObject({
    mechanic: z.literal('aula_con_casas'),
    momento,
    /** Os três cartões, na ordem da bandeja. */
    cartas: z.tuple([algarismo, algarismo, algarismo]).readonly(),
    /** O registro do momento 1: uma lacuna, o número lido. */
    lacunas: lacunas.optional(),
    /**
     * Momento 2 (o Visionário liga, revisão de 22/12/2026): o número que não é o maior, com a
     * centena certa, não diz qual cartão vai na dezena; diz o que conferir. Ausente = como antes.
     */
    semAntecipar: z.literal(true).optional(),
    card: card.optional(),
    ...KIT_CONFIG,
  })
  .readonly()
const casasPlay = z
  .strictObject({
    mechanic: z.literal('aula_con_casas'),
    /** O cartão (índice em `cartas`) de cada casa: centenas, dezenas, unidades; `null` = vazia. */
    casas: z.tuple([casaSlot, casaSlot, casaSlot]).readonly(),
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
const casasSolution = z
  .strictObject({
    mechanic: z.literal('aula_con_casas'),
    /** O maior número com os três cartões. */
    numero: xint(100, 999),
    registro: kregistroSolucao.optional(),
    explanation: xexplanation,
    card: cardSolution.optional(),
    ...KIT_SOLUCAO,
  })
  .readonly()
type CasasPlay = z.infer<typeof casasPlay>

const digitos = (n: number) => [Math.floor(n / 100) % 10, Math.floor(n / 10) % 10, n % 10] as const
const casasCheias = (play: CasasPlay) => play.casas.every((cartao) => cartao !== null)

const casas = defineExplorador(
  { config: casasConfig, play: casasPlay, solution: casasSolution },
  {
    label: 'Construtor · Aula 1 · As casas do número',
    guide: {
      skill: 'Formar o maior número pelo valor de cada casa e registrar a decomposição',
      home: 'Escrevam 0, 3 e 4 em papeizinhos e formem o maior número. Por que o zero fica nas unidades? Depois escrevam 400 + 30 + 0.',
    },
    configIssue(config) {
      const cartao = semCartao(config)
      if (cartao) return cartao
      if (config.cartas.every((valor) => valor === 0))
        return [['cartas'], 'O maior número precisa de um cartão sem zero.']
      if (config.lacunas && config.lacunas.length !== 1)
        return [['lacunas'], 'O registro das casas tem uma lacuna: o número.']
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      if (solution.numero !== casasMaior(config.cartas))
        return 'O número é o maior com os três cartões.'
      if (solution.registro && solution.registro[0]?.certo !== solution.numero)
        return 'O registro lê o número montado.'
      return registroIssue(config.lacunas, solution.registro, undefined, [])
    },
    initialPlay: (config) => ({
      mechanic: 'aula_con_casas',
      casas: [null, null, null],
      registro: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      const postos = play.casas.filter((cartao) => cartao !== null)
      if (!xunique(postos)) return 'Um cartão está em duas casas.'
      if (temNumero(play.registro) && !casasCheias(play)) return 'Primeiro monte o número.'
      return registroPlayIssue(config.lacunas, play.registro)
    },
    answered: (_config, play) =>
      play.direta != null ||
      play.casas.some((cartao) => cartao !== null) ||
      temNumero(play.registro),
    evaluate(config, solution, play) {
      const valores = play.casas.map((cartao) =>
        cartao === null ? null : (config.cartas[cartao] ?? null),
      )
      const numero = valores.map((valor) => (valor === null ? '_' : String(valor))).join('')
      const summary = `Casas ${numero}.`
      const certo = digitos(solution.numero)
      const jogo = ((): FaiscaGameEvaluation => {
        if (valores[0] === 0) return xnotYet(ZERO_NA_FRENTE, summary, ['casa-0', 'volta-0'])
        const cheias = valores.filter((valor) => valor !== null).length
        if (config.momento === 1) {
          const erradas = [0, 1, 2].filter((c) => valores[c] != null && valores[c] !== certo[c])
          const c = erradas[0]
          if (c !== undefined)
            return xnotYet(CON_CASAS_PORQUE[c] ?? CON_CASAS_PORQUE[0], summary, [
              `casa-${c}`,
              ...erradas.map((k) => `volta-${k}`),
            ])
          if (cheias < 3)
            return xnotYet(
              cheias === 0
                ? 'Forme o maior número. Siga o plano: comece pela centena.'
                : cheias === 2
                  ? 'Isso. E o último cartão?'
                  : valores[0] !== null
                    ? `Isso: o ${certo[0]} na centena. Agora a dezena.`
                    : 'Isso. E o próximo cartão?',
              summary,
              [`etapa-${Math.min(cheias, 2) + 1}`],
            )
          const registro = confere(solution.registro, play.registro, undefined, {
            extras: ['etapa-3'],
          })
          if (registro.tipo === 'falta')
            return xnotYet(
              // Sem a soma pronta: as parcelas já estão no registro da tela (22/12/2026).
              'Número montado. Agora complete o registro: quanto dá ao todo? Use o teclado.',
              summary,
              ['etapa-3'],
            )
          if (registro.tipo === 'errado') return registro.avaliacao
          return xok(solution.explanation, `${summary} Registro certo.`)
        }
        if (cheias < 3) return xnotYet('E os outros cartões?', summary)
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
          config.semAntecipar
            ? `${valor} não é o maior. A dezena vale mais que a unidade: compare os dois cartões que sobraram.`
            : `${valor} não é o maior. A dezena vale mais que a unidade: o ${certo[1]} rende mais nas dezenas.`,
          summary,
          ['treme', 'volta-1', 'volta-2'],
        )
      })()
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // Momento 1: cada cartão posto confere (o errado volta). Momento 2: o zero nas centenas e as
    // três casas cheias. O número no registro e o porquê também decidem.
    decides(config, before, after) {
      const novas = [0, 1, 2].filter(
        (c) => after.casas[c] !== null && after.casas[c] !== before.casas[c],
      )
      if (novas.length) {
        if (config.momento === 1 || casasCheias(after)) return true
        const centena = after.casas[0]
        if (novas.includes(0) && centena != null && config.cartas[centena] === 0) return true
      }
      return kDigitou(before.registro, after.registro) || kEscolheuPorque(before, after)
    },
  },
)

// ── C02 · Quanto dura? ──────────────────────────────────────────────────────────────────────

/**
 * A linha do tempo de `hora` (a hora cheia do começo, 8h) até `ate` minutos depois, marcas a cada
 * 10 min. O marcador começa no `inicio` (minutos depois de `hora`) e a bandeira fica no `fim`.
 * Botões “+10 min” e “+1 hora” (este só de hora cheia em hora cheia); a tela recusa passar da
 * bandeira. Cada trecho vira um arco: até a hora cheia, as horas inteiras e o que falta. Com
 * `trechos`, o número de cada arco aparece (momento 1, “40 + 60 + 10 = ☐☐☐”); sem, só o total.
 * Na bandeira, o registro: uma lacuna (os minutos).
 */
const duracaoConfig = z
  .strictObject({
    mechanic: z.literal('aula_con_duracao'),
    momento,
    /** A hora cheia em que a linha começa. */
    hora: xint(0, 21),
    /** O começo da sessão, em minutos depois de `hora`. */
    inicio: xint(0, 170),
    /** O fim da sessão (a bandeira), em minutos depois de `hora`. */
    fim: xint(10, 180),
    /** O fim da linha, em minutos depois de `hora`. */
    ate: xint(30, 180),
    /** Mostra o número de cada trecho (o registro “40 + 60 + 10”). */
    trechos: z.boolean(),
    lacunas,
    card: card.optional(),
    ...KIT_CONFIG,
  })
  .readonly()
const duracaoPlay = z
  .strictObject({
    mechanic: z.literal('aula_con_duracao'),
    /** Onde o marcador chegou (minutos depois de `hora`). */
    chegou: xint(0, 180),
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
/** O que acende no material no número errado: o trecho da hora, o começo ou os trechos. */
export const CON_DURACAO_REALCES = ['hora', 'inicio', 'trechos'] as const
const duracaoSolution = z
  .strictObject({
    mechanic: z.literal('aula_con_duracao'),
    /** Quantos minutos dura. */
    minutos: xint(10, 180),
    registro: kregistroSolucao,
    realce: realce.optional(),
    explanation: xexplanation,
    card: cardSolution.optional(),
    ...KIT_SOLUCAO,
  })
  .readonly()
type DuracaoConfig = Readonly<{ hora: number; inicio: number; fim: number }>

/** A hora falada de um ponto da linha (“8h20”, “9h”). */
export const conDuracaoHora = (config: Readonly<{ hora: number }>, minutos: number) => {
  const h = config.hora + Math.floor(minutos / 60)
  const m = minutos % 60
  return `${h}h${m ? String(m).padStart(2, '0') : ''}`
}
/** Os trechos andados: do começo até a hora cheia, de hora em hora, e o que passou da última. */
export function conDuracaoTrechos(inicio: number, chegou: number): [number, number][] {
  const trechos: [number, number][] = []
  let a = inicio
  while (a < chegou) {
    const b = Math.min(chegou, (Math.floor(a / 60) + 1) * 60)
    trechos.push([a, b])
    a = b
  }
  return trechos
}
/** O passo do plano em que o marcador está (até a hora cheia, horas inteiras, o que falta). */
export function conDuracaoPasso(config: DuracaoConfig, chegou: number): number {
  const cheia = (Math.floor(config.inicio / 60) + 1) * 60
  const ultima = Math.floor(config.fim / 60) * 60
  return chegou < cheia ? 0 : chegou < ultima ? 1 : 2
}

const duracao = defineExplorador(
  { config: duracaoConfig, play: duracaoPlay, solution: duracaoSolution },
  {
    label: 'Construtor · Aula 2 · Quanto dura?',
    guide: {
      skill: 'Calcular uma duração: até a hora cheia, as horas inteiras e os minutos que faltam',
      home: 'Uma aula começa às 8h20 e termina às 10h10. Contem juntos: até as 9h, depois a hora inteira, depois os minutos. Uma hora tem 60 minutos, não 100.',
    },
    configIssue(config) {
      const cartao = semCartao(config)
      if (cartao) return cartao
      const { inicio, fim, ate } = config
      if ([inicio, fim, ate].some((m) => m % 10)) return [['inicio'], 'A linha anda de 10 em 10.']
      if (!(inicio < fim && fim <= ate)) return [['fim'], 'A bandeira fica depois do começo.']
      if (inicio % 60 === 0) return [['inicio'], 'O começo fica antes de uma hora cheia.']
      if (config.hora + Math.ceil(ate / 60) > 24) return [['hora'], 'A linha passa da meia-noite.']
      if (config.lacunas.length !== 1)
        return [['lacunas'], 'O registro da duração tem uma lacuna: os minutos.']
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      if (solution.minutos !== config.fim - config.inicio)
        return 'A duração é do começo até a bandeira.'
      if (solution.registro[0]?.certo !== solution.minutos) return 'O registro é a duração.'
      return registroIssue(config.lacunas, solution.registro, solution.realce, CON_DURACAO_REALCES)
    },
    initialPlay: (config) => ({
      mechanic: 'aula_con_duracao',
      chegou: config.inicio,
      registro: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      if (play.chegou < config.inicio || play.chegou > config.fim || play.chegou % 10)
        return 'O marcador fica entre o começo e a bandeira.'
      if (temNumero(play.registro) && play.chegou !== config.fim)
        return 'Primeiro chegue à bandeira.'
      return registroPlayIssue(config.lacunas, play.registro)
    },
    answered: (config, play) => play.chegou !== config.inicio || temNumero(play.registro),
    evaluate(config, solution, play) {
      const trechos = conDuracaoTrechos(config.inicio, play.chegou)
      const summary = `Chegou às ${conDuracaoHora(config, play.chegou)}; ${trechos.map(([a, b]) => b - a).join(' + ') || 'nada'}.`
      const jogo = ((): FaiscaGameEvaluation => {
        if (play.chegou < config.fim)
          return xnotYet(
            `Ande pela linha até a bandeira: ${conDuracaoHora(config, config.fim)}.`,
            summary,
            [`etapa-${conDuracaoPasso(config, play.chegou) + 1}`],
          )
        const registro = confere(solution.registro, play.registro, solution.realce, {
          extras: ['etapa-3'],
        })
        if (registro.tipo === 'falta')
          return xnotYet(
            `Chegou às ${conDuracaoHora(config, config.fim)}! ${
              config.trechos
                ? `Complete o registro: some os ${palavra(trechos.length)} trechos.`
                : 'Quantos minutos durou, ao todo?'
            }`,
            summary,
            ['etapa-3'],
          )
        if (registro.tipo === 'errado') return registro.avaliacao
        return xok(solution.explanation, `${summary} ${solution.minutos} minutos.`)
      })()
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // Chegar à bandeira decide (abre o registro); andar, a tela guia. O total digitado decide.
    decides: (config, before, after) =>
      (after.chegou === config.fim && before.chegou !== config.fim) ||
      kDigitou(before.registro, after.registro) ||
      kEscolheuPorque(before, after),
  },
)

// ── C03 · A posição no ciclo ────────────────────────────────────────────────────────────────

const figura = z.enum(SALTOS_FIGURAS)
const ARTIGO: Readonly<Record<SaltosFigura, string>> = { estrela: 'a', circulo: 'o', quadrado: 'o' }
/** O que acende no material: as posições que sobram, o bloco a mais, o último bloco, o meio. */
export const CON_CICLO_REALCES = ['sobra', 'outro', 'ultimo', 'meio'] as const

/**
 * O E02 (momento 2) com o passo do Construtor: a fila das posições 1 a `mostra` com o `bloco` de
 * figuras que se repete, o cartão da `posicao` coberto ao longe e uma régua de posições até o fim
 * do bloco dela. 1º passo: tocar no bloco (as figuras do começo); com `marcado`, ele já vem
 * marcado. 2º: “+1 bloco” pula um bloco na régua (a tela recusa passar da posição) e “Parar aqui”
 * para no último que cabe. 3º: com `lacunas`, o registro “23 = 7 blocos de 3 + ☐” (a sobra);
 * depois, escolher a figura da posição (três botões desenhados).
 *
 * Duas opções do Realizador, desligadas por padrão (os outros cursos não mudam):
 * - `sobraZero` (R12): a posição fecha um bloco e o registro da sobra dá 0 (“24 = 8 blocos de 3 +
 *   0”). As falas do registro seguem o protótipo: “quanto sobra depois deles?” e “Sobra 0: o 8º
 *   bloco termina no 24”.
 * - `mesmo` (R26): o 4º passo, “Mesmo símbolo”. Depois da figura certa, tocar, entre as posições
 *   `de` e `ate` (depois da perguntada), a única com a mesma figura (`mesmo` na jogada): a
 *   diferença até a perguntada é um bloco inteiro. A régua vai até `ate`; a fala que pede o passo
 *   e o porquê de cada posição errada ficam na solução (marcas `etapa-4`, `mesmo` e `mesmo-<p>`).
 */
const cicloConfig = z
  .strictObject({
    mechanic: z.literal('aula_con_ciclo'),
    momento,
    /** As figuras do bloco que se repete, na ordem. */
    bloco: z.array(figura).min(2).max(3).refine(xunique).readonly(),
    /** Quantos cartões da fila aparecem (blocos inteiros). */
    mostra: xint(6, 9),
    /** A posição perguntada, coberta ao longe. */
    posicao: xint(10, 60),
    /** O bloco já vem marcado (uma etapa de apoio a menos). */
    marcado: z.boolean(),
    /** O registro da sobra: uma lacuna. */
    lacunas: lacunas.optional(),
    /** A posição fecha um bloco: a sobra do registro é 0 (Realizador R12). */
    sobraZero: z.literal(true).optional(),
    /** O passo “Mesmo símbolo” entre as posições `de` e `ate` (Realizador R26). */
    mesmo: z
      .strictObject({ de: xint(11, 99), ate: xint(12, 99) })
      .readonly()
      .optional(),
    card: card.optional(),
    ...KIT_CONFIG,
  })
  .readonly()
const cicloPlay = z
  .strictObject({
    mechanic: z.literal('aula_con_ciclo'),
    /** Os cartões da fila tocados como o bloco (índices). */
    marcados: z.array(xint(0, 8)).max(9).refine(xunique).readonly(),
    /** Quantos blocos já pulou na régua. */
    blocos: xint(0, 30),
    /** Parou no último bloco que cabe (abre a sobra). */
    parou: z.boolean(),
    registro: kregistro,
    /** A figura escolhida para a posição. */
    figura: figura.nullable(),
    /** A posição tocada no passo “Mesmo símbolo” (só com `mesmo` na config). */
    mesmo: xint(1, 99).nullable().optional(),
    ...KIT_JOGADA,
  })
  .readonly()
const cicloSolution = z
  .strictObject({
    mechanic: z.literal('aula_con_ciclo'),
    /** A figura da posição perguntada. */
    figura,
    registro: kregistroSolucao.optional(),
    realce: realce.optional(),
    /** O porquê das figuras erradas e o que acende. */
    porques: z
      .array(
        z
          .strictObject({
            figura,
            text: xshortText,
            marca: z.enum(CON_CICLO_REALCES).optional(),
          })
          .readonly(),
      )
      .max(2)
      .readonly(),
    /** O passo “Mesmo símbolo”: a fala que o pede e o porquê de cada posição errada. */
    mesmo: z
      .strictObject({
        pedido: xshortText,
        porques: z
          .array(z.strictObject({ posicao: xint(1, 99), text: xshortText }).readonly())
          .max(5)
          .readonly(),
      })
      .readonly()
      .optional(),
    explanation: xexplanation,
    card: cardSolution.optional(),
    ...KIT_SOLUCAO,
  })
  .readonly()
type CicloConfig = z.infer<typeof cicloConfig>
type CicloPlay = z.infer<typeof cicloPlay>

/** O fim da régua: o fim do bloco da posição perguntada (com `mesmo`, até o fim do passo). */
export const conCicloRegua = (
  config: Readonly<{
    bloco: readonly unknown[]
    posicao: number
    mesmo?: Readonly<{ ate: number }>
  }>,
) =>
  Math.max(
    Math.ceil(config.posicao / config.bloco.length) * config.bloco.length,
    config.mesmo?.ate ?? 0,
  )
/** As posições do passo “Mesmo símbolo” (de `de` a `ate`), ou nenhuma. */
export const conCicloMesmoPosicoes = (
  config: Readonly<{ mesmo?: Readonly<{ de: number; ate: number }> }>,
) =>
  config.mesmo
    ? Array.from(
        { length: config.mesmo.ate - config.mesmo.de + 1 },
        (_, k) => (config.mesmo?.de ?? 0) + k,
      )
    : []
/** A posição do passo “Mesmo símbolo” com a mesma figura da perguntada (diferença: blocos inteiros). */
export const conCicloMesmo = (
  config: Readonly<{
    bloco: readonly unknown[]
    posicao: number
    mesmo?: Readonly<{ de: number; ate: number }>
  }>,
): number | null =>
  conCicloMesmoPosicoes(config).find((p) => (p - config.posicao) % config.bloco.length === 0) ??
  null
/** A figura de uma posição (1, 2, 3…). */
export const conCicloFigura = (
  config: Readonly<{ bloco: readonly SaltosFigura[] }>,
  posicao: number,
): SaltosFigura | null => config.bloco[(posicao - 1) % config.bloco.length] ?? null
/** Quantos blocos cabem inteiros até a posição. */
export const conCicloBlocos = (config: Readonly<{ bloco: readonly unknown[]; posicao: number }>) =>
  Math.floor(config.posicao / config.bloco.length)
const cicloBlocoPronto = (config: CicloConfig, play: CicloPlay) => {
  const k = config.bloco.length
  return config.marcado || (play.marcados.length === k && play.marcados.every((i) => i < k))
}
/** As posições que sobram depois do último bloco (“o 22 e o 23”). */
const listaPosicoes = (de: number, ate: number) => {
  const lista = Array.from({ length: Math.max(0, ate - de + 1) }, (_, k) => `o ${de + k}`)
  return lista.length > 1 ? `${lista.slice(0, -1).join(', ')} e ${lista.at(-1)}` : (lista[0] ?? '')
}

/**
 * A fala depois dos blocos (sem registro) ou do registro certo: “Sobram 2: o 22 e o 23.”; com
 * `sobraZero`, “Sobra 0: o 8º bloco termina no 24.”; com `mesmo` e sobra 1, “Sobra 1: só o 25, o
 * 1º depois do 24.”
 */
function cicloSobraFala(config: CicloConfig, blocos: number, comRegistro: boolean) {
  const pos = config.posicao
  const fimB = blocos * config.bloco.length
  const sobra = pos - fimB
  if (!comRegistro) return `${blocos} blocos chegam ao ${fimB}.`
  if (config.sobraZero) return `Sobra 0: o ${blocos}º bloco termina no ${pos}.`
  if (config.mesmo && sobra === 1) return `Sobra 1: só o ${pos}, o 1º depois do ${fimB}.`
  return `${sobra === 1 ? 'Sobra' : 'Sobram'} ${sobra}: ${listaPosicoes(fimB + 1, pos)}.`
}

const ciclo = defineExplorador(
  { config: cicloConfig, play: cicloPlay, solution: cicloSolution },
  {
    label: 'Construtor · Aula 3 · A posição no ciclo',
    guide: {
      skill: 'Achar a figura de uma posição pelo bloco que se repete e pela sobra',
      home: 'Desenhem estrela, círculo, quadrado e repitam. Qual figura fica na posição 23? Contem de 3 em 3 até 21: sobram 2, o 2º do bloco.',
    },
    configIssue(config) {
      const cartao = semCartao(config)
      if (cartao) return cartao
      const k = config.bloco.length
      if (config.mostra % k) return [['mostra'], 'A fila mostra blocos inteiros.']
      if (config.posicao <= config.mostra)
        return [['posicao'], 'A posição perguntada fica depois da fila.']
      if (config.lacunas && config.lacunas.length !== 1)
        return [['lacunas'], 'O registro do ciclo tem uma lacuna: a sobra.']
      if (config.sobraZero && (!config.lacunas || config.posicao % k))
        return [['sobraZero'], 'Com sobra zero, a posição fecha um bloco e há o registro.']
      if (config.mesmo) {
        const { de, ate } = config.mesmo
        if (de <= config.posicao || ate < de || ate - de > 4)
          return [['mesmo'], 'O passo do mesmo símbolo tem de 1 a 5 posições depois da perguntada.']
        const iguais = conCicloMesmoPosicoes(config).filter((p) => (p - config.posicao) % k === 0)
        if (iguais.length !== 1)
          return [['mesmo'], 'No passo do mesmo símbolo, só uma posição tem a mesma figura.']
      }
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      if (solution.figura !== conCicloFigura(config, config.posicao))
        return 'A figura é a da posição no bloco que se repete.'
      const sobra = config.posicao - conCicloBlocos(config) * config.bloco.length
      if (solution.registro && solution.registro[0]?.certo !== sobra)
        return 'O registro é a sobra depois dos blocos inteiros.'
      if (
        !xunique(solution.porques.map((item) => item.figura)) ||
        solution.porques.some(
          (item) => item.figura === solution.figura || !config.bloco.includes(item.figura),
        )
      )
        return 'Os porquês são das figuras erradas do bloco.'
      if (Boolean(config.mesmo) !== Boolean(solution.mesmo))
        return 'O passo do mesmo símbolo precisa estar na config e na solução.'
      if (solution.mesmo) {
        const posicoes = conCicloMesmoPosicoes(config)
        const certa = conCicloMesmo(config)
        const tocadas = solution.mesmo.porques.map((item) => item.posicao)
        if (!xunique(tocadas) || tocadas.some((p) => p === certa || !posicoes.includes(p)))
          return 'Os porquês são das posições erradas do passo do mesmo símbolo.'
      }
      return registroIssue(config.lacunas, solution.registro, solution.realce, CON_CICLO_REALCES)
    },
    initialPlay: (config) => ({
      mechanic: 'aula_con_ciclo',
      marcados: [],
      blocos: 0,
      parou: false,
      registro: [],
      figura: null,
      ...(config.mesmo ? { mesmo: null } : {}),
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      const k = config.bloco.length
      if (play.mesmo != null) {
        const { de, ate } = config.mesmo ?? { de: 0, ate: -1 }
        if (!config.mesmo) return 'Esta aula não tem o passo do mesmo símbolo.'
        if (play.mesmo < de || play.mesmo > ate) return 'Posição fora do passo.'
        if (play.figura !== conCicloFigura(config, config.posicao))
          return 'Primeiro o símbolo da posição.'
      }
      if (config.marcado && play.marcados.length) return 'O bloco já vem marcado.'
      if (play.marcados.some((i) => i >= config.mostra)) return 'Cartão desconhecido.'
      if ((play.blocos || play.parou) && !cicloBlocoPronto(config, play)) return 'Primeiro o bloco.'
      if (play.blocos * k > config.posicao) return 'Passou da posição.'
      if (play.parou && play.blocos !== conCicloBlocos(config)) return 'Ainda cabe outro bloco.'
      if ((temNumero(play.registro) || play.figura !== null) && !play.parou)
        return 'Primeiro pule os blocos.'
      if (play.figura !== null && !config.bloco.includes(play.figura)) return 'Figura desconhecida.'
      if (play.figura !== null && config.lacunas && play.registro[0] == null)
        return 'Primeiro complete o registro.'
      return registroPlayIssue(config.lacunas, play.registro)
    },
    answered: (_config, play) =>
      play.marcados.length > 0 || play.blocos > 0 || temNumero(play.registro),
    evaluate(config, solution, play) {
      const k = config.bloco.length
      const pos = config.posicao
      const fimB = play.blocos * k
      const summary = `Marcou ${play.marcados.length}; ${play.blocos} blocos${play.parou ? ', parou' : ''}; ${play.figura ?? 'sem figura'}.`
      const jogo = ((): FaiscaGameEvaluation => {
        if (!config.marcado) {
          const primeira = config.bloco[0] ?? 'estrela'
          const fora = play.marcados.find((i) => i >= k)
          if (fora !== undefined)
            return xnotYet(
              fora % k === 0
                ? `${maiuscula(`${ARTIGO[primeira]} ${SALTOS_NOMES[primeira]}`)} voltou: aqui o bloco recomeça. Toque nos primeiros.`
                : `Esse é de outro bloco. Toque nos ${k} primeiros.`,
              summary,
              [`fila-${fora}`],
            )
          if (play.marcados.length < k)
            return xnotYet(
              `${maiuscula(config.bloco.map((f) => SALTOS_NOMES[f]).join(', '))}... Qual fica na posição ${pos}? Primeiro toque no bloco que se repete.`,
              summary,
              ['etapa-1'],
            )
        }
        if (!play.parou)
          return xnotYet(
            play.blocos === 0
              ? `O bloco tem ${k} símbolos. Agora pule de ${k} em ${k} na régua, sem passar do ${pos}.`
              : `Continue: pule blocos sem passar do ${pos}.`,
            summary,
            ['etapa-2'],
          )
        const registro = confere(solution.registro, play.registro, solution.realce, {
          extras: ['etapa-3', 'registro'],
        })
        if (registro.tipo === 'falta')
          return xnotYet(
            config.sobraZero
              ? `${play.blocos} blocos chegam ao ${fimB}. Complete o registro: quanto sobra depois deles?`
              : `${play.blocos} blocos chegam ao ${fimB}. Complete o registro: quanto sobra até o ${pos}?`,
            summary,
            ['etapa-3', 'registro'],
          )
        if (registro.tipo === 'errado') return registro.avaliacao
        if (play.figura === null)
          return xnotYet(
            `${cicloSobraFala(config, play.blocos, Boolean(solution.registro))} Qual símbolo fica no ${pos}?`,
            summary,
            ['etapa-3', 'escolha'],
          )
        if (play.figura === solution.figura) {
          if (!solution.mesmo) return xok(solution.explanation, summary)
          if (play.mesmo == null)
            return xnotYet(solution.mesmo.pedido, summary, ['etapa-4', 'mesmo'])
          if (play.mesmo === conCicloMesmo(config)) return xok(solution.explanation, summary)
          const porque = solution.mesmo.porques.find((item) => item.posicao === play.mesmo)
          return xnotYet(
            porque?.text ?? `Compare com o ${pos}: a diferença precisa ser um bloco inteiro.`,
            summary,
            ['etapa-4', 'mesmo', `mesmo-${play.mesmo}`],
          )
        }
        const porque = solution.porques.find((item) => item.figura === play.figura)
        return xnotYet(porque?.text ?? `Conte os blocos até o ${pos}.`, summary, [
          'etapa-3',
          'escolha',
          `figura-${play.figura}`,
          ...(porque?.marca ? [porque.marca] : []),
        ])
      })()
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // O cartão de fora do bloco e o bloco completo conferem; pular blocos a tela guia; parar, o
    // número da sobra e a figura conferem.
    decides(config, before, after) {
      const k = config.bloco.length
      const novos = after.marcados.filter((i) => !before.marcados.includes(i))
      if (novos.some((i) => i >= k)) return true
      if (novos.length > 0 && cicloBlocoPronto(config, after)) return true
      if (after.parou && !before.parou) return true
      if (after.figura !== null && after.figura !== before.figura) return true
      if (after.mesmo != null && after.mesmo !== before.mesmo) return true
      return kDigitou(before.registro, after.registro) || kEscolheuPorque(before, after)
    },
  },
)

// ── C04 · A barra que se reparte ────────────────────────────────────────────────────────────

/** O que acende no material: a metade usada, o novo inteiro, o terço usado, o que sobra. */
export const CON_FRACOES_REALCES = ['usada', 'resto', 'terco', 'sobra'] as const
export const CON_FRACOES_METADES = ['esquerda', 'direita'] as const
/**
 * A barra mais comprida: 36 peças (até 24 desde o Construtor; 30 e 36 entraram na revisão do
 * Arquiteto de 22/12/2026, sem as tesouras, que só cabem até 24 peças na tela).
 */
export const CON_FRACOES_MAX_PECAS = 36
/** Até quantas peças a barra pode ter as tesouras de cada corte. */
export const CON_FRACOES_MAX_PECAS_TESOURAS = 24
type Metade = (typeof CON_FRACOES_METADES)[number]

/**
 * A barra de `pecas` quadradinhos. 1º: cortar em 2 partes iguais (“÷ 2”, ou, com `tesouras`, a
 * tesoura do corte do meio; os outros cortes a tela recusa) e tocar numa metade para usá-la (fica
 * cinza). 2º: o que restou é o NOVO inteiro: cortar em 3 (“÷ 3” ou as tesouras do resto) e usar uma
 * parte. 3º: contar o que sobra. `lacunas` com 3 lacunas: “metade de 12 = ☐”, “um terço de 6 = ☐”
 * e “sobram ☐” (momento 1); com 1: só “sobram ☐☐” (momento 2, uma etapa a menos).
 */
const fracoesConfig = z
  .strictObject({
    mechanic: z.literal('aula_con_fracoes'),
    momento,
    /** Quantas peças a barra tem (a metade se reparte em 3): 6 a 36, múltiplo de 6. */
    pecas: xint(6, CON_FRACOES_MAX_PECAS),
    /** As tesouras de cada corte (além dos botões ÷ 2 e ÷ 3). */
    tesouras: z.boolean(),
    /** 3 lacunas (metade, terço do resto, sobram) ou 1 (sobram). */
    lacunas,
    card: card.optional(),
    ...KIT_CONFIG,
  })
  .readonly()
const fracoesPlay = z
  .strictObject({
    mechanic: z.literal('aula_con_fracoes'),
    /** O corte da metade (antes da peça `corte`). */
    corte: xint(1, CON_FRACOES_MAX_PECAS - 1).nullable(),
    /** A metade usada. */
    metade: z.enum(CON_FRACOES_METADES).nullable(),
    /** Os cortes do resto em 3 partes. */
    cortes: z
      .array(xint(1, CON_FRACOES_MAX_PECAS - 1))
      .max(2)
      .refine(xunique)
      .readonly(),
    /** A primeira peça da parte do resto usada. */
    terco: xint(0, CON_FRACOES_MAX_PECAS - 1).nullable(),
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
const fracoesSolution = z
  .strictObject({
    mechanic: z.literal('aula_con_fracoes'),
    /** Quantas peças sobram. */
    sobram: xint(1, CON_FRACOES_MAX_PECAS),
    registro: kregistroSolucao,
    realce: realce.optional(),
    explanation: xexplanation,
    card: cardSolution.optional(),
    ...KIT_SOLUCAO,
  })
  .readonly()

/** O resto depois de usar a metade: [primeira peça, depois da última]. */
export function conFracoesResto(pecas: number, metade: Metade | null): [number, number] {
  const h = pecas / 2
  return metade === 'esquerda' ? [h, pecas] : metade === 'direita' ? [0, h] : [0, pecas]
}
/** Os dois cortes que repartem o resto em 3 partes iguais. */
export function conFracoesCortesDoResto(pecas: number, metade: Metade | null): [number, number] {
  const [a, b] = conFracoesResto(pecas, metade)
  const u = (b - a) / 3
  return [a + u, a + 2 * u]
}
const fracoesMeio = (config: Readonly<{ lacunas: readonly number[] }>) =>
  config.lacunas.length === 3

const fracoes = defineExplorador(
  { config: fracoesConfig, play: fracoesPlay, solution: fracoesSolution },
  {
    label: 'Construtor · Aula 4 · A barra que se reparte',
    guide: {
      skill: 'Usar uma fração de um inteiro e depois uma fração do que restou',
      home: 'Com 12 tampinhas: separem a metade e guardem. Das 6 que ficaram, separem um terço. Quantas sobram? O terço é das 6, não das 12.',
    },
    configIssue(config) {
      const cartao = semCartao(config)
      if (cartao) return cartao
      if (config.pecas % 6) return [['pecas'], 'A metade da barra se reparte em 3 partes iguais.']
      if (config.tesouras && config.pecas > CON_FRACOES_MAX_PECAS_TESOURAS)
        return [['tesouras'], 'As tesouras só cabem em barras de até 24 peças.']
      if (config.lacunas.length !== 1 && config.lacunas.length !== 3)
        return [['lacunas'], 'O registro tem 3 lacunas (metade, terço, sobram) ou só a última.']
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      const h = config.pecas / 2
      const u = h / 3
      if (solution.sobram !== h - u) return 'Sobra o resto menos um terço dele.'
      const certos = fracoesMeio(config) ? [h, u, h - u] : [h - u]
      if (solution.registro.map((lacuna) => lacuna.certo).join() !== certos.join())
        return 'O registro é metade, terço do resto e sobram.'
      return registroIssue(config.lacunas, solution.registro, solution.realce, CON_FRACOES_REALCES)
    },
    initialPlay: (config) => ({
      mechanic: 'aula_con_fracoes',
      corte: null,
      metade: null,
      cortes: [],
      terco: null,
      registro: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      const n = config.pecas
      if (play.corte !== null && play.corte !== n / 2) return 'A metade é o corte do meio.'
      if (play.metade !== null && play.corte === null) return 'Primeiro corte.'
      const certos = conFracoesCortesDoResto(n, play.metade)
      if (
        play.cortes.length &&
        (play.metade === null || play.cortes.some((c) => !certos.includes(c)))
      )
        return 'Os cortes repartem o resto em 3.'
      if (play.terco !== null) {
        const [a] = conFracoesResto(n, play.metade)
        if (play.cortes.length < 2 || ![a, ...certos].includes(play.terco))
          return 'A parte usada é um terço do resto.'
      }
      const ultima = config.lacunas.length - 1
      if (fracoesMeio(config) && play.registro[0] != null && play.metade === null)
        return 'Primeiro use a metade.'
      if (play.registro.some((valor, i) => i > 0 && valor != null) && play.terco === null)
        return 'Primeiro use o terço.'
      if (ultima === 0 && play.registro[0] != null && play.terco === null)
        return 'Primeiro use o terço.'
      return registroPlayIssue(config.lacunas, play.registro)
    },
    answered: (_config, play) => play.corte !== null || temNumero(play.registro),
    evaluate(config, solution, play) {
      const n = config.pecas
      const h = n / 2
      const meio = fracoesMeio(config)
      const ultima = config.lacunas.length - 1
      const summary = `Corte ${play.corte ?? '-'}; metade ${play.metade ?? '-'}; cortes ${play.cortes.join(',') || '-'}; terço ${play.terco ?? '-'}.`
      const jogo = ((): FaiscaGameEvaluation => {
        if (play.corte === null)
          return xnotYet(
            `A barra tem ${n} peças. Use a metade: corte a barra em 2 partes iguais.`,
            summary,
            ['etapa-1'],
          )
        if (play.metade === null)
          return xnotYet('Duas metades iguais. Toque numa metade para usar.', summary, ['etapa-1'])
        if (meio) {
          const metade = confere(solution.registro, play.registro, solution.realce, {
            ate: 1,
            extras: ['etapa-1'],
          })
          if (metade.tipo === 'falta')
            return xnotYet(`Metade usada. Complete: metade de ${n} é quanto?`, summary, ['etapa-1'])
          if (metade.tipo === 'errado') return metade.avaliacao
        }
        if (play.cortes.length < 2)
          return xnotYet(
            meio
              ? `Isso! Restam ${h}: elas são o novo inteiro. Agora corte esse resto em 3.`
              : 'Metade usada. O que restou é o novo inteiro. Agora um terço dele.',
            summary,
            ['etapa-2'],
          )
        if (play.terco === null)
          return xnotYet('Três partes iguais do resto. Toque numa para usar.', summary, ['etapa-2'])
        if (meio) {
          const terco = confere(solution.registro, play.registro, solution.realce, {
            desde: 1,
            ate: 2,
            extras: ['etapa-2'],
          })
          if (terco.tipo === 'falta')
            return xnotYet(`Um terço usado. Complete: um terço de ${h} é quanto?`, summary, [
              'etapa-2',
            ])
          if (terco.tipo === 'errado') return terco.avaliacao
        }
        const sobram = confere(solution.registro, play.registro, solution.realce, {
          desde: ultima,
          extras: ['etapa-3'],
        })
        if (sobram.tipo === 'falta')
          return xnotYet(
            meio ? 'Isso! Agora conte: quantas peças sobram?' : `Quantas peças sobram, das ${n}?`,
            summary,
            ['etapa-3'],
          )
        if (sobram.tipo === 'errado') return sobram.avaliacao
        return xok(solution.explanation, `${summary} Sobram ${solution.sobram}.`)
      })()
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // Usar uma parte e o número digitado decidem; cortar, a tela guia (e recusa o corte errado).
    decides: (_config, before, after) =>
      (after.metade !== null && after.metade !== before.metade) ||
      (after.terco !== null && after.terco !== before.terco) ||
      kDigitou(before.registro, after.registro) ||
      kEscolheuPorque(before, after),
  },
)

// ── C05 · A balança ─────────────────────────────────────────────────────────────────────────

/** O que acende no material no número errado: as pequenas da direita. */
export const CON_BALANCA_REALCES = ['direita'] as const

/**
 * A balança do E09: no prato da esquerda, `quantas` caixas “?” e `soltas` pequenas; no da direita,
 * `direita` pequenas. Tirar pequenas (arrastar para fora ou tocar): a tela recusa tirar a caixa e
 * tirar do lado que já subiu, e inclina o braço. Com 2 lacunas (momento 1): só as caixas contra o
 * resto abre “12 − 2 = ☐☐” e depois “10 ÷ 2 = ☐☐” (o 10 já vem). Com 1 (momento 2): só “cada
 * caixa = ☐”, que pode ser digitado a qualquer momento. Ao acertar, o resto se reparte em montes,
 * um embaixo de cada caixa.
 *
 * As peças da jogada: `0…quantas−1` são as caixas; depois as `soltas`; depois as da direita.
 */
const balancaConfig = z
  .strictObject({
    mechanic: z.literal('aula_con_balanca'),
    momento,
    /** As caixas iguais “?” do prato da esquerda. */
    quantas: xint(2, 3),
    /** As pequenas junto das caixas. */
    soltas: xint(1, 6),
    /** As pequenas do prato da direita. */
    direita: xint(3, 16),
    /** 2 lacunas (o que sobra, o valor de cada caixa) ou 1 (o valor de cada caixa). */
    lacunas,
    card: card.optional(),
    ...KIT_CONFIG,
  })
  .readonly()
const balancaPlay = z
  .strictObject({
    mechanic: z.literal('aula_con_balanca'),
    /** As peças tiradas, na ordem. */
    fora: z.array(xint(0, 24)).max(24).refine(xunique).readonly(),
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
const balancaSolution = z
  .strictObject({
    mechanic: z.literal('aula_con_balanca'),
    /** Quanto vale cada caixa, em pequenas. */
    valor: xint(1, 16),
    registro: kregistroSolucao,
    realce: realce.optional(),
    explanation: xexplanation,
    card: cardSolution.optional(),
    ...KIT_SOLUCAO,
  })
  .readonly()
type BalancaConfigK1 = Readonly<{ quantas: number; soltas: number; direita: number }>

const comoE09 = (config: BalancaConfigK1) => ({
  incognita: 'caixa' as const,
  quantas: config.quantas,
  soltas: config.soltas,
  direita: config.direita,
})
/** Os pesos de cada prato e se só as caixas ficaram contra as pequenas (balança igual). */
export const conBalanca = (config: BalancaConfigK1, fora: readonly number[]) =>
  aulaExpBalanca(comoE09(config), fora)
/** Por que essa peça não sai agora (`pronto`, `fora`, `caixa`, `subiu`), ou `null`. */
export const conBalancaRecusa = (config: BalancaConfigK1, fora: readonly number[], peca: number) =>
  aulaExpBalancaRecusa(comoE09(config), fora, peca)
/** Quantas peças a balança tem. */
export const conBalancaPecas = (config: BalancaConfigK1) => aulaExpBalancaPecas(comoE09(config))
const balancaDuas = (config: Readonly<{ lacunas: readonly number[] }>) =>
  config.lacunas.length === 2

const balanca = defineExplorador(
  { config: balancaConfig, play: balancaPlay, solution: balancaSolution },
  {
    label: 'Construtor · Aula 5 · A balança',
    guide: {
      skill: 'Tirar o mesmo dos dois lados de uma igualdade e repartir',
      home: 'Duas caixas iguais e 2 tampinhas pesam como 12 tampinhas. Tirem 2 de cada lado: as caixas valem 10. Cada uma vale 5.',
    },
    configIssue(config) {
      const cartao = semCartao(config)
      if (cartao) return cartao
      const resto = config.direita - config.soltas
      if (resto <= 0 || resto % config.quantas)
        return [['direita'], 'Cada caixa vale um número inteiro de pequenas.']
      if (config.lacunas.length !== 1 && config.lacunas.length !== 2)
        return [['lacunas'], 'O registro tem 2 lacunas (o que sobra, cada caixa) ou só a última.']
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      const resto = config.direita - config.soltas
      if (solution.valor * config.quantas !== resto)
        return 'Cada caixa vale o que sobra repartido entre as caixas.'
      const certos = balancaDuas(config) ? [resto, solution.valor] : [solution.valor]
      if (solution.registro.map((lacuna) => lacuna.certo).join() !== certos.join())
        return 'O registro é o que sobra e o valor de cada caixa.'
      return registroIssue(config.lacunas, solution.registro, solution.realce, CON_BALANCA_REALCES)
    },
    initialPlay: (config) => ({
      mechanic: 'aula_con_balanca',
      fora: [],
      registro: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      if (play.fora.some((peca) => peca >= conBalancaPecas(config))) return 'Peça desconhecida.'
      for (let k = 0; k < play.fora.length; k++) {
        const recusa = conBalancaRecusa(config, play.fora.slice(0, k), play.fora[k] ?? 0)
        if (recusa) return `Essa peça não sai (${recusa}).`
      }
      if (balancaDuas(config) && temNumero(play.registro) && !conBalanca(config, play.fora).pronto)
        return 'Primeiro deixe só as caixas na balança.'
      return registroPlayIssue(config.lacunas, play.registro)
    },
    answered: (_config, play) => play.fora.length > 0 || temNumero(play.registro),
    evaluate(config, solution, play) {
      const agora = conBalanca(config, play.fora)
      const resto = config.direita - config.soltas
      const summary = `${agora.esquerda} contra ${agora.direita}; tirou ${play.fora.length}; registro ${play.registro.join(',') || '-'}.`
      const ultima = config.lacunas.length - 1
      const naBalanca = (): FaiscaGameEvaluation =>
        agora.igual
          ? xnotYet('Tire o mesmo dos dois lados.', summary, ['etapa-1'])
          : xnotYet('A balança inclinou. Tire o mesmo dos dois lados.', summary, [
              'etapa-1',
              'inclinada',
            ])
      const jogo = ((): FaiscaGameEvaluation => {
        if (!balancaDuas(config)) {
          // Uma etapa a menos: o valor de cada caixa pode vir antes de tirar (de cabeça).
          const valor = confere(solution.registro, play.registro, solution.realce, {
            extras: ['etapa-2'],
          })
          if (valor.tipo === 'certo') return xok(solution.explanation, summary)
          if (valor.tipo === 'errado') return valor.avaliacao
          if (!agora.pronto) return naBalanca()
          return xnotYet('Igual! Só as caixas de um lado. Quanto vale cada caixa?', summary, [
            'etapa-2',
          ])
        }
        if (!agora.pronto) return naBalanca()
        const sobra = confere(solution.registro, play.registro, solution.realce, {
          ate: 1,
          extras: ['etapa-1'],
        })
        if (sobra.tipo === 'falta')
          return xnotYet(
            `Igual! Ficaram só as caixas. Complete: ${config.direita} − ${config.soltas} é quanto?`,
            summary,
            ['etapa-1'],
          )
        if (sobra.tipo === 'errado') return sobra.avaliacao
        const cada = confere(solution.registro, play.registro, solution.realce, {
          desde: ultima,
          extras: ['etapa-2'],
        })
        if (cada.tipo === 'falta')
          return xnotYet(
            `Isso: as ${palavraF(config.quantas)} caixas valem ${resto}. Agora reparta entre as ${palavraF(config.quantas)}.`,
            summary,
            ['etapa-2'],
          )
        if (cada.tipo === 'errado') return cada.avaliacao
        return xok(solution.explanation, summary)
      })()
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // Ficar só com as caixas (balança igual) decide; tirar peças, a tela guia. O número também.
    decides: (config, before, after) =>
      (conBalanca(config, after.fora).pronto && !conBalanca(config, before.fora).pronto) ||
      kDigitou(before.registro, after.registro) ||
      kEscolheuPorque(before, after),
  },
)

export const K1_MECHANICS = [
  'aula_con_casas',
  'aula_con_duracao',
  'aula_con_ciclo',
  'aula_con_fracoes',
  'aula_con_balanca',
] as const
export const K1_CONFIGS = [
  casasConfig,
  duracaoConfig,
  cicloConfig,
  fracoesConfig,
  balancaConfig,
] as const
export const K1_PLAYS = [casasPlay, duracaoPlay, cicloPlay, fracoesPlay, balancaPlay] as const
export const K1_SOLUTIONS = [
  casasSolution,
  duracaoSolution,
  cicloSolution,
  fracoesSolution,
  balancaSolution,
] as const
export const K1_LOGICA = {
  aula_con_casas: casas,
  aula_con_duracao: duracao,
  aula_con_ciclo: ciclo,
  aula_con_fracoes: fracoes,
  aula_con_balanca: balanca,
} as const
