import type { FaiscaGameConfig, FaiscaGameSolution } from '../schemas'
import type { AulaFaiscaMomento } from './aulas-tipos'

/**
 * O caso próprio do Realizador (revisão dos vídeos e dos jogos de 22/12/2026). Os protótipos do
 * Realizador (`rr1-aulas.ts` a `rr4-aulas.ts`, `y1-aulas.ts` a `y3-aulas.ts`, reunidos em
 * `AULAS_REALIZADOR_BASE`) partiam do momento do Visionário, do Arquiteto ou do Inventor com os
 * mesmos números. O caso troca, só no Realizador, o que depende dos números: a fala do começo
 * (`prompt`), as dicas, os campos da config e da solução da mecânica (mesclados por cima, campo a
 * campo, como o `CasoDoVisionario`), a previsão e a situação nova (o caso do dia a dia adulto, os
 * três caminhos, o caminho que usa a mesma matemática e as três razões). O brinquedo, a mecânica e
 * a ideia da aula continuam.
 */

/** A previsão: a pergunta, os botões e qual deles acontece de fato. */
export type PreverDoRealizador = Readonly<{
  pergunta: string
  opcoes: readonly string[]
  certo: number
}>

/**
 * A situação nova: o caso do dia a dia adulto, o pedido que abre (se houver), os três caminhos
 * (texto e fala), o caminho que usa a mesma matemática da aula, a pergunta da razão, as três razões
 * (texto e porquê; o porquê da certa fica vazio: a fala dela é a da festa, `explanation`) e a certa.
 */
export type SituacaoDoRealizador = Readonly<{
  contexto: string
  pedido?: string
  metodos: readonly Readonly<{ t: string; fala: string }>[]
  metodoCerto: number
  pergunta: string
  razoes: readonly Readonly<{ t: string; porque: string }>[]
  certa: number
}>

export type CasoDoRealizador = Readonly<{
  prompt?: string
  hints?: readonly string[]
  /** Campos da config da mecânica que mudam (mesclados por cima do protótipo). */
  config?: Readonly<Record<string, unknown>>
  /** Campos da solução que mudam, recalculados pela mecânica (mesclados por cima do protótipo). */
  solution?: Readonly<Record<string, unknown>>
  prever?: PreverDoRealizador
  situacao?: SituacaoDoRealizador
}>

/** Os casos de um grupo de aulas: `null` deixa o momento do protótipo como está. */
export type CasosDoRealizador = Readonly<
  Record<number, readonly [CasoDoRealizador | null, CasoDoRealizador | null]>
>

type Solucao = Readonly<{
  explanation?: string
  situacao?: Readonly<{
    metodo: number
    falasMetodos: readonly string[]
    certa: number
    falas: readonly string[]
  }>
}>

/** O momento do protótipo com o caso próprio do Realizador. */
export function comCasoDoRealizador(
  base: AulaFaiscaMomento,
  caso: CasoDoRealizador | null,
): AulaFaiscaMomento {
  if (!caso) return base
  const config: Record<string, unknown> = { ...base.config, ...caso.config }
  const solution: Record<string, unknown> = { ...base.solution, ...caso.solution }
  const explanation = (solution as Solucao).explanation ?? ''
  if (caso.prever) {
    config.previsao = { pergunta: caso.prever.pergunta, opcoes: caso.prever.opcoes }
    solution.previsao = caso.prever.certo
  }
  if (caso.situacao) {
    const s = caso.situacao
    config.situacao = {
      contexto: s.contexto,
      ...(s.pedido ? { pedido: s.pedido } : {}),
      metodos: s.metodos.map((m) => m.t),
      pergunta: s.pergunta,
      razoes: s.razoes.map((r) => r.t),
    }
    solution.situacao = {
      metodo: s.metodoCerto,
      falasMetodos: s.metodos.map((m) => m.fala),
      certa: s.certa,
      falas: s.razoes.map((r, i) => (i === s.certa ? explanation : r.porque)),
    }
  } else if (caso.solution && 'explanation' in caso.solution) {
    // A fala da razão certa é a da festa: acompanha a `explanation` nova.
    const situacao = (base.solution as Solucao).situacao
    if (situacao)
      solution.situacao = {
        ...situacao,
        falas: situacao.falas.map((fala, i) => (i === situacao.certa ? explanation : fala)),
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

/** O catálogo do Realizador: os protótipos com os casos próprios e o "No vídeo:" dos vídeos do Realizador. */
export function comCasosDoRealizador(
  base: Readonly<Record<number, readonly [AulaFaiscaMomento, AulaFaiscaMomento]>>,
  casos: CasosDoRealizador,
  rever: Readonly<Record<number, readonly [string, string]>>,
): Readonly<Record<number, readonly [AulaFaiscaMomento, AulaFaiscaMomento]>> {
  for (const aula of Object.keys(casos))
    if (!base[Number(aula)])
      throw new Error(`Caso do Realizador para uma aula que não existe: ${aula}.`)
  return Object.fromEntries(
    Object.entries(base).map(([aula, par]) => {
      const n = Number(aula)
      const [c1, c2] = casos[n] ?? [null, null]
      const [r1, r2] = rever[n] ?? [par[0].rever, par[1].rever]
      return [
        n,
        [
          { ...comCasoDoRealizador(par[0], c1), rever: r1 },
          { ...comCasoDoRealizador(par[1], c2), rever: r2 },
        ] as const,
      ]
    }),
  )
}
