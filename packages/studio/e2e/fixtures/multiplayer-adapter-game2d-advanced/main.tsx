import type { PlayerSlot } from '@sistemazero/core/multiplayer'
import { StrictMode, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { gameKitRuntime } from '../../../src/official-extensions/game-2d-advanced/runtime'
import type {
  GameKitEntity,
  GameKitRuntimeApi,
} from '../../../src/official-extensions/game-2d-advanced/runtimeContract'
import type { GameKitWindow } from '../../../src/official-extensions/multiplayer/adapters/__fixtures__/game2dAdvanced/gameKitWindow'
import {
  type AdvancedMatch,
  expectedPixel,
  openAdvancedMatch,
  SLOTS,
} from '../../../src/official-extensions/multiplayer/adapters/__fixtures__/game2dAdvanced/match'
import { ADVANCED_SOLO_FACTORY } from '../../../src/official-extensions/multiplayer/adapters/__fixtures__/game2dAdvanced/project'
import type { Game2dAdvancedEventTarget } from '../../../src/official-extensions/multiplayer/adapters/game2dAdvancedRuntimeBridge'
import { PlayerBadge } from '../../../src/official-extensions/multiplayer/simulator/PlayerWindow'
import { simulatorCopy } from '../../../src/official-extensions/multiplayer/simulator/panelCopy'
import '../../../playground/styles.css'

/**
 * Página de teste da MP-35 no navegador: quatro iframes da mesma origem, cada um com o runtime
 * REAL do Jogo 2D Avançado desenhando num canvas de verdade, a sala local da MP-32 e o kernel WASM
 * qualificado que o spec entrega em `/kernel.wasm`. As regras chegam compiladas pelo compilador
 * real (CLI Bun) em `/rules.json`. A ponte e o adaptador vivem na página e dirigem o `SZGameKit`
 * de cada iframe, como a prévia vai fazer.
 */

const t = simulatorCopy('pt-BR')

interface FrameWindow extends GameKitWindow {
  readonly iframe: HTMLIFrameElement
}

/** Um iframe com o runtime real e a parte individual do projeto, no formato da janela de teste. */
function createFrameWindow(host: HTMLElement, slot: PlayerSlot): FrameWindow {
  const iframe = document.createElement('iframe')
  iframe.title = `Tela do Jogador ${slot}`
  iframe.className = 'block w-full rounded-xl border-2 border-sz-border'
  iframe.style.aspectRatio = '16 / 9'
  iframe.dataset.szMpFrame = String(slot)
  host.replaceChildren(iframe)
  const win = iframe.contentWindow as (Window & typeof globalThis) | null
  const doc = iframe.contentDocument
  if (!win || !doc) throw new Error('O iframe do jogador não abriu.')
  doc.open()
  doc.write(
    '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Jogo</title></head>' +
      '<body style="margin:0;background:#11172a"></body></html>',
  )
  doc.close()
  const errors: string[] = []
  win.addEventListener('error', (event) => errors.push(event.message))
  win.console.error = (...parts: unknown[]) => errors.push(parts.map(String).join(' '))
  const script = doc.createElement('script')
  script.textContent = `${gameKitRuntime}\nwindow.__soloFactory = ${ADVANCED_SOLO_FACTORY};`
  doc.body.appendChild(script)
  const raw = win as unknown as { SZGameKit?: GameKitRuntimeApi; __soloFactory?: () => void }
  const api = raw.SZGameKit
  const soloFactory = raw.__soloFactory
  if (!api || !soloFactory) throw new Error('O runtime do Jogo 2D Avançado não iniciou no iframe.')

  // Só observa: o runtime continua criando, desenhando e tremendo a câmera.
  let collecting: GameKitEntity[] = []
  let drawn: GameKitEntity[] = []
  let created: GameKitEntity | null = null
  let shakes = 0
  let texts: string[] = []
  let collectingTexts: string[] = []
  const drawText = api.drawText
  api.drawText = (value, x, y, size, color) => {
    collectingTexts.push(String(value))
    drawText(value, x, y, size, color)
  }
  const drawCharacter = api.drawCharacter
  const createCharacter = api.createCharacter
  const cameraShake = api.cameraShake
  api.drawCharacter = (character: GameKitEntity) => {
    collecting.push(character)
    drawCharacter(character)
  }
  api.createCharacter = (options) => {
    created = createCharacter(options)
    return created
  }
  api.cameraShake = (...args: unknown[]) => {
    shakes++
    return cameraShake(...args)
  }
  const swap = () => {
    if (!iframe.isConnected) return
    drawn = collecting
    collecting = []
    texts = collectingTexts
    collectingTexts = []
    win.requestAnimationFrame(swap)
  }
  win.requestAnimationFrame(swap)

  let listeners = 0
  const events: Game2dAdvancedEventTarget = {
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
    errors,
    soloFactory,
    async run(wrap) {
      api.runProject(wrap ? wrap(soloFactory) : soloFactory)
      api.start()
      await new Promise((done) => setTimeout(done, 0))
      api.restartGame()
    },
    listenerCount: () => listeners,
    // O navegador desenha no próprio requestAnimationFrame do iframe.
    frame() {},
    key(key, type, repeat = false) {
      win.dispatchEvent(new win.KeyboardEvent(type, { key, repeat, bubbles: true }))
    },
    fire(type) {
      win.dispatchEvent(new win.Event(type))
    },
    global: (name) => (win as unknown as Record<string, unknown>)[name],
    drawnCharacters: () => drawn,
    lastCreated: () => created,
    shakes: () => shakes,
    hudTexts: () => texts,
    takeDrawCalls: () => 0,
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
    heroes: Record<number, readonly [number, number] | null>
    platformX: number | null
    replicas: Record<number, number>
    privateShown: Record<number, { entityId: number; ownerSlot: number | null; keys: string[] }[]>
    /** Personagens fora do lugar que o kernel decidiu (deve ficar zero). */
    misplaced: number
    errors: string[]
    shakes: Record<number, number>
  } | null
  liveFailures: string[] | null
  cycles: { cycle: number; kernelInstances: number; entities: number; replicas: number[] }[] | null
  error: string | null
}

function liveProof(match: AdvancedMatch, misplaced: number): NonNullable<Proof['live']> {
  const state = match.seat(2).state?.publicState
  const hero = (slot: PlayerSlot) => {
    const entity = state?.entities.find((item) => item.entityId === slot)
    return entity ? ([entity.position[0], entity.position[1]] as const) : null
  }
  return {
    tick: match.room.stats().tick,
    heroes: Object.fromEntries(SLOTS.map((slot) => [slot, hero(slot)])),
    platformX: state?.entities.find((item) => item.entityId === 50)?.position[0] ?? null,
    replicas: Object.fromEntries(SLOTS.map((slot) => [slot, match.seat(slot).record.bound.size])),
    privateShown: Object.fromEntries(
      SLOTS.map((slot) => [
        slot,
        [...match.seat(slot).record.views.values()].map((view) => ({
          entityId: view.entityId,
          ownerSlot: view.ownerSlot,
          keys: Object.keys(view.presentation).filter((key) => key.startsWith('private.')),
        })),
      ]),
    ),
    misplaced,
    errors: SLOTS.flatMap((slot) => match.seat(slot).record.errors),
    shakes: Object.fromEntries(SLOTS.map((slot) => [slot, match.seat(slot).window.shakes()])),
  }
}

/** Quantos personagens estão fora do lugar que o kernel decidiu, nas quatro janelas. */
function countMisplaced(match: AdvancedMatch): number {
  let wrong = 0
  for (const slot of SLOTS) {
    const seat = match.seat(slot)
    for (const entityId of seat.record.bound.keys()) {
      const expected = expectedPixel(seat, entityId)
      if (
        expected &&
        (Math.abs(expected.character.x - expected.x) > 1e-6 ||
          Math.abs(expected.character.y - expected.y) > 1e-6)
      )
        wrong++
    }
  }
  return wrong
}

function Fixture() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark')
  const [proof, setProof] = useState<Proof>({
    status: 'loading',
    kernelHash: null,
    rulesHash: null,
    live: null,
    liveFailures: null,
    cycles: null,
    error: null,
  })
  const hosts = useRef<Record<number, HTMLDivElement | null>>({})
  const inputs = useRef<Awaited<ReturnType<typeof loadInputs>> | null>(null)
  const live = useRef<AdvancedMatch | null>(null)
  const timer = useRef<number | null>(null)
  const misplaced = useRef(0)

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
    openAdvancedMatch({
      rules: inputs.current!.compiled.rules,
      kernel: inputs.current!.kernel,
      windows: (slot) => createFrameWindow(hosts.current[slot]!, slot),
    })

  const removeFrames = () => {
    for (const slot of SLOTS) hosts.current[slot]?.replaceChildren()
  }

  const startLive = async () => {
    try {
      const match = await open()
      live.current = match
      misplaced.current = 0
      setProof((current) => ({ ...current, status: 'live', liveFailures: null }))
      let busy = false
      timer.current = window.setInterval(() => {
        if (busy || live.current !== match) return
        busy = true
        match
          .advance()
          .then(() => {
            if (live.current !== match) return
            misplaced.current += countMisplaced(match)
            if (match.room.stats().tick % 5 !== 0) return
            setProof((current) => ({ ...current, live: liveProof(match, misplaced.current) }))
          })
          .catch((error) => {
            if (live.current === match)
              setProof((current) => ({ ...current, error: String(error) }))
          })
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
      failures.push(...SLOTS.flatMap((slot) => match.seat(slot).record.errors))
      if (misplaced.current) failures.push(`${misplaced.current} personagens fora do lugar`)
      await match.close()
      for (const slot of SLOTS)
        if (match.seat(slot).record.subscriptions) failures.push(`vaga ${slot}: assinatura aberta`)
    }
    removeFrames()
    setProof((current) => ({ ...current, status: 'ready', liveFailures: failures }))
  }

  const cycles = async () => {
    setProof((current) => ({ ...current, status: 'cycling', cycles: null }))
    try {
      let match = await open()
      const samples: NonNullable<Proof['cycles']> = []
      await match.advance(2)
      for (let cycle = 1; cycle <= 100; cycle++) {
        if (cycle % 10 === 0) {
          await match.close()
          match = await open()
        } else await match.resetRoom()
        match.seat(((cycle % 4) + 1) as PlayerSlot).host.restart()
        await match.advance(2)
        const current = match
        samples.push({
          cycle,
          kernelInstances: current.room.stats().liveKernelInstances,
          entities: current.seat(1).state?.publicState.entities.length ?? -1,
          replicas: SLOTS.map((slot) => current.seat(slot).record.bound.size),
        })
      }
      await match.close()
      removeFrames()
      setProof((current) => ({ ...current, status: 'ready', cycles: samples }))
    } catch (error) {
      setProof((current) => ({ ...current, status: 'failed', error: String(error) }))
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
            Jogo 2D Avançado no Multiplayer
          </h1>
          <span className="sz-pro-pill" data-sz-mp35-status={proof.status}>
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
                data-sz-mp35-host={slot}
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
