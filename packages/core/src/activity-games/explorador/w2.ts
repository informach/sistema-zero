import { z } from 'zod'
import type { FaiscaGameEvaluation } from '../evaluate'
import { defineExplorador, xexplanation, xint, xnotYet, xok } from './base'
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
 * Visionário · experiências NOVAS das aulas do curso de matemática (15–17 anos), grupo 2: V19 seno
 * e área com seno, V24 escolhas que revelam a regra, V25 a reta fura o plano (canvas de
 * 18/12/2026). Arquivo do agente deste grupo: só ele mexe aqui.
 *
 * Cada aula tem a seção "Faça você" com dois momentos (`momento: 1 | 2`), cada um uma config de
 * uma destas mecânicas `aula_vis_*`: o triângulo com as etiquetas dos lados (V19), a tabela de
 * entradas escolhidas (V24) e a vista em perspectiva com o controle de t (V25). Todas usam o kit
 * comum (`./kit-aulas`): o plano, o tema, o registro parcial pelo teclado de toque e o passo do
 * Visionário (a previsão antes; depois do acerto, a fronteira).
 *
 * Referência de comportamento, falas e números: os protótipos `V19-Trigonometria`, `V24-Funcional`
 * e `V25-Reta3D` (`gen-aulas-vis/v19.py`, `v24.py`, `v25.py`). Nenhum tem botão Conferir: o toque
 * que decide já confere. Quando o passo atual está certo e falta o próximo, o avaliador devolve
 * `not_yet` com a fala do próximo passo e a marca `etapa-N` (N = o passo do plano). O número
 * errado de uma lacuna devolve o porquê dele (da solução, ou da conta que ele revela) e as marcas
 * `lacuna` e `lacuna-<i>`. As ações que só guiam e cuja conferência é pública (pôr uma etiqueta no
 * lugar errado da fração, escolher x e y que não revelam nada, mover P sem chegar ao plano) a tela
 * confere sozinha, com as falas do protótipo (as `vis…Fala` daqui, as mesmas do servidor).
 */

const momento = z.union([z.literal(1), z.literal(2)])

const temNumero = (valores: readonly (number | null)[]) => valores.some((v) => v !== null)
const lista = (valores: readonly (number | null)[]) =>
  valores.map((v) => (v === null ? '_' : String(v))).join(',') || '-'
const mdc = (a: number, b: number): number => (b === 0 ? a : mdc(b, a % b))

/** O registro da solução tem os números certos na ordem. */
function registroIssue(registro: readonly KitLacunaSolucao[], certos: readonly number[]) {
  if (registro.map((lacuna) => lacuna.certo).join() !== certos.join())
    return `O registro é ${certos.join(', ')}.`
  return null
}

/**
 * Confere as lacunas `desde`…`ate - 1` (`kConfereRegistro`). No número errado que não é um dos
 * erros previstos, `especial` pode dar a fala (um erro que depende do número digitado).
 */
