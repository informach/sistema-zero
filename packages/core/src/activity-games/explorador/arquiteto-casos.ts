import type { FaiscaGameConfig, FaiscaGameSolution } from '../schemas'
import type { AulaFaiscaMomento } from './aulas-tipos'

/**
 * O caso próprio do Arquiteto (revisão dos vídeos e dos jogos de 22/12/2026). Os protótipos do
 * Arquiteto (`qr1-aulas.ts` a `qr3-aulas.ts`, `q1-aulas.ts`, `q2-aulas.ts`) partiam do momento do
 * Inventor ou do Construtor com os mesmos números, e o Visionário e o Realizador partem desses
 * protótipos. O caso troca, só no Arquiteto, o que depende dos números: a fala do começo
 * (`prompt`), as dicas, os campos da config e da solução da mecânica (mesclados por cima, campo a
 * campo, como o `CasoProprio` do Inventor), a previsão e a revisão da solução do colega. O
 * brinquedo, a mecânica e a ideia da aula continuam.
 */

/** A previsão: a pergunta, os botões e qual deles acontece de fato. */
export type PreverDoArquiteto = Readonly<{
  pergunta: string
  opcoes: readonly string[]
  certo: number
}>

/**
 * A revisão da solução de um colega: o título, o pedido (se houver), as linhas, a errada, a fala
 * de cada linha (a da errada vazia), a pergunta da correção, o cartão certo e os três cartões
 * (texto e porquê; o porquê do certo fica vazio: a fala dele é a da festa, `explanation`).
 */
export type RevisarDoArquiteto = Readonly<{
  titulo: string
  pedido?: string
  linhas: readonly string[]
  errada: number
  falasLinhas: readonly string[]
  pergunta: string
  certo: number
  cartoes: readonly (readonly [texto: string, porque: string])[]
}>

export type CasoDoArquiteto = Readonly<{
  prompt?: string
  hints?: readonly string[]
  /** Campos da config da mecânica que mudam (mesclados por cima do protótipo). */
  config?: Readonly<Record<string, unknown>>
  /** Campos da solução que mudam, recalculados pela mecânica (mesclados por cima do protótipo). */
  solution?: Readonly<Record<string, unknown>>
  prever?: PreverDoArquiteto
  revisar?: RevisarDoArquiteto
}>

/** Os casos de um grupo de aulas: `null` deixa o momento do protótipo como está. */
export type CasosDoArquiteto = Readonly<
  Record<number, readonly [CasoDoArquiteto | null, CasoDoArquiteto | null]>
>

type Solucao = Readonly<{
  explanation?: string
  revisao?: Readonly<{ certo: number; falas: readonly string[] }>
}>

/** O momento do protótipo com o caso próprio do Arquiteto. */
export function comCasoDoArquiteto(
  base: AulaFaiscaMomento,
  caso: CasoDoArquiteto | null,
): AulaFaiscaMomento {
  if (!caso) return base
  const config: Record<string, unknown> = { ...base.config, ...caso.config }
  const solution: Record<string, unknown> = { ...base.solution, ...caso.solution }
  const explanation = (solution as Solucao).explanation ?? ''
  if (caso.prever) {
    config.previsao = { pergunta: caso.prever.pergunta, opcoes: caso.prever.opcoes }
    solution.previsao = caso.prever.certo
  }
  if (caso.revisar) {
    const r = caso.revisar
    config.revisao = {
      titulo: r.titulo,
      ...(r.pedido ? { pedido: r.pedido } : {}),
      linhas: r.linhas,
      pergunta: r.pergunta,
      itens: r.cartoes.map(([texto]) => texto),
    }
    solution.revisao = {
      errada: r.errada,
      falasLinhas: r.falasLinhas,
      certo: r.certo,
      falas: r.cartoes.map(([, porque], i) => (i === r.certo ? explanation : porque)),
    }
  } else if (caso.solution && 'explanation' in caso.solution) {
    // A fala da correção certa é a da festa: acompanha a `explanation` nova.
    const revisao = (base.solution as Solucao).revisao
    if (revisao)
      solution.revisao = {
        ...revisao,
        falas: revisao.falas.map((fala, i) => (i === revisao.certo ? explanation : fala)),
      }
  }
  return {
    ...base,
    ...(caso.prompt ? { prompt: caso.prompt } : {}),
    ...(caso.hints ? { hints: caso.hints } : {}),
    config: config as FaiscaGameConfig,
    solution: solution as FaiscaGameSolution,
  }
}

/** O catálogo do Arquiteto: os protótipos com os casos próprios e o "No vídeo:" dos vídeos do Arquiteto. */
export function comCasosDoArquiteto(
  base: Readonly<Record<number, readonly [AulaFaiscaMomento, AulaFaiscaMomento]>>,
  casos: CasosDoArquiteto,
  rever: Readonly<Record<number, readonly [string, string]>>,
): Readonly<Record<number, readonly [AulaFaiscaMomento, AulaFaiscaMomento]>> {
  for (const aula of Object.keys(casos))
    if (!base[Number(aula)])
      throw new Error(`Caso do Arquiteto para uma aula que não existe: ${aula}.`)
  return Object.fromEntries(
    Object.entries(base).map(([aula, par]) => {
      const n = Number(aula)
      const [c1, c2] = casos[n] ?? [null, null]
      const [r1, r2] = rever[n] ?? [par[0].rever, par[1].rever]
      return [
        n,
        [
          { ...comCasoDoArquiteto(par[0], c1), rever: r1 },
          { ...comCasoDoArquiteto(par[1], c2), rever: r2 },
        ] as const,
      ]
    }),
  )
}
