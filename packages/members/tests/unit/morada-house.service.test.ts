import { describe, expect, test } from 'bun:test'
import { ITEM_DA_APARENCIA } from '@sistemazero/arquipelago-contracts'
import {
  createMoradaHouse,
  MORADA_CATALOG,
  MORADA_PECAS_DAS_FUNCOES,
  MORADA_PRICES,
  MORADA_TROPHY_SHELF,
  type MoradaHouse,
  validateMoradaHouse,
} from '@sistemazero/core/morada'
import {
  MoradaConflictError,
  MoradaHouseService,
  MoradaInvalidError,
  moradaOwned,
} from '../../src/application/room/morada-house.service'
import type { CourseAudience } from '../../src/domain/course/course'
import type {
  MoradaHouseRecord,
  MoradaHouseRepository,
} from '../../src/domain/ports/morada-house-repository.port'
import type { RoomRepository } from '../../src/domain/ports/room-repository.port'
import { migrateLegacyRoom, PRESERVED_ROOM_TROPHIES } from '../../src/domain/room/morada-migration'
import { retiredRoomIds } from '../../src/infrastructure/persistence/drizzle/morada-swap'

class MemoryHouses implements MoradaHouseRepository {
  rows = new Map<string, MoradaHouseRecord>()
  async get(user: string, audience: CourseAudience) {
    return structuredClone(this.rows.get(`${user}:${audience}`) ?? null)
  }
  async compareAndSwap(
    user: string,
    _account: string,
    audience: CourseAudience,
    revision: number,
    house: MoradaHouse,
  ) {
    const key = `${user}:${audience}`
    if ((this.rows.get(key)?.revision ?? 0) !== revision) return null
    const value = { house: structuredClone(house), revision: revision + 1 }
    this.rows.set(key, value)
    return structuredClone(value)
  }
}
const room: RoomRepository = {
  getState: async () => null,
  listInventory: async () => [],
  upsertState: async () => {},
  addToInventory: async () => ({ added: true }),
}
const setup = (inventory: string[] = []) => {
  const repo = new MemoryHouses()
  return {
    repo,
    service: new MoradaHouseService(
      repo,
      { ...room, listInventory: async () => inventory },
      () => new Date('2026-11-14T12:00:00Z'),
    ),
  }
}

