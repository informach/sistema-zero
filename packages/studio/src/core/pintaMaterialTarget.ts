import {
  isLessonStudioProjectId,
  lessonStudioProjectId,
} from '@sistemazero/core/studio/lesson-project-id'
import { preparePythonExecutionSnapshot } from '../runtime/python/snapshot'
import { prepareEditableStudioProject } from '../state/editableProjectValidation'
import { getProjectStorageScope, regionalProjectReadOptions } from '../state/projectStorageRuntime'
import { pythonAssetFileExtension } from './assetBinary'
import {
  type EditableStudioProject,
  isPythonProject,
  type PythonProjectDocument,
} from './editableProject'
import {
  pgzeroMediaPath,
  pgzeroNameForPath,
  projectUsesPgzero,
  pythonProjectOccupiedPaths,
} from './pgzeroMediaPaths'
import { hasRegionalPintaReference } from './pintaRegionalReference'
import type { ProjectAsset } from './projectAssets'
import { projectUsesRaylib, raylibPlacedAsset } from './raylibMediaPaths'

/** One placement policy for captured Pinta images, whether personal or supplied by a lesson. */
export function placePythonPintaMaterial(
  project: PythonProjectDocument,
  asset: ProjectAsset,
): ProjectAsset {
  const mime = asset.dataUrl.slice(5).split(/[;,]/, 1)[0]!.toLowerCase()
  const extension = pythonAssetFileExtension(mime, asset.kind)
  if (asset.proPath) {
    const previousExtension = asset.proPath.slice(asset.proPath.lastIndexOf('.') + 1).toLowerCase()
    if (previousExtension !== extension)
      throw Error('O desenho precisa manter o formato do arquivo usado pelo programa.')
    return asset
  }
  if (projectUsesRaylib(project)) {
    const placed = raylibPlacedAsset(project, asset, extension)
    if ('error' in placed) throw Error(placed.error)
    return placed.asset
  }
  if (projectUsesPgzero(project)) {
    const placed = pgzeroMediaPath({
      entrypoint: project.python.entrypoint,
      name: asset.name,
      kind: asset.kind,
      extension,
      occupied: pythonProjectOccupiedPaths(project, asset.id),
    })
    if ('error' in placed) throw Error(placed.error)
    return {
      ...asset,
      proPath: placed.path,
      name: pgzeroNameForPath(placed.path, asset.name, project.assets ?? [], asset.id),
    }
  }
  return { ...asset, proPath: 'assets/' + asset.name + '.' + extension }
}

/** Full target admission and executable preparation. No storage, code rewrite or entitlement grant. */
export async function preparePintaProjectForTarget(
  project: EditableStudioProject,
  options: { namespace?: string; signal?: AbortSignal } = {},
): Promise<EditableStudioProject> {
  const namespace = options.namespace?.trim() ?? '',
    signal = options.signal
  const scope = namespace ? getProjectStorageScope(namespace) : undefined
  const expected = {
    id: project.id,
    language: project.programmingLanguage ?? 'javascript',
    kind: project.kind ?? 'classic',
  }
  signal?.throwIfAborted()
  // The shared reader captures the whole document before its first asynchronous boundary.
  const admitted = await prepareEditableStudioProject(
    project,
    scope ? regionalProjectReadOptions(scope) : {},
  )
  signal?.throwIfAborted()
  if (
    !admitted ||
    admitted.id !== expected.id ||
    (admitted.programmingLanguage ?? 'javascript') !== expected.language ||
    (admitted.kind ?? 'classic') !== expected.kind
  )
    throw Error('O ambiente do jogo mudou durante o preparo.')
  const regional = admitted.assets?.some(hasRegionalPintaReference)
  if (regional && !scope)
    throw Error('O perfil do projeto precisa ser conferido antes de preparar o cenário.')
  if (regional && isLessonStudioProjectId(admitted.id)) {
    const owner = namespace.startsWith('lesson-') ? namespace.slice(7) : ''
    const prefix = lessonStudioProjectId('', owner)
    const block = admitted.id.startsWith(prefix) ? admitted.id.slice(prefix.length) : ''
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(owner) || !/^[A-Za-z0-9_-]{1,64}$/.test(block))
      throw Error(
        'O armazenamento da aula precisa ser atualizado antes de trazer o cenário. Suas edições foram mantidas.',
      )
  }
  if (regional && !isPythonProject(admitted)) {
    const { regionalJavaScriptEngine, prepareJavaScriptRegionalMaterials } = await import(
      '../runtime/javascript/pintaRegionalMaterials'
    )
    const engine = regionalJavaScriptEngine(admitted.installedExtensions)
    if (!engine)
      throw Error('Este cenário precisa de um só motor de jogo: Jogo 2D ou Jogo 2D Avançado.')
    if (admitted.kind === 'pro') {
      const { proRegionalEngineCopy } = await import('../modes/pro/pintaRegionalProRuntime')
      if ((await proRegionalEngineCopy(admitted.tree, engine.id)) !== 'current')
        throw Error('O motor deste projeto foi modificado. O cenário anterior foi mantido.')
    }
    await prepareJavaScriptRegionalMaterials(
      admitted.assets,
      admitted.installedExtensions,
      scope,
      signal,
    )
  }
  if (isPythonProject(admitted)) {
    if (regional) {
      const [{ pythonCanvasExtension }, { isPythonPintaScenesCanvas }] = await Promise.all([
        import('../runtime/python/canvasExtension'),
        import('../runtime/python/pintaScenesContract'),
      ])
      if (!isPythonPintaScenesCanvas(pythonCanvasExtension(admitted.installedExtensions)))
        throw Error('Este cenário precisa de Pygame Zero, Pygame ou Raylib 2D como único motor.')
    }
    await preparePythonExecutionSnapshot(admitted, {
      ...(scope ? regionalProjectReadOptions(scope) : {}),
      signal,
    })
  }
  signal?.throwIfAborted()
  return admitted
}
