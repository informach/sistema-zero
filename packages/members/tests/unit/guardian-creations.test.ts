import { describe, expect, test } from 'bun:test'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import {
  GUARDIAN_CREATION_DROPS_PENDING_MAX,
  type GuardianCreationTool,
  guardianCreationDropKey,
} from '@sistemazero/core/parent-controls/guardian-creations'
import { CreationDropsService } from '../../src/application/creations/creation-drops.service'
import { GuardianCreationsService } from '../../src/application/guardians/guardian-creations.service'
import { GuardianCreationDropsFullError } from '../../src/domain/guardians/guardian-creations.errors'
import type {
  GuardianCreationDropRepository,
  GuardianCreationDropRow,
  GuardianCreationFile,
  GuardianCreationsReader,
} from '../../src/domain/ports/guardian-creations.port'

const PERFIL = '0b6c2f8e-3d4a-4e5b-9c7d-1f2a3b4c5d6e'
const OUTRO = '1b6c2f8e-3d4a-4e5b-9c7d-1f2a3b4c5d6e'
const ENVIO = '2b6c2f8e-3d4a-4e5b-9c7d-1f2a3b4c5d6e'
const ENVIO_2 = '3b6c2f8e-3d4a-4e5b-9c7d-1f2a3b4c5d6e'
const actor = {
  userId: 'a1d2e3f4-5b6c-4d7e-8f90-1a2b3c4d5e6f',
  sessionId: 'b1d2e3f4-5b6c-4d7e-8f90-1a2b3c4d5e6f',
}
const now = new Date('2026-12-16T15:00:00.000Z')

type Stored = GuardianCreationFile & { profileId: string; tool: GuardianCreationTool }

/** O leitor em memória: só as vivas do perfil e da ferramenta (a régua da fonte é do Drizzle). */
class InMemoryCreations implements GuardianCreationsReader {
  constructor(readonly rows: Stored[] = []) {}
  async list(profileId: string, tool: GuardianCreationTool, limit: number) {
    return this.rows
      .filter((row) => row.profileId === profileId && row.tool === tool)
      .sort((a, b) => b.itemUpdatedAt.getTime() - a.itemUpdatedAt.getTime())
      .slice(0, limit)
  }
  async items(profileId: string, tool: GuardianCreationTool, itemIds: readonly string[]) {
    return this.rows.filter(
      (row) => row.profileId === profileId && row.tool === tool && itemIds.includes(row.itemId),
    )
  }
  async item(profileId: string, tool: GuardianCreationTool, itemId: string) {
    return (
      this.rows.find(
        (row) => row.profileId === profileId && row.tool === tool && row.itemId === itemId,
      ) ?? null
    )
  }
}

class InMemoryDrops implements GuardianCreationDropRepository {
  rows: Array<GuardianCreationDropRow & { status: string; createdBy: string }> = []
  async pending(profileId: string) {
    return this.rows.filter((row) => row.profileId === profileId && row.status === 'pending')
  }
  async create(input: GuardianCreationDropRow & { createdBy: string }, max: number) {
    if ((await this.pending(input.profileId)).length >= max)
      throw new GuardianCreationDropsFullError(max)
    this.rows.push({ ...input, status: 'pending' })
    return input
  }
  async cancel(profileId: string, tool: GuardianCreationTool, dropId: string) {
    const row = this.rows.find(
      (item) =>
        item.id === dropId &&
        item.profileId === profileId &&
        item.tool === tool &&
        item.status === 'pending',
    )
    if (!row) return null
    row.status = 'canceled'
    return { objectKey: row.objectKey }
  }
  async pendingForChild(context: LearningStorageContext, tool: GuardianCreationTool) {
    const profileId = (context as unknown as { profileId: string }).profileId
    return (await this.pending(profileId)).filter((row) => row.tool === tool)
  }
  async ack(context: LearningStorageContext, dropId: string) {
    const profileId = (context as unknown as { profileId: string }).profileId
    const row = this.rows.find((item) => item.id === dropId && item.profileId === profileId)
    if (!row || row.status === 'canceled') return null
    if (row.status === 'imported') return { state: 'already' as const }
    row.status = 'imported'
    return { state: 'imported' as const, objectKey: row.objectKey }
  }
}

function service(allowed: boolean | ((permission: string) => boolean), rows: Stored[] = []) {
  const requests: Array<{ permission: string; profileId: string }> = []
  const drops = new InMemoryDrops()
  const creations = new InMemoryCreations(rows)
  const guardian = new GuardianCreationsService({
    clock: () => now,
    authority: {
      async authorize(request) {
        requests.push({ permission: request.permission, profileId: request.profileId })
        const ok = typeof allowed === 'function' ? allowed(request.permission) : allowed
        return {
          ...request,
          allowed: ok,
          authorizationVersion: ok ? 1 : null,
          validUntil: new Date(now.getTime() + 1000).toISOString(),
        }
      },
    },
    creations,
    drops,
  })
  return { guardian, drops, requests, creations }
}

