import { studioPortableFileConflict } from '@sistemazero/core/studio/project-environment'
import {
  createStudioRuntimeCatalog,
  type StudioRuntimeCatalog,
  selectStudioRuntimeRelease,
} from '@sistemazero/core/studio/runtime-catalog'
import { buildPythonAssetBundle } from '../core/pythonAssets'
import { assertPythonVisualDraftSettled } from '../python/blocks/workspaceDraft'
import { supportsPythonPintaScenes } from '../runtime/python/pintaScenesContract'
import { hasPygameExtension } from '../runtime/python/pygame/contract'
import { hasTurtleExtension } from '../runtime/python/turtle/contract'
import { TURTLE_PINTA_SHAPES_SOURCES } from '../runtime/python/turtle/formasDoPinta.generated'
import {
  type PythonProjectDocument,
  preparePythonProjectMaterials,
  pythonFilesToTree,
} from '../state/pythonProjectValidation'
import type { ExportFileMap } from './fileMap'
import { browserSvgRasterizer, hasPgzeroExtension, type SvgRasterizer } from './pgzeroDesktop'
import type {
  PythonMultiplayerExportPort,
  PythonMultiplayerLocalPackage,
} from './pythonMultiplayerLocal'
import { buildPythonSourceMetadata } from './pythonSourceMetadata'
import { buildRaylibDesktopFiles, hasRaylibExtension } from './raylibDesktop'
import type { SourceFilesResult } from './sourceExport'
import { captureSourceExportCatalog } from './sourceRuntimeCatalog'

