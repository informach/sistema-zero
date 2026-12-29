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
 * Visionário · experiência NOVA das aulas do curso de matemática (15–17 anos), grupo 4: V20 a
 * tabela das moedas (canvas de 18/12/2026). Arquivo do agente deste grupo: só ele mexe aqui.
 *
 * Parte do brinquedo do Construtor C09 / Arquiteto A04 (`aula_con_tabela`, em `./k2`), copiado e
 * adaptado sem mexer nele: o Construtor e o Arquiteto não mudam. O que o Visionário pede a mais:
 * moedas e dados no lugar de símbolos e molduras, a tabela 6 × 6 dos dois dados com as somas, e o
 * passo de marcar as casas de uma soma antes do registro “1/☐”.
 * - `objeto: 'moedas'` (momento 1, como no vídeo): a tabela 2 × 2 (1ª moeda × 2ª moeda). Tocar
 *   numa face da 1ª preenche a linha; coroa-coroa entra com o X “sem cara”. Registro “2 × 2 = ☐”
 *   (todos os casos) e “4 − 1 = ☐” (os que têm cara): a chance de ao menos uma cara é 3/4.
 * - `objeto: 'dados'` (momento 2, outro caso): a tabela 6 × 6 dos dois dados; tocar num número do
 *   1º dado preenche a linha com as somas. Sem o registro do total: depois marca as casas com a
 *   `soma` (uma soma diferente a tela recusa, com a conta) e digita o b de “1/☐”.
 * - `eventos` (opcional, só nas moedas; o Realizador 45, revisão de 22/12/2026): dois acontecimentos
 *   do dia a dia com duas saídas de mesma chance (“1º cliente”, “2º cliente”; “Pix”, “cartão”) no
 *   lugar das moedas. A conta é a mesma (4 casos, 3 com a 1ª saída); mudam os nomes nas falas e na
 *   tela. Ausente, tudo como antes.
 * Usa o kit comum (`./kit-aulas`): o plano, o tema, o registro parcial pelo teclado de toque e o
 * passo do Visionário (a previsão antes; depois do acerto, a fronteira).
 *
 * Referência de comportamento, falas e números: o protótipo `V20-Moeda` (`gen-aulas-vis/v20.py`).
 * Não há botão Conferir: o número no teclado decide. Encher a tabela e marcar as casas da soma a
 * tela guia sozinha (a conta é pública: a tabela mostra tudo), com as falas do protótipo (as de
 * `visTabelaFala`, as mesmas do servidor). Quando o passo atual está certo e falta o próximo, o
 * avaliador devolve `not_yet` com a fala do próximo passo e a marca `etapa-N` (N = o passo do
 * plano). O número errado de uma lacuna devolve o porquê dele (da solução), as marcas `lacuna` e
 * `lacuna-<i>` e o que acende no material (`realce`): `contas-todas` (as casas de cada linha),
 * `contas` (as casas com cara de cada linha), `sem-cara` (o X pisca) e `soma` (as casas marcadas
 * piscam).
 */

const momento = z.union([z.literal(1), z.literal(2)])

/** Moedas (a tabela 2 × 2) ou dados (a tabela 6 × 6 das somas). */
export const VIS_TABELA_OBJETOS = ['moedas', 'dados'] as const
export type VisTabelaObjeto = (typeof VIS_TABELA_OBJETOS)[number]
/** As faces da moeda, na ordem das linhas e das colunas. */
export const VIS_TABELA_FACES = ['cara', 'coroa'] as const
/** O que acende no material quando uma lacuna recebe um número errado. */
export const VIS_TABELA_REALCES = ['contas-todas', 'contas', 'sem-cara', 'soma'] as const

/**
 * O que acende no material quando a lacuna `lacuna` recebe `valor` (sem `valor`: qualquer número
 * que não é um dos erros previstos da lacuna).
 */
const realce = z
  .array(
    z
      .strictObject({
        lacuna: xint(0, 1),
        valor: xint(0, 99).optional(),
        marca: z.enum(VIS_TABELA_REALCES),
      })
      .readonly(),
  )
  .max(12)
  .readonly()
type Realce = z.infer<typeof realce>

