import type { PlayerSlot } from '@sistemazero/core/multiplayer'
import { StrictMode, useCallback, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { gameTwoDRuntime } from '../../../src/official-extensions/game-2d/runtime'
import { createGame2dAdapter } from '../../../src/official-extensions/multiplayer/adapters/game2d'
import type { Game2dEventTarget } from '../../../src/official-extensions/multiplayer/adapters/game2dRuntimeBridge'
import { PlayerBadge } from '../../../src/official-extensions/multiplayer/simulator/PlayerWindow'
import { simulatorCopy } from '../../../src/official-extensions/multiplayer/simulator/panelCopy'
import { FAMILY_GAME_SCRIPT, type Game2dWindow } from '../../../tests/multiplayer/game2dWindow'
import {
  type AdapterEvidence,
  type CycleSample,
  type HarnessEnvironment,
  type LiveMatch,
  MODES,
  openLiveMatch,
  type RulesVariant,
  runAdapterVerification,
  runResetCycles,
  type VerificationRequest,
} from '../../../tests/multiplayer/harness-core'
import '../../../playground/styles.css'

/**
 * Página de teste da MP-33 no navegador: o MESMO núcleo do harness do Bun, agora com quatro
 * iframes reais (um runtime do Jogo 2D por jogador, desenhando num canvas de verdade), a sala
 * local da MP-32 e o kernel WASM qualificado que o spec entrega em `/kernel.wasm`. As regras
 * chegam já compiladas pelo compilador real (CLI Bun) em `/rules.json`.
 */

const SLOTS: readonly PlayerSlot[] = [1, 2, 3, 4]
const t = simulatorCopy('pt-BR')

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
    rules: Record<RulesVariant, unknown>
    hashes: Record<string, string>
  }
  return { kernel: { bytes, hash }, compiled }
}

interface FrameWindow extends Game2dWindow {
  readonly iframe: HTMLIFrameElement
}

/** Um iframe da mesma origem com o runtime real e a parte individual do projeto da família. */
function createFrameWindow(host: HTMLElement, slot: PlayerSlot): FrameWindow {
  const iframe = document.createElement('iframe')
  iframe.title = `Tela do Jogador ${slot}`
  iframe.width = '480'
  iframe.height = '360'
  iframe.className = 'block w-full rounded-xl border-2 border-sz-border'
  iframe.style.aspectRatio = '4 / 3'
  iframe.style.height = 'auto'
  iframe.dataset.szMpFrame = String(slot)
  host.replaceChildren(iframe)
  const win = iframe.contentWindow as (Window & typeof globalThis) | null
  const doc = iframe.contentDocument
  if (!win || !doc) throw new Error('O iframe do jogador não abriu.')
  doc.open()
  doc.write(
    '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Jogo</title>' +
      '<style>html,body{margin:0;background:#11172a}canvas{display:block;width:100%;height:auto}</style>' +
      '</head><body></body></html>',
  )
  doc.close()
  const errors: string[] = []
  win.addEventListener('error', (event) => errors.push(event.message))
  win.console.error = (...parts: unknown[]) => errors.push(parts.map(String).join(' '))
  const script = doc.createElement('script')
  script.textContent = `${gameTwoDRuntime}\n${FAMILY_GAME_SCRIPT}`
  doc.body.appendChild(script)
  const api = (win as unknown as { SZGame2D?: Game2dWindow['api'] }).SZGame2D
  const canvas = doc.getElementById('tela') as HTMLCanvasElement | null
  const context = canvas?.getContext('2d')
  if (!api || !context) throw new Error('O runtime do Jogo 2D não iniciou no iframe.')
  let listeners = 0
  const events: Game2dEventTarget = {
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
    native: null,
    events,
    context: context as unknown as Game2dWindow['context'],
    errors,
    listenerCount: () => listeners,
    // O navegador desenha no próprio requestAnimationFrame do iframe.
    frame() {},
    key(key, type) {
      win.dispatchEvent(new win.KeyboardEvent(type, { key, bubbles: true }))
    },
    fire(type) {
      win.dispatchEvent(new win.Event(type))
    },
    global: (name) => (win as unknown as Record<string, unknown>)[name],
    takeDrawCalls: () => 0,
  }
}

type Status = 'loading' | 'ready' | 'verifying' | 'live' | 'cycling' | 'failed'

interface Proof {
  status: Status
  kernelHash: string | null
  evidences: AdapterEvidence[]
  cycles: { samples: CycleSample[]; failures: string[] } | null
  /** Checagens reprovadas da partida ao vivo, conferidas ao encerrar. */
  liveFailures: string[] | null
  live: {
    tick: number
    heroes: Record<number, readonly [number, number] | null>
    privateShown: Record<number, { entityId: number; ownerSlot: number | null; keys: string[] }[]>
    replicas: Record<number, number>
  } | null
  error: string | null
}

