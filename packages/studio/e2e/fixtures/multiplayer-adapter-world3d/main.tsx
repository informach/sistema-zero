import type { PlayerSlot } from '@sistemazero/core/multiplayer'
import { StrictMode, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import type * as THREE from 'three'
import { makeAnimatedGlb } from '../../../src/official-extensions/__tests__/three3d/assetFixtures'
import type { KitWindow } from '../../../src/official-extensions/multiplayer/adapters/__fixtures__/world3d/kitWindow'
import { world3dGeneratedScript } from '../../../src/official-extensions/multiplayer/adapters/__fixtures__/world3d/project'
import {
  openWorld3dAdapterRoom,
  SLOTS,
  type World3dRoom,
} from '../../../src/official-extensions/multiplayer/adapters/__fixtures__/world3d/room'
import type { World3dEventTarget } from '../../../src/official-extensions/multiplayer/adapters/world3dRuntimeBridge'
import { PlayerBadge } from '../../../src/official-extensions/multiplayer/simulator/PlayerWindow'
import { simulatorCopy } from '../../../src/official-extensions/multiplayer/simulator/panelCopy'
import {
  isWorld3dMapDefinition,
  type World3dPublishedMap,
} from '../../../src/official-extensions/world-3d/multiplayerMap'
import { world3DRuntime } from '../../../src/official-extensions/world-3d/runtime'
import '../../../playground/styles.css'

/**
 * Página de teste da MP-38 no navegador: quatro iframes da mesma origem, cada um com o runtime REAL
 * do Mundo 3D desenhando em WebGL (um módulo, como a prévia o carrega), o mundo da criança (outro
 * módulo: a execução gerenciada e `start`), a sala local da MP-32 e o kernel WASM qualificado que o
 * spec entrega em `/kernel.wasm`. As regras da sala, com o mapa publicado (a foto do mundo), chegam
 * do compilador real (CLI Bun) em `/rules.json`; o Three e os leitores de modelo vêm do pacote
 * `three` do repositório, servidos pelo spec (sem internet). Cada iframe lê os leitores por um
 * endereço próprio, para o spec atrasar (ou recusar) o modelo da pessoa numa tela só.
 *
 * O adaptador fino, sobre a base comum, controla a entrada, as réplicas, a previsão e os efeitos.
 * A página só observa a cena renderizada e a compara ao kernel.
 */

const t = simulatorCopy('pt-BR')

type TestApi = KitWindow['api'] & { cameraShake(strength: number, seconds: number): void }

interface FrameWindow extends KitWindow {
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
    '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Mundo 3D</title>' +
      `<script type="importmap">${JSON.stringify(imports)}</script></head>` +
      '<body style="margin:0;background:#0b1020;overflow:hidden;position:relative">' +
      // A camada do Multiplayer é do anfitrião (placar, vez, reação), separada do HUD do mundo.
      '<div data-mp-hud role="status" style="display:none;position:absolute;z-index:2000;right:8px;bottom:8px;' +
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
  raw.__SZGAME_SOUNDS = {}
  raw.__SZGAME_ASSETS_3D = {
    heroi: { kind: 'model3d', dataUrl: makeAnimatedGlb('heroi', ['Acenar']) },
  }
  // O runtime como a prévia o carrega: um módulo com o texto composto, sem nada a mais.
  const script = doc.createElement('script')
  script.type = 'module'
  script.textContent = world3DRuntime
  doc.body.appendChild(script)
  for (let index = 0; index < 400 && !raw.SZWorld3D; index++)
    await new Promise((done) => setTimeout(done, 25))
  const api = raw.SZWorld3D as TestApi | undefined
  if (!api) throw new Error('O runtime do Mundo 3D não iniciou no iframe.')
  /** O mundo da criança, como sai do gerador: outro módulo, que roda depois do runtime. */
  /**
   * O mundo da criança como sai do gerador (outro módulo, depois do runtime). O começo é o aviso
   * oficial da cena nova (`onLifecycle('scene')`), não uma sondagem; os modelos podem continuar
   * chegando, e o atraso ou a falha deles só muda a aparência.
   */
  const run = () =>
    new Promise<void>((resolve, reject) => {
      let settled = false
      let deadline: number | null = null
      let stop = () => {}
      const finish = () => {
        settled = true
        if (deadline !== null) window.clearTimeout(deadline)
        deadline = null
        stop()
      }
      const fail = (message: string) => {
        if (settled) return
        finish()
        reject(new Error(message))
      }
      // Um módulo inline que falha ao rodar avisa no 'error' da janela (o onerror do script só
      // vale para o carregamento): os dois contam como falha do início.
      const onError = (event: ErrorEvent) => fail(`O módulo do mundo falhou: ${event.message}`)
      win.addEventListener('error', onError)
      const unsubscribe = api.onLifecycle((event) => {
        if (settled) return
        if (event.type === 'dispose') fail('O mundo foi descartado durante o início.')
        // Só a cena que ainda é a vigente: um aviso enfileirado antes de um descarte não conta.
        else if (event.type === 'scene' && event.scene && event.scene === api.currentScene()) {
          finish()
          resolve()
        }
      })
      stop = () => {
        unsubscribe()
        win.removeEventListener('error', onError)
      }
      deadline = window.setTimeout(() => fail('O mundo não criou a cena.'), 20_000)
      const project = doc.createElement('script')
      project.type = 'module'
      project.textContent = world3dGeneratedScript()
      project.onerror = () => fail('O módulo do mundo não executou.')
      doc.body.appendChild(project)
    })
  let shakes = 0
  const cameraShake = api.cameraShake
  api.cameraShake = (strength, seconds) => {
    shakes++
    cameraShake(strength, seconds)
  }
  let listeners = 0
  const events: World3dEventTarget = {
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
    renderer: () => null,
    run,
    async loaded() {
      // A foto do mundo sai quando tudo carregou, logo antes de o laço ligar.
      for (let index = 0; index < 800 && !api.exportCollisionMap().ok; index++)
        await new Promise((done) => setTimeout(done, 25))
      const result = api.exportCollisionMap()
      if (!result.ok) throw new Error(`O mundo não terminou de carregar (${result.code}).`)
    },
    // O navegador desenha no laço de animação do próprio runtime.
    frame() {},
    key(code, type, repeat = false) {
      win.dispatchEvent(new win.KeyboardEvent(type, { code, key: code, repeat, bubbles: true }))
    },
    fire(type) {
      win.dispatchEvent(new win.Event(type))
    },
    listenerCount: () => listeners,
    // O atraso do modelo vem da rede (o spec segura os leitores de cada tela).
    holdModels() {},
    async releaseModels() {},
    heldModels: () => 0,
    shakes: () => shakes,
    hud: (text) => {
      const layer = doc.querySelector<HTMLElement>('[data-mp-hud]')
      if (!layer) return
      layer.textContent = text
      layer.style.display = text ? 'block' : 'none'
    },
    hostHud: () => doc.querySelector('[data-mp-hud]')?.textContent ?? '',
    soloFrames: () => Number(raw.__szSoloFrames ?? 0),
    global: (name) => raw[name],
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
  const compiled = (await rulesResponse.json()) as {
    rules: unknown
    map: World3dPublishedMap
    rulesHash: string
  }
  return { kernel: { bytes, hash }, compiled }
}

type Status = 'loading' | 'ready' | 'live' | 'cycling' | 'failed'
type Point = readonly [number, number, number]

interface Proof {
  status: Status
  kernelHash: string | null
  rulesHash: string | null
  terrainHash: string | null
  live: {
    tick: number
    avatars: Record<number, Point | null>
    lives: Record<number, number | null>
    flags: number
    stones: number
    replicas: Record<number, number>
    entities: Record<number, number>
    /** Réplicas fora do lugar que o kernel decidiu, somadas desde o começo (deve ficar zero). */
    misplaced: number
    /** Ticks em que o estado público das quatro vagas não era o mesmo. */
    diverged: number
    cameras: Record<number, readonly number[]>
    /** Se o avatar já usa o modelo do Molda em cada tela (fora disso, o boneco). */
    modelLoaded: Record<number, boolean>
    suspended: Record<number, boolean>
    personal: Record<number, { camera: string; tool: string | null; selected: number | null }>
    hud: Record<number, string>
    warnings: Record<number, string[]>
    errors: string[]
  } | null
  liveFailures: string[] | null
  cycleBaseline: { postProcessing: false; geometries: number[]; textures: number[] } | null
  cycles:
    | {
        cycle: number
        kernelInstances: number
        replicas: number[]
        entities: number[]
        flags: number
        geometries: number[]
        textures: number[]
        listeners: number[]
      }[]
    | null
  error: string | null
}

function presentationGroup(window: KitWindow): THREE.Object3D | null {
  return window.api.currentScene()?.scene.getObjectByName('sz-apresentacao') ?? null
}

const round = (value: number) => Math.round(value * 1e6) / 1e6
const poseKey = (position: readonly number[], rotation: readonly number[]) =>
  JSON.stringify([...position, ...rotation].map(round))

function ruleEntities(match: World3dRoom, slot: PlayerSlot) {
  return match
    .state(slot)
    .publicState.entities.filter((entity) => !isWorld3dMapDefinition(entity.definitionId))
}

/** Quantas réplicas desta tela não estão onde o kernel (confirmado, com a previsão) as pôs. */
function misplacedOn(match: World3dRoom, slot: PlayerSlot): number {
  const current = match.seat(slot).view.current()
  if (!current.confirmed) return 0
  const predicted = new Map((current.render?.entities ?? []).map((item) => [item.entityId, item]))
  const expected = ruleEntities(match, slot).map((entity) => {
    const own = predicted.get(entity.entityId)
    return own && own.generation === entity.generation
      ? poseKey(own.position, own.rotation)
      : poseKey(entity.position, entity.rotation)
  })
  const shown = (presentationGroup(match.seat(slot).window)?.children ?? []).map((root) =>
    poseKey(root.position.toArray(), root.quaternion.toArray()),
  )
  const left = [...expected]
  let wrong = 0
  for (const pose of shown) {
    const at = left.indexOf(pose)
    if (at >= 0) left.splice(at, 1)
    else wrong++
  }
  return wrong + left.length
}

/** O avatar 1 já é o modelo do Molda (e não as caixas do boneco)? */
function avatarModelLoaded(match: World3dRoom, slot: PlayerSlot): boolean {
  const avatar = ruleEntities(match, slot).find((item) => item.entityId === 1)
  if (!avatar) return false
  const key = poseKey(avatar.position, avatar.rotation)
  const root = (presentationGroup(match.seat(slot).window)?.children ?? []).find(
    (child) => poseKey(child.position.toArray(), child.quaternion.toArray()) === key,
  )
  let model = false
  root?.traverse((node) => {
    const geometry = (node as THREE.Mesh).geometry
    if (geometry && !['BoxGeometry', 'CylinderGeometry'].includes(geometry.type)) model = true
  })
  return model
}

function gpuInfo(window: KitWindow): { geometries: number; textures: number } {
  const memory = window.api.currentScene()?.renderer.info.memory
  if (!memory) throw new Error('O renderer não expôs sua memória.')
  return { geometries: memory.geometries, textures: memory.textures }
}

const frames = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))

