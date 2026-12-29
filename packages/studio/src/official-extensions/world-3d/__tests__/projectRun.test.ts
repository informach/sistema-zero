import { afterEach, describe, expect, it } from 'bun:test'
import * as RealTHREE from 'three'
import { type FakeRenderer, makeFakeThree, runtimeBody } from './kitHarness'

/**
 * Contexto descartável da execução no Mundo 3D (MP-38): o código gerado abre a partida com
 * `window.__SZProjectLifecycle.begin(() => SZWorld3D.restart())`. O runtime traz esse contexto
 * e o encerra no `disposeAll`; o reinício do jogo continua LEVE (o projeto não roda de novo).
 */

interface Lifecycle {
  begin(requestRestart?: () => void): {
    setInterval(callback: () => void, delayMs: number): unknown
    setTimeout(callback: () => void, delayMs: number): unknown
    requestFrame(callback: (time: number) => void): number
    requestRestart(): void
    signal: AbortSignal
  }
}

interface ProbeWindow {
  SZWorld3D?: {
    start(): void
    disposeAll(): void
    restart(): void
    playerPos(axis: string): number
  }
  __SZProjectLifecycle?: Lifecycle
  __probe?: { runs: number; ticks: number; timeouts: number }
}

const generatedProject = `SZWorld3D.runProject(function __szProjectRun() {
  const __szProjectRunContext = window.__SZProjectLifecycle.begin(() => SZWorld3D.restart());
  window.__probe.runs += 1;
  SZWorld3D.setup({ style: 'floresta', world: 120 });
  SZWorld3D.person('#ff8800', 'bone');
  __szProjectRunContext.setInterval(() => { window.__probe.ticks += 1; }, 4);
  __szProjectRunContext.setTimeout(() => { window.__probe.timeouts += 1; }, 400);
});`

const loaded: Array<{ win: ProbeWindow }> = []

async function load(
  threeOverrides: Record<string, unknown> = {},
): Promise<{ win: ProbeWindow; renderers: FakeRenderer[] }> {
  const { THREE, renderers } = makeFakeThree(threeOverrides)
  const win = globalThis.window as unknown as ProbeWindow
  win.__probe = { runs: 0, ticks: 0, timeouts: 0 }
  new Function('THREE', 'window', runtimeBody)(THREE, win)
  new Function('SZWorld3D', 'window', generatedProject)(win.SZWorld3D, win)
  win.SZWorld3D?.start()
  for (let i = 0; i < 80 && !renderers[0]?.loop; i++) await wait(5)
  if (!renderers[0]?.loop) throw new Error('o loop nunca ligou')
  loaded.push({ win })
  return { win, renderers }
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

afterEach(() => {
  for (const item of loaded.splice(0)) item.win.SZWorld3D?.disposeAll()
})

describe('Mundo 3D — contexto descartável da execução', () => {
  it('o runtime publica o contexto antes do código gerado', async () => {
    const { win } = await load()
    expect(typeof win.__SZProjectLifecycle?.begin).toBe('function')
    expect(win.__probe?.runs).toBe(1)
  })

  it('disposeAll encerra timers, esperas e quadros do código gerado', async () => {
    const { win } = await load()
    await wait(30)
    const probe = win.__probe
    if (!probe) throw new Error('sem sonda')
    expect(probe.ticks).toBeGreaterThan(0)
    win.SZWorld3D?.disposeAll()
    const ticksAtDispose = probe.ticks
    await wait(450)
    expect(probe.ticks).toBe(ticksAtDispose)
    expect(probe.timeouts).toBe(0)
  })

  it('uma nova carga não herda o timer da carga anterior', async () => {
    const first = await load()
    const firstProbe = first.win.__probe
    if (!firstProbe) throw new Error('sem sonda')
    first.win.SZWorld3D?.disposeAll()
    const frozen = firstProbe.ticks
    const second = await load()
    await wait(40)
    expect(firstProbe.ticks).toBe(frozen)
    expect(second.win.__probe?.ticks).toBeGreaterThan(0)
    expect(second.win.__probe?.runs).toBe(1)
  })

  it('reiniciar continua leve: o projeto não roda de novo, o timer segue e o terreno fica', async () => {
    let planes = 0
    const CountingPlane = class extends RealTHREE.PlaneGeometry {
      constructor(...args: ConstructorParameters<typeof RealTHREE.PlaneGeometry>) {
        super(...args)
        planes += 1
      }
    }
    const { win } = await load({ PlaneGeometry: CountingPlane })
    const probe = win.__probe
    if (!probe) throw new Error('sem sonda')
    const planesBefore = planes
    win.SZWorld3D?.restart()
    await wait(30)
    const ticksAfterRestart = probe.ticks
    await wait(30)
    expect(probe.runs).toBe(1)
    expect(probe.ticks).toBeGreaterThan(ticksAfterRestart)
    expect(planes).toBe(planesBefore)
  })
})
