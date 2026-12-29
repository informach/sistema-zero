import { z } from 'zod'
import type { FaiscaGameEvaluation } from '../evaluate'
import { defineExplorador, xexplanation, xint, xnotYet, xok, xunique } from './base'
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
  kRegistroPlayIssue,
  kregistro,
  kregistroSolucao,
} from './kit-aulas'

/**
 * Visionário · experiências NOVAS das aulas do curso de matemática (15–17 anos), grupo 1: V08
 * valor e resto, V09 a máquina do próximo termo, V10 o quadrado por camadas (canvas de
 * 18/12/2026). Arquivo do agente deste grupo: só ele mexe aqui.
 *
 * Cada aula tem a seção "Faça você" com dois momentos (`momento: 1 | 2`), cada um uma config de
 * uma destas mecânicas `aula_vis_*`: a tabela de valores que acha o x que zera o divisor (V08), a
 * tabela de estados com a máquina de duas entradas (V09) e o quadrado montado por camadas em L
 * (V10). Todas usam o kit comum (`./kit-aulas`): o plano, o tema, o registro parcial pelo teclado
 * de toque e o passo do Visionário (a previsão antes; depois do acerto, a fronteira: o caso que
 * testa uma afirmação e a condição que a deixa verdadeira).
 *
 * Referência de comportamento, falas e números: os protótipos `V08-Polinomio`, `V09-Recorrencia` e
 * `V10-Inducao` (`gen-aulas-vis/v08.py` … `v10.py`). Nenhum tem botão Conferir: o toque que decide
 * já confere. Quando o passo atual está certo e falta o próximo, o avaliador devolve `not_yet` com
 * a fala do próximo passo e a marca `etapa-N` (N = o passo do plano). O número errado de uma
 * lacuna devolve o porquê dele (da solução) e as marcas `lacuna` e `lacuna-<i>`. As ações que só
 * guiam e cuja conferência é pública (tocar um x que não zera o divisor, levar à máquina um termo
 * repetido ou que pula um passo, pôr uma camada do tamanho errado, escolher a camada nova ou o
 * quadrado errado) a tela confere sozinha, com as falas do protótipo (as `vis…Fala` daqui, as
 * mesmas do servidor).
 */

const momento = z.union([z.literal(1), z.literal(2)])

const temNumero = (valores: readonly (number | null)[]) => valores.some((v) => v !== null)
const lista = (valores: readonly (number | null)[]) =>
  valores.map((v) => (v === null ? '_' : String(v))).join(',') || '-'
/** Escreve o número com o sinal de menos tipográfico (−4), como o protótipo. */
export const visNumero = (n: number) => (n < 0 ? `−${-n}` : String(n))

/** O registro da solução tem os números certos na ordem. */
function registroIssue(registro: readonly KitLacunaSolucao[], certos: readonly number[]) {
  if (registro.map((lacuna) => lacuna.certo).join() !== certos.join())
    return `O registro é ${certos.join(', ')}.`
  return null
}

/** As lacunas da jogada: uma de cada vez, na ordem, e cada uma com os algarismos que cabem. */
function registroPlayIssue(
  valores: readonly (number | null)[],
  maximos: readonly number[],
): string | null {
  const issue = kRegistroPlayIssue(valores, maximos.length, Math.max(...maximos))
  if (issue) return issue
  if (valores.some((v, i) => v !== null && String(v).length > (maximos[i] ?? 0)))
    return 'Algarismos demais numa lacuna.'
  if (valores.some((v, i) => v !== null && i > 0 && valores[i - 1] == null))
    return 'Uma lacuna de cada vez.'
  return null
}

// ── V08 · Valor e resto ─────────────────────────────────────────────────────────────────────

/**
 * P(x) = x³ + `linear`·x + `constante` dividido por x − 2: a linha da divisão
 * P(x) = (x − 2) · Q(x) + r e a tabela de valores x = −2 … 3. Tocar um x revela x − 2 nele e
 * reescreve a divisão; só em x = 2 a parcela com Q some (os outros a tela recusa, com o porquê).
 * Momento 1: o registro “P(2) = 2³ + 2 · 2 + 5 = ☐☐ + ☐☐ + 5 = ☐☐” (8, 4, 17). Momento 2 (uma
 * etapa a menos): “resto = P(2) = ☐☐” direto, sem as parcelas.
 */
