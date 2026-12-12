import { generateProjectFilesWithMap } from '#generators'
import type { JSStatement, SZIRV2 } from '#ir'
import type { Project } from '../core/project'
import { blockGenerationInput } from '../state/blockGenerationInput'

/**
 * "Testar só esta parte" (o Inventor, proposta visual de 11/12/2026, prancha F1): a prévia roda o
 * jogo com SÓ as pilhas de uma parte ligadas. É uma variante de sessão: nada é gravado no projeto,
 * e `buildIR`, o gerador e a gravação ficam como estão. O filtro mexe só nas pilhas que podem sair
 * (os filhos das áreas Eventos e Laços e os roteiros da Cena Viva); a Estrutura, a Aparência, os
 * moldes, o "Ao iniciar", as extensões e o código avançado continuam.
 */
export interface TrialRun {
  projectId: string
  /** O nome da parte, para a faixa do palco. */
  parte: string
  /** Os ids dos blocos raiz das pilhas da parte. */
  rootIds: readonly string[]
}

type ComId = JSStatement & { __id?: string; scripts?: unknown }

function comRoteirosDaParte(lista: readonly JSStatement[], manter: ReadonlySet<string>) {
  return lista.map((statement) => {
    const st = statement as ComId
    if (st.type !== 'cv:scene' || !Array.isArray(st.scripts)) return statement
    const scripts = (st.scripts as { __id?: string }[]).filter(
      (script) => typeof script?.__id === 'string' && manter.has(script.__id),
    )
    return { ...st, scripts } as JSStatement
  })
}

function pilhaDaParte(statement: JSStatement, manter: ReadonlySet<string>): boolean {
  if (statement.type === 'rawJS') return true
  const id = (statement as ComId).__id
  return typeof id === 'string' && manter.has(id)
}

/** A IR com só as pilhas da parte em Eventos, Laços e na Cena Viva. */
export function filtrarParaTeste(ir: SZIRV2, rootIds: readonly string[]): SZIRV2 {
  const manter = new Set(rootIds)
  const { behavior } = ir
  return {
    ...ir,
    behavior: {
      ...behavior,
      ...(behavior.molds ? { molds: comRoteirosDaParte(behavior.molds, manter) } : {}),
      start: comRoteirosDaParte(behavior.start, manter),
      events: comRoteirosDaParte(
        behavior.events.filter((st) => pilhaDaParte(st, manter)),
        manter,
      ),
      loops: comRoteirosDaParte(
        behavior.loops.filter((st) => pilhaDaParte(st, manter)),
        manter,
      ),
    },
  }
}

/**
 * As peças do teste da parte que o painel de blocos registra no `uiStore` (`testeDaParte`): ele já
 * carrega o gerador, então a prévia e as partes usam o teste sem pôr o gerador na abertura do modo
 * Blocos (o teto de arquivos de `initialBundleBudget.test.ts`).
 */
export interface TesteDaParte {
  script: typeof scriptDoTeste
  pilhaEscolhida: () => { id: string; titulo: string } | null
  acender: (ids: readonly string[]) => void
}

/** Por que a parte não pode ser testada sozinha neste projeto. */
export type MotivoSemTeste = 'sem-blocos' | 'inline' | 'multiplayer' | 'diferente' | 'sem-pilhas'

/**
 * O `script.js` do teste da parte, ou o motivo de não dar. Só vale quando o script salvo é o que os
 * blocos geram hoje (na Ponte, com o código adiantado, o salvo pode ser outro): senão o teste
 * rodaria um jogo diferente do que a criança vê.
 */
export function scriptDoTeste(
  project: Project | null,
  rootIds: readonly string[],
): { js: string } | { motivo: MotivoSemTeste } {
  if (!project?.ir || project.kind === 'pro') return { motivo: 'sem-blocos' }
  if (rootIds.length === 0) return { motivo: 'sem-pilhas' }
  if (project.multiplayer) return { motivo: 'multiplayer' }
  if (project.ir.htmlShell?.jsPlacement?.startsWith('inline')) return { motivo: 'inline' }
  try {
    const entrada = blockGenerationInput(project.ir as SZIRV2, project, false)
    const inteiro = generateProjectFilesWithMap(entrada).files['script.js']
    if (inteiro !== (project.files['script.js'] ?? '')) return { motivo: 'diferente' }
    const js = generateProjectFilesWithMap({
      ...entrada,
      ir: filtrarParaTeste(entrada.ir, rootIds),
    }).files['script.js']
    return { js }
  } catch {
    return { motivo: 'diferente' }
  }
}
