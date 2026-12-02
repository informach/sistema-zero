import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, spyOn, test } from 'bun:test'
import {
  createStudioRuntimeRelease,
  type StudioRuntimeRelease,
} from '@sistemazero/core/studio/runtime-catalog'
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import { multiplayerConfiguration } from '../core/multiplayerProject'
import { createEmptyProject, type Project } from '../core/project'
import { findExtension } from '../official-extensions'
import { gameStorageKey } from '../state/gameStorage'
import { readAllKeys, readValues, writeInOneTransaction } from '../state/idbTransaction'
import { persistProject } from '../state/persistence'
import { beginProjectOpening } from '../state/projectOpening'
import { projectThumbKey } from '../state/projectStorageKeys'
import { projectStorageEntries } from '../state/projectStorageRecords'
import {
  captureProjectStorageScope,
  privateRegionalProjectScope,
  setProjectStorageNamespace,
} from '../state/projectStorageRuntime'
import { createProjectStore, loadSanitizedProjectById } from '../state/projectStore'
import { detachedHead } from '../state/retainedProjectEditor'
import { prepareRetainedParts } from '../state/retainedProjectParts'
import { commitRetainedProject } from '../state/retainedProjectStore'
import { listLocalProjectBackups, restoreLocalProjectBackup } from './localBackups'
import { convertStoredProjectForMultiplayer, migrateProjectForMultiplayer } from './multiplayer'

