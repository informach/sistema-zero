import { describe, expect, test } from 'bun:test'
import {
  STUDIO_ROOM_CAPABILITY_TOKEN,
  StudioArtifactContextSchema,
  StudioArtifactDecisionSchema,
  StudioPublicArtifactAuthorizationRequestSchema,
  StudioRoomPinRequestSchema,
} from './artifact-authorization'

const playId = '11111111-1111-4111-8111-111111111111'
const revision = 'a'.repeat(64)

describe('contexto tipado do artefato (MP-27)', () => {
  test('o player público não carrega sala; a sala sempre carrega a referência e a geração', () => {
    const publicPlay = {
      capability: 'public-play',
      playId,
      revision,
      roomId: null,
      generation: null,
      rightsEpoch: null,
    }
    expect(StudioArtifactContextSchema.safeParse(publicPlay).success).toBe(true)
    expect(
      StudioArtifactContextSchema.safeParse({
        ...publicPlay,
        roomId: '22222222-2222-4222-8222-222222222222',
      }).success,
    ).toBe(false)
    const room = {
      capability: 'room-source',
      playId,
      revision,
      roomId: '22222222-2222-4222-8222-222222222222',
      generation: 1,
      rightsEpoch: 0,
    }
    expect(StudioArtifactContextSchema.safeParse(room).success).toBe(true)
    expect(StudioArtifactContextSchema.safeParse({ ...room, roomId: null }).success).toBe(false)
    expect(StudioArtifactContextSchema.safeParse({ ...room, generation: 0 }).success).toBe(false)
    expect(StudioArtifactContextSchema.safeParse({ ...room, revision: 'r1' }).success).toBe(false)
  })

  test('a decisão negada nunca tem prazo; a positiva sempre tem', () => {
    expect(
      StudioArtifactDecisionSchema.safeParse({ allowed: false, revision, expiresAt: null }).success,
    ).toBe(true)
    expect(
      StudioArtifactDecisionSchema.safeParse({ allowed: false, revision, expiresAt: 5 }).success,
    ).toBe(false)
    expect(
      StudioArtifactDecisionSchema.safeParse({ allowed: true, revision, expiresAt: null }).success,
    ).toBe(false)
  })

  test('pedido do Worker ao host e o pin da sala são estritos', () => {
    expect(
      StudioPublicArtifactAuthorizationRequestSchema.safeParse({
        version: 1,
        context: {
          capability: 'room-source',
          playId,
          revision,
          roomId: '22222222-2222-4222-8222-222222222222',
          generation: 1,
          rightsEpoch: 0,
        },
      }).success,
    ).toBe(false)
    const pin = {
      operation: 'room-pin',
      playId,
      revision,
      roomId: '22222222-2222-4222-8222-222222222222',
      generation: 1,
      rightsEpoch: 0,
    }
    expect(StudioRoomPinRequestSchema.safeParse(pin).success).toBe(true)
    expect(StudioRoomPinRequestSchema.safeParse({ ...pin, history: true }).success).toBe(false)
  })

  test('o token de capacidade só tem caracteres de URL', () => {
    expect(STUDIO_ROOM_CAPABILITY_TOKEN.test(`${'a'.repeat(20)}.${'b'.repeat(43)}`)).toBe(true)
    expect(STUDIO_ROOM_CAPABILITY_TOKEN.test(`${'a'.repeat(20)}/x.${'b'.repeat(43)}`)).toBe(false)
  })
})
