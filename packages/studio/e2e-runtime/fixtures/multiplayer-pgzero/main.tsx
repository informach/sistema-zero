import type { ConfirmedSnapshot, EntityStateView, PlayerSlot } from '@sistemazero/core/multiplayer'
import { StrictMode, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  type Adapter,
  encodeParticipantState,
  encodePredictionRender,
} from '../../../src/official-extensions/multiplayer/adapter-runtime-contract'
import {
  PGZERO_DEFINITIONS,
  PGZERO_PRIVATE_FIELD,
  PGZERO_TEAMS,
} from '../../../src/official-extensions/multiplayer/adapters/__fixtures__/pgzero/appearance'
import { PGZERO_PALETTE } from '../../../src/official-extensions/multiplayer/adapters/__fixtures__/pgzero/layout'
import { createPythonPgzeroAdapter } from '../../../src/official-extensions/multiplayer/adapters/pythonPgzero'
import { PYTHON_PGZERO_PRESENTATION } from '../../../src/official-extensions/multiplayer/adapters/pythonPgzeroPresentation'
import {
  createPythonPgzeroRuntimeBridge,
  type PythonPgzeroAppearance,
  type PythonPgzeroRuntimeHost,
  pythonPgzeroShapes,
} from '../../../src/official-extensions/multiplayer/adapters/pythonPgzeroRuntimeBridge'
import { createLocalRoom } from '../../../src/official-extensions/multiplayer/simulator/controller'
import { PlayerBadge } from '../../../src/official-extensions/multiplayer/simulator/PlayerWindow'
import { simulatorCopy } from '../../../src/official-extensions/multiplayer/simulator/panelCopy'
import { simulatorControls } from '../../../src/official-extensions/multiplayer/simulator/rulesControls'
import {
  type LocalRoomController,
  NETWORK_PRESETS,
} from '../../../src/official-extensions/multiplayer/simulator/types'
import { createPythonRuntimeProvider } from '../../../src/runtime/python/provider'
import { pythonPgzeroPresentation } from '../../../src/runtime/python/session'
import { preparePythonExecutionSnapshot } from '../../../src/runtime/python/snapshot'
import type { StudioRuntimeSession } from '../../../src/runtime/types'
import '../../../playground/styles.css'

/**
 * Bancada da MP-40 no navegador: quatro execuções REAIS do Python (quadro isolado, Worker com
 * Pyodide, renderizador Pygame Zero), cada uma rodando o jogo individual da criança, e a partida
 * compartilhada da sala local da MP-32 com o kernel WASM qualificado (o spec entrega os bytes em
 * `/kernel.wasm` e as regras compiladas pelo compilador real em `/rules.json`). A ponte de cada tela
 * fala com o quadro só pelo canal tipado da partida Pygame Zero (`pythonPgzeroPresentation`), e o
 * estado confirmado chega pela assinatura completa de cada vaga (`subscribeConfirmations`).
 */

const t = simulatorCopy('pt-BR')
const SLOTS: readonly PlayerSlot[] = [1, 2, 3, 4]

/** A nave da partida usa a arte que o projeto já tem (`images/heroi.png`), se o jogo a carregou. */
const APPEARANCE: readonly PythonPgzeroAppearance[] = [
  { role: 'player', image: 'images/heroi.png' },
  { role: 'item', color: '#facc15', pattern: 'dots', label: 'Estrela' },
  { role: 'item', color: '#f97316', pattern: 'checks', label: 'Perigo' },
]

/**
 * O jogo da criança: fundo, um retângulo dela no canto e o herói dela (J anda com ele, só aqui).
 * K quebra o jogo (para a prova do erro do interpretador).
 */
export const CHILD_PROGRAM = `import pgzrun

WIDTH = 640
HEIGHT = 480
TITLE = "Minha nave"

heroi = Actor("heroi", (60, 440))


def update():
    if keyboard.j:
        heroi.x += 4


def draw():
    screen.fill((20, 24, 60))
    screen.draw.filled_rect(Rect((560, 400), (60, 60)), (15, 118, 110))
    heroi.draw()


def on_key_down(key):
    if key == keys.K:
        1 / 0


pgzrun.go()
`