function Fixture() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark')
  const [proof, setProof] = useState<Proof>({
    status: 'loading',
    kernelHash: null,
    evidences: [],
    cycles: null,
    liveFailures: null,
    live: null,
    error: null,
  })
  const hosts = useRef<Record<number, HTMLDivElement | null>>({})
  const environment = useRef<HarnessEnvironment | null>(null)
  const live = useRef<LiveMatch | null>(null)
  const timer = useRef<number | null>(null)

  useEffect(() => {
    loadInputs().then(
      ({ kernel, compiled }) => {
        const engine = new URLSearchParams(location.search).get('engine')
        if (engine !== 'chromium' && engine !== 'firefox' && engine !== 'webkit')
          throw new Error('O teste deve informar o motor do navegador.')
        environment.current = {
          name: engine,
          kernel,
          rules: compiled.rules,
          createWindow: (slot) => createFrameWindow(hosts.current[slot]!, slot),
          releaseWindow: (window) => (window as FrameWindow).iframe.remove(),
          artifactHashes: { kernel: kernel.hash, ...compiled.hashes },
        }
        setProof((current) => ({ ...current, status: 'ready', kernelHash: kernel.hash }))
      },
      (error) => setProof((current) => ({ ...current, status: 'failed', error: String(error) })),
    )
  }, [])

  const request = useCallback(
    (mode: VerificationRequest['mode']): VerificationRequest => ({
      engineId: 'game-2d',
      mode,
      target: 'browser',
      adapter: { name: 'official', create: createGame2dAdapter },
      environment: environment.current!,
    }),
    [],
  )

  const verify = async () => {
    setProof((current) => ({ ...current, status: 'verifying', evidences: [] }))
    try {
      const evidences: AdapterEvidence[] = []
      for (const mode of MODES) {
        evidences.push(await runAdapterVerification(request(mode)))
        setProof((current) => ({ ...current, evidences: [...evidences] }))
      }
      setProof((current) => ({ ...current, status: 'ready' }))
    } catch (error) {
      setProof((current) => ({ ...current, status: 'failed', error: String(error) }))
    }
  }

  const stopLive = async () => {
    if (timer.current !== null) window.clearInterval(timer.current)
    timer.current = null
    const match = live.current
    live.current = null
    const checks = match ? await match.close() : []
    setProof((current) => ({
      ...current,
      status: 'ready',
      liveFailures: checks
        .filter((check) => !check.passed)
        .map((check) => `${check.name}: ${check.detail}`),
    }))
  }

  const startLive = async () => {
    const match = await openLiveMatch(request('cooperative'))
    live.current = match
    setProof((current) => ({ ...current, status: 'live' }))
    let busy = false
    timer.current = window.setInterval(() => {
      if (busy || live.current !== match) return
      busy = true
      match
        .advance()
        .then(() => {
          if (live.current !== match) return
          if (match.tick() % 5 !== 0) return
          setProof((current) => ({
            ...current,
            live: {
              tick: match.tick(),
              heroes: Object.fromEntries(SLOTS.map((slot) => [slot, match.heroPosition(slot, 2)])),
              privateShown: Object.fromEntries(
                SLOTS.map((slot) => [slot, match.privateShown(slot)]),
              ),
              replicas: Object.fromEntries(SLOTS.map((slot) => [slot, match.replicas(slot)])),
            },
          }))
        })
        .catch((error) => {
          if (live.current === match) setProof((current) => ({ ...current, error: String(error) }))
        })
        .finally(() => {
          busy = false
        })
    }, 1000 / 30)
  }

  const cycles = async () => {
    setProof((current) => ({ ...current, status: 'cycling', cycles: null }))
    try {
      const result = await runResetCycles(request('cooperative'), { cycles: 100, disposeEvery: 10 })
      setProof((current) => ({
        ...current,
        status: 'ready',
        cycles: {
          samples: result.samples,
          failures: result.checks
            .filter((check) => !check.passed)
            .map((check) => `${check.name}: ${check.detail}`),
        },
      }))
    } catch (error) {
      setProof((current) => ({ ...current, status: 'failed', error: String(error) }))
    }
  }

  const busy = proof.status !== 'ready' && proof.status !== 'live'
  const passed = proof.evidences.length === MODES.length && proof.evidences.every((e) => e.passed)
  const statusText: Record<Status, string> = {
    loading: 'Preparando o kernel e as regras…',
    ready: passed ? 'Tudo certo nos três modos.' : 'Pronto para testar.',
    verifying: `Verificando o modo ${proof.evidences.length + 1} de ${MODES.length}…`,
    live: 'Partida ao vivo: clique numa tela e use as setas.',
    cycling: 'Recomeçando a partida cem vezes…',
    failed: 'Algo deu errado. Veja o detalhe abaixo.',
  }

  return (
    <main data-sz-theme={theme} className="min-h-screen bg-sz-bg p-4 text-sz-fg">
      <section className="mx-auto flex max-w-5xl flex-col gap-3" aria-labelledby="titulo">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 id="titulo" className="sz-ui-display m-0 text-2xl">
            Jogo 2D no Multiplayer
          </h1>
          <span className="sz-pro-pill" data-sz-mp33-status={proof.status}>
            {proof.status === 'live' ? 'Ao vivo' : passed ? 'Aprovado' : 'Teste local'}
          </span>
        </div>
        <p
          role="note"
          className="m-0 rounded-xl border-2 border-sz-border bg-sz-panel-soft px-3 py-2 text-sm font-bold"
        >
          {t('banner')}
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="sz-pro-btn sz-pro-btn--primary sz-touch-target"
            disabled={busy || proof.status === 'live'}
            onClick={verify}
          >
            Verificar os três modos
          </button>
          {proof.status === 'live' ? (
            <button type="button" className="sz-pro-btn sz-touch-target" onClick={stopLive}>
              Encerrar partida
            </button>
          ) : (
            <button
              type="button"
              className="sz-pro-btn sz-touch-target"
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
                data-sz-mp33-host={slot}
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