describe('casa canônica Members', () => {
  test('troféus antigos continuam na leitura, na escrita e no próximo acesso', async () => {
    const { repo, service } = setup()
    const house = createMoradaHouse()
    house.instances.push(
      {
        id: 'trofeu-antigo-1',
        pieceId: 'trophy/trofeu-console',
        position: [0, 0, 1],
        rotation: 0,
        roomId: 'quarto',
      },
      {
        id: 'trofeu-antigo-2',
        pieceId: 'trophy/trofeu-console',
        position: [1, 0, 1],
        rotation: 0,
        roomId: 'quarto',
      },
    )
    repo.rows.set('pessoa:kids', { house, revision: 7 })
    const read = await service.read('pessoa', 'kids')
    expect(read.house.instances.filter((i) => i.pieceId === 'trophy/trofeu-console')).toHaveLength(
      2,
    )
    const moved = read.house.instances.find((i) => i.id === 'trofeu-antigo-2')
    if (!moved) throw new Error('O troféu antigo precisa estar na casa lida.')
    moved.position = [-1, 0, 1]
    const saved = await service.save('pessoa', 'conta', 'kids', { ...read, scope: 'room' })
    expect(saved.revision).toBe(8)
    const reopened = await service.read('pessoa', 'kids')
    expect(
      reopened.house.instances.filter((i) => i.pieceId === 'trophy/trofeu-console'),
    ).toHaveLength(2)
    expect(reopened.house.instances.find((i) => i.id === moved.id)?.position).toEqual([-1, 0, 1])
    await expect(service.save('pessoa', 'conta', 'kids', read)).rejects.toBeInstanceOf(
      MoradaConflictError,
    )
    reopened.house.instances = reopened.house.instances.filter((i) => i.id !== moved.id)
    expect(
      (await service.save('pessoa', 'conta', 'kids', reopened)).house.instances.some(
        (i) => i.id === moved.id,
      ),
    ).toBe(false)
  })
  test('a API recusa nova cópia e troca de identidade sem apagar os troféus guardados', async () => {
    const { repo, service } = setup(['trofeu-console'])
    const house = createMoradaHouse()
    house.instances.push(
      {
        id: 'trofeu-1',
        pieceId: 'trophy/trofeu-console',
        position: [0, 0, 1],
        rotation: 0,
        roomId: 'quarto',
      },
      {
        id: 'trofeu-2',
        pieceId: 'trophy/trofeu-console',
        position: [1, 0, 1],
        rotation: 0,
        roomId: 'quarto',
      },
    )
    repo.rows.set('pessoa:kids', { house, revision: 3 })
    const read = await service.read('pessoa', 'kids')
    const added = structuredClone(read)
    added.house.instances.push({
      id: 'trofeu-3',
      pieceId: 'trophy/trofeu-console',
      position: [-1, 0, 1],
      rotation: 0,
      roomId: 'quarto',
    })
    await expect(service.save('pessoa', 'conta', 'kids', added)).rejects.toThrow(
      'Cada troféu entra uma vez',
    )
    const replaced = structuredClone(read)
    const second = replaced.house.instances.find((i) => i.id === 'trofeu-2')
    if (!second) throw new Error('O troféu antigo precisa estar na casa lida.')
    second.id = 'trofeu-novo'
    await expect(service.save('pessoa', 'conta', 'kids', replaced)).rejects.toThrow(
      'Cada troféu entra uma vez',
    )
    expect(repo.rows.get('pessoa:kids')).toEqual({ house, revision: 3 })
  })
  test('salvar em cliente sem marcador não apaga a importação idempotente do jogo', async () => {
    const { service } = setup()
    const initial = await service.read('pessoa', 'kids')
    initial.house.migrations = ['arquipelago-functions-v1']
    const saved = await service.save('pessoa', 'conta', 'kids', initial)
    delete saved.house.migrations
    const result = await service.save('pessoa', 'conta', 'kids', { ...saved, scope: 'house' })
    expect(result.house.migrations).toEqual(['arquipelago-functions-v1'])
  })
  test('leitura omite peça retirada, descendentes órfãos e pet retirado sem alterar a casa guardada', async () => {
    const { repo, service } = setup()
    const house = createMoradaHouse()
    const valid = house.instances.find((i) => i.id === 'cadeira-inicial')!
    house.instances = [
      valid,
      { ...valid, id: 'pai-retirado', pieceId: 'moveis/retirado' },
      { ...valid, id: 'filho', parentId: 'pai-retirado', slotId: 'nicho' },
    ]
    house.pet = 'pets/retirado'
    repo.rows.set('pessoa:kids', { house, revision: 7 })
    const read = await service.read('pessoa', 'kids')
    expect(read.revision).toBe(7)
    expect(read.house.instances.map((i) => i.id)).toEqual(['cadeira-inicial'])
    expect(read.house.pet).toBeNull()
    expect(repo.rows.get('pessoa:kids')?.house.instances).toHaveLength(3)
    await expect(
      service.save('pessoa', 'conta', 'kids', { house, revision: 7 }),
    ).rejects.toBeInstanceOf(MoradaInvalidError)
    const saved = await service.save('pessoa', 'conta', 'kids', read)
    expect(saved.revision).toBe(8)
    expect(saved.house.instances.map((i) => i.id)).toEqual(['cadeira-inicial'])
  })
  test('duas escritas da mesma revisão não se sobrescrevem', async () => {
    const { service } = setup()
    const first = await service.read('pessoa', 'kids')
    const attempts = await Promise.allSettled([
      service.save('pessoa', 'conta', 'kids', first),
      service.save('pessoa', 'conta', 'kids', first),
    ])
    expect(attempts.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
    const failure = attempts.find((r) => r.status === 'rejected')
    expect(failure?.status === 'rejected' && failure.reason).toBeInstanceOf(MoradaConflictError)
    expect((await service.read('pessoa', 'kids')).revision).toBe(1)
    expect((await service.read('pessoa', 'adult')).revision).toBe(0)
  })
  test('editor do quarto conserva quintal, outro cômodo e origem', async () => {
    const { service } = setup()
    const initial = await service.read('pessoa', 'kids')
    initial.house.rooms.push({ id: 'sala', label: 'Sala', origin: [8, 0, 0], size: [4, 4] })
    initial.house.instances.push({
      id: 'cadeira-sala',
      pieceId: 'moveis/cadeiras/cadeira_escritorio_rosa_pacote',
      roomId: 'sala',
      position: [0, 0, 0],
      rotation: 0,
    })
    const saved = await service.save('pessoa', 'conta', 'kids', initial)
    const edit = structuredClone(saved)
    edit.house.rooms = [{ ...edit.house.rooms[0]!, origin: [10, 0, 10] }]
    edit.house.instances = edit.house.instances.filter(
      (i) => i.roomId === 'quarto' && i.id !== 'cadeira-inicial',
    )
    edit.house.lot.size = [500, 500]
    const result = await service.save('pessoa', 'conta', 'kids', { ...edit, scope: 'room' })
    expect(result.house.rooms.find((r) => r.id === 'sala')).toEqual(saved.house.rooms[1])
    expect(result.house.rooms[0]!.origin).toEqual([0, 0, 0])
    expect(result.house.instances.find((i) => i.id === 'cadeira-sala')).toEqual(
      saved.house.instances.at(-1),
    )
    expect(result.house.lot.size).toEqual([30, 30])
  })
  test('troféu exige conquista e cliente antigo não salva após migração', async () => {
    const { service } = setup()
    const initial = await service.read('pessoa', 'kids')
    initial.house.instances.push({
      id: 'premio-inventado',
      pieceId: 'trophy/trofeu-chama',
      position: [0, 0, 0],
      rotation: 0,
      roomId: 'quarto',
    })
    await expect(service.save('pessoa', 'conta', 'kids', initial)).rejects.toBeInstanceOf(
      MoradaInvalidError,
    )
    initial.house.instances.pop()
    await service.save('pessoa', 'conta', 'kids', initial)
    await expect(service.assertLegacyWritable('pessoa', 'kids')).rejects.toMatchObject({
      code: 'MORADA_CLIENT_OUTDATED',
    })
  })
  test('vários objetos no mesmo tampo gravam, sem encostar (01/12/2026)', async () => {
    const { service } = setup([
      'moveis/mesas/escrivaninha_gaveteiro_azul',
      'moveis/plantas/planta_mini_cacto_flor',
    ])
    const initial = await service.read('pessoa', 'kids')
    const desk = {
      id: 'mesa',
      pieceId: 'moveis/mesas/escrivaninha_gaveteiro_azul',
      roomId: 'quarto',
      position: [-2, 0, -2] as [number, number, number],
      rotation: 0,
    }
    const on = (id: string, x: number) => ({
      id,
      pieceId: 'moveis/plantas/planta_mini_cacto_flor',
      roomId: 'quarto',
      parentId: 'mesa',
      slotId: 'slot_tampo',
      position: [x, 0, 0] as [number, number, number],
      rotation: 0,
    })
    initial.house.instances.push(desk, on('vaso-1', -0.3), on('vaso-2', 0.3))
    const saved = await service.save('pessoa', 'conta', 'kids', initial)
    expect(saved.house.instances.filter((i) => i.parentId === 'mesa')).toHaveLength(2)
    saved.house.instances.push(on('vaso-3', 0.31))
    await expect(service.save('pessoa', 'conta', 'kids', saved)).rejects.toThrow(/encosta/)
  })
  test('troféu entra uma vez na casa toda, também vindo de outro cômodo (01/12/2026)', async () => {
    const { service } = setup(['trofeu-chama'])
    const initial = await service.read('pessoa', 'kids')
    // A casa nova já pode vir com o troféu conquistado: começa sem ele.
    initial.house.instances = initial.house.instances.filter(
      (i) => i.pieceId !== 'trophy/trofeu-chama',
    )
    initial.house.rooms.push({ id: 'sala', label: 'Sala', origin: [8, 0, 0], size: [4, 4] })
    const trophy = (id: string, roomId: string, x: number) => ({
      id,
      pieceId: 'trophy/trofeu-chama',
      roomId,
      position: [x, 0, 1] as [number, number, number],
      rotation: 0,
    })
    const twice = structuredClone(initial)
    twice.house.instances.push(trophy('t-1', 'quarto', 1), trophy('t-2', 'quarto', 2))
    await expect(service.save('pessoa', 'conta', 'kids', twice)).rejects.toThrow(
      /Cada troféu entra uma vez/,
    )
    initial.house.instances.push(trophy('t-sala', 'sala', 0))
    const saved = await service.save('pessoa', 'conta', 'kids', { ...initial, scope: 'house' })
    const edit = structuredClone(saved)
    edit.house.instances.push(trophy('t-quarto', 'quarto', 1))
    await expect(
      service.save('pessoa', 'conta', 'kids', { ...edit, scope: 'room' }),
    ).rejects.toThrow(/Cada troféu entra uma vez/)
  })
  test('a leitura mantém os troféus guardados sem mudar a revisão', async () => {
    const { repo, service } = setup(['trofeu-chama'])
    const house = createMoradaHouse()
    for (const [id, x] of [
      ['t-1', 1],
      ['t-2', 2],
    ] as const)
      house.instances.push({
        id,
        pieceId: 'trophy/trofeu-chama',
        roomId: 'quarto',
        position: [x, 0, 1],
        rotation: 0,
      })
    repo.rows.set('pessoa:kids', { house, revision: 7 })
    const read = await service.read('pessoa', 'kids')
    expect(read.revision).toBe(7)
    expect(read.house.instances.filter((i) => i.pieceId === 'trophy/trofeu-chama')).toHaveLength(2)
    expect(repo.rows.get('pessoa:kids')?.house.instances).toHaveLength(house.instances.length)
  })
  test('preserva oito conquistas e espécie, sem pássaro', () => {
    for (const [legacy, species] of [
      ['pet-gato', 'cat'],
      ['pet-cachorro', 'dog'],
    ] as const) {
      const house = migrateLegacyRoom({ theme: 'aconchego', placedItems: [], pet: legacy }, [
        ...PRESERVED_ROOM_TROPHIES,
        legacy,
      ])
      expect(house.instances.filter((i) => i.pieceId.startsWith('trophy/'))).toHaveLength(8)
      expect(validateMoradaHouse(house)).toEqual([])
      expect(house.instances.find((i) => i.pieceId === 'trophy/trofeu-diploma')?.position[1]).toBe(
        1.5,
      )
      expect(house.pet && MORADA_CATALOG.pieces[house.pet]?.species).toBe(species)
    }
    expect(
      migrateLegacyRoom({ theme: 'aconchego', placedItems: [], pet: 'pet-passaro' }, [
        'pet-passaro',
      ]).pet,
    ).toBeNull()
    const colored = migrateLegacyRoom(
      {
        theme: 'aconchego',
        placedItems: [],
        pet: null,
        lighting: 'neon-ciano',
        wallColors: { left: '#123456', right: '#abcdef' },
      },
      [],
    )
    expect(colored.rooms[0]?.lighting).toBe('neon-ciano')
    expect(
      colored.instances.find((i) => i.id === 'parede-esq-longa')?.materials?.face_a?.color,
    ).toBe('#123456')
  })
  test('mapeamento legado ausente no catálogo é omitido sem impedir a migração', () => {
    const catalog = {
      ...MORADA_CATALOG,
      pieces: Object.fromEntries(
        Object.entries(MORADA_CATALOG.pieces).filter(
          ([id, piece]) =>
            id !== 'construcao/chao_4m' &&
            id !== 'trophy/trofeu-diploma' &&
            piece.species !== 'cat',
        ),
      ),
    }
    const house = migrateLegacyRoom(
      { theme: 'aconchego', placedItems: [], pet: 'pet-gato' },
      ['pet-gato', 'trofeu-diploma', 'trofeu-chama'],
      catalog,
    )
    expect(house.pet).toBeNull()
    expect(house.instances.some((i) => i.id === 'cadeira-inicial')).toBe(true)
    expect(house.instances.some((i) => i.pieceId === 'trophy/trofeu-chama')).toBe(true)
    expect(house.instances.some((i) => i.pieceId === 'trophy/trofeu-diploma')).toBe(false)
    expect(validateMoradaHouse(house, catalog)).toEqual([])
  })
  test('peça paga só entra comprada; a que já estava na casa continua dela', async () => {
    // Uma peça paga pequena, de chão (cabe no meio do quarto).
    const paga = Object.keys(MORADA_PRICES).find((id) => {
      const p = MORADA_CATALOG.pieces[id]
      return (
        MORADA_PRICES[id]?.tier === 'coins' &&
        p?.mount === 'floor' &&
        p.size[0] < 0.8 &&
        p.size[2] < 0.8
      )
    })
    if (!paga) throw new Error('sem peça paga')
    const sofa = (id: string) => ({
      id,
      pieceId: paga,
      position: [1, 0, 1] as [number, number, number],
      rotation: 0,
      roomId: 'quarto',
    })
    // Sem comprar: recusa.
    const { repo, service } = setup()
    const initial = await service.read('pessoa', 'kids')
    expect(initial.owned).not.toContain(paga)
    initial.house.instances.push(sofa('sofa-novo'))
    await expect(service.save('pessoa', 'conta', 'kids', initial)).rejects.toThrow(
      /ainda não comprada/,
    )
    // Comprada (no inventário): entra.
    const comprada = setup([paga])
    const lida = await comprada.service.read('pessoa', 'kids')
    expect(lida.owned).toContain(paga)
    lida.house.instances.push(sofa('sofa-comprado'))
    await comprada.service.save('pessoa', 'conta', 'kids', lida)
    // Casa convertida (ou posta antes de haver preço) com a peça: continua dela, e ela pode tirar
    // e pôr de novo no mesmo salvamento.
    const antiga = createMoradaHouse()
    antiga.instances.push(sofa('sofa-antigo'))
    repo.rows.set('pessoa:kids', { house: antiga, revision: 3 })
    const relida = await service.read('pessoa', 'kids')
    expect(relida.owned).toContain(paga)
    relida.house.instances = relida.house.instances.filter((i) => i.id !== 'sofa-antigo')
    relida.house.instances.push(sofa('sofa-de-volta'))
    expect((await service.save('pessoa', 'conta', 'kids', relida)).revision).toBe(4)
  })
  test('a estante de troféus vem com a estante-trofeus do primeiro troféu', async () => {
    const sem = await setup().service.read('pessoa', 'kids')
    expect(sem.owned).not.toContain(MORADA_TROPHY_SHELF)
    const com = await setup(['trofeu-chama', 'estante-trofeus']).service.read('pessoa', 'kids')
    expect(com.owned).toEqual(expect.arrayContaining(['trophy/trofeu-chama', MORADA_TROPHY_SHELF]))
    const { service } = setup(['trofeu-chama', 'estante-trofeus'])
    const casa = await service.read('pessoa', 'kids')
    casa.house.instances.push({
      id: 'estante',
      pieceId: MORADA_TROPHY_SHELF,
      position: [-2, 0, -2],
      rotation: 0,
      roomId: 'quarto',
    })
    await service.save('pessoa', 'conta', 'kids', casa)
    const semEstante = setup(['trofeu-chama'])
    const outra = await semEstante.service.read('pessoa', 'kids')
    outra.house.instances.push({
      id: 'estante',
      pieceId: MORADA_TROPHY_SHELF,
      position: [-2, 0, -2],
      rotation: 0,
      roomId: 'quarto',
    })
    await expect(semEstante.service.save('pessoa', 'conta', 'kids', outra)).rejects.toThrow(
      /Troféu ainda não conquistado/,
    )
  })
  test('behavior falso não libera peça paga nem vira posse; a função de verdade passa', async () => {
    const pequena = (id: string) => {
      const p = MORADA_CATALOG.pieces[id]
      return p?.mount === 'floor' && p.size[0] < 0.8 && p.size[2] < 0.8
    }
    const paga = Object.keys(MORADA_PRICES).find(
      (id) =>
        MORADA_PRICES[id]?.tier === 'coins' &&
        pequena(id) &&
        !Object.values(MORADA_PECAS_DAS_FUNCOES).some((l) => l.includes(id)),
    )
    if (!paga) throw new Error('sem peça paga pequena')
    const { service } = setup()
    const casa = await service.read('pessoa', 'kids')
    casa.house.instances.push({
      id: 'trapaca',
      pieceId: paga,
      behavior: 'objeto:geladeira',
      position: [1, 0, 1],
      rotation: 0,
      roomId: 'quarto',
    })
    await expect(service.save('pessoa', 'conta', 'kids', casa)).rejects.toThrow(
      /ainda não comprada/,
    )
    // A função de verdade (a geladeira com o behavior dela) passa e não vira posse da peça.
    const funcao = {
      pieceId: MORADA_PECAS_DAS_FUNCOES.geladeira![0]!,
      behavior: 'objeto:geladeira',
    }
    const house = createMoradaHouse()
    house.instances.push({ ...house.instances[0]!, id: 'geladeira', ...funcao })
    expect(moradaOwned([], house)).not.toContain(funcao.pieceId)
  })
  test('peça só do adulto não entra no Kids; no adulto, comprada, entra', async () => {
    const id = 'moveis/livros/livro_cassino_pacote'
    const livro = {
      id: 'livro',
      pieceId: id,
      position: [1, 0, 1] as [number, number, number],
      rotation: 0,
      roomId: 'quarto',
    }
    // No Kids sem tê-la (o inventário é por público: não há como comprar lá).
    const kids = setup([])
    const k = await kids.service.read('pessoa', 'kids')
    k.house.instances.push(livro)
    await expect(kids.service.save('pessoa', 'conta', 'kids', k)).rejects.toThrow(
      /não está disponível/,
    )
    const adulto = setup([id])
    const a = await adulto.service.read('pessoa', 'adult')
    a.house.instances.push(livro)
    expect((await adulto.service.save('pessoa', 'conta', 'adult', a)).revision).toBe(1)
  })
  test('a peça paga que só era dela por estar na casa vira posse ao sair (desfazer não a perde)', async () => {
    const paga = Object.keys(MORADA_PRICES).find((id) => {
      const p = MORADA_CATALOG.pieces[id]
      return (
        MORADA_PRICES[id]?.tier === 'coins' &&
        p?.mount === 'floor' &&
        p.size[0] < 0.8 &&
        p.size[2] < 0.8
      )
    })
    if (!paga) throw new Error('sem peça paga')
    const inventario: string[] = []
    const repo = new MemoryHouses()
    const service = new MoradaHouseService(
      repo,
      {
        ...room,
        listInventory: async () => [...inventario],
        addToInventory: async (_u, _a, id) => {
          const added = !inventario.includes(id)
          if (added) inventario.push(id)
          return { added }
        },
      },
      () => new Date('2026-11-14T12:00:00Z'),
    )
    const antiga = createMoradaHouse()
    antiga.instances.push({
      id: 'antiga',
      pieceId: paga,
      position: [1, 0, 1],
      rotation: 0,
      roomId: antiga.roomId,
    })
    repo.rows.set('pessoa:kids', { house: antiga, revision: 2 })
    const lida = await service.read('pessoa', 'kids')
    expect(lida.owned).toContain(paga)
    lida.house.instances = lida.house.instances.filter((i) => i.id !== 'antiga')
    const salva = await service.save('pessoa', 'conta', 'kids', lida)
    // Saiu da casa: entrou no inventário, então continua dela e o desfazer volta sem recusa.
    expect(inventario).toEqual([paga])
    expect(salva.owned).toContain(paga)
    const volta = { house: antiga, revision: salva.revision }
    expect((await service.save('pessoa', 'conta', 'kids', volta)).revision).toBe(salva.revision + 1)
  })
  test('função do jogo: uma por casa; o quarto não cria função nova (Duplicar)', async () => {
    const geladeira = MORADA_PECAS_DAS_FUNCOES.geladeira![0]!
    const { repo, service } = setup()
    const base = createMoradaHouse()
    base.instances.push({
      id: 'geladeira',
      pieceId: geladeira,
      behavior: 'objeto:geladeira',
      position: [1, 0, 1],
      rotation: 0,
      roomId: base.roomId,
    })
    repo.rows.set('pessoa:kids', { house: base, revision: 1 })
    // Copiar a geladeira com a função: recusado (duas no mesmo lugar).
    const dupla = structuredClone(base)
    dupla.instances.push({ ...dupla.instances.at(-1)!, id: 'copia', position: [-1, 0, 1] })
    await expect(
      service.save('pessoa', 'conta', 'kids', { house: dupla, revision: 1, scope: 'room' }),
    ).rejects.toThrow(/só pode estar em um lugar/)
    // Função que a casa guardada não tem, pelo quarto: recusada; pelo jogo, passa.
    const nova = structuredClone(base)
    nova.instances.push({
      id: 'forno',
      pieceId: MORADA_PECAS_DAS_FUNCOES.forno![0]!,
      behavior: 'objeto:forno',
      position: [-1, 0, 1],
      rotation: 0,
      roomId: base.roomId,
    })
    await expect(
      service.save('pessoa', 'conta', 'kids', { house: nova, revision: 1, scope: 'room' }),
    ).rejects.toThrow(/chega pelo jogo/)

    const peloJogo = await service.save('pessoa', 'conta', 'kids', { house: nova, revision: 1 })
    expect(peloJogo.revision).toBe(2)
  })
  test('moradaOwned: troféus, estante, compradas e as da casa; nunca as grátis', () => {
    const house = createMoradaHouse()
    const owned = moradaOwned(
      [
        'trofeu-foguete',
        'trofeu-trilha',
        'trofeu-foi-alem',
        'estante-trofeus',
        'sofa',
        'nao-existe',
      ],
      house,
    )
    // Os troféus das trilhas por faixa (G2) também viram a peça Morada `trophy/<id>`.
    expect(owned).toEqual(
      expect.arrayContaining([
        'trophy/trofeu-foguete',
        'trophy/trofeu-trilha',
        'trophy/trofeu-foi-alem',
        MORADA_TROPHY_SHELF,
      ]),
    )
    expect(owned).not.toContain('sofa')
    for (const i of house.instances) expect(owned).not.toContain(i.pieceId)
  })
  test('não retira direitos da Galeria nem troféus e não aceita documento corrompido', async () => {
    const ids = retiredRoomIds()
    expect(Object.values(ITEM_DA_APARENCIA).some((id) => ids.includes(id))).toBe(false)
    expect(PRESERVED_ROOM_TROPHIES.some((id) => ids.includes(id))).toBe(false)
    expect(ids).toContain('pet-passaro')
    const { repo, service } = setup()
    const house = createMoradaHouse()
    house.roomId = 'comodo-inexistente'
    repo.rows.set('pessoa:kids', { house, revision: 1 })
    await expect(service.read('pessoa', 'kids')).rejects.toBeInstanceOf(MoradaInvalidError)
  })
})
