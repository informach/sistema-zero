import { ulid } from 'ulid'
import { uniqueAssetName } from '../core/assetNames'
import { type EditableStudioProject, isPythonProject } from '../core/editableProject'
import { placePythonPintaMaterial, preparePintaProjectForTarget } from '../core/pintaMaterialTarget'
import type { ProjectAsset } from '../core/projectAssets'
import { normalizeAssetName } from '../core/projectAssets'
import type { StudioPintaImportedAsset } from '../studio/pinta-library'
import { readLocalRevision } from './projectStorageRevision'
import { captureProjectStorageScope, getProjectStorageScope } from './projectStorageRuntime'

/** Admit all bytes before replacing one material. No source file or block changes. */
export async function prepareRegionalPintaImport(
  project: EditableStudioProject,
  input: StudioPintaImportedAsset,
  signal?: AbortSignal,
  storage?: { namespace: string },
): Promise<EditableStudioProject> {
  const scope = storage ? getProjectStorageScope(storage.namespace) : captureProjectStorageScope()
  const lifetime =
    signal && scope.signal ? AbortSignal.any([signal, scope.signal]) : (signal ?? scope.signal)
  lifetime?.throwIfAborted()
  const revision = readLocalRevision(project)
  if (revision && revision.lineage.scope !== scope.identity)
    throw Error('O perfil do projeto mudou. Reabra o Estúdio para continuar.')
  if (
    !input.regional ||
    input.maps?.length ||
    input.pintaImage ||
    input.scene ||
    input.tilemap ||
    input.tilemapFront ||
    input.tileset ||
    input.sprite
  )
    throw new Error('O cenário está incompleto. O projeto foi mantido.')
  const assets = project.assets ?? []
  const previous = assets.find(
    (asset) => asset.libId === `personal:${input.id}` && asset.libOrigin !== 'molda',
  )
  if (
    previous &&
    (previous.source === 'lesson-art' || previous.kind !== 'image' || previous.pintaImage)
  )
    throw new Error('Este desenho está ligado a outro tipo de material. O original foi mantido.')
  const name = normalizeAssetName(input.name)
  if (!name) throw new Error('O cenário precisa de um nome válido.')
  const material: ProjectAsset = {
    id: previous?.id ?? ulid(),
    name: previous?.name ?? uniqueAssetName(name, new Set(assets.map((asset) => asset.name))),
    kind: 'image' as const,
    source: 'library' as const,
    libId: `personal:${input.id}`,
    libOrigin: 'pinta' as const,
    ...(input.libRevision === undefined ? {} : { libRevision: input.libRevision }),
    ...(previous?.license ? { license: previous.license } : {}),
    ...(previous?.proPath ? { proPath: previous.proPath } : {}),
    dataUrl: input.dataUrl,
    width: input.width,
    height: input.height,
    regional: input.regional,
  }
  const next = previous
    ? assets.map((asset) => (asset === previous ? material : asset))
    : [...assets, material]
  if (isPythonProject(project)) {
    const index = next.findIndex((asset) => asset.id === material.id)
    next[index] = placePythonPintaMaterial({ ...project, assets: next }, material)
  }
  return preparePintaProjectForTarget(
    { ...project, assets: next },
    { namespace: scope.namespace, signal: lifetime },
  )
}