/** MP-31, parte local: o formato 3 para guardar o Multiplayer, com cópia do original. */
const GAME = findExtension('game-2d')!.manifest.version
let release: StudioRuntimeRelease
let withoutMultiplayer: StudioRuntimeRelease
const originals = ['indexedDB', 'IDBKeyRange'].map(
  (name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const,
)
const previousNamespace = captureProjectStorageScope().namespace

async function javascriptRelease(extensions: { id: string; versions: string[] }[]) {
  return createStudioRuntimeRelease({
    manifestVersion: 1,
    profileId: 'javascript-web',
    releaseId: 'javascript-mp31',
    programmingLanguage: 'javascript',
    kinds: ['classic', 'pro'],
    modes: ['blocks', 'bridge', 'code'],
    capabilities: ['edit', 'execute', 'export-source'],
    extensions,
    sourceTargets: ['browser'],
    requiredBrowserFeatures: [],
    artifacts: [{ path: 'runtime/preview.js', sha256: 'a'.repeat(64) }],
  })
}

beforeAll(async () => {
  release = await javascriptRelease([
    { id: 'game-2d', versions: [GAME] },
    { id: 'multiplayer', versions: ['1.0.0'] },
  ])
  withoutMultiplayer = await javascriptRelease([{ id: 'game-2d', versions: [GAME] }])
})
beforeEach(() => {
  Object.defineProperty(globalThis, 'indexedDB', { value: new IDBFactory(), configurable: true })
  Object.defineProperty(globalThis, 'IDBKeyRange', { value: IDBKeyRange, configurable: true })
  setProjectStorageNamespace(`mp31-migracao-${crypto.randomUUID()}`)
})
afterEach(() => setProjectStorageNamespace(previousNamespace))
afterAll(() => {
  for (const [name, descriptor] of originals)
    if (descriptor) Object.defineProperty(globalThis, name, descriptor)
    else Reflect.deleteProperty(globalThis, name)
})

/** Um jogo de hoje em JavaScript: formato 2, com o motor e o complemento. */
function legacyGame(id = 'partida'): Project {
  return {
    ...createEmptyProject(id, 'Partida da família'),
    mode: 'bridge',
    files: {
      'index.html': '<canvas></canvas>',
      'style.css': 'body{}',
      'script.js': 'let pontos = 0 // inviteToken é só uma palavra aqui\n',
    },
    installedExtensions: [
      { id: 'game-2d', version: GAME, installedAt: 1 },
      { id: 'multiplayer', version: '1.0.0', installedAt: 2 },
    ],
  }
}

const allRecords = async () => {
  const scope = captureProjectStorageScope()
  const keys = await readAllKeys(scope.store)
  return Object.fromEntries(
    (await readValues(scope.store, keys)).map((value, index) => [String(keys[index]), value]),
  )
}

describe('conversão pura', () => {
  test('formato 2 vira 3 sem perder código, extensões ou blocos, e a entrada não muda', async () => {
    const source = legacyGame()
    const before = JSON.stringify(source)
    const result = await migrateProjectForMultiplayer(source, { javascriptRelease: release })
    expect(JSON.stringify(source)).toBe(before)
    expect(result).toMatchObject({ fromVersion: 2, toVersion: 3 })
    expect(result.document).toMatchObject({
      formatVersion: 3,
      programmingLanguage: 'javascript',
      kind: 'classic',
      files: source.files,
      installedExtensions: source.installedExtensions,
    })
    expect(result.document.runtime).toEqual({
      profileId: release.profileId,
      releaseId: release.releaseId,
      manifestSha256: release.manifestSha256,
    })
    expect('multiplayer' in result.document).toBe(false)
    expect(result.original).toEqual(JSON.parse(before))
    expect(result.original).not.toBe(source)
    expect(result.changes.map((change) => change.rule)).toContain('document.format')
  })

  test('formato 1 passa pelo conversor histórico antes; o 3 volta sem mudança', async () => {
    const historical = await migrateProjectForMultiplayer(
      { ...legacyGame(), formatVersion: 1 },
      { javascriptRelease: release },
    )
    expect(historical).toMatchObject({ fromVersion: 1, document: { formatVersion: 3 } })
    const again = await migrateProjectForMultiplayer(historical.document, {
      javascriptRelease: release,
    })
    expect(again).toMatchObject({ fromVersion: 3, changes: [] })
    expect(again.document).toEqual(historical.document)
  })

  test('recusa sem a release certa, com credencial, com registro antigo ou de versão futura', async () => {
    const config = multiplayerConfiguration(undefined, {
      minimumPlayers: 2,
      engine: { engineId: 'game-2d', language: 'javascript', engineVersion: GAME },
    })
    for (const [raw, options, code] of [
      [legacyGame(), { javascriptRelease: withoutMultiplayer }, 'invalid-document'],
      [
        { ...legacyGame(), inviteToken: 'segredo' },
        { javascriptRelease: release },
        'invalid-document',
      ],
      [
        { ...legacyGame(), multiplayer: config },
        { javascriptRelease: release },
        'invalid-document',
      ],
      [{ ...legacyGame(), formatVersion: 4 }, { javascriptRelease: release }, 'future-format'],
      [{ ...legacyGame(), campoDoFuturo: 1 }, { javascriptRelease: release }, 'invalid-document'],
    ] as const) {
      const before = JSON.stringify(raw)
      await expect(migrateProjectForMultiplayer(raw, options)).rejects.toMatchObject({ code })
      expect(JSON.stringify(raw)).toBe(before)
    }
  })
})

describe('conversão do projeto guardado', () => {
  test('grava a cópia do original e o formato 3 juntos; a cópia volta como projeto novo', async () => {
    const source = legacyGame()
    await persistProject(source)
    const scope = captureProjectStorageScope()
    await writeInOneTransaction(scope.store, {
      puts: [
        [projectThumbKey(source.id), { id: source.id, dataUrl: 'data:image/png;base64,YQ==' }],
        [gameStorageKey(source.id), { recorde: '9' }],
      ],
    })
    const stored = (await loadSanitizedProjectById(source.id))!
    const result = await convertStoredProjectForMultiplayer(source.id, {
      javascriptRelease: release,
    })
    expect(result.backupKey).toBeString()
    const converted = (await loadSanitizedProjectById(source.id))!
    expect(converted).toMatchObject({ formatVersion: 3, files: source.files, id: source.id })
    expect(converted.updatedAt).toBeGreaterThan(stored.updatedAt)
    const [thumb, game] = await readValues(scope.store, [
      projectThumbKey(source.id),
      gameStorageKey(source.id),
    ])
    expect(thumb).toMatchObject({ dataUrl: 'data:image/png;base64,YQ==' })
    expect(game).toEqual({ recorde: '9' })

    // Agora o registro tem lugar, e um novo pedido não grava nada de novo.
    const store = createProjectStore()
    store.getState().hydrateProject(converted)
    const record = multiplayerConfiguration(undefined, {
      minimumPlayers: 3,
      engine: { engineId: 'game-2d', language: 'javascript', engineVersion: GAME },
    })
    expect(await store.getState().setMultiplayer(record)).toBeNull()
    await persistProject(store.getState().project!)
    // Fechar o editor: com ele aberto, a conversão recusa (teste abaixo).
    store.getState().unloadProject()
    const records = await allRecords()
    expect(
      await convertStoredProjectForMultiplayer(source.id, { javascriptRelease: release }),
    ).toMatchObject({ backupKey: null })
    expect(await allRecords()).toEqual(records)
    expect((await loadSanitizedProjectById(source.id))!.multiplayer).toEqual(record)

    const backups = await listLocalProjectBackups(source.id)
    expect(backups.map((backup) => backup.key)).toContain(result.backupKey!)
    const restored = await restoreLocalProjectBackup(
      backups.find((backup) => backup.key === result.backupKey)!,
    )
    const copy = (await loadSanitizedProjectById(restored.id))!
    expect(copy.id).not.toBe(source.id)
    expect(copy.formatVersion).toBe(2)
    expect(copy.files).toEqual(source.files)
  })

  test('recusa sem gravar nada: projeto aberto, armazenamento retido, release errada, backup adulterado ou credencial', async () => {
    const source = legacyGame()
    await persistProject(source)
    const records = await allRecords()
    const attempt = (options: Parameters<typeof convertStoredProjectForMultiplayer>[1]) =>
      convertStoredProjectForMultiplayer(source.id, options)

    await expect(attempt({ javascriptRelease: withoutMultiplayer })).rejects.toMatchObject({
      code: 'invalid-document',
    })
    expect(await allRecords()).toEqual(records)

    // Um backup com o mesmo nome e outro conteúdo nunca é substituído.
    const { localRecordsDigest } = await import('./localTransaction')
    const scope = captureProjectStorageScope()
    const parts = Object.keys(records).filter((key) =>
      /^sz:v4:project-(?:meta|files|state|blocks|assets):partida$/.test(key),
    )
    const order = ['meta', 'files', 'state', 'blocks', 'assets'].map(
      (part) => parts.find((key) => key.includes(`project-${part}:`))!,
    )
    const digest = await localRecordsDigest(
      Object.fromEntries(order.map((key) => [key, records[key]])),
    )
    const { projectBackupKey } = await import('../state/projectStorageKeys')
    await writeInOneTransaction(scope.store, {
      puts: [[projectBackupKey(source.id, digest, 4), { version: 2, sourceId: 'outro' }]],
    })
    const tampered = await allRecords()
    await expect(attempt({ javascriptRelease: release })).rejects.toMatchObject({
      code: 'migration-pending',
    })
    expect(await allRecords()).toEqual(tampered)

    const other = { ...legacyGame('com-credencial'), sessionId: 'segredo' }
    // A gravação nunca guarda a credencial; aqui ela foi escrita por fora, de propósito.
    await persistProject(legacyGame('com-credencial'))
    const { projectMetaKey } = await import('../state/projectStorageKeys')
    const [meta] = await readValues(scope.store, [projectMetaKey(other.id)])
    await writeInOneTransaction(scope.store, {
      puts: [[projectMetaKey(other.id), { ...(meta as object), sessionId: 'segredo' }]],
    })
    const withSession = await allRecords()
    await expect(
      convertStoredProjectForMultiplayer(other.id, { javascriptRelease: release }),
    ).rejects.toMatchObject({ code: 'invalid-document' })
    expect(await allRecords()).toEqual(withSession)
  })

  test('um projeto do armazenamento retido não é convertido aqui', async () => {
    const scope = privateRegionalProjectScope(`mp31-${crypto.randomUUID()}`)
    setProjectStorageNamespace(scope.namespace)
    const source = legacyGame('retido')
    const [meta, files, state, blocks, assets] = projectStorageEntries(source).map(
      ([, value]) => value,
    )
    await commitRetainedProject(scope, {
      id: source.id,
      origin: 'b'.repeat(64),
      expectedToken: null,
      candidate: await prepareRetainedParts({
        meta,
        files,
        state,
        blocks,
        assets,
        head: { physicalVersion: 5, head: detachedHead('') },
      }),
    })
    const records = await allRecords()
    await expect(
      convertStoredProjectForMultiplayer(source.id, { javascriptRelease: release, scope }),
    ).rejects.toMatchObject({ code: 'migration-pending' })
    expect(await allRecords()).toEqual(records)
  })

  test('com o projeto aberto no editor, nada é convertido', async () => {
    const source = legacyGame()
    await persistProject(source)
    const records = await allRecords()
    const { markProjectClosed, markProjectOpen } = await import('../state/persistence')
    markProjectOpen(source.id)
    try {
      await expect(
        convertStoredProjectForMultiplayer(source.id, { javascriptRelease: release }),
      ).rejects.toMatchObject({ code: 'migration-pending' })
    } finally {
      markProjectClosed(source.id)
    }
    expect(await allRecords()).toEqual(records)
  })

  test('dois pedidos ao mesmo tempo gravam uma cópia só', async () => {
    const source = legacyGame()
    await persistProject(source)
    const results = await Promise.all([
      convertStoredProjectForMultiplayer(source.id, { javascriptRelease: release }),
      convertStoredProjectForMultiplayer(source.id, { javascriptRelease: release }),
    ])
    expect(results.filter((result) => result.backupKey).length).toBe(1)
    expect(await listLocalProjectBackups(source.id)).toHaveLength(1)
    expect((await loadSanitizedProjectById(source.id))!.formatVersion).toBe(3)
  })

  test('uma abertura ainda carregando impede a conversão e preserva todos os registros', async () => {
    const source = legacyGame()
    await persistProject(source)
    const records = await allRecords(),
      scope = captureProjectStorageScope(),
      releaseOpening = beginProjectOpening(scope, source.id)
    try {
      await expect(
        convertStoredProjectForMultiplayer(source.id, { javascriptRelease: release, scope }),
      ).rejects.toMatchObject({ code: 'migration-pending' })
      expect(await allRecords()).toEqual(records)
    } finally {
      releaseOpening()
    }
  })

  test('abrir o editor durante a preparação não permite promover a conversão por baixo dele', async () => {
    const source = legacyGame()
    await persistProject(source)
    const records = await allRecords(),
      scope = captureProjectStorageScope(),
      { markProjectClosed, markProjectOpen } = await import('../state/persistence')
    let opened = false
    const nativeDigest = crypto.subtle.digest.bind(crypto.subtle)
    const digest = spyOn(crypto.subtle, 'digest').mockImplementation((algorithm, bytes) => {
      if (!opened) {
        opened = true
        markProjectOpen(source.id)
      }
      return nativeDigest(algorithm, bytes)
    })
    try {
      await expect(
        convertStoredProjectForMultiplayer(source.id, { javascriptRelease: release, scope }),
      ).rejects.toMatchObject({ code: 'migration-pending' })
      expect(opened).toBe(true)
      expect(await allRecords()).toEqual(records)
    } finally {
      digest.mockRestore()
      if (opened) markProjectClosed(source.id)
    }
  })
})
