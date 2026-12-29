import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { AdminRoomsService } from '../../src/application/admin/admin-rooms.service'
import type { MultiplayerActor } from '../../src/domain/actor'
import type { MultiplayerDatabase } from '../../src/infrastructure/persistence/drizzle/transaction'
import { refusalCode } from '../helpers/room-service'

// MP-48: o papel é conferido no serviço antes de qualquer leitura (a borda confere também). Um banco
// que reclama ao ser tocado prova que a recusa vem antes.
const untouchable = new Proxy(
  {},
  {
    get() {
      throw new Error('O serviço tocou o banco antes de conferir o papel.')
    },
  },
) as MultiplayerDatabase

const service = new AdminRoomsService({ db: untouchable, clock: () => new Date() })
const room = randomUUID()
const report = randomUUID()

function actor(role: string, extra: Partial<MultiplayerActor> = {}): MultiplayerActor {
  const id = randomUUID()
  return { subjectId: id, accountId: id, role, delegatedSession: false, ...extra }
}

const query = { status: 'open', state: 'all', engine: 'all', origin: 'all', limit: 50 } as const
const reportsQuery = { status: 'open', reason: 'all', limit: 20 } as const
const decision = { decision: 'resolve', reason: 'Tudo certo.' } as const

describe('Admin de Multiplayer: papéis no serviço', () => {
  test('sem papel da equipe, nada: nem ler, nem encerrar, nem decidir', async () => {
    for (const role of ['customer', 'professor', 'student', ''])
      for (const operation of [
        service.listRooms(actor(role), query),
        service.listRooms(actor(role), { ...query, status: 'closed' }),
        service.roomRights(actor(role), room),
        service.listReports(actor(role), reportsQuery),
        service.usage(actor(role)),
        service.closeRoom(actor(role), room, 'Motivo.'),
        service.decideReport(actor(role), report, decision),
      ])
        expect(await refusalCode(operation)).toBe('SPACE_FORBIDDEN')
  })

  test('a equipe sem administração lê, mas não encerra nem decide', async () => {
    expect(await refusalCode(service.closeRoom(actor('staff'), room, 'Motivo.'))).toBe(
      'SPACE_FORBIDDEN',
    )
    expect(await refusalCode(service.decideReport(actor('staff'), report, decision))).toBe(
      'SPACE_FORBIDDEN',
    )
  })

  test('sessão em nome de outro (suporte, perfil) não age como a equipe', async () => {
    const support = actor('admin', { delegatedSession: true })
    expect(await refusalCode(service.listRooms(support, query))).toBe('SPACE_FORBIDDEN')
    expect(await refusalCode(service.roomRights(support, room))).toBe('SPACE_FORBIDDEN')
    const profile = actor('admin', { accountId: randomUUID() })
    expect(await refusalCode(service.closeRoom(profile, room, 'Motivo.'))).toBe('SPACE_FORBIDDEN')
  })
})
