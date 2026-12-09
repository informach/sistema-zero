import { describe, expect, test } from 'bun:test'
import { gameTwoDRuntime } from '../../game-2d/runtime'
import { CENA_VIEW_MARKER, cenaStageShellSource } from '../runtimeStage'

interface Stage {
  mount(info: Record<string, unknown>): void
  move(name: string, col: number, row: number, ms: number): void
  pause(): void
  resume(): void
  dispose(): void
}

interface Draw {
  at: number
  cell: { col: number; row: number; hop: number }
}

/** Shell e scheduler reais; só a pintura da GPU e o relógio ficam controlados. */
function presentation(onDraw?: () => void) {
  let time = 0
  let nextFrame = 1
  let steps = 0
  let disposed = 0
  const pending = new Map<number, FrameRequestCallback>()
  const draws: Draw[] = []
  const errors: string[] = []
  const warnings: string[] = []
  const mounted: { stage?: Stage } = {}
  const doc = document.implementation.createHTMLDocument('')
  Object.defineProperty(doc, 'hidden', { value: false })
  const clock = { now: () => time }
  const frame = (callback: FrameRequestCallback) => {
    const id = nextFrame++
    pending.set(id, callback)
    return id
  }
  const cancelFrame = (id: number) => pending.delete(id)
  const win = {
    performance: clock,
    addEventListener() {},
    SZGame2D: undefined as { gameLoop(fn: () => void, id: string): () => void } | undefined,
    SZCenaViva: {
      usarPalco(stage: Stage) {
        mounted.stage = stage
      },
    },
    observeDraw(at: number, cell: Draw['cell']) {
      draws.push({ at, cell })
      onDraw?.()
    },
    observeDispose() {
      disposed++
    },
  }
  const view = `
    var VIEW = { kind: '3d', title: 'Cena Viva', scenes: false, addLabel: 'Trazer', addAction: 'trazer' };
    function viewBuild(box) { return el('canvas', '', box); }
    function viewDraw(t) { window.observeDraw(t, actorCell(P.actors['pronta:gato'], t)); }
    function viewActorAt() { return null; }
    function viewCellAt() { return null; }
    function viewCelebrate() {}
    function viewDispose() { window.observeDispose(); }
  `
  new Function(
    'window',
    'document',
    'performance',
    'requestAnimationFrame',
    'cancelAnimationFrame',
    'console',
    gameTwoDRuntime + cenaStageShellSource.replace(CENA_VIEW_MARKER, () => view),
  )(win, doc, clock, frame, cancelFrame, {
    error: (message: string) => errors.push(message),
    warn: (message: string) => warnings.push(message),
  })
  if (!mounted.stage || !win.SZGame2D) throw new Error('O palco e o motor devem estar disponíveis')
  const stage = mounted.stage
  stage.mount({ scene: 'pronta:praia', actors: [{ quem: 'pronta:gato', col: 1, row: 2 }] })
  const stopSimulation = win.SZGame2D.gameLoop(() => steps++, 'simulation-probe')
  return {
    stage,
    draws,
    errors,
    warnings,
    pending,
    stopSimulation,
    steps: () => steps,
    disposed: () => disposed,
    tick(at: number) {
      time = at
      const round = [...pending]
      for (const [id, callback] of round) {
        if (!pending.delete(id)) continue
        callback(at)
      }
    },
  }
}

describe('Cena Viva: apresentação por quadro do navegador', () => {
  test('cinco passos de recuperação pintam uma vez, e o próximo quadro volta a pintar', () => {
    const h = presentation()
    h.stage.move('pronta:gato', 5, 2, 1_000)
    h.tick(0)
    expect(h.steps()).toBe(1)
    expect(h.draws).toHaveLength(1)
    h.tick(100)
    expect(h.steps()).toBe(6)
    expect(h.draws).toHaveLength(2)
    expect(h.draws[1]?.at).toBe(100)
    expect(h.draws[1]?.cell.col).toBeCloseTo(1.08)
    h.tick(100 + 1_000 / 60)
    expect(h.steps()).toBeGreaterThan(6)
    expect(h.draws).toHaveLength(3)
    expect(h.draws[2]?.cell.col).toBeGreaterThan(h.draws[1]?.cell.col ?? 0)
  })

  test('pausa cancela o quadro pendente e retoma a animação sem consumir o tempo parado', () => {
    const h = presentation()
    h.stage.move('pronta:gato', 5, 2, 1_000)
    h.tick(0)
    h.tick(100)
    const beforePause = h.draws.at(-1)?.cell.col
    h.stage.pause()
    expect(h.pending.size).toBe(0)
    h.tick(1_100)
    expect(h.draws).toHaveLength(2)
    expect(h.steps()).toBe(6)
    h.stage.resume()
    h.tick(1_100)
    expect(h.draws).toHaveLength(3)
    expect(h.draws.at(-1)?.cell.col).toBe(beforePause)
    h.tick(1_200)
    expect(h.draws.at(-1)?.cell.col).toBeGreaterThan(beforePause ?? 0)
  })

  test('descarte cancela a liberação pendente sem afetar os outros programas de quadro', () => {
    const h = presentation()
    h.tick(0)
    h.stage.dispose()
    expect(h.disposed()).toBe(1)
    expect(h.pending.size).toBe(1)
    h.tick(100)
    expect(h.draws).toHaveLength(1)
    expect(h.steps()).toBe(6)
    h.stopSimulation()
    expect(h.pending.size).toBe(0)
  })

  test('erro de desenho continua no tratamento do motor, e a simulação vizinha continua', () => {
    const h = presentation(() => {
      throw new Error('falha na pintura')
    })
    expect(() => h.tick(0)).not.toThrow()
    h.tick(100)
    expect(h.draws).toHaveLength(1)
    expect(h.errors).toHaveLength(1)
    expect(h.errors[0]).toContain('falha na pintura')
    expect(h.steps()).toBe(6)
  })

  test('atraso externo sustentado ainda aciona a guarda de quadros do motor', () => {
    const h = presentation()
    h.tick(0)
    h.tick(250)
    h.tick(500)
    h.tick(750)
    expect(h.steps()).toBe(16)
    expect(h.draws).toHaveLength(4)
    expect(h.warnings).toHaveLength(1)
    expect(h.warnings[0]).toContain('descartei atualizações atrasadas')
  })
})
