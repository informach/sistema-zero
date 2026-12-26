import { readValues } from '../../state/idbTransaction'
import { projectBlocksKey } from '../../state/projectStorageKeys'
import { isRegionalProjectScope, type ProjectStorageScope } from '../../state/projectStorageRuntime'
import type { ProjectSummary } from '../../state/projectSummary'
import { readRetainedManifest, readRetainedParts } from '../../state/retainedProjectStore'

/**
 * Onde o jogo acontece, para a figura e o selo dos jogos sem capa até o Explorador: as mesmas palavras
 * de "Onde vai ser o seu jogo?". O palco mora nos dados da Cena Viva (`blocksState.szCenaViva.palco`,
 * a partição de blocos), que o resumo da lista não lê; este leitor busca só essa partição.
 */
export type LugarDoJogo = 'palco' | 'mesa' | 'outro'

/** O palco guardado num registro da partição de blocos (`{ id, blocksState }`). */
export function lugarDoRegistro(record: unknown): LugarDoJogo {
  if (!record || typeof record !== 'object') return 'outro'
  const blocksState = (record as { blocksState?: unknown }).blocksState
  if (!blocksState || typeof blocksState !== 'object') return 'outro'
  const stage = (blocksState as { szCenaViva?: unknown }).szCenaViva
  if (!stage || typeof stage !== 'object') return 'outro'
  return (stage as { palco?: unknown }).palco === '3d' ? 'mesa' : 'palco'
}

/** Só o JavaScript clássico pode ser da Cena Viva; o resto é "Outro jogo" sem ler nada. */
export function temLugar(summary: ProjectSummary): boolean {
  return summary.programmingLanguage !== 'python' && summary.kind !== 'pro'
}

/**
 * O lugar de cada jogo, numa leitura só do IndexedDB para os projetos de antes e uma por projeto no
 * armazenamento regional. Falha de leitura vira "Outro jogo" (o selo nunca impede de abrir).
 */
export async function lerLugares(
  summaries: readonly ProjectSummary[],
  scope: ProjectStorageScope,
): Promise<Map<string, LugarDoJogo>> {
  const out = new Map<string, LugarDoJogo>()
  const wanted = summaries.filter((summary) => {
    if (temLugar(summary)) return true
    out.set(summary.id, 'outro')
    return false
  })
  const legacy: string[] = []
  if (isRegionalProjectScope(scope)) {
    for (const summary of wanted) {
      try {
        const manifest = await readRetainedManifest(scope, summary.id)
        if (!manifest) {
          legacy.push(summary.id)
          continue
        }
        if (manifest.deleted) continue
        const { blocks } = await readRetainedParts(scope, manifest, ['blocks'])
        out.set(summary.id, lugarDoRegistro(blocks))
      } catch {
        out.set(summary.id, 'outro')
      }
    }
  } else {
    for (const summary of wanted) legacy.push(summary.id)
  }
  if (legacy.length > 0) {
    try {
      const values = await readValues(
        scope.store,
        legacy.map((id) => projectBlocksKey(id)),
      )
      legacy.forEach((id, index) => {
        out.set(id, lugarDoRegistro(values[index]))
      })
    } catch {
      for (const id of legacy) out.set(id, 'outro')
    }
  }
  return out
}
