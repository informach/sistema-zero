import { describe, expect, test } from 'bun:test'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { PensaIdeaMarksService } from '../../src/application/creations/pensa-idea-marks.service'
import { StudioGameMarksService } from '../../src/application/creations/studio-game-marks.service'
import { GuardianPensaIdeasService } from '../../src/application/guardians/guardian-pensa-ideas.service'
import { GuardianStudioGamesService } from '../../src/application/guardians/guardian-studio-games.service'
import {
  GuardianCreationNotFoundError,
  StudioGameMarkNotFoundError,
  StudioGameNameInvalidError,
  StudioGameRemovedFullError,
} from '../../src/domain/guardians/guardian-creations.errors'
import { PensaProjectError } from '../../src/domain/pensa/project.errors'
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
  async removeForGuardian(
    input: Parameters<StudioGameMarksRepository['removeForGuardian']>[0],
    max: number,
  ) {
    await this.cancelRename(input.profileId, input.itemId)
    return this.removeForChild(child, input, max)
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
    resolution: 'deleted' | 'applied' | 'restored',
  ) {
    const row = this.rows.find((item) => item.id === markId)
    const kind = resolution === 'applied' ? 'rename' : 'removed'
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
  tool: 'studio' | 'pinta' | 'molda' | 'pensa' | 'sonora' = 'studio',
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

  test('a própria criança traz de volta o que tirou (24/12/2026), e só o que tirou', async () => {
    now = new Date('2026-12-18T15:00:00.000Z')
    const { guardian, kid } = setup()
    await kid.remove(child, { itemId: 'praia', name: 'Zappy na praia' })
    const marca = (await kid.list(child)).removed[0]
    expect(marca?.itemId).toBe('praia')
    expect(await kid.resolve(child, marca?.id ?? '', { resolution: 'restored' })).toMatchObject({
      id: marca?.id,
    })
    expect((await kid.list(child)).removed).toEqual([])
    expect((await guardian.list(actor, PERFIL)).items.map((item) => item.id)).toEqual([
      'nave',
      'praia',
    ])
    await expect(
      kid.resolve(child, marca?.id ?? '', { resolution: 'esquecido' }),
    ).rejects.toBeDefined()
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

describe('os modelos do Molda e as ideias do Pensa para o responsável (19/12/2026)', () => {
  const modelo = (itemId: string, name: string, dia: number): GuardianCreationRow => ({
    ...jogo(itemId, name, dia),
    kind: 'molda-model',
  })
  const IDEIA_1 = '11111111-2222-4333-8444-555555555555'
  const IDEIA_2 = '21111111-2222-4333-8444-555555555555'
  const ideia = (itemId: string, name: string, dia: number): GuardianCreationRow => ({
    ...jogo(itemId, name, dia),
    kind: 'pensa',
    bytes: 0,
  })

  test('o Sonora preserva acentos, separa tiradas e permite cancelar o pedido', async () => {
    now = new Date('2026-12-18T15:00:00.000Z')
    const { guardian, kid } = setup(
      [
        { ...jogo('s1', 'Mar', 17), kind: 'sonora-construtor' },
        { ...jogo('s2', 'Céu', 16), kind: 'sonora-construtor' },
      ],
      'sonora',
    )
    await kid.remove(child, { itemId: 's2', name: 'Céu' })
    expect((await guardian.list(actor, PERFIL)).items.map((item) => item.id)).toEqual(['s1'])
    expect(await guardian.rename(actor, PERFIL, 's1', { name: '  Canção  do mar  ' })).toEqual({
      id: 's1',
      pendingName: 'Canção do mar',
    })
    expect((await kid.list(child)).renames[0]?.name).toBe('Canção do mar')
    await guardian.cancelRename(actor, PERFIL, 's1')
    expect((await kid.list(child)).renames).toEqual([])
    await expect(guardian.rename(actor, PERFIL, 's2', { name: 'Novo' })).rejects.toThrow(
      'Traga a música de volta antes de mudar o nome.',
    )
  })

  test('o Molda lê as criações do Molda e o nome novo segue a régua dele', async () => {
    now = new Date('2026-12-18T15:00:00.000Z')
    const { guardian, kid } = setup([modelo('m1', 'nave', 17), modelo('m2', 'casa', 16)], 'molda')
    await kid.remove(child, { itemId: 'm2', name: 'casa' })
    const lista = await guardian.list(actor, PERFIL)
    expect(lista.items.map((item) => item.id)).toEqual(['m1'])
    expect(lista.removed.map((item) => item.id)).toEqual(['m2'])
    expect(await guardian.rename(actor, PERFIL, 'm1', { name: 'Nave Espacial' })).toEqual({
      id: 'm1',
      pendingName: 'nave-espacial',
    })
    await expect(guardian.rename(actor, PERFIL, 'm2', { name: 'Casa' })).rejects.toThrow(
      'Traga o modelo de volta antes de mudar o nome.',
    )
    await expect(guardian.rename(actor, PERFIL, 'm1', { name: '***' })).rejects.toBeInstanceOf(
      StudioGameNameInvalidError,
    )
  })

  test('o Pensa guarda o título como foi escrito, até 120, e avisa da ideia tirada', async () => {
    now = new Date('2026-12-18T15:00:00.000Z')
    const { guardian, kid } = setup(
      [ideia(IDEIA_1, 'Minha história', 17), ideia(IDEIA_2, 'Praia', 16)],
      'pensa',
    )
    const titulo = `História do  Zappy\n${'a'.repeat(150)}`
    const renomeada = await guardian.rename(actor, PERFIL, IDEIA_1, { name: titulo })
    expect(renomeada.pendingName?.startsWith('História do Zappy a')).toBe(true)
    expect(renomeada.pendingName?.length).toBe(120)
    expect((await kid.list(child)).renames.map((item) => item.name.length)).toEqual([120])
    await kid.remove(child, { itemId: IDEIA_2, name: 'Praia' })
    await expect(guardian.rename(actor, PERFIL, IDEIA_2, { name: 'Mar' })).rejects.toThrow(
      'Traga a ideia de volta antes de mudar o nome.',
    )
    expect(await guardian.restore(actor, PERFIL, IDEIA_2)).toEqual({ id: IDEIA_2, restored: true })
  })
})

describe('as ideias do Pensa, o lado da criança: o servidor apaga de vez (19/12/2026)', () => {
  const IDEIA_VELHA = '31111111-2222-4333-8444-555555555555'
  const IDEIA_NOVA = '41111111-2222-4333-8444-555555555555'
  const kidActor = { kind: 'learner_profile' } as never

  function pensaSetup(fail?: (id: string) => Error | null) {
    const marks = new InMemoryMarks()
    const deleted: string[] = []
    const service = new PensaIdeaMarksService({
      marks,
      clock: () => now,
      boards: {
        async delete(who, audience, id) {
          expect([who, audience]).toEqual([kidActor, 'kids'])
          const error = fail?.(id)
          if (error) throw error
          deleted.push(id)
          return { deleted: true }
        },
      },
    })
    return { marks, deleted, service }
  }

  test('a ideia tirada há mais de 30 dias sai do Pensa e a marca resolve como apagada', async () => {
    const { marks, deleted, service } = pensaSetup()
    now = new Date('2026-11-01T10:00:00.000Z')
    await service.remove(child, { itemId: IDEIA_VELHA, name: 'Velha' })
    now = new Date('2026-12-18T10:00:00.000Z')
    await service.remove(child, { itemId: IDEIA_NOVA, name: 'Nova' })
    const lista = await service.list(child, kidActor)
    expect(deleted).toEqual([IDEIA_VELHA])
    expect(lista.removed.map((item) => item.itemId)).toEqual([IDEIA_NOVA])
    expect(marks.rows.find((row) => row.itemId === IDEIA_VELHA)?.resolution).toBe('deleted')
    // Na segunda leitura, nada mais a apagar.
    await service.list(child, kidActor)
    expect(deleted).toEqual([IDEIA_VELHA])
  })

  test('a ideia que já não existe resolve a marca; outra falha deixa para a próxima', async () => {
    now = new Date('2026-11-01T10:00:00.000Z')
    const sumiu = pensaSetup(() => new PensaProjectError('PROJECT_GONE', 'x'))
    await sumiu.service.remove(child, { itemId: IDEIA_VELHA, name: 'Velha' })
    now = new Date('2026-12-18T10:00:00.000Z')
    expect((await sumiu.service.list(child, kidActor)).removed).toEqual([])
    expect(sumiu.marks.rows[0]?.resolution).toBe('deleted')

    now = new Date('2026-11-01T10:00:00.000Z')
    const fora = pensaSetup(() => new Error('Auth fora do ar'))
    await fora.service.remove(child, { itemId: IDEIA_VELHA, name: 'Velha' })
    now = new Date('2026-12-18T10:00:00.000Z')
    expect((await fora.service.list(child, kidActor)).removed.map((item) => item.itemId)).toEqual([
      IDEIA_VELHA,
    ])
    expect(fora.marks.rows[0]?.resolution).toBe(null)
  })

  test('antes dos 30 dias, nada sai; o nome novo e a confirmação seguem o jeito dos jogos', async () => {
    const { deleted, service, marks } = pensaSetup()
    now = new Date('2026-12-01T10:00:00.000Z')
    await service.remove(child, { itemId: IDEIA_VELHA, name: 'Velha' })
    now = new Date('2026-12-30T10:00:00.000Z')
    expect((await service.list(child, kidActor)).removed.length).toBe(1)
    expect(deleted).toEqual([])
    await marks.rename({
      id: '51111111-2222-4333-8444-555555555555',
      profileId: PERFIL,
      itemId: IDEIA_NOVA,
      name: 'Nome novo',
      createdBy: actor.userId,
      at: now,
    })
    expect(
      await service.resolve(child, '51111111-2222-4333-8444-555555555555', {
        resolution: 'applied',
      }),
    ).toEqual({ id: '51111111-2222-4333-8444-555555555555', resolved: true })
  })
})

describe('a baixa da ideia do Pensa pelo responsável (19/12/2026)', () => {
  const IDEIA = '61111111-2222-4333-8444-555555555555'
  function download(found: boolean) {
    const requests: string[] = []
    const service = new GuardianPensaIdeasService({
      clock: () => now,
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
      ideas: {
        async document(profileId, boardId) {
          expect([profileId, boardId]).toEqual([PERFIL, IDEIA])
          return found
            ? {
                id: IDEIA,
                title: 'História da Praia',
                updatedAt: new Date('2026-12-18T10:00:00.000Z'),
                document: { version: 1, title: 'História da Praia', nodes: [], links: [] },
              }
            : null
        },
      },
    })
    return { service, requests }
  }

  test('devolve o documento e o nome do arquivo, com read_progress', async () => {
    now = new Date('2026-12-18T15:00:00.000Z')
    const { service, requests } = download(true)
    expect(await service.download(actor, PERFIL, IDEIA.toUpperCase())).toEqual({
      profileId: PERFIL,
      id: IDEIA,
      name: 'História da Praia',
      updatedAt: '2026-12-18T10:00:00.000Z',
      fileName: 'historia-da-praia.pensa.json',
      document: { version: 1, title: 'História da Praia', nodes: [], links: [] },
    })
    expect(requests).toEqual(['read_progress'])
  })

  test('a ideia que não existe (ou id que não é de quadro) é 404', async () => {
    now = new Date('2026-12-18T15:00:00.000Z')
    await expect(download(false).service.download(actor, PERFIL, IDEIA)).rejects.toBeInstanceOf(
      GuardianCreationNotFoundError,
    )
    await expect(download(true).service.download(actor, PERFIL, 'nave')).rejects.toBeInstanceOf(
      GuardianCreationNotFoundError,
    )
  })
})

for (const tool of ['studio', 'molda', 'pinta', 'pensa', 'sonora'] as const) {
  test(`retirada por responsável e recuperação pela criança em ${tool}`, async () => {
    const { guardian, kid, requests } = setup(undefined, tool)
    const result = await guardian.remove(actor, PERFIL, 'nave')
    expect(requests).toEqual(['manage_consents'])
    expect(result.removed?.name).toBe('Nave')
    const [mark] = (await kid.list(child)).removed
    expect(mark?.expiresAt).toBe(result.removed?.expiresAt)
    await guardian.remove(actor, PERFIL, 'nave')
    expect((await kid.list(child)).removed).toHaveLength(1)
    await kid.resolve(child, mark?.id ?? '', { resolution: 'restored' })
    expect((await guardian.list(actor, PERFIL)).removed).toHaveLength(0)
    await expect(guardian.remove(actor, PERFIL, 'sumiu')).rejects.toBeInstanceOf(
      GuardianCreationNotFoundError,
    )
  })
}
