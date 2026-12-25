import { describe, expect, test } from 'bun:test'
import {
  type SubjectPurgeCommand,
  SubjectPurgeUnavailable,
} from '@sistemazero/core/multiplayer/subject-purge'
import { SponsoredGuestPurgeService } from '../../src/application/sponsored-play/guest-purge.service'

const receipt = {
  subjects: 1,
  roomsClosed: 0,
  seatsRemoved: 1,
  invitationsRevoked: 0,
  erasure: 'done' as const,
  secondSweepAfter: '2027-01-02T00:00:00.000Z',
}

function setup(options: { deleted: string[]; multiplayer: 'ok' | 'down' | 'absent' }) {
  const rows = new Set(options.deleted)
  const commands: SubjectPurgeCommand[] = []
  const erased: string[][] = []
  const warnings: string[] = []
  const service = new SponsoredGuestPurgeService({
    repository: {
      async deletedGuests(limit) {
        return [...rows].slice(0, limit).map((id) => ({ id, deletedAt: new Date(0) }))
      },
      async erase(ids) {
        erased.push([...ids])
        for (const id of ids) rows.delete(id)
        return ids.length
      },
    },
    async purgeInMultiplayer(command) {
      commands.push(command)
      if (options.multiplayer === 'down') throw new SubjectPurgeUnavailable(503)
      return options.multiplayer === 'absent' ? null : receipt
    },
    logger: { warn: (event: string) => warnings.push(event), info() {} },
  })
  return { service, rows, commands, erased, warnings }
}

describe('MP-15 (Passo 2): o convidado apagado sai de vez', () => {
  test('Multiplayer fora do ar: nada sai do Auth (a linha é a fila da exclusão)', async () => {
    const s = setup({ deleted: ['a', 'b'], multiplayer: 'down' })
    expect(await s.service.run()).toBe(0)
    expect(s.erased).toEqual([])
    expect([...s.rows]).toEqual(['a', 'b'])
    expect(s.warnings).toEqual(['sponsored_play.guest_purge_pending'])
  })

  test('com o recibo do Multiplayer, o Auth tira o convidado, os códigos e as sessões', async () => {
    const s = setup({ deleted: ['a', 'b'], multiplayer: 'ok' })
    expect(await s.service.run()).toBe(2)
    expect(s.commands).toEqual([
      { accountId: null, profileIds: ['a', 'b'], source: 'guest_removal' },
    ])
    expect(s.rows.size).toBe(0)
  })

  test('ambiente sem Multiplayer: não há o que apagar lá, o Auth apaga o seu', async () => {
    const s = setup({ deleted: ['a'], multiplayer: 'absent' })
    expect(await s.service.run()).toBe(1)
  })

  test('em lotes de até 50 (o teto do contrato da exclusão)', async () => {
    const ids = Array.from({ length: 120 }, (_, n) => `g${n}`)
    const s = setup({ deleted: ids, multiplayer: 'ok' })
    expect(await s.service.run()).toBe(120)
    expect(s.commands.map((command) => command.profileIds.length)).toEqual([50, 50, 20])
  })

  test('nada apagado: nenhum pedido ao Multiplayer', async () => {
    const s = setup({ deleted: [], multiplayer: 'ok' })
    expect(await s.service.run()).toBe(0)
    expect(s.commands).toEqual([])
  })
})
