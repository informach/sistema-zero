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
 * Arquiteto · experiências NOVAS das aulas do curso de matemática (13–14 anos), grupo 1: A10
 * candidatos, A13 regras, A15 semelhança, A16 Pitágoras (canvas de 18/12/2026). Arquivo do agente
 * deste grupo: só ele mexe aqui.
 *
 * Cada aula tem a seção "Faça você" com dois momentos (`momento: 1 | 2`), cada um uma config de
 * uma destas mecânicas `aula_arq_*`: os pares candidatos numa tabela com gráfico (A10), duas regras
 * numa tabela ligada ao gráfico (A13), o triângulo ampliado coberto por cópias do menor (A15) e os
 * quadrados sobre os lados do triângulo retângulo (A16). Todas usam o kit comum (`./kit-aulas`): o
 * plano, o tema, o registro parcial pelo teclado de toque e o passo do Arquiteto (a previsão antes;
 * depois do acerto, revisar a solução de um colega).
 *
 * Referência de comportamento, falas e números: os protótipos `A10-Candidatos`, `A13-Regras`,
 * `A15-Semelhanca` e `A16-Pitagoras` (`gen-aulas-arq/a10.py` … `a16.py`). Nenhum tem botão
 * Conferir: o toque que decide já confere. Quando o passo atual está certo e falta o próximo, o
 * avaliador devolve `not_yet` com a fala do próximo passo e a marca `etapa-N` (N = o passo do
 * plano). O número errado de uma lacuna devolve o porquê dele (da solução) e as marcas `lacuna` e
 * `lacuna-<i>`. As ações que só guiam e cuja conferência é pública (testar um par que não serve,
 * avançar x, tocar uma coluna sem empate, ligar dois lados, pôr uma cópia, tocar um cateto) a tela
 * confere sozinha, com as falas do protótipo (as `arq…Fala` daqui, as mesmas do servidor).
 */

const momento = z.union([z.literal(1), z.literal(2)])
/**
 * `semAntecipar: true` (candidatos, regras e Pitágoras; o Arquiteto liga, revisão de 22/12/2026):
 * as falas fixas e a tela não dizem o número de uma lacuna ainda vazia nem marcam o empate antes
 * do toque (a diferença do par no momento 1, o par que responde no momento 2, o x e a saída do
 * empate, o quadrado do outro lado); dizem o que conferir. Ausente = como antes (o Visionário e o
 * Realizador, que partem do protótipo).
 */
const semAntecipar = z.literal(true)

const temNumero = (valores: readonly (number | null)[]) => valores.some((v) => v !== null)
const lista = (valores: readonly (number | null)[]) =>
  valores.map((v) => (v === null ? '_' : String(v))).join(',') || '-'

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

/** A fala de quem toca o material com o teclado aberto (o registro espera). */
export const ARQ_FALA_TECLADO = 'Primeiro complete o registro com o teclado.'

// ── A10 · Os candidatos ─────────────────────────────────────────────────────────────────────

/**
 * Dois números somam `soma`; a diferença entre o maior e o menor é `diferenca`. A tabela traz os
 * pares que somam `soma` (maior · menor · diferença); tocar uma linha testa o par: a diferença
 * aparece e o ponto entra no gráfico “diferença × maior”, com a linha tracejada da `diferenca`.
 * Momento 1: o par que cai na linha abre o registro das condições (“5 + 2 = ☐”, “5 − 2 = ☐”) e a
 * soma das equações (“maior + maior = 7 + 3 = ☐☐”). Momento 2 (uma etapa a menos): o par confere
 * as duas condições sozinho e pede “maior = ☐”.
 */
const candidatosConfig = z
  .strictObject({
    mechanic: z.literal('aula_arq_candidatos'),
    momento,
    /** A soma dos dois números (de 3 a 8: até 5 pares na tabela, até 8 no gráfico). */
    soma: xint(3, 8),
    diferenca: xint(0, 8),
    semAntecipar: semAntecipar.optional(),
    card: z.never().optional(),
    ...KIT_CONFIG,
  })
  .readonly()
