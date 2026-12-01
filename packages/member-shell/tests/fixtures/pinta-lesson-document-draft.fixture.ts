import { expect, test } from 'bun:test'
import {
  pintaLessonDocumentFingerprint,
  readPintaLessonDocument,
  writePintaLessonDocument,
} from '@sistemazero/pinta/assets/lesson'
import { createPixelSpriteAsset } from '../../../pinta/src/core/project'
import { createWorkshopPintaPersistence } from '../../../pinta/src/state/workshopPersistence'
import { automapFixture } from '../../../pinta/src/testing/automapFixture'
import { setIdbWriteGuard } from '../../../pinta/src/testing/idbMock'
import { prepareMapRegions } from '../../../pinta/src/tiles/regionMap'
import {
  migrateHistoricalPintaRecovery,
  preparePintaDocumentDraft,
  resolvePintaDocumentConflict,
  swapPintaDocumentRecovery,
} from '../../src/components/pinta/lesson-pinta-document'
import {
  type LessonDraftChannel,
  type LessonDraftMark,
  LessonDraftOutdatedError,
  type LessonDraftRemote,
} from '../../src/lib/lesson-draft-cloud'

async function document(at = 100) {
  const { map, sheet, book } = await automapFixture()
  const prepared = prepareMapRegions(map)
  if (!prepared.ok) throw Error(prepared.reason)
  const root = { ...prepared.map, schema: 9 as const, automapping: book, updatedAt: at }
  const dependency = { ...sheet, updatedAt: at + 1 }
  const file = await writePintaLessonDocument(root, [dependency])
  if (!file.ok) throw Error(file.reason)
  const fingerprint = await pintaLessonDocumentFingerprint(file.document)
  return { root, dependency, json: file.json, fingerprint, assets: [dependency, root] }
}
function storage() {
  const store = createWorkshopPintaPersistence({
    namespace: 'lesson-document-host-' + crypto.randomUUID(),
    lessonDocument: true,
  })
  if (!store.lessonDocument) throw Error('Missing lesson port')
  return { store, port: store.lessonDocument }
}
function channel(remote: LessonDraftRemote | null, initialMark: LessonDraftMark | null = null) {
  let mark = initialMark
  const value: LessonDraftChannel = {
    supported: true,
    mark: () => mark,
    setMark: (_id, next) => {
      mark = next
    },
    peek: async () => remote,
    enqueue: () => {},
    flush: async () => {},
    confirm: async () => {},
    getState: () => ({ status: 'idle', message: null }),
    subscribe: () => () => {},
  }
  return value
}
function remote(
  value: Awaited<ReturnType<typeof document>>,
  load = async (): Promise<unknown> => value.json,
): LessonDraftRemote {
  return {
    revision: 4,
    formatVersion: 8,
    pintaLessonStorage: 'pinta-lesson-sealed-v1',
    syncedAt: 2000,
    fingerprint: value.fingerprint,
    serverNow: Date.now(),
    load,
  }
}
function deps(f: ReturnType<typeof storage>, c: LessonDraftChannel) {
  return {
    ...f,
    channel: c,
    blockId: crypto.randomUUID(),
    submission: null,
    readSubmission: async () => null,
  }
}
async function value(json: string | null | undefined) {
  if (!json) return null
  const result = await readPintaLessonDocument(json)
  if (!result.ok) throw Error(result.reason)
  return result
}
async function active(f: ReturnType<typeof storage>) {
  const current = await f.port.capture()
  if (!current) throw Error('No root')
  return current
}

test('a conta abre o documento inteiro num banco vazio e reconhece a revisão somente após guardar', async () => {
  const file = await document(),
    f = storage(),
    c = channel(remote(file))
  const result = await preparePintaDocumentDraft(deps(f, c))
  expect((await value(result.document))?.root).toEqual(file.root)
  expect(structuredClone((await active(f)).assets)).toEqual([file.dependency, file.root])
  expect(c.mark('')).toEqual({ revision: 4, updatedAt: 101 })
  expect(result.fromCloud).toBe(true)
  expect(result.upload).toBe(false)
})

test('raiz explícita vence peça com relógio maior; a conta anterior fica inteira na recuperação', async () => {
  const local = await document(4000),
    cloud = await document(100),
    f = storage()
  await f.port.seed({ rootId: local.root.id, assets: local.assets })
  const result = await preparePintaDocumentDraft(deps(f, channel(remote(cloud))))
  expect(result.rootId).toBe(local.root.id)
  expect((await value(result.document))?.root.id).toBe(local.root.id)
  expect((await value((await f.port.captureRecovery())?.json))?.assets).toEqual(cloud.assets)
  expect(result.upload).toBe(true)
})

