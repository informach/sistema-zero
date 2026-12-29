import type { FaiscaGameConfig, FaiscaGameSolution } from '../schemas'
import type { AulaFaiscaMomento } from './aulas-tipos'

/**
 * O caso próprio do Visionário (revisão dos vídeos e dos jogos de 22/12/2026). Os protótipos do
 * Visionário (`wr1-aulas.ts` a `wr4-aulas.ts`, `w1-aulas.ts` a `w4-aulas.ts`) partiam do momento do
 * Arquiteto (protótipo) ou do Inventor com os mesmos números, e o Realizador parte desses
 * protótipos. O caso troca, só no Visionário, o que depende dos números: a fala do começo
 * (`prompt`), as dicas, os campos da config e da solução da mecânica (mesclados por cima, campo a
 * campo, como o `CasoDoArquiteto`), a previsão e a fronteira (a afirmação, os três casos, o caso que
 * testa de verdade e as três condições). O brinquedo, a mecânica e a ideia da aula continuam.
 */

/** A previsão: a pergunta, os botões e qual deles acontece de fato. */
export type PreverDoVisionario = Readonly<{
  pergunta: string
  opcoes: readonly string[]
  certo: number
}>

/**
 * A fronteira: a afirmação que parece valer sempre, o pedido que abre (se houver), os três casos
 * (texto e fala), o caso que testa de verdade, a pergunta da condição, as três condições (texto e
 * porquê; o porquê da certa fica vazio: a fala dela é a da festa, `explanation`) e a certa.
 */
export type FronteiraDoVisionario = Readonly<{
  afirmacao: string
  pedido?: string
  casos: readonly Readonly<{ t: string; fala: string }>[]
  casoCerto: number
  pergunta: string
  condicoes: readonly Readonly<{ t: string; porque: string }>[]
  certa: number
}>

export type CasoDoVisionario = Readonly<{
  prompt?: string
  hints?: readonly string[]
  /** Campos da config da mecânica que mudam (mesclados por cima do protótipo). */
  config?: Readonly<Record<string, unknown>>
  /** Campos da solução que mudam, recalculados pela mecânica (mesclados por cima do protótipo). */
  solution?: Readonly<Record<string, unknown>>
  prever?: PreverDoVisionario
  fronteira?: FronteiraDoVisionario
}>

/** Os casos de um grupo de aulas: `null` deixa o momento do protótipo como está. */
export type CasosDoVisionario = Readonly<
  Record<number, readonly [CasoDoVisionario | null, CasoDoVisionario | null]>
>

type Solucao = Readonly<{
  explanation?: string
  fronteira?: Readonly<{ certa: number; falas: readonly string[] }>
}>

/** O momento do protótipo com o caso próprio do Visionário. */
export function comCasoDoVisionario(
  base: AulaFaiscaMomento,
  caso: CasoDoVisionario | null,
): AulaFaiscaMomento {
  if (!caso) return base
  const config: Record<string, unknown> = { ...base.config, ...caso.config }
  const solution: Record<string, unknown> = { ...base.solution, ...caso.solution }
  const explanation = (solution as Solucao).explanation ?? ''
  if (caso.prever) {
    config.previsao = { pergunta: caso.prever.pergunta, opcoes: caso.prever.opcoes }
    solution.previsao = caso.prever.certo
  }
  if (caso.fronteira) {
    const f = caso.fronteira
    config.fronteira = {
      afirmacao: f.afirmacao,
      ...(f.pedido ? { pedido: f.pedido } : {}),
      casos: f.casos.map((c) => c.t),
      pergunta: f.pergunta,
      condicoes: f.condicoes.map((c) => c.t),
    }
    solution.fronteira = {
      caso: f.casoCerto,
      falasCasos: f.casos.map((c) => c.fala),
      certa: f.certa,
      falas: f.condicoes.map((c, i) => (i === f.certa ? explanation : c.porque)),
    }
  } else if (caso.solution && 'explanation' in caso.solution) {
    // A fala da condição certa é a da festa: acompanha a `explanation` nova.
    const fronteira = (base.solution as Solucao).fronteira
    if (fronteira)
      solution.fronteira = {
        ...fronteira,
        falas: fronteira.falas.map((fala, i) => (i === fronteira.certa ? explanation : fala)),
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

/** O catálogo do Visionário: os protótipos com os casos próprios e o "No vídeo:" dos vídeos do Visionário. */
export function comCasosDoVisionario(
  base: Readonly<Record<number, readonly [AulaFaiscaMomento, AulaFaiscaMomento]>>,
  casos: CasosDoVisionario,
  rever: Readonly<Record<number, readonly [string, string]>>,
): Readonly<Record<number, readonly [AulaFaiscaMomento, AulaFaiscaMomento]>> {
  for (const aula of Object.keys(casos))
    if (!base[Number(aula)])
      throw new Error(`Caso do Visionário para uma aula que não existe: ${aula}.`)
  return Object.fromEntries(
    Object.entries(base).map(([aula, par]) => {
      const n = Number(aula)
      const [c1, c2] = casos[n] ?? [null, null]
      const [r1, r2] = rever[n] ?? [par[0].rever, par[1].rever]
      return [
        n,
        [
          { ...comCasoDoVisionario(par[0], c1), rever: r1 },
          { ...comCasoDoVisionario(par[1], c2), rever: r2 },
        ] as const,
      ]
    }),
  )
}