const candidatosPlay = z
  .strictObject({
    mechanic: z.literal('aula_arq_candidatos'),
    /** Os pares testados (índices na tabela), na ordem. */
    testados: z.array(xint(0, 4)).max(5).refine(xunique).readonly(),
    /** Momento 1: a soma e a diferença do par e maior + maior. Momento 2: o maior. */
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
const candidatosSolution = z
  .strictObject({
    mechanic: z.literal('aula_arq_candidatos'),
    maior: xint(2, 8),
    registro: kregistroSolucao,
    explanation: xexplanation,
    card: z.never().optional(),
    ...KIT_SOLUCAO,
  })
  .readonly()
type CandidatosBase = Readonly<{
  momento: 1 | 2
  soma: number
  diferenca: number
  semAntecipar?: true
}>

/** Os pares que somam `soma`, do maior mais perto da metade ao `soma` e 0: [maior, menor]. */
export const arqCandidatosPares = (config: Readonly<{ soma: number }>) => {
  const pares: [number, number][] = []
  for (let maior = Math.ceil(config.soma / 2); maior <= config.soma; maior++)
    pares.push([maior, config.soma - maior])
  return pares
}
/** O índice do par que tem a diferença pedida (-1 se nenhum). */
export const arqCandidatosCerto = (config: Readonly<{ soma: number; diferenca: number }>) =>
  arqCandidatosPares(config).findIndex(([maior, menor]) => maior - menor === config.diferenca)
/** Quantos algarismos cabem em cada lacuna (como o protótipo: maior + maior tem 2). */
export const arqCandidatosMaximos = (config: Readonly<{ momento: 1 | 2 }>) =>
  config.momento === 1 ? [1, 1, 2] : [1]
/** As falas do protótipo que a tela também diz. */
export const arqCandidatosFala = {
  comeco: (config: CandidatosBase) =>
    config.momento === 1
      ? `Estes pares somam ${config.soma}. Toque num par para testar a diferença.`
      : `Agora os pares somam ${config.soma} e a diferença é ${config.diferenca}. Teste os pares.`,
  /** O par `i` testado e recusado: soma certa, diferença errada. */
  par: (config: CandidatosBase, i: number) => {
    const [maior, menor] = arqCandidatosPares(config)[i] ?? [0, 0]
    const dif = maior - menor
    return `${maior} + ${menor} = ${config.soma}, mas ${maior} − ${menor} = ${dif}: diferença ${dif}, não ${config.diferenca}.`
  },
  achou: (config: CandidatosBase) => {
    const [maior, menor] = arqCandidatosPares(config)[arqCandidatosCerto(config)] ?? [0, 0]
    if (config.semAntecipar)
      return config.momento === 1
        ? `O ponto cai na linha. Volte ao enunciado: ${maior} + ${menor} = ?`
        : 'Achou o par que cumpre as duas condições. Leia o maior dele.'
    return config.momento === 1
      ? `${maior} − ${menor} = ${config.diferenca}: o ponto cai na linha. Volte ao enunciado: ${maior} + ${menor} = ?`
      : `${maior} − ${menor} = ${config.diferenca} e ${maior} + ${menor} = ${config.soma}: as duas batem. Qual é o maior?`
  },
}

const candidatos = defineExplorador(
  { config: candidatosConfig, play: candidatosPlay, solution: candidatosSolution },
  {
    label: 'Arquiteto · Aula 10 · Os candidatos',
    guide: {
      skill:
        'Testar candidatos numa tabela e num gráfico e conferir a resposta nas condições do enunciado: somar as equações mostra que só um par serve',
      home: 'Dois números somam 7 e a diferença é 3. Façam a tabela dos pares que somam 7 e testem a diferença de cada um. Depois somem as duas condições: maior + maior = 7 + 3 = 10, o maior é 5.',
    },
    configIssue(config) {
      if (config.diferenca >= config.soma) return [['diferenca'], 'A diferença é menor que a soma.']
      if ((config.soma - config.diferenca) % 2)
        return [['diferenca'], 'Soma e diferença dão números inteiros.']
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      const maior = (config.soma + config.diferenca) / 2
      if (solution.maior !== maior) return 'O maior é (soma + diferença) ÷ 2.'
      const certos = config.momento === 1 ? [config.soma, config.diferenca, 2 * maior] : [maior]
      return registroIssue(solution.registro, certos)
    },
    initialPlay: (config) => ({
      mechanic: 'aula_arq_candidatos',
      testados: [],
      registro: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      if (play.testados.some((i) => i >= arqCandidatosPares(config).length))
        return 'Par fora da tabela.'
      if (temNumero(play.registro) && !play.testados.includes(arqCandidatosCerto(config)))
        return 'Primeiro ache o par.'
      return registroPlayIssue(play.registro, arqCandidatosMaximos(config))
    },
    answered: (_config, play) => play.testados.length > 0 || temNumero(play.registro),
    evaluate(config, solution, play) {
      const S = config.soma
      const D = config.diferenca
      const certo = arqCandidatosCerto(config)
      const [M, m] = arqCandidatosPares(config)[certo] ?? [0, 0]
      const summary = `Testou ${play.testados.join(', ') || '-'}; registro ${lista(play.registro)}.`
      const jogo = ((): FaiscaGameEvaluation => {
        if (!play.testados.includes(certo)) {
          const ultimo = play.testados.at(-1)
          if (ultimo === undefined)
            return xnotYet(arqCandidatosFala.comeco(config), summary, ['etapa-1'])
          return xnotYet(arqCandidatosFala.par(config, ultimo), summary, [
            'etapa-1',
            `par-${ultimo}`,
          ])
        }
        if (config.momento === 2) {
          const maior = confere(solution.registro, play.registro, { extras: ['etapa-2'] })
          if (maior.tipo === 'falta')
            return xnotYet(arqCandidatosFala.achou(config), summary, ['etapa-2'])
          if (maior.tipo === 'errado') return maior.avaliacao
          return xok(solution.explanation, summary)
        }
        const soma = confere(solution.registro, play.registro, { ate: 1, extras: ['etapa-2'] })
        if (soma.tipo === 'falta')
          return xnotYet(arqCandidatosFala.achou(config), summary, ['etapa-2'])
        if (soma.tipo === 'errado') return soma.avaliacao
        const dif = confere(solution.registro, play.registro, {
          desde: 1,
          ate: 2,
          extras: ['etapa-2'],
        })
        if (dif.tipo === 'falta')
          return xnotYet(`Somam ${S}: confere. Agora a outra condição: ${M} − ${m} = ?`, summary, [
            'etapa-2',
          ])
        if (dif.tipo === 'errado') return dif.avaliacao
        const dobro = confere(solution.registro, play.registro, { desde: 2, extras: ['etapa-3'] })
        if (dobro.tipo === 'falta')
          return xnotYet(
            'As duas batem. Só esse par serve? Some as duas condições: o menor se cancela.',
            summary,
            ['etapa-3'],
          )
        if (dobro.tipo === 'errado') return dobro.avaliacao
        return xok(solution.explanation, `${summary} Maior + maior = ${S} + ${D}.`)
      })()
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // Testar o par que serve decide; os outros a tela recusa sozinha. O número e a revisão também.
    decides: (config, before, after) => {
      const certo = arqCandidatosCerto(config)
      return (
        (after.testados.includes(certo) && !before.testados.includes(certo)) ||
        kDigitou(before.registro, after.registro) ||
        kEscolheuPorque(before, after)
      )
    },
  },
)

// ── A13 · Duas regras ───────────────────────────────────────────────────────────────────────

/**
 * As regras f(x) = 2x + `fMais` e g(x) = x + `gMais`. A tabela deitada (x de 0 a 7) começa só com
 * a coluna x = 0; o botão “x + 1” avança um x por vez e os pontos entram no gráfico. Tocar a coluna
 * do empate (as duas saídas iguais) o marca. Momento 1: o registro da regra “2x + 2 = x + 7”: tire
 * x dos dois lados, “x + 2 = ☐☐”; tire 2, “x = ☐☐”. Momento 2 (uma etapa a menos): “x = ☐☐”.
 */
const regrasConfig = z
  .strictObject({
    mechanic: z.literal('aula_arq_regras'),
    momento,
    /** f(x) = 2x + fMais (até 4: f(7) cabe no gráfico, até 18). */
    fMais: xint(0, 4),
    /** g(x) = x + gMais. */
    gMais: xint(1, 11),
    semAntecipar: semAntecipar.optional(),
    card: z.never().optional(),
    ...KIT_CONFIG,
  })
  .readonly()
const regrasPlay = z
  .strictObject({
    mechanic: z.literal('aula_arq_regras'),
    /** Até onde a tabela já avançou (as colunas 0…x aparecem). */
    x: xint(0, 7),
    /** Tocou a coluna do empate. */
    empate: z.boolean(),
    /** Momento 1: x + fMais = ☐ e x = ☐. Momento 2: x = ☐. */
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
const regrasSolution = z
  .strictObject({
    mechanic: z.literal('aula_arq_regras'),
    /** A entrada do empate (a resposta). */
    entrada: xint(1, 7),
    /** A saída das duas regras no empate. */
    saida: xint(1, 30),
    registro: kregistroSolucao,
    explanation: xexplanation,
    card: z.never().optional(),
    ...KIT_SOLUCAO,
  })
  .readonly()
type RegrasBase = Readonly<{
  momento: 1 | 2
  fMais: number
  gMais: number
  semAntecipar?: true
}>

/** As duas saídas em x e o x do empate (públicos: só repetem a config). */
export const arqRegras = (config: Readonly<{ fMais: number; gMais: number }>) => ({
  f: (x: number) => 2 * x + config.fMais,
  g: (x: number) => x + config.gMais,
  empate: config.gMais - config.fMais,
})
/** A última coluna da tabela. */
export const ARQ_REGRAS_FIM = 7
/** Quantos algarismos cabem em cada lacuna (como o protótipo: duas caixas, para o erro 12). */
export const arqRegrasMaximos = (config: Readonly<{ momento: 1 | 2 }>) =>
  config.momento === 1 ? [2, 2] : [2]
/** As falas do protótipo que a tela também diz. */
export const arqRegrasFala = {
  comeco: (config: RegrasBase) =>
    config.momento === 1
      ? `Em x = 0, f dá ${config.fMais} e g dá ${config.gMais}. Avance x, um passo por vez.`
      : `Agora f(x) = 2x + ${config.fMais} e g(x) = x + ${config.gMais}. Avance x e ache o empate.`,
  /** Depois de avançar até `x`. */
  mais: (config: RegrasBase, x: number) => {
    const { f, g, empate } = arqRegras(config)
    const conta = `x = ${x}: f dá ${f(x)} e g dá ${g(x)}.`
    if (x < empate) return `${conta} A distância é ${g(x) - f(x)}.`
    if (x === empate)
      return config.semAntecipar
        ? `${conta} Compare as duas saídas.`
        : `${conta} Achou? Toque na coluna.`
    return `${conta} Agora f passou de g.`
  },
  fim: `A tabela acaba em x = ${ARQ_REGRAS_FIM}. Volte às colunas e procure o empate.`,
  vazia: 'Essa coluna ainda está vazia. Avance x primeiro.',
  /** A coluna `x` tocada sem empate. */
  coluna: (config: RegrasBase, x: number) => {
    const { f, g } = arqRegras(config)
    return `Em x = ${x}, f dá ${f(x)} e g dá ${g(x)}: saídas diferentes.`
  },
  achou: (config: RegrasBase) => {
    const { f, empate } = arqRegras(config)
    if (config.semAntecipar)
      return config.momento === 1
        ? 'As duas regras se encontram aqui. Confira pela regra: tire x dos dois lados.'
        : 'As duas regras se encontram nessa coluna. Para qual x? Responda com a entrada.'
    return config.momento === 1
      ? `Empate em x = ${empate}: as duas dão ${f(empate)}. Confira pela regra: tire x dos dois lados.`
      : `As duas dão ${f(empate)} nessa coluna. Para qual x? Responda com a entrada.`
  },
}

const regras = defineExplorador(
  { config: regrasConfig, play: regrasPlay, solution: regrasSolution },
  {
    label: 'Arquiteto · Aula 13 · Duas regras',
    guide: {
      skill:
        'Ligar tabela, regra e gráfico: achar a entrada em que duas regras dão a mesma saída, sem confundir a saída com a entrada',
      home: 'f(x) = 2x + 2 e g(x) = x + 7: façam a tabela de x = 0 a 7 e achem a coluna em que as duas dão o mesmo. Confiram pela regra: 2x + 2 = x + 7, x + 2 = 7, x = 5. A saída é 12; a resposta é a entrada, 5.',
    },
    configIssue(config) {
      const { empate } = arqRegras(config)
      if (empate < 1 || empate >= ARQ_REGRAS_FIM)
        return [['gMais'], `O empate fica entre x = 1 e x = ${ARQ_REGRAS_FIM - 1}.`]
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      const { f, empate } = arqRegras(config)
      if (solution.entrada !== empate || solution.saida !== f(empate))
        return 'A entrada e a saída são as do empate.'
      const certos = config.momento === 1 ? [config.gMais, empate] : [empate]
      return registroIssue(solution.registro, certos)
    },
    initialPlay: (config) => ({
      mechanic: 'aula_arq_regras',
      x: 0,
      empate: false,
      registro: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      if (play.empate && play.x < arqRegras(config).empate)
        return 'A coluna do empate ainda está vazia.'
      if (temNumero(play.registro) && !play.empate) return 'Primeiro ache o empate.'
      return registroPlayIssue(play.registro, arqRegrasMaximos(config))
    },
    answered: (_config, play) => play.x > 0 || play.empate || temNumero(play.registro),
    evaluate(config, solution, play) {
      const { empate } = arqRegras(config)
      const summary = `x até ${play.x}${play.empate ? ', empate' : ''}; registro ${lista(play.registro)}.`
      const jogo = ((): FaiscaGameEvaluation => {
        if (!play.empate)
          return xnotYet(
            play.x === 0 ? arqRegrasFala.comeco(config) : arqRegrasFala.mais(config, play.x),
            summary,
            [play.x < empate ? 'etapa-1' : 'etapa-2'],
          )
        if (config.momento === 2) {
          const x = confere(solution.registro, play.registro, { extras: ['etapa-3'] })
          if (x.tipo === 'falta') return xnotYet(arqRegrasFala.achou(config), summary, ['etapa-3'])
          if (x.tipo === 'errado') return x.avaliacao
          return xok(solution.explanation, summary)
        }
        const tiraX = confere(solution.registro, play.registro, { ate: 1, extras: ['etapa-3'] })
        if (tiraX.tipo === 'falta')
          return xnotYet(arqRegrasFala.achou(config), summary, ['etapa-3'])
        if (tiraX.tipo === 'errado') return tiraX.avaliacao
        const x = confere(solution.registro, play.registro, { desde: 1, extras: ['etapa-3'] })
        if (x.tipo === 'falta')
          return xnotYet(
            `x + ${config.fMais} = ${config.gMais}. Agora tire ${config.fMais} dos dois lados: x = ?`,
            summary,
            ['etapa-3'],
          )
        if (x.tipo === 'errado') return x.avaliacao
        return xok(solution.explanation, summary)
      })()
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // Tocar a coluna do empate decide; avançar x e as colunas sem empate a tela guia sozinha.
    decides: (_config, before, after) =>
      (after.empate && !before.empate) ||
      kDigitou(before.registro, after.registro) ||
      kEscolheuPorque(before, after),
  },
)

// ── A15 · Mesma forma ───────────────────────────────────────────────────────────────────────

/**
 * As figuras de A15 (públicas): os lados do menor e os do maior (o lado `i` do maior corresponde
 * ao lado `i` do menor: o dobro), e a área do menor. A razão é sempre 2: 4 cópias cobrem o maior.
 * O Arquiteto 15 (e o protótipo do Realizador 36) usam o retângulo 3-4-5 e o isósceles 5-5-6; o
 * Visionário 15 (revisão de 22/12/2026), o retângulo 5-12-13 e o escaleno 13-14-15, com a área do
 * maior de 3 algarismos; o Realizador 36 (mesma revisão), o retângulo 8-15-17 e o isósceles
 * 10-10-16.
 */
export const ARQ_SEMELHANCA_FIGURAS = {
  /** O triângulo retângulo 3-4-5 (área 6); o maior, 6-8-10, desenhado girado. */
  retangulo: { menor: [3, 4, 5], maior: [6, 8, 10], area: 6 },
  /** O isósceles 5-5-6 (base 6, altura 4: área 12); o maior, 10-10-12, deitado de lado. */
  isosceles: { menor: [6, 5, 5], maior: [12, 10, 10], area: 12 },
  /** O triângulo retângulo 5-12-13 (área 30, e perímetro 30); o maior, 10-24-26, girado. */
  'retangulo-5-12-13': { menor: [5, 12, 13], maior: [10, 24, 26], area: 30 },
  /** O escaleno 13-14-15 (base 14, altura 12: área 84); o maior, 26-28-30, com a base em pé. */
  'escaleno-13-14-15': { menor: [13, 14, 15], maior: [26, 28, 30], area: 84 },
  /**
   * O triângulo retângulo 8-15-17 (área 60); o maior, 16-30-34, girado (Realizador 36, revisão de
   * 22/12/2026, momento 1).
   */
  'retangulo-8-15-17': { menor: [8, 15, 17], maior: [16, 30, 34], area: 60 },
  /**
   * O isósceles 10-10-16 (base 16, altura 6: área 48); o maior, 20-20-32, com a base em pé
   * (Realizador 36, revisão de 22/12/2026, momento 2).
   */
  'isosceles-10-10-16': { menor: [16, 10, 10], maior: [32, 20, 20], area: 48 },
} as const
export type ArqSemelhancaFigura = keyof typeof ARQ_SEMELHANCA_FIGURAS
/** As figuras com ângulo reto: só elas cobrem o maior com a cópia da pilha (o momento 1). */
export const ARQ_SEMELHANCA_RETOS: readonly ArqSemelhancaFigura[] = [
  'retangulo',
  'retangulo-5-12-13',
  'retangulo-8-15-17',
]
/** As cópias do menor que cobrem o maior (razão 2: 2 × 2). */
export const ARQ_SEMELHANCA_COPIAS = 4

/**
 * Momento 1 (o triângulo retângulo): ligar cada lado do menor ao correspondente do maior
 * (toque-toque; o par certo ganha a mesma marca), cobrir o maior com as 4 cópias do menor
 * (arrastar a cópia ou tocar a cópia e o espaço) e o registro “área: × ☐” e “maior: 4 × 6 = ☐☐”.
 * Momento 2 (uma etapa a menos): ligar os lados e digitar direto “área do maior = ☐☐”.
 */
const semelhancaConfig = z
  .strictObject({
    mechanic: z.literal('aula_arq_semelhanca'),
    momento,
    figura: z.enum([
      'retangulo',
      'isosceles',
      'retangulo-5-12-13',
      'escaleno-13-14-15',
      'retangulo-8-15-17',
      'isosceles-10-10-16',
    ]),
    /** A fala do começo do momento 1 mais curta (`ARQ_SEMELHANCA_PEDIDO_CURTO`). */
    pedidoCurto: z.literal(true).optional(),
    card: z.never().optional(),
    ...KIT_CONFIG,
  })
  .readonly()
const semelhancaPlay = z
  .strictObject({
    mechanic: z.literal('aula_arq_semelhanca'),
    /** Para cada lado do menor, o lado do maior ligado a ele (ou ainda nada). */
    pares: z.array(xint(0, 2).nullable()).length(3).readonly(),
    /** Momento 1: os 4 espaços do maior (3 cantos e o meio) já cobertos por uma cópia. */
    cobertos: z.array(z.boolean()).length(4).readonly(),
    /** Momento 1: o fator da área e a área do maior. Momento 2: a área do maior. */
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
const semelhancaSolution = z
  .strictObject({
    mechanic: z.literal('aula_arq_semelhanca'),
    areaMaior: xint(1, 999),
    registro: kregistroSolucao,
    explanation: xexplanation,
    card: z.never().optional(),
    ...KIT_SOLUCAO,
  })
  .readonly()
type SemelhancaBase = Readonly<{
  momento: 1 | 2
  figura: ArqSemelhancaFigura
  pedidoCurto?: true
}>

/** Quantos algarismos cabem em cada lacuna (a área do maior: os dela, 2 nas figuras de antes). */
export const arqSemelhancaMaximos = (
  config: Readonly<{ momento: 1 | 2; figura: ArqSemelhancaFigura }>,
) => {
  const area = String(ARQ_SEMELHANCA_COPIAS * ARQ_SEMELHANCA_FIGURAS[config.figura].area).length
  return config.momento === 1 ? [1, area] : [area]
}
/** O lado `b` do maior corresponde ao lado `a` do menor (é o dobro dele). */
export const arqSemelhancaCorresponde = (
  config: Readonly<{ figura: ArqSemelhancaFigura }>,
  a: number,
  b: number,
) => {
  const figura = ARQ_SEMELHANCA_FIGURAS[config.figura]
  const menor: readonly number[] = figura.menor
  const maior: readonly number[] = figura.maior
  return (maior[b] ?? -1) === 2 * (menor[a] ?? -2)
}
/**
 * `pedidoCurto: true` (só o momento 1; o Arquiteto liga, revisão do Faça você de 22/12/2026): a fala
 * do começo em duas linhas no balão do tablet (a do protótipo tem três). Ausente = como antes.
 */
export const ARQ_SEMELHANCA_PEDIDO_CURTO =
  'O maior é o menor ampliado e girado. Ligue cada lado do menor ao seu par no maior.'
/** As falas do protótipo que a tela também diz. */
export const arqSemelhancaFala = {
  comeco: (config: SemelhancaBase) =>
    config.momento === 1
      ? config.pedidoCurto
        ? ARQ_SEMELHANCA_PEDIDO_CURTO
        : 'O maior é o menor ampliado e girado. Toque num lado do menor e no lado que corresponde a ele no maior.'
      : `Agora o menor tem área ${ARQ_SEMELHANCA_FIGURAS[config.figura].area}. Ligue cada lado do menor ao lado correspondente do maior.`,
  /** Tocou um lado do menor (`'menor'`) ou do maior: falta o outro. */
  escolheu: (de: 'menor' | 'maior') =>
    `Agora toque no lado correspondente do ${de === 'menor' ? 'maior' : 'menor'}.`,
  usado: 'Esse lado já tem par. Escolha outro.',
  /** O par recusado: `a` é o lado do menor e `b`, o do maior (o erro do vídeo 7). */
  errado: (a: number, b: number) => `${a} e ${b} não correspondem: ${b} não é o dobro de ${a}.`,
  ligou: (a: number, b: number) => `Isso: ${b} é o dobro de ${a}. Ligue os outros lados.`,
  ligouTodos: (config: SemelhancaBase) =>
    config.momento === 1
      ? 'Cada lado do maior é o dobro. Agora cubra o maior com cópias do menor.'
      : 'Razão 2 nos três lados. Qual é a área do maior?',
  copia: 'Agora toque num espaço tracejado do maior.',
  coberto: 'Esse espaço já está coberto.',
  longe: 'Solte a cópia dentro de um espaço tracejado do maior.',
  /** Pôs uma cópia (`meio`: a do meio, que gira) e ainda faltam outras. */
  cobriu: (meio: boolean) =>
    meio ? 'A cópia gira para caber no meio. Cubra o resto.' : 'Isso. Cubra o resto do maior.',
}

const semelhanca = defineExplorador(
  { config: semelhancaConfig, play: semelhancaPlay, solution: semelhancaSolution },
  {
    label: 'Arquiteto · Aula 15 · Mesma forma',
    guide: {
      skill:
        'Comparar figuras semelhantes: ligar os lados correspondentes e ver que, com o lado × 2, a área fica × 4',
      home: 'Desenhem um triângulo 3-4-5 e outro com os lados dobrados, 6-8-10. Liguem os lados correspondentes e cubram o maior com cópias do menor: cabem 4. A área do menor é 6; a do maior, 4 × 6 = 24.',
    },
    configIssue(config) {
      if (config.momento === 1 && !ARQ_SEMELHANCA_RETOS.includes(config.figura))
        return [['figura'], 'O momento 1 cobre o maior com cópias do triângulo retângulo.']
      if (config.momento === 2 && config.pedidoCurto)
        return [['pedidoCurto'], 'O pedido curto é do momento 1.']
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      const area = ARQ_SEMELHANCA_COPIAS * ARQ_SEMELHANCA_FIGURAS[config.figura].area
      if (solution.areaMaior !== area) return 'A área do maior é 4 vezes a do menor.'
      const certos = config.momento === 1 ? [ARQ_SEMELHANCA_COPIAS, area] : [area]
      return registroIssue(solution.registro, certos)
    },
    initialPlay: (config) => ({
      mechanic: 'aula_arq_semelhanca',
      pares: [null, null, null],
      cobertos: [false, false, false, false],
      registro: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      const ligados = play.pares.filter((b) => b !== null)
      if (!xunique(ligados)) return 'Cada lado do maior tem um par só.'
      if (play.pares.some((b, a) => b !== null && !arqSemelhancaCorresponde(config, a, b)))
        return 'Esses lados não correspondem.'
      const cobriu = play.cobertos.filter(Boolean).length
      if (config.momento === 2 && cobriu) return 'O momento 2 não cobre com cópias.'
      if (cobriu && ligados.length < 3) return 'Primeiro ligue os lados.'
      const pronto = ligados.length === 3 && (config.momento === 2 || cobriu === 4)
      if (temNumero(play.registro) && !pronto)
        return config.momento === 1 ? 'Primeiro cubra o maior.' : 'Primeiro ligue os lados.'
      return registroPlayIssue(play.registro, arqSemelhancaMaximos(config))
    },
    answered: (_config, play) =>
      play.pares.some((b) => b !== null) || play.cobertos.some(Boolean) || temNumero(play.registro),
    evaluate(config, solution, play) {
      const { area } = ARQ_SEMELHANCA_FIGURAS[config.figura]
      const ligados = play.pares.filter((b) => b !== null).length
      const cobriu = play.cobertos.filter(Boolean).length
      const summary = `Ligou ${ligados} lados, cobriu ${cobriu}; registro ${lista(play.registro)}.`
      const jogo = ((): FaiscaGameEvaluation => {
        if (ligados < 3) return xnotYet(arqSemelhancaFala.comeco(config), summary, ['etapa-1'])
        if (config.momento === 2) {
          const total = confere(solution.registro, play.registro, { extras: ['etapa-2'] })
          if (total.tipo === 'falta')
            return xnotYet(arqSemelhancaFala.ligouTodos(config), summary, ['etapa-2'])
          if (total.tipo === 'errado') return total.avaliacao
          return xok(solution.explanation, summary)
        }
        if (cobriu < ARQ_SEMELHANCA_COPIAS)
          return xnotYet(arqSemelhancaFala.ligouTodos(config), summary, ['etapa-2'])
        const fator = confere(solution.registro, play.registro, { ate: 1, extras: ['etapa-3'] })
        if (fator.tipo === 'falta')
          return xnotYet(
            'As cópias cobrem o maior todo. Registre: a área ficou vezes quanto?',
            summary,
            ['etapa-3'],
          )
        if (fator.tipo === 'errado') return fator.avaliacao
        const total = confere(solution.registro, play.registro, { desde: 1, extras: ['etapa-3'] })
        if (total.tipo === 'falta')
          return xnotYet(
            `Área × ${ARQ_SEMELHANCA_COPIAS}. Agora: ${ARQ_SEMELHANCA_COPIAS} cópias de área ${area} dão quanto?`,
            summary,
            ['etapa-3'],
          )
        if (total.tipo === 'errado') return total.avaliacao
        return xok(solution.explanation, summary)
      })()
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // Ligar o 3º par e pôr a 4ª cópia decidem; os outros pares e cópias a tela guia sozinha.
    decides: (_config, before, after) => {
      const ligados = (p: readonly (number | null)[]) => p.filter((b) => b !== null).length
      const cobriu = (c: readonly boolean[]) => c.filter(Boolean).length
      return (
        (ligados(after.pares) === 3 && ligados(before.pares) < 3) ||
        (cobriu(after.cobertos) === ARQ_SEMELHANCA_COPIAS &&
          cobriu(before.cobertos) < ARQ_SEMELHANCA_COPIAS) ||
        kDigitou(before.registro, after.registro) ||
        kEscolheuPorque(before, after)
      )
    },
  },
)

// ── A16 · Os quadrados dos lados ────────────────────────────────────────────────────────────

/**
 * Um retângulo com um `lado` e a `diagonal`: o triângulo de baixo é a metade dele, com o ângulo
 * reto marcado. Tocar a hipotenusa (a diagonal) tira a outra metade e mostra os quadrados sobre os
 * lados (diagonal², lado² e “?”). Momento 1: “676 − 100 = ☐☐☐” e “lado = ☐☐” (cada tentativa
 * mostra v × v). Momento 2 (uma etapa a menos): “outro lado = ☐☐”.
 */
const pitagorasConfig = z
  .strictObject({
    mechanic: z.literal('aula_arq_pitagoras'),
    momento,
    lado: xint(1, 98),
    diagonal: xint(2, 99),
    /** Só a tela: o pedido do lado não diz o quadrado antes de ele ser registrado. */
    semAntecipar: semAntecipar.optional(),
    card: z.never().optional(),
    ...KIT_CONFIG,
  })
  .readonly()
const pitagorasPlay = z
  .strictObject({
    mechanic: z.literal('aula_arq_pitagoras'),
    /** Tocou a hipotenusa: os quadrados aparecem. */
    hipotenusa: z.boolean(),
    /** Momento 1: o quadrado do outro lado e o lado. Momento 2: o outro lado. */
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
const pitagorasSolution = z
  .strictObject({
    mechanic: z.literal('aula_arq_pitagoras'),
    outroLado: xint(1, 98),
    registro: kregistroSolucao,
    explanation: xexplanation,
    card: z.never().optional(),
    ...KIT_SOLUCAO,
  })
  .readonly()
type PitagorasBase = Readonly<{ momento: 1 | 2; lado: number; diagonal: number }>

/** Os quadrados e o outro lado (públicos: só repetem a config; o outro lado pode não ser inteiro). */
export const arqPitagoras = (config: Readonly<{ lado: number; diagonal: number }>) => {
  const quadrado = config.diagonal ** 2 - config.lado ** 2
  return {
    hipotenusa2: config.diagonal ** 2,
    lado2: config.lado ** 2,
    quadrado,
    outro: Math.sqrt(Math.max(quadrado, 0)),
  }
}
/** Quantos algarismos cabem em cada lacuna (o lado: 2, para os erros 36, 72…). */
export const arqPitagorasMaximos = (config: PitagorasBase) =>
  config.momento === 1 ? [String(arqPitagoras(config).quadrado).length, 2] : [2]
/** As falas do protótipo que a tela também diz. */
export const arqPitagorasFala = {
  comeco: (config: PitagorasBase) =>
    config.momento === 1
      ? `Um retângulo tem lado ${config.lado} e diagonal ${config.diagonal}. Qual é o outro lado? Toque primeiro na hipotenusa.`
      : `Agora lado ${config.lado} e diagonal ${config.diagonal}. Toque na hipotenusa.`,
  cateto: 'Esse lado encosta no ângulo reto: é um cateto. A hipotenusa fica de frente para ele.',
}

const pitagoras = defineExplorador(
  { config: pitagorasConfig, play: pitagorasPlay, solution: pitagorasSolution },
  {
    label: 'Arquiteto · Aula 16 · Os quadrados dos lados',
    guide: {
      skill:
        'Usar Pitágoras para achar um lado: achar a hipotenusa (de frente para o ângulo reto) e tirar os quadrados, não os lados',
      home: 'Um retângulo tem lado 10 e diagonal 26. A diagonal é a hipotenusa: 26 × 26 = 676 e 10 × 10 = 100. O quadrado do outro lado é 676 − 100 = 576, e 24 × 24 = 576: o outro lado é 24 (e não 26 − 10 = 16).',
    },
    configIssue(config) {
      if (config.lado >= config.diagonal) return [['lado'], 'O lado é menor que a diagonal.']
      const { outro } = arqPitagoras(config)
      if (!Number.isInteger(outro) || outro > 99)
        return [['diagonal'], 'O outro lado é um número inteiro de até 2 algarismos.']
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      const { quadrado, outro } = arqPitagoras(config)
      if (solution.outroLado !== outro) return 'O outro lado é a raiz de diagonal² − lado².'
      const certos = config.momento === 1 ? [quadrado, outro] : [outro]
      return registroIssue(solution.registro, certos)
    },
    initialPlay: (config) => ({
      mechanic: 'aula_arq_pitagoras',
      hipotenusa: false,
      registro: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      if (temNumero(play.registro) && !play.hipotenusa) return 'Primeiro ache a hipotenusa.'
      return registroPlayIssue(play.registro, arqPitagorasMaximos(config))
    },
    answered: (_config, play) => play.hipotenusa || temNumero(play.registro),
    evaluate(config, solution, play) {
      const H = config.diagonal
      const { hipotenusa2, lado2, quadrado } = arqPitagoras(config)
      const summary = `${play.hipotenusa ? 'Achou a hipotenusa' : 'Sem hipotenusa'}; registro ${lista(play.registro)}.`
      // Um lado digitado: igual ou maior que a hipotenusa não pode; senão, o quadrado dele.
      const lado = (v: number) => {
        if (v >= H) return `Um cateto é menor que a hipotenusa ${H}.`
        // Com `semAntecipar`, o retorno não monta a conta do quadrado que falta (revisão do Faça você).
        if (config.momento === 2)
          return config.semAntecipar
            ? `${v} × ${v} = ${v * v}. Compare com a diferença entre os quadrados da diagonal e do lado.`
            : `${v} × ${v} = ${v * v}, mas o quadrado do outro lado é ${hipotenusa2} − ${lado2}.`
        return `${v} × ${v} = ${v * v}: ${v * v < quadrado ? 'falta para' : 'passou de'} ${quadrado}.`
      }
      const jogo = ((): FaiscaGameEvaluation => {
        if (!play.hipotenusa) return xnotYet(arqPitagorasFala.comeco(config), summary, ['etapa-1'])
        if (config.momento === 2) {
          const outro = confere(solution.registro, play.registro, {
            extras: ['etapa-2'],
            especial: lado,
          })
          if (outro.tipo === 'falta')
            return xnotYet(`A diagonal ${H} é a hipotenusa. Quanto mede o outro lado?`, summary, [
              'etapa-2',
            ])
          if (outro.tipo === 'errado') return outro.avaliacao
          return xok(solution.explanation, summary)
        }
        const q = confere(solution.registro, play.registro, { ate: 1, extras: ['etapa-2'] })
        if (q.tipo === 'falta')
          return xnotYet(
            `A diagonal é a hipotenusa. Os quadrados: ${hipotenusa2} e ${lado2}. Quanto sobra para o quadrado do outro lado?`,
            summary,
            ['etapa-2'],
          )
        if (q.tipo === 'errado') return q.avaliacao
        const outro = confere(solution.registro, play.registro, {
          desde: 1,
          extras: ['etapa-3'],
          especial: lado,
        })
        if (outro.tipo === 'falta')
          return xnotYet(
            `O quadrado do outro lado tem área ${quadrado}. Que número vezes ele mesmo dá ${quadrado}?`,
            summary,
            ['etapa-3'],
          )
        if (outro.tipo === 'errado') return outro.avaliacao
        return xok(solution.explanation, summary)
      })()
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // Tocar a hipotenusa decide; os catetos a tela recusa sozinha. O número e a revisão também.
    decides: (_config, before, after) =>
      (after.hipotenusa && !before.hipotenusa) ||
      kDigitou(before.registro, after.registro) ||
      kEscolheuPorque(before, after),
  },
)

export const Q1_MECHANICS = [
  'aula_arq_candidatos',
  'aula_arq_regras',
  'aula_arq_semelhanca',
  'aula_arq_pitagoras',
] as const
export const Q1_CONFIGS = [
  candidatosConfig,
  regrasConfig,
  semelhancaConfig,
  pitagorasConfig,
] as const
export const Q1_PLAYS = [candidatosPlay, regrasPlay, semelhancaPlay, pitagorasPlay] as const
export const Q1_SOLUTIONS = [
  candidatosSolution,
  regrasSolution,
  semelhancaSolution,
  pitagorasSolution,
] as const
export const Q1_LOGICA = {
  aula_arq_candidatos: candidatos,
  aula_arq_regras: regras,
  aula_arq_semelhanca: semelhanca,
  aula_arq_pitagoras: pitagoras,
} as const
