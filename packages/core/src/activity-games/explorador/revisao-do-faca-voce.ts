import type { FaiscaGameConfig, FaiscaGameSolution } from '../schemas'
import type { AulaFaiscaMomento } from './aulas-tipos'

/**
 * A revisão do "Faça você" de 22/12/2026 (a régua da Faísca levada às outras faixas, ver
 * `docs/aulas-interativas/REVISAO-DAS-EXPERIENCIAS.md`): o que muda num momento do curso, por cima do
 * momento de antes. Usada pelo Construtor e pelo Inventor, cujos momentos são a base de outras faixas
 * (o Inventor parte do Construtor; o Arquiteto, o Visionário e o Realizador partem dos dois): a
 * revisão muda o curso da faixa e deixa a base, que as outras faixas leem, como estava.
 *
 * `prompt`, `hints` e `rever` trocam inteiros; `config` e `solution` são mesclados campo a campo (um
 * campo com lista ou objeto troca inteiro). A mecânica e o momento não mudam.
 */
export type RevisaoDoMomento = Readonly<{
  prompt?: string
  hints?: readonly string[]
  rever?: string
  config?: Readonly<Record<string, unknown>>
  solution?: Readonly<Record<string, unknown>>
}>

/** As revisões de uma faixa, pela aula: `null` no momento que não muda. */
export type RevisaoDaFaixa = Readonly<
  Record<number, readonly [RevisaoDoMomento | null, RevisaoDoMomento | null]>
>

type Catalogo = Readonly<Record<number, readonly [AulaFaiscaMomento, AulaFaiscaMomento]>>

function comRevisao(
  momento: AulaFaiscaMomento,
  revisao: RevisaoDoMomento | null,
): AulaFaiscaMomento {
  if (!revisao) return momento
  for (const campo of ['mechanic', 'momento'] as const) {
    if (revisao.config && campo in revisao.config)
      throw new Error(`A revisão não muda o campo ${campo} da config.`)
    if (revisao.solution && campo in revisao.solution)
      throw new Error(`A revisão não muda o campo ${campo} da solução.`)
  }
  return {
    ...momento,
    ...(revisao.prompt ? { prompt: revisao.prompt } : {}),
    ...(revisao.hints ? { hints: revisao.hints } : {}),
    ...(revisao.rever ? { rever: revisao.rever } : {}),
    config: { ...momento.config, ...revisao.config } as FaiscaGameConfig,
    solution: { ...momento.solution, ...revisao.solution } as FaiscaGameSolution,
  }
}

/** O catálogo do curso: a base com a revisão do "Faça você" por cima. */
export function comRevisaoDoFacaVoce(base: Catalogo, revisao: RevisaoDaFaixa): Catalogo {
  for (const aula of Object.keys(revisao))
    if (!base[Number(aula)]) throw new Error(`Revisão para uma aula que não existe: ${aula}.`)
  return Object.fromEntries(
    Object.entries(base).map(([aula, par]) => {
      const [r1, r2] = revisao[Number(aula)] ?? [null, null]
      return [Number(aula), [comRevisao(par[0], r1), comRevisao(par[1], r2)] as const]
    }),
  )
}
