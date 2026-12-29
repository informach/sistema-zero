/**
 * Bancada do laboratório do Multiplayer com o Python REAL (Etapa 4.1): o painel de verdade da aba
 * "Quatro jogadores" (`EditorMultiplayerPanel`), com a store do editor e um ambiente Python como o
 * do editor (catálogo, registro e o provedor do quadro protegido do servidor de provas, e o quadro
 * de análise da mesma distribuição). O spec entrega a configuração, a release e o projeto; nada
 * aqui substitui o kernel, o compilador ou a execução Python.
 */
import { MULTIPLAYER_AUTHORING_VERSION } from '@sistemazero/core/multiplayer/compiler-contract'
import {
  createStudioRuntimeCatalog,
  StudioRuntimeReleaseSchema,
} from '@sistemazero/core/studio/runtime-catalog'
import { createRoot } from 'react-dom/client'
import { createPlaygroundMultiplayerOnline } from '../../../playground/multiplayerOnline'
import { EditorMultiplayerPanel } from '../../../src/official-extensions/multiplayer/editorHost/EditorMultiplayerPanel'
import { PlayTogetherPanel } from '../../../src/official-extensions/multiplayer/editorHost/PlayTogetherPanel'
import type { StudioRuntimeEnvironment } from '../../../src/runtime/environment'
import { createPythonRuntimeProvider } from '../../../src/runtime/python/provider'
import { createStudioRuntimeRegistry } from '../../../src/runtime/registry'
import { refinePythonProjectDocument } from '../../../src/state/pythonProjectValidation'
import { StudioStoresContext } from '../../../src/state/storesContext'
import { createStudioStores } from '../../../src/state/studioStores'
import { StudioMultiplayerSchoolProvider } from '../../../src/studio/multiplayer-lab'
import { StudioMultiplayerOnlineProvider } from '../../../src/studio/multiplayer-online'
import { StudioRuntimeEnvironmentProvider } from '../../../src/studio/runtime-environment'
import { PYTHON_PGZERO_AUTHORING_ASSETS } from '../multiplayer-python-authoring/program'
import source from './source.json'
import '../../../playground/styles.css'

const bench = { status: 'loading', error: null as string | null }
const show = () => {
  document.getElementById('bench')!.textContent = JSON.stringify(bench)
}
const json = async (path: string) => {
  const response = await fetch(path)
  if (!response.ok) throw new Error(path)
  return response.json()
}

