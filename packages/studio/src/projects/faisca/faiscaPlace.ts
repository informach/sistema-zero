import { readValues } from '../../state/idbTransaction'
import { projectBlocksKey } from '../../state/projectStorageKeys'
import { isRegionalProjectScope, type ProjectStorageScope } from '../../state/projectStorageRuntime'
import type { ProjectSummary } from '../../state/projectSummary'
import { readRetainedManifest, readRetainedParts } from '../../state/retainedProjectStore'

/**
 * Onde o jogo acontece, para o selo do ladrilho da Faísca (galeria do Estúdio da Faísca,
 * 18/12/2026): "No palco", "Na mesa 3D" ou "Outro jogo", as MESMAS palavras da escolha do palco
 * (`CENA_VIVA_START_CHOICES`). O palco mora nos dados da Cena Viva (`blocksState.szCenaViva.palco`,
 * a partição de blocos), que o resumo da lista não lê; este leitor busca só essa partição, só na
 * galeria da Faísca (pedaço sob demanda) e sem mudar o formato do projeto.
 */
export type FaiscaGamePlace = 'palco' | 'mesa' | 'outro'

/** O palco guardado num registro da partição de blocos (`{ id, blocksState }`). */
export function faiscaPlaceOfBlocksRecord(record: unknown): FaiscaGamePlace {
  if (!record || typeof record !== 'object') return 'outro'
  const blocksState = (record as { blocksState?: unknown }).blocksState
  if (!blocksState || typeof blocksState !== 'object') return 'outro'
  const stage = (blocksState as { szCenaViva?: unknown }).szCenaViva
  if (!stage || typeof stage !== 'object') return 'outro'
  return (stage as { palco?: unknown }).palco === '3d' ? 'mesa' : 'palco'
}

/** Só o JavaScript clássico pode ser da Cena Viva; o resto é "Outro jogo" sem ler nada. */
export function faiscaPlaceNeedsRead(summary: ProjectSummary): boolean {
  return summary.programmingLanguage !== 'python' && summary.kind !== 'pro'
}

/**
 * O lugar de cada jogo, numa leitura só do IndexedDB para os projetos de antes e uma por projeto no
 * armazenamento regional. Falha de leitura vira "Outro jogo" (o selo nunca impede de abrir).
 */
export async function readFaiscaPlaces(
  summaries: readonly ProjectSummary[],
  scope: ProjectStorageScope,
): Promise<Map<string, FaiscaGamePlace>> {
  const out = new Map<string, FaiscaGamePlace>()
  const wanted = summaries.filter((summary) => {
    if (faiscaPlaceNeedsRead(summary)) return true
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
        out.set(summary.id, faiscaPlaceOfBlocksRecord(blocks))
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
        out.set(id, faiscaPlaceOfBlocksRecord(values[index]))
      })
    } catch {
      for (const id of legacy) out.set(id, 'outro')
    }
  }
  return out
}
