import { type PlayerSlot, validateRules } from '@sistemazero/core/multiplayer'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { PreviewIframe } from '../../../src/components/preview/PreviewIframe'
import type { Project } from '../../../src/core/project'
import {
  createLocalMultiplayerExecution,
  type LocalMultiplayerExecution,
} from '../../../src/official-extensions/multiplayer/bridge/localExecution'
import { bindLoadedMultiplayerFrame } from '../../../src/official-extensions/multiplayer/bridge/window'
import {
  createRoomClock,
  type RoomClock,
} from '../../../src/official-extensions/multiplayer/simulator/clock'
import { PlayerBadge } from '../../../src/official-extensions/multiplayer/simulator/PlayerWindow'
import { simulatorCopy } from '../../../src/official-extensions/multiplayer/simulator/panelCopy'
import {
  type LocalRoomClient,
  openLocalRoom,
} from '../../../src/official-extensions/multiplayer/simulator/roomClient'
import { simulatorControls } from '../../../src/official-extensions/multiplayer/simulator/rulesControls'
import { prepareEditableStudioProject } from '../../../src/state/editableProjectValidation'
import type { PreviewDocumentFactory } from '../../../src/state/previewDocumentFactory'
import { StudioStoresContext } from '../../../src/state/storesContext'
import { createStudioStores } from '../../../src/state/studioStores'
import { STANDALONE_CONFIG, StudioConfigProvider } from '../../../src/studio/config'
import { StudioExecutionProvider } from '../../../src/studio/observation'
import { payloadSchema, SAVED_MARKER } from './payload'
import '../../../playground/styles.css'

const slots: readonly PlayerSlot[] = [1, 2, 3, 4]
const t = simulatorCopy('pt-BR')
const policy = {
  editingAccess: 'author' as const,
  autoRun: false,
  requireIsolatedPreview: false,
  muted: false,
}
// Only source-bearing fields enter compilation. Timestamps, local revision and dirty flags do not.
const source = (p: Project) =>
  JSON.stringify({
    files: p.files,
    extraFiles: p.extraFiles ?? [],
    assets: p.assets ?? [],
    installedExtensions: p.installedExtensions ?? [],
    runtime: p.runtime,
    kind: p.kind,
    programmingLanguage: p.programmingLanguage,
  })

async function inputs() {
  const [raw, wasm] = await Promise.all([fetch('/project.json'), fetch('/kernel.wasm')])
  if (!raw.ok || !wasm.ok) throw new Error('Artefatos da prova ausentes.')
  const payload = payloadSchema.parse(await raw.json())
  const project = await prepareEditableStudioProject(payload.project)
  if (!project || project.programmingLanguage === 'python') throw new Error('Projeto inválido.')
  const checked = validateRules(payload.rules)
  if (!checked.ok) throw new Error('Regras inválidas.')
  const bytes = new Uint8Array(await wasm.arrayBuffer())
  const digest = await crypto.subtle.digest('SHA-256', bytes.slice())
  const hash = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
  if (hash !== payload.kernelHash) throw new Error('O kernel recebido não é o qualificado.')
  return { payload, project, rules: checked.value, kernel: { bytes, hash } }
}

