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
 * Faísca · experiências das AULAS do curso de matemática, grupo 1: A01–A04 (um lugar para cada peça, chegou e saiu, grupos iguais, a parte que recomeça).
 * Não são jogos de biblioteca: cada aula tem a seção "Faça você" com dois momentos (1 · como no
 * vídeo, 2 · agora outro caso), e cada momento é uma configuração de uma destas mecânicas
 * (`momento: 1 | 2`). Mesmo registro do Explorador (`./index`), mas com bolinhas da Faísca.
 * Arquivo do agente deste grupo: só ele mexe aqui.
 *
 * Rodada com dois passos (A02 momento 1, A04): quando o primeiro está certo e falta o segundo, o
 * avaliador devolve `not_yet` com a fala do próximo passo e a marca `etapa-2`; a tela abre o
 * passo seguinte. As falas e os números vêm dos protótipos `A01-UmLugar` … `A04-Bloco`.
 */

const momento = z.union([z.literal(1), z.literal(2)])
/** Números até 9: a Faísca mostra bolinhas. */
const xcartas = xoptions.refine((values) => values.every((value) => value >= 1 && value <= 9))
const ids = (max: number) =>
  z
    .array(xint(0, max))
    .max(max + 1)
    .refine(xunique)
    .readonly()

/** As experiências das aulas não têm cartão A–E. */
function semCartao(config: Readonly<{ card?: unknown }>): [string[], string] | null {
  return config.card ? [['card'], 'A experiência da aula não tem cartão.'] : null
}

const porqueDe = (
  whys: readonly Readonly<{ value: number; text: string }>[] | undefined,
  value: number,
) => whys?.find((item) => item.value === value)?.text

/** Os porquês são das cartas erradas que existem. */
function whysIssue(
  cartas: readonly number[] | undefined,
  certo: number,
  whys: readonly Readonly<{ value: number }>[] | undefined,
): string | null {
  if (!whys?.length) return null
  if (!cartas) return 'Sem cartas, sem porquês.'
  if (whys.some((item) => item.value === certo || !cartas.includes(item.value)))
    return 'Os porquês são das cartas erradas.'
  return null
}

