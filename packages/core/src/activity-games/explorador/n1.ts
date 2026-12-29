import { z } from 'zod'
import type { FaiscaGameEvaluation } from '../evaluate'
import { defineExplorador, xexplanation, xint, xnotYet, xok, xunique } from './base'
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

/**
 * Inventor · experiências NOVAS das aulas do curso de matemática (11–12 anos), grupo 1: I05 restos,
 * I06 paridade, I07 sinais, I08/I21 barras (canvas de 18/12/2026). Arquivo do agente deste grupo:
 * só ele mexe aqui.
 *
 * Cada aula tem a seção "Faça você" com dois momentos (`momento: 1 | 2`), cada um uma config de
 * uma destas mecânicas `aula_inv_*`: o que sobra na divisão (I05: as peças em grupos e, no momento
 * 2, a máquina “× 3 + 1” com o relógio de restos), pares e ímpares (I06: os cartões de bolinhas e,
 * no momento 2, o tabuleiro com dominós), os sinais que coincidem (I07, o MMC nas duas trilhas) e
 * as duas barras de soma e diferença (I08 e I21: o mesmo brinquedo, com os números da config).
 * Todas usam o kit comum (`./kit-aulas`): o plano, o tema, o registro parcial pelo teclado de toque
 * e o passo do Inventor (a previsão antes, o “Por quê?” depois do acerto).
 *
 * Referência de comportamento, falas e números: os protótipos `I05-Restos`, `I06-Paridade`,
 * `I07-Sinais`, `I08-Barras` e `I21-Somadif` (`gen-aulas-inv/i05.py` … `i21.py`). Nenhum tem botão
 * Conferir: o toque que decide já confere. Quando o passo atual está certo e falta o próximo, o
 * avaliador devolve `not_yet` com a fala do próximo passo e a marca `etapa-N` (N = o passo do
 * plano, de 1 a 3). O número errado de uma lacuna devolve o porquê dele (da solução), as marcas
 * `lacuna` e `lacuna-<i>` e o que treme no material (`realce` da solução). As ações que só guiam
 * (fazer mais um grupo, pôr um dominó, marcar um toque) a tela confere sozinha, com as falas do
 * protótipo (as `inv…Fala` daqui, as mesmas do servidor).
 *
 * Nas falas da solução, `{n}` vira o número digitado (“Se sobram {n}, ainda cabe mais um dominó.”).
 */

const momento = z.union([z.literal(1), z.literal(2)])
const fala = z.string().trim().min(1).max(300)
/**
 * `semAntecipar: true` (restos e paridade; o Arquiteto liga, revisão de 22/12/2026): as falas fixas
 * e a tela não dizem o número de uma lacuna ainda vazia (os grupos, a sobra, o resto da conclusão,
 * a soma dos três cartões e o par ou ímpar dela); dizem o que conferir. Ausente = como antes.
 */
const semAntecipar = z.literal(true)

/**
 * O que acende no material quando a lacuna `lacuna` recebe `valor` (sem `valor`: qualquer número
 * que não é um dos erros previstos da lacuna).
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

const temNumero = (valores: readonly (number | null)[]) => valores.some((v) => v !== null)
const comN = (texto: string, n: number) => texto.replaceAll('{n}', String(n))
const lista = (valores: readonly (number | null)[]) =>
  valores.map((v) => (v === null ? '_' : String(v))).join(',') || '-'

/** O registro da solução: os números certos na ordem, e cada realce de uma lacuna e do material. */
function registroIssue(
  registro: readonly KitLacunaSolucao[],
  certos: readonly number[],
  realces: Realce | undefined,
  marcas: readonly string[],
): string | null {
  if (registro.map((lacuna) => lacuna.certo).join() !== certos.join())
    return `O registro é ${certos.join(', ')}.`
  if (realces?.some((item) => item.lacuna >= registro.length || !marcas.includes(item.marca)))
    return 'Cada realce é de uma lacuna e de uma parte do material.'
  return null
}

/**
 * Confere as lacunas `desde`…`ate - 1` (`kConfereRegistro`). No número errado que não é um dos
 * erros previstos, `especial` pode dar a fala (um erro que depende da jogada); `{n}` vira o número
 * e o realce do material entra nas marcas.
 */
function confere(
  registro: readonly KitLacunaSolucao[],
  valores: readonly (number | null)[] | undefined,
  realces: Realce | undefined,
  opcoes: Readonly<{
    desde?: number
    ate?: number
    extras?: readonly string[]
    especial?: (indice: number, valor: number) => string | null
  }> = {},
): KitRegistroConferido {
  const conferido = kConfereRegistro(registro, valores, opcoes)
  if (conferido.tipo !== 'errado') return conferido
  const valor = valores?.[conferido.indice] ?? 0
  const previsto = registro[conferido.indice]?.erros?.some((erro) => erro.valor === valor)
  const especial = previsto ? null : opcoes.especial?.(conferido.indice, valor)
  const daLacuna = realces?.filter((item) => item.lacuna === conferido.indice) ?? []
  // O realce sem `valor` é o de qualquer outro número (o `outro` e o `especial`), não dos previstos.
  const marca = (
    daLacuna.find((item) => item.valor === valor) ??
    (previsto ? undefined : daLacuna.find((item) => item.valor === undefined))
  )?.marca
  const avaliacao = conferido.avaliacao
  return {
    ...conferido,
    avaliacao: {
      ...avaliacao,
      feedback: comN(especial ?? avaliacao.feedback, valor),
      marks: [...(avaliacao.marks ?? []), ...(marca ? [marca] : [])],
    },
  }
}

/** Quantos algarismos cabem em cada lacuna (o protótipo deixa digitar o erro provável, como 12). */
function registroPlayIssue(
  valores: readonly (number | null)[],
  maximos: readonly number[],
): string | null {
  const issue = kRegistroPlayIssue(valores, maximos.length, Math.max(...maximos))
  if (issue) return issue
  if (valores.some((v, i) => v !== null && String(v).length > (maximos[i] ?? 0)))
    return 'Algarismos demais numa lacuna.'
  return null
}

// ── I05 · O que sobra ──────────────────────────────────────────────────────────────────────