const FAILING_PROGRAM = `import pgzrun

WIDTH = 640
HEIGHT = 480
raise RuntimeError("erro de propósito")
`

interface Seat {
  slot: PlayerSlot
  frame: HTMLIFrameElement
  abort: AbortController
  session: StudioRuntimeSession
  bridge: PythonPgzeroRuntimeHost
  adapter: Adapter
  state: string
  errors: string[]
  disposed: boolean
  stopConfirmations: (() => void) | null
  confirmations: number
}

type Status = 'loading' | 'ready' | 'live' | 'cycling' | 'failed'

interface Proof {
  status: Status
  kernelHash: string | null
  live: {
    tick: number
    ships: Record<string, [number, number]>
    turbo: Record<string, boolean>
    stars: [number, number][]
    progress: number
    sessions: Record<string, string>
    shown: Record<string, { replicas: number; layer: number; intents: number } | null>
    personal: Record<string, { camera: string } | null>
    confirmations: Record<string, number>
    errors: string[]
  } | null
  cycles:
    | {
        cycle: number
        kernelInstances: number
        replicas: number[]
        entities: number[]
        frames: number
        reran: PlayerSlot | null
      }[]
    | null
  error: string | null
}

const fetchJson = async (path: string) => {
  const response = await fetch(path)
  if (!response.ok) throw new Error(`${path}: ${response.status}`)
  return response.json()
}