async function main() {
  const [configuration, distribution, initialSkeleton] = await Promise.all([
    json('/configuration'),
    json('/distribution'),
    json('/project.json'),
  ])
  const query = new URL(location.href).searchParams
  const mode = query.get('mode') ?? 'bridge'
  // `?engine=pgzero`, `pygame`, `raylib2d` ou `raylib3d`: o projeto clássico do motor (o
  // esqueleto vem do spec) com as naves (no Raylib 3D, o parque).
  const engine = query.get('engine')
  // A sala online (MP-22): `?online=<sala do ensaio>&pessoa=a` liga o painel ao BFF do ensaio,
  // como o host da equipe liga às rotas do app.
  const onlineBase = query.get('online')
  // Multiplayer na escola: `&escola=<aula>.<bloco>` monta a aba "Jogar com a turma" (o painel da aula
  // do tablet) e abre a sala pelo BFF do tablet do ensaio, com o rascunho daquele bloco.
  const schoolMatch = /^([0-9a-f-]{36})\.([0-9a-f-]{36})$/.exec(query.get('escola') ?? '')
  const school =
    schoolMatch?.[1] && schoolMatch[2]
      ? { lessonId: schoolMatch[1], blockId: schoolMatch[2] }
      : null
  const online = onlineBase
    ? createPlaygroundMultiplayerOnline({
        base: onlineBase,
        person: query.get('pessoa') ?? '',
        school,
      })
    : null
  const release = StudioRuntimeReleaseSchema.parse(distribution.release)
  const catalog = await createStudioRuntimeCatalog({
    releases: [release],
    profiles: [
      {
        id: release.profileId,
        languages: ['python'],
        kinds: ['classic', 'pro'],
        modes: ['blocks', 'bridge', 'code'],
        levels: [],
        releases: [{ id: release.releaseId, manifestSha256: release.manifestSha256 }],
      },
    ],
  })
  const frameURL = new URL(configuration.providerFrameURL)
  const provider = createPythonRuntimeProvider({
    id: 'multiplayer-lab-probe',
    allowedOrigins: [frameURL.origin],
    async resolveFrame(selection) {
      if (selection.manifestSha256 !== configuration.runtime.manifestSha256)
        throw new Error('Distribuição não aprovada.')
      return { url: frameURL.href, runtimeManifestSha256: configuration.runtime.manifestSha256 }
    },
  })
  const registry = createStudioRuntimeRegistry([
    {
      id: provider.id,
      profileId: release.profileId,
      programmingLanguage: 'python',
      kinds: ['classic', 'pro'],
      load: async () => provider,
    },
  ])
  const environment: StudioRuntimeEnvironment = {
    catalog,
    registry,
    access: (project) => ({
      releaseStatus: 'active',
      grantedCapabilities: ['execute', 'python-repl'],
      grantedExtensionIds: project.installedExtensions.map((extension) => extension.id),
      hostOperations: [{ capability: 'execute', state: 'available' }],
      curation: null,
    }),
    resolvePythonAnalysis: async () => {
      const url = new URL('analysis.html', frameURL)
      return { url: url.href, allowedOrigins: [url.origin] }
    },
  }
  /**
   * O projeto clássico de um motor (o esqueleto vem do spec) com as naves (no Raylib 3D, o parque) e
   * o Multiplayer instalado.
   */
  async function projectFor(skeleton: typeof initialSkeleton, engine: string | null) {
    const pgzero = engine === 'pgzero'
    const pygame = engine === 'pygame'
    const raylib = engine === 'raylib2d' || engine === 'raylib3d' ? engine : null
    return refinePythonProjectDocument({
      ...skeleton,
      id: pgzero
        ? 'multiplayer-lab-pgzero'
        : pygame
          ? 'multiplayer-lab-pygame'
          : raylib
            ? `multiplayer-lab-${raylib}`
            : 'multiplayer-lab-turtle',
      mode,
      installedExtensions: [
        ...skeleton.installedExtensions,
        {
          id: 'multiplayer',
          version: MULTIPLAYER_AUTHORING_VERSION,
          installedAt: skeleton.createdAt,
        },
      ],
      files: {
        'main.py': pgzero
          ? source.pgzero
          : pygame
            ? source.pygame
            : raylib
              ? source[raylib]
              : source['main.py'],
      },
      assets: pgzero ? PYTHON_PGZERO_AUTHORING_ASSETS : [],
    })
  }
  const project = await projectFor(initialSkeleton, engine)
  const stores = createStudioStores()
  stores.project.getState().setProject(project as never)
  // A prova de "mudou o código": a store muda como a edição do editor mudaria.
  Object.assign(globalThis, {
    labBench: {
      /** O projeto aberto, para o ensaio guardar na conta (o salvamento do editor). */
      project: () => JSON.parse(JSON.stringify(stores.project.getState().project)),
      edit() {
        const current = stores.project.getState().project as typeof project
        stores.project.getState().setProject({
          ...current,
          files: { 'main.py': `${current.files?.['main.py'] ?? ''}\n# mudou\n` },
        } as never)
      },
      /**
       * A troca de motor do editor (MP-32): o projeto aberto passa a ser o do outro motor
       * (`turtle`, `pgzero`, `pygame`, `raylib2d` ou `raylib3d`), com o esqueleto que o spec
       * entrega em `/project-<motor>.json`.
       */
      async switchEngine(next: string) {
        const skeleton = await json(`/project-${next}.json`)
        stores.project.getState().setProject((await projectFor(skeleton, next)) as never)
      },
    },
  })
  createRoot(document.getElementById('lab')!).render(
    <StudioStoresContext.Provider value={stores}>
      <StudioRuntimeEnvironmentProvider value={environment}>
        <StudioMultiplayerOnlineProvider value={online}>
          {school ? (
            <StudioMultiplayerSchoolProvider value>
              <PlayTogetherPanel />
            </StudioMultiplayerSchoolProvider>
          ) : (
            <EditorMultiplayerPanel />
          )}
        </StudioMultiplayerOnlineProvider>
      </StudioRuntimeEnvironmentProvider>
    </StudioStoresContext.Provider>,
  )
  bench.status = 'ready'
  show()
}

void main().catch((error) => {
  bench.status = 'failed'
  bench.error = String(error)
  show()
})
show()
