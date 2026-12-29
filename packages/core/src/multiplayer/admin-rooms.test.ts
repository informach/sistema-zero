import { describe, expect, test } from 'bun:test'
import {
  AdminCapacitySchema,
  AdminPublicationActionInputSchema,
  AdminReportDecisionInputSchema,
  AdminRoomCloseInputSchema,
  AdminRoomRightsSchema,
  AdminRoomSchema,
  AdminRoomsQuerySchema,
  AdminShowcasePlaysQuerySchema,
  AdminShowcasePlaysSchema,
  AdminUsageQuerySchema,
  capacityLevelOf,
} from './admin-rooms'

describe('contratos do Admin de Multiplayer', () => {
  test('o motivo é obrigatório, sem espaços nas pontas, de 3 a 500 caracteres', () => {
    expect(AdminRoomCloseInputSchema.safeParse({}).success).toBe(false)
    expect(AdminRoomCloseInputSchema.safeParse({ reason: '   ' }).success).toBe(false)
    expect(AdminRoomCloseInputSchema.parse({ reason: '  Denúncia confirmada.  ' })).toEqual({
      reason: 'Denúncia confirmada.',
    })
    expect(AdminRoomCloseInputSchema.safeParse({ reason: 'x'.repeat(501) }).success).toBe(false)
  })

  test('a decisão da denúncia só aceita os dois verbos, com motivo', () => {
    expect(
      AdminReportDecisionInputSchema.safeParse({ decision: 'resolve', reason: 'Tudo certo.' })
        .success,
    ).toBe(true)
    expect(
      AdminReportDecisionInputSchema.safeParse({ decision: 'delete', reason: 'Tudo certo.' })
        .success,
    ).toBe(false)
    expect(AdminReportDecisionInputSchema.safeParse({ decision: 'close-room' }).success).toBe(false)
  })

  test('a lista tem teto e filtros fechados', () => {
    expect(AdminRoomsQuerySchema.parse({})).toEqual({
      status: 'open',
      state: 'all',
      engine: 'all',
      origin: 'all',
      limit: 50,
    })
    expect(AdminRoomsQuerySchema.safeParse({ limit: '1000' }).success).toBe(false)
    expect(AdminRoomsQuerySchema.safeParse({ engine: 'qualquer' }).success).toBe(false)
    expect(AdminRoomsQuerySchema.safeParse({ code: "5f1c'--" }).success).toBe(false)
    expect(AdminRoomsQuerySchema.parse({ code: '5f1c', state: 'playing' })).toMatchObject({
      code: '5f1c',
      state: 'playing',
    })
  })
})

describe('busca e uso no servidor (MP-48)', () => {
  test('as pessoas da busca são uma lista de ids, em minúsculas, com teto', () => {
    const id = '7B0E1C52-6F1A-4D7E-9A0C-1F2E3D4C5B6A'
    expect(AdminRoomsQuerySchema.parse({ people: `${id},${id.toLowerCase()}` }).people).toEqual([
      id.toLowerCase(),
      id.toLowerCase(),
    ])
    expect(AdminRoomsQuerySchema.safeParse({ people: 'x' }).success).toBe(false)
    expect(
      AdminRoomsQuerySchema.safeParse({ people: Array(201).fill(id.toLowerCase()).join(',') })
        .success,
    ).toBe(false)
    expect(AdminRoomsQuerySchema.parse({ title: '  Coleta ' }).title).toBe('Coleta')
  })

  test('o uso tira as contas de teste pela lista de ids', () => {
    expect(AdminUsageQuerySchema.parse({})).toEqual({})
    expect(AdminUsageQuerySchema.safeParse({ excludeAccountIds: 'nao-e-id' }).success).toBe(false)
    expect(AdminUsageQuerySchema.safeParse({ outra: '1' }).success).toBe(false)
  })
})

describe('capacidade e custo (MP-54)', () => {
  test('os alertas valem a partir de 70%, 85% e 95%, e o que não é número fica normal', () => {
    expect(capacityLevelOf(0)).toBe('normal')
    expect(capacityLevelOf(0.6999)).toBe('normal')
    expect(capacityLevelOf(0.7)).toBe('investigate')
    expect(capacityLevelOf(0.85)).toBe('limit')
    expect(capacityLevelOf(0.95)).toBe('expand')
    expect(capacityLevelOf(1.4)).toBe('expand')
    expect(capacityLevelOf(Number.NaN)).toBe('normal')
  })

  test('o painel não aceita nó sem código curto nem causa fora da lista', () => {
    const valid = {
      activeRooms: 21,
      basis: 'provisional',
      certifiedRooms: null,
      openRooms: 3,
      utilization: 3 / 21,
      level: 'normal',
      nodes: [{ code: 'abcdef01', state: 'ready', rooms: 3, slots: 32, self: true }],
      nodesKnown: true,
      refusalsLast24h: [{ cause: 'global-rooms', count: 2 }],
      cost: {
        month: '2026-12',
        since: '2026-12-01T03:00:00.000Z',
        measured: {
          cpuSeconds: 1,
          memoryGbSeconds: 1,
          egressBytes: 1,
          journalBytes: 1,
          journalWrites: 1,
          logBytes: 1,
        },
        roomHours: 1,
        components: [{ component: 'cpu', usd: 0.1, brl: 0.5 }],
        totalBrl: 0.5,
        projectedMonthBrl: 1,
        budgetBrl: 100,
        budgetUse: 0.005,
        budgetLevel: 'normal',
        tariffs: { checkedOn: '2026-12-24', usdBrl: 5.6568, sources: ['https://railway.com/'] },
      },
      generatedAt: '2026-12-24T10:00:00.000Z',
    }
    expect(AdminCapacitySchema.safeParse(valid).success).toBe(true)
    const node = { ...valid.nodes[0], code: 'a1b2c3d4-0000-4000-8000-000000000000' }
    expect(AdminCapacitySchema.safeParse({ ...valid, nodes: [node] }).success).toBe(false)
    expect(
      AdminCapacitySchema.safeParse({
        ...valid,
        refusalsLast24h: [{ cause: 'room-id', count: 1 }],
      }).success,
    ).toBe(false)
  })
})

