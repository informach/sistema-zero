import { StrictMode, useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import race2d from '../../../../multiplayer-sim/tests/fixtures/2d-race.json'
import race3d from '../../../../multiplayer-sim/tests/fixtures/3d-race.json'
import cards from '../../../../multiplayer-sim/tests/fixtures/rules/cards.json'
import voxel from '../../../../multiplayer-sim/tests/fixtures/voxel-coop.json'
import { MultiplayerSimulatorPanel } from '../../../src/official-extensions/multiplayer/simulator/panel'
import { openLocalRoom } from '../../../src/official-extensions/multiplayer/simulator/roomClient'
import type { RoomSnapshot } from '../../../src/official-extensions/multiplayer/simulator/roomProtocol'
import type { LocalRoomConfig } from '../../../src/official-extensions/multiplayer/simulator/types'
import '../../../playground/styles.css'

/**
 * Fixture de navegador da MP-32: o painel real, com a sala real num Worker real e o kernel WASM
 * real. O spec entrega os bytes do kernel em `/kernel.wasm` (o artefato qualificado); o fixture
 * confere o hash e não inventa nada. A prova expõe só o que o painel recebe (estatísticas e
 * visões das vagas), nunca a autoridade.
 */

const SCENARIOS = {
  cooperation: { label: 'Cooperação 2D', rules: race2d },
  cards: { label: 'Cartas ocultas', rules: cards },
  race3d: { label: 'Corrida 3D', rules: race3d },
  voxel: { label: 'Blocos 3D', rules: voxel },
} as const
type ScenarioId = keyof typeof SCENARIOS

async function loadKernel() {
  const response = await fetch('/kernel.wasm')
  if (!response.ok) throw new Error('Kernel do Multiplayer ausente no fixture.')
  const bytes = new Uint8Array(await response.arrayBuffer())
  const digest = await crypto.subtle.digest('SHA-256', bytes.slice())
  const hash = Array.from(new Uint8Array(digest), (n) => n.toString(16).padStart(2, '0')).join('')
  return { bytes, hash }
}

declare global {
  interface Window {
    /** Memória da página e dos Workers (precisa de isolamento entre origens). */
    szMeasureMemory?: () => Promise<number | null>
  }
}
window.szMeasureMemory = async () => {
  const measure = (
    performance as Performance & {
      measureUserAgentSpecificMemory?: () => Promise<{ bytes: number }>
    }
  ).measureUserAgentSpecificMemory
  if (!crossOriginIsolated || !measure) return null
  try {
    return (await measure.call(performance)).bytes
  } catch {
    return null
  }
}

function Fixture() {
  const [kernel, setKernel] = useState<{ bytes: Uint8Array; hash: string } | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  const [scenario, setScenario] = useState<ScenarioId>('cooperation')
  const [theme, setTheme] = useState<'dark' | 'light'>('dark')
  const [snapshot, setSnapshot] = useState<RoomSnapshot | null>(null)
  useEffect(() => {
    loadKernel().then(setKernel, (error) => setFailure(String(error)))
  }, [])
  const config = useMemo<LocalRoomConfig | null>(
    () =>
      kernel
        ? { rules: SCENARIOS[scenario].rules, kernel, networkSeed: 7, minimumPlayers: 2 }
        : null,
    [kernel, scenario],
  )
  return (
    <main data-sz-theme={theme} className="min-h-screen bg-sz-bg text-sz-fg">
      <nav className="flex flex-wrap gap-2 p-3" aria-label="Fixture">
        {(Object.keys(SCENARIOS) as ScenarioId[]).map((id) => (
          <button
            key={id}
            type="button"
            className="sz-pro-btn sz-pro-btn--sm"
            aria-pressed={scenario === id}
            onClick={() => setScenario(id)}
          >
            {SCENARIOS[id].label}
          </button>
        ))}
        <button
          type="button"
          className="sz-pro-btn sz-pro-btn--sm"
          onClick={() => setTheme((value) => (value === 'dark' ? 'light' : 'dark'))}
        >
          Tema {theme === 'dark' ? 'claro' : 'escuro'}
        </button>
      </nav>
      {failure ? <p role="alert">{failure}</p> : null}
      {config ? (
        <MultiplayerSimulatorPanel
          config={config}
          openRoom={openLocalRoom}
          onSnapshot={setSnapshot}
        />
      ) : null}
      <output hidden aria-label="Dados da prova">
        {JSON.stringify({ scenario, kernelHash: kernel?.hash ?? null, snapshot })}
      </output>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Fixture />
  </StrictMode>,
)
