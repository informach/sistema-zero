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
 * Inventor · experiências NOVAS das aulas do curso de matemática (11–12 anos), grupo 3: I18
 * invariante, I27 quadrado mágico, I28 máquina (canvas de 18/12/2026). Arquivo do agente deste
 * grupo: só ele mexe aqui.
 *
 * Cada aula tem a seção "Faça você" com dois momentos (`momento: 1 | 2`), e cada momento é uma
 * configuração de uma destas mecânicas (`aula_inv_*`): o que não muda (I18, o monte de peças com
 * +2 e −2, ou os dois montes que passam 1 de b para a), o quadrado mágico (I27) e a máquina de dois
 * passos que se desfaz do fim para o começo (I28). Todas usam o kit comum (`./kit-aulas`): o plano,
 * o tema, o registro parcial pelo teclado de toque, a previsão antes de jogar e o “Por quê?” depois.
 *
 * Referência de comportamento, falas e números: os protótipos `I18-Invariante`, `I27-Magico` e
 * `I28-Maquina` (`gen-aulas-inv/i18.py`, `i27.py`, `i28.py`). Nenhum tem botão Conferir: o toque que
 * decide já confere. Quando o passo atual está certo e falta o próximo, o avaliador devolve
 * `not_yet` com a fala do próximo passo e a marca `etapa-N` (N = o passo do plano, de 1 a 3). O
 * número errado de uma lacuna devolve o porquê dele (da solução) e as marcas `lacuna` e
 * `lacuna-<i>`. As jogadas que só guiam (tirar 2 de 1, passar de b vazio, desfazer fora de ordem,
 * tocar na grade antes do registro) a tela recusa sozinha, com a fala do protótipo: nunca chegam à
 * jogada.
 *
 * A config diz quantos algarismos cabem em cada lacuna (`lacunas`); os números certos e os porquês
 * ficam só na solução (`registro`, um item por lacuna).
 */

const momento = z.union([z.literal(1), z.literal(2)])
const temNumero = (valores: readonly (number | null)[]) => valores.some((v) => v !== null)
const algarismos = (n: number) => String(n).length
const soma = (valores: readonly number[]) => valores.reduce((total, v) => total + v, 0)
const vazio = (n: number): (number | null)[] => Array.from({ length: n }, () => null)

/** Quantos algarismos cabem em cada lacuna do registro, na ordem em que o teclado as abre. */
const lacunas = (min: number, max: number) => z.array(xint(1, 3)).min(min).max(max).readonly()

/** As lacunas da config cabem os números certos (a conta é pública: a config tem os dados). */
function lacunasIssue(
  quantos: readonly number[],
  certos: readonly number[],
): [string[], string] | null {
  if (quantos.length !== certos.length) return [['lacunas'], 'Lacunas fora do registro da aula.']
  if (certos.some((certo, i) => algarismos(certo) > (quantos[i] ?? 0)))
    return [['lacunas'], 'O número certo não cabe na lacuna.']
  return null
}
/** A solução tem uma lacuna para cada lacuna da config, com os números certos da conta. */
function registroIssue(
  registro: readonly KitLacunaSolucao[],
  certos: readonly number[],
  mensagem: string,
): string | null {
  if (registro.length !== certos.length) return 'Uma lacuna da solução para cada lacuna da tela.'
  if (registro.some((lacuna, i) => lacuna.certo !== certos[i])) return mensagem
  return null
}
/** O registro da jogada cabe nas lacunas e vai na ordem (uma lacuna só depois da anterior). */
function registroPlayIssue(
  quantos: readonly number[],
  valores: readonly (number | null)[],
): string | null {
  const issue = kRegistroPlayIssue(valores, quantos.length, 3)
  if (issue) return issue
  if (valores.some((valor, i) => valor !== null && algarismos(valor) > (quantos[i] ?? 0)))
    return 'Algarismos demais numa lacuna.'
  if (valores.some((valor, i) => valor !== null && i > 0 && (valores[i - 1] ?? null) === null))
    return 'Uma lacuna de cada vez, na ordem.'
  return null
}

// ── I18 · O que não muda ─────────────────────────────────────────────────────────────────────

/** O monte do I18 vai até 19 peças (a tela recusa passar: “O monte está cheio.”). */
export const INV_MONTE_MAX = 19
const monte = xint(0, INV_MONTE_MAX)
const montes = z.union([z.tuple([monte]), z.tuple([monte, monte])]).readonly()