function App() {
  const [stores] = useState(() =>
    createStudioStores({
      persistence: {
        load: async () => null,
        save: async (project) => {
          saved.current = JSON.stringify(project)
          writes.current++
        },
      },
    }),
  )
  const writes = useRef(0),
    saved = useRef<string | null>(null)
  const [loaded, setLoaded] = useState<Awaited<ReturnType<typeof inputs>> | null>(null)
  const [phase, setPhase] = useState('abrindo')
  const [error, setError] = useState<string | null>(null)
  const [checkingProtection, setCheckingProtection] = useState(false)
  const protection = useRef<HTMLOutputElement>(null)
  const protectionWorker = useRef<Worker | null>(null)
  const host = useRef<HTMLDivElement>(null),
    proof = useRef<HTMLOutputElement>(null)
  const room = useRef<LocalRoomClient | null>(null),
    clock = useRef<RoomClock | null>(null)
  const runs = useRef<LocalMultiplayerExecution[]>([])
  const controllers = useRef<AbortController[]>([])
  const restarts = useRef(0),
    retiredByRoom = useRef(0)
  const previousNonces = useRef<string[]>([])
  const factory = useRef<PreviewDocumentFactory | null>(null)
  const fail = useCallback((reason: unknown) => {
    setError(String(reason))
    setPhase('falhou')
    clock.current?.stop()
    for (const controller of controllers.current) controller.abort()
    void room.current
      ?.dispose()
      .catch((error) => console.error('Falha na limpeza da bancada', error))
  }, [])
  function publish() {
    if (!proof.current) return
    const state = room.current?.snapshot
    proof.current.textContent = JSON.stringify({
      tick: state?.stats.tick ?? 0,
      status: state?.stats.status ?? null,
      failure: state?.stats.failure ?? null,
      closed: room.current?.closed ?? true,
      restarts: restarts.current,
      retiredByRoom: retiredByRoom.current,
      kernelHash: loaded?.kernel.hash ?? null,
      instances: state?.stats.liveKernelInstances ?? 0,
      players: state?.stats.players.length ?? 0,
      active: runs.current.filter((run) => !run.signal.aborted).length,
      saved: writes.current,
      sourceSaved: saved.current !== null,
      editorProject: stores.project.getState().project?.id ?? null,
      publicState: state?.views[2]?.confirmed?.publicState ?? null,
      heroes: slots.map(
        (slot) =>
          state?.views[slot]?.confirmed?.publicState.entities
            .filter((entity) => entity.playerBinding)
            .map((entity) => ({
              owner: entity.ownerSlot,
              x: entity.position[0],
              y: entity.position[1],
            })) ?? [],
      ),
    })
  }
  useEffect(() => {
    let canceled = false
    void inputs()
      .then((data) => {
        if (canceled) return
        const initial = structuredClone(data.project)
        initial.files['script.js'] = initial.files['script.js'].replace(SAVED_MARKER, '')
        stores.project.getState().hydrateProject(initial)
        stores.ui.getState().setPreviewRunning(false)
        setLoaded(data)
      })
      .catch(fail)
    return () => {
      canceled = true
      protectionWorker.current?.terminate()
      clock.current?.stop()
      for (const controller of controllers.current) controller.abort()
      void room.current?.dispose()
    }
  }, [stores, fail])
  useEffect(() => {
    if (!loaded) return
    let stopped = false,
      frame = 0
    async function ready() {
      const candidate = stores.previewDocument.get()
      if (candidate) {
        const result = await candidate({
          parentOrigin: location.origin,
          trustedScripts: [],
          transformScript: (s) => s,
        })
        if (stopped) return
        if ('document' in result) {
          factory.current = candidate
          setPhase('pronto')
          return
        }
      }
      if (!stopped)
        frame = requestAnimationFrame(() => {
          void ready().catch(fail)
        })
    }
    void ready().catch(fail)
    return () => {
      stopped = true
      cancelAnimationFrame(frame)
    }
  }, [loaded, stores, fail])

  async function start() {
    if (!loaded || !factory.current || !host.current || room.current)
      throw new Error('Prévia indisponível.')
    setPhase('preparando')
    const data = loaded
    const unregister = stores.pendingEditorEdits.register(() => {
      unregister()
      stores.project.getState().setFile('script.js', data.project.files['script.js'])
    })
    room.current = await openLocalRoom({
      rules: data.rules,
      kernel: data.kernel,
      seed: { public: [11, 22, 55, 66], private: [33, 44, 77, 88, 99, 111, 222, 333] },
      networkSeed: 1,
    })
    const local = room.current
    for (const slot of slots) await local.join(slot)
    await local.start()
    local.subscribe(publish)
    await mountDocuments(local, data)
    clock.current = createRoomClock({ step: (ticks) => local.step(ticks), onError: fail })
    clock.current.start()
    publish()
    setPhase('jogando')
  }
  async function mountDocuments(local: LocalRoomClient, data: Awaited<ReturnType<typeof inputs>>) {
    const createDocument = factory.current
    const container = host.current
    if (!createDocument || !container) throw new Error('Fábrica ou janelas indisponíveis.')
    for (const slot of slots) {
      const controller = new AbortController()
      controllers.current.push(controller)
      const result = await createDocument({
        parentOrigin: location.origin,
        transformScript: (s) => s,
        trustedScripts: [],
        multiplayer: {
          signal: controller.signal,
          async prepare(snapshot, signal) {
            const normalized = await prepareEditableStudioProject(snapshot)
            if (
              !normalized ||
              normalized.programmingLanguage === 'python' ||
              source(normalized) !== source(data.project)
            )
              throw new Error('O snapshot gravado diverge do projeto que o compilador conferiu.')
            const savedRaw: unknown = saved.current ? JSON.parse(saved.current) : null
            const confirmedSaved = await prepareEditableStudioProject(savedRaw)
            if (
              !confirmedSaved ||
              confirmedSaved.programmingLanguage === 'python' ||
              source(confirmedSaved) !== source(normalized)
            )
              throw new Error('A preparação chegou antes do recibo da gravação.')
            const execution = await createLocalMultiplayerExecution({
              room: local,
              slot,
              rules: data.rules,
              signal,
            })
            if (execution.context.rulesHash !== data.payload.rulesHash)
              throw new Error('Hash de regras divergente.')
            const controls = simulatorControls(data.rules)
            return {
              execution,
              declarationRules: data.payload.declarationRules,
              appearance: data.rules.entities.map(() => ({ w: 16, h: 16, color: '#38bdf8' })),
              controls: { movement: controls.movement, buttons: controls.buttons.slice(0, 2) },
            }
          },
        },
      })
      if (!('document' in result) || !result.execution)
        throw new Error('A fábrica recusou a participação.')
      const execution = result.execution
      if (previousNonces.current[slot - 1] === execution.context.nonce)
        throw new Error('Um documento novo reutilizou a identidade da execução anterior.')
      previousNonces.current[slot - 1] = execution.context.nonce
      runs.current.push(execution)
      const frame = document.createElement('iframe')
      frame.title = `Tela do Jogador ${slot}`
      frame.dataset.player = String(slot)
      frame.sandbox.add('allow-scripts')
      frame.width = '480'
      frame.height = '360'
      frame.className = 'w-full rounded-xl border-2 border-sz-border'
      const bound = new Promise<void>((resolve, reject) => {
        frame.addEventListener(
          'load',
          () => {
            void bindLoadedMultiplayerFrame({
              frame,
              owner: window,
              context: execution.context,
              rules: data.rules,
              sink: execution.sink,
              signal: execution.signal,
            })
              .then((bridge) => {
                execution.attach(bridge)
              })
              .then(resolve, reject)
          },
          { once: true },
        )
      })
      frame.srcdoc = result.document
      const section = container.querySelector(`[data-host="${slot}"]`)
      if (!section) throw new Error('Janela ausente.')
      section.append(frame)
      await bound
    }
  }
  async function restart() {
    const local = room.current
    if (!loaded || !local) throw new Error('Sala ausente.')
    setPhase('recomecando')
    clock.current?.stop()
    await local.step()
    const old = runs.current
    await local.reset()
    // The real room must revoke streams before any manual controller cleanup.
    const reasons = await Promise.all(old.map((run) => run.closed))
    if (reasons.some((reason) => reason !== 'replaced') || old.some((run) => !run.signal.aborted))
      throw new Error('A sala não revogou todas as execuções antigas.')
    retiredByRoom.current += old.length
    await Promise.all(old.map((run) => run.close('replaced')))
    for (const controller of controllers.current) controller.abort()
    controllers.current = []
    runs.current = []
    host.current?.querySelectorAll('iframe').forEach((frame) => {
      frame.remove()
    })
    await local.start()
    await mountDocuments(local, loaded)
    restarts.current++
    clock.current?.start()
    publish()
    setPhase('jogando')
  }
  async function checkProtection() {
    if (protectionWorker.current) throw new Error('A prova de proteção já está aberta.')
    setCheckingProtection(true)
    const worker = new Worker(new URL('./deadline-probe.worker.ts', import.meta.url), {
      type: 'module',
    })
    protectionWorker.current = worker
    try {
      const result = await new Promise<unknown>((resolve, reject) => {
        const timer = setTimeout(
          () => reject(new Error('A prova de proteção não respondeu.')),
          5_000,
        )
        worker.onmessage = (event: MessageEvent<unknown>) => {
          clearTimeout(timer)
          resolve(event.data)
        }
        worker.onerror = (event) => {
          event.preventDefault()
          clearTimeout(timer)
          reject(new Error('A prova de proteção não abriu.'))
        }
      })
      if (protection.current) protection.current.textContent = JSON.stringify(result)
    } finally {
      worker.terminate()
      protectionWorker.current = null
      setCheckingProtection(false)
    }
  }
  async function leaveFirst() {
    const execution = runs.current[0],
      controller = controllers.current[0]
    if (!execution || !controller) throw new Error('A participação não abriu.')
    await execution.close('left')
    controller.abort()
    host.current?.querySelector('iframe[data-player="1"]')?.remove()
    publish()
  }
  async function rejoinFirst() {
    if (!room.current) throw new Error('Sala ausente.')
    await room.current.join(1)
    publish()
  }
  function replaceProject() {
    if (!loaded) throw new Error('Projeto ausente.')
    const next = structuredClone(loaded.project)
    next.id = `${loaded.project.id}-outro-projeto`
    stores.project.getState().hydrateProject(next)
    publish()
  }
  async function inspect() {
    clock.current?.stop()
    await room.current?.step()
    publish()
    setPhase('conferindo')
  }
  async function stop() {
    clock.current?.stop()
    for (const controller of controllers.current) controller.abort()
    await Promise.all(runs.current.map((run) => run.close('replaced')))
    host.current?.querySelectorAll('iframe').forEach((frame) => {
      frame.remove()
    })
    await room.current?.dispose()
    publish()
    setPhase('parado')
  }
  return (
    <StudioStoresContext.Provider value={stores}>
      <StudioConfigProvider value={STANDALONE_CONFIG}>
        <StudioExecutionProvider value={policy}>
          <main className="mx-auto min-h-screen max-w-6xl space-y-4 bg-sz-bg p-6 text-sz-fg">
            <h1 className="text-2xl font-extrabold">Partida do projeto salvo</h1>
            <p>Teste local do editor com quatro jogadores. Não abre uma sala online.</p>
            <p role="status" data-phase={phase}>
              {error ?? phase}
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                className="rounded-xl bg-sz-accent px-4 py-3 font-bold text-sz-bg disabled:opacity-50"
                disabled={phase !== 'pronto'}
                onClick={() => void start().catch(fail)}
              >
                Começar
              </button>
              <button
                type="button"
                className="rounded-xl border-2 border-sz-border px-4 py-3 font-bold disabled:opacity-50"
                disabled={phase !== 'jogando'}
                onClick={() => void inspect().catch(fail)}
              >
                Conferir partida
              </button>
              <button
                type="button"
                className="rounded-xl border-2 border-sz-border px-4 py-3 font-bold disabled:opacity-50"
                disabled={phase !== 'jogando' && phase !== 'conferindo'}
                onClick={() => void stop().catch(fail)}
              >
                Parar a partida
              </button>
              <button
                type="button"
                className="rounded-xl border-2 border-sz-border px-4 py-3 font-bold disabled:opacity-50"
                disabled={phase !== 'jogando'}
                onClick={() => void leaveFirst().catch(fail)}
              >
                Encerrar Jogador 1
              </button>
              <button
                type="button"
                className="rounded-xl border-2 border-sz-border px-4 py-3 font-bold disabled:opacity-50"
                disabled={phase !== 'jogando'}
                onClick={() => void rejoinFirst().catch(fail)}
              >
                Reabrir vaga 1
              </button>
              <button
                type="button"
                className="rounded-xl border-2 border-sz-border px-4 py-3 font-bold disabled:opacity-50"
                disabled={phase !== 'jogando'}
                onClick={() => void restart().catch(fail)}
              >
                Recomeçar a sala
              </button>
              <button
                type="button"
                className="rounded-xl border-2 border-sz-border px-4 py-3 font-bold disabled:opacity-50"
                disabled={phase !== 'jogando'}
                onClick={replaceProject}
              >
                Trocar o projeto
              </button>
              <button
                type="button"
                className="rounded-xl border-2 border-sz-border px-4 py-3 font-bold disabled:opacity-50"
                disabled={phase !== 'pronto' || checkingProtection}
                onClick={() => void checkProtection().catch(fail)}
              >
                Conferir proteção do calculador
              </button>
            </div>
            <div ref={host} className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {slots.map((slot) => (
                <section
                  key={slot}
                  className="rounded-2xl border-2 border-sz-border p-4"
                  data-host={slot}
                >
                  <h2>
                    <PlayerBadge slot={slot} t={t} />
                  </h2>
                </section>
              ))}
            </div>
            <output
              className="block break-all text-xs"
              ref={proof}
              aria-label="Dados públicos da prova"
            />
            <output ref={protection} aria-label="Prova do prazo" className="block text-xs" />
            <div hidden>
              <PreviewIframe />
            </div>
          </main>
        </StudioExecutionProvider>
      </StudioConfigProvider>
    </StudioStoresContext.Provider>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz ausente.')
createRoot(root).render(<App />)
