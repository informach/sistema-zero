/** Host-only browser qualification approval. Does not activate the product catalog. */
import { resolve } from 'node:path'
import { MULTIPLAYER_AUTHORING_VERSION } from '@sistemazero/core/multiplayer'
import { createStudioRuntimeRelease } from '@sistemazero/core/studio/runtime-catalog'
import {
  buildPythonRuntimeDistribution,
  PYTHON_RELEASE_BUILD_OPTIONS,
} from '../../../scripts/build-python-runtime'
import { PGZERO_EXTENSION } from '../../../src/runtime/python/pgzero/contract'
import { PYGAME_EXTENSION } from '../../../src/runtime/python/pygame/contract'
import {
  RAYLIB_2D_EXTENSION,
  RAYLIB_3D_EXTENSION,
} from '../../../src/runtime/python/raylib/contract'
import { TURTLE_EXTENSION } from '../../../src/runtime/python/turtle/contract'

const distribution = await buildPythonRuntimeDistribution(PYTHON_RELEASE_BUILD_OPTIONS)
const release = await createStudioRuntimeRelease({
  manifestVersion: 1,
  profileId: 'python-multiplayer-qualification',
  releaseId: 'turtle-native-1',
  programmingLanguage: 'python',
  kinds: ['classic'],
  modes: ['code', 'bridge', 'blocks'],
  capabilities: ['edit', 'export-source', 'execute', 'python-repl', 'publish', 'assist'],
  extensions: [
    { id: TURTLE_EXTENSION.id, versions: [TURTLE_EXTENSION.version] },
    // O Pygame Zero online: abre só porque a distribuição traz `python-multiplayer-pgzero-v1`.
    { id: PGZERO_EXTENSION.id, versions: [PGZERO_EXTENSION.version] },
    // O pygame-ce online: abre só quando a distribuição traz a marca da execução protegida do Sprite.
    { id: PYGAME_EXTENSION.id, versions: [PYGAME_EXTENSION.version] },
    // O Raylib 2D e o 3D online (MP-42/MP-43): abrem só com as marcas da execução protegida.
    { id: RAYLIB_2D_EXTENSION.id, versions: [RAYLIB_2D_EXTENSION.version] },
    { id: RAYLIB_3D_EXTENSION.id, versions: [RAYLIB_3D_EXTENSION.version] },
    { id: 'multiplayer', versions: [MULTIPLAYER_AUTHORING_VERSION] },
  ],
  sourceTargets: ['browser', 'desktop'],
  requiredBrowserFeatures: ['wasm', 'worker', 'jspi', 'trusted-types'],
  artifacts: distribution.manifest.files.map(({ path, sha256 }) => ({ path, sha256 })),
  python: {
    version: distribution.manifest.pythonVersion,
    packages: [],
    providedModules: distribution.manifest.providedModules,
    features: distribution.manifest.features,
  },
})
const path = resolve('.cache/python-multiplayer-authoring-release.json')
await Bun.write(path, JSON.stringify(release))
process.stdout.write(
  JSON.stringify({
    directory: distribution.directory,
    hash: distribution.hash,
    release: path,
    releaseHash: release.manifestSha256,
  }),
)