describe('MP-48 (28/12): encerradas, origem, direito e publicações', () => {
  const ROOM = '5f1c2a90-1111-4222-8333-944455566677'
  const ANA = '11111111-1111-4111-8111-111111111111'
  const SOUZA = '33333333-3333-4333-8333-333333333333'
  const room = {
    roomId: ROOM,
    code: '5f1c2a90',
    engineId: 'game-2d',
    projectId: 'coleta',
    title: 'Coleta na floresta',
    author: { profileId: ANA, accountId: SOUZA, audience: 'kids' },
    hostProfileId: ANA,
    players: 0,
    capacity: 4,
    state: 'closed',
    openedAt: '2026-12-28T12:00:00.000Z',
    openReports: 0,
    origin: { kind: 'saved-project', publicationId: null, revision: '3' },
    closedAt: '2026-12-28T13:00:00.000Z',
    closeReason: 'access-ended',
  }

  test('a lista das encerradas não aceita o estado de sala aberta; a origem é fechada', () => {
    expect(AdminRoomsQuerySchema.parse({ status: 'closed' })).toMatchObject({
      status: 'closed',
      state: 'all',
    })
    expect(AdminRoomsQuerySchema.safeParse({ status: 'closed', state: 'playing' }).success).toBe(
      false,
    )
    expect(AdminRoomsQuerySchema.parse({ origin: 'publication' }).origin).toBe('publication')
    expect(AdminRoomsQuerySchema.safeParse({ origin: 'qualquer' }).success).toBe(false)
    expect(AdminRoomsQuerySchema.safeParse({ status: 'todas' }).success).toBe(false)
  })

  test('a sala encerrada traz o código gravado do fim; código fora da guarda do banco, não', () => {
    expect(AdminRoomSchema.safeParse(room).success).toBe(true)
    expect(AdminRoomSchema.safeParse({ ...room, closeReason: 'Prazo acabou' }).success).toBe(false)
    expect(
      AdminRoomSchema.safeParse({ ...room, origin: { ...room.origin, kind: 'x' } }).success,
    ).toBe(false)
  })

  test('o direito de quem abriu: o gravado na sala e o resolvido agora, só leitura', () => {
    const rights = {
      roomId: ROOM,
      code: '5f1c2a90',
      author: room.author,
      open: true,
      recorded: {
        accessEnd: '2027-03-31T03:00:00.000Z',
        recheckAt: '2026-12-28T13:05:00.000Z',
        policyVersion: 2,
        rightsEpoch: 0,
        origin: 'saved-project',
        space: null,
        school: false,
      },
      current: {
        state: 'covered',
        accessEnd: '2027-03-31T03:00:00.000Z',
        sources: ['family-plan'],
      },
      currentSkipped: null,
    }
    expect(AdminRoomRightsSchema.safeParse(rights).success).toBe(true)
    expect(
      AdminRoomRightsSchema.safeParse({ ...rights, current: null, currentSkipped: 'school' })
        .success,
    ).toBe(true)
    expect(
      AdminRoomRightsSchema.safeParse({ ...rights, recorded: { ...rights.recorded, token: 'x' } })
        .success,
    ).toBe(false)
    // MP-47 (29/12): o nome de quem convidou nunca chega à equipe.
    expect(
      AdminRoomRightsSchema.safeParse({
        ...rights,
        current: { ...rights.current, sources: ['invite'], inviterFirstName: 'Pedro' },
      }).success,
    ).toBe(false)
  })

  test('o estado das publicações: ids com teto; aprovar e retirar pedem motivo', () => {
    expect(AdminShowcasePlaysQuerySchema.parse({ playIds: `${ROOM},${ANA}` }).playIds).toEqual([
      ROOM,
      ANA,
    ])
    expect(AdminShowcasePlaysQuerySchema.safeParse({ playIds: 'nao-e-id' }).success).toBe(false)
    expect(
      AdminShowcasePlaysQuerySchema.safeParse({ playIds: Array(101).fill(ROOM).join(',') }).success,
    ).toBe(false)
    expect(
      AdminShowcasePlaysSchema.safeParse({
        plays: [
          {
            playId: ROOM,
            threadId: ANA,
            status: 'visible',
            audience: 'kids',
            createdAt: '2026-12-20T12:00:00.000Z',
          },
        ],
      }).success,
    ).toBe(true)
    expect(AdminPublicationActionInputSchema.safeParse({}).success).toBe(false)
    expect(
      AdminPublicationActionInputSchema.parse({ reason: ' Jogo com conteúdo impróprio. ' }),
    ).toEqual({ reason: 'Jogo com conteúdo impróprio.' })
  })
})