test('continuar a conta e trocar a recuperação não usa segundo banco nem perde dependências', async () => {
  const local = await document(100),
    cloud = await document(300),
    f = storage()
  await f.port.seed({ rootId: local.root.id, assets: local.assets })
  const result = await preparePintaDocumentDraft(
    deps(f, channel(remote(cloud), { revision: 1, updatedAt: 101 })),
  )
  expect(result.rootId).toBe(cloud.root.id)
  expect((await f.port.captureRecovery())?.root).toEqual(local.root)
  const swapped = await swapPintaDocumentRecovery({
    store: f.store,
    rootId: cloud.root.id,
    save: async () => true,
  })
  expect(swapped?.rootId).toBe(local.root.id)
  expect(structuredClone((await active(f)).assets)).toEqual(local.assets)
  expect((await f.port.captureRecovery())?.assets).toEqual(cloud.assets)
})

test('histórico com duas raízes não é escolhido por data; identidade conhecida permite migração', async () => {
  const f = storage(),
    a = createPixelSpriteAsset({ name: 'antigo', frameSize: 16 }),
    b = createPixelSpriteAsset({ name: 'mais recente', frameSize: 16 })
  b.updatedAt = a.updatedAt + 1000
  await f.store.persistAssets([a, b])
  await expect(preparePintaDocumentDraft(deps(f, channel(null)))).rejects.toThrow('mais de um')
  expect(await f.port.capture()).toBeNull()
  const result = await preparePintaDocumentDraft({
    ...deps(f, channel(null)),
    historicalRootId: a.id,
  })
  expect(result.rootId).toBe(a.id)
  expect(await f.store.loadAssetById(b.id)).not.toBeNull()
})

test('formato ou protocolo futuro conserva local e recuperação sem baixar nem marcar a conta', async () => {
  const file = await document(),
    cloud = await document(),
    f = storage()
  const base = await f.port.seed({ rootId: file.root.id, assets: file.assets })
  await f.port.rememberRecovery(cloud.json, base.basis)
  let downloads = 0
  for (const changed of [{ formatVersion: 9 }, { pintaLessonStorage: 'future' }]) {
    const r = {
        ...remote(cloud, async () => {
          downloads++
          return cloud.json
        }),
        ...changed,
      },
      c = channel(r)
    const result = await preparePintaDocumentDraft(deps(f, c))
    expect(result.outdated).toBe(true)
    expect(result.upload).toBe(false)
    expect(c.mark('')).toBeNull()
  }
  expect(downloads).toBe(0)
  expect(structuredClone((await active(f)).root)).toEqual(file.root)
  expect((await f.port.captureRecovery())?.root).toEqual(cloud.root)
})

test('save=false mantém edição montada, disco, recuperação e marca antes de baixar o conflito', async () => {
  const file = await document(),
    cloud = await document(),
    f = storage()
  await f.port.seed({ rootId: file.root.id, assets: file.assets })
  let downloads = 0
  const r = remote(cloud, async () => {
      downloads++
      return cloud.json
    }),
    c = channel(r)
  const d = { ...deps(f, c), rootId: file.root.id, save: async () => false }
  await expect(resolvePintaDocumentConflict(d, r, true)).rejects.toThrow('continua na tela')
  await expect(swapPintaDocumentRecovery(d)).rejects.toThrow('continua na tela')
  expect(downloads).toBe(0)
  expect(structuredClone((await active(f)).root)).toEqual(file.root)
  expect(await f.port.captureRecovery()).toBeNull()
  expect(c.mark('')).toBeNull()
})

test('edição de outra aba durante o download recusa CAS sem marcar nem substituir a nova edição', async () => {
  const file = await document(),
    cloud = await document(),
    f = storage()
  await f.port.seed({ rootId: file.root.id, assets: file.assets })
  const edited = { ...file.root, name: 'edição da outra aba' }
  const r = remote(cloud, async () => {
      const base = await active(f)
      await f.port.replace({ rootId: edited.id, assets: [file.dependency, edited] }, base.basis)
      return cloud.json
    }),
    c = channel(r)
  await expect(
    resolvePintaDocumentConflict(
      { ...deps(f, c), rootId: file.root.id, save: async () => true },
      r,
      true,
    ),
  ).rejects.toThrow('outra janela')
  expect((await active(f)).root.name).toBe(edited.name)
  expect(c.mark('')).toBeNull()
  expect(await f.port.captureRecovery()).toBeNull()
})

test('falha de disco na adoção conserva a versão atual sem reconhecer salvamento na conta', async () => {
  const file = await document(),
    cloud = await document(),
    f = storage()
  await f.port.seed({ rootId: file.root.id, assets: file.assets })
  const c = channel(remote(cloud))
  try {
    setIdbWriteGuard(() => {
      throw Error('quota')
    })
    await expect(preparePintaDocumentDraft(deps(f, c))).rejects.toThrow()
  } finally {
    setIdbWriteGuard(null)
  }
  expect(structuredClone((await active(f)).root)).toEqual(file.root)
  expect(c.mark('')).toBeNull()
  expect(await f.port.captureRecovery()).toBeNull()
})

