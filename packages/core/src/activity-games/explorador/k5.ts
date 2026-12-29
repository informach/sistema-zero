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
  kregistro,
  kregistroSolucao,
} from './kit-aulas'
import { aulaContorno, aulaHora, aulaMesmoRetangulo, aulaRetangulos } from './x4'

/**
 * Construtor · experiências das AULAS do curso de matemática (9–10 anos), grupo 5: aulas 21–25
 * (dividir em etapas, a unidade importa, a linha do tempo, o menor contorno, triângulos dentro do
 * polígono), canvas de 18/12/2026. Arquivo do agente deste grupo: só ele mexe aqui.
 *
 * Cada aula tem a seção "Faça você" com dois momentos (`momento: 1 | 2`): nas aulas 16–25 o
 * momento 1 é a verificação do roteiro (o exemplo do vídeo 2) e o momento 2, o mesmo problema com
 * dados trocados e uma etapa de apoio a menos. C22, C23 e C24 são os brinquedos do Explorador
 * (E16, E17, E18) com o passo a mais do Construtor: o plano, o registro parcial e o teclado de
 * toque (o kit `./kit-aulas`). C21 e C25 são novos.
 *
 * As falas, os números e os porquês vêm dos protótipos `C21-Divisao` … `C25-Diagonais`. Nenhum tem
 * botão Conferir: o toque que decide já confere. Quando o passo atual está certo e falta o próximo,
 * o avaliador devolve `not_yet` com a fala do próximo passo e a marca `etapa-N` (N = o passo do
 * plano, contado de 1). Um número errado numa lacuna devolve o porquê dele e as marcas `lacuna` e
 * `lacuna-<i>`, mais as do material (o que treme ou pisca). As jogadas impossíveis (um grupo que não
 * cabe, um lado no lugar da diagonal, um retângulo que sobra) a tela recusa sozinha, com a fala do
 * protótipo: nunca chegam à jogada.
 *
 * Os números certos e os porquês ficam só na solução (`registro`, um item por lacuna); a config diz
 * quantas lacunas há, quantas caixas de algarismo cada uma mostra e quantos algarismos cabem.
 */

const momento = z.union([z.literal(1), z.literal(2)])
/**
 * `semAntecipar: true` (divisão; o Arquiteto liga, revisão de 22/12/2026): as falas fixas e a tela
 * não dizem o número de uma lacuna ainda vazia (o contador mostra as etapas, não o total de grupos;
 * a fala do registro não diz o que sobrou); dizem o que conferir. Ausente = como antes.
 */
const semAntecipar = z.literal(true)
const soma = (values: readonly number[]) => values.reduce((total, value) => total + value, 0)
const algarismos = (n: number) => String(n).length

/**
 * Uma lacuna do registro como a tela a desenha: `caixas` de algarismo à vista (crescem se a criança
 * digitar mais) e até `max` algarismos (o protótipo deixa digitar o erro provável, como 2472 numa
 * lacuna de 3 caixas).
 */
export const klacunaTela = z
  .strictObject({ caixas: xint(1, 5), max: xint(1, 5) })
  .readonly()
  .refine((lacuna) => lacuna.caixas <= lacuna.max, { message: 'Mais caixas que algarismos.' })
export type K5LacunaTela = z.infer<typeof klacunaTela>

/** O registro da jogada cabe nas lacunas da config. */
function registroIssue(
  registro: readonly (number | null)[],
  lacunas: readonly K5LacunaTela[],
): string | null {
  if (registro.length > lacunas.length) return 'Lacunas demais no registro.'
  for (const [i, valor] of registro.entries())
    if (valor !== null && algarismos(valor) > (lacunas[i]?.max ?? 0))
      return 'Algarismos demais numa lacuna.'
  return null
}
/** A solução tem uma lacuna para cada lacuna da config, com os números certos da conta. */
function registroSolucaoIssue(
  solucao: readonly KitLacunaSolucao[],
  certos: readonly number[],
  lacunas: readonly K5LacunaTela[] | undefined,
  mensagem: string,
): string | null {
  if (solucao.length !== certos.length) return 'Uma lacuna da solução para cada lacuna da tela.'
  if (solucao.some((lacuna, i) => lacuna.certo !== certos[i])) return mensagem
  if (lacunas && certos.some((certo, i) => algarismos(certo) > (lacunas[i]?.max ?? 0)))
    return 'O número certo não cabe na lacuna.'
  return null
}
/** As lacunas da config cabem os números certos (conta pública: a config tem os dados). */
function lacunasIssue(
  lacunas: readonly K5LacunaTela[],
  certos: readonly number[],
): [string[], string] | null {
  if (lacunas.length !== certos.length) return [['lacunas'], 'Lacunas fora do registro da aula.']
  if (certos.some((certo, i) => algarismos(certo) > (lacunas[i]?.max ?? 0)))
    return [['lacunas'], 'O número certo não cabe na lacuna.']
  return null
}

/**
 * A fala de um número errado numa lacuna: o porquê do erro provável (solução), senão a regra da
 * aula (`regra`, ex. “ainda cabe um grupo”), senão o porquê genérico que aponta o material.
 */
export function k5FalaDaLacuna(
  lacuna: KitLacunaSolucao | undefined,
  valor: number,
  regra?: string | null,
): string {
  return (
    lacuna?.erros?.find((erro) => erro.valor === valor)?.fala ??
    regra ??
    lacuna?.outro ??
    K_LACUNA_OUTRO
  )
}
/** O número errado na lacuna `indice`: o porquê, a lacuna treme, e as marcas do material. */
function erroNaLacuna(
  fala: string,
  indice: number,
  valor: number,
  extras: readonly string[] = [],
): FaiscaGameEvaluation {
  return xnotYet(fala, `Lacuna ${indice + 1}: ${valor}.`, [...extras, 'lacuna', `lacuna-${indice}`])
}
const vazio = (n: number): (number | null)[] => Array.from({ length: n }, () => null)
const valorEm = (registro: readonly (number | null)[], i: number) => registro[i] ?? null

