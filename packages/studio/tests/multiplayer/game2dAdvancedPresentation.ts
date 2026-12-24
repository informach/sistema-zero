/** Engine driver for the common contract. Observes actual characters drawn by SZGameKit. */
import type { GameKitEntity } from '../../src/official-extensions/game-2d-advanced/runtimeContract'
import { createGameKitWindow } from '../../src/official-extensions/multiplayer/adapters/__fixtures__/game2dAdvanced/gameKitWindow'
import { GAME_2D_ADVANCED_PRESENTATION } from '../../src/official-extensions/multiplayer/adapters/game2dAdvancedPhysics'
import {
  createGame2dAdvancedRuntimeBridge,
  game2dAdvancedControls,
} from '../../src/official-extensions/multiplayer/adapters/game2dAdvancedRuntimeBridge'
import type { NativeReplica } from './contract'
import { FAMILY_APPEARANCE, type HarnessPresentation } from './harness-core'

export async function createAdvancedPresentation(
  rules: unknown,
  runtime?: string,
): Promise<HarnessPresentation> {
  const window = createGameKitWindow({ runtime })
  await window.run()
  const baseline = window.listenerCount()
  const shape = rules as { entities: readonly { id: string }[] }
  const controls = game2dAdvancedControls(rules)
  const host = createGame2dAdvancedRuntimeBridge({
    api: window.api,
    events: window.events,
    appearance: shape.entities.map((entity) => {
      const found = FAMILY_APPEARANCE[entity.id]
      if (!found) throw new Error(`Sem aparência de teste para ${entity.id}.`)
      return found
    }),
    descriptor: GAME_2D_ADVANCED_PRESENTATION,
    controls,
  })
  try {
    await window.run(host.projectFactory)
  } catch (error) {
    host.dispose()
    throw error
  }
  const natives = new WeakMap<GameKitEntity, NativeReplica>()
  const native = (character: GameKitEntity): NativeReplica => {
    const existing = natives.get(character)
    if (existing) return existing
    const result: NativeReplica = {
      get x() {
        return character.x
      },
      get y() {
        return character.y
      },
      get w() {
        return character.w
      },
      get h() {
        return character.h
      },
      get color() {
        return character.color
      },
      get opacity() {
        if (typeof character.opacity !== 'number') throw new Error('Opacidade nativa inválida.')
        return character.opacity
      },
      get angle() {
        if (typeof character._angle !== 'number') throw new Error('Ângulo nativo inválido.')
        return (character._angle * Math.PI) / 180
      },
    }
    natives.set(character, result)
    return result
  }
  const live = () => {
    window.frame()
    return window
      .drawnCharacters()
      .filter((character) => character !== window.global('cenario'))
      .map(native)
  }
  return {
    window,
    host,
    baseline,
    controlAction: controls.movement?.action ?? null,
    actionKey: 'Enter',
    stage: () => ({ width: window.api.width(), height: window.api.height() }),
    restartProject: () => window.api.restartGame(),
    release() {},
    observed: {
      liveReplicas: live,
      liveSprites: live,
      lastReplica: () => {
        const last = window.lastCreated()
        return last ? native(last) : null
      },
      destroyed: (entity) => {
        window.frame()
        return !window.drawnCharacters().some((character) => character === entity)
      },
    },
  }
}