/**
 * Momento 1: `pecas` peças soltas e o botão “+1 grupo de `divisor`”: cada grupo vai para uma
 * bandeja (tocar numa peça solta ou na próxima bandeja também faz um grupo). Com menos peças que o
 * divisor, o botão mostra a sobra (`viuSobra`) e abre o registro “16 = 3 × ☐ + ☐”.
 * Momento 2: os `cartoes` (todos com o mesmo resto por `divisor`) e a máquina “× `vezes` + `mais`”:
 * tocar num cartão mostra a conta e as peças dão voltas no relógio de `divisor` casas; o ponteiro
 * para no resto: “22 deixa resto ☐”. Dois testes (obrigatórios) e a conclusão “O resto é sempre ☐”.
 */
const restosConfig = z
  .strictObject({
    mechanic: z.literal('aula_inv_restos'),
    momento,
    divisor: xint(2, 9),
    /** Momento 1: as peças soltas (até 20: a grade tem 4 colunas). */
    pecas: xint(4, 20).optional(),
    /** Momento 2: os cartões dos números testados. */
    cartoes: z.array(xint(1, 99)).min(2).max(3).refine(xunique).readonly().optional(),
    /** Momento 2: a máquina “× vezes + mais”. */
    vezes: xint(2, 9).optional(),
    mais: xint(0, 9).optional(),
    semAntecipar: semAntecipar.optional(),
    card: z.never().optional(),
    ...KIT_CONFIG,
  })
  .readonly()
