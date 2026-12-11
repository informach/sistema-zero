import type { AgeBand } from '@sistemazero/core/age-bands'
import { findExtension } from '../official-extensions'
import { studioEssentialPackage } from './essentialPackages'
import { createEmptyProject } from './project'

export function pedagogicalPreviewExtensionName(id: string): string {
  return findExtension(id)?.manifest.name ?? id
}

/** Disposable editorial project. Uses the published package and official manifest versions. */
export function createPedagogicalPreviewProject(
  band: AgeBand,
  id: string,
  extensionId?: string | null,
) {
  const project = createEmptyProject(id, 'Projeto da prévia')
  const pack = studioEssentialPackage(band)
  const extension =
    extensionId === null ? undefined : findExtension(extensionId ?? pack?.extensionId ?? '')
  if (extension)
    project.installedExtensions = [
      {
        id: extension.manifest.id,
        version: extension.manifest.version,
        installedAt: project.createdAt,
      },
    ]
  return project
}