/**
 * O que não muda (I18). Com UM monte (`montes: [5]`), cada jogada põe 2 ou tira 2 peças (`1` / `-1`
 * na jogada); a bandeira (`alvo: [12]`) tem a outra paridade. Com DOIS montes (`montes: [3, 9]`),
 * a jogada passa 1 de b para a (`1`); o alvo (`[5, 8]`) tem outra soma. O histórico mostra cada
 * estado. Depois de `jogadas` jogadas o histórico se pinta (o nome “ímpar”, ou as somas, só aparece
 * agora) e abre o registro: um monte, “5 em pares: 2 pares e sobra ☐” e “a sobra ☐ fica”; dois
 * montes, “3 + 9 = ☐☐” e “5 + 8 = ☐☐” (com a 1ª certa, as somas do histórico aparecem). Tirar 2 de
 * 1, passar de b vazio ou jogar com o teclado aberto, a tela recusa. Com `sobraNoDesenho` (opcional,
 * desligado por padrão; só um monte, como na V23 do Visionário), o registro tem só “a sobra ☐ fica”.
 */
const invarianteConfig = z
  .strictObject({
    mechanic: z.literal('aula_inv_invariante'),
    momento,
    /** O começo: um monte (põe ou tira 2) ou dois montes, a e b (passa 1 de b para a). */
    montes,
    /** A bandeira: o estado que a criança tenta alcançar (e não dá). */
    alvo: montes,
    /** Quantas jogadas antes de o histórico se pintar e abrir o registro. */
    jogadas: xint(2, 8),
    /**
     * As lacunas do registro: quantos algarismos cabem em cada uma. Duas; uma só com
     * `sobraNoDesenho`.
     */
    lacunas: lacunas(1, 2),
    /**
     * Opcional, desligado por padrão (o Inventor e o Arquiteto não usam). Só com um monte: o desenho
     * do registro já mostra a sobra (“5 em pares: 2 pares e a sobra”, sem a 1ª lacuna) e fica só
     * “a sobra ☐ fica”, numa lacuna só (`lacunas` com um item). Depois das jogadas, o Zappy pergunta
     * direto pela sobra que fica, e o plano pula para o último passo (protótipo `V23-Argumento`).
     */
    sobraNoDesenho: z.literal(true).optional(),
    /**
     * Opcional, desligado por padrão (o Visionário liga nas aulas 22 e 23, revisão de 22/12/2026).
     * Com um monte, as falas fixas não dizem a sobra de uma lacuna ainda vazia: depois das jogadas,
     * não anunciam “todos são ímpares/pares” (o histórico pintado mostra); depois da 1ª sobra
     * certa, não repetem o número (a 2ª lacuna pede o mesmo). Dizem o que conferir. Os dois montes
     * não mudam (as falas deles não dizem a soma ainda vazia). Ausente = como antes.
     */
    semAntecipar: z.literal(true).optional(),
    ...KIT_CONFIG,
    /** As experiências das aulas não têm cartão A–E. */
    card: z.never().optional(),
  })
  .readonly()