const rotulo = z.string().trim().min(1).max(14)
/**
 * Opcional, só nas moedas (o Realizador 45, revisão de 22/12/2026; ausente = as moedas de sempre):
 * dois acontecimentos do dia a dia, cada um com duas saídas de mesma chance, no lugar das duas
 * moedas. `nomes`: quem dá cada resultado, no masculino (“1º cliente”, “2º cliente”); `faces`: as
 * duas saídas (“Pix”, “cartão”). A primeira face é a procurada (“ao menos um Pix”, no lugar da cara)
 * e a casa da segunda com a segunda (no lugar de coroa-coroa) fica de fora da conta.
 */
const eventos = z
  .strictObject({
    nomes: z.tuple([rotulo, rotulo]).readonly(),
    faces: z.tuple([rotulo, rotulo]).readonly(),
  })
  .readonly()
  .refine((e) => e.faces[0] !== e.faces[1] && e.nomes[0] !== e.nomes[1], {
    message: 'Duas faces e dois nomes diferentes.',
  })
type Eventos = z.infer<typeof eventos>

const tabelaConfig = z
  .strictObject({
    mechanic: z.literal('aula_vis_tabela_casos'),
    momento,
    objeto: z.enum(VIS_TABELA_OBJETOS),
    /** Dados: a soma cujas casas se marcam (a chance fica 1 em um número inteiro). */
    soma: xint(2, 12).optional(),
    /** Moedas: os acontecimentos do dia a dia no lugar das moedas (veja `eventos`). */
    eventos: eventos.optional(),
    card: z.never().optional(),
    ...KIT_CONFIG,
  })
  .readonly()
