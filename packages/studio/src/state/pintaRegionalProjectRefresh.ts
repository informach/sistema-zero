import { isLessonStudioProjectId } from '@sistemazero/core/studio/lesson-project-id'
import { type EditableStudioProject, isPythonProject } from '../core/editableProject'
import { preparePintaProjectForTarget } from '../core/pintaMaterialTarget'
import { type PintaRegionalMarker, pintaRegionalMarkerOf } from '../core/pintaRegionalMaterial'
import { admitRegionalProjectAssets } from '../core/pintaRegionalProjectAdmission'
import { checkRegionalProjectPixels } from '../core/pintaRegionalProjectPixels'
import { PRIVATE_REGIONAL_PROJECT, UNSUPPORTED_PINTA_REGION } from '../core/pintaRegionalReference'
import { sanitizeProjectAssets } from '../core/projectAssets'
import { isDocumentRecord } from '../core/projectDocument'
import { assertProjectContentPreserved } from '../core/projectDocumentGuards'
import { regionalJavaScriptEngine } from '../runtime/javascript/pintaRegionalMaterials'
import {
  loadProjectAssetsSnapshotById,
  loadProjectShellById,
  persistProjectAssets,
} from './persistence'
import { projectPersistence } from './projectOperations'
import { advanceLocalRevision, readLocalRevision } from './projectStorageRevision'
import { isRegionalProjectScope, type ProjectStorageScope } from './projectStorageRuntime'
import { loadSanitizedProjectById, type ProjectStoreApi } from './projectStore'

export { privateRegionalProjectScope } from './projectStorageRuntime'

/**
 * A JavaScript project receives the regional material only when it can run it: exactly one 2D
 * engine (the same choice as the player) and, in a converted Pro, an engine copy the regional build
 * may replace. Python keeps its own runtime admission.
 */
async function runsRegionalMaterial(
  projectId: string,
  scope: ProjectStorageScope,
  open: EditableStudioProject | undefined,
  environment: { programmingLanguage: string; kind?: string },
  installedExtensions: unknown,
): Promise<boolean> {
  if (environment.programmingLanguage === 'python') {
    const [{ pythonCanvasExtension }, { isPythonPintaScenesCanvas }] = await Promise.all([
      import('../runtime/python/canvasExtension'),
      import('../runtime/python/pintaScenesContract'),
    ])
    try {
      return isPythonPintaScenesCanvas(
        pythonCanvasExtension(
          open
            ? open.installedExtensions
            : Array.isArray(installedExtensions)
              ? installedExtensions
              : [],
        ),
      )
    } catch {
      return false
    }
  }
  if (environment.programmingLanguage !== 'javascript' || (open && isPythonProject(open)))
    return false
  const engine = regionalJavaScriptEngine(open ? open.installedExtensions : installedExtensions)
  if (!engine) return false
  if ((open ? open.kind : environment.kind) !== 'pro') return true
  const tree = open ? open.tree : (await loadProjectShellById(projectId, scope))?.tree
  const { proRegionalEngineCopy } = await import('../modes/pro/pintaRegionalProRuntime')
  return (
    (await proRegionalEngineCopy(isDocumentRecord(tree) ? tree : undefined, engine.id)) ===
    'current'
  )
}

/**
 * Refreshes an already-linked regional material. No program, project ID, source path or block is rewritten.
 * `true` wrote the capture; `false` the write was refused (the next sweep tries again); `'kept'`
 * the project cannot run regional material, so it keeps its old drawing.
 */