function Fixture() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark')
  const [proof, setProof] = useState<Proof>({
    status: 'loading',
    kernelHash: null,
    rulesHash: null,
    terrainHash: null,
    live: null,
    liveFailures: null,
    cycleBaseline: null,
    cycles: null,
    error: null,
  })
  const hosts = useRef<Record<number, HTMLDivElement | null>>({})
  const inputs = useRef<Awaited<ReturnType<typeof loadInputs>> | null>(null)
  const live = useRef<World3dRoom | null>(null)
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
          terrainHash: loaded.compiled.map.terrainHash,
        }))
      },
      (error) => setProof((current) => ({ ...current, status: 'failed', error: String(error) })),
    )
  }, [])

  const open = () =>
    openWorld3dAdapterRoom({
      rules: inputs.current!.compiled.rules,
      map: inputs.current!.compiled.map,
      kernel: inputs.current!.kernel,
      windows: (slot) => createFrameWindow(hosts.current[slot]!, slot),
    })

  const closeRoom = async (match: World3dRoom) => {
    await match.close()
    for (const slot of SLOTS) hosts.current[slot]?.replaceChildren()
  }

  const startLive = async () => {
    try {
      const match = await open()
      live.current = match
      await match.step(2)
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
            if (live.current !== match) return
            for (const slot of SLOTS) misplaced += misplacedOn(match, slot)
            const states = SLOTS.map((slot) => JSON.stringify(match.state(slot).publicState))
            if (states.some((state) => state !== states[0])) diverged++
            if (match.room.stats().tick % 5 !== 0) return
            const publicState = match.state(2).publicState
            const avatar = (slot: number) =>
              publicState.entities.find(
                (item) => item.definitionId === 'avatar' && item.ownerSlot === slot,
              )
            const snapshot: NonNullable<Proof['live']> = {
              tick: match.room.stats().tick,
              avatars: Object.fromEntries(
                SLOTS.map((slot) => {
                  const found = avatar(slot)
                  return [
                    slot,
                    found
                      ? ([found.position[0], found.position[1], found.position[2]] as const)
                      : null,
                  ]
                }),
              ),
              lives: Object.fromEntries(
                SLOTS.map((slot) => {
                  const value = avatar(slot)?.fields.find((item) => item.fieldId === 'vida')?.value
                  return [slot, typeof value === 'number' ? value : null]
                }),
              ),
              flags: publicState.entities.filter((item) => item.definitionId === 'flag').length,
              stones: publicState.entities.filter((item) => item.definitionId === 'stone').length,
              replicas: Object.fromEntries(
                SLOTS.map((slot) => [
                  slot,
                  presentationGroup(match.seat(slot).window)?.children.length ?? 0,
                ]),
              ),
              entities: Object.fromEntries(
                SLOTS.map((slot) => [slot, ruleEntities(match, slot).length]),
              ),
              misplaced,
              diverged,
              cameras: Object.fromEntries(
                SLOTS.map((slot) => [
                  slot,
                  match.seat(slot).window.api.currentScene()?.camera.position.toArray() ?? [],
                ]),
              ),
              modelLoaded: Object.fromEntries(
                SLOTS.map((slot) => [slot, avatarModelLoaded(match, slot)]),
              ),
              suspended: Object.fromEntries(
                SLOTS.map((slot) => [slot, match.seat(slot).window.api.isLocalPlayerSuspended()]),
              ),
              personal: Object.fromEntries(
                SLOTS.map((slot) => {
                  const own = match.seat(slot).bridge.personal()
                  return [slot, { camera: own.camera, tool: own.toolLabel, selected: own.selected }]
                }),
              ),
              hud: Object.fromEntries(
                SLOTS.map((slot) => [slot, match.seat(slot).window.hostHud()]),
              ),
              warnings: Object.fromEntries(
                SLOTS.map((slot) => [slot, [...match.seat(slot).window.warnings]]),
              ),
              errors: [...errors],
            }
            // O React pode rodar o updater depois de a sala ser descartada: só dados prontos.
            setProof((current) =>
              live.current === match ? { ...current, live: snapshot } : current,
            )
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
    let active: World3dRoom | null = null
    const ready = async (match: World3dRoom) => {
      for (const slot of SLOTS) {
        const window = match.seat(slot).window
        await window.loaded()
        // O orçamento automático pode desligar o pós-processamento numa sala e mantê-lo noutra: a
        // comparação de recursos é feita sob a mesma configuração pública de efeitos (os testes
        // de partida e de pixels ficam com os efeitos automáticos do projeto).
        ;(window.api as unknown as { setEffects(on: string): void }).setEffects('desligados')
      }
      await match.step(2)
      await frames()
    }
    try {
      let match = await open()
      active = match
      await ready(match)
      const samples: NonNullable<Proof['cycles']> = []
      const cycleBaseline = {
        postProcessing: false as const,
        geometries: SLOTS.map((slot) => gpuInfo(match.seat(slot).window).geometries),
        textures: SLOTS.map((slot) => gpuInfo(match.seat(slot).window).textures),
      }
      for (let cycle = 1; cycle <= 100; cycle++) {
        if (cycle % 10 === 0) {
          // Nova carga: quatro documentos novos, o mesmo mundo publicado.
          await closeRoom(match)
          match = await open()
          active = match
          await ready(match)
        } else await match.reset()
        // O reinício leve da criança numa tela por volta: o mundo e a partida ficam.
        match.seat(((cycle % 4) + 1) as PlayerSlot).window.api.restart()
        await match.step(2)
        // Deltas da partida: duas bandeiras fincadas (somem no próximo recomeço). Em ticks
        // diferentes: duas criações no mesmo tick são concorrentes e o kernel aceita uma só.
        match.action(3, 'bandeira')
        await match.step()
        match.action(4, 'bandeira')
        for (let index = 0; index < 6; index++) await match.step()
        await frames()
        const current = match
        const info = (slot: PlayerSlot) => gpuInfo(current.seat(slot).window)
        samples.push({
          cycle,
          kernelInstances: current.room.stats().liveKernelInstances,
          replicas: SLOTS.map(
            (slot) => presentationGroup(current.seat(slot).window)?.children.length ?? -1,
          ),
          entities: SLOTS.map((slot) => ruleEntities(current, slot).length),
          flags: current
            .state(1)
            .publicState.entities.filter((item) => item.definitionId === 'flag').length,
          geometries: SLOTS.map((slot) => info(slot).geometries),
          textures: SLOTS.map((slot) => info(slot).textures),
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
    loading: 'Preparando o kernel, as regras e o mapa…',
    ready: 'Pronto para testar.',
    live: 'Partida ao vivo: clique numa tela, ande com as setas, troque a ferramenta com 1 e 2 e use com E.',
    cycling: 'Recomeçando a partida cem vezes…',
    failed: 'Algo deu errado. Veja o detalhe abaixo.',
  }
  const busy = proof.status === 'loading' || proof.status === 'cycling'

  return (
    <main data-sz-theme={theme} className="min-h-screen bg-sz-bg p-4 text-sz-fg">
      <section className="mx-auto flex max-w-5xl flex-col gap-3" aria-labelledby="titulo">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 id="titulo" className="sz-ui-display m-0 text-2xl">
            Mundo 3D no Multiplayer
          </h1>
          <span className="sz-pro-pill" data-sz-mp38-status={proof.status}>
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
              <p className="m-0 text-sm" data-sz-mp38-personal={slot}>
                {proof.live?.personal[slot]
                  ? `Ferramenta: ${proof.live.personal[slot]!.tool ?? 'nenhuma'} · Câmera: ${proof.live.personal[slot]!.camera}`
                  : 'Ferramenta: Picareta · Câmera: seguir'}
              </p>
              <div
                ref={(element) => {
                  hosts.current[slot] = element
                }}
                className="min-h-24"
                data-sz-mp38-host={slot}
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