const desenho = (overrides: Partial<Stored> = {}): Stored => ({
  profileId: PERFIL,
  tool: 'pinta',
  itemId: 'gato',
  name: 'gato',
  kind: 'vector',
  itemUpdatedAt: new Date('2026-12-15T10:00:00.000Z'),
  bytes: 1200,
  formatVersion: 6,
  thumb: 'data:image/png;base64,AAAA',
  storageRef: `creations/${PERFIL}/pinta/gato/3.json.gz`,
  partCount: 0,
  ...overrides,
})

describe('o responsável vê as criações da criança (read_progress)', () => {
  test('lista só as da ferramenta pedida, das mais novas às mais velhas, sem chave', async () => {
    const { guardian, requests } = service(true, [
      desenho(),
      desenho({ itemId: 'casa', name: 'casa', itemUpdatedAt: new Date('2026-12-16T09:00:00Z') }),
      desenho({ tool: 'molda', itemId: 'nave', name: 'nave', kind: 'model' }),
      desenho({ profileId: OUTRO, itemId: 'do-irmao' }),
      desenho({ itemId: 'sem-capa', thumb: 'javascript:alert(1)' }),
    ])
    const lista = await guardian.list(actor, PERFIL, 'pinta')
    expect(lista.profileId).toBe(PERFIL)
    expect(lista.items.map((item) => item.id)).toEqual(['casa', 'gato', 'sem-capa'])
    expect(lista.items[0]).toEqual({
      id: 'casa',
      name: 'casa',
      kind: 'vector',
      updatedAt: '2026-12-16T09:00:00.000Z',
      bytes: 1200,
      formatVersion: 6,
      thumb: 'data:image/png;base64,AAAA',
    })
    // A miniatura que não é imagem não vai à tela.
    expect(lista.items[2]?.thumb).toBeNull()
    expect(JSON.stringify(lista)).not.toContain('storageRef')
    expect(requests).toEqual([{ permission: 'read_progress', profileId: PERFIL }])
    expect((await guardian.list(actor, PERFIL, 'molda')).items.map((item) => item.id)).toEqual([
      'nave',
    ])
  })

  test('a baixa devolve só a chave do arquivo; outra criança ou outra ferramenta não acha', async () => {
    const { guardian } = service(true, [desenho(), desenho({ profileId: OUTRO, itemId: 'irmao' })])
    expect(await guardian.download(actor, PERFIL, 'pinta', 'gato')).toEqual({
      profileId: PERFIL,
      tool: 'pinta',
      id: 'gato',
      name: 'gato',
      kind: 'vector',
      formatVersion: 6,
      bytes: 1200,
      key: `creations/${PERFIL}/pinta/gato/3.json.gz`,
    })
    await expect(guardian.download(actor, PERFIL, 'pinta', 'irmao')).rejects.toMatchObject({
      code: 'GUARDIAN_CREATION_NOT_FOUND',
    })
    await expect(guardian.download(actor, PERFIL, 'molda', 'gato')).rejects.toMatchObject({
      code: 'GUARDIAN_CREATION_NOT_FOUND',
    })
  })

  test('criação guardada em partes não baixa por aqui', async () => {
    const { guardian } = service(true, [desenho({ partCount: 2 })])
    await expect(guardian.download(actor, PERFIL, 'pinta', 'gato')).rejects.toMatchObject({
      code: 'GUARDIAN_CREATION_UNSUPPORTED',
    })
  })

  test('sem a guarda, o perfil não aparece; sem o Auth, indisponível', async () => {
    const { guardian } = service(false, [desenho()])
    await expect(guardian.list(actor, PERFIL, 'pinta')).rejects.toMatchObject({
      code: 'CONTENT_NOT_FOUND',
    })
    await expect(guardian.download(actor, PERFIL, 'pinta', 'gato')).rejects.toMatchObject({
      code: 'CONTENT_NOT_FOUND',
    })
    const semAuth = new GuardianCreationsService({
      clock: () => now,
      authority: undefined,
      creations: new InMemoryCreations([desenho()]),
      drops: new InMemoryDrops(),
    })
    await expect(semAuth.list(actor, PERFIL, 'pinta')).rejects.toMatchObject({
      code: 'PARENT_AUTHORITY_UNAVAILABLE',
    })
  })

  test('ferramenta fora das duas é recusada antes da guarda', async () => {
    const { guardian, requests } = service(true)
    await expect(guardian.list(actor, PERFIL, 'studio' as never)).rejects.toBeInstanceOf(Error)
    expect(requests).toEqual([])
  })
})