const invariantePlay = z
  .strictObject({
    mechanic: z.literal('aula_inv_invariante'),
    /** Cada jogada, na ordem: um monte, `1` = põe 2 e `-1` = tira 2; dois montes, `1` = passa 1. */
    jogadas: z
      .array(z.union([z.literal(1), z.literal(-1)]))
      .max(8)
      .readonly(),
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
const invarianteSolution = z
  .strictObject({
    mechanic: z.literal('aula_inv_invariante'),
    registro: kregistroSolucao,
    explanation: xexplanation,
    ...KIT_SOLUCAO,
    card: z.never().optional(),
  })
  .readonly()
type InvarianteConfig = z.infer<typeof invarianteConfig>

/**
 * O histórico: o começo e o estado depois de cada jogada. Um monte: ±2. Dois montes: a + 1 e
 * b − 1. Não confere os limites (`invForaDoMonte`).
 */
export function invHistorico(
  inicio: readonly number[],
  jogadas: readonly number[],
): readonly (readonly number[])[] {
  const out: (readonly number[])[] = [inicio]
  for (const jogada of jogadas) {
    const [a = 0, b] = out[out.length - 1] ?? inicio
    out.push(b === undefined ? [a + 2 * jogada] : [a + jogada, b - jogada])
  }
  return out
}
/** Um estado do histórico tem um monte negativo ou cheio demais. */
export const invForaDoMonte = (estado: readonly number[]) =>
  estado.some((n) => n < 0 || n > INV_MONTE_MAX)
/** O estado como a tela escreve: `7` ou `(4, 8)`. */
export const invTexto = (estado: readonly number[]) =>
  estado.length === 1 ? String(estado[0]) : `(${estado.join(', ')})`
/** Os números certos do registro: a sobra duas vezes (um monte), ou as duas somas (dois). */
export function invCertos(config: Pick<InvarianteConfig, 'montes' | 'alvo'>): [number, number] {
  if (config.montes.length === 1) {
    const sobra = (config.montes[0] ?? 0) % 2
    return [sobra, sobra]
  }
  return [soma(config.montes), soma(config.alvo)]
}
/**
 * Os números certos das lacunas da config: os de `invCertos`, ou, com `sobraNoDesenho`, só a sobra
 * que fica (a 1ª já está no desenho).
 */
export function invRegistroCertos(
  config: Pick<InvarianteConfig, 'montes' | 'alvo' | 'sobraNoDesenho'>,
): number[] {
  const certos = invCertos(config)
  return config.sobraNoDesenho ? certos.slice(1) : certos
}
/** “ímpar” ou “par” (no plural: “ímpares”, “pares”). */
export const invParidade = (n: number, plural = false) =>
  n % 2 ? (plural ? 'ímpares' : 'ímpar') : plural ? 'pares' : 'par'

const invariante = defineExplorador(
  { config: invarianteConfig, play: invariantePlay, solution: invarianteSolution },
  {
    label: 'Inventor · Aula 18 · O que não muda',
    guide: {
      skill:
        'Achar o que uma jogada nunca muda (a paridade, a soma) e usar isso para provar que um alvo não pode ser alcançado',
      home: 'Comecem com 5 feijões e, a cada jogada, ponham ou tirem 2. Anotem os números. Dá para chegar a 12? O que todos os números anotados têm em comum?',
    },
    configIssue(config) {
      if (config.alvo.length !== config.montes.length)
        return [['alvo'], 'O alvo tem tantos montes quanto o começo.']
      if (config.montes.length === 1) {
        if ((config.montes[0] ?? 0) % 2 === (config.alvo[0] ?? 0) % 2)
          return [['alvo'], 'O alvo precisa ter a outra paridade: a aula mostra que não dá.']
      } else if (soma(config.montes) === soma(config.alvo))
        return [['alvo'], 'O alvo precisa ter outra soma: a aula mostra que não dá.']
      if (config.sobraNoDesenho && config.montes.length !== 1)
        return [['sobraNoDesenho'], 'Só o jogo de um monte tem a sobra no desenho.']
      return lacunasIssue(config.lacunas, invRegistroCertos(config))
    },
    solutionIssue(config, solution) {
      return (
        kitIssue(config, solution) ??
        registroIssue(
          solution.registro,
          invRegistroCertos(config),
          config.sobraNoDesenho
            ? 'O registro é a sobra que fica.'
            : config.montes.length === 1
              ? 'O registro é a sobra dos pares, duas vezes.'
              : 'O registro é a soma do começo e a do alvo.',
        )
      )
    },
    initialPlay: (config) => ({
      mechanic: 'aula_inv_invariante',
      jogadas: [],
      registro: vazio(config.lacunas.length),
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      if (play.jogadas.length > config.jogadas) return 'Jogadas demais: agora é o registro.'
      if (config.montes.length === 2 && play.jogadas.some((jogada) => jogada !== 1))
        return 'Com dois montes, a jogada passa 1 de b para a.'
      if (invHistorico(config.montes, play.jogadas).some(invForaDoMonte))
        return 'O monte não tem peças para essa jogada.'
      if (temNumero(play.registro) && play.jogadas.length < config.jogadas)
        return 'Primeiro jogue e olhe o histórico.'
      return registroPlayIssue(config.lacunas, play.registro)
    },
    answered: (_config, play) => play.jogadas.length > 0 || temNumero(play.registro),
    evaluate(config, solution, play) {
      const historico = invHistorico(config.montes, play.jogadas)
      const summary = `Histórico ${historico.map(invTexto).join(' ')}.`
      const um = config.montes.length === 1
      const [inicioA = 0, inicioB = 0] = config.montes
      const [alvoA = 0, alvoB = 0] = config.alvo
      const jogo = ((): FaiscaGameEvaluation => {
        if (play.jogadas.length < config.jogadas)
          return xnotYet(
            um
              ? `Cada jogada põe 2 ou tira 2. Jogue ${config.jogadas} vezes e olhe o histórico.`
              : `Passe 1 de b para a, ${config.jogadas} vezes, e olhe o histórico.`,
            summary,
            ['etapa-1'],
          )
        if (config.sobraNoDesenho) {
          // Só “a sobra ☐ fica”: o desenho já mostra a 1ª sobra; o plano vai ao último passo.
          const sobra = kConfereRegistro(solution.registro, play.registro, {
            extras: ['etapa-3'],
          })
          if (sobra.tipo === 'errado') return sobra.avaliacao
          if (sobra.tipo === 'falta')
            return xnotYet(
              config.semAntecipar
                ? 'Olhe o histórico e o alvo. Com +2 ou −2, que sobra fica no monte?'
                : `Todos ${invParidade(inicioA, true)}, e ${alvoA} é ${invParidade(alvoA)}! Com +2 ou −2, que sobra fica no monte?`,
              summary,
              ['etapa-3'],
            )
          return xok(solution.explanation, `${summary} Registro certo.`)
        }
        const primeira = kConfereRegistro(solution.registro, play.registro, {
          ate: 1,
          extras: ['etapa-2'],
        })
        if (primeira.tipo === 'errado') return primeira.avaliacao
        if (primeira.tipo === 'falta') {
          if (um)
            return xnotYet(
              config.semAntecipar
                ? `Olhe o histórico: o que todos os números têm em comum? Registro: ${inicioA} em pares, sobra quanto?`
                : `Olhe o histórico: todos são ${invParidade(inicioA, true)}! E ${alvoA} é ${invParidade(alvoA)}. Registro: ${inicioA} em pares, sobra quanto?`,
              summary,
              ['etapa-2'],
            )
          const passou = historico.find((estado) => estado[0] === alvoA)
          const antes = passou
            ? `O a passou por ${alvoA}, mas o b estava em ${passou[1]}, não em ${alvoB}. `
            : ''
          return xnotYet(`${antes}Some a 1ª dupla: ${inicioA} + ${inicioB}.`, summary, ['etapa-2'])
        }
        const segunda = kConfereRegistro(solution.registro, play.registro, {
          desde: 1,
          extras: ['etapa-3'],
        })
        if (segunda.tipo === 'errado') return segunda.avaliacao
        if (segunda.tipo === 'falta') {
          const [certo] = invCertos(config)
          return xnotYet(
            um
              ? config.semAntecipar
                ? 'Isso. Agora a jogada: quando põe ou tira 2, que sobra fica?'
                : `Isso: sobra ${certo}. E quando a jogada põe ou tira 2, essa sobra muda?`
              : `Isso: ${certo}. Veja o histórico: toda dupla soma ${certo}. E o alvo, ${alvoA} + ${alvoB}?`,
            summary,
            ['etapa-3'],
          )
        }
        return xok(solution.explanation, `${summary} Registro certo.`)
      })()
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // A última jogada (o histórico se pinta), cada número do teclado e o porquê decidem. As
    // jogadas do meio só guiam: a tela diz quanto ficou.
    decides: (config, before, after) =>
      (after.jogadas.length === config.jogadas && before.jogadas.length < config.jogadas) ||
      kDigitou(before.registro, after.registro) ||
      kEscolheuPorque(before, after),
  },
)

// ── I27 · O quadrado mágico ──────────────────────────────────────────────────────────────────

/** As 8 somas do quadrado: 3 linhas, 3 colunas e 2 diagonais (casas 0–8, linha a linha). */
export const MAGICO_LINHAS: readonly (readonly [number, number, number])[] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
]
/** O nome de cada soma, para a fala (“Essa linha passou de 15.”). */
export const MAGICO_NOMES = [
  'linha',
  'linha',
  'linha',
  'coluna',
  'coluna',
  'coluna',
  'diagonal',
  'diagonal',
] as const
const magicoNumero = xint(0, 99)

/**
 * O quadrado mágico (I27): a grade 3 × 3 com os números de `primeiro` a `primeiro + 8`, uma vez
 * cada. Algumas casas já vêm com número (`grade`); as outras recebem as `pecas` (arrastar, ou tocar
 * na peça e depois na casa). Antes da grade, o registro: com 2 lacunas, “1 + 2 + … + 9 = ☐☐” e
 * “45 ÷ 3 = ☐☐”; com 1, só a soma da linha. Os totais de cada linha, coluna e diagonal aparecem
 * depois do registro e ficam verdes ao dar a soma. Cada peça posta confere: a que faz uma soma
 * passar, a que fecha uma soma com menos, ou a que não é a da solução volta (`volta-<casa>`; a casa
 * treme com `casa-<casa>` e o total da soma que estourou fica vermelho com `linha-<i>`).
 */
const magicoConfig = z
  .strictObject({
    mechanic: z.literal('aula_inv_magico'),
    momento,
    /** Os números vão de `primeiro` a `primeiro + 8`. */
    primeiro: xint(0, 90),
    /** As 9 casas, linha a linha: o número que já vem, ou `null` (casa vazia). */
    grade: z.array(magicoNumero.nullable()).length(9).readonly(),
    /** As peças soltas, na ordem da bandeja (as que faltam na grade). */
    pecas: z.array(magicoNumero).min(1).max(8).refine(xunique).readonly(),
    /** 2 lacunas: a soma de todos e a de cada linha; 1: só a de cada linha. */
    lacunas: lacunas(1, 2),
    ...KIT_CONFIG,
    /** As experiências das aulas não têm cartão A–E. */
    card: z.never().optional(),
  })
  .readonly()
const magicoPlay = z
  .strictObject({
    mechanic: z.literal('aula_inv_magico'),
    /** A peça (índice em `pecas`) posta em cada casa vazia, ou `null`. */
    casas: z.array(xint(0, 7).nullable()).length(9).readonly(),
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
const magicoSolution = z
  .strictObject({
    mechanic: z.literal('aula_inv_magico'),
    /** O quadrado completo, linha a linha. */
    grade: z.array(magicoNumero).length(9).readonly(),
    registro: kregistroSolucao,
    explanation: xexplanation,
    ...KIT_SOLUCAO,
    card: z.never().optional(),
  })
  .readonly()
type MagicoConfig = z.infer<typeof magicoConfig>

/** A soma de todos os números e a de cada linha. */
export function magicoSomas(config: Pick<MagicoConfig, 'primeiro'>) {
  const total = 9 * config.primeiro + 36
  return { total, linha: total / 3 }
}
const magicoCertos = (config: MagicoConfig) => {
  const { total, linha } = magicoSomas(config)
  return config.lacunas.length === 2 ? [total, linha] : [linha]
}
/** Os números da grade: os que já vêm e as peças postas (`casas`, índices em `pecas`). */
export function magicoValores(
  config: Pick<MagicoConfig, 'grade' | 'pecas'>,
  casas: readonly (number | null)[],
): (number | null)[] {
  return config.grade.map((dado, k) => {
    if (dado !== null) return dado
    const peca = casas[k]
    return peca == null ? null : (config.pecas[peca] ?? null)
  })
}
/** A soma de uma linha (as casas vazias contam zero). */
export const magicoSoma = (valores: readonly (number | null)[], linha: number) =>
  (MAGICO_LINHAS[linha] ?? []).reduce((total, k) => total + (valores[k] ?? 0), 0)
/** Todas as casas da linha têm número. */
export const magicoCheia = (valores: readonly (number | null)[], linha: number) =>
  (MAGICO_LINHAS[linha] ?? []).every((k) => valores[k] !== null)

/**
 * Por que a peça da casa `k` volta: a primeira soma que passou, a que fechou com menos, ou nenhuma
 * das duas (a peça só não é a da solução). Devolve a fala e a soma marcada (ou `null`).
 */
export function magicoRecusa(
  valores: readonly (number | null)[],
  k: number,
  alvo: number,
): Readonly<{ fala: string; linha: number | null }> {
  const indices = MAGICO_LINHAS.flatMap((casas, linha) => (casas.includes(k) ? [linha] : []))
  const passa = indices.find((linha) => magicoSoma(valores, linha) > alvo)
  if (passa !== undefined)
    return { fala: `Essa ${MAGICO_NOMES[passa]} passou de ${alvo}.`, linha: passa }
  const falta = indices.find(
    (linha) => magicoCheia(valores, linha) && magicoSoma(valores, linha) < alvo,
  )
  if (falta !== undefined)
    return {
      fala: `Essa ${MAGICO_NOMES[falta]} ficou com ${magicoSoma(valores, falta)}, menos que ${alvo}.`,
      linha: falta,
    }
  return {
    fala: 'Ainda não dá para conferir. Comece por uma linha com uma casa só vazia.',
    linha: null,
  }
}
const ordenados = (valores: readonly number[]) => [...valores].sort((a, b) => a - b).join()

const magico = defineExplorador(
  { config: magicoConfig, play: magicoPlay, solution: magicoSolution },
  {
    label: 'Inventor · Aula 27 · O quadrado mágico',
    guide: {
      skill:
        'Achar a soma de cada linha do quadrado mágico somando todos e repartindo em 3, e completar a grade sem tentar às cegas',
      home: 'Somem de 1 a 9 (dá 45) e repartam em 3 linhas: cada linha soma 15. Desenhem a grade 3 × 3 e completem: 2 _ 6 / _ 5 _ / 4 _ 8.',
    },
    configIssue(config) {
      const numeros = Array.from({ length: 9 }, (_, i) => config.primeiro + i)
      const dados = config.grade.filter((v): v is number => v !== null)
      if (ordenados([...dados, ...config.pecas]) !== ordenados(numeros))
        return [
          ['pecas'],
          'A grade e as peças usam cada número de primeiro a primeiro + 8 uma vez.',
        ]
      return lacunasIssue(config.lacunas, magicoCertos(config))
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      if (config.grade.some((dado, k) => dado !== null && dado !== solution.grade[k]))
        return 'A solução mantém os números que já vêm na grade.'
      const vazias = solution.grade.filter((_, k) => config.grade[k] === null)
      if (ordenados(vazias) !== ordenados(config.pecas))
        return 'A solução usa as peças nas casas vazias.'
      const { linha } = magicoSomas(config)
      if (MAGICO_LINHAS.some((_, i) => magicoSoma(solution.grade, i) !== linha))
        return 'Na solução, toda linha, coluna e diagonal tem a mesma soma.'
      return registroIssue(
        solution.registro,
        magicoCertos(config),
        'O registro é a soma de todos e a de cada linha.',
      )
    },
    initialPlay: (config) => ({
      mechanic: 'aula_inv_magico',
      casas: vazio(9),
      registro: vazio(config.lacunas.length),
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      const postas = play.casas.filter((peca): peca is number => peca !== null)
      if (!xunique(postas)) return 'Uma peça está em duas casas.'
      if (postas.some((peca) => peca >= config.pecas.length)) return 'Peça desconhecida.'
      if (play.casas.some((peca, k) => peca !== null && config.grade[k] !== null))
        return 'Essa casa já está cheia.'
      if (postas.length && play.registro.some((valor) => valor === null))
        return 'Primeiro ache a soma de cada linha.'
      return registroPlayIssue(config.lacunas, play.registro)
    },
    answered: (_config, play) =>
      play.casas.some((peca) => peca !== null) || temNumero(play.registro),
    evaluate(config, solution, play) {
      const { total, linha: alvo } = magicoSomas(config)
      const valores = magicoValores(config, play.casas)
      const summary = `Grade ${valores.map((v) => v ?? '_').join(' ')}.`
      const duas = config.lacunas.length === 2
      const ultima = config.lacunas.length - 1
      const etapaLinha = `etapa-${ultima + 1}`
      const etapaGrade = `etapa-${ultima + 2}`
      const jogo = ((): FaiscaGameEvaluation => {
        if (duas) {
          const somaTodos = kConfereRegistro(solution.registro, play.registro, {
            ate: 1,
            extras: ['etapa-1'],
          })
          if (somaTodos.tipo === 'errado') return somaTodos.avaliacao
          if (somaTodos.tipo === 'falta')
            return xnotYet(
              `Qual é a soma de cada linha? Siga o plano: primeiro some todos, de ${config.primeiro} a ${config.primeiro + 8}.`,
              summary,
              ['etapa-1'],
            )
        }
        const daLinha = kConfereRegistro(solution.registro, play.registro, {
          desde: ultima,
          extras: [etapaLinha],
        })
        if (daLinha.tipo === 'errado') return daLinha.avaliacao
        if (daLinha.tipo === 'falta')
          return xnotYet(
            duas
              ? `Isso: ${total}. As 3 linhas usam todos os números. Quanto fica em cada uma?`
              : `Agora os números vão de ${config.primeiro} a ${config.primeiro + 8}. Quanto soma cada linha? Use o teclado.`,
            summary,
            [etapaLinha],
          )
        // A grade: a primeira peça que não é a da solução volta, com o porquê no material.
        const errada = valores.findIndex(
          (valor, k) => config.grade[k] === null && valor !== null && valor !== solution.grade[k],
        )
        if (errada >= 0) {
          const recusa = magicoRecusa(valores, errada, alvo)
          return xnotYet(recusa.fala, summary, [
            `volta-${errada}`,
            `casa-${errada}`,
            ...(recusa.linha === null ? [] : [`linha-${recusa.linha}`]),
            etapaGrade,
          ])
        }
        if (valores.every((valor) => valor !== null))
          return xok(solution.explanation, `${summary} Todas somam ${alvo}.`)
        const postas = play.casas.some((peca) => peca !== null)
        return xnotYet(
          postas
            ? 'Isso! Confira os totais. Qual é a próxima?'
            : duas
              ? `Isso: cada linha soma ${alvo}. Complete a grade: toque numa peça e depois numa casa.`
              : `Isso: ${alvo}. Complete a grade: comece por uma linha com uma casa só vazia.`,
          summary,
          [etapaGrade],
        )
      })()
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // Cada peça posta confere (a errada volta), cada número do teclado e o porquê também.
    decides: (_config, before, after) =>
      after.casas.some((peca, k) => peca !== null && peca !== before.casas[k]) ||
      kDigitou(before.registro, after.registro) ||
      kEscolheuPorque(before, after),
  },
)

// ── I28 · A máquina ──────────────────────────────────────────────────────────────────────────

/** Um passo da máquina: a operação e o número (“× 2”, “+ 5”). */
const passoMaquina = z
  .strictObject({
    op: z.enum(['mais', 'menos', 'vezes', 'dividido']),
    n: xint(1, 99),
  })
  .readonly()
export type MaquinaPasso = z.infer<typeof passoMaquina>

/**
 * A máquina (I28): duas caixas em fila (`passos`, o 1º e o 2º), a entrada “?” e a `saida`. Os
 * botões “desfazer + 5 (− 5)” e “desfazer × 2 (÷ 2)”; desfazer o 1º passo antes do último, a tela
 * recusa (“Desfaça do fim para o começo”). A tabela de estados embaixo (entrada · depois do 1º
 * passo · saída). Registro: com 3 lacunas, cada desfeito abre a sua conta (“17 − 5 = ☐☐”,
 * “12 ÷ 2 = ☐”) e depois conferir para a frente (“6 × 2 + 5 = ☐☐”); com 1, os dois desfeitos
 * abrem só “entrada = ☐☐” (o meio fica de cabeça).
 */
const maquinaConfig = z
  .strictObject({
    mechanic: z.literal('aula_inv_maquina'),
    momento,
    /** O 1º e o 2º passo da máquina, na ordem em que ela roda. */
    passos: z.tuple([passoMaquina, passoMaquina]).readonly(),
    saida: xint(0, 999),
    /** 3 lacunas: o meio, a entrada e conferir; 1: só a entrada. */
    lacunas: z
      .union([z.tuple([xint(1, 3)]), z.tuple([xint(1, 3), xint(1, 3), xint(1, 3)])])
      .readonly(),
    ...KIT_CONFIG,
    /** As experiências das aulas não têm cartão A–E. */
    card: z.never().optional(),
  })
  .readonly()
const maquinaPlay = z
  .strictObject({
    mechanic: z.literal('aula_inv_maquina'),
    /** Os passos desfeitos (0 = o 1º, 1 = o 2º), na ordem em que foram desfeitos. */
    desfeitos: z.array(xint(0, 1)).max(2).refine(xunique).readonly(),
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
const maquinaSolution = z
  .strictObject({
    mechanic: z.literal('aula_inv_maquina'),
    registro: kregistroSolucao,
    explanation: xexplanation,
    ...KIT_SOLUCAO,
    card: z.never().optional(),
  })
  .readonly()
type MaquinaConfig = z.infer<typeof maquinaConfig>

const SIMBOLO = { mais: '+', menos: '−', vezes: '×', dividido: '÷' } as const
const INVERSA = { mais: 'menos', menos: 'mais', vezes: 'dividido', dividido: 'vezes' } as const
/** O passo como a máquina mostra: “× 2”. */
export const maqTexto = (passo: MaquinaPasso) => `${SIMBOLO[passo.op]} ${passo.n}`
/** O passo que desfaz: “÷ 2”. */
export const maqInversa = (passo: MaquinaPasso): MaquinaPasso => ({
  op: INVERSA[passo.op],
  n: passo.n,
})
/** Roda um passo (`null` se a divisão não é exata ou o número fica negativo). */
export function maqRoda(x: number, passo: MaquinaPasso): number | null {
  const y =
    passo.op === 'mais'
      ? x + passo.n
      : passo.op === 'menos'
        ? x - passo.n
        : passo.op === 'vezes'
          ? x * passo.n
          : x / passo.n
  return Number.isInteger(y) && y >= 0 ? y : null
}
/** Os estados da máquina, desfeita do fim para o começo: a entrada, o meio e a saída. */
export function maqEstados(config: Pick<MaquinaConfig, 'passos' | 'saida'>) {
  const [primeiro, segundo] = config.passos
  const meio = maqRoda(config.saida, maqInversa(segundo))
  const entrada = meio === null ? null : maqRoda(meio, maqInversa(primeiro))
  return { entrada, meio, saida: config.saida }
}
/** A máquina rodada para a frente, como conta: “6 × 2 + 5” ou “(8 + 3) × 3”. */
export function maqConta(config: Pick<MaquinaConfig, 'passos'>, entrada: number | string) {
  const [primeiro, segundo] = config.passos
  const aditivo = (passo: MaquinaPasso) => passo.op === 'mais' || passo.op === 'menos'
  const comeco = `${entrada} ${maqTexto(primeiro)}`
  return aditivo(primeiro) && !aditivo(segundo)
    ? `(${comeco}) ${maqTexto(segundo)}`
    : `${comeco} ${maqTexto(segundo)}`
}
/** Como se desfaz o passo, para a fala: “tirar 5”, “dividir por 2”. */
const desfazerFala = (passo: MaquinaPasso) =>
  passo.op === 'mais'
    ? `tirar ${passo.n}`
    : passo.op === 'menos'
      ? `somar ${passo.n}`
      : passo.op === 'vezes'
        ? `dividir por ${passo.n}`
        : `multiplicar por ${passo.n}`
const maqCertos = (config: MaquinaConfig) => {
  const { entrada, meio, saida } = maqEstados(config)
  return config.lacunas.length === 3 ? [meio ?? 0, entrada ?? 0, saida] : [entrada ?? 0]
}

const maquina = defineExplorador(
  { config: maquinaConfig, play: maquinaPlay, solution: maquinaSolution },
  {
    label: 'Inventor · Aula 28 · A máquina',
    guide: {
      skill:
        'Desfazer um procedimento na ordem inversa (do último passo para o primeiro) e conferir rodando para a frente',
      home: 'Pensem num número, dobrem e somem 5. Deu 17? Desfaçam do fim: 17 − 5 = 12, 12 ÷ 2 = 6. Confiram: 6 × 2 + 5 = 17.',
    },
    configIssue(config) {
      const { entrada, meio } = maqEstados(config)
      if (meio === null || entrada === null)
        return [['saida'], 'A máquina desfeita dá um número inteiro em cada passo.']
      if (config.passos.some((passo) => passo.op !== 'mais' && passo.op !== 'menos' && passo.n < 2))
        return [['passos'], 'Multiplicar ou dividir por 1 não muda nada.']
      return lacunasIssue(config.lacunas, maqCertos(config))
    },
    solutionIssue(config, solution) {
      return (
        kitIssue(config, solution) ??
        registroIssue(
          solution.registro,
          maqCertos(config),
          'O registro desfaz a máquina do fim para o começo.',
        )
      )
    },
    initialPlay: (config) => ({
      mechanic: 'aula_inv_maquina',
      desfeitos: [],
      registro: vazio(config.lacunas.length),
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      if (play.desfeitos.length && play.desfeitos[0] !== 1) return 'Desfaça do fim para o começo.'
      const registro = registroPlayIssue(config.lacunas, play.registro)
      if (registro) return registro
      const [meio = null, entrada = null] = play.registro
      if (config.lacunas.length === 3) {
        if (meio !== null && !play.desfeitos.length) return 'Primeiro desfaça o último passo.'
        if (play.desfeitos.length === 2 && meio === null) return 'Primeiro a conta do último passo.'
        if (entrada !== null && play.desfeitos.length < 2) return 'Primeiro desfaça o 1º passo.'
      } else if (meio !== null && play.desfeitos.length < 2)
        return 'Primeiro desfaça os dois passos.'
      return null
    },
    answered: (_config, play) => play.desfeitos.length > 0 || temNumero(play.registro),
    evaluate(config, solution, play) {
      const [primeiro, segundo] = config.passos
      const { entrada, meio } = maqEstados(config)
      const summary = `Desfeitos ${play.desfeitos.map((k) => k + 1).join(' ') || 'nenhum'}.`
      const desfez = (k: number) => play.desfeitos.includes(k)
      const conta = (de: number, passo: MaquinaPasso) =>
        `Desfazer o ${maqTexto(passo)} é ${desfazerFala(passo)}. Quanto é ${de} ${maqTexto(maqInversa(passo))}?`
      const jogo = ((): FaiscaGameEvaluation => {
        if (!desfez(1))
          return xnotYet(`Saiu ${config.saida}. Qual era a entrada? Desfaça um passo.`, summary, [
            'etapa-1',
          ])
        if (config.lacunas.length === 1) {
          if (!desfez(0))
            return xnotYet(
              `O ${maqTexto(segundo)} foi desfeito. Guarde o resultado de cabeça e desfaça o ${maqTexto(primeiro)}.`,
              summary,
              ['etapa-2'],
            )
          const ent = kConfereRegistro(solution.registro, play.registro, { extras: ['etapa-3'] })
          if (ent.tipo === 'errado') return ent.avaliacao
          if (ent.tipo === 'falta')
            return xnotYet(
              'Os dois passos foram desfeitos. Qual era a entrada? Faça as contas e digite.',
              summary,
              ['etapa-3'],
            )
          return xok(solution.explanation, `${summary} Entrada ${entrada}.`)
        }
        const doMeio = kConfereRegistro(solution.registro, play.registro, {
          ate: 1,
          extras: ['etapa-1'],
        })
        if (doMeio.tipo === 'errado') return doMeio.avaliacao
        if (doMeio.tipo === 'falta')
          return xnotYet(conta(config.saida, segundo), summary, ['etapa-1'])
        if (!desfez(0))
          return xnotYet(
            `Isso: antes do ${maqTexto(segundo)} era ${meio}. Agora desfaça o ${maqTexto(primeiro)}.`,
            summary,
            ['etapa-2'],
          )
        const daEntrada = kConfereRegistro(solution.registro, play.registro, {
          desde: 1,
          ate: 2,
          extras: ['etapa-2'],
        })
        if (daEntrada.tipo === 'errado') return daEntrada.avaliacao
        if (daEntrada.tipo === 'falta')
          return xnotYet(conta(meio ?? 0, primeiro), summary, ['etapa-2'])
        const conferir = kConfereRegistro(solution.registro, play.registro, {
          desde: 2,
          extras: ['etapa-3'],
        })
        if (conferir.tipo === 'errado') return conferir.avaliacao
        if (conferir.tipo === 'falta')
          return xnotYet(
            `A entrada é ${entrada}? Confira: rode a máquina para a frente. ${maqConta(config, entrada ?? 0)} é quanto?`,
            summary,
            ['etapa-3'],
          )
        return xok(solution.explanation, `${summary} Entrada ${entrada}, conferida.`)
      })()
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // Cada passo desfeito (a fala da conta), cada número do teclado e o porquê decidem.
    decides: (_config, before, after) =>
      after.desfeitos.length !== before.desfeitos.length ||
      kDigitou(before.registro, after.registro) ||
      kEscolheuPorque(before, after),
  },
)

export const N3_MECHANICS = ['aula_inv_invariante', 'aula_inv_magico', 'aula_inv_maquina'] as const
export const N3_CONFIGS = [invarianteConfig, magicoConfig, maquinaConfig] as const
export const N3_PLAYS = [invariantePlay, magicoPlay, maquinaPlay] as const
export const N3_SOLUTIONS = [invarianteSolution, magicoSolution, maquinaSolution] as const
export const N3_LOGICA = {
  aula_inv_invariante: invariante,
  aula_inv_magico: magico,
  aula_inv_maquina: maquina,
} as const