const restosPlay = z
  .strictObject({
    mechanic: z.literal('aula_inv_restos'),
    /** Momento 1: os grupos que já foram para as bandejas. */
    grupos: xint(0, 10),
    /** Momento 1: tentou mais um grupo e viu que não cabe (a sobra). */
    viuSobra: z.boolean(),
    /** Momento 2: os cartões testados (índices em `cartoes`), na ordem. */
    testes: z.array(xint(0, 2)).max(2).refine(xunique).readonly(),
    /** Momento 1: grupos e sobra. Momento 2: o resto de cada teste e a conclusão. */
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
/** O que treme no material: a sobra (momento 1) ou a casa onde o ponteiro parou (momento 2). */
export const INV_RESTOS_REALCES = ['sobra', 'ponteiro'] as const
const restosSolution = z
  .strictObject({
    mechanic: z.literal('aula_inv_restos'),
    /** O resto (momento 1: o das peças; momento 2: o de todos os testes). */
    resto: xint(0, 8),
    /** Momento 1: quantos grupos cabem. */
    quociente: xint(1, 10).optional(),
    registro: kregistroSolucao,
    /** A fala de um resto igual ou maior que o divisor (o erro do vídeo 7); `{n}` = o número. */
    grande: fala,
    /** Momento 2: a fala de quem digita as voltas completas (`{n}`) no lugar do resto. */
    voltas: fala.optional(),
    realce: realce.optional(),
    explanation: xexplanation,
    card: z.never().optional(),
    ...KIT_SOLUCAO,
  })
  .readonly()
type RestosConfig = z.infer<typeof restosConfig>

/** O número que a máquina devolve para o cartão `n` (`n × vezes + mais`). */
export const invRestosMaquina = (config: Readonly<{ vezes?: number; mais?: number }>, n: number) =>
  n * (config.vezes ?? 1) + (config.mais ?? 0)
/** Momento 1: quantos grupos cabem e quantas peças sobram. */
export const invRestosConta = (config: Readonly<{ pecas?: number; divisor: number }>) => {
  const pecas = config.pecas ?? 0
  return { grupos: Math.floor(pecas / config.divisor), sobra: pecas % config.divisor }
}
/** As falas do protótipo que a tela também diz (as mesmas do servidor). */
export const invRestosFala = {
  comeco: (config: RestosConfig) =>
    `${config.pecas} peças. Faça grupos de ${config.divisor}: toque em "+1 grupo de ${config.divisor}".`,
  grupo: (config: RestosConfig, g: number) =>
    g === invRestosConta(config).grupos
      ? config.semAntecipar
        ? `Ainda cabe outro? Tente mais um grupo de ${config.divisor}.`
        : `${g} grupos. Ainda cabe outro? Tente mais um grupo de ${config.divisor}.`
      : g === 1
        ? `Um grupo de ${config.divisor} na bandeja 1. Continue.`
        : `${g} grupos. Continue.`,
  sobra: (config: RestosConfig) =>
    config.semAntecipar
      ? `Não cabe outro grupo de ${config.divisor}. Complete o registro: quantos grupos você fez?`
      : `Só sobra ${invRestosConta(config).sobra}: não cabe outro grupo de ${config.divisor}. Complete o registro: quantos grupos?`,
  cartoes: (config: RestosConfig) =>
    `Os cartões deixam resto ${(config.cartoes?.[0] ?? 0) % config.divisor} por ${config.divisor}. Toque num deles e veja a máquina.`,
  maquina: (config: RestosConfig, n: number) => {
    const total = invRestosMaquina(config, n)
    return `${n} × ${config.vezes} + ${config.mais} = ${total}. Veja as ${total} peças dando voltas no relógio de ${config.divisor}.`
  },
  parou: (total: number) => `Parou! Complete: ${total} deixa resto quanto?`,
}

const restos = defineExplorador(
  { config: restosConfig, play: restosPlay, solution: restosSolution },
  {
    label: 'Inventor · Aula 5 · O que sobra',
    guide: {
      skill:
        'Dividir em grupos e ver o resto: o resto é sempre menor que o divisor, e só o resto decide o resto de uma conta',
      home: 'Separem 16 feijões em grupos de 3: quantos grupos e quanto sobra? Depois: um número deixa resto 2 por 5; o triplo mais 1 deixa que resto? Testem 7 e 12, e expliquem com 3 × 2 + 1.',
    },
    configIssue(config) {
      if (config.momento === 1) {
        if (!config.pecas || config.cartoes || config.vezes || config.mais !== undefined)
          return [['pecas'], 'O momento 1 tem só as peças.']
        const { grupos, sobra } = invRestosConta(config)
        if (sobra === 0) return [['pecas'], 'As peças precisam deixar sobra.']
        if (grupos < 2 || grupos > 5) return [['pecas'], 'Cabem de 2 a 5 bandejas.']
        return null
      }
      if (config.pecas || !config.cartoes || !config.vezes || config.mais === undefined)
        return [['cartoes'], 'O momento 2 tem os cartões e a máquina.']
      const restosDosCartoes = config.cartoes.map((n) => n % config.divisor)
      if (new Set(restosDosCartoes).size !== 1 || restosDosCartoes[0] === 0)
        return [['cartoes'], 'Os cartões deixam o mesmo resto, que não é zero.']
      if (config.cartoes.some((n) => invRestosMaquina(config, n) > 99))
        return [['cartoes'], 'A máquina dá no máximo 99.']
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      if (config.momento === 1) {
        const { grupos, sobra } = invRestosConta(config)
        if (solution.quociente !== grupos || solution.resto !== sobra)
          return 'O quociente e o resto são os das peças.'
        return registroIssue(
          solution.registro,
          [grupos, sobra],
          solution.realce,
          INV_RESTOS_REALCES,
        )
      }
      const cartoes = config.cartoes ?? []
      const resto = invRestosMaquina(config, cartoes[0] ?? 0) % config.divisor
      if (cartoes.some((n) => invRestosMaquina(config, n) % config.divisor !== resto))
        return 'A máquina deixa o mesmo resto em todos os cartões.'
      if (solution.resto !== resto || solution.quociente !== undefined)
        return 'O resto é o da máquina.'
      if (!solution.voltas) return 'O momento 2 explica as voltas completas.'
      return registroIssue(
        solution.registro,
        [resto, resto, resto],
        solution.realce,
        INV_RESTOS_REALCES,
      )
    },
    initialPlay: (config) => ({
      mechanic: 'aula_inv_restos',
      grupos: 0,
      viuSobra: false,
      testes: [],
      registro: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      if (config.momento === 1) {
        if (play.testes.length) return 'O momento 1 não tem cartões.'
        const { grupos } = invRestosConta(config)
        if (play.grupos > grupos) return 'Não cabe outro grupo.'
        if (play.viuSobra && play.grupos !== grupos) return 'A sobra aparece depois dos grupos.'
        if (temNumero(play.registro) && !play.viuSobra) return 'Primeiro faça os grupos.'
        return registroPlayIssue(play.registro, [2, 2])
      }
      if (play.grupos || play.viuSobra) return 'O momento 2 não tem bandejas.'
      if (play.testes.some((i) => i >= (config.cartoes?.length ?? 0))) return 'Cartão desconhecido.'
      for (const k of [0, 1])
        if (play.registro[k] != null && play.testes[k] === undefined)
          return 'Primeiro teste um cartão.'
      if (play.testes.length === 2 && play.registro[0] == null)
        return 'Primeiro complete o 1º teste.'
      if (play.registro[2] != null && (play.testes.length < 2 || play.registro[1] == null))
        return 'Primeiro faça os dois testes.'
      return registroPlayIssue(play.registro, [2, 2, 2])
    },
    answered: (_config, play) =>
      play.grupos > 0 || play.viuSobra || play.testes.length > 0 || temNumero(play.registro),
    evaluate(config, solution, play) {
      const d = config.divisor
      const jogo = ((): FaiscaGameEvaluation => {
        if (config.momento === 1) {
          const { grupos, sobra } = invRestosConta(config)
          const summary = `Grupos ${play.grupos}${play.viuSobra ? ', viu a sobra' : ''}; registro ${lista(play.registro)}.`
          if (play.grupos === 0) return xnotYet(invRestosFala.comeco(config), summary, ['etapa-1'])
          if (!play.viuSobra)
            return xnotYet(invRestosFala.grupo(config, play.grupos), summary, [
              play.grupos < grupos ? 'etapa-1' : 'etapa-2',
            ])
          const q = confere(solution.registro, play.registro, solution.realce, {
            ate: 1,
            extras: ['etapa-3'],
          })
          if (q.tipo === 'falta') return xnotYet(invRestosFala.sobra(config), summary, ['etapa-3'])
          if (q.tipo === 'errado') return q.avaliacao
          const s = confere(solution.registro, play.registro, solution.realce, {
            desde: 1,
            extras: ['etapa-3'],
            especial: (_indice, valor) => (valor >= d ? solution.grande : null),
          })
          if (s.tipo === 'falta')
            return xnotYet(`Isso: ${grupos} grupos. E quantas peças sobram?`, summary, ['etapa-3'])
          if (s.tipo === 'errado') return s.avaliacao
          return xok(
            solution.explanation,
            `${summary} ${config.pecas} = ${d} × ${grupos} + ${sobra}.`,
          )
        }
        const cartoes = config.cartoes ?? []
        const testados = play.testes.map((i) => cartoes[i] ?? 0)
        const summary = `Testes ${testados.join(', ') || '-'}; registro ${lista(play.registro)}.`
        if (!testados.length) return xnotYet(invRestosFala.cartoes(config), summary, ['etapa-1'])
        for (const [k, n] of testados.entries()) {
          const total = invRestosMaquina(config, n)
          const teste = confere(solution.registro, play.registro, solution.realce, {
            desde: k,
            ate: k + 1,
            extras: [`etapa-${k + 1}`],
            especial: (_indice, valor) =>
              valor >= d
                ? solution.grande
                : valor === Math.floor(total / d)
                  ? (solution.voltas ?? null)
                  : null,
          })
          if (teste.tipo === 'falta')
            return xnotYet(invRestosFala.maquina(config, n), summary, [`etapa-${k + 1}`])
          if (teste.tipo === 'errado') return teste.avaliacao
        }
        if (testados.length < 2)
          return xnotYet(
            config.semAntecipar
              ? 'Isso. Será sorte? Teste outro cartão.'
              : `Isso: resto ${solution.resto}. Será sorte? Teste outro cartão.`,
            summary,
            ['etapa-2'],
          )
        const fim = confere(solution.registro, play.registro, solution.realce, {
          desde: 2,
          extras: ['etapa-3'],
          especial: (_indice, valor) => (valor >= d ? solution.grande : null),
        })
        if (fim.tipo === 'falta')
          return xnotYet(
            config.semAntecipar
              ? 'De novo a mesma casa! Conclua: o resto é sempre quanto?'
              : `De novo resto ${solution.resto}! Conclua: o resto é sempre quanto?`,
            summary,
            ['etapa-3'],
          )
        if (fim.tipo === 'errado') return fim.avaliacao
        return xok(solution.explanation, `${summary} O resto é sempre ${solution.resto}.`)
      })()
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // Ver a sobra e testar um cartão decidem; fazer os grupos a tela guia. O número e o porquê
    // também decidem.
    decides: (_config, before, after) =>
      after.testes.length > before.testes.length ||
      (after.viuSobra && !before.viuSobra) ||
      kDigitou(before.registro, after.registro) ||
      kEscolheuPorque(before, after),
  },
)

// ── I06 · Pares e o que sobra ─────────────────────────────────────────────────────────────

const impar = xint(1, 13).refine((n) => n % 2 === 1, { message: 'Um número ímpar.' })
const trio = z.tuple([impar, impar, impar]).readonly()
const paridade = z.enum(['par', 'impar'])
const domino = z.strictObject({ r: xint(0, 6), c: xint(0, 6), d: z.enum(['h', 'v']) }).readonly()

/**
 * Momento 1: os `trios` de ímpares, cada cartão desenhado como pares de bolinhas e uma sozinha.
 * Juntar dois (tocar um e depois o outro, ou arrastar um sobre o outro): as duas sozinhas viram um
 * par. Juntar o terceiro: sobra uma sozinha. Registro “3 + 5 + 7 = ☐☐” e os botões par / ímpar;
 * depois “Teste outro trio” (o 2º trio, só com os botões; juntar é opcional).
 * Momento 2: o tabuleiro `lado` × `lado` de duas cores e os dominós (tocar numa casa põe um, deitado
 * ou em pé; girar; desfazer). Com 3 dominós, “Contar as casas”: “25 casas, de 2 em 2: sobra ☐”.
 */
const paridadeConfig = z
  .strictObject({
    mechanic: z.literal('aula_inv_paridade'),
    momento,
    /** Momento 1: os dois trios de ímpares. */
    trios: z.tuple([trio, trio]).readonly().optional(),
    /** Momento 2: o lado do tabuleiro (ímpar: o número de casas é ímpar). */
    lado: xint(3, 7).optional(),
    semAntecipar: semAntecipar.optional(),
    card: z.never().optional(),
    ...KIT_CONFIG,
  })
  .readonly()
const paridadePlay = z
  .strictObject({
    mechanic: z.literal('aula_inv_paridade'),
    /** Momento 1: o trio à vista (0 ou 1). */
    trio: xint(0, 1),
    /** Momento 1: os cartões juntos (índices do trio), uma partição de 0, 1 e 2. */
    grupos: z
      .array(z.array(xint(0, 2)).min(1).max(3).readonly())
      .min(1)
      .max(3)
      .readonly(),
    /** Momento 1: o que a criança escolheu para cada trio. */
    paridade: z.array(paridade.nullable()).max(2).readonly(),
    /** Momento 2: os dominós, na ordem em que entraram. */
    dominos: z.array(domino).max(24).readonly(),
    /** Momento 2: tocou em “Contar as casas”. */
    contou: z.boolean(),
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
/** O que treme no material: a bolinha sozinha (momento 1) ou a casa que sobra (momento 2). */
export const INV_PARIDADE_REALCES = ['sozinha', 'sobra'] as const
const paridadeSolution = z
  .strictObject({
    mechanic: z.literal('aula_inv_paridade'),
    /** Momento 1: a soma do 1º trio. Momento 2: as casas que sobram. */
    resposta: xint(0, 99),
    registro: kregistroSolucao,
    realce: realce.optional(),
    explanation: xexplanation,
    card: z.never().optional(),
    ...KIT_SOLUCAO,
  })
  .readonly()
type ParidadeConfig = z.infer<typeof paridadeConfig>
type ParidadePlay = z.infer<typeof paridadePlay>
export type InvDomino = z.infer<typeof domino>

const soma = (valores: readonly number[]) => valores.reduce((total, v) => total + v, 0)
/** Os números de um grupo de cartões do trio `trio`. */
export const invParidadeValores = (
  config: Readonly<{ trios?: readonly (readonly number[])[] }>,
  trio: number,
  grupo: readonly number[],
) => grupo.map((i) => config.trios?.[trio]?.[i] ?? 0)
/** As casas cobertas pelos dominós (`"r_c"`). */
export function invParidadeCobertas(dominos: readonly InvDomino[]): Set<string> {
  const cobertas = new Set<string>()
  for (const d of dominos) {
    cobertas.add(`${d.r}_${d.c}`)
    cobertas.add(`${d.r + (d.d === 'v' ? 1 : 0)}_${d.c + (d.d === 'h' ? 1 : 0)}`)
  }
  return cobertas
}
/** Por que o dominó não entra ali (ou `null`): casa ocupada, sai do tabuleiro, metade em cima. */
export function invParidadeRecusa(
  lado: number,
  dominos: readonly InvDomino[],
  novo: InvDomino,
): 'ocupada' | 'fora' | 'metade' | null {
  const cobertas = invParidadeCobertas(dominos)
  const r2 = novo.r + (novo.d === 'v' ? 1 : 0)
  const c2 = novo.c + (novo.d === 'h' ? 1 : 0)
  if (novo.r >= lado || novo.c >= lado) return 'fora'
  if (cobertas.has(`${novo.r}_${novo.c}`)) return 'ocupada'
  if (r2 >= lado || c2 >= lado) return 'fora'
  if (cobertas.has(`${r2}_${c2}`)) return 'metade'
  return null
}
/** Ainda cabe um dominó em algum lugar? */
export function invParidadeCabe(lado: number, dominos: readonly InvDomino[]): boolean {
  for (let r = 0; r < lado; r++)
    for (let c = 0; c < lado; c++)
      for (const d of ['h', 'v'] as const)
        if (!invParidadeRecusa(lado, dominos, { r, c, d })) return true
  return false
}
/** A partição de 0, 1 e 2 em grupos (cada cartão em um só). */
const particao = (grupos: readonly (readonly number[])[]) =>
  grupos.flat().length === 3 && xunique(grupos.flat())

/** As falas do protótipo que a tela também diz. */
export const invParidadeFala = {
  juntar: 'Junte dois cartões: toque num e depois no outro, ou arraste um sobre o outro.',
  par: (config: ParidadeConfig, grupo: readonly number[]) => {
    const valores = invParidadeValores(config, 0, grupo)
    const s = soma(valores)
    return `${valores.join(' + ')} = ${s}: as duas sozinhas formaram um par. ${s} é par! Agora junte o terceiro.`
  },
  outroTrio: (config: ParidadeConfig) => {
    const [a, b, c] = config.trios?.[1] ?? [0, 0, 0]
    return `Outro trio: ${a}, ${b} e ${c}. A soma é par ou ímpar? Escolha. Pode juntar para ver.`
  },
  dominos: 'Toque numa casa para pôr um dominó. "Girar" deixa o dominó deitado ou em pé.',
  contar: (lado: number) =>
    `São ${lado} × ${lado} = ${lado * lado} casas. Cada dominó cobre 2. De 2 em 2, sobra quanto?`,
}

/** A fase da jogada (o que decide é mudar de fase). */
function paridadeFase(config: ParidadeConfig, play: ParidadePlay): string {
  if (config.momento === 2) return play.contou ? 'contou' : 'dominos'
  if (play.trio === 1) return `trio2-${play.paridade[1] ?? '-'}`
  return `trio1-${play.grupos.length}-${play.paridade[0] ?? '-'}`
}

const paridadeJogo = defineExplorador(
  { config: paridadeConfig, play: paridadePlay, solution: paridadeSolution },
  {
    label: 'Inventor · Aula 6 · Pares e o que sobra',
    guide: {
      skill:
        'Justificar com pares e ímpares: dois ímpares fazem par, três ímpares dão ímpar; 25 casas não se cobrem de 2 em 2',
      home: 'Desenhem 3, 5 e 7 como pares de bolinhas e uma sozinha. Juntem: o que acontece com as sozinhas? Testar não prova; a bolinha que sobra prova.',
    },
    configIssue(config) {
      if (config.momento === 1) {
        if (!config.trios || config.lado) return [['trios'], 'O momento 1 tem só os dois trios.']
        return null
      }
      if (config.trios || !config.lado) return [['lado'], 'O momento 2 tem só o tabuleiro.']
      if (config.lado % 2 === 0) return [['lado'], 'O tabuleiro tem um número ímpar de casas.']
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      const certo =
        config.momento === 1 ? soma(config.trios?.[0] ?? []) : (config.lado ?? 0) ** 2 % 2
      if (solution.resposta !== certo)
        return config.momento === 1 ? 'A resposta é a soma do 1º trio.' : 'Sobra uma casa.'
      return registroIssue(solution.registro, [certo], solution.realce, INV_PARIDADE_REALCES)
    },
    initialPlay: (config) => ({
      mechanic: 'aula_inv_paridade',
      trio: 0,
      grupos: [[0], [1], [2]],
      paridade: [],
      dominos: [],
      contou: false,
      registro: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      if (!particao(play.grupos)) return 'Cada cartão fica num grupo só.'
      if (config.momento === 1) {
        if (play.dominos.length || play.contou) return 'O momento 1 não tem tabuleiro.'
        if (play.trio === 0 && temNumero(play.registro) && play.grupos.length !== 1)
          return 'Primeiro junte os três cartões.'
        if (play.paridade[0] != null && play.registro[0] == null)
          return 'Primeiro complete o registro.'
        if (play.paridade[1] != null && play.trio !== 1) return 'O 2º trio ainda não apareceu.'
        if (play.trio === 1 && (play.paridade[0] !== 'impar' || play.registro[0] == null))
          return 'Primeiro termine o 1º trio.'
        return registroPlayIssue(play.registro, [2])
      }
      if (play.trio || play.grupos.length !== 3 || play.paridade.length)
        return 'O momento 2 não tem cartões.'
      const lado = config.lado ?? 0
      for (const [k, d] of play.dominos.entries())
        if (invParidadeRecusa(lado, play.dominos.slice(0, k), d)) return 'Dominó fora do lugar.'
      if (play.contou && play.dominos.length < 3) return 'Ponha pelo menos 3 dominós antes.'
      if (temNumero(play.registro) && !play.contou) return 'Primeiro conte as casas.'
      return registroPlayIssue(play.registro, [2])
    },
    answered: (_config, play) =>
      play.grupos.length < 3 ||
      play.trio > 0 ||
      play.paridade.some((p) => p != null) ||
      play.dominos.length > 0 ||
      play.contou ||
      temNumero(play.registro),
    evaluate(config, solution, play) {
      const jogo = ((): FaiscaGameEvaluation => {
        if (config.momento === 2) {
          const lado = config.lado ?? 0
          const summary = `${play.dominos.length} dominós${play.contou ? ', contou' : ''}; registro ${lista(play.registro)}.`
          if (!play.contou) return xnotYet(invParidadeFala.dominos, summary, ['etapa-1'])
          const sobra = confere(solution.registro, play.registro, solution.realce, {
            extras: ['etapa-2'],
          })
          if (sobra.tipo === 'falta')
            return xnotYet(invParidadeFala.contar(lado), summary, ['etapa-2'])
          if (sobra.tipo === 'errado') return sobra.avaliacao
          return xok(solution.explanation, summary)
        }
        const trio1 = config.trios?.[0] ?? [0, 0, 0]
        const total = soma(trio1)
        const escolhas = play.paridade.map((p) => p ?? '-').join(',') || '-'
        const summary = `Trio ${play.trio + 1}; ${play.grupos.length} grupos; registro ${lista(play.registro)}; ${escolhas}.`
        if (play.trio === 0 && play.grupos.length === 3)
          return xnotYet(invParidadeFala.juntar, summary, ['etapa-1'])
        if (play.trio === 0 && play.grupos.length === 2)
          return xnotYet(
            invParidadeFala.par(config, play.grupos.find((g) => g.length === 2) ?? []),
            summary,
            ['etapa-2'],
          )
        const registro = confere(solution.registro, play.registro, solution.realce, {
          extras: ['etapa-3'],
        })
        if (registro.tipo === 'falta')
          return xnotYet(
            config.semAntecipar
              ? 'Os três juntos. Olhe a bolinha sozinha e complete a soma.'
              : `${total}: ímpar. Uma bolinha ficou sem par. Complete: ${trio1.join(' + ')} = ?`,
            summary,
            ['etapa-3'],
          )
        if (registro.tipo === 'errado') return registro.avaliacao
        const p0 = play.paridade[0] ?? null
        if (p0 === null)
          return xnotYet(`${total}. E ${total} é par ou ímpar? Toque num botão.`, summary, [
            'etapa-3',
          ])
        if (p0 === 'par')
          return xnotYet(`Olhe a bolinha sozinha: em ${total}, uma fica sem par.`, summary, [
            'etapa-3',
            'paridade-par',
            'sozinha',
          ])
        if (play.trio === 0)
          return xnotYet(`${total} é ímpar. Será sorte? Teste outro trio.`, summary, [
            'etapa-3',
            'outro',
          ])
        const p1 = play.paridade[1] ?? null
        if (p1 === null) return xnotYet(invParidadeFala.outroTrio(config), summary, ['etapa-3'])
        if (p1 === 'par')
          return xnotYet('Junte as sozinhas: duas fazem par, e a terceira fica sem par.', summary, [
            'etapa-3',
            'paridade-par',
            'sozinha',
          ])
        return xok(solution.explanation, summary)
      })()
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // Juntar no 1º trio, escolher par ou ímpar e contar as casas decidem; os dominós, juntar no
    // 2º trio e abrir o 2º trio a tela guia. O número e o porquê também decidem.
    decides: (config, before, after) =>
      (paridadeFase(config, after) !== paridadeFase(config, before) &&
        !(after.trio === 1 && before.trio === 0)) ||
      kDigitou(before.registro, after.registro) ||
      kEscolheuPorque(before, after),
  },
)

// ── I07 · Os sinais que coincidem ────────────────────────────────────────────────────────

/**
 * Duas trilhas de 0 a `ate` segundos (marcas a cada `marca`): o sino A toca a cada `a` s e o
 * apito B a cada `b` s. “+a s” e “+b s” marcam o próximo toque; primeiro A (o plano). Com
 * `multiplos` (momento 1), depois de 2 toques de A o registro pede o 3º (“A: 12, 24, ☐☐”); com
 * `brilho`, os encontros brilham assim que aparecem. Por fim, “primeiro encontro: ☐☐ s” (o MMC).
 */
const sinaisConfig = z
  .strictObject({
    mechanic: z.literal('aula_inv_sinais'),
    momento,
    a: xint(2, 60),
    b: xint(2, 60),
    ate: xint(12, 200),
    marca: xint(1, 30),
    /** Os encontros brilham assim que os dois sinais tocam juntos (momento 1). */
    brilho: z.boolean(),
    /** O registro dos múltiplos de A antes de B (momento 1). */
    multiplos: z.boolean(),
    card: z.never().optional(),
    ...KIT_CONFIG,
  })
  .readonly()
const sinaisPlay = z
  .strictObject({
    mechanic: z.literal('aula_inv_sinais'),
    /** Os toques marcados de A e de B (a contagem; o k-ésimo toque é k × a). */
    A: xint(0, 60),
    B: xint(0, 60),
    /** Com `multiplos`: o 3º toque de A e o encontro; sem: só o encontro. */
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
/** O que treme no material: a trilha A ou a B. */
export const INV_SINAIS_REALCES = ['trilha-a', 'trilha-b'] as const
const sinaisSolution = z
  .strictObject({
    mechanic: z.literal('aula_inv_sinais'),
    /** O primeiro encontro (o MMC). */
    encontro: xint(2, 200),
    registro: kregistroSolucao,
    /**
     * As falas do encontro errado que não está nos erros previstos, pelo que toca aos `{n}` s: os
     * dois (um encontro mais tarde), só A ou só B. Nenhum: o `outro` da lacuna.
     */
    toques: z.strictObject({ ambos: fala, soA: fala, soB: fala }).readonly(),
    realce: realce.optional(),
    explanation: xexplanation,
    card: z.never().optional(),
    ...KIT_SOLUCAO,
  })
  .readonly()
type SinaisConfig = z.infer<typeof sinaisConfig>
type SinaisJogada = Readonly<{ A: number; B: number; registro: readonly (number | null)[] }>

const mdc = (x: number, y: number): number => (y === 0 ? x : mdc(y, x % y))
/** O primeiro encontro dos dois sinais (o MMC). */
export const invSinaisMmc = (config: Readonly<{ a: number; b: number }>) =>
  (config.a * config.b) / mdc(config.a, config.b)
/**
 * Os toques à vista: os marcados e, com `multiplos`, o 3º de A assim que o registro o tem (3 × a,
 * como no protótipo). Públicos: só repetem a config.
 */
export function invSinaisToques(
  config: Readonly<{ a: number; b: number; multiplos: boolean }>,
  play: SinaisJogada,
) {
  const terceiro = config.multiplos && play.registro[0] === 3 * config.a ? 3 : 0
  const A = Array.from({ length: Math.max(play.A, terceiro) }, (_, i) => (i + 1) * config.a)
  const B = Array.from({ length: play.B }, (_, i) => (i + 1) * config.b)
  return { A, B, juntos: A.filter((t) => B.includes(t)) }
}
/**
 * A fase do jogo: marcar A (`A`), o 3º toque de A no registro (`a3`), marcar B (`B`) e o
 * encontro (`enc`). Pública: só a config e a jogada.
 */
export function invSinaisFase(
  config: Readonly<{ a: number; b: number; multiplos: boolean; brilho: boolean }>,
  play: SinaisJogada,
): 'A' | 'a3' | 'B' | 'enc' {
  if (play.A < 2) return 'A'
  if (config.multiplos && play.registro[0] !== 3 * config.a) return 'a3'
  if (config.brilho ? invSinaisToques(config, play).juntos.length === 0 : play.B < 2) return 'B'
  return 'enc'
}
/** O índice da lacuna do encontro. */
export const invSinaisEncontro = (config: Readonly<{ multiplos: boolean }>) =>
  config.multiplos ? 1 : 0
/** As falas do protótipo que a tela também diz. */
export const invSinaisFala = {
  comeco: (config: SinaisConfig) =>
    config.multiplos
      ? `O sino A toca a cada ${config.a} s e o apito B a cada ${config.b} s. Toque em +${config.a} s para marcar A.`
      : `Agora ${config.a} s e ${config.b} s, sem o registro do meio. Marque os toques de A.`,
  a3: (config: SinaisConfig) =>
    `A toca aos ${config.a} e aos ${2 * config.a}. Qual é o próximo toque? Complete o registro.`,
  b: (config: SinaisConfig) =>
    config.multiplos
      ? `Isso: ${config.a}, ${2 * config.a}, ${3 * config.a}. Agora os toques de B: toque em +${config.b} s.`
      : `A: ${config.a} e ${2 * config.a}. Agora marque os toques de B: toque em +${config.b} s.`,
  enc: (config: SinaisConfig) =>
    config.brilho
      ? 'Os dois tocam juntos! Complete: o primeiro encontro é aos quantos segundos?'
      : 'Quando tocam juntos pela primeira vez? Marque mais, se precisar, e digite.',
}

const sinais = defineExplorador(
  { config: sinaisConfig, play: sinaisPlay, solution: sinaisSolution },
  {
    label: 'Inventor · Aula 7 · Os sinais que coincidem',
    guide: {
      skill:
        'Achar o primeiro encontro de dois ciclos pelos múltiplos comuns (o MMC), sem somar nem multiplicar sem pensar',
      home: 'Um pisca-pisca acende a cada 12 s e outro a cada 18 s. Listem os toques de cada um: 12, 24, 36… e 18, 36… Qual é o primeiro número nas duas listas?',
    },
    configIssue(config) {
      if (config.a >= config.b) return [['a'], 'O sinal A é o mais rápido.']
      if (config.ate % config.marca) return [['ate'], 'A trilha termina numa marca.']
      if (config.ate / config.marca > 16) return [['marca'], 'No máximo 16 marcas.']
      if (invSinaisMmc(config) > config.ate) return [['ate'], 'O encontro cabe na trilha.']
      if (config.multiplos && 3 * config.a > config.ate) return [['ate'], 'O 3º toque de A cabe.']
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      if (solution.encontro !== invSinaisMmc(config)) return 'O encontro é o MMC.'
      const certos = config.multiplos ? [3 * config.a, solution.encontro] : [solution.encontro]
      return registroIssue(solution.registro, certos, solution.realce, INV_SINAIS_REALCES)
    },
    initialPlay: (config) => ({
      mechanic: 'aula_inv_sinais',
      A: 0,
      B: 0,
      registro: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      if (play.A * config.a > config.ate || play.B * config.b > config.ate)
        return 'A trilha não vai tão longe.'
      if (config.multiplos && play.registro[0] != null && play.A < 2)
        return 'Primeiro marque dois toques de A.'
      if (play.B > 0 && (play.A < 2 || (config.multiplos && play.registro[0] == null)))
        return 'Primeiro os toques de A.'
      if (play.registro[invSinaisEncontro(config)] != null && play.B === 0)
        return 'Primeiro os toques de B.'
      return registroPlayIssue(play.registro, config.multiplos ? [2, 3] : [3])
    },
    answered: (_config, play) => play.A > 0 || play.B > 0 || temNumero(play.registro),
    evaluate(config, solution, play) {
      const jogo = ((): FaiscaGameEvaluation => {
        const summary = `A ${play.A}, B ${play.B}; registro ${lista(play.registro)}.`
        if (play.A < 2) return xnotYet(invSinaisFala.comeco(config), summary, ['etapa-1'])
        if (config.multiplos) {
          const a3 = confere(solution.registro, play.registro, solution.realce, {
            ate: 1,
            extras: ['etapa-1'],
          })
          if (a3.tipo === 'falta') return xnotYet(invSinaisFala.a3(config), summary, ['etapa-1'])
          if (a3.tipo === 'errado') return a3.avaliacao
        }
        const encontro = confere(solution.registro, play.registro, solution.realce, {
          desde: invSinaisEncontro(config),
          extras: ['etapa-3'],
          especial: (_indice, valor) => {
            if (valor === 0) return null
            const emA = valor % config.a === 0
            const emB = valor % config.b === 0
            if (emA && emB) return solution.toques.ambos
            if (emA) return solution.toques.soA
            if (emB) return solution.toques.soB
            return null
          },
        })
        if (encontro.tipo === 'errado') return encontro.avaliacao
        if (invSinaisFase(config, play) === 'B')
          return xnotYet(invSinaisFala.b(config), summary, ['etapa-2'])
        if (encontro.tipo === 'falta')
          return xnotYet(invSinaisFala.enc(config), summary, ['etapa-3'])
        return xok(solution.explanation, `${summary} Encontro ${solution.encontro}.`)
      })()
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // Mudar de fase (o 3º toque de A pedido, os toques de B prontos) decide; cada toque a tela
    // guia. O número e o porquê também decidem.
    decides: (config, before, after) =>
      invSinaisFase(config, after) !== invSinaisFase(config, before) ||
      kDigitou(before.registro, after.registro) ||
      kEscolheuPorque(before, after),
  },
)

// ── I08 / I21 · Duas barras (soma e diferença) ──────────────────────────────────────────────

/**
 * O modelo de barras: a barra do maior é a do menor mais o pedaço da `diferenca`; a chave diz
 * “juntos: `soma`”. Tirar o pedaço (arrastar para fora, tocar nele ou no botão) deixa duas barras
 * iguais. Momento 1 (registro completo): “7 − 3 = ☐”, “4 ÷ 2 = ☐”, devolver o pedaço ao maior e
 * “maior = 2 + 3 = ☐”. Momento 2 (uma etapa a menos): tirar e digitar o maior. Com diferença 0,
 * tirar diz que as barras já são iguais. O mesmo brinquedo nas aulas 8 e 21.
 */
const barrasConfig = z
  .strictObject({
    mechanic: z.literal('aula_inv_barras'),
    momento,
    soma: xint(2, 40),
    diferenca: xint(0, 20),
    card: z.never().optional(),
    ...KIT_CONFIG,
  })
  .readonly()
const barrasPlay = z
  .strictObject({
    mechanic: z.literal('aula_inv_barras'),
    /** O pedaço da diferença: na barra do maior, fora (tirado) ou devolvido ao maior. */
    pedaco: z.enum(['barra', 'fora', 'volta']),
    /** Momento 1: soma − diferença, ÷ 2 (o menor) e o maior. Momento 2: o maior. */
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
/** O que treme no material: o pedaço, a chave da soma ou as barras iguais. */
export const INV_BARRAS_REALCES = ['pedaco', 'chave', 'iguais'] as const
const barrasSolution = z
  .strictObject({
    mechanic: z.literal('aula_inv_barras'),
    maior: xint(1, 40),
    registro: kregistroSolucao,
    realce: realce.optional(),
    explanation: xexplanation,
    card: z.never().optional(),
    ...KIT_SOLUCAO,
  })
  .readonly()
type BarrasConfig = z.infer<typeof barrasConfig>

/** O maior, o menor e as duas barras iguais juntas (públicos: só repetem a config). */
export const invBarras = (config: Readonly<{ soma: number; diferenca: number }>) => ({
  maior: (config.soma + config.diferenca) / 2,
  menor: (config.soma - config.diferenca) / 2,
  iguais: config.soma - config.diferenca,
})
/** Quantos algarismos cabem em cada lacuna (como o protótipo: o erro provável de 2 algarismos). */
export const invBarrasMaximos = (config: Readonly<{ momento: 1 | 2 }>) =>
  config.momento === 1 ? [2, 1, 2] : [2]
/** As falas do protótipo que a tela também diz. */
export const invBarrasFala = {
  comeco: (config: BarrasConfig) =>
    config.momento === 1
      ? `Juntos são ${config.soma}; o maior tem o pedaço ${config.diferenca} a mais. Tire o pedaço: arraste, toque nele ou no botão.`
      : config.diferenca
        ? `Agora somam ${config.soma} e a diferença é ${config.diferenca}. Tire o pedaço e descubra o maior.`
        : `Agora somam ${config.soma} e a diferença é 0. Toque em “Comparar barras” e descubra quanto vale cada uma.`,
}

const barras = defineExplorador(
  { config: barrasConfig, play: barrasPlay, solution: barrasSolution },
  {
    label: 'Inventor · Aulas 8 e 21 · Duas barras',
    guide: {
      skill:
        'Achar dois números pela soma e pela diferença: tirar a diferença, repartir e devolver o pedaço ao maior',
      home: 'Dois números somam 7 e a diferença é 3. Desenhem duas barras: a do maior tem um pedaço 3 a mais. Tirem o pedaço: 7 − 3 = 4, 4 ÷ 2 = 2, o maior é 2 + 3 = 5.',
    },
    configIssue(config) {
      if (config.diferenca >= config.soma) return [['diferenca'], 'A diferença é menor que a soma.']
      if ((config.soma - config.diferenca) % 2)
        return [['diferenca'], 'Soma e diferença dão números inteiros.']
      if (config.momento === 1 && config.diferenca === 0)
        return [['diferenca'], 'O momento 1 tem o pedaço da diferença.']
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      const { maior, menor, iguais } = invBarras(config)
      if (solution.maior !== maior) return 'O maior é (soma + diferença) ÷ 2.'
      const certos = config.momento === 1 ? [iguais, menor, maior] : [maior]
      return registroIssue(solution.registro, certos, solution.realce, INV_BARRAS_REALCES)
    },
    initialPlay: (config) => ({
      mechanic: 'aula_inv_barras',
      pedaco: 'barra',
      registro: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      if (temNumero(play.registro) && play.pedaco === 'barra') return 'Primeiro tire o pedaço.'
      if (config.momento === 2 && play.pedaco === 'volta') return 'O pedaço volta só no fim.'
      if (config.momento === 1) {
        if (play.pedaco === 'volta' && play.registro[1] == null)
          return 'Primeiro reparta as barras iguais.'
        if (play.registro[1] != null && play.registro[0] == null) return 'Uma lacuna de cada vez.'
        if (play.registro[2] != null && play.pedaco !== 'volta') return 'Primeiro devolva o pedaço.'
      }
      return registroPlayIssue(play.registro, invBarrasMaximos(config))
    },
    answered: (_config, play) => play.pedaco !== 'barra' || temNumero(play.registro),
    evaluate(config, solution, play) {
      const { menor, iguais } = invBarras(config)
      const { soma: S, diferenca: D } = config
      const summary = `Pedaço ${play.pedaco}; registro ${lista(play.registro)}.`
      const jogo = ((): FaiscaGameEvaluation => {
        if (play.pedaco === 'barra')
          return xnotYet(invBarrasFala.comeco(config), summary, ['etapa-1'])
        if (config.momento === 2) {
          const maior = confere(solution.registro, play.registro, solution.realce, {
            extras: ['etapa-2'],
          })
          if (maior.tipo === 'falta')
            return xnotYet(
              D
                ? 'Sem o pedaço, as duas barras são iguais. Quanto é o maior?'
                : 'A diferença é 0. As barras são iguais. Quanto vale cada uma?',
              summary,
              ['etapa-2'],
            )
          if (maior.tipo === 'errado') return maior.avaliacao
          return xok(solution.explanation, summary)
        }
        const tira = confere(solution.registro, play.registro, solution.realce, {
          ate: 1,
          extras: ['etapa-1'],
        })
        if (tira.tipo === 'falta')
          return xnotYet(
            `Sem o pedaço, as duas barras ficaram iguais. Complete: ${S} − ${D} = ?`,
            summary,
            ['etapa-1'],
          )
        if (tira.tipo === 'errado') return tira.avaliacao
        const reparte = confere(solution.registro, play.registro, solution.realce, {
          desde: 1,
          ate: 2,
          extras: ['etapa-2'],
        })
        if (reparte.tipo === 'falta')
          return xnotYet(
            `Isso: ${iguais} nas duas barras iguais juntas. Reparta: ${iguais} ÷ 2 = ?`,
            summary,
            ['etapa-2'],
          )
        if (reparte.tipo === 'errado') return reparte.avaliacao
        if (play.pedaco !== 'volta')
          return xnotYet(
            `Cada barra igual vale ${menor}: esse é o menor. Agora devolva o pedaço ${D} ao maior.`,
            summary,
            ['etapa-3'],
          )
        const maior = confere(solution.registro, play.registro, solution.realce, {
          desde: 2,
          extras: ['etapa-3'],
        })
        if (maior.tipo === 'falta')
          return xnotYet(
            `O pedaço voltou ao maior. Complete: maior = ${menor} + ${D} = ?`,
            summary,
            ['etapa-3'],
          )
        if (maior.tipo === 'errado') return maior.avaliacao
        return xok(solution.explanation, summary)
      })()
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // Tirar e devolver o pedaço decidem; o número e o porquê também.
    decides: (_config, before, after) =>
      after.pedaco !== before.pedaco ||
      kDigitou(before.registro, after.registro) ||
      kEscolheuPorque(before, after),
  },
)

export const N1_MECHANICS = [
  'aula_inv_restos',
  'aula_inv_paridade',
  'aula_inv_sinais',
  'aula_inv_barras',
] as const
export const N1_CONFIGS = [restosConfig, paridadeConfig, sinaisConfig, barrasConfig] as const
export const N1_PLAYS = [restosPlay, paridadePlay, sinaisPlay, barrasPlay] as const
export const N1_SOLUTIONS = [
  restosSolution,
  paridadeSolution,
  sinaisSolution,
  barrasSolution,
] as const
export const N1_LOGICA = {
  aula_inv_restos: restos,
  aula_inv_paridade: paridadeJogo,
  aula_inv_sinais: sinais,
  aula_inv_barras: barras,
} as const