export async function refreshPrivateRegionalProjectAsset(options: {
  scope: ProjectStorageScope
  projectId: string
  assetId: string
  capture: { dataUrl: string; width: number; height: number; regional: PintaRegionalMarker }
  signal?: AbortSignal
  /** The mounted local editor feeds its latest authored material list through the same disk CAS. */
  store?: ProjectStoreApi
  stillCurrent?: () => boolean
}): Promise<boolean | 'kept'> {
  const { scope, projectId, assetId, store, stillCurrent } = options
  if (isLessonStudioProjectId(projectId)) return 'kept'
  const signal =
    scope.signal && options.signal
      ? AbortSignal.any([scope.signal, options.signal])
      : (scope.signal ?? options.signal)
  if (!isRegionalProjectScope(scope))
    throw new Error('O perfil do projeto mudou. Abra o Estúdio novamente.')
  const capture = {
    dataUrl: options.capture.dataUrl,
    width: options.capture.width,
    height: options.capture.height,
    regional: { ...options.capture.regional },
  }
  signal?.throwIfAborted()
  const initial = store?.getState().project
  const open = initial?.id === projectId ? initial : undefined
  const localAdapter = store && projectPersistence(store)
  const revision = open && readLocalRevision(open)
  if (
    open &&
    (!localAdapter?.localScope ||
      localAdapter.localScope.identity !== scope.identity ||
      revision?.lineage.scope !== scope.identity ||
      store?.getState().editingAccess !== 'author')
  )
    return false
  const {
    assets: observed,
    environment,
    installedExtensions,
  } = await loadProjectAssetsSnapshotById(projectId, scope, {
    [PRIVATE_REGIONAL_PROJECT]: scope,
  })
  const assets = open?.assets ?? observed
  const original = assets.find((asset) => asset.id === assetId)
  const currentMarker = original && pintaRegionalMarkerOf(original)
  if (
    !['javascript', 'python'].includes(environment.programmingLanguage) ||
    !original ||
    original.kind !== 'image' ||
    original.source === 'lesson-art' ||
    original.libOrigin === 'molda' ||
    original.pintaImage ||
    (currentMarker && currentMarker.sourceId !== capture.regional.sourceId) ||
    (original.libId && original.libId !== `personal:${capture.regional.sourceId}`)
  )
    throw new Error(UNSUPPORTED_PINTA_REGION)
  if (!(await runsRegionalMaterial(projectId, scope, open, environment, installedExtensions)))
    return 'kept'
  signal?.throwIfAborted()

  const {
    scene: _scene,
    tilemap: _tilemap,
    tilemapFront: _front,
    sprite: _sprite,
    tileset: _tileset,
    ...identity
  } = original
  const next = assets.map((asset) =>
    asset === original
      ? {
          ...identity,
          ...(original.libId && !original.libOrigin ? { libOrigin: 'pinta' as const } : {}),
          ...capture,
        }
      : asset,
  )
  const admitted = await admitRegionalProjectAssets(next, signal, (_id, world) =>
    checkRegionalProjectPixels(world, signal),
  )
  const materials =
    environment.programmingLanguage === 'python'
      ? (await import('../core/pythonAssets')).sanitizePythonProjectAssets(next, admitted)
      : sanitizeProjectAssets(next, { regionalMaterials: admitted })
  assertProjectContentPreserved({ assets: next }, { assets: materials })
  if (environment.programmingLanguage === 'python') {
    const complete = open ?? (await loadSanitizedProjectById(projectId, scope))
    if (!complete || !isPythonProject(complete)) return 'kept'
    await preparePintaProjectForTarget(
      { ...complete, assets: materials },
      { namespace: scope.namespace, signal },
    )
  }
  const version =
    open && advanceLocalRevision(open, { ...open, assets: materials, updatedAt: Date.now() })
  const ownsEditor = () =>
    !open ||
    (store?.getState().project?.id === projectId &&
      store.getState().editingAccess === 'author' &&
      projectPersistence(store) === localAdapter &&
      readLocalRevision(store.getState().project!)?.lineage === revision?.lineage)
  const written = await persistProjectAssets(
    projectId,
    materials,
    scope,
    observed,
    () =>
      !signal?.aborted &&
      stillCurrent?.() !== false &&
      ownsEditor() &&
      (!store ||
        (open ? store.getState().project === open : store.getState().project?.id !== projectId)),
    version,
  )
  if (written && open && version && store && ownsEditor() && !signal?.aborted) {
    const current = store.getState().project
    if (current === open) store.setState({ project: version })
    else if (current?.assets?.includes(original)) {
      // Work begun after the transaction started still owns its code and any other assets.
      const merged = current.assets.map((asset) =>
        asset === original ? materials.find(({ id }) => id === assetId)! : asset,
      )
      store.setState({
        project: advanceLocalRevision(current, { ...current, assets: merged }),
        isDirty: true,
      })
    }
  }
  return written
}
