import { describe, expect, test } from 'bun:test'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { StudioGameMarksService } from '../../src/application/creations/studio-game-marks.service'
import { GuardianStudioGamesService } from '../../src/application/guardians/guardian-studio-games.service'
import {
  GuardianCreationNotFoundError,
  StudioGameMarkNotFoundError,
  StudioGameNameInvalidError,
  StudioGameRemovedFullError,
} from '../../src/domain/guardians/guardian-creations.errors'
import type {
  GuardianCreationRow,
  GuardianReadableTool,
  StudioGameMarkRow,
  StudioGameMarksRepository,
} from '../../src/domain/ports/guardian-creations.port'

// Os jogos do Estúdio na área do responsável (galeria do Estúdio da Faísca, 18/12/2026): o
// "Tirar daqui" esconde, o adulto traz de volta por 30 dias e o nome novo espera a criança.

const PERFIL = '0b6c2f8e-3d4a-4e5b-9c7d-1f2a3b4c5d6e'
const actor = {
  userId: 'a1d2e3f4-5b6c-4d7e-8f90-1a2b3c4d5e6f',
  sessionId: 'b1d2e3f4-5b6c-4d7e-8f90-1a2b3c4d5e6f',
}
const DIA = 24 * 60 * 60 * 1000
let now = new Date('2026-12-18T15:00:00.000Z')
const child = { profileId: PERFIL } as unknown as LearningStorageContext

type Mark = StudioGameMarkRow & { resolution: string | null; createdBy: string }

class InMemoryMarks implements StudioGameMarksRepository {
  rows: Mark[] = []
  private seq = 0
  private openRows(profileId: string) {
    return this.rows
      .filter((row) => row.profileId === profileId && row.resolution === null)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
  }
  async open(profileId: string) {
    return this.openRows(profileId)
  }
  async restore(profileId: string, itemId: string, since: Date) {
    const row = this.openRows(profileId).find(
      (item) => item.kind === 'removed' && item.itemId === itemId && item.createdAt > since,
    )
    if (!row) return false
    row.resolution = 'restored'
    return true
  }
  async rename(input: Parameters<StudioGameMarksRepository['rename']>[0]) {
    for (const row of this.openRows(input.profileId))
      if (row.kind === 'rename' && row.itemId === input.itemId) row.resolution = 'replaced'
    const row: Mark = {
      id: input.id,
      profileId: input.profileId,
      itemId: input.itemId,
      kind: 'rename',
      name: input.name,
      createdAt: input.at,
      createdBy: input.createdBy,
      resolution: null,
    }
    this.rows.push(row)
    return row
  }
  async cancelRename(profileId: string, itemId: string) {
    const row = this.openRows(profileId).find(
      (item) => item.kind === 'rename' && item.itemId === itemId,
    )
    if (!row) return false
    row.resolution = 'canceled'
    return true
  }
  async openForChild() {
    return this.openRows(PERFIL)
  }
  async removeForChild(
    _: LearningStorageContext,
    input: { itemId: string; name: string },
    max: number,
  ) {
    const open = this.openRows(PERFIL).filter((row) => row.kind === 'removed')
    const already = open.find((row) => row.itemId === input.itemId)
    if (already) return already
    if (open.length >= max) throw new StudioGameRemovedFullError(max)
    const row: Mark = {
      id: `00000000-0000-4000-8000-${String(++this.seq).padStart(12, '0')}`,
      profileId: PERFIL,
      itemId: input.itemId,
      kind: 'removed',
      name: input.name,
      createdAt: now,
      createdBy: PERFIL,
      resolution: null,
    }
    this.rows.push(row)
    return row
  }
  async resolveForChild(
    _: LearningStorageContext,
    markId: string,
    resolution: 'deleted' | 'applied',
  ) {
    const row = this.rows.find((item) => item.id === markId)
    const kind = resolution === 'deleted' ? 'removed' : 'rename'
    if (!row || row.kind !== kind) return null
    if (row.resolution === resolution) return 'already' as const
    if (row.resolution !== null) return null
    row.resolution = resolution
    return 'resolved' as const
  }
}