// ── C21 · Dividir em etapas ──
/**
 * O estoque `dividendo` e três botões: 100, 10 e 1 grupo de `divisor`. Cada toque tira o bloco e
 * reconstrói o dividendo (“1125 − 700 = 425”). Sempre o maior grupo que cabe: um grupo menor com
 * um maior cabendo, ou um que não cabe, a tela recusa (“Só restam 25: 70 não cabe.”). Por isso a
 * jogada é a lista das tiradas, um prefixo de `aulaDivisaoEtapas`. Registro: com 2 lacunas,
 * “1125 = 7 × ☐☐☐ + ☐” (os grupos, depois o resto), aberto quando nenhum grupo cabe mais; com 1,
 * só o resto (“950 ÷ 6: resto ☐”), que dá para tocar e digitar a qualquer hora.
 */
const grupo = z.union([z.literal(100), z.literal(10), z.literal(1)])
const divisaoConfig = z
  .strictObject({
    mechanic: z.literal('aula_con_divisao'),
    momento,
    dividendo: xint(2, 9999),
    /** Até dois algarismos (a aula 8 das 45 do Construtor: 480 ÷ 15). */
    divisor: xint(2, 99),
    /** 2 lacunas: os grupos e o resto; 1: só o resto. */
    lacunas: z.array(klacunaTela).min(1).max(2).readonly(),
    semAntecipar: semAntecipar.optional(),
    ...KIT_CONFIG,
    /** As experiências das aulas não têm cartão A–E. */
    card: z.never().optional(),
  })
  .readonly()
