import type { EngineId } from '@sistemazero/core/multiplayer'
import { gameTwoDManifest } from '../../official-extensions/game-2d/manifest'
import { gameKitManifest } from '../../official-extensions/game-2d-advanced/manifest'
import { gameThreeDManifest } from '../../official-extensions/game-3d/manifest'
import { gameKit3DManifest } from '../../official-extensions/game-3d-advanced/manifest'
import { world3DManifest } from '../../official-extensions/world-3d/manifest'
import { PGZERO_EXTENSION } from '../../runtime/python/pgzero/contract'
import { PYGAME_EXTENSION } from '../../runtime/python/pygame/contract'
import { RAYLIB_2D_EXTENSION, RAYLIB_3D_EXTENSION } from '../../runtime/python/raylib/contract'
import { TURTLE_EXTENSION } from '../../runtime/python/turtle/contract'

/** A versão de cada motor que o exemplo instala: a do catálogo oficial de agora. */
export const MULTIPLAYER_ENGINE_VERSIONS: Readonly<Record<EngineId, string>> = Object.freeze({
  'game-2d': gameTwoDManifest.version,
  'game-2d-advanced': gameKitManifest.version,
  'game-3d': gameThreeDManifest.version,
  'game-3d-advanced': gameKit3DManifest.version,
  'world-3d': world3DManifest.version,
  'python-turtle': TURTLE_EXTENSION.version,
  'python-pgzero': PGZERO_EXTENSION.version,
  'python-pygame': PYGAME_EXTENSION.version,
  'python-raylib-2d': RAYLIB_2D_EXTENSION.version,
  'python-raylib-3d': RAYLIB_3D_EXTENSION.version,
})
