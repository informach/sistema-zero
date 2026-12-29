import { describe, expect, test } from 'bun:test'
import type {
  EngineId,
  EntityStateView,
  KernelEffect,
  PrivateState,
  PublicState,
} from '@sistemazero/core/multiplayer'
import {
  authorizedView,
  type ConfirmedEffect,
  decodeParticipantState,
  decodePredictionRender,
  type EngineRuntimeBridge,
  encodeParticipantState,
  type Game2dRuntimeBridge,
  isPresentationKey,
  PresentationError,
  type PythonRaylib3dBridge,
  validatePresentation,
} from './adapter-runtime-contract'

// Os aliases especializam o mesmo contrato com o EngineId do motor; o adapter não precisa conhecer
// classes de outro motor.
type Is<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false
const aliasChecks: [
  Is<Game2dRuntimeBridge['engineId'], 'game-2d'>,
  Is<PythonRaylib3dBridge['engineId'], 'python-raylib-3d'>,
  Is<ConfirmedEffect, KernelEffect>,
  Is<EngineRuntimeBridge<EngineId>['engineId'], EngineId>,
] = [true, true, true, true]

function entity(overrides: Partial<EntityStateView>): EntityStateView {
  return {
    entityId: 1,
    generation: 1,
    definitionId: 'hero',
    ownerSlot: 1,
    position: [1, 2, 0],
    rotation: [0, 0, 0, 1],
    fields: [],
    playerBinding: true,
    velocity: [0, 0, 0],
    angularVelocity: [0, 0, 0],
    transformEpoch: 0,
    ...overrides,
  }
}

function participant(slot: 1 | 2, entities: EntityStateView[], own: EntityStateView[]) {
  return {
    publicState: { entities } as unknown as PublicState,
    privateState: {
      version: 1,
      tick: 1,
      revision: 1,
      playerSlot: slot,
      seatEpoch: 1,
      lastInputSeq: null,
      entities: own,
    } as PrivateState,
  }
}

describe('contrato de apresentação', () => {
  test('os dez motores têm alias e o efeito confirmado é o do kernel', () => {
    expect(aliasChecks).toEqual([true, true, true, true])
  })

  test('o catálogo aceita só kind, owned, field.* e private.*', () => {
    for (const key of ['kind', 'owned', 'field.taken', 'private.token']) {
      expect(isPresentationKey(key)).toBe(true)
    }
    for (const key of ['image', 'field.', 'private.Token', '__proto__', 'field.a b', 'script']) {
      expect(isPresentationKey(key)).toBe(false)
    }
    expect(() => validatePresentation({ image: 1 })).toThrow(PresentationError)
    expect(() => validatePresentation({ 'field.name': 'texto livre' })).toThrow(PresentationError)
    expect(() => validatePresentation({ 'field.speed': Number.NaN })).toThrow(PresentationError)
    expect(validatePresentation({ kind: 0, owned: true, 'field.taken': false })).toEqual({
      kind: 0,
      owned: true,
      'field.taken': false,
    })
  })

  test('campos privados só aparecem na janela do dono', () => {
    const hero1 = entity({ entityId: 1, ownerSlot: 1 })
    const hero2 = entity({ entityId: 2, ownerSlot: 2, position: [3, 4, 0] })
    const coin = entity({
      entityId: 10,
      definitionId: 'coin',
      ownerSlot: null,
      fields: [{ fieldId: 'taken', value: true }],
    })
    const secret = entity({
      entityId: 1,
      ownerSlot: 1,
      fields: [{ fieldId: 'token', value: { kind: 'choice', id: 3 } }],
    })
    const index = new Map([
      ['hero', 0],
      ['coin', 1],
    ])
    const slot1 = participant(1, [hero1, hero2, coin], [secret])
    expect(authorizedView(hero1, slot1, index).presentation).toEqual({
      kind: 0,
      owned: true,
      'private.token': 3,
    })
    expect(authorizedView(hero2, slot1, index).presentation).toEqual({ kind: 0, owned: false })
    expect(authorizedView(coin, slot1, index).presentation).toEqual({
      kind: 1,
      owned: false,
      'field.taken': true,
    })
    // Um privado que viesse com a entidade de outra vaga não é apresentado.
    const slot2 = participant(2, [hero1, hero2], [secret])
    expect(authorizedView(hero1, slot2, index).presentation).toEqual({ kind: 0, owned: false })
    expect(authorizedView(hero2, slot1, index).position).toEqual([3, 4, 0])
  })

  test('estado fora do formato do kernel é recusado com erro tipado', () => {
    const bytes = new TextEncoder().encode('{"publicState":{},"privateState":{}}')
    expect(() => decodeParticipantState(bytes)).toThrow(PresentationError)
    expect(() => decodeParticipantState(new TextEncoder().encode('não é json'))).toThrow(
      'não é JSON',
    )
    expect(() => decodePredictionRender(new TextEncoder().encode('{"version":2}'))).toThrow(
      PresentationError,
    )
    const roundTrip = participant(1, [], [])
    expect(() => decodeParticipantState(encodeParticipantState(roundTrip))).toThrow(
      PresentationError,
    )
  })
})
