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
import { EditorMultiplayerPanel } from '../../../src/official-extensions/multiplayer/editorHost/EditorMultiplayerPanel'
import type { StudioRuntimeEnvironment } from '../../../src/runtime/environment'
import { createPythonRuntimeProvider } from '../../../src/runtime/python/provider'
import { createStudioRuntimeRegistry } from '../../../src/runtime/registry'
import { refinePythonProjectDocument } from '../../../src/state/pythonProjectValidation'
import { StudioStoresContext } from '../../../src/state/storesContext'
import { createStudioStores } from '../../../src/state/studioStores'
import { StudioRuntimeEnvironmentProvider } from '../../../src/studio/runtime-environment'
import { createPythonExecutionController } from '../../../src/runtime/python/controller'
import { preparePythonAnalysisSession } from '../../../src/python/language/session'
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
  const [configuration, distribution, skeleton] = await Promise.all([
    json('/configuration'),
    json('/distribution'),
    json('/project.json'),
  ])
  const mode = new URL(location.href).searchParams.get('mode') ?? 'bridge'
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
  const project = await refinePythonProjectDocument({
    ...skeleton,
    id: 'multiplayer-lab-turtle',
    mode,
    installedExtensions: [
      ...skeleton.installedExtensions,
      {
        id: 'multiplayer',
        version: MULTIPLAYER_AUTHORING_VERSION,
        installedAt: skeleton.createdAt,
      },
    ],
    files: { 'main.py': source['main.py'] },
    assets: [],
  })
  const stores = createStudioStores()
  stores.project.getState().setProject(project as never)
  // A prova de "mudou o código": a store muda como a edição do editor mudaria.
  Object.assign(globalThis, {
    labBench: {
      edit() {
        const current = stores.project.getState().project as typeof project
        stores.project.getState().setProject({
          ...current,
          files: { 'main.py': `${current.files['main.py']}\n# mudou\n` },
        } as never)
      },
    },
  })
  // QA só: prova de controle, o Python comum de um jogador, sem o Multiplayer, pelo caminho do editor.
  const plain = await refinePythonProjectDocument({ ...skeleton, id: 'controle-turtle', mode: 'bridge' })
  Object.assign((globalThis as unknown as { labBench: object }).labBench, {
    async controlAnalysis(hidden: boolean) {
      const started = performance.now()
      const frame = document.createElement('iframe')
      frame.hidden = hidden
      document.body.append(frame)
      try {
        const resolved = await environment.resolvePythonAnalysis(plain as never, new AbortController().signal)
        const session = await preparePythonAnalysisSession({ frame, ...resolved, runtimeManifestSha256: configuration.runtime.manifestSha256, signal: new AbortController().signal })
        const parsed = await session.parse({ projectId: plain.id, instanceId: 'controle', path: 'main.py', revision: 'a'.repeat(64), generation: 1 }, 'x = 1\n')
        session.dispose()
        return { ok: Boolean(parsed.tree), ms: Math.round(performance.now() - started) }
      } catch (error) {
        return { ok: false, ms: Math.round(performance.now() - started), error: String(error) }
      } finally {
        frame.remove()
      }
    },
    async controlRun() {
      const started = performance.now()
      const holder = document.createElement('div')
      holder.style.width = '640px'
      holder.style.height = '480px'
      document.body.append(holder)
      const events: string[] = []
      const controller = createPythonExecutionController({
        instanceId: 'controle-run',
        project: () => plain as never,
        environment: () => environment,
        canExecute: () => true,
        mountFrame: (staging) => {
          const frame = document.createElement('iframe')
          frame.title = 'Controle Python'
          frame.style.width = '640px'
          frame.style.height = '480px'
          frame.hidden = staging === true
          holder.append(frame)
          return { frame, release: () => frame.remove(), present: () => { frame.hidden = false } }
        },
        onEvent: (event) => { if (event.type === 'failed') events.push(`failed: ${event.message}`) },
      })
      void controller.run().catch((error) => events.push(`run: ${String(error)}`))
      const deadline = performance.now() + 60_000
      while (performance.now() < deadline) {
        const status = controller.getSnapshot().status
        if (status === 'running' || status === 'completed' || status === 'failed') break
        await new Promise((r) => setTimeout(r, 200))
      }
      return { status: controller.getSnapshot().status, error: controller.getSnapshot().error ?? null, events, ms: Math.round(performance.now() - started) }
    },
  })
  createRoot(document.getElementById('lab')!).render(
    <StudioStoresContext.Provider value={stores}>
      <StudioRuntimeEnvironmentProvider value={environment}>
        <EditorMultiplayerPanel />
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