/** Desktop source uses the learner's Python files and native libraries, never the browser adapter. */
export async function buildPythonSourceFiles(
  raw: unknown,
  catalog?: StudioRuntimeCatalog | null,
  options: {
    rasterizeSvg?: SvgRasterizer
    signal?: AbortSignal
    /** MP-49: o editor compila as regras e entrega o kernel para o pacote de rede de casa. */
    multiplayer?: () => Promise<PythonMultiplayerExportPort>
  } = {},
): Promise<SourceFilesResult> {
  const runtimeCatalog = captureSourceExportCatalog(catalog)
  const { project, regionalMaterials } = await preparePythonProjectMaterials(raw, {
    signal: options.signal,
  })
  const release = await resolveSourceRelease(project, runtimeCatalog)
  const canvas = supportsPythonPintaScenes(
    project.installedExtensions,
    release?.manifest.python?.features,
  )
  if (regionalMaterials && release && !canvas)
    throw new Error(
      'A release deste projeto não declara o leitor dos cenários regionais. O PNG e o programa foram preservados.',
    )
  assertPythonVisualDraftSettled(project)
  const tree = project.kind === 'pro' ? project.tree : pythonFilesToTree(project.files)
  const sourceFiles: Record<string, string> = Object.fromEntries(
    Object.entries(tree).flatMap(([path, node]) =>
      node.kind === 'file' ? [[path, node.content]] : [],
    ),
  )
  const directories = Object.entries(tree).flatMap(([path, node]) =>
    node.kind === 'dir' ? [path] : [],
  )
  const files: ExportFileMap = { ...sourceFiles }
  const bundle = await buildPythonAssetBundle(
    project.assets,
    {
      files: Object.keys(files),
      directories,
    },
    regionalMaterials,
  )
  for (const [path, bytes] of bundle.files) files[path] = bytes
  let pgzero = null
  if (hasPgzeroExtension(project)) {
    const { buildPgzeroDesktopFiles } = await import('./pgzeroDesktop')
    pgzero = await buildPgzeroDesktopFiles({
      assets: bundle.manifest.assets,
      bundle: bundle.files,
      occupied: Object.keys(files),
      directories,
      rasterize: options.rasterizeSvg ?? browserSvgRasterizer,
    })
    Object.assign(files, pgzero.files)
  }
  const raylib = hasRaylibExtension(project)
    ? buildRaylibDesktopFiles({
        occupied: Object.keys(files),
        directories,
        entrypoint: project.python.entrypoint,
      })
    : null
  if (raylib) Object.assign(files, raylib.files)
  // A Turtle game that uses Pinta drawings as shapes takes the module along, next to the main
  // file (where `import formas_do_pinta` looks first). The child's own file of that name wins.
  if (
    hasTurtleExtension(project.installedExtensions) &&
    Object.values(sourceFiles).some((text) => /\bformas_do_pinta\b/.test(text))
  ) {
    const entrypoint = project.python.entrypoint
    const path = `${entrypoint.slice(0, entrypoint.lastIndexOf('/') + 1)}formas_do_pinta.py`
    if (!(path in files) && !studioPortableFileConflict([...Object.keys(files), path], directories))
      files[path] = TURTLE_PINTA_SHAPES_SOURCES['formas_do_pinta.py']!
  }
  let pygameFiles: string[] = []
  const pintaSceneFiles: string[] = []
  if (canvas && canvas !== 'python-pygame') {
    const entrypoint = project.python.entrypoint
    const path = `${entrypoint.slice(0, entrypoint.lastIndexOf('/') + 1)}pinta.py`
    if (!studioPortableFileConflict([...Object.keys(files), path], directories)) {
      const { buildPythonPintaScenesModule } = await import('../runtime/python/pintaScenesModule')
      files[path] = buildPythonPintaScenesModule({ canvas, environment: 'native' })
      pintaSceneFiles.push(path)
    }
  }
  if (hasPygameExtension(project.installedExtensions)) {
    const { buildPygameDesktopFiles } = await import('./pygameDesktop')
    let pintaSource: string | undefined
    if (canvas === 'python-pygame') {
      const [{ buildPythonPintaScenesModule }, { PYGAME_DESKTOP_SOURCES }] = await Promise.all([
        import('../runtime/python/pintaScenesModule'),
        import('../runtime/python/pygame/desktopSources.generated'),
      ])
      pintaSource = buildPythonPintaScenesModule({
        canvas,
        legacySource: PYGAME_DESKTOP_SOURCES['pinta.py'],
      })
    }
    const desktop = buildPygameDesktopFiles({
      pintaSource,
      occupied: Object.keys(files),
      directories,
      entrypoint: project.python.entrypoint,
    })
    Object.assign(files, desktop.files)
    pygameFiles = desktop.generated
  }
  let multiplayer: {
    package: PythonMultiplayerLocalPackage | null
    warning: string | null
  } | null = null
  if (project.installedExtensions.some((extension) => extension.id === 'multiplayer')) {
    const local = await import('./pythonMultiplayerLocal')
    multiplayer = { package: null, warning: null }
    if (project.kind === 'pro')
      multiplayer.warning =
        'O pacote para jogar em rede de casa não foi incluído: o Multiplayer do Python roda nos projetos de Blocos, Ponte e Código, não no Pro.'
    else if (!options.multiplayer)
      multiplayer.warning =
        'O pacote para jogar em rede de casa não foi incluído: esta exportação não teve o compilador das regras da partida. Baixe a fonte pelo editor do Estúdio.'
    else
      try {
        multiplayer.package = await local.buildPythonMultiplayerLocalPackage({
          project: raw,
          files,
          directories,
          entrypoint: project.python.entrypoint,
          port: await options.multiplayer(),
          signal: options.signal,
        })
        Object.assign(files, multiplayer.package.files)
      } catch (error) {
        options.signal?.throwIfAborted()
        if (!(error instanceof local.PythonMultiplayerLocalProblem)) throw error
        multiplayer.warning = `O pacote para jogar em rede de casa não foi incluído: ${error.message}`
      }
  }
  const metadata = await buildPythonSourceMetadata({
    project,
    sourceFiles,
    directories,
    assets: bundle.manifest,
    occupiedFiles: Object.keys(files),
    release,
    pgzero,
    raylib,
    pygameFiles,
    pintaSceneFiles,
    multiplayer,
  })
  Object.assign(files, metadata.files)
  if (multiplayer?.package) {
    const { finishPythonMultiplayerLocalPackage } = await import('./pythonMultiplayerLocal')
    await finishPythonMultiplayerLocalPackage(multiplayer.package, files)
  }
  for (const path of directories) files[`${path}/`] = new Uint8Array()
  return { files, warnings: metadata.warnings }
}

async function resolveSourceRelease(
  project: PythonProjectDocument,
  catalog: StudioRuntimeCatalog | null,
) {
  if (catalog) {
    try {
      const release = selectStudioRuntimeRelease(
        await createStudioRuntimeCatalog(catalog),
        project.runtime,
      )
      if (release?.manifest.python?.version === project.python.dependencyLock.pythonVersion)
        return release
    } catch {
      // Rescuing authored files remains possible without runtime metadata.
    }
  }
  return null
}