const jogo = (itemId: string, name: string, dia: number): GuardianCreationRow => ({
  itemId,
  name,
  kind: 'studio-project',
  itemUpdatedAt: new Date(`2026-12-${String(dia).padStart(2, '0')}T10:00:00.000Z`),
  bytes: 100,
  formatVersion: 1,
  thumb: null,
})

function setup(
  rows = [jogo('nave', 'Nave', 17), jogo('praia', 'Zappy na praia', 16)],
  tool: 'studio' | 'pinta' = 'studio',
) {
  const marks = new InMemoryMarks()
  const requests: string[] = []
  const creations = {
    async list(_: string, lida: GuardianReadableTool, limit: number) {
      expect(lida).toBe(tool)
      return rows.slice(0, limit)
    },
    async items(_: string, __: GuardianReadableTool, ids: readonly string[]) {
      return rows.filter((row) => ids.includes(row.itemId))
    },
    async item(_: string, lida: GuardianReadableTool, id: string) {
      expect(lida).toBe(tool)
      const row = rows.find((item) => item.itemId === id)
      return row ? { ...row, storageRef: 'x', partCount: 0 } : null
    },
  }
  const guardian = new GuardianStudioGamesService({
    clock: () => now,
    newId: () => 'c1d2e3f4-5b6c-4d7e-8f90-1a2b3c4d5e6f',
    authority: {
      async authorize(request) {
        requests.push(request.permission)
        return {
          ...request,
          allowed: true,
          authorizationVersion: 1,
          validUntil: new Date(now.getTime() + 1000).toISOString(),
        }
      },
    },
    creations,
    marks,
    tool,
  })
  const kid = new StudioGameMarksService({ marks })
  return { guardian, kid, marks, requests }
}

describe('os jogos do Estúdio para o responsável', () => {
  test('o jogo tirado sai da lista, aparece nos tirados e volta pelo adulto', async () => {
    now = new Date('2026-12-18T15:00:00.000Z')
    const { guardian, kid, requests } = setup()
    await kid.remove(child, { itemId: 'praia', name: 'Zappy na praia' })
    const lista = await guardian.list(actor, PERFIL)
    expect(lista.items.map((item) => item.id)).toEqual(['nave'])
    expect(lista.removed).toEqual([
      {
        id: 'praia',
        name: 'Zappy na praia',
        thumb: null,
        removedAt: '2026-12-18T15:00:00.000Z',
        expiresAt: '2027-01-17T15:00:00.000Z',
      },
    ])
    expect(await guardian.restore(actor, PERFIL, 'praia')).toEqual({ id: 'praia', restored: true })
    expect(requests).toEqual(['read_progress', 'manage_consents'])
    const depois = await guardian.list(actor, PERFIL)
    expect(depois.items.map((item) => item.id)).toEqual(['nave', 'praia'])
    expect(depois.removed).toEqual([])
    expect(await kid.list(child)).toEqual({ removed: [], renames: [] })
  })

  test('depois de 30 dias o tirado não volta nem aparece', async () => {
    now = new Date('2026-12-18T15:00:00.000Z')
    const { guardian, kid } = setup()
    await kid.remove(child, { itemId: 'praia', name: 'Zappy na praia' })
    now = new Date(now.getTime() + 30 * DIA + 1)
    const lista = await guardian.list(actor, PERFIL)
    expect(lista.removed).toEqual([])
    expect(lista.items.map((item) => item.id)).toEqual(['nave'])
    await expect(guardian.restore(actor, PERFIL, 'praia')).rejects.toBeInstanceOf(
      StudioGameMarkNotFoundError,
    )
  })

  test('o nome novo espera a criança; trocar substitui, desistir tira', async () => {
    now = new Date('2026-12-18T15:00:00.000Z')
    const { guardian, kid, marks } = setup()
    expect(await guardian.rename(actor, PERFIL, 'nave', { name: '  Nave\n do  Zappy ' })).toEqual({
      id: 'nave',
      pendingName: 'Nave do Zappy',
    })
    await guardian.rename(actor, PERFIL, 'nave', { name: 'Foguete' })
    expect(marks.rows.map((row) => row.resolution)).toEqual(['replaced', null])
    const lista = await guardian.list(actor, PERFIL)
    expect(lista.items.find((item) => item.id === 'nave')?.pendingName).toBe('Foguete')
    const marcas = await kid.list(child)
    expect(marcas.renames.map((item) => item.name)).toEqual(['Foguete'])
    await guardian.cancelRename(actor, PERFIL, 'nave')
    expect((await kid.list(child)).renames).toEqual([])
    await expect(guardian.cancelRename(actor, PERFIL, 'nave')).rejects.toBeInstanceOf(
      StudioGameMarkNotFoundError,
    )
  })

  test('nome vazio, jogo que não existe e jogo tirado são recusados', async () => {
    const { guardian, kid } = setup()
    await expect(guardian.rename(actor, PERFIL, 'nave', { name: '   ' })).rejects.toBeInstanceOf(
      StudioGameNameInvalidError,
    )
    await expect(guardian.rename(actor, PERFIL, 'sumiu', { name: 'X' })).rejects.toBeInstanceOf(
      GuardianCreationNotFoundError,
    )
    await kid.remove(child, { itemId: 'praia', name: 'Zappy na praia' })
    await expect(guardian.rename(actor, PERFIL, 'praia', { name: 'X' })).rejects.toBeInstanceOf(
      StudioGameMarkNotFoundError,
    )
  })
})

