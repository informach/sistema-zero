import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { applyStudioProChange, type StudioProChange } from '@sistemazero/core/studio/pro-revision'
import { STUDIO_PROJECT_SESSION_KEYS } from '@sistemazero/core/studio/project-multiplayer-format'
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import { type EditableStudioProject, isPythonProject } from '../core/editableProject'
import { multiplayerConfiguration, multiplayerProjectStatus } from '../core/multiplayerProject'
import { createEmptyProject, type Project } from '../core/project'
import { projectPublicationId } from '../core/projectPublication'
import { withoutProjectSession } from '../core/projectSession'
import { downloadProjectAsJSON } from '../export/download'
import { createPersistenceService } from '../persistence/service'
import {
  importProjectSnapshot,
  loadProjectSnapshotForCloud,
  restoreProjectFromCloud,
} from '../projects/importSnapshot'
import { prepareEditableStudioProject } from './editableProjectValidation'
import { multiplayerProjectFixture } from './fixtures/multiplayerProjects'
import { readValue, readValues, writeInOneTransaction } from './idbTransaction'
import { persistProject } from './persistence'
import { registerProjectPersistence } from './projectOperations'
import { projectHeadKey, projectMetaKey } from './projectStorageKeys'
import { projectStorageEntries } from './projectStorageRecords'
import {
  captureProjectStorageScope,
  privateRegionalProjectScope,
  setProjectStorageNamespace,
} from './projectStorageRuntime'
import { createProjectStore, loadSanitizedProjectById } from './projectStore'
import { applyProProposal, captureProRevision, undoProApplication } from './proRevision'
import { detachedHead } from './retainedProjectEditor'
import { prepareRetainedParts } from './retainedProjectParts'
import { commitRetainedProject, readRetainedManifest } from './retainedProjectStore'

/**
 * MP-31, parte local: o registro Multiplayer pelos fluxos reais do Estúdio (IndexedDB, store,
 * arquivo baixado, conta, cópias, extensões, desfazer e conversão para Pro).
 */
