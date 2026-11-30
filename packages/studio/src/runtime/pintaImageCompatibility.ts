import {
  type PintaImageDerivation,
  pintaImageRequiredRuntimeFeature,
} from '@sistemazero/core/studio/pinta-image'
import type { StudioRuntimeSelection } from '@sistemazero/core/studio/project-environment'
import {
  type StudioRuntimeCatalog,
  selectStudioRuntimeRelease,
} from '@sistemazero/core/studio/runtime-catalog'
import { supportsPythonPintaScenes } from './python/pintaScenesContract'

export const PINTA_SCENE_RUNTIME_MESSAGE =
  'O ambiente deste projeto precisa ser atualizado para receber este cenário. A imagem anterior e o programa foram preservados.'

/** Catalog belongs to the host. Its absence permits source-only/offline authoring. */
export function pintaImageRuntimeCompatible(
  image: PintaImageDerivation,
  runtime: StudioRuntimeSelection | undefined,
  catalog: StudioRuntimeCatalog | null | undefined,
): boolean {
  const feature = pintaImageRequiredRuntimeFeature(image)
  if (!catalog || !feature) return true
  return (
    !!runtime &&
    selectStudioRuntimeRelease(catalog, runtime)?.manifest.python?.features.includes(feature) ===
      true
  )
}

/** Offline source admission remains available; a supplied catalog must approve the exact canvas/runtime. */
export function pintaRegionalRuntimeCompatible(
  runtime: StudioRuntimeSelection | undefined,
  extensions: readonly { id: string; version: string }[],
  catalog: StudioRuntimeCatalog | null | undefined,
): boolean {
  if (!catalog) return true
  try {
    const features =
      runtime && selectStudioRuntimeRelease(catalog, runtime)?.manifest.python?.features
    return supportsPythonPintaScenes(extensions, features || undefined) !== undefined
  } catch {
    return false
  }
}