const casa = xint(0, 35)
const tabelaPlay = z
  .strictObject({
    mechanic: z.literal('aula_vis_tabela_casos'),
    /** As casas preenchidas, na ordem (`linha × lado + coluna`). */
    casas: z.array(casa).max(36).refine(xunique).readonly(),
    /** Dados: as casas da soma marcadas, na ordem. */
    marcadas: z.array(casa).max(6).refine(xunique).readonly(),
    /** Moedas: todos os casos e os que têm cara. Dados: o b de “1/b”. */
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
const tabelaSolution = z
  .strictObject({
    mechanic: z.literal('aula_vis_tabela_casos'),
    registro: kregistroSolucao,
    realce: realce.optional(),
    explanation: xexplanation,
    card: z.never().optional(),
    ...KIT_SOLUCAO,
  })
  .readonly()
type TabelaBase = Readonly<{ objeto: VisTabelaObjeto; soma?: number; eventos?: Eventos }>

/** As duas saídas de cada moeda: as faces, ou as do dia a dia (`eventos`). */
export const visTabelaFaces = (config: Readonly<{ eventos?: Eventos }>): readonly string[] =>
  config.eventos?.faces ?? VIS_TABELA_FACES
/** Quem dá cada resultado: a 1ª e a 2ª moeda, ou os nomes do dia a dia (`eventos`). */
export const visTabelaNomes = (config: Readonly<{ eventos?: Eventos }>): readonly string[] =>
  config.eventos?.nomes ?? ['1ª moeda', '2ª moeda']

/** As casas de cada lado da tabela: 2 faces ou 6 números. */
export const visTabelaLado = (config: Readonly<{ objeto: VisTabelaObjeto }>) =>
  config.objeto === 'moedas' ? 2 : 6
/** Todas as casas da tabela. */
export const visTabelaTotal = (config: Readonly<{ objeto: VisTabelaObjeto }>) =>
  visTabelaLado(config) ** 2
/** A casa da tabela na jogada (`linha × lado + coluna`). */
export const visTabelaCasa = (
  config: Readonly<{ objeto: VisTabelaObjeto }>,
  linha: number,
  coluna: number,
) => linha * visTabelaLado(config) + coluna
/** Moedas: a casa coroa-coroa, a única sem cara. */
export const visTabelaSemCara = (
  config: Readonly<{ objeto: VisTabelaObjeto }>,
  linha: number,
  coluna: number,
) => config.objeto === 'moedas' && linha === 1 && coluna === 1
/** Dados: a soma da casa (os números dos dois dados). */
export const visTabelaSomaDe = (linha: number, coluna: number) => linha + coluna + 2
/** Dados: as casas com a soma da config. */
export function visTabelaDaSoma(config: TabelaBase): number[] {
  if (config.objeto !== 'dados' || config.soma === undefined) return []
  const out: number[] = []
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 6; j++)
      if (visTabelaSomaDe(i, j) === config.soma) out.push(visTabelaCasa(config, i, j))
  return out
}
/** Os números certos do registro (públicos: a tabela mostra tudo). Moedas: 4 e 3. Dados: 36 ÷ 6. */
export function visTabelaCertos(config: TabelaBase): number[] {
  const total = visTabelaTotal(config)
  if (config.objeto === 'moedas') return [total, total - 1]
  const n = visTabelaDaSoma(config).length
  return [n ? total / n : 0]
}
/** Quantos algarismos cabem em cada lacuna (o protótipo: 1 e 1; dados, 2, para o erro 11 ou 36). */
export const visTabelaMaximos = (config: Readonly<{ objeto: VisTabelaObjeto }>) =>
  config.objeto === 'moedas' ? [1, 1] : [2]
/** O nome do par, como o Zappy diz: “cara-coroa” ou “2 + 3 = 5”. */
export const visTabelaNome = (
  config: Readonly<{ objeto: VisTabelaObjeto; eventos?: Eventos }>,
  linha: number,
  coluna: number,
) =>
  config.objeto !== 'moedas'
    ? `${linha + 1} + ${coluna + 1} = ${visTabelaSomaDe(linha, coluna)}`
    : config.eventos
      ? `${config.eventos.faces[linha] ?? ''} e ${config.eventos.faces[coluna] ?? ''}`
      : `${VIS_TABELA_FACES[linha] ?? ''}-${VIS_TABELA_FACES[coluna] ?? ''}`

const SEM_CARA = 'Coroa-coroa: nenhuma cara. É um caso possível, mas fica sem cara.'
/** A casa fora da conta: coroa-coroa, ou a da 2ª face com a 2ª face (`eventos`). */
const semAlvo = (config: TabelaBase) =>
  config.eventos
    ? `${config.eventos.faces[1]} e ${config.eventos.faces[1]}: nenhum ${config.eventos.faces[0]}. É um caso possível, mas fica fora da conta.`
    : SEM_CARA
/** As falas do protótipo que a tela também diz. */
export const visTabelaFala = {
  comeco: (config: TabelaBase) =>
    config.objeto !== 'moedas'
      ? 'Agora dois dados. Toque num número do 1º dado: a linha ganha as somas.'
      : config.eventos
        ? `Toque num resultado do ${config.eventos.nomes[0]}: a linha ganha os do ${config.eventos.nomes[1]}.`
        : 'Duas moedas. Toque numa face da 1ª moeda para testar as faces da 2ª.',
  /** Uma casa só entrou (a tabela ainda não está cheia). */
  casa: (config: TabelaBase, linha: number, coluna: number) =>
    visTabelaSemCara(config, linha, coluna)
      ? semAlvo(config)
      : `${visTabelaNome(config, linha, coluna)}.`,
  /** A linha `linha` entrou inteira (`faltam`: as casas vazias que sobram, nos dados). */
  linha: (config: TabelaBase, linha: number, faltam: number) =>
    config.objeto !== 'moedas'
      ? `O 1º dado deu ${linha + 1}: somas de ${linha + 2} a ${linha + 7}. Faltam ${faltam} casas.`
      : config.eventos
        ? `Com ${config.eventos.faces[linha] ?? ''} no ${config.eventos.nomes[0]}, o ${config.eventos.nomes[1]} pode ter ${config.eventos.faces[0]} ou ${config.eventos.faces[1]}. Agora a outra linha.`
        : `A 1ª deu ${VIS_TABELA_FACES[linha] ?? ''}: a 2ª pode dar cara ou coroa. Agora a outra face.`,
  semCara: SEM_CARA,
  /** A casa fora da conta entrou: a de sempre (`semCara`), ou a dos `eventos`. */
  semAlvo,
  repetida: 'Esse par já está na tabela.',
  linhaCheia: 'Essa linha já está completa.',
  /** A tabela ficou cheia. */
  pronta: (config: TabelaBase) =>
    config.objeto !== 'moedas'
      ? `Tabela pronta. Agora toque nas casas com soma ${config.soma ?? 7}.`
      : config.eventos
        ? `Tabela pronta. Registro: quantos casos há ao todo, com ${config.eventos.faces[1]} e ${config.eventos.faces[1]}?`
        : 'Tabela pronta. Registro: quantos casos há ao todo, com coroa-coroa?',
  /** Tocou a linha de um dado na hora de marcar. */
  marcar: (config: TabelaBase) => `Agora toque nas casas com soma ${config.soma ?? 7}.`,
  /** Tocou uma casa com outra soma na hora de marcar. */
  outraSoma: (config: TabelaBase, linha: number, coluna: number) =>
    `${linha + 1} + ${coluna + 1} = ${visTabelaSomaDe(linha, coluna)}, e não ${config.soma ?? 7}.`,
  jaMarcada: 'Essa casa já está marcada.',
  /** Marcou mais uma casa da soma (`n` marcadas). */
  marcou: (config: TabelaBase, linha: number, coluna: number, n: number) =>
    `${linha + 1} + ${coluna + 1} = ${config.soma ?? 7}. ${n === 1 ? 'Achou 1.' : `Já são ${n}.`}`,
  /** Todas as casas da soma marcadas: abre “1/☐”. */
  marcadas: (config: TabelaBase) =>
    `${visTabelaDaSoma(config).length} casas com soma ${config.soma ?? 7}, entre ${visTabelaTotal(config)}. A chance é 1 em quantas?`,
  /** Moedas: “2 × 2 = 4” certo; abre “4 − 1 = ☐”. */
  todos: (config: TabelaBase) =>
    `Isso: ${visTabelaTotal(config)} casos, todos com a mesma chance. Agora tire o caso sem ${config.eventos?.faces[0] ?? 'cara'}.`,
  /** Tocou a tabela com o teclado aberto, ou depois de pronta. */
  teclado: (aberto: boolean) =>
    aberto ? 'Agora complete com o teclado.' : 'A tabela já está pronta.',
}

const temNumero = (valores: readonly (number | null)[]) => valores.some((v) => v !== null)
const lista = (valores: readonly (number | null)[]) =>
  valores.map((v) => (v === null ? '_' : String(v))).join(',') || '-'

/** O registro da solução: os números certos na ordem, e cada realce de uma lacuna. */
function registroIssue(
  registro: readonly KitLacunaSolucao[],
  certos: readonly number[],
  realces: Realce | undefined,
): string | null {
  if (registro.map((lacuna) => lacuna.certo).join() !== certos.join())
    return `O registro é ${certos.join(', ')}.`
  if (realces?.some((item) => item.lacuna >= registro.length))
    return 'Cada realce é de uma lacuna do registro.'
  return null
}

/**
 * Confere as lacunas (`kConfereRegistro`), com o realce do material nas marcas: o do número
 * previsto, ou, no número que não é um dos erros previstos, o realce sem `valor`.
 */
function confere(
  registro: readonly KitLacunaSolucao[],
  valores: readonly (number | null)[] | undefined,
  realces: Realce | undefined,
  opcoes: Readonly<{ desde?: number; ate?: number; extras?: readonly string[] }>,
): KitRegistroConferido {
  const conferido = kConfereRegistro(registro, valores, opcoes)
  if (conferido.tipo !== 'errado') return conferido
  const valor = valores?.[conferido.indice] ?? 0
  const previsto = registro[conferido.indice]?.erros?.some((erro) => erro.valor === valor)
  const daLacuna = realces?.filter((item) => item.lacuna === conferido.indice) ?? []
  const marca = previsto
    ? daLacuna.find((item) => item.valor === valor)?.marca
    : daLacuna.find((item) => item.valor === undefined)?.marca
  if (!marca) return conferido
  const avaliacao = conferido.avaliacao
  return {
    ...conferido,
    avaliacao: { ...avaliacao, marks: [...(avaliacao.marks ?? []), marca] },
  }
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

// ── V20 · A tabela das moedas ───────────────────────────────────────────────────────────────

const tabela = defineExplorador(
  { config: tabelaConfig, play: tabelaPlay, solution: tabelaSolution },
  {
    label: 'Visionário · Aula 20 · A tabela das moedas',
    guide: {
      skill:
        'Contar casos igualmente prováveis numa tabela de pares: tirar o caso que sai da conta (ao menos uma cara: 3/4) e ver que as somas de dois dados não têm a mesma chance (soma 7: 6 em 36)',
      home: 'Lancem duas moedas: façam a tabela 2 × 2 dos pares e risquem coroa-coroa. Ao menos uma cara: 3 em 4. Depois, a tabela 6 × 6 de dois dados com as somas: a soma 7 aparece em 6 casas de 36, a soma 2 em uma só.',
    },
    configIssue(config) {
      if (config.objeto === 'moedas') {
        if (config.soma !== undefined) return [['soma'], 'As moedas não têm soma.']
        return null
      }
      if (config.eventos) return [['eventos'], 'Os acontecimentos do dia a dia são só das moedas.']
      if (config.soma === undefined) return [['soma'], 'Os dados marcam as casas de uma soma.']
      const n = visTabelaDaSoma(config).length
      if (visTabelaTotal(config) % n !== 0)
        return [['soma'], 'A chance da soma precisa ser 1 em um número inteiro.']
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      return registroIssue(solution.registro, visTabelaCertos(config), solution.realce)
    },
    initialPlay: (config) => ({
      mechanic: 'aula_vis_tabela_casos',
      casas: [],
      marcadas: [],
      registro: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      const total = visTabelaTotal(config)
      if (play.casas.some((k) => k >= total)) return 'Casa fora da tabela.'
      const cheia = play.casas.length === total
      if (config.objeto === 'moedas') {
        if (play.marcadas.length) return 'As moedas não marcam casas.'
        if (temNumero(play.registro) && !cheia) return 'Primeiro encha a tabela.'
      } else {
        const daSoma = visTabelaDaSoma(config)
        if (play.marcadas.some((k) => !daSoma.includes(k))) return 'Essa casa tem outra soma.'
        if (play.marcadas.length && !cheia) return 'Primeiro encha a tabela.'
        if (temNumero(play.registro) && play.marcadas.length < daSoma.length)
          return 'Primeiro marque as casas da soma.'
      }
      return registroPlayIssue(play.registro, visTabelaMaximos(config))
    },
    answered: (_config, play) =>
      play.casas.length > 0 || play.marcadas.length > 0 || temNumero(play.registro),
    evaluate(config, solution, play) {
      const total = visTabelaTotal(config)
      const daSoma = visTabelaDaSoma(config)
      const marcadas =
        config.objeto === 'dados' ? `soma ${play.marcadas.length} de ${daSoma.length}; ` : ''
      const summary = `Tabela ${play.casas.length} de ${total}; ${marcadas}registro ${lista(play.registro)}.`
      const jogo = ((): FaiscaGameEvaluation => {
        if (play.casas.length < total)
          return xnotYet(visTabelaFala.comeco(config), summary, ['etapa-1'])
        if (config.objeto === 'moedas') {
          const falas = [visTabelaFala.pronta(config), visTabelaFala.todos(config)]
          for (let i = 0; i < falas.length; i++) {
            const etapa = `etapa-${i + 1}`
            const lacuna = confere(solution.registro, play.registro, solution.realce, {
              desde: i,
              ate: i + 1,
              extras: [etapa],
            })
            if (lacuna.tipo === 'falta') return xnotYet(falas[i] ?? '', summary, [etapa])
            if (lacuna.tipo === 'errado') return lacuna.avaliacao
          }
          return xok(solution.explanation, summary)
        }
        if (play.marcadas.length < daSoma.length)
          return xnotYet(visTabelaFala.pronta(config), summary, ['etapa-2'])
        const lacuna = confere(solution.registro, play.registro, solution.realce, {
          extras: ['etapa-3'],
        })
        if (lacuna.tipo === 'falta')
          return xnotYet(visTabelaFala.marcadas(config), summary, ['etapa-3'])
        if (lacuna.tipo === 'errado') return lacuna.avaliacao
        return xok(solution.explanation, summary)
      })()
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // O número no teclado e a fronteira decidem; encher a tabela e marcar a soma a tela guia.
    decides: (_config, before, after) =>
      kDigitou(before.registro, after.registro) || kEscolheuPorque(before, after),
  },
)

export const W4_MECHANICS = ['aula_vis_tabela_casos'] as const
export const W4_CONFIGS = [tabelaConfig] as const
export const W4_PLAYS = [tabelaPlay] as const
export const W4_SOLUTIONS = [tabelaSolution] as const
export const W4_LOGICA = { aula_vis_tabela_casos: tabela } as const
