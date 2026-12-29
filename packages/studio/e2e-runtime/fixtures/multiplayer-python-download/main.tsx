/**
 * MP-49 (simulado): o botão "Baixar o código" do EDITOR DE VERDADE (`StudioEditor`, com a barra e o
 * menu "Mais opções") num projeto Python com o Multiplayer de um dos cinco motores. O ambiente é o
 * do laboratório (`multiplayer-python-lab`): o catálogo e o registro com a release de QA, o quadro
 * protegido do servidor de provas e o quadro de análise da MESMA distribuição (onde o editor compila
 * as regras para o pacote); o kernel vem do app (`/multiplayer/`, a rota do playground). O spec
 * entrega a configuração, a release, o esqueleto do motor e o jogo (`/jogo.json`). Nada aqui
 * substitui o compilador, o analisador, o kernel ou a montagem do zip.
 *
 * MP-51: com `laboratorio: true` no jogo, o editor liga o laboratório e a galeria da equipe (como
 * as contas de equipe): a aba "Quatro jogadores" com os exemplos de referência e as quatro telas.
 */
import { MULTIPLAYER_AUTHORING_VERSION } from '@sistemazero/core/multiplayer/compiler-contract'
import {
  createStudioRuntimeCatalog,
  StudioRuntimeReleaseSchema,
} from '@sistemazero/core/studio/runtime-catalog'
import { createRoot } from 'react-dom/client'
import { StudioEditor } from '../../../src/index'
import type { StudioRuntimeEnvironment } from '../../../src/runtime/environment'
import { createPythonRuntimeProvider } from '../../../src/runtime/python/provider'
import { createStudioRuntimeRegistry } from '../../../src/runtime/registry'
import { refinePythonProjectDocument } from '../../../src/state/pythonProjectValidation'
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

/** A imagem `nave` (16 x 16) que o `Actor('nave')` do ensaio do Pygame Zero procura. */
const NAVE =
  'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAFklEQVR42mNYLWRCEmIY1TCqYfhqAACXr/EBCe2/ygAAAABJRU5ErkJggg=='

async function main() {
  const [configuration, distribution, skeleton, game] = await Promise.all([
    json('/configuration'),
    json('/distribution'),
    json('/project.json'),
    json('/jogo.json'),
  ])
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
    id: 'multiplayer-download-probe',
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
  const project = await refinePythonProjectDocument({
    ...skeleton,
    id: `baixar-${game.motor}`,
    name: game.nome,
    mode: 'bridge',
    installedExtensions: [
      ...skeleton.installedExtensions,
      {
        id: 'multiplayer',
        version: MULTIPLAYER_AUTHORING_VERSION,
        installedAt: skeleton.createdAt,
      },
    ],
    files: { 'main.py': game.fonte },
    assets:
      game.motor === 'python-pgzero'
        ? [
            {
              id: 'nave',
              name: 'nave',
              kind: 'image',
              source: 'upload',
              proPath: 'images/nave.png',
              dataUrl: `data:image/png;base64,${NAVE}`,
            },
          ]
        : [],
  })
  createRoot(document.getElementById('editor')!).render(
    <div style={{ height: 900 }}>
      <StudioEditor
        initialProject={project as never}
        persistence="local"
        runtimeEnvironment={environment}
        pythonLevel={3}
        allowedModes={['blocks', 'bridge', 'code']}
        // MP-51: os exemplos de referência abrem pela galeria da equipe, na aba "Quatro jogadores".
        multiplayerLab={game.laboratorio === true}
        showExamples={game.laboratorio === true}
      />
    </div>,
  )
  bench.status = 'ready'
  show()
}

void main().catch((error) => {
  bench.status = 'failed'
  bench.error = String(error)
  show()
})