/** O número falado no feminino (peças, pedras, figuras). */
export function aulaPalavra(n: number): string {
  return (
    ['zero', 'uma', 'duas', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove'][n] ??
    String(n)
  )
}
const maiuscula = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

// ── A01 · Um lugar para cada peça ──
/**
 * Momento 1: `lugares` casas tracejadas e `pecas` peças; uma peça em cada lugar e depois tocar no
 * lugar que ficou sem peça. Momento 2: `pecas` peças em fila; contar tocando (uma vez cada), as
 * peças se espalham e vem a pergunta “quantas agora?” com as `cartas`.
 */
const lugaresConfig = z
  .strictObject({
    mechanic: z.literal('aula_lugares'),
    momento,
    pecas: xint(1, 9),
    /** Momento 1: quantos lugares (mais que as peças). */
    lugares: xint(2, 6).optional(),
    /** Momento 2: as cartas da pergunta “quantas peças há?”. */
    cartas: xcartas.optional(),
    card: card.optional(),
  })
  .readonly()
const lugaresPlay = z
  .strictObject({
    mechanic: z.literal('aula_lugares'),
    /** Momento 1: o lugar de cada peça (`null` = ainda embaixo). */
    onde: z.array(xint(0, 5).nullable()).max(9).readonly(),
    /** Momento 1: o lugar que a criança tocou como “o que ficou vazio”. */
    vazio: xint(0, 5).nullable(),
    /** Momento 2: as peças na ordem em que foram contadas. */
    contadas: ids(8),
    /** Momento 2: a carta escolhida. */
    resposta: xint(0, 9).nullable(),
  })
  .readonly()
const lugaresSolution = z
  .strictObject({
    mechanic: z.literal('aula_lugares'),
    /** Momento 2: quantas peças há (as mesmas depois de espalhar). */
    resposta: xint(1, 9).optional(),
    whys: xwhys,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()

const lugares = defineExplorador(
  { config: lugaresConfig, play: lugaresPlay, solution: lugaresSolution },
  {
    label: 'Aula 1 · Um lugar para cada peça',
    guide: {
      skill: 'Um para cada e contar uma vez cada',
      home: 'Ponham um prato para cada pessoa: sobrou ou faltou? Depois contem cinco brinquedos tocando em cada um, espalhem e perguntem: e agora, quantos?',
    },
    configIssue(config) {
      const cartao = semCartao(config)
      if (cartao) return cartao
      if (config.momento === 1) {
        if (config.lugares === undefined || config.cartas)
          return [['lugares'], 'O momento 1 tem lugares e não tem cartas.']
        if (config.lugares <= config.pecas)
          return [['lugares'], 'Precisa sobrar lugar: mais lugares que peças.']
        return null
      }
      if (!config.cartas || config.lugares !== undefined)
        return [['cartas'], 'O momento 2 tem cartas e não tem lugares.']
      if (config.pecas > 5) return [['pecas'], 'A fila cabe até cinco peças.']
      if (!config.cartas.includes(config.pecas))
        return [['cartas'], 'A quantidade de peças precisa estar nas cartas.']
      return null
    },
    solutionIssue(config, solution) {
      if (config.momento === 1)
        return solution.resposta !== undefined || solution.whys?.length
          ? 'O momento 1 não tem resposta de carta.'
          : null
      if (solution.resposta !== config.pecas) return 'A resposta é a quantidade de peças.'
      return whysIssue(config.cartas, solution.resposta, solution.whys)
    },
    initialPlay: (config) => ({
      mechanic: 'aula_lugares',
      onde: config.momento === 1 ? Array(config.pecas).fill(null) : [],
      vazio: null,
      contadas: [],
      resposta: null,
    }),
    playIssue(config, play) {
      if (config.momento === 1) {
        const total = config.lugares ?? 0
        if (play.onde.length !== config.pecas) return 'Peças desconhecidas.'
        if (play.onde.some((lugar) => lugar !== null && lugar >= total))
          return 'Lugar desconhecido.'
        if (!xunique(play.onde.filter((lugar) => lugar !== null)))
          return 'Duas peças no mesmo lugar.'
        if (play.vazio !== null && play.vazio >= total) return 'Lugar desconhecido.'
        if (play.contadas.length || play.resposta !== null) return 'O momento 1 não conta.'
        return null
      }
      if (play.onde.length || play.vazio !== null) return 'O momento 2 não tem lugares.'
      if (play.contadas.some((peca) => peca >= config.pecas)) return 'Peça desconhecida.'
      if (play.resposta !== null && !config.cartas?.includes(play.resposta))
        return 'Carta desconhecida.'
      return null
    },
    answered: (config, play) =>
      config.momento === 1 ? play.vazio !== null : play.resposta !== null,
    evaluate(config, solution, play) {
      if (config.momento === 1) {
        const soltas = play.onde.flatMap((lugar, peca) => (lugar === null ? [`peca-${peca}`] : []))
        if (soltas.length)
          return xnotYet('Leve uma peça para cada lugar.', 'Faltam peças nos lugares.', soltas)
        if (play.vazio === null)
          return xnotYet('Toque no lugar que ficou sem peça.', 'Peças nos lugares.')
        if (play.onde.includes(play.vazio))
          return xnotYet(
            'Esse lugar tem peça. Procure o que ficou vazio.',
            `Tocou o lugar ${play.vazio + 1}, com peça.`,
            [`lugar-${play.vazio}`],
          )
        return xok(solution.explanation, `Achou o lugar vazio (${play.vazio + 1}).`)
      }
      const contou = play.contadas.length
      if (contou < config.pecas)
        return xnotYet(
          'Toque em cada peça para contar. Uma vez cada uma.',
          `Contou ${contou} de ${config.pecas}.`,
        )
      if (play.resposta === null)
        return xnotYet('E agora, quantas peças há?', 'Contou todas; falta a carta.')
      const certo = solution.resposta ?? config.pecas
      if (play.resposta === certo) return xok(solution.explanation, `Carta ${play.resposta}.`)
      return xnotYet(
        porqueDe(solution.whys, play.resposta) ??
          (play.resposta > certo
            ? 'Espalhar não coloca peça nova. Ainda são as mesmas.'
            : 'Espalhar não tira peça. Nenhuma saiu.'),
        `Carta ${play.resposta}.`,
        [`carta-${play.resposta}`],
      )
    },
    hasCheckButton: () => false,
    // O toque no lugar vazio e a carta decidem; levar e contar peças é o componente que guia.
    decides: (config, before, after) =>
      config.momento === 1
        ? after.vazio !== null && after.vazio !== before.vazio
        : after.resposta !== null && after.resposta !== before.resposta,
  },
)

// ── A02 · O que chegou e o que saiu ──
/**
 * O lago com `velhas` pedras; o carrinho traz `novas` de outra cor. Levar as que chegaram para o
 * lago, depois a pergunta (`pergunta`, com as `cartas`). Com `saem` (momento 1) há o segundo
 * passo: levar `saem` pedras de volta ao carrinho (“voltamos a quatro”).
 *
 * As pedras têm ids: `0…velhas−1` começam no lago; `velhas…velhas+novas−1`, no carrinho.
 */
const chegouConfig = z
  .strictObject({
    mechanic: z.literal('aula_chegou'),
    momento,
    velhas: xint(1, 7),
    novas: xint(1, 3),
    /** O segundo passo: quantas pedras vão embora depois da pergunta. */
    saem: xint(1, 3).optional(),
    /** A pergunta depois de juntar (“Quantas pedras agora?”). */
    pergunta: xshortText,
    cartas: xcartas,
    card: card.optional(),
  })
  .readonly()
const chegouPlay = z
  .strictObject({
    mechanic: z.literal('aula_chegou'),
    /** As pedras do carrinho que já foram para o lago, na ordem. */
    chegaram: ids(9),
    resposta: xint(0, 9).nullable(),
    /** As pedras do lago levadas para o carrinho (o segundo passo), na ordem. */
    sairam: ids(9),
  })
  .readonly()
const chegouSolution = z
  .strictObject({
    mechanic: z.literal('aula_chegou'),
    /** Quantas pedras ficam no lago depois de chegar. */
    resposta: xint(1, 9),
    whys: xwhys,
    /** A fala do segundo passo (com `saem`): “Seis! Agora duas vão embora…”. */
    proximo: xshortText.optional(),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()

const chegou = defineExplorador(
  { config: chegouConfig, play: chegouPlay, solution: chegouSolution },
  {
    label: 'Aula 2 · O que chegou e o que saiu',
    guide: {
      skill: 'Juntar o que chegou e tirar o que saiu',
      home: 'Com tampinhas: havia quatro e chegaram duas. Quantas agora? Depois tirem duas: voltou a quatro. Primeiro mostrem o que chegou, depois contem todas.',
    },
    configIssue(config) {
      const cartao = semCartao(config)
      if (cartao) return cartao
      const total = config.velhas + config.novas
      if (total > 8) return [['novas'], 'O lago cabe até oito pedras.']
      if (!config.cartas.includes(total))
        return [['cartas'], 'O total de pedras precisa estar nas cartas.']
      if (config.saem !== undefined && config.saem > config.novas)
        return [['saem'], 'O carrinho leva de volta até as pedras que trouxe.']
      return null
    },
    solutionIssue(config, solution) {
      if (solution.resposta !== config.velhas + config.novas)
        return 'A resposta é o total: as do lago e as que chegaram.'
      if ((config.saem === undefined) !== (solution.proximo === undefined))
        return 'A fala do segundo passo vem junto com as pedras que saem.'
      return whysIssue(config.cartas, solution.resposta, solution.whys)
    },
    initialPlay: () => ({ mechanic: 'aula_chegou', chegaram: [], resposta: null, sairam: [] }),
    playIssue(config, play) {
      const total = config.velhas + config.novas
      if (play.chegaram.some((pedra) => pedra < config.velhas || pedra >= total))
        return 'Essa pedra não estava no carrinho.'
      if (play.resposta !== null && !config.cartas.includes(play.resposta))
        return 'Carta desconhecida.'
      if (play.sairam.length > (config.saem ?? 0)) return 'Saíram pedras demais.'
      const noLago = (pedra: number) => pedra < config.velhas || play.chegaram.includes(pedra)
      if (play.sairam.some((pedra) => pedra >= total || !noLago(pedra)))
        return 'Essa pedra não estava no lago.'
      return null
    },
    answered: (_config, play) => play.resposta !== null,
    evaluate(config, solution, play) {
      if (play.chegaram.length < config.novas)
        return xnotYet(
          'Leve as pedras do carrinho para o lago.',
          `Chegaram ${play.chegaram.length} de ${config.novas}.`,
          ['carrinho'],
        )
      if (play.resposta === null) return xnotYet(config.pergunta, 'Juntou; falta a carta.')
      const r = play.resposta
      if (r !== solution.resposta) {
        // O que o erro deixa de fora acende: todas as pedras (contou só as que chegaram) ou as
        // que chegaram (não juntou).
        const mostra = r === config.novas ? ['todas'] : r === config.velhas ? ['novas'] : []
        return xnotYet(porqueDe(solution.whys, r) ?? 'Conte de novo, uma por uma.', `Carta ${r}.`, [
          `carta-${r}`,
          ...mostra,
        ])
      }
      const saem = config.saem ?? 0
      if (play.sairam.length < saem)
        return xnotYet(
          solution.proximo ?? 'Agora leve pedras para o carrinho.',
          `Carta ${r}. Saíram ${play.sairam.length} de ${saem}.`,
          ['etapa-2'],
        )
      return xok(
        solution.explanation,
        saem ? `Carta ${r}. Saíram ${saem}: ficaram ${r - saem}.` : `Carta ${r}.`,
      )
    },
    hasCheckButton: () => false,
    // A carta decide; no segundo passo, a última pedra que sai decide.
    decides: (config, before, after) =>
      (after.resposta !== null && after.resposta !== before.resposta) ||
      (config.saem !== undefined &&
        after.sairam.length === config.saem &&
        before.sairam.length < config.saem),
  },
)

// ── A03 · Como deixar os grupos iguais ──
/**
 * Dois pratos com `pratos[0]` e `pratos[1]` morangos. Passar morangos de um prato para o outro
 * (arrastar, ou tocar nos morangos e depois no outro prato; vários marcados passam juntos) até os
 * dois ficarem iguais. Cada passagem confere: o Zappy diz se ficou mais diferente ou se passou
 * demais. Os morangos têm ids: `0…a−1` começam no prato 0; `a…a+b−1`, no prato 1.
 */
const iguaisConfig = z
  .strictObject({
    mechanic: z.literal('aula_iguais'),
    momento,
    pratos: z.tuple([xint(1, 9), xint(1, 9)]).readonly(),
    card: card.optional(),
  })
  .readonly()
const iguaisPlay = z
  .strictObject({
    mechanic: z.literal('aula_iguais'),
    /** Em que prato está cada morango (0 = esquerda, 1 = direita). */
    lados: z
      .array(z.union([z.literal(0), z.literal(1)]))
      .max(12)
      .readonly(),
  })
  .readonly()
const iguaisSolution = z
  .strictObject({
    mechanic: z.literal('aula_iguais'),
    /** Quantos ficam em cada prato. */
    cada: xint(1, 6),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()

/** Onde cada morango começa. */
export function aulaIguaisInicio(pratos: readonly [number, number]): (0 | 1)[] {
  return [...Array<0>(pratos[0]).fill(0), ...Array<1>(pratos[1]).fill(1)]
}
/** Quantos morangos há em cada prato. */
export function aulaIguaisContagem(lados: readonly (0 | 1)[]): [number, number] {
  const direita = lados.filter((lado) => lado === 1).length
  return [lados.length - direita, direita]
}
const mexeu = (pratos: readonly [number, number], lados: readonly (0 | 1)[]) => {
  const inicio = aulaIguaisInicio(pratos)
  return lados.some((lado, i) => lado !== inicio[i])
}

const iguais = defineExplorador(
  { config: iguaisConfig, play: iguaisPlay, solution: iguaisSolution },
  {
    label: 'Aula 3 · Como deixar os grupos iguais',
    guide: {
      skill: 'Igualar dois grupos passando de um para o outro',
      home: 'Dois montinhos, de cinco e de três biscoitos: passem um do maior para o menor e confiram fazendo pares, um de cada lado.',
    },
    configIssue(config) {
      const cartao = semCartao(config)
      if (cartao) return cartao
      const [a, b] = config.pratos
      if (a === b) return [['pratos'], 'Os pratos começam diferentes.']
      if ((a + b) % 2) return [['pratos'], 'O total precisa dar dois grupos iguais.']
      if (a + b > 12) return [['pratos'], 'Os pratos cabem até doze morangos.']
      return null
    },
    solutionIssue(config, solution) {
      return solution.cada * 2 === config.pratos[0] + config.pratos[1]
        ? null
        : 'Cada prato fica com a metade do total.'
    },
    initialPlay: (config) => ({ mechanic: 'aula_iguais', lados: aulaIguaisInicio(config.pratos) }),
    playIssue(config, play) {
      return play.lados.length === config.pratos[0] + config.pratos[1]
        ? null
        : 'Morangos desconhecidos.'
    },
    answered: (config, play) => mexeu(config.pratos, play.lados),
    evaluate(config, solution, play) {
      const [e, d] = aulaIguaisContagem(play.lados)
      const summary = `${e} e ${d}.`
      if (e === d && e === solution.cada) return xok(solution.explanation, summary)
      if (!mexeu(config.pratos, play.lados))
        return xnotYet('Leve um morango do prato que tem mais para o que tem menos.', summary)
      const antes = config.pratos[0] - config.pratos[1]
      const agora = e - d
      const maior = agora > 0 ? 'prato-0' : 'prato-1'
      if (Math.sign(agora) !== Math.sign(antes)) {
        const volta = Math.abs(agora) / 2
        return xnotYet(
          `Passou demais: um perde e o outro ganha. Devolva ${volta <= 2 ? `${aulaPalavra(volta)}.` : 'algumas.'}`,
          summary,
          [maior],
        )
      }
      if (Math.abs(agora) > Math.abs(antes))
        return xnotYet('Agora ficou mais diferente. Passe do prato que tem mais.', summary, [maior])
      return xnotYet('Ainda não ficou igual. Passe mais uma.', summary)
    },
    hasCheckButton: () => false,
    // Cada passagem confere (como no protótipo: o Zappy responde a cada morango que passa).
    decides: (_config, before, after) =>
      after.lados.length === before.lados.length &&
      after.lados.some((lado, i) => lado !== before.lados[i]),
  },
)

// ── A04 · A parte que recomeça ──
export const AULA_BLOCO_FIGURAS = ['palma', 'toque', 'sol', 'lua'] as const
export type AulaBlocoFigura = (typeof AULA_BLOCO_FIGURAS)[number]
const figura = z.enum(AULA_BLOCO_FIGURAS)
/** Como o Zappy fala cada figura na sequência (“palma, toque, palma, toque”). */
export const AULA_BLOCO_NOMES: Readonly<Record<AulaBlocoFigura, string>> = {
  palma: 'palma',
  toque: 'toque',
  sol: 'sol',
  lua: 'lua',
}
const lista = (figuras: readonly AulaBlocoFigura[]) =>
  figuras.map((item) => AULA_BLOCO_NOMES[item]).join(', ')

/** O tamanho da parte que recomeça (a menor que se repete), ou `null` se a fila não repete. */
export function aulaBlocoPeriodo(fila: readonly AulaBlocoFigura[]): number | null {
  for (let p = 1; p * 2 <= fila.length; p++)
    if (fila.every((item, i) => i < p || item === fila[i - p])) return p
  return null
}
/** A figura que vem no lugar vazio, depois da fila. */
export function aulaBlocoProxima(fila: readonly AulaBlocoFigura[]): AulaBlocoFigura | null {
  const p = aulaBlocoPeriodo(fila)
  return p === null ? null : (fila[fila.length - p] ?? null)
}

/**
 * A fila de figuras (`fila`) e o lugar vazio no fim; embaixo, a `bandeja` para escolher o que vem
 * (arrastar para o lugar ou tocar). Depois do acerto, o segundo passo: sem `cartas` (momento 1),
 * tocar nas figuras da parte que recomeça; com `cartas` (momento 2), “quantas figuras tem a parte
 * que recomeça?”.
 */
const blocoConfig = z
  .strictObject({
    mechanic: z.literal('aula_bloco'),
    momento,
    fila: z.array(figura).min(4).max(6).readonly(),
    bandeja: z.array(figura).min(2).max(3).refine(xunique).readonly(),
    /** O segundo passo é a pergunta “quantas figuras?” com estas cartas. */
    cartas: xcartas.optional(),
    card: card.optional(),
  })
  .readonly()
const blocoPlay = z
  .strictObject({
    mechanic: z.literal('aula_bloco'),
    /** A figura posta no lugar vazio. */
    escolha: figura.nullable(),
    /** Segundo passo sem cartas: as figuras tocadas (posições na fila, o lugar vazio incluído). */
    parte: ids(6),
    /** Segundo passo com cartas: a carta escolhida. */
    quantas: xint(0, 9).nullable(),
  })
  .readonly()
const blocoSolution = z
  .strictObject({
    mechanic: z.literal('aula_bloco'),
    /** O que vem no lugar vazio. */
    certo: figura,
    /** Quantas figuras tem a parte que recomeça. */
    bloco: xint(2, 3),
    /** A fala do segundo passo (“Isso, palma! Agora toque na parte que recomeça.”). */
    proximo: xshortText,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()

const bloco = defineExplorador(
  { config: blocoConfig, play: blocoPlay, solution: blocoSolution },
  {
    label: 'Aula 4 · A parte que recomeça',
    guide: {
      skill: 'Achar a parte que se repete numa sequência',
      home: 'Façam palma, toque na mesa, palma, toque na mesa… e parem: qual é o próximo? Qual é a parte que recomeça? Inventem outra com sons ou cores.',
    },
    configIssue(config) {
      const cartao = semCartao(config)
      if (cartao) return cartao
      const p = aulaBlocoPeriodo(config.fila)
      if (p === null || p < 2) return [['fila'], 'A fila repete uma parte de duas ou três figuras.']
      const proxima = aulaBlocoProxima(config.fila)
      if (!proxima || !config.bandeja.includes(proxima))
        return [['bandeja'], 'A figura que vem precisa estar na bandeja.']
      if (config.cartas && !config.cartas.includes(p))
        return [['cartas'], 'O tamanho da parte precisa estar nas cartas.']
      return null
    },
    solutionIssue(config, solution) {
      if (solution.certo !== aulaBlocoProxima(config.fila))
        return 'A figura certa é a que recomeça.'
      if (solution.bloco !== aulaBlocoPeriodo(config.fila))
        return 'O bloco é a parte que se repete.'
      return null
    },
    initialPlay: () => ({ mechanic: 'aula_bloco', escolha: null, parte: [], quantas: null }),
    playIssue(config, play) {
      if (play.escolha !== null && !config.bandeja.includes(play.escolha))
        return 'Figura desconhecida.'
      if (play.parte.some((i) => i > config.fila.length)) return 'Figura desconhecida.'
      if (config.cartas) {
        if (play.parte.length) return 'Com cartas, não se tocam figuras.'
        if (play.quantas !== null && !config.cartas.includes(play.quantas))
          return 'Carta desconhecida.'
      } else if (play.quantas !== null) return 'Sem cartas, sem carta escolhida.'
      if ((play.parte.length || play.quantas !== null) && play.escolha === null)
        return 'Primeiro o lugar vazio.'
      if (play.parte.length > (aulaBlocoPeriodo(config.fila) ?? 0)) return 'Figuras demais.'
      return null
    },
    answered: (_config, play) => play.escolha !== null,
    evaluate(config, solution, play) {
      if (play.escolha === null)
        return xnotYet('Leve uma figura para o lugar vazio.', 'Lugar vazio.', ['vazio'])
      if (play.escolha !== solution.certo)
        return xnotYet(
          `Vamos do começo: ${lista(config.fila)}... e agora?`,
          `Escolheu ${AULA_BLOCO_NOMES[play.escolha]}.`,
          ['vazio', 'pisca'],
        )
      const p = solution.bloco
      const toda = [...config.fila, play.escolha]
      if (config.cartas) {
        const q = play.quantas
        if (q === null) return xnotYet(solution.proximo, 'Acertou a figura.', ['etapa-2'])
        if (q === p) return xok(solution.explanation, `Carta ${q}.`)
        // A moldura vermelha mostra a parte que ela escolheu; pisca o que a desmente.
        const pisca = q < p ? q : p
        return xnotYet(
          q < p
            ? `Só ${lista(toda.slice(0, q))} não recomeça: depois vem ${AULA_BLOCO_NOMES[toda[q] ?? solution.certo]}.`
            : `${maiuscula(lista(toda.slice(0, q)))} já começou de novo.`,
          `Carta ${q}.`,
          ['etapa-2', `carta-${q}`, `moldura-0-${q - 1}`, `fila-${pisca}`],
        )
      }
      if (play.parte.length < p)
        return xnotYet(solution.proximo, 'Acertou a figura.', [
          'etapa-2',
          ...play.parte.map((i) => `fila-${i}`),
        ])
      const parte = [...play.parte].sort((x, y) => x - y)
      const marcas = ['etapa-2', ...parte.map((i) => `fila-${i}`)]
      const inicio = parte[0] ?? 0
      const summary = `Tocou ${parte.map((i) => i + 1).join(' e ')}.`
      if (parte.some((i, k) => i !== inicio + k))
        return xnotYet(`Toque em ${aulaPalavra(p)} figuras juntinhas.`, summary, marcas)
      if (inicio % p)
        return xnotYet(
          `${maiuscula(lista(parte.map((i) => toda[i] ?? solution.certo)))}? A parte começa do começo: ${lista(toda.slice(0, p))}.`,
          summary,
          marcas,
        )
      return xok(solution.explanation, summary)
    },
    hasCheckButton: () => false,
    // A figura no lugar vazio, a última figura da parte e a carta decidem.
    decides(config, before, after) {
      if (after.escolha !== null && after.escolha !== before.escolha) return true
      if (after.quantas !== null && after.quantas !== before.quantas) return true
      const p = aulaBlocoPeriodo(config.fila) ?? 0
      return (
        after.parte.length === p &&
        (before.parte.length !== p || after.parte.some((i, k) => i !== before.parte[k]))
      )
    },
  },
)

export const A1_MECHANICS = ['aula_lugares', 'aula_chegou', 'aula_iguais', 'aula_bloco'] as const
export const A1_CONFIGS = [lugaresConfig, chegouConfig, iguaisConfig, blocoConfig] as const
export const A1_PLAYS = [lugaresPlay, chegouPlay, iguaisPlay, blocoPlay] as const
export const A1_SOLUTIONS = [
  lugaresSolution,
  chegouSolution,
  iguaisSolution,
  blocoSolution,
] as const
export const A1_LOGICA = {
  aula_lugares: lugares,
  aula_chegou: chegou,
  aula_iguais: iguais,
  aula_bloco: bloco,
} as const