function confere(
  registro: readonly KitLacunaSolucao[],
  valores: readonly (number | null)[] | undefined,
  opcoes: Readonly<{
    desde?: number
    ate?: number
    extras?: readonly string[]
    especial?: (valor: number) => string | null
  }> = {},
): KitRegistroConferido {
  const conferido = kConfereRegistro(registro, valores, opcoes)
  if (conferido.tipo !== 'errado' || !opcoes.especial) return conferido
  const valor = valores?.[conferido.indice] ?? 0
  const previsto = registro[conferido.indice]?.erros?.some((erro) => erro.valor === valor)
  const especial = previsto ? null : opcoes.especial(valor)
  if (!especial) return conferido
  return { ...conferido, avaliacao: { ...conferido.avaliacao, feedback: especial } }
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

// ── V19 · Seno e área com seno ──────────────────────────────────────────────────────────────

/**
 * Momento 1: o triângulo retângulo com os catetos `oposto` (em pé, de frente para o ângulo θ) e
 * `adjacente` (deitado, encostado em θ). O registro parcial da hipotenusa
 * (“15 × 15 + 20 × 20 = 225 + 400 = 625”, “hipotenusa = ☐☐”); depois as etiquetas dos lados vão
 * (arrastar ou tocar e tocar) para “sen θ = ☐/☐” (em cima o oposto, embaixo a hipotenusa; o
 * resto a tela recusa); por fim “15/25 = ☐/☐” pelo teclado. Momento 2 (uma etapa a menos, sem o
 * registro das contas): os lados `lado` e `lado` com 30° entre eles; a altura tracejada faz um
 * triângulo retângulo pequeno de hipotenusa `lado` (a consulta: sen 30° = 1/2): “altura = ☐” e
 * “área = ☐☐”.
 */
const trigConfig = z
  .strictObject({
    mechanic: z.literal('aula_vis_trigonometria'),
    momento,
    /** Momento 1: o cateto de frente para θ. */
    oposto: xint(1, 60).optional(),
    /** Momento 1: o cateto que encosta em θ. */
    adjacente: xint(1, 60).optional(),
    /** Momento 2: os dois lados iguais, com 30° entre eles (par: a altura é a metade). */
    lado: xint(2, 18).optional(),
    card: z.never().optional(),
    ...KIT_CONFIG,
  })
  .readonly()
const trigPlay = z
  .strictObject({
    mechanic: z.literal('aula_vis_trigonometria'),
    /**
     * Momento 1: a etiqueta posta em cima e a posta embaixo da fração (0 = o oposto, 1 = o
     * adjacente, 2 = a hipotenusa), ou ainda nada. As erradas a tela recusa.
     */
    num: xint(0, 2).nullable(),
    den: xint(0, 2).nullable(),
    /** Momento 1: a hipotenusa e a fração simplificada. Momento 2: a altura e a área. */
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
const trigSolution = z
  .strictObject({
    mechanic: z.literal('aula_vis_trigonometria'),
    registro: kregistroSolucao,
    explanation: xexplanation,
    card: z.never().optional(),
    ...KIT_SOLUCAO,
  })
  .readonly()
type TrigBase = Readonly<{
  momento: 1 | 2
  oposto?: number | undefined
  adjacente?: number | undefined
  lado?: number | undefined
}>

/** As etiquetas dos lados no momento 1. */
export const VIS_TRIG_OPOSTO = 0
export const VIS_TRIG_ADJACENTE = 1
export const VIS_TRIG_HIPOTENUSA = 2

/**
 * As contas (públicas: só repetem a config). Momento 1: a hipotenusa, o divisor comum e a fração
 * simplificada (`sn`/`sd`). Momento 2: a altura (`lado · sen 30°`) e a área.
 */
export const visTrig = (config: TrigBase) => {
  const op = config.oposto ?? 0
  const adj = config.adjacente ?? 0
  const lado = config.lado ?? 0
  const hip = Math.sqrt(op * op + adj * adj)
  const g = Number.isInteger(hip) && hip > 0 ? mdc(op, hip) : 1
  return {
    op,
    adj,
    hip,
    soma: op * op + adj * adj,
    g,
    sn: op / g,
    sd: hip / g,
    lado,
    alt: lado / 2,
    area: (lado * lado) / 4,
  }
}
/** Os números certos do registro, na ordem. */
export const visTrigCertos = (config: TrigBase) => {
  const t = visTrig(config)
  return config.momento === 1 ? [t.hip, t.sn, t.sd] : [t.alt, t.area]
}
/** Quantos algarismos cabem em cada lacuna (como o protótipo: a hipotenusa e a altura, 2). */
export const visTrigMaximos = (config: TrigBase) => {
  const t = visTrig(config)
  return config.momento === 1
    ? [2, String(t.sn).length, String(t.sd).length]
    : [2, Math.max(2, String(t.area).length)]
}
/** As falas do protótipo que a tela também diz. */
export const visTrigFala = {
  comeco: (config: TrigBase) => {
    const t = visTrig(config)
    return config.momento === 1
      ? `Catetos ${t.op} e ${t.adj}. Qual é o seno de θ, o ângulo oposto ao ${t.op}? Primeiro, a hipotenusa.`
      : `Lados ${t.lado} e ${t.lado} com 30° entre eles. Qual é a área? Comece pela altura.`
  },
  hipotenusa: (config: TrigBase) =>
    `Hipotenusa ${visTrig(config).hip}. Monte sen θ: arraste o lado oposto para cima e a hipotenusa para baixo.`,
  fracao: (config: TrigBase) => {
    const t = visTrig(config)
    return `sen θ = ${t.op}/${t.hip}. Simplifique: divida em cima e embaixo pelo mesmo número.`
  },
  emCima: (config: TrigBase) => {
    const t = visTrig(config)
    return `${t.op} ÷ ${t.g} = ${t.sn}. E embaixo?`
  },
  altura: (config: TrigBase) => {
    const t = visTrig(config)
    return `Altura ${t.alt}. Agora a área do triângulo, com base ${t.lado}.`
  },
  /** Tocou uma etiqueta (ou um lugar da fração) antes da hipotenusa. */
  antes: 'Primeiro a hipotenusa: complete o registro no teclado.',
  escolheu: 'Agora toque no lugar da fração: em cima ou embaixo.',
  /** Tocou um lugar vazio da fração sem etiqueta escolhida. */
  semEtiqueta: (lugar: 'num' | 'den') =>
    lugar === 'num'
      ? 'Em cima vai o lado oposto a θ. Escolha uma etiqueta.'
      : 'Embaixo vai a hipotenusa. Escolha uma etiqueta.',
  cheio: 'Esse lugar já está certo. Falta o outro.',
  /** A etiqueta `id` posta no lugar errado (o erro do vídeo 7: trocar o oposto). */
  recusa: (config: TrigBase, id: number, lugar: 'num' | 'den') => {
    const t = visTrig(config)
    if (lugar === 'den')
      return 'O seno divide pela hipotenusa, o lado de frente para o ângulo reto.'
    return id === VIS_TRIG_ADJACENTE
      ? `O ${t.adj} encosta no ângulo θ: é o adjacente. O oposto fica de frente para θ.`
      : `${t.hip} é a hipotenusa: ela vai embaixo. Em cima, o lado de frente para θ.`
  },
  /** A etiqueta certa posta no lugar `lugar`, e falta o outro. */
  pos: (config: TrigBase, lugar: 'num' | 'den') => {
    const t = visTrig(config)
    return lugar === 'num'
      ? `Isso: o ${t.op} fica de frente para θ. E embaixo?`
      : `Isso: ${t.hip} é a hipotenusa. E em cima?`
  },
}
/** A etiqueta `id` cabe no lugar `lugar` da fração (em cima o oposto, embaixo a hipotenusa). */
export const visTrigCabe = (id: number, lugar: 'num' | 'den') =>
  lugar === 'num' ? id === VIS_TRIG_OPOSTO : id === VIS_TRIG_HIPOTENUSA

const trigonometria = defineExplorador(
  { config: trigConfig, play: trigPlay, solution: trigSolution },
  {
    label: 'Visionário · Aula 19 · Seno e área com seno',
    guide: {
      skill:
        'Achar o lado oposto ao ângulo e a hipotenusa para montar o seno, e usar o seno para achar a altura e a área de um triângulo',
      home: 'Catetos 15 e 20: a hipotenusa é 25 (225 + 400 = 625). O seno do ângulo de frente para o 15 é 15/25 = 3/5. Num triângulo de lados 8 e 8 com 30° entre eles, a altura é 8 · sen 30° = 4 e a área é 8 × 4 ÷ 2 = 16.',
    },
    configIssue(config) {
      if (config.momento === 1) {
        if (config.oposto === undefined || config.adjacente === undefined)
          return [['oposto'], 'O momento 1 tem os dois catetos.']
        if (config.lado !== undefined) return [['lado'], 'O momento 1 não tem lado.']
        const { hip } = visTrig(config)
        if (!Number.isInteger(hip) || hip > 99)
          return [['adjacente'], 'A hipotenusa é um número inteiro de até 2 algarismos.']
        return null
      }
      if (config.lado === undefined) return [['lado'], 'O momento 2 tem o lado.']
      if (config.oposto !== undefined || config.adjacente !== undefined)
        return [['oposto'], 'O momento 2 não tem catetos.']
      if (config.lado % 2) return [['lado'], 'O lado é par: a altura é a metade dele.']
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      return registroIssue(solution.registro, visTrigCertos(config))
    },
    initialPlay: (config) => ({
      mechanic: 'aula_vis_trigonometria',
      num: null,
      den: null,
      registro: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      if (config.momento === 2 && (play.num !== null || play.den !== null))
        return 'O momento 2 não monta a fração.'
      if (play.num !== null && !visTrigCabe(play.num, 'num')) return 'Em cima vai o oposto.'
      if (play.den !== null && !visTrigCabe(play.den, 'den')) return 'Embaixo vai a hipotenusa.'
      if ((play.num !== null || play.den !== null) && play.registro[0] == null)
        return 'Primeiro a hipotenusa.'
      if (
        config.momento === 1 &&
        temNumero(play.registro.slice(1)) &&
        (play.num === null || play.den === null)
      )
        return 'Primeiro monte a fração.'
      return registroPlayIssue(play.registro, visTrigMaximos(config))
    },
    answered: (_config, play) => play.num !== null || play.den !== null || temNumero(play.registro),
    evaluate(config, solution, play) {
      const t = visTrig(config)
      const summary = `Fração ${play.num ?? '_'}/${play.den ?? '_'}; registro ${lista(play.registro)}.`
      const jogo = ((): FaiscaGameEvaluation => {
        if (config.momento === 2) {
          const alt = confere(solution.registro, play.registro, {
            ate: 1,
            extras: ['etapa-1'],
            especial: (v) =>
              v > t.lado
                ? `A altura é cateto do triângulo pequeno: menor que a hipotenusa ${t.lado}.`
                : null,
          })
          if (alt.tipo === 'falta') return xnotYet(visTrigFala.comeco(config), summary, ['etapa-1'])
          if (alt.tipo === 'errado') return alt.avaliacao
          const area = confere(solution.registro, play.registro, { desde: 1, extras: ['etapa-2'] })
          if (area.tipo === 'falta')
            return xnotYet(visTrigFala.altura(config), summary, ['etapa-2'])
          if (area.tipo === 'errado') return area.avaliacao
          return xok(solution.explanation, summary)
        }
        const hip = confere(solution.registro, play.registro, {
          ate: 1,
          extras: ['etapa-1'],
          especial: (v) => {
            const maior = Math.max(t.op, t.adj)
            if (v <= maior)
              return `A hipotenusa fica de frente para o ângulo reto: é o maior lado, maior que ${maior}.`
            return `${v} × ${v} = ${v * v}: ${v * v < t.soma ? 'falta para' : 'passou de'} ${t.soma}.`
          },
        })
        if (hip.tipo === 'falta') return xnotYet(visTrigFala.comeco(config), summary, ['etapa-1'])
        if (hip.tipo === 'errado') return hip.avaliacao
        if (play.num === null || play.den === null)
          return xnotYet(visTrigFala.hipotenusa(config), summary, ['etapa-2'])
        const sn = confere(solution.registro, play.registro, {
          desde: 1,
          ate: 2,
          extras: ['etapa-3'],
        })
        if (sn.tipo === 'falta') return xnotYet(visTrigFala.fracao(config), summary, ['etapa-3'])
        if (sn.tipo === 'errado') return sn.avaliacao
        const sd = confere(solution.registro, play.registro, { desde: 2, extras: ['etapa-3'] })
        if (sd.tipo === 'falta') return xnotYet(visTrigFala.emCima(config), summary, ['etapa-3'])
        if (sd.tipo === 'errado') return sd.avaliacao
        return xok(solution.explanation, summary)
      })()
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // Completar a fração e digitar decidem; as etiquetas no lugar errado a tela recusa sozinha.
    decides: (_config, before, after) =>
      (after.num !== null && after.den !== null && (before.num === null || before.den === null)) ||
      kDigitou(before.registro, after.registro) ||
      kEscolheuPorque(before, after),
  },
)

// ── V24 · Escolhas que revelam a regra ─────────────────────────────────────────────────────

/**
 * f é definida nos inteiros, com f(x + y) = f(x) + f(y) e f(1) = `f1`. A tabela n = 0…5 começa só
 * com f(1); o alvo f(`alvo`) fica marcado. Os cartões 0 a 4 (cada um serve várias vezes) vão
 * (arrastar ou tocar e tocar) para “x = ☐” e “y = ☐”. A escolha que revela (f(x) e f(y)
 * conhecidos, f(x + y) ainda não) abre o registro: momento 1 “f(2) = 6 + 6 = ☐☐”; momento 2 (uma
 * etapa a menos) só “f(2) = ☐☐”. Um zero com f(0) ainda “?” revela só f(0) = 0. As outras
 * escolhas a tela recusa (não revelam nada).
 */
const funcionalConfig = z
  .strictObject({
    mechanic: z.literal('aula_vis_funcional'),
    momento,
    /** f(1) (até 19: f(5) cabe em 2 algarismos). */
    f1: xint(1, 19),
    /** A entrada do alvo, f(alvo). */
    alvo: xint(2, 5),
    card: z.never().optional(),
    ...KIT_CONFIG,
  })
  .readonly()
const visEscolha = z
  .strictObject({
    x: xint(0, 4),
    y: xint(0, 4),
    /** O valor digitado para f(x + y), ou ainda nada (no zero, sempre nada: f(0) = 0 sai da regra). */
    valor: xint(0, 99).nullable(),
  })
  .readonly()
const funcionalPlay = z
  .strictObject({
    mechanic: z.literal('aula_vis_funcional'),
    /** As escolhas que revelaram algo, na ordem (as que não revelam a tela recusa). */
    escolhas: z.array(visEscolha).max(8).readonly(),
    ...KIT_JOGADA,
  })
  .readonly()
const funcionalSolution = z
  .strictObject({
    mechanic: z.literal('aula_vis_funcional'),
    /** f(0) … f(5): o valor certo de cada coluna da tabela. */
    tabela: kregistroSolucao,
    explanation: xexplanation,
    card: z.never().optional(),
    ...KIT_SOLUCAO,
  })
  .readonly()
type FuncionalBase = Readonly<{ momento: 1 | 2; f1: number; alvo: number }>
type Escolha = Readonly<{ x: number; y: number; valor: number | null }>

/** A última entrada da tabela (n = 0 … 5). */
export const VIS_FUNCIONAL_FIM = 5
/** Os cartões de entrada (0 a 4). */
export const VIS_FUNCIONAL_CARTOES = 5

/** O que uma escolha de x e y faz com a tabela de agora (`tabela[n]` = f(n) conhecido, ou `null`). */
export type VisFuncionalResultado =
  | Readonly<{ tipo: 'zero' }>
  | Readonly<{ tipo: 'revela'; n: number }>
  | Readonly<{ tipo: 'recusa'; fala: string }>

/**
 * A escolha `x`, `y` com a tabela de agora: o zero revela f(0) = 0 (se ainda é “?”); a que soma
 * saídas conhecidas e cai numa coluna vazia revela f(x + y); as outras não revelam nada (a fala diz
 * por quê). Na ordem do protótipo.
 */
export function visFuncionalEscolha(
  tabela: readonly (number | null)[],
  x: number,
  y: number,
): VisFuncionalResultado {
  const n = x + y
  if (x === 0 || y === 0) {
    if (tabela[0] == null) return { tipo: 'zero' }
    const o = x === 0 ? y : x
    return {
      tipo: 'recusa',
      fala: `f(0 + ${o}) = f(0) + f(${o}) só repete f(${o}): nada novo.`,
    }
  }
  if (n > VIS_FUNCIONAL_FIM)
    return {
      tipo: 'recusa',
      fala: `f(${n}) fica fora da tabela: ela vai até f(${VIS_FUNCIONAL_FIM}).`,
    }
  if (tabela[x] == null || tabela[y] == null) {
    const q = tabela[x] == null ? x : y
    return {
      tipo: 'recusa',
      fala: `f(${q}) ainda é ?: essa escolha não revela nada. Use entradas que a tabela já tem.`,
    }
  }
  if (tabela[n] != null) return { tipo: 'recusa', fala: `f(${n}) já está na tabela: nada novo.` }
  return { tipo: 'revela', n }
}

/** A tabela vazia: só f(1). */
const tabelaInicial = (f1: number) => {
  const tabela: (number | null)[] = Array.from({ length: VIS_FUNCIONAL_FIM + 1 }, () => null)
  tabela[1] = f1
  return tabela
}

/**
 * A tabela que as escolhas montam, com os valores digitados (a tela só põe uma escolha nova
 * depois que o servidor confirmou a de antes). `sem` tira o valor da última escolha (o número que
 * o servidor recusou ainda não entra).
 */
export function visFuncionalTabela(
  config: Readonly<{ f1: number }>,
  escolhas: readonly Escolha[],
  sem = false,
) {
  const tabela = tabelaInicial(config.f1)
  escolhas.forEach((e, i) => {
    const r = visFuncionalEscolha(tabela, e.x, e.y)
    if (r.tipo === 'zero') tabela[0] = 0
    else if (r.tipo === 'revela' && e.valor !== null && !(sem && i === escolhas.length - 1))
      tabela[r.n] = e.valor
  })
  return tabela
}

/** O erro de um número digitado para f(x + y) (as contas que ele revela), na ordem do protótipo. */
export function visFuncionalErro(
  config: FuncionalBase,
  tabela: readonly (number | null)[],
  escolha: Readonly<{ x: number; y: number }>,
  v: number,
) {
  const { x, y } = escolha
  const n = x + y
  const fx = tabela[x] ?? 0
  const fy = tabela[y] ?? 0
  if (v === config.f1 + n)
    return `f(1) + ${n} soma a entrada à saída. A regra soma saídas: f(${x}) + f(${y}).`
  if (v === fx * fy) return `A regra soma f(${x}) e f(${y}), não multiplica.`
  if (v === n) return `${n} é a entrada x + y. O que se pede é a saída f(${n}).`
  return config.momento === 1
    ? `Confira a soma: ${fx} + ${fy}.`
    : `Some as saídas f(${x}) e f(${y}) da tabela.`
}

/** As falas do protótipo que a tela também diz. */
export const visFuncionalFala = {
  comeco: (config: FuncionalBase) =>
    config.momento === 1
      ? `f(x + y) = f(x) + f(y) e f(1) = ${config.f1}. Escolha x e y para revelar f(${config.alvo}).`
      : `Agora f(1) = ${config.f1}. Escolha x e y até revelar f(${config.alvo}).`,
  /** A escolha que revela f(n): o registro abre. */
  revela: (config: FuncionalBase, n: number) =>
    config.momento === 1
      ? `Essa revela f(${n}). Some as saídas: quanto dá?`
      : `Quanto vale f(${n})?`,
  /** O valor certo entrou na tabela (e ainda não é o alvo). */
  entrou: (config: FuncionalBase, n: number, v: number) =>
    `f(${n}) = ${v} entrou na tabela. Que escolha chega mais perto de f(${config.alvo})?`,
  /** A escolha do zero (o erro do roteiro): revela só f(0) = 0. */
  zero: (config: FuncionalBase, x: number, y: number) => {
    const o = x === 0 ? y : x
    return `${o === 0 ? 'x = y = 0: f(0) = f(0) + f(0)' : `f(${o}) = f(0) + f(${o})`}, logo f(0) = 0. É verdade, mas não aproxima de f(${config.alvo}).`
  },
  /** Um cartão posto num lugar, e falta o outro. */
  falta: (lugar: 'x' | 'y', valor: number) =>
    lugar === 'x' ? `x = ${valor}. E o y?` : `y = ${valor}. E o x?`,
  escolheu: 'Agora toque em x ou em y.',
  semCartao: 'Escolha um cartão de entrada e toque aqui.',
  teclado: 'Primeiro registre o valor novo no teclado.',
}

/**
 * O passo do plano (momento 1: escolher · registrar o novo · chegar; momento 2: escolher ·
 * chegar): quantos valores já entraram e se já houve uma escolha que revela. `confirmou` diz se o
 * valor da última escolha já foi aceito.
 */
export function visFuncionalPasso(
  config: Readonly<{ momento: 1 | 2; f1: number }>,
  escolhas: readonly Escolha[],
  confirmou: boolean,
) {
  const tabela = tabelaInicial(config.f1)
  let revelou = false
  let achou = false
  escolhas.forEach((e, i) => {
    const r = visFuncionalEscolha(tabela, e.x, e.y)
    if (r.tipo === 'zero') tabela[0] = 0
    if (r.tipo !== 'revela') return
    revelou = true
    if (e.valor !== null && (i < escolhas.length - 1 || confirmou)) achou = true
    if (e.valor !== null) tabela[r.n] = e.valor
  })
  if (config.momento === 2) return achou ? 1 : 0
  return achou ? 2 : revelou ? 1 : 0
}

const funcional = defineExplorador(
  { config: funcionalConfig, play: funcionalPlay, solution: funcionalSolution },
  {
    label: 'Visionário · Aula 24 · Escolhas que revelam a regra',
    guide: {
      skill:
        'Escolher entradas numa equação funcional que revelam valores novos: usar saídas conhecidas e registrar a informação nova de cada substituição',
      home: 'f(x + y) = f(x) + f(y) e f(1) = 6. Com x = 1 e y = 1 sai f(2) = 6 + 6 = 12; com x = 2 e y = 1, f(3) = 18; com x = 3 e y = 2, f(5) = 30. Escolher x = 0 só mostra f(0) = 0: é verdade, mas não ajuda.',
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      return registroIssue(
        solution.tabela,
        Array.from({ length: VIS_FUNCIONAL_FIM + 1 }, (_, n) => n * config.f1),
      )
    },
    initialPlay: (config) => ({
      mechanic: 'aula_vis_funcional',
      escolhas: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      const tabela = tabelaInicial(config.f1)
      for (const [i, e] of play.escolhas.entries()) {
        if (tabela[config.alvo] != null) return 'O alvo já foi revelado.'
        const r = visFuncionalEscolha(tabela, e.x, e.y)
        if (r.tipo === 'recusa') return 'Essa escolha não revela nada.'
        if (r.tipo === 'zero') {
          if (e.valor !== null) return 'f(0) sai da regra: nada a digitar.'
          tabela[0] = 0
        } else if (e.valor !== null) tabela[r.n] = e.valor
        else if (i < play.escolhas.length - 1) return 'Uma escolha de cada vez.'
      }
      return null
    },
    answered: (_config, play) => play.escolhas.length > 0,
    evaluate(config, solution, play) {
      const summary = `Escolhas ${play.escolhas.map((e) => `${e.x}+${e.y}=${e.valor ?? '_'}`).join(', ') || '-'}.`
      const jogo = ((): FaiscaGameEvaluation => {
        const tabela = tabelaInicial(config.f1)
        // Momento 1: escolher (1) · registrar o novo (2) · chegar (3). Momento 2: escolher · chegar.
        let achou = false
        const etapa = (revelando: boolean) =>
          config.momento === 2
            ? achou
              ? 'etapa-2'
              : 'etapa-1'
            : achou
              ? 'etapa-3'
              : revelando
                ? 'etapa-2'
                : 'etapa-1'
        let fala = visFuncionalFala.comeco(config)
        for (const e of play.escolhas) {
          const r = visFuncionalEscolha(tabela, e.x, e.y)
          if (r.tipo === 'recusa') return xnotYet(r.fala, summary, [etapa(false)])
          if (r.tipo === 'zero') {
            tabela[0] = 0
            fala = visFuncionalFala.zero(config, e.x, e.y)
            continue
          }
          const valores: (number | null)[] = []
          valores[r.n] = e.valor
          const conferido = confere(solution.tabela, valores, {
            desde: r.n,
            ate: r.n + 1,
            extras: [etapa(true)],
            especial: (v) => visFuncionalErro(config, tabela, e, v),
          })
          if (conferido.tipo === 'falta')
            return xnotYet(visFuncionalFala.revela(config, r.n), summary, [etapa(true)])
          if (conferido.tipo === 'errado') return conferido.avaliacao
          tabela[r.n] = e.valor
          achou = true
          if (r.n === config.alvo) return xok(solution.explanation, summary)
          fala = visFuncionalFala.entrou(config, r.n, e.valor ?? 0)
        }
        return xnotYet(fala, summary, [etapa(false)])
      })()
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // Digitar o valor de f(x + y) decide; as escolhas a tela confere sozinha (é pública).
    decides: (_config, before, after) =>
      kDigitou(
        before.escolhas.map((e) => e.valor),
        after.escolhas.map((e) => e.valor),
      ) || kEscolheuPorque(before, after),
  },
)

// ── V25 · A reta fura o plano ───────────────────────────────────────────────────────────────

/**
 * A vista em perspectiva com os eixos x, y, z, o plano x + y + z = `total` (o triângulo dos cortes)
 * e a reta t · (1, 2, 3), com marcas em cada t inteiro; o ponto P começa em t = 0. Momento 1: o
 * registro “t + 2t + 3t = 36”, “☐t = 36” → 6 e “t = ☐☐” → 6; depois o controle − / + (botões de
 * toque) ou arrastar P pela reta leva P até o plano: o mostrador soma x + y + z. Momento 2 (uma
 * etapa a menos, sem as linhas da substituição): só “t = ☐☐” e a conferência no desenho.
 */
const retaConfig = z
  .strictObject({
    mechanic: z.literal('aula_vis_reta3d'),
    momento,
    /** O plano x + y + z = total (múltiplo de 6: o t é inteiro, de 1 a 11). */
    total: xint(6, 66),
    card: z.never().optional(),
    ...KIT_CONFIG,
  })
  .readonly()
const retaPlay = z
  .strictObject({
    mechanic: z.literal('aula_vis_reta3d'),
    /** O t do ponto P na reta (0 a 11). Só mexe depois do registro. */
    t: xint(0, 11),
    /** Momento 1: o coeficiente (6) e o t. Momento 2: o t. */
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
const retaSolution = z
  .strictObject({
    mechanic: z.literal('aula_vis_reta3d'),
    registro: kregistroSolucao,
    explanation: xexplanation,
    card: z.never().optional(),
    ...KIT_SOLUCAO,
  })
  .readonly()
type RetaBase = Readonly<{ momento: 1 | 2; total: number }>

/** A direção da reta (passa pela origem): P = t · (1, 2, 3). */
export const VIS_RETA_DIRECAO = [1, 2, 3] as const
/** A soma das coordenadas da direção: x + y + z = 6t. */
export const VIS_RETA_COEF = 6
/** O maior t do desenho. */
export const VIS_RETA_TMAX = 11
/** O t do plano. */
export const visRetaT = (config: Readonly<{ total: number }>) => config.total / VIS_RETA_COEF
/** Os números certos do registro, na ordem. */
export const visRetaCertos = (config: RetaBase) =>
  config.momento === 1 ? [VIS_RETA_COEF, visRetaT(config)] : [visRetaT(config)]
/** Quantos algarismos cabem em cada lacuna (o t: 2, para o erro t = 36). */
export const visRetaMaximos = (config: Readonly<{ momento: 1 | 2 }>) =>
  config.momento === 1 ? [1, 2] : [2]
/** As falas do protótipo que a tela também diz. */
export const visRetaFala = {
  comeco: (config: RetaBase) =>
    config.momento === 1
      ? `P anda na reta t(1, 2, 3). Qual t põe P no plano x + y + z = ${config.total}? Substitua primeiro.`
      : `Agora o plano é x + y + z = ${config.total}. Qual t põe P nele?`,
  coef: (config: RetaBase) => `${VIS_RETA_COEF}t = ${config.total}. Quanto vale t?`,
  /** O t certo: o controle liga. */
  confira: (config: RetaBase) => {
    const t = visRetaT(config)
    return `t = ${t}. Confira no desenho: leve P até t = ${t} com o +.`
  },
  /** P em `t`, fora do plano: ainda falta ou já passou. */
  chega: (config: RetaBase, t: number) => {
    const soma = VIS_RETA_COEF * t
    return soma < config.total
      ? `x + y + z = ${soma}: ainda falta para ${config.total}.`
      : `${soma} passou de ${config.total}: P já atravessou o plano. Volte.`
  },
  limite: `Neste desenho, t vai de 0 a ${VIS_RETA_TMAX}.`,
  /** Tocou P: antes do registro, ou já com o controle. */
  toque: (controle: boolean) =>
    controle
      ? 'Use o + e o −, ou arraste P pela reta.'
      : 'Primeiro resolva no registro. Depois você confere movendo P.',
}

const reta3d = defineExplorador(
  { config: retaConfig, play: retaPlay, solution: retaSolution },
  {
    label: 'Visionário · Aula 25 · A reta fura o plano',
    guide: {
      skill:
        'Achar onde uma reta encontra um plano: substituir a reta na equação do plano, resolver o t e conferir no desenho',
      home: 'Na reta (x, y, z) = t · (1, 2, 3), qual t põe o ponto no plano x + y + z = 36? Substituindo, t + 2t + 3t = 6t = 36, então t = 6 e o ponto é (6, 12, 18): 6 + 12 + 18 = 36. O t não é 36.',
    },
    configIssue(config) {
      if (config.total % VIS_RETA_COEF)
        return [['total'], `O número do plano é múltiplo de ${VIS_RETA_COEF}: o t é inteiro.`]
      if (visRetaT(config) > VIS_RETA_TMAX)
        return [['total'], `O t fica no desenho, até ${VIS_RETA_TMAX}.`]
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      return registroIssue(solution.registro, visRetaCertos(config))
    },
    initialPlay: (config) => ({
      mechanic: 'aula_vis_reta3d',
      t: 0,
      registro: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      const maximos = visRetaMaximos(config)
      if (play.t > 0 && play.registro[maximos.length - 1] == null)
        return 'Primeiro resolva no registro.'
      return registroPlayIssue(play.registro, maximos)
    },
    answered: (_config, play) => play.t > 0 || temNumero(play.registro),
    evaluate(config, solution, play) {
      const d = config.total
      const summary = `P em t = ${play.t}; registro ${lista(play.registro)}.`
      const especial = (v: number) =>
        `Com t = ${v}: ${v} + ${2 * v} + ${3 * v} = ${6 * v}, não ${d}.`
      const jogo = ((): FaiscaGameEvaluation => {
        const ultima = config.momento === 1 ? 'etapa-3' : 'etapa-2'
        if (config.momento === 1) {
          const coef = confere(solution.registro, play.registro, { ate: 1, extras: ['etapa-1'] })
          if (coef.tipo === 'falta')
            return xnotYet(visRetaFala.comeco(config), summary, ['etapa-1'])
          if (coef.tipo === 'errado') return coef.avaliacao
          const t = confere(solution.registro, play.registro, {
            desde: 1,
            extras: ['etapa-2'],
            especial,
          })
          if (t.tipo === 'falta') return xnotYet(visRetaFala.coef(config), summary, ['etapa-2'])
          if (t.tipo === 'errado') return t.avaliacao
        } else {
          const t = confere(solution.registro, play.registro, { extras: ['etapa-1'], especial })
          if (t.tipo === 'falta') return xnotYet(visRetaFala.comeco(config), summary, ['etapa-1'])
          if (t.tipo === 'errado') return t.avaliacao
        }
        if (VIS_RETA_COEF * play.t === d) return xok(solution.explanation, summary)
        if (play.t === 0) return xnotYet(visRetaFala.confira(config), summary, [ultima])
        return xnotYet(visRetaFala.chega(config, play.t), summary, [ultima])
      })()
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // P chegar ao plano decide (e o número digitado); mover P fora do plano a tela guia sozinha.
    decides: (config, before, after) =>
      (VIS_RETA_COEF * after.t === config.total && VIS_RETA_COEF * before.t !== config.total) ||
      kDigitou(before.registro, after.registro) ||
      kEscolheuPorque(before, after),
  },
)

export const W2_MECHANICS = [
  'aula_vis_trigonometria',
  'aula_vis_funcional',
  'aula_vis_reta3d',
] as const
export const W2_CONFIGS = [trigConfig, funcionalConfig, retaConfig] as const
export const W2_PLAYS = [trigPlay, funcionalPlay, retaPlay] as const
export const W2_SOLUTIONS = [trigSolution, funcionalSolution, retaSolution] as const
export const W2_LOGICA = {
  aula_vis_trigonometria: trigonometria,
  aula_vis_funcional: funcional,
  aula_vis_reta3d: reta3d,
} as const