test('recusa de versão futura no peek não vira falta de rede e não libera upload', async () => {
  const f = storage(),
    c = {
      ...channel(null),
      peek: async () => {
        throw new LessonDraftOutdatedError()
      },
    }
  await expect(preparePintaDocumentDraft(deps(f, c))).rejects.toBeInstanceOf(
    LessonDraftOutdatedError,
  )
  expect(await f.port.capture()).toBeNull()
})

test.each([
  false,
  true,
])('outra versão escolhida durante o download não é sobrescrita pelo conflito (primeiro contato: %s)', async (firstContact) => {
  const file = await document(),
    cloud = await document(),
    other = await document(),
    f = storage()
  const base = await f.port.seed({ rootId: file.root.id, assets: file.assets })
  const r = remote(cloud, async () => {
    await f.port.rememberRecovery(other.json, base.basis)
    return cloud.json
  })
  await expect(
    resolvePintaDocumentConflict(
      { ...deps(f, channel(r)), rootId: file.root.id, save: async () => true },
      r,
      firstContact,
    ),
  ).rejects.toThrow('outra janela')
  expect(structuredClone((await active(f)).root)).toEqual(file.root)
  expect((await f.port.captureRecovery())?.root).toEqual(other.root)
})

test('backup histórico migra uma vez por leitura e o caminho novo não escreve no banco antigo', async () => {
  const file = await document(),
    f = storage(),
    old = storage()
  await f.port.seed({ rootId: file.root.id, assets: file.assets })
  const asset = createPixelSpriteAsset({ name: 'outra', frameSize: 16 })
  await old.store.persistAsset(asset)
  expect(await migrateHistoricalPintaRecovery({ store: f.store }, old.store)).toBe(true)
  expect((await f.port.captureRecovery())?.root).toEqual(structuredClone(asset))
  const before = structuredClone(await old.store.listAllAssets())
  expect(await migrateHistoricalPintaRecovery({ store: f.store }, old.store)).toBe(false)
  expect(structuredClone(await old.store.listAllAssets())).toEqual(before)
  expect(structuredClone((await active(f)).root)).toEqual(file.root)
})

test('migração não apaga outra versão confirmada durante a leitura do banco histórico', async () => {
  const file = await document(),
    other = await document(),
    f = storage()
  const base = await f.port.seed({ rootId: file.root.id, assets: file.assets })
  const source = {
    listAllAssets: async () => {
      await f.port.rememberRecovery(other.json, base.basis)
      return [createPixelSpriteAsset({ name: 'histórico', frameSize: 16 })]
    },
  }
  await expect(migrateHistoricalPintaRecovery({ store: f.store }, source)).rejects.toThrow(
    'outra janela',
  )
  expect((await f.port.captureRecovery())?.root).toEqual(other.root)
})

test('recuperação histórica ambígua mantém seus desenhos e não escolhe o relógio maior', async () => {
  const file = await document(),
    f = storage(),
    old = storage()
  await f.port.seed({ rootId: file.root.id, assets: file.assets })
  const a = createPixelSpriteAsset({ name: 'um', frameSize: 16 }),
    b = createPixelSpriteAsset({ name: 'dois', frameSize: 16 })
  b.updatedAt = a.updatedAt + 1000
  await old.store.persistAssets([a, b])
  const before = structuredClone(await old.store.listAllAssets())
  await expect(migrateHistoricalPintaRecovery({ store: f.store }, old.store)).rejects.toThrow(
    'mais de um',
  )
  expect(structuredClone(await old.store.listAllAssets())).toEqual(before)
  expect(await f.port.captureRecovery()).toBeNull()
})

test('sem rede o local abre sem buscar entrega nem marcar a conta', async () => {
  const file = await document(),
    f = storage()
  await f.port.seed({ rootId: file.root.id, assets: file.assets })
  const c = {
    ...channel(null),
    peek: async () => {
      throw Error('offline')
    },
  }
  const result = await preparePintaDocumentDraft({
    ...deps(f, c),
    submission: { at: 9000, fingerprint: 'v2:' + 'a'.repeat(64) },
    readSubmission: async () => {
      throw Error('A leitura extra não deveria acontecer')
    },
  })
  expect((await value(result.document))?.root).toEqual(file.root)
  expect(result.upload).toBe(false)
  expect(c.mark('')).toBeNull()
})

test('cancelamento de uma abertura não vira banco vazio nem reconhecimento da conta', async () => {
  const f = storage(),
    controller = new AbortController(),
    file = await document()
  const c = {
    ...channel(remote(file)),
    peek: async () => {
      controller.abort()
      return remote(file)
    },
  }
  await expect(
    preparePintaDocumentDraft({ ...deps(f, c), signal: controller.signal }),
  ).rejects.toThrow()
  expect(await f.port.capture()).toBeNull()
  expect(c.mark('')).toBeNull()
})