const divisaoPlay = z
  .strictObject({
    mechanic: z.literal('aula_con_divisao'),
    /** O tamanho do grupo de cada tirada, na ordem (100, 10 ou 1 grupo). */
    tiradas: z.array(grupo).max(27).readonly(),
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
const divisaoSolution = z
  .strictObject({
    mechanic: z.literal('aula_con_divisao'),
    registro: kregistroSolucao,
    explanation: xexplanation,
    ...KIT_SOLUCAO,
    card: z.never().optional(),
  })
  .readonly()

/** As tiradas da divisão em etapas: o maior grupo (100, 10, 1) que cabe, até não caber nenhum. */
export function aulaDivisaoEtapas(dividendo: number, divisor: number): (100 | 10 | 1)[] {
  const out: (100 | 10 | 1)[] = []
  let resta = dividendo
  for (const g of [100, 10, 1] as const)
    while (resta >= g * divisor) {
      out.push(g)
      resta -= g * divisor
    }
  return out
}
/** O que resta no estoque depois das tiradas. */
export const aulaDivisaoResta = (
  config: Readonly<{ dividendo: number; divisor: number }>,
  tiradas: readonly number[],
) => config.dividendo - config.divisor * soma(tiradas)
type DivisaoConfig = z.infer<typeof divisaoConfig>
const divisaoCertos = (config: DivisaoConfig) => {
  const q = Math.floor(config.dividendo / config.divisor)
  const r = config.dividendo % config.divisor
  return config.lacunas.length === 2 ? [q, r] : [r]
}

const divisao = defineExplorador(
  { config: divisaoConfig, play: divisaoPlay, solution: divisaoSolution },
  {
    label: 'Aula 21 · Dividir em etapas',
    guide: {
      skill: 'Dividir em etapas (grupos de 100, de 10 e de 1) e interpretar o resto',
      home: 'Com 125 palitos, façam grupos de 7: primeiro 10 grupos de uma vez, depois de um em um. Quantos grupos? Quantos sobram? O que sobra é menos que 7?',
    },
    configIssue(config) {
      if (config.dividendo < config.divisor) return [['dividendo'], 'Precisa caber um grupo.']
      if (config.dividendo >= 1000 * config.divisor)
        return [['dividendo'], 'Os grupos vão até 100 de uma vez: menos de mil grupos.']
      return lacunasIssue(config.lacunas, divisaoCertos(config))
    },
    solutionIssue(config, solution) {
      return (
        kitIssue(config, solution) ??
        registroSolucaoIssue(
          solution.registro,
          divisaoCertos(config),
          config.lacunas,
          'O registro é dividendo = divisor × grupos + resto.',
        )
      )
    },
    initialPlay: (config) => ({
      mechanic: 'aula_con_divisao',
      tiradas: [],
      registro: vazio(config.lacunas.length),
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      const etapas = aulaDivisaoEtapas(config.dividendo, config.divisor)
      if (play.tiradas.length > etapas.length || play.tiradas.some((g, i) => g !== etapas[i]))
        return 'Tire sempre o maior grupo que cabe.'
      const registro = registroIssue(play.registro, config.lacunas)
      if (registro) return registro
      if (config.lacunas.length === 2) {
        const [q] = divisaoCertos(config)
        if (play.registro.some((v) => v !== null) && play.tiradas.length < etapas.length)
          return 'Primeiro tire os grupos.'
        if (valorEm(play.registro, 1) !== null && valorEm(play.registro, 0) !== q)
          return 'Primeiro os grupos.'
      }
      return null
    },
    answered: (config, play) =>
      play.direta != null ||
      play.tiradas.length === aulaDivisaoEtapas(config.dividendo, config.divisor).length ||
      play.registro.some((v) => v !== null),
    evaluate(config, solution, play) {
      const d = config.divisor
      const etapas = aulaDivisaoEtapas(config.dividendo, d)
      const acabou = play.tiradas.length >= etapas.length
      const resta = aulaDivisaoResta(config, play.tiradas)
      const restoIdx = config.lacunas.length - 1
      const regraResto = (v: number) => (v >= d ? `Ainda cabe um grupo de ${d} nesse resto.` : null)
      const confereResto = (avanco: string): FaiscaGameEvaluation => {
        const v = valorEm(play.registro, restoIdx)
        const lacuna = solution.registro[restoIdx]
        const extras = acabou ? ['etapa-3'] : []
        if (v === null) return xnotYet(avanco, 'Falta o resto.', extras)
        if (v === lacuna?.certo) return xok(solution.explanation, `Resto ${v}.`)
        return erroNaLacuna(k5FalaDaLacuna(lacuna, v, regraResto(v)), restoIdx, v, extras)
      }
      const tire = () =>
        xnotYet(
          `Tire grupos de ${d} do estoque: primeiro os grandes.`,
          `Restam ${resta}, ${soma(play.tiradas)} grupos.`,
        )
      let jogo: FaiscaGameEvaluation
      if (config.lacunas.length === 1) {
        // Só o resto: dá para digitar antes de acabar as tiradas (o protótipo deixa).
        if (!acabou && valorEm(play.registro, 0) === null) jogo = tire()
        else jogo = confereResto('Não cabe mais nenhum grupo. Qual é o resto? Use o teclado.')
      } else if (!acabou) jogo = tire()
      else {
        const v = valorEm(play.registro, 0)
        const grupos = solution.registro[0]
        if (v === null)
          jogo = xnotYet(
            config.semAntecipar
              ? `Não cabe mais nenhum grupo de ${d}. Agora o registro: some os grupos de cada etapa.`
              : `Sobram ${resta}. Agora o registro: quantos grupos de ${d} ao todo?`,
            'Tirou todos; falta o registro.',
            ['etapa-3'],
          )
        else if (v !== grupos?.certo)
          jogo = erroNaLacuna(k5FalaDaLacuna(grupos, v), 0, v, ['etapa-3'])
        else jogo = confereResto(`Isso: ${v} grupos. E o que sobra? Digite o resto.`)
      }
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // A tirada que acaba os grupos, cada número do teclado e o porquê decidem.
    decides(config, before, after) {
      const fim = aulaDivisaoEtapas(config.dividendo, config.divisor).length
      return (
        (after.tiradas.length === fim && before.tiradas.length < fim) ||
        kDigitou(before.registro, after.registro) ||
        kEscolheuPorque(before, after)
      )
    },
  },
)

// ── C22 · A unidade importa ──
/**
 * A balança do E16: a caixa aguenta `kg` quilos e já tem `ja` gramas; a escala vai de `escala` a
 * `escala + 1000`. 1º o registro “6 kg = ☐☐☐☐ g” pelo teclado (acende a linha do limite); 2º pôr
 * `pesos` (arrastar ou tocar) até o ponteiro chegar ao limite (passar faz o peso voltar, na tela);
 * 3º “6000 − 5650 = ☐☐☐ g” (`conta`) ou só “cabem mais ☐☐☐ g” (sem a linha da subtração).
 */
const unidadeConfig = z
  .strictObject({
    mechanic: z.literal('aula_con_unidade'),
    momento,
    kg: xint(1, 9),
    ja: xint(0, 9999),
    escala: xint(0, 9000),
    /** Os pesos que dá para pôr (100 g, 50 g): no máximo dois, como no protótipo. */
    pesos: z
      .array(xint(5, 500))
      .min(1)
      .max(2)
      .refine((pesos) => new Set(pesos).size === pesos.length)
      .readonly(),
    /** A última linha mostra a subtração (“6000 − 5650 =”); sem ela, “cabem mais”. */
    conta: z.boolean(),
    /** Os quilos em gramas e quanto falta. */
    lacunas: z.tuple([klacunaTela, klacunaTela]).readonly(),
    /** Os números de mil em diante com o ponto (“5.650 g”), como as 45 aulas do Construtor escrevem. */
    ponto: z.literal(true).optional(),
    ...KIT_CONFIG,
    /** As experiências das aulas não têm cartão A–E. */
    card: z.never().optional(),
  })
  .readonly()
const unidadePlay = z
  .strictObject({
    mechanic: z.literal('aula_con_unidade'),
    registro: kregistro,
    /** Os pesos postos na caixa, na ordem. */
    pesos: z.array(xint(5, 500)).max(30).readonly(),
    ...KIT_JOGADA,
  })
  .readonly()
const unidadeSolution = z
  .strictObject({
    mechanic: z.literal('aula_con_unidade'),
    registro: kregistroSolucao,
    explanation: xexplanation,
    ...KIT_SOLUCAO,
    card: z.never().optional(),
  })
  .readonly()
type UnidadeConfig = z.infer<typeof unidadeConfig>
const unidadeCertos = (config: UnidadeConfig) => [config.kg * 1000, config.kg * 1000 - config.ja]

const unidade = defineExplorador(
  { config: unidadeConfig, play: unidadePlay, solution: unidadeSolution },
  {
    label: 'Aula 22 · A unidade importa',
    guide: {
      skill: 'Passar tudo para a mesma unidade antes da conta (1 kg = 1000 g)',
      home: 'Uma sacola aguenta 3 kg e já tem um pacote de 2475 g. Primeiro: 3 kg são quantos gramas? Depois: quanto ainda cabe? Conte de 100 em 100 até chegar.',
    },
    configIssue(config) {
      const limite = config.kg * 1000
      if (config.escala + 1000 !== limite)
        return [['escala'], 'A escala vai de mil gramas abaixo do limite até o limite.']
      if (config.ja <= config.escala || config.ja >= limite)
        return [['ja'], 'O que já está na caixa fica dentro da escala, abaixo do limite.']
      if ((limite - config.ja) % Math.min(...config.pesos))
        return [['pesos'], 'Os pesos precisam fechar o limite.']
      return lacunasIssue(config.lacunas, unidadeCertos(config))
    },
    solutionIssue(config, solution) {
      return (
        kitIssue(config, solution) ??
        registroSolucaoIssue(
          solution.registro,
          unidadeCertos(config),
          config.lacunas,
          'Os quilos em gramas, depois o limite menos o que já estava.',
        )
      )
    },
    initialPlay: (config) => ({
      mechanic: 'aula_con_unidade',
      registro: [null, null],
      pesos: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      const registro = registroIssue(play.registro, config.lacunas)
      if (registro) return registro
      const limite = config.kg * 1000
      if (play.pesos.some((peso) => !config.pesos.includes(peso))) return 'Peso desconhecido.'
      if (play.pesos.length && valorEm(play.registro, 0) !== limite)
        return 'Primeiro, tudo em gramas.'
      const total = config.ja + soma(play.pesos)
      if (total > limite) return 'Passou do limite.'
      if (valorEm(play.registro, 1) !== null && total < limite) return 'Primeiro chegue ao limite.'
      return null
    },
    answered: (_config, play) => play.registro.some((v) => v !== null),
    evaluate(config, solution, play) {
      const limite = config.kg * 1000
      const g = valorEm(play.registro, 0)
      const kg = solution.registro[0]
      const falta = solution.registro[1]
      const total = config.ja + soma(play.pesos)
      let jogo: FaiscaGameEvaluation
      if (g === null)
        jogo = xnotYet(
          `Primeiro, tudo em gramas: ${config.kg} kg são quantos gramas?`,
          'Falta trocar os quilos.',
        )
      else if (g !== kg?.certo) jogo = erroNaLacuna(k5FalaDaLacuna(kg, g), 0, g)
      else if (total < limite)
        jogo = xnotYet(
          `${config.kg} kg são ${limite} g: a linha vermelha. Ponha pesos até chegar nela.`,
          `Trocou os quilos; ${total} g.`,
          ['etapa-2'],
        )
      else {
        const v = valorEm(play.registro, 1)
        if (v === null)
          jogo = xnotYet(
            config.conta
              ? `Chegou em ${limite} g! Agora o registro: ${limite} − ${config.ja} é quanto?`
              : `Chegou em ${limite} g! Quantos gramas ainda cabiam?`,
            'Chegou ao limite.',
            ['etapa-3'],
          )
        else if (v === falta?.certo) jogo = xok(solution.explanation, `Falta ${v}.`)
        else
          jogo = erroNaLacuna(
            k5FalaDaLacuna(
              falta,
              v,
              v + config.ja > limite ? `Confira: ${config.ja} + ${v} passa de ${limite}.` : null,
            ),
            1,
            v,
            ['etapa-3'],
          )
      }
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // Cada número do teclado, o peso que chega ao limite e o porquê decidem.
    decides(config, before, after) {
      const limite = config.kg * 1000
      const chegou = (play: typeof after) => config.ja + soma(play.pesos) === limite
      return (
        kDigitou(before.registro, after.registro) ||
        (chegou(after) && !chegou(before)) ||
        kEscolheuPorque(before, after)
      )
    },
  },
)

// ── C23 · A linha do tempo ──
/**
 * A linha do tempo do E17: o `nome` (evento, filme) começa em `inicio` (minutos do dia) e anda
 * `blocos` pedaços de `passo` minutos (“+15 min”, ou tocar no pedaço seguinte); a linha do `marco`
 * (10h) acende ao passar. Com 2 lacunas: ao chegar no marco, “9h45 → 10h: ☐☐ min” (só anda depois
 * de acertar), e no fim “90 − 15 = ☐☐”. Com 1: sem o registro do meio, “passa das 15h: ☐☐ min”.
 */
const tempoConfig = z
  .strictObject({
    mechanic: z.literal('aula_con_tempo'),
    momento,
    /** O começo, em minutos do dia (9h45 = 585). */
    inicio: xint(0, 1439),
    passo: xint(5, 60),
    blocos: xint(2, 12),
    /** A hora que divide o intervalo (10h = 600). */
    marco: xint(0, 1439),
    /** O que acontece: “evento”, “filme” (o Zappy diz “o evento todo”). */
    nome: z.string().trim().min(1).max(20),
    /** 2 lacunas: até o marco e depois dele; 1: só depois do marco. */
    lacunas: z.array(klacunaTela).min(1).max(2).readonly(),
    ...KIT_CONFIG,
    /** As experiências das aulas não têm cartão A–E. */
    card: z.never().optional(),
  })
  .readonly()
const tempoPlay = z
  .strictObject({
    mechanic: z.literal('aula_con_tempo'),
    /** Quantos pedaços o marcador andou. */
    andou: xint(0, 12),
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
const tempoSolution = z
  .strictObject({
    mechanic: z.literal('aula_con_tempo'),
    registro: kregistroSolucao,
    explanation: xexplanation,
    ...KIT_SOLUCAO,
    card: z.never().optional(),
  })
  .readonly()
type TempoConfig = z.infer<typeof tempoConfig>
/** Quantos pedaços até o marco. */
export const aulaConTempoAntes = (
  config: Readonly<{ inicio: number; passo: number; marco: number }>,
) => (config.marco - config.inicio) / config.passo
const tempoCertos = (config: TempoConfig) => {
  const depois = config.inicio + config.passo * config.blocos - config.marco
  return config.lacunas.length === 2 ? [config.marco - config.inicio, depois] : [depois]
}

const tempo = defineExplorador(
  { config: tempoConfig, play: tempoPlay, solution: tempoSolution },
  {
    label: 'Aula 23 · A linha do tempo',
    guide: {
      skill: 'Partir um intervalo de tempo numa hora cheia: até ela e depois dela',
      home: 'Um filme começa às 14h50 e dura 100 minutos. Quanto falta para as 15h? E quanto do filme passa das 15h? Desenhem a linha do tempo com a marca das 15h.',
    },
    configIssue(config) {
      const fim = config.inicio + config.passo * config.blocos
      if (fim > 1439) return [['blocos'], 'O evento acaba no mesmo dia.']
      if (
        config.marco <= config.inicio ||
        config.marco >= fim ||
        (config.marco - config.inicio) % config.passo
      )
        return [['marco'], 'O marco cai numa divisa de pedaços, dentro do evento.']
      return lacunasIssue(config.lacunas, tempoCertos(config))
    },
    solutionIssue(config, solution) {
      return (
        kitIssue(config, solution) ??
        registroSolucaoIssue(
          solution.registro,
          tempoCertos(config),
          config.lacunas,
          'O registro é o tempo até o marco e o tempo depois dele.',
        )
      )
    },
    initialPlay: (config) => ({
      mechanic: 'aula_con_tempo',
      andou: 0,
      registro: vazio(config.lacunas.length),
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      const registro = registroIssue(play.registro, config.lacunas)
      if (registro) return registro
      if (play.andou > config.blocos) return 'Andou além do fim.'
      const antes = aulaConTempoAntes(config)
      const ultimo = config.lacunas.length - 1
      if (config.lacunas.length === 2) {
        if (valorEm(play.registro, 0) !== null && play.andou < antes)
          return 'Primeiro ande até o marco.'
        if (play.andou > antes && valorEm(play.registro, 0) !== config.marco - config.inicio)
          return 'Primeiro complete o registro.'
      }
      if (valorEm(play.registro, ultimo) !== null && play.andou < config.blocos)
        return 'Primeiro ande até o fim.'
      return null
    },
    answered: (_config, play) => play.registro.some((v) => v !== null),
    evaluate(config, solution, play) {
      const antes = aulaConTempoAntes(config)
      const marco = aulaHora(config.marco)
      const total = config.passo * config.blocos
      const ultimo = config.lacunas.length - 1
      const pedacos = (de: number, ate: number) =>
        Array.from({ length: Math.max(0, ate - de) }, (_, i) => `bloco-${de + i}`)
      const ande = () =>
        xnotYet(`Ande até as ${marco}.`, `Andou ${play.andou} de ${config.blocos}.`)
      let jogo: FaiscaGameEvaluation | null = null
      if (config.lacunas.length === 2) {
        const v = valorEm(play.registro, 0)
        const ate = solution.registro[0]
        if (play.andou < antes) jogo = ande()
        else if (v === null)
          jogo = xnotYet(
            `Chegou às ${marco}! Registre: de ${aulaHora(config.inicio)} até ${marco} são quantos minutos?`,
            'Chegou ao marco; falta o registro.',
          )
        else if (v !== ate?.certo)
          jogo = erroNaLacuna(k5FalaDaLacuna(ate, v), 0, v, pedacos(0, antes))
        else if (play.andou < config.blocos)
          jogo = xnotYet(
            `Isso: ${v} minutos até as ${marco}. Agora ande até o fim do ${config.nome}.`,
            `Até o marco: ${v}.`,
            ['etapa-2'],
          )
      } else if (play.andou < antes) jogo = ande()
      else if (play.andou < config.blocos)
        jogo = xnotYet(
          `Chegou às ${marco}! Agora ande até o fim do ${config.nome}.`,
          `Andou ${play.andou} de ${config.blocos}.`,
          ['etapa-2'],
        )
      if (!jogo) {
        const v = valorEm(play.registro, ultimo)
        const depois = solution.registro[ultimo]
        if (v === null)
          jogo = xnotYet(
            `${total} minutos: o ${config.nome} acabou. Quanto passa das ${marco}? Use o teclado.`,
            'Andou tudo; falta o registro.',
            ['etapa-2'],
          )
        else if (v === depois?.certo) jogo = xok(solution.explanation, `Depois do marco: ${v}.`)
        else {
          // Os pedaços que o número contou piscam: o evento todo, só os de antes, ou os de depois.
          const mostra =
            v === total
              ? pedacos(0, config.blocos)
              : v === config.marco - config.inicio
                ? pedacos(0, antes)
                : pedacos(antes, config.blocos)
          jogo = erroNaLacuna(k5FalaDaLacuna(depois, v), ultimo, v, ['etapa-2', ...mostra])
        }
      }
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // O último pedaço, cada número do teclado e o porquê decidem; andar é a tela que guia.
    decides: (config, before, after) =>
      (after.andou === config.blocos && before.andou < config.blocos) ||
      kDigitou(before.registro, after.registro) ||
      kEscolheuPorque(before, after),
  },
)

// ── C24 · O menor contorno ──
/**
 * O jogo do E18: `quadradinhos` e o controle de linhas (1 a `linhasMax`); “Guardar” põe o retângulo
 * na lista (a tela recusa o que sobra e o repetido, em pé ou deitado). `prontos` já vêm na lista
 * com o contorno escrito. Com todos na lista, o teclado mede o contorno de cada um, na ordem da
 * lista; depois, tocar no de menor contorno. As lacunas do registro são os contornos dos retângulos
 * a medir na ordem de `aulaConRetangulosAMedir` (linhas crescentes), seja qual for a ordem da lista.
 */
const lado = xint(1, 24)
const retangulo = z.tuple([lado, lado]).readonly()
const retangulosConfig = z
  .strictObject({
    mechanic: z.literal('aula_con_retangulos'),
    momento,
    quadradinhos: xint(4, 24),
    linhasMax: xint(2, 8),
    /** Os retângulos que já vêm na lista, com o contorno escrito: [linhas, colunas]. */
    prontos: z.array(retangulo).max(3).readonly(),
    /** O nome da medida na tela. Quem já aprendeu a palavra lê “perímetro”; sem isto, “contorno”. */
    medida: z.literal('perímetro').optional(),
    ...KIT_CONFIG,
    /** As experiências das aulas não têm cartão A–E. */
    card: z.never().optional(),
  })
  .readonly()
const retangulosPlay = z
  .strictObject({
    mechanic: z.literal('aula_con_retangulos'),
    /** As linhas do controle agora. */
    linhas: xint(1, 8),
    /** Os retângulos guardados pela criança, na ordem: [linhas, colunas]. */
    lista: z.array(retangulo).max(8).readonly(),
    /** Os contornos medidos, um por retângulo a medir (`aulaConRetangulosAMedir`). */
    registro: kregistro,
    /** A linha da lista (prontos e depois os guardados) tocada como a de menor contorno. */
    escolha: xint(0, 10).nullable(),
    ...KIT_JOGADA,
  })
  .readonly()
const retangulosSolution = z
  .strictObject({
    mechanic: z.literal('aula_con_retangulos'),
    /** O contorno de cada retângulo a medir, com os porquês (a área, a metade). */
    registro: kregistroSolucao,
    explanation: xexplanation,
    ...KIT_SOLUCAO,
    card: z.never().optional(),
  })
  .readonly()
type RetangulosConfig = Readonly<{
  quadradinhos: number
  prontos: readonly (readonly [number, number])[]
}>
/** Os retângulos que a criança mede (os que não vêm prontos), em linhas crescentes. */
export function aulaConRetangulosAMedir(config: RetangulosConfig): [number, number][] {
  return aulaRetangulos(config.quadradinhos).filter(
    (r) => !config.prontos.some((p) => aulaMesmoRetangulo(p, r)),
  )
}
/** A lacuna do registro de um retângulo da lista (em pé ou deitado), ou -1. */
export const aulaConRetanguloLacuna = (config: RetangulosConfig, q: readonly [number, number]) =>
  aulaConRetangulosAMedir(config).findIndex((r) => aulaMesmoRetangulo(r, q))
const dim = ([r, c]: readonly [number, number]) => `${r} × ${c}`
/** Como a tela chama a volta do retângulo. */
export const aulaConMedida = (config: Readonly<{ medida?: 'perímetro' }>) =>
  config.medida ?? 'contorno'

const retangulos = defineExplorador(
  { config: retangulosConfig, play: retangulosPlay, solution: retangulosSolution },
  {
    label: 'Aula 24 · O menor contorno',
    guide: {
      skill: 'Listar todas as escolhas para saber que não existe uma melhor',
      home: 'Com 24 tampinhas, montem todos os retângulos (1 fila de 24, 2 de 12, 3 de 8, 4 de 6) e meçam a volta de cada um, somando os 4 lados. Qual é a menor? Como sabem que não há outra?',
    },
    configIssue(config) {
      const todos = aulaRetangulos(config.quadradinhos)
      if (todos.length < 2) return [['quadradinhos'], 'Precisa dar mais de um retângulo.']
      if (todos.some(([r]) => r > config.linhasMax))
        return [['linhasMax'], 'O controle precisa alcançar todos os retângulos.']
      if (config.linhasMax > config.quadradinhos)
        return [['linhasMax'], 'Não há mais linhas que quadradinhos.']
      const { prontos } = config
      if (prontos.some(([r, c]) => r * c !== config.quadradinhos))
        return [['prontos'], 'O retângulo pronto usa todos os quadradinhos.']
      if (prontos.some((a, i) => prontos.some((b, j) => j < i && aulaMesmoRetangulo(a, b))))
        return [['prontos'], 'Retângulo pronto repetido.']
      if (prontos.length >= todos.length) return [['prontos'], 'Sobra algum para a criança listar.']
      return null
    },
    solutionIssue(config, solution) {
      return (
        kitIssue(config, solution) ??
        registroSolucaoIssue(
          solution.registro,
          aulaConRetangulosAMedir(config).map(aulaContorno),
          undefined,
          'Cada contorno é a soma dos 4 lados.',
        )
      )
    },
    initialPlay: (config) => ({
      mechanic: 'aula_con_retangulos',
      linhas: 1,
      lista: [],
      registro: vazio(aulaConRetangulosAMedir(config).length),
      escolha: null,
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      if (play.linhas > config.linhasMax) return 'Linhas demais.'
      if (play.lista.some(([r, c]) => r * c !== config.quadradinhos || r > config.linhasMax))
        return 'Esse retângulo não tem os quadradinhos todos.'
      const todos = [...config.prontos, ...play.lista]
      if (todos.some((a, i) => todos.some((b, j) => j < i && aulaMesmoRetangulo(a, b))))
        return 'Esse já está na lista.'
      const medir = aulaConRetangulosAMedir(config)
      if (play.registro.length > medir.length) return 'Lacunas demais no registro.'
      if (play.registro.some((v) => v !== null && v > 99)) return 'Algarismos demais numa lacuna.'
      const completa = todos.length >= aulaRetangulos(config.quadradinhos).length
      if (play.registro.some((v) => v !== null) && !completa) return 'Primeiro liste todos.'
      if (play.escolha !== null && play.escolha >= todos.length) return 'Linha desconhecida.'
      const medidos = medir.every((r, j) => valorEm(play.registro, j) === aulaContorno(r))
      if (play.escolha !== null && completa && !medidos)
        return `Antes, meça todos os ${aulaConMedida(config)}s.`
      return null
    },
    answered: (_config, play) => play.lista.length > 0,
    evaluate(config, solution, play) {
      const total = aulaRetangulos(config.quadradinhos).length
      const todos = [...config.prontos, ...play.lista]
      const e = play.escolha
      const medida = aulaConMedida(config)
      let jogo: FaiscaGameEvaluation | null = null
      if (todos.length < total) {
        const ultimo = play.lista.at(-1)
        jogo =
          e !== null
            ? xnotYet(
                'Antes, confira todas as escolhas.',
                `Escolheu com ${todos.length} de ${total}.`,
              )
            : ultimo
              ? xnotYet(
                  `Guardou ${dim(ultimo)}. Tem outro retângulo? Mude as linhas.`,
                  `Guardou ${todos.length} de ${total}.`,
                )
              : xnotYet('Mude as linhas e guarde cada retângulo.', 'Lista vazia.')
      } else {
        // Medir na ordem da lista: o primeiro sem número pede o contorno; o errado, o porquê.
        let anterior: number | null = null
        for (const [i, q] of play.lista.entries()) {
          const j = aulaConRetanguloLacuna(config, q)
          const lacuna = solution.registro[j]
          const v = valorEm(play.registro, j)
          if (v === null) {
            jogo = xnotYet(
              anterior === null
                ? `Todos na lista! Agora meça o ${medida} de ${dim(q)}.`
                : `Isso: ${anterior}. Agora o ${medida} de ${dim(q)}.`,
              `Medir ${dim(q)}.`,
              ['etapa-2'],
            )
            break
          }
          if (v !== lacuna?.certo) {
            jogo = erroNaLacuna(k5FalaDaLacuna(lacuna, v), j, v, [
              'etapa-2',
              `linha-${config.prontos.length + i}`,
            ])
            break
          }
          anterior = v
        }
        if (!jogo) {
          const menor = Math.min(...todos.map(aulaContorno))
          const escolhido = e === null ? undefined : todos[e]
          if (!escolhido)
            jogo = xnotYet(
              `Todos medidos! Qual tem o menor ${medida}? Toque nele na lista.`,
              'Todos medidos.',
              ['etapa-3'],
            )
          else if (aulaContorno(escolhido) === menor)
            jogo = xok(solution.explanation, `Escolheu ${dim(escolhido)}.`)
          else
            jogo = xnotYet(
              `Compare os números do ${medida}: tem um menor.`,
              `Escolheu ${dim(escolhido)}.`,
              ['etapa-3', `linha-${e}`],
            )
        }
      }
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // Guardar um retângulo novo, cada contorno do teclado, o toque numa linha e o porquê decidem.
    decides: (_config, before, after) =>
      after.lista.length > before.lista.length ||
      kDigitou(before.registro, after.registro) ||
      (after.escolha !== null && after.escolha !== before.escolha) ||
      kEscolheuPorque(before, after),
  },
)

// ── C25 · Triângulos dentro do polígono ──
/**
 * Um polígono convexo de `lados` lados (5 a 16: o Inventor usa o pentágono, o hexágono e o dodecágono;
 * o Arquiteto, 13 e 14 na aula 31; o Visionário, 15 e 16 na aula 14) com os
 * cantos marcados; o canto 0 (no alto) é o escolhido. Tocar noutro canto traça a diagonal (vizinho
 * e repetida a tela recusa). Com as `lados − 3` diagonais, os triângulos se pintam. Com 2 lacunas:
 * “triângulos: ☐” (numerados) e “7 × 180 = ☐☐☐☐”; com 1, só a soma dos ângulos.
 */
const diagonaisConfig = z
  .strictObject({
    mechanic: z.literal('aula_con_diagonais'),
    momento,
    lados: xint(5, 16),
    /** 2 lacunas: quantos triângulos e a soma; 1: só a soma. */
    lacunas: z.array(klacunaTela).min(1).max(2).readonly(),
    ...KIT_CONFIG,
    /** As experiências das aulas não têm cartão A–E. */
    card: z.never().optional(),
  })
  .readonly()
const diagonaisPlay = z
  .strictObject({
    mechanic: z.literal('aula_con_diagonais'),
    /** Os cantos ligados ao canto escolhido (0), na ordem. */
    diagonais: z.array(xint(2, 14)).max(13).readonly(),
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
const diagonaisSolution = z
  .strictObject({
    mechanic: z.literal('aula_con_diagonais'),
    registro: kregistroSolucao,
    explanation: xexplanation,
    ...KIT_SOLUCAO,
    card: z.never().optional(),
  })
  .readonly()
type DiagonaisConfig = z.infer<typeof diagonaisConfig>
const diagonaisCertos = (config: DiagonaisConfig) => {
  const tri = config.lados - 2
  return config.lacunas.length === 2 ? [tri, tri * 180] : [tri * 180]
}
/** O nome do polígono (“eneágono”). */
export const AULA_POLIGONO: Readonly<Record<number, string>> = {
  5: 'pentágono',
  6: 'hexágono',
  7: 'heptágono',
  8: 'octógono',
  9: 'eneágono',
  10: 'decágono',
  11: 'undecágono',
  12: 'dodecágono',
  13: 'tridecágono',
  14: 'tetradecágono',
  15: 'pentadecágono',
  16: 'hexadecágono',
}

const diagonais = defineExplorador(
  { config: diagonaisConfig, play: diagonaisPlay, solution: diagonaisSolution },
  {
    label: 'Aula 25 · Triângulos dentro do polígono',
    guide: {
      skill: 'Decompor o polígono em triângulos a partir de um canto: (lados − 2) × 180°',
      home: 'Desenhem um polígono de 7 lados e, de um só canto, liguem os cantos que não são vizinhos. Quantos triângulos? Cada um tem 180°: quanto dá a soma dos ângulos?',
    },
    configIssue(config) {
      return lacunasIssue(config.lacunas, diagonaisCertos(config))
    },
    solutionIssue(config, solution) {
      return (
        kitIssue(config, solution) ??
        registroSolucaoIssue(
          solution.registro,
          diagonaisCertos(config),
          config.lacunas,
          'São (lados − 2) triângulos de 180°.',
        )
      )
    },
    initialPlay: (config) => ({
      mechanic: 'aula_con_diagonais',
      diagonais: [],
      registro: vazio(config.lacunas.length),
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      const n = config.lados
      if (play.diagonais.some((i) => i < 2 || i > n - 2)) return 'Esse é um lado, não uma diagonal.'
      if (new Set(play.diagonais).size !== play.diagonais.length) return 'Essa já está.'
      const registro = registroIssue(play.registro, config.lacunas)
      if (registro) return registro
      if (play.registro.some((v) => v !== null) && play.diagonais.length < n - 3)
        return 'Primeiro trace as diagonais.'
      if (
        config.lacunas.length === 2 &&
        valorEm(play.registro, 1) !== null &&
        valorEm(play.registro, 0) !== n - 2
      )
        return 'Primeiro conte os triângulos.'
      return null
    },
    answered: (_config, play) => play.diagonais.length > 0,
    evaluate(config, solution, play) {
      const n = config.lados
      const feitas = play.diagonais.length
      let jogo: FaiscaGameEvaluation
      if (feitas < n - 3)
        jogo = xnotYet(
          feitas === 0
            ? 'Do canto amarelo, toque nos cantos que não são vizinhos.'
            : `${feitas} ${feitas === 1 ? 'diagonal' : 'diagonais'}. Tem mais?`,
          `${feitas} de ${n - 3} diagonais.`,
        )
      else if (config.lacunas.length === 2) {
        const t = valorEm(play.registro, 0)
        const tri = solution.registro[0]
        const s = valorEm(play.registro, 1)
        const somaL = solution.registro[1]
        if (t === null)
          jogo = xnotYet(
            `${n - 3} diagonais! O polígono virou triângulos. Quantos triângulos?`,
            'Diagonais prontas.',
            ['etapa-2'],
          )
        else if (t !== tri?.certo)
          jogo = erroNaLacuna(k5FalaDaLacuna(tri, t), 0, t, ['etapa-2', 'triangulos'])
        else if (s === null)
          jogo = xnotYet(
            `${t} triângulos. Cada um tem 180°. Quanto é ${t} × 180?`,
            `Contou ${t} triângulos.`,
            ['etapa-3'],
          )
        else if (s !== somaL?.certo)
          jogo = erroNaLacuna(k5FalaDaLacuna(somaL, s), 1, s, ['etapa-3'])
        else jogo = xok(solution.explanation, `Soma ${s}.`)
      } else {
        const s = valorEm(play.registro, 0)
        const somaL = solution.registro[0]
        if (s === null)
          jogo = xnotYet(
            'Pronto! Conte os triângulos. Qual é a soma dos ângulos?',
            'Diagonais prontas.',
            ['etapa-2'],
          )
        else if (s !== somaL?.certo)
          jogo = erroNaLacuna(k5FalaDaLacuna(somaL, s), 0, s, ['etapa-2', 'triangulos'])
        else jogo = xok(solution.explanation, `Soma ${s}.`)
      }
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // A última diagonal, cada número do teclado e o porquê decidem.
    decides: (config, before, after) =>
      (after.diagonais.length === config.lados - 3 && before.diagonais.length < config.lados - 3) ||
      kDigitou(before.registro, after.registro) ||
      kEscolheuPorque(before, after),
  },
)

export const K5_MECHANICS = [
  'aula_con_divisao',
  'aula_con_unidade',
  'aula_con_tempo',
  'aula_con_retangulos',
  'aula_con_diagonais',
] as const
export const K5_CONFIGS = [
  divisaoConfig,
  unidadeConfig,
  tempoConfig,
  retangulosConfig,
  diagonaisConfig,
] as const
export const K5_PLAYS = [
  divisaoPlay,
  unidadePlay,
  tempoPlay,
  retangulosPlay,
  diagonaisPlay,
] as const
export const K5_SOLUTIONS = [
  divisaoSolution,
  unidadeSolution,
  tempoSolution,
  retangulosSolution,
  diagonaisSolution,
] as const
export const K5_LOGICA = {
  aula_con_divisao: divisao,
  aula_con_unidade: unidade,
  aula_con_tempo: tempo,
  aula_con_retangulos: retangulos,
  aula_con_diagonais: diagonais,
} as const