function Fixture() {
  const hosts = useRef<Record<number, HTMLDivElement | null>>({})
  const [theme, setTheme] = useState<'dark' | 'light'>('dark')
  const [proof, setProof] = useState<Proof>({
    status: 'loading',
    kernelHash: null,
    live: null,
    cycles: null,
    error: null,
  })
  const env = useRef<{
    configuration: {
      providerFrameURL: string
      runtime: { profileId: string; releaseId: string; manifestSha256: string }
    }
    skeleton: Record<string, unknown> & { files: Record<string, string> }
    rules: Record<string, unknown>
    kernel: { bytes: Uint8Array; hash: string }
    provider: ReturnType<typeof createPythonRuntimeProvider>
  } | null>(null)
  const match = useRef<{
    room: LocalRoomController
    rules: unknown
    seats: Map<PlayerSlot, Seat>
    lock: Promise<void>
    loop: ReturnType<typeof setInterval> | null
  } | null>(null)

  useEffect(() => {
    void (async () => {
      try {
        const [configuration, skeleton, rules, kernelHash] = await Promise.all([
          fetchJson('/configuration'),
          fetchJson('/project.json'),
          fetchJson('/rules.json'),
          fetch('/kernel.sha256').then((response) => response.text()),
        ])
        const bytes = new Uint8Array(await (await fetch('/kernel.wasm')).arrayBuffer())
        const frameOrigin = new URL(configuration.providerFrameURL).origin
        const provider = createPythonRuntimeProvider({
          id: 'mp40-pgzero-bench',
          allowedOrigins: [frameOrigin],
          async resolveFrame(selection) {
            if (selection.manifestSha256 !== configuration.runtime.manifestSha256)
              throw new Error('Distribuição desconhecida.')
            return {
              url: configuration.providerFrameURL,
              runtimeManifestSha256: configuration.runtime.manifestSha256,
            }
          },
        })
        env.current = {
          configuration,
          skeleton,
          rules,
          kernel: { bytes, hash: kernelHash.trim() },
          provider,
        }
        setProof((current) => ({ ...current, status: 'ready', kernelHash: kernelHash.trim() }))
      } catch (error) {
        setProof((current) => ({ ...current, status: 'failed', error: String(error) }))
      }
    })()
  }, [])

  async function startSeat(slot: PlayerSlot, program: string, rules: unknown): Promise<Seat> {
    const setup = env.current!
    const host = hosts.current[slot]!
    const frame = document.createElement('iframe')
    frame.title = `Tela do Jogador ${slot}`
    frame.className = 'block w-full rounded-xl border-2 border-sz-border bg-black'
    frame.style.aspectRatio = '4 / 3'
    frame.dataset.szMpFrame = String(slot)
    host.replaceChildren(frame)
    const project = {
      ...structuredClone(setup.skeleton),
      files: { ...setup.skeleton.files, 'main.py': program },
    }
    const snapshot = await preparePythonExecutionSnapshot(project as never)
    const abort = new AbortController()
    const session = await setup.provider.prepare({
      project: project as never,
      signal: abort.signal,
      frame,
      identity: {
        projectId: snapshot.projectId,
        revision: snapshot.revision,
        runtimeManifestSha256: snapshot.configuration.runtime.manifestSha256,
        instanceId: `mp40-${slot}`,
        runId: crypto.randomUUID(),
        writerEpoch: null,
      },
    })
    const port = pythonPgzeroPresentation(session)
    if (!port) throw new Error('A sessão não tem a porta da partida Pygame Zero.')
    const errors: string[] = []
    const bridge = createPythonPgzeroRuntimeBridge({
      target: port,
      definitions: PGZERO_DEFINITIONS,
      appearance: APPEARANCE,
      shapes: pythonPgzeroShapes(rules),
      palette: PGZERO_PALETTE,
      descriptor: PYTHON_PGZERO_PRESENTATION,
      controls: simulatorControls(rules),
      teams: PGZERO_TEAMS,
      privateField: PGZERO_PRIVATE_FIELD,
      onError: (error) => errors.push(String(error)),
    })
    const adapter = createPythonPgzeroAdapter(bridge)
    const seat: Seat = {
      slot,
      frame,
      abort,
      session,
      bridge,
      adapter,
      state: 'ready',
      errors,
      disposed: false,
      stopConfirmations: null,
      confirmations: 0,
    }
    // Parar ou falhar encerra a partida desta execução (a ponte e o adaptador saem juntos).
    session.subscribe((event) => {
      if (event.type === 'state') seat.state = event.state
      if (event.type === 'failed') seat.state = 'failed'
      if ((event.type === 'state' && event.state === 'stopped') || event.type === 'failed')
        releaseSeat(seat)
    })
    await adapter.attach({ playerSlot: slot, rules })
    await session.run()
    return seat
  }

  /** O pacote completo de cada tick da vaga vai ao adaptador desta tela. */
  function subscribe(seat: Seat, room: LocalRoomController) {
    seat.stopConfirmations?.()
    seat.stopConfirmations = room.view(seat.slot).subscribeConfirmations(
      (snapshot: ConfirmedSnapshot) => {
        if (seat.disposed) return
        seat.confirmations++
        try {
          seat.adapter.applyConfirmed(encodeParticipantState(snapshot), snapshot.effects)
        } catch (error) {
          seat.errors.push(String(error))
        }
      },
      (reason) => {
        if (reason !== 'replaced' && reason !== 'disposed' && !seat.disposed)
          seat.errors.push(`assinatura fechada: ${reason}`)
      },
    )
  }

  function releaseSeat(seat: Seat) {
    if (seat.disposed) return
    seat.disposed = true
    seat.stopConfirmations?.()
    seat.stopConfirmations = null
    try {
      seat.adapter.detach()
    } catch {
      // já solto
    }
    seat.bridge.dispose()
  }

  async function stopSeat(seat: Seat) {
    releaseSeat(seat)
    await seat.session.dispose()
    seat.abort.abort()
    seat.frame.remove()
  }

  function predicted(seat: Seat, room: LocalRoomController) {
    if (seat.disposed) return
    const current = room.view(seat.slot).current()
    if (current.confirmed && current.render)
      seat.adapter.applyPredicted(encodePredictionRender(current.render))
  }

  async function tick(count = 1) {
    const current = match.current!
    const work = current.lock.then(async () => {
      const controls = simulatorControls(current.rules)
      for (let index = 0; index < count; index++) {
        for (const seat of current.seats.values()) {
          if (seat.disposed) continue
          for (const input of seat.adapter.collectInput(current.room.stats().tick + 1)) {
            const request = { action: input.action, values: input.values }
            if (input.action === controls.movement?.action)
              current.room.view(seat.slot).sendInput(request)
            else current.room.view(seat.slot).sendAction(request)
          }
        }
        await current.room.step()
        for (const seat of current.seats.values()) predicted(seat, current.room)
      }
    })
    current.lock = work.catch(() => {})
    await work
  }

  async function openMatch(variant = 'cooperative') {
    const setup = env.current!
    const rules = setup.rules[variant]
    const room = await createLocalRoom({
      rules,
      kernel: setup.kernel,
      seed: { public: [11, 22, 55, 66], private: [33, 44, 77, 88, 99, 111, 222, 333] },
      simulationId: 'a0000000-0000-4000-8000-000000000040',
      network: NETWORK_PRESETS.ideal,
      networkSeed: 0x40,
    })
    for (const slot of SLOTS) await room.join(slot)
    await room.start()
    const seats = new Map<PlayerSlot, Seat>()
    match.current = { room, rules, seats, lock: Promise.resolve(), loop: null }
    for (const slot of SLOTS) seats.set(slot, await startSeat(slot, CHILD_PROGRAM, rules))
    await tick(1)
    for (const seat of seats.values()) subscribe(seat, room)
    await tick(1)
  }

  async function closeMatch() {
    const current = match.current
    if (!current) return
    if (current.loop) clearInterval(current.loop)
    match.current = null
    await current.lock
    for (const seat of current.seats.values()) await stopSeat(seat)
    await current.room.dispose()
  }

  function observe(): Proof['live'] {
    const current = match.current
    if (!current) return null
    const state = current.room.view(1).current().confirmed
    const entities: readonly EntityStateView[] = state?.publicState.entities ?? []
    return {
      tick: current.room.stats().tick,
      ships: Object.fromEntries(
        entities
          .filter((entity) => entity.definitionId === 'nave')
          .map((entity) => [String(entity.ownerSlot), [entity.position[0], entity.position[1]]]),
      ),
      turbo: Object.fromEntries(
        entities
          .filter((entity) => entity.definitionId === 'nave')
          .map((entity) => [
            String(entity.ownerSlot),
            entity.fields.find((field) => field.fieldId === 'turbo')?.value === true,
          ]),
      ),
      stars: entities
        .filter((entity) => entity.definitionId === 'estrela')
        .map((entity) => [entity.position[0], entity.position[1]]),
      progress: state?.publicState.objectives[0]?.progress ?? 0,
      sessions: Object.fromEntries(
        [...current.seats.values()].map((seat) => [String(seat.slot), seat.state]),
      ),
      shown: Object.fromEntries(
        [...current.seats.values()].map((seat) => [
          String(seat.slot),
          seat.disposed
            ? null
            : (({ replicas, layer, intents }) => ({ replicas, layer, intents }))(
                seat.bridge.counts(),
              ),
        ]),
      ),
      personal: Object.fromEntries(
        [...current.seats.values()].map((seat) => [
          String(seat.slot),
          seat.disposed ? null : seat.bridge.personal(),
        ]),
      ),
      confirmations: Object.fromEntries(
        [...current.seats.values()].map((seat) => [String(seat.slot), seat.confirmations]),
      ),
      errors: [...current.seats.values()].flatMap((seat) => seat.errors),
    }
  }

  // A prova é atualizada sempre (o spec lê a região "Dados da prova").
  const observation = useRef(observe)
  observation.current = observe
  useEffect(() => {
    const timer = setInterval(() => {
      setProof((current) =>
        current.status === 'live' ? { ...current, live: observation.current() } : current,
      )
    }, 150)
    return () => clearInterval(timer)
  }, [])

  const startLive = async () => {
    setProof((current) => ({ ...current, status: 'loading', error: null }))
    try {
      await openMatch()
      const current = match.current!
      // A sala anda a 30 Hz enquanto a partida está ao vivo.
      current.loop = setInterval(() => {
        void tick().catch((error: unknown) =>
          setProof((value) => ({ ...value, status: 'failed', error: String(error) })),
        )
      }, 33)
      setProof((value) => ({ ...value, status: 'live', live: observe() }))
    } catch (error) {
      setProof((current) => ({ ...current, status: 'failed', error: String(error) }))
    }
  }

  const stopLive = async () => {
    await closeMatch()
    setProof((current) => ({ ...current, status: 'ready' }))
  }

  /** Para a execução de uma tela e roda o programa de novo (ou o que falha). */
  const rerun = async (slot: PlayerSlot, failing = false) => {
    const current = match.current
    if (!current) throw new Error('Sem partida.')
    const old = current.seats.get(slot)
    if (old) await stopSeat(old)
    const seat = await startSeat(slot, failing ? FAILING_PROGRAM : CHILD_PROGRAM, current.rules)
    current.seats.set(slot, seat)
    if (!seat.disposed) subscribe(seat, current.room)
  }

  const cycles = async () => {
    setProof((current) => ({ ...current, status: 'cycling', cycles: null, error: null }))
    try {
      await openMatch()
      const samples: NonNullable<Proof['cycles']> = []
      for (let cycle = 1; cycle <= 100; cycle++) {
        const current = match.current!
        const slot = SLOTS[cycle % SLOTS.length]!
        current.room.view(slot).sendInput({ action: 'move', values: [cycle % 2 ? 1 : -1, 0] })
        await tick(3)
        current.room.view(slot).sendInput({ action: 'move', values: [0, 0] })
        current.room.view(slot).sendAction({ action: 'turbo', values: [] })
        await tick(3)
        let reran: PlayerSlot | null = null
        if (cycle % 10 === 0) {
          // A sala recomeça e uma tela roda o programa de novo (outra a cada vez).
          for (const seat of current.seats.values()) {
            seat.stopConfirmations?.()
            seat.stopConfirmations = null
            seat.adapter.detach()
          }
          await current.room.reset()
          for (const seat of current.seats.values()) seat.bridge.clear()
          for (const seat of current.seats.values())
            await seat.adapter.attach({ playerSlot: seat.slot, rules: current.rules })
          await current.room.start()
          // A assinatura precisa da previsão pronta: um tick antes de assinar e de rodar de novo.
          await tick(1)
          reran = SLOTS[(cycle / 10) % SLOTS.length]!
          for (const seat of current.seats.values())
            if (seat.slot !== reran) subscribe(seat, current.room)
          await rerun(reran)
          await tick(1)
        }
        await tick(1)
        for (const seat of current.seats.values()) await seat.bridge.flush()
        samples.push({
          cycle,
          kernelInstances: current.room.stats().liveKernelInstances,
          replicas: SLOTS.map((each) => current.seats.get(each)!.bridge.counts().replicas),
          entities: SLOTS.map(
            (each) => current.room.view(each).current().confirmed!.publicState.entities.length,
          ),
          frames: document.querySelectorAll('[data-sz-mp-frame]').length,
          reran,
        })
        const errors = [...current.seats.values()].flatMap((seat) => seat.errors)
        if (errors.length) throw new Error(errors.join('; '))
      }
      await closeMatch()
      setProof((current) => ({ ...current, status: 'ready', cycles: samples }))
    } catch (error) {
      setProof((current) => ({ ...current, status: 'failed', error: String(error) }))
      await closeMatch().catch(() => {})
    }
  }

  // O spec dirige a bancada por aqui (parar e rodar de novo uma tela, o programa que falha e a
  // captura da capa de uma tela).
  useEffect(() => {
    ;(globalThis as unknown as { mp40: unknown }).mp40 = {
      rerun: (slot: PlayerSlot, failing = false) => rerun(slot, failing),
      capture: async (slot: PlayerSlot) => {
        const seat = match.current?.seats.get(slot)
        if (!seat?.session.captureSnapshot) return null
        return (await seat.session.captureSnapshot())?.dataUrl ?? null
      },
    }
  })

  const statusText: Record<Status, string> = {
    loading: 'Preparando o Python, o kernel e as regras…',
    ready: 'Pronto para testar.',
    live: 'Partida ao vivo: clique numa tela e ande com as setas ou tocando onde a nave deve ir; espaço liga o turbo e C troca a câmera.',
    cycling: 'Recomeçando a partida cem vezes…',
    failed: 'Algo deu errado. Veja o detalhe abaixo.',
  }
  const busy = proof.status === 'loading' || proof.status === 'cycling'

  return (
    <main data-sz-theme={theme} className="min-h-screen bg-sz-bg p-4 text-sz-fg">
      <section className="mx-auto flex max-w-5xl flex-col gap-3" aria-labelledby="titulo">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 id="titulo" className="sz-ui-display m-0 text-2xl">
            Pygame Zero no Multiplayer
          </h1>
          <span className="sz-pro-pill" data-sz-mp40-status={proof.status}>
            {proof.status === 'live' ? 'Ao vivo' : 'Teste local'}
          </span>
        </div>
        <p
          role="note"
          className="m-0 rounded-xl border-2 border-sz-border bg-sz-panel-soft px-3 py-2 text-sm font-bold"
        >
          {t('banner')}
        </p>
        <div className="flex flex-wrap gap-2">
          {proof.status === 'live' ? (
            <button type="button" className="sz-pro-btn sz-touch-target" onClick={stopLive}>
              Encerrar partida
            </button>
          ) : (
            <button
              type="button"
              className="sz-pro-btn sz-pro-btn--primary sz-touch-target"
              disabled={busy}
              onClick={startLive}
            >
              Partida ao vivo
            </button>
          )}
          <button
            type="button"
            className="sz-pro-btn sz-touch-target"
            disabled={busy || proof.status === 'live'}
            onClick={cycles}
          >
            Recomeçar cem vezes
          </button>
          <button
            type="button"
            className="sz-pro-btn sz-touch-target"
            onClick={() => setTheme((value) => (value === 'dark' ? 'light' : 'dark'))}
          >
            Tema {theme === 'dark' ? 'claro' : 'escuro'}
          </button>
        </div>
        <p role="status" aria-live="polite" className="m-0 text-sm font-bold">
          {statusText[proof.status]}
        </p>
        {proof.error ? (
          <p role="alert" className="m-0 text-sm">
            {proof.error}
          </p>
        ) : null}
        <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2">
          {SLOTS.map((slot) => (
            <li key={slot} className="sz-pro-card flex flex-col gap-2 p-3">
              <PlayerBadge slot={slot} t={t} />
              <p className="m-0 text-sm" data-sz-mp40-personal={slot}>
                {`Câmera: ${proof.live?.personal[slot]?.camera ?? 'quadro'}`}
              </p>
              {/* Quem joga só por toque também tem o botão e a câmera (a ponte usa a mesma fila). */}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="sz-pro-btn sz-touch-target"
                  disabled={proof.status !== 'live'}
                  aria-label={`Turbo do Jogador ${slot}`}
                  onClick={() => match.current?.seats.get(slot)?.bridge.press('turbo')}
                >
                  Turbo
                </button>
                <button
                  type="button"
                  className="sz-pro-btn sz-touch-target"
                  disabled={proof.status !== 'live'}
                  aria-label={`Câmera do Jogador ${slot}`}
                  onClick={() => match.current?.seats.get(slot)?.bridge.toggleCamera()}
                >
                  Câmera
                </button>
              </div>
              <div
                ref={(element) => {
                  hosts.current[slot] = element
                }}
                className="min-h-24"
                data-sz-mp40-host={slot}
              />
            </li>
          ))}
        </ul>
      </section>
      <output hidden aria-label="Dados da prova">
        {JSON.stringify(proof)}
      </output>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Fixture />
  </StrictMode>,
)
