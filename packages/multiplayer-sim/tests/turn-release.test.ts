/**
 * Quem perde a vez solta o controle (lote C2 do passo 3, 26/12/2026). Fora da vez a entrada é
 * recusada, inclusive a soltura da seta; antes, a velocidade que o controle gravou ficava e o
 * personagem seguia andando a vez inteira do outro (defeito do lote B,
 * `docs/qa/multiplayer/PASSO3-ONLINE-LOTE-B-20261225.md`). Agora o kernel aplica, ao passar a vez,
 * a mesma entrada neutra que a soltura mandaria nas entidades de quem perdeu a vez.
 */
import { expect, test } from 'bun:test'
import { createSimulation, type SimulationSession as Simulation } from '../src/session'
import { load2dFixture } from './fixtures/replay-2d'
import turtle from './fixtures/rules/turtle.json'

const TURN = 30

function turnRules() {
  const rules = structuredClone(turtle) as unknown as {
    mode: string
    enabledModes: string[]
    phases: { mode: string; turnDurationTicks: number | null }[]
  }
  rules.mode = 'turn-based'
  rules.enabledModes = ['turn-based']
  rules.phases[0]!.mode = 'turn-based'
  rules.phases[0]!.turnDurationTicks = TURN
  return rules
}

function step(game: Simulation, inputs: unknown[] = [], events: unknown[] = []) {
  return game.stepFrame({
    version: 1,
    tick: game.state.tick + 1,
    hostSlot: 1,
    inputs,
    commands: [],
    events,
  })
}

const pen = (game: Simulation, slot: number) => {
  const entity = game.state.entities.find((e) => e.ownerSlot === slot)
  if (!entity) throw new Error(`Sem a entidade da vaga ${slot}.`)
  return entity
}

test('ao passar a vez, quem perdeu a vez para; a entrada fora da vez segue recusada', async () => {
  const config = await load2dFixture()
  const game = await createSimulation({ ...config, rules: turnRules() })
  try {
    expect(game.state.currentPlayer).toBe(1)
    let seq = 0
    const move = (slot: number, x: number) => ({
      playerSlot: slot,
      seatEpoch: 1,
      seq: ++seq,
      tick: game.state.tick + 1,
      action: 'move',
      values: [x, 0],
    })
    // Na própria vez, a seta anda e a velocidade fica entre um tick e outro.
    const walked = step(game, [move(1, 1)])
    expect(walked.outcomes[0]?.accepted).toBe(true)
    expect(pen(game, 1).velocity[0]).toBe(5)
    while (game.state.tick < (game.state.turnDeadlineTick ?? 0) - 1) step(game)
    const before = pen(game, 1).position[0]
    expect(before).toBeGreaterThan(1)
    expect(pen(game, 1).velocity[0]).toBe(5)

    // A vez passa (o servidor manda o fim da vez no prazo): a vaga 1 para no mesmo tick.
    const deadline = game.state.turnDeadlineTick
    expect(deadline).toBe(game.state.tick + 1)
    const passed = step(
      game,
      [],
      [
        {
          kind: 'turn-timeout',
          playerSlot: 1,
          seatEpoch: 1,
          expectedRevision: game.state.revision,
          deadlineTick: deadline,
        },
      ],
    )
    expect(passed.eventOutcomes[0]?.accepted).toBe(true)
    expect(game.state.currentPlayer).toBe(2)
    expect(pen(game, 1).velocity).toEqual([0, 0, 0])
    const stopped = pen(game, 1).position[0]

    // Na vez da outra pessoa, a seta apertada da vaga 1 é recusada e o personagem fica no lugar.
    for (let tick = 0; tick < 10; tick++) {
      const refused = step(game, [move(1, 1)])
      expect(refused.outcomes[0]?.accepted).toBe(false)
    }
    expect(pen(game, 1).position[0]).toBe(stopped)
    expect(pen(game, 1).velocity).toEqual([0, 0, 0])

    // A vaga 2, com a vez, anda; ela não perdeu nada.
    expect(step(game, [move(2, -1)]).outcomes[0]?.accepted).toBe(true)
    expect(pen(game, 2).velocity[0]).toBe(-5)
  } finally {
    game.dispose()
  }
})