describe('trazer arquivo para a criança (manage_consents)', () => {
  const pedido = (id = ENVIO, tool: GuardianCreationTool = 'pinta') => ({
    id,
    key: guardianCreationDropKey(PERFIL, tool, id),
    fileName: tool === 'pinta' ? 'gato.pinta.json' : 'nave.zip',
    sizeBytes: 2048,
  })

  test('registra, lista e cancela com a permissão das chaves dos pais', async () => {
    const { guardian, requests, drops } = service(true)
    const criado = await guardian.createDrop(actor, PERFIL, 'pinta', pedido())
    expect(criado).toEqual({
      id: ENVIO,
      tool: 'pinta',
      fileName: 'gato.pinta.json',
      sizeBytes: 2048,
      createdAt: now.toISOString(),
    })
    expect(drops.rows[0]?.createdBy).toBe(actor.userId)
    await guardian.createDrop(actor, PERFIL, 'molda', pedido(ENVIO_2, 'molda'))
    const lista = await guardian.drops(actor, PERFIL, 'pinta')
    expect(lista.drops.map((drop) => drop.id)).toEqual([ENVIO])
    // Os dois pendentes contam no teto do perfil.
    expect(lista.remaining).toBe(GUARDIAN_CREATION_DROPS_PENDING_MAX - 2)
    await expect(guardian.cancelDrop(actor, PERFIL, 'molda', ENVIO)).rejects.toMatchObject({
      code: 'GUARDIAN_CREATION_DROP_NOT_FOUND',
    })
    expect(await guardian.cancelDrop(actor, PERFIL, 'pinta', ENVIO)).toEqual({
      id: ENVIO,
      canceled: true,
      key: guardianCreationDropKey(PERFIL, 'pinta', ENVIO),
    })
    await expect(guardian.cancelDrop(actor, PERFIL, 'pinta', ENVIO)).rejects.toMatchObject({
      code: 'GUARDIAN_CREATION_DROP_NOT_FOUND',
    })
    expect(new Set(requests.map((request) => request.permission))).toEqual(
      new Set(['manage_consents']),
    )
  })

  test('quem só acompanha (read_progress) não manda arquivo', async () => {
    const { guardian, drops } = service((permission) => permission === 'read_progress')
    await expect(guardian.createDrop(actor, PERFIL, 'pinta', pedido())).rejects.toMatchObject({
      code: 'CONTENT_NOT_FOUND',
    })
    expect(drops.rows).toEqual([])
  })

  test('chave de outro perfil, nome de outra ferramenta ou arquivo grande demais não registra', async () => {
    const { guardian, drops } = service(true)
    for (const ruim of [
      { ...pedido(), key: guardianCreationDropKey(OUTRO, 'pinta', ENVIO) },
      { ...pedido(), key: guardianCreationDropKey(PERFIL, 'molda', ENVIO) },
      { ...pedido(), fileName: 'foto.png' },
      { ...pedido(), sizeBytes: 33 * 1024 * 1024 },
      { ...pedido(), extra: true },
    ])
      await expect(guardian.createDrop(actor, PERFIL, 'pinta', ruim)).rejects.toMatchObject({
        code: 'GUARDIAN_CREATION_DROP_INVALID',
      })
    expect(drops.rows).toEqual([])
  })

  test('acima do teto de pendentes, recusa', async () => {
    const { guardian } = service(true)
    for (let n = 0; n < GUARDIAN_CREATION_DROPS_PENDING_MAX; n++) {
      const id = `${n.toString(16).padStart(8, '0')}-3d4a-4e5b-9c7d-1f2a3b4c5d6e`
      await guardian.createDrop(actor, PERFIL, 'pinta', pedido(id))
    }
    await expect(
      guardian.createDrop(actor, PERFIL, 'pinta', pedido('ffffffff-3d4a-4e5b-9c7d-1f2a3b4c5d6e')),
    ).rejects.toMatchObject({ code: 'GUARDIAN_CREATION_DROPS_FULL' })
  })

  test('a criança recebe os da ferramenta e confirma uma vez (a segunda sem chave)', async () => {
    const { guardian, drops } = service(true)
    await guardian.createDrop(actor, PERFIL, 'pinta', pedido())
    await guardian.createDrop(actor, PERFIL, 'molda', pedido(ENVIO_2, 'molda'))
    const crianca = new CreationDropsService({ drops })
    const contexto = { profileId: PERFIL } as unknown as LearningStorageContext
    const lista = await crianca.list(contexto, 'pinta')
    expect(lista).toEqual({
      tool: 'pinta',
      drops: [
        {
          id: ENVIO,
          tool: 'pinta',
          fileName: 'gato.pinta.json',
          sizeBytes: 2048,
          createdAt: now.toISOString(),
          key: guardianCreationDropKey(PERFIL, 'pinta', ENVIO),
        },
      ],
    })
    expect(await crianca.ack(contexto, ENVIO)).toEqual({
      id: ENVIO,
      imported: true,
      key: guardianCreationDropKey(PERFIL, 'pinta', ENVIO),
    })
    expect(await crianca.ack(contexto, ENVIO)).toEqual({ id: ENVIO, imported: true, key: null })
    expect((await crianca.list(contexto, 'pinta')).drops).toEqual([])
    // O irmão não confirma o envio desta criança.
    const irmao = { profileId: OUTRO } as unknown as LearningStorageContext
    await expect(crianca.ack(irmao, ENVIO_2)).rejects.toMatchObject({
      code: 'GUARDIAN_CREATION_DROP_NOT_FOUND',
    })
  })
})