const polinomioConfig = z
  .strictObject({
    mechanic: z.literal('aula_vis_polinomio'),
    momento,
    /** O coeficiente de x (de 2 a 9). */
    linear: xint(2, 9),
    /** O termo constante (de 1 a 9). */
    constante: xint(1, 9),
    card: z.never().optional(),
    ...KIT_CONFIG,
  })
  .readonly()
const polinomioPlay = z
  .strictObject({
    mechanic: z.literal('aula_vis_polinomio'),
    /** Os x tocados (índices na tabela), na ordem. */
    testados: z.array(xint(0, 5)).max(6).refine(xunique).readonly(),
    /** Momento 1: 2³, a parcela de x e a soma. Momento 2: o resto. */
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
const polinomioSolution = z
  .strictObject({
    mechanic: z.literal('aula_vis_polinomio'),
    resto: xint(0, 99),
    registro: kregistroSolucao,
    explanation: xexplanation,
    card: z.never().optional(),
    ...KIT_SOLUCAO,
  })
  .readonly()
type PolinomioBase = Readonly<{ momento: 1 | 2; linear: number; constante: number }>

/** Os x da tabela, da esquerda para a direita. */
export const VIS_POLINOMIO_XS = [-2, -1, 0, 1, 2, 3] as const
/** O número do divisor x − 2. */
export const VIS_POLINOMIO_RAIZ = 2
/** O índice do x que zera o divisor. */
export const VIS_POLINOMIO_CERTO = 4
/** O polinômio como o quadro escreve (sem “P(x) =”). */
export const visPolinomioTexto = (config: Readonly<{ linear: number; constante: number }>) =>
  `x³ + ${config.linear}x + ${config.constante}`
/** As parcelas em x = 2 e o resto (públicos: só repetem a config). */
export const visPolinomio = (config: Readonly<{ linear: number; constante: number }>) => {
  const a = VIS_POLINOMIO_RAIZ
  const cubo = a ** 3
  const parcela = config.linear * a
  return { cubo, parcela, resto: cubo + parcela + config.constante }
}
/** Quantos algarismos cabem em cada lacuna (como o protótipo: 2 em todas, para o erro 22). */
export const visPolinomioMaximos = (config: Readonly<{ momento: 1 | 2 }>) =>
  config.momento === 1 ? [2, 2, 2] : [2]
/** As falas do protótipo que a tela também diz. */
export const visPolinomioFala = {
  comeco: (config: PolinomioBase) =>
    config.momento === 1
      ? `Qual é o resto de ${visPolinomioTexto(config)} por x − 2? Toque no x que zera o divisor.`
      : `Agora ${visPolinomioTexto(config)} por x − 2, sem as parcelas. Ache o x e o resto.`,
  /** O x `i` da tabela tocado e recusado: x − 2 não zera ali. */
  x: (i: number) => {
    const x = VIS_POLINOMIO_XS[i] ?? 0
    if (x === -2) return 'Em x = −2, x − 2 vale −4: a parcela com Q não some. O sinal engana.'
    if (x === 1)
      return 'Em x = 1, x − 2 vale −1: a parcela com Q não some. P(1) só soma os coeficientes.'
    return `Em x = ${visNumero(x)}, x − 2 vale ${visNumero(x - VIS_POLINOMIO_RAIZ)}: a parcela com Q não some.`
  },
  achou: (config: PolinomioBase) =>
    config.momento === 1
      ? 'Em x = 2 o divisor zera: o resto é P(2). Quanto é 2³?'
      : 'Em x = 2 o divisor zera. Calcule P(2) de cabeça e digite o resto.',
  cubo: (config: PolinomioBase) => `Isso: 2³ = 8. E a parcela ${config.linear}x, com x = 2?`,
  parcela: 'Isso. Agora some as três parcelas.',
  /** Tocou a tabela depois do x certo (`teclado`: com o registro aberto). */
  jaCerto: (teclado: boolean) =>
    teclado ? 'O x já está certo. Agora use o teclado.' : 'O x já está certo.',
}

const polinomio = defineExplorador(
  { config: polinomioConfig, play: polinomioPlay, solution: polinomioSolution },
  {
    label: 'Visionário · Aula 8 · Valor e resto',
    guide: {
      skill:
        'Usar o teorema do resto: o resto da divisão por x − a é P(a), porque em x = a a parcela (x − a) · Q(x) some',
      home: 'Qual é o resto de x³ + 2x + 5 por x − 2? Façam a tabela de x − 2 e vejam que só em x = 2 ele vale 0: aí P(2) = 0 · Q(2) + r. O resto é P(2) = 8 + 4 + 5 = 17, sem fazer a divisão.',
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      const { cubo, parcela, resto } = visPolinomio(config)
      if (solution.resto !== resto) return 'O resto é P(2).'
      const certos = config.momento === 1 ? [cubo, parcela, resto] : [resto]
      return registroIssue(solution.registro, certos)
    },
    initialPlay: (config) => ({
      mechanic: 'aula_vis_polinomio',
      testados: [],
      registro: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      const achou = play.testados.indexOf(VIS_POLINOMIO_CERTO)
      if (achou >= 0 && achou !== play.testados.length - 1)
        return 'Depois do x certo, a tabela fica.'
      if (temNumero(play.registro) && achou < 0) return 'Primeiro ache o x que zera o divisor.'
      return registroPlayIssue(play.registro, visPolinomioMaximos(config))
    },
    answered: (_config, play) => play.testados.length > 0 || temNumero(play.registro),
    evaluate(config, solution, play) {
      const testados = play.testados.map((i) => visNumero(VIS_POLINOMIO_XS[i] ?? 0))
      const summary = `Testou x = ${testados.join(', ') || '-'}; registro ${lista(play.registro)}.`
      const jogo = ((): FaiscaGameEvaluation => {
        if (!play.testados.includes(VIS_POLINOMIO_CERTO)) {
          const ultimo = play.testados.at(-1)
          if (ultimo === undefined)
            return xnotYet(visPolinomioFala.comeco(config), summary, ['etapa-1'])
          return xnotYet(visPolinomioFala.x(ultimo), summary, ['etapa-1', `x-${ultimo}`])
        }
        if (config.momento === 2) {
          const resto = kConfereRegistro(solution.registro, play.registro, {
            extras: ['etapa-2'],
          })
          if (resto.tipo === 'falta')
            return xnotYet(visPolinomioFala.achou(config), summary, ['etapa-2'])
          if (resto.tipo === 'errado') return resto.avaliacao
          return xok(solution.explanation, summary)
        }
        const proxima = [
          visPolinomioFala.achou(config),
          visPolinomioFala.cubo(config),
          visPolinomioFala.parcela,
        ]
        for (let i = 0; i < proxima.length; i++) {
          const lacuna = kConfereRegistro(solution.registro, play.registro, {
            desde: i,
            ate: i + 1,
            extras: ['etapa-2'],
          })
          if (lacuna.tipo === 'falta') return xnotYet(proxima[i] ?? '', summary, ['etapa-2'])
          if (lacuna.tipo === 'errado') return lacuna.avaliacao
        }
        return xok(solution.explanation, summary)
      })()
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // Tocar o x que zera o divisor decide; os outros a tela recusa sozinha. O número e a fronteira também.
    decides: (_config, before, after) =>
      (after.testados.includes(VIS_POLINOMIO_CERTO) &&
        !before.testados.includes(VIS_POLINOMIO_CERTO)) ||
      kDigitou(before.registro, after.registro) ||
      kEscolheuPorque(before, after),
  },
)

// ── V09 · A máquina do próximo termo ────────────────────────────────────────────────────────

/**
 * a₁ = `a1`, a₂ = `a2` e cada termo é a soma dos dois anteriores: a tabela de estados a₁ … a₅
 * (o próximo fica aceso). Momento 1: a máquina tem duas entradas; levar a ela os dois termos logo
 * antes do próximo (arrastar, ou tocar o termo e a entrada; o mesmo termo duas vezes e um termo
 * que pula um passo a tela recusa) abre o registro “a₃ = a₂ + a₁ = 3 + 1” e a saída “a₃ = ☐☐”
 * pelo teclado; o termo entra na tabela e o plano passa ao seguinte. Momento 2 (uma etapa a
 * menos): sem as entradas, digita a₃, a₄ e a₅ direto; um erro mostra os termos que a conta usou.
 */
const recorrenciaConfig = z
  .strictObject({
    mechanic: z.literal('aula_vis_recorrencia'),
    momento,
    a1: xint(1, 9),
    a2: xint(1, 9),
    card: z.never().optional(),
    ...KIT_CONFIG,
  })
  .readonly()
/** As duas entradas da máquina (índices na tabela: 0 = a₁), ou ainda nada. */
const entradas = z.array(xint(0, 4).nullable()).length(2).readonly()
const recorrenciaPlay = z
  .strictObject({
    mechanic: z.literal('aula_vis_recorrencia'),
    /** Momento 1: as entradas da máquina para cada termo gerado (a₃, a₄, a₅). */
    maquina: z.array(entradas).max(3).readonly(),
    /** a₃, a₄ e a₅, na ordem. */
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
const recorrenciaSolution = z
  .strictObject({
    mechanic: z.literal('aula_vis_recorrencia'),
    /** Os 5 termos. */
    termos: z.array(xint(1, 99)).length(5).readonly(),
    registro: kregistroSolucao,
    explanation: xexplanation,
    card: z.never().optional(),
    ...KIT_SOLUCAO,
  })
  .readonly()
type RecorrenciaBase = Readonly<{ momento: 1 | 2; a1: number; a2: number }>

/** Os termos a₁ … a₅ (públicos: a regra e o começo estão na config). */
export const visRecorrenciaTermos = (config: Readonly<{ a1: number; a2: number }>) => {
  const a = [config.a1, config.a2]
  for (let i = 2; i < 5; i++) a.push((a[i - 1] ?? 0) + (a[i - 2] ?? 0))
  return a
}
/** O nome do termo `i` (0 = a₁). */
export const visRecorrenciaNome = (i: number) => `a${'₁₂₃₄₅'[i] ?? ''}`
/** Quantos algarismos cabem em cada lacuna. */
export const VIS_RECORRENCIA_MAXIMOS = [2, 2, 2] as const
/**
 * Pôr o termo `id` na entrada de quem gera o termo `alvo` (2 = a₃), com `outro` na outra entrada:
 * `null` se pode; senão o porquê (o mesmo termo duas vezes, ou um termo que pula um passo).
 */
export function visRecorrenciaRecusa(id: number, alvo: number, outro: number | null) {
  if (outro === id)
    return `O ${visRecorrenciaNome(id)} já está na máquina. Somar o último com ele mesmo não é a regra: são dois termos.`
  if (id < alvo - 2)
    return `Pulou um passo: o ${visRecorrenciaNome(id)} não fica logo antes do ${visRecorrenciaNome(alvo)}. A regra usa os dois vizinhos de trás.`
  if (id >= alvo) return visRecorrenciaFala.naoGerado
  return null
}
/**
 * Momento 2: a conta que o número errado `v` do termo `alvo` usou (os termos, para marcar na
 * tabela, e “Sua conta: …”), ou `null` se não é um dos erros que o protótipo mostra.
 */
export function visRecorrenciaConta(
  config: Readonly<{ a1: number; a2: number }>,
  alvo: number,
  v: number,
): Readonly<{ usados: readonly number[]; conta: string }> | null {
  const a = visRecorrenciaTermos(config)
  const ult = a[alvo - 1] ?? 0
  const pen = a[alvo - 2] ?? 0
  const antes = a[alvo - 3] ?? 0
  if (v === 2 * ult) return { usados: [alvo - 1], conta: `${ult} + ${ult} = ${v}` }
  if (alvo >= 3 && v === ult + antes)
    return { usados: [alvo - 1, alvo - 3], conta: `${ult} + ${antes} = ${v}` }
  if (v === ult - pen) return { usados: [alvo - 1, alvo - 2], conta: `${ult} − ${pen} = ${v}` }
  return null
}
/** As falas do protótipo que a tela também diz. */
export const visRecorrenciaFala = {
  comeco: (config: RecorrenciaBase) =>
    config.momento === 1
      ? `a₁ = ${config.a1} e a₂ = ${config.a2}. Leve à máquina os dois termos que geram o próximo.`
      : `Agora a₁ = ${config.a1} e a₂ = ${config.a2}, sem as entradas da máquina. Digite a₃, a₄ e a₅.`,
  /** As duas entradas cheias: falta a saída do termo `alvo`. */
  cheia: (alvo: number) =>
    `A máquina tem os dois. Quanto dá o ${visRecorrenciaNome(alvo)}? Use o teclado.`,
  /** O termo `alvo` acabou de entrar na tabela com `v`. */
  gerou: (config: RecorrenciaBase, alvo: number, v: number) =>
    config.momento === 1
      ? `Isso: ${visRecorrenciaNome(alvo)} = ${v}. Agora o ${visRecorrenciaNome(alvo + 1)}: quais dois termos vão para a máquina?`
      : `Isso: ${visRecorrenciaNome(alvo)} = ${v}. E o ${visRecorrenciaNome(alvo + 1)}?`,
  proximo: 'É este que a máquina vai gerar.',
  naoGerado: 'Este ainda não foi gerado.',
  digite: 'Primeiro digite o resultado da máquina.',
  escolheu: 'Agora toque numa entrada da máquina.',
  semTermo: 'Escolha um termo da tabela primeiro.',
  outra: 'Isso. E a outra entrada?',
  /** Momento 2: tocou a tabela (o teclado pede o termo `alvo`). */
  teclado: (alvo: number) => `Use o teclado: digite o ${visRecorrenciaNome(alvo)}.`,
}

/** As duas entradas da máquina estão cheias. */
export const visRecorrenciaCheia = (par: readonly (number | null)[] | undefined) =>
  par !== undefined && par[0] != null && par[1] != null

const recorrencia = defineExplorador(
  { config: recorrenciaConfig, play: recorrenciaPlay, solution: recorrenciaSolution },
  {
    label: 'Visionário · Aula 9 · A máquina do próximo termo',
    guide: {
      skill:
        'Gerar uma sequência por recorrência: cada termo novo usa os dois de trás, e as condições iniciais decidem a sequência toda',
      home: 'a₁ = 1, a₂ = 3, e cada termo é a soma dos dois anteriores. Façam a tabela: a₃ = 3 + 1 = 4, a₄ = 4 + 3 = 7, a₅ = 7 + 4 = 11. Depois troquem a₂ por 4 e vejam a sequência toda mudar: 1, 4, 5, 9, 14.',
    },
    configIssue(config) {
      if ((visRecorrenciaTermos(config)[4] ?? 0) > 99) return [['a2'], 'O a₅ cabe em 2 algarismos.']
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      const termos = visRecorrenciaTermos(config)
      if (solution.termos.join() !== termos.join())
        return 'Cada termo é a soma dos dois anteriores.'
      return registroIssue(solution.registro, termos.slice(2))
    },
    initialPlay: (config) => ({
      mechanic: 'aula_vis_recorrencia',
      maquina: [],
      registro: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      if (config.momento === 2 && play.maquina.length) return 'O momento 2 não usa a máquina.'
      for (const [k, par] of play.maquina.entries()) {
        const alvo = k + 2
        if (par.some((id, j) => id !== null && visRecorrenciaRecusa(id, alvo, par[1 - j] ?? null)))
          return 'A máquina usa os dois termos logo antes do próximo.'
        if (par.some((id) => id !== null) && k > 0 && play.registro[k - 1] == null)
          return 'Primeiro gere o termo de antes.'
      }
      if (
        config.momento === 1 &&
        play.registro.some((v, k) => v !== null && !visRecorrenciaCheia(play.maquina[k]))
      )
        return 'Primeiro encha a máquina.'
      return registroPlayIssue(play.registro, VIS_RECORRENCIA_MAXIMOS)
    },
    answered: (_config, play) =>
      play.maquina.some((par) => par.some((id) => id !== null)) || temNumero(play.registro),
    evaluate(config, solution, play) {
      const maquina = play.maquina
        .map((par) => par.map((id) => (id === null ? '_' : visRecorrenciaNome(id))).join(' + '))
        .join('; ')
      const summary = `Máquina ${maquina || '-'}; registro ${lista(play.registro)}.`
      const jogo = ((): FaiscaGameEvaluation => {
        for (let k = 0; k < 3; k++) {
          const alvo = k + 2
          const etapa = `etapa-${k + 1}`
          const antes =
            k === 0
              ? visRecorrenciaFala.comeco(config)
              : visRecorrenciaFala.gerou(config, alvo - 1, solution.termos[alvo - 1] ?? 0)
          if (config.momento === 1 && !visRecorrenciaCheia(play.maquina[k]))
            return xnotYet(antes, summary, [etapa])
          const termo = kConfereRegistro(solution.registro, play.registro, {
            desde: k,
            ate: k + 1,
            extras: [etapa],
          })
          if (termo.tipo === 'falta')
            return xnotYet(config.momento === 1 ? visRecorrenciaFala.cheia(alvo) : antes, summary, [
              etapa,
            ])
          if (termo.tipo === 'errado') return termo.avaliacao
        }
        return xok(solution.explanation, summary)
      })()
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // Encher a máquina decide (a 1ª entrada e os termos recusados a tela guia sozinha); o número e
    // a fronteira também.
    decides: (_config, before, after) =>
      after.maquina.some(
        (par, k) => visRecorrenciaCheia(par) && !visRecorrenciaCheia(before.maquina[k]),
      ) ||
      kDigitou(before.registro, after.registro) ||
      kEscolheuPorque(before, after),
  },
)

// ── V10 · O quadrado por camadas ────────────────────────────────────────────────────────────

/**
 * Momento 1: montar o quadrado n × n camada por camada. Os cartões (`cartoes`, embaralhados) são
 * os n primeiros ímpares, cada um com a sua camada em L; arrastar ao quadrado ou tocar o cartão e
 * depois o quadrado. Uma camada do tamanho errado aparece em vermelho (cai em cima da parte antiga
 * ou deixa buraco) e a tela recusa. Com o lado n: o registro “1 + 3 + … = ☐☐” (n²). Momento 2 (o
 * passo da indução, com k no desenho; uma etapa a menos: sem montar camada por camada): a parte
 * antiga k² e a camada nova tracejada; tocar a camada nova (2k · 2k + 1 · k + 1), fechar
 * k² + (2k + 1) com (k + 1)² (entre três quadrados) e conferir “k² + (2k + 1) = ☐☐”.
 */
const inducaoConfig = z
  .strictObject({
    mechanic: z.literal('aula_vis_inducao'),
    momento,
    /** Momento 1: os ímpares dos cartões, na ordem da bandeja (de 3 a 7 cartões). */
    cartoes: z.array(xint(1, 13)).min(3).max(7).refine(xunique).readonly().optional(),
    /** Momento 2: o lado do quadrado antigo. */
    k: xint(2, 6).optional(),
    card: z.never().optional(),
    ...KIT_CONFIG,
  })
  .readonly()
const inducaoPlay = z
  .strictObject({
    mechanic: z.literal('aula_vis_inducao'),
    /** Momento 1: os cartões postos no quadrado (índices na bandeja), na ordem. */
    camadas: z.array(xint(0, 6)).max(7).refine(xunique).readonly(),
    /** Momento 2: escolheu a camada nova certa (2k + 1). */
    camada: z.boolean(),
    /** Momento 2: fechou k² + (2k + 1) com (k + 1)². */
    fechou: z.boolean(),
    /** Momento 1: a soma. Momento 2: a conferência com k. */
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
const inducaoSolution = z
  .strictObject({
    mechanic: z.literal('aula_vis_inducao'),
    /** Os quadradinhos do quadrado pronto (n² ou (k + 1)²). */
    total: xint(1, 99),
    registro: kregistroSolucao,
    explanation: xexplanation,
    card: z.never().optional(),
    ...KIT_SOLUCAO,
  })
  .readonly()
type InducaoBase = Readonly<{ momento: 1 | 2; cartoes?: readonly number[]; k?: number }>

/** O braço da camada em L do ímpar `v` (a camada v completa o quadrado de lado (v + 1) ÷ 2). */
export const visInducaoBraco = (v: number) => (v + 1) / 2
/** O lado do quadrado pronto: n (momento 1) ou k + 1 (momento 2). */
export const visInducaoLado = (config: InducaoBase) =>
  config.momento === 1 ? (config.cartoes?.length ?? 0) : (config.k ?? 0) + 1
/** Os cartões da camada nova (momento 2); o certo é 2k + 1. */
export const VIS_INDUCAO_CAMADAS = ['2k', '2k + 1', 'k + 1'] as const
export const VIS_INDUCAO_CAMADA_CERTA = 1
/** Os cartões do quadrado que k² + (2k + 1) fecha (momento 2); o certo é (k + 1)². */
export const VIS_INDUCAO_FECHOS = ['(k + 1)²', 'k² + 1', '(2k + 1)²'] as const
export const VIS_INDUCAO_FECHO_CERTO = 0
/** As falas do protótipo que a tela também diz. */
export const visInducaoFala = {
  comeco: (config: InducaoBase) =>
    config.momento === 1
      ? 'Monte o quadrado por camadas. Cada camada é um ímpar: toque nela e no quadrado.'
      : `O quadrado antigo tem lado k = ${config.k ?? 0}. Qual camada leva ao lado k + 1?`,
  /** Momento 1: a camada `v` não cabe no quadrado de lado `lado` (o porquê, como o protótipo). */
  errada: (v: number, lado: number) => {
    const m = visInducaoBraco(v)
    if (m <= lado)
      return `A camada ${v} tem braços de ${m}: cai em cima da parte antiga. O ${lado} × ${lado} pede uma borda maior.`
    if (lado === 0)
      return `A camada ${v} tem braços de ${m}: deixa um buraco no canto. Comece pelo menor.`
    return `A camada ${v} tem braços de ${m}: deixa um buraco entre ela e o quadrado ${lado} × ${lado}.`
  },
  /** Momento 1: a camada entrou e o lado ficou `lado` (ainda não é o último). */
  cabe: (lado: number) =>
    lado === 1
      ? 'Isso: a camada 1 é o começo. Qual camada abraça este quadrado?'
      : `Isso: lado ${lado}. A parte antiga ficou verde; qual é a próxima camada?`,
  /** Momento 1: o quadrado pronto, de lado `n`. */
  pronto: (n: number) => `Lado ${n}! Quantos quadradinhos somam as ${n} camadas? Use o teclado.`,
  escolheu: 'Agora toque no quadrado.',
  semCamada: 'Escolha uma camada primeiro.',
  registro: 'O quadrado está pronto. Agora some no registro.',
  /** Momento 2: o cartão `i` da camada nova, recusado (o desenho mostra o que falta). */
  camada: (k: number, i: number) =>
    i === 0
      ? `2k = ${2 * k} cobre os dois braços de ${k}, mas o canto fica vazio.`
      : `k + 1 = ${k + 1} cobre um lado só: o outro braço fica vazio.`,
  camadaCerta: 'Isso: 2k + 1, dois braços de k e o canto. k² mais a camada dá que quadrado?',
  /** Momento 2: o cartão `i` do quadrado, recusado. */
  fecho: (k: number, i: number) =>
    i === 1
      ? `k² + 1 só junta 1 quadradinho. Com k = ${k} dá ${k * k + 1}, e o desenho tem ${k * k} + ${2 * k + 1}.`
      : `(2k + 1)² é um quadrado de lado 2k + 1 = ${2 * k + 1}. O desenho tem lado k + 1.`,
  fechoCerto: (k: number) =>
    `k² + 2k + 1 = (k + 1)². Confira com k = ${k}: quanto dá ${k * k} + ${2 * k + 1}?`,
}

/** Os cartões postos estão na ordem das camadas (1, 3, 5, …). */
const emOrdem = (config: InducaoBase, camadas: readonly number[]) =>
  camadas.every((id, j) => config.cartoes?.[id] === 2 * j + 1)

const inducao = defineExplorador(
  { config: inducaoConfig, play: inducaoPlay, solution: inducaoSolution },
  {
    label: 'Visionário · Aula 10 · O quadrado por camadas',
    guide: {
      skill:
        'Passar de exemplos a uma prova: a soma dos n primeiros ímpares é n², camada por camada, e o passo da indução k² + (2k + 1) = (k + 1)², com a base',
      home: 'Montem um quadrado 7 × 7 com camadas em L: 1, 3, 5, …, 13. A soma dá 49 = 7². Para provar para todo n, o passo: um quadrado k × k mais a camada nova 2k + 1 (dois braços de k e o canto) dá (k + 1)². E a base: 1 = 1².',
    },
    configIssue(config) {
      if (config.momento === 1) {
        if (!config.cartoes || config.k !== undefined)
          return [['cartoes'], 'O momento 1 monta o quadrado com os cartões das camadas.']
        const impares = [...config.cartoes].sort((a, b) => a - b)
        if (impares.some((v, j) => v !== 2 * j + 1))
          return [['cartoes'], `Os cartões são os ${impares.length} primeiros ímpares.`]
        return null
      }
      if (config.k === undefined || config.cartoes)
        return [['k'], 'O momento 2 faz o passo com o lado k.']
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      const lado = visInducaoLado(config)
      if (solution.total !== lado * lado) return 'O quadrado pronto tem lado × lado quadradinhos.'
      return registroIssue(solution.registro, [lado * lado])
    },
    initialPlay: (config) => ({
      mechanic: 'aula_vis_inducao',
      camadas: [],
      camada: false,
      fechou: false,
      registro: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      if (config.momento === 1) {
        if (play.camada || play.fechou) return 'O momento 1 monta o quadrado.'
        if (play.camadas.some((id) => id >= (config.cartoes?.length ?? 0)))
          return 'Cartão fora da bandeja.'
        if (!emOrdem(config, play.camadas)) return 'Cada camada abraça o quadrado de antes.'
        if (temNumero(play.registro) && play.camadas.length < visInducaoLado(config))
          return 'Primeiro monte o quadrado.'
      } else {
        if (play.camadas.length) return 'O momento 2 não monta camada por camada.'
        if (play.fechou && !play.camada) return 'Primeiro a camada nova.'
        if (temNumero(play.registro) && !play.fechou) return 'Primeiro feche o quadrado.'
      }
      return registroPlayIssue(play.registro, [2])
    },
    answered: (_config, play) =>
      play.camadas.length > 0 || play.camada || play.fechou || temNumero(play.registro),
    evaluate(config, solution, play) {
      const lado = visInducaoLado(config)
      const summary =
        config.momento === 1
          ? `Camadas ${play.camadas.map((id) => config.cartoes?.[id] ?? '?').join(' + ') || '-'}; registro ${lista(play.registro)}.`
          : `${play.camada ? 'Camada 2k + 1' : 'Sem a camada'}${play.fechou ? ', fechou (k + 1)²' : ''}; registro ${lista(play.registro)}.`
      const jogo = ((): FaiscaGameEvaluation => {
        if (config.momento === 1) {
          const k = play.camadas.length
          if (k === 0) return xnotYet(visInducaoFala.comeco(config), summary, ['etapa-1'])
          if (k < lado) return xnotYet(visInducaoFala.cabe(k), summary, ['etapa-2'])
          const soma = kConfereRegistro(solution.registro, play.registro, { extras: ['etapa-3'] })
          if (soma.tipo === 'falta')
            return xnotYet(visInducaoFala.pronto(lado), summary, ['etapa-3'])
          if (soma.tipo === 'errado') return soma.avaliacao
          return xok(solution.explanation, summary)
        }
        if (!play.camada) return xnotYet(visInducaoFala.comeco(config), summary, ['etapa-1'])
        if (!play.fechou) return xnotYet(visInducaoFala.camadaCerta, summary, ['etapa-2'])
        const conf = kConfereRegistro(solution.registro, play.registro, { extras: ['etapa-3'] })
        if (conf.tipo === 'falta')
          return xnotYet(visInducaoFala.fechoCerto(config.k ?? 0), summary, ['etapa-3'])
        if (conf.tipo === 'errado') return conf.avaliacao
        return xok(solution.explanation, summary)
      })()
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // A última camada, a camada nova certa e o quadrado certo decidem (os outros a tela guia ou
    // recusa sozinha); o número e a fronteira também.
    decides: (config, before, after) => {
      const lado = visInducaoLado(config)
      return (
        (after.camadas.length === lado && before.camadas.length < lado) ||
        (after.camada && !before.camada) ||
        (after.fechou && !before.fechou) ||
        kDigitou(before.registro, after.registro) ||
        kEscolheuPorque(before, after)
      )
    },
  },
)

export const W1_MECHANICS = [
  'aula_vis_polinomio',
  'aula_vis_recorrencia',
  'aula_vis_inducao',
] as const
export const W1_CONFIGS = [polinomioConfig, recorrenciaConfig, inducaoConfig] as const
export const W1_PLAYS = [polinomioPlay, recorrenciaPlay, inducaoPlay] as const
export const W1_SOLUTIONS = [polinomioSolution, recorrenciaSolution, inducaoSolution] as const
export const W1_LOGICA = {
  aula_vis_polinomio: polinomio,
  aula_vis_recorrencia: recorrencia,
  aula_vis_inducao: inducao,
} as const
