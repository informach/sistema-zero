import { describe, expect, test } from 'bun:test'
import { RoomRecoveryService } from '../../src/application/recovery/recover-room.service'
import type { RightsRecheck } from '../../src/application/rooms/room-rights.service'
import type { OpenedRoom, RoomRuntimeStore } from '../../src/application/rooms/room-runtime.store'
import type { CheckpointBlobStore } from '../../src/domain/ports/checkpoint-blob-store.port'
import type { JournalCipher } from '../../src/infrastructure/storage/journal-cipher'

// MP-23/MP-25: o tempo do direito não para durante a queda do processo. A retomada confere o fim
// e a revogação ANTES de reabrir; a sala vencida ou revogada fecha com o motivo do fim do direito
// e nem chega a ler o diário.

const ROOM = '0f1e2d3c-4b5a-4968-8776-a5b4c3d2e1f0'
const KERNEL = 'k'.repeat(64)
const NOW = Date.parse('2027-01-01T12:00:00Z')

function setup(options: { teamPreview?: true; accessEnd: number | null; recheck?: RightsRecheck }) {
  const failed: string[] = []
  let journalRead = false
  const opened = {
    teamPreview: options.teamPreview,
    roomId: ROOM,
    generation: 2,
    kernelHash: KERNEL,
    rulesHash: 'r'.repeat(64),
    accessEnd: options.accessEnd === null ? null : new Date(options.accessEnd),
    recheckAt: null,
  } as unknown as OpenedRoom
  const store = {
    ownership: async () => ({ kernelHash: KERNEL }),
    claimRecovery: async () => ({
      kind: 'claimed' as const,
      opened,
      durableSeq: 0,
      durableCursor: 3,
      deadline: new Date(NOW + 60_000),
    }),
    failRecovery: async (_room: string, _generation: number, reason: string) => {
      failed.push(reason)
      return true
    },
    journalRows: async () => {
      journalRead = true
      throw new Error('fim do ensaio: o diário seria lido aqui')
    },
  } as unknown as RoomRuntimeStore
  const asked: OpenedRoom[] = []
  const service = new RoomRecoveryService({
    store,
    factory: {
      resume: async () => {
        throw new Error('não devia retomar')
      },
    },
    kernelHash: KERNEL,
    blobs: {} as CheckpointBlobStore,
    cipher: {} as JournalCipher,
    adopt: async () => {
      throw new Error('não devia abrir')
    },
    ...(options.recheck
      ? {
          rights: {
            recheck: async (room: OpenedRoom) => {
              asked.push(room)
              return options.recheck!
            },
          },
        }
      : {}),
    wallClock: () => NOW,
  })
  return { service, failed, asked, journalRead: () => journalRead }
}

describe('retomada e o fim do direito', () => {
  test('MP-24: a prévia exige prova nova antes de ler o diário, mesmo dentro do prazo', async () => {
    for (const opt of [{}, { recheck: { kind: 'unavailable' as const } }]) {
      const { service, failed, journalRead } = setup({
        accessEnd: NOW + 600_000,
        teamPreview: true,
        ...opt,
      })
      expect((await service.recoverRoom(ROOM, 1)).status).toBe('closed')
      expect(failed).toEqual(['access-ended'])
      expect(journalRead()).toBe(false)
    }
    const { service, journalRead } = setup({
      accessEnd: NOW + 600_000,
      teamPreview: true,
      recheck: {
        kind: 'allowed',
        accessEnd: new Date(NOW + 900_000),
        recheckAt: new Date(NOW + 300_000),
      },
    })
    await service.recoverRoom(ROOM, 1)
    expect(journalRead()).toBe(true)
  })
  test('passou de T durante a queda: fecha com access-ended, sem ler o diário', async () => {
    const { service, failed, journalRead } = setup({ accessEnd: NOW })
    expect(await service.recoverRoom(ROOM, 1)).toEqual({
      status: 'closed',
      generation: 2,
      cursor: 3,
    })
    expect(failed).toEqual(['access-ended'])
    expect(journalRead()).toBe(false)
  })

  test('revogado durante a queda: a reconferência nega e a sala não reabre', async () => {
    const { service, failed, asked, journalRead } = setup({
      accessEnd: NOW + 3_600_000,
      recheck: { kind: 'denied', reason: 'access-ended' },
    })
    expect((await service.recoverRoom(ROOM, 1)).status).toBe('closed')
    expect(asked).toHaveLength(1)
    expect(failed).toEqual(['access-ended'])
    expect(journalRead()).toBe(false)
  })

  test('MP-25: publicação retirada durante a queda: a sala não reabre e fecha pelo motivo dela', async () => {
    const { service, failed, journalRead } = setup({
      accessEnd: NOW + 3_600_000,
      recheck: { kind: 'denied', reason: 'publication-withdrawn' },
    })
    expect((await service.recoverRoom(ROOM, 1)).status).toBe('closed')
    expect(failed).toEqual(['publication-withdrawn'])
    expect(journalRead()).toBe(false)
  })

  test('direito vigente: a reconferência confirma e a retomada segue para o diário', async () => {
    const renewed = new Date(NOW + 7_200_000)
    const { service, failed, asked, journalRead } = setup({
      accessEnd: NOW + 3_600_000,
      recheck: { kind: 'allowed', accessEnd: renewed, recheckAt: null },
    })
    // O diário de mentira falha de propósito: o que importa é ter chegado nele.
    expect((await service.recoverRoom(ROOM, 1)).status).toBe('closed')
    expect(asked).toHaveLength(1)
    expect(journalRead()).toBe(true)
    expect(failed).toEqual(['recovery-failed'])
  })

  test('Members fora do ar na retomada: vale o prazo guardado (nunca vira negado nem liberado)', async () => {
    const { service, asked, journalRead } = setup({
      accessEnd: NOW + 3_600_000,
      recheck: { kind: 'unavailable' },
    })
    await service.recoverRoom(ROOM, 1)
    expect(asked).toHaveLength(1)
    expect(journalRead()).toBe(true)
  })
})