describe('as marcas para o aparelho da criança', () => {
  test('tirar de novo devolve a mesma marca; confirmar duas vezes é aceito', async () => {
    now = new Date('2026-12-18T15:00:00.000Z')
    const { kid } = setup()
    const a = await kid.remove(child, { itemId: 'praia', name: 'Zappy na praia' })
    const b = await kid.remove(child, { itemId: 'praia', name: 'Zappy na praia' })
    expect(b.id).toBe(a.id)
    expect(a.expiresAt).toBe('2027-01-17T15:00:00.000Z')
    expect(await kid.resolve(child, a.id, { resolution: 'deleted' })).toEqual({
      id: a.id,
      resolved: true,
    })
    expect(await kid.resolve(child, a.id, { resolution: 'deleted' })).toEqual({
      id: a.id,
      resolved: true,
    })
    await expect(kid.resolve(child, a.id, { resolution: 'applied' })).rejects.toBeInstanceOf(
      StudioGameMarkNotFoundError,
    )
    await expect(kid.resolve(child, a.id, { resolution: 'restored' })).rejects.toBeInstanceOf(
      StudioGameMarkNotFoundError,
    )
  })
})

describe('os desenhos do Pinta para o responsável (19/12/2026)', () => {
  const desenho = (itemId: string, name: string, dia: number): GuardianCreationRow => ({
    ...jogo(itemId, name, dia),
    kind: 'vector-sprite',
  })

  test('lê as criações do Pinta e o tirado volta como no Estúdio', async () => {
    now = new Date('2026-12-18T15:00:00.000Z')
    const { guardian, kid } = setup(
      [desenho('d1', 'gato', 17), desenho('d2', 'praia', 16)],
      'pinta',
    )
    await kid.remove(child, { itemId: 'd2', name: 'praia' })
    const lista = await guardian.list(actor, PERFIL)
    expect(lista.items.map((item) => item.id)).toEqual(['d1'])
    expect(lista.removed.map((item) => item.id)).toEqual(['d2'])
    expect(await guardian.restore(actor, PERFIL, 'd2')).toEqual({ id: 'd2', restored: true })
  })

  test('o nome novo segue a régua do Pinta (sem acento, com hífen)', async () => {
    now = new Date('2026-12-18T15:00:00.000Z')
    const { guardian, kid } = setup([desenho('d1', 'gato', 17)], 'pinta')
    expect(await guardian.rename(actor, PERFIL, 'd1', { name: 'Gatão Laranja' })).toEqual({
      id: 'd1',
      pendingName: 'gatao-laranja',
    })
    expect((await kid.list(child)).renames.map((item) => item.name)).toEqual(['gatao-laranja'])
    await expect(guardian.rename(actor, PERFIL, 'd1', { name: '!!!' })).rejects.toBeInstanceOf(
      StudioGameNameInvalidError,
    )
  })
})
