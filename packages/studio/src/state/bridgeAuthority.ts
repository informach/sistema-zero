import type { EditableStudioProject as Project } from '../core/editableProject'
import { withoutProjectSession } from '../core/projectSession'

/** Python drafts are recoverable per-file buffers, not stale JavaScript projections. */
export function hasStaleJavaScriptBridgeBlocks(
  project: Pick<Project, 'kind' | 'programmingLanguage' | 'bridgeCodeAhead'>,
): boolean {
  return (
    project.programmingLanguage !== 'python' &&
    project.kind !== 'pro' &&
    project.bridgeCodeAhead === true
  )
}

/**
 * Snapshot seguro para persistência/host quando o texto da Ponte ainda está à
 * frente do reverse-parse. IR e blocos são derivados antigos nesse intervalo e
 * não podem atravessar a fronteira junto do código novo. Os dados de uma sala Multiplayer
 * também nunca a atravessam (nuvem, app que abriga o Estúdio e gravação).
 */
export function snapshotProjectWithCurrentAuthority(project: Project): Project {
  const current = withoutProjectSession(project)
  if (!hasStaleJavaScriptBridgeBlocks(current)) return current
  return { ...current, ir: null, blocksState: null }
}