const VARIANTS = [
  ['javascript', 'classic'],
  ['javascript', 'pro'],
  ['python', 'classic'],
  ['python', 'pro'],
] as const
const PUBLICATION = { playId: '00000000-0000-0000-0000-000000000001' }
type Fixture = Awaited<ReturnType<typeof multiplayerProjectFixture>>
const fixtures = new Map<string, Fixture>()
const fixture = (language: string, kind: string) => fixtures.get(`${language}-${kind}`)!
const originals = ['indexedDB', 'IDBKeyRange'].map(
  (name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const,
)
const previousNamespace = captureProjectStorageScope().namespace

beforeAll(async () => {
  for (const [language, kind] of VARIANTS)
    fixtures.set(`${language}-${kind}`, await multiplayerProjectFixture(language, kind))
})
beforeEach(() => {
  Object.defineProperty(globalThis, 'indexedDB', { value: new IDBFactory(), configurable: true })
  Object.defineProperty(globalThis, 'IDBKeyRange', { value: IDBKeyRange, configurable: true })
  setProjectStorageNamespace(`mp31-${crypto.randomUUID()}`)
})
afterEach(() => setProjectStorageNamespace(previousNamespace))
afterAll(() => {
  for (const [name, descriptor] of originals)
    if (descriptor) Object.defineProperty(globalThis, name, descriptor)
    else Reflect.deleteProperty(globalThis, name)
})

const plain = (value: unknown) => JSON.parse(JSON.stringify(value))
const sourceOf = (project: EditableStudioProject) =>
  JSON.stringify(project.kind === 'pro' ? project.tree : project.files)

/** Aberto pelo leitor real e com o vínculo de publicação de quem criou. */
async function opened(language: string, kind: string): Promise<EditableStudioProject> {
  const { document } = fixture(language, kind)
  const raw =
    document.programmingLanguage === 'python' && document.kind === 'classic'
      ? { ...document, publication: PUBLICATION }
      : document
  return (await prepareEditableStudioProject(raw))!
}

/** O texto do arquivo `.szproject.json` que o menu baixa. */
async function downloaded(project: EditableStudioProject): Promise<string> {
  const create = URL.createObjectURL
  const revoke = URL.revokeObjectURL
  const click = HTMLAnchorElement.prototype.click
  let blob: Blob | undefined
  try {
    URL.createObjectURL = (value) => {
      blob = value as Blob
      return 'blob:mp31'
    }
    URL.revokeObjectURL = () => {}
    HTMLAnchorElement.prototype.click = () => {}
    downloadProjectAsJSON(project)
    await new Promise<void>((resolve) => setTimeout(resolve, 0))
  } finally {
    URL.createObjectURL = create
    URL.revokeObjectURL = revoke
    HTMLAnchorElement.prototype.click = click
  }
  return blob!.text()
}

describe('salvar, reabrir, copiar e levar o projeto', () => {
  for (const [language, kind] of VARIANTS)
    test(`${language} ${kind}: todos os caminhos preservam regras, motor, hashes e código`, async () => {
      const { record } = fixture(language, kind)
      const source = await opened(language, kind)
      const store = createProjectStore()
      await persistProject(source)
      const saved = (await loadSanitizedProjectById(source.id))!
      expect(saved.multiplayer).toEqual(record)
      expect(sourceOf(saved)).toBe(sourceOf(source))
      expect(projectPublicationId(saved), 'JavaScript clássico não tem vínculo de publicação').toBe(
        language === 'javascript' && kind === 'classic' ? undefined : PUBLICATION.playId,
      )

      const copies: [string, EditableStudioProject][] = [
        ['duplicar', (await store.getState().duplicateProject(source.id))!],
        [
          'baixar e importar',
          (await store.getState().importProjectFromJSON(JSON.parse(await downloaded(saved))))
            .project,
        ],
        ['remix', (await importProjectSnapshot(plain(saved), { name: 'Minha versão' })).project],
      ]
      for (const [label, copy] of copies) {
        const reopened = (await loadSanitizedProjectById(copy.id))!
        for (const project of [copy, reopened]) {
          expect(project.id, label).not.toBe(source.id)
          expect(projectPublicationId(project), label).toBeUndefined()
          expect(project.multiplayer, label).toEqual(record)
          expect(sourceOf(project), label).toBe(sourceOf(source))
        }
        // Mudar a cópia não muda o original.
        const copyStore = createProjectStore()
        copyStore.getState().hydrateProject(reopened)
        expect(await copyStore.getState().setMultiplayer(null), label).toBeNull()
        await persistProject(copyStore.getState().project!)
        expect('multiplayer' in (await loadSanitizedProjectById(copy.id))!, label).toBe(false)
      }
      expect((await loadSanitizedProjectById(source.id))!.multiplayer).toEqual(record)

      // Conta: sobe daqui e desce em outro aparelho, com o MESMO id.
      const cloud = JSON.stringify(await loadProjectSnapshotForCloud(source.id))
      setProjectStorageNamespace(`mp31-outro-aparelho-${crypto.randomUUID()}`)
      expect(await loadSanitizedProjectById(source.id)).toBeNull()
      await restoreProjectFromCloud(JSON.parse(cloud), { expectedId: source.id })
      const restored = (await loadSanitizedProjectById(source.id))!
      expect(restored.id).toBe(source.id)
      expect(restored.multiplayer).toEqual(record)
      expect(sourceOf(restored)).toBe(sourceOf(source))
    })

  test('um arquivo adulterado ou futuro não cria projeto nenhum', async () => {
    const { document, record } = fixture('python', 'classic')
    const store = createProjectStore()
    const keys = async () =>
      captureProjectStorageScope().store(
        'readonly',
        (objects) =>
          new Promise<number>((resolve, reject) => {
            const request = objects.count()
            request.onsuccess = () => resolve(request.result)
            request.onerror = () => reject(request.error)
          }),
      )
    const before = await keys()
    for (const multiplayer of [
      { ...record, rulesHash: 'e'.repeat(64), manifest: undefined },
      { ...record, inviteToken: 'segredo' },
      { ...record, version: 2 },
    ]) {
      const raw = plain({ ...document, multiplayer })
      await expect(store.getState().importProjectFromJSON(raw)).rejects.toThrow()
      await expect(restoreProjectFromCloud(raw, { expectedId: document.id })).rejects.toThrow()
    }
    expect(await keys()).toBe(before)
  })
})

describe('a ação da store', () => {
  for (const [language, kind] of VARIANTS)
    test(`${language} ${kind}: guarda, atualiza a data, recusa dado ruim e apaga`, async () => {
      const { plain: document, record } = fixture(language, kind)
      const store = createProjectStore()
      store.getState().hydrateProject((await prepareEditableStudioProject(document))!)
      const before = store.getState().project!
      expect(await store.getState().setMultiplayer({ ...record, rulesHash: 'f'.repeat(64) })).toBe(
        'Os dados do Multiplayer guardados neste projeto não conferem. O original foi preservado.',
      )
      expect(store.getState().project).toBe(before)
      expect(await store.getState().setMultiplayer(null)).toBeNull()
      expect(store.getState().project).toBe(before)

      const configuration = multiplayerConfiguration(undefined, {
        minimumPlayers: 2,
        engine: record.engine,
      })
      expect(await store.getState().setMultiplayer(configuration)).toBeNull()
      expect(store.getState().project?.multiplayer).toEqual(configuration)
      expect(store.getState().project!.updatedAt).toBeGreaterThan(before.updatedAt)
      expect(store.getState().isDirty).toBe(true)
      expect(await store.getState().setMultiplayer(record)).toBeNull()
      await persistProject(store.getState().project!)
      expect((await loadSanitizedProjectById(before.id))!.multiplayer).toEqual(record)

      store.getState().setEditingAccess('observer')
      const observed = store.getState().project
      expect(await store.getState().setMultiplayer(null)).not.toBeNull()
      expect(store.getState().project).toBe(observed)
      store.getState().setEditingAccess('author')
      expect(await store.getState().setMultiplayer(null)).toBeNull()
      expect('multiplayer' in store.getState().project!).toBe(false)
    })

  test('a edição feita durante a conferência fica; outro projeto aberto não recebe o registro', async () => {
    const { plain: document, record } = fixture('javascript', 'classic')
    const store = createProjectStore()
    store.getState().hydrateProject((await prepareEditableStudioProject(document))!)
    const saving = store.getState().setMultiplayer(record)
    store.getState().rename('Nome novo')
    expect(await saving).toBeNull()
    expect(store.getState().project).toMatchObject({ name: 'Nome novo', multiplayer: record })

    const late = store.getState().setMultiplayer(null)
    const other = createEmptyProject('outro', 'Outro')
    store.getState().hydrateProject(other)
    expect(await late).toContain('mudou')
    expect(store.getState().project?.id).toBe('outro')
    // Um projeto no formato antigo não recebe o registro.
    expect(await store.getState().setMultiplayer(record)).toContain('precisa ser convertido')
    expect('multiplayer' in store.getState().project!).toBe(false)
  })
})

describe('gravações parciais', () => {
  test('renomear mantém o registro e nunca mexe num registro mais novo', async () => {
    for (const [language, kind] of VARIANTS) {
      const { record } = fixture(language, kind)
      const source = await opened(language, kind)
      const store = createProjectStore()
      await persistProject(source)
      await store.getState().renameProject(source.id, 'Nome novo')
      expect(await loadSanitizedProjectById(source.id)).toMatchObject({
        name: 'Nome novo',
        multiplayer: record,
      })

      const scope = captureProjectStorageScope()
      const keys = [projectMetaKey(source.id), projectHeadKey(source.id)]
      const meta = (await readValue(scope.store, keys[0]!)) as Record<string, unknown>
      await writeInOneTransaction(scope.store, {
        // A versão 2 é a da troca de motor (MP-31): "mais novo" é a 3.
        puts: [[keys[0]!, { ...meta, multiplayer: { version: 3, novo: true } }]],
      })
      const before = await readValues(scope.store, keys)
      await expect(store.getState().renameProject(source.id, 'Outro nome')).rejects.toMatchObject({
        code: 'future-format',
      })
      await expect(loadSanitizedProjectById(source.id)).rejects.toMatchObject({
        code: 'future-format',
      })
      expect(await readValues(scope.store, keys)).toEqual(before)
    }
  })

  test('o armazenamento retido guarda, reabre e renomeia do mesmo jeito', async () => {
    const scope = privateRegionalProjectScope(`mp31-${crypto.randomUUID()}`)
    setProjectStorageNamespace(scope.namespace)
    for (const [language, kind] of VARIANTS) {
      const { record } = fixture(language, kind)
      const source = await opened(language, kind)
      const commit = async (project: EditableStudioProject, expectedToken: string | null) => {
        const [meta, files, state, blocks, assets] = projectStorageEntries(project).map(
          ([, value]) => value,
        )
        return commitRetainedProject(scope, {
          id: project.id,
          origin: 'b'.repeat(64),
          expectedToken,
          candidate: await prepareRetainedParts({
            meta,
            files,
            state,
            blocks,
            assets,
            head: { physicalVersion: 5, head: detachedHead('') },
          }),
        })
      }
      await commit(source, null)
      const reopened = (await loadSanitizedProjectById(source.id))!
      expect(reopened.multiplayer).toEqual(record)

      const store = createProjectStore()
      store.getState().hydrateProject(reopened)
      const next = multiplayerConfiguration(record, { ...record, minimumPlayers: 2 })
      expect(await store.getState().setMultiplayer(next)).toBeNull()
      await persistProject(store.getState().project!)
      expect((await loadSanitizedProjectById(source.id))!.multiplayer).toEqual(next)

      await createProjectStore().getState().renameProject(source.id, 'Nome novo')
      expect(await loadSanitizedProjectById(source.id)).toMatchObject({
        name: 'Nome novo',
        multiplayer: next,
      })

      const manifest = (await readRetainedManifest(scope, source.id))!
      await commit(
        { ...source, multiplayer: { version: 3 } } as unknown as EditableStudioProject,
        manifest.token,
      )
      const future = await readRetainedManifest(scope, source.id)
      await expect(
        createProjectStore().getState().renameProject(source.id, 'Outro nome'),
      ).rejects.toMatchObject({ code: 'future-format' })
      expect(await readRetainedManifest(scope, source.id)).toEqual(future)
    }
  })
})

describe('extensões, desfazer e conversão para Pro', () => {
  test('remover e devolver o Multiplayer mantém o registro', async () => {
    for (const [language, kind] of VARIANTS) {
      const { record } = fixture(language, kind)
      const store = createProjectStore()
      store.getState().hydrateProject(await opened(language, kind))
      const initial = store.getState().project!
      const extensions = initial.installedExtensions
      const engine = extensions.filter((item) => item.id !== 'multiplayer')
      const replace = async (next: typeof extensions) => {
        const current = store.getState().project!
        if (isPythonProject(current))
          expect(await store.getState().applyPythonExtensions(current, next)).toBeNull()
        else store.getState().applyProjectState({ installedExtensions: next })
      }
      await replace(engine)
      expect(store.getState().project?.multiplayer).toEqual(record)
      expect(multiplayerProjectStatus(store.getState().project!)).toBe('extension-unavailable')
      // Reabrir sem a extensão também não perde nem inutiliza nada.
      await persistProject(store.getState().project!)
      expect((await loadSanitizedProjectById(initial.id))!.multiplayer).toEqual(record)
      await replace(extensions)
      expect(store.getState().project?.multiplayer).toEqual(record)
      expect(multiplayerProjectStatus(store.getState().project!)).toBe('server-check-required')
    }
  })

  test('Python Pro: desfazer a retirada da extensão devolve o projeto com o registro', async () => {
    const { record } = fixture('python', 'pro')
    const scope = captureProjectStorageScope()
    const store = createProjectStore()
    const release = registerProjectPersistence(store, {
      scopeIdentity: scope.identity,
      localScope: scope,
      load: (id) => loadSanitizedProjectById(id, scope),
      save: (project) => persistProject(project, {}, scope),
    })
    try {
      const source = await opened('python', 'pro')
      await persistProject(source, {}, scope)
      store.getState().hydrateProject((await loadSanitizedProjectById(source.id, scope))!)
      const base = await captureProRevision(store.getState().project!)
      if (base.version !== 2 || base.configuration.programmingLanguage !== 'python')
        throw new Error('Revisão Python esperada.')
      const change: StudioProChange = {
        baseHash: base.hash,
        summary: 'Retirar o Multiplayer',
        patches: [],
        configuration: {
          before: base.configuration,
          after: {
            ...base.configuration,
            extensions: base.configuration.extensions.filter((item) => item.id !== 'multiplayer'),
          },
        },
      }
      const { revision } = await applyStudioProChange(base, change)
      await applyProProposal(store, source.id, {
        operationId: 'retirar',
        jobId: 'retirar',
        request: { version: 1, intent: 'change', scope: 'game', criteria: [] },
        change,
        expectedRevisionHash: revision.hash,
      })
      const removed = (await loadSanitizedProjectById(source.id, scope))!
      expect(multiplayerProjectStatus(removed)).toBe('extension-unavailable')
      expect(removed.multiplayer).toEqual(record)

      await undoProApplication(store, source.id, 'retirar')
      const undone = (await loadSanitizedProjectById(source.id, scope))!
      expect(undone.installedExtensions.some((item) => item.id === 'multiplayer')).toBe(true)
      expect(undone.multiplayer).toEqual(record)
      expect(multiplayerProjectStatus(undone)).toBe('server-check-required')
    } finally {
      release()
    }
  })

  for (const language of ['javascript', 'python'] as const)
    test(`${language}: virar profissional mantém o registro no Pro e na cópia em blocos`, async () => {
      const { record } = fixture(language, 'classic')
      const store = createProjectStore()
      store.getState().hydrateProject(await opened(language, 'classic'))
      let original: EditableStudioProject | undefined
      await store.getState().convertToPro(async (copy) => {
        original = copy
        await persistProject(copy)
      })
      const converted = store.getState().project!
      expect(converted.kind).toBe('pro')
      expect(projectPublicationId(converted)).toBeUndefined()
      await persistProject(converted)
      for (const id of [converted.id, original!.id])
        expect((await loadSanitizedProjectById(id))!.multiplayer).toEqual(record)
    })
})

describe('credenciais de sala nunca são guardadas', () => {
  const session = {
    ...Object.fromEntries([...STUDIO_PROJECT_SESSION_KEYS].map((key) => [key, `segredo-${key}`])),
    // RoomBinding carries this real session identifier; do not derive the whole
    // privacy fixture from the sanitizer's own list, which could omit a field.
    roomId: 'segredo-roomId',
  }

  test('um projeto em plena partida sai limpo em todos os caminhos, com o código intacto', async () => {
    for (const [language, kind] of VARIANTS) {
      const { record, source: code } = fixture(language, kind)
      const source = await opened(language, kind)
      const playing = { ...source, ...session } as EditableStudioProject
      await persistProject(playing)
      const saved = (await loadSanitizedProjectById(source.id))!
      const copy = (await createProjectStore().getState().duplicateProject(source.id))!
      const outputs: [string, string][] = [
        [
          'gravado',
          JSON.stringify(
            await readValue(captureProjectStorageScope().store, projectMetaKey(source.id)),
          ),
        ],
        ['reaberto', JSON.stringify(saved)],
        ['duplicado', JSON.stringify(copy)],
        ['baixado', await downloaded(playing)],
        ['conta', JSON.stringify(await loadProjectSnapshotForCloud(source.id))],
      ]
      for (const [label, text] of outputs) expect(text, label).not.toContain('segredo-')
      expect(sourceOf(saved)).toBe(sourceOf(source))
      expect(code).toContain('inviteToken')
      expect(sourceOf(saved)).toContain('inviteToken')
      expect(saved.multiplayer).toEqual(record)
      // O objeto da partida em andamento não é alterado.
      expect(playing).toMatchObject(session)
    }
  })

  test('um v2 com essas chaves é limpo ao importar, e um v3 é recusado', async () => {
    const store = createProjectStore()
    const old = { ...createEmptyProject('antigo', 'Antigo'), ...session, campoDoFuturo: 'fica' }
    const { project } = await store.getState().importProjectFromJSON(plain(old))
    expect(JSON.stringify(project)).not.toContain('segredo-')
    expect(project).toMatchObject({ campoDoFuturo: 'fica' })
    expect(JSON.stringify(await loadSanitizedProjectById(project.id))).not.toContain('segredo-')

    for (const key of STUDIO_PROJECT_SESSION_KEYS)
      await expect(
        store.getState().importProjectFromJSON({
          ...plain(fixture('python', 'pro').document),
          [key]: 'segredo',
        }),
      ).rejects.toThrow()
  })

  test('o que vai ao host (salvar, cópia em blocos e cada mudança) sai sem dados de sala', async () => {
    const store = createProjectStore()
    const source = (await opened('javascript', 'classic')) as Project
    store.setState({ project: { ...source, ...session } as Project })
    const sent: string[] = []
    const service = createPersistenceService(store, {
      load: async () => null,
      save: async (project) => {
        sent.push(JSON.stringify(project))
      },
    })
    service.handlers = {
      onSave: (project) => {
        sent.push(JSON.stringify(project))
      },
      onChange: (project) => {
        sent.push(JSON.stringify(project))
      },
    }
    await service.promoteToPro()
    store.getState().rename('Depois de virar Pro')
    await service.save()
    expect(sent.length).toBeGreaterThan(3)
    for (const text of sent) expect(text).not.toContain('segredo-')
    expect(
      sent.some((text) => text.includes(fixture('javascript', 'classic').record.rulesHash!)),
    ).toBe(true)
  })

  test('sem credencial, o projeto devolvido é o mesmo objeto', () => {
    const project = createEmptyProject('igual', 'Igual')
    expect(withoutProjectSession(project)).toBe(project)
  })
})
