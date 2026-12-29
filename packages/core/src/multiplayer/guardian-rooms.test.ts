import { describe, expect, test } from 'bun:test'
import { GUARDIAN_ROOMS_HOSTING_LIMIT, GuardianRoomsSchema } from './guardian-rooms'

const child = '7b0e1c52-6f1a-4d7e-9a0c-1f2e3d4c5b6a'
const room = '5f1c2a90-1111-4222-8333-944455566677'

describe('visão do responsável sobre as salas da criança', () => {
  test('aceita a forma da prancha: salas abertas e a sala em que joga', () => {
    const parsed = GuardianRoomsSchema.safeParse({
      profileId: child,
      hosting: {
        limit: GUARDIAN_ROOMS_HOSTING_LIMIT,
        rooms: [
          {
            roomId: room,
            generation: 1,
            projectId: 'jogo-da-ana_1',
            title: 'Coleta na floresta',
            engineId: 'game-2d',
            openedAt: '2026-12-23T17:10:00.000Z',
            players: 3,
          },
        ],
      },
      playing: [
        {
          roomId: 'a83e71c2-1111-4222-8333-944455566677',
          generation: 2,
          host: { label: 'Tigre Azul 12', sameFamilyProfileId: null },
          joinedAt: '2026-12-23T18:20:00.000Z',
          entry: { via: 'guardian', byYou: true },
        },
      ],
    })
    expect(parsed.success).toBe(true)
  })

  test('recusa campo a mais (nome real, conta de outra família) e mais de 3 salas abertas', () => {
    const base = {
      profileId: child,
      hosting: { limit: 3, rooms: [] },
      playing: [
        {
          roomId: room,
          generation: 1,
          host: { label: null, sameFamilyProfileId: null, accountId: child },
          joinedAt: '2026-12-23T18:20:00.000Z',
          entry: { via: 'other', byYou: false },
        },
      ],
    }
    expect(GuardianRoomsSchema.safeParse(base).success).toBe(false)
    const hosted = {
      roomId: room,
      generation: 1,
      projectId: null,
      title: null,
      engineId: 'game-2d',
      openedAt: '2026-12-23T17:10:00.000Z',
      players: 1,
    }
    expect(
      GuardianRoomsSchema.safeParse({
        profileId: child,
        hosting: { limit: 3, rooms: [hosted, hosted, hosted, hosted] },
        playing: [],
      }).success,
    ).toBe(false)
  })
})

describe('MP-47 (28/12): o direito da criança no cartão das salas', () => {
  const base = { profileId: child, hosting: { limit: 3, rooms: [] }, playing: [] }
  test('aceita o direito resolvido, o Members fora (null) e o serviço anterior (sem o campo)', () => {
    for (const rights of [
      { state: 'covered', accessEnd: '2027-03-31T03:00:00.000Z', sources: ['family-plan'] },
      {
        state: 'ended',
        endedAt: '2027-01-10T03:00:00.000Z',
        saveUntil: '2027-02-09T03:00:00.000Z',
        openUntil: '2027-04-10T03:00:00.000Z',
        sources: ['school'],
      },
      { state: 'none' },
      null,
    ])
      expect(GuardianRoomsSchema.safeParse({ ...base, rights }).success).toBe(true)
    expect(GuardianRoomsSchema.safeParse(base).success).toBe(true)
  })

  test('recusa direito fora do contrato (fonte desconhecida, valor da compra)', () => {
    expect(
      GuardianRoomsSchema.safeParse({
        ...base,
        rights: { state: 'covered', accessEnd: null, sources: ['cartao-da-avo'] },
      }).success,
    ).toBe(false)
    expect(
      GuardianRoomsSchema.safeParse({
        ...base,
        rights: { state: 'covered', accessEnd: null, sources: ['family-plan'], amount: 99 },
      }).success,
    ).toBe(false)
  })
})
