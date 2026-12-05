import type { PlayerSlot } from '@sistemazero/core/multiplayer'
import { StrictMode, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import type * as THREE from 'three'
import { makeAnimatedGlb } from '../../../src/official-extensions/__tests__/three3d/assetFixtures'
import { gameThreeDRuntime } from '../../../src/official-extensions/game-3d/runtime'
import type { LocalEntityHandle } from '../../../src/official-extensions/multiplayer/adapter-runtime-contract'
import type {
  Game3dTestApi,
  Game3dWindow,
} from '../../../src/official-extensions/multiplayer/adapters/__fixtures__/game3d/game3dWindow'
import { GAME_3D_SOLO_SCRIPT } from '../../../src/official-extensions/multiplayer/adapters/__fixtures__/game3d/project'
import {
  GAME_3D_MODEL_NAMES,
  type Game3dRoom,
  openGame3dAdapterRoom,
  SLOTS,
} from '../../../src/official-extensions/multiplayer/adapters/__fixtures__/game3d/room'
import type { Game3dEventTarget } from '../../../src/official-extensions/multiplayer/adapters/game3dRuntimeBridge'
import { PlayerBadge } from '../../../src/official-extensions/multiplayer/simulator/PlayerWindow'
import { simulatorCopy } from '../../../src/official-extensions/multiplayer/simulator/panelCopy'
import '../../../playground/styles.css'

/**
 * Página de teste da MP-36 no navegador: quatro iframes da mesma origem, cada um com o runtime
 * REAL do Jogo 3D desenhando em WebGL, a sala local da MP-32 e o kernel WASM qualificado que o
 * spec entrega em `/kernel.wasm`. As regras chegam compiladas pelo compilador real (CLI Bun) em
 * `/rules.json`; o Three e os leitores de modelo vêm do pacote `three` do repositório, servidos
 * pelo spec (sem internet). Cada iframe lê os leitores por um endereço próprio, para o spec
 * atrasar (ou recusar) o GLB de uma tela sem mexer nas outras.
 *
 * O adaptador oficial, sobre a base comum, controla a entrada, as réplicas, a previsão e os
 * efeitos. A página apenas observa a cena renderizada e a compara ao kernel.
 */

const t = simulatorCopy('pt-BR')
/** As entidades do começo da partida, nomeadas pela página. */
const INITIAL = [1, 2, 3, 4, 50, 20, 21, 22, 60, 100, 101, 102, 70, 71] as const
const SAMPLE_COIN = 21

interface FrameWindow extends Game3dWindow {
  readonly iframe: HTMLIFrameElement
}

async function createFrameWindow(host: HTMLElement, slot: PlayerSlot): Promise<FrameWindow> {
  const iframe = document.createElement('iframe')
  iframe.title = `Tela do Jogador ${slot}`
  iframe.className = 'block w-full rounded-xl border-2 border-sz-border'
  iframe.style.aspectRatio = '16 / 9'
  iframe.dataset.szMpFrame = String(slot)
  host.replaceChildren(iframe)
  const win = iframe.contentWindow as (Window & typeof globalThis) | null
  const doc = iframe.contentDocument
  if (!win || !doc) throw new Error('O iframe do jogador não abriu.')
  const origin = window.location.origin
  const imports = {
    imports: {
      three: `${origin}/vendor/three/build/three.module.js`,
      'three/addons/': `${origin}/vendor/three-addons/${slot}/`,
    },
  }
  doc.open()
  doc.write(
    '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Jogo 3D</title>' +
      `<script type="importmap">${JSON.stringify(imports)}</script></head>` +
      '<body style="margin:0;background:#0b1020;overflow:hidden;position:relative">' +
      '<canvas id="palco" width="480" height="270" style="display:block;width:100%;height:100%"></canvas>' +
      // A camada do Multiplayer é do anfitrião (o placar da partida), separada do HUD do jogo.
      '<div data-mp-hud role="status" style="display:none;position:absolute;right:8px;bottom:8px;' +
      'padding:2px 8px;border-radius:8px;background:#0f172a;color:#fff;font:bold 14px sans-serif"></div>' +
      '</body></html>',
  )
  doc.close()
  const warnings: string[] = []
  win.addEventListener('error', (event) => warnings.push(`erro: ${event.message}`))
  win.console.warn = (...parts: unknown[]) => warnings.push(parts.map(String).join(' '))
  win.console.error = (...parts: unknown[]) => warnings.push(`erro: ${parts.map(String).join(' ')}`)
  const raw = win as unknown as Record<string, unknown>
  raw.__SZGAME_ASSETS = {}
  raw.__SZGAME_ASSETS_3D = Object.fromEntries(
    GAME_3D_MODEL_NAMES.map((name) => [name, { kind: 'model3d', dataUrl: makeAnimatedGlb(name) }]),
  )
  // O runtime como a prévia o carrega: um módulo com o texto composto, sem nada a mais.
  const runtime = doc.createElement('script')
  runtime.type = 'module'
  runtime.textContent = gameThreeDRuntime
  let runtimeError = false
  runtime.onerror = () => {
    runtimeError = true
  }
  doc.body.appendChild(runtime)
  // Inline module scripts execute without a load event in Chromium. Observe the actual API;
  // this is bounded condition polling, not an assumed delay before starting the project.
  const runtimeDeadline = performance.now() + 10_000
  while (!raw.SZGame3D && !runtimeError && performance.now() < runtimeDeadline)
    await new Promise((done) => setTimeout(done, 25))
  const api = raw.SZGame3D as Game3dTestApi | undefined
  runtime.remove()
  if (!api || runtimeError) {
    iframe.remove()
    throw new Error('O runtime do Jogo 3D não iniciou no iframe.')
  }
  /** O projeto da criança, como ela o escreve: outro módulo, que roda depois do runtime. */
  const run = () =>
    new Promise<void>((resolve, reject) => {
      const project = doc.createElement('script')
      project.type = 'module'
      project.textContent = GAME_3D_SOLO_SCRIPT
      const previous = api.currentScene()
      let settled = false
      const finish = (error?: Error) => {
        if (settled) return
        settled = true
        clearTimeout(deadline)
        unsubscribe()
        win.removeEventListener('error', onError)
        project.remove()
        if (error) reject(error)
        else resolve()
      }
      const onError = (event: ErrorEvent) =>
        finish(new Error(`O módulo do projeto falhou: ${event.message}`))
      const deadline = setTimeout(
        () => finish(new Error('O projeto não criou sua cena no prazo.')),
        10_000,
      )
      const unsubscribe = api.onLifecycle((event) => {
        if (event.type === 'dispose')
          finish(new Error('O projeto foi descartado durante a abertura.'))
        else if (event.scene && event.scene !== previous && event.scene === api.currentScene())
          finish()
        else if (event.type === 'restart' && !event.scene)
          finish(new Error('O projeto terminou sem cena.'))
      })
      win.addEventListener('error', onError)
      project.onerror = () => finish(new Error('O módulo do projeto não carregou.'))
      doc.body.appendChild(project)
    })

  // Só observa: quem treme a câmera continua sendo o runtime.
  let shakes = 0
  const cameraShake = api.cameraShake
  api.cameraShake = (strength, seconds) => {
    shakes++
    cameraShake(strength, seconds)
  }
  let listeners = 0
  const events: Game3dEventTarget = {
    addEventListener(type, listener) {
      listeners++
      win.addEventListener(type, listener as EventListener)
    },
    removeEventListener(type, listener) {
      listeners--
      win.removeEventListener(type, listener as EventListener)
    },
  }
  return {
    iframe,
    api,
    events,
    warnings,
    soloFactory: run,
    run,
    scene: () => api.currentScene(),
    // O navegador desenha no laço de animação do próprio runtime.
    frame() {},
    key(code, type, repeat = false) {
      win.dispatchEvent(new win.KeyboardEvent(type, { code, repeat, bubbles: true }))
    },
    fire(type) {
      win.dispatchEvent(new win.Event(type))
    },
    listenerCount: () => listeners,
    // O atraso dos modelos vem da rede (o spec segura os leitores de cada tela).
    holdModels() {},
    async releaseModels() {},
    heldModels: () => 0,
    hudTexts: () =>
      [...doc.querySelectorAll('[data-szr-panel="texto"]')].map(
        (element) => element.textContent ?? '',
      ),
    shakes: () => shakes,
    hud: (text) => {
      const layer = doc.querySelector<HTMLElement>('[data-mp-hud]')
      if (!layer) return
      layer.textContent = text
      // Sem placar, a camada some (não fica um retângulo vazio sobre o jogo).
      layer.style.display = text ? 'block' : 'none'
    },
    hostHud: () => doc.querySelector('[data-mp-hud]')?.textContent ?? '',
  }
}

async function loadInputs() {
  const [kernelResponse, rulesResponse] = await Promise.all([
    fetch('/kernel.wasm'),
    fetch('/rules.json'),
  ])
  if (!kernelResponse.ok || !rulesResponse.ok) throw new Error('Kernel ou regras ausentes.')
  const bytes = new Uint8Array(await kernelResponse.arrayBuffer())
  const digest = await crypto.subtle.digest('SHA-256', bytes.slice())
  const hash = Array.from(new Uint8Array(digest), (n) => n.toString(16).padStart(2, '0')).join('')
  const compiled = (await rulesResponse.json()) as { rules: unknown; rulesHash: string }
  return { kernel: { bytes, hash }, compiled }
}

type Status = 'loading' | 'ready' | 'live' | 'cycling' | 'failed'

interface Proof {
  status: Status
  kernelHash: string | null
  rulesHash: string | null
  live: {
    tick: number
    heroes: Record<number, readonly [number, number, number] | null>
    platformX: number | null
    replicas: Record<number, number>
    /** Réplicas fora do lugar que o kernel decidiu, somadas desde o começo (deve ficar zero). */
    misplaced: number
    /** Ticks em que o estado público das quatro vagas não era o mesmo. */
    diverged: number
    /** Onde está a câmera de cada tela (ela acompanha só o herói da própria janela). */
    cameras: Record<number, readonly number[]>
    /** Se a moeda de amostra já recebeu o GLB em cada tela. */
    modelLoaded: Record<number, boolean>
    warnings: Record<number, string[]>
    errors: string[]
  } | null
  liveFailures: string[] | null
  cycleBaseline: { geometries: number[]; textures: number[] } | null
  cycles:
    | {
        cycle: number
        kernelInstances: number
        models: number[]
        geometries: number[]
        textures: number[]
        listeners: number[]
      }[]
    | null
  error: string | null
}

/** A camada de apresentação da cena vigente da tela (onde a ponte põe as réplicas). */
function presentationGroup(window: Game3dWindow): THREE.Object3D | null {
  return window.scene()?.scene.getObjectByName('sz-apresentacao') ?? null
}

interface Shown {
  readonly handle: LocalEntityHandle
  readonly root: THREE.Object3D
}

/** Observação das réplicas criadas pelo adaptador na ordem do estado autorizado. */
function showInitial(match: Game3dRoom): Map<PlayerSlot, Map<number, Shown>> {
  return new Map(
    SLOTS.map((slot) => {
      const seat = match.seat(slot)
      const screen = new Map<number, Shown>()
      for (const id of INITIAL) {
        const handle = seat.bridge.findBoundEntity(id)
        const index = match
          .state(slot)
          .publicState.entities.findIndex((entity) => entity.entityId === id)
        const root = presentationGroup(seat.window)?.children[index]
        if (!handle || !root)
          throw new Error(`A entidade ${id} não foi apresentada pelo adaptador.`)
        screen.set(id, { handle, root })
      }
      return [slot, screen] as const
    }),
  )
}

/** Compara a apresentação ao estado confirmado/previsto, sem escrever na cena. */
function presentAll(
  match: Game3dRoom,
  screens: Map<PlayerSlot, Map<number, Shown>>,
  errors: string[],
): number {
  let wrong = 0
  for (const [slot, screen] of screens) {
    for (const [id, shown] of screen) {
      const view = match.view(slot, id)
      const entity = match.entity(slot, id)
      if (!view || !entity) {
        errors.push(`vaga ${slot}: a entidade ${id} saiu do estado`)
        continue
      }
      const predicted = match
        .seat(slot)
        .view.current()
        .render?.entities.find(
          (candidate) => candidate.entityId === id && candidate.generation === entity.generation,
        )
      const position = shown.root.position.toArray()
      const rotation = shown.root.quaternion.toArray()
      if (
        position.some((value, axis) => value !== (predicted?.position ?? entity.position)[axis]) ||
        rotation.some((value, axis) => value !== (predicted?.rotation ?? entity.rotation)[axis])
      )
        wrong++
    }
  }
  return wrong
}

function gpuInfo(window: Game3dWindow): { geometries: number; textures: number } {
  const renderer = window.scene()?.renderer
  if (
    !renderer ||
    !('info' in renderer) ||
    !renderer.info ||
    typeof renderer.info !== 'object' ||
    !('memory' in renderer.info)
  )
    throw new Error('O renderer não expôs sua memória.')
  const memory = renderer.info.memory
  if (
    !memory ||
    typeof memory !== 'object' ||
    !('geometries' in memory) ||
    !('textures' in memory) ||
    typeof memory.geometries !== 'number' ||
    typeof memory.textures !== 'number'
  )
    throw new Error('Contagem de GPU inválida.')
  return { geometries: memory.geometries, textures: memory.textures }
}

/** Load the declared assets BEFORE measuring the baseline; a late GLB is not a leak. */
async function warmResources(match: Game3dRoom, screens: Map<PlayerSlot, Map<number, Shown>>) {
  const deadline = performance.now() + 30_000
  while (
    !SLOTS.every((slot) =>
      slot === 4
        ? match.seat(slot).window.warnings.some((warning) => warning.includes('leitor de modelos'))
        : screens.get(slot)?.get(SAMPLE_COIN)?.root.children[0]?.userData.sz?.modelLoaded === true,
    )
  ) {
    if (performance.now() >= deadline)
      throw new Error('Os modelos não chegaram antes da medição da GPU.')
    await new Promise((done) => requestAnimationFrame(done))
  }
  await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
  return {
    geometries: SLOTS.map((slot) => gpuInfo(match.seat(slot).window).geometries),
    textures: SLOTS.map((slot) => gpuInfo(match.seat(slot).window).textures),
  }
}

function Fixture() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark')
  const [proof, setProof] = useState<Proof>({
    status: 'loading',
    kernelHash: null,
    rulesHash: null,
    live: null,
    liveFailures: null,
    cycleBaseline: null,
    cycles: null,
    error: null,
  })
  const hosts = useRef<Record<number, HTMLDivElement | null>>({})
  const frames = useRef<FrameWindow[]>([])
  const inputs = useRef<Awaited<ReturnType<typeof loadInputs>> | null>(null)
  const live = useRef<Game3dRoom | null>(null)
  const timer = useRef<number | null>(null)

  useEffect(() => {
    loadInputs().then(
      (loaded) => {
        inputs.current = loaded
        setProof((current) => ({
          ...current,
          status: 'ready',
          kernelHash: loaded.kernel.hash,
          rulesHash: loaded.compiled.rulesHash,
        }))
      },
      (error) => setProof((current) => ({ ...current, status: 'failed', error: String(error) })),
    )
  }, [])

  const open = () =>
    openGame3dAdapterRoom({
      rules: inputs.current!.compiled.rules,
      kernel: inputs.current!.kernel,
      windows: async (slot) => {
        const frame = await createFrameWindow(hosts.current[slot]!, slot)
        frames.current.push(frame)
        return frame
      },
    })

  /** Encerra a sala (que descarta o WebGL de cada tela) e tira os iframes. */
  const closeRoom = async (match: Game3dRoom) => {
    await match.close()
    frames.current.length = 0
    for (const slot of SLOTS) hosts.current[slot]?.replaceChildren()
  }

  const startLive = async () => {
    try {
      const match = await open()
      live.current = match
      await match.step(2)
      const screens = showInitial(match)
      const errors: string[] = []
      let misplaced = 0
      let diverged = 0
      setProof((current) => ({ ...current, status: 'live', liveFailures: null }))
      let busy = false
      timer.current = window.setInterval(() => {
        if (busy || live.current !== match) return
        busy = true
        match
          .step()
          .then(() => {
            misplaced += presentAll(match, screens, errors)
            const states = SLOTS.map((slot) => JSON.stringify(match.state(slot).publicState))
            if (states.some((state) => state !== states[0])) diverged++
            if (match.room.stats().tick % 5 !== 0) return
            const publicState = match.state(2).publicState
            const at = (id: number) => publicState.entities.find((item) => item.entityId === id)
            setProof((current) => ({
              ...current,
              live: {
                tick: match.room.stats().tick,
                heroes: Object.fromEntries(
                  SLOTS.map((slot) => {
                    const hero = at(slot)
                    return [
                      slot,
                      hero
                        ? ([hero.position[0], hero.position[1], hero.position[2]] as const)
                        : null,
                    ]
                  }),
                ),
                platformX: at(50)?.position[0] ?? null,
                replicas: Object.fromEntries(
                  SLOTS.map((slot) => [
                    slot,
                    presentationGroup(match.seat(slot).window)?.children.length ?? 0,
                  ]),
                ),
                misplaced,
                diverged,
                cameras: Object.fromEntries(
                  SLOTS.map((slot) => [
                    slot,
                    match.seat(slot).window.scene()?.camera.position.toArray() ?? [],
                  ]),
                ),
                modelLoaded: Object.fromEntries(
                  SLOTS.map((slot) => [
                    slot,
                    screens.get(slot)!.get(SAMPLE_COIN)!.root.children[0]?.userData.sz
                      ?.modelLoaded === true,
                  ]),
                ),
                warnings: Object.fromEntries(
                  SLOTS.map((slot) => [slot, [...match.seat(slot).window.warnings]]),
                ),
                errors: [...errors],
              },
            }))
          })
          .catch((error) => errors.push(String(error)))
          .finally(() => {
            busy = false
          })
      }, 1000 / 30)
    } catch (error) {
      setProof((current) => ({ ...current, status: 'failed', error: String(error) }))
    }
  }

  const stopLive = async () => {
    if (timer.current !== null) window.clearInterval(timer.current)
    timer.current = null
    const match = live.current
    live.current = null
    const failures: string[] = []
    if (match) {
      const listeners = SLOTS.map((slot) => match.seat(slot).window.listenerCount())
      await closeRoom(match)
      if (listeners.some((count) => count !== 4))
        failures.push(`listeners da ponte antes do fim: ${listeners.join(',')}`)
    }
    setProof((current) => ({ ...current, status: 'ready', liveFailures: failures }))
  }

  const cycles = async () => {
    setProof((current) => ({
      ...current,
      status: 'cycling',
      cycles: null,
      cycleBaseline: null,
      error: null,
    }))
    let active: Game3dRoom | null = null
    try {
      let match = await open()
      active = match
      const samples: NonNullable<Proof['cycles']> = []
      await match.step(2)
      const initial = showInitial(match)
      const cycleBaseline = await warmResources(match, initial)
      for (let cycle = 1; cycle <= 100; cycle++) {
        if (cycle % 10 === 0) {
          await closeRoom(match)
          match = await open()
          active = match
        } else await match.reset()
        // Um restart pela prévia por volta: espera a cena nova do ciclo de vida oficial.
        const seat = match.seat(((cycle % 4) + 1) as PlayerSlot)
        await new Promise<void>((resolve, reject) => {
          const unsubscribe = seat.window.api.onLifecycle((event) => {
            if (event.type !== 'restart' && event.type !== 'dispose') return
            unsubscribe()
            if (
              event.type === 'restart' &&
              event.scene === seat.window.api.currentScene() &&
              event.scene
            )
              resolve()
            else reject(new Error('O recomeço não produziu uma cena viva.'))
          })
          try {
            seat.window.api.restart()
          } catch (error) {
            unsubscribe()
            reject(error)
          }
        })
        await match.step(2)
        showInitial(match)
        await match.step()
        // Dois quadros desenhados antes de medir a GPU.
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
        const current = match
        const info = (slot: PlayerSlot) => gpuInfo(current.seat(slot).window)
        samples.push({
          cycle,
          kernelInstances: current.room.stats().liveKernelInstances,
          models: SLOTS.map(
            (slot) => presentationGroup(current.seat(slot).window)?.children.length ?? -1,
          ),
          geometries: SLOTS.map((slot) => info(slot).geometries ?? -1),
          textures: SLOTS.map((slot) => info(slot).textures ?? -1),
          listeners: SLOTS.map((slot) => current.seat(slot).window.listenerCount()),
        })
      }
      await closeRoom(match)
      active = null
      setProof((current) => ({ ...current, status: 'ready', cycles: samples, cycleBaseline }))
    } catch (error) {
      setProof((current) => ({ ...current, status: 'failed', error: String(error) }))
    } finally {
      if (active) await closeRoom(active)
    }
  }

  const statusText: Record<Status, string> = {
    loading: 'Preparando o kernel e as regras…',
    ready: 'Pronto para testar.',
    live: 'Partida ao vivo: clique numa tela, ande com as setas e pule com espaço.',
    cycling: 'Recomeçando a partida cem vezes…',
    failed: 'Algo deu errado. Veja o detalhe abaixo.',
  }
  const busy = proof.status === 'loading' || proof.status === 'cycling'

  return (
    <main data-sz-theme={theme} className="min-h-screen bg-sz-bg p-4 text-sz-fg">
      <section className="mx-auto flex max-w-5xl flex-col gap-3" aria-labelledby="titulo">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 id="titulo" className="sz-ui-display m-0 text-2xl">
            Jogo 3D no Multiplayer
          </h1>
          <span className="sz-pro-pill" data-sz-mp36-status={proof.status}>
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
              <div
                ref={(element) => {
                  hosts.current[slot] = element
                }}
                className="min-h-24"
                data-sz-mp36-host={slot}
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
